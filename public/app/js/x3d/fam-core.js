/* STRIVON 3D: more movement-pattern families (core, planks, floor work, hanging, carries, glute floor work, dips).
   Pattern-based and approximate; pending coach review. */
import { DIM, V, rad, lerp, UP, FWD, ik, spine, leg, arm, flatFoot } from './anims.js';

export function install(K) {
  const { FAM, rule, D, armIK, legIK, shoulders, box, mid, clamp } = K;
  const newPose = () => ({ segs: {}, joints: {}, clamped: false, equip: {} });
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hipOf = (s, c) => V(s * DIM.hipHalf, c.y, c.z);
  const LEGL = DIM.thigh + DIM.shin;
  const rotAbout = (v, axis, a) => { const k = axis.clone().normalize(); return v.clone().multiplyScalar(Math.cos(a)).add(new v.constructor().crossVectors(k, v).multiplyScalar(Math.sin(a))).add(k.clone().multiplyScalar(k.dot(v) * (1 - Math.cos(a)))); };
  const ikLeg = (pose, s, h, a, pole, toe, f3) => { const r = ik(h, a, DIM.thigh, DIM.shin, pole); pose.clamped = pose.clamped || r.clamped; leg(pose, s, h, r.mid, a, toe, FWD, FWD, f3 || UP); };
  const straightLeg = (pose, s, h, d, toeV, f3) => { const a = h.clone().add(d.clone().normalize().multiplyScalar(LEGL - 0.002)), k = h.clone().add(d.clone().normalize().multiplyScalar(DIM.thigh)); leg(pose, s, h, k, a, a.clone().add(toeV), FWD, FWD, f3 || UP); return a; };

  /* ---------- high plank base ---------- */
  function plankBase(pose) {
    const L = LEGL + DIM.torso, pivY = 0.19, pivZ = -0.65, alpha = Math.asin((0.585 - pivY) / L);
    const u = V(0, Math.sin(alpha), Math.cos(alpha)), fr = V(0, -Math.cos(alpha), Math.sin(alpha)), P = V(0, pivY, pivZ + 0.1), hipC = P.clone().add(u.clone().multiplyScalar(LEGL));
    const sp = spine(pose, hipC, u, fr, u.clone().add(V(0, -0.28, 0)).normalize(), V(0, -1, 0.15));
    return { sp: sp, u: u, fr: fr, P: P, hipC: hipC, handZ: P.z + L * Math.cos(alpha), pivZ: pivZ };
  }
  function plankLegs(pose, B, cfg) {
    [1, -1].forEach(function (s) {
      const h = B.hipC.clone().add(B.sp.left.clone().multiplyScalar(s * DIM.hipHalf)), c = cfg(s), spread = c.spread || 0;
      if (c.drive > 0.001) {
        const ank = V(s * (DIM.hipHalf + 0.16 * c.drive), lerp(0.19, 0.2, c.drive), lerp(B.P.z, h.z + 0.4, c.drive));
        ikLeg(pose, s, h, ank, V(s * 3, 0.5, 0.4), ank.clone().add(V(0, -0.1, -0.14)), B.fr);
      } else {
        const a = V(s * (DIM.hipHalf + spread), 0.19, B.P.z); const d = a.clone().sub(h);
        straightLeg(pose, s, h, d, V(0, -0.17, -0.0), B.fr);
        const sg = pose.segs[(s > 0 ? 'footL' : 'footR')]; /* keep toes on the floor */
      }
    });
  }
  function plankArms(pose, B, cfg) {
    [1, -1].forEach(function (s) {
      const sh = shoulders(B.sp, s), c = cfg ? cfg(s) : null;
      let wr = V(s * 0.25, 0.045, B.handZ);
      if (c && c.tap > 0.001) { const opp = shoulders(B.sp, -s); const tgt = opp.clone().add(V(0, -0.02, 0.02)); wr = wr.clone().lerp(tgt, c.tap); wr.y += 0.14 * Math.sin(Math.PI * c.tap); }
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.6, 0.35, -1)); pose.clamped = pose.clamped || r.clamped;
      arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, -0.01, DIM.hand)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, -1, 0));
    });
  }
  const alt = (p) => [Math.sin(Math.PI * clamp(2 * p, 0, 1)), Math.sin(Math.PI * clamp(2 * p - 1, 0, 1))];

  FAM.climber = function (o) {
    return function (p) {
      const pose = newPose(), B = plankBase(pose), l = alt(p);
      plankLegs(pose, B, function (s) { return { drive: s > 0 ? l[0] : l[1], spread: 0 }; }); plankArms(pose, B);
      pose.equip.boxes = []; return pose;
    };
  };
  FAM.plankJack = function () {
    return function (p) { const pose = newPose(), B = plankBase(pose); plankLegs(pose, B, function () { return { spread: 0.24 * p }; }); plankArms(pose, B); pose.equip.boxes = []; return pose; };
  };
  FAM.plankTap = function () {
    return function (p) { const pose = newPose(), B = plankBase(pose), l = alt(p); plankLegs(pose, B, function () { return { spread: 0.08 }; }); plankArms(pose, B, function (s) { return { tap: s > 0 ? l[0] : l[1] }; }); pose.equip.boxes = []; return pose; };
  };

  /* ---------- side plank (on the right forearm) ---------- */
  FAM.sidePlank = function (o) {
    return function (p) {
      const pose = newPose(), q = o.dynamic ? 1 : smooth(p), L = LEGL + DIM.torso, shY = 0.33, ankY = 0.1, alpha = Math.asin((shY - ankY) / L);
      const u = V(0, Math.sin(alpha), Math.cos(alpha)), fr = V(1, 0, 0), left = new u.constructor().crossVectors(u, fr);
      const A = V(0, ankY, -0.65 + 0.1), hipLine = A.clone().add(u.clone().multiplyScalar(LEGL)).add(left.clone().multiplyScalar(0.0));
      const dip = o.dynamic ? 0.16 * (1 - p) : 0.2 * (1 - q), hipC = hipLine.clone().add(V(0, -Math.min(dip, 0.16), 0)); hipC.y = Math.max(hipC.y, 0.2);
      const neckT = V(0, shY + 0.06, -0.65 + 0.1 + L * Math.cos(alpha) + 0.0), dir = neckT.clone().sub(hipC).normalize();
      const fr2 = fr.clone().sub(dir.clone().multiplyScalar(fr.dot(dir))).normalize();
      const sp = spine(pose, hipC, dir, fr2, dir, fr2);
      const a1 = V(0, ankY, A.z), a2 = o.legLift ? V(0.18 * p, ankY + 0.3 * p, A.z + 0.05) : V(0, ankY + 0.1, A.z);
      [1, -1].forEach(function (s) {
        const h = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf)), an = s < 0 ? V(0, ankY, A.z) : (o.knee ? V(0, 0.1, A.z) : a2);
        const tgt = s > 0 && o.legLift ? V(0.25 * p, ankY + 0.1 + 0.42 * p, A.z + 0.15 * (1 - p)) : an;
        const hd = tgt.clone().sub(h), dist = Math.min(hd.length(), LEGL - 0.002), a = h.clone().add(hd.normalize().multiplyScalar(dist));
        const r = ik(h, a, DIM.thigh, DIM.shin, V(0, s > 0 ? 0.6 : -0.2, 1)); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, h, r.mid, a, a.clone().add(V(0, -0.02, -0.17)), fr, fr, UP);
      });
      const shR = shoulders(sp, -1), shL = shoulders(sp, 1);
      const el = V(0, 0.05, shR.z + 0.0), wr = V(0.0, 0.05, shR.z + DIM.farm);
      const r1 = ik(shR, el.clone().setY(0.05), DIM.uarm, 0.0001, V(0, 0, -1));
      const rr = ik(shR, wr, DIM.uarm, DIM.farm, V(0, -1, -0.2)); pose.clamped = pose.clamped || rr.clamped;
      arm(pose, -1, shR, rr.mid, rr.end, rr.end.clone().add(V(0, 0, DIM.hand)), V(0, 0.2, 1), V(0, 0, 1), V(0, 1, 0));
      const tgtL = o.armUp ? shL.clone().add(V(0, 0.55, 0)) : hipC.clone().add(sp.left.clone().multiplyScalar(0.22)).add(dir.clone().multiplyScalar(0.0));
      armIK(pose, 1, shL, tgtL, V(0.5, 0.5, -0.3), FWD, FWD);
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- hanging knee / leg raise (on a pull-up bar) ---------- */
  FAM.hangRaise = function (o) {
    return function (p) {
      const pose = FAM.pullup({})(0), b = rad(lerp(0, o.max || 95, smooth(p))), g = rad(o.straight ? 0 : lerp(0, o.max || 95, smooth(p)) - 5 * smooth(p) + 0);
      [1, -1].forEach(function (s) {
        const h = pose.segs[s > 0 ? 'thighL' : 'thighR'].a.clone(), d = V(0, -Math.cos(b), Math.sin(b)), k = h.clone().add(d.clone().multiplyScalar(DIM.thigh));
        const ts = b - g, ds = V(0, -Math.cos(ts), Math.sin(ts)), a = k.clone().add(ds.clone().multiplyScalar(DIM.shin));
        leg(pose, s, h, k, a, a.clone().add(V(0, Math.sin(ts) * 0.17, Math.cos(ts) * 0.17)), FWD, FWD, UP);
      });
      return pose;
    };
  };

  /* ---------- supine ab work ---------- */
  function supine(pose, phi, headLift, hipLift) {
    const hipC = V(0, 0.1 + (hipLift || 0), 0), dir = V(0, Math.sin(phi) - (hipLift ? 0.23 : 0), -Math.cos(phi)).normalize(), fr = V(0, Math.cos(phi), Math.sin(phi)).normalize();
    const head = dir.clone().add(V(0, (headLift || 0), 0)).normalize(), sp = spine(pose, hipC, dir, fr, head, V(0, 1, 0.2));
    return { sp: sp, hipC: hipC, dir: dir, fr: fr, head: head };
  }
  const handsHead = (pose, B, s) => armIK(pose, s, shoulders(B.sp, s), B.sp.neck.clone().add(B.head.clone().multiplyScalar(0.16)).sub(V(0, 0.07, 0)).add(B.sp.left.clone().multiplyScalar(s * 0.08)), V(s, 0.3, -0.2), FWD, FWD);

  FAM.crunchT = function (o) {
    return function (p) {
      const pose = newPose(), phi = rad(lerp(0, o.max || 34, p)), w = o.twist ? rad(lerp(0, 32, p)) : 0;
      const hipC = V(0, 0.1, 0), dir0 = V(0, Math.sin(phi), -Math.cos(phi)), fr0 = V(0, Math.cos(phi), Math.sin(phi)), fr = rotAbout(fr0, dir0, w);
      const bend = Math.min(1, phi / rad(40)), head = dir0.clone().add(V(0, 0.18 * bend + 0.05, 0)).normalize(), sp = spine(pose, hipC, dir0, fr, head, V(0, 1, 0.2));
      const B = { sp: sp, head: head };
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC);
        if (o.bike || o.legsUp) {
          const f = o.bike ? (s > 0 ? p : 1 - p) : 1, flex = V(0, 0.28, 0.5), ext = V(0, 0.3, 0.78), t = flex.clone().lerp(ext, 1 - f);
          ikLeg(pose, s, h, h.clone().add(t).add(V(s * 0.05, 0, 0)), V(0, 1, 0.3), h.clone().add(t).add(V(s * 0.05, 0.0, 0.17)), UP);
        } else { const a = V(s * 0.15, DIM.ankleH, 0.46); legIK(pose, s, h, a, V(0, 1, 0.2), UP.clone().lerp(FWD, 0.3), flatFoot(a, s, s * 0.1)); }
        handsHead(pose, B, s);
      });
      pose.equip.boxes = []; return pose;
    };
  };

  FAM.revCrunch = function (o) {
    return function (p) {
      const pose = newPose(), B = supine(pose, 0, 0, 0.12 * p), a = rad(lerp(0, 32, p));
      [1, -1].forEach(function (s) {
        const h = hipOf(s, B.hipC), k = h.clone().add(V(0, Math.cos(a) * DIM.thigh, -Math.sin(a) * DIM.thigh)), an = k.clone().add(V(0, -0.1, 0.42).normalize().multiplyScalar(DIM.shin));
        leg(pose, s, h, k, an, an.clone().add(V(0, 0.0, 0.17)), UP, FWD, UP);
        armIK(pose, s, shoulders(B.sp, s), V(s * 0.2, 0.06, -0.05), V(s * 0.3, 0.2, 0.2), FWD, V(0, -1, 0));
      });
      pose.equip.boxes = []; return pose;
    };
  };

  FAM.flutter = function (o) {
    return function (p) {
      const pose = newPose(), B = supine(pose, 0, 0.1, 0);
      [1, -1].forEach(function (s) {
        const h = hipOf(s, B.hipC), q = s > 0 ? p : 1 - p, bb = rad(lerp(o.lo || 12, o.hi || 38, q)), cross = o.scissor ? (s > 0 ? 1 : -1) * 0.2 * (2 * p - 1) * (s > 0 ? 1 : -1) * -1 : 0;
        straightLeg(pose, s, h, V(cross + 0 * s, Math.sin(bb), Math.cos(bb)), V(0, 0.0, 0.1), UP);
        armIK(pose, s, shoulders(B.sp, s), V(s * 0.17, 0.08, -0.04), V(s * 0.3, 0.2, 0.2), FWD, V(0, -1, 0));
      });
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- V-up, boat hold, hollow hold ---------- */
  FAM.vsit = function (o) {
    return function (p) {
      const pose = newPose(), phi = rad(lerp(o.hollow ? 6 : 2, o.max || 62, p)), b = rad(lerp(o.hollow ? 8 : 2, o.legMax || o.max || 62, p));
      const hipC = V(0, 0.11, 0), dir = V(0, Math.sin(phi), -Math.cos(phi)), fr = V(0, Math.cos(phi), Math.sin(phi)), head = dir.clone().add(V(0, 0.1, 0)).normalize();
      const sp = spine(pose, hipC, dir, fr, head, V(0, 1, 0.2));
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC);
        if (o.tuck) { const k = h.clone().add(V(0, 0.3, 0.32)), an = k.clone().add(V(0, -0.1, -0.25).add(V(0, -0.0, 0.0)).normalize().multiplyScalar(0)).add(V(0, 0.2, -0.0)); const a2 = ik(h, V(s * 0.1, 0.35, 0.3), DIM.thigh, DIM.shin, V(0, 1, 0.5)); pose.clamped = pose.clamped || a2.clamped; leg(pose, s, h, a2.mid, V(s * 0.1, 0.35, 0.3), V(s * 0.1, 0.3, 0.45), UP, FWD, UP); }
        else straightLeg(pose, s, h, V(0, Math.sin(b), Math.cos(b)), V(0, 0.0, 0.1), UP);
        const sh = shoulders(sp, s), t = o.hollow ? sh.clone().add(V(s * 0.03, 0.02, -0.55)) : sh.clone().add(V(s * 0.07, 0.05, 0.5).lerp(V(s * 0.07, 0.0, -0.5), 1 - p * 1));
        armIK(pose, s, sh, o.hollow ? sh.clone().add(V(s * 0.04, 0.1 * p + 0.02, -0.52)) : sh.clone().add(V(s * 0.08, 0.2 * p, lerp(-0.5, 0.46, p))), V(s * 0.3, 0.3, 0.2), FWD, V(0, -1, 0));
      });
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- Russian twist ---------- */
  FAM.rtwist = function (o) {
    return function (p) {
      const pose = newPose(), phi = rad(38), w = rad(lerp(-38, 38, p)), hipC = V(0, 0.1, -0.1);
      const dir = V(0, Math.cos(phi), -Math.sin(phi)), fr0 = V(0, Math.sin(phi), Math.cos(phi)), fr = rotAbout(fr0, dir, w);
      const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.3), fr);
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC), a = h.clone().add(V(s * 0.03, 0.3, 0.7));
        const r = ik(h, a, DIM.thigh, DIM.shin, V(0, 1, 0.2)); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, h, r.mid, a, a.clone().add(V(0, 0.1, 0.17)), UP, FWD, UP);
      });
      const tgt = hipC.clone().add(dir.clone().multiplyScalar(0.4)).add(fr.clone().multiplyScalar(0.3));
      [1, -1].forEach(function (s) { armIK(pose, s, shoulders(sp, s), tgt.clone().add(sp.left.clone().multiplyScalar(s * 0.04)), V(s * 0.5, -0.3, -0.2), FWD, FWD); });
      if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: tgt, axis: V(0, 1, 0) }; else if (o.tool === 'db1') pose.equip.item = { type: 'db1', pos: tgt, axis: V(1, 0, 0) };
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- dead bug ---------- */
  FAM.deadBug = function () {
    return function (p) {
      const pose = newPose(), B = supine(pose, 0, 0.12, 0);
      [1, -1].forEach(function (s) {
        const h = hipOf(s, B.hipC), ext = s < 0 ? p : 0, tab = V(0, 0.44, 0.43), lo = V(0, 0.12, 0.84), t = tab.clone().lerp(lo, ext), a = h.clone().add(t);
        ikLeg(pose, s, h, a, V(0, 1, 0.3), a.clone().add(V(0, 0.0, 0.14)), UP);
        const sh = shoulders(B.sp, s), q = s > 0 ? p : 0, ang = rad(lerp(0, 78, q)), wr = sh.clone().add(V(s * 0.03, Math.cos(ang) * 0.55, -Math.sin(ang) * 0.55));
        wr.y = Math.max(wr.y, 0.08);
        armIK(pose, s, sh, wr, V(s * 0.3, 0.3, 0.3), FWD, V(0, 0, 1));
      });
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- quadruped: bird dog, donkey kick, fire hydrant ---------- */
  function quad(pose) {
    const hipC = V(0, 0.58, -0.35), sp = spine(pose, hipC, V(0, 0, 1), V(0, -1, 0), V(0, 0.2, 1), V(0, -1, 0.2));
    return { sp: sp, hipC: hipC };
  }
  const quadArm = (pose, B, s, tgt) => { const sh = shoulders(B.sp, s), t = tgt || V(s * 0.2, 0.07, sh.z); const r = ik(sh, t, DIM.uarm, DIM.farm, V(s * 0.4, 0.2, -1)); pose.clamped = pose.clamped || r.clamped; arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, -0.0, DIM.hand)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, -1, 0)); };
  const quadLegRest = (pose, B, s) => { const h = hipOf(s, B.hipC), a = V(s * 0.1, 0.1, B.hipC.z - 0.42); ikLeg(pose, s, h, a, V(0, -1, 0.3), a.clone().add(V(0, 0.0, -0.17)), FWD); };

  FAM.birdDog = function () {
    return function (p) {
      const pose = newPose(), B = quad(pose);
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s);
        if (s > 0) quadArm(pose, B, s, V(s * 0.2, 0.07, sh.z).lerp(V(0.06, 0.58, sh.z + 0.5), p)); else quadArm(pose, B, s);
        const h = hipOf(s, B.hipC);
        if (s < 0) { const a0 = V(s * 0.1, 0.1, B.hipC.z - 0.42), a1 = h.clone().add(V(0, 0.01, -(LEGL - 0.01))); const a = a0.lerp(a1, p); ikLeg(pose, s, h, a, V(0, -1 + p * 2, 0.3), a.clone().add(V(0, -0.0, -0.17)), FWD); } else quadLegRest(pose, B, s);
      });
      pose.equip.boxes = []; return pose;
    };
  };
  FAM.donkey = function (o) {
    return function (p) {
      const pose = newPose(), B = quad(pose);
      [1, -1].forEach(function (s) {
        quadArm(pose, B, s); const h = hipOf(s, B.hipC);
        if (s > 0) { quadLegRest(pose, B, s); return; }
        const a = rad(lerp(0, 82, p)), t = V(0, -Math.cos(a), -Math.sin(a)), k = h.clone().add(t.clone().multiplyScalar(DIM.thigh)), sd = V(0, Math.sin(a), -Math.cos(a)), an = k.clone().add(sd.clone().multiplyScalar(DIM.shin));
        leg(pose, s, h, k, an, an.clone().add(V(0, Math.cos(a), Math.sin(a)).multiplyScalar(0.17)), FWD, FWD, UP);
      });
      if (o.tool === 'band') pose.equip.lines = [{ a: mid(pose.segs.shinR), b: V(0, 0.1, 0.6), band: true }];
      pose.equip.boxes = []; return pose;
    };
  };
  FAM.hydrant = function (o) {
    return function (p) {
      const pose = newPose(), B = quad(pose);
      [1, -1].forEach(function (s) {
        quadArm(pose, B, s); const h = hipOf(s, B.hipC);
        if (s > 0) { quadLegRest(pose, B, s); return; }
        const a = rad(lerp(0, 68, p)), t = V(s * Math.sin(a), -Math.cos(a), 0), k = h.clone().add(t.clone().multiplyScalar(DIM.thigh)), an = k.clone().add(V(0, 0, -DIM.shin));
        leg(pose, s, h, k, an, an.clone().add(V(0, 0, -0.17)), FWD, FWD, UP);
      });
      if (o.tool === 'band') pose.equip.lines = [{ a: mid(pose.segs.thighL), b: mid(pose.segs.thighR), band: true }];
      pose.equip.boxes = []; return pose;
    };
  };

  /* ---------- bench dip ---------- */
  FAM.benchDip = function (o) {
    return function (p) {
      const pose = newPose(), bh = o.floor ? 0.0 : 0.45, wy = bh + 0.03, shY = lerp(wy + 0.55, wy + 0.3, p), z0 = -0.3, hipC = V(0, shY - 0.5, z0 + 0.25), dir = UP.clone().add(V(0, 0, -0.47)).normalize();
      const sp = spine(pose, hipC, dir, V(0, 0.04, 1).normalize(), UP.clone().lerp(dir, 0.25), FWD);
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC), dy = h.y - DIM.ankleH, rz = Math.sqrt(Math.max(0.01, 0.84 * 0.84 - dy * dy)), ank = V(s * 0.12, DIM.ankleH + (o.feetUp ? 0.45 : 0), h.z + Math.min(0.7, rz) );
        if (o.feetUp) ank.y = 0.45 + 0.09;
        const r = ik(h, ank, DIM.thigh, DIM.shin, V(0, 1, 0.3)); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, h, r.mid, ank, ank.clone().add(V(0, 0.12, 0.1)).normalize().multiplyScalar(0.19).add(ank).sub(ank), UP, FWD, UP);
        const sh = shoulders(sp, s), wr = V(s * 0.19, wy, z0 - 0.02);
        const rr = ik(sh, wr, DIM.uarm, DIM.farm, V(0, -0.5, -1)); pose.clamped = pose.clamped || rr.clamped;
        arm(pose, s, sh, rr.mid, rr.end, rr.end.clone().add(V(0, -0.01, -DIM.hand * 0.5)).add(V(0, 0, DIM.hand * 0.1)), V(0, 0.3, -1), V(0, 0, 1), V(0, -1, 0));
      });
      pose.equip.boxes = o.floor ? [] : [box(0, bh / 2, z0 - 0.22, 0.5, bh, 0.5, 'pad')].concat(o.feetUp ? [box(0, 0.225, 0.62, 0.4, 0.45, 0.4, 'pad')] : []);
      return pose;
    };
  };

  /* ---------- kneeling cable crunch / machine ab crunch ---------- */
  FAM.cableCrunch = function (o) {
    return function (p) {
      const pose = newPose(), tau = rad(lerp(4, 58, p)), seat = o.seated;
      const hipC = seat ? V(0, 0.5, -0.12) : V(0, 0.5, -0.1), dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
      const sp = spine(pose, hipC, dir, fr, dir.clone().add(V(0, -0.2 * p, 0.1 * p)).normalize(), FWD);
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC);
        if (seat) { const a = V(s * 0.16, DIM.ankleH, 0.34); legIK(pose, s, h, a, V(0, 1, 0.5), FWD, flatFoot(a, s, s * 0.1)); }
        else { const k = V(s * 0.1, 0.06, hipC.z + 0.02), a = V(s * 0.1, 0.08, k.z - DIM.shin); const r = ik(h, k, DIM.thigh, 0.0001, FWD); leg(pose, s, h, k, a, a.clone().add(V(0, 0, -0.17)), FWD, FWD, UP); }
        const sh = shoulders(sp, s);
        armIK(pose, s, sh, sp.neck.clone().add(dir.clone().multiplyScalar(0.12)).add(fr.clone().multiplyScalar(0.1)).add(sp.left.clone().multiplyScalar(s * 0.1)), V(s * 0.5, -0.2, -0.3), FWD, FWD);
      });
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      if (o.tool === 'cable') pose.equip.lines = [{ a: c, b: V(0, 2.2, -0.05) }]; else if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0, 2.2, -0.05), band: true }];
      pose.equip.boxes = seat ? [box(0, 0.45, -0.1, 0.4, 0.08, 0.5, 'pad'), box(0, 0.9, -0.3, 0.4, 0.7, 0.07, 'pad', -2)] : [box(0, 0.02, -0.15, 0.4, 0.04, 0.8, 'pad')];
      return pose;
    };
  };

  /* ---------- standing core: pallof press, side bend, wood chop ---------- */
  function stand(pose, lean, hipY) {
    const t = rad(lean || 0), hipC = V(0, hipY || 0.95, 0), dir = V(0, Math.cos(t), Math.sin(t)), fr = V(0, -Math.sin(t), Math.cos(t)), sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
    [1, -1].forEach(function (s) { const a = V(s * 0.14, DIM.ankleH, 0); legIK(pose, s, hipOf(s, hipC), a, V(0, 0.2, 1), FWD, flatFoot(a, s, s * 0.1)); });
    return { sp: sp, hipC: hipC, dir: dir, fr: fr };
  }
  FAM.pallof = function (o) {
    return function (p) {
      const pose = newPose(), B = stand(pose, 0);
      [1, -1].forEach(function (s) { const sh = shoulders(B.sp, s); armIK(pose, s, sh, V(s * 0.06, sh.y - 0.2, sh.z + lerp(0.12, 0.5, p)), V(s * 0.6, -0.5, -0.3), FWD, V(0, 0, 1)); });
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      pose.equip.lines = [{ a: c, b: V(1.1, 1.3, 0.0), band: o.tool === 'band' }]; return pose;
    };
  };
  FAM.sideBend = function (o) {
    return function (p) {
      const pose = newPose(), phi = rad(lerp(0, 24, p)), hipC = V(0, 0.95, 0), dir = V(Math.sin(phi), Math.cos(phi), 0), fr = FWD.clone();
      const sp = spine(pose, hipC, dir, fr, dir, fr);
      [1, -1].forEach(function (s) { const a = V(s * 0.14, DIM.ankleH, 0); legIK(pose, s, hipOf(s, hipC), a, V(0, 0.2, 1), FWD, flatFoot(a, s, s * 0.1)); });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s), work = s > 0; armIK(pose, s, sh, work ? sh.clone().add(V(s * 0.05, -0.55, 0)) : sh.clone().add(V(-s * 0.0, 0.12, 0.05)).add(V(s * 0.08, 0.05, 0)).add(dir.clone().multiplyScalar(0.12)), V(s * 0.5, -0.1, -0.5), FWD, work ? V(-s, 0, 0) : FWD); });
      if (o.tool === 'cable') pose.equip.lines = [{ a: mid(pose.segs.handL), b: V(0.15, 0.1, 0) }];
      else if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: mid(pose.segs.handL), axis: V(0, 1, 0) }; else pose.equip.item = { type: 'db1', pos: mid(pose.segs.handL), axis: V(0, 1, 0) };
      return pose;
    };
  };
  FAM.chop = function (o) {
    return function (p) {
      const pose = newPose(), e = smooth(p), B = stand(pose, lerp(0, 32, e), lerp(0.95, 0.8, e));
      const P0 = V(0.2, 1.8, 0.15), P1 = V(-0.12, 0.88, 0.42);
      [1, -1].forEach(function (s) { const sh = shoulders(B.sp, s), t = P0.clone().lerp(P1, e); t.x += s * 0.04; armIK(pose, s, sh, t, V(s * 0.6, -0.3, -0.5), FWD, FWD); });
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      if (o.tool === 'cable') pose.equip.lines = [{ a: c, b: V(0.9, 2.2, -0.4) }]; else if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0.9, 2.2, -0.4), band: true }]; else pose.equip.item = { type: 'db1', pos: c, axis: V(1, 0, 0) };
      return pose;
    };
  };

  /* ---------- loaded carries (stepping in place) ---------- */
  FAM.carry = function (o) {
    return function (p) {
      const pose = newPose(), B = stand(pose, 0, 0.91), hipC = B.hipC;
      /* stride: replace the legs */
      const ph = 2 * Math.PI * p;
      [1, -1].forEach(function (s) {
        const h = hipOf(s, hipC), z = 0.18 * Math.sin(ph) * s, lift = 0.07 * Math.max(0, Math.cos(ph) * s), a = V(s * 0.12, DIM.ankleH + lift, z);
        ikLeg(pose, s, h, a, V(0, 0.2, 1), lift > 0.005 ? a.clone().add(V(0, -0.1, 0.16)) : flatFoot(a, s, s * 0.1), UP);
      });
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), swing = 0.05 * Math.sin(ph) * s, work = !o.single || (s > 0) === (o.single === 'L');
        armIK(pose, s, sh, work ? sh.clone().add(V(s * 0.07, -0.54, swing)) : sh.clone().add(V(s * 0.06, -0.5, -swing)), V(0, 0, -1), FWD, V(-s, 0, 0));
      });
      if (o.tool === 'kb') { const h = pose.segs.handL; pose.equip.item = { type: 'kb', pos: mid(h).add(V(0, -0.1, 0)), axis: V(0, 1, 0) }; } else pose.equip.dumbbells = true;
      return pose;
    };
  };

  /* ================= text ================= */
  const T = {
    climber: { start: 'Start in a high plank with your hands under your shoulders and your body in one line.', con: ['Drive a knee in', 'Pull one knee toward your chest, then switch legs. Keep your hips low and level.'], top: ['Keep switching', 'Stay in plank with your core tight.'], ecc: ['Slow down', 'Return to a steady plank.'] },
    pjack: { start: 'Start in a high plank with your feet together.', con: ['Jump your feet out', 'Hop your feet wide, keeping your body steady.'], top: ['Feet wide', 'Hips level.'], ecc: ['Jump in', 'Bring your feet back together.'] },
    ptap: { start: 'Start in a high plank with your feet a little wider than hip width.', con: ['Tap a shoulder', 'Lift one hand and tap the opposite shoulder. Do not let your hips rock.'], top: ['Switch', 'Place it back and tap with the other hand.'], ecc: ['Reset', 'Return to a steady plank.'] },
    side: { start: 'Lie on your side with your forearm under your shoulder and your feet stacked.', con: ['Lift your hips', 'Raise your hips until your body is in a straight line from head to feet.'], top: ['Hold', 'Keep your hips high and your neck long.'], ecc: ['Lower', 'Lower your hips with control.'] },
    sidedip: { start: 'Side plank with your forearm under your shoulder.', ecc: ['Dip', 'Lower your hip toward the floor.'], top: ['Bottom', 'Barely touch down.'], con: ['Lift', 'Raise your hip back up to a straight line.'] },
    hang: { start: 'Hang from the bar with your arms straight and your shoulders pulled down.', con: ['Raise', 'Lift your knees (or legs) in front of you by curling your pelvis up. Do not swing.'], top: ['Top', 'Pause with your abs tight.'], ecc: ['Lower slowly', 'Lower with control and stop the swing.'] },
    crunch: { start: 'Lie on your back with your knees bent and your hands by your head.', con: ['Curl and twist', 'Lift your shoulders and bring your elbow toward the opposite knee.'], top: ['Squeeze', 'Pause with your side abs tight.'], ecc: ['Lower slowly', 'Lower back down slowly.'] },
    bike: { start: 'Lie on your back with your hands by your head and your legs lifted.', con: ['Pedal', 'Bring one knee in and twist your opposite elbow toward it while the other leg extends.'], top: ['Switch', 'Alternate sides in a smooth rhythm.'], ecc: ['Slow down', 'Return to the start.'] },
    rev: { start: 'Lie on your back with your knees bent over your hips and your arms by your sides.', con: ['Curl your hips', 'Use your lower abs to lift your hips off the floor. Do not swing.'], top: ['Squeeze', 'Pause at the top.'], ecc: ['Lower slowly', 'Lower your hips slowly to the start.'] },
    flutter: { start: 'Lie on your back with your legs straight and just off the floor. Press your lower back down.', con: ['Kick', 'Lift one leg higher while the other lowers, in small quick kicks.'], top: ['Keep going', 'Keep your lower back on the floor.'], ecc: ['Rest', 'Lower both legs.'] },
    vup: { start: 'Lie flat with your arms overhead and your legs straight.', con: ['Fold up', 'Raise your arms and legs together and reach for your toes.'], top: ['Top of the V', 'Balance on your hips with a long spine.'], ecc: ['Lower slowly', 'Lower back down with control.'] },
    hollow: { start: 'Lie on your back with your arms overhead.', con: ['Get hollow', 'Press your lower back down and lift your shoulders and legs a few inches.'], top: ['Hold', 'Keep your ribs down and your body tight like a banana.'], ecc: ['Release', 'Lower slowly and rest.'] },
    rtwist: { start: 'Sit leaning back with your feet lifted and your hands together in front of your chest.', con: ['Rotate', 'Turn your whole torso side to side. Keep your chest up.'], top: ['Other side', 'Do not just swing your arms.'], ecc: ['Return', 'Come back to the center.'] },
    dead: { start: 'Lie on your back with your arms up and your knees bent above your hips.', con: ['Lower opposite limbs', 'Lower one arm and the opposite leg toward the floor. Keep your lower back pressed down.'], top: ['Bottom', 'Hold briefly without arching.'], ecc: ['Return', 'Bring them back and switch sides.'] },
    bird: { start: 'Start on your hands and knees with a flat back.', con: ['Reach', 'Extend one arm forward and the opposite leg back until they are level with your back.'], top: ['Hold', 'Keep your hips square and your neck long.'], ecc: ['Return', 'Bring them back and switch sides.'] },
    donkey: { start: 'Start on your hands and knees with a flat back.', con: ['Kick back', 'Lift one knee up and back, keeping the 90-degree bend, until your thigh is level with your back.'], top: ['Squeeze', 'Squeeze your glute. Do not arch your back.'], ecc: ['Lower', 'Lower your knee with control.'] },
    hydrant: { start: 'Start on your hands and knees with a flat back.', con: ['Lift out', 'Raise one knee out to the side while keeping the knee bent.'], top: ['Squeeze', 'Keep your hips level.'], ecc: ['Lower', 'Lower with control.'] },
    bdip: { start: 'Sit on the edge with your hands beside your hips and your arms straight.', ecc: ['Lower', 'Bend your elbows and lower your hips toward the floor, keeping your back close to the bench.'], top: ['Bottom', 'Elbows at about 90 degrees.'], con: ['Press up', 'Press through your palms until your arms are straight.'] },
    ccrunch: { start: 'Kneel tall, hands by your head, holding the cable or band.', con: ['Crunch down', 'Curl your ribs toward your hips. Your hips stay still.'], top: ['Squeeze', 'Hold your abs tight.'], ecc: ['Return slowly', 'Come back up with control.'] },
    pallof: { start: 'Stand side-on to the anchor with the band at your chest.', con: ['Press out', 'Push your hands straight out in front of you. Do not let the band turn you.'], top: ['Hold', 'Arms straight, core tight.'], ecc: ['Bring in', 'Bring your hands back to your chest.'] },
    sbend: { start: 'Stand tall holding a weight in one hand.', con: ['Bend sideways', 'Lean toward the weight, bending at the waist. Do not lean forward.'], top: ['Stretch', 'Feel your side stretch.'], ecc: ['Come up', 'Use your side abs to return upright.'] },
    chop: { start: 'Stand tall with your hands together above one shoulder.', con: ['Chop down', 'Rotate and pull the weight diagonally across your body to the opposite knee.'], top: ['Finish', 'Keep your arms long and your core braced.'], ecc: ['Return', 'Bring it back with control.'] },
    carry: { start: 'Stand tall with a weight in each hand and your shoulders back.', con: ['Walk', 'Take short, steady steps. Do not lean or swing.'], top: ['Keep walking', 'Keep your ribs down and your grip tight.'], ecc: ['Stop', 'Slow down and stand tall.'] }
  };

  const H = {
    side: { start: 'Lie on your side with your forearm under your shoulder and your feet stacked.', con: 'Raise your hips until your body is in a straight line from head to feet.', top: 'Hold with your hips high, core tight and your neck long.', ecc: 'Lower your hips with control.' },
    hollow: { start: 'Lie on your back with your arms overhead and your legs straight.', con: 'Press your lower back down and lift your shoulders and legs off the floor.', top: 'Hold with your ribs down and your body tight. Breathe steadily.', ecc: 'Lower slowly and rest.' }
  };
  /* ================= rules ================= */
  rule(/^(mountain_climber|slow_mountain_climber|cross_body_mountain_climber|mountain_climber_slider)$/, 'climber', {}, 'con', T.climber, 'side');
  rule(/^plank_jack$/, 'plankJack', {}, 'con', T.pjack, 'side');
  rule(/^(plank_shoulder_tap|plank_tap|shoulder_tap)$/, 'plankTap', {}, 'con', T.ptap, 'front');
  rule(/^(side_plank|side_plank_knee|side_plank_hold)$/, 'sidePlank', {}, 'hold', H.side, 'threeq');
  rule(/^side_plank_hip_dip$/, 'sidePlank', { dynamic: true }, 'ecc', T.sidedip, 'threeq');
  rule(/^side_plank_leg_lift$/, 'sidePlank', { legLift: true }, 'con', T.side, 'threeq');
  rule(/^ring_knee_raise$/, 'hangRaise', {}, 'con', T.hang, 'side');
  rule(/^(hanging_knee_raise|captains_chair_knee_raise)$/, 'hangRaise', {}, 'con', T.hang, 'side');
  rule(/^toes_to_bar$/, 'hangRaise', { straight: true, max: 150 }, 'con', T.hang, 'side');
  rule(/^(hanging_leg_raise|captains_chair_leg_raise|hanging_l_sit)$/, 'hangRaise', { straight: true, max: 88 }, 'con', T.hang, 'side');
  rule(/^(cross_crunch|oblique_crunch|crunch_twist|elbow_to_knee_crunch)$/, 'crunchT', { twist: true }, 'con', T.crunch, 'side');
  rule(/^bicycle_crunch$/, 'crunchT', { twist: true, bike: true }, 'con', T.bike, 'side');
  rule(/^(crunch_legs_up|heel_touch_crunch|leg_up_crunch)$/, 'crunchT', { legsUp: true }, 'con', T.crunch, 'side');
  rule(/^(reverse_crunch|reverse_crunch_pulse|lying_hip_raise|leg_raise_hip_lift)$/, 'revCrunch', {}, 'con', T.rev, 'side');
  rule(/^(flutter_kick|flutter_kicks)$/, 'flutter', {}, 'con', T.flutter, 'side');
  rule(/^(scissor_kick|scissor_kicks)$/, 'flutter', { scissor: true, hi: 44 }, 'con', T.flutter, 'side');
  rule(/^v_up$/, 'vsit', {}, 'con', T.vup, 'side');
  rule(/^(boat_hold|v_sit_hold)$/, 'vsit', { max: 48, legMax: 46 }, 'hold', H.hollow, 'side');
  rule(/^(tuck_hold_floor|tuck_sit_hold)$/, 'vsit', { max: 48, tuck: true }, 'hold', H.hollow, 'side');
  rule(/^(hollow_hold|hollow_rock_hold)$/, 'vsit', { hollow: true, max: 16, legMax: 16 }, 'hold', H.hollow, 'side');
  rule(/^(russian_twist|russian_twist_bw|seated_twist)$/, 'rtwist', {}, 'con', T.rtwist, 'front');
  rule(/^(db_russian_twist|backpack_russian_twist)$/, 'rtwist', { tool: 'db1' }, 'con', T.rtwist, 'front');
  rule(/^kb_russian_twist$/, 'rtwist', { tool: 'kb' }, 'con', T.rtwist, 'front');
  rule(/^dead_bug$/, 'deadBug', {}, 'con', T.dead, 'side');
  rule(/^bird_dog$/, 'birdDog', {}, 'con', T.bird, 'side');
  rule(/^(donkey_kick|quadruped_leg_lift)$/, 'donkey', {}, 'con', T.donkey, 'side');
  rule(/^band_donkey_kick$/, 'donkey', { tool: 'band' }, 'con', T.donkey, 'side');
  rule(/^fire_hydrant$/, 'hydrant', {}, 'con', T.hydrant, 'front');
  rule(/^band_fire_hydrant$/, 'hydrant', { tool: 'band' }, 'con', T.hydrant, 'front');
  rule(/^(bench_dip|bench_dip_feet_elevated)$/, 'benchDip', { feetUp: false }, 'ecc', T.bdip, 'side');
  rule(/^cable_crunch$/, 'cableCrunch', { tool: 'cable' }, 'con', T.ccrunch, 'side');
  rule(/^band_kneeling_crunch$/, 'cableCrunch', { tool: 'band' }, 'con', T.ccrunch, 'side');
  rule(/^machine_ab_crunch$/, 'cableCrunch', { seated: true }, 'con', T.ccrunch, 'side');
  rule(/^(pallof_press|cable_pallof_press)$/, 'pallof', {}, 'con', T.pallof, 'threeq');
  rule(/^band_pallof_press$/, 'pallof', { tool: 'band' }, 'con', T.pallof, 'threeq');
  rule(/^(db_side_bend|side_bend_standing|standing_side_crunch)$/, 'sideBend', {}, 'con', T.sbend, 'front');
  rule(/^cable_side_bend$/, 'sideBend', { tool: 'cable' }, 'con', T.sbend, 'front');
  rule(/^kb_side_bend$/, 'sideBend', { tool: 'kb' }, 'con', T.sbend, 'front');
  rule(/^db_woodchop$/, 'chop', {}, 'con', T.chop, 'front');
  rule(/^cable_woodchop$/, 'chop', { tool: 'cable' }, 'con', T.chop, 'front');
  rule(/^band_woodchop$/, 'chop', { tool: 'band' }, 'con', T.chop, 'front');
  rule(/^(db_farmer_carry|kb_farmer_carry|backpack_farmer_carry|db_farmer_march)$/, 'carry', {}, 'con', T.carry, 'front');
  rule(/^(db_suitcase_carry|kb_suitcase_carry)$/, 'carry', { single: 'L' }, 'con', T.carry, 'front');

  rule(/^(mountain_climber_slow|mountain_climber_sprint|twisting_mountain_climber)$/, 'climber', {}, 'con', T.climber, 'side');
  rule(/^slow_dead_bug$/, 'deadBug', {}, 'con', T.dead, 'side');
  rule(/^slow_bicycle_crunch$/, 'crunchT', { twist: true, bike: true }, 'con', T.bike, 'side');
  rule(/^bird_dog_hold$/, 'birdDog', {}, 'hold', { start: 'Start on your hands and knees with a flat back.', con: 'Reach one arm forward and extend the opposite leg straight back.', top: 'Hold with your hips level and your back flat. Do not let your lower back sag.' }, 'side');
}
