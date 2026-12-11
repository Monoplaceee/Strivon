/* 30-day challenges: a gentle, self-paced daily goal with a rest day every fourth day and a max test at the end.
   Progress is saved in settings.challenges so it travels with the account. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  var DEFS = [
    { id: 'pushup', name: 'Push-up challenge', exId: 'pushup', unit: 'reps', from: 8, to: 45, blurb: 'Build up to 45 push-ups a day', alt: 'knee_pushup' },
    { id: 'squat', name: 'Squat challenge', exId: 'bodyweight_squat', unit: 'reps', from: 25, to: 120, blurb: 'Strong legs, 120 squats a day by the end' },
    { id: 'plank', name: 'Plank challenge', exId: 'plank', unit: 'sec', from: 20, to: 150, blurb: 'Hold a plank for 2.5 minutes' },
    { id: 'situp', name: 'Core challenge', exId: 'crunch', unit: 'reps', from: 12, to: 60, blurb: 'Crunches that grow into a stronger core' },
    { id: 'jacks', name: 'Jumping jack challenge', exId: 'jumping_jack', unit: 'reps', from: 40, to: 200, blurb: 'Daily cardio in a few minutes' },
    { id: 'lunge', name: 'Lunge challenge', exId: 'forward_lunge', unit: 'reps', from: 12, to: 60, blurb: 'Steady leg and glute strength, in total reps per day' },
    { id: 'glute', name: 'Glute bridge challenge', exId: 'glute_bridge', unit: 'reps', from: 20, to: 100, blurb: 'Wake up your glutes' }
  ];
  F.CHALLENGES = DEFS;

  function targetFor(def, day) {                          // day 1..30; 0 means rest, -1 means max test
    if (day === 30) return -1;
    if (day % 4 === 0) return 0;
    var t = def.from + (def.to - def.from) * ((day - 1) / 28);
    var step = def.unit === 'sec' ? 5 : 1;
    return Math.max(step, Math.round(t / step) * step);
  }
  F.challengeTarget = targetFor;

  function all() { var s = F.store.get().settings || {}; return s.challenges || {}; }
  function mine(id) { var c = all()[id]; return c && Array.isArray(c.done) ? c : null; }
  function save(id, fn) {
    F.commit(function (s) {
      s.settings = s.settings || {}; s.settings.challenges = s.settings.challenges || {};
      var c = s.settings.challenges[id] || { startedAt: F.dateKey(), done: [], last: '', best: null };
      fn(c); s.settings.challenges[id] = c;
    });
  }
  function nextDay(c) { var d = 1; while (c.done.indexOf(d) !== -1) d++; return d; }
  function label(def, n) { return n + (def.unit === 'sec' ? ' s' : ' reps'); }

  F.miniChallengeCards = function (root) {
    DEFS.forEach(function (def) {
      var c = mine(def.id), n = c ? c.done.length : 0;
      root.appendChild(h('button', { class: 'card stretch-card', onclick: function () { F.go('challenge', { id: def.id }); } },
        h('div', { class: 'stack tight grow' }, h('h3', null, def.name), h('p', { class: 'muted' }, def.blurb),
          c ? h('div', { class: 'st-prog' }, Array.apply(null, Array(30)).map(function (x, i) { return h('i', { class: c.done.indexOf(i + 1) !== -1 ? 'on' : '' }); })) : null,
          c ? h('p', { class: 'muted small' }, n >= 30 ? 'Completed' : n + ' of 30 days done') : null),
        h('span', { class: 'stretch-go' }, F.icon(c ? 'next' : 'play', 18))));
    });
  };

  F.views.challenge = function (params) {
    var def = DEFS.filter(function (x) { return x.id === params.id; })[0] || DEFS[0];
    var root = h('div', { class: 'stack lg' });
    var body = h('div', { class: 'stack' });
    root.appendChild(F.pageHead(def.name, def.blurb, function () { F.go('challenges'); }));
    root.appendChild(body);

    function paint() {
      body.textContent = '';
      var c = mine(def.id), today = F.dateKey();
      var finished = c && c.done.length >= 30;
      var d = c ? Math.min(30, nextDay(c)) : 1;
      var tg = targetFor(def, d);
      var doneToday = c && c.last === today;
      var dm = F.demoView && F.demoView(def.exId, { small: true });
      if (dm) body.appendChild(h('div', { class: 'card' }, dm));
      var card = h('div', { class: 'card stack' });
      if (finished) {
        card.appendChild(h('h2', null, 'Challenge complete'));
        card.appendChild(h('p', { class: 'muted' }, 'You finished all 30 days.' + (c.best ? ' Your max test: ' + label(def, c.best) + '.' : '') + ' Be proud of that. Start again any time to beat it.'));
        card.appendChild(h('button', { class: 'btn', onclick: function () { F.confirmSheet('Restart this challenge?', 'Your progress on it goes back to day 1.', 'Restart', function () { save(def.id, function (x) { x.done = []; x.last = ''; x.startedAt = F.dateKey(); }); paint(); }, true); } }, 'Restart'));
      } else {
        card.appendChild(h('p', { class: 'eyebrow' }, c ? 'Day ' + d + ' of 30' : 'Ready to start'));
        card.appendChild(h('h2', null, tg === 0 ? 'Rest day' : tg === -1 ? 'Max test' : label(def, tg)));
        card.appendChild(h('p', { class: 'muted' }, tg === 0 ? 'Recovery is part of the plan. Mark it done and come back tomorrow.'
          : tg === -1 ? 'Final day: do as many as you can with good form, then enter your number.'
          : 'Split it into as many sets as you need. Stop a set when your form slips.' + (def.alt ? ' Too hard? Try ' + F.EX[def.alt].name.toLowerCase() + '.' : '')));
        if (tg === -1) {
          var inp = h('input', { type: 'number', min: 0, max: 1000, inputmode: 'numeric', placeholder: 'Your max (' + (def.unit === 'sec' ? 'seconds' : 'reps') + ')', 'aria-label': 'Your max' });
          card.appendChild(inp);
          card.appendChild(h('button', { class: 'btn primary', onclick: function () {
            var v = Math.round(parseFloat(inp.value)); if (!isFinite(v) || v < 0 || v > 1000) { F.toast('Enter a number from 0 to 1000.'); return; }
            finish(v);
          } }, 'Finish challenge'));
        } else if (doneToday) {
          card.appendChild(h('div', { class: 'notice' }, 'Day done. Come back tomorrow for the next one.'));
        } else {
          card.appendChild(h('button', { class: 'btn primary', onclick: function () { finish(null); } }, F.icon('check', 18), tg === 0 ? 'Take the rest day' : c ? 'Mark day ' + d + ' done' : 'Start day 1'));
        }
      }
      body.appendChild(card);
      body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Your 30 days'),
        h('div', { class: 'ch-grid' }, Array.apply(null, Array(30)).map(function (x, i) {
          var n = i + 1, t = targetFor(def, n), isDone = c && c.done.indexOf(n) !== -1;
          var cls = 'ch-cell' + (isDone ? ' done' : '') + (!isDone && n === d && !finished ? ' cur' : '') + (t === 0 ? ' rest' : '');
          return h('div', { class: cls, title: 'Day ' + n }, h('span', { class: 'n' }, String(n)), h('span', { class: 't' }, isDone ? '✓' : t === 0 ? 'rest' : t === -1 ? 'max' : String(t)));
        }))));
    }
    function finish(best) {
      var day = mine(def.id) ? nextDay(mine(def.id)) : 1;
      save(def.id, function (x) { if (x.done.indexOf(day) === -1) x.done.push(day); x.last = F.dateKey(); if (best != null) x.best = best; });
      var c = mine(def.id);
      if (c && c.done.length >= 30) { F.toast('Challenge complete!'); if (F.confetti) F.confetti(document.getElementById('view')); if (F.beep) F.beep(); }
      else F.toast('Day ' + day + ' done. Nice work.');
      paint();
    }
    paint();
    return root;
  };
})();
