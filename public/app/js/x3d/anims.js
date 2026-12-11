/* STRIVON 3D: exercise animations (pure maths, no DOM, no rendering).
   World: Y up, figure faces +Z, the figure's LEFT side is +X, metres.
   Each animation is a function pose(p) -> pose, where p runs 0..1 from the start position to the far end of the range.
   A pose lists, for every body segment, its start point, end point and a "front" hint (the side the muscles on the
   front of that segment face). The figure builds its geometry from those, so nothing is pre-rendered. */
import * as THREE from '../../vendor/three/three.module.min.js';

export const DIM = { thigh: 0.44, shin: 0.43, ankleH: 0.085, footLen: 0.2, torso: 0.52, pelvis: 0.14, uarm: 0.30, farm: 0.27, hand: 0.09, hipHalf: 0.095, shoulderHalf: 0.2, head: 0.26 };

export const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
export const rad = (d) => (d * Math.PI) / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const UP = V(0, 1, 0), FWD = V(0, 0, 1);

export function ik(root, target, l1, l2, pole) {
  const d = target.clone().sub(root);
  let dist = d.length(), clamped = false;
  const max = l1 + l2 - 1e-4, min = Math.abs(l1 - l2) + 1e-4;
  if (dist > max) { dist = max; clamped = true; }
  if (dist < min) dist = min;
  const dir = d.normalize();
  const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (p.lengthSq() < 1e-8) p.set(1, 0, 0).sub(dir.clone().multiplyScalar(dir.x));
  p.normalize();
  const a = (dist * dist + l1 * l1 - l2 * l2) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { mid: root.clone().add(dir.clone().multiplyScalar(a)).add(p.multiplyScalar(h)), end: root.clone().add(dir.clone().multiplyScalar(dist)), clamped: clamped };
}

export function newPose() { return { segs: {}, joints: {}, clamped: false, equip: {} }; }
export function seg(pose, name, a, b, front) { pose.segs[name] = { a: a.clone(), b: b.clone(), front: front.clone() }; }

/* Spine from the hip centre along dir. Returns the left axis and neck base. */
export function spine(pose, hipC, dir, front, headDir, headFront) {
  dir = dir.clone().normalize();
  const waist = hipC.clone().add(dir.clone().multiplyScalar(DIM.pelvis));
  const neck = hipC.clone().add(dir.clone().multiplyScalar(DIM.torso));
  seg(pose, 'pelvis', hipC, waist, front);
  seg(pose, 'torso', waist, neck, front);
  seg(pose, 'head', neck, neck.clone().add(headDir.clone().normalize().multiplyScalar(DIM.head)), headFront);
  const left = dir.clone().cross(front).normalize();
  return { left: left, neck: neck, hipC: hipC.clone() };
}

export function leg(pose, s, hip, knee, ankle, toe, f1, f2, f3) {
  const n = s > 0 ? 'L' : 'R';
  seg(pose, 'thigh' + n, hip, knee, f1); seg(pose, 'shin' + n, knee, ankle, f2); seg(pose, 'foot' + n, ankle, toe, f3);
  pose.joints['hip' + n] = hip.clone(); pose.joints['knee' + n] = knee.clone(); pose.joints['ankle' + n] = ankle.clone();
}
export function arm(pose, s, sh, el, wr, handEnd, f1, f2, f3) {
  const n = s > 0 ? 'L' : 'R';
  seg(pose, 'uarm' + n, sh, el, f1); seg(pose, 'farm' + n, el, wr, f2); seg(pose, 'hand' + n, wr, handEnd, f3);
  pose.joints['shoulder' + n] = sh.clone(); pose.joints['elbow' + n] = el.clone(); pose.joints['wrist' + n] = wr.clone();
}
export function flatFoot(ankle, s, yaw) { return ankle.clone().add(V(s * Math.sin(yaw) * 0.19, -(DIM.ankleH - 0.02), Math.cos(yaw) * 0.19)); }

/* Standing legs with a very slight knee bend, feet flat. Returns hip centre. */
export function standingLegs(pose, hipC, stance, yaw) {
  const dirF = V(0, 0, 1);
  [1, -1].forEach(function (s) {
    const hip = V(s * DIM.hipHalf, hipC.y, hipC.z);
    const ankle = V(s * stance, DIM.ankleH, 0);
    const r = ik(hip, ankle, DIM.thigh, DIM.shin, V(0, 0, 1));
    pose.clamped = pose.clamped || r.clamped;
    const toe = flatFoot(ankle, s, s * yaw);
    const fr = V(0, 0, 1);
    leg(pose, s, hip, r.mid, ankle, toe, fr, fr, UP);
  });
}

