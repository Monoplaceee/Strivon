/* Storage, identity and AI for the app, backed by Supabase and the /api/ai route.
   It gives the app the same three small services it was written against:
     claude.use('user')   who is signed in (Supabase Auth session)
     claude.use('db')     documents, stored in the public.docs table (protected by Row Level Security)
     claude.use('sample') AI text / JSON, answered by Gemini through the server route /api/ai
   Nothing secret is here: the Gemini key lives only in a Vercel environment variable on the server. */
(function () {
  'use strict';
  var sb = window.sb;
  var LOGIN = '/login.html?next=' + encodeURIComponent('/app/');
  var toLogin = function () { window.location.replace(LOGIN); };

  function err(message, code, extra) { var e = new Error(message); e.code = code; if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; }); return e; }

  /* ---------------- user ---------------- */
  var ownerCache = null;
  var user = {
    me: async function () {
      var s = sb && (await sb.ensure());
      if (!s || !s.user) return null;
      var m = s.user.user_metadata || {};
      var name = m.display_name || m.full_name || (s.user.email || '').split('@')[0] || '';
      return { id: s.user.id, name: name, email: s.user.email || '' };
    },
    id: async function () { var m = await user.me(); return m && m.id; },
    can: async function () { return true; },          /* real permission is enforced by the database (RLS), not by this flag */
    isOwner: async function () {
      if (ownerCache && Date.now() - ownerCache.t < 300000) return ownerCache.v;
      var v = false;
      try { v = (await sb.rest('rpc/is_admin', { method: 'POST', body: '{}' })) === true; } catch (e) { v = false; }
      ownerCache = { v: v, t: Date.now() };
      return v;
    }
  };

  /* ---------------- db ---------------- */
  var PAGE = 1000;
  function enc(v) { return encodeURIComponent(v); }
  async function rest(path, init) {
    var s = sb && (await sb.ensure());
    if (!s) { toLogin(); throw err('Please sign in again.', 'session_expired'); }
    var r;
    try { r = await sb.rest(path, init); }
    catch (e) {
      var st = /\((\d+)\)/.exec((e && e.message) || '');
      if (st && (st[1] === '401')) { toLogin(); throw err('Please sign in again.', 'session_expired'); }
      var out = err((e && e.message) || 'Request failed', st && (st[1] === '403' || st[1] === '400' || st[1] === '413') ? 'invalid_argument' : 'unavailable');
      throw out;
    }
    return r;
  }
  function split(path) { var i = path.lastIndexOf('/'); return { coll: path.slice(0, i), id: path.slice(i + 1) }; }
  function snap(row) { return { id: row.id, exists: true, data: function () { return row.data; } }; }
  function missing(id) { return { id: id, exists: false, data: function () { return undefined; } }; }
  function docRef(coll, id) {
    return {
      id: id,
      get: async function () {
        var rows = await rest('docs?select=id,data&coll=eq.' + enc(coll) + '&id=eq.' + enc(id));
        return rows && rows[0] ? snap(rows[0]) : missing(id);
      },
      set: async function (data) {
        await rest('docs?on_conflict=coll,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ coll: coll, id: id, data: data === undefined ? {} : JSON.parse(JSON.stringify(data)) }) });
      },
      delete: async function () { await rest('docs?coll=eq.' + enc(coll) + '&id=eq.' + enc(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); }
    };
  }
  var db = {
    collection: function (path) {
      return {
        doc: function (id) { return docRef(path, id); },
        get: async function () {
          var all = [], from = 0;
          for (;;) {
            var rows = await rest('docs?select=id,data&order=id&limit=' + PAGE + '&offset=' + from + '&coll=eq.' + enc(path));
            rows = rows || []; all = all.concat(rows);
            if (rows.length < PAGE) break; from += PAGE;
          }
          return { docs: all.map(snap) };
        }
      };
    },
    doc: function (path) { var p = split(path); return docRef(p.coll, p.id); }
  };

  /* ---------------- sample (AI) ---------------- */
  function toMessages(input) {
    if (typeof input === 'string') return [{ role: 'user', content: input }];
    return (input || []).map(function (m) { return { role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content == null ? '' : m.content) }; });
  }
  async function post(body, signal) {
    var s = sb && (await sb.ensure());
    if (!s) { toLogin(); throw err('Please sign in again.', 'session_expired'); }
    var r;
    try { r = await fetch('/api/ai', { method: 'POST', credentials: 'same-origin', signal: signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify(body) }); }
    catch (e) { if (e && e.name === 'AbortError') throw err('Stopped.', 'cancelled'); throw err('The AI service did not respond.', 'unavailable'); }
    if (!r.ok) {
      var j = null; try { j = await r.json(); } catch (e) { /* no body */ }
      var code = j && j.code === 'quota' ? 'quota' : j && j.code === 'plan_required' ? 'plan_required' : r.status === 429 ? 'rate_limited' : r.status === 403 ? 'ai_locked' : r.status === 401 ? 'session_expired' : r.status === 400 ? 'prompt_too_large' : r.status === 503 ? 'not_configured' : 'unavailable';
      if (code === 'session_expired') toLogin();
      throw err((j && j.error) || 'The AI service did not respond.', code);
    }
    return r;
  }
  async function sample(input, opts) {
    opts = opts || {};
    var stream = typeof opts.onText === 'function';
    var r = await post({ messages: toMessages(input), stream: stream }, opts.signal);
    if (!stream) { var j = await r.json(); return { text: j.text || '', truncated: false }; }
    var reader = r.body.getReader(), dec = new TextDecoder(), buf = '', text = '';
    try {
      for (;;) {
        var c = await reader.read(); if (c.done) break;
        buf += dec.decode(c.value, { stream: true });
        var i;
        while ((i = buf.indexOf('\n')) >= 0) {
          var line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line) continue;
          var m; try { m = JSON.parse(line); } catch (e) { continue; }
          if (m.d) { text += m.d; opts.onText({ text: text, delta: m.d }); }
          else if (m.error) throw err(m.error, 'unavailable', { text: text });
        }
      }
    } catch (e) {
      if (e && e.name === 'AbortError') throw err('Stopped.', 'cancelled', { text: text });
      if (e && e.code) { if (!e.text) e.text = text; throw e; }
      throw err('The AI stopped unexpectedly.', 'unavailable', { text: text });
    }
    return { text: text, truncated: false };
  }
  function parseJson(t) {
    t = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { return JSON.parse(t); } catch (e) { /* try the outermost braces */ }
    var a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { /* fall through */ } }
    throw err('The AI reply could not be read.', 'invalid_json');
  }
  sample.json = async function (input, opts) {
    opts = opts || {};
    var r = await post({ messages: toMessages(input), json: true }, opts.signal);
    var j = await r.json();
    return parseJson(j.text);
  };
  sample.limits = async function () { return { images: false }; };

  window.claude = {
    use: async function (name) {
      if (!sb) return null;
      if (name === 'user') return (await sb.ensure()) ? user : null;
      if (name === 'db') return (await sb.ensure()) ? db : null;
      if (name === 'sample') return (await sb.ensure()) ? sample : null;
      return null;
    }
  };
  window.claude._test = { parseJson: parseJson };
})();
