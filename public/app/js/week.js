/* Weekly scorecard and game plan: pulls training, challenges, meals, water, sleep and weight into one score,
   shows what to fix, and gives one-tap actions for next week. Works offline; the AI review is an optional extra. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function pct(v) { return Math.round(Math.max(0, Math.min(1, v)) * 100); }
  function dayList(offsetWeeks) {
    var s = F.startOfWeek(), out = [], today = F.dateKey(), cur = offsetWeeks === 0;
    s = new Date(s.getTime()); s.setDate(s.getDate() + offsetWeeks * 7);
    for (var i = 0; i < 7; i++) { var d = new Date(s.getTime()); d.setDate(d.getDate() + i); var k = F.dateKey(d); if (cur && k > today) break; out.push({ key: k, idx: i, d: d, today: cur && k === today }); }
    return out;
  }

  /* One week's numbers. offsetWeeks 0 = this week so far, -1 = last week. */
  F.weekStats = function (offsetWeeks) {
    var st = F.store.get(), p = st.profile, prog = st.program, days = dayList(offsetWeeks), cur = offsetWeeks === 0;
    var keys = {}; days.forEach(function (x) { keys[x.key] = 1; });
    var out = { days: days, cur: cur, parts: {}, notes: { wins: [], gaps: [] } };

    // training
    var sessions = st.sessions.filter(function (s) { return keys[F.dateKey(new Date(s.startedAt || s.endedAt))]; });
    var chDays = 0, chal = (st.settings || {}).challenges || {};
    Object.keys(chal).forEach(function (k) { var x = chal[k]; if (x && x.v === 2 && x.log) Object.keys(x.log).forEach(function (d) { if (keys[x.log[d]]) chDays++; }); });
    var planned = prog ? prog.workouts.length : 0;
    var target = planned ? (cur ? Math.max(1, Math.ceil(planned * days.length / 7)) : planned) : 3;
    var eff = sessions.length + chDays * 0.5;
    out.sessions = sessions.length; out.chDays = chDays; out.planned = planned;
    out.parts.training = Math.min(1, eff / Math.max(1, target));

    // meals
    var mp = st.mealPlan;
    if (mp) {
      var pl = 0, ea = 0;
      days.forEach(function (x) { if (x.today && days.length > 1) return; var dm = mp.days[x.idx]; if (!dm) return; pl += dm.length; var e = (st.eaten || {})[x.key] || {}; dm.forEach(function (m, i) { if (e[i]) ea++; }); });
      if (pl) { out.parts.nutrition = Math.min(1, ea / pl); out.meals = [ea, pl]; }
    }
    // water
    var goal = F.waterGoal ? F.waterGoal(p) : 8, wsum = 0, wn = 0;
    days.forEach(function (x) { if (x.today && days.length > 1) return; wsum += Math.min(1, (((st.water || {})[x.key]) || 0) / goal); wn++; });
    if (wn) { out.parts.water = wsum / wn; out.waterAvg = wsum / wn; }
    // sleep
    var sl = (st.settings || {}).sleep;
    if (sl && sl.set) {
      var hrs = [], need = sl.need || 8;
      days.forEach(function (x) { var e = sl.log && sl.log[x.key]; if (e) hrs.push(e.hrs); });
      if (hrs.length) { out.sleepAvg = hrs.reduce(function (a, b) { return a + b; }, 0) / hrs.length; out.sleepNeed = need; out.parts.sleep = Math.min(1, out.sleepAvg / need); out.sleepN = hrs.length; }
    }
    var W = { training: 0.4, nutrition: 0.25, water: 0.1, sleep: 0.25 }, tw = 0, sum = 0;
    Object.keys(out.parts).forEach(function (k) { tw += W[k]; sum += W[k] * out.parts[k]; });
    out.score = tw ? Math.round(100 * sum / tw) : 0;
    return out;
  };

  /* Weight trend over the last 4 weeks compared with what the goal calls for. */
  function weightPace(p, st) {
    var ms = st.measurements.filter(function (m) { return m.weightKg && m.ts > Date.now() - 28 * 86400000; }).sort(function (a, b) { return a.ts - b.ts; });
    if (ms.length < 2) return null;
    var first = ms[0], last = ms[ms.length - 1], wks = (last.ts - first.ts) / (7 * 86400000);
    if (wks < 1) return null;
    var rate = (last.weightKg - first.weightKg) / wks, pctRate = rate / last.weightKg * 100, g = p.primaryGoal;
    var want = g === 'fatloss' ? [-1, -0.25] : g === 'muscle' || g === 'strength' || g === 'athletic' ? [0.1, 0.5] : [-0.3, 0.3];
    var status, advice;
    if (pctRate < want[0]) { status = g === 'fatloss' ? 'Faster than planned' : 'Below target'; advice = g === 'fatloss' ? 'Losing this fast can cost muscle and energy. Eat a little more and keep protein up.' : g === 'muscle' || g === 'strength' || g === 'athletic' ? 'Weight is dropping. Add a little food, especially around training.' : 'Weight is drifting down. Eat slightly more if that is not your aim.'; }
    else if (pctRate > want[1]) { status = g === 'fatloss' ? 'Not losing yet' : 'Faster than planned'; advice = g === 'fatloss' ? 'Trim portions a little, move more on rest days, and check your meal tracking.' : g === 'muscle' || g === 'strength' || g === 'athletic' ? 'Gaining faster than needed. Some of it will be fat, so ease the food slightly.' : 'Weight is drifting up. Tighten portions a little if that is not your aim.'; }
    else { status = 'On track'; advice = 'Your weight is moving at a healthy pace for your goal. Stay consistent.'; }
    return { rate: rate, pctRate: pctRate, status: status, advice: advice, from: first.weightKg, to: last.weightKg, wks: wks, ok: status === 'On track' };
  }
  F.weightPace = weightPace;

  function label(sc) { return sc >= 85 ? 'Excellent week' : sc >= 70 ? 'Strong week' : sc >= 50 ? 'Solid, room to grow' : sc >= 30 ? 'Getting started' : 'Fresh start'; }

  function actions(p, st, w, last, pace) {
    var a = [], prog = st.program, sl = (st.settings || {}).sleep, chal = (st.settings || {}).challenges || {};
    if (prog && w.parts.training != null && w.parts.training < 1) {
      var done = {}; st.sessions.forEach(function (s) { if (w.days.some(function (x) { return x.key === F.dateKey(new Date(s.startedAt || s.endedAt)); })) done[s.workoutId] = 1; });
      var left = prog.workouts.filter(function (x) { return !done[x.id]; })[0];
      if (left) a.push({ t: 'Train: ' + left.name, d: 'You are behind your plan this week. Doing this one gets you back on pace.', b: 'Start workout', f: function () { F.startWorkout(left.id); } });
    }
    if (!st.measurements.some(function (m) { return m.weightKg && m.ts > Date.now() - 7 * 86400000; })) a.push({ t: 'Log your weight', d: 'One weigh-in a week, same time of day, shows your real trend.', b: 'Record now', f: function () { F.go('progress', { focus: 'measure' }); } });
    if (!sl || !sl.set) a.push({ t: 'Set up your sleep plan', d: 'Sleep is where your results happen. It takes a minute.', b: 'Open Recharge', f: function () { F.go('sleep'); } });
    else if (w.sleepAvg != null && w.sleepAvg < w.sleepNeed - 0.5) a.push({ t: 'Sleep more this week', d: 'You averaged ' + w.sleepAvg.toFixed(1) + ' h against a goal of ' + w.sleepNeed + ' h. Go to bed 30 minutes earlier.', b: 'See tonight\'s plan', f: function () { F.go('sleep'); } });
    else if (w.sleepAvg == null) a.push({ t: 'Log your sleep', d: 'Log a few nights to unlock your recovery score.', b: 'Log last night', f: function () { F.go('sleep'); } });
    if (w.parts.nutrition != null && w.parts.nutrition < 0.6) a.push({ t: 'Tick meals as you eat them', d: 'Only ' + w.meals[0] + ' of ' + w.meals[1] + ' planned meals were logged. What gets tracked gets done.', b: 'Open meals', f: function () { F.go('nutrition'); } });
    if (w.parts.water != null && w.parts.water < 0.7) a.push({ t: 'Drink more water', d: 'You hit about ' + pct(w.parts.water) + '% of your water goal. Keep a glass next to you.', b: 'Open home', f: function () { F.go('home'); } });
    var active = Object.keys(chal).some(function (k) { var x = chal[k]; return x && x.v === 2 && x.done.length < (k.split('_')[1] === '60' ? 60 : 30); });
    if (!active) a.push({ t: 'Start a challenge', d: 'A daily routine on top of your plan speeds up results.', b: 'Pick a program', f: function () { F.go('challenges'); } });
    if (pace && !pace.ok) a.push({ t: 'Adjust your food', d: pace.advice, b: 'Open nutrition', f: function () { F.go('nutrition'); } });
    if (w.score >= 85 && last && last.score >= 85) a.push({ t: 'Level up your plan', d: 'Two excellent weeks in a row. Time to raise the challenge: add weight or reps, or rebuild your plan.', b: 'Open workouts', f: function () { F.go('workouts'); } });
    return a.slice(0, 4);
  }

  F.views.week = function () {
    var st = F.store.get(), p = st.profile, root = h('div', { class: 'stack lg wk' });
    var w = F.weekStats(0), last = F.weekStats(-1), pace = weightPace(p, st);
    var key = F.dateKey(F.startOfWeek());
    F.commit(function (s) { s.settings = s.settings || {}; var wk = s.settings.weeks || (s.settings.weeks = {}); wk[key] = w.score; var ks = Object.keys(wk).sort(); while (ks.length > 12) delete wk[ks.shift()]; });
    root.appendChild(F.pageHead('Weekly review', 'Your score, what to fix, what to do next.', function () { F.go('progress'); }));

    var lastData = last.sessions || last.chDays || (last.meals && last.meals[0]) || last.sleepN;
    var delta = lastData ? w.score - last.score : null;
    var big = h('div', { class: 'wk-score' }, '0');
    var tgt = w.score, t0 = null;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) big.textContent = String(tgt);
    else requestAnimationFrame(function step(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / 900); big.textContent = String(Math.round(tgt * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); });
    root.appendChild(h('div', { class: 'card wk-hero' }, h('div', { class: 'wk-ring' }, F.ring(w.score / 100, '', ''), big, h('span', { class: 'wk-of' }, 'of 100')),
      h('div', { class: 'stack tight' }, h('p', { class: 'eyebrow' }, 'This week so far'), h('h2', null, label(w.score)),
        delta != null ? h('p', { class: 'wk-delta ' + (delta >= 0 ? 'up' : 'down') }, (delta >= 0 ? '▲ +' : '▼ ') + delta + ' vs last week') : h('p', { class: 'muted small' }, 'Your first full week sets the baseline.'),
        h('p', { class: 'muted small' }, 'Score = training 40%, meals 25%, sleep 25%, water 10%. Only what you track counts.'))));

    function row(name, icon, v, text) {
      return h('div', { class: 'wk-row' }, h('span', { class: 'wk-ic' }, F.icon(icon, 18)),
        h('div', { class: 'grow stack tight' }, h('div', { class: 'row between' }, h('b', null, name), h('span', { class: 'muted small' }, v == null ? 'Not tracked' : pct(v) + '%')),
          h('div', { class: 'bar' }, h('i', { style: 'width:' + (v == null ? 0 : pct(v)) + '%' })), h('span', { class: 'muted small' }, text)));
    }
    var P = w.parts;
    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Breakdown'),
      row('Training', 'dumbbell', P.training, w.sessions + (w.sessions === 1 ? ' workout' : ' workouts') + (w.planned ? ' of ' + w.planned + ' planned' : '') + (w.chDays ? ', ' + w.chDays + (w.chDays === 1 ? ' challenge day' : ' challenge days') : '')),
      row('Meals', 'food', P.nutrition, w.meals ? w.meals[0] + ' of ' + w.meals[1] + ' planned meals logged' : 'Build a meal plan to track this'),
      row('Sleep', 'moon', P.sleep, w.sleepAvg != null ? 'Average ' + w.sleepAvg.toFixed(1) + ' h, goal ' + w.sleepNeed + ' h' : 'Log nights in Recharge'),
      row('Water', 'drop', P.water, P.water != null ? 'About ' + pct(P.water) + '% of your daily glasses' : 'Tap Glass on Home')));

    // wins and gaps
    var wins = [], gaps = [];
    if (P.training >= 1) wins.push('You are on pace with your training plan.'); else if (P.training != null) gaps.push('Training is behind plan.');
    if (P.nutrition >= 0.8) wins.push('You are logging your meals well.'); else if (P.nutrition != null && P.nutrition < 0.6) gaps.push('Meals are under-logged.');
    if (P.sleep >= 0.95) wins.push('You are meeting your sleep goal.'); else if (P.sleep != null && P.sleep < 0.9) gaps.push('Sleep is below your goal.');
    if (P.water >= 0.85) wins.push('Hydration is on target.'); else if (P.water != null && P.water < 0.7) gaps.push('Water is low.');
    if (w.chDays >= 3) wins.push(w.chDays + ' challenge days done.');
    if (F.streakWeeks && F.streakWeeks() >= 2) wins.push(F.streakWeeks() + ' week training streak.');
    if (wins.length || gaps.length) root.appendChild(h('div', { class: 'wk-two' },
      h('div', { class: 'card stack wk-win' }, h('h3', null, 'Wins'), wins.length ? h('ul', { class: 'wk-list' }, wins.map(function (t) { return h('li', null, F.icon('check', 14), t); })) : h('p', { class: 'muted small' }, 'Log a few things and wins show up here.')),
      h('div', { class: 'card stack wk-gap' }, h('h3', null, 'To fix'), gaps.length ? h('ul', { class: 'wk-list' }, gaps.map(function (t) { return h('li', null, F.icon('target', 14), t); })) : h('p', { class: 'muted small' }, 'Nothing major. Keep going.'))));

    // game plan
    var acts = actions(p, st, w, last, pace);
    root.appendChild(h('div', { class: 'stack' }, h('div', { class: 'sec-head' }, h('h2', null, 'Your game plan')),
      acts.length ? acts.map(function (x, i) { return h('div', { class: 'card wk-act', style: 'animation-delay:' + (i * 0.08) + 's' }, h('span', { class: 'wk-num' }, String(i + 1)), h('div', { class: 'grow stack tight' }, h('h3', null, x.t), h('p', { class: 'muted small' }, x.d)), h('button', { class: 'btn small primary', onclick: x.f }, x.b)); })
        : h('div', { class: 'card' }, h('p', { class: 'muted' }, 'You are covering the basics. Keep your routine and push your numbers up a little each week.'))));

    // weight pace
    var wc = h('div', { class: 'card stack' }, h('h3', null, 'Weight pace'));
    if (pace) {
      wc.appendChild(h('div', { class: 'row between wrap gap' }, h('span', { class: 'pill ' + (pace.ok ? 'good' : 'accent') }, pace.status), h('span', { class: 'muted' }, (pace.rate >= 0 ? '+' : '') + F.units.kgToDisp(pace.rate, p.units.w) + ' ' + p.units.w + ' per week')));
      wc.appendChild(h('p', { class: 'muted' }, pace.advice));
      wc.appendChild(h('p', { class: 'muted small' }, 'From ' + F.units.kgToDisp(pace.from, p.units.w) + ' to ' + F.units.kgToDisp(pace.to, p.units.w) + ' ' + p.units.w + ' over ' + pace.wks.toFixed(1) + ' weeks. Daily weight moves with water and food, so judge the trend, not one day.'));
    } else {
      wc.appendChild(h('p', { class: 'muted' }, 'Weigh yourself once a week for a few weeks and this shows whether you are moving at the right pace for your goal.'));
      wc.appendChild(h('div', null, h('button', { class: 'btn small', onclick: function () { F.go('progress', { focus: 'measure' }); } }, F.icon('ruler', 16), 'Record weight')));
    }
    // goal weight and ETA
    var gk = (F.store.get().settings || {}).goalKg, u = p.units.w;
    var curW = (function () { var m = st.measurements.filter(function (x) { return x.weightKg; }).sort(function (a, b) { return b.ts - a.ts; })[0]; return m ? m.weightKg : p.weightKg; })();
    var gi = h('input', { type: 'number', inputmode: 'decimal', step: '0.1', min: 20, max: 400, placeholder: 'Goal weight (' + u + ')', 'aria-label': 'Goal weight', value: gk ? F.units.kgToDisp(gk, u) : '' });
    var gtxt = h('p', { class: 'muted' });
    function gpaint() {
      var g = (F.store.get().settings || {}).goalKg;
      if (!g || !curW) { gtxt.textContent = 'Set a goal weight and see how far you have to go.'; return; }
      var diff = g - curW, away = Math.abs(F.units.kgToDisp(diff, u));
      if (Math.abs(diff) < 0.3) { gtxt.textContent = 'You are at your goal weight. Nice.'; return; }
      var s2 = F.units.kgToDisp(curW, u) + ' ' + u + ' now. ' + away + ' ' + u + (diff < 0 ? ' to lose' : ' to gain') + '.';
      if (pace && pace.rate && Math.sign(pace.rate) === Math.sign(diff)) { var wks = Math.ceil(Math.abs(diff / pace.rate)); s2 += ' At your current pace that is about ' + wks + (wks === 1 ? ' week.' : ' weeks.'); }
      else if (pace) s2 += ' Your recent trend is not heading there yet.';
      gtxt.textContent = s2;
    }
    gpaint();
    wc.appendChild(h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'Goal weight'), h('div', { class: 'row gap' }, gi,
      h('button', { class: 'btn small', onclick: function () {
        var v = parseFloat(gi.value);
        if (!gi.value) { F.commit(function (s) { s.settings = s.settings || {}; delete s.settings.goalKg; }); gpaint(); return; }
        var kg = u === 'lb' ? v / 2.20462 : v;
        if (!isFinite(kg) || kg < 20 || kg > 400) { F.toast('Enter a realistic goal weight.'); return; }
        F.commit(function (s) { s.settings = s.settings || {}; s.settings.goalKg = Math.round(kg * 10) / 10; }, 'Goal saved.'); gpaint();
      } }, 'Save')), gtxt));
    root.appendChild(wc);

    // history
    var wk = (F.store.get().settings || {}).weeks || {}, ks = Object.keys(wk).sort().slice(-8);
    if (ks.length >= 2) root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Weekly scores'), F.barChart(ks.map(function (k) { return { label: F.fmtShort(new Date(k + 'T12:00:00').getTime()), value: wk[k], highlight: wk[k] >= 70 }; }), { target: 70, label: 'Weekly scores' }), h('p', { class: 'muted small' }, 'Aim for 70 or more most weeks.')));
    if (F.reviewCard) root.appendChild(F.reviewCard());
    root.appendChild(h('div', { class: 'hint' }, 'A guide built from what you track, not medical advice.'));
    return root;
  };

  /* Home card */
  F.weekHomeCard = function () {
    var w = F.weekStats(0), anyData = w.sessions || w.chDays || w.meals && w.meals[0] || w.sleepN;
    return h('button', { class: 'card ch-card home-wk', onclick: function () { F.go('week'); } },
      h('div', { class: 'ch-cover sm wk-mini' }, anyData ? h('span', null, String(w.score)) : F.icon('target', 26)),
      h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'Weekly review'), h('h3', null, anyData ? label(w.score) : 'See how your week is going'), h('p', { class: 'muted small' }, anyData ? 'Score ' + w.score + ' of 100 · tap for your game plan' : 'Score, wins and next steps in one place.')),
      h('span', { class: 'stretch-go' }, F.icon('next', 18)));
  };

  /* Getting-started checklist: shows until each step is done, then disappears. */
  F.startCard = function () {
    var st = F.store.get(), s = st.settings || {}, chal = s.challenges || {};
    var steps = [
      ['Finish your first workout', st.sessions.length > 0, function () { F.go('workouts'); }],
      ['Log your weight', st.measurements.some(function (m) { return m.weightKg; }), function () { F.go('progress', { focus: 'measure' }); }],
      ['Set up your sleep plan', !!(s.sleep && s.sleep.set), function () { F.go('sleep'); }],
      ['Start a 30-day challenge', Object.keys(chal).some(function (k) { return chal[k] && chal[k].v === 2; }), function () { F.go('challenges'); }],
      ['Check your meals', Object.keys(st.eaten || {}).length > 0, function () { F.go('nutrition'); }]
    ];
    var n = steps.filter(function (x) { return x[1]; }).length;
    if (n >= steps.length) return null;
    return h('div', { class: 'card stack start-card' }, h('div', { class: 'row between' }, h('h3', null, 'Getting started'), h('span', { class: 'pill' }, n + ' of ' + steps.length)),
      h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(n / steps.length * 100) + '%' })),
      h('div', { class: 'stack tight' }, steps.map(function (x) { return h('button', { class: 'start-step' + (x[1] ? ' done' : ''), onclick: x[2], disabled: x[1] }, h('span', { class: 'sl-chk' }, x[1] ? F.icon('check', 14) : null), h('span', { class: 'grow' }, x[0]), x[1] ? null : F.icon('next', 14)); })));
  };
})();
