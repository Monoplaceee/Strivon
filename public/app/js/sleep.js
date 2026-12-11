/* Recharge: sleep and recovery. Builds tonight's step-by-step plan backwards from the wake time, logs sleep,
   scores recovery, runs breathing and body-scan routines and a 7-night reset. Data lives in settings.sleep. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  /* ---------- time helpers ---------- */
  function tm(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) % 1440 : null; }
  function fm(n) { n = ((Math.round(n) % 1440) + 1440) % 1440; return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + (n % 60)).slice(-2); }
  function dur(n) { n = Math.max(0, Math.round(n)); var a = Math.floor(n / 60), b = n % 60; return a ? a + ' h' + (b ? ' ' + b + ' min' : '') : b + ' min'; }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function sleepDay() { return F.dateKey(new Date(Date.now() - 12 * 3600000)); }
  function needFor(p) { var a = p && p.age; return a && a < 18 ? 9 : a && a >= 65 ? 7.5 : 8; }

  /* ---------- stored settings ---------- */
  function cfg() { var s = (F.store.get().settings || {}).sleep; return s && s.set ? s : null; }
  function save(fn) {
    F.commit(function (s) {
      s.settings = s.settings || {};
      var c = s.settings.sleep || (s.settings.sleep = { wake: '07:00', need: 8, log: {}, ev: {}, mo: {}, reset: null, set: false });
      c.log = c.log || {}; c.ev = c.ev || {}; c.mo = c.mo || {};
      fn(c);
      var keys = Object.keys(c.log).sort(); while (keys.length > 60) delete c.log[keys.shift()];
      var ek = Object.keys(c.ev).sort(); while (ek.length > 21) delete c.ev[ek.shift()];
      var mk = Object.keys(c.mo).sort(); while (mk.length > 21) delete c.mo[mk.shift()];
    });
  }

  /* ---------- the plan ---------- */
  var GOAL_NOTE = {
    muscle: ['Muscle is built while you rest', 'Training is the signal. Recovery, including sleep, is when your body does the repair. Short sleep makes hard sessions feel harder and can slow progress.'],
    strength: ['Strength likes sleep', 'Heavy training is demanding on your nervous system. Regular, long sleep helps you feel strong and focused under the bar.'],
    fatloss: ['Sleep and appetite are linked', 'Short sleep is linked with stronger hunger and cravings, which makes a calorie plan harder. Good sleep makes sticking to your plan easier.'],
    endurance: ['Stamina is built in recovery', 'Your heart and muscles adapt between sessions. Enough sleep helps you handle more volume without feeling flat.'],
    athletic: ['Recovery is part of training', 'Speed, power and coordination drop when you are tired. Treat sleep as part of the program.'],
    fitness: ['Better sleep, better days', 'Consistent sleep supports energy, mood and motivation, which is what keeps you training.'],
    maintain: ['Keep what you have', 'Regular sleep helps you keep your routine, your appetite and your mood steady.'],
    habit: ['Sleep builds the habit', 'When you are rested, showing up is easier. A steady sleep schedule makes a steady training schedule.']
  };

  F.sleepPlan = function (p, c) {
    var W = tm(c.wake), L = ((W - Math.round(c.need * 60) - 15) % 1440 + 1440) % 1440;
    var goal = p.primaryGoal, todays = F.plannedWorkoutFor ? F.plannedWorkoutFor(F.todayIdx()) : null;
    var items = [
      { id: 'caf', off: -480, title: 'Last caffeine', how: ['Have your final coffee, tea, energy drink or pre-workout now.', 'After this, switch to water, herbal tea or decaf.', 'Caffeine can stay in your body for many hours.'] },
      { id: 'train', off: -240, title: 'Finish hard training', how: todays ? ['Today you have ' + todays.name + '. Finishing by ' + fm(L - 240) + ' gives your body time to settle.', 'If you train later, keep it lighter and cool down well.', 'Do 5 minutes of easy stretching afterwards.'] : ['No session planned today.', 'A walk or easy mobility is fine at any time.', 'Hard training this late can make it harder to fall asleep.'], btn: todays ? ['Open workout', function () { F.go('workout', { id: todays.id }); }] : null },
      { id: 'meal', off: -180, title: 'Finish your last big meal', how: goal === 'muscle' || goal === 'strength' ? ['Finish your last full meal now so digestion is mostly done.', 'A small protein snack later (yogurt, milk, cottage cheese) is fine.', 'Keep alcohol low. It makes sleep lighter.'] : goal === 'fatloss' ? ['Finish eating for the evening now.', 'If you get hungry later, have water or a herbal tea first.', 'Keep alcohol low. It fragments sleep.'] : ['Finish your last big meal now.', 'A light snack later is fine if you need it.', 'Keep alcohol low. It makes sleep lighter.'] },
      { id: 'water', off: -90, title: 'Taper your fluids', how: ['Finish your last big glass of water.', 'Small sips are fine after this.', 'This helps you avoid waking up in the night.'] },
      { id: 'dim', off: -60, title: 'Dim the lights, screens down', how: ['Switch to lamps or warm, low light.', 'Put your phone on night mode and stop scrolling work or news.', 'Charge the phone away from your bed.'] },
      { id: 'wind', off: -40, title: 'Wind down for 10 minutes', how: ['Do 5 minutes of gentle stretching.', 'Then 3 minutes of slow breathing.', 'Keep it calm. No intense chats or tasks.'], btns: [['Breathing', function () { F.go('breathe', { mode: '478' }); }], ['Bedtime stretch', function () { F.go('stretchrun', { id: 'cooldown' }); }]] },
      { id: 'prep', off: -20, title: 'Prepare tomorrow', how: ['Write tomorrow\'s top 3 things so your mind can switch off.', 'Lay out clothes and your gym bag.', 'Make the room cool, dark and quiet.'] },
      { id: 'bed', off: 0, title: 'Lights out', how: ['Get into bed and put the phone out of reach.', 'If you are awake after about 20 minutes, get up, keep the light low and read something calm until sleepy.', 'Do not check the time.'] }
    ];
    items.forEach(function (x) { x.t = fm(L + x.off); });
    var morning = [
      { id: 'm1', off: 0, title: 'Wake up at ' + c.wake, how: ['Get up at the same time every day, even weekends.', 'Do not snooze. A steady wake time sets your body clock.'] },
      { id: 'm2', off: 5, title: 'Water and light', how: ['Drink a glass of water.', 'Get bright light on your face within 30 minutes. Go outside if you can, even for 5 to 10 minutes.'] },
      { id: 'm3', off: 30, title: 'Move for 5 minutes', how: ['Do a short warm-up or easy stretch to wake the body up.'], btn: ['Start warm-up', function () { F.go('stretchrun', { id: 'morning' }); }] },
      { id: 'm4', off: 90, title: 'Coffee window opens', how: ['If you like caffeine, having it 60 to 90 minutes after waking is a good fit.', 'Remember your last-caffeine time tonight: ' + fm(L - 480) + '.'] }
    ];
    morning.forEach(function (x) { x.t = fm(W + x.off); });
    return { L: L, W: W, items: items, morning: morning };
  };

  /* minutes until the next lights-out; null when the person should already be asleep */
  function untilBed(L, W, need) {
    var d = (nowMin() - L + 1440) % 1440, wakeOff = Math.round(need * 60) + 15;
    if (d < wakeOff) return { asleep: true, left: wakeOff - d };
    return { asleep: false, left: 1440 - d };
  }

  /* ---------- log and stats ---------- */
  function hoursOf(bed, wake) { var b = tm(bed), w = tm(wake); if (b == null || w == null) return null; return ((w - b + 1440) % 1440) / 60; }
  function recent(c, n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var k = F.dateKey(d); out.push({ key: k, day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()], e: c.log[k] || null }); }
    return out;
  }
  function stats(c) {
    var r = recent(c, 7), logged = r.filter(function (x) { return x.e; });
    if (!logged.length) return null;
    var avg = logged.reduce(function (a, x) { return a + x.e.hrs; }, 0) / logged.length;
    var debt = logged.reduce(function (a, x) { return a + Math.max(0, c.need - x.e.hrs); }, 0);
    var beds = logged.map(function (x) { var b = tm(x.e.bed); return b < 720 ? b + 1440 : b; });
    var mean = beds.reduce(function (a, b) { return a + b; }, 0) / beds.length;
    var sd = Math.sqrt(beds.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / beds.length);
    var hit = logged.filter(function (x) { return x.e.hrs >= c.need - 0.25; }).length;
    return { n: logged.length, avg: avg, debt: debt, sd: sd, hit: hit };
  }
  F.recovery = function (c) {
    var y = c.log[F.dateKey()];
    if (!y) return null;
    var sleepPts = 50 * Math.min(1, y.hrs / c.need), q = y.q ? y.q * 4 : 12;
    var load = F.sessionsSince ? F.sessionsSince(Date.now() - 36 * 3600000).length : 0;
    var score = Math.round(Math.max(0, Math.min(100, sleepPts + q + (30 - Math.min(30, load * 10)))));
    var tier = score >= 75 ? 0 : score >= 50 ? 1 : score >= 30 ? 2 : 3;
    return { score: score, tier: tier, hrs: y.hrs, load: load };
  };
  var TIERS = [
    ['Ready to push', 'You slept well. Go for your planned session and try to beat your last numbers.'],
    ['Train as planned', 'A decent recovery. Do your session, warm up well and stop sets before form slips.'],
    ['Go lighter today', 'Cut a few sets or pick a 20-minute quick workout. Keep the effort moderate.'],
    ['Recovery day', 'Your body is asking for rest. Stretch, walk, eat well, and aim for an early night.']
  ];

  /* ---------- hub ---------- */
  function stars(n) {
    var out = [], seed = 7;
    for (var i = 0; i < n; i++) { seed = (seed * 9301 + 49297) % 233280; var x = seed / 233280; seed = (seed * 9301 + 49297) % 233280; var y = seed / 233280; out.push(h('i', { style: 'left:' + Math.round(x * 100) + '%;top:' + Math.round(y * 100) + '%;animation-delay:' + ((i % 7) * 0.45).toFixed(2) + 's;' + (i % 5 === 0 ? 'width:3px;height:3px' : '') })); }
    return h('div', { class: 'sl-stars', 'aria-hidden': 'true' }, out);
  }
  function moon() {
    return h('div', { class: 'sl-moon', 'aria-hidden': 'true', html: '<svg viewBox="0 0 80 80" width="76" height="76"><defs><radialGradient id="mg" cx="35%" cy="35%"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#f2c96b"/></radialGradient></defs><path d="M56 12a30 30 0 1 0 12 46A24 24 0 0 1 56 12z" fill="url(#mg)"/></svg>' });
  }

  F.views.sleep = function () {
    var p = F.store.get().profile, root = h('div', { class: 'stack lg sl' }), body = h('div', { class: 'stack lg' });
    var timer = null;
    root._cleanup = function () { if (timer) clearInterval(timer); };
    root.appendChild(h('div', { class: 'sl-hero' }, stars(26), moon(), h('div', { class: 'sl-hero-t' }, h('p', { class: 'eyebrow' }, 'Recharge'), h('h1', null, 'Sleep and recovery'), h('p', null, 'Results are built while you rest.'))));
    root.appendChild(body);

    function setup(editing) {
      var c = cfg() || { wake: '07:00', need: needFor(p) };
      var wake = h('input', { type: 'time', value: c.wake, 'aria-label': 'Wake-up time' });
      var need = h('select', { 'aria-label': 'Hours of sleep you aim for' }, [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(function (v) { return h('option', { value: String(v), selected: v === c.need }, v + ' hours'); }));
      var box = h('div', { class: 'card stack' },
        h('h2', null, editing ? 'Your sleep settings' : 'Let\'s build your sleep plan'),
        h('p', { class: 'muted' }, editing ? 'Change these any time. Your plan updates right away.' : 'Tell us when you wake up. We work backwards to build your evening, step by step.'),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'I usually wake up at'), wake),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'I aim to sleep'), need, h('span', { class: 'muted small' }, 'Most adults do well with 7 to 9 hours. We suggest ' + needFor(p) + ' for your age.')),
        h('button', { class: 'btn primary', onclick: function () {
          if (tm(wake.value) == null) { F.toast('Choose your wake-up time.'); return; }
          var nv = parseFloat(need.value);
          save(function (x) { x.wake = wake.value; x.need = nv; x.set = true; });
          if (editing) { var closeFn = box._close; if (closeFn) closeFn(); }
          paint();
        } }, editing ? 'Save' : 'Build my plan'));
      return box;
    }

    function paint() {
      body.textContent = ''; if (timer) { clearInterval(timer); timer = null; }
      var c = cfg();
      if (!c) { body.appendChild(setup(false)); body.appendChild(h('div', { class: 'hint' }, 'General wellbeing guidance, not medical advice. If you often struggle to sleep or feel very tired in the day, talk to a doctor.')); return; }
      var plan = F.sleepPlan(p, c), ub = untilBed(plan.L, plan.W, c.need);

      /* tonight card */
      var big = h('div', { class: 'sl-big' }), sub = h('p', { class: 'muted' });
      function tick() {
        var u = untilBed(plan.L, plan.W, c.need);
        big.textContent = fm(plan.L);
        sub.textContent = u.asleep ? 'Lights-out time has passed. Sleep well, wake at ' + c.wake + '.' : 'Lights out in ' + dur(u.left) + '. Sleep goal ' + c.need + ' h, wake ' + c.wake + '.';
      }
      tick(); timer = setInterval(function () { if (!root.isConnected) { clearInterval(timer); return; } tick(); }, 30000);
      body.appendChild(h('div', { class: 'card sl-tonight' }, h('p', { class: 'eyebrow' }, 'Tonight'), h('p', { class: 'muted' }, 'Be in bed with the lights out by'), big, sub,
        h('button', { class: 'btn small ghost', onclick: function () { var s = setup(true); s._close = F.sheet('Sleep settings', s); } }, F.icon('gear', 16), 'Change wake time or goal')));

      /* recovery */
      var rec = F.recovery(c), stt = stats(c);
      var rcard = h('div', { class: 'card stack' }, h('p', { class: 'eyebrow' }, 'Recovery today'));
      if (rec) {
        rcard.appendChild(h('div', { class: 'row gap center' }, F.ring(rec.score / 100, String(rec.score), 'recovery'),
          h('div', { class: 'stack tight' }, h('h3', null, TIERS[rec.tier][0]), h('p', { class: 'muted' }, TIERS[rec.tier][1]), h('p', { class: 'muted small' }, 'Based on ' + rec.hrs.toFixed(1) + ' h sleep, how you felt, and sessions in the last 36 hours.'))));
        rcard.appendChild(h('div', { class: 'row gap wrap' },
          rec.tier >= 2 ? h('button', { class: 'btn small', onclick: function () { F.go('quick'); } }, 'Quick workout') : null,
          rec.tier >= 2 ? h('button', { class: 'btn small', onclick: function () { F.go('stretchrun', { id: 'cooldown' }); } }, 'Easy stretch') : null,
          rec.tier < 2 ? h('button', { class: 'btn small primary', onclick: function () { F.go('workouts'); } }, 'See my plan') : null));
      } else {
        rcard.appendChild(h('p', { class: 'muted' }, 'Log how you slept last night to get a recovery score and a training suggestion.'));
        rcard.appendChild(h('div', null, h('button', { class: 'btn primary', onclick: openLog }, F.icon('moon', 18), 'Log last night')));
      }
      body.appendChild(rcard);

      /* tonight's steps */
      var ek = sleepDay(), done = c.ev[ek] || {};
      var doneN = plan.items.filter(function (x) { return done[x.id]; }).length;
      var steps = h('div', { class: 'sl-line' });
      var nextShown = false;
      plan.items.forEach(function (it, i) {
        var passed = ub.asleep || ub.left <= -it.off, isDone = !!done[it.id];
        var isNext = !isDone && !passed || false;
        var cls = 'sl-step' + (isDone ? ' done' : '') + (passed && !isDone ? ' late' : '') + (!nextShown && !passed && !isDone ? ' next' : '');
        if (!nextShown && !passed && !isDone) nextShown = true;
        var detail = h('div', { class: 'sl-how' }, h('ol', null, it.how.map(function (t) { return h('li', null, t); })),
          (it.btns || (it.btn ? [it.btn] : [])).length ? h('div', { class: 'row gap wrap' }, (it.btns || [it.btn]).map(function (b) { return h('button', { class: 'btn small', onclick: b[1] }, b[0]); })) : null);
        var chk = h('button', { class: 'sl-chk', 'aria-label': (isDone ? 'Undo ' : 'Mark done: ') + it.title, 'aria-pressed': isDone ? 'true' : 'false', onclick: function (e) { e.stopPropagation(); save(function (x) { x.ev[ek] = x.ev[ek] || {}; if (x.ev[ek][it.id]) delete x.ev[ek][it.id]; else x.ev[ek][it.id] = 1; }); paint(); } }, isDone ? F.icon('check', 16) : null);
        var head = h('button', { class: 'sl-head', 'aria-expanded': 'false', onclick: function () { var o = el.classList.toggle('open'); head.setAttribute('aria-expanded', o ? 'true' : 'false'); } },
          h('span', { class: 'sl-time' }, it.t), h('span', { class: 'sl-title grow' }, it.title), F.icon('next', 14));
        var el = h('div', { class: cls, style: 'animation-delay:' + (i * 0.07) + 's' }, chk, h('div', { class: 'sl-body' }, head, detail));
        steps.appendChild(el);
      });
      body.appendChild(h('div', { class: 'card stack' }, h('div', { class: 'row between' }, h('h2', null, 'Tonight\'s steps'), h('span', { class: 'pill' + (doneN === plan.items.length ? ' good' : '') }, doneN + ' of ' + plan.items.length)),
        h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(doneN / plan.items.length * 100) + '%' })), h('p', { class: 'muted small' }, 'Tap a step to see exactly what to do. Tick it when done.'), steps));

      /* wind-down tools */
      function tool(icon, title, sub2, fn) { return h('button', { class: 'sl-tool', onclick: fn }, h('span', { class: 'sl-tool-ic' }, F.icon(icon, 22)), h('b', null, title), h('span', { class: 'muted small' }, sub2)); }
      body.appendChild(h('div', { class: 'stack' }, h('div', { class: 'sec-head' }, h('h2', null, 'Wind-down tools')),
        h('div', { class: 'sl-tools' },
          tool('drop', '4-7-8 breathing', '3 min, slows the heart', function () { F.go('breathe', { mode: '478' }); }),
          tool('reset', 'Box breathing', '3 min, steady and calm', function () { F.go('breathe', { mode: 'box' }); }),
          tool('user', 'Body scan', '4 min, relax head to toe', function () { F.go('breathe', { mode: 'scan' }); }),
          tool('flame', 'Bedtime stretch', 'Gentle full-body', function () { F.go('stretchrun', { id: 'cooldown' }); }))));

      /* morning */
      var mk = 'm_' + F.dateKey(), md = c.mo[mk] || {};
      var mlist = h('div', { class: 'sl-line' });
      plan.morning.forEach(function (it, i) {
        var isDone = !!md[it.id];
        var chk = h('button', { class: 'sl-chk', 'aria-label': (isDone ? 'Undo ' : 'Mark done: ') + it.title, 'aria-pressed': isDone ? 'true' : 'false', onclick: function (e) { e.stopPropagation(); save(function (x) { x.mo[mk] = x.mo[mk] || {}; if (x.mo[mk][it.id]) delete x.mo[mk][it.id]; else x.mo[mk][it.id] = 1; }); paint(); } }, isDone ? F.icon('check', 16) : null);
        var head = h('button', { class: 'sl-head', 'aria-expanded': 'false', onclick: function () { var o = el.classList.toggle('open'); head.setAttribute('aria-expanded', o ? 'true' : 'false'); } }, h('span', { class: 'sl-time' }, it.t), h('span', { class: 'sl-title grow' }, it.title), F.icon('next', 14));
        var el = h('div', { class: 'sl-step' + (isDone ? ' done' : ''), style: 'animation-delay:' + (i * 0.07) + 's' }, chk, h('div', { class: 'sl-body' }, head,
          h('div', { class: 'sl-how' }, h('ol', null, it.how.map(function (t) { return h('li', null, t); })), it.btn ? h('div', { class: 'row gap' }, h('button', { class: 'btn small', onclick: it.btn[1] }, it.btn[0])) : null)));
        mlist.appendChild(el);
      });
      body.appendChild(h('div', { class: 'card stack' }, h('h2', null, 'Tomorrow morning'), h('p', { class: 'muted small' }, 'A good morning makes a good night. These set your body clock.'), mlist));

      /* sleep log + trends */
      var lcard = h('div', { class: 'card stack' }, h('div', { class: 'row between wrap gap' }, h('h2', null, 'Your sleep'), h('button', { class: 'btn small primary', onclick: openLog }, F.icon('plus', 16), 'Log a night')));
      var r7 = recent(c, 7);
      if (stt) {
        lcard.appendChild(F.barChart(r7.map(function (x) { return { label: x.day, value: x.e ? Math.round(x.e.hrs * 10) / 10 : 0, highlight: x.e && x.e.hrs >= c.need - 0.25 }; }), { target: c.need, label: 'Hours slept in the last 7 days' }));
        lcard.appendChild(h('div', { class: 'tiles' }, F.tile(stt.avg.toFixed(1), 'Avg hours'), F.tile(stt.hit + '/' + stt.n, 'Nights on goal'), F.tile(stt.debt.toFixed(1), 'Sleep debt (h)'), F.tile(Math.round(stt.sd) + '', 'Bedtime drift (min)')));
        var tip = stt.debt >= 4 ? 'You are carrying about ' + stt.debt.toFixed(0) + ' hours of sleep debt this week. Go to bed 30 minutes earlier for the next few nights.' : stt.sd > 60 ? 'Your bedtime moves around a lot. A steady bedtime helps you fall asleep faster.' : stt.avg >= c.need - 0.25 ? 'You are meeting your sleep goal. Keep the routine going.' : 'Aim to move your bedtime a little earlier. Even 15 minutes helps.';
        lcard.appendChild(h('div', { class: 'notice' }, tip));
      } else lcard.appendChild(h('p', { class: 'muted' }, 'Log a few nights and you will see your hours, sleep debt and bedtime steadiness here.'));
      body.appendChild(lcard);

      /* 7-night reset */
      body.appendChild(resetCard(c, plan));

      /* why it matters */
      var gn = GOAL_NOTE[p.primaryGoal] || GOAL_NOTE.fitness;
      body.appendChild(h('div', { class: 'card stack sl-why' }, h('p', { class: 'eyebrow' }, 'For your goal' + (p.primaryGoal ? ': ' + F.goalLabel(p.primaryGoal) : '')), h('h3', null, gn[0]), h('p', { class: 'muted' }, gn[1]),
        h('ul', { class: 'ch-why' }, h('li', null, 'Keep the same wake time every day.'), h('li', null, 'Get light in the morning, dim light at night.'), h('li', null, 'Keep the room cool, dark and quiet.'), h('li', null, 'Caffeine early, big meals and hard training not too close to bed.'))));
      body.appendChild(h('div', { class: 'hint' }, 'General wellbeing guidance, not medical advice. If you often struggle to sleep, snore loudly, or feel very tired in the day, talk to a doctor.'));
    }

    function openLog() {
      var c = cfg(), plan = F.sleepPlan(p, c), ex = c.log[F.dateKey()] || {};
      var bed = h('input', { type: 'time', value: ex.bed || fm(plan.L), 'aria-label': 'Went to bed at' });
      var wake = h('input', { type: 'time', value: ex.wake || c.wake, 'aria-label': 'Woke up at' });
      var q = ex.q || 0;
      var qrow = h('div', { class: 'sl-q' });
      var labels = ['Awful', 'Poor', 'OK', 'Good', 'Great'];
      function qpaint() { qrow.textContent = ''; labels.forEach(function (l, i) { qrow.appendChild(h('button', { type: 'button', class: 'chip' + (q === i + 1 ? ' on' : ''), 'aria-pressed': q === i + 1 ? 'true' : 'false', onclick: function () { q = i + 1; qpaint(); } }, l)); }); }
      qpaint();
      var close = F.sheet('Log last night', h('div', { class: 'stack' },
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'I went to bed at'), bed),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'I woke up at'), wake),
        h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'How rested do you feel?'), qrow),
        h('button', { class: 'btn primary', onclick: function () {
          var hrs = hoursOf(bed.value, wake.value);
          if (hrs == null) { F.toast('Enter both times.'); return; }
          if (hrs < 1.5 || hrs > 16) { F.toast('That is ' + hrs.toFixed(1) + ' hours. Check the times.'); return; }
          save(function (x) { x.log[F.dateKey()] = { bed: bed.value, wake: wake.value, hrs: Math.round(hrs * 100) / 100, q: q }; });
          close(); F.toast('Logged ' + hrs.toFixed(1) + ' hours.'); paint();
        } }, 'Save')));
    }
    paint();
    return root;
  };

  /* ---------- 7-night reset ---------- */
  var RESET = [
    ['Fixed wake time', 'Set your alarm for your wake time and get up when it rings. Do the same tomorrow.'],
    ['Caffeine cutoff', 'No caffeine after your cutoff time today. Write down the time you stopped.'],
    ['Screens down', 'Phone away and lights low for the last hour before bed.'],
    ['Cool, dark, quiet', 'Cool the room, block light and noise. Cover or turn away any glowing devices.'],
    ['Wind-down ritual', 'Do 5 minutes of stretching and 3 minutes of slow breathing before bed.'],
    ['Morning light', 'Get 10 minutes of outdoor light within 30 minutes of waking.'],
    ['Put it all together', 'Do the full routine tonight: cutoff, screens down, wind-down, lights out on time.']
  ];
  function resetCard(c, plan) {
    var r = c.reset, card = h('div', { class: 'card stack sl-reset' });
    card.appendChild(h('div', { class: 'row between wrap gap' }, h('div', null, h('p', { class: 'eyebrow' }, '7-night program'), h('h2', null, 'The Sleep Reset')), r ? h('span', { class: 'pill' }, Object.keys(r.done || {}).length + ' of 7') : null));
    if (!r) {
      card.appendChild(h('p', { class: 'muted' }, 'One small habit each night, building on the last. After a week you will have a routine that keeps your sleep steady.'));
      card.appendChild(h('div', null, h('button', { class: 'btn primary', onclick: function () { save(function (x) { x.reset = { startedAt: F.dateKey(), done: {} }; }); F.go('sleep'); } }, F.icon('play', 18), 'Start tonight')));
      return card;
    }
    var n = Object.keys(r.done).length, today = F.dateKey(), todayDone = Object.keys(r.done).some(function (k) { return r.done[k] === today; });
    var fin = n >= 7;
    var path = h('div', { class: 'sl-path' }, RESET.map(function (x, i) {
      var d = i < n; return h('div', { class: 'sl-node' + (d ? ' done' : i === n && !fin ? ' cur' : ''), title: x[0] }, d ? F.icon('check', 16) : String(i + 1));
    }));
    card.appendChild(path);
    if (fin) {
      card.appendChild(h('h3', null, 'Reset complete'));
      card.appendChild(h('p', { class: 'muted' }, 'You did all 7 nights. Keep the routine going and check your sleep log for the trend.'));
      card.appendChild(h('button', { class: 'btn', onclick: function () { F.confirmSheet('Restart the reset?', 'Your 7-night progress goes back to the start.', 'Restart', function () { save(function (x) { x.reset = { startedAt: F.dateKey(), done: {} }; }); F.go('sleep'); }); } }, 'Restart'));
    } else {
      var it = RESET[n];
      card.appendChild(h('p', { class: 'eyebrow' }, 'Night ' + (n + 1) + ' of 7'));
      card.appendChild(h('h3', null, it[0]));
      card.appendChild(h('p', { class: 'muted' }, it[1] + (n === 1 ? ' Your cutoff tonight: ' + fm(plan.L - 480) + '.' : '') + (n === 0 ? ' Your wake time: ' + c.wake + '.' : '')));
      if (todayDone) card.appendChild(h('div', { class: 'notice' }, 'Tonight\'s step is done. Come back tomorrow for the next.'));
      else card.appendChild(h('button', { class: 'btn primary', onclick: function () { save(function (x) { x.reset.done[n + 1] = F.dateKey(); }); F.toast('Night ' + (n + 1) + ' done.'); if (n + 1 >= 7 && F.confetti) F.confetti(document.getElementById('view')); F.go('sleep'); } }, F.icon('check', 18), 'I did it'));
    }
    return card;
  }

  /* ---------- breathing and body scan ---------- */
  var MODES = {
    '478': { name: '4-7-8 breathing', cue: 'In through the nose, out slowly through the mouth.', ph: [['Breathe in', 4, 1], ['Hold', 7, 1], ['Breathe out', 8, 0.45]] },
    box: { name: 'Box breathing', cue: 'Equal counts, smooth and steady.', ph: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.45], ['Hold', 4, 0.45]] },
    scan: { name: 'Body scan', cue: 'Breathe slowly. Let each part get heavy and relaxed.', ph: null }
  };
  var SCAN = ['Feet and toes', 'Calves and shins', 'Thighs and hips', 'Lower back and belly', 'Chest and ribs', 'Hands and arms', 'Shoulders and neck', 'Face and jaw'];

  F.views.breathe = function (params) {
    var mode = MODES[params && params.mode] ? params.mode : '478', M = MODES[mode];
    var mins = (params && params.mins) || (mode === 'scan' ? 4 : 3);
    var total = mins * 60, elapsed = 0, pi = 0, left = 0, timer = null, paused = false, finished = false;
    var root = h('div', { class: 'stack lg stretch-run sl-breathe' }), body = h('div', { class: 'stack' });
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    root._cleanup = stop;
    root.appendChild(F.pageHead(M.name, mins + ' minutes', function () { stop(); F.go('sleep'); }));
    root.appendChild(body);
    var orb = h('div', { class: 'sl-orb' }, h('span', { class: 'sl-orb-t' })), label = h('h2'), count = h('div', { class: 'st-clock' }), cue = h('p', { class: 'muted' }), bar = h('i');
    var pb = h('button', { class: 'btn' }, F.icon('pause', 16), 'Pause');
    pb.onclick = function () { paused = !paused; pb.textContent = ''; pb.appendChild(F.icon(paused ? 'play' : 'pause', 16)); pb.appendChild(document.createTextNode(paused ? 'Resume' : 'Pause')); };
    body.appendChild(h('div', { class: 'card stack center-t' }, h('div', { class: 'bar' }, bar), orb, label, count, cue));
    body.appendChild(h('div', { class: 'row gap center-t' }, pb, h('button', { class: 'btn ghost', onclick: function () { stop(); F.go('sleep'); } }, 'End')));
    function phase() {
      if (mode === 'scan') { var idx = Math.min(SCAN.length - 1, Math.floor(elapsed / (total / SCAN.length))); label.textContent = SCAN[idx]; cue.textContent = 'Notice it. Let it soften. Breathe out slowly.'; orb.style.transitionDuration = '4s'; orb.style.transform = 'scale(' + (elapsed % 8 < 4 ? 1 : 0.6) + ')'; count.textContent = ''; return; }
      var ph = M.ph[pi % M.ph.length]; left = ph[1]; label.textContent = ph[0]; cue.textContent = M.cue; orb.style.transitionDuration = ph[1] + 's'; orb.style.transform = 'scale(' + ph[2] + ')'; count.textContent = String(left);
    }
    function finish() {
      finished = true; stop(); body.textContent = '';
      body.appendChild(h('div', { class: 'card stack center-t' }, h('div', { class: 'in-mark sl-done-mark' }, F.icon('moon', 40)), h('h2', null, 'Nicely done'), h('p', { class: 'muted' }, 'Now put the phone down, lights out, and let sleep come.'),
        h('button', { class: 'btn primary', onclick: function () { F.go('sleep'); } }, 'Back to Recharge')));
      if (F.beep) F.beep();
    }
    var secInPhase = 0;
    phase();
    timer = setInterval(function () {
      if (!root.isConnected) { stop(); return; }
      if (paused || finished) return;
      elapsed++; bar.style.width = Math.min(100, Math.round(elapsed / total * 100)) + '%';
      if (elapsed >= total) { finish(); return; }
      if (mode === 'scan') { if (elapsed % 4 === 0 || elapsed % (total / SCAN.length) < 1) phase(); return; }
      left--; if (left <= 0) { pi++; phase(); } else count.textContent = String(left);
    }, 1000);
    return root;
  };

  /* small card for the home screen */
  F.sleepHomeCard = function () {
    var c = cfg(), p = F.store.get().profile;
    var card = h('button', { class: 'card ch-card home-sl', onclick: function () { F.go('sleep'); } });
    var ic = h('div', { class: 'ch-cover sm sl-mini' }, F.icon('moon', 34));
    if (!c) { card.appendChild(ic); card.appendChild(h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'New'), h('h3', null, 'Plan your sleep'), h('p', { class: 'muted small' }, 'Good sleep is where results happen.'))); card.appendChild(h('span', { class: 'stretch-go' }, F.icon('next', 18))); return card; }
    var plan = F.sleepPlan(p, c), u = untilBed(plan.L, plan.W, c.need), rec = F.recovery(c);
    card.appendChild(ic);
    card.appendChild(h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'Recharge'), h('h3', null, u.asleep ? 'Sleep well' : 'Lights out at ' + fm(plan.L)), h('p', { class: 'muted small' }, (u.asleep ? 'Wake at ' + c.wake : 'In ' + dur(u.left)) + (rec ? ' · recovery ' + rec.score : ' · log last night'))));
    card.appendChild(h('span', { class: 'stretch-go' }, F.icon('next', 18)));
    return card;
  };
})();
