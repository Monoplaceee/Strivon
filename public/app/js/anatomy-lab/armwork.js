/* Arm exercises done standing, with grips and simple props (towel, door frame). Built on the standing engine in squat.js:
   each variant supplies a timeline (script), where the wrists go (arms2) and the props (equip). Everything is drawn from the same arm solver, so hands always meet the prop. */
import { SQUAT, makeSquat, packHeld } from './squat.js?v=35';
const D2R = Math.PI / 180, sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const WOOD = 0xa07a4f, TOWEL = 0x5b8fc9;
const BOX = (c, s, rotX = 0, color = WOOD) => ({ c: [c.x, c.y, c.z], s, rotX, color, fade: false });
/* a curl angle over a 4-second set: start, curl up against resistance, squeeze, lower slowly */
const curlK = (c) => (c < 0.4 ? 0 : c < 1.7 ? sm((c - 0.4) / 1.3) : c < 2.3 ? 1 : c < 3.9 ? 1 - sm((c - 2.3) / 1.6) : 0);
const SIDE = (c) => (c < 4 ? 'r' : 'l');
const cam = (o) => Object.assign({}, SQUAT.camera, { view: 'front', halfHeight: 0.8, halfLength: 0.9, target: [0, 1.05, 0] }, o || {});
const mk = (o) => Object.assign({}, o, { cfg: { phases: [{ id: 'set', label: o.label || o.name, dur: o.script.T }], cycle: o.script.T, name: o.name, blurb: o.blurb, camera: cam(Object.assign(o.gripEquip && !(o.camera && o.camera.view) ? { view: 'threeq' } : {}, o.camera)) } });

/* two arms: the arm doing the work, and the other hand pressing on the wrist (self-resisted exercises) */
const PATH = { curl: [[0.06, -0.5, 0.3], [0.06, -0.17, 0.27]], tri: [[0.06, -0.3, 0.34], [0.09, -0.44, 0.24]] };
const resisted = (kind) => (c) => {
  const { V, sp, S } = c, a = sp.side, o = a === 'r' ? 'l' : 'r', m = a === 'l' ? 1 : -1, mo = -m, [p0, p1] = PATH[kind === 'tri' ? 'tri' : 'curl'], k = sp.k;
  const Wa = S[a].clone().add(V(-m * (p0[0] + (p1[0] - p0[0]) * k) + m * 0.19 * 0, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k)); Wa.x = S[a].x - m * (0.19 - 0.0) * 0 + (-m) * 0 + (m > 0 ? 1 : -1) * 0 + (S[a].x * 0) + 0; /* placeholder, set below */
  Wa.x = S[a].x - m * 0.19 + m * 0.0; Wa.x = m * 0.07 * 0 + (S[a].x > 0 ? 0.07 : -0.07) * 0 + (m * -0.0);
  Wa.x = m * 0.07; /* in front of the belly, the elbow stays out at the side so the arms never fold across the chest */
  const pal = kind === 'hammer' || kind === 'tri' ? V(-m, 0, 0.05) : V(0, 0.3 + 0.7 * k, 1 - 0.7 * k).normalize();
  const Wo = Wa.clone().add(V(0, 0.075, 0));
  return { [a]: { T: Wa, pole: V(m * 0.6, -1, -0.1), pal, curl: 1.85 }, [o]: { T: Wo, pole: V(mo * 0.8, -0.5, -0.15), pal: V(0, -1, 0.1), curl: 0.55 } };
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
  arms2: ({ V, sp, S, U, F }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, y = S[s].y - 0.2; out[s] = { T: V(m * 0.13, y, 0.36), pole: V(m * 0.6, -1, -0.3), pal: V(0, -1, 0).applyAxisAngle(V(1, 0, 0), -m * sp.psi), curl: 1.8 }; } return out; },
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

