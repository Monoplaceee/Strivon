/* Lunge family for the rigged Open Anatomy model: reverse lunge, forward lunge, split squat.
   The stance foot never moves. The stepping foot is lifted on an arc, lands toes-first, and is then fixed again; the rear heel rises as the hips sink.
   Legs are solved by two-bone IK to those foot targets and every frame is corrected so the soles touch the floor exactly (no sinking, no floating).
   Same engine interface as pushup.js / squat.js: { st, calibrate, pose, at, resetBones, measure, setPose }. */
const D2R = Math.PI / 180;
const smoother = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const cl = (t) => Math.min(1, Math.max(0, t));
const ph = (stand, down, bottom, up, lock) => [{ id: 'stand', label: 'Stand tall', dur: stand }, { id: 'down', label: 'Step and lower', dur: down }, { id: 'bottom', label: 'Bottom: front thigh level', dur: bottom }, { id: 'up', label: 'Drive up and return', dur: up }, { id: 'lock', label: 'Stand tall', dur: lock }];
const sum = (a) => a.reduce((t, p) => t + p.dur, 0);
const mk = (o) => { const phases = ph(0.5, 1.7, 0.5, 1.5, 0.3); return Object.assign({ mode: 'reverse', arms: 'hips', alternate: true, step: 0.78 }, o, { cfg: { phases, cycle: sum(phases), intro: 2.0, name: o.name, blurb: o.blurb, camera: { halfHeight: 0.98, target: [0, 0.85, 0], halfLength: 1.15, view: 'side', standing: true } } }); };
export const VARIANTS = {
  reverse_lunge: mk({ name: 'Reverse lunge', mode: 'reverse', blurb: 'Step one foot straight back, toes first, and lower until the front thigh is level and the back knee hovers above the floor. Push through the front heel to return. Hands on the hips, chest tall.' }),
  forward_lunge: mk({ name: 'Forward lunge', mode: 'forward', blurb: 'Step forward, land heel first, and lower straight down. The back heel rises. Push back to standing and switch legs.' }),
  tempo_lunge: mk({ name: 'Tempo lunge', mode: 'reverse', phases: ph(0.5, 3.0, 0.8, 1.6, 0.3), blurb: 'Step back and lower for a slow three-count, pause, then drive up through the front heel. Hands on the hips, chest tall.' }),
  split_squat: mk({ name: 'Split squat', mode: 'split', alternate: false, step: 0.66, blurb: 'Feet stay in one long stance. Lower the hips straight down and press back up. The back heel stays lifted.' }),
};
export const SQUAT_LIKE = true;
export const CFG = VARIANTS.reverse_lunge.cfg;
export const makeExercise = (...a) => makeLunge(...a);
export function makeLunge(THREE, rig, skinMesh, opts = VARIANTS.reverse_lunge) {
  const PH = opts.cfg.phases, CYC = sum(PH), INTRO = 2.0;
  const { bones, J } = rig, V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion;
  const hipC = V((J.hip_l[0] + J.hip_r[0]) / 2, (J.hip_l[1] + J.hip_r[1]) / 2, (J.hip_l[2] + J.hip_r[2]) / 2);
  const len = (a, b) => V(...J[a]).distanceTo(V(...J[b]));
  const st = { footDy: 0, drop: 0.36 };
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

  const toeR = (s) => V(...J['toe_' + s]), ankR = (s) => V(...J['ankle_' + s]);
  const PHI = 58 * D2R, LIFT = 0.11;
  /* foot plan for a side: z offset of the ball, lift, heel pitch */
  function plan(role, sf, hipD) {
    const L = opts.step;
    if (opts.mode === 'reverse') return role === 'step' ? { dz: -L * sf, lift: LIFT * Math.sin(Math.PI * sf) * (sf > 0 && sf < 1 ? 1 : 0), phi: PHI * smoother((sf - 0.55) / 0.45) * (1 - 0) } : { dz: 0, lift: 0, phi: 0 };
    if (opts.mode === 'forward') return role === 'step' ? { dz: L * sf, lift: LIFT * Math.sin(Math.PI * sf) * (sf > 0 && sf < 1 ? 1 : 0), phi: 0 } : { dz: 0, lift: 0, phi: PHI * hipD };
    return role === 'step' ? { dz: -L * 0.5, lift: 0, phi: PHI * hipD } : { dz: L * 0.5, lift: 0, phi: 0 }; /* split: back foot / front foot */
  }
  /* d: hip drop 0..1, sf: step progress 0..1, side: which leg steps ('l' or 'r') */
  function setPose(hipD, sf = 0, side = 'l', raise = 1, breath = 0, corr = null) {
    resetBones();
    const stepSide = side, stanceSide = side === 'l' ? 'r' : 'l';
    const R = new Q().setFromAxisAngle(V(1, 0, 0), 7 * D2R * hipD);
    const midZ = opts.mode === 'reverse' ? -0.3 * opts.step * hipD : opts.mode === 'forward' ? 0.45 * opts.step * hipD : 0.0;
    const hd = opts.mode === 'split' ? 0.2 + 0.8 * hipD : hipD; /* split stance never stands fully tall: the legs could not reach */
    const H = V(0, hipC.y - st.drop * hd, hipC.z + midZ);
    rig.root.quaternion.copy(R); rig.root.position.copy(H.clone().sub(hipC.clone().sub(V(...J.pelvis)).applyQuaternion(R))); rig.root.updateMatrixWorld(true);
    bones.chest.quaternion.setFromAxisAngle(V(1, 0, 0), -2 * D2R * breath - 5 * D2R * hipD); bones.neck.quaternion.setFromAxisAngle(V(1, 0, 0), -0.2 * 7 * D2R * hipD); rig.root.updateMatrixWorld(true);
    for (const s of ['l', 'r']) {
      const m = s === 'l' ? 1 : -1, th = bones['thigh_' + s], sh = bones['shin_' + s], ft = bones['foot_' + s];
      const p = plan(s === stepSide ? 'step' : 'stance', sf, hipD);
      const sp = opts.mode === 'split' ? 0 : 0; void sp;
      const toe = toeR(s), rel = ankR(s).sub(toe), Rx = new Q().setFromAxisAngle(V(1, 0, 0), p.phi);
      const ball = V(toe.x, toe.y - st.footDy + p.lift + (corr ? corr[s] : 0), toe.z + p.dz);
      const ank = ball.clone().add(rel.applyQuaternion(Rx));
      limb(th, sh, th.getWorldPosition(V(0, 0, 0)), ank, len('hip_' + s, 'knee_' + s), len('knee_' + s, 'ankle_' + s), V(m * 0.06, 0, 1), ['hip_' + s, 'knee_' + s], ['knee_' + s, 'ankle_' + s], 1);
      setWorldQ(ft, Rx);
      const up = bones['upperarm_' + s], fo = bones['forearm_' + s], S = up.getWorldPosition(V(0, 0, 0)), U = len('shoulder_' + s, 'elbow_' + s), F = len('elbow_' + s, 'wrist_' + s);
      const hang = V(...J['wrist_' + s]).sub(V(...J['shoulder_' + s])).applyQuaternion(R);
      const hips = V(m * 0.075, -0.3, 0.03), tgt = S.clone().add(hang.clone().lerp(opts.arms === 'hips' ? hips : V(-m * 0.115, -0.15, 0.3), smoother(raise)));
      limb(up, fo, S, tgt, U, F, opts.arms === 'hips' ? V(m * 1, -0.2, -0.9) : V(m * 0.3, -1, 0), ['shoulder_' + s, 'elbow_' + s], ['elbow_' + s, 'wrist_' + s], -1);
      const fd = bones['hand_' + s].getWorldPosition(V(0, 0, 0)).sub(fo.getWorldPosition(V(0, 0, 0))).normalize(), qf = worldQ(fo), pal = V(-m, 0, 0);
      const full = orient(rest('wrist_' + s, 'fingers_' + s), pal, fd, pal); setWorldQ(bones['hand_' + s], qf.clone().slerp(full, 1)); rig.curl(s, 0.5);
    }
    rig.root.updateMatrixWorld(true); rig.skeleton.update();
  }
  /* measurement on the skinned mesh */
  const g = skinMesh.geometry, PA = g.attributes.position.array, SIA = g.attributes.skinIndex.array, SWA = g.attributes.skinWeight.array, N = g.attributes.position.count;
  const isFoot = new Uint8Array(N), footL = new Uint8Array(N), footR = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let f = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (w && rig.names[SIA[i * 4 + k]].startsWith('foot_')) f += w; } isFoot[i] = f > 0.5 ? 1 : 0; let l = 0, r = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const nm = rig.names[SIA[i * 4 + k]]; if (nm === 'foot_l') l += w; if (nm === 'foot_r') r += w; } footL[i] = l > 0.5 ? 1 : 0; footR[i] = r > 0.5 ? 1 : 0; }
  let M = rig.skeleton.boneMatrices;
  const skinY = (i) => { const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; let r = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const o = SIA[i * 4 + k] * 16; r += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); } return r; };
  const minY = (f) => { M = rig.skeleton.boneMatrices; let m = 1e9; for (let i = 0; i < N; i++) if (f(i)) { const y = skinY(i); if (y < m) m = y; } return m; };


  const footErr = (s, lift) => { const m = s === 'l' ? footL : footR; return minY((i) => m[i]) - lift; };
  /* the soles must touch the floor exactly: two correction passes on the ball height of any foot that is meant to be grounded */
  function solve(hipD, sf, side, raise, breath) {
    let corr = { l: 0, r: 0 };
    for (let pass = 0; pass < 3; pass++) {
      setPose(hipD, sf, side, raise, breath, corr);
      const stepS = side, lifts = { l: 0, r: 0 };
      const ps = plan('step', sf, hipD); lifts[stepS] = ps.lift;
      for (const s of ['l', 'r']) { const e = footErr(s, lifts[s]); corr[s] -= e; }
    }
    setPose(hipD, sf, side, raise, breath, corr);
  }
  function calibrate() {
    st.footDy = 0; setPose(0, 0, 'l', 0, 0); st.footDy = minY((i) => isFoot[i]);
    setPose(0, 0, 'l', 0, 0);
    /* choose the drop so the rear knee ends about 9 cm over the floor in the lunges, or the front thigh is level */
    st.drop = opts.mode === 'split' ? 0.34 : 0.36;
    let worst = 9; for (const sf of [1]) { solve(1, sf, 'l', 1, 0); worst = Math.min(worst, minY(() => true)); }
    return { footDy: st.footDy, drop: st.drop, minAtBottom: worst };
  }
  function at(t) {
    if (t < INTRO) { const u = t / INTRO; return { d: 0, sf: opts.mode === 'split' ? 1 : 0, side: 'l', raise: smoother((u - 0.3) / 0.5), breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * u), phase: u < 0.3 ? 'Stand tall, feet together' : 'Hands to the hips', rep: 0, cycleT: 0, intro: true }; }
    const tt = t - INTRO, rep = Math.floor(tt / CYC), c = tt - rep * CYC; let acc = 0, d = 0, sf = 0, label = 'Stand tall';
    const side = opts.alternate && rep % 2 ? 'r' : 'l';
    for (const p of PH) { if (c < acc + p.dur) { const u = (c - acc) / p.dur; label = p.label;
      if (p.id === 'down') { sf = smoother(cl(u / 0.6)); d = smoother(cl((u - 0.25) / 0.75)); } else if (p.id === 'bottom') { sf = 1; d = 1; } else if (p.id === 'up') { d = 1 - smoother(cl(u / 0.65)); sf = 1 - smoother(cl((u - 0.35) / 0.65)); }
      break; } acc += p.dur; }
    if (opts.mode === 'split') sf = 1;
    return { d, sf, side, raise: 1, breath: d, phase: label, rep, cycleT: c / CYC, intro: false };
  }
  function pose(t) { const r = at(t); solve(r.d, r.sf, r.side, r.raise, r.breath); return r; }
  const measure = () => ({ body: minY((i) => !isFoot[i]), hand: 1, foot: minY((i) => isFoot[i]), all: minY(() => true) });
  return { st, calibrate, setPose: (a, b, c, d, e) => solve(a, b, c, d, e), pose, at, resetBones, measure };
}
