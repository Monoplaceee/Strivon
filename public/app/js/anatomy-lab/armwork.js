/* Arm exercises done standing, with grips and simple props (towel, door frame). Built on the standing engine in squat.js:
   each variant supplies a timeline (script), where the wrists go (arms2) and the props (equip). Everything is drawn from the same arm solver, so hands always meet the prop. */
import { SQUAT, makeSquat } from './squat.js';
const D2R = Math.PI / 180, sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const WOOD = 0xa07a4f, TOWEL = 0x5b8fc9;
const BOX = (c, s, rotX = 0, color = WOOD) => ({ c: [c.x, c.y, c.z], s, rotX, color, fade: false });
/* a curl angle over a 4-second set: start, curl up against resistance, squeeze, lower slowly */
const curlK = (c) => (c < 0.4 ? 0 : c < 1.7 ? sm((c - 0.4) / 1.3) : c < 2.3 ? 1 : c < 3.9 ? 1 - sm((c - 2.3) / 1.6) : 0);
const SIDE = (c) => (c < 4 ? 'r' : 'l');
const cam = (o) => Object.assign({}, SQUAT.camera, { view: 'front', halfHeight: 0.8, halfLength: 0.9, target: [0, 1.05, 0] }, o || {});
const mk = (o) => Object.assign({}, o, { cfg: { phases: [{ id: 'set', label: o.label || o.name, dur: o.script.T }], cycle: o.script.T, name: o.name, blurb: o.blurb, camera: cam(o.camera) } });

/* two arms: the arm doing the work, and the other hand pressing on the wrist (self-resisted exercises) */
const PATH = { curl: [[0.06, -0.5, 0.3], [0.06, -0.17, 0.27]], tri: [[0.06, -0.3, 0.34], [0.09, -0.44, 0.24]] };
const resisted = (kind) => (c) => {
  const { V, sp, S } = c, a = sp.side, o = a === 'r' ? 'l' : 'r', m = a === 'l' ? 1 : -1, mo = -m, [p0, p1] = PATH[kind === 'tri' ? 'tri' : 'curl'], k = sp.k;
  const Wa = S[a].clone().add(V(-m * (p0[0] + (p1[0] - p0[0]) * k) + m * 0.19 * 0, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k)); Wa.x = S[a].x - m * (0.19 - 0.0) * 0 + (-m) * 0 + (m > 0 ? 1 : -1) * 0 + (S[a].x * 0) + 0; /* placeholder, set below */
  Wa.x = S[a].x - m * 0.19 + m * 0.0; Wa.x = m * 0.07 * 0 + (S[a].x > 0 ? 0.07 : -0.07) * 0 + (m * -0.0);
  Wa.x = m * 0.07; /* in front of the belly, the elbow stays out at the side so the arms never fold across the chest */
  const pal = kind === 'hammer' || kind === 'tri' ? V(-m, 0, 0.05) : V(0, 0.3 + 0.7 * k, 1 - 0.7 * k).normalize();
  const Wo = Wa.clone().add(V(0, 0.075, 0));
  return { [a]: { T: Wa, pole: V(m * 0.6, -1, -0.1), pal, curl: 1.35 }, [o]: { T: Wo, pole: V(mo * 0.8, -0.5, -0.15), pal: V(0, -1, 0.1), curl: 0.55 } };
};
const resScript = (th0, th1, lab, top) => ({ T: 8, f: (c) => { const k = curlK(c % 4); return { side: SIDE(c), k, th0, th1, label: (SIDE(c) === 'r' ? 'Right arm: ' : 'Left arm: ') + (c % 4 < 0.4 ? 'ready' : c % 4 < 1.7 ? lab[0] : c % 4 < 2.3 ? lab[1] : lab[2]) }; } });

/* towel or ledge isometrics: nothing moves much, effort builds over two seconds */
const effort = (c) => (c < 0.3 ? 0 : c < 2.3 ? sm((c - 0.3) / 2) : c < 3.6 ? 1 : c < 4 ? 1 - sm((c - 3.6) / 0.4) : 0);