/* Dumbbell exercises: both arms, a real dumbbell in each hand (handle and two plates), every position comes from the arm solver so the hands always hold the weight. */
const GREY = 0x8d9097;
const CAM_HIGH = { halfHeight: 1.22, target: [0, 1.02, 0] }; /* overhead lifts need room above the head */
/* The dumbbell is placed from the posed hand, not from a wrist target: the bar sits in the curled fingers (solved from the real finger bones) and lies across the hand, so every grip is consistent from every angle. */
const GRIP = { u: -0.006, v: 0.03, r: 0.016, th: [0.55, 0.7, 0.45] };
const dumbbellGrip = ({ V, bones, rig, J, Q }) => {
  const boxes = [];
  for (const s of ['l', 'r']) {
    const hb = bones['hand_' + s], cRest = V(...J['mi0_' + s]).addScaledVector(rig.fRest, GRIP.u).addScaledVector(rig.nRest, GRIP.v);
    const P = rig.solveGrip(s, cRest, GRIP.r); P.th = GRIP.th; rig.fingers(s, P);
    hb.updateWorldMatrix(true, false);
    const c = hb.localToWorld(cRest.clone().sub(V(...J['wrist_' + s]))), q = hb.getWorldQuaternion(new Q()), ax = V(1, 0, 0).applyQuaternion(q), qa = [q.x, q.y, q.z, q.w];
    const at = (k) => c.clone().addScaledVector(ax, k);
    boxes.push({ c: [c.x, c.y, c.z], s: [0.14, 0.03, 0.03], q: qa, color: 0xc2c6cd, shape: 'cyl', fade: false });
    for (const k of [-0.075, 0.075]) { const p = at(k); boxes.push({ c: [p.x, p.y, p.z], s: [0.05, 0.115, 0.115], q: qa, color: 0x3b3e45, shape: 'hex', fade: false }); }
    for (const k of [-0.047, 0.047]) { const p = at(k); boxes.push({ c: [p.x, p.y, p.z], s: [0.012, 0.042, 0.042], q: qa, color: 0xc2c6cd, shape: 'cyl', fade: false }); }
  }
  return { boxes };
};
/* one smooth rep: ready, lift against the weight, squeeze, lower slowly */
const repK = (c) => (c < 0.5 ? 0 : c < 1.8 ? sm((c - 0.5) / 1.3) : c < 2.4 ? 1 : c < 4.1 ? 1 - sm((c - 2.4) / 1.7) : 0);
const dbScript = (T, labs, intro) => ({ T, intro, f: (c) => { const k = repK(c % T); const p = c % T; return { k, label: p < 0.5 ? labs[0] : p < 1.8 ? labs[1] : p < 2.4 ? labs[2] : labs[3] }; } });
const lerp = (a, b, k) => a + (b - a) * k;
const elbowArm = (V, S, U, F, m, th, pole, pal, curl, hand) => { const E = S.clone().add(V(m * 0.03, -U, 0.03)), T = E.clone().add(V(-m * 0.02, -F * Math.cos(th), F * Math.sin(th))); return { T, pole, pal, curl, dir: V(0, -Math.cos(th), Math.sin(th)), hand }; };
const mkDb = (name, label, axis, T, labs, intro, blurb, armsFn, camOpt) => {
  const v = mk({ name, label, script: dbScript(T, labs, intro), blurb, camera: camOpt,
    arms2: (c) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, a = armsFn(c, s, m); out[s] = { T: a.T, pole: a.pole, pal: a.pal, curl: a.curl, hdir: a.hdir };  } return out; },
    gripEquip: dumbbellGrip });
  return v;
};
/* curl: elbows stay at the sides, palms turn up as the weights come to the shoulders */
VARIANTS.db_curl = mkDb('Dumbbell Curl', 'Curl the dumbbells up', 'x', 5, ['Arms by your sides, palms forward', 'Curl up without swinging', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, a dumbbell in each hand, palms facing forward',
  'Stand tall with a dumbbell in each hand, palms forward and elbows tucked at your sides. Curl the weights up toward your shoulders without swinging, squeeze at the top, then lower slowly all the way down.',
  ({ V, sp, S, U, F }, s, m) => { const th = lerp(6, 142, sp.k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(0, Math.sin(th), Math.cos(th)), 1.8); });
VARIANTS.hammer_curl = mkDb('Hammer Curl', 'Curl with your thumbs up', 'z', 5, ['Arms by your sides, palms facing in', 'Curl up, thumbs to the ceiling', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, dumbbells at your sides, palms facing your legs',
  'Hold the dumbbells with your palms facing each other, like hammers. Keep your elbows at your sides and curl the weights up with your thumbs on top, squeeze, then lower slowly.',
  ({ V, sp, S, U, F }, s, m) => { const th = lerp(6, 142, sp.k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(-m, 0, 0.05), 1.8); });
/* shoulder press: from shoulder height with elbows out, press straight up, lower back to the shoulders */
VARIANTS.db_shoulder_press = mkDb('Dumbbell Shoulder Press', 'Press the dumbbells overhead', 'x', 5, ['Dumbbells at shoulder height, palms forward', 'Press straight up', 'Lock out overhead', 'Lower under control'], 'Dumbbells at your shoulders, palms facing forward',
  'Start with the dumbbells at shoulder height, palms facing forward and elbows slightly in front of you. Press straight up until your arms are almost straight, keep your ribs down, then lower the weights back to your shoulders.',
  ({ V, sp, S, U, F }, s, m) => { const k = sp.k, L = U + F; const T = S[s].clone().add(V(m * lerp(0.2, 0.09, k), lerp(0.05, L * 0.97, k), lerp(0.07, 0.0, k))); return { T, pole: V(m * lerp(0.9, 0.25, k), lerp(-0.6, -0.9, k), lerp(-0.1, -0.45, k)), pal: V(0, 0, 1), curl: 1.8, dir: V(0, 1, 0) }; }, CAM_HIGH);
/* lateral raise: arms out to the sides up to shoulder height, a soft bend in the elbows */
VARIANTS.db_lateral_raise = mkDb('Dumbbell Lateral Raise', 'Raise your arms out to the sides', 'z', 5, ['Dumbbells at your sides', 'Raise out to the sides', 'Hold at shoulder height', 'Lower slowly'], 'Stand tall, dumbbells at your sides',
  'Stand tall with a dumbbell in each hand and a soft bend in your elbows. Raise your arms out to the sides until they are level with your shoulders, as if pouring water from a jug, then lower slowly.',
  ({ V, sp, S, U, F }, s, m) => { const a = lerp(4, 86, sp.k) * D2R, L = (U + F) * 0.93; const T = S[s].clone().add(V(m * (0.06 + L * Math.sin(a)), -L * Math.cos(a), 0.04)); return { T, pole: V(m * 0.3, -1, -0.5), pal: V(-m * (1 - sp.k * 0.8), -sp.k, 0).normalize(), curl: 1.8, dir: V(m * Math.sin(a), -Math.cos(a), 0) }; });
VARIANTS.db_front_raise = mkDb('Dumbbell Front Raise', 'Raise the dumbbells to the front', 'x', 5, ['Dumbbells in front of your thighs', 'Raise to shoulder height', 'Hold at the top', 'Lower slowly'], 'Stand tall, dumbbells in front of your thighs',
  'Hold the dumbbells in front of your thighs. With a soft bend in your elbows raise both arms straight in front of you to shoulder height, hold for a moment, then lower slowly without leaning back.',
  ({ V, sp, S, U, F }, s, m) => { const a = lerp(4, 86, sp.k) * D2R, L = (U + F) * 0.93; const T = S[s].clone().add(V(m * 0.05, -L * Math.cos(a), 0.05 + L * Math.sin(a))); return { T, pole: V(m * 0.2, -1, -0.2), pal: V(0, -sp.k, -1 + sp.k * 0.9).normalize(), curl: 1.8, dir: V(0, -Math.cos(a), Math.sin(a)) }; });
/* upright row: weights slide up the body to chest height, elbows out and above the wrists */
VARIANTS.db_upright_row = mkDb('Dumbbell Upright Row', 'Pull the dumbbells up to your chest', 'x', 5, ['Dumbbells in front of your thighs', 'Pull up, elbows lead', 'Pause at chest height', 'Lower slowly'], 'Stand tall, dumbbells in front of your thighs, palms facing you',
  'Hold the dumbbells in front of your thighs, palms facing you. Pull them up close to your body to chest height, leading with your elbows and keeping them above your wrists. Pause, then lower slowly.',
  ({ V, sp, S, U, F }, s, m) => { const k = sp.k, L = U + F; const T = S[s].clone().add(V(m * lerp(0.1, 0.08, k), -L * lerp(0.95, 0.38, k), lerp(0.1, 0.13, k))); return { T, pole: V(m * lerp(0.2, 1, k), lerp(-1, -0.15, k), -0.25), pal: V(0, 0, -1), curl: 1.8, hdir: V(0, -1, 0.12) }; });

/* Arnold press: dumbbells start in front of the chest with the palms facing you, then rotate outward to palms forward as they press overhead */
VARIANTS.db_arnold_press = mkDb('Arnold Press', 'Rotate and press overhead', 'x', 5, ['Dumbbells at your chest, palms facing you', 'Rotate your palms out and press up', 'Lock out overhead, palms forward', 'Lower and rotate back'], 'Dumbbells in front of your chest, palms facing you',
  'Start with the dumbbells in front of your chest and your palms facing you. As you press up, rotate your palms outward so they face forward at the top. Reverse the movement on the way down.',
  ({ V, sp, S, U, F }, s, m) => { const k = sp.k, L = U + F, ph = Math.PI * k; const T = S[s].clone().add(V(m * lerp(0.1, 0.09, k), lerp(-0.1, L * 0.97, k), lerp(0.2, 0.0, k))); return { T, pole: V(m * (0.2 + 0.8 * Math.sin(ph)), -0.8, -0.3), pal: V(m * Math.sin(ph), 0, -Math.cos(ph)), curl: 1.8, dir: V(0, 1, 0) }; }, CAM_HIGH);
/* alternating curl: one arm curls while the other waits at the side, then they swap */
const altScript = (T, labs, intro) => ({ T, intro, f: (c) => { const h = T / 2, q = c % T, side = q < h ? 'l' : 'r', p = q % h, k = repK(p * (5 / h)); return { side, k, label: p < 0.5 ? labs[0] : p < 1.8 ? labs[1] : p < 2.4 ? labs[2] : labs[3] }; } });
{
  const v = mk({ name: 'Alternating Dumbbell Curl', label: 'Curl one arm at a time', script: altScript(10, ['Arms by your sides, palms forward', 'Curl one arm up without swinging', 'Squeeze at the top', 'Lower slowly, then switch'], 'Stand tall, a dumbbell in each hand, palms facing forward'),
    blurb: 'Stand tall with a dumbbell in each hand, palms forward and elbows tucked at your sides. Curl one dumbbell up toward the shoulder, squeeze, lower it slowly, then curl the other arm.',
    arms2: ({ V, sp, S, U, F }) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, k = sp.side === s ? sp.k : 0, th = lerp(6, 142, k) * D2R, a = elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(0, Math.sin(th), Math.cos(th)), 1.8); out[s] = { T: a.T, pole: a.pole, pal: a.pal, curl: a.curl };  } return out; },
    gripEquip: dumbbellGrip });
  VARIANTS.db_alternating_curl = v;
}
/* reverse curl: overhand grip, the backs of the hands face forward */
VARIANTS.db_reverse_curl = mkDb('Dumbbell Reverse Curl', 'Curl with an overhand grip', 'x', 5, ['Arms by your sides, palms facing back', 'Curl up, knuckles forward', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, dumbbells in an overhand grip, palms facing back',
  'Hold the dumbbells with an overhand grip, palms facing your thighs. Keep your elbows at your sides and curl the weights up, squeeze at the top, then lower slowly. This trains the forearms and the muscle beside the biceps.',
  ({ V, sp, S, U, F }, s, m) => { const th = lerp(6, 138, sp.k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(0, -Math.sin(th), -Math.cos(th)), 1.8); });
/* Y raise: arms rise diagonally in front and out to the sides until they form a Y overhead */
VARIANTS.db_y_raise = mkDb('Dumbbell Y Raise', 'Raise your arms into a Y', 'z', 5, ['Dumbbells in front of your thighs', 'Raise up and out in a Y', 'Hold overhead', 'Lower slowly'], 'Stand tall, dumbbells in front of your thighs',
  'Hold the dumbbells in front of your thighs with your thumbs up. Keep a soft bend in your elbows and raise your arms diagonally up and out until your body forms a Y. Hold for a moment, then lower slowly.',
  ({ V, sp, S, U, F }, s, m) => { const a = lerp(8, 150, sp.k) * D2R, L = (U + F) * 0.93, d = V(m * Math.sin(a), -Math.cos(a), 0.45 * Math.sin(a)).normalize(); const T = S[s].clone().add(d.clone().multiplyScalar(L)); return { T, pole: V(m * lerp(0.3, 0.2, sp.k), lerp(-1, -0.2, sp.k), -0.8), pal: V(-m, 0, 0), curl: 1.8, dir: d }; }, CAM_HIGH);

/* ---- more dumbbell exercises ---- */
const armPress = ({ V, S, U, F }, s, m, k, pal) => { const L = U + F, T = S[s].clone().add(V(m * lerp(0.2, 0.09, k), lerp(0.05, L * 0.97, k), lerp(0.07, 0.0, k))); return { T, pole: V(m * lerp(0.9, 0.25, k), lerp(-0.6, -0.9, k), lerp(-0.1, -0.45, k)), pal, curl: 1.8 }; };
const armFront = ({ V, S, U, F }, s, m, k) => { const a = lerp(4, 86, k) * D2R, L = (U + F) * 0.93, T = S[s].clone().add(V(m * 0.05, -L * Math.cos(a), 0.05 + L * Math.sin(a))); return { T, pole: V(m * 0.2, -1, -0.2), pal: V(0, -k, -1 + k * 0.9).normalize(), curl: 1.8 }; };
const armHammer = ({ V, S, U, F }, s, m, k) => { const th = lerp(6, 142, k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(-m, 0, 0.05), 1.8); };
/* one arm works while the other waits in the start position, then they swap */
const mkAlt = (name, label, labs, intro, blurb, armFn, camOpt) => mk({ name, label, script: altScript(10, labs, intro), blurb, camera: camOpt,
  arms2: (c) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, a = armFn(c, s, m, c.sp.side === s ? c.sp.k : 0); out[s] = { T: a.T, pole: a.pole, pal: a.pal, curl: a.curl, hdir: a.hdir }; } return out; },
  gripEquip: dumbbellGrip });
