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

  function dateLine() {
    try { return new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; }
  }
  function nextAfter(todayIdx) {
    for (var k = 1; k <= 7; k++) { var w = F.plannedWorkoutFor((todayIdx + k) % 7); if (w) return { w: w, add: k }; }
    return null;
  }
  function meta(w) {
    var sets = w.exercises.reduce(function (t, e) { return t + e.sets; }, 0);
    return h('div', { class: 'sv-meta' },
      h('span', null, h('b', null, '~' + F.estMinutes(w.exercises)), ' min'),
      h('span', null, h('b', null, String(w.exercises.length)), ' exercises'),
      h('span', null, h('b', null, String(sets)), ' sets'));
  }
  function muscles(w) { return h('div', { class: 'row gap wrap' }, (w.muscles || []).slice(0, 5).map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); })); }
  var short = function (n) { return String(n || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || n; };
  function when(nx) { return nx.add === 1 ? 'tomorrow' : F.DAY_NAMES[nx.w.dayIdx]; }

  /* The one card that answers "what should I do next?" */
  function nextCard(st, todayIdx, todayKey) {
    var prog = st.program;
    if (!prog) {
      var step = function (n, t, done) { return h('li', { class: done ? 'done' : '' }, h('span', { class: 'sv-step' }, done ? F.icon('check', 14) : String(n)), h('span', null, t)); };
      return h('section', { class: 'card sv-hero sv-hero-empty', 'aria-labelledby': 'sv-next-h' },
        h('p', { class: 'eyebrow' }, 'Your training plan'),
        h('h2', { id: 'sv-next-h' }, 'Let’s build your plan'),
        h('p', { class: 'muted' }, 'STRIVON designs a program around your goal, your equipment and the days you can train. It takes about a minute.'),
        h('ol', { class: 'sv-steps' }, step(1, 'Profile set up', true), step(2, 'Build your training plan', false), step(3, 'Start your first workout', false)),
        h('div', null, h('button', { class: 'btn primary big', onclick: function () { regenerate(); } }, F.icon('bolt', 18), 'Build my plan')));
    }
    var todays = F.plannedWorkoutFor(todayIdx), nx = nextAfter(todayIdx);
    var doneToday = F.sessionsOnDate(todayKey);
    var card = h('section', { class: 'card sv-hero', 'aria-labelledby': 'sv-next-h' });
    if (todays && !doneToday.some(function (s) { return s.workoutId === todays.id; })) {
      card.appendChild(h('div', { class: 'row between center' }, h('p', { class: 'eyebrow is-accent' }, 'Today · ' + F.DAY_NAMES[todayIdx]), h('span', { class: 'pill' }, 'Up next')));
      card.appendChild(h('h2', { id: 'sv-next-h' }, short(todays.name)));
      if (todays.focus) card.appendChild(h('p', { class: 'muted' }, todays.focus));
      card.appendChild(meta(todays)); card.appendChild(muscles(todays));
      card.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn primary big', onclick: function () { F.startWorkout(todays.id); } }, F.icon('play', 18), 'Start workout'),
        h('button', { class: 'btn ghost', onclick: function () { F.go('workout', { id: todays.id }); } }, 'View exercises')));
    } else if (todays) {
      card.classList.add('sv-hero-done');
      card.appendChild(h('p', { class: 'eyebrow' }, 'Today · ' + F.DAY_NAMES[todayIdx]));
      card.appendChild(h('div', { class: 'row gap center' }, h('span', { class: 'sv-done-ic' }, F.icon('check', 20)), h('h2', { id: 'sv-next-h' }, 'Workout complete')));
      card.appendChild(h('p', { class: 'muted' }, 'You finished ' + short(todays.name) + ' today.' + (nx ? ' Next up: ' + short(nx.w.name) + ', ' + when(nx) + '.' : '')));
      card.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn', onclick: function () { F.go('history'); } }, 'See workout history'),
        h('button', { class: 'btn ghost', onclick: function () { F.startWorkout(todays.id); } }, 'Train again')));
    } else {
      card.appendChild(h('p', { class: 'eyebrow' }, 'Rest day · ' + F.DAY_NAMES[todayIdx]));
      if (nx) {
        card.appendChild(h('h2', { id: 'sv-next-h' }, short(nx.w.name)));
        card.appendChild(h('p', { class: 'muted' }, 'Your next session is ' + when(nx) + '. Recovery today helps you train harder then.'));
        card.appendChild(meta(nx.w)); card.appendChild(muscles(nx.w));
        card.appendChild(h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn', onclick: function () { F.go('workout', { id: nx.w.id }); } }, 'Preview workout'),
          h('button', { class: 'btn ghost', onclick: function () { F.startWorkout(nx.w.id); } }, 'Train it today')));
      } else {
        card.appendChild(h('h2', { id: 'sv-next-h' }, 'No sessions scheduled'));
        card.appendChild(h('p', { class: 'muted' }, 'Your plan has no training days set. Choose the days you can train.'));
        card.appendChild(h('div', null, h('button', { class: 'btn primary', onclick: function () { F.go('settings', { open: 'schedule' }); } }, 'Set training days')));
      }
    }
    return card;
  }

  /* Week at a glance: streak, sessions done against plan, total workouts, and the 7 days. */
  function weekCard(st, todayIdx) {
    var prog = st.program, ws = weekSessions(), planned = prog ? prog.workouts.length : 0;
    var doneSet = {}, plannedDays = {};
    ws.forEach(function (s) { doneSet[F.sessionPlanDay(s)] = true; });
    if (prog) prog.workouts.forEach(function (w) { plannedDays[w.dayIdx] = true; });
    var streak = F.dayStreak ? F.dayStreak() : F.streakWeeks();
    var m = function (v, label, accent) { var b = h('strong', { class: 'sv-num' + (accent ? ' is-accent' : '') }, v); countUp(b, String(v)); return h('div', { class: 'sv-metric' }, b, h('span', null, label)); };
    var card = h('section', { class: 'card sv-week', 'aria-label': 'This week' },
      h('div', { class: 'row between center' }, h('h3', null, 'This week'), h('button', { class: 'linkish small', onclick: function () { F.go('progress'); } }, 'Progress ', F.icon('next', 14))),
      h('div', { class: 'sv-metrics' },
        m(String(streak), F.dayStreak ? (streak === 1 ? 'day streak' : 'day streak') : 'week streak', streak > 0),
        m(planned ? ws.length + '/' + planned : String(ws.length), 'sessions'),
        m(String(st.sessions.length), 'workouts total')),
      h('div', { class: 'sv-days' }, F.DAY_NAMES.map(function (n, i) {
        var cls = 'sv-day' + (doneSet[i] ? ' done' : plannedDays[i] ? ' planned' : '') + (i === todayIdx ? ' today' : '');
        var lab = n + (doneSet[i] ? ': done' : plannedDays[i] ? ': planned' : ': rest');
        return h('div', { class: cls, title: lab, 'aria-label': lab }, h('span', { class: 'dn' }, n.charAt(0)), h('span', { class: 'dot' }, doneSet[i] ? F.icon('check', 13) : ''));
      })));
    if (st.sessions.length) {
      var lastS = st.sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; })[0];
      card.appendChild(h('p', { class: 'muted small' }, 'Last workout: ' + short(lastS.name) + ', ' + F.fmtDate(lastS.endedAt) + '.'));
    } else if (prog) {
      card.appendChild(h('p', { class: 'muted small' }, 'Finish your first workout and your streak starts here.'));
    }
    return card;
  }

  function fuelCard(st, todayIdx, todayKey) {
    var mp = st.mealPlan;
    if (!mp) {
      return h('button', { class: 'card sv-row', onclick: function () { F.go('nutrition'); } },
        h('span', { class: 'sv-row-ic' }, F.icon('food', 22)),
        h('span', { class: 'grow stack tight' }, h('strong', null, 'Nutrition'), h('span', { class: 'muted small' }, 'Log what you eat or build a meal plan from your preferences.')),
        F.icon('next', 18));
    }
    var day = mp.days[todayIdx], eaten = (st.eaten && st.eaten[todayKey]) || {}, n = 0;
    day.forEach(function (x, i) { if (eaten[i]) n++; });
    var next = null; day.forEach(function (x, i) { if (!eaten[i] && !next) next = x; });
    return h('button', { class: 'card sv-row', onclick: function () { F.go('nutrition'); } },
      h('span', { class: 'sv-row-ic' }, F.icon('food', 22)),
      h('span', { class: 'grow stack tight' }, h('strong', null, n + ' of ' + day.length + ' planned meals eaten'),
        h('span', { class: 'muted small' }, next ? 'Next: ' + F.cap(next.slotType) + ', ' + F.MEAL[next.mealId].name : 'All of today’s meals are ticked off.')),
      F.icon('next', 18));
  }

  F.views.home = function () {
    if (F.fixPlanEquipment) F.fixPlanEquipment();
    var st = F.store.get(), p = st.profile;
    var root = h('div', { class: 'stack lg sv-home' });
    var todayIdx = F.todayIdx(), todayKey = F.dateKey();

    /* header */
    var xi = F.xpInfo();
    root.appendChild(h('header', { class: 'sv-hello' },
      h('div', { class: 'grow' }, h('p', { class: 'sv-date' }, dateLine()), h('h1', null, greeting() + ', ' + (p.name || 'athlete')),
        h('p', { class: 'muted' }, MESSAGES[dayOfYear() % MESSAGES.length])),
      h('div', { class: 'row gap center' },
        h('button', { class: 'lvl-chip', 'aria-label': 'Level ' + xi.level + ', ' + xi.xp + ' XP. Open achievements', onclick: function () { F.go('achievements'); } }, h('span', null, 'LVL'), h('strong', null, String(xi.level))),
        h('button', { class: 'avatar big-av', 'aria-label': 'Open your profile', onclick: function () { F.go('profile'); } }, (p.name || '?').charAt(0).toUpperCase()))));

    /* unfinished things come first: they are the most useful next action */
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

    root.appendChild(nextCard(st, todayIdx, todayKey));
    var sc = F.startCard && F.startCard(); if (sc) root.appendChild(sc);
    root.appendChild(weekCard(st, todayIdx));

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Today')));
    if (F.todayRings) root.appendChild(F.todayRings());
    root.appendChild(fuelCard(st, todayIdx, todayKey));
    root.appendChild(F.waterCard());

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'For you')));
    root.appendChild(chCard());
    if (F.sleepHomeCard) root.appendChild(F.sleepHomeCard());
    if (F.weekHomeCard) root.appendChild(F.weekHomeCard());
    root.appendChild(F.questCard());

    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, 'Quick access')));
    function qa(icon, label, fn) { return h('button', { class: 'qa', onclick: fn }, F.icon(icon, 22), h('span', null, label)); }
    root.appendChild(h('div', { class: 'qa-grid sv-tools' },
      qa('list', 'Training plan', function () { F.go('workouts'); }),
      qa('play', 'Quick workout', function () { F.go('quick'); }),
      qa('flame', 'Challenges', function () { F.go('challenges'); }),
      qa('reset', 'Warm-up & stretch', function () { F.go('stretch'); }),
      qa('search', 'Exercise library', function () { F.go('library'); }),
      qa('tool', 'Gym tools', function () { F.go('tools'); }),
      qa('food', "Today's meals", function () { F.go('nutrition'); }),
      qa('moon', 'Sleep & recovery', function () { F.go('sleep'); }),
      qa('ruler', 'Measurements', function () { F.go('progress', { focus: 'measure' }); }),
      qa('target', 'Weekly review', function () { F.go('week'); }),
      qa('clock', 'Workout history', function () { F.go('history'); }),
      qa('trophy', 'Achievements', function () { F.go('achievements'); }),
      qa('chat', 'Ask the coach', function () { F.go('coach'); }),
      qa('star', 'How STRIVON works', function () { F.go('intro', { after: 'back' }); })));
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