export const VARIANTS = {
  self_resisted_curl: mk({ name: 'Self-Resisted Curl', label: 'Curl against your other hand', script: Object.assign(resScript(14, 142, ['Curl up, the top hand pushes down', 'Squeeze at the top', 'Lower slowly, still resisting']), { intro: 'Fist by the hip, other hand over the wrist' }), arms2: resisted('curl'),
    blurb: 'Make a fist by your hip and cup the other hand over that wrist. Curl the lower hand toward your shoulder while the top hand pushes down against it, then lower slowly, still resisting. Switch arms.' }),
  self_resisted_hammer_curl: mk({ name: 'Self-Resisted Hammer Curl', label: 'Hammer curl against your other hand', script: Object.assign(resScript(14, 142, ['Curl the fist up, thumb up', 'Pause at the top', 'Lower slowly against the resistance']), { intro: 'Thumb up, other hand over the fist' }), arms2: resisted('hammer'),
    blurb: 'Thumb pointing up, the other hand wrapped over that fist. Curl the fist up with the thumb up while the other hand resists, pause, and lower slowly. Keep the elbow tucked in at your side.' }),
  self_resisted_triceps: mk({ name: 'Self-Resisted Triceps Extension', label: 'Straighten against your other hand', script: Object.assign(resScript(96, 14, ['Straighten the arm, the top hand resists', 'Hold the squeeze', 'Bend slowly, still resisting']), { intro: 'Elbow bent, other hand on the wrist' }), arms2: resisted('tri'),
    blurb: 'One arm bent in front, elbow at your side, the other hand pressing down on the wrist. Straighten the arm against the resistance, hold for a second, then bend slowly while still resisting.' }),
};
/* the doorframe curl: back of the hand hooked under a ledge, elbow at 90 degrees, pull up as if curling */
const hookArms = (c) => {
  const { V, sp, S, U, F } = c, a = sp.side, m = a === 'l' ? 1 : -1, th = (90 - 3 * sp.eff) * D2R, E = S[a].clone().add(V(m * 0.03, -U, 0.04));
  return { [a]: { T: E.clone().add(V(-m * 0.02, -F * Math.cos(th), F * Math.sin(th))), pole: V(m * 0.15, -1, -0.35), pal: V(0, -1, 0.05), curl: 0.35 + 0.2 * sp.eff }, [a === 'l' ? 'r' : 'l']: { T: S[a === 'l' ? 'r' : 'l'].clone().add(V(-m * 0.03, -U * 0.98 - F * 0.05, 0.02)), pole: V(-m * 0.3, -1, -0.3), pal: V(m, 0, 0.1), curl: 0.5 } };
};
VARIANTS.doorframe_curl = mk({ name: 'Doorframe Isometric Curl', label: 'Pull up against the frame', script: { T: 8, intro: 'Hook the back of the hand under the frame, elbow at 90 degrees', f: (c) => { const e = effort(c % 4); return { side: SIDE(c), eff: e, label: (SIDE(c) === 'r' ? 'Right arm: ' : 'Left arm: ') + (c % 4 < 0.3 ? 'hook under the frame' : c % 4 < 2.3 ? 'build the pull over two seconds' : c % 4 < 3.6 ? 'hold the pull' : 'relax') }; } },
  arms2: hookArms, equip: ({ V, sp, A2 }) => { const a = sp.side, w = A2[a].T, x = w.x; return { boxes: [BOX(V(x, w.y + 0.062, w.z), [0.55, 0.05, 0.1]), BOX(V(x - 0.3, 0.55, w.z + 0.02), [0.07, 1.1, 0.07]), BOX(V(x + 0.3, 0.55, w.z + 0.02), [0.07, 1.1, 0.07])] }; },
  blurb: 'Stand by a doorframe or sturdy ledge and hook the back of one hand under it, elbow at 90 degrees. Pull upward as if curling, building the effort over two seconds while the frame holds you back. Hold, relax, and switch arms. The ledge here stands for the doorframe.' });