VARIANTS.db_alternating_hammer_curl = mkAlt('Alternating Hammer Curl', 'Curl one arm at a time, thumbs up', ['Arms by your sides, palms facing in', 'Curl one arm up, thumb to the ceiling', 'Squeeze at the top', 'Lower slowly, then switch'], 'Stand tall, dumbbells at your sides, palms facing your legs',
  'Hold the dumbbells with your palms facing your legs. Curl one dumbbell up with your thumb on top, squeeze, lower slowly, then curl the other arm. Keep your elbows at your sides.', armHammer);
VARIANTS.db_alternating_front_raise = mkAlt('Alternating Front Raise', 'Raise one arm at a time to the front', ['Dumbbells in front of your thighs', 'Raise one arm to shoulder height', 'Hold at the top', 'Lower slowly, then switch'], 'Stand tall, dumbbells in front of your thighs',
  'Hold the dumbbells in front of your thighs. Raise one arm straight in front of you to shoulder height, hold, lower slowly, then raise the other arm. Stay tall and do not lean back.', armFront);
VARIANTS.db_alternating_shoulder_press = mkAlt('Alternating Shoulder Press', 'Press one arm at a time', ['Dumbbells at shoulder height, palms forward', 'Press one dumbbell overhead', 'Lock out overhead', 'Lower to your shoulder, then switch'], 'Dumbbells at your shoulders, palms facing forward',
  'Start with both dumbbells at your shoulders, palms forward. Press one dumbbell straight up, lower it back to your shoulder, then press the other. Keep your ribs down and your core tight.', (c, s, m, k) => Object.assign(armPress(c, s, m, k, c.V(0, 0, 1)), { }), CAM_HIGH);
