/* Challenge hub, program detail and the guided daily runner. Plans come from F.buildProgram (js/programs.js).
   Every workout day can open with a short warm-up and close with a cool-down, and a person who has been away is eased back in. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function all() { var s = F.store.get().settings || {}; return s.challenges || {}; }
  function keyOf(pid, lv) { return pid + '_' + lv; }
  function get(key) { var c = all()[key]; return c && c.v === 2 && Array.isArray(c.done) ? c : null; }
  function save(key, fn) {
    F.commit(function (s) {
      s.settings = s.settings || {}; s.settings.challenges = s.settings.challenges || {};
      var c = s.settings.challenges[key]; if (!c) return;
      fn(c);
    });
  }
  function nextDay(c) { var d = 1; while (c.done.indexOf(d) !== -1) d++; return d; }
  /* A run in progress is saved on the challenge so a refresh, a crash or leaving the screen never loses it. */
  function runOf(c) { var r = c && c.run; return r && typeof r.day === 'number' && typeof r.idx === 'number' && Date.now() - (r.at || 0) < 3 * 86400000 && c.done.indexOf(r.day) === -1 ? r : null; }
  F.challengeRun = function () {
    var cs = all(), out = null;
    Object.keys(cs).forEach(function (k) { var c = cs[k]; if (c && c.v === 2 && !out) { var r = runOf(c); if (r) out = { key: k, pid: k.split('_')[0], level: parseInt(k.split('_')[1], 10) === 60 ? 60 : 30, run: r }; } });
    return out;
  };
  F.clearChallengeRun = function (key) { save(key, function (x) { delete x.run; }); };
  function total(lv) { return lv === 60 ? 60 : 30; }
  function grad(prog) { return 'linear-gradient(135deg,' + prog.color[0] + ',' + prog.color[1] + ')'; }
  function exName(id) { return F.EX[id] ? F.EX[id].name : (F.STRETCHES && F.STRETCHES[id] ? F.STRETCHES[id][0] : id); }
  function benchUnit(id) { return F.EX[id] && F.EX[id].timed ? 'seconds' : 'reps'; }
  function startProgram(pid, lv) {
    var p = F.store.get().profile, plan = F.buildProgram(p, pid, lv, Math.floor(Math.random() * 900) + 1);
    F.commit(function (s) {
      s.settings = s.settings || {}; s.settings.challenges = s.settings.challenges || {};
      s.settings.challenges[keyOf(pid, lv)] = { v: 2, startedAt: F.dateKey(), done: [], last: '', log: {}, adj: 0, mins: 0, base: null, mid: null, final: null, bench: plan.bench, skill: plan.skill, note: plan.note, plan: plan.days };
    });
  }

  /* Days the person trained: challenge days and normal workouts both count toward the chain. */
  function activeDates() {
    var dates = {}, c = all();
    Object.keys(c).forEach(function (k) { var x = c[k]; if (x && x.v === 2 && x.log) Object.keys(x.log).forEach(function (d) { dates[x.log[d]] = 1; }); });
    (F.store.get().sessions || []).forEach(function (s) { if (s && s.endedAt) dates[F.dateKey(new Date(s.endedAt))] = 1; });
    return dates;
  }
  function streakOf(dates) {
    var n = 0, d = new Date(); if (!dates[F.dateKey(d)]) d.setDate(d.getDate() - 1);
    while (dates[F.dateKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function stats() {
    var c = all(), days = 0, mins = 0, dates = activeDates();
    Object.keys(c).forEach(function (k) { var x = c[k]; if (x && x.v === 2) { days += x.done.length; mins += x.mins || 0; } });
    return { days: days, mins: mins, streak: streakOf(dates), dates: dates };
  }
  function weekDots(dates) {
    var s = F.startOfWeek(), today = F.dateKey(), out = [];
    for (var i = 0; i < 7; i++) { var d = new Date(s.getTime()); d.setDate(d.getDate() + i); var k = F.dateKey(d); out.push({ n: F.DAY_NAMES[i].charAt(0), done: !!dates[k], today: k === today, future: k > today }); }
    return out;
  }
  function weekStrip(dates) {
    return h('div', { class: 'chx-week', role: 'list', 'aria-label': 'This week' }, weekDots(dates).map(function (d) {
      return h('div', { class: 'chx-d' + (d.done ? ' done' : '') + (d.today ? ' today' : '') + (d.future ? ' future' : ''), role: 'listitem', 'aria-label': d.n + (d.done ? ', trained' : '') },
        h('i', null, d.done ? F.icon('check', 15) : null), h('span', null, d.n));
    }));
  }
  function daysSince(key) {
    if (!key) return 0;
    var a = new Date(key + 'T12:00:00'), b = new Date(F.dateKey() + 'T12:00:00');
    return Math.round((b - a) / 864e5);
  }
  function art(prog, big) {
    var d = F.demoView && F.demoView(prog.sig, { small: !big, bare: true });
    return h('div', { class: 'ch-art' }, d || null);
  }
  function unlocked(pid, lv) { if (lv === 30) return true; var c = get(keyOf(pid, 30)); return !!(c && c.done.length >= 30); }
  function avgMins(pid, p) {
    try {
      var days = F.buildProgram(p, pid, 30, 1).days.filter(function (x) { return x.t !== 'r'; }), sum = 0;
      days.forEach(function (x) { sum += F.programDayMinutes(x, 0); });
      return days.length ? Math.max(5, Math.round(sum / days.length)) : 15;
    } catch (e) { return 15; }
  }
  var PHASE_NOTE = {
    Foundation: 'Learn the moves. Stay smooth and leave a little in the tank.',
    Build: 'Work time grows. Keep your form clean as it gets harder.',
    Burn: 'Shorter rests and more work. This is where it starts to show.',
    Peak: 'Your hardest stretch. Retest yourself and beat day 1.',
    Power: 'Longer work and tougher moves. Consistency wins here.',
    Drive: 'Push the pace and protect your form.',
    Elite: 'Top volume. Food and sleep matter most now.',
    Legend: 'The final stretch. Finish what you started.'
  };

  /* Warm-up and cool-down picked for the muscles the program trains. */
  var WARM = {
    core: ['wu_march', 'wu_twist', 'wu_catcow', 'wu_birddog'], all: ['wu_march', 'wu_arm_circles', 'wu_squat', 'wu_inchworm'],
    push: ['wu_march', 'wu_arm_circles', 'wu_scap', 'wu_pushup'], legs: ['wu_march', 'wu_leg_swing', 'wu_squat', 'wu_bridge'],
    cardio: ['wu_march', 'wu_arm_circles', 'wu_hip_circle', 'wu_squat'], pull: ['wu_arm_circles', 'wu_catcow', 'wu_scap', 'wu_birddog']
  };
  var COOL = {
    core: ['st_cobra', 'st_child', 'st_spine'], all: ['st_forwardfold', 'st_chest', 'st_child'], push: ['st_chest', 'st_triceps', 'st_child'],
    legs: ['st_quad', 'st_hamstring', 'st_hipflexor'], cardio: ['st_calf', 'st_quad', 'st_hamstring'], pull: ['st_chest', 'st_cobra', 'st_child']
  };
  function prepIds(map, focus) { var a = map[focus] || map.all; return a.filter(function (id) { return F.STRETCHES && F.STRETCHES[id]; }); }
  var WARM_SECS = 25, COOL_SECS = 30;

  /* ---------- hub ---------- */
  F.views.challenges = function () {
    var root = h('div', { class: 'stack lg chx' });
    var p = F.store.get().profile, st = stats(), today = F.dateKey();
    root.appendChild(F.pageHead('Challenges', 'Daily workouts built from your level.', function () { F.go('home'); }));

    var active = [];
    F.PROGRAM_ORDER.forEach(function (pid) { [30, 60].forEach(function (lv) { var c = get(keyOf(pid, lv)); if (c && c.done.length < total(lv)) active.push([pid, lv, c]); }); });
    var rec = F.recommendPrograms(p), recMap = {}; rec.forEach(function (r) { recMap[r.id] = r.why; });
    var run = F.challengeRun();

    /* hero: streak, this week, and one button that starts the next thing */
    var trainedToday = !!st.dates[today];
    var head = st.streak >= 2 ? st.streak + ' days in a row.' : trainedToday ? 'Today is done.' : st.days ? 'Ready when you are.' : 'Start your first challenge.';
    var sub = trainedToday ? 'Rest well. Tomorrow adds to it.' : active.length ? 'Your next workout is one tap away.' : 'Short daily workouts with several exercises, matched to your level and equipment.';
    var cta = null;
    if (run) cta = h('button', { class: 'btn primary chx-cta', onclick: function () { F.go('chrun', { key: run.key, day: run.run.day, resume: true }); } }, F.icon('play', 18), 'Resume day ' + run.run.day);
    else if (active.length) {
      var a0 = active[0], n0 = Math.min(total(a0[1]), nextDay(a0[2])), doneToday = a0[2].last === today;
      cta = doneToday ? h('button', { class: 'btn chx-cta', onclick: function () { F.go('chprog', { pid: a0[0], level: a0[1] }); } }, 'Done today · see day ' + n0)
        : h('button', { class: 'btn primary chx-cta', onclick: function () { F.go('chrun', { key: keyOf(a0[0], a0[1]), day: n0 }); } }, F.icon('play', 18), 'Start day ' + n0 + ' · ' + F.PROGRAMS[a0[0]].name);
    } else if (rec.length) {
      var r0 = rec[0];
      cta = h('button', { class: 'btn primary chx-cta', onclick: function () { F.go('chprog', { pid: r0.id, level: 30 }); } }, F.icon('bolt', 18), 'Start ' + F.PROGRAMS[r0.id].name);
    }
    root.appendChild(h('div', { class: 'chx-hero' },
      h('div', { class: 'chx-top' },
        h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'Your journey'), h('h2', null, head), h('p', { class: 'muted' }, sub)),
        h('div', { class: 'chx-streak', 'aria-label': st.streak + ' day streak' }, F.icon('flame', 20), h('b', null, String(st.streak)), h('span', null, 'streak'))),
      weekStrip(st.dates),
      h('div', { class: 'chx-stats' },
        h('div', null, h('b', null, String(st.days)), h('span', null, 'days done')),
        h('div', null, h('b', null, String(st.mins)), h('span', null, 'minutes')),
        h('div', null, h('b', null, String(active.length)), h('span', null, 'in progress'))),
      cta));

    if (active.length) {
      root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Continue')));
      active.forEach(function (a) {
        var prog = F.PROGRAMS[a[0]], t = total(a[1]), n = Math.min(t, nextDay(a[2])), day = a[2].plan[n - 1], pct = a[2].done.length / t;
        root.appendChild(h('button', { class: 'card chx-row', onclick: function () { F.go('chprog', { pid: a[0], level: a[1] }); } },
          h('div', { class: 'chx-ring' }, F.ring(Math.max(0.02, pct), Math.round(pct * 100) + '%')),
          h('div', { class: 'stack tight grow' }, h('h3', null, prog.name + ' · ' + t + ' days'),
            h('p', { class: 'muted small' }, 'Day ' + n + ' of ' + t + ' · ' + F.challengePhase(a[1], n)),
            h('p', { class: 'chx-next' }, 'Next: ' + (day.t === 'r' ? 'Active recovery' : day.n.replace(/^(Finale|Challenge day): /, '')))),
          F.icon('next')));
      });
    }

    /* the best match for this person, shown large */
    var pick = null;
    rec.forEach(function (r) { if (!pick && !get(keyOf(r.id, 30))) pick = r; });
    if (!pick) F.PROGRAM_ORDER.forEach(function (id) { if (!pick && !get(keyOf(id, 30))) pick = { id: id, why: F.PROGRAMS[id].tag }; });
    if (pick) {
      var fp = F.PROGRAMS[pick.id], lvl = ['Beginner-friendly', 'Steady', 'Strong', 'Advanced'][F.programSkill(p, fp)], mpd = avgMins(pick.id, p);
      root.appendChild(h('div', { class: 'chx-feat' },
        h('div', { class: 'chx-feat-art', 'aria-hidden': 'true' }, art(fp, true)),
        h('span', { class: 'chx-kick' }, recMap[pick.id] ? 'Picked for you' : 'Try this next'),
        h('h2', null, fp.name),
        h('p', { class: 'chx-why' }, recMap[pick.id] || fp.tag),
        h('div', { class: 'chx-facts' },
          h('div', null, h('b', null, '30'), h('span', null, 'days')),
          h('div', null, h('b', null, '~' + mpd), h('span', null, 'min a day')),
          h('div', null, h('b', null, (p.equipment || []).length ? 'Your gear' : 'None'), h('span', null, 'equipment'))),
        h('p', { class: 'chx-lvl' }, 'Starts at: ' + lvl + '. Tested on day 1, mid-way and at the end, so you see your real change.'),
        h('button', { class: 'btn chx-feat-btn', onclick: function () { F.go('chprog', { pid: pick.id, level: 30 }); } }, 'See the plan', F.icon('next', 16))));
    }

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'All programs')));
    var order = F.PROGRAM_ORDER.slice().sort(function (a, b) { var ia = rec.findIndex(function (r) { return r.id === a; }), ib = rec.findIndex(function (r) { return r.id === b; }); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    var grid = h('div', { class: 'chx-grid' });
    order.forEach(function (pid) {
      var prog = F.PROGRAMS[pid], c30 = get(keyOf(pid, 30)), c60 = get(keyOf(pid, 60)), ok = unlocked(pid, 60);
      grid.appendChild(h('button', { class: 'chx-prog', onclick: function () { F.go('chprog', { pid: pid, level: c30 && c30.done.length >= 30 && !(c60 && c60.done.length >= 60) ? 60 : 30 }); } },
        h('div', { class: 'chx-pcover' }, art(prog)),
        h('div', { class: 'chx-pbody' },
          h('div', { class: 'chx-ptitle' }, h('h3', null, prog.name), recMap[pid] ? h('span', { class: 'chx-badge' }, 'For you') : null),
          h('p', { class: 'muted small' }, recMap[pid] || prog.tag),
          h('div', { class: 'ch-pills' },
            h('span', { class: 'ch-pill' + (c30 ? (c30.done.length >= 30 ? ' done' : ' on') : '') }, '30 days' + (c30 ? ' · ' + (c30.done.length >= 30 ? 'done' : c30.done.length + '/30') : '')),
            h('span', { class: 'ch-pill' + (ok ? (c60 ? ' on' : '') : ' lock') }, ok ? '' : F.icon('lock', 12), '60 days' + (c60 ? ' · ' + c60.done.length + '/60' : ok ? ' unlocked' : ''))))));
    });
    root.appendChild(grid);

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'How you get results')));
    root.appendChild(h('div', { class: 'chx-how' },
      [['target', 'Measured', 'A test on day 1, mid-way and at the end shows your real change.'],
       ['bolt', 'Adaptive', 'After each day you say how it felt and the next days adjust.'],
       ['moon', 'Recovery built in', 'A warm-up, a cool-down and an easy day every week keep you going.']].map(function (x) {
        return h('div', { class: 'chx-how-i' }, h('span', { class: 'chx-how-ic' }, F.icon(x[0], 20)), h('b', null, x[1]), h('p', { class: 'muted small' }, x[2]));
      })));

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Quick challenges')));
    root.appendChild(h('p', { class: 'muted small' }, 'One move, one number a day. Good as an add-on.'));
    F.miniChallengeCards(root);
    root.appendChild(h('div', { class: 'hint' }, 'Results depend on effort, food, sleep and consistency, so there are no promises here. Not medical advice. Stop if anything hurts, and take the recovery days.'));
    return root;
  };

  /* ---------- program detail ---------- */
  F.views.chprog = function (params) {
    var pid = F.PROGRAMS[params.pid] ? params.pid : 'abs', lv = params.level === 60 ? 60 : 30;
    var prog = F.PROGRAMS[pid], key = keyOf(pid, lv), t = total(lv);
    var root = h('div', { class: 'stack lg chx' }), body = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead(prog.name, t + '-day program', function () { F.go('challenges'); }));
    root.appendChild(body);

    function dayCard(plan, d, c) {
      var day = plan[d - 1], mins = F.programDayMinutes(day, c ? c.adj : 0);
      var list = day.x.map(function (id) { return h('li', null, h('span', { class: 'grow' }, exName(id)), h('span', { class: 'muted small' }, day.t === 'r' ? '30 s' : (day.w + (c ? c.adj * 5 : 0)) + ' s')); });
      return h('div', { class: 'stack' },
        h('p', { class: 'muted' }, day.t === 'r' ? 'Easy stretching. About ' + mins + ' minutes.' : (day.ch ? 'Challenge day: harder intervals, shorter rests. ' : '') + (day.fin ? 'Ends with a 3-move finisher. ' : '') + day.x.length + ' moves, ' + day.k + (day.k > 1 ? ' rounds' : ' round') + ', about ' + mins + ' minutes. ' + day.w + ' s work, ' + day.r + ' s rest.'),
        h('ol', { class: 'ch-list' }, list));
    }
    function resultsCard(c, plan) {
      var u = benchUnit(c.bench), gain = c.base != null && c.final != null ? c.final - c.base : null;
      var pct = gain != null && c.base > 0 ? Math.round(gain / c.base * 100) : null;
      var vals = [['Day 1', c.base], ['Mid-way', c.mid], ['Finale', c.final]], mx = Math.max.apply(null, vals.map(function (v) { return v[1] || 0; }).concat([1]));
      var st = stats();
      var card = h('div', { class: 'chx-result' },
        h('p', { class: 'eyebrow' }, 'Challenge complete'),
        h('h2', null, gain != null && gain > 0 ? 'You improved' + (pct != null ? ' by ' + pct + '%' : '') : 'You finished all ' + t + ' days'),
        h('p', { class: 'muted' }, F.EX[c.bench] ? F.EX[c.bench].name + ' test, in ' + u + '.' : 'Your test results.'));
      if (c.base != null) card.appendChild(h('div', { class: 'chx-bars' }, vals.map(function (v) {
        return h('div', { class: 'chx-bar' }, h('b', null, v[1] != null ? String(v[1]) : '-'), h('i', { style: 'height:' + Math.max(6, Math.round((v[1] || 0) / mx * 100)) + 'px' }), h('span', null, v[0]));
      })));
      card.appendChild(h('div', { class: 'chx-stats' },
        h('div', null, h('b', null, String(c.done.length)), h('span', null, 'days done')),
        h('div', null, h('b', null, String(c.mins || 0)), h('span', null, 'minutes')),
        h('div', null, h('b', null, String(st.streak)), h('span', null, 'day streak'))));
      if (c.base == null || c.final == null) card.appendChild(h('p', { class: 'muted small' }, 'Tests you skipped show no change here. Do them next time to see your real progress.'));
      card.appendChild(h('button', { class: 'btn', onclick: function () { F.go('progress'); } }, F.icon('ruler', 16), 'Log your weight'));
      return card;
    }
    function paint() {
      body.textContent = '';
      var c = get(key), p = F.store.get().profile, today = F.dateKey();
      var finished = c && c.done.length >= t;
      var plan = c ? c.plan : F.buildProgram(p, pid, lv, 1).days;
      var skill = c ? c.skill : F.programSkill(p, prog);
      body.appendChild(h('div', { class: 'ch-cover big chx-cover' + (c ? ' compact' : ''), style: 'background:' + grad(prog) }, art(prog, true), h('span', { class: 'ch-badge' }, lv === 60 ? '60-day advanced' : '30-day program')));
      var about = h('div', { class: 'stack' });
      about.appendChild(h('p', { class: 'muted' }, prog.blurb));
      var gnote = c ? c.note : F.goalMod(p).note;
      if (gnote) about.appendChild(h('div', { class: 'ch-goal' }, h('span', { class: 'ch-goal-ic' }, F.icon('target', 20)), h('div', null, h('b', null, 'Tuned to your goal' + (p.primaryGoal ? ': ' + F.goalLabel(p.primaryGoal) : '')), h('p', { class: 'muted small' }, gnote + '.'))));
      var facts = F.programFacts(p, prog, lv);
      about.appendChild(h('div', { class: 'ch-facts' }, facts.map(function (f) { return h('span', null, f[0] + ': ' + f[1]); })));

      if (!c) body.appendChild(about);
      if (!unlocked(pid, lv)) {
        var c30 = get(keyOf(pid, 30));
        body.appendChild(h('div', { class: 'card stack center-t' }, h('div', { class: 'ch-lock' }, F.icon('lock', 28)), h('h3', null, 'Unlocks after the 30-day level'),
          h('p', { class: 'muted' }, 'The 60-day version is harder: longer work, shorter rests, tougher moves and a mid-way test. Finish the 30 days first (' + (c30 ? c30.done.length : 0) + ' of 30 done).'),
          h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: 30 }); } }, 'Go to 30 days')));
      }
      var can = unlocked(pid, lv);
      var d = c ? Math.min(t, nextDay(c)) : 1;
      if (can) {
        if (finished) {
          body.appendChild(resultsCard(c, plan));
          var nx = h('div', { class: 'card stack' }, h('h3', null, 'What is next'));
          if (lv === 30) nx.appendChild(h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: 60 }); } }, F.icon('bolt', 18), 'Take on the 60-day level'));
          var rc = F.recommendPrograms(p).filter(function (r) { return r.id !== pid && !get(keyOf(r.id, 30)); })[0];
          if (rc) nx.appendChild(h('button', { class: 'btn', onclick: function () { F.go('chprog', { pid: rc.id, level: 30 }); } }, 'Start ' + F.PROGRAMS[rc.id].name));
          nx.appendChild(h('button', { class: 'btn', onclick: function () { F.go('challenges'); } }, 'Pick another program'));
          nx.appendChild(h('button', { class: 'btn ghost', onclick: function () { F.confirmSheet('Restart this program?', 'It is rebuilt from your current profile and goes back to day 1.', 'Restart', function () { startProgram(pid, lv); paint(); }, true); } }, 'Restart'));
          body.appendChild(nx);
        } else {
          var day = plan[d - 1], done = c && c.last === today, card = h('div', { class: 'card stack chx-today' });
          card.appendChild(h('p', { class: 'eyebrow' }, (c ? 'Day ' + d + ' of ' + t : 'Ready to start') + ' · ' + F.challengePhase(lv, d)));
          card.appendChild(h('h2', null, day.t === 'r' ? 'Active recovery' : day.n));
          card.appendChild(dayCard(plan, d, c));
          if (day.t === 'b' && !done) card.appendChild(h('div', { class: 'notice' }, 'Test day: you start with a quick ' + F.EX[c ? c.bench : F.buildProgram(p, pid, lv, 1).bench].name.toLowerCase() + ' test so you can see your progress.'));
          if (c && c.last && !done && daysSince(c.last) >= 4 && day.t !== 'r') card.appendChild(h('div', { class: 'notice' }, 'Welcome back. After ' + daysSince(c.last) + ' days away, today is a little easier so you ease back in.'));
          var rr = c ? runOf(c) : null;
          if (rr && rr.day === d && !done) card.appendChild(h('div', { class: 'banner' },
            h('div', null, h('strong', null, 'Unfinished: day ' + d), h('div', { class: 'muted' }, rr.idx >= 0 ? 'You were on step ' + (rr.idx + 1) + ' of ' + rr.n + '.' : 'You had just started.')),
            h('div', { class: 'row gap' }, h('button', { class: 'btn primary small', onclick: function () { F.go('chrun', { key: key, day: d, resume: true }); } }, 'Resume'),
              h('button', { class: 'btn ghost small', onclick: function () { F.clearChallengeRun(key); paint(); } }, 'Discard'))));
          if (done) card.appendChild(h('div', { class: 'notice' }, 'Today is done. Rest up and come back tomorrow.'));
          else card.appendChild(h('button', { class: 'btn primary', onclick: function () { if (!c) startProgram(pid, lv); F.go('chrun', { key: key, day: d }); } }, F.icon('play', 18), c ? 'Start day ' + d : 'Start day 1'));
          body.appendChild(card);
        }
        if (c && c.done.length && !finished) body.appendChild(h('div', { class: 'card stack' }, h('div', { class: 'row between center' }, h('h3', null, 'Progress'), h('span', { class: 'muted small' }, Math.round(c.done.length / t * 100) + '%')), h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(c.done.length / t * 100) + '%' })),
          h('p', { class: 'muted small' }, c.done.length + ' of ' + t + ' days · ' + (c.mins || 0) + ' minutes trained' + (c.base != null ? ' · day 1 test: ' + c.base + ' ' + benchUnit(c.bench) : ''))));

        /* this week: what the phase asks for, and what is coming */
        if (!finished) {
          var wk = Math.floor((d - 1) / 7), phase = F.challengePhase(lv, d), cells = [];
          for (var i = wk * 7 + 1; i <= Math.min(t, wk * 7 + 7); i++) cells.push(cellFor(i, plan, c, d, finished));
          var trainN = 0; for (var q = wk * 7 + 1; q <= Math.min(t, wk * 7 + 7); q++) if (plan[q - 1].t !== 'r') trainN++;
          body.appendChild(h('div', { class: 'card stack chx-weekcard' },
            h('div', { class: 'row between center' }, h('p', { class: 'eyebrow' }, 'Week ' + (wk + 1) + ' · ' + phase), h('span', { class: 'muted small' }, trainN + ' training days')),
            h('p', { class: 'muted' }, PHASE_NOTE[phase] || ''),
            h('div', { class: 'ch-grid chx-wkgrid' }, cells)));
        }
        /* the things outside the workout that decide the result */
        body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Support your results'),
          h('p', { class: 'muted small' }, 'The workout is one part. These three are the others.'),
          [['nutrition', 'food', 'Eat enough protein', 'Muscle and fat loss are decided in the kitchen too.'], ['sleep', 'moon', 'Sleep 7 to 9 hours', 'You get stronger while you recover.'], ['progress', 'ruler', 'Log your weight', 'Track your body, not only your workouts.']].map(function (x) {
            return h('button', { class: 'chx-sup', onclick: function () { F.go(x[0]); } }, h('span', { class: 'chx-how-ic' }, F.icon(x[1], 18)), h('span', { class: 'stack tight grow' }, h('b', null, x[2]), h('span', { class: 'muted small' }, x[3])), F.icon('next', 16));
          })));
      }
      if (c) body.appendChild(h('details', { class: 'card fold chx-about' }, h('summary', null, 'About this program'), about));
      // path map
      var pn = lv === 60 ? 8 : 4;
      var path = h('div', { class: 'stack' }, h('h3', null, 'Your path'));
      for (var w = 0; w < pn; w++) {
        var cells2 = [];
        for (var i2 = w * 7 + 1; i2 <= Math.min(t, w * 7 + 7); i2++) cells2.push(cellFor(i2, plan, c, d, finished));
        path.appendChild(h('div', { class: 'ch-week' }, h('p', { class: 'eyebrow' }, 'Week ' + (w + 1) + ' · ' + F.challengePhase(lv, w * 7 + 1)), h('div', { class: 'ch-grid' }, cells2)));
      }
      body.appendChild(h('div', { class: 'card' }, path));
      var why = h('div', { class: 'card stack' }, h('h3', null, 'Why this works for you'),
        h('ul', { class: 'ch-why' },
          h('li', null, 'Moves are picked for your level and what you have, and skip anything your limits rule out.'),
          h('li', null, 'Work time grows and rests shrink as the weeks go on, so it keeps getting harder.'),
          h('li', null, 'Each day starts with a short warm-up and ends with a stretch, so you move better and stay injury-free.'),
          h('li', null, 'After each day you say if it was easy or hard, and the rest of the plan adjusts.'),
          h('li', null, 'A recovery day every week, and tests to show your real change.')));
      body.appendChild(why);
      if (c && !finished) body.appendChild(h('button', { class: 'btn danger', onclick: function () { F.confirmSheet('Restart this program?', 'Your progress on it is lost and it is rebuilt from your current profile.', 'Restart', function () { startProgram(pid, lv); paint(); }, true); } }, 'Restart program'));
    }
    function cellFor(n, plan, c, cur, finished) {
      var day = plan[n - 1], isDone = c && c.done.indexOf(n) !== -1;
      var cls = 'ch-cell' + (isDone ? ' done' : '') + (!isDone && n === cur && !finished && c ? ' cur' : '') + (day.t === 'r' ? ' rest' : '') + (day.t === 'b' ? ' test' : '') + (day.ch ? ' chal' : '');
      var tx = isDone ? '✓' : day.t === 'r' ? 'rest' : day.t === 'b' ? 'test' : day.ch ? 'push' : day.x.length + ' mv';
      return h('button', { class: cls, title: 'Day ' + n, onclick: function () { F.sheet('Day ' + n + ' · ' + (day.t === 'r' ? 'Active recovery' : day.n), dayCard(plan, n, c)); } }, h('span', { class: 'n' }, String(n)), h('span', { class: 't' }, tx));
    }
    paint();
    return root;
  };

  /* ---------- guided runner ---------- */
  F.views.chrun = function (params) {
    var key = params.key, c = get(key), day = params.day;
    if (!c || !c.plan[day - 1]) { F.go('challenges'); return h('div'); }
    var pid = key.split('_')[0], lv = parseInt(key.split('_')[1], 10), prog = F.PROGRAMS[pid];
    var d = c.plan[day - 1], recov = d.t === 'r';
    var away = c.last ? daysSince(c.last) : 0, reentry = !recov && away >= 4;    // back after a break: start a little easier
    var w = recov ? 30 : d.w + (c.adj || 0) * 5 - (reentry ? 5 : 0), r = recov ? 5 : Math.max(8, d.r - (c.adj || 0) * 2 + (reentry ? 4 : 0));
    var useWarm = !recov && c.warm !== 0;
    var warmIds = prepIds(WARM, prog.focus), coolIds = prepIds(COOL, prog.focus);

    function buildSteps() {
      var s = [];
      if (useWarm) warmIds.forEach(function (id) { s.push({ k: 'warm', id: id, secs: WARM_SECS }); });
      for (var rd = 0; rd < d.k; rd++) {
        d.x.forEach(function (id, i) {
          s.push({ k: 'work', id: id, secs: w, rnd: rd + 1 });
          var last = rd === d.k - 1 && i === d.x.length - 1;
          if (!last) s.push({ k: 'rest', id: i === d.x.length - 1 ? d.x[0] : d.x[i + 1], secs: i === d.x.length - 1 ? 25 : r });
        });
      }
      if (d.fin) { s.push({ k: 'rest', id: d.fin[0], secs: 30, fin: 1 }); for (var fr = 0; fr < 2; fr++) d.fin.forEach(function (id, i) { s.push({ k: 'work', id: id, secs: 30, fin: 1 }); if (!(fr === 1 && i === d.fin.length - 1)) s.push({ k: 'rest', id: i === d.fin.length - 1 ? d.fin[0] : d.fin[i + 1], secs: 10, fin: 1 }); }); }
      if (useWarm) coolIds.forEach(function (id) { s.push({ k: 'cool', id: id, secs: Math.min(COOL_SECS, (F.STRETCHES[id] && F.STRETCHES[id][1]) || COOL_SECS) }); });
      return s;
    }
    var steps = buildSteps();
    var root = h('div', { class: 'stack lg stretch-run chx chx-runpage' }), body = h('div', { class: 'stack' });
    var idx = -1, left = 10, phase = (d.t === 'b') ? 'bench' : 'prep', timer = null, paused = false, saved = false;
    var pbBtn = null;
    var prev = params.resume ? runOf(c) : null;
    if (prev && (prev.day !== day || prev.n !== steps.length)) prev = null;   // a run saved before the warm-up was added no longer lines up
    if (prev && prev.idx >= -1 && prev.idx < steps.length) { idx = prev.idx; phase = prev.phase === 'bench' ? 'bench' : idx >= 0 ? 'run' : 'prep'; left = Math.max(1, Math.min(prev.left || 10, idx >= 0 ? steps[idx].secs : 10)); paused = true; }
    function keep() {
      if (saved || phase === 'done') return;
      save(key, function (x) { x.run = { day: day, idx: idx, phase: phase, left: left, at: Date.now(), n: steps.length }; });
    }
    function onHide() { if (document.visibilityState === 'hidden') { if (!paused && pbBtn && (phase === 'run' || phase === 'prep')) pbBtn.onclick(); keepNow(); } }
    function keepNow() { keep(); if (F.store.flushAll) F.store.flushAll(); }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', keepNow);
    root.appendChild(F.pageHead('Day ' + day, recov ? 'Active recovery' : d.n, function () { stop(); F.go('chprog', { pid: pid, level: lv }); }));
    /* Realistic 3D figure: one frame is kept alive for the whole workout and told which move to play, so the model loads once. */
    var stageHost = h('div', { class: 'chx-3d', hidden: true }), fr3 = null, ready3 = false, cur3 = '', want3 = '', listReady = false, webgl = (function () { try { var cv = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (cv.getContext('webgl2') || cv.getContext('webgl'))); } catch (e) { return false; } })();
    function onMsg(e) {
      if (!fr3 || e.origin !== location.origin || e.source !== fr3.contentWindow || !e.data) return;
      if (e.data.forge3d === 'ready') { ready3 = true; stageHost.classList.add('live'); if (want3 && want3 !== cur3) { cur3 = want3; fr3.contentWindow.postMessage({ forge3d: 'play', anim: want3 }, location.origin); } }
    }
    window.addEventListener('message', onMsg);
    function show3d(a) {                    // a = { ex, anim } or null (falls back to the 2D figure)
      if (!a || !webgl) { stageHost.hidden = true; return false; }
      stageHost.hidden = false; want3 = a.anim;
      if (!fr3) {
        cur3 = a.anim;
        fr3 = h('iframe', { class: 'chx-3d-fr', title: '3D demonstration of the move', src: '/app/anatomy-lab.html?v=38&embed=1&clean=1&ex=' + encodeURIComponent(a.ex) + '&anim=' + encodeURIComponent(a.anim), allow: '', tabindex: '-1', 'aria-hidden': 'true' });
        stageHost.appendChild(h('div', { class: 'chx-3d-boot' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('span', null, 'Loading 3D')));
        stageHost.appendChild(fr3);
      } else if (ready3 && want3 !== cur3) { cur3 = want3; fr3.contentWindow.postMessage({ forge3d: 'play', anim: want3 }, location.origin); }
      return true;
    }
    if (F.load3DList) F.load3DList().then(function () { listReady = true; if (root.isConnected && !paused && (phase === 'prep' || phase === 'run')) paint(); });
    if (F.prefetch3D) F.prefetch3D();
    root.appendChild(stageHost); root.appendChild(body);
    function stop() { window.removeEventListener('message', onMsg); if (timer) { clearInterval(timer); timer = null; } document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', keepNow); }
    root._cleanup = stop;
    function fmt(n) { return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
    function benchSlot() { return day === 1 ? 'base' : day === total(lv) ? 'final' : 'mid'; }
    function planMins() { return F.programDayMinutes(d, c.adj || 0) + (useWarm ? Math.round((warmIds.length * WARM_SECS + coolIds.length * COOL_SECS) / 60) : 0); }

    function finishDay() {
      if (saved) return; saved = true;
      var mins = planMins();
      save(key, function (x) { if (x.done.indexOf(day) === -1) x.done.push(day); x.last = F.dateKey(); x.log = x.log || {}; x.log[day] = F.dateKey(); x.mins = (x.mins || 0) + mins; delete x.run; });
      if (F.beep) F.beep(); try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { /* optional */ }
    }
    var SVN = 'http://www.w3.org/2000/svg', CIRC = 2 * Math.PI * 52;
    function ringEl() {
      var svg = document.createElementNS(SVN, 'svg'); svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('class', 'chx-ringsvg'); svg.setAttribute('aria-hidden', 'true');
      var bg = document.createElementNS(SVN, 'circle'), fg = document.createElementNS(SVN, 'circle');
      [bg, fg].forEach(function (x) { x.setAttribute('cx', 60); x.setAttribute('cy', 60); x.setAttribute('r', 52); x.setAttribute('fill', 'none'); });
      bg.setAttribute('class', 'chx-rbg'); fg.setAttribute('class', 'chx-rfg'); fg.setAttribute('stroke-dasharray', String(CIRC));
      svg.appendChild(bg); svg.appendChild(fg); svg._fg = fg; return svg;
    }
    function paint() {
      body.textContent = '';
      if (phase === 'bench' || phase === 'done') stageHost.hidden = true;
      if (phase === 'bench') {
        var u = benchUnit(c.bench), ex = F.EX[c.bench];
        var inp = h('input', { type: 'number', min: 0, max: 1000, inputmode: 'numeric', placeholder: 'Your result (' + u + ')', 'aria-label': 'Test result' });
        var dm = F.demoView(c.bench, { small: true });
        body.appendChild(h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, day === 1 ? 'Starting test' : day === total(lv) ? 'Final test' : 'Mid-way test'),
          h('h2', null, ex.name), dm || null,
          h('p', { class: 'muted' }, ex.timed ? 'Hold with good form for as long as you can, then enter your time in seconds.' : 'Do as many good reps as you can in one go, then enter the number.'),
          h('p', { class: 'muted small' }, 'Warm up for a minute first (march in place, arm circles) so the result is a fair one.'),
          inp,
          h('div', { class: 'row gap' }, h('button', { class: 'btn primary', onclick: function () {
            var v = Math.round(parseFloat(inp.value)); if (!isFinite(v) || v < 0 || v > 1000) { F.toast('Enter a number from 0 to 1000.'); return; }
            var slot = benchSlot(); save(key, function (x) { x[slot] = v; }); phase = 'prep'; left = 10; paint();
          } }, 'Save and start'), h('button', { class: 'btn', onclick: function () { phase = 'prep'; left = 10; paint(); } }, 'Skip test'))));
        return;
      }
      if (phase === 'done') { paintDone(); return; }
      var st = steps[Math.max(0, idx)], isRest = phase === 'prep' ? false : st.k === 'rest', kind = phase === 'prep' ? 'prep' : st.k;
      var showId = phase === 'prep' ? steps[0].id : st.id;
      var ex = F.EX[showId], nm = exName(showId);
      var use3d = show3d(F.anim3dFor ? F.anim3dFor(showId) : null);
      var dm2 = use3d ? null : F.demoView(showId, { small: true, bare: true });
      var rg = ringEl(), tick = h('div', { class: 'chx-time' }), chip = h('span', { class: 'chx-chip' }), title = h('h2', { class: 'chx-name' }), cue = h('p', { class: 'chx-cue' }), nx = h('p', { class: 'chx-nx' });
      var pb = h('button', { class: 'btn' }, F.icon('pause', 16), 'Pause');
      pbBtn = pb;
      pb.onclick = function () { paused = !paused; keep(); pb.textContent = ''; pb.appendChild(F.icon(paused ? 'play' : 'pause', 16)); pb.appendChild(document.createTextNode(paused ? 'Resume' : 'Pause')); };
      var workN = steps.filter(function (s) { return s.k === 'work' && !s.fin; }).length, wi = steps.slice(0, Math.max(0, idx) + 1).filter(function (s) { return s.k === 'work' && !s.fin; }).length;
      // one segment per main move so the whole session can be read at a glance
      var segs = []; steps.forEach(function (s, i) { if (s.k === 'work' || s.k === 'warm' || s.k === 'cool') segs.push(h('i', { class: (i < idx ? 'on' : '') + (i === idx ? ' cur' : '') + (s.k === 'warm' || s.k === 'cool' ? ' soft' : '') })); });
      body.appendChild(h('div', { class: 'card stack chx-runcard chx-k-' + kind },
        h('div', { class: 'chx-segs', 'aria-hidden': 'true' }, segs),
        h('div', { class: 'row between center' }, chip, h('span', { class: 'muted small chx-count' }, (phase === 'prep' ? '' : Math.round(Math.max(0, idx) / steps.length * 100) + '% done'))),
        use3d ? null : h('div', { class: 'chx-stage' }, dm2 || h('div', { class: 'chx-nodemo', 'aria-hidden': 'true' }, F.icon(kind === 'cool' ? 'moon' : 'bolt', 44))),
        h('div', { class: 'chx-ringwrap' }, rg, tick),
        title, cue, nx));
      if (phase === 'prep' && !recov) {
        var tg = h('button', { class: 'chx-toggle' + (useWarm ? ' on' : ''), 'aria-pressed': useWarm ? 'true' : 'false', onclick: function () {
          useWarm = !useWarm; save(key, function (x) { x.warm = useWarm ? 1 : 0; }); steps = buildSteps(); paint();
        } }, h('span', { class: 'chx-tgl' }, h('i')), h('span', { class: 'stack tight grow' }, h('b', null, 'Warm-up and cool-down'), h('span', { class: 'muted small' }, useWarm ? warmIds.length + ' warm-up moves first, ' + coolIds.length + ' stretches at the end. About ' + Math.round((warmIds.length * WARM_SECS + coolIds.length * COOL_SECS) / 60) + ' extra minutes.' : 'Off. Warming up lowers injury risk and helps you lift more.')));
        body.appendChild(tg);
      }
      body.appendChild(h('div', { class: 'row gap center-t chx-ctrl' },
        h('button', { class: 'btn', 'aria-label': 'Previous move', onclick: function () { idx = Math.max(0, idx - (idx > 0 && steps[idx - 1].k === 'rest' ? 2 : 1)); enter(idx); } }, F.icon('back', 16), 'Back'),
        pb, h('button', { class: 'btn', 'aria-label': 'Skip this step', onclick: function () { next(); } }, 'Skip', F.icon('next', 16))));
      paint.upd = function () {
        var secs = phase === 'prep' ? 10 : st.secs;
        if (phase === 'prep') { chip.textContent = 'Get ready'; title.textContent = useWarm && !recov ? 'Warm-up first' : nm; cue.textContent = recov ? 'Easy and slow. Breathe.' : d.x.length + ' moves' + (d.k > 1 ? ', ' + d.k + ' rounds' : '') + '. Work ' + w + ' s, rest ' + r + ' s.' + (reentry ? ' A bit easier today, after your break.' : ''); nx.textContent = useWarm && !recov ? 'First: ' + nm : ''; }
        else if (st.k === 'warm') { var wn = steps.slice(0, idx + 1).filter(function (s) { return s.k === 'warm'; }).length; chip.textContent = 'Warm-up ' + wn + ' of ' + warmIds.length; title.textContent = nm; cue.textContent = F.STRETCHES[st.id] ? F.STRETCHES[st.id][2] : 'Move easily and loosen up.'; nx.textContent = steps[idx + 1] ? 'Next: ' + exName(steps[idx + 1].id) : ''; }
        else if (st.k === 'cool') { var cn = steps.slice(0, idx + 1).filter(function (s) { return s.k === 'cool'; }).length; chip.textContent = 'Cool-down ' + cn + ' of ' + coolIds.length; title.textContent = nm; cue.textContent = F.STRETCHES[st.id] ? F.STRETCHES[st.id][2] : 'Breathe slowly and let your muscles relax.'; nx.textContent = steps[idx + 1] ? 'Next: ' + exName(steps[idx + 1].id) : 'Last one. Nice work!'; }
        else if (isRest) { chip.textContent = 'Rest'; title.textContent = 'Next: ' + nm; cue.textContent = 'Shake it out and breathe.'; nx.textContent = ''; }
        else if (st.fin) { chip.textContent = 'Finisher: give everything'; title.textContent = nm; cue.textContent = 'Go all out for 30 seconds.'; nx.textContent = ''; }
        else { chip.textContent = 'Move ' + (((wi - 1) % d.x.length) + 1) + ' of ' + d.x.length + (d.k > 1 ? ' · round ' + st.rnd : ''); title.textContent = nm; cue.textContent = recov ? (F.STRETCHES && F.STRETCHES[st.id] ? F.STRETCHES[st.id][2] : '') : ex && ex.timed ? 'Hold with good form.' : 'As many good reps as you can. Stop a set if form slips.'; var nxt = steps[idx + 2]; nx.textContent = nxt && nxt.k !== 'cool' ? 'After rest: ' + exName(nxt.id) : nxt ? 'Then: cool-down' : 'Last move!'; }
        tick.textContent = fmt(left);
        rg._fg.style.strokeDashoffset = String(CIRC * (1 - Math.max(0, Math.min(1, left / secs))));
      };
      paint.upd();
    }
    function paintDone() {
      var cc = get(key), fin = cc.done.length >= total(lv), stt = stats(), tmr = !fin ? cc.plan[day] : null;
      var badge = [3, 7, 14, 21, 30, 50, 100].indexOf(stt.streak) !== -1 ? stt.streak + '-day streak' : null;
      var feel = null;
      body.appendChild(h('div', { class: 'card stack center-t chx-done' },
        h('div', { class: 'chx-check' }, F.icon('check', 34)),
        h('h2', null, fin ? 'Program complete' : 'Day ' + day + ' done'),
        h('p', { class: 'muted' }, planMins() + ' minutes' + (useWarm ? ', warm-up and stretch included' : '') + '. ' + (fin ? 'You finished every day. Your results are on the program page.' : 'Drink some water and eat well.')),
        badge ? h('div', { class: 'chx-medal' }, F.icon('flame', 16), badge) : null,
        h('div', { class: 'chx-stats' },
          h('div', null, h('b', null, String(stt.streak)), h('span', null, 'day streak')),
          h('div', null, h('b', null, cc.done.length + '/' + total(lv)), h('span', null, 'days done')),
          h('div', null, h('b', null, String(cc.mins || 0)), h('span', null, 'total minutes'))),
        weekStrip(stt.dates),
        tmr ? h('div', { class: 'chx-tmr' }, h('span', { class: 'eyebrow' }, 'Tomorrow · day ' + (day + 1)), h('b', null, tmr.t === 'r' ? 'Active recovery' : tmr.n.replace(/^(Finale|Challenge day): /, '$1 · ')), h('span', { class: 'muted small' }, F.programDayMinutes(tmr, cc.adj || 0) + ' min' + (tmr.t === 'b' ? ' · includes a test' : ''))) : null,
        recov ? null : h('div', { class: 'stack tight' }, h('p', { class: 'eyebrow' }, 'How did it feel? This tunes the next days.'),
          h('div', { class: 'row gap center-t' }, [['Too easy', 1], ['Just right', 0], ['Too hard', -1]].map(function (o) {
            var b = h('button', { class: 'btn', onclick: function () {
              if (feel) return; feel = o;
              save(key, function (x) { x.adj = Math.max(-4, Math.min(5, (x.adj || 0) + o[1])); });
              Array.prototype.forEach.call(b.parentNode.children, function (e) { e.classList.toggle('on', e === b); e.disabled = e !== b; });
              F.toast(o[1] > 0 ? 'Next days get harder.' : o[1] < 0 ? 'Next days get a bit easier.' : 'Plan stays as is.');
            } }, o[0]); return b; }))),
        h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: lv }); } }, fin ? 'See results' : 'Back to program')));
      if ((fin || badge) && F.confetti) F.confetti(document.getElementById('view'));
    }
    function enter(i) { idx = i; phase = 'run'; left = steps[i].secs; keep(); paint(); }
    function next() {
      if (phase === 'prep') { enter(0); return; }
      if (idx >= steps.length - 1) { stop(); finishDay(); phase = 'done'; c = get(key); paint(); return; }
      enter(idx + 1);
    }
    timer = setInterval(function () {
      if (!root.isConnected) { stop(); return; }
      if (paused || phase === 'done' || phase === 'bench') return;
      left -= 1;
      if (left <= 0) { if (F.beep) F.beep(); next(); }
      else {
        if (left <= 3 && F.beep && phase === 'run') F.beep();
        if (paint.upd) paint.upd();
      }
    }, 1000);
    paint();
    if (prev && pbBtn && phase !== 'bench') { pbBtn.textContent = ''; pbBtn.appendChild(F.icon('play', 16)); pbBtn.appendChild(document.createTextNode('Resume')); F.toast('Welcome back. Your workout is paused. Press Resume.'); }
    return root;
  };
})();