/* ---------- timelines ---------- */
/* kind: start | concentric | transition | eccentric | end. from/to are p values. */
export function T(kind, label, text, d, from, to) { return { kind: kind, label: label, text: text, d: d, from: from, to: to }; }
export function smooth(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
export function duration(anim) { return anim.timeline.reduce(function (s, x) { return s + x.d; }, 0); }
/* u in [0,1] -> { p, i, phase, local } */
export function sample(anim, u) {
  const total = duration(anim);
  let t = Math.min(Math.max(u, 0), 0.99999) * total, acc = 0;
  for (let i = 0; i < anim.timeline.length; i++) {
    const ph = anim.timeline[i];
    if (t < acc + ph.d || i === anim.timeline.length - 1) {
      const local = ph.d ? Math.min(1, (t - acc) / ph.d) : 1;
      return { p: lerp(ph.from, ph.to, ph.from === ph.to ? 0 : smooth(local)), i: i, phase: ph, local: local };
    }
    acc += ph.d;
  }
}
export function phaseStart(anim, i) { let a = 0; for (let k = 0; k < i; k++) a += anim.timeline[k].d; return a / duration(anim); }

/* ---------- 1. Dumbbell curl (standing, both arms) ---------- */
function curlPose(p) {
  const pose = newPose();
  const hipC = V(0, 0.95, 0);
  const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
  standingLegs(pose, hipC, 0.12, 0.12);
  const a = rad(lerp(3, 13, p)), th = rad(lerp(4, 142, p)), w = a + th;
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const out = lerp(0.15, 0.07, p);
    const d1 = V(s * out, -Math.cos(a), Math.sin(a)).normalize();
    const el = sh.clone().add(d1.clone().multiplyScalar(DIM.uarm));
    const d2 = V(s * out * lerp(1, 0.4, p), -Math.cos(w), Math.sin(w)).normalize();
    const wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
    const f1 = V(0, Math.sin(a), Math.cos(a)), f2 = V(0, Math.sin(w), Math.cos(w));
    arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), f1, f2, f2);
  });
  pose.equip = { dumbbells: true };
  return pose;
}

/* ---------- 2. Push-up ---------- */
function pushupPose(p) {
  const pose = newPose();
  const sTop = 0.585, sBot = 0.19;
  const sH = lerp(sTop, sBot, p);
  const ankleY = 0.19, toeZ = -0.75, ankleZ = toeZ + 0.1;
  const A = V(0, ankleY, ankleZ);
  const sinA = (sH - ankleY) / (DIM.thigh + DIM.shin + DIM.torso);
  const alpha = Math.asin(Math.max(-0.5, Math.min(0.5, sinA)));
  const u = V(0, Math.sin(alpha), Math.cos(alpha));
  const hipC = A.clone().add(u.clone().multiplyScalar(DIM.thigh + DIM.shin));
  const fr = V(0, -Math.cos(alpha), Math.sin(alpha));
  const headDir = u.clone().add(V(0, -0.28, 0)).normalize();
  const sp = spine(pose, hipC, u, fr, headDir, V(0, -1, 0.15));
  /* legs: straight, feet on their toes */
  [1, -1].forEach(function (s) {
    const hip = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf));
    const ankle = V(s * DIM.hipHalf, ankleY, ankleZ);
    const knee = hip.clone().lerp(ankle, DIM.thigh / (DIM.thigh + DIM.shin));
    const toe = V(s * DIM.hipHalf, 0.02, toeZ);
    leg(pose, s, hip, knee, ankle, toe, fr, fr, V(0, 0.4, 0.9));
  });
  /* hands planted where the shoulders sit at the top of the rep */
  const topS = (DIM.thigh + DIM.shin + DIM.torso) * Math.cos(Math.asin((sTop - ankleY) / (DIM.thigh + DIM.shin + DIM.torso)));
  const handZ = ankleZ + topS;
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const wr = V(s * 0.25, 0.045, handZ);
    const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.6, 0.35, -1));
    pose.clamped = pose.clamped || r.clamped;
    arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, -0.01, DIM.hand)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, -1, 0));
  });
  return pose;
}

