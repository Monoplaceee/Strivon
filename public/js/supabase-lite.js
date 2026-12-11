/* A tiny Supabase Auth + REST client (no dependencies, so the strict CSP needs no CDN).
   You can replace it with @supabase/supabase-js later; the pages only use the methods below. */
(function () {
  'use strict';
  var C = window.APP_CONFIG, KEY = 'fa_session';
  /* "Keep me signed in" ON  -> the session lives in localStorage (survives closing Safari).
     "Keep me signed in" OFF -> it lives in sessionStorage (gone when the tab/browser is closed). */
  function read(st) { try { return JSON.parse(st.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function load() { return read(window.sessionStorage) || read(window.localStorage); }
  function save(s, keep) {
    try {
      var inSession = keep === false || (keep === undefined && !!read(window.sessionStorage));
      window.localStorage.removeItem(KEY); window.sessionStorage.removeItem(KEY);
      if (s) (inSession ? window.sessionStorage : window.localStorage).setItem(KEY, JSON.stringify(s));
    } catch (e) { /* private mode */ }
  }
  function norm(d) { return { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600), user: d.user }; }
  async function auth(path, opts) {
    opts = Object.assign({}, opts); if (!opts.signal && window.AbortSignal && AbortSignal.timeout) opts.signal = AbortSignal.timeout(15000);   // never wait forever
    var r = await fetch(C.supabaseUrl + '/auth/v1' + path, opts);
    var body = null; try { body = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { var m = (body && (body.msg || body.error_description || body.message)) || 'Something went wrong.'; var err = new Error(m); err.status = r.status; err.code = body && (body.error_code || body.code); throw err; }
    return body;
  }
  function headers(token) { var h = { apikey: C.supabaseAnonKey, 'Content-Type': 'application/json' }; if (token) h.Authorization = 'Bearer ' + token; return h; }
  /* Tells the server about this login: the short cookie for page protection, plus a long-lived HttpOnly renewal cookie so the
     login can come back even if Safari clears this page's own storage. */
  async function syncCookie(s) {
    try {
      var inTab = !!read(window.sessionStorage);
      await fetch('/api/auth/session', s ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, keep: !inTab }), credentials: 'same-origin' } : { method: 'DELETE', credentials: 'same-origin' });
    } catch (e) { /* offline */ }
  }
  /* Sign-up and reset e-mails go through our server, which enforces the real limits (the browser can't be trusted to wait). */
  async function mail(body) {
    var r = await fetch('/api/auth/session', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
    var j = null; try { j = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { var err = new Error((j && j.error) || 'Something went wrong.'); err.status = r.status; err.retryAfter = j && j.retryAfter; throw err; }
    return j;
  }
  var sb = {
    session: load,
    async signUp(email, password, data) { return mail({ action: 'signup', email: email, password: password, data: data }); },
    async signIn(email, password, keep) {
      var s = norm(await auth('/token?grant_type=password', { method: 'POST', headers: headers(), body: JSON.stringify({ email: email, password: password }) }));
      save(s, keep !== false); await syncCookie(s); return s;
    },
    /* Called on the sign-in page: if this browser still holds a login, renew it (new access token + server cookie) and return it. */
    async resume() {
      var s = load();
      if (s && s.refresh_token) { var n = await sb.refresh(); if (n) return n; }
      /* Nothing (or nothing valid) saved in this page: ask the server, which holds a renewal cookie. */
      try {
        var r = await fetch('/api/auth/resume', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined });
        if (!r.ok) return null;
        var d = await r.json(); if (!d || !d.access_token || !d.refresh_token) return null; var ns = norm(d); save(ns, d.persistent !== false); return ns;
      } catch (e) { return null; }
    },
    async refresh() {
      var s = load(); if (!s || !s.refresh_token) return null;
      try { var n = norm(await auth('/token?grant_type=refresh_token', { method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: s.refresh_token }) })); save(n); await syncCookie(n); return n; }
      catch (e) { save(null); await syncCookie(null); return null; }
    },
    /* Returns a valid session or null; refreshes a minute before expiry. */
    async ensure() { var s = load(); if (!s) return null; if (s.expires_at - 60 < Date.now() / 1000) return sb.refresh(); return s; },
    async signOut() { var s = load(); try { if (s) await auth('/logout', { method: 'POST', headers: headers(s.access_token) }); } catch (e) { /* token already invalid */ } save(null); await syncCookie(null); },
    async recover(email) { return mail({ action: 'recover', email: email }); },
    async updatePassword(token, password) { return auth('/user', { method: 'PUT', headers: headers(token), body: JSON.stringify({ password: password }) }); },
    async rest(path, init) { var s = await sb.ensure(); if (!s) throw new Error('Please sign in again.'); init = init || {}; init.headers = Object.assign(headers(s.access_token), init.headers || {}); var r = await fetch(C.supabaseUrl + '/rest/v1/' + path, init); if (!r.ok) throw new Error('Request failed (' + r.status + ')'); var t = await r.text(); return t ? JSON.parse(t) : null; },
    async api(path, method, body) { var s = await sb.ensure(); var r = await fetch(path, { method: method, credentials: 'same-origin', headers: Object.assign({ 'Content-Type': 'application/json' }, s ? { Authorization: 'Bearer ' + s.access_token } : {}), body: body ? JSON.stringify(body) : undefined }); var j = null; try { j = await r.json(); } catch (e) { /* download */ } return { ok: r.ok, status: r.status, data: j }; }
  };
  window.sb = sb;
})();
