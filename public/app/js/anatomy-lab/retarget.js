/* Retargeter: drives the rigged Open Anatomy character from the library's existing movement-pattern poses (x3d/families.js getAnim).
   A pose there is a set of joint segments for a simple figure (a -> b plus a facing vector). Here each segment is mapped onto this model:
   root and spine are oriented from the pelvis/torso/head segments, arms and legs are solved with two-bone IK to the pose's wrist and ankle
   positions (the pose's knee/elbow positions give the bend direction), feet follow the pose's foot segments. Feet and hands that rest on the
   floor in the pose rest on the floor here; the proportions differ slightly, so every exercise is measured per frame (see qa()). */
import { getAnim, } from '../x3d/families.js';
import { sample, duration, DIM } from '../x3d/anims.js';

const smoother = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };

export function makeRetarget(THREE, rig, skinMesh, exId, exMeta) {
  const anim = getAnim(exId, exMeta || {}); if (!anim) throw new Error('No movement pattern for ' + exId);
  const { bones, J } = rig, V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion;
  const hipC = V((J.hip_l[0] + J.hip_r[0]) / 2, (J.hip_l[1] + J.hip_r[1]) / 2, (J.hip_l[2] + J.hip_r[2]) / 2);
  const len = (a, b) => V(...J[a]).distanceTo(V(...J[b]));
  const st = { footDy: 0, A: 0.08, k: 1, handDy: 0, clampMax: 0, offF: { l: 0, r: 0 }, offH: { l: 0, r: 0 }, plF: { l: false, r: false }, plH: { l: false, r: false } };
  const worldQ = (b) => { b.updateWorldMatrix(true, false); return b.getWorldQuaternion(new Q()); };
  const setWorldQ = (b, q) => { const pq = b.parent ? worldQ(b.parent) : new Q(); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
  const rest = (a, b) => V(...J[b]).sub(V(...J[a])).normalize();
  const orient = (p0, s0, p, s) => {
    const q1 = new Q().setFromUnitVectors(p0, p), s0r = s0.clone().applyQuaternion(q1);
    const a = s0r.clone().addScaledVector(p, -s0r.dot(p)), b = s.clone().addScaledVector(p, -s.dot(p));
    if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return q1; a.normalize(); b.normalize();
    return new Q().setFromAxisAngle(p, Math.atan2(a.clone().cross(b).dot(p), a.dot(b))).multiply(q1);
  };
  function resetBones() { rig.list.forEach((b) => { if (b !== rig.root) b.quaternion.identity(); }); rig.root.quaternion.identity(); rig.root.position.set(...J.pelvis); rig.root.updateMatrixWorld(true); }
  /* old-figure space -> this model: scaled about the ankle height so the floor stays the floor */
  const T = (p) => V(p.x * st.k, (p.y - DIM.ankleH) * st.k + st.A, p.z * st.k);
  const ant = V(0, 0, 1), upY = V(0, 1, 0);
  function limb(upB, foB, S, Tg, U, F, pole, restA, restB, sign) {
    const to = Tg.clone().sub(S); let D = to.length(); const dir = to.clone().divideScalar(D), full = (U + F) * 0.9995; st.clampMax = Math.max(st.clampMax, D / full); D = Math.min(full, Math.max(Math.abs(U - F) + 1e-3, D));
    const Tc = S.clone().addScaledVector(dir, D), aa = (U * U - F * F + D * D) / (2 * D), h = Math.sqrt(Math.max(0, U * U - aa * aa));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).addScaledVector(dir, -dir.z); perp.normalize();
    const E = S.clone().addScaledVector(dir, aa).addScaledVector(perp, h), sec = perp.clone().multiplyScalar(sign);
    setWorldQ(upB, orient(rest(...restA), ant, E.clone().sub(S).normalize(), sec)); setWorldQ(foB, orient(rest(...restB), ant, Tc.clone().sub(E).normalize(), sec));
  }
  const sg = (pose, n) => { const s = pose.segs[n]; return { a: T(s.a), b: T(s.b), f: s.front.clone().normalize(), d: s.b.clone().sub(s.a).normalize() }; };
  function apply(pose, breath = 0) {
    resetBones(); const pel = pose.segs.pelvis, tor = pose.segs.torso, hd = pose.segs.head;
    const hip0 = T(pel.a), Rr = orient(rest('pelvis', 'spine'), ant, pel.b.clone().sub(pel.a).normalize(), pel.front.clone().normalize());
    rig.root.quaternion.copy(Rr); rig.root.position.copy(hip0.clone().sub(hipC.clone().sub(V(...J.pelvis)).applyQuaternion(Rr))); rig.root.updateMatrixWorld(true);
    const qc = orient(rest('spine', 'neck'), ant, tor.b.clone().sub(tor.a).normalize(), tor.front.clone().normalize()); setWorldQ(bones.chest, qc);
    const qh = orient(rest('head', 'headTop'), ant, hd.b.clone().sub(hd.a).normalize(), hd.front.clone().normalize());
    setWorldQ(bones.neck, qc.clone().slerp(qh, 0.5)); setWorldQ(bones.head, qh);
    for (const s of ['l', 'r']) {
      const N = s === 'l' ? 'L' : 'R', m = s === 'l' ? 1 : -1, J2 = pose.joints;
      const th = bones['thigh_' + s], ank = T(J2['ankle' + N]); st.plF[s] = J2['ankle' + N].y < 0.12; st.plH[s] = J2['wrist' + N].y < 0.14; ank.y += st.offF[s]; const kn0 = 0,  kn = T(J2['knee' + N]), hp = T(J2['hip' + N]); void kn0;
      limb(th, bones['shin_' + s], th.getWorldPosition(V(0, 0, 0)), ank, len('hip_' + s, 'knee_' + s), len('knee_' + s, 'ankle_' + s), kn.clone().sub(hp), ['hip_' + s, 'knee_' + s], ['knee_' + s, 'ankle_' + s], 1);
      const ft = pose.segs['foot' + N];
      if (st.plF[s] && (kn.y - ank.y > 0.25 || !/bird_dog|quadruped|donkey|fire_hydrant/.test(exId))) setWorldQ(bones['foot_' + s], orient(rest('ankle_' + s, 'toe_' + s), upY, ft.b.clone().sub(ft.a).normalize(), ft.front.clone().normalize()));
      else if (st.plF[s] && /bird_dog|quadruped|donkey|fire_hydrant/.test(exId)) setWorldQ(bones['foot_' + s], orient(rest('ankle_' + s, 'toe_' + s), upY, ft.b.clone().sub(ft.a).normalize(), V(0, -1, 0))); /* kneeling: instep on the floor */
      else { /* lifted foot: swing from the shin only, so the ankle never twists 180 degrees */
        const qs = worldQ(bones['shin_' + s]), rd = rest('ankle_' + s, 'toe_' + s).applyQuaternion(qs), tg = ft.b.clone().sub(ft.a).normalize();
        setWorldQ(bones['foot_' + s], new Q().setFromUnitVectors(rd, tg).multiply(qs));
      }
      const up = bones['upperarm_' + s], fo = bones['forearm_' + s], S = up.getWorldPosition(V(0, 0, 0)), wr = T(J2['wrist' + N]), el = T(J2['elbow' + N]), sh = T(J2['shoulder' + N]);
      if (st.plH[s]) wr.z = S.z + (wr.z - sh.z); /* planted hand stays under the shoulder it had in the old figure, measured on this rig */
      wr.y += st.offH[s]; /* contact solver below keeps planted palms exactly on the floor */
      limb(up, fo, S, wr, len('shoulder_' + s, 'elbow_' + s), len('elbow_' + s, 'wrist_' + s), el.clone().sub(sh), ['shoulder_' + s, 'elbow_' + s], ['elbow_' + s, 'wrist_' + s], -1);
      const pal = V(-m, 0, 0), fd = V(...J['fingers_' + s]).sub(V(...J['wrist_' + s])).normalize().applyQuaternion(worldQ(fo)); /* hand continues the forearm */
      setWorldQ(bones['hand_' + s], worldQ(fo)); void pal; void fd;
      if (st.plH[s]) { const h = handFrame(s); setWorldQ(bones['hand_' + s], orient(h.f0, h.n0, V(m * 0.1, 0, 1).normalize(), V(0, -1, 0))); } /* planted palm lies flat, fingers forward */
      else if (fd.z > 0.55 && Math.abs(fd.y) < 0.65) { const h = handFrame(s); setWorldQ(bones['hand_' + s], orient(h.f0, h.n0, fd, V(0, -1, 0))); } /* arms reaching forward: palms down, not splayed claws */
    }
    bones.chest.quaternion.multiply(new Q().setFromAxisAngle(V(1, 0, 0), -0.03 * breath)); rig.root.updateMatrixWorld(true); rig.skeleton.update();
  }

  const g = skinMesh.geometry, PA = g.attributes.position.array, SIA = g.attributes.skinIndex.array, SWA = g.attributes.skinWeight.array, N = g.attributes.position.count;
  const frames = {};
  function handFrame(side) {
    if (frames[side]) return frames[side];
    const m = side === 'l' ? 1 : -1, hb = rig.names.map((nm) => nm === 'hand_' + side || (nm.startsWith('fing_') && nm.endsWith('_' + side))), pts = [];
    for (let i = 0; i < N; i++) { let w = 0; for (let k = 0; k < 4; k++) if (hb[SIA[i * 4 + k]]) w += SWA[i * 4 + k]; if (w > 0.5) pts.push(PA[i * 3], PA[i * 3 + 1], PA[i * 3 + 2]); }
    const n = pts.length / 3, c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += pts[i * 3 + k] / n;
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < n; i++) { const d = [pts[i * 3] - c[0], pts[i * 3 + 1] - c[1], pts[i * 3 + 2] - c[2]]; for (let a = 0; a < 3; a++) for (let b2 = 0; b2 < 3; b2++) C[a][b2] += d[a] * d[b2] / n; }
    const power = (A, seed) => { let v = V(...seed); for (let it = 0; it < 60; it++) { v = V(A[0][0] * v.x + A[0][1] * v.y + A[0][2] * v.z, A[1][0] * v.x + A[1][1] * v.y + A[1][2] * v.z, A[2][0] * v.x + A[2][1] * v.y + A[2][2] * v.z).normalize(); } const l = V(A[0][0] * v.x + A[0][1] * v.y + A[0][2] * v.z, A[1][0] * v.x + A[1][1] * v.y + A[1][2] * v.z, A[2][0] * v.x + A[2][1] * v.y + A[2][2] * v.z).dot(v); return [v, l]; };
    const [e1, l1] = power(C, [0.1, -1, 0.2]); const C2 = C.map((r, a) => r.map((x, b2) => x - l1 * [e1.x, e1.y, e1.z][a] * [e1.x, e1.y, e1.z][b2]));
    const [e2] = power(C2, [0.3, 0.1, 1]); const e3 = e1.clone().cross(e2).normalize();
    const f0 = e1.clone(), tip = V(...J['fingers_' + side]).sub(V(...J['wrist_' + side])); if (f0.dot(tip) < 0) f0.negate();
    const n0 = e3.clone(); if (n0.dot(V(-m, 0, 0)) < 0) n0.negate();
    const w0 = e2.clone(); if (w0.dot(V(0, 0, 1)) < 0) w0.negate();
    return (frames[side] = { f0, n0, w0, count: n });
  }
  const isFoot = new Uint8Array(N), isHand = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let f = 0, h = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const nm = rig.names[SIA[i * 4 + k]]; if (nm.startsWith('foot_')) f += w; else if (nm.startsWith('hand_') || nm.startsWith('fing_')) h += w; } isFoot[i] = f > 0.5 ? 1 : 0; isHand[i] = h > 0.5 ? 1 : 0; }
  let M = rig.skeleton.boneMatrices;
  const skinY = (i) => { const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; let r = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const o = SIA[i * 4 + k] * 16; r += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); } return r; };
  const skinZ = (i) => { const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; let r = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const o = SIA[i * 4 + k] * 16; r += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); } return r; };
  const minY = (f) => { M = rig.skeleton.boneMatrices; let m = 1e9; for (let i = 0; i < N; i++) if (f(i)) { const y = skinY(i); if (y < m) m = y; } return m; };

  const timeline = anim.timeline, cycle = duration(anim);
  const CFG = {
    id: exId, name: exMeta && exMeta.name || exId, intro: 1.2, cycle, phases: timeline.map((p) => ({ id: p.kind, label: p.label, dur: p.d })), muscleExercise: ({ pushupV: 'pushup', squatV: 'bodyweight_squat', lunge: 'bodyweight_squat', sideLunge: 'bodyweight_squat', pistol: 'bodyweight_squat', wallSit: 'bodyweight_squat' })[anim.family] || null, patternBased: true, loopOnly: false,
    camera: { target: [0, 0.6, 0], halfLength: 1.0, view: 'side' }, blurb: 'Movement pattern from the STRIVON exercise library, retargeted onto this character. Feet and hands that rest on the floor are measured every frame.',
  };
  function calibrate() {
    st.footDy = 0; resetBones(); rig.skeleton.update(); st.footDy = minY((i) => isFoot[i]); const ankY = J.ankle_l[1] - st.footDy; st.A = ankY;
    st.k = (J.hip_l[1] - J.ankle_l[1]) / (DIM.thigh + DIM.shin); st.k = (len('hip_l', 'knee_l') + len('knee_l', 'ankle_l')) / (DIM.thigh + DIM.shin);
    /* camera frame from where the figure goes over the whole movement */
    const lo = V(9, 9, 9), hi = V(-9, -9, -9); for (let u = 0; u <= 1; u += 0.1) { const p = anim.pose(sample(anim, u).p); Object.values(p.segs).forEach((sg2) => { [sg2.a, sg2.b].forEach((q) => { const t = T(q); lo.min(t); hi.max(t); }); }); hi.y = Math.max(hi.y, lo.y + 0.3); }
    const c = lo.clone().add(hi).multiplyScalar(0.5), ext = hi.clone().sub(lo); CFG.camera = { halfHeight: ext.y / 2 + 0.12, target: [0, Math.max(0.3, c.y), c.z], halfLength: Math.max(0.85, Math.max(ext.x > ext.z * 1.25 ? ext.x : ext.z, ext.y * 1.0) / 2 + 0.22), view: ext.x > ext.z * 1.25 ? 'front' : 'side' };
    st.prop = null;
    if (exId === 'wall_sit' || exId === 'sit_to_stand' || exId === 'box_squat_chair') {
      let backZ = 9, topMax = 9, bestU = 0; const keep = [];
      for (let u = 0; u <= 1.0001; u += 0.05) {
        const r = anim.pose(sample(anim, Math.min(u, 0.999)).p); solve(r, 0); M = rig.skeleton.boneMatrices;
        let zb = 9, yt = -9; for (let i = 0; i < N; i++) if (!isFoot[i] && !isHand[i]) { const z = skinZ(i); if (z < zb) zb = z; const y = skinY(i); if (y > yt) yt = y; }
        backZ = Math.min(backZ, zb); if (yt < topMax) { topMax = yt; bestU = u; }
      }
      const r2 = anim.pose(sample(anim, Math.min(bestU, 0.999)).p); solve(r2, 0); M = rig.skeleton.boneMatrices;
      let zb2 = 9; for (let i = 0; i < N; i++) if (!isFoot[i] && !isHand[i]) zb2 = Math.min(zb2, skinZ(i));
      let seatY = 9, zs = 0, n = 0; for (let i = 0; i < N; i++) if (!isFoot[i] && !isHand[i] && skinZ(i) < zb2 + 0.14) { const y = skinY(i); if (y > 0.2 && y < seatY) seatY = y; }
      for (let i = 0; i < N; i++) if (!isFoot[i] && !isHand[i] && skinZ(i) < zb2 + 0.14) { const y = skinY(i); if (y < seatY + 0.03 && y > 0.2) { zs += skinZ(i); n++; } }
      st.prop = { backZ, seatY: seatY - 0.01, seatZ: n ? zs / n : zb2 + 0.1 };
    }
    return { k: st.k, A: st.A, footDy: st.footDy };
  }
  function at(t) {
    const { intro } = CFG; const u0 = t < intro ? 0 : ((t - intro) % cycle) / cycle, rep = t < intro ? 0 : Math.floor((t - intro) / cycle);
    const sm = t < intro ? { p: anim.timeline[0].from, i: 0, phase: anim.timeline[0] } : sample(anim, u0);
    return { p: sm.p, phase: t < intro ? 'Get set: ' + anim.timeline[0].label : sm.phase.label, text: sm.phase.text, rep, cycleT: u0, intro: t < intro, breath: t < intro ? 0.5 - 0.5 * Math.cos(2 * Math.PI * t / intro) : 0.5 - 0.5 * Math.cos(2 * Math.PI * u0) };
  }
  const sideSet = (nm, side) => { const bi = rig.names.indexOf(nm + '_' + side), a = new Uint8Array(N); for (let i = 0; i < N; i++) { let w = 0; for (let k = 0; k < 4; k++) if (SIA[i * 4 + k] === bi) w += SWA[i * 4 + k]; a[i] = w > 0.5 ? 1 : 0; } return a; };
  const sets = { footL: sideSet('foot', 'l'), footR: sideSet('foot', 'r'), handL: sideSet('hand', 'l'), handR: sideSet('hand', 'r') };
  /* contact solver: a foot or hand that rests on the floor in the pose is lifted/lowered until the lowest vertex of the skinned mesh touches y = 0 */
  function solve(p, breath) {
    st.offF.l = st.offF.r = st.offH.l = st.offH.r = 0; apply(p, breath);
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const s of ['l', 'r']) {
        { const m = minY((i) => sets['foot' + s.toUpperCase()][i]); if (st.plF[s] ? Math.abs(m) > 4e-4 : m < -4e-4) { st.offF[s] -= m; any = true; } }
        { const m = minY((i) => sets['hand' + s.toUpperCase()][i]); if (st.plH[s] ? Math.abs(m) > 4e-4 : m < -4e-4) { st.offH[s] -= m; any = true; } }
      }
      if (!any) break; apply(p, breath);
    }
  }

  /* implements held in the hands (barbell, dumbbells, kettlebell, pull-up bar). Retargeted hands are re-oriented so the palm wraps the implement,
     then the finger bones close around it; the props are drawn in world coordinates. */
  const needs = (exMeta && exMeta.needs) || [], GREYL = 0xc2c6cd, GREYD = 0x3b3e45;
  const SINGLE_DB = /^(goblet_squat|db_overhead_triceps|db_pullover|db_floor_pullover|db_woodchop|db_russian_twist|db_swing|db_sumo_squat|db_front_squat_one|db_hip_thrust|db_glute_bridge)$/;
  const RING = /^ring_(row|row_feet_elevated|pullup|chinup|knee_raise|pushup)$/, BAGID = /^backpack_(lunge|reverse_lunge|split_squat|bulgarian_split_squat|overhead_triceps|rdl|deadlift|hip_thrust)$/, KB1 = /^kb_(press|push_press)$/;
  const CABLE_ID = /^(lat_pulldown|close_grip_lat_pulldown|reverse_grip_lat_pulldown|machine_wide_pulldown|machine_neutral_pulldown|face_pull|triceps_pushdown|seated_cable_row|single_arm_cable_row|low_to_high_cable_fly|high_to_low_cable_fly|wide_grip_cable_row|single_arm_cable_press)$/;
  const isSmith = /^smith_/.test(exId), isCable = !isSmith && (needs.includes('cables') || CABLE_ID.test(exId)), isBand = !isSmith && !isCable && (needs.includes('bands') || /^band_|^pallof_press$/.test(exId));
  const LEGCAB = /glute_kickback|hip_abduction|leg_curl|leg_extension|fire_hydrant|hip_extension|seated_abduction/.test(exId) && (isCable || isBand);
  const BARCAB = /^(triceps_pushdown|lat_pulldown|close_grip_lat_pulldown|reverse_grip_lat_pulldown|machine_wide_pulldown|machine_neutral_pulldown|cable_curl|cable_upright_row|cable_straight_arm_pulldown|cable_reverse_curl_ez|wide_grip_cable_row|cable_seated_row_wide_overhand|cable_standing_press)$/.test(exId);
  const FOOTBAND = /good_morning|squat|curl|shoulder_press|front_raise|lateral_raise|overhead_triceps|deadlift|upright_row|single_arm_press|hammer/.test(exId) && isBand;
  /* machine handles: grips on the levers of selectorised / plate-loaded machines */
  const HDLK = /^(machine_(chest_press|shoulder_press)|plate_loaded_(chest_press|shoulder_press)|single_arm_chest_press_machine|machine_incline_press|plate_loaded_incline_press|machine_decline_press)$/.test(exId) ? 'press' : /^(machine_(row|chest_supported_row|single_arm_row)|plate_loaded_(high|low)_row)$/.test(exId) ? 'row' : /^(reverse_pec_deck|pec_deck|machine_rear_delt_row)$/.test(exId) ? 'pec' : /^(machine_biceps_curl|machine_preacher_curl|machine_bicep_curl_single)$/.test(exId) ? 'curl' : null;
  const impl = RING.test(exId) ? 'chin' : HDLK ? 'hdl' : isSmith ? 'bar' : isCable ? 'cab' : isBand ? 'band' : /landmine|plate_loaded|machine/.test(exId) ? null : (SINGLE_DB.test(exId) || BAGID.test(exId)) ? 'db1' : needs.includes('barbell') ? 'bar' : needs.includes('dumbbells') ? 'db' : needs.includes('kettlebell') ? 'kb' : needs.includes('pullup_bar') ? 'chin' : null;
  const underhand = /curl|underhand|chinup|close_grip_pullup|supinated/.test(exId) && !/reverse|drag|hammer/.test(exId) || exId === 'reverse_grip_lat_pulldown', neutralGrip = /hammer|neutral|close_grip_lat|squeeze|hex|tate|farmer|suitcase|deadlift_hammer/.test(exId) || HDLK === 'row';
  const GP = { u: -0.006, v: 0.03, r: 0.016, th: [0.55, 0.7, 0.45] };
  /* cable / band set-up: sample the whole rep once to find which limbs move, then put the anchor beyond the START of the movement so the line is taut against the pull */
  function computeCable() {
    const hc = (s) => { const hb = bones['hand_' + s]; hb.updateWorldMatrix(true, false); return hb.localToWorld(V(...J['mi0_' + s]).addScaledVector(rig.fRest, GP.u).addScaledVector(rig.nRest, GP.v).sub(V(...J['wrist_' + s]))); };
    const H = { l: [], r: [] }, F = { l: [], r: [] };
    for (let u = 0; u < 1; u += 0.05) { const p = anim.pose(sample(anim, u).p); solve(p, 0); rig.root.updateMatrixWorld(true); for (const s of ['l', 'r']) { H[s].push(hc(s)); F[s].push(bones['foot_' + s].getWorldPosition(V(0, 0, 0))); } }
    const rng = (a) => { let m = 0; for (const p of a) for (const q of a) m = Math.max(m, p.distanceTo(q)); return m; };
    const act = { l: rng(H.l) > 0.14, r: rng(H.r) > 0.14 }; let leg = null;
    if (LEGCAB) { act.l = act.r = false; leg = rng(F.l) >= rng(F.r) ? 'l' : 'r'; }
    const track = LEGCAB ? F[leg] : (act.l && act.r ? H.l.map((p, i) => p.clone().add(H.r[i]).multiplyScalar(0.5)) : act.l ? H.l : act.r ? H.r : H.l);
    const A = track[0].clone(); let B = track[0], bd = -1; for (const p of track) { const d = p.distanceTo(A); if (d > bd) { bd = d; B = p; } }
    const foot = F.l[0].clone().add(F.r[0]).multiplyScalar(0.5);
    let dir = A.clone().sub(B); if (dir.length() < 0.05) dir.set(0, 0, 1); dir.normalize();
    let anchor = A.clone().addScaledVector(dir, 0.9);
    if (/pallof/.test(exId)) anchor = V(A.x + 1.0, A.y, A.z);
    if (FOOTBAND) anchor = V(foot.x, 0.03, foot.z);
    if (/pull_apart/.test(exId)) anchor = null;
    if (anchor) anchor.y = Math.min(2.15, Math.max(0.12, anchor.y));
    let anchorS = null;
    if (!LEGCAB && act.l && act.r && !FOOTBAND && !BARCAB && H.l[0].distanceTo(H.r[0]) > 0.45) {
      anchorS = {}; for (const s of ['l', 'r']) { const a0 = H[s][0].clone(); let b0 = a0, bd2 = -1; for (const p of H[s]) { const d = p.distanceTo(a0); if (d > bd2) { bd2 = d; b0 = p; } } const dd = a0.clone().sub(b0); if (dd.length() < 0.05) dd.set(0, 0, 1); dd.normalize(); const an = a0.clone().addScaledVector(dd, 0.9); an.y = Math.min(2.15, Math.max(0.12, an.y)); anchorS[s] = an; }
    }
    st.cab = { act, leg, anchor, anchorS, foot, A };
  }
  function lineBox(boxes, a, b, w, color) { const d = b.clone().sub(a), len = d.length(); if (len < 0.02) return; const q = new Q().setFromUnitVectors(V(1, 0, 0), d.clone().normalize()); boxes.push({ c: [a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2], s: [len, w, w], q: [q.x, q.y, q.z, q.w], color, shape: 'cyl', fade: false, world: true }); }
  const PDID = /pulldown/.test(exId);
  function cabTower(boxes, an) {
    if (PDID) { /* lat pulldown: the frame stands behind the lifter, a beam carries the pulley over the bar */
      const bz = -0.62, bx2 = (c, s2, color, shape) => boxes.push({ c: [c.x, c.y, c.z], s: s2, q: [0, 0, 0, 1], color, shape: shape || 'box', fade: false, world: true, near: false });
      bx2(V(an.x, 1.2, bz), [0.1, 2.4, 0.1], GREYD); bx2(V(an.x, 0.015, bz + 0.2), [0.5, 0.03, 0.9], GREYD);
      bx2(V(an.x, 2.34, (bz + an.z) / 2), [0.08, 0.08, Math.abs(an.z - bz) + 0.08], GREYD); bx2(V(an.x, an.y, an.z), [0.04, 0.14, 0.14], GREYL, 'cyl');
      return;
    }
    const bx = (c, s2, color, shape) => boxes.push({ c: [c.x, c.y, c.z], s: s2, q: [0, 0, 0, 1], color, shape: shape || 'box', fade: false, world: true });
    bx(V(an.x, 1.15, an.z - 0.0), [0.09, 2.3, 0.09], isCable ? GREYD : 0x5a5e66); bx(V(an.x, 0.015, an.z), [0.5, 0.03, 0.5], GREYD);
    if (isCable) { const q = new Q().setFromUnitVectors(V(1, 0, 0), V(1, 0, 0)); boxes.push({ c: [an.x, an.y, an.z], s: [0.04, 0.14, 0.14], q: [q.x, q.y, q.z, q.w], color: GREYL, shape: 'cyl', fade: false, world: true }); }
  }
  function legCable() {
    const boxes = [], { leg, anchor } = st.cab, fb = bones['foot_' + leg]; fb.updateWorldMatrix(true, false); const fp = fb.getWorldPosition(V(0, 0, 0));
    boxes.push({ c: [fp.x, fp.y, fp.z], s: [0.11, 0.08, 0.11], q: [0, 0, 0, 1], color: GREYL, shape: 'box', fade: false, world: true });
    if (anchor) { cabTower(boxes, anchor); lineBox(boxes, fp, anchor, isBand ? 0.012 : 0.01, isBand ? 0xe4e7ec : 0x8a8f98); }
    return boxes;
  }
  function holdImplement() {
    if (LEGCAB) return legCable();
    const C = {}, fdw = {};
    const centre = (s) => { const hb = bones['hand_' + s], cRest = V(...J['mi0_' + s]).addScaledVector(rig.fRest, GP.u).addScaledVector(rig.nRest, GP.v); hb.updateWorldMatrix(true, false); return { hb, cRest, c: hb.localToWorld(cRest.clone().sub(V(...J['wrist_' + s]))) }; };
    for (const s of ['l', 'r']) { const f = bones['forearm_' + s], h = bones['hand_' + s]; f.updateWorldMatrix(true, false); h.updateWorldMatrix(true, false); fdw[s] = h.getWorldPosition(V(0, 0, 0)).sub(f.getWorldPosition(V(0, 0, 0))).normalize(); C[s] = centre(s).c; }
    let ax = C.l.clone().sub(C.r); if (ax.length() < 0.08) ax = V(1, 0, 0); ax.normalize();
    for (const s of ['l', 'r']) {
      const m = s === 'l' ? 1 : -1; const cabBar = (impl === 'cab' || impl === 'band') && BARCAB && st.cab.act.l && st.cab.act.r; let axis = impl === 'hdl' ? (HDLK === 'row' ? V(0, 0, 1) : HDLK === 'pec' ? V(0, 1, 0) : V(1, 0, 0)) : impl === 'bar' || impl === 'chin' || cabBar ? ax.clone() : impl === 'db1' ? V(0, 1, 0) : neutralGrip ? V(0, 0, 1) : V(m, 0, 0).multiplyScalar(m);
      if ((impl === 'db' || impl === 'cab' || impl === 'band') && !neutralGrip && !cabBar) axis = V(1, 0, 0);
      let n = axis.clone().cross(fdw[s]); if (n.lengthSq() < 1e-6) n = V(0, 0, -1); n.normalize(); if (underhand) n.negate();
      if (impl === 'kb') n = V(-m, 0, 0.1).normalize();
      if (impl === 'db1') n = V(-m, 0, 0).normalize();
      setWorldQ(bones['hand_' + s], orient(rig.fRest, rig.nRest, fdw[s], n));
    }
    rig.root.updateMatrixWorld(true);
    const boxes = [], P = {};
    for (const s of ['l', 'r']) { const { hb, cRest, c } = centre(s); const g = rig.solveGrip(s, cRest, impl === 'kb' ? 0.014 : GP.r); g.th = GP.th; rig.fingers(s, g); hb.updateWorldMatrix(true, false); P[s] = { c: hb.localToWorld(cRest.clone().sub(V(...J['wrist_' + s]))), q: hb.getWorldQuaternion(new Q()) }; void c; }
    const B = (c, s2, q, color, shape) => ({ c: [c.x, c.y, c.z], s: s2, q: [q.x, q.y, q.z, q.w], color, shape, fade: false, world: true });
    if (impl === 'bar' || impl === 'chin') {
      const mid = P.l.c.clone().add(P.r.c).multiplyScalar(0.5), axn = P.l.c.clone().sub(P.r.c); if (axn.length() < 0.08) axn.set(1, 0, 0); axn.normalize(); const q = new Q().setFromUnitVectors(V(1, 0, 0), axn);
      if (impl === 'bar') {
        boxes.push(B(mid, [1.5, 0.026, 0.026], q, GREYL, 'cyl'));
        for (const k of [-0.5, 0.5]) boxes.push(B(mid.clone().addScaledVector(axn, k), [0.3, 0.05, 0.05], q, 0xaeb2b9, 'cyl'));
        for (const k of [-0.62, -0.57, 0.57, 0.62]) boxes.push(B(mid.clone().addScaledVector(axn, k), [0.036, 0.36, 0.36], q, GREYD, 'cyl'));
        if (isSmith) { for (const sx of [-0.76, 0.76]) boxes.push(B(V(sx, 1.15, st.smithZ === undefined ? (st.smithZ = mid.z) : st.smithZ), [0.07, 2.3, 0.07], new Q(), 0x5a5e66, 'box')); }
      } else {
        const y = st.barY = st.barY === undefined ? mid.y : st.barY; mid.y = y;
        if (RING.test(exId)) {
          const top = 2.4, zr = mid.z;
          for (const s of ['l', 'r']) { const x = P[s].c.x; boxes.push(B(V(x, y + 0.115, zr), [0.23, 0.23, 0.23], new Q(), 0xd7dae0, 'tor')); boxes.push(B(V(x, (y + 0.23 + top) / 2, zr), [0.03, top - y - 0.23, 0.01], new Q(), 0x8b7355, 'box')); }
          boxes.push(B(V(mid.x, top, zr), [1.5, 0.04, 0.04], new Q(), GREYL, 'cyl'));
          for (const sx of [-0.75, 0.75]) boxes.push(B(V(mid.x + sx, top / 2, zr), [0.05, top, 0.05], new Q(), GREYD, 'box'));
        } else {
        boxes.push(B(mid, [1.3, 0.032, 0.032], new Q(), GREYL, 'cyl'));
        for (const sx of [-0.65, 0.65]) boxes.push(B(V(mid.x + sx, y / 2, mid.z), [0.05, y, 0.05], new Q(), GREYD, 'box'));
        }
      }
    } else if (impl === 'cab' || impl === 'band') {
      const { act, anchor } = st.cab, both = act.l && act.r, col = impl === 'band' ? 0xe4e7ec : 0x8a8f98, w = impl === 'band' ? 0.014 : 0.01;
      const { anchorS } = st.cab;
      if (anchorS) { cabTower(boxes, anchorS.l); cabTower(boxes, anchorS.r); }
      else if (anchor && FOOTBAND) boxes.push(B(V(anchor.x, 0.012, anchor.z), [0.5, 0.012, 0.1], new Q(), 0xe4e7ec, 'box'));
      else if (anchor) cabTower(boxes, anchor);
      if (/pull_apart/.test(exId)) lineBox(boxes, P.l.c, P.r.c, w, col);
      else if (BARCAB && both) { const mid = P.l.c.clone().add(P.r.c).multiplyScalar(0.5), axn = P.l.c.clone().sub(P.r.c).normalize(), len = P.l.c.distanceTo(P.r.c) + 0.22; boxes.push(B(mid, [len, 0.03, 0.03], new Q().setFromUnitVectors(V(1, 0, 0), axn), GREYL, 'cyl')); if (anchor) lineBox(boxes, mid, anchor, w, col); }
      else for (const s of ['l', 'r']) { if (!act[s]) continue; const { c, q } = P[s], axn = V(1, 0, 0).applyQuaternion(q); if (neutralGrip) axn.copy(V(0, 0, 1).applyQuaternion(q)); const qq = new Q().setFromUnitVectors(V(1, 0, 0), axn.normalize());
        boxes.push(B(c, [0.13, 0.03, 0.03], qq, GREYL, 'cyl')); const an = anchorS ? anchorS[s] : anchor; if (an) lineBox(boxes, c, an, w, col); }
    } else if (impl === 'db') {
      for (const s of ['l', 'r']) { const { c, q } = P[s], axn = V(1, 0, 0).applyQuaternion(q); if (neutralGrip) axn.copy(V(0, 0, 1).applyQuaternion(q)).set(axn.x, axn.y, axn.z); const qq = new Q().setFromUnitVectors(V(1, 0, 0), axn.normalize());
        boxes.push(B(c, [0.14, 0.03, 0.03], qq, GREYL, 'cyl')); for (const k of [-0.075, 0.075]) boxes.push(B(c.clone().addScaledVector(axn, k), [0.05, 0.115, 0.115], qq, GREYD, 'hex')); for (const k of [-0.047, 0.047]) boxes.push(B(c.clone().addScaledVector(axn, k), [0.012, 0.042, 0.042], qq, GREYL, 'cyl')); }
    } else if (impl === 'hdl') {
      const sgnOf = (s) => (P.l.c.x >= P.r.c.x) === (s === 'l') ? 1 : -1, dk = 0.03;
      const py = st.hdlY === undefined ? (st.hdlY = (P.l.c.y + P.r.c.y) / 2) : st.hdlY;
      for (const s of ['l', 'r']) {
        const { c } = P[s], sg = sgnOf(s);
        if (HDLK === 'pec') { boxes.push(B(c, [0.17, 0.032, 0.032], new Q().setFromUnitVectors(V(1, 0, 0), V(0, 1, 0)), GREYL, 'cyl')); continue; }
        const ax2 = HDLK === 'row' ? V(0, 0, 1) : V(1, 0, 0), q = new Q().setFromUnitVectors(V(1, 0, 0), ax2);
        boxes.push(B(c, [HDLK === 'row' ? 0.15 : 0.13, 0.034, 0.034], q, GREYL, 'cyl'));
        for (const kk of [-0.075, 0.075]) boxes.push(B(c.clone().addScaledVector(ax2, kk), [0.016, 0.05, 0.05], q, GREYD, 'cyl'));
        if (HDLK === 'curl') continue;
        const xo = sg * Math.max(Math.abs(c.x) + 0.22, 0.46 * st.k), e = c.clone().add(HDLK === 'row' ? V(0, 0, 0) : V(sg * 0.07, 0, 0));
        const out = V(xo, c.y, c.z), pz = (HDLK === 'row' ? 0.95 : -0.38) * st.k;
        if (HDLK === 'row') { lineBox(boxes, c.clone().add(V(0, 0, 0.075)), V(c.x, c.y, c.z + 0.075).add(V(xo - c.x, 0, 0)), 0.034, GREYD); lineBox(boxes, V(xo, c.y, c.z + 0.075), V(xo, py, pz), 0.04, GREYD); boxes.push(B(V(xo, (py + 0.15) / 2, pz), [0.07, py + 0.15, 0.07], new Q(), GREYD, 'box')); }
        else { lineBox(boxes, e, out, 0.034, GREYD); lineBox(boxes, out, V(xo, py, pz), 0.04, GREYD); boxes.push(B(V(xo, (py + 0.25) / 2, pz), [0.07, py + 0.25, 0.07], new Q(), GREYD, 'box')); }
        void dk;
      }
      for (const b of boxes) if (b.s[0] > 0.2 || b.s[1] > 0.4) b.near = true;
    } else if (impl === 'db1' && BAGID.test(exId)) {
      const mid = P.l.c.clone().add(P.r.c).multiplyScalar(0.5);
      boxes.push(B(mid.clone().add(V(0, -0.2, 0.05)), [0.3, 0.4, 0.15], new Q(), GREYD, 'box'));
      boxes.push(B(mid.clone().add(V(0, -0.26, 0.14)), [0.22, 0.16, 0.05], new Q(), GREYL, 'box'));
    } else if (impl === 'db1') {
      const mid = P.l.c.clone().add(P.r.c).multiplyScalar(0.5), q = new Q().setFromUnitVectors(V(1, 0, 0), V(0, 1, 0)), yy = V(0, 1, 0);
      boxes.push(B(mid.clone().addScaledVector(yy, -0.07), [0.15, 0.03, 0.03], q, GREYL, 'cyl')); for (const k of [-0.145, 0.0]) boxes.push(B(mid.clone().addScaledVector(yy, k - 0.01), [0.05, 0.115, 0.115], q, GREYD, 'hex'));
    } else if (impl === 'kb') {
      const mid = P.l.c.clone().add(P.r.c).multiplyScalar(0.5), both = mid.distanceTo(P.l.c) < 0.16, cs = KB1.test(exId) ? [P.l.c.y > P.r.c.y ? P.l.c : P.r.c] : both ? [mid] : [P.l.c, P.r.c], ax2 = P.l.c.clone().sub(P.r.c).normalize(), q = new Q().setFromUnitVectors(V(1, 0, 0), both && ax2.lengthSq() ? ax2 : V(1, 0, 0));
      for (const c of cs) { boxes.push(B(c, [0.13, 0.026, 0.026], q, GREYD, 'cyl')); for (const k of [-0.06, 0.06]) boxes.push(B(c.clone().addScaledVector(V(1, 0, 0).applyQuaternion(q), k).add(V(0, -0.05, 0)), [0.026, 0.1, 0.026], new Q(), GREYD, 'box')); boxes.push(B(c.clone().add(V(0, -0.2, 0)), [0.21, 0.21, 0.21], new Q(), GREYD, 'sph')); }
    }
    rig.skeleton.update();
    return boxes;
  }
  /* the pattern library gives box tilt in degrees; the lab draws it in radians */
  const degBoxes = (eq) => eq && eq.boxes ? Object.assign({}, eq, { boxes: eq.boxes.map((b) => b.rotX && b.rotDeg ? Object.assign({}, b, { rotX: b.rotX * Math.PI / 180 }) : b) }) : eq;
  function pose(t) { if ((impl === 'cab' || impl === 'band') && !st.cab) computeCable(); const r = at(t), p = anim.pose(r.p); solve(p, r.breath); r.equip = degBoxes(p.equip); if (p.equip && p.equip.machine && /pulldown/.test(exId)) { const PD = { st: 0.45, pz: 0.3, py: 0.69 }; r.equip = { boxes: (p.equip.boxes || []).concat([{ c: [0, PD.st - 0.05, -0.06], s: [0.42, 0.1, 0.46], col: 'pad', rotX: 0 }, { c: [0, (PD.st - 0.07) / 2 + 0.04, -0.2], s: [0.1, PD.st - 0.07, 0.1], col: 'dark', rotX: 0 }, { c: [0, PD.py, PD.pz], s: [0.5, 0.09, 0.09], col: 'pad', rotX: 0 }, { c: [-0.27, PD.py - 0.17, PD.pz], s: [0.04, 0.34, 0.04], col: 'dark', rotX: 0 }, { c: [0.27, PD.py - 0.17, PD.pz], s: [0.04, 0.34, 0.04], col: 'dark', rotX: 0 }]) }; } if (impl) { const gb = holdImplement(); r.equip = { boxes: (r.equip && r.equip.boxes || []).concat(gb) }; }
    if (st.prop) {
      const k = st.k, mz = (w) => w / k, my = (w) => (w - st.A) / k + DIM.ankleH;
      if (exId === 'wall_sit') r.equip = { boxes: [{ c: [0, my(1.0), mz(st.prop.backZ) - 0.03], s: [1.2, 2.0, 0.05], col: 'dark', rotX: 0 }] };
      else { const top = Math.max(0.2, st.prop.seatY); r.equip = { boxes: [{ c: [0, my(top / 2), mz(st.prop.seatZ) + 0.02], s: [0.55, top / k, 0.42], col: 'dark', rotX: 0 }] }; }
    }
    return r; }
  const measure = () => ({ body: minY((i) => !isFoot[i] && !isHand[i]), hand: minY((i) => isHand[i]), foot: minY((i) => isFoot[i]), all: minY(() => true) });
  return { st, CFG, calibrate, pose, at, apply, resetBones, measure, anim, T };
}
