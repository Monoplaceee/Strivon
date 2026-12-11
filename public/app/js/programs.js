/* Challenge programs: multi-exercise daily plans (30 days, then a harder 60-day level) that are built for the person.
   The plan uses their fitness test, level, equipment, limits, goal, age and session length, and is saved when they start. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});

  var PROGRAMS = {
    abs: {
      id: 'abs', name: 'Six-Pack Abs', tag: 'Core strength and definition', color: ['#3A121B', '#171A20'], focus: 'core', sig: 'bicycle_crunch',
      blurb: 'A different core session every day: upper abs, lower abs, obliques, stability and power. Strong abs show when body fat comes down, so pair it with good food.',
      bench: ['plank', 'hollow_hold', 'boat_hold', 'situp'], benchLabel: 'Plank hold',
      cats: {
        up: ['crunch', 'cross_crunch', 'toe_touch', 'situp', 'sit_up_twist', 'v_up', 'jackknife_situp'],
        low: ['reverse_crunch', 'leg_raise', 'flutter_kick', 'scissor_kick', 'lying_hip_raise', 'seated_knee_tuck', 'hanging_knee_raise', 'hanging_leg_raise', 'dead_bug'],
        obl: ['russian_twist', 'heel_tap', 'oblique_crunch', 'bicycle_crunch', 'standing_bicycle', 'side_plank', 'side_plank_hip_dip', 'plank_hip_twist', 'windshield_wiper', 'thread_the_needle_plank', 'standing_knee_to_elbow'],
        stab: ['plank', 'plank_up_down', 'plank_shoulder_tap', 'plank_reach', 'hollow_hold', 'hollow_rock', 'boat_hold', 'bird_dog', 'bear_hold', 'plank_leg_lift', 'l_sit_hold', 'tuck_hold_floor'],
        pow: ['mountain_climber', 'cross_body_mountain_climber', 'plank_jack', 'bear_crawl', 'burpee', 'high_knees', 'crab_toe_touch', 'sprawl']
      },
      types: [
        { n: 'Upper abs', seq: ['up', 'up', 'stab', 'up', 'obl', 'up', 'low', 'stab', 'up', 'obl'] },
        { n: 'Lower abs', seq: ['low', 'low', 'stab', 'low', 'up', 'low', 'obl', 'stab', 'low', 'up'] },
        { n: 'Obliques and waist', seq: ['obl', 'obl', 'stab', 'obl', 'up', 'obl', 'low', 'stab', 'obl', 'up'] },
        { n: 'Plank power', seq: ['stab', 'stab', 'pow', 'stab', 'obl', 'stab', 'pow', 'low', 'stab', 'up'] },
        { n: 'Full core burn', seq: ['up', 'low', 'obl', 'stab', 'up', 'low', 'obl', 'stab', 'pow', 'up'] },
        { n: 'Core and cardio', seq: ['pow', 'up', 'pow', 'low', 'pow', 'obl', 'stab', 'pow', 'up', 'low'] }
      ]
    },
    body: {
      id: 'body', name: 'Total Body Shred', tag: 'Build muscle, burn fat', color: ['#2C1419', '#171A20'], focus: 'all', sig: 'burpee',
      blurb: 'Push, pull, legs, core and cardio in short circuits. A little of everything every day, so the whole body gets stronger and leaner.',
      bench: ['pushup', 'knee_pushup', 'wall_pushup'], benchLabel: 'Push-ups',
      cats: {
        push: ['pushup', 'wide_pushup', 'diamond_pushup', 'incline_pushup', 'knee_pushup', 'spiderman_pushup', 'pike_pushup', 'tempo_pushup', 'archer_pushup', 'close_grip_pushup', 'db_bench_press', 'floor_db_press', 'db_shoulder_press'],
        legs: ['bodyweight_squat', 'sumo_squat', 'split_squat', 'forward_lunge', 'reverse_lunge', 'jump_squat', 'lateral_lunge', 'walking_lunge', 'goblet_squat', 'step_up', 'pause_squat'],
        pull: ['superman', 'prone_y_raise', 'swimmer', 'reverse_snow_angel', 'back_widow', 'inverted_row_bar', 'pullup', 'chinup', 'db_row', 'band_row', 'prone_t_raise'],
        glute: ['glute_bridge', 'single_leg_bridge', 'donkey_kick', 'frog_pump', 'bridge_march', 'good_morning_bw', 'curtsy_lunge', 'standing_kickback'],
        core: ['plank', 'bicycle_crunch', 'dead_bug', 'russian_twist', 'bird_dog', 'reverse_crunch', 'plank_shoulder_tap', 'leg_raise', 'hollow_hold'],
        cardio: ['jumping_jack', 'high_knees', 'burpee', 'squat_thrust', 'mountain_climber', 'skater_hop', 'butt_kicks', 'star_jump', 'march_in_place', 'step_touch']
      },
      types: [
        { n: 'Upper body and core', seq: ['push', 'pull', 'push', 'core', 'pull', 'push', 'core', 'cardio', 'pull', 'core'] },
        { n: 'Legs and cardio', seq: ['legs', 'glute', 'legs', 'cardio', 'glute', 'legs', 'cardio', 'core', 'legs', 'glute'] },
        { n: 'Full-body circuit', seq: ['legs', 'push', 'pull', 'core', 'glute', 'cardio', 'push', 'legs', 'core', 'pull'] },
        { n: 'Push and pull', seq: ['push', 'pull', 'push', 'pull', 'core', 'push', 'pull', 'cardio', 'push', 'pull'] },
        { n: 'Burn day', seq: ['cardio', 'legs', 'cardio', 'push', 'cardio', 'core', 'cardio', 'glute', 'cardio', 'pull'] },
        { n: 'Strength and core', seq: ['legs', 'push', 'glute', 'pull', 'core', 'legs', 'push', 'core', 'pull', 'glute'] }
      ]
    },
    arms: {
      id: 'arms', name: 'Arms and Shoulders', tag: 'Bigger, stronger arms', color: ['#341119', '#1D2129'], focus: 'push', sig: 'diamond_pushup',
      blurb: 'Triceps, biceps and shoulders every day, with chest and back support. Needs no equipment, but uses dumbbells, bands or a bar when you have them.',
      bench: ['pushup', 'knee_pushup', 'wall_pushup'], benchLabel: 'Push-ups',
      cats: {
        tri: ['diamond_pushup', 'close_grip_pushup', 'floor_dip', 'bench_dip', 'sphinx_pushup', 'plank_up_down', 'wall_triceps_extension', 'self_resisted_triceps', 'bodyweight_skullcrusher', 'db_overhead_triceps', 'band_overhead_triceps', 'db_triceps_kickback', 'triceps_pushdown'],
        bi: ['self_resisted_curl', 'self_resisted_hammer_curl', 'isometric_curl', 'doorframe_curl', 'chinup', 'chinup_hold', 'negative_chinup', 'db_curl', 'hammer_curl', 'band_curl', 'backpack_curl', 'db_concentration_curl'],
        sh: ['pike_pushup', 'pike_hold', 'pike_shoulder_tap', 'hindu_pushup', 'lateral_raise_isometric', 'front_raise_isometric', 'db_lateral_raise', 'band_lateral_raise', 'db_shoulder_press', 'backpack_overhead_press', 'arm_circles', 'elevated_pike_pushup'],
        chest: ['pushup', 'wide_pushup', 'archer_pushup', 'incline_pushup', 'knee_pushup', 'tempo_pushup', 'hand_release_pushup', 'isometric_chest_press', 'db_bench_press', 'floor_db_press'],
        back: ['prone_y_raise', 'prone_t_raise', 'prone_w_raise', 'reverse_snow_angel', 'band_pull_apart', 'pullup', 'inverted_row_bar', 'db_row', 'band_row', 'back_widow']
      },
      types: [
        { n: 'Triceps and chest', seq: ['tri', 'chest', 'tri', 'chest', 'sh', 'tri', 'back', 'chest', 'tri', 'sh'] },
        { n: 'Biceps and back', seq: ['bi', 'back', 'bi', 'back', 'sh', 'bi', 'back', 'bi', 'tri', 'back'] },
        { n: 'Shoulder day', seq: ['sh', 'sh', 'tri', 'sh', 'back', 'sh', 'bi', 'sh', 'chest', 'back'] },
        { n: 'Push power', seq: ['chest', 'tri', 'sh', 'chest', 'tri', 'sh', 'chest', 'tri', 'bi', 'sh'] },
        { n: 'Arm blast', seq: ['bi', 'tri', 'bi', 'tri', 'sh', 'bi', 'tri', 'sh', 'bi', 'tri'] },
        { n: 'Upper-body mix', seq: ['chest', 'back', 'sh', 'bi', 'tri', 'chest', 'back', 'sh', 'bi', 'tri'] }
      ]
    },
    legs: {
      id: 'legs', name: 'Glutes and Legs', tag: 'Strong legs, shaped glutes', color: ['#28151A', '#171A20'], focus: 'legs', sig: 'reverse_lunge',
      blurb: 'Squat, lunge, hinge and bridge your way to stronger legs and glutes. Calves and balance work keep the lower body in shape.',
      bench: ['wall_sit', 'squat_hold', 'bodyweight_squat'], benchLabel: 'Wall sit',
      cats: {
        quad: ['bodyweight_squat', 'sumo_squat', 'split_squat', 'forward_lunge', 'reverse_lunge', 'pause_squat', 'squat_pulse', 'tempo_squat', 'jump_squat', 'step_up', 'bulgarian_split_squat', 'cossack_squat', 'shrimp_squat', 'goblet_squat', 'backpack_squat', 'wall_sit', 'squat_hold'],
        glute: ['glute_bridge', 'single_leg_bridge', 'donkey_kick', 'fire_hydrant', 'frog_pump', 'bridge_march', 'curtsy_lunge', 'glute_bridge_hold', 'bridge_pulse', 'hip_thrust_bench', 'standing_kickback', 'clamshell', 'side_lying_leg_raise', 'side_step_squat', 'lateral_lunge'],
        ham: ['good_morning_bw', 'single_leg_rdl', 'slider_hamstring_curl', 'hamstring_walkout', 'prone_leg_curl', 'wall_hip_hinge', 'walking_rdl_bw', 'romanian_deadlift', 'backpack_rdl'],
        calf: ['calf_raise', 'single_leg_calf_raise', 'squat_calf_raise', 'heel_drop_calf', 'toe_raise', 'supported_calf_raise'],
        card: ['jump_squat', 'skater_hop', 'high_knees', 'butt_kicks', 'lateral_hop', 'pop_squat', 'march_in_place', 'step_touch', 'broad_jump']
      },
      types: [
        { n: 'Quad and glute strength', seq: ['quad', 'glute', 'quad', 'glute', 'ham', 'quad', 'calf', 'glute', 'quad', 'ham'] },
        { n: 'Glute focus', seq: ['glute', 'glute', 'ham', 'glute', 'quad', 'glute', 'ham', 'glute', 'calf', 'quad'] },
        { n: 'Lunge and balance', seq: ['quad', 'quad', 'glute', 'quad', 'ham', 'quad', 'glute', 'calf', 'quad', 'glute'] },
        { n: 'Hamstrings and hips', seq: ['ham', 'glute', 'ham', 'quad', 'glute', 'ham', 'calf', 'glute', 'ham', 'quad'] },
        { n: 'Leg burn', seq: ['quad', 'card', 'glute', 'card', 'quad', 'ham', 'card', 'glute', 'quad', 'calf'] },
        { n: 'Full lower body', seq: ['quad', 'ham', 'glute', 'calf', 'quad', 'glute', 'ham', 'quad', 'glute', 'calf'] }
      ]
    },
    hiit: {
      id: 'hiit', name: 'Fat-Burn Cardio', tag: 'Boost stamina and burn calories', color: ['#3E1019', '#1D2129'], focus: 'cardio', sig: 'high_knees',
      blurb: 'Interval cardio with short rests that gets your heart rate up. Starts low-impact and builds to harder moves. Needs no equipment and no running shoes.',
      bench: ['jumping_jack', 'march_in_place', 'high_knees'], benchLabel: 'Jumping jacks in 60 seconds',
      cats: {
        low: ['march_in_place', 'step_touch', 'low_impact_jack', 'shadow_boxing', 'squat_punch', 'butt_kicks', 'half_burpee', 'jump_rope_air', 'crab_kick'],
        mid: ['jumping_jack', 'high_knees', 'mountain_climber', 'butt_kicks', 'skater_hop', 'seal_jack', 'plank_jack', 'squat_thrust', 'lateral_shuffle', 'pogo_hop', 'bear_crawl'],
        high: ['burpee', 'squat_thrust', 'jump_squat', 'tuck_jump', 'star_jump', 'sprawl', 'sprint_in_place', 'pop_squat', 'ski_jump', 'jumping_lunge', 'frog_jump', 'cross_body_mountain_climber'],
        str: ['bodyweight_squat', 'pushup', 'reverse_lunge', 'plank', 'glute_bridge', 'bicycle_crunch', 'superman', 'knee_pushup']
      },
      types: [
        { n: 'Steady burn', seq: ['mid', 'low', 'mid', 'str', 'mid', 'low', 'mid', 'str', 'mid', 'low'] },
        { n: 'Interval ladder', seq: ['mid', 'high', 'mid', 'high', 'low', 'mid', 'high', 'mid', 'high', 'low'] },
        { n: 'Cardio and strength', seq: ['mid', 'str', 'high', 'str', 'mid', 'str', 'high', 'str', 'mid', 'str'] },
        { n: 'Sweat session', seq: ['high', 'mid', 'high', 'mid', 'high', 'low', 'high', 'mid', 'high', 'mid'] },
        { n: 'Low-impact burn', seq: ['low', 'mid', 'low', 'str', 'low', 'mid', 'low', 'str', 'low', 'mid'] },
        { n: 'Full-body cardio', seq: ['mid', 'high', 'str', 'mid', 'high', 'str', 'mid', 'high', 'str', 'mid'] }
      ]
    },
    posture: {
      id: 'posture', name: 'Posture and Back', tag: 'Stand taller, move better', color: ['#231719', '#171A20'], focus: 'pull', sig: 'superman',
      blurb: 'Strengthen the upper back, shoulders and core that hold you upright, and loosen tight hips. Ideal if you sit a lot.',
      bench: ['cobra_hold', 'wall_angel', 'superman'], benchLabel: 'Cobra hold',
      cats: {
        back: ['superman', 'prone_y_raise', 'prone_t_raise', 'prone_w_raise', 'swimmer', 'reverse_snow_angel', 'back_widow', 'cobra_hold', 'scapular_squeeze_hold', 'prone_lat_pulldown', 'floor_back_extension', 'band_pull_apart', 'band_face_pull'],
        sh: ['wall_angel', 'wall_slide_press', 'scap_pushup', 'arm_circles', 'towel_lat_pull', 'pull_apart_isometric', 'bent_over_reverse_fly_bw', 'wall_slide_shrug'],
        core: ['bird_dog', 'dead_bug', 'plank', 'side_plank', 'bear_hold', 'hollow_hold', 'pelvic_tilt_hold', 'plank_leg_lift'],
        hips: ['glute_bridge', 'frog_pump', 'bridge_march', 'hip_thrust_hold_core', 'reverse_plank', 'good_morning_bw', 'deep_squat_hold', 'standing_leg_swing', 'wall_hip_hinge']
      },
      types: [
        { n: 'Upper back and shoulders', seq: ['back', 'sh', 'back', 'sh', 'core', 'back', 'sh', 'hips', 'back', 'core'] },
        { n: 'Core stability', seq: ['core', 'back', 'core', 'hips', 'core', 'back', 'core', 'sh', 'core', 'hips'] },
        { n: 'Hips and glutes', seq: ['hips', 'core', 'hips', 'back', 'hips', 'sh', 'hips', 'core', 'back', 'hips'] },
        { n: 'Posture reset', seq: ['sh', 'back', 'hips', 'core', 'sh', 'back', 'hips', 'core', 'back', 'sh'] },
        { n: 'Back strength', seq: ['back', 'back', 'core', 'back', 'sh', 'back', 'hips', 'back', 'core', 'sh'] },
        { n: 'Full posture flow', seq: ['sh', 'back', 'core', 'hips', 'back', 'sh', 'core', 'hips', 'back', 'core'] }
      ]
    }
  };
  F.PROGRAMS = PROGRAMS;
  F.PROGRAM_ORDER = ['abs', 'body', 'arms', 'legs', 'hiit', 'posture'];
  var PHASES = { 30: ['Foundation', 'Build', 'Burn', 'Peak'], 60: ['Foundation', 'Build', 'Burn', 'Peak', 'Power', 'Drive', 'Elite', 'Legend'] };
  F.challengePhase = function (level, day) { var a = PHASES[level] || PHASES[30]; var w = Math.min(a.length - 1, Math.floor((day - 1) / 7)); return a[w]; };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r5(v) { return Math.round(v / 5) * 5; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; }

  /* 0 to 3: how strong this person looks for this program, from their level and fitness test. */
  F.programSkill = function (p, prog) {
    var idx = { beginner: 0, intermediate: 1, advanced: 2 }[F.effExp(p)] || 0, s = idx * 1.5;
    var tr = F.fitTiers ? F.fitTiers(p) : null, t = null;
    if (tr) {
      var f = prog.focus;
      if (f === 'all') { var vs = [tr.push, tr.legs, tr.core].filter(function (x) { return x != null && x >= 0; }); t = vs.length ? vs.reduce(function (a, b) { return a + b; }, 0) / vs.length : null; }
      else t = tr[f];
    }
    if (t != null && t >= 0) s = (s + t) / 2;
    return clamp(Math.round(s), 0, 3);
  };

  F.programFacts = function (p, prog, level) {
    var s = F.programSkill(p, prog), facts = [];
    facts.push(['Starting level', ['Beginner-friendly', 'Steady', 'Strong', 'Advanced'][s]]);
    var eq = (p.equipment || []).length;
    if (F.goalMod && p.primaryGoal) facts.push(['Goal', F.goalLabel(p.primaryGoal)]);
    facts.push(['Equipment', eq ? 'Uses what you have' : 'No equipment needed']);
    if ((p.limits || []).length) facts.push(['Protected', (p.limits || []).map(function (k) { return F.LIMIT_KEYS[k] || k; }).join(', ')]);
    if (p.age && (p.age >= 55 || p.age < 18)) facts.push(['Pace', 'Gentler progression for your age']);
    return facts;
  };

  function allowedFor(p, id) {
    var ex = F.EX[id]; if (!ex) return null;
    if (!F.exerciseAllowed(ex, p)) return null;
    if (p.fit && p.fit.cardio === 'none' && ex.cardio && !/hiit/.test(p._pid || '')) return null;
    return ex;
  }

  /* Build the whole plan. Returns { days: [...], bench: id } where each day is
     { t: 'w' | 'r' | 'b', n: name, w: work s, r: rest s, k: rounds, x: [exercise ids] } */
  var GOALMOD = {
    fatloss: { dw: 5, dr: -5, tl: 0.1, mins: 1.15, fin: 1, note: 'Shorter rests and a cardio finisher to burn more' },
    muscle: { dw: 0, dr: 0, tl: 0.35, mins: 1.1, fin: 0, note: 'Harder variations and more work per move to build muscle' },
    strength: { dw: -5, dr: 5, tl: 0.5, mins: 1.05, fin: 0, note: 'The hardest moves you can do well, with more rest between' },
    endurance: { dw: 10, dr: -3, tl: 0.1, mins: 1.25, fin: 1, note: 'Longer work intervals to build stamina' },
    athletic: { dw: 3, dr: -2, tl: 0.25, mins: 1.1, fin: 1, note: 'A balance of power, strength and conditioning' },
    fitness: { dw: 0, dr: 0, tl: 0.1, mins: 1, fin: 0, note: 'A balanced build-up for general fitness' },
    maintain: { dw: 0, dr: 0, tl: 0, mins: 0.95, fin: 0, note: 'Steady sessions that keep what you have' },
    habit: { dw: -5, dr: 5, tl: -0.1, mins: 0.85, fin: 0, note: 'Shorter, friendlier sessions to make training a habit' }
  };
  F.goalMod = function (p) { return GOALMOD[p.primaryGoal] || GOALMOD.fitness; };
  var FINCATS = { abs: ['pow'], body: ['cardio'], arms: ['tri', 'sh'], legs: ['card'], hiit: ['high', 'mid'], posture: ['hips', 'core'] };

  F.buildProgram = function (p, pid, level, seed) {
    var prog = PROGRAMS[pid], total = level === 60 ? 60 : 30;
    var q = {}; for (var k0 in p) q[k0] = p[k0]; q._pid = pid;
    var s = F.programSkill(p, prog);
    var older = p.age && p.age >= 55, young = p.age && p.age < 18;
    var cap = older || young ? 2 : 3;
    var gm = F.goalMod(p);
    var baseMin = clamp(Math.round((p.duration || 45) * 0.36 * gm.mins), 10, 28);
    var wBase = 25 + s * 5 + gm.dw - (older ? 5 : 0);
    var wGain = total === 60 ? 28 : 18, hard = total === 60 ? 2.0 : 1.4;
    var used = {}, days = [], ti = 0;
    var bench = null;
    for (var bi = 0; bi < prog.bench.length && !bench; bi++) if (allowedFor(q, prog.bench[bi])) bench = prog.bench[bi];
    if (!bench) bench = prog.bench[prog.bench.length - 1];
    seed = seed || 1;
    for (var d = 1; d <= total; d++) {
      var f = (d - 1) / (total - 1);
      var isRec = d % 7 === 0 && d !== total;
      if (isRec) { days.push({ t: 'r', n: 'Active recovery', w: 30, r: 5, k: 1, x: recoveryMoves(prog.focus, d) }); continue; }
      var isBench = d === 1 || d === total || d === Math.round(total / 2);
      var isCh = !isBench && d % 7 === 6;
      var w = clamp(r5(wBase + wGain * f + (isCh ? 10 : 0)), 20, total === 60 ? 75 : 60);
      var r = clamp(r5(25 - s * 3 + gm.dr - f * (total === 60 ? 15 : 11) + (older ? 5 : 0) - (isCh ? 5 : 0)), 8, 40);
      var mins = baseMin * (1 + f * 0.4) * (total === 60 ? 1.2 : 1) * (isCh ? 1.15 : 1);
      if (d === 1) mins *= 0.7;
      var rounds = mins >= 22 ? 3 : mins >= 12 ? 2 : 1;
      var kMoves = clamp(Math.round(mins * 60 / ((w + r) * rounds)), 4, 10);
      var type = prog.types[ti % prog.types.length]; ti++;
      var tl = 1 + s * 0.5 + f * hard + gm.tl;
      var lvlMax = Math.min(cap, Math.max(1, Math.round(tl)));
      var xs = [], seq = type.seq;
      for (var i = 0; i < kMoves; i++) {
        var cat = seq[i % seq.length], pool = prog.cats[cat] || [], best = null, bs = 1e9;
        for (var pass = 0; pass < 2 && !best; pass++) {
          var ids = pass === 0 ? pool : Object.keys(prog.cats).reduce(function (a, c) { return a.concat(prog.cats[c]); }, []);
          for (var j = 0; j < ids.length; j++) {
            var id = ids[j], ex = allowedFor(q, id);
            if (!ex || xs.indexOf(id) !== -1) continue;
            if (ex.lvl > lvlMax + (pass ? 1 : 0)) continue;
            var sc = Math.abs(ex.lvl - tl) * 2 + (used[id] || 0) * 2.2 + (hash(id + d + seed) % 3);
            if (sc < bs) { bs = sc; best = id; }
          }
        }
        if (best) { xs.push(best); used[best] = (used[best] || 0) + 1; }
      }
      if (xs.length < 3) xs = fallbackMoves(q, prog, xs);
      var fin = [];
      if (!isBench && f > 0.15 && (gm.fin || isCh) && d % 2 === 1 || isCh) {
        var fc = FINCATS[pid] || ['mid'], used2 = xs.slice();
        for (var fi = 0; fi < 3; fi++) {
          var fc0 = fc[fi % fc.length], pl2 = prog.cats[fc0] || [], pick = null, ps = 1e9;
          for (var fj = 0; fj < pl2.length; fj++) { var ex2 = allowedFor(q, pl2[fj]); if (!ex2 || used2.indexOf(pl2[fj]) !== -1 || ex2.lvl > cap) continue; var sc2 = Math.abs(ex2.lvl - tl) + (hash(pl2[fj] + d) % 3); if (sc2 < ps) { ps = sc2; pick = pl2[fj]; } }
          if (pick) { fin.push(pick); used2.push(pick); }
        }
      }
      var rec = { t: isBench ? 'b' : 'w', n: (d === total ? 'Finale: ' : isCh ? 'Challenge day: ' : '') + type.n, w: w, r: r, k: rounds, x: xs };
      if (fin.length >= 2) rec.fin = fin;
      if (isCh) rec.ch = 1;
      days.push(rec);
    }
    return { v: 2, days: days, bench: bench, seed: seed, skill: s, note: gm.note };
  };

  function fallbackMoves(q, prog, xs) {
    Object.keys(prog.cats).forEach(function (c) { prog.cats[c].forEach(function (id) { if (xs.length < 4 && xs.indexOf(id) === -1 && allowedFor(q, id)) xs.push(id); }); });
    return xs;
  }
  function recoveryMoves(focus, d) {
    var sets = {
      core: ['st_catcow', 'st_cobra', 'st_child', 'st_spine', 'st_hipflexor', 'st_overhead'],
      all: ['st_overhead', 'st_hamstring', 'st_hipflexor', 'st_chest', 'st_child', 'st_spine'],
      push: ['st_chest', 'st_triceps', 'st_overhead', 'st_cobra', 'st_child', 'st_neck'],
      legs: ['st_calf', 'st_quad', 'st_hamstring', 'st_hipflexor', 'st_glute', 'st_squat'],
      cardio: ['st_calf', 'st_quad', 'st_hamstring', 'st_hipflexor', 'st_catcow', 'st_child'],
      pull: ['st_neck', 'st_chest', 'st_cobra', 'st_catcow', 'st_child', 'st_spine']
    };
    var a = sets[focus] || sets.all;
    return d % 14 === 0 ? a.slice().reverse() : a;
  }

  /* Minutes for a planned day (work + rests, plus 10 s to get ready). */
  F.programDayMinutes = function (day, adj) {
    adj = adj || 0;
    if (day.t === 'r') return Math.max(3, Math.round(day.x.length * 40 / 60));
    var w = day.w + adj * 5, r = Math.max(8, day.r - adj * 2);
    var n = day.x.length * day.k, secs = n * w + (n - 1) * r + (day.k - 1) * 20 + 10 + (day.fin ? day.fin.length * 40 + 20 : 0);
    return Math.max(3, Math.round(secs / 60));
  };

  /* Which programs suit this person best, with a short reason each. */
  F.recommendPrograms = function (p) {
    var out = [], pri = p.priority || [], goal = p.primaryGoal || 'fitness', tr = F.fitTiers ? F.fitTiers(p) : null;
    function add(id, why, score) { out.push({ id: id, why: why, score: score }); }
    if (pri.indexOf('core') !== -1 || (tr && tr.core != null && tr.core <= 1)) add('abs', pri.indexOf('core') !== -1 ? 'You picked core as a priority' : 'Your core test shows room to grow', 3);
    if (pri.some(function (m) { return m === 'biceps' || m === 'triceps' || m === 'shoulders' || m === 'chest'; })) add('arms', 'Matches your priority muscles', 3);
    if (pri.some(function (m) { return m === 'quads' || m === 'glutes' || m === 'hamstrings' || m === 'calves'; })) add('legs', 'Matches your priority muscles', 3);
    if (goal === 'fatloss' || goal === 'endurance') add('hiit', goal === 'fatloss' ? 'Great for your fat loss goal' : 'Builds the stamina you want', 3);
    if (goal === 'muscle' || goal === 'strength' || goal === 'athletic') add('body', 'Builds strength all over', 2);
    if (p.age && p.age >= 35) add('posture', 'Keeps you moving well', 1);
    add('body', 'A great all-round start', 1);
    var seen = {}, res = [];
    out.sort(function (a, b) { return b.score - a.score; }).forEach(function (o) { if (!seen[o.id]) { seen[o.id] = 1; res.push(o); } });
    return res;
  };
})();