/* ---------- 3. Bodyweight squat ---------- */
function squatPose(p) {
  const pose = newPose();
  const phi = rad(lerp(3, 32, p)), psi = rad(lerp(3, 82, p)), tau = rad(lerp(3, 40, p));
  const hips = [];
  [1, -1].forEach(function (s) {
    const A = V(s * 0.13, DIM.ankleH, 0);
    const kx = s * lerp(0.12, 0.155, p);
    const K = V(kx, A.y + DIM.shin * Math.cos(phi), A.z + DIM.shin * Math.sin(phi));
    const H = V(s * DIM.hipHalf, K.y + DIM.thigh * Math.cos(psi), K.z - DIM.thigh * Math.sin(psi));
    hips.push({ s: s, A: A, K: K, H: H });
  });
  const hipC = hips[0].H.clone().add(hips[1].H).multiplyScalar(0.5);
  const dir = V(0, Math.cos(tau), Math.sin(tau));
  const fr = V(0, -Math.sin(tau), Math.cos(tau));
  const headDir = dir.clone().lerp(UP, 0.55).add(V(0, 0, 0.05));
  const sp = spine(pose, hipC, dir, fr, headDir, FWD);
  hips.forEach(function (h) {
    const toe = flatFoot(h.A, h.s, h.s * 0.18);
    leg(pose, h.s, h.H, h.K, h.A, toe, FWD, FWD, UP);
  });
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const wr = V(s * 0.17, sh.y, sh.z + 0.55);
    const r = ik(sh, wr, DIM.uarm, DIM.farm, V(0, -1, 0));
    pose.clamped = pose.clamped || r.clamped;
    arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, 0, DIM.hand)), V(0, -1, 0), V(0, -1, 0), V(0, -1, 0));
  });
  return pose;
}

/* ---------- 4. Dumbbell shoulder press (standing) ---------- */
function pressPose(p) {
  const pose = newPose();
  const hipC = V(0, 0.95, 0);
  const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.03), FWD);
  standingLegs(pose, hipC, 0.12, 0.12);
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const wr = sh.clone().add(V(s * lerp(0.115, 0.06, p), lerp(0.13, 0.5, p), lerp(0.07, 0.0, p)));
    const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.7, -1, -0.15));
    pose.clamped = pose.clamped || r.clamped;
    const fd = r.end.clone().sub(r.mid).normalize();
    arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), FWD, FWD, FWD);
  });
  pose.equip = { dumbbells: true };
  return pose;
}

/* ---------- 5. Lat pulldown (seated, wide overhand grip) ---------- */
export const PULLDOWN = { seatTop: 0.45, hipY: 0.55, gripHalf: 0.3, pulleyY: 2.2, pulleyZ: 0.03, anklesZ: 0.45, padY: 0.69, padZ: 0.3 };
function pulldownPose(p) {
  const pose = newPose();
  const G = PULLDOWN;
  const hipC = V(0, G.hipY, 0);
  const tau = rad(lerp(8, 22, p));
  const dir = V(0, Math.cos(tau), -Math.sin(tau));
  const fr = V(0, Math.sin(tau), Math.cos(tau));
  const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(dir, 0.4), FWD);
  [1, -1].forEach(function (s) {
    const hip = V(s * DIM.hipHalf, G.hipY, 0), ankle = V(s * 0.15, DIM.ankleH, G.anklesZ);
    const r = ik(hip, ankle, DIM.thigh, DIM.shin, V(0, 1, 0.45));
    const toe = flatFoot(ankle, s, s * 0.1);
    leg(pose, s, hip, r.mid, ankle, toe, UP.clone().lerp(FWD, 0.2), FWD, UP);
  });
  const S0 = sp.neck;
  const barY = lerp(S0.y + 0.55, S0.y - 0.06, p), barZ = lerp(S0.z + 0.12, S0.z + 0.19, p);
  pose.equip = { bar: { y: barY, z: barZ, half: G.gripHalf + 0.12 }, machine: true };
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const palm = V(s * G.gripHalf, barY, barZ);
    const wr = palm.clone().add(V(0, -0.05, -0.02));
    const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.55, -1, -0.45));
    pose.clamped = pose.clamped || r.clamped;
    const fd = r.end.clone().sub(r.mid).normalize();
    arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), FWD, FWD, FWD);
  });
  return pose;
}

/* Neutral standing pose for the anatomy-only view of exercises that have no animation. */
export function standingPose() {
  const pose = newPose();
  const hipC = V(0, 0.95, 0);
  const sp = spine(pose, hipC, UP, FWD, UP, FWD);
  standingLegs(pose, hipC, 0.12, 0.12);
  [1, -1].forEach(function (s) {
    const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
    const d = V(s * 0.12, -1, 0.03).normalize();
    const el = sh.clone().add(d.clone().multiplyScalar(DIM.uarm)), wr = el.clone().add(d.clone().multiplyScalar(DIM.farm));
    arm(pose, s, sh, el, wr, wr.clone().add(d.clone().multiplyScalar(DIM.hand)), FWD, FWD, FWD);
  });
  return pose;
}

