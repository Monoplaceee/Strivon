/* Persistence. Each signed-in person's data lives in the app's database under
   data/users/<their id>, which only they can read. Documents:
     core     profile, program, meal plan, favourites, pantry, eaten, grocery ticks
     meas     body measurements
     coach    coach conversation
     draft    unfinished workout
     s_<id>   one document per finished workout
   The in-memory state is saved by diffing documents and writing only what changed,
   one write at a time per document. A copy is also kept in this browser, flagged
   "unsynced" until the database confirms, so an interrupted save is retried on the next visit.
   Nothing reports success before the database has confirmed it. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var LEGACY_KEY = 'forge-ai.v1';
  var LEGACY_DRAFT = 'forge-ai.draft.v1';
  var CACHE = 'forge-ai.cache.';
  var DRAFTK = 'forge-ai.draft2.';

  function empty() {
    return { v: 2, profile: null, program: null, sessions: [], measurements: [], favorites: [], mealPlan: null, pantry: '', eaten: {}, grocery: {}, coach: [], water: {}, settings: { sound: true, accent: 'orange' }, badges: {}, review: null, quests: {}, createdAt: Date.now() };
  }
  function normalize(st) {
    var base = empty();
    st = st && typeof st === 'object' ? st : {};
    Object.keys(base).forEach(function (k) { if (st[k] === undefined || st[k] === null && k !== 'profile' && k !== 'program' && k !== 'mealPlan') st[k] = base[k]; });
    st.v = 2;
    if (F.sanitizeState) F.sanitizeState(st);
    return st;
  }
  /* The database hands back frozen objects. Anything the app reads is copied into plain, editable data first. */
  function thaw(x) { return x === undefined || x === null ? x : JSON.parse(JSON.stringify(x)); }
  F.thaw = thaw;
  function lsGet(k) { try { var r = window.localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var state = empty();
  var db = null, uid = null, col = null, loaded = false;
  var draft = null, draftTimer = null;
  var docsLast = {};          // docId -> JSON string last confirmed in the database
  var wanted = {};            // docId -> JSON string to write, or null to delete
  var inflight = {};
  var lastError = null;       // { code, message }
  var listeners = [];
  var idleTimer = null;
  var info = { migrated: false, restored: false };
  var rawMap = {}, registry = [], akey = null, pfx = '', connected = false;
  var OTHER = /^k[0-9a-z]{6}_/;
  var SYS = /^(accounts|account|login_session)$/;   // documents that belong to no login
  function ck() { return uid + ':' + akey; }

  /* A document may not exceed 256 KiB. Keep each one comfortably below that by dropping the oldest day-by-day entries first. */
  var DOC_SOFT_LIMIT = 220 * 1024;
  function shrink(core) {
    ['eaten', 'water', 'grocery'].forEach(function (k) {
      var m = core[k];
      if (!m || typeof m !== 'object') return;
      var keys = Object.keys(m).sort();
      while (JSON.stringify(core).length > DOC_SOFT_LIMIT && keys.length > 14) { delete m[keys.shift()]; }
    });
    return core;
  }
  function toDocs(st) {
    var d = {};
    d.core = { v: 2, profile: st.profile, program: st.program, mealPlan: st.mealPlan, favorites: st.favorites, pantry: st.pantry, eaten: st.eaten, grocery: st.grocery, water: st.water, settings: st.settings, badges: st.badges, review: st.review, quests: st.quests, createdAt: st.createdAt };
    if (JSON.stringify(d.core).length > DOC_SOFT_LIMIT) d.core = shrink(JSON.parse(JSON.stringify(d.core)));
    d.meas = { list: st.measurements.slice(-1000) };
    d.coach = { msgs: st.coach.slice(-60) };
    st.sessions.forEach(function (s) { d['s_' + s.id] = s; });
    return d;
  }
  function fromDocs(map) {
    var st = empty();
    var c = map.core || {};
    ['profile', 'program', 'mealPlan', 'favorites', 'pantry', 'eaten', 'grocery', 'water', 'settings', 'badges', 'review', 'quests', 'createdAt'].forEach(function (k) { if (c[k] !== undefined) st[k] = c[k]; });
    st.measurements = (map.meas && map.meas.list) || [];
    st.coach = (map.coach && map.coach.msgs) || [];
    st.sessions = Object.keys(map).filter(function (k) { return k.indexOf('s_') === 0; }).map(function (k) { return map[k]; });
    return normalize(st);
  }
  function stringifyDocs(st) {
    var d = toDocs(st), out = {};
    Object.keys(d).forEach(function (k) { out[k] = JSON.stringify(d[k]); });
    return out;
  }

  function pendingCount() {
    var n = 0;
    Object.keys(wanted).forEach(function (k) { if (wanted[k] !== docsLast[k] || inflight[k]) n++; });
    return n;
  }
  function notify() { listeners.forEach(function (fn) { try { fn(F.store.status()); } catch (e) { /* ignore */ } }); }

  function writeCache(dirty) { if (uid && akey) lsSet(CACHE + ck(), { state: state, dirty: dirty, ts: Date.now() }); }

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function write(id, v) {
    var ref = col.doc(pfx + id);
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        if (v === null) await ref.delete(); else await ref.set(JSON.parse(v));
        return;
      } catch (e) {
        if (e && e.code === 'unavailable' && attempt === 0) { await delay(500 + Math.random() * 700); continue; }
        throw e;
      }
    }
  }
  async function flush(id) {
    if (inflight[id]) return;
    inflight[id] = true; notify();
    try {
      while (Object.prototype.hasOwnProperty.call(wanted, id) && wanted[id] !== (docsLast[id] === undefined ? null : docsLast[id])) {
        var v = wanted[id];
        await write(id, v);
        if (v === null) delete docsLast[id]; else docsLast[id] = v;
      }
      delete wanted[id];
    } catch (e) {
      lastError = { code: (e && e.code) || 'unknown', message: (e && e.message) || 'The save failed.', doc: id };
    } finally {
      inflight[id] = false;
      if (!pendingCount() && !lastError) writeCache(false);
      notify();
    }
  }
  function kick() { Object.keys(wanted).forEach(function (id) { flush(id); }); }

  function diff() {
    var now = stringifyDocs(state);
    Object.keys(now).forEach(function (k) { if (now[k] !== docsLast[k]) wanted[k] = now[k]; else if (wanted[k] !== undefined && wanted[k] !== now[k]) wanted[k] = now[k]; });
    Object.keys(docsLast).forEach(function (k) { if (k !== 'draft' && now[k] === undefined) wanted[k] = null; });
    Object.keys(wanted).forEach(function (k) { if (wanted[k] !== null && wanted[k] === docsLast[k]) delete wanted[k]; });
  }

  F.store = {
    get: function () { return state; },
    /* True once the database is connected and loaded. */
    isPersistent: function () { return loaded; },
    info: function () { return info; },
    subscribe: function (fn) { listeners.push(fn); },
    status: function () {
      return { pending: pendingCount() > 0, error: lastError, loaded: loaded };
    },
    /* ---- login accounts: one registry document; each account owns its own set of documents ---- */
    connected: function () { return connected; },
    accounts: function () { return registry.slice(); },
    /* "Keep me logged in" is also kept in the person's private database area, because browser storage can be
       blocked or cleared inside the viewer. Reading it needs no network: it was loaded with everything else. */
    sessionKey: function () { var r = rawMap.login_session; return r && typeof r.key === 'string' ? r.key : null; },
    setSession: async function (key) { rawMap.login_session = { key: key, ts: Date.now() }; if (!col) return; try { await col.doc('login_session').set({ key: key, ts: Date.now() }); } catch (e) { /* the device copy still works */ } },
    clearSession: async function () { delete rawMap.login_session; if (!col) return; try { await col.doc('login_session').delete(); } catch (e) { /* ignore */ } },
    /* Read-modify-write on the latest registry so a login added elsewhere is never overwritten. */
    updateRegistry: async function (fn) {
      if (!col) throw new Error('Not connected to the database.');
      if (F.authVirtual) return;   /* logins live in Supabase Auth, not in a document */
      await F.store.refreshAccounts();
      var list = fn(registry.slice());
      await col.doc('accounts').set({ v: 1, list: list, updatedAt: Date.now() });
      registry = list;
    },
    saveRegistry: async function (list) {
      if (!col) throw new Error('Not connected to the database.');
      await col.doc('accounts').set({ list: list });
      registry = list;
    },
    /* Data saved before logins existed (unprefixed documents or this browser's old copy). */
    legacyProfile: function () {
      if (registry.some(function (a) { return a.key === 'main'; })) return null;
      var c = rawMap.core;
      if (c && c.profile) return c.profile;
      var l = lsGet(LEGACY_KEY);
      return l && l.profile ? l.profile : null;
    },
    /* Reads the login registry straight from its document (authoritative), and adopts a login saved by the older single-login version. */
    refreshAccounts: async function () {
      if (F.authVirtual) { registry = F.authVirtual(); return; }
      var list = null;
      try { var r = await col.doc('accounts').get(); list = r && r.exists && r.data() && Array.isArray(r.data().list) ? thaw(r.data().list) : []; }
      catch (e) { list = rawMap.accounts && Array.isArray(rawMap.accounts.list) ? rawMap.accounts.list : null; if (list === null) throw e; }
      var old = null;
      try { var o = await col.doc('account').get(); if (o && o.exists && o.data() && o.data().hash) old = thaw(o.data()); } catch (e) { old = rawMap.account && rawMap.account.hash ? rawMap.account : null; }
      if (old && !list.some(function (x) { return x.email === old.email; })) {
        list = list.filter(function (x) { return x.key !== 'main'; }).concat([Object.assign({ key: 'main' }, old)]);
        try { await col.doc('accounts').set({ list: list }); await col.doc('account').delete(); } catch (e) { /* retried next time */ }
      }
      registry = list.filter(function (a) { return a && typeof a.key === 'string' && typeof a.email === 'string' && a.hash && a.salt; });
    },
    activeKey: function () { return akey; },
    /* Build a read-only copy of one login's data from a snapshotAll() map, and run a read-only calculation against it. */
    stateFor: function (key, snap) {
      var pf = key === 'main' ? '' : key + '_', map = {};
      Object.keys(snap).forEach(function (id) {
        if (SYS.test(id)) return;
        if (key === 'main') { if (!OTHER.test(id)) map[id] = snap[id]; }
        else if (id.indexOf(pf) === 0) map[id.slice(pf.length)] = snap[id];
      });
      return fromDocs(map);
    },
    withState: function (st, fn) { var keep = state; state = st; try { return fn(); } finally { state = keep; } },
    /* Every document of this Claude account (all logins), read fresh. Used for the owner's account summary. */
    snapshotAll: async function () {
      var snap = await col.get(), m = {};
      snap.docs.forEach(function (d) { if (d.exists) m[d.id] = thaw(d.data()); });
      return m;
    },
    /* Resolves once every pending save has reached the database (or after a timeout). */
    flushAll: async function () {
      for (var i = 0; i < 40 && pendingCount() > 0 && !lastError; i++) await delay(200);
      if (lastError) throw new Error(lastError.message);
    },
    close: function () {
      clearTimeout(draftTimer);
      loaded = false; akey = null; pfx = ''; state = empty(); draft = null; docsLast = {}; wanted = {};
      notify();
    },
    removeDocs: async function (key) {
      var prefix = key === 'main' ? '' : key + '_';
      var ids = Object.keys(rawMap).filter(function (id) { return key === 'main' ? (!OTHER.test(id) && !SYS.test(id)) : id.indexOf(prefix) === 0; });
      Object.keys(docsLast).forEach(function (k) { var pid = prefix + k; if (ids.indexOf(pid) === -1) ids.push(pid); });
      for (var i = 0; i < ids.length; i++) { await col.doc(ids[i]).delete(); delete rawMap[ids[i]]; }
    },
    retry: function () { lastError = null; kick(); notify(); },

    /* Connect to the database and read the login registry. Called once after Claude sign-in. */
    init: async function (dbRef, userId) {
      db = dbRef; uid = userId; col = db.collection('data/users/' + uid);
      var snap = await col.get();
      rawMap = {};
      snap.docs.forEach(function (d) { if (d.exists) rawMap[d.id] = thaw(d.data()); });
      await F.store.refreshAccounts();
      connected = true;
    },

    /* Load one account's data. opts.claimLegacy lets the first account adopt data saved before logins existed. */
    open: async function (key, opts) {
      opts = opts || {};
      var snap = await col.get();
      rawMap = {};
      snap.docs.forEach(function (d) { if (d.exists) rawMap[d.id] = thaw(d.data()); });
      akey = key; pfx = key === 'main' ? '' : key + '_';
      var map = {};
      Object.keys(rawMap).forEach(function (id) {
        if (SYS.test(id)) return;
        if (key === 'main') { if (!OTHER.test(id)) map[id] = rawMap[id]; }
        else if (id.indexOf(pfx) === 0) map[id.slice(pfx.length)] = rawMap[id];
      });
      info = { migrated: false, restored: false }; lastError = null; wanted = {}; inflight = {};
      var cache = lsGet(CACHE + ck());
      var source = 'db';
      if (cache && cache.dirty && cache.state) { state = normalize(cache.state); source = 'cache'; info.restored = true; }
      else if (map.core) state = fromDocs(map);
      else {
        var legacy = opts.claimLegacy ? lsGet(LEGACY_KEY) : null;
        if (legacy && legacy.profile) { state = normalize(legacy); source = 'legacy'; info.migrated = true; }
        else state = empty();
      }
      docsLast = {};
      if (source === 'db') docsLast = stringifyDocs(state);
      else Object.keys(map).forEach(function (k) { if (k !== 'draft') docsLast[k] = JSON.stringify(map[k]); });
      // unfinished workout: newest of this device's copy and the database's copy
      var a = lsGet(DRAFTK + ck()), b = map.draft && map.draft.draft ? Object.assign({ savedAt: map.draft.savedAt || 0 }, map.draft.draft) : null;
      if (!a && source === 'legacy') { var ld = lsGet(LEGACY_DRAFT); if (ld) a = Object.assign({ savedAt: Date.now() }, ld); }
      draft = a && b ? ((a.savedAt || 0) >= (b.savedAt || 0) ? a : b) : (a || b || null);
      if (map.draft) docsLast.draft = JSON.stringify({ savedAt: map.draft.savedAt, draft: map.draft.draft });
      loaded = true;
      if (source !== 'db') { diff(); kick(); }
      if (draft && (!b || draft.savedAt !== b.savedAt)) F.store.setDraft(draft, true);
      writeCache(source !== 'db');
      notify();
    },

    /* Save the whole state. Returns true when the change was accepted locally;
       the database write is confirmed asynchronously (see status and onError). */
    save: function () {
      if (!loaded) return false;
      lastError = null;
      writeCache(true);
      diff();
      kick();
      notify();
      return true;
    },
    update: function (fn) { fn(state); return F.store.save(); },

    reset: function () {
      state = empty();
      F.store.setDraft(null, true);
      lsSet(LEGACY_KEY, null); lsSet(LEGACY_DRAFT, null);
      var ok = F.store.save();
      return ok;
    },
    exportJson: function () { return JSON.stringify(state, null, 2); },
    importJson: function (text) {
      var data;
      if (typeof text !== 'string' || !text.trim()) return 'Paste your backup text first.';
      if (text.length > 8 * 1024 * 1024) return 'That backup is too large to be a STRIVON backup.';
      try { data = JSON.parse(text); } catch (e) { return 'That text is not valid JSON.'; }
      if (!data || typeof data !== 'object' || Array.isArray(data) || !data.v || !Array.isArray(data.sessions)) return 'That does not look like a STRIVON backup.';
      if (data.sessions.length > 5000) return 'That backup has too many workouts to be real.';
      if (data.profile) {
        var bad = F.checkProfile ? F.checkProfile(data.profile) : '';
        if (bad) return 'The profile in this backup has a problem: ' + bad;
      }
      state = normalize(data);
      F.store.save();
      return null;
    },

    getDraft: function () { return draft; },
    setDraft: function (d, now) {
      draft = d ? Object.assign({}, d, { savedAt: Date.now() }) : null;
      if (uid && akey) lsSet(DRAFTK + ck(), draft);
      clearTimeout(draftTimer);
      function push() {
        if (!loaded) return;
        if (draft) { var dd = Object.assign({}, draft); delete dd.savedAt; wanted.draft = JSON.stringify({ savedAt: draft.savedAt, draft: dd }); }
        else if (docsLast.draft !== undefined) wanted.draft = null; else delete wanted.draft;
        if (wanted.draft !== undefined) flush('draft');
      }
      if (now || !draft) push(); else draftTimer = setTimeout(push, 1500);
    },
    uid: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  };

  /* ---------- date helpers ---------- */
  F.dateKey = function (d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  };
  F.startOfWeek = function (d) {
    d = new Date(d || Date.now());
    d.setHours(0, 0, 0, 0);
    var dow = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - dow);
    return d;
  };
  F.DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  F.todayIdx = function () { return (new Date().getDay() + 6) % 7; };

  /* ---------- units ---------- */
  F.units = {
    kgToDisp: function (kg, u) { return u === 'lb' ? Math.round(kg * 2.20462 * 10) / 10 : Math.round(kg * 10) / 10; },
    dispToKg: function (v, u) { return u === 'lb' ? v / 2.20462 : v; },
    cmToFtIn: function (cm) { var tot = cm / 2.54; var ft = Math.floor(tot / 12); return { ft: ft, inch: Math.round(tot - ft * 12) }; },
    ftInToCm: function (ft, inch) { return Math.round((ft * 12 + inch) * 2.54); }
  };
  F.wLabel = function () { var p = F.store.get().profile; return p && p.units && p.units.w === 'lb' ? 'lb' : 'kg'; };
  F.fmtW = function (kg) {
    var p = F.store.get().profile;
    var u = p && p.units ? p.units.w : 'kg';
    return F.units.kgToDisp(kg, u) + ' ' + u;
  };

  /* ---------- session queries ---------- */
  F.sessionsSince = function (ts) {
    return F.store.get().sessions.filter(function (s) { return s.endedAt >= ts; });
  };
  /* Which plan day a finished session counts for: the day of the plan it was
     trained from (so Monday's plan done on Tuesday still ticks Monday), else the weekday it was done. */
  F.sessionPlanDay = function (s) {
    var prog = F.store.get().program, w = prog && s.workoutId && prog.workouts.filter(function (x) { return x.id === s.workoutId; })[0];
    if (w && typeof w.dayIdx === 'number') return w.dayIdx;
    return (new Date(s.startedAt || s.endedAt).getDay() + 6) % 7;
  };
  F.lastSetsFor = function (exId, beforeTs) {
    var sess = F.store.get().sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; });
    for (var i = 0; i < sess.length; i++) {
      if (beforeTs && sess[i].endedAt >= beforeTs) continue;
      var sets = sess[i].sets.filter(function (s) { return s.exId === exId && s.done; });
      if (sets.length) return { session: sess[i], sets: sets };
    }
    return null;
  };
  F.est1RM = function (w, r) { return r <= 1 ? w : w * (1 + r / 30); };
  F.streakWeeks = function () {
    var ss = F.store.get().sessions;
    if (!ss.length) return 0;
    var weeks = {};
    ss.forEach(function (s) { weeks[F.startOfWeek(s.endedAt).getTime()] = true; });
    var cur = F.startOfWeek();
    var n = 0;
    if (!weeks[cur.getTime()]) cur.setDate(cur.getDate() - 7);
    while (weeks[cur.getTime()]) { n++; cur.setDate(cur.getDate() - 7); }
    return n;
  };

  /* ---------- resilience: retry when back online, flush when leaving, warn on unsaved changes ---------- */
  (function () {
    function retry() { if (F.store && F.store.connected() && F.store.status().pending) F.store.retry(); }
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') retry(); });
    window.addEventListener('pagehide', retry);
    window.addEventListener('beforeunload', function (e) {
      if (F.store && F.store.status().pending) { e.preventDefault(); e.returnValue = ''; }
    });
    setInterval(function () { if (F.store && F.store.status().error && F.store.status().error.code === 'unavailable') retry(); }, 15000);
  })();
})();