/* towel isometric curl: foot on the middle of a towel, both ends in the hands, elbows at 90 degrees, pull up */
VARIANTS.isometric_curl = mk({ name: 'Towel Isometric Curl', label: 'Pull up on the towel', script: { T: 5, intro: 'Foot on the towel, an end in each hand, elbows at 90 degrees', f: (c) => ({ eff: effort(c * 0.8), label: c < 0.3 ? 'Take up the slack' : c < 2.3 ? 'Build the pull over two seconds' : c < 3.6 ? 'Hold the tension' : 'Relax' }) },
  arms2: ({ V, sp, S, U, F }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, th = (90 - 3 * sp.eff) * D2R, E = S[s].clone().add(V(m * 0.03, -U, 0.04)); out[s] = { T: E.clone().add(V(-m * 0.01, -F * Math.cos(th), F * Math.sin(th))), pole: V(m * 0.2, -1, -0.35), pal: V(0, Math.sin(th), Math.cos(th)), curl: 1.2 }; } return out; },
  equip: ({ V, A2, J }) => { const fz = J.ankle_l[2] + 0.06, bx = [BOX(V(0.1, 0.008, fz), [0.5, 0.014, 0.22], 0, TOWEL)]; for (const s of ['l', 'r']) { const w = A2[s].T, x = w.x * 0.95, y0 = 0.014, dy = w.y - y0, dz = w.z - fz, len = Math.hypot(dy, dz); bx.push(BOX(V(x, y0 + dy / 2, fz + dz / 2), [0.06, len, 0.012], Math.atan2(dz, dy), TOWEL)); } return { boxes: bx }; },
  blurb: 'Stand with one foot on the middle of a towel and hold both ends, elbows at 90 degrees. Pull up as hard as you can while your foot holds it down. Build the effort over two seconds, hold, relax.' });
/* towel wring: hands in front like holding a steering wheel, twist the ends in opposite directions and back */
VARIANTS.towel_wring = mk({ name: 'Towel Wring', label: 'Twist the towel', script: { T: 3.2, intro: 'Hold the towel in both hands in front of you', f: (c) => { const ps = Math.sin(2 * Math.PI * c / 3.2) * 62 * D2R; return { psi: ps, label: ps > 0.15 ? 'Twist one way' : ps < -0.15 ? 'Twist the other way' : 'Switch direction' }; } },
  arms2: ({ V, sp, S, U, F }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, y = S[s].y - 0.2; out[s] = { T: V(m * 0.13, y, 0.36), pole: V(m * 0.6, -1, -0.3), pal: V(0, -1, 0).applyAxisAngle(V(1, 0, 0), -m * sp.psi), curl: 1.3 }; } return out; },
  equip: ({ V, sp, A2 }) => { const y = A2.l.T.y, z = A2.l.T.z + 0.02; return { boxes: [BOX(V(0.07, y, z), [0.15, 0.026, 0.08], sp.psi, TOWEL), BOX(V(-0.07, y, z), [0.15, 0.026, 0.08], -sp.psi, TOWEL)] }; },
  blurb: 'Hold a towel in both hands in front of you, like a steering wheel. Twist your hands in opposite directions as if wringing out water, then twist back the other way. Keep squeezing the towel the whole time.' });
/* towel lat pull: towel stretched overhead, pull the ends apart while bringing it down to the chest */
VARIANTS.towel_lat_pull = mk({ name: 'Towel Lat Pull', label: 'Pull the towel apart and down', script: { T: 4.4, intro: 'Towel stretched overhead, hands wide', f: (c) => { const k = c < 0.4 ? 0 : c < 2 ? sm((c - 0.4) / 1.6) : c < 2.5 ? 1 : c < 4.1 ? 1 - sm((c - 2.5) / 1.6) : 0; return { k, label: k < 0.05 ? 'Overhead, hands wide' : c < 2.3 ? 'Pull apart and down to the chest' : c < 3 ? 'Squeeze the shoulder blades' : 'Return overhead, still pulling apart' }; } },
  arms2: ({ V, sp, S }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, k = sp.k; out[s] = { T: V(m * (0.5 - 0.22 * k), S[s].y + 0.45 - 0.57 * k, 0.04 + 0.18 * k), pole: V(m * 0.9, -0.2 - 0.6 * k, -0.2), pal: V(0, -0.5 * k, 1).normalize(), curl: 1.2 }; } return out; },
  equip: ({ V, A2 }) => { const w = A2.l.T; return { boxes: [BOX(V(0, w.y, w.z), [Math.abs(w.x) * 2, 0.012, 0.1], 0, TOWEL)] }; },
  blurb: 'Hold a towel stretched overhead, as wide as you can. Pull the ends apart while bringing it down in front of your chest, keeping the tension on all the way. Return overhead and repeat, like a lat pulldown.' });
