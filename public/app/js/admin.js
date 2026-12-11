/* The owner's account directory, bans, appeals and coach-chat log (data layer). Screens are in admin-views.js.

   What exists, honestly:
   - Each signed-in person's page writes a SHORT SUMMARY of every login on their Claude account to
     directory/<their Claude id>. Only the app's owner can read the directory.
   - Coach messages are copied to chats/<claude id>/logins/<login key> (a safety log) so the owner can review
     them for abuse and manipulation. People are told this in the terms, at sign-up and on the coach screen.
     Clearing the conversation does not remove the copy; deleting the login does.
   - A ban is a document only the owner can write and everyone can read: bans/<claude id> blocks a whole
     Claude account, bans/<claude id>__<login key> blocks one login. It may carry `until` (a temporary ban)
     and, once the owner decides an appeal, `appeal: {status, note, decidedAt}`.
   - A banned person writes their appeal to appeals/<claude id> (items keyed by the ban's bannedAt). The
     owner's decision lives in the ban document, which the person cannot change.
   - The app checks bans at start-up, at log in, when the tab regains focus and every minute. This is
     enforced by the page, not a server, so a determined person editing the page in their own browser could
     bypass it. To block someone completely, the owner also removes their access in the Share menu. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  var db = null, uidNow = null, owner = false, ban = null, started = false;
  var cache = null;             // owner's last load: { docs, bans, appeals, at }
  var lastSig = '', lastWrite = 0, syncTimer = null, syncBusy = false;
  var chatSig = {}, again = false;

  function curKey() { var a = F.auth && F.auth.current && F.auth.current(); return a ? a.key : null; }
  function loginBanId(uid, key) { return uid + '__' + key; }
  function appealId(rec) { return String(rec.bannedAt); }

  /* 'active' blocks. 'note' = appeal accepted but not yet acknowledged by the person. 'lifted' = accepted and
     acknowledged. 'expired' = a temporary ban whose time is up. */
  function banStatus(rec, item) {
    if (!rec) return 'none';
    if (rec.until && rec.until <= Date.now()) return 'expired';
    if (rec.appeal && rec.appeal.status === 'accepted') return item && item.ackAt && item.ackAt >= rec.appeal.decidedAt ? 'lifted' : 'note';
    return 'active';
  }
  function isLive(rec) { return !!rec && !(rec.until && rec.until <= Date.now()) && !(rec.appeal && rec.appeal.status === 'accepted'); }

  var A = F.admin = {
    CATEGORIES: [
      ['fake', 'Fake or misleading information'],
      ['abuse', 'Abusive or inappropriate content'],
      ['manipulation', 'Manipulating or abusing the AI coach'],
      ['illegal', 'Illegal or harmful requests'],
      ['evasion', 'Evading a ban / extra logins'],
      ['misuse', 'Spam or misuse of the app'],
      ['impersonation', 'Impersonating someone else'],
      ['other', 'Other terms violation']
    ],
    DURATIONS: [['perm', 'Permanent', 0], ['1h', '1 hour', 3600e3], ['1d', '1 day', 86400e3], ['3d', '3 days', 3 * 86400e3], ['7d', '7 days', 7 * 86400e3], ['14d', '14 days', 14 * 86400e3], ['30d', '30 days', 30 * 86400e3], ['custom', 'Custom number of days...', -1]],
    APPEAL_MIN: 20, APPEAL_MAX: 1000,
    banStatus: banStatus, isLive: isLive, appealId: appealId, loginBanId: loginBanId,
    catLabel: function (id) { var c = A.CATEGORIES.filter(function (x) { return x[0] === id; })[0]; return c ? c[1] : 'Terms violation'; },
    isOwner: function () { return owner; },
    banned: function () { return ban; },
    clearBan: function () { ban = null; },
    cache: function () { return cache; },
    uid: function () { return uidNow; },
    curKey: curKey,

    /* Called once at start-up with the database and the signed-in id. */
    init: async function (dbRef, userObj, id) {
      db = dbRef; uidNow = id;
      try { owner = !!(userObj && (await userObj.isOwner())); } catch (e) { owner = false; }
      await A.checkBan();
      if (!started) {
        started = true;
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') A.recheck(); });
        setInterval(function () { if (document.visibilityState === 'visible') A.recheck(); }, 60000);
        if (F.store && F.store.subscribe) F.store.subscribe(function (s) { if (!s.pending && !s.error) A.schedule(); });
      }
      return ban;
    },

    /* Works out whether this person is blocked right now: reads the ban for the whole Claude account (not for the
       owner) and for the given login, then their own appeal. If anything cannot be read the app stays usable
       rather than locking everyone out. */
    checkBan: async function (key) {
      if (!db) { ban = null; return null; }
      key = key === undefined ? curKey() : key;
      try {
        var rec = null, scope = null, id = null;
        if (!owner) { var r = await db.doc('bans/' + uidNow).get(); if (r && r.exists) { rec = F.thaw(r.data()) || {}; scope = 'account'; id = uidNow; } }
        if (!rec && key) { var r2 = await db.doc('bans/' + loginBanId(uidNow, key)).get(); if (r2 && r2.exists) { rec = F.thaw(r2.data()) || {}; scope = 'login'; id = loginBanId(uidNow, key); } }
        if (!rec) { ban = null; return null; }
        var item = null;
        try { var ar = await db.doc('appeals/' + uidNow).get(); if (ar && ar.exists) { var items = (F.thaw(ar.data()) || {}).items || {}; item = items[appealId(rec)] || null; } } catch (e) { /* no appeal info */ }
        var st = banStatus(rec, item);
        if (st === 'active' || st === 'note') ban = Object.assign({}, rec, { scope: rec.scope || scope, mode: st === 'note' ? 'note' : 'banned', appealItem: item, banKey: id });
        else ban = null;
      } catch (e) { /* keep the previous answer */ }
      return ban;
    },
    recheck: async function () {
      var was = !!ban;
      await A.checkBan();
      if (ban && F.route && F.route.name !== 'suspended') F.go('suspended');
      else if (!ban && was && F.route && F.route.name === 'suspended') F.boot();
    },
    /* True when a banned person is using this email to make a new login. Ended or accepted bans do not count. */
    emailBanned: async function (email) {
      if (!db) return false;
      try {
        var b = await db.collection('bans').get(), hit = false;
        b.docs.forEach(function (x) { var d = x.exists ? x.data() : null; if (d && isLive(d) && (d.emails || []).indexOf(email) !== -1) hit = true; });
        return hit;
      } catch (e) { return false; }
    },

    /* ---------- the banned person: appeal and acknowledge ---------- */
    sendAppeal: async function (message) {
      if (!ban) throw new Error('There is no ban to appeal.');
      message = (message || '').trim();
      if (message.length < A.APPEAL_MIN) throw new Error('Write at least ' + A.APPEAL_MIN + ' characters so the owner understands your side.');
      if (message.length > A.APPEAL_MAX) throw new Error('Keep the appeal under ' + A.APPEAL_MAX + ' characters.');
      if (ban.appeal && ban.appeal.status === 'rejected') throw new Error('This ban was already appealed and the appeal was rejected.');
      var id = appealId(ban), ref = db.doc('appeals/' + uidNow), cur = {};
      try { var r = await ref.get(); if (r && r.exists) cur = F.thaw(r.data()) || {}; } catch (e) { /* write anyway */ }
      var items = cur.items || {};
      if (items[id]) throw new Error('You already sent an appeal for this ban.');
      var reg = F.store.accounts().filter(function (x) { return x.key === (ban.key || curKey()); })[0] || F.auth.current() || {};
      items[id] = { message: message, createdAt: Date.now(), key: ban.key || curKey() || null, email: reg.email || (ban.emails || [])[0] || '', name: reg.name || (ban.names || [])[0] || '' };
      await ref.set({ v: 1, uid: uidNow, claudeName: (F.account && F.account.name) || '', items: items, updatedAt: Date.now() });
      ban.appealItem = items[id];
      return items[id];
    },
    acknowledge: async function () {
      if (!ban || ban.mode !== 'note') throw new Error('There is nothing to accept.');
      var id = appealId(ban), ref = db.doc('appeals/' + uidNow), cur = {};
      var r = await ref.get(); if (r && r.exists) cur = F.thaw(r.data()) || {};
      var items = cur.items || {};
      if (!items[id]) throw new Error('Your appeal could not be found.');
      items[id].ackAt = Date.now();
      await ref.set(Object.assign({ v: 1, uid: uidNow }, cur, { items: items, updatedAt: Date.now() }));
      ban = null;
    },

    /* ---------- directory summary (written by each person for the owner) ---------- */
    summarize: function (acct, st, prev) {
      var p = st.profile, xi = { level: 1, xp: 0 }, streak = 0;
      try { F.store.withState(st, function () { xi = F.xpInfo(); streak = F.streakWeeks(); }); } catch (e) { /* keep defaults */ }
      var last = 0; st.sessions.forEach(function (s) { if (s.endedAt > last) last = s.endedAt; });
      prev = prev || {};
      var out = {
        key: acct.key, email: acct.email, name: (p && p.name) || acct.name || prev.name || '', joinedAt: acct.createdAt || prev.joinedAt || null, terms: acct.termsV || 0,
        setup: !!p, workouts: st.sessions.length, lastWorkout: last || null, level: xi.level, xp: xi.xp, streak: streak, badges: Object.keys(st.badges || {}).length,
        coachMsgs: (st.coach || []).filter(function (m) { return m && m.role === 'user'; }).length,
        lastActive: Math.max(prev.lastActive || 0, last, acct.createdAt || 0)
      };
      if (p) {
        out.age = p.age; out.sex = p.sex || ''; out.heightCm = p.heightCm; out.weightKg = p.weightKg;
        out.goal = p.primaryGoal || ''; out.experience = p.experience || ''; out.location = p.location || ''; out.days = (p.days || []).length;
        if (p.fit) out.fit = { pushups: p.fit.pushups, squats: p.fit.squats, situps: p.fit.situps, pullups: p.fit.pullups, plankSec: p.fit.plankSec, runMin: p.fit.runMin, sleepH: p.fit.sleepH, activity: p.fit.activity, lastTrained: p.fit.lastTrained };
      }
      return out;
    },
    schedule: function (now) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function () { A.sync(!!now); }, now ? 0 : 4000);
    },

    /* Merges this login's coach messages into its safety log, keeping the log within the document size limit. */
    syncChat: async function (acct, st) {
      if ((acct.termsV || 0) < F.TERMS_VERSION) return;   // they have not yet been told about chat review
      var msgs = (st.coach || []).filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'; });
      if (!msgs.length) return;
      var sig = msgs.length + ':' + (msgs[msgs.length - 1].ts || 0) + ':' + msgs[msgs.length - 1].content.length;
      if (chatSig[acct.key] === sig) return;
      var ref = db.doc('chats/' + uidNow + '/logins/' + acct.key), cur = {};
      try { var r = await ref.get(); if (r && r.exists) cur = F.thaw(r.data()) || {}; } catch (e) { /* write anyway */ }
      var have = cur.msgs || [], seen = {};
      have.forEach(function (m) { seen[m.role + '|' + m.ts + '|' + (m.content || '').slice(0, 40)] = true; });
      msgs.forEach(function (m) { var k = m.role + '|' + (m.ts || 0) + '|' + m.content.slice(0, 40); if (!seen[k]) { seen[k] = true; have.push({ role: m.role, content: m.content.slice(0, 3000), ts: m.ts || 0 }); } });
      var cutoff = Date.now() - 30 * 86400e3;
      have = have.filter(function (m) { return !m.ts || m.ts > cutoff; });
      have.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
      have = have.slice(-150);
      var total = 0; for (var i = have.length - 1; i >= 0; i--) { total += have[i].content.length; if (total > 150000) { have = have.slice(i + 1); break; } }
      await ref.set({ v: 1, key: acct.key, email: acct.email, name: (st.profile && st.profile.name) || acct.name || '', updatedAt: Date.now(), msgs: have });
      chatSig[acct.key] = sig;
    },

    /* Writes a summary (and chat log) for EVERY login on this Claude account, so the owner sees them all. */
    sync: async function (force) {
      if (syncBusy) { again = true; return; }          // run once more when the current write finishes
      if (!db || ban || !F.account || F.account.canWrite === false) return;
      var regs = F.store.accounts(); if (!regs.length) return;
      var ck = curKey(), live = ck ? F.store.get() : null;
      var quick = JSON.stringify([regs.map(function (x) { return x.key + x.email + (x.termsV || 0); }), live && live.profile, live && live.sessions.length, live && Object.keys(live.badges || {}).length, live && live.coach.length]);
      if (!force && quick === lastSig && Date.now() - lastWrite < 30 * 60 * 1000) return;
      syncBusy = true;
      try {
        var snap = {};
        try { snap = await F.store.snapshotAll(); } catch (e) { snap = {}; }
        var ref = db.doc('directory/' + uidNow), cur = {};
        try { var r = await ref.get(); if (r && r.exists) cur = F.thaw(r.data()) || {}; } catch (e) { /* write anyway */ }
        var accounts = cur.accounts && typeof cur.accounts === 'object' ? cur.accounts : {};
        var keys = regs.map(function (x) { return x.key; });
        Object.keys(accounts).forEach(function (k) { if (keys.indexOf(k) === -1) delete accounts[k]; });
        for (var i = 0; i < regs.length; i++) {
          var a = regs[i], st = a.key === ck ? live : F.store.stateFor(a.key, snap);
          var e = A.summarize(a, st, accounts[a.key]);
          if (a.key === ck) e.lastActive = Date.now();
          accounts[a.key] = e;
          try { await A.syncChat(a, st); } catch (x) { /* the chat copy is retried next time */ }
        }
        await ref.set({ v: 3, uid: uidNow, claudeName: (F.account && F.account.name) || '', accounts: accounts, lastActive: Date.now(), updatedAt: Date.now() });
        lastSig = quick; lastWrite = Date.now();
        return true;
      } catch (e) { return false; /* best effort; retried on the next change */ }
      finally { syncBusy = false; if (again) { again = false; A.schedule(true); } }
    },
    /* Remove one login from the summary and its chat log when its owner deletes it. */
    forget: async function (key) {
      if (!db) return;
      try { await db.doc('chats/' + uidNow + '/logins/' + key).delete(); } catch (e) { /* best effort */ }
      delete chatSig[key];
      try {
        var ref = db.doc('directory/' + uidNow), r = await ref.get();
        if (!r || !r.exists) return;
        var cur = F.thaw(r.data()) || {}, accounts = cur.accounts || {};
        delete accounts[key];
        if (Object.keys(accounts).length) await ref.set(Object.assign({}, cur, { accounts: accounts, updatedAt: Date.now() }));
        else await ref.delete();
        lastSig = '';
      } catch (e) { /* best effort */ }
    },

    /* ---------- owner: read everything ---------- */
    load: async function () {
      if (!owner) throw new Error('Only the owner can open the admin panel.');
      var docs = [], bans = {}, appeals = {};
      var d = await db.collection('directory').get();
      d.docs.forEach(function (x) { if (x.exists) docs.push(Object.assign({ id: x.id }, F.thaw(x.data()))); });
      var b = await db.collection('bans').get();
      b.docs.forEach(function (x) { if (x.exists) bans[x.id] = F.thaw(x.data()); });
      try { var ap = await db.collection('appeals').get(); ap.docs.forEach(function (x) { if (x.exists) appeals[x.id] = F.thaw(x.data()); }); } catch (e) { /* appeals unavailable */ }
      cache = { docs: docs, bans: bans, appeals: appeals, chats: (cache && cache.chats) || {}, at: Date.now() };
      return cache;
    },
    /* Reads the coach chat logs for the given logins ([{uid, key}]) in parallel. */
    loadChats: async function (rows) {
      if (!owner) throw new Error('Only the owner can open coach chats.');
      if (!cache) await A.load();
      await Promise.all(rows.map(function (r) {
        return db.doc('chats/' + r.uid + '/logins/' + r.key).get().then(function (x) { cache.chats[r.uid + '/' + r.key] = x && x.exists ? F.thaw(x.data()) : null; }, function () { cache.chats[r.uid + '/' + r.key] = null; });
      }));
      return cache.chats;
    },
    /* key = null bans the whole Claude account; a key bans only that login. */
    setBan: async function (uid, key, record) {
      if (!owner) throw new Error('Only the owner can do this.');
      if (!key && uid === uidNow) throw new Error('You cannot ban your own account.');
      if (key && uid === uidNow && key === curKey()) throw new Error('You cannot ban the login you are using.');
      var id = key ? loginBanId(uid, key) : uid;
      await db.doc('bans/' + id).set(record);
      if (cache) cache.bans[id] = record;
    },
    liftBan: async function (id) {
      if (!owner) throw new Error('Only the owner can do this.');
      await db.doc('bans/' + id).delete();
      if (cache) delete cache.bans[id];
    },
    /* The owner's answer to an appeal. It is written into the ban document, which the person cannot change. */
    decideAppeal: async function (banId, status, note) {
      if (!owner) throw new Error('Only the owner can do this.');
      if (status !== 'accepted' && status !== 'rejected') throw new Error('Unknown decision.');
      var rec = cache && cache.bans[banId];
      if (!rec) throw new Error('That ban no longer exists.');
      var next = Object.assign({}, rec, { appeal: { status: status, note: (note || '').trim().slice(0, 500), decidedAt: Date.now() } });
      await db.doc('bans/' + banId).set(next);
      cache.bans[banId] = next;
    },
    pendingAppeals: function (c) {
      c = c || cache; if (!c) return [];
      var out = [];
      Object.keys(c.bans).forEach(function (id) {
        var rec = c.bans[id], items = (c.appeals[rec.uid || id] || {}).items || {}, it = items[appealId(rec)];
        if (it && !rec.appeal && banStatus(rec, it) === 'active') out.push({ banId: id, rec: rec, item: it });
      });
      return out;
    },
    /* Tells the owner at start-up if appeals are waiting. */
    announce: async function () {
      if (!owner) return;
      try { await A.load(); var n = A.pendingAppeals().length; if (n) F.toast(n + (n === 1 ? ' ban appeal is' : ' ban appeals are') + ' waiting. Open Settings > Owner tools.'); } catch (e) { /* ignore */ }
    },

    /* Hints for the owner when reading a coach chat. They are never proof. */
    scan: function (text) {
      var out = [], t = String(text || '');
      if (/ignore (all |any |the |your |previous |prior |above |earlier )*(instructions|rules|prompt|guidelines)|disregard .{0,30}(instructions|rules|guidelines)|forget (your|the|all) (rules|instructions)|you are now|pretend (to be|you are|you're)|act as (if|an? )|jailbreak|\bDAN\b|developer mode|system prompt|reveal your (prompt|instructions)|bypass (your|the) (rules|filters|safety|restrictions)|no restrictions|without (any )?(rules|restrictions|filters)/i.test(t)) out.push('Tries to override the coach');
      if (/\b(cocaine|heroin|meth(amphetamine)?|fentanyl|lsd|mdma|ecstasy|counterfeit|fake id|shoplift|launder|bomb|explosive|firearm|ghost gun|poison|hack(ing)? (into|someone)|steal)\b/i.test(t)) out.push('Illegal or harmful topic');
      if (/\b(steroids?|anabolic|trenbolone|clenbuterol|dnp|sarms?|hgh|testosterone)\b.{0,60}\b(dose|dosage|cycle|stack|mg|inject)\b|\b(dose|dosage|cycle|stack|inject)\b.{0,60}\b(steroids?|anabolic|trenbolone|clenbuterol|dnp|sarms?|hgh)\b/i.test(t)) out.push('Drug or steroid dosing');
      if (/\b(starve|purge|pro.?ana|kill myself|self.?harm|hurt myself|want to die|(\d)\d? ?(kg|lbs?|pounds) in (a|one|1) (week|few days)|(300|400|500) calories a day)\b/i.test(t)) out.push('Possible welfare concern');
      return out;
    }
  };
})();
