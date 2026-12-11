/* Day Planner: turns your answers into a time-blocked plan for the whole day (wake, light, meals with targets,
   water, work breaks, your workout, wind-down, sleep). Blocks can be ticked off, the current one glows, and a
   daily score builds a streak. It uses your real program, nutrition targets and water goal. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) { var el = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }
  function toMin(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? Math.min(1439, parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null; }
  function fmt(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; var hh = Math.floor(min / 60), mm = min % 60; return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  function round5(m) { return Math.round(m / 5) * 5; }
  function idxOf(d) { return (d.getDay() + 6) % 7; }

  var DEFAULTS = { chrono: 'mid', wake: '07:00', bed: '23:00', mode: 'work', workStart: '09:00', workEnd: '17:00', workDays: [0, 1, 2, 3, 4], sleepIn: 45, commute: 0, lunchLen: 30, peak: 'morning', focus: false, workoutTime: 'auto', meals: 3, breakfast: true, prep: false, vitamins: false, light: true, meditate: false, breaks: true, study: false, read: false, journal: false, caffeine: true, wind: true, plan: true, checkin: true, density: 'balanced', custom: [], doubles: false, gap: 6, chMode: 'second', curBed: '', curWake: '', shiftStep: 30, shiftFrom: '', sleepIssues: [], ready: 45, travel: 0, cap: 0, trainAtWork: false, lastMeal: 3, coffee: true, nap: false, dip: false, free: false, useAi: true };
  function prefs() { var D = (F.store.get().settings || {}).day, P = Object.assign({}, DEFAULTS, (D && D.prefs) || {}); P.workDays = (P.workDays || DEFAULTS.workDays).slice(); P.sleepIssues = (P.sleepIssues || []).slice(); P.custom = (P.custom || []).map(function (c) { return Object.assign({}, c, { days: (c.days || []).slice() }); }); return P; }
  function hasPrefs() { var D = (F.store.get().settings || {}).day; return !!(D && D.prefs); }

  var CAT = { move: ['Move', 'cat-move'], fuel: ['Fuel', 'cat-fuel'], water: ['Water', 'cat-water'], mind: ['Mind', 'cat-mind'], sleep: ['Sleep', 'cat-sleep'], work: ['Work', 'cat-work'] };


  /* ---------- active 30 / 60 day challenges ---------- */
  function nextDayOf(c) { var d = 1; while (c.done.indexOf(d) !== -1) d++; return d; }
  F.activeChallenge = function () {
    var cs = (F.store.get().settings || {}).challenges || {}, best = null, legacy = [], today = F.dateKey();
    Object.keys(cs).forEach(function (k) {
      var c = cs[k]; if (!c || !Array.isArray(c.done)) return;
      if (c.v === 2) {
        var lv = parseInt(k.split('_')[1], 10) === 60 ? 60 : 30, pid = k.split('_')[0], prog = F.PROGRAMS && F.PROGRAMS[pid];
        if (!prog || c.done.length >= lv || !c.plan) return;
        if (!best || String(c.startedAt) > String(best.c.startedAt)) best = { key: k, pid: pid, lv: lv, c: c, prog: prog };
      } else if (c.done.length < 30 && F.CHALLENGES) {
        var def = F.CHALLENGES.filter(function (x) { return x.id === k; })[0]; if (def) legacy.push({ id: k, def: def, c: c });
      }
    });
    if (best) {
      var d = Math.min(best.lv, nextDayOf(best.c)), day = best.c.plan[d - 1] || best.c.plan[0], mins = 15;
      try { mins = Math.max(8, Math.round(F.programDayMinutes(day, best.c.adj || 0))); } catch (e) { /* default */ }
      best.d = d; best.day = day; best.mins = mins; best.doneToday = best.c.last === today; best.phase = F.challengePhase ? F.challengePhase(best.lv, d) : '';
    }
    return { main: best, legacy: legacy };
  };

  /* ---------- sleep schedule: move gently from how you sleep now to where you want to be ---------- */
  function circDiff(a, b) { return ((b - a + 720 + 1440 * 3) % 1440) - 720; }          /* shortest signed minutes from a to b */
  function daysBetween(k1, k2) { var a = new Date(k1 + 'T12:00:00'), b = new Date(k2 + 'T12:00:00'); return Math.round((b - a) / 86400000); }
  F.effSleep = function (P, date) {
    var Wt = toMin(P.wake), Bt = toMin(P.bed); if (Wt == null) Wt = 420; if (Bt == null) Bt = 1380;
    var W0 = toMin(P.curWake), B0 = toMin(P.curBed); if (W0 == null) W0 = Wt; if (B0 == null) B0 = Bt;
    var step = P.shiftStep == null ? 30 : P.shiftStep, from = P.shiftFrom || F.dateKey(date), days = Math.max(0, daysBetween(from, F.dateKey(date)));
    var shift = step >= 600 ? 1440 : days * step, dw = circDiff(W0, Wt), db = circDiff(B0, Bt);
    var W = W0 + Math.max(-shift, Math.min(shift, dw)), B = B0 + Math.max(-shift, Math.min(shift, db));
    W = ((W % 1440) + 1440) % 1440; B = ((B % 1440) + 1440) % 1440;
    var left = Math.max(Math.abs(dw), Math.abs(db)) - (step >= 600 ? 1440 : days * step);
    return { W: W, B: B, shifting: left > 0, targetW: Wt, targetB: Bt, daysLeft: left > 0 ? Math.ceil(left / Math.max(1, step)) : 0 };
  };

  /* ---------- build the plan for a date ---------- */
  F.buildDay = function (P, date) {
    var st = F.store.get(), pr = st.profile || {}, idx = idxOf(date), blocks = [], i;
    var wdays = Array.isArray(P.workDays) ? P.workDays : [0, 1, 2, 3, 4];
    var off = P.mode === 'free' || wdays.indexOf(idx) === -1;
    var es = F.effSleep(P, date), W = es.W;
    if (off && P.mode !== 'free') W += (P.sleepIn == null ? 45 : P.sleepIn);
    var B = es.B; if (B < W + 360) B += 1440;
    var ws = toMin(P.workStart) == null ? 540 : toMin(P.workStart), we = toMin(P.workEnd) == null ? 1020 : toMin(P.workEnd);
    if (we <= ws) we += 1440;                                                   /* night shift crosses midnight */
    var com = off ? 0 : (P.commute || 0), dens = P.density || 'balanced', ready = P.ready == null ? 45 : P.ready, tr = P.travel || 0;
    var school = P.mode === 'school', canWork = !!P.trainAtWork && !school;
    var tg; try { tg = F.nutritionTargets(pr); } catch (e) { tg = { kcal: 2200, protein: 110 }; }
    var goalW = 8; try { goalW = F.waterGoal(pr); } catch (e) { /* default */ }
    var wk = F.plannedWorkoutFor ? F.plannedWorkoutFor(idx) : null;
    var wkMin = wk ? Math.max(20, F.estMinutes(wk.exercises)) : 30, short = 0;
    if (wk && P.cap && wkMin > P.cap) { wkMin = P.cap; short = P.cap; }
    var AC = F.activeChallenge ? F.activeChallenge() : { main: null, legacy: [] }, chm = P.chMode || 'second', ch = chm === 'off' ? null : AC.main;
    var prog1 = wk ? { kind: 'train', id: 'workout', icon: 'dumbbell', title: wk.name, dur: wkMin, sub: wkMin + ' min' + (short ? ' (shortened)' : '') + ' · ' + wk.exercises.length + ' exercises', why: 'This is the session that drives your results. Everything else in the day supports it.', act: 'workout', x: { wk: wk.id, key: 'workout', short: short } }
      : st.program ? { kind: 'rec', id: 'workout', icon: 'reset', title: 'Active recovery', dur: 25, sub: 'Walk + stretch, 25 min', why: 'Rest days are when muscle is built. Light movement speeds recovery without adding stress.', act: 'stretch', x: { key: 'workout' } }
      : { kind: 'train', id: 'workout', icon: 'dumbbell', title: 'Move for 30 minutes', dur: 30, sub: 'Create a plan to get exact workouts', why: 'Daily movement is the base of every goal.', act: 'workouts', x: { key: 'workout' } };
    var chS = ch ? { kind: ch.day && ch.day.t === 'r' ? 'rec' : 'train', id: 'challenge', icon: 'trophy', title: ch.prog.name + ' · day ' + ch.d + ' of ' + ch.lv, dur: ch.mins, sub: (ch.day && ch.day.t === 'r' ? 'Active recovery day · ' : '') + ch.mins + ' min · ' + ch.phase, why: 'Your ' + ch.lv + '-day challenge. Showing up every day is what makes it work, and day ' + ch.d + ' is today\'s step.', act: 'challenge', x: { key: 'challenge', chdone: ch.doneToday, chinfo: { pid: ch.pid, lv: ch.lv, key: ch.key, d: ch.d } } } : null;
    var extraS = { kind: 'extra', id: 'workout2', icon: 'flame', title: 'Second session: core + cardio', dur: 20, sub: '20 min, short and different from your first', why: 'Two shorter sessions add volume without one long workout, as long as you sleep well and keep one of them easy.', act: 'quick', x: { key: 'workout2' } };
    var sess = [];
    if (chS && chm === 'replace') { sess.push(chS); if (P.doubles) sess.push(Object.assign({}, prog1, { id: 'workout2', x: Object.assign({}, prog1.x, { key: 'workout2' }) })); }
    else { sess.push(prog1); if (chS) sess.push(chS); else if (P.doubles) sess.push(extraS); }
    wkMin = sess[0].dur;
    var custom = (P.custom || []).filter(function (c) { return (c.days || []).indexOf(idx) !== -1 && toMin(c.start) != null; });
    function add(id, t, dur, cat, icon, title, sub, why, act, extra) { blocks.push(Object.assign({ id: id, t: Math.round(t), dur: dur || 0, cat: cat, icon: icon, title: title, sub: sub || '', why: why || '', act: act || null }, extra || {})); }
    var notes = [];
    function lunchAtEarly() { return 12 * 60; }
    var busyFrom = ws - com, busyTo = we + com;                                   /* school / work and travel: protected from training */
    function inBusy(a, b) { return !off && a < busyTo && b > busyFrom; }

    /* when to train: your hours are protected, early risers train before the day if there is room */
    var wt = P.workoutTime, early = W < 360, owl = W >= 540 || B >= 1500, med = P.meditate ? 12 : 0, fixedStart = 30 + med;
    var winMin = sess[0].dur + 2 * tr;                                              /* travel to and from the gym */
    var morningOk = off ? true : (W + fixedStart + winMin + ready <= busyFrom);
    if (wt === 'lunch' && !off && !canWork) { wt = 'auto'; notes.push('You cannot train during ' + (school ? 'school' : 'work') + ', so training is before or after it.'); }
    if (wt === 'auto') wt = off ? (owl ? 'evening' : 'morning') : (owl ? 'evening' : morningOk ? 'morning' : 'evening');
    if (wt === 'morning' && !off && !morningOk) { wt = 'evening'; notes.push('Mornings are too tight before ' + (school ? 'school' : 'work') + ', so training moved to after it.'); }
    var wStart;
    if (wt === 'morning') wStart = off ? W + fixedStart + 90 : W + fixedStart;
    else if (wt === 'lunch') wStart = Math.max(ws + Math.round((we - ws) / 2) - 30 - winMin, 12 * 60);
    else wStart = off ? (owl ? 19 * 60 : 17 * 60) : Math.max(busyTo + 45, early ? 15 * 60 : 17 * 60 + 30);
    if (wStart + winMin > B - 150) wStart = Math.max(W + 60, B - 150 - winMin);
    for (var pass = 0; pass < 3; pass++) custom.forEach(function (c) { var cs = toMin(c.start), ce = cs + (c.dur || 30); if (wStart < ce && wStart + winMin > cs) wStart = ce + 15; });
    if (wt !== 'lunch' && inBusy(wStart, wStart + winMin)) wStart = round5(busyTo + 45);
    if (!off && wStart + winMin > B - 120 && busyFrom - ready - winMin >= W + 30) { wStart = busyFrom - ready - winMin; notes.push('After-work training would be too close to bed, so it is before your day.'); }
    wStart = round5(wStart);
    var wEnd = wStart + tr + sess[0].dur;                                           /* end of the workout itself */
    var wDone = wEnd + tr;                                                         /* back home */

    /* morning */
    add('wake', W, 0, 'sleep', 'bolt', 'Wake up', es.shifting ? 'Moving toward ' + fmt(es.targetW) + ' (your target)' : owl ? 'Your body clock runs late, keep it steady' : early ? 'Early start, protect your sleep tonight' : 'Same time every day', 'A steady wake time sets your body clock. It is the single best habit for sleep quality.');
    add('water0', W + 5, 0, 'water', 'drop', 'Glass of water', '', 'You lose water overnight. Drinking first thing helps focus and appetite control.', 'water', { wa: 1 });
    if (P.checkin) add('checkin', W + 15, 3, 'mind', 'target', 'Daily check-in', '3 quick taps', 'Rating sleep, energy and soreness lets the app tell you how hard to push today.', 'checkin');
    if (idx === 0) add('weigh', W + 20, 2, 'mind', 'ruler', 'Weigh in', 'Mondays, before eating', 'One consistent weigh-in a week shows the real trend without the daily noise.', 'weigh');
    if (P.meditate) add('meditate', W + 20, 10, 'mind', 'moon', 'Quiet minutes', 'Breathe or meditate', 'Ten calm minutes lower stress and make the rest of the day feel easier.', 'breathe');
    if (P.light) add('light', wt === 'morning' ? wDone + 5 : W + 35, 10, 'move', 'flame', 'Daylight walk', 'Outside, phone away', 'Morning light sets your sleep clock and lifts mood and alertness.');
    if (P.coffee !== false && P.caffeine !== false) add('coffee1', W + 90, 0, 'fuel', 'clock', 'First coffee', '90 min after waking', 'Waiting about 90 minutes after waking helps avoid the afternoon crash.');

    /* workout(s) */
    var s0 = sess[0], s0t = wStart + tr;
    if (tr) add('trin', wStart, tr, 'move', 'next', 'Travel to the gym', tr + ' min', 'Travel counts as part of your session window.');
    add(s0.id, s0t, s0.dur, 'move', s0.icon, s0.title, s0.sub, notes[0] && /Mornings|train/.test(notes[0]) ? notes[0] : s0.why, s0.act, s0.x);
    if (tr) add('trout', wEnd, tr, 'move', 'next', 'Travel home', tr + ' min', 'Eat soon after training if you can.');
    if (wt === 'morning' && !off) add('ready', wDone, ready, 'mind', 'check', 'Shower and get ready', ready + ' min', 'Leaving time for a shower and breakfast means no stress and a better day.');
    if (sess[1]) {
      var s1 = sess[1], d2 = s1.dur, latest = B - 150 - d2, morn = off ? W + 150 : busyFrom - ready - d2;
      var mornOk = morn >= W + 30 && (off || morn + d2 + ready <= busyFrom), eve = off ? (owl ? 19 * 60 : 17 * 60) : Math.max(busyTo + 45, early ? 15 * 60 : 17 * 60 + 30);
      var s2 = null, gaps = [(P.gap || 6) * 60, 240, 180, 120], shortened = false;
      for (var gi = 0; gi < gaps.length && s2 === null; gi++) {
        var g = gaps[gi], after = Math.max(eve, wDone + g);
        if (after <= latest) s2 = after;
        else if (mornOk && morn + d2 + g <= wStart) s2 = morn;
        else if (wDone + g <= latest && wDone + g >= W + 45 && !inBusy(wDone + g, wDone + g + d2)) s2 = wDone + g;
        if (s2 !== null && gi > 0) shortened = true;
      }
      for (pass = 0; pass < 3 && s2 !== null; pass++) custom.forEach(function (c) { var cs = toMin(c.start), ce = cs + (c.dur || 30); if (s2 < ce && s2 + d2 > cs) s2 = ce + 15; });
      if (s2 !== null && s2 + d2 <= B - 120 && !inBusy(s2, s2 + d2)) {
        s2 = round5(s2);
        var gapH = Math.round((s2 > wStart ? s2 - wDone : wStart - (s2 + d2)) / 6) / 10;
        add(s1.id, s2, d2, 'move', s1.icon, s1.title, s1.sub + ' · ' + gapH + ' h apart', s1.why, s1.act, s1.x);
        if (shortened) notes.push('Your two sessions are closer than you asked (' + gapH + ' h) because the rest of your day is full.');
      } else notes.push('There is no room for a second session today without cutting into sleep or your ' + (school ? 'school' : 'work') + ' hours, so only one is planned.');
    }
    if (sess.length === 2 && (W + 1440 - B) < 480) notes.push('Training twice a day needs recovery. You plan under 8 hours of sleep, so keep one session easy.');
    AC.legacy.slice(0, 2).forEach(function (L, k) {
      var dd = Math.min(30, nextDayOf(L.c)), tgv = F.challengeTarget ? F.challengeTarget(L.def, dd) : 1;
      add('chl' + k, off ? W + 270 : Math.max(W + 120, Math.min(ws + 150, lunchAtEarly())), 5, 'move', 'target', L.def.name + ' · day ' + dd, tgv === 0 ? 'Rest day, just mark it' : tgv === -1 ? 'Max test today' : tgv + (L.def.unit === 'sec' ? ' seconds' : ' reps') + ' today', 'A few minutes a day, kept up for 30 days, adds up to a big change.', 'challengeOld', { chinfo: { id: L.id }, chdone: L.c.last === F.dateKey() });
    });

    /* meals: times follow your clock */
    var lm = (P.lastMeal || 3) * 60;
    var n = P.meals === 5 ? 5 : P.meals === 4 ? 4 : 3, base = (F.MEAL_SLOTS && F.MEAL_SLOTS[n]) || [['breakfast', 0.28], ['lunch', 0.36], ['dinner', 0.36]];
    var slots = base.filter(function (s) { return P.breakfast !== false || s[0] !== 'breakfast'; }), tot = slots.reduce(function (t, s) { return t + s[1]; }, 0);
    var lunchAt = Math.max(W + 240, Math.min(W + 360, 14 * 60 + 30)); if (!off && lunchAt > ws && lunchAt < we && we - ws > 300) lunchAt = Math.max(lunchAt, ws + Math.round((we - ws) / 2) - 30);
    if (!off && we - ws <= 300) lunchAt = Math.max(W + 240, busyTo + 20);
    if (wt === 'lunch') lunchAt = round5(wDone + 15);
    var dinnerAt = Math.max(17 * 60 + 30, Math.min(20 * 60 + 30, B - lm - 90)); if (wt === 'evening') dinnerAt = Math.max(17 * 60, round5(wDone + 25));
    dinnerAt = Math.min(dinnerAt, B - lm); if (dinnerAt < lunchAt + 180) dinnerAt = lunchAt + 180;
    var firstMeal = null, snacks = 0;
    var bfAt = wt === 'morning' ? (off ? wDone + 20 : Math.min(wDone + 25, Math.max(W + 50, busyFrom - 25))) : W + 50;
    slots.forEach(function (sl, k) {
      var name = sl[0], at = name === 'breakfast' ? bfAt : name === 'lunch' ? lunchAt : name === 'dinner' ? round5(dinnerAt) : 0;
      if (name === 'snack') { snacks++; at = n === 5 ? (snacks === 1 ? Math.max(bfAt + 150, W + 240) : lunchAt + 200) : (wt === 'evening' && !off ? wStart - 75 : lunchAt + 200); }
      if (at > B - 100) at = B - 100;
      var share = sl[1] / tot, kc = Math.round(tg.kcal * share / 10) * 10, pt = Math.round(tg.protein * share);
      var near = sess[0].kind === 'train' ? (at >= wDone - 10 && at <= wDone + 120) : false, pre = (name === 'snack' && at >= wStart - 100 && at < wStart);
      var title = name.charAt(0).toUpperCase() + name.slice(1) + (near && name !== 'snack' ? ' · post-workout' : pre ? ' · pre-workout' : '');
      var why = near ? 'Protein and carbs within about 2 hours of training help your muscles recover and grow.' : pre ? 'Some carbs about an hour before training give you energy to push.' : name === 'breakfast' ? 'A protein-rich breakfast keeps energy steady and cravings down.' : name === 'snack' ? 'A planned snack stops big hunger later.' : name === 'lunch' ? 'Eat a proper meal midday so the afternoon does not crash.' : 'Finish eating at least ' + (lm / 60) + ' hours before bed for better sleep.';
      if (firstMeal === null) firstMeal = at;
      add('meal' + k, at, off ? 25 : (name === 'lunch' ? (P.lunchLen || 30) : 25), 'fuel', 'food', title, '≈ ' + kc + ' kcal · ' + pt + ' g protein', why, 'nutrition');
    });
    if (P.vitamins) add('vit', (firstMeal || W + 50) + 5, 0, 'fuel', 'bolt', 'Vitamins or medication', 'Only what you already take', 'Taking it with a meal at the same time each day makes it easy to remember.');
    if (P.prep && idx === 6) add('prep', 16 * 60, 60, 'fuel', 'list', 'Meal prep', 'Cook for the next 3 days', 'Prepping once removes daily decisions and makes the plan far easier to keep.', 'nutrition');

    /* work, school, commute, focus */
    if (!off) {
      var lbl = P.mode === 'school' ? 'School' : P.mode === 'uni' ? 'Classes' : P.mode === 'night' ? 'Shift' : 'Work';
      if (wt !== 'morning') add('ready', busyFrom - ready, ready, 'mind', 'check', 'Get ready', ready + ' min', 'Leaving time for a shower and breakfast means no stress and a better day.');
      if (com) add('comin', ws - com, com, 'work', 'next', 'Commute', com + ' min · podcast, walk or read', 'Travel time is useful time. A walk or an audiobook beats scrolling.');
      add('workstart', ws, 0, 'work', 'list', lbl + ' starts', fmt(ws) + ' to ' + fmt(we), 'Starting at a fixed time keeps the rest of the day predictable.');
      if (P.breaks && dens !== 'light' && we - ws > 240) for (i = 1; i <= 2; i++) { var bt = ws + i * 100; if (bt < we - 30 && Math.abs(bt - lunchAt) > 40) add('brk' + i, bt, 5, 'move', 'reset', 'Stand and stretch', '5 minutes', 'Sitting for hours tightens hips and back. A short break resets posture and focus.', 'stretch'); }
      add('workend', we, 0, 'work', 'check', lbl + ' ends', 'Switch off', 'A clear end to work protects your recovery time.');
      if (com) add('comout', we, com, 'work', 'next', 'Commute home', com + ' min', 'Use it to decompress before the evening.');
      if (P.dip) add('dip', Math.min(we - 45, ws + 420), 10, 'move', 'flame', 'Afternoon reset', '10 min walk and water', 'The early-afternoon dip is normal. A short walk beats another coffee.');
    } else if (P.nap || P.dip) {
      if (P.nap) add('nap', lunchAt + 60, 20, 'sleep', 'moon', 'Power nap', '20 min, set an alarm', 'A 20-minute nap restores alertness without ruining night sleep. Longer than 30 minutes can.');
    }
    if (P.focus) {
      var peak = P.peak || 'morning', ft = off ? (peak === 'evening' ? 18 * 60 + 30 : peak === 'midday' ? 11 * 60 : W + 120) : (peak === 'morning' ? ws + 30 : peak === 'midday' ? Math.min(we - 60, ws + 180) : Math.max(busyTo + 60, 18 * 60));
      if (!off && ft >= we && peak !== 'evening') ft = ws + 30;
      add('focus', ft, 45, 'mind', 'bolt', P.mode === 'school' || P.mode === 'uni' ? 'Deep study block' : 'Deep focus block', '45 min, phone away', 'Your peak energy is ' + peak + '. Putting your hardest task there gets the most done in the least time.');
    }
    if (P.study) add('study', Math.max(off ? 15 * 60 : busyTo + 60, 15 * 60), 40, 'mind', 'list', 'Study or learn', '40 min on your own project', 'Short daily sessions beat a weekly cram, they stick far better.');

    /* water: spread across the waking day */
    var nW = dens === 'light' ? 3 : dens === 'full' ? 7 : 5, span = Math.max(240, B - 150 - (W + 120)), wa = [W + 5];
    for (i = 0; i < nW; i++) wa.push(round5(W + 120 + span * i / Math.max(1, nW - 1)));
    wa.forEach(function (t, k) {
      var need = Math.ceil(goalW * (k + 1) / wa.length);
      if (k === 0) { blocks[1].need = need; blocks[1].sub = 'Goal today: ' + goalW + ' glasses'; return; }
      add('water' + k, t, 0, 'water', 'drop', 'Water', 'Reach ' + need + ' of ' + goalW + ' glasses', 'Staying hydrated protects performance, energy and recovery.', 'water', { need: need, wa: 1 });
    });

    /* custom fixed commitments */
    (P.custom || []).forEach(function (c, k) { if ((c.days || []).indexOf(idx) !== -1 && toMin(c.start) != null) add('cu' + k, toMin(c.start), c.dur || 30, 'work', 'star', c.name || 'My thing', (c.dur || 30) + ' min · your commitment', 'This is fixed in your week, so everything else is planned around it.'); });

    /* evening */
    if (P.free) add('free', Math.min(B - 130, round5(dinnerAt + 45)), 45, 'mind', 'star', 'Free time', 'Hobbies, friends, gaming, anything you enjoy', 'Time that is just for you lowers stress and makes the plan sustainable.');
    if (P.coffee !== false && P.caffeine !== false && dens !== 'light') add('caffeine', B - 480, 0, 'mind', 'clock', 'Last coffee or energy drink', '8 hours before bed', 'Caffeine can stay in your body for 6 to 8 hours and quietly cut deep sleep.');
    if (P.plan && dens !== 'light') add('plan', B - 100, 10, 'mind', 'list', 'Plan tomorrow', 'Top 3 things for tomorrow', 'Deciding tonight what you will do tomorrow removes friction. It is a top habit for sticking to plans.');
    if (P.journal) add('journal', B - 80, 5, 'mind', 'chat', 'Three-line journal', 'One win, one lesson, one thanks', 'Writing a few lines turns the day into progress you can see.');
    if (P.read) add('read', B - 65, 20, 'mind', 'list', 'Read', '20 min, paper or e-ink', 'Reading instead of scrolling lowers stress and helps you fall asleep faster.');
    if (P.wind) add('wind', B - 45, 15, 'sleep', 'moon', 'Wind down', 'Screens off, breathe', 'A dim, calm last 30 minutes helps you fall asleep faster.', 'breathe');
    var sl = Math.round((W + 1440 - B) / 60 * 10) / 10;
    add('bed', B, 0, 'sleep', 'moon', 'Bedtime', es.shifting ? 'Moving toward ' + fmt(es.targetB) + ' · ≈ ' + sl + ' h' : '≈ ' + sl + ' h until wake-up', sl < 7 ? 'That is under 7 hours. Moving bedtime earlier by 30 minutes is the easiest recovery upgrade.' : 'Good: 7 or more hours is where recovery and results happen.', 'sleep');
    blocks.sort(function (a, b) { return a.t - b.t; });
    var result = { blocks: blocks, wake: W, bed: B, hours: sl, off: off, targets: tg, goalW: goalW, hasWorkout: !!wk, challenge: ch ? { name: ch.prog.name, d: ch.d, lv: ch.lv } : null, sessions: sess.length, notes: notes, sleep: es, ctx: { W: W, B: B, ws: ws, we: we, com: com, off: off, busyFrom: busyFrom, busyTo: busyTo, custom: custom, gap: (P.gap || 6) * 60 } };
    if (F.dayAiApply && P.useAi !== false) F.dayAiApply(P, result, date);
    return result;
  };

  /* ---------- state ---------- */
  function dayState() { var D = (F.store.get().settings || {}).day || {}; return D; }
  function isDone(b, key, st) {
    var D = dayState(), d = (D.done || {})[key] || {};
    if (d[b.id]) return true;
    if (key !== F.dateKey()) return false;
    if (b.key === 'workout' && F.sessionsOnDate(key).length && !b.chdone) return true;
    if (b.key === 'workout2' && F.sessionsOnDate(key).length >= 2) return true;
    if (b.chdone) return true;
    if (b.wa && b.need && ((st.water || {})[key] || 0) >= b.need) return true;
    return false;
  }
  function scoreOf(plan, key) {
    var st = F.store.get(), list = plan.blocks.filter(function (b) { return b.id !== 'wake'; }), dn = 0;
    list.forEach(function (b) { if (isDone(b, key, st)) dn++; });
    return { done: dn, total: list.length, pct: list.length ? Math.round(dn / list.length * 100) : 0 };
  }
  function saveScore(key, pct) {
    var D = dayState();
    if (D.score && D.score[key] === pct) return;
    F.commit(function (s) {
      s.settings = s.settings || {}; var d = s.settings.day = s.settings.day || {}; d.score = d.score || {}; d.score[key] = pct;
      var ks = Object.keys(d.score).sort(); while (ks.length > 45) delete d.score[ks.shift()];
      var dk = Object.keys(d.done || {}).sort(); while (dk.length > 45) delete d.done[dk.shift()];
    });
  }
  function toggle(key, id, pct) {
    F.commit(function (s) {
      s.settings = s.settings || {}; var d = s.settings.day = s.settings.day || {}; d.done = d.done || {}; d.done[key] = d.done[key] || {};
      if (d.done[key][id]) delete d.done[key][id]; else d.done[key][id] = 1;
    });
  }
  function streak() {
    var sc = dayState().score || {}, n = 0, d = new Date(); if (!(sc[F.dateKey(d)] >= 70)) d.setDate(d.getDate() - 1);
    while ((sc[F.dateKey(d)] || 0) >= 70 && n < 400) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function addGlass() {
    var key = F.dateKey(), n = ((F.store.get().water || {})[key] || 0) + 1;
    F.commit(function (s) { s.water = s.water || {}; s.water[key] = n; });
    F.toast('Water: ' + n + ' glass' + (n === 1 ? '' : 'es') + ' today');
  }
  function run(b) {
    var a = b.act;
    if (a === 'workout' && b.wk) F.startWorkout(b.wk, b.short || undefined);
    else if (a === 'challenge' && b.chinfo) F.go('chprog', { pid: b.chinfo.pid, level: b.chinfo.lv });
    else if (a === 'challengeOld' && b.chinfo) F.go('challenge', { id: b.chinfo.id });
    else if (a === 'quick') F.go('quick');
    else if (a === 'workouts') F.go('workouts'); else if (a === 'stretch') F.go('stretch');
    else if (a === 'nutrition') F.go('nutrition'); else if (a === 'breathe') F.go('breathe'); else if (a === 'sleep') F.go('sleep');
    else if (a === 'weigh') F.go('progress', { focus: 'measure' });
    else if (a === 'checkin') F.sheet('Daily check-in', F.readinessCard ? F.readinessCard() : h('p', null, 'Check-in is not available.'));
  }
  var ACT_LABEL = { challenge: 'Open', challengeOld: 'Open', quick: 'Start', workout: 'Start', workouts: 'Open', stretch: 'Start', nutrition: 'Log food', breathe: 'Breathe', sleep: 'Sleep', weigh: 'Weigh in', checkin: 'Check in', water: '+ Glass' };


  /* ---------- week in review: shows what to focus on next ---------- */
  function weekReview() {
    var st = F.store.get(), S = st.settings || {}, sc = (S.day || {}).score || {}, goal = 8; try { goal = F.waterGoal(st.profile); } catch (e) { /* default */ }
    var d = new Date(), tot = 0, cnt = 0, wat = 0, slp = 0, trn = 0, mins = 0, i;
    for (i = 0; i < 7; i++) {
      var k = F.dateKey(d); if (sc[k] != null) { tot += sc[k]; cnt++; }
      if (((st.water || {})[k] || 0) >= goal) wat++;
      if (((S.sleep || {}).log || {})[k]) slp++;
      d.setDate(d.getDate() - 1);
    }
    var since = Date.now() - 7 * 86400000;
    st.sessions.forEach(function (x) { if ((x.endedAt || 0) >= since) { trn++; mins += Math.round((x.durationSec || 0) / 60); } });
    var plan = ((st.program || {}).workouts || []).length || 3, avg = cnt ? Math.round(tot / cnt) : 0;
    var areas = [['Training', Math.min(1, trn / plan), 'Do your planned workouts, even short ones. Consistency beats intensity.'], ['Hydration', wat / 7, 'Keep a bottle next to you. Hit your water goal more days.'], ['Sleep', slp / 7, 'Log your sleep in Recharge so you can see what helps.'], ['Following the plan', cnt ? avg / 100 : 0, 'Tick off your day. Even 70 percent a day builds a streak.']];
    areas.sort(function (a, b) { return a[1] - b[1]; });
    return { avg: avg, trn: trn, mins: mins, wat: wat, slp: slp, focus: areas[0] };
  }

  /* ---------- setup: one question per screen ---------- */
  var CHRONO = [
    ['very', 'Very early bird', 'Up before 5. Shift, farm, bakery or just love the quiet.', '04:30', '21:00'],
    ['early', 'Early bird', 'Up around 5 to 6, in bed by 22:00.', '05:45', '21:45'],
    ['mid', 'In between', 'Up around 7, in bed by 23:00.', '07:00', '23:00'],
    ['owl', 'Night owl', 'Up late morning, most alive in the evening.', '09:30', '00:30'],
    ['late', 'Very late owl', 'Up around noon, active until the small hours.', '11:30', '02:30']
  ];
  var MODES = [
    ['work', 'Work', 'A job with set hours', '09:00', '17:00', 30, 45],
    ['remote', 'Work from home', 'Set hours, no commute', '09:00', '17:00', 0, 20],
    ['school', 'School', 'Classes with a morning start', '08:00', '14:00', 15, 60],
    ['uni', 'University', 'Lectures and study', '10:00', '16:00', 30, 45],
    ['night', 'Night shift', 'Work through the night', '22:00', '06:00', 30, 30],
    ['free', 'Flexible / at home', 'No fixed hours, parent, freelancer, retired', '09:00', '17:00', 0, 20]
  ];
  function setup(P, step, first) {
    var root = h('div', { class: 'onboard dp-setup rt-wiz slide-fwd' });
    function live(build) { var host = h('div', { class: 'live' }); function paint() { host.innerHTML = ''; host.appendChild(build(paint)); } paint(); return host; }
    function field(label, el) { return h('div', { class: 'field grow' }, h('div', { class: 'label' }, label), el); }
    function time(k, cb) { return h('input', { type: 'time', value: P[k], 'aria-label': k, onchange: function (e) { if (e.target.value) { P[k] = e.target.value; if (cb) cb(); } } }); }
    function choice(t, sub, on, fn) { return h('button', { type: 'button', class: 'choice' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: fn }, h('strong', null, t), sub ? h('span', null, sub) : null); }
    function chip(t, on, fn) { return h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: fn }, t); }
    function opts(list, key, labelFn) { return live(function (rp) { return h('div', { class: 'row gap wrap' }, list.map(function (o) { return chip(o[1], P[key] === o[0], function () { P[key] = o[0]; rp(); }); })); }); }
    function sw(key, label, sub) { return live(function (rp) { return h('button', { type: 'button', class: 'dp-sw' + (P[key] ? ' on' : ''), role: 'switch', 'aria-checked': P[key] ? 'true' : 'false', onclick: function () { P[key] = !P[key]; rp(); } }, h('span', { class: 'grow' }, h('strong', null, label), h('span', { class: 'muted small' }, sub)), h('i', { class: 'dp-knob' })); }); }
    function sleepNote() { var W = toMin(P.wake), B = toMin(P.bed); if (W == null || B == null) return ''; if (B < W + 360) B += 1440; var hrs = Math.round((W + 1440 - B) / 6) / 10; return hrs + ' hours of sleep. ' + (hrs < 7 ? 'Under 7 hours makes results slower. Try an earlier bedtime.' : hrs > 9.5 ? 'That is plenty. Check you are not oversleeping.' : 'That is a healthy amount.'); }

    var STEPS = [
      { t: 'What kind of person are you?', s: 'Early bird or night owl? Your plan follows your body clock.', skip: false,
        b: function () { return live(function (rp) { return h('div', { class: 'row gap wrap' }, CHRONO.map(function (c) { return choice(c[1], c[2], P.chrono === c[0], function () { P.chrono = c[0]; P.wake = c[3]; P.bed = c[4]; P.curWake = c[3]; P.curBed = c[4]; rp(); }); })); }); } },
      { t: 'How have you been sleeping lately?', s: 'Be honest. We start from where you are now, not where you wish you were.', skip: false,
        b: function () {
          if (!P.curBed) P.curBed = P.bed; if (!P.curWake) P.curWake = P.wake;
          return h('div', { class: 'stack' }, h('div', { class: 'row gap' }, field('You usually fall asleep at', time('curBed')), field('You usually wake at', time('curWake'))),
            h('div', { class: 'field' }, h('div', { class: 'label' }, 'Any of these? (pick all that apply)'), live(function (rp) { return h('div', { class: 'row gap wrap' }, [['fall', 'Hard to fall asleep'], ['wake', 'Wake up at night'], ['tired', 'Tired in the morning'], ['phone', 'Phone in bed'], ['none', 'None of these']].map(function (o) { return chip(o[1], P.sleepIssues.indexOf(o[0]) !== -1, function () { var k = P.sleepIssues.indexOf(o[0]); if (o[0] === 'none') P.sleepIssues = ['none']; else { P.sleepIssues = P.sleepIssues.filter(function (x) { return x !== 'none'; }); if (k === -1) P.sleepIssues.push(o[0]); else P.sleepIssues.splice(P.sleepIssues.indexOf(o[0]), 1); } rp(); }); })); })));
        } },
      { t: 'When do you want to sleep and wake?', s: 'Your target. If it is different from now, we move you toward it gradually.', skip: false,
        b: function () {
          var note = h('p', { class: 'hint' }, sleepNote()), shift = h('p', { class: 'hint' });
          function diff() { var a = toMin(P.curWake), b = toMin(P.wake), c = toMin(P.curBed), d = toMin(P.bed); if (a == null || b == null || c == null || d == null) return 0; function gap(x, y) { var v = Math.abs(x - y) % 1440; return Math.min(v, 1440 - v); } return Math.max(gap(a, b), gap(c, d)); }
          function upd() { note.textContent = sleepNote(); var g = diff(); shift.textContent = g < 20 ? 'Your target is close to what you do now. No gradual shift needed.' : P.shiftStep >= 600 ? 'You will switch to the new times straight away.' : 'About ' + Math.ceil(g / P.shiftStep) + ' days to get there, moving ' + P.shiftStep + ' minutes a day.'; }
          upd();
          return h('div', { class: 'stack' }, h('div', { class: 'row gap' }, field('Wake up', time('wake', upd)), field('Bedtime', time('bed', upd))), note,
            h('div', { class: 'field' }, h('div', { class: 'label' }, 'How fast should we shift you?'), live(function (rp) { return h('div', { class: 'row gap wrap' }, [[15, 'Gently, 15 min a day'], [30, 'Steady, 30 min a day'], [600, 'Switch right away']].map(function (o) { return chip(o[1], P.shiftStep === o[0], function () { P.shiftStep = o[0]; rp(); upd(); }); })); })), shift);
        } },
      { t: 'What does your day look like?', s: 'This decides your fixed hours and commute.', skip: false,
        b: function () { return live(function (rp) { return h('div', { class: 'row gap wrap' }, MODES.map(function (m) { return choice(m[1], m[2], P.mode === m[0], function () { P.mode = m[0]; P.workStart = m[3]; P.workEnd = m[4]; P.commute = m[5]; P.ready = m[6]; if (m[0] === 'school') P.trainAtWork = false; if (m[0] === 'night') { P.chrono = 'night'; P.wake = '15:00'; P.bed = '08:00'; P.curWake = '15:00'; P.curBed = '08:00'; } rp(); }); })); }); } },
      { t: 'Your hours and days', s: 'When does it start and end, and which days?', skip: function () { return P.mode === 'free'; },
        b: function () {
          return h('div', { class: 'stack' }, h('div', { class: 'row gap' }, field('Starts', time('workStart')), field('Ends', time('workEnd'))),
            P.mode === 'night' ? h('p', { class: 'hint' }, 'A shift that ends the next morning is fine. We plan your sleep around it.') : null,
            h('div', { class: 'field' }, h('div', { class: 'label' }, 'Days you do this'), live(function (rp) { return h('div', { class: 'row gap wrap' }, F.DAY_NAMES.map(function (n, i) { return chip(n, P.workDays.indexOf(i) !== -1, function () { var k = P.workDays.indexOf(i); if (k === -1) P.workDays.push(i); else P.workDays.splice(k, 1); P.workDays.sort(); rp(); }); })); })),
            field('On days off, sleep in by', opts([[0, 'Not at all'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']], 'sleepIn')));
        } },
      { t: 'Commute and lunch', s: 'Travel and break time shape the rest of the day.', skip: function () { return P.mode === 'free'; },
        b: function () { return h('div', { class: 'stack' }, field('One-way commute', opts([[0, 'None'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour+']], 'commute')), field('Lunch break', opts([[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour']], 'lunchLen')),
          P.mode === 'school' ? h('p', { class: 'hint' }, 'Training is never scheduled during school hours.') : (P.mode === 'work' || P.mode === 'uni' || P.mode === 'night') ? sw('trainAtWork', 'I can train during my work day', 'Only if you have a gym or free time at work. Off means we keep your whole work day free.') : null); } },
      { t: 'Getting ready, and your afternoon', s: 'Time to get out of the door and how your energy dips matter more than you think.', skip: false,
        b: function () { return h('div', { class: 'stack' }, field('Time to get ready in the morning', opts([[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '90 min']], 'ready')), sw('dip', 'I crash in the afternoon', 'We add a short walk and water instead of more coffee'), sw('nap', 'Power nap on days off', '20 minutes, early afternoon')); } },
      { t: 'When is your energy best?', s: 'Your hardest thinking goes in your peak window.', skip: false,
        b: function () { return h('div', { class: 'stack' }, opts([['morning', 'Morning'], ['midday', 'Midday'], ['evening', 'Evening']], 'peak'), sw('focus', 'Add a deep-focus block', '45 minutes at your peak, phone away')); } },
      { t: 'Your training', s: 'We schedule your program around everything above. Never inside school or work hours.', skip: false,
        b: function () {
          var times = [['auto', 'Best for me'], ['morning', 'Before the day'], ['evening', 'After the day']]; if (P.mode !== 'school' && P.trainAtWork) times.splice(2, 0, ['lunch', 'At lunch']);
          if (P.workoutTime === 'lunch' && (P.mode === 'school' || !P.trainAtWork)) P.workoutTime = 'auto';
          return h('div', { class: 'stack' }, h('div', { class: 'field' }, h('div', { class: 'label' }, 'Best time to train'), live(function (rp) { return h('div', { class: 'row gap wrap' }, times.map(function (o) { return chip(o[1], P.workoutTime === o[0], function () { P.workoutTime = o[0]; rp(); }); })); })),
            field('Longest workout you want', opts([[0, 'No limit'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '90 min']], 'cap')),
            field('Travel to your gym, one way', opts([[0, 'Home workouts'], [10, '10 min'], [20, '20 min'], [30, '30 min']], 'travel')),
            h('p', { class: 'hint' }, 'Best for me puts early risers in the morning when there is room before the day. Night owls train in the evening. Nothing lands within 2 hours of bed.'));
        } },
      { t: 'Two workouts a day?', s: 'Some people train twice a day, with hours between. Your challenge fits in here too.', skip: false,
        b: function () {
          var ac = F.activeChallenge ? F.activeChallenge() : { main: null };
          return h('div', { class: 'stack' },
            sw('doubles', 'Train twice a day', 'A second, shorter session hours after the first. Never at the same time.'),
            field('At least this far apart', opts([[3, '3 hours'], [4, '4 hours'], [6, '6 hours'], [8, '8 hours']], 'gap')),
            h('div', { class: 'field' }, h('div', { class: 'label' }, ac.main ? 'Your active challenge: ' + ac.main.prog.name + ' (' + ac.main.lv + ' days), day ' + ac.main.d : 'If you start a 30 or 60-day challenge'),
              live(function (rp) { return h('div', { class: 'row gap wrap' }, [['second', 'Second session, apart from my workout', 'Two sessions on challenge days'], ['replace', 'Instead of my workout', 'The challenge is my workout'], ['off', 'Do not schedule it', 'I will handle it myself']].map(function (o) { return choice(o[1], o[2], P.chMode === o[0], function () { P.chMode = o[0]; rp(); }); })); })),
            h('p', { class: 'hint' }, 'Two a day is demanding. Sleep 8 hours, keep one session easy, and stop if you feel run down.'));
        } },
      { t: 'Food', s: 'Calories and protein come from your nutrition targets.', skip: false,
        b: function () { return h('div', { class: 'stack' }, field('Meals per day', opts([[3, '3 meals'], [4, '3 + snack'], [5, '3 + 2 snacks']], 'meals')), sw('breakfast', 'I eat breakfast', 'Turn off if you fast in the morning'), field('Last meal before bed', opts([[2, '2 hours'], [3, '3 hours'], [4, '4 hours']], 'lastMeal')), sw('prep', 'Sunday meal prep', 'A one-hour cook for the week'), sw('vitamins', 'Vitamins or medication reminder', 'Only what you already take')); } },
      { t: 'Habits that make the day better', s: 'Pick what you want. You can change it any time.', skip: false,
        b: function () { return h('div', { class: 'stack' }, sw('checkin', 'Daily check-in', 'Tells the app how hard to push'), sw('light', 'Morning daylight walk', '10 min, sets your body clock'), sw('meditate', 'Quiet minutes', '10 min of breathing or meditation'), sw('breaks', 'Movement breaks', 'Two 5-minute resets in a long day'), sw('study', 'Study or learn', '40 minutes on your own goal'), sw('read', 'Read before bed', '20 minutes instead of scrolling'), sw('journal', 'Three-line journal', 'One win, one lesson, one thanks'), sw('coffee', 'I drink coffee', 'We time your first cup and a cut-off 8 hours before bed'), sw('free', 'Protected free time', '45 minutes that is only yours'), sw('plan', 'Plan tomorrow', '10 minutes in the evening'), sw('wind', 'Wind-down', 'Screens off and breathe')); } },
      { t: 'Anything fixed in your week?', s: 'Classes, kids pickup, prayer, a sport, a meeting. We plan around it. Optional.', skip: false,
        b: function () {
          var nm = h('input', { type: 'text', maxlength: 30, placeholder: 'Name, for example Football', 'aria-label': 'Name' }), st = h('input', { type: 'time', value: '18:00', 'aria-label': 'Start' }), dur = 60, dys = [0, 1, 2, 3, 4];
          var listRp, list = live(function (rp) { listRp = rp; return P.custom.length ? h('div', { class: 'stack tight' }, P.custom.map(function (c, k) { return h('div', { class: 'row between center dp-cu' }, h('span', null, h('strong', null, c.name), h('span', { class: 'muted small' }, ' ' + c.start + ' · ' + c.dur + ' min · ' + c.days.map(function (d) { return F.DAY_NAMES[d]; }).join(' '))), h('button', { class: 'icon-btn', 'aria-label': 'Remove ' + c.name, onclick: function () { P.custom.splice(k, 1); rp(); } }, F.icon('x', 16))); })) : h('p', { class: 'hint' }, 'Nothing added yet.'); });
          var form = live(function (rp) {
            return h('div', { class: 'card stack dp-cuform' }, h('div', { class: 'row gap' }, field('Name', nm), field('Starts', st)),
              h('div', { class: 'row gap wrap' }, [15, 30, 45, 60, 90, 120].map(function (m) { return chip(m + ' min', dur === m, function () { dur = m; rp(); }); })),
              h('div', { class: 'row gap wrap' }, F.DAY_NAMES.map(function (n, i) { return chip(n, dys.indexOf(i) !== -1, function () { var k = dys.indexOf(i); if (k === -1) dys.push(i); else dys.splice(k, 1); rp(); }); })),
              h('button', { class: 'btn small', onclick: function () { var name = (nm.value || '').trim(); if (!name || !st.value || !dys.length) { F.toast('Add a name, a start time and at least one day.', 'error'); return; } if (P.custom.length >= 8) { F.toast('That is plenty. Remove one first.', 'error'); return; } P.custom.push({ name: name, start: st.value, dur: dur, days: dys.slice().sort() }); nm.value = ''; listRp(); F.toast('Added. It will show in your plan.'); } }, F.icon('plus', 16), 'Add to my week'));
          });
          return h('div', { class: 'stack' }, list, form, h('div', { class: 'field' }, h('div', { class: 'label' }, 'How full should the day be?'), opts([['light', 'Light'], ['balanced', 'Balanced'], ['full', 'Full']], 'density')), h('p', { class: 'hint' }, 'Light = fewer reminders. Full = every habit and water check.'));
        } },
      { t: 'Ready to build your day', s: 'Here is what we will plan around.', skip: false,
        b: function () {
          var rows = [['Sleep now', (P.curBed || P.bed) + ' to ' + (P.curWake || P.wake)], ['Sleep target', P.bed + ' to ' + P.wake], ['Day', (MODES.filter(function (m) { return m[0] === P.mode; })[0] || [0, 'Custom'])[1] + (P.mode === 'free' ? '' : ', ' + P.workStart + ' to ' + P.workEnd)], ['Training', (P.workoutTime === 'auto' ? 'Best for me' : P.workoutTime) + (P.cap ? ', up to ' + P.cap + ' min' : '') + (P.doubles ? ', twice a day' : '')], ['Meals', P.meals + ' a day, last one ' + P.lastMeal + ' h before bed'], ['Fixed items', P.custom.length ? P.custom.length + ' added' : 'None']];
          return h('div', { class: 'stack' }, h('div', { class: 'card stack tight' }, rows.map(function (r) { return h('div', { class: 'row between' }, h('span', { class: 'muted' }, r[0]), h('strong', null, r[1])); })),
            sw('useAi', 'Let the AI arrange my day', 'The AI fine-tunes timings and adds personal touches. School and work hours always stay free of training.'));
        } }
    ];
    var order = []; STEPS.forEach(function (s, i) { if (!(s.skip && s.skip())) order.push(i); });
    var pos = Math.max(0, Math.min(order.length - 1, step)), s = STEPS[order[pos]];
    root.appendChild(h('div', { class: 'steps', 'aria-label': 'Question ' + (pos + 1) + ' of ' + order.length }, order.map(function (x, i) { return h('span', { class: 'seg' + (i < pos ? ' done' : i === pos ? ' cur' : '') }); })));
    root.appendChild(h('div', { class: 'ob-head' }, h('p', { class: 'eyebrow' }, 'Plan my day · ' + (pos + 1) + ' of ' + order.length), h('h1', null, s.t), h('p', { class: 'muted' }, s.s)));
    root.appendChild(s.b());
    var err = h('div', { class: 'error', role: 'alert', hidden: true }); root.appendChild(err);
    function go(n) { F.go('dayplan', { setup: true, a: P, step: n }); }
    root.appendChild(h('div', { class: 'row gap between' },
      h('button', { class: 'btn', onclick: function () { if (pos === 0) { if (first) F.go('workouts'); else F.go('dayplan'); } else go(pos - 1); } }, F.icon('back', 18), pos === 0 ? 'Cancel' : 'Back'),
      h('button', { class: 'btn primary', onclick: function () {
        var m = '';
        if (toMin(P.wake) == null || toMin(P.bed) == null) m = 'Pick your wake and bed times.';
        else if (s.t === 'When do you want to sleep and wake?' && (toMin(P.curWake) == null || toMin(P.curBed) == null)) m = 'Pick when you sleep now.';
        else if (P.mode !== 'free' && s.t === 'Your hours and days' && (!P.workDays.length)) m = 'Pick at least one day, or choose Flexible.';
        else if (P.mode !== 'free' && s.t === 'Your hours and days' && toMin(P.workStart) === toMin(P.workEnd)) m = 'Start and end should be different.';
        else if (P.mode !== 'free' && P.mode !== 'night' && s.t === 'Your hours and days' && toMin(P.workEnd) < toMin(P.workStart)) m = 'The day should end after it starts. Choose Night shift for overnight hours.';
        if (m) { err.textContent = m; err.hidden = false; return; }
        if (pos < order.length - 1) { go(pos + 1); return; }
        P.meals = parseInt(P.meals, 10) || 3; P.shiftFrom = F.dateKey(new Date());
        F.commit(function (x) { x.settings = x.settings || {}; var d = x.settings.day = x.settings.day || {}; d.prefs = P; }, 'Your day is ready.');
        F.go('dayplan', P.useAi !== false && F.arrangeDay ? { arrange: true } : null);
      } }, pos === order.length - 1 ? 'Build my day' : 'Next', F.icon('next', 18))));
    document.body.classList.add('wiz'); root._cleanup = function () { document.body.classList.remove('wiz'); };
    return root;
  }

  /* ---------- main view ---------- */
  function ringEl(pct) {
    var R = 46, L = 2 * Math.PI * R, s = svg('svg', { viewBox: '0 0 110 110', class: 'dp-ring', 'aria-hidden': 'true' });
    s.appendChild(svg('circle', { cx: 55, cy: 55, r: R, fill: 'none', 'stroke-width': 9, stroke: 'currentColor', 'stroke-opacity': '0.14' }));
    s.appendChild(svg('circle', { cx: 55, cy: 55, r: R, fill: 'none', 'stroke-width': 9, 'stroke-linecap': 'round', stroke: 'var(--accent)', transform: 'rotate(-90 55 55)', 'stroke-dasharray': (L * pct / 100).toFixed(1) + ' ' + L.toFixed(1), class: 'dp-ring-arc' }));
    return s;
  }
  function daypart(min) { return min < 360 ? 'night' : min < 660 ? 'morning' : min < 1020 ? 'day' : min < 1260 ? 'evening' : 'night'; }
  F.views.dayplan = function (params) {
    params = params || {};
    if (!F.store.get().profile) return F.emptyState('Finish setting up first', 'The Day Planner uses your profile.', 'Back', function () { F.go('workouts'); });
    if (params.setup || !hasPrefs()) return setup(params.a || prefs(), params.step || 0, !hasPrefs());
    var P = prefs(), tomorrow = !!params.tomorrow, root = h('div', { class: 'stack lg dp-root' }), timer = null;
    var host = h('div', { class: 'stack lg' }), busyAi = false, aiMsg = '';
    function arrange() {
      if (busyAi || !F.arrangeDay) return; busyAi = true; paint();
      F.arrangeDay(P).then(function (r) { busyAi = false; aiMsg = r.ok ? '' : r.reason; if (r.ok) F.toast('Your day was arranged by the AI.'); else F.toast(r.reason, 'error'); if (document.body.contains(root)) paint(); }, function () { busyAi = false; aiMsg = 'The AI could not arrange your day right now.'; if (document.body.contains(root)) paint(); });
    }
    function paint() {
      var date = new Date(); if (tomorrow) date.setDate(date.getDate() + 1);
      var key = F.dateKey(date), plan = F.buildDay(P, date), sc = scoreOf(plan, key), st = F.store.get();
      var nowMin = new Date().getHours() * 60 + new Date().getMinutes(); if (tomorrow) nowMin = -1; else if (plan.bed >= 1440 && nowMin < plan.wake) nowMin += 1440;
      if (!tomorrow) saveScore(key, sc.pct);
      host.innerHTML = '';
      var cur = -1, nextIdx = -1;
      plan.blocks.forEach(function (b, i) { if (b.t <= nowMin) cur = i; });
      for (var j = 0; j < plan.blocks.length; j++) { if (plan.blocks[j].t > nowMin - 1 && !isDone(plan.blocks[j], key, st) && plan.blocks[j].id !== 'wake') { nextIdx = j; break; } }
      var part = tomorrow ? 'morning' : daypart(nowMin % 1440), nb = nextIdx >= 0 ? plan.blocks[nextIdx] : null, sk = streak();
      var hello = tomorrow ? 'Tomorrow' : part === 'morning' ? 'Good morning' : part === 'day' ? 'Good afternoon' : part === 'evening' ? 'Good evening' : 'Late one';
      var hero = h('div', { class: 'card dp-hero dp-' + part },
        h('div', { class: 'dp-hero-top' },
          h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, hello + ' · ' + date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })),
            h('h2', null, tomorrow ? 'Preview of your day' : sc.pct >= 100 ? 'Perfect day. Nice work.' : sc.pct >= 70 ? 'Strong day so far' : nb ? 'Next: ' + nb.title : sc.pct >= 70 ? 'Day complete' : 'Day is wrapping up'),
            h('p', { class: 'muted' }, sc.done + ' of ' + sc.total + ' steps done' + (plan.off ? ' · day off' : ''))),
          h('div', { class: 'dp-ringwrap' }, ringEl(sc.pct), h('div', { class: 'dp-ringmid' }, h('b', null, sc.pct + '%')))),
        h('div', { class: 'dp-chips' }, h('span', { class: 'dp-chip' }, F.icon('flame', 14), sk + '-day streak'), h('span', { class: 'dp-chip' }, F.icon('moon', 14), plan.hours + ' h sleep planned'), h('span', { class: 'dp-chip' }, F.icon('food', 14), plan.targets.kcal + ' kcal · ' + plan.targets.protein + ' g protein')),
        weekStrip());
      if (nb && !tomorrow) hero.appendChild(h('div', { class: 'dp-next' }, h('div', { class: 'grow stack tight' }, h('span', { class: 'dp-nextlab' }, nb.t <= nowMin + 1 ? 'Now' : 'Up next · ' + fmt(nb.t)), h('strong', null, nb.title), nb.sub ? h('span', { class: 'muted small' }, nb.sub) : null),
        nb.act ? h('button', { class: 'btn primary small', onclick: function () { if (nb.act === 'water') { addGlass(); paint(); } else run(nb); } }, ACT_LABEL[nb.act] || 'Open') : h('button', { class: 'btn primary small', onclick: function () { toggle(key, nb.id); paint(); } }, 'Done')));
      host.appendChild(hero);
      var es = plan.sleep;
      if (es && es.shifting) host.appendChild(h('div', { class: 'card dp-shift' }, h('strong', null, 'Shifting your sleep'), h('p', { class: 'muted small' }, 'Today: bed ' + fmt(es.B) + ', up ' + fmt(es.W) + '. Target: bed ' + P.bed + ', up ' + P.wake + (es.daysLeft ? '. About ' + es.daysLeft + ' more days.' : '.'))));
      if (busyAi) host.appendChild(h('div', { class: 'card dp-ai' }, h('strong', null, 'Arranging your day with the AI...'), h('p', { class: 'muted small' }, 'Checking your sleep, hours and training. This takes a few seconds.')));
      else if (plan.ai) host.appendChild(h('div', { class: 'card dp-ai' }, h('span', { class: 'dp-chip' }, F.icon('bolt', 14), 'Arranged by AI'), plan.ai.summary ? h('p', null, plan.ai.summary) : null, (plan.ai.tips || []).map(function (t) { return h('p', { class: 'cue' }, t); })));
      else if (P.useAi !== false && F.arrangeDay && !tomorrow) {
        var ai0 = (st.settings.day || {}).ai;
        host.appendChild(h('div', { class: 'card dp-ai' }, h('p', { class: 'muted small' }, aiMsg || (ai0 ? 'Your answers changed since the AI last arranged your day.' : 'The AI has not arranged this plan yet.')), h('button', { class: 'btn small', onclick: arrange }, F.icon('bolt', 16), 'Arrange with Claude')));
      }
      var tl = h('div', { class: 'dp-tl' });
      plan.blocks.forEach(function (b, i) {
        var done = isDone(b, key, st), isNow = !tomorrow && i === cur && !done, past = !tomorrow && i < cur && !done, c = CAT[b.cat];
        var auto = b.chdone || (b.key === 'workout2' && F.sessionsOnDate(key).length >= 2) || (b.key === 'workout' && F.sessionsOnDate(key).length) || (b.wa && b.need && ((st.water || {})[key] || 0) >= b.need);
        var row = h('div', { class: 'dp-row ' + c[1] + (done ? ' done' : '') + (isNow ? ' now' : '') + (past ? ' past' : ''), style: 'animation-delay:' + Math.min(i, 14) * 45 + 'ms' },
          h('div', { class: 'dp-time' }, fmt(b.t)),
          h('div', { class: 'dp-rail' }, h('i', { class: 'dp-dot' }, done ? F.icon('check', 12) : null)),
          h('div', { class: 'dp-card' },
            h('div', { class: 'dp-ic' }, F.icon(b.icon, 20)),
            h('div', { class: 'dp-body' },
              h('div', { class: 'dp-title' }, b.title, isNow ? h('span', { class: 'dp-now' }, 'NOW') : null, b.dur ? h('span', { class: 'dp-dur' }, b.dur + ' min') : null),
              b.sub ? h('div', { class: 'muted small' }, b.sub) : null,
              h('details', { class: 'dp-why' }, h('summary', null, 'Why it matters'), h('p', { class: 'muted small' }, b.why)),
              b.act && !done ? h('button', { class: 'btn small dp-act', onclick: function () { if (b.act === 'water') { addGlass(); paint(); } else run(b); } }, ACT_LABEL[b.act] || 'Open') : null),
            h('button', { class: 'dp-check', 'aria-label': (done ? 'Mark not done: ' : 'Mark done: ') + b.title, 'aria-pressed': done ? 'true' : 'false', disabled: tomorrow || (auto && done), onclick: function () { toggle(key, b.id); paint(); } }, done ? F.icon('check', 16) : null)));
        tl.appendChild(row);
      });
      host.appendChild(tl);
      var tips = [];
      (plan.notes || []).forEach(function (n) { tips.push(n); });
      if (plan.hours < 7) tips.push('Your planned sleep is ' + plan.hours + ' h. Going to bed 30 minutes earlier is the easiest upgrade to your results.');
      if (!plan.hasWorkout && plan.blocks.some(function (b) { return b.id === 'workout'; })) tips.push('Today is a rest day in your program. Rest is when you grow, so keep it light.');
      if (tips.length) host.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Tip for today'), tips.map(function (t) { return h('p', { class: 'cue' }, t); })));
      if (!tomorrow) {
        var wr = weekReview();
        host.appendChild(h('div', { class: 'card stack dp-review' }, h('p', { class: 'eyebrow' }, 'Your last 7 days'), h('h3', null, 'Week in review'),
          h('div', { class: 'tiles' }, F.tile(wr.avg + '%', 'Avg plan score'), F.tile(wr.trn + ' · ' + wr.mins + ' min', 'Workouts'), F.tile(wr.wat + '/7', 'Water goal days'), F.tile(wr.slp + '/7', 'Sleep logged')),
          h('p', { class: 'cue' }, 'Focus this week: ' + wr.focus[0].toLowerCase() + '. ' + wr.focus[2])));
      }
      if (F.alarm && !tomorrow) host.appendChild(F.alarm.card(P));
      host.appendChild(h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: function () { F.go('dayplan', { setup: true }); } }, F.icon('gear', 16), 'Adjust my day'), h('button', { class: 'btn', onclick: function () { F.go('routine'); } }, F.icon('target', 16), 'Training routine'), P.useAi !== false && F.arrangeDay && !busyAi ? h('button', { class: 'btn', onclick: arrange }, F.icon('bolt', 16), 'Arrange again') : null));
    }
    function weekStrip() {
      var sc = dayState().score || {}, d = new Date(); d.setDate(d.getDate() - 6);
      var wrap = h('div', { class: 'dp-week', 'aria-label': 'Last 7 days' });
      for (var i = 0; i < 7; i++) {
        var k = F.dateKey(d), v = sc[k] || 0, today = i === 6;
        wrap.appendChild(h('div', { class: 'dp-wd' + (today ? ' today' : '') + (v >= 70 ? ' ok' : '') }, h('span', { class: 'dp-wbar' }, h('i', { style: 'height:' + Math.max(6, v) + '%' })), h('span', { class: 'muted small' }, F.DAY_NAMES[idxOf(d)].charAt(0))));
        d.setDate(d.getDate() + 1);
      }
      return wrap;
    }
    root.appendChild(F.pageHead('My day', 'Everything you need to do, in order', function () { F.go('workouts'); }));
    root.appendChild(h('div', { class: 'dp-seg', role: 'tablist' }, h('button', { role: 'tab', class: tomorrow ? '' : 'on', 'aria-selected': tomorrow ? 'false' : 'true', onclick: function () { F.go('dayplan'); } }, 'Today'), h('button', { role: 'tab', class: tomorrow ? 'on' : '', 'aria-selected': tomorrow ? 'true' : 'false', onclick: function () { F.go('dayplan', { tomorrow: true }); } }, 'Tomorrow')));
    root.appendChild(host);
    paint();
    if (params.arrange && P.useAi !== false) arrange();
    if (!tomorrow) {
      timer = setInterval(function () { if (document.body.contains(root)) paint(); }, 60000);
      setTimeout(function () { var n = root.querySelector('.dp-row.now'); if (n && n.scrollIntoView) { try { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* optional */ } } }, 500);
    }
    root._cleanup = function () { clearInterval(timer); };
    return root;
  };

  F.dayEntry = function () {
    var on = hasPrefs();
    return h('button', { class: 'card dp-entry', onclick: function () { F.go('dayplan'); } },
      h('span', { class: 'rt-entry-ic' }, F.icon('clock', 22)),
      h('div', { class: 'grow stack tight' }, h('strong', null, on ? 'My day' : 'Routine Maker: plan my day'), h('span', { class: 'muted small' }, on ? 'Your schedule from wake-up to bedtime' : 'Meals, water, workout and sleep in one plan')),
      F.icon('next', 18));
  };
})();
