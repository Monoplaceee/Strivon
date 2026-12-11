/* Challenge hub, program detail and the guided daily runner. Plans come from F.buildProgram (js/programs.js). */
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
  function streak() {
    var dates = {}, c = all();
    Object.keys(c).forEach(function (k) { var x = c[k]; if (x && x.v === 2 && x.log) Object.keys(x.log).forEach(function (d) { dates[x.log[d]] = 1; }); });
    var n = 0, d = new Date(); if (!dates[F.dateKey(d)]) d.setDate(d.getDate() - 1);
    while (dates[F.dateKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function stats() {
    var c = all(), days = 0, mins = 0;
    Object.keys(c).forEach(function (k) { var x = c[k]; if (x && x.v === 2) { days += x.done.length; mins += x.mins || 0; } });
    return { days: days, mins: mins, streak: streak() };
  }
  function art(prog, big) {
    var d = F.demoView && F.demoView(prog.sig, { small: !big, bare: true });
    return h('div', { class: 'ch-art' }, d || null);
  }
  function unlocked(pid, lv) { if (lv === 30) return true; var c = get(keyOf(pid, 30)); return !!(c && c.done.length >= 30); }

  /* ---------- hub ---------- */
  F.views.challenges = function () {
    var root = h('div', { class: 'stack lg' });
    var p = F.store.get().profile, st = stats();
    root.appendChild(F.pageHead('Challenges', '30 days, then 60. Built from your level.', function () { F.go('home'); }));
    root.appendChild(h('div', { class: 'ch-hero' },
      h('div', { class: 'stack tight' }, h('p', { class: 'eyebrow' }, 'Your journey'), h('h2', null, st.days ? st.days + ' challenge days done' : 'Start your first challenge'),
        h('p', null, st.days ? 'Keep the chain going.' : 'Short daily workouts with several exercises, matched to your level and equipment.')),
      h('div', { class: 'ch-stats' },
        h('div', null, h('b', null, String(st.streak)), h('span', null, 'day streak')),
        h('div', null, h('b', null, String(st.days)), h('span', null, 'days done')),
        h('div', null, h('b', null, String(st.mins)), h('span', null, 'minutes')))));

    // active programs first
    var active = [];
    F.PROGRAM_ORDER.forEach(function (pid) { [30, 60].forEach(function (lv) { var c = get(keyOf(pid, lv)); if (c && c.done.length < total(lv)) active.push([pid, lv, c]); }); });
    if (active.length) {
      root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Continue')));
      active.forEach(function (a) {
        var prog = F.PROGRAMS[a[0]], t = total(a[1]);
        root.appendChild(h('button', { class: 'card ch-card', onclick: function () { F.go('chprog', { pid: a[0], level: a[1] }); } },
          h('div', { class: 'ch-cover sm', style: 'background:' + grad(prog) }, art(prog)),
          h('div', { class: 'stack tight grow' }, h('h3', null, prog.name + ' · ' + t + ' days'), h('p', { class: 'muted small' }, 'Day ' + Math.min(t, nextDay(a[2])) + ' of ' + t + ' · ' + F.challengePhase(a[1], Math.min(t, nextDay(a[2])))),
            h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(a[2].done.length / t * 100) + '%' })))));
      });
    }
    var rec = F.recommendPrograms(p), recMap = {}; rec.forEach(function (r) { recMap[r.id] = r.why; });
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Programs')));
    var order = F.PROGRAM_ORDER.slice().sort(function (a, b) { var ia = rec.findIndex(function (r) { return r.id === a; }), ib = rec.findIndex(function (r) { return r.id === b; }); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    var grid = h('div', { class: 'ch-programs' });
    order.forEach(function (pid) {
      var prog = F.PROGRAMS[pid], c30 = get(keyOf(pid, 30)), c60 = get(keyOf(pid, 60)), ok = unlocked(pid, 60);
      grid.appendChild(h('button', { class: 'ch-prog', onclick: function () { F.go('chprog', { pid: pid, level: c30 && c30.done.length >= 30 && !(c60 && c60.done.length >= 60) ? 60 : 30 }); } },
        h('div', { class: 'ch-cover', style: 'background:' + grad(prog) }, art(prog, true), recMap[pid] ? h('span', { class: 'ch-badge' }, 'For you') : null),
        h('div', { class: 'ch-body' }, h('h3', null, prog.name), h('p', { class: 'muted small' }, recMap[pid] || prog.tag),
          h('div', { class: 'ch-pills' },
            h('span', { class: 'ch-pill' + (c30 ? (c30.done.length >= 30 ? ' done' : ' on') : '') }, '30 days' + (c30 ? ' · ' + (c30.done.length >= 30 ? 'done' : c30.done.length + '/30') : '')),
            h('span', { class: 'ch-pill' + (ok ? (c60 ? ' on' : '') : ' lock') }, ok ? '' : F.icon('lock', 12), '60 days' + (c60 ? ' · ' + c60.done.length + '/60' : ok ? ' unlocked' : ''))))));
    });
    root.appendChild(grid);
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
    var root = h('div', { class: 'stack lg' }), body = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead(prog.name, t + '-day program', function () { F.go('challenges'); }));
    root.appendChild(body);

    function dayCard(plan, d, c) {
      var day = plan[d - 1], mins = F.programDayMinutes(day, c ? c.adj : 0);
      var list = day.x.map(function (id, i) { return h('li', null, h('span', { class: 'grow' }, exName(id)), h('span', { class: 'muted small' }, day.t === 'r' ? '30 s' : (day.w + (c ? c.adj * 5 : 0)) + ' s')); });
      return h('div', { class: 'stack' },
        h('p', { class: 'muted' }, day.t === 'r' ? 'Easy stretching. About ' + mins + ' minutes.' : (day.ch ? 'Challenge day: harder intervals, shorter rests. ' : '') + (day.fin ? 'Ends with a 3-move finisher. ' : '') + day.x.length + ' moves, ' + day.k + (day.k > 1 ? ' rounds' : ' round') + ', about ' + mins + ' minutes. ' + day.w + ' s work, ' + day.r + ' s rest.'),
        h('ol', { class: 'ch-list' }, list));
    }
    function paint() {
      body.textContent = '';
      var c = get(key), p = F.store.get().profile, today = F.dateKey();
      var finished = c && c.done.length >= t;
      var plan = c ? c.plan : F.buildProgram(p, pid, lv, 1).days;
      var skill = c ? c.skill : F.programSkill(p, prog);
      body.appendChild(h('div', { class: 'ch-cover big', style: 'background:' + grad(prog) }, art(prog, true), h('span', { class: 'ch-badge' }, lv === 60 ? '60-day advanced' : '30-day program')));
      body.appendChild(h('p', { class: 'muted' }, prog.blurb));
      var gnote = c ? c.note : F.goalMod(p).note;
      if (gnote) body.appendChild(h('div', { class: 'ch-goal' }, h('span', { class: 'ch-goal-ic' }, F.icon('target', 20)), h('div', null, h('b', null, 'Tuned to your goal' + (p.primaryGoal ? ': ' + F.goalLabel(p.primaryGoal) : '')), h('p', { class: 'muted small' }, gnote + '.'))));
      var facts = F.programFacts(p, prog, lv);
      body.appendChild(h('div', { class: 'ch-facts' }, facts.map(function (f) { return h('span', null, f[0] + ': ' + f[1]); })));

      if (!unlocked(pid, lv)) {
        var c30 = get(keyOf(pid, 30));
        body.appendChild(h('div', { class: 'card stack center-t' }, h('div', { class: 'ch-lock' }, F.icon('lock', 28)), h('h3', null, 'Unlocks after the 30-day level'),
          h('p', { class: 'muted' }, 'The 60-day version is harder: longer work, shorter rests, tougher moves and a mid-way test. Finish the 30 days first (' + (c30 ? c30.done.length : 0) + ' of 30 done).'),
          h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: 30 }); } }, 'Go to 30 days')));
      }
      var can = unlocked(pid, lv);
      var d = c ? Math.min(t, nextDay(c)) : 1;
      if (can) {
        var card = h('div', { class: 'card stack' });
        if (finished) {
          var gain = c.base != null && c.final != null ? c.final - c.base : null, u = benchUnit(c.bench);
          card.appendChild(h('h2', null, 'Challenge complete'));
          card.appendChild(h('p', { class: 'muted' }, 'You finished all ' + t + ' days.'));
          if (c.base != null) card.appendChild(h('div', { class: 'ch-ba' },
            h('div', null, h('span', null, 'Day 1'), h('b', null, c.base + ' ' + u)), h('div', null, h('span', null, 'Finale'), h('b', null, (c.final != null ? c.final : '-') + ' ' + u)),
            gain != null ? h('div', null, h('span', null, 'Change'), h('b', null, (gain >= 0 ? '+' : '') + gain)) : null));
          if (lv === 30) card.appendChild(h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: 60 }); } }, F.icon('bolt', 18), 'Take on the 60-day level'));
          else card.appendChild(h('button', { class: 'btn primary', onclick: function () { F.go('challenges'); } }, 'Pick another program'));
          card.appendChild(h('button', { class: 'btn', onclick: function () { F.confirmSheet('Restart this program?', 'It is rebuilt from your current profile and goes back to day 1.', 'Restart', function () { startProgram(pid, lv); paint(); }, true); } }, 'Restart'));
        } else {
          var day = plan[d - 1], done = c && c.last === today;
          card.appendChild(h('p', { class: 'eyebrow' }, (c ? 'Day ' + d + ' of ' + t : 'Ready to start') + ' · ' + F.challengePhase(lv, d)));
          card.appendChild(h('h2', null, day.t === 'r' ? 'Active recovery' : day.n));
          card.appendChild(dayCard(plan, d, c));
          if (day.t === 'b' && !done) card.appendChild(h('div', { class: 'notice' }, 'Test day: you start with a quick ' + F.EX[c ? c.bench : F.buildProgram(p, pid, lv, 1).bench].name.toLowerCase() + ' test so you can see your progress.'));
          var rr = c ? runOf(c) : null;
          if (rr && rr.day === d && !done) card.appendChild(h('div', { class: 'banner' },
            h('div', null, h('strong', null, 'Unfinished: day ' + d), h('div', { class: 'muted' }, rr.idx >= 0 ? 'You were on step ' + (rr.idx + 1) + ' of ' + rr.n + '.' : 'You had just started.')),
            h('div', { class: 'row gap' }, h('button', { class: 'btn primary small', onclick: function () { F.go('chrun', { key: key, day: d, resume: true }); } }, 'Resume'),
              h('button', { class: 'btn ghost small', onclick: function () { F.clearChallengeRun(key); paint(); } }, 'Discard'))));
          if (done) card.appendChild(h('div', { class: 'notice' }, 'Today is done. Rest up and come back tomorrow.'));
          else card.appendChild(h('button', { class: 'btn primary', onclick: function () { if (!c) startProgram(pid, lv); F.go('chrun', { key: key, day: d }); } }, F.icon('play', 18), c ? 'Start day ' + d : 'Start day 1'));
        }
        body.appendChild(card);
        if (c && c.done.length) body.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Progress'), h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(c.done.length / t * 100) + '%' })),
          h('p', { class: 'muted small' }, c.done.length + ' of ' + t + ' days · ' + (c.mins || 0) + ' minutes trained' + (c.base != null ? ' · day 1 test: ' + c.base + ' ' + benchUnit(c.bench) : ''))));
      }
      // path map
      var phases = [], pn = lv === 60 ? 8 : 4;
      var path = h('div', { class: 'stack' }, h('h3', null, 'Your path'));
      for (var w = 0; w < pn; w++) {
        var cells = [];
        for (var i = w * 7 + 1; i <= Math.min(t, w * 7 + 7); i++) cells.push(cellFor(i, plan, c, d, finished));
        path.appendChild(h('div', { class: 'ch-week' }, h('p', { class: 'eyebrow' }, 'Week ' + (w + 1) + ' · ' + F.challengePhase(lv, w * 7 + 1)), h('div', { class: 'ch-grid' }, cells)));
      }
      body.appendChild(h('div', { class: 'card' }, path));
      var why = h('div', { class: 'card stack' }, h('h3', null, 'Why this works for you'),
        h('ul', { class: 'ch-why' },
          h('li', null, 'Moves are picked for your level and what you have, and skip anything your limits rule out.'),
          h('li', null, 'Work time grows and rests shrink as the weeks go on, so it keeps getting harder.'),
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
    var w = recov ? 30 : d.w + (c.adj || 0) * 5, r = recov ? 5 : Math.max(8, d.r - (c.adj || 0) * 2);
    var steps = [];
    for (var rd = 0; rd < d.k; rd++) {
      d.x.forEach(function (id, i) {
        steps.push({ k: 'work', id: id, secs: w, rnd: rd + 1 });
        var last = rd === d.k - 1 && i === d.x.length - 1;
        if (!last) steps.push({ k: 'rest', id: i === d.x.length - 1 ? d.x[0] : d.x[i + 1], secs: i === d.x.length - 1 ? 25 : r });
      });
    }
    if (d.fin) { steps.push({ k: 'rest', id: d.fin[0], secs: 30, fin: 1 }); for (var fr = 0; fr < 2; fr++) d.fin.forEach(function (id, i) { steps.push({ k: 'work', id: id, secs: 30, fin: 1 }); if (!(fr === 1 && i === d.fin.length - 1)) steps.push({ k: 'rest', id: i === d.fin.length - 1 ? d.fin[0] : d.fin[i + 1], secs: 10, fin: 1 }); }); }
    var root = h('div', { class: 'stack lg stretch-run' }), body = h('div', { class: 'stack' });
    var idx = -1, left = 10, phase = (d.t === 'b') ? 'bench' : 'prep', timer = null, paused = false, saved = false;
    var pbBtn = null;
    var prev = params.resume ? runOf(c) : null;
    if (prev && prev.day === day && prev.idx >= -1 && prev.idx < steps.length) { idx = prev.idx; phase = prev.phase === 'bench' ? 'bench' : idx >= 0 ? 'run' : 'prep'; left = Math.max(1, Math.min(prev.left || 10, idx >= 0 ? steps[idx].secs : 10)); paused = true; }
    function keep() {
      if (saved || phase === 'done') return;
      save(key, function (x) { x.run = { day: day, idx: idx, phase: phase, left: left, at: Date.now(), n: steps.length }; });
    }
    function onHide() { if (document.visibilityState === 'hidden') { if (!paused && pbBtn && (phase === 'run' || phase === 'prep')) pbBtn.onclick(); keepNow(); } }
    function keepNow() { keep(); if (F.store.flushAll) F.store.flushAll(); }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', keepNow);
    root.appendChild(F.pageHead('Day ' + day, recov ? 'Active recovery' : d.n, function () { stop(); F.go('chprog', { pid: pid, level: lv }); }));
    root.appendChild(body);
    function stop() { if (timer) { clearInterval(timer); timer = null; } document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', keepNow); }
    root._cleanup = stop;
    function fmt(n) { return Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2); }
    function benchSlot() { return day === 1 ? 'base' : day === total(lv) ? 'final' : 'mid'; }

    function finishDay() {
      if (saved) return; saved = true;
      var mins = F.programDayMinutes(d, c.adj || 0);
      save(key, function (x) { if (x.done.indexOf(day) === -1) x.done.push(day); x.last = F.dateKey(); x.log = x.log || {}; x.log[day] = F.dateKey(); x.mins = (x.mins || 0) + mins; delete x.run; });
      if (F.beep) F.beep(); try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { /* optional */ }
    }
    function paint() {
      body.textContent = '';
      if (phase === 'bench') {
        var u = benchUnit(c.bench), ex = F.EX[c.bench];
        var inp = h('input', { type: 'number', min: 0, max: 1000, inputmode: 'numeric', placeholder: 'Your result (' + u + ')', 'aria-label': 'Test result' });
        var dm = F.demoView(c.bench, { small: true });
        body.appendChild(h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, day === 1 ? 'Starting test' : day === total(lv) ? 'Final test' : 'Mid-way test'),
          h('h2', null, ex.name), dm || null,
          h('p', { class: 'muted' }, ex.timed ? 'Hold with good form for as long as you can, then enter your time in seconds.' : 'Do as many good reps as you can in one go, then enter the number.'),
          inp,
          h('div', { class: 'row gap' }, h('button', { class: 'btn primary', onclick: function () {
            var v = Math.round(parseFloat(inp.value)); if (!isFinite(v) || v < 0 || v > 1000) { F.toast('Enter a number from 0 to 1000.'); return; }
            var slot = benchSlot(); save(key, function (x) { x[slot] = v; }); phase = 'prep'; left = 10; paint();
          } }, 'Save and start'), h('button', { class: 'btn', onclick: function () { phase = 'prep'; left = 10; paint(); } }, 'Skip test'))));
        return;
      }
      if (phase === 'done') {
        var cc = get(key), fin = cc.done.length >= total(lv);
        body.appendChild(h('div', { class: 'card stack center-t' }, h('h2', null, fin ? 'Program complete' : 'Day ' + day + ' done'),
          h('p', { class: 'muted' }, F.programDayMinutes(d, c.adj || 0) + ' minutes of work. ' + (fin ? 'You finished every day. Check your results on the program page.' : 'Drink some water. Rest well.')),
          recov ? null : h('div', { class: 'stack tight' }, h('p', { class: 'eyebrow' }, 'How did it feel? This tunes the next days.'),
            h('div', { class: 'row gap center-t' }, [['Too easy', 1], ['Just right', 0], ['Too hard', -1]].map(function (o) {
              return h('button', { class: 'btn', onclick: function () { save(key, function (x) { x.adj = Math.max(-4, Math.min(5, (x.adj || 0) + o[1])); }); F.toast(o[1] > 0 ? 'Next days get harder.' : o[1] < 0 ? 'Next days get a bit easier.' : 'Plan stays as is.'); } }, o[0]); }))),
          h('button', { class: 'btn primary', onclick: function () { F.go('chprog', { pid: pid, level: lv }); } }, fin ? 'See results' : 'Back to program')));
        if (fin && F.confetti) F.confetti(document.getElementById('view'));
        return;
      }
      var st = steps[Math.max(0, idx)], isRest = phase === 'prep' ? false : st.k === 'rest';
      var showId = phase === 'prep' ? steps[0].id : st.id;
      var ex = F.EX[showId], nm = exName(showId);
      var dm2 = F.demoView(showId, { small: true });
      var tick = h('div', { class: 'st-clock' }), label = h('p', { class: 'eyebrow' }), title = h('h2'), cue = h('p', { class: 'muted' }), nx = h('p', { class: 'muted small' });
      var pb = h('button', { class: 'btn' }, F.icon('pause', 16), 'Pause');
      pbBtn = pb;
      pb.onclick = function () { paused = !paused; keep(); pb.textContent = ''; pb.appendChild(F.icon(paused ? 'play' : 'pause', 16)); pb.appendChild(document.createTextNode(paused ? 'Resume' : 'Pause')); };
      var worked = steps.filter(function (s) { return s.k === 'work' && !s.fin; }).length, wi = steps.slice(0, Math.max(0, idx) + 1).filter(function (s) { return s.k === 'work' && !s.fin; }).length;
      body.appendChild(h('div', { class: 'card stack ch-run' + (isRest ? ' resting' : '') }, h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(Math.max(0, idx) / steps.length * 100) + '%' })), label, title, dm2 || null, tick, cue, nx));
      body.appendChild(h('div', { class: 'row gap center-t' },
        h('button', { class: 'btn', onclick: function () { idx = Math.max(0, idx - (idx > 0 && steps[idx - 1].k === 'rest' ? 2 : 1)); enter(idx); } }, F.icon('back', 16), 'Back'),
        pb, h('button', { class: 'btn', onclick: function () { next(); } }, 'Skip', F.icon('next', 16))));
      paint.upd = function () {
        if (phase === 'prep') { label.textContent = 'Get ready'; title.textContent = nm; cue.textContent = recov ? 'Easy and slow. Breathe.' : worked + ' moves' + (d.k > 1 ? ', ' + d.k + ' rounds' : '') + '. Work ' + w + ' s, rest ' + r + ' s.'; nx.textContent = ''; }
        else if (isRest) { label.textContent = 'Rest'; title.textContent = 'Next: ' + nm; cue.textContent = 'Shake it out and breathe.'; nx.textContent = ''; }
        else if (st.fin) { label.textContent = 'Finisher: give everything'; title.textContent = nm; cue.textContent = 'Go all out for 30 seconds.'; nx.textContent = ''; }
        else { label.textContent = 'Move ' + wi + ' of ' + worked + (d.k > 1 ? ' · round ' + st.rnd : ''); title.textContent = nm; cue.textContent = recov ? (F.STRETCHES && F.STRETCHES[st.id] ? F.STRETCHES[st.id][2] : '') : ex && ex.timed ? 'Hold with good form.' : 'As many good reps as you can. Stop a set if form slips.'; var nxt = steps[idx + 2]; nx.textContent = nxt ? 'After rest: ' + exName(nxt.id) : 'Last move!'; }
        tick.textContent = fmt(left);
      };
      paint.upd();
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