VARIANTS.db_alternating_press = mkAlt('Alternating Shoulder Press', 'Press one arm at a time', ['Dumbbells at shoulder height, palms forward', 'Press one dumbbell overhead', 'Lock out overhead', 'Lower to your shoulder, then switch'], 'Dumbbells at your shoulders, palms facing forward',
  'Start with both dumbbells at your shoulders, palms forward. Press one dumbbell straight up, lower it back to your shoulder, then press the other. Keep your ribs down and your core tight.', (c, s, m, k) => Object.assign(armPress(c, s, m, k, c.V(0, 0, 1)), { }), CAM_HIGH);
/* neutral-grip press: palms face each other all the way up */
VARIANTS.db_neutral_press = mkDb('Neutral-Grip Dumbbell Press', 'Press with your palms facing in', 'z', 5, ['Dumbbells at shoulder height, palms facing in', 'Press straight up', 'Lock out overhead', 'Lower under control'], 'Dumbbells at your shoulders, palms facing each other',
  'Hold the dumbbells at shoulder height with your palms facing each other and your elbows slightly forward. Press straight up, keep your ribs down, then lower the weights back to your shoulders. This grip is easier on the shoulders.',
  (c, s, m) => armPress(c, s, m, c.sp.k, c.V(-m, 0, 0.05)), CAM_HIGH);
