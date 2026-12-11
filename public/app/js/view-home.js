/* Home dashboard. Everything shown is computed from what the user has recorded. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  var MESSAGES = [
    'Consistency beats intensity. Show up and do the work.',
    'One good session at a time.',
    'Small improvements add up.',
    'Train with purpose today.',
    'Form first, weight second.',
    'Rest is part of the plan too.',
    'Do what you planned, then stop. That is enough.'
  ];

  F.plannedWorkoutFor = function (dayIdx) {
    var prog = F.store.get().program;
    if (!prog) return null;
    for (var i = 0; i < prog.workouts.length; i++) if (prog.workouts[i].dayIdx === dayIdx) return prog.workouts[i];
    return null;
  };
  F.sessionsOnDate = function (key) {
    return F.store.get().sessions.filter(function (s) { return F.dateKey(new Date(s.startedAt || s.endedAt)) === key; });
  };
  function weekSessions() {
    return F.sessionsSince(F.startOfWeek().getTime());
  }
  function greeting() {
    var hr = new Date().getHours();
    return hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  }
  function dayOfYear() {
    var n = new Date();
    return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 86400000);
  }

  F.startWorkout = function (workoutId, shortMin) {
    if (F.sfx) F.sfx('start');
    if (F.fixPlanEquipment) F.fixPlanEquipment();
    var d = F.store.getDraft();
    if (d && d.workoutId !== workoutId) {
      F.confirmSheet('Replace unfinished workout?', 'You have an unfinished "' + d.name + '" workout saved. Starting a new one discards it.', 'Start new', function () {
        F.store.setDraft(null); F.go('session', { workoutId: workoutId, shortMin: shortMin });
      });
      return;
    }
    F.go('session', { workoutId: workoutId, shortMin: shortMin });
  };

  function chCard() {
    var c = (F.store.get().settings || {}).challenges || {}, act = null;
    Object.keys(c).forEach(function (k) { var x = c[k]; if (x && x.v === 2 && !act) { var t = k.split('_')[1] === '60' ? 60 : 30; if (x.done.length < t) act = [k, x, t]; } });
    if (act) {
      var pid = act[0].split('_')[0], prog = F.PROGRAMS[pid], d = act[1].done.length + 1;
      return h('button', { class: 'card ch-card home-ch', onclick: function () { F.go('chprog', { pid: pid, level: act[2] }); } },
        h('div', { class: 'ch-cover sm', style: 'background:linear-gradient(135deg,' + prog.color[0] + ',' + prog.color[1] + ')' }, F.demoView ? h('div', { class: 'ch-art' }, F.demoView(prog.sig, { small: true, bare: true })) : null),
        h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'Your challenge'), h('h3', null, prog.name + ' · day ' + d + ' of ' + act[2]),
          h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(act[1].done.length / act[2] * 100) + '%' }))),
        h('span', { class: 'stretch-go' }, F.icon('play', 18)));
    }
    return h('button', { class: 'card ch-card home-ch promo', onclick: function () { F.go('challenges'); } },
      h('div', { class: 'ch-cover sm', style: 'background:linear-gradient(135deg,#3A121B,#171A20)' }, F.icon('flame', 34)),
      h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'New'), h('h3', null, 'Start a 30-day challenge'), h('p', { class: 'muted small' }, 'Daily routines built for your goal.')),
      h('span', { class: 'stretch-go' }, F.icon('next', 18)));
  }

  F.views.home = function () {
    if (F.fixPlanEquipment) F.fixPlanEquipment();
    var st = F.store.get(), p = st.profile, prog = st.program;
    var root = h('div', { class: 'stack lg' });
    var todayIdx = F.todayIdx();
    var todayKey = F.dateKey();

    /* header */
    var xi = F.xpInfo();
    root.appendChild(h('div', { class: 'home-head' },
      h('button', { class: 'avatar big-av', 'aria-label': 'Open your profile', onclick: function () { F.go('profile'); } }, (p.name || '?').charAt(0).toUpperCase()),
      h('div', { class: 'grow' }, h('p', { class: 'eyebrow' }, greeting()), h('h1', null, p.name),
        h('p', { class: 'muted' }, MESSAGES[dayOfYear() % MESSAGES.length])),
      h('button', { class: 'lvl-chip', 'aria-label': 'Level ' + xi.level + ', open achievements', onclick: function () { F.go('achievements'); } }, h('span', null, 'LVL'), h('strong', null, String(xi.level)))));

    var wsAll = weekSessions(), plannedAll = prog ? prog.workouts.length : 0;
    root.appendChild(h('div', { class: 'tiles stat-strip' },
      tile(String(F.dayStreak ? F.dayStreak() : F.streakWeeks()), F.dayStreak ? 'Day streak' : 'Week streak'),
      tile(wsAll.length + (plannedAll ? '/' + plannedAll : ''), 'This week'),
      tile(String(xi.xp), 'Total XP'),
      tile(String(Object.keys(st.badges || {}).length), 'Badges')));

    /* unfinished workout */
    var chr = F.challengeRun && F.challengeRun();
    if (chr && !F.store.getDraft()) {
      var cp = F.PROGRAMS[chr.pid];
      root.appendChild(h('div', { class: 'banner' },
        h('div', null, h('strong', null, 'Unfinished challenge day: ' + cp.name + ', day ' + chr.run.day), h('div', { class: 'muted' }, chr.run.idx >= 0 ? 'Step ' + (chr.run.idx + 1) + ' of ' + chr.run.n + '. Pick up where you stopped.' : 'You had just started.')),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn primary small', onclick: function () { F.go('chrun', { key: chr.key, day: chr.run.day, resume: true }); } }, 'Resume'),
          h('button', { class: 'btn ghost small', onclick: function () { F.clearChallengeRun(chr.key); F.go('home'); } }, 'Discard'))));
    }
    var draft = F.store.getDraft();
    if (draft) {
      root.appendChild(h('div', { class: 'banner' },
        h('div', null, h('strong', null, 'Unfinished workout: ' + draft.name), h('div', { class: 'muted' }, 'Started ' + new Date(draft.startedAt).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }))),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn primary small', onclick: function () { F.go('session', { resume: true }); } }, 'Resume'),
          h('button', { class: 'btn ghost small', onclick: function () {
            F.confirmSheet('Discard this workout?', 'The sets you logged in it will be lost.', 'Discard', function () { F.store.setDraft(null); F.go('home'); }, true);
          } }, 'Discard'))));
    }

    var short = function (n) { return String(n || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || n; };
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Today')));
    /* today's workout */
    var todays = F.plannedWorkoutFor(todayIdx);
    var doneToday = F.sessionsOnDate(todayKey);
    var card = h('div', { class: 'card stack' });
    card.appendChild(h('p', { class: 'eyebrow' }, "Today's workout"));
    if (!prog) {
      card.appendChild(h('h2', null, 'No workout plan yet'));
      card.appendChild(h('p', { class: 'muted' }, 'Build a program from your profile.'));
      card.appendChild(h('div', null, h('button', { class: 'btn primary', onclick: function () { regenerate(); } }, 'Create my plan')));
    } else if (todays) {
      var wasDone = doneToday.some(function (s) { return s.workoutId === todays.id; });
      card.appendChild(h('div', { class: 'row between wrap gap' }, h('h2', null, short(todays.name)),
        wasDone ? h('span', { class: 'pill good' }, 'Done today') : h('span', { class: 'pill' }, F.estMinutes(todays.exercises) + ' min')));
      card.appendChild(h('div', { class: 'row gap wrap' }, todays.muscles.map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); })));
      card.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn primary', onclick: function () { F.startWorkout(todays.id); } }, F.icon('play', 18), wasDone ? 'Train again' : 'Start workout'),
        h('button', { class: 'btn ghost', onclick: function () { F.go('workout', { id: todays.id }); } }, 'View exercises')));
    } else {
      var nxt = null;
      for (var k = 1; k <= 7 && !nxt; k++) { var w = F.plannedWorkoutFor((todayIdx + k) % 7); if (w) nxt = { w: w, add: k }; }
      card.appendChild(h('h2', null, 'Rest day'));
      card.appendChild(h('p', { class: 'muted' }, nxt ? 'Next up: ' + short(nxt.w.name) + ' on ' + F.DAY_NAMES[nxt.w.dayIdx] + '.' : 'No sessions are scheduled.'));
      if (nxt && nxt.w.muscles) card.appendChild(h('div', { class: 'row gap wrap' }, nxt.w.muscles.map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); })));
      card.appendChild(h('div', { class: 'row gap wrap' },
        nxt ? h('button', { class: 'btn ghost', onclick: function () { F.startWorkout(nxt.w.id); } }, 'Train ' + short(nxt.w.name) + ' now') : null,
        h('button', { class: 'btn ghost', onclick: function () { F.go('workouts'); } }, 'See my plan')));
    }
    root.appendChild(card);

    var sc = F.startCard && F.startCard(); if (sc) root.appendChild(sc);
    root.appendChild(chCard());
    if (F.sleepHomeCard) root.appendChild(F.sleepHomeCard());
    if (F.weekHomeCard) root.appendChild(F.weekHomeCard());
    root.appendChild(F.questCard());
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'This week')));
    /* weekly activity */
    if (prog) {
      var ws = weekSessions();
      var start = F.startOfWeek();
      var planned = prog.workouts.length;
      var doneSet = {};
      ws.forEach(function (s) { doneSet[F.sessionPlanDay(s)] = true; });
      var plannedDays = {};
      prog.workouts.forEach(function (w) { plannedDays[w.dayIdx] = true; });
      var consistency = planned ? Math.min(1, ws.length / planned) : 0;
      root.appendChild(h('div', { class: 'card stack' },
        h('div', { class: 'row between' }, h('p', { class: 'eyebrow' }, 'This week'), h('span', { class: 'muted' }, ws.length + ' of ' + planned + ' sessions')),
        h('div', { class: 'week' }, F.DAY_NAMES.map(function (n, i) {
          var cls = 'day' + (doneSet[i] ? ' done' : plannedDays[i] ? ' planned' : '') + (i === todayIdx ? ' today' : '');
          return h('div', { class: cls }, h('span', { class: 'dn' }, n), h('span', { class: 'dot' }, doneSet[i] ? F.icon('check', 14) : ''));
        })),
        h('div', { class: 'row gap center' }, F.ring(consistency, Math.round(consistency * 100) + '%'),
          h('div', null, h('strong', null, 'Weekly consistency'), h('div', { class: 'muted' }, planned ? 'Completed sessions compared with the ' + planned + ' in your plan.' : 'Add training days to see this.')))));
    }

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Fuel')));
    /* nutrition today */
    var mp = st.mealPlan;
    var ncard = h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, "Today's nutrition"));
    if (mp) {
      var day = mp.days[todayIdx];
      var eaten = (st.eaten && st.eaten[todayKey]) || {};
      var eatenKcal = 0, eatenCount = 0;
      day.forEach(function (x, i) { if (eaten[i]) { eatenCount++; var m = F.MEAL[x.mealId]; eatenKcal += m.kcal * x.mult; } });
      var tot = F.dayTotals(day);
      ncard.appendChild(h('div', { class: 'row between wrap gap' },
        h('div', null, h('strong', null, eatenCount + ' of ' + day.length + ' meals eaten'), h('div', { class: 'muted' }, '~' + Math.round(eatenKcal) + ' of about ' + tot.kcal + ' kcal planned (estimates)')),
        h('button', { class: 'btn small', onclick: function () { F.go('nutrition'); } }, "View today's meals")));
      ncard.appendChild(h('div', { class: 'list' }, day.map(function (x, i) {
        var m = F.MEAL[x.mealId];
        return h('div', { class: 'li' + (eaten[i] ? ' struck' : '') }, h('span', { class: 'tag' }, F.cap(x.slotType)), h('span', { class: 'grow' }, m.name));
      })));
    } else {
      ncard.appendChild(h('p', { class: 'muted' }, 'No meal plan yet. Build one from your food preferences.'));
      ncard.appendChild(h('div', null, h('button', { class: 'btn primary', onclick: function () { F.go('nutrition'); } }, 'Open nutrition')));
    }
    root.appendChild(ncard);
    root.appendChild(F.waterCard());

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Progress')));
    /* progress overview */
    var sessions = st.sessions;
    var pcard = h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, 'Progress overview'));
    if (!sessions.length && st.measurements.length < 2) {
      pcard.appendChild(h('p', { class: 'muted' }, 'Finish your first workout and your progress will appear here.'));
    } else {
      var tiles = h('div', { class: 'tiles' });
      tiles.appendChild(tile(String(sessions.length), 'Workouts logged'));
      tiles.appendChild(tile(String(F.streakWeeks()), 'Week streak'));
      var last30 = F.sessionsSince(Date.now() - 30 * 86400000).length;
      tiles.appendChild(tile(String(last30), 'Last 30 days'));
      var ms = st.measurements.filter(function (m) { return m.weightKg; }).sort(function (a, b) { return a.ts - b.ts; });
      if (ms.length >= 2) {
        var diff = ms[ms.length - 1].weightKg - ms[0].weightKg;
        tiles.appendChild(tile((diff > 0 ? '+' : '') + F.units.kgToDisp(diff, p.units.w) + ' ' + p.units.w, 'Body weight since first entry'));
      }
      pcard.appendChild(tiles);
      if (sessions.length) {
        var lastS = sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; })[0];
        pcard.appendChild(h('p', { class: 'muted' }, 'Last workout: ' + lastS.name + ', ' + F.fmtDate(lastS.endedAt) + '.'));
      }
      pcard.appendChild(h('div', null, h('button', { class: 'btn small', onclick: function () { F.go('progress'); } }, 'See full progress')));
    }
    root.appendChild(pcard);

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'All tools')));
    function qa(icon, label, fn) { return h('button', { class: 'qa', onclick: fn }, F.icon(icon, 24), h('span', null, label)); }
    function group(title, items) { return h('div', { class: 'qa-group' }, h('p', { class: 'eyebrow' }, title), h('div', { class: 'qa-grid' }, items)); }
    root.appendChild(h('div', { class: 'stack' },
      group('Train', [
        qa('list', 'Training plan', function () { F.go('workouts'); }),
        qa('play', 'Quick workout', function () { F.go('quick'); }),
        qa('flame', 'Challenges', function () { F.go('challenges'); }),
        qa('reset', 'Warm-up and stretch', function () { F.go('stretch'); }),
        qa('moon', 'Sleep and recovery', function () { F.go('sleep'); }),
        qa('search', 'Exercise library', function () { F.go('library'); }),
        qa('tool', 'Gym tools', function () { F.go('tools'); })]),
      group('Eat', [
        qa('food', "Today's meals", function () { F.go('nutrition'); }),
        qa('drop', 'Water', function () { F.go('nutrition'); })]),
      group('Track', [
        qa('ruler', 'Measurements', function () { F.go('progress', { focus: 'measure' }); }),
        qa('chart', 'Progress', function () { F.go('progress'); }),
        qa('target', 'Weekly review', function () { F.go('week'); }),
        qa('clock', 'Workout history', function () { F.go('history'); }),
        qa('trophy', 'Achievements', function () { F.go('achievements'); })]),
      group('Help', [
        qa('chat', 'Ask the coach', function () { F.go('coach'); }),
        qa('star', 'How STRIVON works', function () { F.go('intro', { after: 'back' }); })])));
    return root;
  };

  function countUp(el, text) {
    var m = /^([+-]?)(\d+)$/.exec(text);
    if (!m || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var end = parseInt(m[2], 10), start = null, sign = m[1];
    if (end < 1) return;
    el.textContent = sign + '0';
    function step(t) { if (start === null) start = t; var k = Math.min(1, (t - start) / 800); el.textContent = sign + Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  function tile(big, small) { var b = h('div', { class: 'big' }, big); countUp(b, String(big)); return h('div', { class: 'tile' }, b, h('div', { class: 'small' }, small)); }
  F.tile = tile;

  function regenerate() {
    F.go('generating', { program: true });
  }
})();
