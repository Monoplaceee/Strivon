/* Bodyweight squat for the rigged Open Anatomy model.
   Feet stay exactly where they stand (ankle targets are constants, so nothing can slide). The hips move down and back, the legs are solved with
   two-bone IK from the hip joints to those fixed ankles, the torso leans forward as the hips sink, and the arms reach forward as a counterbalance.
   Same engine interface as pushup.js: { st, calibrate, pose, at, resetBones, measure }. */
const D2R = Math.PI / 180;
const smoother = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const SQUAT_PHASES = [{ id: 'stand', label: 'Stand tall', dur: 0.5 }, { id: 'down', label: 'Sit down and back', dur: 1.6 }, { id: 'bottom', label: 'Bottom', dur: 0.5 }, { id: 'up', label: 'Drive up', dur: 1.3 }, { id: 'lock', label: 'Stand tall', dur: 0.3 }];
export const SQUAT = {
  id: 'squat', name: 'Bodyweight squat', intro: 2.0, cycle: SQUAT_PHASES.reduce((a, p) => a + p.dur, 0), phases: SQUAT_PHASES,
  camera: { halfHeight: 0.98, target: [0, 0.85, 0], halfLength: 0.95, view: 'side', standing: true }, muscleExercise: 'bodyweight_squat',
  blurb: 'Feet stay flat and planted. Hips sink back and down, knees track forward over the toes, the chest stays up and the arms reach forward for balance. Legs are solved with IK from fixed foot positions.',
};
const ph = (stand, down, bottom, up, lock) => [{ id: 'stand', label: 'Stand tall', dur: stand }, { id: 'down', label: 'Sit down and back', dur: down }, { id: 'bottom', label: 'Bottom', dur: bottom }, { id: 'up', label: 'Drive up', dur: up }, { id: 'lock', label: 'Stand tall', dur: lock }];
const sum = (a) => a.reduce((t, p) => t + p.dur, 0);
const mk = (o) => { const phases = o.phases; return Object.assign({ stance: 0, out: 0, arms: 'forward', depth: 1 }, o, { cfg: { phases, cycle: sum(phases), name: o.name, blurb: o.blurb, camera: Object.assign({}, SQUAT.camera, o.camera || {}) } }); };

/* ---- backpack props: worn on the back, or held in both hands ---- */
const PACK = 0x5d7289, PACK2 = 0x465a70, STRAP = 0x252c34, ZIP = 0xc9ccd2;
/* a backpack built from simple parts: a body with rounded top and bottom, a front pocket with a zip, a carry handle.
   o = pack centre, ax/ay/az = world axes of the pack (x across, y up, z = the side the pocket is on), w = width */
