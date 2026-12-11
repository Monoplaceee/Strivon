/* Fitness check: what a person can do today, so the plan starts at the right level.
   Answers live in profile.fit. Everything here is optional for older profiles. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  var RANGE = { pushups: [0, 150], squats: [0, 200], situps: [0, 200], pullups: [0, 60], plankSec: [0, 600], runMin: [0, 180], sleepH: [3, 12] };
  var LABEL = { pushups: 'Push-ups', squats: 'Bodyweight squats', situps: 'Sit-ups', pullups: 'Pull-ups', plankSec: 'Plank hold', runMin: 'Non-stop jog', sleepH: 'Sleep' };
  var ACTIVITY = [['sedentary', 'Mostly sitting (desk job, little walking)'], ['light', 'Light (some walking, on my feet a bit)'], ['moderate', 'Moderate (on my feet most of the day)'], ['high', 'Very active (physical job or lots of sport)']];
  var LAST = [['now', 'I train regularly now'], ['recent', 'I trained in the last 3 months'], ['months', '3 to 12 months ago'], ['year', 'More than a year ago'], ['never', 'I have never trained']];
  var CARDIO = [['none', 'Skip cardio'], ['some', 'A little is fine'], ['lots', 'I enjoy cardio']];
  F.FIT_ACTIVITY = ACTIVITY; F.FIT_LAST = LAST; F.FIT_CARDIO = CARDIO;

  function isNum(n) { return typeof n === 'number' && isFinite(n); }
  function lab(list, k) { var r = list.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : k; }

  F.defaultFit = function () { return { pushups: null, squats: null, situps: null, pullups: null, plankSec: null, runMin: null, sleepH: 7, activity: 'light', lastTrained: 'now', cardio: 'some' }; };

  F.checkFit = function (fit) {
    fit = fit || {};
    var need = ['pushups', 'squats', 'situps', 'plankSec'];
    for (var i = 0; i < need.length; i++) {
      var k = need[i], v = fit[k];
      if (!isNum(v)) return 'Enter your best ' + LABEL[k].toLowerCase() + '. Enter 0 if you cannot do any.';
    }
    var keys = Object.keys(RANGE);
    for (var j = 0; j < keys.length; j++) {
      var kk = keys[j], x = fit[kk];
      if (x == null) continue;
      if (!isNum(x) || x < RANGE[kk][0] || x > RANGE[kk][1] || Math.round(x) !== x) return LABEL[kk] + ' must be a whole number from ' + RANGE[kk][0] + ' to ' + RANGE[kk][1] + (kk === 'plankSec' ? ' seconds' : kk === 'runMin' ? ' minutes' : kk === 'sleepH' ? ' hours' : ' reps') + '.';
    }
    return '';
  };

  /* 0 weak, 1 fair, 2 good, 3 strong, or null when not tested. */
  var TIERS = { pushups: [5, 15, 30], squats: [15, 30, 50], situps: [10, 25, 40], pullups: [1, 5, 10], plankSec: [20, 45, 90], runMin: [3, 10, 25] };
  function tier(k, v) {
    if (!isNum(v)) return null;
    if (k === 'pullups' && v === 0) return 0;
    var t = TIERS[k], n = 0; for (var i = 0; i < t.length; i++) if (v >= t[i]) n = i + 1;
    return n;
  }
  F.fitTiers = function (p) {
    var f = (p && p.fit) || null; if (!f) return null;
    return { push: tier('pushups', f.pushups), legs: tier('squats', f.squats), core: Math.max(tier('situps', f.situps) == null ? -1 : tier('situps', f.situps), tier('plankSec', f.plankSec) == null ? -1 : tier('plankSec', f.plankSec)), pull: f.pullups == null ? null : tier('pullups', f.pullups), cardio: tier('runMin', f.runMin) };
  };
  var NAMES = ['beginner', 'intermediate', 'advanced'];
  /* Level used to pick exercises and sets. Combines what they said with what they showed. */
  F.effExp = function (p) {
    var stated = Math.max(0, NAMES.indexOf(p && p.experience)); if (!p || !p.fit) return NAMES[stated];
    var t = F.fitTiers(p), vals = [t.push, t.legs, t.core, t.pull].filter(function (x) { return x != null && x >= 0; });
    if (!vals.length) return NAMES[stated];
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var test = avg < 1.2 ? 0 : avg < 2.2 ? 1 : 2;
    var eff = Math.round((stated + test) / 2);
    if (stated === 0 && test > 0) eff = Math.min(eff, 1);       // never jump two levels
    if (p.fit.lastTrained === 'never') eff = 0; else if (p.fit.lastTrained === 'year') eff = Math.min(eff, 1);
    return NAMES[Math.max(0, Math.min(2, eff))];
  };
  /* Best-effort estimate of how many reps (or seconds) this person manages on an exercise. */
  var MAPS = { pushup: ['pushups', 1], incline_pushup: ['pushups', 1.4], feet_elevated_pushup: ['pushups', 0.6], diamond_pushup: ['pushups', 0.5], pike_pushup: ['pushups', 0.5],
    bodyweight_squat: ['squats', 1], reverse_lunge: ['squats', 0.5], glute_bridge: ['squats', 0.9], bicycle_crunch: ['situps', 0.8], dead_bug: ['situps', 0.6], mountain_climber: ['situps', 1],
    pullup: ['pullups', 1], chinup: ['pullups', 1.2], plank: ['plankSec', 1], side_plank: ['plankSec', 0.6], wall_sit: ['plankSec', 0.9],
    knee_pushup: ['pushups', 1.6], wide_pushup: ['pushups', 0.9], archer_pushup: ['pushups', 0.3], clap_pushup: ['pushups', 0.3], spiderman_pushup: ['pushups', 0.6], pseudo_planche_pushup: ['pushups', 0.3], hindu_pushup: ['pushups', 0.5], floor_dip: ['pushups', 1],
    wall_handstand_hold: ['plankSec', 0.4], inchworm: ['squats', 0.4],
    jump_squat: ['squats', 0.6], sumo_squat: ['squats', 1], pause_squat: ['squats', 0.6], split_squat: ['squats', 0.6], forward_lunge: ['squats', 0.5], walking_lunge: ['squats', 0.8], lateral_lunge: ['squats', 0.5], curtsy_lunge: ['squats', 0.5], cossack_squat: ['squats', 0.4], pistol_squat: ['squats', 0.2],
    good_morning_bw: ['squats', 1], single_leg_rdl: ['squats', 0.4], slider_hamstring_curl: ['squats', 0.4], hamstring_walkout: ['squats', 0.5], single_leg_bridge: ['squats', 0.5], bridge_march: ['squats', 0.8], frog_pump: ['squats', 1.2], donkey_kick: ['squats', 1], fire_hydrant: ['squats', 1], single_leg_calf_raise: ['squats', 0.6], burpee: ['squats', 0.4],
    wall_pushup: ['pushups', 2], scap_pushup: ['pushups', 1], negative_pushup: ['pushups', 0.5], plank_up_down: ['pushups', 0.6], prone_t_raise: ['situps', 0.8], prone_w_raise: ['situps', 0.8], cobra_hold: ['plankSec', 0.6], wall_angel: ['situps', 0.6], reverse_plank: ['plankSec', 0.6], squat_hold: ['plankSec', 0.9], jumping_lunge: ['squats', 0.4], broad_jump: ['squats', 0.3], tuck_jump: ['squats', 0.3], shrimp_squat: ['squats', 0.15], clamshell: ['situps', 1], side_lying_leg_raise: ['situps', 1], standing_kickback: ['squats', 1], squat_calf_raise: ['squats', 0.8], reverse_lunge_knee_drive: ['squats', 0.4], side_plank_hip_dip: ['plankSec', 0.4], plank_jack: ['plankSec', 0.6], scissor_kick: ['plankSec', 0.7], toe_touch: ['situps', 1], windshield_wiper: ['situps', 0.3], boat_hold: ['plankSec', 0.6], hollow_rock: ['situps', 0.4], staggered_pushup: ['pushups', 0.5], hand_release_pushup: ['pushups', 0.7], tempo_pushup: ['pushups', 0.5], pushup_hold_bottom: ['plankSec', 0.4], t_pushup: ['pushups', 0.5], dive_bomber_pushup: ['pushups', 0.4], wall_walk: ['pushups', 0.2], pike_hold: ['plankSec', 0.6], pike_shoulder_tap: ['situps', 0.8], crab_walk: ['plankSec', 0.8], wall_triceps_extension: ['pushups', 1.2],
    prone_lat_pulldown: ['situps', 0.8], floor_back_extension: ['situps', 0.8], scapular_squeeze_hold: ['plankSec', 0.5], towel_lat_pull: ['plankSec', 0.5],
    squat_pulse: ['squats', 1], tempo_squat: ['squats', 0.5], deep_squat_hold: ['plankSec', 0.8], static_lunge_hold: ['plankSec', 0.6], reverse_nordic: ['squats', 0.2], duck_walk: ['plankSec', 0.5], frog_jump: ['squats', 0.4], side_step_squat: ['squats', 0.8], lateral_hop: ['plankSec', 0.6],
    prone_hip_extension: ['situps', 0.8], prone_leg_curl: ['situps', 0.8], bridge_pulse: ['squats', 1], glute_bridge_hold: ['plankSec', 0.9], standing_leg_swing: ['squats', 1], toe_raise: ['squats', 1], pogo_hop: ['plankSec', 0.6], jump_rope_air: ['plankSec', 0.8],
    crab_toe_touch: ['situps', 0.6], cross_crunch: ['situps', 0.9], oblique_crunch: ['situps', 0.9], bear_hold: ['plankSec', 0.6], plank_hip_twist: ['situps', 0.6], commando_plank: ['situps', 0.5], plank_to_down_dog: ['situps', 0.8], cross_body_mountain_climber: ['plankSec', 0.7], l_sit_hold: ['plankSec', 0.2], standing_knee_to_elbow: ['situps', 1], standing_bicycle: ['situps', 1], sprawl: ['squats', 0.4], lateral_shuffle: ['plankSec', 0.8], seal_jack: ['plankSec', 0.8], sit_to_stand: ['squats', 1], box_squat_chair: ['squats', 1], seated_march: ['situps', 1.2], seated_leg_extension_bw: ['squats', 1], standing_balance_hold: ['plankSec', 0.6], heel_to_toe_walk: ['plankSec', 0.6], supported_calf_raise: ['squats', 1], plank_reach: ['situps', 0.6], plank_leg_lift: ['situps', 0.6], side_plank_leg_lift: ['plankSec', 0.3], thread_the_needle_plank: ['situps', 0.5], reverse_plank_leg_lift: ['situps', 0.5], seated_knee_tuck: ['situps', 0.8], jackknife_situp: ['situps', 0.4], lying_hip_raise: ['situps', 0.6], sit_up_twist: ['situps', 0.8], bear_plank_tap: ['situps', 0.6], pike_crunch: ['situps', 0.3], prone_row_squeeze: ['situps', 0.8], bent_over_reverse_fly_bw: ['situps', 0.8], back_widow: ['situps', 0.8], arm_circles: ['plankSec', 0.8], wall_slide_press: ['situps', 0.8], sphinx_pushup: ['pushups', 0.4], side_to_side_pushup: ['pushups', 0.5], walkout_pushup: ['pushups', 0.4], single_arm_wall_pushup: ['pushups', 0.5], pushup_plank_jack: ['pushups', 0.3], glute_bridge_kick: ['squats', 0.6], hip_airplane: ['squats', 0.4], sissy_squat_assisted: ['squats', 0.2], squat_to_kick: ['squats', 0.8], walking_rdl_bw: ['squats', 0.5], wall_hip_hinge: ['squats', 1], isometric_lunge_pulse: ['squats', 0.6], skater_squat_bw: ['squats', 0.15], cyclist_squat_bw: ['squats', 0.9], pop_squat: ['squats', 0.5], crunch: ['situps', 1], situp: ['situps', 0.9], reverse_crunch: ['situps', 0.8], leg_raise: ['situps', 0.5], v_up: ['situps', 0.4], russian_twist: ['situps', 1], heel_tap: ['situps', 1.2], bird_dog: ['situps', 0.8], plank_shoulder_tap: ['plankSec', 0.6], hollow_hold: ['plankSec', 0.5], flutter_kick: ['plankSec', 0.7] };
  F.fitMax = function (p, exId) {
    var m = MAPS[exId], f = p && p.fit; if (!m || !f || !isNum(f[m[0]])) return null;
    return Math.round(f[m[0]] * m[1]);
  };
  /* Rep text from a max: work at about 70% of it, never below 3. */
  F.repsFromMax = function (max, timed) {
    if (timed) { var hi = Math.max(15, Math.min(90, Math.round(max * 0.7 / 5) * 5)); return Math.max(10, hi - 10) + '-' + hi + ' s'; }
    var top = Math.max(4, Math.min(30, Math.round(max * 0.7)));
    return Math.max(3, top - 3) + '-' + top;
  };
  F.fitNote = function (p) {
    var f = p && p.fit; if (!f) return '';
    var eff = F.effExp(p), bits = [];
    if (isNum(f.pushups)) bits.push(f.pushups + ' push-ups');
    if (isNum(f.squats)) bits.push(f.squats + ' squats');
    if (isNum(f.situps)) bits.push(f.situps + ' sit-ups');
    if (isNum(f.pullups) && f.pullups > 0) bits.push(f.pullups + ' pull-ups');
    if (isNum(f.plankSec)) bits.push(f.plankSec + ' s plank');
    var out = 'Your plan starts at ' + eff + ' level, based on your test (' + bits.join(', ') + ')';
    if (eff !== p.experience) out += ' and the ' + p.experience + ' level you picked';
    out += '. Bodyweight reps are set to about 70% of your best, so you finish each set with something left.';
    if (isNum(f.sleepH) && f.sleepH < 6) out += ' You sleep under 6 hours, so sets stay a little easier.';
    return out;
  };
  /* Lines for the AI prompts and the owner view. */
  F.fitLines = function (p) {
    var f = p && p.fit; if (!f) return '';
    var parts = [];
    ['pushups', 'squats', 'situps', 'pullups', 'plankSec', 'runMin'].forEach(function (k) { if (isNum(f[k])) parts.push(LABEL[k] + ': ' + f[k] + (k === 'plankSec' ? ' s' : k === 'runMin' ? ' min' : '')); });
    parts.push('sleep ' + (isNum(f.sleepH) ? f.sleepH + ' h' : 'not given'), 'daily activity: ' + f.activity, 'last trained: ' + lab(LAST, f.lastTrained), 'cardio: ' + lab(CARDIO, f.cardio));
    return 'FITNESS TEST (max in one go): ' + parts.join('; ') + '. Assessed level: ' + F.effExp(p) + '.';
  };

  /* ---------- form ---------- */
  function intInput(id, d, key, ph, unit) {
    var el = h('input', { id: id, type: 'number', inputmode: 'numeric', min: RANGE[key][0], max: RANGE[key][1], step: 1, placeholder: ph || '', value: d.fit[key] == null ? '' : d.fit[key],
      oninput: function (e) { var v = parseFloat(e.target.value); d.fit[key] = e.target.value === '' || !isFinite(v) ? null : v; } });
    return F.watchField(el, function () {
      var v = d.fit[key]; if (v == null) return '';
      return Math.round(v) !== v || v < RANGE[key][0] || v > RANGE[key][1] ? 'Whole number, ' + RANGE[key][0] + ' to ' + RANGE[key][1] + (unit ? ' ' + unit : '') + '.' : '';
    });
  }
  function fld(label, input, hint, id) {
    return h('div', { class: 'field' }, h('label', { class: 'label', for: id }, label), input, h('div', { class: 'ferr', role: 'alert', hidden: true }), hint ? h('div', { class: 'hint' }, hint) : null);
  }
  function sel(id, options, val, on) {
    return h('select', { id: id, onchange: function (e) { on(e.target.value); } }, options.map(function (o) { return h('option', { value: o[0], selected: o[0] === val }, o[1]); }));
  }

  F.formFitness = function (d) {
    if (!d.fit) d.fit = F.defaultFit();
    return h('div', { class: 'stack' },
      h('div', { class: 'notice' }, 'Do each test fresh and with good form, as many as you can in one go without stopping. Be honest: it only sets your starting point. Enter 0 if you cannot do any. Do not do all of them back to back.'),
      h('div', { class: 'grid2' },
        fld('Push-ups (max)', intInput('ft-push', d, 'pushups', 'e.g. 12'), 'Full push-ups on your toes. Chest to a fist from the floor.', 'ft-push'),
        fld('Bodyweight squats (max)', intInput('ft-squat', d, 'squats', 'e.g. 25'), 'Thighs to parallel, no stopping.', 'ft-squat')),
      h('div', { class: 'grid2' },
        fld('Sit-ups (max)', intInput('ft-situp', d, 'situps', 'e.g. 20'), 'Knees bent, feet held down.', 'ft-situp'),
        fld('Plank hold (seconds)', intInput('ft-plank', d, 'plankSec', 'e.g. 40', 'seconds'), 'On your forearms, body in a straight line.', 'ft-plank')),
      h('div', { class: 'grid2' },
        fld('Pull-ups (optional)', intInput('ft-pull', d, 'pullups', 'leave empty if no bar'), 'Strict, chin over the bar.', 'ft-pull'),
        fld('Non-stop jog (minutes)', intInput('ft-run', d, 'runMin', 'optional', 'minutes'), 'How long you can jog or run without stopping.', 'ft-run')),
      h('div', { class: 'grid2' },
        fld('Sleep per night (hours)', intInput('ft-sleep', d, 'sleepH', '7', 'hours'), 'Poor sleep means slower recovery.', 'ft-sleep'),
        fld('Daily activity', sel('ft-act', ACTIVITY, d.fit.activity, function (v) { d.fit.activity = v; }), null, 'ft-act')),
      fld('When did you last train regularly?', sel('ft-last', LAST, d.fit.lastTrained, function (v) { d.fit.lastTrained = v; }), 'After a long break the plan starts easier.', 'ft-last'),
      fld('Cardio in your plan', sel('ft-cardio', CARDIO, d.fit.cardio, function (v) { d.fit.cardio = v; }), null, 'ft-cardio'));
  };
})();