/* Zottman curl: curl up palms forward, turn the hands over at the top, lower with an overhand grip, turn back at the bottom */
VARIANTS.db_zottman_curl = mk({ name: 'Zottman Curl', label: 'Curl up, turn over, lower', camera: undefined,
  script: { T: 6, intro: 'Stand tall, dumbbells at your sides, palms facing forward', f: (c) => { const p = c % 6, k = repK(p), rot = p < 2.0 ? 0 : p < 2.6 ? sm((p - 2.0) / 0.6) : p < 4.1 ? 1 : p < 4.9 ? 1 - sm((p - 4.1) / 0.8) : 0; return { k, rot, label: p < 0.5 ? 'Arms by your sides, palms forward' : p < 1.8 ? 'Curl up, palms forward' : p < 2.6 ? 'Turn your palms down at the top' : p < 4.1 ? 'Lower slowly with an overhand grip' : 'Turn your palms forward again' }; } },
  blurb: 'Curl the dumbbells up with your palms forward. At the top, turn your hands over so your palms face down, then lower the weights slowly with an overhand grip. Turn your palms forward again at the bottom. It trains the biceps and the forearms.',
  arms2: (c) => { const { V, sp, S, U, F } = c, out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, th = lerp(6, 142, sp.k) * D2R, phi = Math.PI * (sp.rot || 0), up = V(0, Math.sin(th), Math.cos(th)), side = V(m, 0, 0); const a = elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), up.multiplyScalar(Math.cos(phi)).add(side.multiplyScalar(Math.sin(phi))), 1.8); out[s] = { T: a.T, pole: a.pole, pal: a.pal, curl: a.curl }; } return out; },
  gripEquip: dumbbellGrip });

