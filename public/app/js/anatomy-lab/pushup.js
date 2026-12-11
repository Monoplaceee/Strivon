/* Push-up for the rigged Open Anatomy model.
   The body (legs, hips, torso, head) is one straight line that tips about the toes by an angle alpha (0 = standing, 90 = horizontal).
   Hands stay planted: the arm is solved with two-bone IK so the wrist stays on the floor while the shoulder moves, so the elbows bend
   because the body lowers (not because an angle is animated). Foot contact and the lowest safe body angle are measured on the
   actual skinned mesh (calibrate()), so nothing sinks into the floor. Everything is a function of alpha and time: no slide, no snap. */

const D2R = Math.PI / 180;
const smoother = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const PUSHUP_PHASES = [
  { id: 'plank', label: 'Plank', dur: 0.7 }, { id: 'down', label: 'Lowering', dur: 1.5 }, { id: 'bottom', label: 'Bottom', dur: 0.5 }, { id: 'up', label: 'Pushing up', dur: 1.2 }, { id: 'lock', label: 'Plank', dur: 0.3 },
];
export const PUSHUP = {
  id: 'pushup', name: 'Push-up', intro: 2.4, cycle: PUSHUP_PHASES.reduce((a, p) => a + p.dur, 0), phases: PUSHUP_PHASES,
  camera: { halfHeight: 0.45, target: [0, 0.42, 0.86], halfLength: 0.98, view: 'side' },
  muscleExercise: 'pushup',
};

export const CFG = Object.assign(PUSHUP, { blurb: 'Hands and toes stay planted. Elbows bend because the body lowers, about 45 degrees out from the torso. Movement is built from measured floor contact on this model.', name: 'Push-up' });
export const makeExercise = (...a) => makePushup(...a);