const packParts = (o, ax, ay, az, qa, w) => {
  const d = 0.17, at = (x, y, z) => { const p = o.clone().addScaledVector(ax, x).addScaledVector(ay, y).addScaledVector(az, z); return [p.x, p.y, p.z]; };
  const B = (x, y, z, sx, sy, sz, color, shape) => ({ c: at(x, y, z), s: [sx, sy, sz], q: qa, color, shape, fade: false });
  return [
    B(0, -0.035, 0, w, 0.27, d, PACK), B(0, 0.1, 0, w, d, d, PACK, 'cyl'), B(0, -0.17, 0, w, d, d, PACK, 'cyl'),
    B(0, -0.12, d / 2 + 0.02, w * 0.8, 0.15, 0.045, PACK2), B(0, -0.045, d / 2 + 0.02, w * 0.8, 0.008, 0.047, ZIP),
    B(0, 0.1, d / 2 - 0.004, w * 0.92, 0.008, 0.012, ZIP),
    B(0, 0.205, 0, 0.09, 0.018, 0.03, STRAP),
    B(w / 2 + 0.012, -0.12, 0, 0.026, 0.14, 0.1, PACK2), B(-w / 2 - 0.012, -0.12, 0, 0.026, 0.14, 0.1, PACK2),
  ];
};
export const packOnBack = ({ V, bones, J, Q }) => {
  const ch = bones.chest, q = ch.getWorldQuaternion(new Q()), qa = [q.x, q.y, q.z, q.w], o = ch.localToWorld(V(0, 1.23, -0.222).sub(V(...J.spine)));
  const ax = V(1, 0, 0).applyQuaternion(q), ay = V(0, 1, 0).applyQuaternion(q), az = V(0, 0, -1).applyQuaternion(q), P = (x, y, z) => { const p = ch.localToWorld(V(x, y, z).sub(V(...J.spine))); return [p.x, p.y, p.z]; };
  const boxes = packParts(o, ax, ay, az, qa, 0.3);
  for (const sx of [-0.095, 0.095]) { boxes.push({ c: P(sx, 1.285, 0.132), s: [0.04, 0.3, 0.012], q: qa, color: STRAP, fade: false }); boxes.push({ c: P(sx, 1.43, -0.01), s: [0.04, 0.014, 0.3], q: qa, color: STRAP, fade: false }); }
  return { boxes };
};
/* held by its sides: the pack sits between the two palms, upright, pocket facing away from the holder */
export const packHeld = ({ V, bones, rig, J, Q }) => {
  const C = {};
  for (const s of ['l', 'r']) { const hb = bones['hand_' + s], cRest = V(...J['mi0_' + s]).addScaledVector(rig.fRest, 0.02); hb.updateWorldMatrix(true, false); C[s] = hb.localToWorld(cRest.clone().sub(V(...J['wrist_' + s]))); }
  const mid = C.l.clone().add(C.r).multiplyScalar(0.5), xa = C.l.clone().sub(C.r), w = Math.min(0.36, Math.max(0.26, xa.length())); xa.normalize();
  const ya = V(0, 1, 0).addScaledVector(xa, -xa.y).normalize(), za = xa.clone().cross(ya), q = new Q();
  q.setFromRotationMatrix(new bones.chest.matrix.constructor().makeBasis(xa, ya, za));
  return { boxes: packParts(mid.clone().add(V(0, 0.02, 0)), xa, ya, za, [q.x, q.y, q.z, q.w], w) };
};
/* squat-engine arm targets: offsets are given in the body's rest pose and carried with the torso lean (R) */
const at = (o) => ({ V, S, J, R }, s, m) => ({ T: S[s].clone().add(V(...o.p(m)).applyQuaternion(R)), pole: V(...o.pole(m)), pal: V(...o.pal(m)).normalize(), curl: o.curl, hdir: o.hdir ? V(...o.hdir(m)).applyQuaternion(R).normalize() : undefined });
const packArms = (o) => (c) => { const out = {}; for (const s of ['l', 'r']) out[s] = at(o)(c, s, s === 'l' ? 1 : -1); return out; };

export const VARIANTS = {
  sumo_squat: mk({ name: 'Sumo squat', stance: 0.17, out: 38 * D2R, arms: 'clasp', phases: ph(0.5, 1.6, 0.5, 1.3, 0.3), camera: { view: 'front' }, blurb: 'Feet wide with the toes turned out. Knees push out over the toes, the chest stays tall and the hands rest together at the chest.' }),
  pause_squat: mk({ name: 'Pause squat', phases: ph(0.5, 1.6, 2.2, 1.3, 0.3), blurb: 'Sit down and hold the bottom for two seconds before you drive up. No bouncing.' }),
  tempo_squat: mk({ name: 'Tempo squat', phases: ph(0.4, 3.0, 0.6, 1.2, 0.3), blurb: 'Slow three-second lowering, a short pause, then a firm drive up.' }),
  squat_hold: mk({ name: 'Squat hold', phases: ph(0.5, 1.6, 5.0, 1.3, 0.3), blurb: 'Sink to thighs parallel and hold the position.' }),
  narrow_squat: mk({ name: 'Narrow squat', stance: -0.02, phases: ph(0.5, 1.6, 0.5, 1.3, 0.3), blurb: 'Feet close together, about fist-width apart, toes forward. Sit straight down, knees tracking over the toes, heels flat.' }),
  arm_circles: Object.assign(mk({ name: 'Arm circles', circles: 1.6, arms: 'circles', phases: [{ id: 'up', label: 'Arm circles', dur: 6.4 }], blurb: 'Stand tall, arms straight out to the sides at shoulder height, palms down. Make small controlled circles, forward then backward, keeping the shoulders down and relaxed.' }), {}),
  deep_squat_hold: mk({ name: 'Deep squat hold', depth: 1.45, arms: 'clasp', phases: ph(0.5, 2.0, 5.0, 1.8, 0.3), blurb: 'Sit all the way down, hips below the knees, chest up and heels flat. Hold it.' }),
};