/* ---- batch 3 ---- */
const armLateral = ({ V, S, U, F }, s, m, k) => { const a = lerp(4, 86, k) * D2R, L = (U + F) * 0.93, T = S[s].clone().add(V(m * (0.06 + L * Math.sin(a)), -L * Math.cos(a), 0.04)); return { T, pole: V(m * 0.3, -1, -0.5), pal: V(-m * (1 - k * 0.8), -k, 0).normalize(), curl: 1.8, dir: V(m * Math.sin(a), -Math.cos(a), 0) }; };
const armReverse = ({ V, S, U, F }, s, m, k) => { const th = lerp(6, 138, k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(0, -Math.sin(th), -Math.cos(th)), 1.8); };
VARIANTS.db_alternating_lateral_raise = mkAlt('Alternating Lateral Raise', 'Raise one arm at a time to the side', ['Dumbbells at your sides', 'Raise one arm out to the side', 'Hold at shoulder height', 'Lower slowly, then switch'], 'Stand tall, dumbbells at your sides',
  'Stand tall with a dumbbell in each hand and a soft bend in your elbows. Raise one arm out to the side until it is level with your shoulder, lower slowly, then raise the other. Do not swing your body.', armLateral);
VARIANTS.db_alternating_reverse_curl = mkAlt('Alternating Reverse Curl', 'Curl one arm at a time, overhand grip', ['Arms by your sides, palms facing back', 'Curl one arm up, knuckles forward', 'Squeeze at the top', 'Lower slowly, then switch'], 'Stand tall, dumbbells in an overhand grip',
  'Hold the dumbbells with an overhand grip. Keep your elbows at your sides, curl one dumbbell up, squeeze, lower slowly, then curl the other arm. It trains the forearms.', armReverse);
VARIANTS.db_cross_body_hammer_curl = mkAlt('Cross-Body Hammer Curl', 'Curl across your body', ['Arms by your sides, palms facing in', 'Curl the dumbbell across your chest', 'Squeeze at the top', 'Lower slowly, then switch'], 'Stand tall, dumbbells at your sides, palms facing in',
  'Hold the dumbbells with your palms facing your legs. Curl one dumbbell up and across your body toward the opposite shoulder, squeeze, lower slowly, then switch arms. Keep your upper arm still.',
  ({ V, S, U, F }, s, m, k) => { const th = lerp(6, 138, k) * D2R, E = S[s].clone().add(V(m * 0.03, -U, 0.03)), x = -m * 0.11 * k, T = E.clone().add(V(-m * 0.02 + x, -F * Math.cos(th), F * Math.sin(th))); return { T, pole: V(m * 0.3, -1, -0.35), pal: V(-m, 0, 0.05), curl: 1.8, hdir: V(x * 2, -Math.cos(th), Math.sin(th)) }; });
VARIANTS.db_alternating_neutral_press = mkAlt('Alternating Neutral-Grip Press', 'Press one arm at a time, palms in', ['Dumbbells at shoulder height, palms facing in', 'Press one dumbbell overhead', 'Lock out overhead', 'Lower to your shoulder, then switch'], 'Dumbbells at your shoulders, palms facing each other',
  'Hold the dumbbells at your shoulders with your palms facing each other. Press one dumbbell straight up, lower it back, then press the other. Keep your ribs down and your core tight.',
  (c, s, m, k) => armPress(c, s, m, k, c.V(-m, 0, 0.05)), CAM_HIGH);

