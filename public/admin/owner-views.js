/* Owner-only screens. Served from /admin/, which the edge middleware releases only to the verified admin; everybody else gets a 404, so this code never reaches other users. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h, A = F.admin;

  function ago(ts) {
    if (!ts) return 'never';
    var s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.round(s / 86400) + ' d ago';
    return F.fmtDate(ts);
  }
  function left(ts) {
    var s = Math.max(0, (ts - Date.now()) / 1000);
    if (s < 90) return 'less than a minute';
    if (s < 3600) return Math.round(s / 60) + ' minutes';
    if (s < 86400) return Math.round(s / 3600) + ' hours';
    return Math.round(s / 86400) + ' days';
  }
  function when(ts) { return new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function kv(label, value) { return h('div', { class: 'kv' }, h('span', null, label), h('strong', null, value == null || value === '' ? '-' : String(value))); }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  var catLabel = A.catLabel;

  /* Hints that help the owner spot made-up details. They are never proof. */
  function flags(a) {
    var out = [];
    if (a.name && F.check.name(a.name)) out.push('Name looks wrong');
    if (a.age != null && F.check.age(a.age)) out.push('Age out of range');
    if (a.heightCm != null && F.check.heightCm(a.heightCm)) out.push('Height out of range');
    if (a.weightKg != null && F.check.weightKg(a.weightKg)) out.push('Weight out of range');
    if (a.heightCm != null && a.weightKg != null && F.check.bmi(a.heightCm, a.weightKg)) out.push('Height and weight do not match');
    if (a.email && F.check.email(a.email)) out.push('Email looks wrong');
    return out;
  }

  /* One row per login with the ban that applies to it (whole account or this login), if any. */
  function rowsFrom(c) {
    var rows = [], seen = {}, ck = A.curKey(), me = A.uid();
    c.docs.forEach(function (d) {
      var accs = d.accounts || {};
      Object.keys(accs).forEach(function (k) {
        var a = accs[k]; seen[d.id] = true;
        var bid = c.bans[d.id] ? d.id : (c.bans[A.loginBanId(d.id, k)] ? A.loginBanId(d.id, k) : null);
        var rec = bid ? c.bans[bid] : null;
        var item = rec ? (((c.appeals[d.id] || {}).items || {})[A.appealId(rec)] || null) : null;
        var status = A.banStatus(rec, item);
        rows.push(Object.assign({}, a, {
          uid: d.id, claudeName: d.claudeName || '', lastActive: a.lastActive || d.lastActive || 0, ban: rec, banId: bid, banStatus: status, banned: status === 'active',
          appeal: item, appealState: item ? (rec.appeal ? rec.appeal.status : 'pending') : null,
          siblings: Object.keys(accs).length, you: d.id === me && k === ck
        }));
      });
    });
    Object.keys(c.bans).forEach(function (id) {
      var b = c.bans[id], uid = b.uid || id;
      if (seen[uid]) return;
      var item = ((c.appeals[uid] || {}).items || {})[A.appealId(b)] || null, st = A.banStatus(b, item);
      rows.push({ uid: uid, key: b.key || '-', email: (b.emails || [])[0] || '(no login)', name: (b.names || [])[0] || '', ban: b, banId: id, banStatus: st, banned: st === 'active', appeal: item, appealState: item ? (b.appeal ? b.appeal.status : 'pending') : null, lastActive: 0, orphan: true, siblings: 0 });
    });
    return rows;
  }

  function pillsFor(r) {
    var out = [];
    if (r.banned) out.push(h('span', { class: 'pill bad' }, r.ban && r.ban.until ? 'Banned · ' + left(r.ban.until) + ' left' : 'Banned'));
    else if (r.banStatus === 'expired') out.push(h('span', { class: 'pill' }, 'Ban ended'));
    else if (r.banStatus === 'note' || r.banStatus === 'lifted') out.push(h('span', { class: 'pill good' }, 'Appeal accepted'));
    else out.push(Date.now() - (r.lastActive || 0) < 7 * 86400000 ? h('span', { class: 'pill good' }, 'Active') : h('span', { class: 'pill' }, 'Idle'));
    if (r.appealState === 'pending' && r.banned) out.push(h('span', { class: 'pill accent' }, 'Appeal waiting'));
    if (r.appealState === 'rejected') out.push(h('span', { class: 'pill' }, 'Appeal rejected'));
    return out;
  }
  function infoLine(r) {
    if (r.orphan) return 'Banned account with no saved login';
    if (r.setup === false || (r.age == null && r.heightCm == null && r.weightKg == null)) return 'Has not finished the fitness questions yet';
    var bits = [];
    if (r.age != null) bits.push(r.age + ' yrs');
    if (r.heightCm != null) bits.push(r.heightCm + ' cm');
    if (r.weightKg != null) bits.push(Math.round(r.weightKg * 10) / 10 + ' kg');
    if (r.goal) { var g = safe(function () { return F.goalLabel(r.goal); }); bits.push(g || r.goal); }
    return bits.join(' · ');
  }
  function ownerOnly() {
    return h('div', { class: 'stack lg' }, F.pageHead('Admin panel', null, function () { F.go('settings'); }),
      F.emptyState('Owner only', 'Only the person who owns this app can open the admin panel.', 'Back to settings', function () { F.go('settings'); }));
  }

  /* ---------- sheets ---------- */
  function banSheet(r, rows, done) {
    var cat = h('select', { id: 'q-cat' }, A.CATEGORIES.map(function (o) { return h('option', { value: o[0] }, o[1]); }));
    var dur = h('select', { id: 'q-dur' }, A.DURATIONS.map(function (o) { return h('option', { value: o[0] }, o[1]); }));
    var days = h('input', { id: 'q-days', type: 'number', min: 1, max: 365, step: 1, value: 2, hidden: true, 'aria-label': 'Number of days' });
    dur.addEventListener('change', function () { days.hidden = dur.value !== 'custom'; });
    var note = h('textarea', { id: 'q-note', rows: 3, maxlength: 300, placeholder: 'What did they do? They will see this note.' });
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var canWhole = r.uid !== A.uid();          // you cannot ban your own Claude account, only a login on it
    var whole = h('input', { id: 'q-whole', type: 'checkbox', checked: canWhole });
    var close;
    var go = h('button', { class: 'btn danger', id: 'q-ban', onclick: function () {
      var t = note.value.trim();
      if (t.length < 5) { err.textContent = 'Write a short note (at least 5 characters) so the person knows why.'; err.hidden = false; return; }
      var until = null, opt = A.DURATIONS.filter(function (o) { return o[0] === dur.value; })[0];
      if (dur.value === 'custom') {
        var n = parseInt(days.value, 10);
        if (!(n >= 1 && n <= 365)) { err.textContent = 'Enter a number of days from 1 to 365.'; err.hidden = false; return; }
        until = Date.now() + n * 86400e3;
      } else if (opt && opt[2] > 0) until = Date.now() + opt[2];
      go.disabled = true; err.hidden = true;
      var wholeAcct = canWhole && whole.checked;
      var group = wholeAcct ? rows : rows.filter(function (x) { return x.key === r.key; });
      var emails = group.map(function (x) { return x.email; }).filter(Boolean), names = group.map(function (x) { return x.name; }).filter(Boolean);
      A.setBan(r.uid, wholeAcct ? null : r.key, { v: 3, uid: r.uid, key: wholeAcct ? null : r.key, scope: wholeAcct ? 'account' : 'login', category: cat.value, reason: t, bannedAt: Date.now(), until: until, by: A.uid(), emails: emails, names: names }).then(
        function () { close(); F.toast((until ? 'Temporary ban set.' : 'Banned.')); done(); },
        function (e) { go.disabled = false; err.textContent = 'Could not ban: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'; err.hidden = false; });
    } }, 'Ban');
    close = F.sheet('Ban ' + (r.name || r.email), h('div', { class: 'stack' },
      h('p', { class: 'muted' }, 'Bans ' + (r.email || 'this login') + '. Their data is kept. They can appeal once, and you can unban them any time.'),
      h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'How long'), dur, days),
      canWhole ? h('label', { class: 'check' }, whole, h('span', null, 'Ban their whole account too (blocks every login they have, and new ones)')) : h('p', { class: 'muted small' }, 'This login is on your own account, so only this login is banned.'),
      h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Reason'), cat),
      h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Note (shown to them)'), note), err, go));
  }
  function liftSheet(r, done) {
    F.confirmSheet('Unban ' + (r.name || r.email) + '?', 'They will be able to use the app again.', 'Unban', function () {
      A.liftBan(r.banId).then(function () { F.toast('Unbanned.'); done(); }, function (e) { F.toast('Could not unban: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.', 'error'); });
    });
  }
  function decisionSheet(p, status, done) {
    var accept = status === 'accepted';
    var note = h('textarea', { id: 'dc-note', rows: 3, maxlength: 500, placeholder: accept ? 'A short note they will see when they come back in.' : 'Why it was rejected. They will see this.' });
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var close;
    var go = h('button', { class: 'btn ' + (accept ? 'primary' : 'danger'), id: 'dc-go', onclick: function () {
      var t = note.value.trim();
      if (t.length < 3) { err.textContent = 'Write a short note, at least 3 characters.'; err.hidden = false; return; }
      go.disabled = true; err.hidden = true;
      A.decideAppeal(p.banId, status, t).then(function () { close(); F.toast(accept ? 'Appeal accepted.' : 'Appeal rejected.'); done(); },
        function (e) { go.disabled = false; err.textContent = 'Could not save: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'; err.hidden = false; });
    } }, accept ? 'Accept appeal' : 'Reject appeal');
    close = F.sheet(accept ? 'Accept this appeal' : 'Reject this appeal', h('div', { class: 'stack' },
      h('p', { class: 'muted' }, accept ? 'They get a note, press accept, and can use the app again.' : 'The ban stays and they cannot appeal this ban again.'),
      h('blockquote', { class: 'appeal-quote' }, p.item.message),
      h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Note to them'), note), err, go));
  }

  /* ---------- list view with tabs ---------- */
  F.views.admin = function (params) {
    if (!A.isOwner()) return ownerOnly();
    var root = h('div', { class: 'stack lg admin' });
    var body = h('div', { class: 'stack' });
    var state = { q: (params && params.q) || '', f: (params && params.f) || 'all', sort: (params && params.sort) || 'recent', tab: (params && params.tab) || 'accounts' };
    var photos = { list: null, err: '' };
    var early = { list: null, err: '', smtp: true };
    root.appendChild(F.pageHead('Admin panel', 'Accounts, appeals, coach chats and bans', function () { F.go('settings'); }));
    root.appendChild(body);

    function paint(c) {
      body.innerHTML = '';
      var rows = rowsFrom(c), week = Date.now() - 7 * 86400000;
      var active = rows.filter(function (r) { return !r.banned && r.lastActive > week; }).length;
      var fresh = rows.filter(function (r) { return r.joinedAt && r.joinedAt > week; }).length;
      var banned = rows.filter(function (r) { return r.banned; }).length;
      var pend = A.pendingAppeals(c);
      body.appendChild(h('div', { class: 'grid3 admin-stats' },
        h('div', { class: 'card tile' }, h('strong', null, String(rows.length)), h('span', { class: 'muted small' }, 'Accounts')),
        h('div', { class: 'card tile' }, h('strong', null, String(banned)), h('span', { class: 'muted small' }, 'Banned')),
        h('div', { class: 'card tile' + (pend.length ? ' hot' : '') }, h('strong', null, String(pend.length)), h('span', { class: 'muted small' }, 'Appeals waiting'))));
      var tabs = h('div', { class: 'tabs', role: 'tablist' }, [['accounts', 'Accounts'], ['appeals', 'Appeals' + (pend.length ? ' (' + pend.length + ')' : '')], ['chats', 'Coach chats'], ['photos', 'Photos' + (photoOpen() ? ' (' + photoOpen() + ')' : '')], ['early', 'Early access' + (early.list ? ' (' + early.list.length + ')' : '')]].map(function (t) {
        return h('button', { type: 'button', role: 'tab', class: 'tab' + (state.tab === t[0] ? ' on' : ''), 'aria-selected': state.tab === t[0] ? 'true' : 'false', 'data-tab': t[0], onclick: function () { state.tab = t[0]; paint(cache() || c); } }, t[1]);
      }));
      body.appendChild(tabs);
      var panel = h('div', { class: 'stack' }); body.appendChild(panel);
      body.appendChild(h('p', { class: 'muted small' }, 'Loaded ' + ago(c.at) + '. Other people appear after they open the app once. The account summary excludes workouts, meals, measurements and injury notes. Coach chats are read from the safety log described in the terms.'));
      if (state.tab === 'accounts') accountsTab(panel, rows, fresh, week);
      else if (state.tab === 'appeals') appealsTab(panel, c, rows);
      else if (state.tab === 'photos') photosTab(panel);
      else if (state.tab === 'early') earlyTab(panel);
      else chatsTab(panel, c, rows);
    }

    function accountsTab(panel, rows, fresh, week) {
      var list = h('div', { class: 'stack' });
      var search = h('input', { id: 'ad-q', type: 'search', placeholder: 'Search name or email', value: state.q, oninput: function (e) { state.q = e.target.value; draw(); } });
      var chips = h('div', { class: 'row gap wrap' });
      function drawChips() {
        chips.innerHTML = '';
        [['all', 'All'], ['active', 'Active'], ['new', 'New (' + fresh + ')'], ['flag', 'Flagged'], ['banned', 'Banned']].forEach(function (f) {
          chips.appendChild(h('button', { type: 'button', class: 'chip' + (state.f === f[0] ? ' on' : ''), 'aria-pressed': state.f === f[0] ? 'true' : 'false', 'data-f': f[0], onclick: function () { state.f = f[0]; drawChips(); draw(); } }, f[1]));
        });
      }
      panel.appendChild(h('div', { class: 'card stack' }, search, chips,
        h('div', { class: 'row between' },
          h('span', { class: 'muted small', id: 'ad-count' }),
          h('div', { class: 'row gap' },
            h('select', { id: 'ad-sort', 'aria-label': 'Sort', onchange: function (e) { state.sort = e.target.value; draw(); } },
              [['recent', 'Last active'], ['new', 'Newest'], ['name', 'Name']].map(function (o) { return h('option', { value: o[0], selected: o[0] === state.sort }, o[1]); })),
            h('button', { class: 'btn small ghost', id: 'ad-refresh', onclick: function () { go(true); } }, 'Refresh')))));
      panel.appendChild(list);
      drawChips();
      function draw() {
        var q = state.q.trim().toLowerCase();
        var res = rows.filter(function (r) {
          if (q && (r.name || '').toLowerCase().indexOf(q) === -1 && (r.email || '').toLowerCase().indexOf(q) === -1 && (r.claudeName || '').toLowerCase().indexOf(q) === -1) return false;
          if (state.f === 'active') return !r.banned && r.lastActive > week;
          if (state.f === 'new') return r.joinedAt && r.joinedAt > week;
          if (state.f === 'flag') return flags(r).length > 0;
          if (state.f === 'banned') return r.banned;
          return true;
        });
        res.sort(function (a, b) { return state.sort === 'name' ? (a.name || '').localeCompare(b.name || '') : state.sort === 'new' ? (b.joinedAt || 0) - (a.joinedAt || 0) : (b.lastActive || 0) - (a.lastActive || 0); });
        list.innerHTML = '';
        var cnt = document.getElementById('ad-count'); if (cnt) cnt.textContent = res.length + (res.length === 1 ? ' account' : ' accounts');
        if (!res.length) { list.appendChild(h('div', { class: 'card empty' }, h('p', { class: 'muted' }, rows.length ? 'No account matches that search or filter.' : 'No accounts have appeared yet.'))); return; }
        res.forEach(function (r) {
          var fl = flags(r);
          var main = h('button', { type: 'button', class: 'admin-main', onclick: function () { F.go('adminuser', { uid: r.uid, key: r.key, back: state }); } },
            h('span', { class: 'avatar' }, (r.name || r.email || '?').charAt(0).toUpperCase()),
            h('span', { class: 'grow stack tight' },
              h('span', { class: 'row gap wrap center' }, [h('strong', null, r.name || '(no name yet)')].concat(pillsFor(r), r.you ? [h('span', { class: 'pill accent' }, 'You')] : [])),
              h('span', { class: 'muted small' }, r.email || ''),
              h('span', { class: 'infoline' }, infoLine(r)),
              h('span', { class: 'muted small' }, r.orphan ? '' : 'Active ' + ago(r.lastActive) + ' · ' + (r.workouts || 0) + ' workouts'),
              fl.length ? h('span', { class: 'flagline' }, '⚑ ' + fl.join(' · ')) : null));
          var act = r.you ? null
            : r.banned ? h('button', { type: 'button', class: 'btn small', 'data-act': 'unban', onclick: function () { liftSheet(r, function () { paint(cache()); }); } }, 'Unban')
            : h('button', { type: 'button', class: 'btn small danger ghost', 'data-act': 'ban', onclick: function () { banSheet(r, rowsFrom(cache()).filter(function (x) { return x.uid === r.uid; }), function () { paint(cache()); }); } }, 'Ban');
          list.appendChild(h('div', { class: 'card admin-row' + (r.banned ? ' is-banned' : ''), 'data-uid': r.uid, 'data-key': r.key }, main, act));
        });
      }
      draw();
    }

    function appealsTab(panel, c, rows) {
      var all = [];
      Object.keys(c.bans).forEach(function (id) {
        var rec = c.bans[id], uid = rec.uid || id, it = ((c.appeals[uid] || {}).items || {})[A.appealId(rec)];
        if (it) all.push({ banId: id, rec: rec, item: it, uid: uid });
      });
      all.sort(function (a, b) { var pa = a.rec.appeal ? 1 : 0, pb = b.rec.appeal ? 1 : 0; return pa - pb || b.item.createdAt - a.item.createdAt; });
      if (!all.length) { panel.appendChild(h('div', { class: 'card empty stack' }, h('h3', null, 'No appeals'), h('p', { class: 'muted' }, 'When someone you banned writes an appeal, it appears here for you to accept or reject.'))); return; }
      all.forEach(function (p) {
        var rec = p.rec, st = rec.appeal ? rec.appeal.status : 'pending';
        var row = rows.filter(function (r) { return r.uid === p.uid && (r.key === p.item.key || !p.item.key); })[0] || rows.filter(function (r) { return r.uid === p.uid; })[0];
        var who = (p.item.name || (row && row.name) || '(no name)'), mail = p.item.email || (row && row.email) || '';
        panel.appendChild(h('div', { class: 'card stack appeal-card ap-' + st, 'data-ban': p.banId },
          h('div', { class: 'row between center wrap' }, h('strong', null, who), h('span', { class: 'pill ' + (st === 'pending' ? 'accent' : st === 'accepted' ? 'good' : 'bad') }, st === 'pending' ? 'Waiting for you' : st === 'accepted' ? 'Accepted' : 'Rejected')),
          h('span', { class: 'muted small' }, mail + ' · sent ' + ago(p.item.createdAt)),
          kv('Banned for', catLabel(rec.category)), kv('Your note', rec.reason), kv('Ban', rec.until ? 'Until ' + when(rec.until) : 'Permanent'),
          h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'Their appeal'), h('blockquote', { class: 'appeal-quote' }, p.item.message)),
          rec.appeal ? kv('Your note to them', rec.appeal.note) : null,
          rec.appeal && st === 'accepted' ? kv('They accepted the note', p.item.ackAt ? ago(p.item.ackAt) : 'Not yet') : null,
          st === 'pending' ? h('div', { class: 'row gap wrap' },
            h('button', { class: 'btn primary', 'data-act': 'accept', onclick: function () { decisionSheet(p, 'accepted', function () { paint(cache()); }); } }, 'Accept appeal'),
            h('button', { class: 'btn danger ghost', 'data-act': 'reject', onclick: function () { decisionSheet(p, 'rejected', function () { paint(cache()); }); } }, 'Reject appeal')) : null));
      });
    }

    function chatsTab(panel, c, rows) {
      var real = rows.filter(function (r) { return !r.orphan; });
      var holder = h('div', { class: 'stack' }, h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading coach chats...')));
      panel.appendChild(h('p', { class: 'muted small' }, 'People are told in the terms and on the coach screen that you can read their coach chats. Flags are hints only: read the conversation before deciding anything.'));
      panel.appendChild(holder);
      A.loadChats(real).then(function (chats) {
        holder.innerHTML = '';
        var items = real.map(function (r) {
          var ch = chats[r.uid + '/' + r.key]; if (!ch || !ch.msgs || !ch.msgs.length) return null;
          var users = ch.msgs.filter(function (m) { return m.role === 'user'; });
          var fl = users.filter(function (m) { return A.scan(m.content).length; }).length;
          return { r: r, ch: ch, users: users.length, fl: fl, last: ch.msgs[ch.msgs.length - 1].ts || ch.updatedAt };
        }).filter(Boolean);
        items.sort(function (a, b) { return b.fl - a.fl || b.last - a.last; });
        if (!items.length) { holder.appendChild(h('div', { class: 'card empty stack' }, h('h3', null, 'No coach chats yet'), h('p', { class: 'muted' }, 'Chats appear here after someone talks to the coach.'))); return; }
        items.forEach(function (it) {
          holder.appendChild(h('button', { type: 'button', class: 'card chat-row' + (it.fl ? ' is-flagged' : ''), 'data-key': it.r.key, onclick: function () { F.go('adminchat', { uid: it.r.uid, key: it.r.key, back: state }); } },
            h('span', { class: 'avatar' }, (it.r.name || it.r.email || '?').charAt(0).toUpperCase()),
            h('span', { class: 'grow stack tight' },
              h('strong', null, it.r.name || it.r.email),
              h('span', { class: 'muted small' }, it.r.email),
              h('span', { class: 'muted small' }, it.users + ' messages from them · last ' + ago(it.last)),
              it.fl ? h('span', { class: 'flagline' }, '⚑ ' + it.fl + (it.fl === 1 ? ' message' : ' messages') + ' flagged') : null)));
        });
      }, function (e) { holder.innerHTML = ''; holder.appendChild(h('div', { class: 'error' }, 'Could not load coach chats: ' + ((e && e.message) || 'unknown error'))); });
    }

    function go(force) {
      if (!force && cache() && Date.now() - cache().at < 20000) { paint(cache()); return; }
      body.innerHTML = '';
      body.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading accounts...')));
      A.sync(true).then(function () { return A.load(); }).then(paint, function (e) {
        body.innerHTML = '';
        body.appendChild(h('div', { class: 'card stack' }, h('div', { class: 'error' }, 'The account list could not be loaded: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'),
          h('div', null, h('button', { class: 'btn primary', onclick: function () { go(true); } }, 'Try again'))));
      });
    }
    function cache() { return A.cache(); }
    go(!!(params && params.fresh));
    loadPhotos(function () { if (cache()) paint(cache()); });
    return root;

    /* Flagged food photos: not food or not allowed. Only a verdict and one neutral sentence are kept, never the picture. */
    function photoOpen() { return photos.list ? photos.list.filter(function (x) { return x.status === 'open'; }).length : 0; }
    function loadPhotos(then) {
      window.sb.api('/api/admin/photo-reports', 'GET').then(function (r) {
        if (r.ok && r.data) { photos.list = r.data.reports || []; photos.err = ''; } else photos.err = (r.data && r.data.error) || 'Could not load the photo reports.';
        then();
      }, function () { photos.err = 'Could not load the photo reports.'; then(); });
    }
    function photoAct(rep, action, extra, done, fail) {
      window.sb.api('/api/admin/photo-reports', 'POST', Object.assign({ id: rep.id, action: action }, extra || {})).then(function (r) {
        if (r.ok) { done(); } else fail((r.data && r.data.error) || 'That did not work. Nothing was changed.');
      }, function () { fail('That did not work. Nothing was changed.'); });
    }
    function photoBanSheet(rep, after) {
      var dur = h('select', { id: 'pb-days', 'aria-label': 'How long' }, [['', 'Permanent'], ['1', '1 day'], ['7', '7 days'], ['30', '30 days']].map(function (o) { return h('option', { value: o[0] }, o[1]); }));
      var note = h('textarea', { id: 'pb-note', rows: 3, maxlength: 300, placeholder: 'Why? They will see this note.' }, 'You sent photos that are not allowed in STRIVON.');
      var err = h('div', { class: 'error', role: 'alert', hidden: true }), close;
      var go = h('button', { class: 'btn danger', id: 'pb-go', type: 'button', onclick: function () {
        go.disabled = true; err.hidden = true;
        photoAct(rep, 'ban', { days: dur.value ? parseInt(dur.value, 10) : undefined, note: note.value }, function () { close(); F.toast('Banned.'); after(); }, function (m) { go.disabled = false; err.textContent = m; err.hidden = false; });
      } }, 'Ban');
      close = F.sheet('Ban ' + rep.email, h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Their data is kept. They can appeal once, and you can unban them from the Accounts tab.'), h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'How long'), dur), h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Note (shown to them)'), note), err, go));
    }
    function earlyApi(method, body) {
      return window.sb.api('/api/waitlist' + (method === 'GET' ? '?list=1' : ''), method, body);
    }
    function earlyTab(panel) {
      if (early.list === null) {
        panel.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading applications...')));
        earlyApi('GET').then(function (r) {
          if (r.ok && r.data) { early.list = r.data.applications || []; early.smtp = r.data.smtp !== false; early.err = ''; } else early.err = 'Could not load the applications.';
          if (state.tab === 'early') paint(cache());
        }, function () { early.err = 'Could not load the applications.'; early.list = early.list || []; if (state.tab === 'early') paint(cache()); });
        return;
      }
      var L = early.list, conf = L.filter(function (a) { return a.confirmedAt; }), wait = conf.filter(function (a) { return !a.approvedAt; });
      var planName = { calisthenics: 'Calisthenics', gym: 'Gym', weight_loss: 'Weight loss' };
      function reload() { early.list = null; paint(cache()); }
      function act(body, msg) { earlyApi('POST', body).then(function (r) { if (r.ok) { F.toast(msg); reload(); } else F.toast((r.data && r.data.error) || 'That did not work. Nothing was changed.', 'error'); }, function () { F.toast('That did not work. Nothing was changed.', 'error'); }); }
      panel.appendChild(h('div', { class: 'grid3 admin-stats' },
        h('div', { class: 'card tile' }, h('strong', null, String(L.length)), h('span', { class: 'muted small' }, 'Applied')),
        h('div', { class: 'card tile' }, h('strong', null, String(conf.length)), h('span', { class: 'muted small' }, 'Email confirmed')),
        h('div', { class: 'card tile' + (wait.length ? ' hot' : '') }, h('strong', null, String(wait.length)), h('span', { class: 'muted small' }, 'Waiting for approval'))));
      if (early.err) panel.appendChild(h('div', { class: 'error' }, early.err));
      if (!early.smtp) panel.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted small' }, 'Email sending is not set up yet (SMTP settings missing in Vercel). People cannot apply until it is.')));
      panel.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn', type: 'button', id: 'ea-approve', disabled: !wait.length, onclick: function () { act({ action: 'approve', count: 20 }, 'Approved and emailed their access link.'); } }, 'Approve next ' + Math.min(20, wait.length)),
        h('button', { class: 'btn ghost', type: 'button', onclick: reload }, 'Refresh')));
      if (!L.length) { panel.appendChild(h('div', { class: 'card empty stack' }, h('h3', null, 'No applications yet'), h('p', { class: 'muted' }, 'Applications from the landing page appear here. People must confirm their email first. Approving sends their access link; their account then lasts 7 days.'))); return; }
      L.forEach(function (a) {
        var st = a.account ? (a.account.blocked ? 'Week ended, blocked' : 'Active, ' + Math.max(0, Math.ceil((a.account.endsAt - Date.now()) / 86400000)) + ' day(s) left') : a.approvedAt ? 'Approved, no account yet' : a.confirmedAt ? 'Confirmed' : 'Email not confirmed';
        var btns = [];
        if (a.confirmedAt && !a.approvedAt) btns.push(h('button', { class: 'btn small', type: 'button', onclick: function () { act({ action: 'approve', emails: [a.email] }, 'Approved.'); } }, 'Approve'));
        if (a.account) {
          btns.push(h('button', { class: 'btn small', type: 'button', onclick: function () { if (window.confirm('Mark ' + a.email + ' as paid and make them a full member?')) act({ action: 'activate', email: a.email }, 'Activated as a full member.'); } }, 'Mark paid'));
          btns.push(h('button', { class: 'btn small ghost', type: 'button', onclick: function () { act({ action: 'extend', email: a.email, days: 7 }, '7 more days added.'); } }, '+7 days'));
          if (!a.account.blocked) btns.push(h('button', { class: 'btn small danger', type: 'button', onclick: function () { if (window.confirm('Block ' + a.email + ' now?')) act({ action: 'end', email: a.email }, 'Blocked.'); } }, 'End now'));
        }
        panel.appendChild(h('div', { class: 'card stack' },
          h('div', { class: 'row between wrap gap' }, h('strong', null, a.name + ' · ' + a.email), h('span', { class: 'pill ' + (a.account && a.account.blocked ? 'bad' : 'accent') }, st)),
          h('p', { class: 'muted small' }, (planName[a.plan] || a.plan) + ' plan · applied ' + ago(a.at) + (a.consent ? ' · agreed to the launch email' : '')),
          btns.length ? h('div', { class: 'row gap wrap' }, btns) : null));
      });
    }
    function photosTab(panel) {
      if (photos.list === null) {
        panel.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading photo reports...')));
        loadPhotos(function () { if (state.tab === 'photos') paint(cache()); });
        return;
      }
      if (photos.err) panel.appendChild(h('div', { class: 'card stack' }, h('div', { class: 'error' }, photos.err), h('div', null, h('button', { class: 'btn', type: 'button', onclick: function () { photos.list = null; paint(cache()); } }, 'Try again'))));
      if (!photos.list.length) { panel.appendChild(h('div', { class: 'card empty stack' }, h('h3', null, 'No flagged photos'), h('p', { class: 'muted' }, 'When someone scans a photo that is not food, or is not allowed, it shows up here for you to dismiss, warn or ban. The picture itself is never kept.'))); return; }
      function refresh() { photos.list = null; paint(cache()); }
      photos.list.forEach(function (rep) {
        var open = rep.status === 'open', bad = rep.verdict !== 'not_food';
        panel.appendChild(h('div', { class: 'card stack photo-rep', 'data-rep': String(rep.id) },
          h('div', { class: 'row between wrap gap' }, h('strong', null, rep.email), h('span', { class: 'pill ' + (bad ? 'bad' : 'accent') }, rep.verdict === 'not_food' ? 'Not food' : rep.verdict === 'blocked' ? 'Blocked by AI filter' : 'Inappropriate')),
          h('p', { class: 'muted small' }, ago(rep.at) + ' · flagged ' + rep.flags.day + ' time' + (rep.flags.day === 1 ? '' : 's') + ' today, ' + rep.flags.total + ' in total'),
          rep.note ? h('blockquote', { class: 'appeal-quote' }, rep.note) : null,
          open ? h('div', { class: 'row gap wrap' },
            h('button', { class: 'btn small', type: 'button', 'data-act': 'dismiss', onclick: function () { photoAct(rep, 'dismiss', {}, function () { F.toast('Dismissed.'); refresh(); }, function (m) { F.toast(m, 'error'); }); } }, 'Dismiss'),
            h('button', { class: 'btn small', type: 'button', 'data-act': 'warn', onclick: function () { photoAct(rep, 'warn', {}, function () { F.toast('Warning sent.'); refresh(); }, function (m) { F.toast(m, 'error'); }); } }, 'Warn'),
            h('button', { class: 'btn small danger', type: 'button', 'data-act': 'ban', onclick: function () { photoBanSheet(rep, refresh); } }, 'Ban'))
            : h('p', { class: 'muted small' }, (rep.status === 'dismissed' ? 'Dismissed' : rep.status === 'warned' ? 'Warned' : 'Banned') + (rep.decidedAt ? ' · ' + ago(rep.decidedAt) : ''))));
      });
    }
  };

  /* ---------- one account ---------- */
  F.views.adminuser = function (params) {
    if (!A.isOwner()) return ownerOnly();
    var root = h('div', { class: 'stack lg admin' });
    var back = function () { F.go('admin', Object.assign({}, params.back || {})); };
    root.appendChild(F.pageHead('Account details', 'Owner view', back));
    var body = h('div', { class: 'stack' });
    root.appendChild(body);

    function render(c) {
      body.innerHTML = '';
      var all = rowsFrom(c).filter(function (r) { return r.uid === params.uid; });
      var r = all.filter(function (x) { return x.key === params.key; })[0] || all[0];
      if (!r) { body.appendChild(F.emptyState('Account not found', 'It may have been deleted by its owner. Go back and refresh the list.', 'Back to list', back)); return; }
      var bn = r.ban, fl = flags(r), done = r.setup !== false && (r.age != null || r.heightCm != null || r.weightKg != null);
      body.appendChild(h('div', { class: 'card me-hero stack' },
        h('div', { class: 'row gap center' },
          h('span', { class: 'avatar xl' }, (r.name || r.email || '?').charAt(0).toUpperCase()),
          h('div', { class: 'grow stack tight' }, h('h2', null, r.name || '(no name yet)'), h('span', { class: 'muted small' }, r.email || ''),
            h('div', { class: 'row gap wrap' }, pillsFor(r).concat(r.you ? [h('span', { class: 'pill accent' }, 'You')] : [])))),
        fl.length ? h('div', { class: 'notice flag' }, 'Worth checking: ' + fl.join(', ') + '.') : null));
      if (bn) {
        var st = r.banStatus;
        body.appendChild(h('div', { class: 'card stack ban-card' },
          h('h3', null, st === 'active' ? 'Banned' : st === 'expired' ? 'Ban ended' : 'Ban lifted after appeal'),
          kv('Reason', catLabel(bn.category)), kv('Note', bn.reason), kv('Since', bn.bannedAt ? when(bn.bannedAt) : '-'),
          kv('Length', bn.until ? 'Until ' + when(bn.until) + (st === 'active' ? ' (' + left(bn.until) + ' left)' : '') : 'Permanent'),
          kv('Covers', r.banId === r.uid ? 'The whole account (all logins)' : 'This login only'),
          r.appeal ? h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'Their appeal · ' + ago(r.appeal.createdAt)), h('blockquote', { class: 'appeal-quote' }, r.appeal.message)) : null,
          bn.appeal ? kv('Your decision', (bn.appeal.status === 'accepted' ? 'Accepted: ' : 'Rejected: ') + bn.appeal.note) : null,
          r.appealState === 'pending' && st === 'active' ? h('div', { class: 'row gap wrap' },
            h('button', { class: 'btn primary', 'data-act': 'accept', onclick: function () { decisionSheet({ banId: r.banId, item: r.appeal }, 'accepted', function () { render(A.cache()); }); } }, 'Accept appeal'),
            h('button', { class: 'btn danger ghost', 'data-act': 'reject', onclick: function () { decisionSheet({ banId: r.banId, item: r.appeal }, 'rejected', function () { render(A.cache()); }); } }, 'Reject appeal')) : null,
          !r.you && st === 'active' ? h('div', null, h('button', { class: 'btn primary', id: 'ad-unban', onclick: function () { liftSheet(r, function () { render(A.cache()); }); } }, 'Unban')) : null));
      }
      body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Information they entered'),
        done ? null : h('p', { class: 'muted' }, 'They have not finished the fitness questions yet, so only their login details exist.'),
        kv('Name', r.name), kv('Login email', r.email),
        kv('Age', r.age != null ? r.age + ' years' : null), kv('Sex', done ? (r.sex ? F.cap(r.sex) : 'Not given') : null),
        kv('Height', r.heightCm != null ? r.heightCm + ' cm' : null), kv('Weight', r.weightKg != null ? Math.round(r.weightKg * 10) / 10 + ' kg' : null),
        kv('Goal', r.goal ? (safe(function () { return F.goalLabel(r.goal); }) || r.goal) : null), kv('Experience', r.experience ? F.cap(r.experience) : null),
        r.fit ? kv('Fitness test', [r.fit.pushups != null ? r.fit.pushups + ' push-ups' : '', r.fit.squats != null ? r.fit.squats + ' squats' : '', r.fit.situps != null ? r.fit.situps + ' sit-ups' : '', r.fit.plankSec != null ? r.fit.plankSec + ' s plank' : ''].filter(Boolean).join(', ')) : null,
        kv('Trains', r.location ? (r.location === 'gym' ? 'At a gym' : 'At home') + ', ' + (r.days || 0) + ' days a week' : null)));
      body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Activity'),
        kv('Joined', r.joinedAt ? F.fmtDate(r.joinedAt) : null), kv('Last active', ago(r.lastActive)),
        kv('Workouts logged', r.workouts != null ? r.workouts : null), kv('Last workout', r.lastWorkout ? ago(r.lastWorkout) : 'None yet'),
        kv('Level', r.level != null ? 'Level ' + r.level + ' (' + r.xp + ' XP)' : null), kv('Streak', r.streak != null ? r.streak + (r.streak === 1 ? ' week' : ' weeks') : null),
        kv('Badges', r.badges != null ? r.badges : null)));
      body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'AI coach chat'),
        h('p', { class: 'muted' }, (r.coachMsgs ? r.coachMsgs + ' messages sent to the coach.' : 'No coach messages yet.') + ' Read it to check for manipulation, illegal requests or someone at risk.'),
        h('div', null, h('button', { class: 'btn', id: 'ad-chat', onclick: function () { F.go('adminchat', { uid: r.uid, key: r.key, back: params.back, from: 'user' }); } }, 'Read coach chat'))));
      body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Account'),
        kv('Accepted terms', r.terms ? 'Version ' + r.terms + (r.terms < F.TERMS_VERSION ? ' (not the latest yet)' : '') : 'Before terms existed'),
        kv('Account name', r.claudeName),
        kv('Logins on that account', r.siblings),
        kv('Account id', r.uid && r.uid.length > 14 ? r.uid.slice(0, 6) + '...' + r.uid.slice(-4) : r.uid)));
      if (r.you) { body.appendChild(h('p', { class: 'muted small' }, 'This is the login you are using right now, so it cannot be banned.')); return; }
      if (!r.banned) {
        body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Ban'),
          h('p', { class: 'muted' }, 'Use this when someone breaks the terms. Choose how long, the reason, and a note they will see. They can appeal once. You can unban any time.'),
          h('div', null, h('button', { class: 'btn danger', id: 'ad-ban', onclick: function () { banSheet(r, all, function () { render(A.cache()); }); } }, 'Ban this account')),
          h('p', { class: 'muted small' }, 'The block is checked by the app itself. To shut someone out completely, also remove them in the artifact\'s Share menu.')));
      }
    }
    if (A.cache()) render(A.cache());
    else { body.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading...'))); A.load().then(render, function (e) { body.innerHTML = ''; body.appendChild(h('div', { class: 'error' }, 'Could not load: ' + ((e && e.message) || 'unknown error'))); }); }
    return root;
  };

  /* ---------- one coach chat ---------- */
  F.views.adminchat = function (params) {
    if (!A.isOwner()) return ownerOnly();
    var root = h('div', { class: 'stack lg admin' });
    var back = function () { if (params.from === 'user') F.go('adminuser', { uid: params.uid, key: params.key, back: params.back }); else F.go('admin', Object.assign({ tab: 'chats' }, params.back || {}, { tab: 'chats' })); };
    root.appendChild(F.pageHead('Coach chat', 'Read-only copy from the safety log', back));
    var body = h('div', { class: 'stack' }); root.appendChild(body);
    var only = false;

    function render() {
      var c = A.cache(), rows = rowsFrom(c), r = rows.filter(function (x) { return x.uid === params.uid && x.key === params.key; })[0];
      var ch = c.chats[params.uid + '/' + params.key];
      body.innerHTML = '';
      var who = (r && (r.name || r.email)) || (ch && (ch.name || ch.email)) || 'Unknown';
      if (!ch || !ch.msgs || !ch.msgs.length) { body.appendChild(F.emptyState('No messages', who + ' has not talked to the coach yet, or their chat has not been copied yet. They appear after the person opens the app.', 'Back', back)); return; }
      var msgs = ch.msgs, flagged = msgs.filter(function (m) { return m.role === 'user' && A.scan(m.content).length; });
      var tally = {}; flagged.forEach(function (m) { A.scan(m.content).forEach(function (t) { tally[t] = (tally[t] || 0) + 1; }); });
      body.appendChild(h('div', { class: 'card stack' },
        h('div', { class: 'row between center wrap' }, h('div', { class: 'stack tight' }, h('strong', null, who), h('span', { class: 'muted small' }, (ch.email || (r && r.email) || '') + ' · ' + msgs.length + ' messages · updated ' + ago(ch.updatedAt))),
          r && !r.you && !r.banned ? h('button', { class: 'btn small danger ghost', id: 'ch-ban', onclick: function () { banSheet(r, rows.filter(function (x) { return x.uid === r.uid; }), function () { F.toast('Done.'); render(); }); } }, 'Ban') : (r && r.banned ? h('span', { class: 'pill bad' }, 'Banned') : null)),
        flagged.length ? h('div', { class: 'stack tight' }, h('span', { class: 'flagline' }, '⚑ ' + flagged.length + ' flagged message' + (flagged.length === 1 ? '' : 's')), h('div', { class: 'row gap wrap' }, Object.keys(tally).map(function (t) { return h('span', { class: 'pill bad' }, t + ' · ' + tally[t]); }))) : h('span', { class: 'muted small' }, 'Nothing flagged automatically. Flags are only hints, so still read it if you are worried.'),
        h('label', { class: 'check' }, h('input', { id: 'ch-only', type: 'checkbox', checked: only, onchange: function (e) { only = e.target.checked; render(); } }), h('span', null, 'Show only flagged messages and the replies after them'))));
      var list = h('div', { class: 'msgs admin-msgs' });
      msgs.forEach(function (m, i) {
        var tags = m.role === 'user' ? A.scan(m.content) : [];
        if (only) { var prev = msgs[i - 1]; var prevFlag = prev && prev.role === 'user' && A.scan(prev.content).length; if (!tags.length && !prevFlag) return; }
        list.appendChild(h('div', { class: 'msg ' + m.role + (tags.length ? ' flagged' : '') },
          h('div', { class: 'who' }, (m.role === 'user' ? (who.split(' ')[0] || 'Person') : 'Coach') + (m.ts ? ' · ' + when(m.ts) : '')),
          h('div', { class: 'txt' }, m.content),
          tags.length ? h('div', { class: 'row gap wrap' }, tags.map(function (t) { return h('span', { class: 'pill bad' }, '⚑ ' + t); })) : null));
      });
      body.appendChild(list);
    }
    if (A.cache() && A.cache().chats[params.uid + '/' + params.key] !== undefined) render();
    else {
      body.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Loading chat...')));
      (A.cache() ? Promise.resolve() : A.load()).then(function () { return A.loadChats([{ uid: params.uid, key: params.key }]); }).then(render, function (e) { body.innerHTML = ''; body.appendChild(h('div', { class: 'error' }, 'Could not load: ' + ((e && e.message) || 'unknown error'))); });
    }
    return root;
  };

})();
