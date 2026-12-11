/* Reminder notifications (Web Push). Needs a browser that supports it; on iPhone the app must be added to the Home Screen first. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var KEY = 'forge_push_prefs', OWNER = 'forge_push_owner';
  function who() { try { var a = F.auth && F.auth.current && F.auth.current(); return a && a.email ? a.email : ''; } catch (e) { return ''; } }

  function ua() { return navigator.userAgent || ''; }
  function isIOS() { return /iPhone|iPad|iPod/.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone() { return (window.navigator.standalone === true) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches); }
  function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function b64ToBytes(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function defaults() { return { workout: { on: true, time: '18:00', days: [0, 1, 2, 3, 4, 5, 6] }, meals: { on: false, time: '19:30' }, water: { on: false }, streak: { on: true }, weekly: { on: true }, account: { on: true }, alarm: { on: false, time: '07:00', days: [0, 1, 2, 3, 4, 5, 6], repeat: true } }; }
  function prefs() {
    var d = defaults(), s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    Object.keys(d).forEach(function (k) { if (s[k] && typeof s[k] === 'object') d[k] = Object.assign(d[k], s[k]); /* alarm included */ });
    return d;
  }
  function savePrefs(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } }
  function within(pr, ms, msg) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error(msg)); }, ms); pr.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); }); }
  /* Registers the worker and waits until it is active. (navigator.serviceWorker.ready is NOT used: it never resolves when the page address is /app without the trailing slash, which is outside the worker's scope.) */
  async function reg() {
    var r = await navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' });
    var w = r.installing || r.waiting || r.active;
    if (!w) throw new Error('The notification service could not start.');
    if (w.state !== 'activated') {
      await within(new Promise(function (ok, no) { w.addEventListener('statechange', function () { if (w.state === 'activated') ok(); else if (w.state === 'redundant') no(new Error('The notification service could not start.')); }); }), 15000, 'The notification service is slow to start. Close the app, open it again and retry.');
    }
    return r;
  }

  /* Sounds: one small tune per kind of notification, made with the Web Audio API (no files). They play while the app is open.
     When the app is closed the phone itself plays its normal notification sound: web apps are not allowed to pick that one. */
  var ctx = null;
  function audio() { try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; } return ctx; }
  function tone(c, t, f, dur, type, vol, f2) {
    var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var TUNES = {
    workout: function (c, t) { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(c, t + i * 0.11, f, 0.28, 'triangle', 0.22); }); },
    streak: function (c, t) { [880, 880, 1174.66].forEach(function (f, i) { tone(c, t + i * 0.16, f, 0.14, 'square', 0.1); }); tone(c, t + 0.5, 659.25, 0.4, 'triangle', 0.16); },
    meals: function (c, t) { tone(c, t, 659.25, 0.9, 'sine', 0.2); tone(c, t, 1318.5, 0.6, 'sine', 0.07); tone(c, t + 0.22, 987.77, 0.9, 'sine', 0.16); },
    water: function (c, t) { tone(c, t, 1200, 0.22, 'sine', 0.22, 500); tone(c, t + 0.2, 1500, 0.2, 'sine', 0.14, 650); },
    account: function (c, t) { tone(c, t, 587.33, 0.35, 'sine', 0.2); tone(c, t + 0.18, 880, 0.55, 'sine', 0.2); },
    alarm: function (c, t) { [0, 0.2, 0.4, 0.6].forEach(function (o) { tone(c, t + o, 988, 0.12, 'square', 0.12); }); tone(c, t + 0.85, 1318.5, 0.5, 'triangle', 0.16); },
    test: function (c, t) { [523.25, 659.25, 783.99].forEach(function (f, i) { tone(c, t + i * 0.09, f, 0.7, 'sine', 0.14); }); }
  };
  function sound(kind) { var c = audio(); if (!c) return; (TUNES[kind] || TUNES.workout)(c, c.currentTime + 0.02); }
  /* iPhone only lets a page make sound after a tap, so unlock audio on the first touch. */
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function () { audio(); }, { once: true, passive: true }); });
  function goTo(to) { if (to === 'week' && F.go) F.go('week'); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { var d = e.data || {}; if (d.type === 'forge-push' && !document.hidden) sound(d.kind); else if (d.type === 'forge-go') goTo(d.to); });
  try { var m = /[?&]go=(week)\b/.exec(location.search); if (m) { history.replaceState(null, '', location.pathname); setTimeout(function () { goTo(m[1]); }, 1800); } } catch (e) { /* ignore */ }
  async function api(method, body) { var r = await window.sb.api('/api/push/subscribe', method, body); return r.ok ? (r.data || { ok: true }) : { error: (r.data && r.data.error) || 'Something went wrong. Try again.' }; }

  F.push = {
    sound: sound, supported: supported, isIOS: isIOS, standalone: standalone, prefs: prefs,
    /* 'unsupported' | 'needs-install' (iPhone, not added to Home Screen) | 'denied' | 'off' | 'on' */
    state: async function () {
      if (!supported()) return isIOS() && !standalone() ? 'needs-install' : 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      try { var r = await navigator.serviceWorker.getRegistration('/app/'); var s = r && (await r.pushManager.getSubscription()); return s && Notification.permission === 'granted' ? 'on' : 'off'; } catch (e) { return 'off'; }
    },
    /* Asks permission (must be called from a tap), subscribes this device and tells the server when to remind. */
    enable: async function (opts) {
      var p = Object.assign(prefs(), opts || {}); savePrefs(p);
      if (!supported()) throw new Error(isIOS() && !standalone() ? 'On iPhone, first add STRIVON to your Home Screen, then open it from there.' : 'This browser does not support notifications.');
      var perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them for this app in your device settings, then try again.');
      var k = await fetch('/api/push/subscribe', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; });
      if (!k || !k.publicKey) throw new Error('Notifications are not available right now.');
      var r = await reg(), sub = await r.pushManager.getSubscription();
      if (!sub) sub = await within(r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(k.publicKey) }), 20000, 'Your phone did not answer. Close the app, open it again and retry.');
      var tz = 'UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { /* default */ }
      var res = await api('POST', { subscription: sub.toJSON(), tz: tz, prefs: p });
      if (!res || res.error) throw new Error((res && res.error) || 'Could not turn notifications on.');
      try { localStorage.setItem(OWNER, who()); } catch (e) { /* ignore */ }
      return true;
    },
    update: function (opts) { return F.push.enable(opts); },
    disable: async function () {
      try { var r = await navigator.serviceWorker.getRegistration('/app/'); var s = r && (await r.pushManager.getSubscription()); if (s) { try { await api('DELETE', { endpoint: s.endpoint }); } catch (e) { /* server will clean up */ } await s.unsubscribe(); } } catch (e) { /* nothing to remove */ }
      try { localStorage.removeItem(OWNER); localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    },
    /* A phone keeps its notification subscription after sign-out. If it was made by a different account than the one signed in now, drop it here so
       another person's (or another account's) reminders and alarms never ring on this device. The server cleans its copy when the phone reports it gone. */
    guard: async function () {
      try {
        var me = who(); if (!me || !supported()) return;
        var r = await navigator.serviceWorker.getRegistration('/app/'), s = r && (await r.pushManager.getSubscription()); if (!s) return;
        var owner = ''; try { owner = localStorage.getItem(OWNER) || ''; } catch (e) { /* ignore */ }
        if (owner === me) return;
        try { await api('DELETE', { endpoint: s.endpoint }); } catch (e) { /* the phone reports it gone */ }
        await s.unsubscribe(); try { localStorage.removeItem(KEY); localStorage.removeItem(OWNER); } catch (e) { /* ignore */ }
      } catch (e) { /* best effort */ }
    },
    test: async function () { var res = await api('POST', { action: 'test' }); if (!res || res.error) throw new Error((res && res.error) || 'The test could not be sent.'); return true; }
  };

  /* Once the account is known, check that this device's subscription belongs to it. */
  (function boot() { var n = 0, t = setInterval(function () { var a = who(); if (a || ++n > 40) { clearInterval(t); if (a) F.push.guard(); } }, 500); })();

  /* The box used in Settings and in the welcome tour. compact = no heading (the tour has its own). */
  F.push.card = function (compact) {
    var h = F.h, box = h('div', { class: 'stack push-box' });
    var DN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], DL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    async function paint() {
      var st = await F.push.state(), p = F.push.prefs();
      box.textContent = '';
      if (!compact) box.appendChild(h('h3', null, 'Notifications'));
      if (st === 'unsupported') { box.appendChild(h('p', { class: 'muted' }, 'This browser cannot show notifications. Try Chrome, Edge or Firefox, or add the app to your phone\'s Home Screen.')); return; }
      if (st === 'needs-install') {
        box.appendChild(h('p', { class: 'muted' }, 'On iPhone, notifications work once STRIVON is on your Home Screen:'));
        box.appendChild(h('ol', { class: 'ch-list' }, h('li', null, h('span', null, 'Open this page in Safari and tap the Share button.')), h('li', null, h('span', null, 'Tap Add to Home Screen, then Add.')), h('li', null, h('span', null, 'Open STRIVON from your Home Screen and come back here.'))));
        return;
      }
      if (st === 'denied') { box.appendChild(h('p', { class: 'muted' }, 'Notifications are blocked for this app. Allow them in your device or browser settings, then come back.')); return; }
      var on = st === 'on';
      box.appendChild(h('p', { class: 'muted' }, on ? 'Notifications are on for this device. Choose what you want to hear about.' : 'Choose what you want to hear about, then turn notifications on.'));

      function toggle(label, hint, group, extra) {
        var cb = h('input', { type: 'checkbox', checked: !!p[group].on, onchange: function () { p[group].on = cb.checked; if (extra) extra.hidden = !cb.checked; } });
        return h('label', { class: 'check', style: 'align-items:flex-start' }, cb, h('span', null, h('strong', null, label), h('br'), h('span', { class: 'muted small' }, hint)));
      }
      var wTime = h('input', { type: 'time', value: p.workout.time, 'aria-label': 'Workout reminder time', onchange: function (e) { p.workout.time = e.target.value || '18:00'; } });
      var sel = p.workout.days.slice();
      var chips = h('div', { class: 'row gap wrap', role: 'group', 'aria-label': 'Days' }, DN.map(function (l, d) {
        var b = h('button', { type: 'button', class: 'chip' + (sel.indexOf(d) >= 0 ? ' on' : ''), 'aria-pressed': sel.indexOf(d) >= 0 ? 'true' : 'false', 'aria-label': DL[d], onclick: function () {
          var i = sel.indexOf(d); if (i >= 0) { if (sel.length === 1) return; sel.splice(i, 1); } else sel.push(d);
          p.workout.days = sel.slice().sort(); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false');
        } }, l); return b;
      }));
      var wBox = h('div', { class: 'stack tight' }, h('div', { class: 'row gap center' }, h('span', { class: 'lbl' }, 'Time'), wTime), chips);
      wBox.hidden = !p.workout.on;
      var mTime = h('input', { type: 'time', value: p.meals.time, 'aria-label': 'Meal reminder time', onchange: function (e) { p.meals.time = e.target.value || '19:30'; } });
      var mBox = h('div', { class: 'row gap center' }, h('span', { class: 'lbl' }, 'Time'), mTime); mBox.hidden = !p.meals.on;

      box.appendChild(h('div', { class: 'stack' },
        toggle('Workout reminder', 'A daily nudge at the time and on the days you pick.', 'workout', wBox), wBox,
        toggle('Streak alerts', 'In the evening, only if you trained recently but not yet today.', 'streak'),
        toggle('Meal logging', 'A reminder to log what you ate.', 'meals', mBox), mBox,
        toggle('Water breaks', 'Three gentle reminders during the day (10:30, 14:00, 17:30).', 'water'),
        toggle('Weekly report', 'Sunday evening: your score and next week\'s plan.', 'weekly'),
        toggle('Account updates', 'Important news about your account, such as a reply to an appeal. The owner also gets new appeals here.', 'account')));

      var msg = h('p', { class: 'muted small', role: 'status' });
      var go = h('button', { class: 'btn primary', type: 'button', id: 'push-go', onclick: async function () {
        go.disabled = true; msg.textContent = '';
        try { await F.push.enable(p); F.toast(on ? 'Notification settings saved.' : 'Notifications are on.'); } catch (e) { msg.textContent = (e && e.message) || 'Could not turn notifications on.'; go.disabled = false; return; }
        paint();
      } }, F.icon('bell', 18), on ? 'Save changes' : 'Turn on notifications');
      box.appendChild(h('div', { class: 'row gap wrap' }, go,
        on ? h('button', { class: 'btn', type: 'button', onclick: async function (ev) { var b = ev.currentTarget; b.disabled = true; try { await F.push.test(); msg.textContent = 'Test sent. It should arrive in a few seconds.'; } catch (e) { msg.textContent = e.message; } b.disabled = false; } }, 'Send a test') : null,
        on ? h('button', { class: 'btn ghost', type: 'button', onclick: async function () { await F.push.disable(); F.toast('Notifications are off.'); paint(); } }, 'Turn off') : null));
      box.appendChild(msg);
      var SN = [['workout', 'Workout'], ['streak', 'Streak'], ['meals', 'Meals'], ['water', 'Water'], ['account', 'Account']];
      box.appendChild(h('div', { class: 'stack tight' }, h('span', { class: 'muted small' }, 'Sounds while the app is open (tap to hear):'),
        h('div', { class: 'row gap wrap' }, SN.map(function (x) { return h('button', { type: 'button', class: 'chip', onclick: function () { sound(x[0]); } }, x[1]); }))));
    }
    paint();
    return box;
  };
})();