const strapArms = packArms({ p: (m) => [-m * 0.1, -0.11, 0.12], pole: (m) => [m * 0.8, -0.7, -0.3], pal: (m) => [-m * 0.4, 0.1, -0.9], curl: 1.3, hdir: (m) => [-m * 0.15, -0.85, 0.2] });
const gobletArms = packArms({ p: (m) => [-m * 0.05, -0.16, 0.2], pole: (m) => [m * 0.6, -1, -0.2], pal: (m) => [-m, 0, 0.05], curl: 0.9, hdir: () => [0, -0.15, 1] });
const lowArms = packArms({ p: (m) => [-m * 0.05, -0.5, 0.17], pole: (m) => [m * 0.5, -1, -0.1], pal: (m) => [-m, 0, 0.05], curl: 0.9, hdir: () => [0, -0.2, 1] });
const bpBack = { arms2: strapArms, gripEquip: packOnBack, packText: false };
const bpHeld = { arms2: gobletArms, gripEquip: packHeld };
Object.assign(VARIANTS, {
  backpack_squat: mk(Object.assign({ name: 'Backpack Squat', phases: ph(0.5, 1.6, 0.5, 1.3, 0.3), blurb: 'Wear a loaded backpack on both shoulders and hold the straps at your chest. Sit down and back, keep your chest up and your heels flat, then stand tall.' }, bpBack)),
  backpack_pause_squat: mk(Object.assign({ name: 'Backpack Pause Squat', phases: ph(0.5, 1.6, 2.2, 1.3, 0.3), blurb: 'Wear a loaded backpack. Sit down, pause for two seconds at the bottom with your chest up, then drive up. No bouncing.' }, bpBack)),
  backpack_tempo_squat: mk(Object.assign({ name: 'Backpack Tempo Squat', phases: ph(0.4, 3.0, 0.6, 1.2, 0.3), blurb: 'Wear a loaded backpack. Lower for three slow seconds, pause briefly, then stand up firmly.' }, bpBack)),
  backpack_goblet_squat: mk(Object.assign({ name: 'Backpack Goblet Squat', phases: ph(0.5, 1.6, 0.5, 1.3, 0.3), blurb: 'Hold the backpack against your chest with both hands on its sides. Sit down between your knees, keep your chest tall, then stand up.' }, bpHeld)),
  backpack_sumo_squat: mk(Object.assign({ name: 'Backpack Sumo Squat', stance: 0.17, out: 38 * D2R, camera: { view: 'front' }, phases: ph(0.5, 1.6, 0.5, 1.3, 0.3), blurb: 'Feet wide, toes turned out, the backpack held at your chest with both hands. Push your knees out over your toes as you sit down, then stand tall.' }, bpHeld)),
  backpack_low_hold_squat: mk(Object.assign({ name: 'Backpack Front-Hold Squat', arms2: lowArms, gripEquip: packHeld, phases: ph(0.5, 1.8, 0.8, 1.4, 0.3), blurb: 'Hold the backpack in front of your thighs with both hands and arms straight. Sit down with your chest up, then stand tall without letting the pack swing.' })),
});
export const CFG = SQUAT;

