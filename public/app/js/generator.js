/* Rule-based workout generator.
   It only ever chooses exercises whose equipment the user owns, skips disliked
   exercises and anything that stresses a body area the user wants to avoid.
   No network or AI model is involved, so it always works offline. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  var GOALS = [
    { id: 'muscle', label: 'Build muscle' },
    { id: 'strength', label: 'Get stronger' },
    { id: 'fitness', label: 'Improve overall fitness' },
    { id: 'endurance', label: 'Improve endurance' },
    { id: 'athletic', label: 'Balanced, athletic physique' },
    { id: 'fatloss', label: 'Lose excess body fat' },
    { id: 'maintain', label: 'Maintain current physique' },
    { id: 'habit', label: 'Build a training habit' }
  ];
  F.GOALS = GOALS;
  F.goalLabel = function (id) {
    for (var i = 0; i < GOALS.length; i++) if (GOALS[i].id === id) return GOALS[i].label;
    return '';
  };

  var SLOTS = {
    full: [
      { m: 'quads', t: 'compound' }, { m: 'chest', t: 'compound' }, { m: 'back', t: 'compound' },
      { m: 'hamstrings', t: 'any' }, { m: 'shoulders', t: 'compound' }, { m: 'core', t: 'any' },
      { m: 'biceps', t: 'iso' }, { m: 'triceps', t: 'iso' },
      { m: 'glutes', t: 'any' }, { m: 'calves', t: 'any' }, { m: 'back', t: 'compound' }, { m: 'quads', t: 'any' },
      { m: 'chest', t: 'iso' }, { m: 'shoulders', t: 'iso' }, { m: 'traps', t: 'iso' }, { m: 'forearms', t: 'iso' }
    ],
    upper: [
      { m: 'chest', t: 'compound' }, { m: 'back', t: 'compound' }, { m: 'shoulders', t: 'compound' },
      { m: 'back', t: 'compound' }, { m: 'chest', t: 'iso' }, { m: 'biceps', t: 'iso' },
      { m: 'triceps', t: 'iso' }, { m: 'shoulders', t: 'iso' },
      { m: 'core', t: 'any' }, { m: 'back', t: 'any' }, { m: 'biceps', t: 'any' }, { m: 'triceps', t: 'any' }, { m: 'traps', t: 'iso' }, { m: 'forearms', t: 'iso' }
    ],
    lower: [
      { m: 'quads', t: 'compound' }, { m: 'hamstrings', t: 'compound' }, { m: 'glutes', t: 'any' },
      { m: 'quads', t: 'any' }, { m: 'calves', t: 'any' }, { m: 'core', t: 'any' },
      { m: 'hamstrings', t: 'any' }, { m: 'glutes', t: 'compound' }, { m: 'core', t: 'any' }
    ],
    push: [
      { m: 'chest', t: 'compound' }, { m: 'shoulders', t: 'compound' }, { m: 'chest', t: 'any' },
      { m: 'shoulders', t: 'iso' }, { m: 'triceps', t: 'iso' }, { m: 'triceps', t: 'any' },
      { m: 'chest', t: 'iso' }, { m: 'shoulders', t: 'any' }, { m: 'core', t: 'any' }
    ],
    pull: [
      { m: 'back', t: 'compound' }, { m: 'back', t: 'compound' }, { m: 'shoulders', t: 'iso', pat: 'pull', strict: true },
      { m: 'biceps', t: 'iso' }, { m: 'biceps', t: 'iso' }, { m: 'core', t: 'any' },
      { m: 'back', t: 'any' }, { m: 'shoulders', t: 'iso', pat: 'pull', strict: true }, { m: 'core', t: 'any' }, { m: 'traps', t: 'iso' }, { m: 'forearms', t: 'iso' }
    ]
  };
  SLOTS.legs = SLOTS.lower;

  var TYPE_NAME = { full: 'Full Body', upper: 'Upper Body', lower: 'Lower Body', push: 'Push', pull: 'Pull', legs: 'Legs' };

  function seq(split, n) {
    var out = [], i;
    if (split === 'ppl5') return ['push', 'pull', 'legs', 'upper', 'lower'].slice(0, n);
    var cycle = split === 'full' ? ['full'] : split === 'upper_lower' ? ['upper', 'lower'] : ['push', 'pull', 'legs'];
    for (i = 0; i < n; i++) out.push(cycle[i % cycle.length]);
    return out;
  }

  /* Returns { split, reason } for the user's days, experience and goals. */
  F.recommendSplit = function (p) {
    var n = (p.days || []).length || p.daysPerWeek || 3;
    var exp = p.experience;
    if (n <= 2) return { split: 'full', reason: 'With ' + n + ' training day' + (n === 1 ? '' : 's') + ' a week, full-body sessions train every muscle often enough.' };
    if (n === 3) {
      if (exp === 'advanced') return { split: 'ppl', reason: 'Three days with Push, Pull and Legs gives an experienced lifter more volume per muscle in each session.' };
      return { split: 'full', reason: 'Three full-body sessions a week let you practise each movement often, which suits ' + exp + ' lifters.' };
    }
    if (n === 4) return { split: 'upper_lower', reason: 'Four days fits an upper/lower split: each muscle is trained twice a week with time to recover.' };
    if (n === 5) return { split: 'ppl5', reason: 'Five days works well as Push, Pull, Legs, then an Upper and a Lower day.' };
    return { split: 'ppl', reason: 'Six days is best as Push, Pull, Legs twice a week, so no single day gets too long.' };
  };


  /* ---------- Training methods ----------
     Every exercise belongs to one method, worked out from what it needs, so the library does not have to be tagged by hand:
       cali = bodyweight or loaded-bodyweight work (floor, bar, bench, backpack), weights = dumbbells, barbell, machines, cables or bands,
       cond = conditioning (anything marked cardio). Mobility is built into every warm-up and cool-down (see F.prep). */
  var WEIGHT_EQ = ['dumbbells', 'barbell', 'machines', 'cables', 'bands'];
  F.methodOf = function (ex) {
    if (ex.cardio) return 'cond';
    for (var i = 0; i < ex.needs.length; i++) if (WEIGHT_EQ.indexOf(ex.needs[i]) !== -1) return 'weights';
    return 'cali';
  };
  var METHOD_LABEL = { cali: 'bodyweight', weights: 'weights', cond: 'conditioning' };

  /* What each goal asks for, as a starting point only: bodyweight, weights, conditioning. Everything below this table moves it
     around using the rest of the profile, so two people with the same goal and the same equipment do not get the same mix. */
  var MIX_BASE = {
    muscle: [0.15, 0.80, 0.05], strength: [0.15, 0.80, 0.05], athletic: [0.38, 0.38, 0.24], endurance: [0.25, 0.15, 0.60],
    fatloss: [0.25, 0.40, 0.35], fitness: [0.30, 0.40, 0.30], maintain: [0.30, 0.55, 0.15], habit: [0.40, 0.35, 0.25]
  };

  /* Decides how much of the plan is bodyweight, weights and conditioning from the WHOLE profile.
     Returns { cali, weights, cond } (adds up to 1) and why[], plain sentences saying what moved it. Equipment only decides what is possible. */
  F.planMix = function (p) {
    var goal = MIX_BASE[p.primaryGoal] ? p.primaryGoal : 'fitness', b = MIX_BASE[goal];
    var m = { cali: b[0], weights: b[1], cond: b[2] }, why = [];
    var owned = p.equipment || [], hasW = owned.some(function (n) { return WEIGHT_EQ.indexOf(n) !== -1; });
    var exp = F.effExp(p), n = (p.days || []).length || p.daysPerWeek || 3, dur = p.duration || 45;
    var cp = p.fit && p.fit.cardio, t = F.fitTiers(p), sleepLow = p.fit && p.fit.sleepH != null && p.fit.sleepH < 6;
    function shift(from, to, amt) { amt = Math.min(amt, m[from]); m[from] -= amt; m[to] += amt; }
    if (!hasW) { shift('weights', 'cali', m.weights); why.push('You have no weights or bands, so bodyweight and loaded-backpack work carry the strength training.'); }
    if (exp === 'beginner' && goal !== 'endurance') { shift('weights', 'cali', 0.05); shift('cond', 'cali', 0.03); why.push('As a beginner you get a little more bodyweight movement practice and a lighter conditioning load.'); }
    if (exp === 'advanced') {
      if (goal === 'muscle' || goal === 'strength') shift('cali', 'weights', 0.05);
      if (goal === 'athletic' && hasW) { shift('weights', 'cali', 0.04); why.push('Experienced athletes gain more from harder bodyweight skills, so they get a bit more of them.'); }
    }
    if (n <= 2) { shift('cond', 'weights', Math.min(0.06, m.cond)); why.push('With ' + n + ' day' + (n === 1 ? '' : 's') + ' a week each session has to cover everything, so conditioning stays short.'); }
    else if (n >= 5) shift('weights', 'cond', Math.min(0.04, m.weights * 0.2));
    if (dur < 30) { shift('cond', 'cali', Math.min(0.07, m.cond)); why.push('Short sessions keep conditioning to a quick finisher.'); }
    else if (dur >= 60 && goal !== 'muscle' && goal !== 'strength') shift('weights', 'cond', 0.04);
    if (cp === 'none') { if (m.cond > 0) why.push('You chose to skip cardio, so there are no conditioning blocks.'); shift('cond', hasW ? 'weights' : 'cali', m.cond); }
    else if (cp === 'lots') { shift('weights', 'cond', Math.min(0.10, m.weights * 0.3)); why.push('You enjoy cardio, so conditioning gets more room.'); }
    if ((p.stress === 'high' || sleepLow) && m.cond > 0.1) { shift('cond', hasW ? 'weights' : 'cali', 0.05); why.push('Stress or short sleep means less conditioning, to protect your recovery.'); }
    if (t && t.push != null && t.pull != null && t.push >= 2 && t.pull >= 2 && (goal === 'athletic' || goal === 'fitness') && hasW) { shift('weights', 'cali', 0.05); why.push('Your push-up and pull-up tests are strong, so bodyweight skills stay a main tool.'); }
    if ((p.priority || []).length && (goal === 'muscle' || goal === 'athletic') && hasW) shift('cali', 'weights', Math.min(0.05, m.cali));
    var tt = p.trainType;   /* the training type chosen in onboarding */
    if (tt === 'weights' && hasW) { shift('cali', 'weights', Math.min(0.15, m.cali)); why.push('You chose weight training, so resistance work leads your plan.'); }
    else if (tt === 'calisthenics') { shift('weights', 'cali', Math.min(0.25, m.weights)); shift('cond', 'cali', Math.min(0.04, m.cond)); why.push('You chose calisthenics, so controlled bodyweight movements lead your plan.'); }
    else if (tt === 'hybrid') {
      ['cali', 'weights', 'cond'].forEach(function (k) {
        if (k === 'weights' && !hasW) return;
        var floor = k === 'cond' ? 0.2 : 0.25;
        if (m[k] < floor) { var from = m.cali >= m.weights ? 'cali' : 'weights'; if (from !== k) shift(from, k, floor - m[k]); }
      });
      why.push('You chose hybrid training, so weights, bodyweight work and conditioning all get real time.');
    }
    else if (tt === 'athletic') { shift(hasW ? 'weights' : 'cali', 'cond', Math.min(0.10, hasW ? m.weights : m.cali)); if (hasW) shift('weights', 'cali', Math.min(0.04, m.weights)); why.push('You chose athletic training, so movement, power and conditioning get extra room.'); }
    var sty = p.style;
    if (sty === 'heavy' && hasW) shift('cali', 'weights', Math.min(0.08, m.cali)); else if (sty === 'pump' && hasW) shift('cali', 'weights', Math.min(0.05, m.cali)); else if (sty === 'circuit') shift('weights', 'cond', Math.min(0.08, m.weights * 0.3));
    var tot = m.cali + m.weights + m.cond || 1;
    return { cali: Math.round(m.cali / tot * 100) / 100, weights: Math.round(m.weights / tot * 100) / 100, cond: Math.round(m.cond / tot * 100) / 100, why: why, goal: goal };
  };

  /* Each session gets its own version of the mix. With 4 or more days the days lean different ways (weights day, bodyweight day,
     one conditioning-heavy day) and the week still adds up to the plan. */
  function sessionMix(mix, i, n) {
    var s = { cali: mix.cali, weights: mix.weights, cond: mix.cond };
    if (n >= 4) {
      if (mix.weights > 0.1 && mix.cali > 0.1) { var d = Math.min(0.12, mix.weights - 0.05, mix.cali - 0.05), sg = i % 2 === 0 ? 1 : -1; s.weights += sg * d; s.cali -= sg * d; }
      s.cond = mix.cond * (i === n - 1 ? 1.6 : 0.8);
    }
    return s;
  }
  /* Which method the next strength slot should come from: whichever is furthest behind its share. */
  function wantMethod(share, tally, tie) {
    var tot = tally.cali + tally.weights, best = null, bd = -1e9, ks = ['weights', 'cali'], sum = share.cali + share.weights;
    if (sum <= 0) return null;
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], d = share[k] / sum * (tot + 1) - tally[k] + (((tie + i) % 2) ? 0.001 : 0);
      if (share[k] > 0 && d > bd) { bd = d; best = k; }
    }
    return best;
  }

  var LVL_MAX = { beginner: 1, intermediate: 2, advanced: 3 };

  function parseTop(reps) {
    var all = String(reps).match(/\d+/g);
    return all ? parseInt(all[all.length - 1], 10) : 10;
  }
  F.repsTop = parseTop;

  function scheme(p, ex, pos) {
    var goal = p.primaryGoal || 'fitness';
    var beg = F.effExp(p) === 'beginner';
    var young = p.age && p.age < 18;
    var comp = ex.type === 'compound';
    var sets, reps, rest;
    if (goal === 'strength' && !young) {
      sets = comp ? (beg ? 3 : 4) : 3; reps = comp ? (beg ? '5-8' : '4-6') : '8-12'; rest = comp ? 150 : 75;
    } else if (goal === 'muscle' || goal === 'athletic' || goal === 'strength') {
      sets = comp ? (beg || young ? 3 : 4) : 3; reps = comp ? (beg || young ? '8-12' : '6-10') : '10-15'; rest = comp ? 90 : 60;
    } else if (goal === 'endurance') {
      sets = 3; reps = '15-20'; rest = 45;
    } else if (goal === 'habit' && beg) {
      sets = 2; reps = '10-12'; rest = 60;
    } else {
      sets = 3; reps = '10-12'; rest = comp ? 75 : 45;
    }
    /* Strength: the first two compound lifts are the heavy ones with long rests; later compounds are assistance work,
       so the session has room for more than 3 exercises. */
    if (goal === 'strength' && comp && !young && pos != null && pos >= 2) { sets = 3; reps = beg ? '6-8' : '5-8'; rest = Math.min(rest, 105); }
    /* Routine Maker answers: training style (rep ranges), tired-body adjustment, rest preference */
    var sty = p.style;
    if (sty && !young && !ex.timed && !ex.cardio && ['dumbbells', 'barbell', 'machines', 'cables'].some(function (n) { return ex.needs.indexOf(n) !== -1; })) {
      if (sty === 'heavy') { if (comp) { reps = beg ? '6-8' : '4-6'; rest = Math.max(rest, 120); } else reps = '8-10'; }
      else if (sty === 'pump') { reps = comp ? '10-12' : '12-15'; rest = Math.min(rest, 60); }
      else if (sty === 'circuit') { reps = '12-15'; rest = 30; }
    }
    if (p.stress === 'high' && !comp && sets > 2) sets -= 1;
    var fm = F.fitMax(p, ex.id), tr = F.fitTiers(p);
    if (tr && ex.needs.length === 0 && !ex.cardio && fm != null) {          // bodyweight moves follow the person's own max
      if (ex.timed) reps = F.repsFromMax(Math.max(fm, 15), true);
      else if (goal !== 'strength' || fm < 15) reps = F.repsFromMax(Math.max(fm, 3), false);
    }
    if (tr) {
      var pt = ex.m === 'chest' || ex.m === 'triceps' || ex.m === 'shoulders' ? tr.push : ex.m === 'back' || ex.m === 'biceps' || ex.m === 'traps' || ex.m === 'forearms' ? tr.pull : ex.m === 'core' ? tr.core : tr.legs;
      if (pt === 0 && sets > 2 && !ex.timed) sets -= 1;
      if (pt === 3 && comp && sets < 5 && !ex.timed) sets += 1;
    }
    if (ex.timed && !(tr && ex.needs.length === 0 && fm != null)) { reps = ex.id === 'wall_sit' ? '30-45 s' : '20-40 s'; }
    if (ex.timed) rest = Math.min(rest, 60);
    if (ex.cardio) { reps = '20-30 s'; rest = 45; }
    if (p.restPref === 'short') rest = Math.max(20, Math.round(rest * 0.75 / 5) * 5);
    else if (p.restPref === 'long' && !ex.cardio) rest = Math.min(240, Math.round(rest * 1.25 / 5) * 5);
    var rir = ex.timed || ex.cardio ? null : (beg || young) ? 3 : (goal === 'strength' && comp) ? 2 : comp ? 2 : 1;
    if (rir != null && p.fit && p.fit.sleepH != null && p.fit.sleepH < 6) rir = Math.min(4, rir + 1);
    return { sets: sets, reps: reps, rest: rest, rir: rir };
  }

  F.schemeFor = scheme;
  F.LVL_MAX = LVL_MAX;

  function allowed(ex, p) {
    if (!F.hasEquip(ex, p.equipment || [])) return false;
    if ((p.dislikes || []).indexOf(ex.id) !== -1) return false;
    var lim = p.limits || [];
    for (var i = 0; i < ex.stress.length; i++) if (lim.indexOf(ex.stress[i]) !== -1) return false;
    return true;
  }
  F.exerciseAllowed = allowed;

  /* When a muscle has no usable exercise (for example knees to avoid and no equipment),
     fall back to related muscles so the session is not left short. */
  var RELATED = {
    quads: ['glutes', 'hamstrings', 'calves'], hamstrings: ['glutes', 'calves'], glutes: ['hamstrings'],
    chest: ['triceps', 'shoulders'], shoulders: ['triceps', 'chest'], back: ['core'],
    biceps: ['back'], triceps: ['chest', 'shoulders'], calves: ['glutes'], core: ['back'], traps: ['shoulders', 'back'], forearms: ['biceps', 'back']
  };

  var EXOTIC = /thruster|pullover|renegade|archer|clean|snatch|arnold|hammer_pinch|upright|single_arm|one_arm|jefferson|zercher|good_morning|tuck|pistol|handstand|planche|muscle_up/;
  var STAPLE = /(^|_)(squat|goblet|press|bench|row|deadlift|rdl|pullup|chinup|lunge|dip|thrust|bridge)(_|$)/;

  function hashStr(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }

  function pick(slot, p, used, usedInWorkout, seed, base) {
    var favs = F.store.get().favorites;
    var maxLvl = LVL_MAX[F.effExp(p)] || 2;
    var goal = p.primaryGoal || 'fitness';
    var cp = p.fit && p.fit.cardio, cardioOk = cp === 'none' ? false : cp === 'lots' ? true : (goal === 'endurance' || goal === 'fatloss' || goal === 'fitness');
    var cond = slot.want === 'cond';
    if (cond && cp === 'none') return null;
    /* Conditioning is its own block at the end of a session, so the strength slots skip cardio moves
       (unless nothing else fits that muscle, and the person has not turned cardio off). */
    function find(m, strictPat, mode) {
      return F.EXERCISES.filter(function (ex) {
        return (m === '*' || ex.m === m) && allowed(ex, p) && usedInWorkout.indexOf(ex.id) === -1 &&
          (!slot.pat || !strictPat || ex.pat === slot.pat) && (cond ? !!ex.cardio : mode === 'any' ? (cardioOk || !ex.cardio) : !ex.cardio);
      });
    }
    function gather(mode) {
      var c = find(slot.m, true, mode);
      if (!c.length && slot.pat && !slot.strict) c = find(slot.m, false, mode);
      if (!c.length && !slot.strict && slot.m !== '*') {
        var rel = RELATED[slot.m] || [];
        for (var r = 0; r < rel.length && !c.length; r++) c = find(rel[r], false, mode);
      }
      return c;
    }
    var cands = gather('strict');
    if (!cands.length && !cond) cands = gather('any');
    if (!cands.length) return null;
    if (slot.want && !cond) {                                // the plan's mix decides bodyweight or weights, when it can
      var wanted = cands.filter(function (ex) { return F.methodOf(ex) === slot.want; });
      if (wanted.length) cands = wanted;
    }
    function score(ex) {
      var s = 0;
      s += (used[ex.id] || 0) * 4;                           // prefer variety across the week
      s += ex.lvl > maxLvl ? (ex.lvl - maxLvl) * 20 : 0;     // avoid exercises above the user's level
      s += ex.lvl < maxLvl && F.effExp(p) !== 'beginner' ? (maxLvl - ex.lvl) * 1 : 0;
      if (slot.t === 'compound' && ex.type !== 'compound') s += 8;
      if (slot.t === 'iso' && ex.type !== 'iso') s += 8;
      /* The goal shapes which kind of move suits it, on top of the method mix. */
      if (goal === 'strength') { if (ex.type === 'iso' && slot.t !== 'iso') s += 6; else if (ex.type === 'compound' && F.methodOf(ex) === 'weights') s -= 2; }
      else if (goal === 'endurance') { if (ex.type === 'compound') s -= 1; }
      else if (goal === 'fatloss') { if (slot.t === 'any' && ex.type === 'compound') s -= 2; }
      else if (goal === 'athletic') { if (/split|lunge|single|one_arm|step_up|carry|row|pull|chin|dip|jump|bound|swing|clean|thrust|crawl|squat/.test(ex.id)) s -= 3; }
      if (slot.main && goal !== 'athletic') { if (EXOTIC.test(ex.id)) s += 5; if (STAPLE.test(ex.id)) s -= 2; }   // the first lifts of a session are the classic ones
      if (cond && (slot.avoidM || []).indexOf(ex.m) !== -1) s += 6;                // spread conditioning over different body parts
      if (ex.id === 'floor_db_press' && (p.equipment || []).indexOf('bench') !== -1) s += 3;
      var tr = F.fitTiers(p);
      if (tr) {
        var pt = ex.m === 'chest' || ex.m === 'triceps' || ex.m === 'shoulders' ? tr.push : ex.m === 'back' || ex.m === 'biceps' || ex.m === 'traps' || ex.m === 'forearms' ? tr.pull : ex.m === 'core' ? tr.core : tr.legs;
        if (ex.id === 'pushup' && tr.push === 0) s += 30;                  // cannot do 5 full push-ups yet: use incline
        if (ex.id === 'incline_pushup' && tr.push >= 2) s += 6;
        if (ex.id === 'pushup' && tr.push === 3) s += 3;
        if (ex.id === 'pullup' && tr.pull === 0) s += 30;
        if (ex.id === 'bodyweight_squat' && tr.legs === 3 && F.methodOf(ex) === 'cali' && slot.want === 'weights') s += 3;
        if (pt === 0 && ex.lvl > 1) s += 6;
      }
      if (favs.indexOf(ex.id) !== -1) s -= 8;
      if (base) s += hashStr(ex.id + base) % 4;              // regenerate gives a different mix
      return s;
    }
    cands.sort(function (a, b) { return score(a) - score(b); });
    var best = score(cands[0]);
    var pool = cands.filter(function (c) { return score(c) === best; });
    return pool[(seed || 0) % pool.length];
  }

  function estMinutes(ex) {
    var secs = 0;
    ex.forEach(function (e) {
      var work = /s$/.test(e.reps) ? 35 : 40;
      secs += e.sets * (work + e.rest) + 45;
    });
    return Math.round((secs + 300) / 60); // includes ~5 min warm-up
  }
  F.estMinutes = estMinutes;


  /* Fit a session to the chosen length: add exercises for muscles it already trains, then tune sets. */
  F.fitToDuration = function (chosen, p, minutes, seed, used, share, progTally) {
    used = used || {};
    share = share || F.planMix(p);
    var target = minutes - 2, cap = 12;
    var inW = chosen.map(function (e) { return e.exId; });
    var guard = 0;
    while (estMinutes(chosen) < target - 5 && chosen.length < cap && guard++ < 20) {
      var cnt = {}; chosen.forEach(function (e) { var m = F.EX[e.exId].m; cnt[m] = (cnt[m] || 0) + 1; });
      var ms = Object.keys(cnt).sort(function (a, b) { return cnt[a] - cnt[b]; });
      var ex = null, tally = progTally || { cali: 0, weights: 0 };
      if (!progTally) chosen.forEach(function (e) { var k = F.methodOf(F.EX[e.exId]); if (k !== 'cond') tally[k]++; });
      var want = wantMethod(share, tally, (seed || 0) + guard);
      for (var i = 0; i < ms.length && !ex; i++) ex = pick({ m: ms[i], t: 'any', want: want }, p, used, inW, (seed || 0) + guard, seed || 0);
      if (!ex) break;
      inW.push(ex.id); used[ex.id] = (used[ex.id] || 0) + 1;
      var mk = F.methodOf(ex); if (progTally && mk !== 'cond') progTally[mk]++;
      var sc = scheme(p, ex, chosen.length);
      chosen.push({ exId: ex.id, sets: sc.sets, reps: sc.reps, rest: sc.rest, rir: sc.rir });
    }
    function capOf(e) { var x = F.EX[e.exId]; return x.cardio ? 3 : x.type === 'compound' ? 5 : 4; }
    guard = 0;
    while (estMinutes(chosen) < target - 2 && guard++ < 60) {
      var c = chosen.filter(function (e) { return e.sets < capOf(e); }).sort(function (a, b) { return a.sets - b.sets; })[0];
      if (!c) break; c.sets += 1;
    }
    guard = 0;
    while (estMinutes(chosen) > target + 3 && guard++ < 60) {
      var d = chosen.filter(function (e) { return e.sets > 2; }).sort(function (a, b) { return b.sets - a.sets; })[0];
      if (d) { d.sets -= 1; continue; }
      if (chosen.length > 3) chosen.pop(); else break;
    }
    return chosen;
  };

  var WARMUP = [
    '3 to 5 minutes of easy movement: marching on the spot, jumping jacks or skipping.',
    'Arm circles and hip circles, 10 each way.',
    'Before your first exercise, do 1 or 2 light sets of it with a weight you could lift 15 times.'
  ];
  var COOLDOWN = [
    'Walk slowly for 2 minutes to bring your breathing down.',
    'Hold a gentle stretch for each muscle you trained, 20 to 30 seconds. Stretch only to mild tension, never pain.'
  ];

  F.WARMUP = WARMUP;
  F.COOLDOWN = COOLDOWN;

  /* Warm-up and cool-down that fit THIS session: mobility for the areas it trains, more of it when the goal is athletic. */
  var MOB_UP = {
    lower: 'Hip mobility: 8 slow bodyweight squats pausing 2 seconds at the bottom, then 8 leg swings each side.',
    push: 'Shoulder mobility: 10 arm circles each way, then 8 wall slides.',
    pull: 'Upper-back mobility: 8 cat-cows, then 8 thoracic rotations each side.',
    core: 'Trunk wake-up: 20 seconds of dead bug, then 20 seconds of a gentle plank.'
  };
  var MOB_DOWN = { quads: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', calves: 'calves', chest: 'chest', shoulders: 'shoulders', back: 'upper back', biceps: 'biceps', triceps: 'triceps', core: 'abs and hips', traps: 'neck and traps', forearms: 'forearms' };
  function prepFor(p, exs) {
    var ms = musclesOf(exs), groups = [], goal = p.primaryGoal, deep = goal === 'athletic' || goal === 'endurance';
    ms.forEach(function (m) {
      var g = /quads|hamstrings|glutes|calves/.test(m) ? 'lower' : /chest|shoulders|triceps/.test(m) ? 'push' : /back|biceps|traps|forearms/.test(m) ? 'pull' : 'core';
      if (groups.indexOf(g) === -1) groups.push(g);
    });
    var warm = WARMUP.slice(0, 2).concat(groups.slice(0, deep ? 3 : 2).map(function (g) { return MOB_UP[g]; }));
    var heavy = exs.some(function (e) { return F.methodOf(F.EX[e.exId]) === 'weights'; });
    warm.push(heavy ? WARMUP[2] : 'Before your first exercise, do 1 easy set of it with fewer reps than planned, moving slowly.');
    var names = ms.slice(0, 5).map(function (m) { return MOB_DOWN[m] || m; });
    var cool = [COOLDOWN[0], 'Hold a gentle stretch for each area you trained (' + names.join(', ') + '), 20 to 30 seconds each. Stretch only to mild tension, never pain.'];
    if (deep) cool.push('Finish with 2 minutes of easy hip and shoulder mobility: slow lunges with a reach overhead, then arm circles.');
    return { warmup: warm, cooldown: cool };
  }
  F.prep = prepFor;

  /* The real split of a finished program, by exercise count: { cali, weights, cond } as whole percentages. */
  F.programMix = function (prog) {
    var c = { cali: 0, weights: 0, cond: 0 }, tot = 0;
    (prog.workouts || []).forEach(function (w) { (w.exercises || []).forEach(function (e) { var x = F.EX[e.exId]; if (x) { c[F.methodOf(x)]++; tot++; } }); });
    if (!tot) return { cali: 0, weights: 0, cond: 0 };
    var o = { cali: Math.round(c.cali / tot * 100), weights: Math.round(c.weights / tot * 100), cond: Math.round(c.cond / tot * 100) };
    var diff = 100 - o.cali - o.weights - o.cond, big = o.cali >= o.weights && o.cali >= o.cond ? 'cali' : o.weights >= o.cond ? 'weights' : 'cond';
    o[big] += diff; return o;
  };
  /* For plans that came from the AI: says what is wrong with the balance, or '' when it is fine. Used to ask the AI once more. */
  F.mixProblem = function (prog, p) {
    var m = prog.mix || F.programMix(prog), e = F.planMix(p), out = [];
    ['cali', 'weights', 'cond'].forEach(function (k) {
      if (e[k] >= 0.15 && m[k] < 5) out.push('it used almost no ' + METHOD_LABEL[k] + ' work');
      else if (m[k] >= 90 && e[k] < 0.7) out.push('it was almost entirely ' + METHOD_LABEL[k] + ' work');
    });
    return out.join(' and ');
  };
  /* A standard 4-week progression for plans that did not come with one from the AI. Plain advice by goal and level. */
  F.progressionFor = function (p) {
    var goal = p.primaryGoal, beg = F.effExp(p) === 'beginner';
    if (goal === 'strength') return [
      'Week 1: Pick weights that leave 2 or 3 reps in reserve on every set. Write down the weight and reps.',
      'Week 2: Add a little weight to the main lifts whenever you hit the top of the rep range on every set.',
      'Week 3: Add weight again, and take your last set of each main lift to 1 rep in reserve.',
      'Week 4: Lighter week. Keep the weights, do about two thirds of the sets, then start the next block heavier.'];
    if (goal === 'endurance') return [
      'Week 1: Keep a steady pace and leave 3 reps in reserve. Finish every session feeling you could do more.',
      'Week 2: Add 2 to 3 reps to each set, or 5 to 10 seconds to timed work.',
      'Week 3: Keep the reps and cut rest by 10 to 15 seconds.',
      'Week 4: Lighter week with the same exercises and about two thirds of the sets. Then repeat with a faster pace.'];
    if (goal === 'fatloss' || goal === 'fitness' || goal === 'maintain' || goal === 'habit') return [
      'Week 1: Learn the moves and finish every session. Leave 2 to 3 reps in reserve and write your reps down.',
      'Week 2: Add 1 to 2 reps to each set, or a little weight.',
      'Week 3: Keep the reps and shorten rest by 10 to 15 seconds so the session works harder in the same time.',
      'Week 4: Lighter week with about two thirds of the sets. Then start again slightly harder.'];
    return [
      beg ? 'Week 1: Learn the movements. Pick weights or variations that leave 3 reps in reserve and write your reps down.' : 'Week 1: Start with weights that leave 2 to 3 reps in reserve on every set. Write down the weight and reps.',
      'Week 2: When you reach the top of the rep range on every set, add a little weight. Otherwise add 1 to 2 reps.',
      'Week 3: Repeat the same idea and take the last set of each main exercise to 1 rep in reserve. Add one set to your weakest muscle if you recover well.',
      'Week 4: Lighter week. Keep the weights, do about two thirds of the sets, then start the next block heavier.'];
  };
  /* One honest paragraph on how the plan was balanced. Percentages are counted from the plan, not promised. */
  F.mixNote = function (prog, p, why) {
    var m = prog.mix || F.programMix(prog), parts = ['cali', 'weights', 'cond'].filter(function (k) { return m[k] > 0; }).map(function (k) { return m[k] + '% ' + METHOD_LABEL[k]; });
    var out = 'Training mix for ' + (F.goalLabel(p.primaryGoal) || 'your goal').toLowerCase() + ': ' + parts.join(', ') + ', with mobility in every warm-up and cool-down.';
    if (why && why.length) out += ' ' + why.slice(0, 3).join(' ');
    return out;
  };

  function musclesOf(exs) {
    var seen = [];
    exs.forEach(function (e) { var m = F.EX[e.exId].m; if (seen.indexOf(m) === -1) seen.push(m); });
    return seen;
  }

  F.musclesOf = musclesOf;

  /* Build a full program from a profile. opts.seed rotates between equally good choices
     so that regenerating gives a different but still valid plan. */
  F.generateProgram = function (p, opts) {
    opts = opts || {};
    var seed = opts.seed || 0;
    var days = (p.days && p.days.length ? p.days.slice().sort() : [0, 2, 4]);
    var n = days.length;
    var rec = F.recommendSplit(p);
    var split = p.splitPref && p.splitPref !== 'auto' ? p.splitPref : rec.split;
    var types = seq(split, n);
    var target = (p.duration || 45) - 3;               // minutes to fill, warm-up included
    var perSessionCap = 12;
    var used = {};
    var counts = {};
    var workouts = [];
    var priority = p.priority || [];
    var mix = F.planMix(p), cp = p.fit && p.fit.cardio;
    var tally = { cali: 0, weights: 0 };            // strength moves chosen so far in the whole week, so the week adds up to the plan

    types.forEach(function (type, i) {
      counts[type] = (counts[type] || 0) + 1;
      var slots = SLOTS[type].slice();
      // Extra work for priority muscles that this day already trains.
      var present = {};
      slots.forEach(function (s) { present[s.m] = (present[s.m] || 0) + 1; });
      priority.forEach(function (m) {
        if (!present[m] || present[m] >= 3) return;
        // On pull days the extra shoulder work must be rear-delt work, never presses or raises.
        slots.push({ m: m, t: 'iso', pat: type === 'pull' && m === 'shoulders' ? 'pull' : undefined, strict: true });
      });
      var first = slots.shift();
      var byPri = function (a, b) { return (priority.indexOf(b.m) !== -1 ? 1 : 0) - (priority.indexOf(a.m) !== -1 ? 1 : 0); };
      /* Every muscle this day trains gets one exercise before any muscle gets a second one,
         so a short session never drops arms, calves or core. Repeats come after, priority muscles first. */
      var seenM = {}; seenM[first.m] = true;
      var firsts = [], repeats = [];
      slots.forEach(function (sl) { if (seenM[sl.m]) repeats.push(sl); else { seenM[sl.m] = true; firsts.push(sl); } });
      var priFirsts = firsts.filter(function (sl) { return priority.indexOf(sl.m) !== -1; });
      var restFirsts = firsts.filter(function (sl) { return priority.indexOf(sl.m) === -1; });
      var priRepeats = repeats.filter(function (sl) { return priority.indexOf(sl.m) !== -1; });
      var otherRepeats = repeats.filter(function (sl) { return priority.indexOf(sl.m) === -1; });
      /* Priority muscles get a second exercise; the smaller muscles rotate between days so each still gets trained during the week. */
      var SMALL = { biceps: 1, triceps: 1, calves: 1, core: 1, traps: 1, forearms: 1 };
      var bigFirsts = restFirsts.filter(function (sl) { return !SMALL[sl.m]; });
      var smallFirsts = restFirsts.filter(function (sl) { return SMALL[sl.m]; });
      var rot = smallFirsts.length ? (counts[type] - 1) % smallFirsts.length : 0;
      var smalls = smallFirsts.slice(rot).concat(smallFirsts.slice(0, rot));
      /* Weave the small muscles in among the big lifts so even a 5 or 6 exercise day reaches them. */
      restFirsts = bigFirsts.slice(0, 2).concat(smalls.slice(0, 1), bigFirsts.slice(2, 4), smalls.slice(1, 2), bigFirsts.slice(4), smalls.slice(2));
      slots = [first].concat(priFirsts, priRepeats.slice(0, 1), restFirsts, priRepeats.slice(1), otherRepeats);
      var share = sessionMix(mix, i, n);
      var chosen = [], inWorkout = [];
      var wantFin = cp !== 'none' && share.cond >= 0.06;
      var finMin = wantFin ? 4 : 0;                      // keep room for the conditioning block
      for (var k = 0; k < slots.length && chosen.length < perSessionCap; k++) {
        if (chosen.length >= 3 && estMinutes(chosen) + finMin >= target + 2) break;
        var want = wantMethod(share, tally, seed + i + k);
        var sl = { m: slots[k].m, t: slots[k].t, pat: slots[k].pat, strict: slots[k].strict, want: want, main: k < 2 };
        var ex = pick(sl, p, used, inWorkout, seed + i + k, seed);
        if (!ex) continue;
        inWorkout.push(ex.id);
        used[ex.id] = (used[ex.id] || 0) + 1;
        var mk = F.methodOf(ex); if (mk !== 'cond') tally[mk]++;
        var sc = scheme(p, ex, chosen.length);
        chosen.push({ exId: ex.id, sets: sc.sets, reps: sc.reps, rest: sc.rest, rir: sc.rir });
      }
      /* Conditioning: a block at the end, sized so it is this session's share of the exercises. Each move works a different area. */
      var nCond = wantFin ? Math.max(1, Math.round(share.cond * chosen.length / (1 - share.cond))) : 0;
      nCond = Math.min(nCond, (p.duration || 45) < 25 ? 1 : mix.goal === 'endurance' ? 4 : 3);
      var fin = [], finM = [];
      for (var q = 0; q < nCond; q++) {
        var cx = pick({ m: '*', t: 'any', want: 'cond', avoidM: finM }, p, used, inWorkout, seed + i + q, seed);
        if (!cx) break;
        inWorkout.push(cx.id); finM.push(cx.m); used[cx.id] = (used[cx.id] || 0) + 1;
        var cs = scheme(p, cx);
        fin.push({ exId: cx.id, sets: cs.sets, reps: cs.reps, rest: cs.rest, rir: cs.rir });
      }
      chosen = chosen.concat(fin);
      F.fitToDuration(chosen, p, p.duration || 45, seed + i, used, share, tally);
      // Compounds first, then isolation, then the conditioning block, keeping slot order inside each group.
      chosen.sort(function (a, b) {
        var xa = F.EX[a.exId], xb = F.EX[b.exId];
        var ta = xa.cardio ? 2 : xa.type === 'compound' ? 0 : 1, tb = xb.cardio ? 2 : xb.type === 'compound' ? 0 : 1;
        return ta - tb;
      });
      var letter = String.fromCharCode(64 + counts[type]);
      var muscles = musclesOf(chosen);
      workouts.push({
        id: 'w' + (i + 1),
        name: TYPE_NAME[type] + (types.filter(function (t) { return t === type; }).length > 1 ? ' ' + letter : ''),
        type: type,
        dayIdx: days[i],
        muscles: muscles,
        exercises: chosen,
        warmup: prepFor(p, chosen).warmup,
        cooldown: prepFor(p, chosen).cooldown
      });
    });

    var prog = {
      createdAt: Date.now(),
      seed: seed,
      split: split,
      splitReason: p.splitPref && p.splitPref !== 'auto' ? 'You chose this split.' : rec.reason,
      levelNote: F.fitNote(p),
      workouts: workouts
    };
    prog.mix = F.programMix(prog);
    prog.progression = F.progressionFor(p);
    prog.mixNote = F.mixNote(prog, p, mix.why);
    return prog;
  };

  /* Replace one exercise with a similar one the user can do. Returns the new id or null. */
  F.replaceExercise = function (program, workoutId, index, p) {
    var w = program.workouts.filter(function (x) { return x.id === workoutId; })[0];
    if (!w) return null;
    var cur = F.EX[w.exercises[index].exId];
    var inWorkout = w.exercises.map(function (e) { return e.exId; });
    var maxLvl = LVL_MAX[F.effExp(p)] || 2;
    var cands = F.EXERCISES.filter(function (ex) {
      return ex.id !== cur.id && ex.m === cur.m && allowed(ex, p) && inWorkout.indexOf(ex.id) === -1;
    });
    if (!cands.length) return null;
    function score(ex) {
      var s = 0;
      if (ex.pat !== cur.pat) s += 4;
      if (ex.type !== cur.type) s += 3;
      if (ex.lvl > maxLvl) s += 10;
      s += Math.abs(ex.lvl - cur.lvl);
      return s;
    }
    cands.sort(function (a, b) { return score(a) - score(b); });
    var best = score(cands[0]);
    var pool = cands.filter(function (c) { return score(c) === best; });
    var chosen = pool[(w.exercises[index].swaps || 0) % pool.length];
    var sc = scheme(p, chosen);
    w.exercises[index] = { exId: chosen.id, sets: sc.sets, reps: sc.reps, rest: sc.rest, rir: sc.rir, swaps: (w.exercises[index].swaps || 0) + 1 };
    w.muscles = musclesOf(w.exercises);
    return chosen.id;
  };

  /* Swap out exercises that need equipment the person did not tick (for example backpack moves in plans made
     before "Loaded backpack" became an option). Returns how many were changed. Safe to call any time. */
  F.fixPlanEquipment = function () {
    var st = F.store.get(), p = st.profile, prog = st.program;
    if (!p || !prog || !prog.workouts) return 0;
    var changed = 0;
    prog.workouts.forEach(function (w) {
      for (var i = w.exercises.length - 1; i >= 0; i--) {
        var ex = F.EX[w.exercises[i].exId];
        if (!ex || F.hasEquip(ex, p.equipment || [])) continue;
        var keep = w.exercises[i].swaps || 0;
        var id = F.replaceExercise(prog, w.id, i, p);
        if (id) { w.exercises[i].swaps = keep; changed++; }
        else if (w.exercises.length > 3) { w.exercises.splice(i, 1); changed++; }
      }
    });
    if (changed) { F.commit(function () { /* program edited in place */ }); F.toast('Swapped ' + changed + ' exercise' + (changed === 1 ? '' : 's') + ' that needed equipment you did not pick.'); }
    return changed;
  };

  /* Alternatives to show on an exercise page. */
  F.alternatives = function (ex, p) {
    var owned = p ? p.equipment || [] : [];
    return F.EXERCISES.filter(function (o) { return o.id !== ex.id && o.m === ex.m; })
      .map(function (o) { return { ex: o, ok: F.hasEquip(o, owned), n: o.needs.length }; })
      .sort(function (a, b) { return (b.ok - a.ok) || (a.n - b.n); })
      .slice(0, 5);
  };

  /* A shorter version of a workout that keeps the main lifts. */
  F.shorten = function (w, minutes) {
    var exs = w.exercises.map(function (e) { return Object.assign({}, e); });
    while (exs.length > 2 && estMinutes(exs) > minutes) exs.pop();
    if (estMinutes(exs) > minutes) exs.forEach(function (e) { if (e.sets > 2) e.sets -= 1; });
    return exs;
  };

  /* Suggest what to do next time for an exercise, based on recorded sets. */
  F.progression = function (exId, planned, p) {
    var ex = F.EX[exId];
    var sess = F.store.get().sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; });
    var hist = [];
    for (var i = 0; i < sess.length && hist.length < 3; i++) {
      var sets = sess[i].sets.filter(function (s) { return s.exId === exId && s.done; });
      if (sets.length) hist.push({ sets: sets, feel: sess[i].feel });
    }
    if (!hist.length) {
      var weighted = ['dumbbells', 'barbell', 'machines', 'cables'].some(function (n) { return ex.needs.indexOf(n) !== -1; });
      return { kind: 'start', text: weighted ? 'No history yet. Start light: choose a weight where the last 2 reps of each set feel challenging but your form stays clean.' : 'No history yet. Aim for the top of the rep range with clean form, then build up.' };
    }
    var top = parseTop(planned.reps);
    var needed = p.experience === 'advanced' ? 2 : 1;
    var last = hist[0];
    var maxW = Math.max.apply(null, last.sets.map(function (s) { return s.weight || 0; }));
    function hit(h) {
      return h.sets.length >= planned.sets && h.sets.every(function (s) { return s.reps >= top; });
    }
    var recentHits = hist.slice(0, needed).length === needed && hist.slice(0, needed).every(hit);
    var unit = F.wLabel();
    if (last.feel === 'hard') {
      return { kind: 'hold', weight: maxW, text: 'Your last session felt hard, so repeat ' + (maxW ? F.fmtW(maxW) : 'the same load') + ' and focus on clean reps before increasing.' };
    }
    if (recentHits) {
      var inc = ex.needs.indexOf('barbell') !== -1 ? (ex.pat === 'legs' ? 5 : 2.5) : ex.needs.indexOf('dumbbells') !== -1 ? 2 : 0;
      if (p.age && p.age < 18) inc = Math.min(inc, 2);
      if (inc && maxW) {
        return { kind: 'up', weight: maxW + inc, text: 'You reached ' + top + ' reps on every set at ' + F.fmtW(maxW) + '. Try ' + F.fmtW(maxW + inc) + ' next, and stay at the lower end of the rep range.' };
      }
      return { kind: 'up', text: 'You reached the top of the rep range on every set. Slow the lowering phase, add a rep, or try a harder variation' + (ex.hard ? ' (' + F.EX[ex.hard].name + ')' : '') + '.' };
    }
    return { kind: 'hold', weight: maxW, text: 'Last time: ' + (maxW ? F.fmtW(maxW) : 'bodyweight') + '. Aim for ' + top + ' reps on every set before adding weight.' };
  };
})();