/* ---- barbell: one straight bar through both hands ---- */
const barbellGrip = ({ V, bones, rig, J, Q }) => {
  const C = {};
  for (const s of ['l', 'r']) {
    const hb = bones['hand_' + s], cRest = V(...J['mi0_' + s]).addScaledVector(rig.fRest, GRIP.u).addScaledVector(rig.nRest, GRIP.v);
    const P = rig.solveGrip(s, cRest, GRIP.r); P.th = GRIP.th; rig.fingers(s, P);
    hb.updateWorldMatrix(true, false);
    C[s] = hb.localToWorld(cRest.clone().sub(V(...J['wrist_' + s])));
  }
  const mid = C.l.clone().add(C.r).multiplyScalar(0.5), ax = C.l.clone().sub(C.r).normalize(), q = new Q().setFromUnitVectors(V(1, 0, 0), ax), qa = [q.x, q.y, q.z, q.w];
  const boxes = [{ c: [mid.x, mid.y, mid.z], s: [1.5, 0.026, 0.026], q: qa, color: 0xc2c6cd, shape: 'cyl', fade: false }];
  for (const k of [-0.5, 0.5]) { const p = mid.clone().addScaledVector(ax, k); boxes.push({ c: [p.x, p.y, p.z], s: [0.3, 0.05, 0.05], q: qa, color: 0xaeb2b9, shape: 'cyl', fade: false }); }
  for (const k of [-0.62, -0.57, 0.57, 0.62]) { const p = mid.clone().addScaledVector(ax, k); boxes.push({ c: [p.x, p.y, p.z], s: [0.036, 0.36, 0.36], q: qa, color: 0x3b3e45, shape: 'cyl', fade: false }); }
  return { boxes };
};
const mkBb = (name, label, labs, intro, blurb, armFn, camOpt) => mk({ name, label, script: dbScript(5, labs, intro), blurb, camera: camOpt,
  arms2: (c) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, a = armFn(c, s, m, c.sp.k); out[s] = { T: a.T, pole: a.pole, pal: a.pal, curl: a.curl, hdir: a.hdir }; } return out; },
  gripEquip: barbellGrip });
