/* Routine Maker: a short set of questions builds a routine (split, days, exercises, rep style, rest),
   shows an honest projection of what progress to expect, and then tracks the routine against real data.
   Projections are typical ranges for people like you, not promises. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) { var el = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function toggleIn(arr, v) { var i = arr.indexOf(v); if (i === -1) arr.push(v); else arr.splice(i, 1); }

  var AREAS = [['chest', 'Chest', ['chest']], ['back', 'Back', ['back', 'traps']], ['shoulders', 'Shoulders', ['shoulders']], ['arms', 'Arms', ['biceps', 'triceps', 'forearms']], ['legs', 'Legs and glutes', ['quads', 'hamstrings', 'glutes']], ['core', 'Core', ['core']]];
  var STYLES = [
    ['balanced', 'Balanced', 'A mix of heavier and lighter sets. The safe default.'],
    ['heavy', 'Heavy and strong', 'Fewer reps, heavier weights, longer rests. Builds strength.'],
    ['pump', 'Pump and size', 'Higher reps, shorter rests. Burns and builds muscle.'],
    ['circuit', 'Fast and sweaty', 'Short rests, keeps your heart rate up. Good when time is tight.']
  ];
  var RESTS = [['short', 'Short rests', 'Move quickly. About 25 percent less rest.'], ['normal', 'Standard rests', 'What the plan suggests for your goal.'], ['long', 'Long rests', 'More recovery between sets. About 25 percent more.']];
  var STRESS = [['low', 'Low'], ['mid', 'Medium'], ['high', 'High']];
  var SLEEP = [[5, 'Under 6 h'], [6, '6 h'], [7, '7 h'], [8, '8 h'], [9, '9 h or more']];
  var OBST = [['time', 'No time', 'Your plan stays short and flexible.'], ['motivation', 'Low motivation', 'Streaks, small wins and a check-in each day help.'], ['boredom', 'I get bored', 'Swap exercises often. Variety keeps it fun.'], ['pain', 'Aches or injury worries', 'Warm up well, keep two reps in reserve, protect sore areas.'], ['none', 'Nothing really', 'Great. Keep going.']];
  var WEEKS = [[8, '8 weeks'], [12, '12 weeks'], [16, '16 weeks'], [24, '24 weeks']];

  /* ---------- answers <-> profile ---------- */
  function fromProfile(p) {
    var f = p.fit || {};
    return {
      goal: p.primaryGoal || (p.goals && p.goals[0]) || 'muscle', experience: p.experience || 'beginner', last: f.lastTrained || 'now',
      days: (p.days || [0, 2, 4]).slice(), duration: p.duration || 45, location: p.location || 'home', equipment: (p.equipment || []).slice(),
      priority: (p.priority || []).slice(), style: p.style || 'balanced', restPref: p.restPref || 'normal', sleep: f.sleepH || 7, stress: p.stress || 'mid',
      activity: f.activity || 'light', cardio: f.cardio || 'some', limits: (p.limits || []).slice(), obstacle: p.obstacle || 'none', weeks: 12, seed: 0
    };
  }
  function toProfile(p, A) {
    var P = clone(p);
    P.primaryGoal = A.goal; if (!P.goals) P.goals = []; if (P.goals.indexOf(A.goal) === -1) P.goals.unshift(A.goal);
    P.experience = A.experience; P.days = A.days.slice().sort(); P.daysPerWeek = P.days.length; P.duration = A.duration; P.location = A.location;
    P.equipment = A.equipment.slice(); P.priority = A.priority.slice(); P.style = A.style; P.restPref = A.restPref; P.stress = A.stress; P.limits = A.limits.slice(); P.obstacle = A.obstacle;
    if (!P.fit) P.fit = F.defaultFit ? F.defaultFit() : {};
    P.fit.sleepH = A.sleep; P.fit.activity = A.activity; P.fit.cardio = A.cardio; P.fit.lastTrained = A.last;
    return P;
  }

  /* ---------- projection (typical ranges, not promises) ---------- */
  function quality(A, P) {
    var q = 1, n = A.days.length;
    if (n <= 2) q *= 0.78; else if (n >= 4) q *= 1.08;
    if (A.sleep <= 5) q *= 0.8; else if (A.sleep >= 8) q *= 1.04;
    if (A.stress === 'high') q *= 0.88; else if (A.stress === 'low') q *= 1.03;
    if (A.duration < 30) q *= 0.88;
    return Math.max(0.5, Math.min(1.15, q));
  }
  F.routineProjection = function (A, P) {
    var q = quality(A, P), exp = A.experience, W = A.weeks, g = A.goal;
    var female = P.sex === 'female', out = { goal: g, weeks: W, q: q, pts: [], notes: [] };
    var i, w;
    function curve(wk, total) { return total * Math.sqrt(wk / W); }
    if (g === 'muscle') {
      var rate = exp === 'beginner' ? [0.6, 1.1] : exp === 'intermediate' ? [0.25, 0.55] : [0.1, 0.28];     // kg lean mass per month
      var sx = female ? 0.6 : 1;
      out.metric = 'Lean mass gained'; out.unit = 'kg'; out.dec = 1;
      for (w = 0; w <= W; w++) out.pts.push({ w: w, lo: rate[0] * sx * q * w / 4.345 * 0.8, hi: rate[1] * sx * q * w / 4.345 });
      out.summary = 'about ' + (out.pts[W].lo).toFixed(1) + ' to ' + (out.pts[W].hi).toFixed(1) + ' kg of new muscle';
      out.notes.push('Muscle needs enough protein and a small calorie surplus. Check Nutrition for your targets.');
    } else if (g === 'strength' || g === 'athletic' || g === 'fitness') {
      var tot = exp === 'beginner' ? [18, 32] : exp === 'intermediate' ? [8, 15] : [3, 7];                      // percent on main lifts over 12 weeks
      var k = (g === 'strength' ? 1 : 0.75) * q * Math.sqrt(W / 12);
      out.metric = 'Strength gain on main lifts'; out.unit = '%'; out.dec = 0;
      for (w = 0; w <= W; w++) out.pts.push({ w: w, lo: curve(w, tot[0]) * k * 0.8, hi: curve(w, tot[1]) * k });
      out.summary = 'roughly ' + Math.round(out.pts[W].lo) + ' to ' + Math.round(out.pts[W].hi) + ' percent stronger on your main lifts';
      out.notes.push('Strength comes fast at first and then slows. That slowdown is normal, not a plateau you caused.');
    } else if (g === 'fatloss') {
      var wt = P.weightKg || 75, pr = [0.35, 0.75];                                                                // percent of body weight per week
      out.metric = 'Body weight change'; out.unit = 'kg'; out.dec = 1; out.down = true;
      for (w = 0; w <= W; w++) out.pts.push({ w: w, lo: wt * pr[0] / 100 * w * Math.min(1, q), hi: wt * pr[1] / 100 * w * Math.min(1, q) });
      out.summary = 'about ' + out.pts[W].lo.toFixed(1) + ' to ' + out.pts[W].hi.toFixed(1) + ' kg lighter';
      out.notes.push('Fat loss is mostly decided by food. Training protects your muscle and raises your daily burn, so pair it with your Nutrition plan.');
      out.notes.push('Losing more than about 1 percent of body weight a week is too fast for most people.');
    } else if (g === 'endurance') {
      var et = exp === 'beginner' ? [15, 30] : exp === 'intermediate' ? [8, 16] : [3, 8];
      out.metric = 'Stamina gain'; out.unit = '%'; out.dec = 0;
      for (w = 0; w <= W; w++) out.pts.push({ w: w, lo: curve(w, et[0]) * q * Math.sqrt(W / 12) * 0.8, hi: curve(w, et[1]) * q * Math.sqrt(W / 12) });
      out.summary = 'roughly ' + Math.round(out.pts[W].lo) + ' to ' + Math.round(out.pts[W].hi) + ' percent more stamina';
    } else {
      var n = A.days.length;
      out.metric = 'Workouts completed'; out.unit = ''; out.dec = 0; out.count = true;
      for (w = 0; w <= W; w++) out.pts.push({ w: w, lo: Math.round(n * w * 0.7), hi: n * w });
      out.summary = Math.round(n * W * 0.7) + ' to ' + n * W + ' workouts, which is what builds a lasting habit';
    }
    if (q < 0.85) out.notes.push('Your answers (few days, short sleep or high stress) lower the estimate a little. Improving sleep helps more than most people expect.');
    return out;
  }

  function fmtNum(v, dec) { return dec ? (Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec) : String(Math.round(v)); }

  /* Band chart: low-high range per week, optional actual points. */
  function chart(pr, actual) {
    var Wd = 320, Ht = 170, L = 38, R = 10, T = 12, B = 26, W = pr.weeks;
    var maxV = Math.max.apply(null, pr.pts.map(function (p) { return p.hi; }).concat(actual ? actual.map(function (a) { return a.v; }) : []), 0.01) * 1.08;
    function X(w) { return L + (Wd - L - R) * w / W; }
    function Y(v) { return Ht - B - (Ht - B - T) * v / maxV; }
    var s = svg('svg', { viewBox: '0 0 ' + Wd + ' ' + Ht, class: 'rt-chart', role: 'img', 'aria-label': pr.metric + ' over ' + W + ' weeks: typical range ' + pr.summary });
    [0, 0.5, 1].forEach(function (f) {
      var y = Y(maxV / 1.08 * f);
      s.appendChild(svg('line', { x1: L, x2: Wd - R, y1: y, y2: y, stroke: 'currentColor', 'stroke-opacity': '0.1' }));
      var t = svg('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', 'font-size': '10', fill: 'currentColor', 'fill-opacity': '0.6' }); t.textContent = fmtNum(maxV / 1.08 * f, pr.dec) + (pr.unit && pr.unit !== 'kg' ? pr.unit : ''); s.appendChild(t);
    });
    var top = pr.pts.map(function (p) { return X(p.w) + ',' + Y(p.hi); }), bot = pr.pts.slice().reverse().map(function (p) { return X(p.w) + ',' + Y(p.lo); });
    s.appendChild(svg('polygon', { points: top.concat(bot).join(' '), class: 'rt-band' }));
    s.appendChild(svg('polyline', { points: pr.pts.map(function (p) { return X(p.w) + ',' + Y((p.lo + p.hi) / 2); }).join(' '), class: 'rt-mid', fill: 'none', pathLength: '1' }));
    [0, Math.round(W / 2), W].forEach(function (w) { var t = svg('text', { x: X(w), y: Ht - 8, 'text-anchor': w === 0 ? 'start' : w === W ? 'end' : 'middle', 'font-size': '10', fill: 'currentColor', 'fill-opacity': '0.6' }); t.textContent = w === 0 ? 'Start' : 'Week ' + w; s.appendChild(t); });
    if (actual && actual.length) {
      s.appendChild(svg('polyline', { points: actual.map(function (a) { return X(Math.min(W, a.w)) + ',' + Y(a.v); }).join(' '), class: 'rt-act', fill: 'none' }));
      actual.forEach(function (a) { s.appendChild(svg('circle', { cx: X(Math.min(W, a.w)), cy: Y(a.v), r: 3.6, class: 'rt-dot' })); });
    }
    return s;
  }

  /* ---------- wizard ---------- */
  function chip(label, on, fn) { return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: fn }, label); }
  function choice(t, sub, on, fn) { return h('button', { type: 'button', class: 'choice' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: fn }, h('strong', null, t), sub ? h('span', null, sub) : null); }
  function live(build) { var host = h('div', { class: 'live' }); function paint() { host.innerHTML = ''; host.appendChild(build(paint)); } paint(); return host; }

  var STEPS = [
    { title: 'What is your main goal?', sub: 'One goal. Your sets, reps and rest follow it.', check: function (A) { return A.goal ? '' : 'Pick a goal.'; },
      build: function (A, rp) { return h('div', { class: 'row gap wrap' }, F.GOALS.map(function (g) { return choice(g.label, '', A.goal === g.id, function () { A.goal = g.id; rp(); }); })); } },
    { title: 'Your training background', sub: 'This sets how hard the routine starts.', check: function () { return ''; },
      build: function (A, rp) {
        return h('div', { class: 'stack' },
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Experience'), h('div', { class: 'row gap wrap' }, [['beginner', 'Beginner', 'Under 6 months'], ['intermediate', 'Intermediate', '6 months to 2 years'], ['advanced', 'Advanced', 'Over 2 years']].map(function (o) { return choice(o[1], o[2], A.experience === o[0], function () { A.experience = o[0]; rp(); }); }))),
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'When did you last train regularly?'), h('div', { class: 'row gap wrap' }, (F.FIT_LAST || []).map(function (o) { return chip(o[1], A.last === o[0], function () { A.last = o[0]; rp(); }); }))));
      } },
    { title: 'Which days can you train?', sub: 'Pick 1 to 6 days so you keep at least one rest day.', check: function (A) { return A.days.length < 1 ? 'Pick at least one day.' : A.days.length > 6 ? 'Pick 6 days or fewer.' : ''; },
      build: function (A, rp) {
        var rec = F.recommendSplit({ days: A.days, experience: A.experience, primaryGoal: A.goal });
        return h('div', { class: 'stack' }, h('div', { class: 'row gap wrap' }, F.DAY_NAMES.map(function (n, i) { return chip(n, A.days.indexOf(i) !== -1, function () { toggleIn(A.days, i); A.days.sort(); rp(); }); })),
          h('p', { class: 'hint' }, A.days.length + ' day' + (A.days.length === 1 ? '' : 's') + '. ' + rec.reason));
      } },
    { title: 'How long is each session?', sub: 'Including a short warm-up. Be honest, a routine you can finish beats a long one you skip.', check: function () { return ''; },
      build: function (A) {
        var out = h('strong', { class: 'rt-big' }, A.duration + ' minutes');
        return h('div', { class: 'stack' }, out, h('input', { type: 'range', min: 20, max: 90, step: 5, value: A.duration, 'aria-label': 'Session length in minutes', oninput: function (e) { A.duration = parseInt(e.target.value, 10); out.textContent = A.duration + ' minutes'; } }));
      } },
    { title: 'Where and with what?', sub: 'We only use what you tick.', check: function () { return ''; },
      build: function (A, rp) {
        return h('div', { class: 'stack' },
          h('div', { class: 'row gap wrap' }, choice('At home', 'Bodyweight and what you own', A.location === 'home', function () { A.location = 'home'; rp(); }), choice('At a gym', 'Machines, cables, free weights', A.location === 'gym', function () { A.location = 'gym'; if (A.equipment.length < 3) A.equipment = F.GYM_EQUIP.slice(); rp(); })),
          h('div', { class: 'row gap wrap' }, h('button', { type: 'button', class: 'chip on locked', disabled: true }, 'Bodyweight (always)'), Object.keys(F.EQUIP_LABEL).map(function (k) { return chip(F.EQUIP_LABEL[k], A.equipment.indexOf(k) !== -1, function () { toggleIn(A.equipment, k); rp(); }); })));
      } },
    { title: 'Anything you want to bring up?', sub: 'Priority areas get extra exercises when there is room. Optional.', check: function () { return ''; },
      build: function (A, rp) {
        return h('div', { class: 'row gap wrap' }, AREAS.map(function (a) {
          var on = a[2].every(function (m) { return A.priority.indexOf(m) !== -1; });
          return chip(a[1], on, function () { a[2].forEach(function (m) { var i = A.priority.indexOf(m); if (on && i !== -1) A.priority.splice(i, 1); else if (!on && i === -1) A.priority.push(m); }); rp(); });
        }));
      } },
    { title: 'How do you like to train?', sub: 'This changes reps and rest on every exercise.', check: function () { return ''; },
      build: function (A, rp) { return h('div', { class: 'stack' }, h('div', { class: 'row gap wrap' }, STYLES.map(function (o) { return choice(o[1], o[2], A.style === o[0], function () { A.style = o[0]; rp(); }); })), h('div', { class: 'field' }, h('div', { class: 'label' }, 'Rest between sets'), h('div', { class: 'row gap wrap' }, RESTS.map(function (o) { return choice(o[1], o[2], A.restPref === o[0], function () { A.restPref = o[0]; rp(); }); })))); } },
    { title: 'Recovery and daily life', sub: 'Recovery decides how much training your body can turn into progress.', check: function () { return ''; },
      build: function (A, rp) {
        return h('div', { class: 'stack' },
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Sleep per night'), h('div', { class: 'row gap wrap' }, SLEEP.map(function (o) { return chip(o[1], A.sleep === o[0], function () { A.sleep = o[0]; rp(); }); }))),
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Stress level lately'), h('div', { class: 'row gap wrap' }, STRESS.map(function (o) { return chip(o[1], A.stress === o[0], function () { A.stress = o[0]; rp(); }); }))),
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Daily activity outside training'), h('div', { class: 'row gap wrap' }, (F.FIT_ACTIVITY || []).map(function (o) { return chip(o[1], A.activity === o[0], function () { A.activity = o[0]; rp(); }); }))));
      } },
    { title: 'Cardio and protecting your body', sub: 'Exercises that load a protected area heavily are left out. Not medical advice: if something hurts, see a doctor or physio.', check: function () { return ''; },
      build: function (A, rp) {
        return h('div', { class: 'stack' },
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Cardio in your routine'), h('div', { class: 'row gap wrap' }, (F.FIT_CARDIO || []).map(function (o) { return chip(o[1], A.cardio === o[0], function () { A.cardio = o[0]; rp(); }); }))),
          h('div', { class: 'field' }, h('div', { class: 'label' }, 'Areas to protect'), h('div', { class: 'row gap wrap' }, Object.keys(F.LIMIT_KEYS).map(function (k) { return chip(F.LIMIT_KEYS[k], A.limits.indexOf(k) !== -1, function () { toggleIn(A.limits, k); rp(); }); }))));
      } },
    { title: 'What usually gets in the way?', sub: 'So the plan and your tips fit real life. Then choose how far ahead to look.', check: function () { return ''; },
      build: function (A, rp) { return h('div', { class: 'stack' }, h('div', { class: 'row gap wrap' }, OBST.map(function (o) { return choice(o[1], o[2], A.obstacle === o[0], function () { A.obstacle = o[0]; rp(); }); })), h('div', { class: 'field' }, h('div', { class: 'label' }, 'Look ahead'), h('div', { class: 'row gap wrap' }, WEEKS.map(function (o) { return chip(o[1], A.weeks === o[0], function () { A.weeks = o[0]; rp(); }); })))); } }
  ];

  function weeklySets(prog) {
    var m = {};
    prog.workouts.forEach(function (w) { w.exercises.forEach(function (e) { var mm = F.EX[e.exId].m; m[mm] = (m[mm] || 0) + e.sets; }); });
    return m;
  }

  function wizard(A, step, p) {
    var s = STEPS[step], root = h('div', { class: 'onboard rt-wiz slide-fwd' });
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    root.appendChild(h('div', { class: 'steps', 'aria-label': 'Question ' + (step + 1) + ' of ' + STEPS.length }, STEPS.map(function (x, i) { return h('span', { class: 'seg' + (i < step ? ' done' : i === step ? ' cur' : '') }); })));
    root.appendChild(h('div', { class: 'ob-head' }, h('p', { class: 'eyebrow' }, 'Training routine · ' + (step + 1) + ' of ' + STEPS.length), h('h1', null, s.title), h('p', { class: 'muted' }, s.sub)));
    root.appendChild(live(function (rp) { return s.build(A, rp); }));
    root.appendChild(err);
    root.appendChild(h('div', { class: 'row gap between' },
      h('button', { class: 'btn', onclick: function () { if (step === 0) F.go(F.store.get().settings.routine ? 'routine' : 'workouts'); else F.go('routine', { edit: true, a: A, step: step - 1 }); } }, F.icon('back', 18), step === 0 ? 'Cancel' : 'Back'),
      h('button', { class: 'btn primary', onclick: function () {
        var m = s.check(A); if (m) { err.textContent = m; err.hidden = false; return; }
        if (step < STEPS.length - 1) F.go('routine', { edit: true, a: A, step: step + 1 }); else F.go('routine', { edit: true, a: A, step: STEPS.length });
      } }, step === STEPS.length - 1 ? 'Build my routine' : 'Next', F.icon('next', 18))));
    document.body.classList.add('wiz'); root._cleanup = function () { document.body.classList.remove('wiz'); };
    return root;
  }

  /* ---------- result: preview before saving ---------- */
  function result(A, p) {
    var P = toProfile(p, A), prog = F.generateProgram(P, { seed: A.seed || 0 }), pr = F.routineProjection(A, P);
    var root = h('div', { class: 'stack lg rt-res' });
    root.appendChild(F.pageHead('Your routine', 'Built from your answers', function () { F.go('routine', { edit: true, a: A, step: STEPS.length - 1 }); }));
    root.appendChild(h('div', { class: 'card stack rt-hero' }, h('p', { class: 'eyebrow' }, F.goalLabel(A.goal)),
      h('h2', null, prog.workouts.length + ' days a week, about ' + A.duration + ' minutes'),
      h('p', { class: 'muted' }, prog.splitReason),
      h('div', { class: 'row gap wrap' }, h('span', { class: 'tag' }, (STYLES.filter(function (x) { return x[0] === A.style; })[0] || [0, 'Balanced'])[1]), h('span', { class: 'tag' }, (RESTS.filter(function (x) { return x[0] === A.restPref; })[0] || [0, 'Standard rests'])[1]), A.limits.length ? h('span', { class: 'tag' }, 'Protecting ' + A.limits.map(function (k) { return F.LIMIT_KEYS[k].toLowerCase(); }).join(', ')) : null)));
    prog.workouts.forEach(function (w) {
      root.appendChild(h('details', { class: 'card fold rt-day' }, h('summary', null, h('strong', null, F.DAY_NAMES[w.dayIdx] + ' · ' + w.name), h('span', { class: 'muted small' }, w.exercises.length + ' exercises · ' + F.estMinutes(w.exercises) + ' min')),
        h('ul', { class: 'bullets' }, w.exercises.map(function (e) { return h('li', null, F.EX[e.exId].name + ': ' + e.sets + ' × ' + e.reps + ', rest ' + e.rest + ' s'); }))));
    });
    var sets = weeklySets(prog), mx = Math.max(12, Math.max.apply(null, Object.keys(sets).map(function (k) { return sets[k]; })));
    var vol = h('div', { class: 'card stack' }, h('h3', null, 'Weekly sets per muscle'), h('p', { class: 'muted small' }, 'Roughly 10 to 20 hard sets per muscle a week suits most people who want to grow.'));
    Object.keys(F.MUSCLE_LABEL).forEach(function (m, i) {
      var n = sets[m] || 0;
      vol.appendChild(h('div', { class: 'vol-row', style: 'animation-delay:' + i * 40 + 'ms' }, h('span', { class: 'vol-name' }, F.MUSCLE_LABEL[m]), h('span', { class: 'vol-bar' }, h('span', { class: 'vol-fill ' + (n < 8 ? 'low' : n > 22 ? 'high' : 'ok'), style: 'width:' + Math.min(100, Math.round(n / mx * 100)) + '%' })), h('span', { class: 'vol-n' }, String(n))));
    });
    root.appendChild(vol);
    var pc = h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, 'What progress can look like'), h('h3', null, 'In ' + A.weeks + ' weeks: ' + pr.summary));
    pc.appendChild(chart(pr));
    pc.appendChild(h('p', { class: 'muted small' }, 'The shaded band is the typical range for ' + (A.experience === 'beginner' ? 'beginners' : A.experience === 'intermediate' ? 'intermediate lifters' : 'advanced lifters') + ' who train as planned, sleep and eat well. It is an estimate, not a promise. Some people are faster, some slower.'));
    pr.notes.forEach(function (n) { pc.appendChild(h('p', { class: 'cue' }, n)); });
    root.appendChild(pc);
    function save(then) {
      var wkg = (function () { var m = F.store.get().measurements.filter(function (x) { return x.weightKg; }).sort(function (a, b) { return b.ts - a.ts; })[0]; return m ? m.weightKg : p.weightKg; })();
      var ok = F.commit(function (s) {
        s.profile = P;
        if (then !== 'ai') { prog.source = 'rules'; prog.routine = true; s.program = prog; }
        s.settings = s.settings || {};
        s.settings.routine = { goal: A.goal, weeks: A.weeks, startedAt: Date.now(), startWeightKg: wkg || null, days: A.days.length, experience: A.experience, style: A.style, obstacle: A.obstacle, sleep: A.sleep, stress: A.stress, q: Math.round(pr.q * 100) / 100 };
      }, then === 'ai' ? '' : 'Routine saved.');
      if (!ok) return;
      if (then === 'ai') F.go('generating', { program: true });
      else F.go('routine');
    }
    root.appendChild(h('div', { class: 'stack' },
      h('button', { class: 'btn primary big', onclick: function () { save('rules'); } }, F.icon('check', 18), 'Use this routine'),
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn', onclick: function () { A.seed = (A.seed || 0) + 1; F.go('routine', { edit: true, a: A, step: STEPS.length }); } }, F.icon('swap', 16), 'Shuffle exercises'),
        h('button', { class: 'btn', onclick: function () { save('ai'); } }, F.icon('bolt', 16), 'Let the AI refine it')),
      h('p', { class: 'muted small' }, 'Using it replaces your current program. Your workout history stays.')));
    return root;
  }

  /* ---------- tracker ---------- */
  function sessionsSince(ts) { return F.store.get().sessions.filter(function (s) { return (s.startedAt || s.endedAt) >= ts; }); }
  function strengthChange(R) {
    var by = {};
    sessionsSince(R.startedAt).sort(function (a, b) { return a.endedAt - b.endedAt; }).forEach(function (s) {
      var best = {};
      s.sets.forEach(function (x) { if (x.done && x.reps > 0) { var v = x.weight > 0 ? F.est1RM(x.weight, x.reps) : x.reps; if (!best[x.exId] || v > best[x.exId]) best[x.exId] = v; } });
      Object.keys(best).forEach(function (id) { (by[id] = by[id] || []).push(best[id]); });
    });
    var ch = [];
    Object.keys(by).forEach(function (id) { var a = by[id]; if (a.length >= 2 && a[0] > 0) ch.push((Math.max.apply(null, a) - a[0]) / a[0] * 100); });
    return ch.length ? ch.reduce(function (t, v) { return t + v; }, 0) / ch.length : null;
  }
  function tracker(R, p) {
    var st = F.store.get(), now = Date.now(), elapsedDays = Math.max(0, (now - R.startedAt) / 86400000), wk = Math.min(R.weeks, Math.floor(elapsedDays / 7) + 1);
    var A = fromProfile(p); A.goal = R.goal; A.weeks = R.weeks; A.experience = R.experience || A.experience; A.sleep = R.sleep || A.sleep; A.stress = R.stress || A.stress;
    var pr = F.routineProjection(A, p);
    var done = sessionsSince(R.startedAt).length, planned = Math.max(1, Math.round(elapsedDays / 7 * R.days)), adh = Math.min(100, Math.round(done / planned * 100));
    var sc = strengthChange(R), wnow = (function () { var m = st.measurements.filter(function (x) { return x.weightKg && x.ts >= R.startedAt - 86400000; }).sort(function (a, b) { return b.ts - a.ts; })[0]; return m ? m.weightKg : null; })();
    var wd = wnow != null && R.startWeightKg ? wnow - R.startWeightKg : null, unit = F.wLabel();
    var root = h('div', { class: 'stack lg rt-track' });
    root.appendChild(F.pageHead('Routine', F.goalLabel(R.goal) + ' · week ' + wk + ' of ' + R.weeks));
    /* adherence ring */
    var ring = svg('svg', { viewBox: '0 0 120 120', class: 'rt-ring', 'aria-hidden': 'true' }), RL = 2 * Math.PI * 50;
    ring.appendChild(svg('circle', { cx: 60, cy: 60, r: 50, fill: 'none', 'stroke-width': 10, stroke: 'currentColor', 'stroke-opacity': '0.12' }));
    ring.appendChild(svg('circle', { cx: 60, cy: 60, r: 50, fill: 'none', 'stroke-width': 10, 'stroke-linecap': 'round', stroke: 'var(--accent)', transform: 'rotate(-90 60 60)', 'stroke-dasharray': (RL * adh / 100).toFixed(1) + ' ' + RL.toFixed(1), class: 'rt-ring-arc' }));
    root.appendChild(h('div', { class: 'card rt-top' }, h('div', { class: 'rt-ringwrap' }, ring, h('div', { class: 'rt-ringmid' }, h('b', null, adh + '%'), h('span', null, 'on track'))),
      h('div', { class: 'stack tight grow' }, h('strong', null, done + ' of about ' + planned + ' planned workouts done'),
        h('p', { class: 'muted small' }, adh >= 85 ? 'Excellent consistency. This is what drives results.' : adh >= 60 ? 'Solid. A couple more sessions a month would speed things up.' : 'Behind plan, and that is fine. Pick the next planned day and do a short version.'),
        h('div', { class: 'row gap wrap' }, h('button', { class: 'btn small primary', onclick: function () { F.go('workouts'); } }, 'Open plan'), h('button', { class: 'btn small', onclick: function () { F.go('library'); } }, 'Library')))));
    root.appendChild(h('div', { class: 'tiles' }, F.tile(String(Math.min(wk, R.weeks)), 'Week of ' + R.weeks), F.tile(String(done), 'Workouts done'),
      F.tile(sc == null ? '-' : (sc >= 0 ? '+' : '') + Math.round(sc) + '%', 'Strength change'), F.tile(wd == null ? '-' : (wd > 0 ? '+' : '') + (Math.round(F.units.kgToDisp(wd, unit) * 10) / 10) + ' ' + unit, 'Weight change')));
    /* projection chart with actual overlay */
    var actual = null;
    if (R.goal === 'strength' || R.goal === 'athletic' || R.goal === 'fitness') { if (sc != null) actual = [{ w: 0, v: 0 }, { w: Math.min(R.weeks, elapsedDays / 7), v: Math.max(0, sc) }]; }
    else if (R.goal === 'fatloss' && wd != null) actual = [{ w: 0, v: 0 }, { w: Math.min(R.weeks, elapsedDays / 7), v: Math.max(0, -wd) }];
    else if (pr.count) actual = [{ w: 0, v: 0 }, { w: Math.min(R.weeks, elapsedDays / 7), v: done }];
    var pc = h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, 'Typical range vs you'), h('h3', null, pr.metric));
    pc.appendChild(chart(pr, actual));
    pc.appendChild(h('p', { class: 'muted small' }, actual ? 'The line is you. The band is the typical range for your answers.' : R.goal === 'muscle' ? 'Muscle gain cannot be measured exactly by weight alone. Track your weight, your tape measurements and the weights you lift.' : 'Log a workout and a weigh-in to see your line here.'));
    root.appendChild(pc);
    /* milestones */
    var allSess = sessionsSince(R.startedAt);
    var ms = [
      { w: 1, t: 'Finish your first week of workouts', ok: allSess.length >= Math.max(1, R.days - 1) },
      { w: 2, t: 'Log a weigh-in or measurement', ok: st.measurements.some(function (m) { return m.ts >= R.startedAt; }) },
      { w: 4, t: 'Complete about 80 percent of planned sessions for a month', ok: elapsedDays >= 28 && done >= Math.round(R.days * 4 * 0.8) },
      { w: 6, t: 'Raise the weight or reps on at least one lift', ok: sc != null && sc > 0 },
      { w: Math.max(8, Math.round(R.weeks / 2)), t: 'Halfway: retake the routine questions and adjust', ok: false },
      { w: R.weeks, t: 'Reach the end of your routine and set a new goal', ok: elapsedDays >= R.weeks * 7 }
    ].filter(function (m, i, a) { return m.w <= R.weeks && a.findIndex(function (z) { return z.t === m.t; }) === i; });
    var mc = h('div', { class: 'card stack' }, h('h3', null, 'Milestones'));
    ms.forEach(function (m) { mc.appendChild(h('div', { class: 'rt-ms' + (m.ok ? ' ok' : '') }, h('span', { class: 'rt-ms-dot' }, m.ok ? F.icon('check', 14) : ''), h('span', { class: 'grow' }, m.t), h('span', { class: 'muted small' }, 'week ' + m.w))); });
    root.appendChild(mc);
    /* tailored tips */
    var tips = [];
    if (R.obstacle && R.obstacle !== 'none') tips.push((OBST.filter(function (o) { return o[0] === R.obstacle; })[0] || [0, '', ''])[2]);
    if (R.sleep && R.sleep <= 5) tips.push('You sleep under 6 hours. Even 30 minutes more helps recovery, mood and strength. Try the Recharge tab.');
    if (R.stress === 'high') tips.push('Stress is high, so volume is a little lower. Keep two reps in reserve and do not chase failure.');
    if (R.goal === 'fatloss' || R.goal === 'muscle') tips.push('Eating decides half of this goal. Check your calorie and protein targets in Nutrition.');
    tips.push('Deload every 4th week if you feel run down: same exercises, one set fewer.');
    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Tips for you'), h('ul', { class: 'bullets' }, tips.map(function (t) { return h('li', null, t); }))));
    root.appendChild(h('div', { class: 'row gap wrap' },
      h('button', { class: 'btn primary', onclick: function () { F.go('routine', { edit: true, a: fromProfile(p), step: 0 }); } }, 'Redo the questions'),
      h('button', { class: 'btn danger ghost', onclick: function () { F.confirmSheet('Stop tracking this routine?', 'Your program and workout history stay. Only the routine tracker is removed.', 'Stop tracking', function () { F.commit(function (s) { delete s.settings.routine; }, 'Routine tracker removed.'); F.go('routine'); }, true); } }, 'Stop tracking')));
    return root;
  }

  F.views.routine = function (params) {
    params = params || {};
    var st = F.store.get(), p = st.profile;
    if (!p) return F.emptyState('Finish setting up first', 'The Routine Maker uses your profile.', 'Back', function () { F.go('workouts'); });
    var R = (st.settings || {}).routine;
    if (!params.edit && R) return tracker(R, p);
    if (!params.edit && !params.a) {
      var intro = h('div', { class: 'stack lg rt-intro' }, F.pageHead('Training routine', 'Questions in, workout routine out', function () { F.go('workouts'); }),
        h('div', { class: 'card stack rt-hero' }, h('p', { class: 'eyebrow' }, 'About 2 minutes'), h('h2', null, 'Build a routine that fits your life'),
          h('p', { class: 'muted' }, 'Answer ' + STEPS.length + ' short questions about your goal, schedule, recovery and how you like to train. You get a full routine, a realistic estimate of progress, and a tracker that compares you with it.'),
          h('ul', { class: 'bullets' }, h('li', null, 'Reps, rest and volume follow your answers'), h('li', null, 'Honest ranges, never promises'), h('li', null, 'Progress tracked from your real workouts and weigh-ins')),
          h('button', { class: 'btn primary big', onclick: function () { F.go('routine', { edit: true, a: fromProfile(p), step: 0 }); } }, 'Start', F.icon('next', 18))));
      return intro;
    }
    var A = params.a || fromProfile(p), step = params.step || 0;
    if (step >= STEPS.length) return result(A, p);
    return wizard(A, step, p);
  };

  /* A card for the Workouts screen. */
  F.routineEntry = function () {
    var R = (F.store.get().settings || {}).routine;
    return h('button', { class: 'card rt-entry', onclick: function () { F.go('routine'); } },
      h('span', { class: 'rt-entry-ic' }, F.icon('target', 22)),
      h('div', { class: 'grow stack tight' }, h('strong', null, R ? 'Training routine tracker' : 'Training routine builder'), h('span', { class: 'muted small' }, R ? 'See progress against your routine' : 'Answer questions, get a routine and a progress forecast')),
      F.icon('next', 18));
  };
})();