export const VARIANTS = { diamond_pushup: { name: 'Diamond Push-up', xHand: 0.055, flare: 1.1 }, close_grip_pushup: { name: 'Close-grip Push-up', xHand: 0.13, flare: 0.5 }, wide_pushup: { name: 'Wide Push-up', xHand: 0.38, flare: 0.9 }, plank: { name: 'Plank', forearm: true, xHand: 0.2, flare: 0.1, plank: { kind: 'hold', T: 8, label: 'Hold the plank' }, cfg: { camera: { halfHeight: 0.45, target: [0, 0.34, 0.8], halfLength: 1.1, view: 'side' }, cycle: 8, intro: 2.4, phases: [{ id: 'hold', label: 'Hold the plank', dur: 8 }], blurb: 'Forearms on the floor, elbows right under the shoulders. Body in one straight line from head to heels: squeeze the glutes, brace the abs, and do not let the hips sag or rise.' } }, plank_shoulder_tap: { name: 'Plank Shoulder Taps',  plank: { kind: 'tap', T: 3.6, spread: 0.09 }, cfg: { cycle: 3.6, intro: 2.4, phases: [{ id: 'hold', label: 'Shoulder taps', dur: 3.6 }], blurb: 'High plank with the feet a little wider than the hips. Lift one hand and tap the opposite shoulder, put it back, then switch. Keep the hips as still as you can.' } }, plank_reach: { name: 'Plank Reach',  plank: { kind: 'reach', T: 4.4, spread: 0.09 }, cfg: { camera: { halfHeight: 0.5, target: [0, 0.4, 1.0], halfLength: 1.35, view: 'side' }, cycle: 4.4, intro: 2.4, phases: [{ id: 'hold', label: 'Reach', dur: 4.4 }], blurb: 'High plank with the feet wide. Reach one arm straight forward, hold for a second without rocking, then switch arms.' } }, plank_jack: { name: 'Plank Jacks',  plank: { kind: 'jack', T: 1.3, label: 'Feet together' }, cfg: { cycle: 1.3, intro: 2.4, phases: [{ id: 'hold', label: 'Jack feet', dur: 1.3 }], blurb: 'High plank, feet together. Jump the feet wide, then back together, keeping the hips level and the core tight. Step out one foot at a time for a gentler version.' } }, plank_leg_lift: { name: 'Plank Leg Lift', forearm: true, xHand: 0.2, flare: 0.1, plank: { kind: 'legLift', T: 4 }, cfg: { camera: { halfHeight: 0.45, target: [0, 0.34, 0.8], halfLength: 1.1, view: 'side' }, cycle: 4, intro: 2.4, phases: [{ id: 'hold', label: 'Leg lift', dur: 4 }], blurb: 'Forearm plank, body straight. Lift one leg a few inches without twisting the hips, hold for a second, then switch legs.' } }, hindu_pushup: { name: 'Hindu Push-up', hindu: true, cfg: { cycle: 5.6, intro: 2.4, phases: [{ id: 'a', label: 'Dog', dur: 0.9 }, { id: 'b', label: 'Sweep', dur: 1.9 }, { id: 'c', label: 'Up', dur: 0.9 }, { id: 'd', label: 'Back', dur: 1.9 }], blurb: 'Start in downward dog, hips high. Dip the head between the hands, sweep the chest forward and low, then lift into upward dog with the hips low. Reverse the path to return.' } }, mountain_climber: { name: 'Mountain climber', drive: { T: 1.6, cross: false }, cfg: { cycle: 1.6, intro: 2.4, phases: [{ id: 'drive', label: 'Drive knees', dur: 1.6 }], blurb: 'High plank, hands under shoulders, hips level. Drive one knee toward the chest, switch legs at a steady pace, and keep the shoulders over the wrists.' } }, mountain_climber_slow: { name: 'Slow mountain climber', drive: { T: 3.2, cross: false }, cfg: { cycle: 3.2, intro: 2.4, phases: [{ id: 'drive', label: 'Drive knees', dur: 3.2 }], blurb: 'The same high plank with a slow, controlled knee drive. Pause the knee near the chest and keep the hips from rising or sagging.' } }, mountain_climber_sprint: { name: 'Sprint mountain climber', drive: { T: 0.8, cross: false }, cfg: { cycle: 0.8, intro: 2.4, phases: [{ id: 'drive', label: 'Drive knees', dur: 0.8 }], blurb: 'A fast switch of the knees from a stable high plank. Keep the hips low and level and land each foot softly.' } }, cross_body_mountain_climber: { name: 'Cross-body mountain climber', drive: { T: 2.0, cross: true }, cfg: { cycle: 2.0, intro: 2.4, phases: [{ id: 'drive', label: 'Drive knees', dur: 2.0 }], blurb: 'From a high plank drive each knee toward the opposite elbow, then return it and switch sides. Keep the hips level.' } }, twisting_mountain_climber: { name: 'Twisting mountain climber', drive: { T: 2.0, cross: true }, cfg: { cycle: 2.0, intro: 2.4, phases: [{ id: 'drive', label: 'Drive knees', dur: 2.0 }], blurb: 'From a high plank bring each knee across the body toward the opposite elbow, then switch. Keep the hands planted and the hips level.' } } };
export function makePushup(THREE, rig, skinMesh, opts = {}) {
  const { bones, J } = rig, V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion;
  const len = (a, b) => V(...J[a]).distanceTo(V(...J[b]));
  const U = len('shoulder_l', 'elbow_l'), F = len('elbow_l', 'wrist_l'), ARM = U + F;
  const pivot0 = V(0, 0.012, 0.14); /* rest point where the toes meet the floor */
  const st = { alpha: 0, cFoot: new Float32Array(91), handFloor: 0.03, aTop: 66 * D2R, aBottom: 80 * D2R, reach: 0.992, reachSide: { l: 0.992, r: 0.992 }, zLand: 0, xHand: opts.xHand || 0.24, flare: opts.flare || 0.75, scan: null };
  const hipC = V((J.hip_l[0] + J.hip_r[0]) / 2, (J.hip_l[1] + J.hip_r[1]) / 2, (J.hip_l[2] + J.hip_r[2]) / 2);
  const tmpQ = new Q(), tmpV = V(0, 0, 0);
  const worldQ = (b) => { b.updateWorldMatrix(true, false); return b.getWorldQuaternion(new Q()); };
  const setWorldQ = (b, q) => { const pq = b.parent ? worldQ(b.parent) : new Q(); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
  const rest = (a, b) => V(...J[b]).sub(V(...J[a])).normalize();
  /* orientation with a primary axis and a secondary (twist) axis */
  const orient = (p0, s0, p, s) => {
    const q1 = new Q().setFromUnitVectors(p0, p), s0r = s0.clone().applyQuaternion(q1);
    const a = s0r.clone().addScaledVector(p, -s0r.dot(p)), b = s.clone().addScaledVector(p, -s.dot(p));
    if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return q1; a.normalize(); b.normalize();
    const ang = Math.atan2(a.clone().cross(b).dot(p), a.dot(b)); return new Q().setFromAxisAngle(p, ang).multiply(q1);
  };
  const twist = (axis, ang) => new Q().setFromAxisAngle(axis, ang);

  function resetBones() { rig.list.forEach((b) => { if (b !== rig.root) b.quaternion.identity(); }); rig.root.quaternion.identity(); rig.root.position.set(...J.pelvis); rig.root.updateMatrixWorld(true); }

  /* body: the legs tip about the toes by alpha; the torso additionally hinges at the hips by beta (0 in the plank); breath adds a small chest extension */
  function body(alpha, beta = 0, breath = 0) {
    resetBones(); const a = alpha, c = st.cFoot[Math.min(90, Math.max(0, Math.round(a / D2R)))] || 0, Ra = new Q().setFromAxisAngle(V(1, 0, 0), a), R = new Q().setFromAxisAngle(V(1, 0, 0), a + beta);
    const H = hipC.clone().sub(pivot0).applyQuaternion(Ra).add(pivot0); H.y += c;
    rig.root.quaternion.copy(R); rig.root.position.copy(H.sub(hipC.clone().sub(V(...J.pelvis)).applyQuaternion(R)));
    const th = new Q().setFromAxisAngle(V(1, 0, 0), -beta); bones.thigh_l.quaternion.copy(th); bones.thigh_r.quaternion.copy(th);
    const k = smooth(0, st.aTop, a), hb = Math.min(beta, 150 * D2R);
    bones.chest.quaternion.setFromAxisAngle(V(1, 0, 0), -2.2 * D2R * breath);
    bones.neck.quaternion.setFromAxisAngle(V(1, 0, 0), -8 * D2R * k - 0.22 * hb); bones.head.quaternion.setFromAxisAngle(V(1, 0, 0), -12 * D2R * k - 0.22 * hb);
    rig.root.updateMatrixWorld(true);
  }

  /* arm: wrist target on the floor (or hanging while the body is still tipping), elbow by two-bone IK, hand flat on the floor */
  /* Hand axes measured on the hand's own vertices in the rest pose (principal axes of the flat hand):
     finger direction (longest), palm normal (thinnest, pointing into the palm), width axis toward the thumb. */
  const frames = {};
  function handFrame(side) {
    if (frames[side]) return frames[side];
    const m = side === 'l' ? 1 : -1, bi = rig.names.indexOf('hand_' + side), bf = rig.names.indexOf('fing_' + side), pts = [];
    for (let i = 0; i < N; i++) { let w = 0; for (let k = 0; k < 4; k++) if (SIA[i * 4 + k] === bi || SIA[i * 4 + k] === bf) w += SWA[i * 4 + k]; if (w > 0.5) pts.push(PA[i * 3], PA[i * 3 + 1], PA[i * 3 + 2]); }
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
  function arm(side, alpha, beta = 0, plant = 1, lift = 0, amode = 'tap') {
    const m = side === 'l' ? 1 : -1, up = bones['upperarm_' + side], fo = bones['forearm_' + side], ha = bones['hand_' + side];
    const U = len('shoulder_' + side, 'elbow_' + side), F = len('elbow_' + side, 'wrist_' + side), ARM = U + F; /* per side: the left and right anchors differ by millimetres */
    const S = up.getWorldPosition(V(0, 0, 0));
    /* wrist target: hanging beside the body (h=0) -> planted on the floor (h=1). Once planted it never moves. */
    const floorW = V(m * st.xHand, st.handFloor, st.zLand), hangVec = V(...J['wrist_' + side]).sub(V(...J['shoulder_' + side])).applyQuaternion(new Q().setFromAxisAngle(V(1, 0, 0), alpha + beta));
    const e = smoother(plant), W = S.clone().add(hangVec.lerp(floorW.clone().sub(S), e));
    if (lift > 0.001) { /* a hand leaves the floor: to the opposite shoulder (tap) or straight forward (reach) */
      let T; if (amode === 'reach') T = S.clone().add(V(m * 0.02, -0.01, ARM * 0.97)); else { const so = bones['upperarm_' + (side === 'l' ? 'r' : 'l')].getWorldPosition(V(0, 0, 0)); T = so.add(V(m * 0.035, -0.075, 0.05)); }
      W.lerp(T, smoother(lift));
    }
    const to = W.clone().sub(S); let D = to.length(); const dir = to.clone().divideScalar(D); D = Math.min(ARM * 0.99995, Math.max(Math.abs(U - F) + 1e-3, D));
    const Wc = S.clone().addScaledVector(dir, D);
    const aa = (U * U - F * F + D * D) / (2 * D), h = Math.sqrt(Math.max(0, U * U - aa * aa));
    const pole = opts.forearm && !(lift > 0.01) ? V(m * 0.05, -1, -0.12) : V(m * st.flare, 0.2, -0.75); /* elbows about 45 degrees out from the torso */ const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const E = S.clone().addScaledVector(dir, aa).addScaledVector(perp, h);
    const flex = perp.clone().negate(), ant = V(0, 0, 1);
    const uDir = E.clone().sub(S).normalize(), fDir = Wc.clone().sub(E).normalize();
    setWorldQ(up, orient(rest('shoulder_' + side, 'elbow_' + side), ant, uDir, flex));
    const fBase = orient(rest('elbow_' + side, 'wrist_' + side), ant, fDir, flex);
    /* forearm pronation: carry 60% of the turn that the hand needs, the hand takes the rest at the wrist */
    const hf = handFrame(side), flat = orient(hf.f0, hf.n0, V(m * 0.1, 0, 1).normalize(), V(0, -1, 0));
    const thumbRest = hf.w0, thumbNow = thumbRest.clone().applyQuaternion(fBase), thumbWant = thumbRest.clone().applyQuaternion(flat);
    const pa = thumbNow.clone().addScaledVector(fDir, -thumbNow.dot(fDir)), pb = thumbWant.clone().addScaledVector(fDir, -thumbWant.dot(fDir));
    const k = Math.max(smoother((alpha - 0.35 * st.aTop) / (0.65 * st.aTop)), smoother((plant - 0.55) / 0.45));
    let pr = 0; if (pa.lengthSq() > 1e-8 && pb.lengthSq() > 1e-8) { pa.normalize(); pb.normalize(); pr = Math.atan2(pa.clone().cross(pb).dot(fDir), pa.dot(pb)); }
    setWorldQ(fo, twist(fDir, pr * 0.6 * k).multiply(fBase));
    const hang = worldQ(fo); setWorldQ(ha, hang.clone().slerp(flat, k));
  }

  /* planted hands: a wide grip twists the forearm so a fingertip can dip into the floor; lift that wrist target by the dip (two passes) so the hand rests flat on the floor */
  function settleHands(alpha, beta, h) {
    const base = st.handFloor;
    for (const sd of ['l', 'r']) {
      const sgn = sd === 'l' ? 1 : -1;
      for (let pass = 0; pass < 3; pass++) {
        rig.root.updateMatrixWorld(true); rig.skeleton.update(); M = rig.skeleton.boneMatrices;
        let m = 1e9; for (let i = 0; i < N; i++) if (isHand[i] && PA[i * 3] * sgn > 0) { const y = skinY(i); if (y < m) m = y; }
        if (m > -0.002 || m > 1e8) break;
        st.handFloor -= m; arm(sd, alpha, beta, h);
      }
      st.handFloor = base;
    }
  }
  /* knee drive: two-bone IK of the hip->ankle line; the ankle travels from the straight plank leg to a point under the chest */
  function leg(side, sv, off) {
    if (!off && sv < 0.002) return; const m = side === 'l' ? 1 : -1, cross = opts.drive && opts.drive.cross, th = bones['thigh_' + side], sh = bones['shin_' + side];
    const T = len('hip_' + side, 'knee_' + side), S = len('knee_' + side, 'ankle_' + side); rig.root.updateMatrixWorld(true);
    const H = th.getWorldPosition(V(0, 0, 0)), A0 = bones['foot_' + side].getWorldPosition(V(0, 0, 0)), e = smoother(sv);
    const Ad = V(H.x - (cross ? m * 0.13 : -m * 0.01), Math.max(0.24, H.y - 0.16), H.z + 0.2);
    let A = A0.clone().lerp(Ad, e); A.y += 0.05 * Math.sin(Math.PI * e);
    if (off) { const r0 = A0.clone().sub(H); A = H.clone().add(r0.clone().add(V(m * off.x, off.y, 0)).normalize().multiplyScalar(r0.length())); } /* the straight leg swings about the hip: out to the side or up */
    const to = A.clone().sub(H); let D = to.length(); const dir = to.clone().divideScalar(D); D = Math.min((T + S) * 0.99995, Math.max(Math.abs(T - S) + 1e-3, D)); const Ac = H.clone().addScaledVector(dir, D);
    const aa = (T * T - S * S + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, T * T - aa * aa));
    const antR = V(0, 0, 1).applyQuaternion(rig.root.quaternion), pole = antR.clone().lerp(V(cross ? -m * 0.35 : m * 0.15, 0.15, 1), off ? 0 : e);
    let perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), K = H.clone().addScaledVector(dir, aa).addScaledVector(perp, hh); const ant = V(0, 0, 1);
    for (let psi = 0.1; K.y < 0.11 && psi < 1.3; psi += 0.1) { /* the knee would touch the floor: swing it around the hip-ankle line, outward first */
      const pr = perp.clone().applyAxisAngle(dir, -m * psi), Kt = H.clone().addScaledVector(dir, aa).addScaledVector(pr, hh); if (Kt.y > K.y) { K = Kt; if (K.y >= 0.11) perp = pr; else { perp = pr; } }
    }
    setWorldQ(th, orient(rest('hip_' + side, 'knee_' + side), ant, K.clone().sub(H).normalize(), perp));
    setWorldQ(sh, orient(rest('knee_' + side, 'ankle_' + side), ant, Ac.clone().sub(K).normalize(), perp));
  }
  let drv = { l: 0, r: 0 };
  function setPose(alpha, beta = 0, h = 1, breath = 0) { st.alpha = alpha; body(alpha, beta, breath); arm('l', alpha, beta, h, drv.al || 0, drv.am); arm('r', alpha, beta, h, drv.ar || 0, drv.am); if (opts.drive) { leg('l', drv.l); leg('r', drv.r); } else if (opts.plank && (drv.lo || drv.ro)) { leg('l', 0, drv.lo); leg('r', 0, drv.ro); } rig.root.updateMatrixWorld(true); rig.skeleton.update(); if (opts.xHand > 0.3) settleHands(alpha, beta, h); rig.root.updateMatrixWorld(true); rig.skeleton.update(); }
  const setAlpha = (alpha) => setPose(alpha);

  /* ---- measurement on the skinned mesh ---- */
  const g = skinMesh.geometry, PA = g.attributes.position.array, SIA = g.attributes.skinIndex.array, SWA = g.attributes.skinWeight.array, N = g.attributes.position.count;
  const isHF = new Uint8Array(N), isFoot = new Uint8Array(N), isHand = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    let f = 0, h = 0, fa = 0; for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const nm = rig.names[SIA[i * 4 + k]]; if (nm.startsWith('foot_')) f += w; else if (nm.startsWith('hand_') || nm.startsWith('fing_')) h += w; else if (nm.startsWith('forearm_')) fa += w; }
    isFoot[i] = f > 0.5 ? 1 : 0; isHand[i] = h > 0.5 ? 1 : 0; isHF[i] = isFoot[i] | isHand[i] | ((opts.forearm || (opts.xHand && opts.xHand < 0.1)) && fa > 0.5 ? 1 : 0); /* diamond hands: the forearms lean in and are allowed to lie on the floor at the bottom */
  }
  const v = V(0, 0, 0); let M = rig.skeleton.boneMatrices; /* the renderer may re-create this array when it builds the bone texture, so it is re-read at every measurement */
  function skinY(i) { /* world Y of vertex i under the current pose (bind matrix is identity) */
    const x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; let r = 0;
    for (let k = 0; k < 4; k++) { const w = SWA[i * 4 + k]; if (!w) continue; const o = SIA[i * 4 + k] * 16; r += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); }
    return r;
  }
  const minY = (filter) => { M = rig.skeleton.boneMatrices; let m = 1e9; for (let i = 0; i < N; i++) if (filter(i)) { const y = skinY(i); if (y < m) m = y; } return m; };

  /* forearm plank: the wrist lies on the floor ahead of the elbow, which sits right under the shoulder (a right angle at the elbow) */
  const zf = () => { if (!opts.forearm) return 0; const hs = bones.upperarm_l.getWorldPosition(v.clone()).y - st.handFloor; return Math.sqrt(Math.max(0, U * U + F * F - hs * hs)); };
  function calibrate() {
    /* 1. feet: for every angle the toe pad is put exactly on the floor (c = -min Y of the foot vertices) */
    for (let d = 0; d <= 90; d++) { st.cFoot[d] = 0; resetBones(); body(d * D2R); rig.skeleton.update(); st.cFoot[d] = -minY((i) => isFoot[i]); }
    /* 2. top of the push-up: arms nearly straight; find alpha where the shoulder height equals reach*arm + hand height */
    const shoulderY = (al) => { body(al); return bones.upperarm_l.getWorldPosition(v.clone()).y; };
    for (let pass = 0; pass < 3; pass++) {
      let lo = 30 * D2R, hi = 88 * D2R; for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (shoulderY(mid) > (opts.forearm ? U + st.handFloor + 0.012 : st.reach * ARM + st.handFloor)) lo = mid; else hi = mid; }
      st.aTop = lo; body(st.aTop); st.zLand = bones.upperarm_l.getWorldPosition(v.clone()).z + zf(); setAlpha(st.aTop);
      /* hand floor: the flat hand must touch y = 0 exactly */
      const mh = minY((i) => isHand[i]); st.handFloor -= mh;
    }
    /* each arm touches down exactly at the end of the approach (zero speed), whatever tiny left/right difference the model has */
    body(st.aTop); st.zLand = bones.upperarm_l.getWorldPosition(v.clone()).z + zf(); for (const sd of ['l', 'r']) st.reachSide[sd] = Math.min(0.9999, (bones['upperarm_' + sd].getWorldPosition(v.clone()).y - st.handFloor) / (len('shoulder_' + sd, 'elbow_' + sd) + len('elbow_' + sd, 'wrist_' + sd))); setAlpha(st.aTop);
    /* 3. bottom: lowest angle at which no part of the body except hands and feet goes below 1 cm */
    let a = st.aTop; for (; a < 89 * D2R; a += 0.25 * D2R) { setAlpha(a); if (minY((i) => !isHF[i]) < 0.012) break; }
    st.aBottom = Math.max(st.aTop + 4 * D2R, a - 0.5 * D2R); setAlpha(st.aTop);
        return { aTop: st.aTop / D2R, aBottom: st.aBottom / D2R, handFloor: st.handFloor, ARM, U, F };
  }

  /* ---- timeline: returns { alpha, phase, rep, cycleT } for a time in seconds since the start ---- */
  /* Hindu push-up: hips high (downward dog) -> head dips between the hands -> chest sweeps forward and low -> chest up with hips low (upward dog) -> back the same way */
  const HK = [[50, 60], [66, 45], [78, 22], [85, -25]].map(([a, b]) => [a * D2R, b * D2R]);
  const hk = (s) => { const x = Math.min(0.9999, Math.max(0, s)) * 3, i = Math.floor(x), f = x - i; return [HK[i][0] + (HK[i + 1][0] - HK[i][0]) * f, HK[i][1] + (HK[i + 1][1] - HK[i][1]) * f]; };
  const bump = (u) => 0.5 - 0.5 * Math.cos(2 * Math.PI * u); /* 0 -> 1 -> 0: one knee drives in and returns while the other foot stays planted */
  function at(t) {
    const { intro, cycle, phases } = PUSHUP;
    if (opts.hindu) {
      const P = [{ l: 'Downward dog: hips high', d: 0.9 }, { l: 'Dip the head between the hands and sweep forward', d: 1.9 }, { l: 'Upward dog: chest up, hips low', d: 0.9 }, { l: 'Push back up to the hips-high position', d: 1.9 }], cy = P.reduce((q, p) => q + p.d, 0);
      const e0 = t < intro ? t / intro : 1, tt = Math.max(0, t - intro), rep = Math.floor(tt / cy), c = tt - rep * cy; let acc = 0, sp = 0, label = P[0].l;
      if (t >= intro) for (let k = 0; k < 4; k++) { if (c < acc + P[k].d) { const u = (c - acc) / P[k].d; label = P[k].l; sp = k === 0 ? 0 : k === 1 ? smoother(u) : k === 2 ? 1 : 1 - smoother(u); break; } acc += P[k].d; }
      const [al, be] = hk(sp);
      return { alpha: al, beta: be, h: 1, breath: t < intro ? 0.5 - 0.5 * Math.cos(2 * Math.PI * e0) : 0, phase: t < intro ? 'Set up: downward dog' : label, rep, cycleT: c / cy, intro: t < intro };
    }
    if (opts.plank) { /* a plank: the body is a straight line and only the named part moves */
      const K = opts.plank.kind, T = opts.plank.T, on = t >= intro ? 1 : 0, tt = Math.max(0, t - intro), ph = (tt / T) % 1, hold = (u0, u1) => { const u = (ph - u0) / (u1 - u0); return u <= 0 || u >= 1 ? 0 : smoother(Math.min(1, u / 0.3, (1 - u) / 0.3) ); };
      const d = { l: 0, r: 0, lo: null, ro: null, al: 0, ar: 0, am: K === 'reach' ? 'reach' : 'tap' }; let label = opts.plank.label, sp = opts.plank.spread || 0;
      if (on) {
        if (K === 'tap' || K === 'reach') { d.al = hold(0, 0.5); d.ar = hold(0.5, 1); label = ph < 0.5 ? (K === 'tap' ? 'Left hand taps the right shoulder' : 'Reach the left arm forward') : (K === 'tap' ? 'Right hand taps the left shoulder' : 'Reach the right arm forward'); }
        if (K === 'jack') { const s = bump(ph); d.lo = { x: s * 0.3, y: 0 }; d.ro = { x: s * 0.3, y: 0 }; label = s > 0.5 ? 'Feet wide' : 'Feet together'; }
        if (K === 'legLift') { const a = hold(0, 0.5), b2 = hold(0.5, 1); d.lo = { x: 0, y: 0.3 * a }; d.ro = { x: 0, y: 0.3 * b2 }; label = ph < 0.5 ? 'Lift the left leg' : 'Lift the right leg'; }
      }
      if (sp && !d.lo) { d.lo = { x: sp, y: 0 }; d.ro = { x: sp, y: 0 }; } else if (sp && K !== 'jack') { d.lo.x += sp; d.ro.x += sp; }
      return { alpha: st.aTop, beta: 0, h: 1, breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * (t / (on ? T : intro))) , drv: d, phase: on ? label : 'Set up: get into position', rep: Math.floor(tt / T), cycleT: ph, intro: !on };
    }
    if (opts.drive) { /* high plank with alternating knee drive: hands and the standing foot stay planted */
      const T = opts.drive.T, tt = Math.max(0, t - intro), ph = tt / T, on = t >= intro ? 1 : 0, br = 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.min(t, intro) / intro) * (on ? 0 : 1);
      return { alpha: st.aTop, beta: 0, h: 1, breath: on ? 0 : br, drv: { l: on * (ph % 1 < 0.5 ? bump((ph % 1) * 2) : 0), r: on * (ph % 1 >= 0.5 ? bump((ph % 1 - 0.5) * 2) : 0) }, phase: on ? 'Drive knees' : 'Set up: high plank', rep: Math.floor(tt / T), cycleT: ph - Math.floor(ph), intro: !on };
    }
    if (t < intro) { /* set-up: already in the high plank, one slow breath while the body braces; back at breath 0 when rep 1 starts */
      return { alpha: st.aTop, beta: 0, h: 1, breath: 0.5 - 0.5 * Math.cos(2 * Math.PI * t / intro), phase: 'Set up: brace and breathe', rep: 0, cycleT: 0, intro: true };
    }
    const tt = t - intro, rep = Math.floor(tt / cycle), c = tt - rep * cycle; let acc = 0, alpha = st.aTop, label = 'Plank';
    for (const p of phases) {
      if (c < acc + p.dur) {
        const u = (c - acc) / p.dur; label = p.label;
        if (p.id === 'down') alpha = st.aTop + (st.aBottom - st.aTop) * smoother(u); else if (p.id === 'bottom') alpha = st.aBottom; else if (p.id === 'up') alpha = st.aBottom + (st.aTop - st.aBottom) * smoother(u); else alpha = st.aTop;
        break;
      } acc += p.dur;
    }
    const dn = PUSHUP_PHASES[1], bt = PUSHUP_PHASES[2], pl = PUSHUP_PHASES[0].dur; /* breathe in while lowering, out while pushing up */
    const breath = c < pl ? 0 : c < pl + dn.dur ? smoother((c - pl) / dn.dur) : c < pl + dn.dur + bt.dur ? 1 : c < pl + dn.dur + bt.dur + PUSHUP_PHASES[3].dur ? 1 - smoother((c - pl - dn.dur - bt.dur) / PUSHUP_PHASES[3].dur) : 0;
    return { alpha, beta: 0, h: 1, breath, phase: label, rep, cycleT: c / cycle, intro: false };
  }
  function pose(t) { const r = at(t); drv = r.drv || { l: 0, r: 0 }; setPose(r.alpha, r.beta, r.h, r.breath); return r; }
  const measure = () => ({ body: minY((i) => !isHF[i]), hand: minY((i) => isHand[i]), foot: minY((i) => isFoot[i]), all: minY(() => true) });
  return { st, handFrame, calibrate, setAlpha, setPose, pose, at, resetBones, measure, U, F, ARM };
}
