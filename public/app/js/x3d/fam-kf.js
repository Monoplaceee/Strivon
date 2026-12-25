/* STRIVON 3D: keyframe family. An exercise is described by a few key poses (hip, torso angle, feet, hands);
   the figure is solved with the same IK as every other family, and joint-limit clamps are caught by the tests.
   Frame keys (all optional, inherited by spreading a base frame):
     hip [y,z]    hip centre         tor  torso angle in degrees from vertical (90 = head forward, -90 = head back)
     hd           head tilt (deg)     fl/fr  ankle targets [x,y,z] (left = +x)     tl/tr  toe offset [dx,dy,dz]
     hl/hr        wrist targets       pl/pr  elbow pole        kl/kr  knee pole        dl/dr  hand direction */
import { DIM, V, rad, lerp, UP, FWD, ik, spine, leg, arm, flatFoot } from './anims.js';

export function install(K) {
  const { FAM, rule, box, clamp } = K;
  const newPose = () => ({ segs: {}, joints: {}, clamped: false, equip: {} });
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => (a === undefined || b === undefined) ? (b === undefined ? a : b) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);
  const KEYS = ['hip', 'tor', 'hd', 'fl', 'fr', 'tl', 'tr', 'hl', 'hr', 'pl', 'pr', 'kl', 'kr', 'dl', 'dr'];

  FAM.kf = function (o) {
    return function (p) {
      const F = o.f, n = F.length, u = clamp(p, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(u)), t = smooth(u - i);
      const f = {};
      KEYS.forEach(function (k) { f[k] = mix(F[i][k], F[i + 1][k], t); });
      const pose = newPose(), a = rad(f.tor), dir = V(0, Math.cos(a), Math.sin(a)), fr = V(0, -Math.sin(a), Math.cos(a));
      const ah = rad(f.tor + (f.hd || 0)), hdir = V(0, Math.cos(ah), Math.sin(ah)), hfr = V(0, -Math.sin(ah), Math.cos(ah));
      const hipC = V(0, f.hip[0], f.hip[1]);
      const sp = spine(pose, hipC, dir, fr, hdir, hfr);
      [1, -1].forEach(function (s) {
        const hp = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf));
        const A = V(...(s > 0 ? f.fl : f.fr)), kp = (s > 0 ? f.kl : f.kr) || [s * 0.2, 0.4, 1];
        const r = ik(hp, A, DIM.thigh, DIM.shin, V(...kp)); pose.clamped = pose.clamped || r.clamped;
        const to = (s > 0 ? f.tl : f.tr), toe = to ? r.end.clone().add(V(...to)) : flatFoot(r.end, s, s * 0.15);
        leg(pose, s, hp, r.mid, r.end, toe, FWD, FWD, UP);
        const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
        const W = V(...(s > 0 ? f.hl : f.hr)), ep = (s > 0 ? f.pl : f.pr) || [s * 0.5, -0.3, -0.4];
        const q = ik(sh, W, DIM.uarm, DIM.farm, V(...ep)); pose.clamped = pose.clamped || q.clamped;
        const dd = (s > 0 ? f.dl : f.dr), hd = dd ? V(...dd).normalize() : q.end.clone().sub(q.mid).normalize();
        arm(pose, s, sh, q.mid, q.end, q.end.clone().add(hd.multiplyScalar(DIM.hand)), FWD, FWD, FWD);
      });
      pose.equip.boxes = (o.boxes || []).map(function (b) { return box(...b); });
      return pose;
    };
  };

  /* ---------- helpers to author frames ---------- */
  const L2 = (x, y, z) => ({ fl: [x, y, z], fr: [-x, y, z] });
  const H2 = (x, y, z) => ({ hl: [x, y, z], hr: [-x, y, z] });
  const P2 = (x, y, z) => ({ pl: [x, y, z], pr: [-x, y, z] });
  const KP2 = (x, y, z) => ({ kl: [x, y, z], kr: [-x, y, z] });
  const TT2 = (x, y, z) => ({ tl: [x, y, z], tr: [-x, y, z] });
  const F = (...parts) => Object.assign({}, ...parts);
  const cT = (start, move, hold, back) => ({ start: start, con: ['Move', move], top: ['Hold', hold], ecc: ['Return', back] });
  const hT = (start, move, hold) => ({ start: start, con: move, top: hold });
  const kf = (re, frames, tl, text, view, boxes) => rule(re, 'kf', { f: frames, boxes: boxes }, tl, text, view || 'side');

  /* ---------- lying on the back ---------- */
  const SUPINE = F({ hip: [0.12, 0], tor: -90, hd: 4 }, L2(0.1, 0.11, 0.83), TT2(0, 0.17, 0.05), H2(0.27, 0.06, -0.02), P2(0.6, 0.3, 0), KP2(0, 1, 0));
  const FLAT = F(SUPINE, KP2(0, 1, 0));
  const BENT = F(SUPINE, L2(0.13, 0.085, 0.46), { tl: [0.03, -0.065, 0.19], tr: [-0.03, -0.065, 0.19] }, KP2(0, 1, -0.2));
  const TABLE = F(SUPINE, L2(0.1, 0.57, 0.43), KP2(0, 1, -1), TT2(0, 0.05, 0.17));
  const HUG = F(SUPINE, L2(0.13, 0.33, 0.14), KP2(0, 1, -1), TT2(0, 0.05, 0.17), H2(0.14, 0.46, -0.2), P2(0.8, 0.4, 0));

  const LEG = DIM.thigh + DIM.shin;
  /* straight body line from the toes to the shoulders: neck height/position and ankle height -> hip, torso angle, feet */
  function line(neckY, neckZ, ankY, up) {
    const L = LEG - 0.01 + DIM.torso, sin = clamp((neckY - ankY) / L, -1, 1), tor = 90 - Math.asin(sin) * 180 / Math.PI, a = rad(tor), dy = Math.cos(a), dz = Math.sin(a);
    const hy = neckY - DIM.torso * dy, hz = neckZ - DIM.torso * dz, az = hz - (LEG - 0.01) * dz;
    return F({ hip: [hy, hz], tor: tor, hd: 18 }, L2(0.1, ankY, az), TT2(0, -0.17, 0.05), KP2(0, 1, 0.2));
  }
  const PLK = (ny, nz) => F(line(ny, nz, 0.17), H2(0.2, 0.05, nz), P2(0.6, 0.3, -1), { dl: [0, 0, 1], dr: [0, 0, 1] });
  const STAND = F({ hip: [0.93, 0], tor: 0, hd: 0 }, L2(0.12, 0.085, 0), H2(0.28, 0.92, 0), P2(0.5, -0.3, -0.5), KP2(0.1, 0.3, 1));
  const PRONE = F({ hip: [0.12, 0], tor: 90, hd: -6 }, L2(0.1, 0.1, -0.82), TT2(0, 0, -0.17), H2(0.2, 0.1, 0.92), P2(0.5, 0.5, 0.2), KP2(0, 1, 0));
  const BR = F({ hip: [0.42, 0], tor: -125, hd: 35 }, L2(0.13, 0.085, 0.46), { tl: [0.03, -0.065, 0.19], tr: [-0.03, -0.065, 0.19] }, KP2(0, 1, 0.3), H2(0.27, 0.06, -0.02), P2(0.6, 0.3, 0));
  const HOL = F(SUPINE, { tor: -72, hd: 10 }, H2(0.25, 0.25, 0.05), P2(0.5, 0.3, 0), KP2(0, 1, 0), TT2(0, 0.15, 0.06));

  /* ---- more lying and floor work ---- */
  kf(/^hollow_flutter$/, [F(HOL, { fl: [0.1, 0.46, 0.785], fr: [-0.1, 0.3, 0.835] }), F(HOL, { fl: [0.1, 0.3, 0.835], fr: [-0.1, 0.46, 0.785] })], 'con', cT('Lie on your back, lift your shoulders and legs and press your lower back down.', 'Kick your legs up and down in small, quick alternating movements.', 'Keep your legs straight and your lower back flat.', 'Switch legs and keep going.'));
  kf(/^reach_situp$/, [F(BENT, H2(0.15, 0.1, -1.0), P2(0.3, 1, 0)), F(BENT, { tor: -40 }, H2(0.15, 0.5, 0.0), P2(0.3, 1, 0)), F(BENT, { tor: 12, hd: 0 }, H2(0.15, 0.75, 0.6), P2(0.3, 1, 0))], 'con', cT('Lie on your back with your knees bent and your arms overhead.', 'Swing your arms forward and curl your chest up toward your knees.', 'Sit tall with your arms reaching toward your toes.', 'Roll back down slowly one vertebra at a time.'));
  kf(/^butterfly_situp$/, [F(BENT, L2(0.08, 0.085, 0.36), KP2(1, 0.5, 0), H2(0.15, 0.1, -1.0), P2(0.3, 1, 0)), F(BENT, { tor: -40 }, L2(0.08, 0.085, 0.36), KP2(1, 0.5, 0), H2(0.15, 0.5, 0.0), P2(0.3, 1, 0)), F(BENT, { tor: 12, hd: 0 }, L2(0.08, 0.085, 0.36), KP2(1, 0.5, 0), H2(0.15, 0.7, 0.55), P2(0.3, 1, 0))], 'con', cT('Lie on your back with the soles of your feet together and your knees dropped open.', 'Sit up and reach your hands toward your feet.', 'Sit tall with your chest lifted.', 'Lower back down with control.'));
  kf(/^long_lever_crunch$/, [F(FLAT, H2(0.15, 0.1, -1.0), P2(0.3, 1, 0)), F(FLAT, { tor: -52, hd: 6 }, H2(0.15, 0.45, -0.5), P2(0.3, 1, 0))], 'con', cT('Lie flat with your legs straight and your arms stretched overhead.', 'Curl your shoulders off the floor and bring your arms up and over.', 'Hold at the top with your abs tight and your legs down.', 'Lower slowly back to the floor.'));
  kf(/^(toe_reach_crunch|toe_touch)$/, [F(SUPINE, L2(0.1, 0.96, 0.03), KP2(0, 0, 1), TT2(0, 0.15, 0.05), H2(0.1, 0.5, -0.4), P2(0.5, 0.6, 0)), F(SUPINE, { tor: -56, hd: 12 }, L2(0.1, 0.96, 0.03), KP2(0, 0, 1), TT2(0, 0.15, 0.05), H2(0.1, 0.8, -0.15), P2(0.5, 0.6, 0))], 'con', cT('Lie on your back with your legs straight up and your arms reaching toward your toes.', 'Lift your shoulder blades off the floor and reach for your toes.', 'Squeeze your abs at the top.', 'Lower your shoulders slowly.'));
  kf(/^feet_elevated_bridge$/, [F(BENT, L2(0.13, 0.4, 0.5), TT2(0, 0, 0.19)), F(BR, L2(0.13, 0.4, 0.5), TT2(0, 0, 0.19))], 'con', cT('Lie on your back with your heels on a bench or box and your knees bent.', 'Drive through your heels and lift your hips.', 'Squeeze your glutes at the top in a straight line from shoulders to knees.', 'Lower your hips slowly.'), 'side', [[0, 0.19, 0.62, 0.5, 0.38, 0.4, 'pad']]);
  kf(/^frog_pump$/, [F(BENT, L2(0.07, 0.085, 0.3), KP2(1, 0.4, 0), TT2(0.0, -0.065, 0.19)), F(BR, L2(0.07, 0.085, 0.3), KP2(1, 0.4, 0), TT2(0.0, -0.065, 0.19))], 'con', cT('Lie on your back with the soles of your feet together and your knees dropped open.', 'Push your hips up, keeping the soles of your feet together.', 'Squeeze your glutes at the top.', 'Lower your hips with control.'));
  kf(/^(bridge_march|single_leg_bridge_march)$/, [BR, F(BR, { fl: [0.13, 0.45, 0.4] }, KP2(0, 1, 0.8)), BR, F(BR, { fr: [-0.13, 0.45, 0.4] }, KP2(0, 1, 0.8)), BR], 'con', cT('Lie on your back with your knees bent and lift into a bridge.', 'Keep your hips level and lift one foot, then lower it and lift the other.', 'Hips stay high and level while a foot is in the air.', 'Lower your hips when you finish.'));
  kf(/^lying_knee_to_chest$/, [BENT, HUG], 'hold', hT('Lie on your back with your knees bent and your feet flat.', 'Pull both knees toward your chest and hold your shins.', 'Hold your knees close to your chest with your lower back resting on the floor.'));
  kf(/^supine_toe_tap$/, [TABLE, F(TABLE, { fl: [0.1, 0.17, 0.49] }), TABLE, F(TABLE, { fr: [-0.1, 0.17, 0.49] }), TABLE], 'con', cT('Lie on your back with your knees over your hips and your shins level with the floor.', 'Lower one foot until your toes tap the floor, then bring it back.', 'Toes lightly on the floor, lower back pressed down.', 'Return to the start and repeat with the other leg.'));
  kf(/^leg_lower_hold$/, [TABLE, F(SUPINE, L2(0.1, 0.4, 0.75), KP2(0, 1, 0), TT2(0, 0.14, 0.08), { hd: 25 })], 'hold', hT('Lie on your back with your legs up and your hands by your sides.', 'Lower your straight legs to about 45 degrees.', 'Hold with your lower back pressed into the floor and your legs straight.'));
  kf(/^hollow_hold_arms_up$/, [FLAT, F(SUPINE, { tor: -72, hd: 10 }, L2(0.1, 0.36, 0.78), TT2(0, 0.15, 0.06), H2(0.12, 0.3, -1.0), P2(0.1, 1, 0.3), KP2(0, 1, 0))], 'hold', hT('Lie on your back with your arms overhead and your legs straight.', 'Lift your shoulders and legs off the floor.', 'Hold a shallow banana shape with your lower back pressed down.'));

  /* ---- lying on the front ---- */
  kf(/^cobra_hold$/, [PRONE, F(PRONE, { tor: 50, hd: -30 }, H2(0.2, 0.05, 0.42), P2(0.6, 0.3, -1), { dl: [0, 0, 1], dr: [0, 0, 1] })], 'hold', hT('Lie face down with your hands under your shoulders and your legs straight.', 'Press your hands into the floor and lift your chest.', 'Hold with your chest up, your hips on the floor and your neck long.'));
  kf(/^prone_hip_extension$/, [PRONE, F(PRONE, { fl: [0.1, 0.34, -0.78], tl: [0, 0, -0.17] }), PRONE, F(PRONE, { fr: [-0.1, 0.34, -0.78], tr: [0, 0, -0.17] }), PRONE], 'con', cT('Lie face down with your legs straight and your forehead on your hands.', 'Squeeze your glutes and lift one straight leg off the floor.', 'Keep your hips flat on the floor at the top.', 'Lower the leg and repeat with the other.'));

  /* ---- planks and push-up positions ---- */
  const PIKE = F({ hip: [0.85, 0.075], tor: 125, hd: 45 }, L2(0.1, 0.17, -0.35), TT2(0, -0.17, 0.05), H2(0.2, 0.05, 0.6), P2(0.6, 0.3, -1), KP2(0, 0.2, 1), { dl: [0, 0, 1], dr: [0, 0, 1] });
  const BEAR = F({ hip: [0.5, 0.033], tor: 84, hd: 12 }, L2(0.1, 0.17, -0.27), TT2(0, -0.17, 0), KP2(0, -0.3, 1), H2(0.2, 0.05, 0.55), P2(0.6, 0.3, -1), { dl: [0, 0, 1], dr: [0, 0, 1] });
  kf(/^bear_hold$/, [F(BEAR, { hip: [0.58, 0.0], tor: 90 }), BEAR], 'hold', hT('Get on your hands and knees with your hands under your shoulders.', 'Tuck your toes and lift your knees a few centimetres off the floor.', 'Hold with a flat back and your knees hovering just above the floor.'));

  /* ---- standing ---- */
  const BAL = F(STAND, { fr: [-0.1, 0.62, 0.22] }, KP2(0.1, 0.3, 1), H2(0.74, 1.43, 0), P2(0.2, -1, 0), { tr: [0, -0.06, 0.13] });
  kf(/^standing_balance_hold$/, [STAND, BAL], 'hold', hT('Stand tall with your feet together and your arms by your sides.', 'Lift one knee to hip height and spread your arms out to the sides.', 'Hold your balance on one leg with a tall posture and your eyes forward.'));
  const GUARD = F(STAND, { tor: -4 }, TT2(0, -0.065, 0.19), H2(0.13, 1.55, 0.24), P2(0.3, -1, 0));
  const KNEE = (s) => F(GUARD, s > 0 ? { fl: [0.1, 0.66, 0.2], tl: [0, -0.12, 0.15] } : { fr: [-0.1, 0.66, 0.2], tr: [0, -0.12, 0.15] }, { tor: -10 });
  kf(/^standing_knee_strike$/, [GUARD, KNEE(1), GUARD, KNEE(-1), GUARD], 'con', cT('Stand tall with your hands up by your chin.', 'Drive one knee up and forward at hip height while you stay tall.', 'Knee high, standing leg straight, hands still up.', 'Lower the foot and switch to the other knee.'));
  kf(/^standing_leg_swing$/, [F(STAND, { fr: [-0.1, 0.5, -0.45], tr: [0, -0.1, 0.15] }, H2(0.74, 1.43, 0), P2(0.2, -1, 0), KP2(0.1, -0.3, 1)), F(STAND, { fr: [-0.1, 0.5, 0.52], tr: [0, -0.1, 0.15] }, H2(0.74, 1.43, 0), P2(0.2, -1, 0), KP2(0.1, 0.3, 1))], 'con', cT('Stand tall on one leg with your arms out for balance.', 'Swing the other leg forward and back like a pendulum.', 'Leg forward, standing leg tall.', 'Swing the leg back behind you with control.'));
  const STAG = F({ hip: [0.88, 0], tor: 8, hd: -6 }, { fl: [0.12, 0.085, 0.28], fr: [-0.1, 0.085, -0.28] }, TT2(0, -0.065, 0.19), KP2(0.1, 0.3, 1));
  const BOX = F(STAG, H2(0.13, 1.5, 0.2), P2(0.3, -1, 0));
  kf(/^shadow_boxing$/, [BOX, F(BOX, { hl: [0.12, 1.5, 0.62], tor: 12 }), BOX, F(BOX, { hr: [-0.12, 1.5, 0.58], tor: 4 }), BOX], 'con', cT('Stand in a boxing stance with your hands up and your knees soft.', 'Throw a straight jab with your front hand, then a cross with your back hand.', 'Punch fully extended, shoulders relaxed, other hand guarding your chin.', 'Snap your hands back to your chin after each punch.'));
  kf(/^wall_hip_hinge$/, [F(STAND, { hip: [0.9, -0.1] }, H2(0.2, 1.16, 0.18), P2(0.5, -0.3, -0.5)), F(STAND, { hip: [0.88, -0.28], tor: 60, hd: -35 }, H2(0.1, 1.05, 0.34), P2(0.5, -0.3, -0.5))], 'con', cT('Stand a short step in front of a wall with your hands on your chest.', 'Push your hips straight back until they touch the wall. Keep your back flat.', 'Hips touching the wall, back flat, soft knees.', 'Squeeze your glutes and stand tall again.'), 'side', [[0, 1.0, -0.47, 1.4, 2.0, 0.1, 'dark']]);
  const WA_W = F(STAND, { hip: [0.93, 0.0] }, { hl: [0.5, 1.72, -0.1], hr: [-0.5, 1.72, -0.1] }, P2(1, -0.3, 0), { dl: [0, 1, 0], dr: [0, 1, 0] });
  const WA_Y = F(WA_W, { hl: [0.4, 1.95, -0.1], hr: [-0.4, 1.95, -0.1] });
  const WALLB = [[0, 1.0, -0.22, 1.4, 2.0, 0.1, 'dark']];
  kf(/^wall_angel$/, [WA_W, WA_Y], 'con', cT('Stand with your back, head and hands against a wall and your elbows bent like a goalpost.', 'Slide your arms up the wall into a Y, keeping contact all the way.', 'Arms overhead with your back and wrists still against the wall.', 'Slide your arms back down into the goalpost position.'), 'threeq', WALLB);
  kf(/^wall_angel_hold$/, [WA_W, WA_Y], 'hold', hT('Stand with your back, head and hands against a wall and your elbows bent.', 'Slide your arms up the wall.', 'Hold your arms overhead, touching the wall with your back, head and hands.'), 'threeq', WALLB);
  kf(/^wall_slide_press$/, [WA_W, F(WA_W, { hl: [0.22, 1.98, -0.1], hr: [-0.22, 1.98, -0.1] })], 'con', cT('Stand with your back against a wall and your hands at shoulder height, elbows bent.', 'Press your hands up the wall until your arms are almost straight.', 'Arms overhead, hands and back still touching the wall.', 'Slide your hands back down to shoulder height.'), 'threeq', WALLB);
  kf(/^isometric_chest_press$/, [F(STAND, H2(0.2, 1.3, 0.22), P2(1, 0, -0.2)), F(STAND, H2(0.04, 1.32, 0.3), P2(1, 0, -0.2))], 'hold', hT('Stand tall with your hands in front of your chest.', 'Press your palms together hard.', 'Hold the squeeze with your elbows out and your chest tight.'), 'threeq');
  kf(/^front_raise_isometric$/, [STAND, F(STAND, H2(0.2, 1.45, 0.55), P2(0.3, -1, 0))], 'hold', hT('Stand tall with your arms by your sides.', 'Raise your straight arms in front of you to shoulder height.', 'Hold your arms level with your shoulders without shrugging.'), 'threeq');
  kf(/^lateral_raise_isometric$/, [STAND, F(STAND, H2(0.74, 1.43, 0), P2(0.2, -1, 0))], 'hold', hT('Stand tall with your arms by your sides.', 'Raise your straight arms out to the sides to shoulder height.', 'Hold your arms level with your shoulders without shrugging.'), 'front');
  const SQH = (x, h) => F({ hip: [0.45 + h, -0.3], tor: 40, hd: -25 }, L2(x, 0.085 + h, 0), TT2(0, -0.08 - h, 0.15), KP2(0, 0.3, 1), H2(0.15, 1.0, 0.45), P2(0.5, -0.3, -0.5));
  const SQ_UP = (x, h) => F(STAND, { hip: [0.93 + h * 0.6, 0] }, L2(x, 0.085 + h, 0), TT2(0, -0.08 - h, 0.15), H2(0.16, 1.05, 0.2));
  const WEDGE = (h) => [[0, h / 2, -0.04, 0.5, h, 0.14, 'pad']];
  kf(/^cyclist_squat_bw$/, [SQ_UP(0.07, 0.1), SQH(0.07, 0.1)], 'ecc', { start: 'Stand with your heels raised on a plate or wedge and your feet close together.', ecc: ['Lower down', 'Bend your knees and sink straight down, letting your knees travel well over your toes.'], top: ['Bottom position', 'Sit low with your chest up and your heels on the wedge.'], con: ['Stand up', 'Press through the whole front of your foot to stand.'] }, 'side', WEDGE(0.1));
  kf(/^(heel_elevated_squat|spanish_squat_bw)$/, [SQ_UP(0.12, 0.06), SQH(0.12, 0.06)], 'ecc', { start: 'Stand with your heels raised on a small plate or wedge.', ecc: ['Lower down', 'Bend your knees and sit down between your hips. Keep your chest up.'], top: ['Bottom position', 'Go as deep as you can with your heels flat on the wedge.'], con: ['Stand up', 'Drive through your feet to stand.'] }, 'side', WEDGE(0.06));
  /* ---------- batch 2 ---------- */
  const WIPE = (a) => { const s = Math.sin(rad(a)) * 0.84, c = Math.cos(rad(a)) * 0.84; return F(SUPINE, { tor: -90 }, { fl: [0.1 + s, 0.12 + c, 0.03], fr: [-0.1 + s, 0.12 + c, 0.03] }, KP2(0, 1, 0.3), TT2(0, 0.1, 0.1), H2(0.7, 0.06, -0.52), P2(0.5, 0.3, 0)); };
  kf(/^windshield_wiper$/, [WIPE(0), WIPE(50), WIPE(0), WIPE(-50), WIPE(0)], 'con', cT('Lie on your back with your arms out wide and your legs straight up.', 'Lower both legs to one side, keeping them together, then swing back over the middle to the other side.', 'Lower as far as you can control with your shoulders flat on the floor.', 'Bring your legs back to the top.'));
  const HSD = F(SUPINE, TABLE, H2(0.2, 0.64, -0.5), P2(0.5, 0.2, 0));
  kf(/^heel_slide_dead_bug$/, [HSD, F(HSD, { fl: [0.1, 0.12, 0.82] }, KP2(0, 1, 0.1)), HSD, F(HSD, { fr: [-0.1, 0.12, 0.82] }, KP2(0, 1, 0.1)), HSD], 'con', cT('Lie on your back with your arms up and your knees bent at 90 degrees over your hips.', 'Slide one heel away along the floor until the leg is straight, then bring it back and switch.', 'Keep your lower back pressed into the floor.', 'Return the leg to the starting position.'));
  kf(/^single_leg_bridge_hold$/, [BR, F(BR, { fr: [-0.13, 0.5, 0.45] }, KP2(0, 1, 0.8))], 'hold', hT('Lie on your back with your knees bent and lift your hips into a bridge.', 'Lift one foot off the floor and straighten that knee.', 'Hold with your hips high and level on one foot.'));


}