VARIANTS.barbell_curl = mkBb('Barbell Curl', 'Curl the bar up', ['Bar at your thighs, palms forward', 'Curl up without swinging', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, bar in an underhand grip at your thighs',
  'Hold the bar with an underhand grip, hands shoulder-width apart. Keep your elbows at your sides and curl the bar up toward your chest, squeeze, then lower it slowly all the way down.',
  ({ V, S, U, F }, s, m, k) => { const th = lerp(6, 142, k) * D2R; return elbowArm(V, S[s], U, F, m, th, V(m * 0.15, -1, -0.35), V(0, Math.sin(th), Math.cos(th)), 1.8); });
VARIANTS.barbell_reverse_curl = mkBb('Barbell Reverse Curl', 'Curl the bar with an overhand grip', ['Bar at your thighs, palms facing back', 'Curl up, knuckles forward', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, bar in an overhand grip at your thighs',
  'Hold the bar with an overhand grip, hands shoulder-width apart. Keep your elbows pinned to your sides and curl the bar up, squeeze, then lower slowly. This builds the forearms.', armReverse);
VARIANTS.barbell_front_raise = mkBb('Barbell Front Raise', 'Raise the bar to the front', ['Bar in front of your thighs', 'Raise to shoulder height', 'Hold at the top', 'Lower slowly'], 'Stand tall, bar in front of your thighs',
  'Hold the bar in front of your thighs with an overhand grip. Raise it with straight arms to shoulder height, hold for a moment, then lower slowly without leaning back.', armFront);
VARIANTS.barbell_overhead_press = mkBb('Barbell Overhead Press', 'Press the bar overhead', ['Bar at your collarbone, palms forward', 'Press straight up', 'Lock out overhead', 'Lower to your collarbone'], 'Bar resting at your collarbone, hands just outside your shoulders',
  'Hold the bar at your collarbone with your hands just outside your shoulders. Squeeze your glutes, press the bar straight up until your arms lock out over your head, then lower it back under control.',
  ({ V, S, U, F }, s, m, k) => { const L = U + F, T = S[s].clone().add(V(m * 0.12, lerp(0.05, L * 0.97, k), lerp(0.07, 0.0, k))); return { T, pole: V(m * lerp(0.9, 0.3, k), lerp(-0.6, -0.9, k), lerp(-0.1, -0.45, k)), pal: V(0, 0, 1), curl: 1.8, hdir: V(0, 1, 0) }; }, CAM_HIGH);
VARIANTS.barbell_upright_row = mkBb('Barbell Upright Row', 'Pull the bar up to your chest', ['Bar in front of your thighs', 'Pull up, elbows lead', 'Pause at chest height', 'Lower slowly'], 'Stand tall, bar in front of your thighs, hands about shoulder-width apart',
  'Hold the bar in front of your thighs with an overhand grip. Pull it up close to your body to chest height, leading with your elbows, pause, then lower it slowly.',
  ({ V, S, U, F }, s, m, k) => { const L = U + F, T = S[s].clone().add(V(m * lerp(0.1, 0.1, k), -L * lerp(0.95, 0.38, k), lerp(0.1, 0.13, k))); return { T, pole: V(m * lerp(0.2, 1, k), lerp(-1, -0.15, k), -0.25), pal: V(0, 0, -1), curl: 1.8, hdir: V(0, -1, 0.12) }; });

/* ---- backpack held in both hands (a loaded backpack as the weight) ---- */
const mkBp = (name, label, labs, intro, blurb, armFn, camOpt) => mk({ name, label, script: dbScript(5, labs, intro), blurb, camera: camOpt,
  arms2: (c) => { const out = {}; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, a = armFn(c, s, m, c.sp.k); a.T.x = m * 0.15; out[s] = { T: a.T, pole: a.pole, pal: c.V(-m, 0, 0.05), curl: 1.1, hdir: a.hdir }; } return out; },
  gripEquip: packHeld });
VARIANTS.backpack_curl = mkBp('Backpack Curl', 'Curl the backpack up', ['Backpack held at your thighs', 'Curl it up to your chest', 'Squeeze at the top', 'Lower slowly'], 'Stand tall, backpack held by its sides in front of your thighs',
  'Hold a loaded backpack by its sides in front of your thighs, palms facing each other. Keep your elbows at your sides, curl it up to your chest, squeeze, then lower it slowly.', armHammer);
VARIANTS.backpack_front_raise = mkBp('Backpack Front Raise', 'Raise the backpack to the front', ['Backpack in front of your thighs', 'Raise to shoulder height', 'Hold at the top', 'Lower slowly'], 'Stand tall, backpack in front of your thighs',
  'Hold a loaded backpack by its sides in front of your thighs. Raise it with straight arms to shoulder height, hold for a moment, then lower it slowly without leaning back.', armFront);
VARIANTS.backpack_overhead_press = mkBp('Backpack Overhead Press', 'Press the backpack overhead', ['Backpack at your chest', 'Press straight up', 'Lock out overhead', 'Lower to your chest'], 'Backpack held at your chest by its sides',
  'Hold a loaded backpack at your chest by its sides. Squeeze your glutes, press it straight up until your arms lock out overhead, then lower it back to your chest under control.',
  ({ V, S, U, F }, s, m, k) => { const L = U + F, T = S[s].clone().add(V(m * 0.12, lerp(-0.12, L * 0.97, k), lerp(0.2, 0.0, k))); return { T, pole: V(m * lerp(0.9, 0.3, k), lerp(-0.6, -0.9, k), lerp(-0.1, -0.45, k)), hdir: V(0, 1, 0.1) }; }, CAM_HIGH);
VARIANTS.backpack_chest_press = mkBp('Backpack Chest Press', 'Push the backpack straight out', ['Backpack held at your chest', 'Push it straight out in front', 'Arms straight, hold', 'Bring it back to your chest'], 'Backpack held at your chest by its sides',
  'Hold a loaded backpack at your chest by its sides. Push it straight out in front of you until your arms are straight, hold for a moment, then bring it back to your chest slowly.',
  ({ V, S, U, F }, s, m, k) => { const L = (U + F) * 0.97, T = S[s].clone().add(V(0, lerp(-0.2, -0.04, k), lerp(0.2, L, k))); return { T, pole: V(m * 1, -0.35, -0.2), hdir: V(0, 0, 1) }; });
VARIANTS.backpack_upright_row = mkBp('Backpack Upright Row', 'Pull the backpack up to your chest', ['Backpack in front of your thighs', 'Pull up, elbows lead', 'Pause at chest height', 'Lower slowly'], 'Stand tall, backpack in front of your thighs',
  'Hold a loaded backpack by its sides in front of your thighs. Pull it up close to your body to chest height, leading with your elbows, pause, then lower it slowly.',
  ({ V, S, U, F }, s, m, k) => { const L = U + F, T = S[s].clone().add(V(0, -L * lerp(0.95, 0.4, k), lerp(0.15, 0.22, k))); return { T, pole: V(m * lerp(0.2, 1, k), lerp(-1, -0.15, k), -0.25), hdir: V(0, -1, 0.3) }; });
VARIANTS.backpack_eye_raise = mkBp('Backpack Raise to Eye Level', 'Lift the backpack out and up', ['Backpack in front of your thighs', 'Lift it forward and up', 'Hold at eye level', 'Lower slowly'], 'Stand tall, backpack in front of your thighs',
  'Hold a loaded backpack by its sides. Lift it with soft elbows up in front of you to eye height, hold, then lower it slowly. Keep your ribs down and do not lean back.',
  ({ V, S, U, F }, s, m, k) => { const a = lerp(4, 112, k) * D2R, L = (U + F) * 0.93; return { T: S[s].clone().add(V(0, -L * Math.cos(a), 0.05 + L * Math.sin(a))), pole: V(m * 0.3, -1, -0.2), hdir: V(0, -Math.cos(a), Math.sin(a)) }; }, CAM_HIGH);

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

/* sideways raises read best from the front */
for (const id of ['db_lateral_raise', 'db_alternating_lateral_raise', 'db_y_raise']) if (VARIANTS[id]) VARIANTS[id].cfg.camera.view = 'front';