export const ANIMS = {
  db_curl: {
    id: 'anim.db_curl.v1', exId: 'db_curl', pose: curlPose, view: 'threeq', frame: { target: [0, 0.92, 0.05], dist: 3.6 },
    timeline: [
      T('start', 'Start position', 'Arms straight by your sides, palms forward, upper arms against your ribs.', 0.7, 0, 0),
      T('concentric', 'Curl up', 'Bend only at the elbows. The upper arms stay still.', 1.3, 0, 1),
      T('transition', 'Squeeze at the top', 'Pause with your forearms near vertical. Do not let the elbows drift forward.', 0.6, 1, 1),
      T('eccentric', 'Lower slowly', 'Take about twice as long to lower as to lift, until the arms are straight.', 2.2, 1, 0),
      T('end', 'End of rep', 'Arms fully straight. Reset before the next rep.', 0.5, 0, 0)
    ]
  },
  pushup: {
    id: 'anim.pushup.v1', exId: 'pushup', pose: pushupPose, view: 'side', frame: { target: [0, 0.35, 0], dist: 4.1 },
    timeline: [
      T('start', 'Start position', 'Straight arms, hands under the shoulders, body in one line from head to heels.', 0.7, 0, 0),
      T('eccentric', 'Lower down', 'Bend the elbows to about 45 degrees from your sides and lower the whole body as one piece.', 1.9, 0, 1),
      T('transition', 'Bottom position', 'Chest a few centimetres above the floor. Keep the body straight.', 0.5, 1, 1),
      T('concentric', 'Push up', 'Push the floor away until your arms are straight.', 1.1, 1, 0),
      T('end', 'End of rep', 'Arms straight, hips level. Reset your brace.', 0.5, 0, 0)
    ]
  },
  bodyweight_squat: {
    id: 'anim.bodyweight_squat.v1', exId: 'bodyweight_squat', pose: squatPose, view: 'side', frame: { target: [0, 0.82, 0.1], dist: 3.6 },
    timeline: [
      T('start', 'Start position', 'Stand tall with your feet about shoulder-width apart and your arms forward for balance.', 0.7, 0, 0),
      T('eccentric', 'Lower down', 'Push your hips back and bend your knees together. Keep your whole foot on the floor.', 1.9, 0, 1),
      T('transition', 'Bottom position', 'Thighs about parallel to the floor, chest up, back flat.', 0.5, 1, 1),
      T('concentric', 'Stand up', 'Push through the whole foot and squeeze your glutes to stand.', 1.2, 1, 0),
      T('end', 'End of rep', 'Standing tall, hips and knees straight.', 0.5, 0, 0)
    ]
  },
  db_shoulder_press: {
    id: 'anim.db_shoulder_press.v1', exId: 'db_shoulder_press', pose: pressPose, view: 'front', frame: { target: [0, 1.1, 0.05], dist: 3.8 },
    timeline: [
      T('start', 'Start position', 'Dumbbells at shoulder height, palms forward, ribs down, glutes tight.', 0.7, 0, 0),
      T('concentric', 'Press up', 'Press straight up and slightly inward until your arms are almost straight.', 1.3, 0, 1),
      T('transition', 'Top position', 'Hold briefly overhead without shrugging toward your ears.', 0.5, 1, 1),
      T('eccentric', 'Lower slowly', 'Lower back to shoulder height under control.', 2.0, 1, 0),
      T('end', 'End of rep', 'Dumbbells at your shoulders. Reset your brace.', 0.5, 0, 0)
    ]
  },
  lat_pulldown: {
    id: 'anim.lat_pulldown.v1', exId: 'lat_pulldown', pose: pulldownPose, view: 'threeq', frame: { target: [0, 1.05, 0.2], dist: 4.3 },
    timeline: [
      T('start', 'Start position', 'Seated, thighs under the pad, wide overhand grip, arms nearly straight and shoulders down.', 0.7, 0, 0),
      T('concentric', 'Pull down', 'Pull your elbows down and slightly back. Bring the bar to your upper chest.', 1.2, 0, 1),
      T('transition', 'Squeeze', 'Chest up, squeeze the muscles of your back. Do not swing.', 0.6, 1, 1),
      T('eccentric', 'Return slowly', 'Let the bar rise slowly until your arms are straight again.', 2.0, 1, 0),
      T('end', 'End of rep', 'Arms nearly straight, shoulders down. Reset.', 0.5, 0, 0)
    ]
  }
};