/* doorframe row: both hands on the frame, lean back with straight arms, pull the chest to the frame */
VARIANTS.doorframe_row = (() => {
  const mkRow = () => { const o = {}; return o; };
  return mk({ name: 'Doorframe Row', label: 'Pull your chest to the frame', camera: { view: 'side', halfHeight: 1.0, halfLength: 1.1, target: [0, 1.0, -0.1] }, row: true, script: { T: 4.4, intro: 'Hold both sides of the frame, lean back with straight arms', f: (c) => { const k = c < 0.4 ? 0 : c < 1.8 ? sm((c - 0.4) / 1.4) : c < 2.4 ? 1 : c < 4 ? 1 - sm((c - 2.4) / 1.6) : 0; return { k, label: k < 0.05 ? 'Lean back, arms straight' : c < 2.4 ? 'Pull your chest toward the frame' : c < 3 ? 'Squeeze the shoulder blades' : 'Lean back with control' }; } },
    blurb: 'Hold both sides of a solid door frame with your feet near the door and lean back with straight arms. Pull your chest toward the frame, squeeze your shoulder blades, then lean back and repeat. Make sure the frame is sturdy.' });
})();

export const CFG = Object.assign({}, SQUAT, { id: 'armwork' });
export function makeExercise(THREE, rig, skin, opts = {}) {
  opts = Object.assign({}, opts);
  if (opts.row) { /* the lean angles follow from the hands being fixed on the frame: straight arms leaning back, then elbows bent with the chest near the frame */
    const V = (x, y, z) => new THREE.Vector3(x, y, z), J = rig.J, len = (a, b) => V(...J[a]).distanceTo(V(...J[b])), ARM = len('shoulder_l', 'elbow_l') + len('elbow_l', 'wrist_l');
    const sh0 = V(...J.shoulder_l), A = V(0, J.ankle_l[1], J.ankle_l[2]), hy = sh0.y - 0.3, hz = 0.0, W = V(0.28, hy, hz);
    const dist = (t) => { const p = sh0.clone().sub(A).applyAxisAngle(V(1, 0, 0), t).add(A); p.x = sh0.x; return p.distanceTo(W); };
    const find = (target) => { let lo = -60 * D2R, hi = 0; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (dist(mid) > target) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const tBack = find(ARM * 0.975), tPull = find(ARM * 0.5);
    const sc = opts.script, f0 = sc.f; opts.script = Object.assign({}, sc, { f: (c, r, i, t) => { const p = f0(c, r, i, t); p.tilt = tBack + (tPull - tBack) * p.k; return p; } });
    opts.arms2 = ({ V: V2, S }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1; out[s] = { T: V2(m * 0.3, hy, hz), pole: V2(m * 0.8, -0.2, -0.5), pal: V2(-m, 0, 0), curl: 1.25 }; } return out; };
    opts.equip = ({ V: V2 }) => ({ boxes: [Object.assign(BOX(V2(0.37, 1.05, hz + 0.08), [0.07, 2.1, 0.07]), { near: true }), Object.assign(BOX(V2(-0.37, 1.05, hz + 0.08), [0.07, 2.1, 0.07]), { near: true }), BOX(V2(0, 2.1, hz + 0.08), [0.81, 0.07, 0.07])] });
  }
  return makeSquat(THREE, rig, skin, opts);
}