export const makeExercise = (...a) => makeSquat(...a);
export function makeSquat(THREE, rig, skinMesh, opts = {}) {
  const PH = opts.phases || SQUAT_PHASES, LEAN = opts.lean || 34 * D2R;
  const { bones, J } = rig, V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion;
  const hipC = V((J.hip_l[0] + J.hip_r[0]) / 2, (J.hip_l[1] + J.hip_r[1]) / 2, (J.hip_l[2] + J.hip_r[2]) / 2);
  const len = (a, b) => V(...J[a]).distanceTo(V(...J[b]));
  const st = { depth: 0, footDy: 0, hipBottom: 0.45, lean: LEAN, back: 0.17 };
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
  /* generic two-bone solve: root joint S, end target T, bend toward `pole`; secondary axis `ant` (rest) follows `front` (+1: the bend side, -1: opposite) */
  function limb(upB, foB, S, T, U, F, pole, restA, restB, sign) {
    const to = T.clone().sub(S); let D = to.length(); const dir = to.clone().divideScalar(D); D = Math.min((U + F) * 0.9995, Math.max(Math.abs(U - F) + 1e-3, D));
    const Tc = S.clone().addScaledVector(dir, D), aa = (U * U - F * F + D * D) / (2 * D), h = Math.sqrt(Math.max(0, U * U - aa * aa));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), E = S.clone().addScaledVector(dir, aa).addScaledVector(perp, h);
    const sec = perp.clone().multiplyScalar(sign), ant = V(0, 0, 1);
    const uD = E.clone().sub(S).normalize(), fD = Tc.clone().sub(E).normalize();
    setWorldQ(upB, orient(rest(...restA), ant, uD, sec)); setWorldQ(foB, orient(rest(...restB), ant, fD, sec));
    return Tc;
  }
  const sdStand = () => { const Lg = len('hip_l', 'knee_l') + len('knee_l', 'ankle_l'), dx = Math.abs(J.hip_l[0] - J.ankle_l[0]), dyMax = Math.sqrt(Math.max(0, (0.992 * Lg) ** 2 - dx * dx)); return Math.max(0, (hipC.y - J.ankle_l[1]) - dyMax); };
  /* pose: d = depth 0..1, raise = arms forward 0..1, breath 0..1 */
  function setPose(d, raise = 1, breath = 0, circ = 0, sp = null) {
    resetBones(); st.depth = d; const lean = st.lean * d, tilt = sp && sp.tilt !== undefined, R = new Q().setFromAxisAngle(V(1, 0, 0), tilt ? sp.tilt * smoother(raise) : lean);
    const Lg = len('hip_l', 'knee_l') + len('knee_l', 'ankle_l'), dx = (opts.stance || 0) + Math.abs(J.hip_l[0] - J.ankle_l[0]), dyMax = Math.sqrt(Math.max(0, (0.992 * Lg) ** 2 - dx * dx)), sd = Math.max(0, (hipC.y - J.ankle_l[1]) - dyMax); /* a wide stance cannot stand fully tall: the legs would overstretch */
    const H = V(0, hipC.y - sd - (hipC.y - sd - st.hipBottom) * d, hipC.z - st.back * d);
    rig.root.quaternion.copy(R); rig.root.position.copy(H.clone().sub(hipC.clone().sub(V(...J.pelvis)).applyQuaternion(R)));
    if (tilt) { /* the whole body leans about the ankles (feet stay put): used for the doorframe row */
      const Am = V(0, J.ankle_l[1] - st.footDy, J.ankle_l[2]); rig.root.position.copy(Am.clone().sub(Am.clone().sub(V(...J.pelvis)).applyQuaternion(R))); rig.root.position.addScaledVector(V(0, 1, 0).applyQuaternion(R), -sdStand());
    }
    rig.root.updateMatrixWorld(true);
    /* arm targets of a scripted (prop / grip) exercise: both shoulders are known now */
    let A2 = null; if (opts.arms2 && sp) { const sh = {}; for (const s2 of ['l', 'r']) sh[s2] = bones['upperarm_' + s2].getWorldPosition(V(0, 0, 0)); A2 = opts.arms2({ V, sp, J, S: sh, U: len('shoulder_l', 'elbow_l'), F: len('elbow_l', 'wrist_l'), R, e: smoother(raise) }); st.equip = opts.equip ? opts.equip({ V, sp, S: sh, A2, J, e: smoother(raise) }) : null; } else st.equip = null;
    bones.chest.quaternion.setFromAxisAngle(V(1, 0, 0), -2 * D2R * breath - 4 * D2R * d); /* chest stays proud */
    bones.neck.quaternion.setFromAxisAngle(V(1, 0, 0), -0.25 * lean); bones.head.quaternion.setFromAxisAngle(V(1, 0, 0), -0.2 * lean); rig.root.updateMatrixWorld(true);
    for (const s of ['l', 'r']) {
      const m = s === 'l' ? 1 : -1, th = bones['thigh_' + s], sh = bones['shin_' + s], ft = bones['foot_' + s];
      const ank = V(...J['ankle_' + s]); ank.y -= st.footDy; ank.x += m * (opts.stance || 0);
      limb(th, sh, th.getWorldPosition(V(0, 0, 0)), ank, len('hip_' + s, 'knee_' + s), len('knee_' + s, 'ankle_' + s), V(m * (0.18 + 0.9 * (opts.out || 0)), 0, 1), ['hip_' + s, 'knee_' + s], ['knee_' + s, 'ankle_' + s], 1);
      setWorldQ(ft, new Q().setFromAxisAngle(V(0, 1, 0), m * (opts.out || 0))); /* sole stays flat on the floor exactly as in the rest pose */
      const up = bones['upperarm_' + s], fo = bones['forearm_' + s], S = up.getWorldPosition(V(0, 0, 0)), U = len('shoulder_' + s, 'elbow_' + s), F = len('elbow_' + s, 'wrist_' + s);
      const hang = V(...J['wrist_' + s]).sub(V(...J['shoulder_' + s])).applyQuaternion(R), fwd = opts.arms === 'circles' ? V(m, 0.17 * Math.sin(circ), 0.17 * Math.cos(circ)).normalize().multiplyScalar((U + F) * 0.985) : opts.arms === 'clasp' ? V(-m * 0.115, -0.15, 0.3).applyQuaternion(R.clone().invert()).applyQuaternion(R) : V(m * 0.1, 0.05, 1).normalize().multiplyScalar((U + F) * 0.985), e = smoother(raise);
      const a2 = A2 && A2[s], goal = a2 ? a2.T.clone().sub(S) : fwd;
      limb(up, fo, S, S.clone().add(hang.lerp(goal, e)), U, F, a2 ? a2.pole : V(m * 0.3, -1, 0), ['shoulder_' + s, 'elbow_' + s], ['elbow_' + s, 'wrist_' + s], -1);
      const fd = bones['hand_' + s].getWorldPosition(V(0, 0, 0)).sub(fo.getWorldPosition(V(0, 0, 0))).normalize(), qf = worldQ(fo), pal = a2 && a2.pal ? a2.pal : opts.arms === 'clasp' ? V(-m, 0, 0) : V(-m * 0.3, -0.95, 0).normalize(); /* palms face each other: the forearm takes half of the turn, the hand the rest */
      const full = orient(rig.fRest, rig.nRest, a2 && a2.hdir ? a2.hdir.clone().normalize() : fd, pal); /* hdir: the hand can point differently from the forearm (a bent wrist) */ setWorldQ(bones['hand_' + s], qf.clone().slerp(full, 1)); rig.curl(s, a2 && a2.curl !== undefined ? a2.curl * e + 0.12 * (1 - e) : opts.arms === 'clasp' ? 1.15 : 0.12);
    }
    rig.root.updateMatrixWorld(true);
    if (opts.gripEquip && sp) { st.equip = opts.gripEquip({ V, bones, rig, sp, J, Q }); rig.root.updateMatrixWorld(true); }
    rig.skeleton.update();
  }

  /* measurement on the skinned mesh */
  const g = skinMesh.geometry, PA = g.attributes.position.array, SIA = g.attributes.skinIndex.array, SWA = g.attributes.skinWeight.array, N = g.attributes.position.count;
  const isFoot = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let f = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (w && rig.names[SIA[i * 4 + k]].startsWith('foot_')) f += w; } isFoot[i] = f > 0.5 ? 1 : 0; }
  let M = rig.skeleton.boneMatrices;
  const skinY = (i) => { const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; let r = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const o = SIA[i * 4 + k] * 16; r += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); } return r; };
  const minY = (f) => { M = rig.skeleton.boneMatrices; let m = 1e9; for (let i = 0; i < N; i++) if (f(i)) { const y = skinY(i); if (y < m) m = y; } return m; };

  function calibrate() {
    const keep = [opts.stance, opts.out]; opts.stance = 0; opts.out = 0; st.footDy = 0; setPose(0, 0, 0); st.footDy = minY((i) => isFoot[i]); /* the soles of the model's own standing pose define the floor */
    opts.stance = keep[0]; opts.out = keep[1];
    setPose(0, 0, 0);
    /* bottom: thighs about parallel: the hip joint ends level with the knee, never lower than the legs can reach */
    const dist = (d) => { setPose(d, 1, 0); return Math.min(minY(() => true), 9); };
    st.hipBottom = Math.max(0.3, (V(...J.knee_l).y - st.footDy + 0.03) - (opts.depth > 1 ? (opts.depth - 1) * 0.2 : 0)); if (opts.depth < 1) st.hipBottom += (1 - opts.depth) * 0.2; setPose(1, 1, 0);
    return { footDy: st.footDy, hipBottom: st.hipBottom, minAtBottom: dist(1) };
  }
  function at(t) {
    if (opts.script) { /* a scripted arm exercise: the variant says what the arms and props do at each moment */
      const sc = opts.script, intro = SQUAT.intro, u = t < intro ? t / intro : 1, tt = Math.max(0, t - intro), rep = Math.floor(tt / sc.T), c = tt - rep * sc.T, p = sc.f(t < intro ? 0 : c, rep, t < intro, t);
      return { d: 0, raise: t < intro ? Math.min(1, Math.max(0, (u - 0.1) / 0.75)) : 1, breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.min(1, t / intro)) * (t < intro ? 1 : 0), sp: p, phase: t < intro ? (sc.intro || 'Get set') : p.label, text: p.text || '', rep, cycleT: c / sc.T, intro: t < intro };
    }
    if (opts.circles) { /* standing, arms out to the sides at shoulder height, small steady circles (forward, then backward) */
      const T = opts.circles, intro = SQUAT.intro, u = t < intro ? t / intro : 1, tt = Math.max(0, t - intro), cy = 2 * T, c = tt % cy, dir = c < T ? 1 : -1;
      const th = t < intro ? 0 : (c < T ? 2 * Math.PI * c / T : 2 * Math.PI * (cy - c) / T * 1 + 0) * 1;
      return { d: 0, raise: smoother((u - 0.2) / 0.6), breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.min(1, t / intro)), circ: t < intro ? 0 : th, phase: t < intro ? 'Stand tall, raise the arms to the sides' : (dir > 0 ? 'Small circles forward' : 'Small circles backward'), rep: Math.floor(tt / cy), cycleT: c / cy, intro: t < intro };
    }
    const { intro } = SQUAT, phases = PH, cycle = sum(PH);
    if (t < intro) { const u = t / intro; return { d: 0, raise: smoother((u - 0.35) / 0.5), breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * u), phase: u < 0.35 ? 'Stand tall, feet shoulder-width' : (opts.packText ? 'Pick up the backpack' : 'Reach forward for balance'), rep: 0, cycleT: 0, intro: true, sp: (opts.arms2 || opts.gripEquip) ? { k: 0 } : undefined }; }
    const tt = t - intro, rep = Math.floor(tt / cycle), c = tt - rep * cycle; let acc = 0, d = 0, label = 'Stand tall', br = 0;
    for (const p of phases) { if (c < acc + p.dur) { const u = (c - acc) / p.dur; label = p.label; if (p.id === 'down') { d = smoother(u); br = d; } else if (p.id === 'bottom') { d = 1; br = 1; } else if (p.id === 'up') { d = 1 - smoother(u); br = d; } break; } acc += p.dur; }
    return { d, raise: 1, breath: br, phase: label, rep, cycleT: c / cycle, intro: false, sp: (opts.arms2 || opts.gripEquip) ? { k: d } : undefined };
  }
  function pose(t) { const r = at(t); setPose(r.d, r.raise, r.breath, r.circ || 0, r.sp || null); r.equip = st.equip; return r; }
  const measure = () => ({ body: minY((i) => !isFoot[i]), hand: 1, foot: minY((i) => isFoot[i]), all: minY(() => true) });
  st.k = 1; const T = (p) => p.clone ? p.clone() : p; /* world == engine space here, so props sit exactly where the arms put them */
  return { st, calibrate, setPose, pose, at, resetBones, measure, T };
}
