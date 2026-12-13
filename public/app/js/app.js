/* App shell: router, navigation and boot. Views register themselves in F.views. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  F.views = {};
  F.route = { name: null, params: {} };
  var cleanup = null;

  var TAB = {
    home: 'home', workouts: 'workouts', workout: 'workouts', exercise: 'workouts', library: 'workouts',
    nutrition: 'nutrition', meal: 'nutrition', progress: 'progress', history: 'progress', sessiondetail: 'progress', sessionsummary: 'workouts', profile: 'profile', settings: 'profile', coach: 'coach', achievements: 'home', sleep: 'sleep', breathe: 'sleep', week: 'progress', records: 'progress', routine: 'workouts', dayplan: 'workouts', tools: 'workouts', admin: 'profile', adminuser: 'profile', adminchat: 'profile'
  };
  var NAV = [
    ['home', 'Home', 'home'], ['workouts', 'Workouts', 'dumbbell'], ['nutrition', 'Nutrition', 'food'],
    ['progress', 'Progress', 'chart'], ['sleep', 'Recharge', 'moon'], ['coach', 'Coach', 'chat'], ['profile', 'Profile', 'user']
  ];
  var FOCUS = { onboarding: 1, session: 1, gate: 1, generating: 1, reveal: 1, welcome: 1, signup: 1, login: 1, suspended: 1, terms: 1, intro: 1 };
  var PUBLIC = { welcome: 1, signup: 1, login: 1, gate: 1, suspended: 1 };

  function buildNav() {
    var nav = document.getElementById('nav');
    nav.innerHTML = '';
    nav.appendChild(h('div', { class: 'brand' }, F.logoMark(), F.wordmark()));
    /* phones: a slim STRIVON bar above every main screen (the sidebar carries the brand on desktop) */
    var bar = document.getElementById('topbar');
    if (!bar) { bar = h('header', { id: 'topbar', class: 'sv-topbar' }); document.getElementById('app').insertBefore(bar, document.getElementById('view')); }
    bar.innerHTML = '';
    bar.appendChild(h('button', { class: 'brand', 'aria-label': 'STRIVON home', onclick: function () { smoothGo('home'); } }, F.logoMark(), F.wordmark()));
    NAV.forEach(function (n) {
      nav.appendChild(h('button', { class: 'nav-item', 'data-tab': n[0], 'aria-label': n[1], onclick: function () { smoothGo(n[0]); } },
        F.icon(n[2], 24), h('span', null, n[1])));
    });
  }

  /* Screens animate themselves (staggered entrance in strivon.css); a second browser crossfade made them flicker. */
  function smoothGo(name) {
    F.go(name);
  }
  function reveal(view) {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    requestAnimationFrame(function () {
      Array.prototype.forEach.call(view.querySelectorAll('.card, .ex-row, .tile, .li'), function (el) {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.92) { el.classList.add('rv'); io.observe(el); }
      });
    });
  }
  F.go = function (name, params) {
    if (F.applyTheme) F.applyTheme();
    if (F.admin && F.admin.banned() && name !== 'suspended') { name = 'suspended'; params = {}; }
    if (F.auth && F.account && F.store.connected() && F.auth.hasAccount() && !F.auth.isSignedIn() && !PUBLIC[name]) { name = 'login'; params = {}; }
    if (F.auth && F.account && F.store.connected() && F.auth.isSignedIn() && !PUBLIC[name] && name !== 'terms') {
      var tu = F.auth.current();
      if (tu && (tu.termsV || 0) < F.TERMS_VERSION) { name = 'terms'; params = {}; }
    }
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* ignore */ } }
    cleanup = null;
    Array.prototype.forEach.call(document.querySelectorAll('.sheet-back'), function (n) { n.parentNode.removeChild(n); });
    F.route = { name: name, params: params || {} };
    var view = document.getElementById('view');
    var node;
    try {
      var fn = F.views[name];
      if (!fn) throw new Error('Unknown screen: ' + name);
      node = fn(F.route.params);
    } catch (err) {
      node = h('div', { class: 'card stack' }, h('h2', null, 'Something went wrong'),
        h('p', { class: 'muted' }, 'This screen could not be shown. ' + (err && err.message ? err.message : '')),
        h('button', { class: 'btn primary', onclick: function () { F.go('home'); } }, 'Back to home'));
    }
    view.innerHTML = '';
    if (node && node._cleanup) { cleanup = node._cleanup; }
    view.appendChild(node);
    reveal(view);
    if (F.proAfterRoute) F.proAfterRoute(name);
    try { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; } catch (e) { /* ignore */ }
    var tab = TAB[name];
    document.body.classList.toggle('focus', !!FOCUS[name]);
    document.body.setAttribute('data-section', tab || '');
    Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  };

  F.pageHead = function (title, sub, back) {
    return h('div', { class: 'page-head' },
      back ? h('button', { class: 'icon-btn', 'aria-label': 'Back', onclick: back }, F.icon('back')) : null,
      h('div', { class: 'grow' }, h('h1', null, title), sub ? h('p', { class: 'muted' }, sub) : null));
  };

  /* honest empty state: says what will appear and how, never shows a chart with no data */
  F.svEmpty = function (icon, title, body, label, onClick) {
    return h('div', { class: 'card sv-empty' }, h('span', { class: 'sv-empty-ic' }, F.icon(icon, 22)), h('h3', null, title), h('p', { class: 'muted' }, body),
      label ? h('div', null, h('button', { class: 'btn primary', onclick: onClick }, label)) : null);
  };
  F.emptyState = function (title, body, label, onClick) {
    return h('div', { class: 'card empty stack' }, h('h3', null, title), h('p', { class: 'muted' }, body),
      label ? h('div', null, h('button', { class: 'btn primary', onclick: onClick }, label)) : null);
  };

  /* ---------- save status pill ---------- */
  var syncTimer = null, wasPending = false;
  function buildSync() {
    var el = document.getElementById('sync');
    if (!el || el._built) return;
    el._built = true;
    F.store.subscribe(function (s) {
      clearTimeout(syncTimer);
      el.innerHTML = '';
      if (s.error) {
        var ro = s.error.code === 'invalid_argument';
        el.className = 'sync err';
        el.appendChild(document.createTextNode(ro ? 'Not saved: this account cannot save data right now.' : 'Not saved to your account.'));
        if (!ro) el.appendChild(h('button', { class: 'btn small', onclick: function () { F.store.retry(); } }, 'Retry'));
        el.hidden = false;
      } else if (s.pending) {
        wasPending = true;
        el.className = 'sync'; el.textContent = 'Saving...'; el.hidden = false;
      } else if (wasPending) {
        wasPending = false;
        el.className = 'sync ok'; el.textContent = 'Saved to your account'; el.hidden = false;
        syncTimer = setTimeout(function () { el.hidden = true; }, 1800);
      } else el.hidden = true;
    });
  }

  /* ---------- sign-in gate ---------- */
  F.views.gate = function (params) {
    var why = (params && params.why) || 'signedout';
    var title = why === 'loadfail' ? 'Your data could not be loaded' : 'Sign in to use STRIVON';
    var body = why === 'nocontext'
      ? 'STRIVON keeps your plans and workouts in your account, so it only works when opened from its claude.ai link while you are signed in. A saved copy of the page cannot sign you in.'
      : why === 'loadfail'
        ? 'Nothing was changed. ' + ((params && params.detail) || 'The database did not answer.') + ' Check your connection and try again.'
        : 'Sign in to open your plans, workouts and progress. They are saved privately to you.';
    return h('div', { class: 'onboard' },
      h('div', { class: 'brand big' }, F.logoMark(), F.wordmark()),
      h('p', { class: 'tagline' }, 'Train with purpose. Eat with intention. Track your progress. Build yourself.'),
      h('div', { class: 'card stack' }, h('h2', null, title), h('p', { class: 'muted' }, body),
        h('div', null, h('button', { class: 'btn primary', onclick: function () { F.boot(); } }, 'Try again'))));
  };

  /* Owner-only screens are NOT part of the public bundle. They come from /admin/, which the edge middleware
     answers with a 404 unless the server confirms this visitor is the admin. Everyone else never receives the code. */
  function loadOwnerScreens() {
    return new Promise(function (resolve) {
      if (F.views && F.views.admin) { resolve(); return; }
      var el = document.createElement('script');
      el.src = '/admin/owner-views.js';
      el.onload = function () { resolve(); };
      el.onerror = function () { resolve(); };
      document.head.appendChild(el);
      setTimeout(resolve, 6000);                        // a slow answer must never freeze the app
    });
  }

  async function boot(opts) {
    opts = opts || {};
    if (F.installIcons) F.installIcons();
    buildNav();
    buildSync();
    var view = document.getElementById('view');
    document.body.classList.add('focus');
    view.innerHTML = '';
    view.appendChild(h('div', { class: 'splash' }, h('div', { class: 'brand big pulse' }, F.logoMark(), F.wordmark()), h('div', { class: 'loadbar' }, h('span')), h('p', { class: 'muted' }, 'Loading your account...')));
    /* Watchdog: if loading is still going after 20 seconds, show a clear screen with a retry instead of an endless spinner. */
    var token = (boot._n = (boot._n || 0) + 1);
    setTimeout(function () { if (boot._n === token && !F.route.name) F.go('gate', { why: 'loadfail', detail: 'It took too long to load.' }); }, 20000);
    var c = window.claude;
    if (!c || !c.use) { window.location.replace('/login.html?next=%2Fapp%2F'); return; }
    var user = null, db = null;
    try { user = await c.use('user'); db = await c.use('db'); } catch (e) { /* treated as signed out */ }
    if (!user || !db) { window.location.replace('/login.html?next=%2Fapp%2F'); return; }
    var me = null;
    try { me = await user.me(); } catch (e) { me = null; }
    if (!me || !me.id) { window.location.replace('/login.html?next=%2Fapp%2F'); return; }
    var canWrite = null;
    try { canWrite = await user.can('data.write'); } catch (e) { canWrite = null; }
    F.account = { id: me.id, name: me.name || '', canWrite: canWrite };
    try { await F.store.init(db, me.id); }
    catch (e) { F.go('gate', { why: 'loadfail', detail: e && e.message }); return; }
    F.getSample();
    try { await F.admin.init(db, user, me.id); } catch (e) { /* the ban check is best effort */ }
    if (F.admin.banned()) { F.go('suspended'); return; }
    if (F.admin.isOwner()) await loadOwnerScreens();     // the owner screens are served only to the verified admin (see middleware.js)
    var cur = F.auth.current(), next = 'welcome';
    if (cur) { try { await F.store.open(cur.key); } catch (e) { F.go('gate', { why: 'loadfail', detail: e && e.message }); return; } next = F.store.get().profile ? 'home' : 'intro'; }
    else if (F.auth.hasAccount()) next = 'login';
    try { var hs = F.store.get().settings; if (cur && hs && hs.heightLab) F.commit(function (x) { delete x.settings.heightLab; }); } catch (e) { /* data of a removed feature, best effort */ }
    if (next === 'intro') F.go('intro', { after: 'onboarding' }); else F.go(next);
    /* Deep links: /app/?exercise=<id> (from the Muscle Explorer) and /app/?library=1. Only after the person is signed in and on Home. */
    try { if (next === 'home') { var dq = new URLSearchParams(window.location.search), dx = dq.get('exercise'); if (dx && F.EX[dx]) F.go('exercise', { id: dx }); else if (dq.get('library')) F.go('library'); if (dx || dq.get('library')) window.history.replaceState(null, '', '/app/'); } } catch (e) { /* optional */ }
    try {
      var sess = window.sb && window.sb.session && window.sb.session(), am = sess && sess.user && sess.user.app_metadata;
      if (am && am.tier === 'waitlist' && am.trial_ends_at && !document.getElementById('trial-bar')) {
        var left = Math.max(0, Math.ceil((Date.parse(am.trial_ends_at) - Date.now()) / 86400000));
        var bar = h('div', { id: 'trial-bar', class: 'trial-bar', role: 'status' }, h('span', null, 'Early access: ' + (left > 1 ? left + ' days left' : left === 1 ? 'last day' : 'ending now') + '. To keep your account, choose a plan: '), h('a', { href: 'mailto:contact@strivon.site?subject=Choose%20a%20STRIVON%20plan' }, 'contact@strivon.site'), h('button', { type: 'button', class: 'trial-x', 'aria-label': 'Hide this message', onclick: function () { bar.remove(); } }, '×'));
        document.body.appendChild(bar);
      }
    } catch (e) { /* the notice is optional */ }
    if (cur) F.admin.schedule(true);
    if (F.admin.isOwner()) F.admin.announce();
    if (canWrite === false) F.toast('Your account cannot save data right now.', 'error');
    else if (F.store.info().migrated) F.toast('Your earlier data from this browser was moved into your account.');
    else if (F.store.info().restored) F.toast('Unsaved changes from your last visit were restored and are being saved.');
  }
  /* Never fail silently: remember the last error and tell the person their progress is kept. */
  var errShown = 0;
  function onErr(msg) {
    try { localStorage.setItem('forge-ai.lasterr', String(msg).slice(0, 300) + ' @ ' + new Date().toISOString()); } catch (e) { /* optional */ }
    if (errShown++ < 2 && F.toast) F.toast('Something went wrong. Your saved progress is safe. If a screen looks stuck, go back and try again.');
  }
  window.addEventListener('error', function (e) { if (e && e.message && !/ResizeObserver/.test(e.message)) onErr(e.message); });
  window.addEventListener('unhandledrejection', function (e) { onErr(e && e.reason && e.reason.message ? e.reason.message : 'promise rejected'); });
  F.boot = boot;
})();
