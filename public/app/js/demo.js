/* Animated how-to demos: small stick figures moving between the start and the finish of a rep.
   Side view poses are solved with two-bone IK so limbs stay connected; front view is used for wide moves. */
(function () {
  'use strict';
  var F = window.FORGE, NS = 'http://www.w3.org/2000/svg';
  var TOR = 26, THI = 18, SHN = 18, UA = 13, FA = 12, GROUND = 90;

  function ik(p0, p1, l1, l2, sign) {
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var dd = Math.min(d, l1 + l2 - 0.01), ux = dx / d, uy = dy / d;
    var a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var mx = p0[0] + ux * a, my = p0[1] + uy * a;
    var j = [mx + (-uy) * hh * sign, my + ux * hh * sign];
    var end = [p0[0] + ux * dd, p0[1] + uy * dd];
    return { j: j, end: end };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function mixPt(a, b, t) { return a && b ? [lerp(a[0], b[0], t), lerp(a[1], b[1], t)] : (t < 0.5 ? a : b); }

  /* ---------- pose helpers ---------- */
  function stand(x, o) { return mk({ h: [x, 54], s: [x, 28], f: [x, 90] }, o); }
  function mk(base, o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in (o || {})) r[k] = o[k]; return r; }
  function line(foot, sh, o) {                      // straight plank-like body from foot to shoulder
    var dx = sh[0] - foot[0], dy = sh[1] - foot[1], r = 36 / 62;
    return mk({ h: [foot[0] + dx * r, foot[1] + dy * r], s: sh, f: foot }, o);
  }
  var SUP = { h: [50, 87], s: [20, 87], f: [66, 90] };       // lying on the back, head left
  function sup(o) { return mk(mk(SUP, { hd: [38, 90] }), o); }
  var QUAD = { h: [34, 64], s: [60, 64], f: [12, 88], hd: [62, 90] };   // on hands and knees
  function quad(o) { return mk(QUAD, o); }
  var PRONE = { h: [40, 87], s: [66, 87], f: [4, 88], hd: [92, 88] };
  function prone(o) { return mk(PRONE, o); }

  /* each demo: { v: 'side'|'front', poses: [..], loop: true|false (ping-pong by default), hold: ms, props: {...} } */
  var D = {};
  function def(id, poses, o) { o = o || {}; o.poses = poses; o.v = o.v || 'side'; D[id] = o; }

  var arm = [72, 30];
  // ---- push-ups and pressing ----
  var pu = function (sy, o) { return line([14, 90], [74, sy], mk({ hd: [74, 90] }, o)); };
  def('pushup', [pu(65), pu(82)]);
  def('knee_pushup', [mk(line([26, 88], [74, 65]), { hd: [74, 90] }), mk(line([26, 88], [74, 82]), { hd: [74, 90] })]);
  def('incline_pushup', [line([14, 90], [74, 50], { hd: [74, 62] }), line([14, 90], [74, 62], { hd: [74, 62] })], { props: { box: [74, 62, 18] } });
  def('feet_elevated_pushup', [line([14, 66], [74, 65], { hd: [74, 90] }), line([14, 66], [74, 80], { hd: [74, 90] })], { props: { box: [10, 66, 18] } });
  def('wide_pushup', [pu(65), pu(82)]);
  def('diamond_pushup', [pu(65), pu(82)]);
  def('archer_pushup', [pu(65), pu(82)]);
  def('spiderman_pushup', [pu(65, { f2: [14, 90] }), pu(82, { f2: [46, 76] })]);
  def('clap_pushup', [pu(84), line([14, 76], [74, 52], { hd: [74, 58] })]);
  def('pseudo_planche_pushup', [line([14, 90], [82, 66], { hd: [72, 90] }), line([14, 90], [82, 80], { hd: [72, 90] })]);
  def('pike_pushup', [{ h: [52, 40], s: [66, 64], f: [34, 90], hd: [78, 90] }, { h: [60, 50], s: [74, 76], f: [34, 90], hd: [78, 90] }]);
  def('hindu_pushup', [{ h: [48, 40], s: [62, 63], f: [30, 90], hd: [76, 90] }, { h: [56, 70], s: [74, 80], f: [30, 90], hd: [80, 90] }, { h: [56, 62], s: [72, 40], f: [26, 90], hd: [80, 90] }], { loop: true });
  def('floor_dip', [{ h: [52, 80], s: [41, 56], f: [74, 90], hd: [36, 84] }, { h: [52, 87], s: [41, 65], f: [74, 90], hd: [36, 87] }]);
  def('inchworm', [{ h: [36, 54], s: [52, 76], f: [36, 90], hd: [62, 90] }, line([12, 90], [72, 66], { hd: [72, 90] })]);
  def('plank', [line([14, 90], [68, 72], { hd: [76, 90] }), line([14, 90], [68, 71], { hd: [76, 90] })], { hold: true });
  def('plank_shoulder_tap', [line([14, 90], [70, 66], { hd: [74, 90] }), line([14, 90], [70, 66], { hd: [76, 56] })]);
  def('mountain_climber', [line([14, 90], [72, 65], { hd: [72, 90], f2: [42, 76] }), line([14, 90], [72, 65], { hd: [72, 90], f: [42, 76], f2: [14, 90] })], { fast: true });
  def('burpee', [stand(50), { h: [36, 70], s: [50, 49], f: [50, 90], hd: [66, 90] }, line([14, 90], [72, 65], { hd: [72, 90] }), { h: [36, 70], s: [50, 49], f: [50, 90], hd: [66, 90] }, stand(50, { f: [50, 78], h: [50, 42], s: [50, 16], hd: [50, -8] })], { loop: true, tall: true });

  // ---- pulling and back (on the floor) ----
  def('superman', [prone(), prone({ s: [66, 82], f: [4, 78], hd: [92, 76] })]);
  def('prone_y_raise', [prone({ hd: [92, 87] }), prone({ s: [66, 83], hd: [92, 72] })]);
  def('reverse_snow_angel', [prone({ s: [66, 83], hd: [40, 82] }), prone({ s: [66, 83], hd: [92, 74] })]);
  def('swimmer', [prone({ s: [66, 83], f: [4, 78], f2: [4, 86], hd: [92, 74] }), prone({ s: [66, 83], f: [4, 86], f2: [4, 78], hd: [92, 82] })], { fast: true });
  def('bird_dog', [quad(), quad({ hd: [88, 64], f: [0, 64], f2: [12, 88], s: [60, 62] })]);
  def('isometric_curl', [stand(50, { hd: [50, 50], tow: true }), stand(50, { hd: [64, 36], tow: true })]);

  // ---- legs ----
  var sq = { h: [34, 70], s: [49, 49], f: [50, 90], hd: [72, 50] };
  def('bodyweight_squat', [stand(50, { hd: [72, 30] }), sq]);
  def('pause_squat', [stand(50, { hd: [72, 30] }), sq], { hold: true });
  def('jump_squat', [sq, stand(50, { f: [50, 78], h: [50, 42], s: [50, 16], hd: [50, 44] })], { fast: true, tall: true });
  def('split_squat', [{ h: [48, 56], s: [48, 30], f: [66, 90], f2: [30, 90], hd: [48, 54] }, { h: [48, 74], s: [48, 48], f: [66, 90], f2: [30, 90], hd: [48, 72] }]);
  def('forward_lunge', [stand(50), { h: [50, 74], s: [50, 48], f: [68, 90], f2: [32, 90], hd: [50, 72] }]);
  def('walking_lunge', [stand(50), { h: [50, 74], s: [50, 48], f: [68, 90], f2: [32, 90], hd: [50, 72] }]);
  def('reverse_lunge', [stand(50), { h: [50, 74], s: [50, 48], f: [68, 90], f2: [32, 90], hd: [50, 72] }]);
  def('bulgarian_split_squat', [{ h: [56, 56], s: [56, 30], f: [70, 90], f2: [26, 62], hd: [56, 54] }, { h: [56, 74], s: [56, 48], f: [70, 90], f2: [26, 62], hd: [56, 72] }], { props: { box: [20, 62, 14] } });
  def('step_up', [stand(40, { hd: [40, 52] }), { h: [56, 42], s: [56, 16], f: [56, 78], f2: [40, 78], hd: [56, 40] }], { tall: true, props: { box: [56, 78, 16] } });
  def('pistol_squat', [stand(50, { hd: [72, 30], f2: [50, 88] }), { h: [38, 76], s: [52, 54], f: [50, 90], f2: [84, 74], hd: [76, 54] }]);
  def('good_morning_bw', [stand(50, { hd: [46, 20] }), { h: [34, 56], s: [60, 46], f: [50, 90], hd: [58, 40] }]);
  def('single_leg_rdl', [stand(50, { f2: [50, 88] }), { h: [46, 58], s: [72, 50], f: [50, 90], f2: [10, 50], hd: [70, 76] }]);
  var br = { h: [48, 68], s: [22, 86], f: [66, 90], hd: [38, 90] };
  def('glute_bridge', [sup({ h: [48, 87] }), br]);
  def('frog_pump', [sup({ h: [48, 87], f: [60, 90] }), mk(br, { f: [60, 90] })]);
  def('single_leg_bridge', [sup({ h: [48, 87], f2: [74, 52] }), mk(br, { f2: [78, 48] })]);
  def('bridge_march', [mk(br, { f2: [62, 62] }), mk(br, { f: [62, 62], f2: [66, 90] })]);
  def('slider_hamstring_curl', [mk(br, { f: [76, 88] }), mk(br, { f: [58, 90] })]);
  def('hamstring_walkout', [mk(br, { f: [76, 88] }), mk(br, { f: [58, 90] })]);
  def('donkey_kick', [quad(), quad({ f: [16, 46], f2: [12, 88] })]);
  def('calf_raise', [stand(50), stand(50, { h: [50, 48], s: [50, 22], f: [50, 84], hd: [50, 46] })]);
  def('single_leg_calf_raise', [stand(50, { f2: [44, 72] }), stand(50, { h: [50, 48], s: [50, 22], f: [50, 84], hd: [50, 46], f2: [44, 66] })]);
  def('wall_sit', [{ h: [32, 72], s: [32, 46], f: [52, 90], hd: [48, 70] }, { h: [32, 72], s: [32, 46], f: [52, 90], hd: [48, 70] }], { hold: true, props: { wall: 24 } });
  def('high_knees', [stand(50, { f2: [62, 64], hd: [60, 44] }), stand(50, { f: [62, 64], f2: [50, 90], hd: [40, 44] })], { fast: true });

  // ---- core ----
  def('crunch', [sup({ hd: [20, 80] }), sup({ s: [28, 72], hd: [24, 66] })]);
  def('situp', [sup({ hd: [20, 80] }), sup({ s: [52, 61], hd: [58, 66] })]);
  def('reverse_crunch', [sup({ f: [62, 66] }), sup({ h: [50, 81], f: [60, 56] })]);
  def('leg_raise', [sup({ f: [86, 86] }), sup({ f: [50, 51] })]);
  def('flutter_kick', [sup({ f: [84, 80], f2: [84, 86] }), sup({ f: [84, 86], f2: [84, 80] })], { fast: true });
  def('hollow_hold', [sup({ s: [26, 78], f: [84, 76], hd: [6, 78] }), sup({ s: [26, 76], f: [86, 72], hd: [6, 74] })], { hold: true });
  def('v_up', [sup({ hd: [4, 87], f: [86, 87] }), sup({ s: [36, 63], f: [64, 55], hd: [66, 56] })]);
  def('russian_twist', [sup({ h: [50, 86], s: [32, 64], f: [66, 90], hd: [66, 72] }), sup({ h: [50, 86], s: [32, 64], f: [66, 90], hd: [50, 76] })]);
  def('heel_tap', [sup({ s: [28, 76], hd: [56, 88] }), sup({ s: [28, 76], hd: [74, 88] })]);
  def('bicycle_crunch', [sup({ s: [28, 74], hd: [22, 70], f: [62, 62], f2: [84, 86] }), sup({ s: [28, 74], hd: [22, 70], f: [84, 86], f2: [62, 62] })], { fast: true });
  def('dead_bug', [sup({ hd: [20, 60], f: [60, 66], f2: [60, 66] }), sup({ hd: [4, 86], f: [60, 66], f2: [86, 86] })]);
  def('bear_crawl', [quad({ f: [30, 80], f2: [34, 88], h: [34, 56], s: [60, 56], hd: [62, 90] }), quad({ f: [34, 88], f2: [30, 80], h: [34, 56], s: [60, 56], hd: [76, 90] })]);

  // ---- dumbbells ----
  def('db_curl', [stand(50, { hd: [50, 52], db: true }), stand(50, { hd: [60, 30], db: true })]);
  def('db_shoulder_press', [stand(50, { hd: [58, 30], db: true }), stand(50, { hd: [52, 2], db: true })], { tall: true });

  // ---- front view: wide moves ----
  // front poses: hy hip height, fx foot half-spread, ang arm angle from hanging (deg), hang: knees out amount
  function fr(hy, fx, ang, o) { return mk({ hy: hy, fx: fx, ang: ang }, o); }
  def('jumping_jack', [fr(54, 6, 8), fr(48, 24, 150, { air: 6 })], { v: 'front', fast: true, tall: true });
  def('sumo_squat', [fr(54, 16, 20), fr(70, 22, 80)], { v: 'front' });
  def('lateral_lunge', [fr(54, 10, 20), fr(70, 26, 70, { shift: 1 })], { v: 'front' });
  def('cossack_squat', [fr(54, 24, 30), fr(76, 30, 70, { shift: 1 })], { v: 'front' });
  def('skater_hop', [fr(56, 16, 40, { shift: 1 }), fr(56, 16, 40, { shift: -1 })], { v: 'front', fast: true });
  def('db_lateral_raise', [fr(54, 8, 6, { db: true }), fr(54, 8, 85, { db: true })], { v: 'front' });


  // ---- more bodyweight ----
  def('wall_pushup', [{ h: [40, 54], s: [58, 28], f: [34, 90], hd: [76, 34] }, { h: [46, 54], s: [66, 32], f: [30, 90], hd: [76, 34] }], { props: { wall: 82 } });
  def('scap_pushup', [pu(65), pu(70)]);
  def('negative_pushup', [pu(65), pu(84)], { slow: true });
  def('plank_up_down', [line([14, 90], [70, 66], { hd: [70, 90] }), line([14, 90], [68, 72], { hd: [76, 88] })]);
  def('prone_t_raise', [prone({ hd: [66, 87] }), prone({ s: [66, 83], hd: [66, 70] })]);
  def('prone_w_raise', [prone({ hd: [78, 80] }), prone({ s: [66, 83], hd: [78, 72] })]);
  def('cobra_hold', [prone({ s: [66, 80], hd: [66, 90] }), prone({ s: [64, 70], hd: [66, 90] })], { hold: true });
  def('wall_angel', [stand(50, { hd: [60, 40] }), stand(50, { hd: [56, 4] })], { tall: true, props: { wall: 44 } });
  def('reverse_plank', [{ h: [46, 62], s: [28, 76], f: [80, 90], hd: [30, 90] }, { h: [46, 61], s: [28, 76], f: [80, 90], hd: [30, 90] }], { hold: true });
  def('squat_hold', [sq, sq], { hold: true });
  def('jumping_lunge', [{ h: [50, 74], s: [50, 48], f: [68, 90], f2: [32, 90], hd: [50, 72] }, { h: [50, 46], s: [50, 20], f: [64, 76], f2: [38, 76], hd: [50, 44] }], { fast: true, tall: true });
  def('broad_jump', [sq, { h: [66, 50], s: [58, 26], f: [72, 80], hd: [84, 28] }], { tall: true });
  def('tuck_jump', [sq, { h: [50, 46], s: [50, 20], f: [58, 52], hd: [60, 40] }], { fast: true, tall: true });
  def('shrimp_squat', [stand(50, { hd: [72, 30], f2: [32, 66] }), { h: [48, 72], s: [56, 48], f: [50, 90], f2: [26, 86], hd: [72, 52] }]);
  def('standing_kickback', [stand(50, { hd: [66, 40] }), stand(50, { hd: [66, 40], f2: [18, 70] })]);
  def('squat_calf_raise', [sq, stand(50, { h: [50, 48], s: [50, 22], f: [50, 84], hd: [50, 46] })]);
  def('reverse_lunge_knee_drive', [{ h: [50, 74], s: [50, 48], f: [64, 90], f2: [30, 90], hd: [50, 72] }, stand(50, { f2: [60, 62], hd: [60, 50] })]);
  def('scissor_kick', [sup({ f: [84, 76], f2: [84, 84] }), sup({ f: [84, 84], f2: [84, 76] })], { fast: true });
  def('toe_touch', [sup({ f: [50, 51], hd: [24, 87] }), sup({ s: [30, 68], f: [50, 51], hd: [50, 56] })]);
  def('boat_hold', [{ h: [50, 86], s: [36, 62], f: [74, 74], hd: [66, 74] }, { h: [50, 86], s: [36, 62], f: [74, 72], hd: [66, 74] }], { hold: true });
  def('hollow_rock', [sup({ s: [26, 78], f: [84, 76], hd: [6, 78] }), sup({ s: [26, 74], f: [84, 72], hd: [6, 72], h: [50, 86] })]);
  def('butt_kicks', [stand(50, { f2: [40, 66], hd: [58, 44] }), stand(50, { f: [40, 66], f2: [50, 90], hd: [42, 44] })], { fast: true });
  def('squat_thrust', [sq, { h: [34, 70], s: [50, 49], f: [50, 90], hd: [66, 90] }, line([14, 90], [72, 65], { hd: [72, 90] }), { h: [34, 70], s: [50, 49], f: [50, 90], hd: [66, 90] }], { loop: true });
  def('star_jump', [fr(54, 6, 8), fr(48, 24, 150, { air: 6 })], { v: 'front', fast: true, tall: true });


  // ---- batch 3 ----
  var pikeA = { h: [52, 40], s: [66, 64], f: [34, 90], hd: [78, 90] };
  var dsq = { h: [38, 80], s: [48, 55], f: [50, 90], hd: [70, 66] };
  var lunge = { h: [50, 74], s: [50, 48], f: [68, 90], f2: [32, 90], hd: [50, 72] };
  def('staggered_pushup', [pu(65), pu(82)]);
  def('hand_release_pushup', [pu(65), pu(86), line([14, 90], [74, 86], { hd: [64, 90] })], { loop: true });
  def('tempo_pushup', [pu(65), pu(82)], { slow: true });
  def('pushup_hold_bottom', [pu(82), pu(83)], { hold: true });
  def('t_pushup', [pu(65), pu(82), pu(65, { hd: [74, 40] })], { loop: true });
  def('dive_bomber_pushup', D.hindu_pushup.poses, { loop: true });
  def('wall_walk', [line([14, 90], [72, 65], { hd: [72, 90] }), { h: [48, 44], s: [62, 66], f: [30, 70], hd: [72, 90] }], { props: { wall: 14 } });
  def('pike_hold', [pikeA, mk(pikeA, { h: [52, 39] })], { hold: true });
  def('pike_shoulder_tap', [pikeA, mk(pikeA, { hd: [66, 58] })]);
  def('crab_walk', D.floor_dip ? [{ h: [50, 66], s: [34, 80], f: [74, 90], hd: [30, 90] }, { h: [50, 66], s: [34, 80], f: [74, 90], f2: [70, 74], hd: [40, 84] }] : []);
  def('wall_triceps_extension', [{ h: [40, 54], s: [58, 30], f: [34, 90], hd: [76, 26] }, { h: [46, 56], s: [66, 36], f: [30, 90], hd: [76, 26] }], { props: { wall: 82 } });
  def('prone_lat_pulldown', [prone({ hd: [92, 87] }), prone({ s: [66, 83], hd: [76, 80] })]);
  def('floor_back_extension', D.superman.poses);
  def('towel_lat_pull', [stand(50, { hd: [56, 4] }), stand(50, { hd: [58, 36] })], { tall: true });
  def('scapular_squeeze_hold', [stand(50, { hd: [60, 36] }), stand(50, { hd: [56, 36], s: [49, 28] })], { hold: true });
  def('squat_pulse', [sq, mk(sq, { h: [36, 64], s: [50, 42], hd: [72, 44] })], { fast: true });
  def('tempo_squat', [stand(50, { hd: [72, 30] }), sq], { slow: true });
  def('deep_squat_hold', [dsq, mk(dsq, { h: [38, 81] })], { hold: true });
  def('static_lunge_hold', [lunge, mk(lunge, { h: [50, 75] })], { hold: true });
  def('reverse_nordic', [{ h: [36, 62], s: [36, 36], f: [10, 88], hd: [48, 60] }, { h: [36, 66], s: [58, 46], f: [10, 88], hd: [66, 56] }]);
  def('duck_walk', [dsq, mk(dsq, { f: [56, 90], h: [44, 80], s: [54, 55] })], { fast: true });
  def('frog_jump', [dsq, { h: [60, 52], s: [72, 30], f: [70, 76], hd: [88, 44] }], { tall: true });
  def('prone_hip_extension', [prone(), prone({ f: [2, 78] })]);
  def('prone_leg_curl', [prone(), prone({ f: [22, 62] })]);
  def('bridge_pulse', [br, mk(br, { h: [48, 76] })], { fast: true });
  def('glute_bridge_hold', [br, mk(br, { h: [48, 67] })], { hold: true });
  def('standing_leg_swing', [stand(50, { hd: [66, 40], f2: [36, 70] }), stand(50, { hd: [66, 40], f2: [68, 68] })]);
  def('pogo_hop', [stand(50, { hd: [56, 48] }), stand(50, { f: [50, 82], h: [50, 46], s: [50, 20], hd: [56, 42] })], { fast: true, tall: true });
  def('jump_rope_air', [stand(50, { hd: [62, 46] }), stand(50, { f: [50, 82], h: [50, 46], s: [50, 20], hd: [60, 40] })], { fast: true, tall: true });
  def('cross_crunch', D.crunch.poses);
  def('oblique_crunch', D.crunch.poses);
  def('bear_hold', [quad({ h: [34, 56], s: [60, 56], f: [30, 82], hd: [62, 90] }), quad({ h: [34, 55], s: [60, 55], f: [30, 82], hd: [62, 90] })], { hold: true });
  def('plank_hip_twist', D.plank.poses);
  def('commando_plank', D.plank_up_down.poses);
  def('plank_to_down_dog', [line([14, 90], [70, 66], { hd: [74, 90] }), pikeA]);
  def('cross_body_mountain_climber', D.mountain_climber.poses, { fast: true });
  def('l_sit_hold', [{ h: [46, 84], s: [46, 58], f: [82, 82], hd: [52, 90] }, { h: [46, 80], s: [46, 55], f: [82, 76], hd: [52, 90] }], { hold: true });
  def('standing_knee_to_elbow', [stand(50, { hd: [50, 22] }), stand(50, { f2: [60, 62], hd: [58, 40] })], { tall: true });
  def('standing_bicycle', D.standing_knee_to_elbow.poses, { fast: true, tall: true });
  def('sprawl', [stand(50), sq, line([14, 90], [72, 78], { hd: [72, 90] }), sq], { loop: true });
  def('lateral_shuffle', [fr(66, 20, 30), fr(66, 20, 30, { shift: 1 })], { v: 'front', fast: true });
  def('side_step_squat', [fr(66, 18, 30), fr(66, 18, 30, { shift: 1 })], { v: 'front' });
  def('lateral_hop', [fr(56, 16, 40, { shift: 1 }), fr(56, 16, 40, { shift: -1 })], { v: 'front', fast: true });
  def('seal_jack', [fr(54, 6, 80), fr(48, 24, 80, { air: 6 })], { v: 'front', fast: true });

  // ---- batch 4 (reuse of existing poses) ----
  var cp = function (id, from, o) { if (D[from]) def(id, D[from].poses, mk({ v: D[from].v, props: D[from].props, tall: D[from].tall, fast: D[from].fast, hold: D[from].hold }, o)); };
  cp('self_resisted_curl', 'db_curl', {}); cp('self_resisted_hammer_curl', 'db_curl', {}); cp('db_concentration_curl', 'db_curl', {}); cp('db_zottman_curl', 'db_curl', {}); cp('band_hammer_curl', 'db_curl', {}); cp('band_curl', 'db_curl', {}); cp('machine_biceps_curl', 'db_curl', {});
  cp('close_grip_pushup', 'pushup', {}); cp('decline_pushup_wide', 'feet_elevated_pushup', {}); cp('typewriter_pushup', 'pushup', {}); cp('band_pushup_resisted', 'pushup', {});
  cp('elevated_pike_pushup', 'pike_pushup', {}); cp('decline_pike_hold', 'pike_hold', {});
  cp('hip_thrust_bench', 'glute_bridge', {}); cp('single_leg_hip_thrust', 'single_leg_bridge', {}); cp('stability_bridge_curl', 'slider_hamstring_curl', {}); cp('glute_bridge_walk_march', 'bridge_march', {});
  cp('spanish_squat_bw', 'bodyweight_squat', {}); cp('db_sumo_squat', 'bodyweight_squat', {}); cp('db_lunge', 'walking_lunge', {}); cp('db_reverse_lunge', 'reverse_lunge', {}); cp('barbell_lunge', 'reverse_lunge', {}); cp('rear_foot_pistol_lunge', 'bulgarian_split_squat', {}); cp('db_step_up_weighted', 'step_up', {}); cp('lateral_step_down', 'step_up', {}); cp('box_jump_step', 'step_up', {});
  cp('db_calf_raise', 'calf_raise', {}); cp('barbell_calf_raise', 'calf_raise', {}); cp('heel_drop_calf', 'calf_raise', {}); cp('seated_calf_raise_bw', 'calf_raise', {});
  cp('db_single_leg_rdl', 'single_leg_rdl', {}); cp('single_leg_good_morning', 'good_morning_bw', {}); cp('barbell_good_morning', 'good_morning_bw', {}); cp('band_deadlift', 'good_morning_bw', {});
  cp('db_russian_twist', 'russian_twist', {}); 
  
  cp('db_thruster', 'db_shoulder_press', {}); cp('db_arnold_press', 'db_shoulder_press', {});
  cp('superman_plank', 'bird_dog', {}); cp('prone_shrug', 'superman', {}); cp('reverse_hyper_floor', 'prone_hip_extension', {});
  cp('tuck_hold_floor', 'l_sit_hold', {}); cp('hip_thrust_hold_core', 'reverse_plank', {});


  // ---- batch 5 (reuse of existing poses) ----
  cp('backpack_squat', 'bodyweight_squat', {}); cp('backpack_goblet_squat', 'bodyweight_squat', {}); cp('backpack_lunge', 'reverse_lunge', {}); cp('backpack_rdl', 'good_morning_bw', {}); cp('backpack_good_morning', 'good_morning_bw', {});
  cp('backpack_hip_thrust', 'glute_bridge', {}); cp('backpack_calf_raise', 'calf_raise', {}); cp('backpack_pushup', 'pushup', {}); cp('backpack_curl', 'db_curl', {}); cp('backpack_overhead_press', 'db_shoulder_press', {}); cp('backpack_good_situp', 'situp', {}); cp('backpack_russian_twist', 'russian_twist', {}); cp('backpack_step_up', 'step_up', {});
  cp('sit_to_stand', 'bodyweight_squat', {}); cp('box_squat_chair', 'bodyweight_squat', {}); cp('seated_march', 'high_knees', {}); cp('march_in_place', 'high_knees', {}); cp('sprint_in_place', 'high_knees', {}); cp('standing_balance_hold', 'standing_leg_swing', { hold: true }); cp('supported_calf_raise', 'calf_raise', {});
  cp('low_impact_jack', 'jumping_jack', { fast: false }); cp('step_touch', 'lateral_shuffle', {}); cp('ski_jump', 'lateral_hop', {}); cp('squat_punch', 'bodyweight_squat', {}); cp('half_burpee', 'squat_thrust', {}); cp('pop_squat', 'jump_squat', {}); cp('squat_to_kick', 'bodyweight_squat', {});
  cp('plank_reach', 'plank_shoulder_tap', {}); cp('plank_leg_lift', 'plank', {}); cp('jackknife_situp', 'v_up', {}); cp('lying_hip_raise', 'leg_raise', {}); cp('sit_up_twist', 'situp', {}); cp('bear_plank_tap', 'bear_hold', {}); cp('pike_crunch', 'plank_to_down_dog', {});
  cp('prone_row_squeeze', 'prone_lat_pulldown', {}); cp('back_widow', 'prone_w_raise', {}); cp('side_to_side_pushup', 'pushup', {}); cp('walkout_pushup', 'inchworm', {}); cp('pushup_plank_jack', 'pushup', {}); cp('sphinx_pushup', 'plank_up_down', {}); cp('single_arm_wall_pushup', 'wall_pushup', {}); cp('wall_slide_press', 'wall_angel', {});
  cp('glute_bridge_kick', 'bridge_march', {}); cp('skater_squat_bw', 'shrimp_squat', {}); cp('sissy_squat_assisted', 'reverse_nordic', {}); cp('walking_rdl_bw', 'single_leg_rdl', {}); cp('wall_hip_hinge', 'good_morning_bw', {}); cp('isometric_lunge_pulse', 'static_lunge_hold', { fast: true, hold: false }); cp('cyclist_squat_bw', 'bodyweight_squat', {}); cp('crab_kick', 'crab_walk', {});
  // ---- batch 6 ----
  cp('explosive_pushup', 'pushup', {});
  cp('pushup_shoulder_tap', 'plank_shoulder_tap', {});
  cp('wide_incline_pushup', 'incline_pushup', {});
  cp('incline_diamond_pushup', 'diamond_pushup', {});
  cp('knee_diamond_pushup', 'knee_pushup', {});
  cp('offset_pushup', 'pushup', {});
  cp('pike_pushup_wide', 'pike_pushup', {});
  cp('kneeling_pike_pushup', 'pike_pushup', {});
  cp('bw_triceps_extension', 'pushup', {});
  cp('jump_squat_180', 'jump_squat', {});
  cp('narrow_squat', 'bodyweight_squat', {});
  cp('sumo_squat_pulse', 'sumo_squat', {});
  cp('curtsy_lunge_pulse', 'lateral_lunge', {});
  cp('reverse_lunge_balance', 'reverse_lunge', {});
  cp('step_down_chair', 'step_up', {});
  cp('single_leg_chair_squat', 'pistol_squat', {});
  cp('wall_sit_march', 'wall_sit', {});
  cp('wall_sit_calf_raise', 'wall_sit', {});
  cp('single_leg_bridge_hold', 'single_leg_bridge', {});
  cp('staggered_squat', 'split_squat', {});
  cp('side_lunge_balance', 'lateral_lunge', {});
  cp('tempo_lunge', 'reverse_lunge', {});
  cp('wide_glute_bridge', 'glute_bridge', {});
  cp('single_leg_calf_hold', 'calf_raise', {});
  cp('heel_elevated_squat', 'bodyweight_squat', {});
  cp('lateral_bound', 'lateral_hop', {});
  cp('squat_jack', 'jumping_jack', {});
  cp('step_up_knee_drive', 'step_up', {});
  cp('leg_lower_hold', 'leg_raise', {});
  cp('plank_knee_to_elbow', 'mountain_climber', {});
  cp('side_plank_rotation', 'plank', {});
  cp('hollow_flutter', 'flutter_kick', {});
  cp('reach_situp', 'situp', {});
  cp('tuck_crunch', 'reverse_crunch', {});
  cp('heel_slide_dead_bug', 'dead_bug', {});
  cp('oblique_v_up', 'v_up', {});
  cp('plank_walkout', 'inchworm', {});
  cp('mountain_climber_slow', 'mountain_climber', {});
  cp('supine_toe_tap', 'dead_bug', {});
  cp('long_lever_crunch', 'crunch', {});
  cp('plank_rock', 'plank', {});
  cp('prone_i_raise', 'prone_y_raise', {});
  cp('cobra_lift', 'cobra_hold', {});
  cp('doorframe_row', 'prone_lat_pulldown', {});
  cp('table_row', 'prone_lat_pulldown', {});
  cp('reverse_angel_hold', 'reverse_snow_angel', {});
  cp('superman_pulse', 'superman', {});
  cp('plank_arm_circle', 'plank_shoulder_tap', {});
  cp('shuffle_punch', 'high_knees', {});
  cp('side_bear_crawl', 'bear_crawl', {});
  cp('frogger', 'squat_thrust', {});
  cp('lunge_punch', 'reverse_lunge', {});
  cp('standing_knee_strike', 'standing_knee_to_elbow', {});
  cp('tuck_jump_burpee', 'burpee', {});
  cp('fast_feet', 'high_knees', {});
  cp('crab_reach', 'reverse_plank', {});
  // ---- batch 7 ----
  cp('one_arm_pushup_negative', 'pushup', {});
  cp('pushup_to_pike', 'pike_pushup', {});
  cp('knuckle_pushup', 'pushup', {});
  cp('cross_hand_pushup', 'pushup', {});
  cp('decline_diamond_pushup', 'diamond_pushup', {});
  cp('wide_knee_pushup', 'knee_pushup', {});
  cp('incline_archer_pushup', 'incline_pushup', {});
  cp('halfway_hold_pushup', 'pushup_hold_bottom', {});
  cp('planche_lean_hold', 'pseudo_planche_pushup', {});
  cp('bear_pushup', 'pushup', {});
  cp('one_leg_pushup', 'pushup', {});
  cp('wall_clap_pushup', 'wall_pushup', {});
  cp('pistol_squat_assisted', 'pistol_squat', {});
  cp('skater_squat', 'pistol_squat', {});
  cp('sissy_squat_bw', 'bodyweight_squat', {});
  cp('power_skip', 'high_knees', {});
  cp('bounding_stride', 'broad_jump', {});
  cp('walking_lunge_pulse', 'walking_lunge', {});
  cp('reverse_to_forward_lunge', 'reverse_lunge', {});
  cp('lunge_with_twist', 'reverse_lunge', {});
  cp('split_squat_pulse', 'split_squat', {});
  cp('split_squat_hold', 'static_lunge_hold', {});
  cp('prisoner_squat', 'bodyweight_squat', {});
  cp('overhead_squat_bw', 'bodyweight_squat', {});
  cp('feet_elevated_bridge', 'glute_bridge', {});
  cp('slow_negative_calf_raise', 'calf_raise', {});
  cp('frog_squat', 'deep_squat_hold', {});
  cp('squat_to_lunge_jump', 'jumping_lunge', {});
  cp('slow_bicycle_crunch', 'bicycle_crunch', {});
  cp('leg_raise_hip_lift', 'leg_raise', {});
  cp('toe_reach_crunch', 'reverse_crunch', {});
  cp('butterfly_situp', 'situp', {});
  cp('twisting_situp', 'situp', {});
  cp('v_sit_hold', 'boat_hold', {});
  cp('tuck_sit_hold', 'boat_hold', {});
  cp('side_plank_knee', 'plank', {});
  cp('copenhagen_plank_bw', 'plank', {});
  cp('plank_tuck_jump', 'mountain_climber', {});
  cp('spider_plank', 'mountain_climber', {});
  cp('plank_hip_lift', 'plank_hip_twist', {});
  cp('elbow_plank_tap', 'plank_shoulder_tap', {});
  cp('lying_knee_to_chest', 'reverse_crunch', {});
  cp('reverse_crunch_pulse', 'reverse_crunch', {});
  cp('hollow_hold_arms_up', 'hollow_hold', {});
  cp('slow_dead_bug', 'dead_bug', {});
  cp('bird_dog_crunch', 'bird_dog', {});
  cp('bird_dog_hold', 'bird_dog', {});
  cp('cross_leg_crunch', 'cross_crunch', {});
  cp('standing_side_crunch', 'standing_knee_to_elbow', {});
  cp('seated_torso_twist', 'russian_twist', {});
  cp('plank_to_side_plank', 'plank', {});
  cp('superman_pull_back', 'superman', {});
  cp('wall_angel_hold', 'wall_angel', {});
  cp('swim_kicks', 'swimmer', {});
  cp('wall_triceps_press', 'wall_triceps_extension', {});
  cp('forearm_to_high_plank', 'plank_up_down', {});
  cp('single_leg_bridge_march', 'bridge_march', {});
  cp('quadruped_leg_lift', 'donkey_kick', {});
  cp('single_leg_jump_rope', 'jump_rope_air', {});
  cp('boxer_skip', 'pogo_hop', {});
  cp('scissor_jacks', 'jumping_jack', {});
  cp('sprint_start_drive', 'sprint_in_place', {});
  cp('bunny_hops', 'pogo_hop', {});
  cp('in_out_squat_jump', 'jump_squat', {});
  cp('running_man', 'high_knees', {});
  cp('jab_cross_squat', 'squat_punch', {});
  cp('burpee_broad_jump', 'burpee', {});
  cp('twisting_mountain_climber', 'cross_body_mountain_climber', {});
  cp('reverse_bear_crawl', 'bear_crawl', {});
  cp('inchworm_pushup', 'inchworm', {});
  cp('db_goblet_reverse_lunge', 'db_reverse_lunge', {});
  cp('db_split_squat', 'db_lunge', {});
  cp('db_bulgarian_split_squat', 'bulgarian_split_squat', {});
  cp('db_single_arm_press', 'db_shoulder_press', {});
  cp('db_push_press', 'db_thruster', {});
  cp('db_cross_body_hammer', 'db_curl', {});
  cp('db_spider_curl', 'db_curl', {});
  cp('db_glute_bridge', 'glute_bridge', {});
  cp('db_lateral_lunge', 'lateral_lunge', {});
  cp('band_hip_thrust', 'glute_bridge', {});
  cp('barbell_split_squat', 'barbell_lunge', {});
  cp('machine_preacher_curl', 'machine_biceps_curl', {});
  cp('backpack_deadlift', 'backpack_rdl', {});
  cp('backpack_split_squat', 'backpack_lunge', {});
  cp('backpack_reverse_lunge', 'backpack_lunge', {});

  F.demoKit = { get: function (id) { return D[id]; }, alias: function (id, from, o) { if (D[from]) def(id, D[from].poses, mk({ v: D[from].v, props: D[from].props, tall: D[from].tall, fast: D[from].fast, hold: D[from].hold }, o)); }, mk: mk, stand: stand, sup: sup, quad: quad, prone: prone, line: line, def: def, fr: fr, sq: sq, br: br };

  /* ---------- rendering ---------- */
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function pose(P) {      // resolve joints for a side-view pose
    var hip = P.h, d = [P.s[0] - hip[0], P.s[1] - hip[1]], L = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
    var sh = [hip[0] + d[0] / L * TOR, hip[1] + d[1] / L * TOR];
    var head = [sh[0] + d[0] / L * 8.5, sh[1] + d[1] / L * 8.5];
    var hand = P.hd || [sh[0], sh[1] + 24];
    var a = ik(sh, hand, UA, FA, 1);
    var l1 = ik(hip, P.f, THI, SHN, -1);
    var l2 = P.f2 ? ik(hip, P.f2, THI, SHN, -1) : null;
    return { hip: hip, sh: sh, head: head, arm: a, leg: l1, leg2: l2 };
  }
  /* ---- mannequin renderer: filled, tapered body instead of line sticks ---- */
  var OUT = 'var(--bg)';
  function limb(g, a, b, w1, w2, fill, op) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    var r1 = w1 / 2, r2 = w2 / 2, o = op || 1;
    el('circle', { cx: a[0], cy: a[1], r: r1, fill: fill, stroke: OUT, 'stroke-width': 0.5, opacity: o }, g);
    el('circle', { cx: b[0], cy: b[1], r: r2, fill: fill, stroke: OUT, 'stroke-width': 0.5, opacity: o }, g);
    var pts = [[a[0] + nx * r1, a[1] + ny * r1], [b[0] + nx * r2, b[1] + ny * r2], [b[0] - nx * r2, b[1] - ny * r2], [a[0] - nx * r1, a[1] - ny * r1]].map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ');
    el('polygon', { points: pts, fill: fill, opacity: o }, g);
  }
  function shadow(g, x, w) { el('ellipse', { cx: x, cy: GROUND + 2, rx: w, ry: 1.7, fill: 'var(--line)', opacity: 0.7 }, g); }
  function head(g, c, ang) {
    el('circle', { cx: c[0], cy: c[1], r: 6, fill: 'var(--fg)', stroke: OUT, 'stroke-width': 0.6 }, g);
  }
  function drawSide(g, P, props) {
    var q = pose(P), C = 'var(--fg)', A = 'var(--accent)', F2 = 'var(--muted)';
    if (props) {
      if (props.box) { var b = props.box; el('rect', { x: b[0] - b[2] / 2 - 4, y: b[1], width: b[2] + 8, height: GROUND - b[1], rx: 2, fill: 'var(--raised)', stroke: 'var(--line)' }, g); }
      if (props.wall) el('rect', { x: props.wall - 6, y: 20, width: 6, height: 70, fill: 'var(--raised)', stroke: 'var(--line)' }, g);
    }
    shadow(g, (q.hip[0] + q.leg.end[0]) / 2, 24);
    if (q.leg2) { limb(g, q.hip, q.leg2.j, 7.4, 5.6, F2); limb(g, q.leg2.j, q.leg2.end, 5.6, 4, F2); limb(g, q.leg2.end, [q.leg2.end[0] + 6, Math.min(GROUND, q.leg2.end[1] + 4)], 3.6, 2.6, F2); }
    // far arm behind the torso
    limb(g, q.sh, q.arm.j, 4.6, 3.8, F2, 0.85); limb(g, q.arm.j, q.arm.end, 3.8, 3, F2, 0.85);
    limb(g, q.hip, q.leg.j, 8, 6, C); limb(g, q.leg.j, q.leg.end, 6, 4.2, C);
    limb(g, q.leg.end, [q.leg.end[0] + 6.5, Math.min(GROUND, q.leg.end[1] + 4.5)], 3.8, 2.8, C);
    limb(g, q.hip, q.sh, 9.5, 11.5, A);                           // torso: waist to chest
    limb(g, q.sh, q.head, 3.6, 3.6, C);                            // neck
    head(g, q.head);
    limb(g, q.sh, q.arm.j, 5, 4, C); limb(g, q.arm.j, q.arm.end, 4, 3.2, C);
    el('circle', { cx: q.arm.end[0], cy: q.arm.end[1], r: 2.3, fill: C, stroke: OUT, 'stroke-width': 0.5 }, g);
    if (P.db) { el('line', { x1: q.arm.end[0] - 4.5, y1: q.arm.end[1], x2: q.arm.end[0] + 4.5, y2: q.arm.end[1], stroke: A, 'stroke-width': 3.6, 'stroke-linecap': 'round' }, g); el('line', { x1: q.arm.end[0] - 4.5, y1: q.arm.end[1], x2: q.arm.end[0] + 4.5, y2: q.arm.end[1], stroke: OUT, 'stroke-width': 0.6, 'stroke-linecap': 'round', opacity: 0.5 }, g); }
    if (P.tow) { el('line', { x1: q.arm.end[0], y1: q.arm.end[1], x2: q.leg.end[0], y2: GROUND - 1, stroke: A, 'stroke-width': 1.4, 'stroke-dasharray': '2 2' }, g); }
  }
  function drawFront(g, P, props) {
    var C = 'var(--fg)', A = 'var(--accent)', cx = 50 + (P.shift || 0) * 0, air = P.air || 0;
    var hy = P.hy - air, fy = GROUND - air;
    var sh = [cx, hy - TOR];
    var fxL = cx - P.fx - (P.shift ? P.shift * 6 : 0), fxR = cx + P.fx + (P.shift ? P.shift * 6 : 0);
    if (P.shift === 1) { fxL = cx - P.fx - 6; fxR = cx + P.fx + 6; }
    shadow(g, cx, 16 + Math.abs(P.fx) * 0.6);
    var legs = [], arms = [];
    [[-1, fxL], [1, fxR]].forEach(function (s) {
      var hipP = [cx + s[0] * 4, hy], foot = [s[1], fy];
      var straight = P.shift && ((P.shift > 0 && s[0] < 0) || (P.shift < 0 && s[0] > 0));
      var l = ik(hipP, foot, THI, SHN, s[0] * 1 * (straight ? 0.001 : 1));
      legs.push([hipP, l, s[0]]);
      var sP = [cx + s[0] * 5.5, sh[1] + 2], ang = (P.ang || 0) * Math.PI / 180;
      var el1 = [sP[0] + s[0] * Math.sin(ang * 0.9) * UA, sP[1] + Math.cos(ang * 0.9) * UA];
      var hnd = [sP[0] + s[0] * Math.sin(ang) * (UA + FA), sP[1] + Math.cos(ang) * (UA + FA)];
      arms.push([sP, el1, hnd, s[0]]);
    });
    legs.forEach(function (o) {
      limb(g, o[0], o[1].j, 7.2, 5.8, C); limb(g, o[1].j, o[1].end, 5.8, 4.2, C);
      limb(g, o[1].end, [o[1].end[0] + o[2] * 4.5, Math.min(GROUND, o[1].end[1] + 2.5)], 3.6, 3, C);
    });
    limb(g, [cx, hy], [cx, sh[1] + 2], 12, 15.5, A);            // torso: hips to shoulders
    limb(g, [cx - 6, sh[1] + 1.5], [cx + 6, sh[1] + 1.5], 4.4, 4.4, C);  // shoulder line
    limb(g, [cx, sh[1]], [cx, sh[1] - 4], 3.6, 3.6, C);
    head(g, [cx, sh[1] - 9.5]);
    arms.forEach(function (o) {
      limb(g, o[0], o[1], 5, 4.2, C); limb(g, o[1], o[2], 4.2, 3.2, C);
      el('circle', { cx: o[2][0], cy: o[2][1], r: 2.3, fill: C, stroke: OUT, 'stroke-width': 0.5 }, g);
      if (P.db) el('circle', { cx: o[2][0], cy: o[2][1], r: 3, fill: A, stroke: OUT, 'stroke-width': 0.6 }, g);
    });
  }

  F.hasDemo = function (id) { return !!D[id]; };
  F.demoIds = function () { return Object.keys(D); };
  F.demoView = function (id, opts) {
    var dm = D[id]; if (!dm) return null;
    opts = opts || {};
    var wrap = document.createElement('div'); wrap.className = 'demo' + (opts.small ? ' small' : '') + (opts.bare ? ' bare' : '');
    var top = dm.tall ? -12 : 8;
    if (dm.v === 'side') { var mn = 90; dm.poses.forEach(function (P) { ['h', 's', 'f', 'f2', 'hd'].forEach(function (k) { if (P[k]) mn = Math.min(mn, P[k][1]); }); }); top = Math.max(-12, Math.min(8, mn - 16)); }
    var svg = el('svg', { viewBox: '0 ' + top + ' 100 ' + (94 - top), role: 'img', 'aria-label': 'Animated demonstration of ' + (F.EX[id] ? F.EX[id].name : id) }, wrap);
    el('line', { x1: 2, y1: GROUND + 2, x2: 98, y2: GROUND + 2, stroke: 'var(--line)', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, svg);
    var g = el('g', {}, svg);
    var tag = document.createElement('span'); tag.className = 'demo-tag'; tag.textContent = 'Start';
    var bar = document.createElement('div'); bar.className = 'demo-bar'; bar.appendChild(tag);
    var play = document.createElement('button'); play.type = 'button'; play.className = 'demo-play'; play.setAttribute('aria-label', 'Pause or play the demo'); play.textContent = 'Pause';
    bar.appendChild(play); if (!opts.bare) wrap.appendChild(bar);

    var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var playing = !reduce, t0 = null, paused = 0, frame = 0, raf = 0, seenIn = false;
    var n = dm.poses.length, seg = dm.fast ? 650 : dm.slow ? 2400 : dm.hold ? 1300 : 1500, pause = dm.hold ? 700 : 280;

    function draw(P, Q, t) {
      while (g.firstChild) g.removeChild(g.firstChild);
      var m = {};
      if (dm.v === 'front') { var k; for (k in P) m[k] = typeof P[k] === 'number' && Q && typeof Q[k] === 'number' ? lerp(P[k], Q[k], t) : P[k]; drawFront(g, m, dm.props); return; }
      var keys = { h: 1, s: 1, f: 1, f2: 1, hd: 1 };
      for (var key in P) m[key] = keys[key] && Q ? mixPt(P[key], Q[key] || P[key], t) : P[key];
      for (var k2 in Q || {}) if (keys[k2] && !m[k2]) m[k2] = Q[k2];
      if (Q && P.f2 && !Q.f2) m.f2 = P.f2;
      drawSide(g, m, dm.props);
    }
    function at(ms) {                    // map time to a pose pair and blend
      var count = dm.loop ? n : (n - 1) * 2, per = seg + pause, total = count * per;
      var tt = ms % total, idx = Math.floor(tt / per), within = tt - idx * per, k = Math.min(1, within / seg);
      var a, b;
      if (dm.loop) { a = idx; b = (idx + 1) % n; }
      else { if (idx < n - 1) { a = idx; b = idx + 1; } else { a = 2 * (n - 1) - idx; b = a - 1; } }
      tag.textContent = (dm.loop ? 'Step ' + (idx + 1) : (idx % 2 === 0 ? (k > 0.5 ? 'Finish' : 'Start') : (k > 0.5 ? 'Start' : 'Finish')));
      if (!dm.loop) { var fwd = idx % 2 === 0; tag.textContent = k < 0.12 || k >= 1 ? (fwd ? 'Start' : 'Finish') : (fwd ? 'Move' : 'Return'); }
      draw(dm.poses[a], dm.poses[b], ease(k));
    }
    draw(dm.poses[opts.still || 0], null, 0);
    if (opts.still != null) return wrap;
    function tick(now) {
      if (wrap.isConnected) seenIn = true; else if (seenIn) return;
      if (playing) { if (t0 === null) t0 = now - frame; frame = now - t0; at(frame); }
      raf = requestAnimationFrame(tick);
    }
    play.textContent = playing ? 'Pause' : 'Play';
    play.addEventListener('click', function () { playing = !playing; if (playing) t0 = null; play.textContent = playing ? 'Pause' : 'Play'; if (!playing) { draw(dm.poses[0], null, 0); } });
    raf = requestAnimationFrame(tick);
    return wrap;
  };
})();
