/* Animated intro tour shown after sign-up (and from the home screen). Each slide has its own small animation. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function artBrand() {
    return h('div', { class: 'in-art in-brand' }, h('div', { class: 'in-ring r1' }), h('div', { class: 'in-ring r2' }), h('div', { class: 'in-ring r3' }),
      h('div', { class: 'in-mark in-logo', html: F.logoSvg() }));
  }
  function artWorkout() {
    var ids = ['pushup', 'bodyweight_squat', 'plank'].filter(function (i) { return F.hasDemo && F.hasDemo(i); });
    var box = h('div', { class: 'in-art in-demo' });
    var k = 0, timer = null;
    function show() { box.textContent = ''; var d = ids.length && F.demoView(ids[k % ids.length], { small: true, bare: true }); if (d) { d.classList.add('in-swap'); box.appendChild(d); } k++; }
    show(); if (ids.length > 1) { timer = setInterval(function () { if (!box.isConnected) { clearInterval(timer); return; } show(); }, 3200); }
    box.appendChild(h('div', { class: 'in-chips' }, ['Your equipment', 'Your limits', 'Your goal'].map(function (t, i) { return h('span', { style: 'animation-delay:' + (0.4 + i * 0.25) + 's' }, t); })));
    return box;
  }
  function artMeals() {
    var rows = [['Protein', 82], ['Carbs', 64], ['Fats', 48]];
    return h('div', { class: 'in-art in-meals' },
      h('div', { class: 'in-plate' }, h('span', null, '2,350'), h('small', null, 'kcal / day')),
      h('div', { class: 'in-macros' }, rows.map(function (r, i) { return h('div', null, h('span', null, r[0]), h('div', { class: 'in-track' }, h('i', { style: 'width:' + r[1] + '%;animation-delay:' + (0.3 + i * 0.25) + 's' }))); })));
  }
  function artChallenge() {
    var cells = [];
    for (var i = 1; i <= 30; i++) cells.push(h('i', { style: 'animation-delay:' + (0.15 + i * 0.06) + 's', class: i % 7 === 0 ? 'rest' : '' }));
    return h('div', { class: 'in-art in-chal' }, h('div', { class: 'in-days' }, cells), h('div', { class: 'in-lvl' }, h('span', null, '30 days'), F.icon('next', 16), h('span', { class: 'up' }, '60 days')));
  }
  function artProgress() {
    var svg = '<svg viewBox="0 0 220 110" class="in-chart"><path class="gl" d="M10 95H210M10 60H210M10 25H210"/><path class="ln" d="M10 90 C40 85 60 70 85 66 S130 50 150 38 S190 20 210 14"/><circle class="pt" cx="210" cy="14" r="5"/></svg>';
    return h('div', { class: 'in-art in-prog' }, h('div', { html: svg }), h('div', { class: 'in-bubble' }, 'Add 5 s to your plank today. You hit every set last week.'));
  }

  function artBell() {
    return h('div', { class: 'in-art in-brand' }, h('div', { class: 'in-ring r1' }), h('div', { class: 'in-ring r2' }), h('div', { class: 'in-ring r3' }),
      h('div', { class: 'in-mark' }, F.icon('bell', 56)));
  }
  function installText() {
    var p = F.push || {};
    if (p.isIOS && p.isIOS()) return 'Open this page in Safari, tap Share, then Add to Home Screen. STRIVON opens full screen like a normal app, and your login stays saved.';
    if (/Android/i.test(navigator.userAgent)) return 'Tap the browser menu (three dots), then Install app or Add to Home screen. It opens full screen like a normal app.';
    return 'Use the install icon in your browser\'s address bar to add STRIVON as an app. It opens in its own window.';
  }
  var SLIDES_ALL = [
    { art: artBrand, kicker: 'Welcome', title: 'Meet STRIVON', body: 'Your personal trainer and meal planner in one app. It learns your body, your gear and your week, then builds everything around you.' },
    { art: artWorkout, kicker: 'Train', title: 'Workouts made for you', body: 'Hundreds of exercises with animated demos. Plans fit your equipment, skip what hurts, and match the time you have.' },
    { art: artMeals, kicker: 'Eat', title: 'Meals that fit your life', body: 'A weekly meal plan with calories and protein worked out for your goal, plus a grocery list and a water tracker.' },
    { art: artChallenge, kicker: 'Challenge', title: '30 and 60 day programs', body: 'Six-pack abs, arms, legs, cardio and more. Daily multi-exercise routines tuned to your goal that get harder as you improve.' },
    { art: artProgress, kicker: 'Improve', title: 'Track it. Ask the coach.', body: 'See records, weight and streaks, earn badges, and ask the coach anything about your plan.' },
    { art: artBrand, kicker: 'Get the app', title: 'Put STRIVON on your phone', body: installText, skipIf: function () { return F.push && F.push.standalone && F.push.standalone(); } },
    { art: artBell, kicker: 'Stay on track', title: 'Notifications that keep you going', body: 'Choose workout reminders, streak alerts and more. You can change or turn them off any time in Settings.', extra: function () { return F.push ? F.push.card(true) : null; }, skipIf: function () { return !F.push; } }
  ];

  F.views.intro = function (params) {
    var SLIDES = SLIDES_ALL.filter(function (x) { return !(x.skipIf && x.skipIf()); });
    var after = (params && params.after) || 'onboarding';
    var i = (params && params.i) || 0, dir = 'fwd';
    var root = h('div', { class: 'intro' }, h('div', { class: 'glow g1', 'aria-hidden': 'true' }), h('div', { class: 'glow g2', 'aria-hidden': 'true' }));
    var stage = h('div', { class: 'in-stage' }), dots = h('div', { class: 'in-dots' }), actions = h('div', { class: 'in-actions' });
    var skip = h('button', { class: 'btn small ghost in-skip', onclick: done }, 'Skip');
    root.appendChild(skip); root.appendChild(stage); root.appendChild(dots); root.appendChild(actions);
    function done() { F.go(after === 'back' ? 'home' : after); }
    function paint() {
      var s = SLIDES[i];
      stage.textContent = '';
      stage.appendChild(h('div', { class: 'in-slide ' + dir }, s.art(), h('p', { class: 'eyebrow' }, s.kicker), h('h1', null, s.title), h('p', { class: 'muted in-body' }, typeof s.body === 'function' ? s.body() : s.body), s.extra ? s.extra() : null));
      dots.textContent = '';
      SLIDES.forEach(function (x, k) { dots.appendChild(h('button', { class: 'in-dot' + (k === i ? ' on' : k < i ? ' past' : ''), 'aria-label': 'Slide ' + (k + 1), onclick: function () { dir = k >= i ? 'fwd' : 'back'; i = k; paint(); } })); });
      actions.textContent = '';
      var last = i === SLIDES.length - 1;
      if (i > 0) actions.appendChild(h('button', { class: 'btn', onclick: function () { go(-1); } }, F.icon('back', 16), 'Back'));
      actions.appendChild(h('button', { class: 'btn primary grow', onclick: function () { last ? done() : go(1); } }, last ? (after === 'onboarding' ? 'Set up my plan' : 'Done') : 'Next', last ? null : F.icon('next', 16)));
      skip.hidden = last;
    }
    function go(n) { var k = Math.max(0, Math.min(SLIDES.length - 1, i + n)); if (k === i) return; dir = n > 0 ? 'fwd' : 'back'; i = k; paint(); }
    var sx = null;
    root.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }, { passive: true });
    function key(e) { if (!root.isConnected) { document.removeEventListener('keydown', key); return; } if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }
    document.addEventListener('keydown', key);
    root._cleanup = function () { document.removeEventListener('keydown', key); };
    paint();
    return root;
  };
})();
