/* STRIVON 3D: more movement-pattern families (legs, glutes, calves, jumps, steps). See fam-upper.js for the rules of the game:
   an exercise only gets an animation when its rule says the movement really is that family. Pattern-based, pending coach review. */
import { DIM, V, rad, lerp, UP, FWD, ik, spine, leg, arm, flatFoot, standingLegs } from './anims.js';

export function install(K) {
  const { FAM, rule, D, armIK, legIK, shoulders, holdTool, box: box0, mid, clamp } = K;
  /* a box with a tilt given in degrees (the lab converts it to radians) */
  const box = (cx, cy, cz, w, h, d, col, rotX) => { const b = box0(cx, cy, cz, w, h, d, col, rotX); if (rotX) b.rotDeg = true; return b; };
  const newPose = () => ({ segs: {}, joints: {}, clamped: false, equip: {} });
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hip = (s, c) => V(s * DIM.hipHalf, c.y, c.z);

  /* arms for the common holds. returns nothing, adds arm segments */
  function armsFor(pose, sp, dir, fr, hipC, o, tool) {
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), a = o.arms;
      if (a === 'goblet') armIK(pose, s, sh, hipC.clone().add(dir.clone().multiplyScalar(0.42)).add(fr.clone().multiplyScalar(0.15)).add(sp.left.clone().multiplyScalar(s * 0.05)), V(0, -1, 0), FWD, V(-s, 0, 0), dir);
      else if (a === 'hips') armIK(pose, s, sh, hipC.clone().add(sp.left.clone().multiplyScalar(s * 0.2)).add(dir.clone().multiplyScalar(0.05)), V(s, 0, -0.6), FWD, FWD);
      else if (a === 'head') armIK(pose, s, sh, sp.neck.clone().add(dir.clone().multiplyScalar(0.2)).sub(fr.clone().multiplyScalar(0.09)).add(sp.left.clone().multiplyScalar(s * 0.07)), V(s, 0.2, 0), FWD, FWD);
      else if (a === 'over') armIK(pose, s, sh, sh.clone().add(V(s * 0.06, 0.55, -0.02)), V(s, 0, -0.6), FWD, FWD, UP);
      else if (a === 'front') armIK(pose, s, sh, V(s * 0.17, sh.y, sh.z + 0.54), V(0, -1, 0), V(0, -1, 0), V(0, -1, 0), FWD);
      else armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.55, 0.03)), V(0, 0, -1), FWD, V(-s, 0, 0));
    });
    if (tool === 'dumbbells') pose.equip.dumbbells = true;
    else if (tool === 'kb') pose.equip.item = { type: 'kb', pos: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), axis: V(0, 1, 0) };
    else if (tool === 'db1') pose.equip.item = { type: 'db1', pos: hipC.clone().add(dir.clone().multiplyScalar(0.44)).add(fr.clone().multiplyScalar(0.18)), axis: dir.clone() };
    else if (tool === 'bar') pose.equip.barbell = { a: sp.neck.clone().add(sp.left.clone().multiplyScalar(0.3)).sub(fr.clone().multiplyScalar(0.08)), b: sp.neck.clone().add(sp.left.clone().multiplyScalar(-0.3)).sub(fr.clone().multiplyScalar(0.08)) };
  }
  function seatLegs(pose, seatH, spreadFn) {
    [1, -1].forEach(function (s) { const ank = V(s * spreadFn(s), DIM.ankleH, 0.34); legIK(pose, s, V(s * DIM.hipHalf, seatH, -0.12), ank, V(0, 1, 0.5), FWD, flatFoot(ank, s, s * 0.1)); });
  }

  /* ---------- leg press ---------- */
  FAM.legPress = function (o) {
    return function (p) {
      const pose = newPose(), rec = 52, r = rad(rec);
      const hipC = V(0, 0.38, -0.5), dir = V(0, Math.cos(r), -Math.sin(r)), fr = V(0, Math.sin(r), Math.cos(r));
      const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.4), FWD);
      const ax = V(0, 0.56, 0.83).normalize(), tang = V(0, 0.83, -0.56).normalize(), st = o.stance || 0.16;
      [1, -1].forEach(function (s) {
        const rest = o.single && (s > 0) !== (o.single === 'L'), d = rest ? 0.5 : lerp(0.5, 0.82, p);
        const h = V(s * DIM.hipHalf, hipC.y, hipC.z), ank = h.clone().add(ax.clone().multiplyScalar(d)).add(V(s * (st - DIM.hipHalf), 0, 0));
        ank.y += o.high ? 0.08 : 0;
        const rr = ik(h, ank, DIM.thigh, DIM.shin, V(s * 0.4, 0.3, 1)); pose.clamped = pose.clamped || rr.clamped;
        leg(pose, s, h, rr.mid, ank, ank.clone().add(tang.clone().multiplyScalar(0.19)), FWD, FWD, ax);
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, sh.clone().add(V(s * 0.12, -0.35, 0.18)), V(s * 0.5, -0.5, -0.4), FWD, FWD); });
      const dd = o.single ? 0.5 : lerp(0.5, 0.82, p), pc = V(0, 0.38, -0.5).add(ax.clone().multiplyScalar(dd + 0.1));
      pose.equip.boxes = [box(0, 0.3, -0.52, 0.5, 0.06, 0.9, 'pad', -rec / 2 + 10), box(0, pc.y, pc.z, 0.6, 0.5, 0.05, 'steel', -34), box(0, hipC.y + dir.y * 0.44 - fr.y * 0.14, hipC.z + dir.z * 0.44 - fr.z * 0.14, 0.4, 0.7, 0.07, 'pad', -rec)];
      return pose;
    };
  };

  /* ---------- seated leg extension / leg curl ---------- */
  FAM.legExt = function (o) {
    const work0 = (p) => lerp(84, -6, o.rev ? 1 - p : p);
    return function (p) {
      const pose = newPose(), q = o.rev ? 1 - p : p, B = V(0, 0.5, -0.12);
      const sp = spine(pose, B, V(0, 1, -0.06), FWD, UP, FWD);
      [1, -1].forEach(function (s) {
        const work = !o.single || (s > 0) === (o.single === 'L'), psi = rad(work ? lerp(84, -6, q) : 84);
        const h = hip(s, B), k = h.clone().add(V(0, 0, DIM.thigh)).add(V(s * 0.0, 0.0, 0)), d = V(0, -Math.sin(psi), Math.cos(psi)), ank = k.clone().add(d.clone().multiplyScalar(DIM.shin));
        leg(pose, s, h, k, ank, ank.clone().add(V(0, Math.cos(psi), Math.sin(psi)).multiplyScalar(0.18)), UP, FWD, V(0, Math.cos(psi), Math.sin(psi)));
        pose.joints['hip' + (s > 0 ? 'L' : 'R')] = h.clone();
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.2, 0.62, 0.1), V(s * 0.5, -0.3, -0.5), FWD, FWD); });
      pose.equip.boxes = [box(0, 0.45, -0.1, 0.4, 0.08, 0.5, 'pad'), box(0, 0.95, -0.2, 0.4, 0.7, 0.07, 'pad', -4)];
      if (o.machine) { const sh = pose.segs.shinL, sh2 = pose.segs.shinR; const c = o.single ? mid(o.single === 'L' ? sh : sh2) : mid(sh).add(mid(sh2)).multiplyScalar(0.5); { const q0 = rad(work0(p)), n = V(0, Math.cos(q0), Math.sin(q0)); pose.equip.boxes.push(box(0, c.y - 0.1 + n.y * 0.07, c.z + n.z * 0.07 + 0.0, 0.3, 0.07, 0.07, 'steel')); } }
      return pose;
    };
  };

  /* ---------- prone / standing leg curl ---------- */
  FAM.legCurl = function (o) {
    return function (p) {
      const pose = newPose();
      if (o.stand) {
        const hipC = V(0, 0.95, 0), sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
        [1, -1].forEach(function (s) {
          const h = hip(s, hipC), work = (s > 0) === (o.side !== 'R');
          if (!work) { const a = V(s * 0.12, DIM.ankleH, 0); const r = ik(h, a, DIM.thigh, DIM.shin, FWD); leg(pose, s, h, r.mid, a, flatFoot(a, s, s * 0.1), FWD, FWD, UP); return; }
          const th = rad(lerp(3, 100, p)), k = h.clone().add(V(0, -DIM.thigh, 0.02)), d = V(0, -Math.cos(th), -Math.sin(th)), a = k.clone().add(d.clone().multiplyScalar(DIM.shin));
          leg(pose, s, h, k, a, a.clone().add(V(0, -Math.sin(th) * 0.2 - 0.02, 0.0)).add(V(0, -0.0, -0.0)).add(V(0, 0, 0.19 * Math.cos(th))), FWD, FWD, UP);
        });
        [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.2, 1.1, 0.38), V(s * 0.3, -0.5, -0.5), FWD, FWD); });
        pose.equip.boxes = [box(0, 0.5, 0.45, 0.5, 1.0, 0.06, 'dark')];
        return pose;
      }
      /* lying face down */
      const hipC = V(0, 0.5, -0.5), sp = spine(pose, hipC, V(0, 0, 1), V(0, -1, 0), V(0, 0.3, 1), V(0, -1, 0.3));
      [1, -1].forEach(function (s) {
        const h = hip(s, hipC), work = !o.single || (s > 0) === (o.single === 'L'), th = rad(work ? lerp(2, 100, p) : 2), k = h.clone().add(V(0, 0, -DIM.thigh)), d = V(0, Math.sin(th), -Math.cos(th)), a = k.clone().add(d.clone().multiplyScalar(DIM.shin));
        leg(pose, s, h, k, a, a.clone().add(V(0, Math.cos(th) * 0.5, Math.sin(th) * 0.5).normalize().multiplyScalar(0.17)), V(0, -1, 0), V(0, -1, 0), V(0, Math.cos(th), Math.sin(th)));
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.17, 0.4, 0.55), V(s * 0.4, 0.5, -0.5), FWD, FWD); });
      pose.equip.boxes = [box(0, 0.4, -0.35, 0.34, 0.08, 1.5, 'pad'), box(0, 0.2, -0.35, 0.06, 0.4, 0.06, 'steel')];
      return pose;
    };
  };

  /* ---------- step-ups and step-downs ---------- */
  FAM.stepUp = function (o) {
    return function (p0) {
      const p = o.down ? 1 - p0 : p0, pose = newPose(), H = o.h || 0.4;
      const e = smooth(p), hy = lerp(0.93, H + 0.935, e), hz = lerp(0.0, 0.4, e), hipC = V(0, hy, hz);
      const dir = UP.clone(), fr = FWD.clone(), sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
      const lead = V(0.1, H + DIM.ankleH, 0.4), ey = smooth(p / 0.6), ez = smooth((p - 0.45) / 0.55), tr = V(-0.1, lerp(0.09, H + 0.42, ey), lerp(0.0, 0.4, ez));
      legIK(pose, 1, hip(1, hipC), lead, V(0.1, 0.3, 1), FWD, flatFoot(lead, 1, 0.1));
      const r = ik(hip(-1, hipC), tr, DIM.thigh, DIM.shin, V(0, -0.2, 1)); pose.clamped = pose.clamped || r.clamped;
      leg(pose, -1, hip(-1, hipC), r.mid, tr, tr.clone().add(V(0, -0.08 * ey, 0.19)), FWD, FWD, UP);
      armsFor(pose, sp, dir, fr, hipC, { arms: o.arms || 'sides' }, o.tool);
      if (o.tool === 'db1' || o.tool === 'kb') { /* backpack or bell held at the chest */ }
      pose.equip.boxes = [box(0, H / 2, 0.53, 0.55, H, 0.5, 'pad')];
      return pose;
    };
  };

  /* ---------- side lunge / cossack squat ---------- */
  FAM.sideLunge = function (o) {
    return function (p) {
      const pose = newPose(), deep = o.kind === 'cossack' ? 0.5 : 0.62, e = smooth(p);
      const hx = lerp(0, 0.22, e), hy = lerp(0.95, deep, e), hipC = V(hx, hy, 0);
      const dir = UP.clone(), fr = FWD.clone(), sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
      const aL = V(lerp(0.12, 0.5, smooth(p * 1.4)), DIM.ankleH, 0), aR = V(-lerp(0.12, 0.44, smooth(p * 1.4)), DIM.ankleH, 0);
      legIK(pose, 1, hip(1, hipC), aL, V(0.15, 0, 1), FWD, flatFoot(aL, 1, 0.35));
      const hr = V(hx - DIM.hipHalf, hy, 0), rr = ik(hr, aR, DIM.thigh, DIM.shin, V(0, 0, 1)); pose.clamped = pose.clamped || rr.clamped;
      const toeR = o.kind === 'cossack' ? aR.clone().add(V(-0.02, 0.14, 0.14)) : flatFoot(aR, -1, -0.15);
      leg(pose, -1, hr, rr.mid, aR, toeR, FWD, FWD, o.kind === 'cossack' ? V(-0.4, 0.9, 0.2) : UP);
      armsFor(pose, sp, dir, fr, hipC, { arms: o.arms || 'goblet' }, o.tool);
      return pose;
    };
  };

  /* ---------- single-leg squat (pistol, shrimp, box variants) ---------- */
  FAM.pistol = function (o) {
    return function (p) {
      const pose = newPose(), q = p, st = DIM.hipHalf;
      const phi = rad(lerp(3, 34, q)), psi = rad(lerp(3, o.psi || 88, q)), tau = rad(lerp(3, 38, q));
      const A0 = V(st, DIM.ankleH, 0), K = V(st, A0.y + DIM.shin * Math.cos(phi), A0.z + DIM.shin * Math.sin(phi)), Hh = V(st, K.y + DIM.thigh * Math.cos(psi), K.z - DIM.thigh * Math.sin(psi));
      const maxY = A0.y + DIM.thigh + DIM.shin - 0.02, hipC = V(0, Math.min(Hh.y, maxY), Hh.z);
      const dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
      const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.55), FWD);
      legIK(pose, 1, hip(1, hipC), A0, V(0.2, 0, 1), FWD, flatFoot(A0, 1, 0.12));
      const h2 = hip(-1, hipC), fa = V(-st, Math.max(0.2, hipC.y - 0.12), hipC.z + 0.8), r2 = ik(h2, fa, DIM.thigh, DIM.shin, V(0, 1, 0)); pose.clamped = pose.clamped || r2.clamped;
      leg(pose, -1, h2, r2.mid, fa, fa.clone().add(V(0, 0.15, 0.1)), FWD, FWD, V(0, 0.6, 0.8));
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.17, sh.y, sh.z + 0.54), V(0, -1, 0), V(0, -1, 0), V(0, -1, 0), FWD); });
      if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
      pose.equip.boxes = o.box ? [box(0, 0.22, -0.24, 0.5, 0.44, 0.4, 'pad')] : [];
      return pose;
    };
  };

  /* ---------- jumps: squat jump, tuck jump, star jump, box jump ---------- */
  FAM.jump = function (o) {
    return function (p) {
      const pose = newPose(), crouch = p <= 0.5 ? p / 0.5 * 0.8 : 0.8 * (1 - clamp((p - 0.5) / 0.22, 0, 1));
      const air = smooth((p - 0.72) / 0.28), a1 = clamp(air / 0.55, 0, 1), a2 = smooth(clamp((air - 0.35) / 0.65, 0, 1)), h = o.box ? 0.5 * a1 : 0.32 * air, zz = o.box ? 0.5 * a2 : 0;
      let hipC, dir = UP.clone(), fr = FWD.clone();
      const tuck = o.kind === 'tuck' && air > 0.3 ? (air - 0.3) / 0.7 : 0, spread = o.kind === 'star' ? air : 0;
      const sqz = crouch;
      /* hip height follows squat depth, then the jump */
      const tau = rad(lerp(3, 38, sqz));
      dir = V(0, Math.cos(tau), Math.sin(tau)); fr = V(0, -Math.sin(tau), Math.cos(tau));
      const hy = lerp(0.95, 0.62, sqz) + h - 0.05 * spread, hz = lerp(0, -0.16, sqz) + zz;
      hipC = V(0, hy, hz);
      const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.55), FWD);
      const ay = DIM.ankleH + h * (o.box ? 1 : 0.9) * 0 + (air > 0 ? h : 0);
      [1, -1].forEach(function (s) {
        const hp = hip(s, hipC);
        let ank = V(s * (0.13 + 0.22 * spread), (o.box ? DIM.ankleH + 0.5 * a1 : DIM.ankleH + h), zz);
        if (tuck > 0) ank = V(s * 0.13, hp.y - 0.5, hz + 0.22 * tuck + 0.05);
        const r = ik(hp, ank, DIM.thigh, DIM.shin, V(0, 0.3, 1)); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, hp, r.mid, ank, tuck > 0 ? ank.clone().add(V(0, -0.1, 0.17)) : flatFoot(ank, s, s * 0.15), FWD, FWD, UP);
      });
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s);
        let wr;
        if (o.kind === 'star') wr = sh.clone().add(V(s * 0.38 * air + s * 0.0, lerp(-0.2, 0.36, air), lerp(0.1, 0, air) * (1 - air) - 0.1 * sqz * (1 - air)));
        else wr = sh.clone().add(V(s * 0.05, lerp(-0.5, 0.52, air) + 0.0, lerp(0.05, 0, air) - 0.22 * sqz * (1 - air)));
        armIK(pose, s, sh, wr, V(s * 0.3, -0.3, -1), FWD, V(-s, 0, 0), V(0, wr.y > sh.y ? 1 : -1, 0));
      });
      pose.equip.boxes = o.box ? [box(0, 0.25, 0.6, 0.6, 0.5, 0.5, 'pad')] : [];
      return pose;
    };
  };

  /* ---------- jumping jack ---------- */
  FAM.jack = function (o) {
    return function (p) {
      const pose = newPose(), hop = o.low ? 0 : 0.05 * Math.sin(Math.PI * p), hipC = V(0, lerp(0.95, 0.85, p) + hop, 0);
      const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
      [1, -1].forEach(function (s) {
        const hp = hip(s, hipC), ank = V(s * lerp(0.12, 0.4, p), DIM.ankleH + hop, 0), r = ik(hp, ank, DIM.thigh, DIM.shin, V(s * 0.3, 0, 1)); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, hp, r.mid, ank, flatFoot(ank, s, s * 0.35), FWD, FWD, UP);
        const sh = shoulders(sp, s), th = rad(lerp(8, o.seal ? 90 : 165, p)), R = 0.55;
        const wr = o.seal ? sh.clone().add(V(s * 0.0, 0.02, R * Math.sin(th) * 0 + 0.0)).add(V(0, 0, 0)).add(V(-s * 0.15 * (1 - p) + 0, 0, 0.0)).add(V(s * R * 0.2 * 0, 0, 0)).add(V(0, 0, 0)) : sh.clone().add(V(s * R * Math.sin(th), -R * Math.cos(th), 0.0));
        const w2 = o.seal ? sh.clone().add(V(s * lerp(-0.06, 0.04, p), -0.02 + 0 * p, lerp(0.5, 0.4, p))) : wr;
        armIK(pose, s, sh, w2, o.seal ? V(0, -1, -0.3) : V(s * 0.4, 0, -1), FWD, FWD, V(0, 1, 0));
      });
      return pose;
    };
  };

  /* ---------- alternating knee drives: high knees, butt kicks, marching, sprint in place ---------- */
  FAM.march = function (o) {
    return function (p) {
      const pose = newPose(), seat = o.seated, sH = seat ? 0.5 : 0.95, hipC = V(0, sH, seat ? -0.12 : 0);
      const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
      const liftL = Math.sin(Math.PI * clamp(2 * p, 0, 1)), liftR = Math.sin(Math.PI * clamp(2 * p - 1, 0, 1));
      [1, -1].forEach(function (s) {
        const hp = hip(s, hipC), l = s > 0 ? liftL : liftR;
        let ank, pole = V(0, 0.2, 1);
        if (seat) { ank = V(s * 0.16, DIM.ankleH + 0.0 + 0.0, 0.34); const k = V(s * 0.1, 0.5 + 0.27 * l, 0.3); const dd = ank.clone(); const rr = ik(hp, V(s * 0.16, DIM.ankleH + 0.2 * l, 0.34 - 0.0 * l), DIM.thigh, DIM.shin, V(0, 1, 0.5)); leg(pose, s, hp, rr.mid, V(s * 0.16, DIM.ankleH + 0.2 * l, 0.34), V(s * 0.16, DIM.ankleH + 0.2 * l - 0.0, 0.52), FWD, FWD, UP); return; }
        if (o.kind === 'butt') ank = V(s * 0.12, lerp(DIM.ankleH, hp.y - 0.25, l), lerp(0, -0.42, l)), pole = V(0, -0.3, 1);
        else ank = V(s * 0.12, lerp(DIM.ankleH, hp.y - 0.46, l), lerp(0, 0.2, l));
        const r = ik(hp, ank, DIM.thigh, DIM.shin, pole); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, hp, r.mid, ank, l > 0.2 ? ank.clone().add(V(0, -0.12, 0.15)) : flatFoot(ank, s, s * 0.1), FWD, FWD, UP);
      });
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s), l = s > 0 ? liftR : liftL, a = rad(40 * (l * 2 - 1 > 0 ? 1 : 1) * (l - 0.0) - 20 * (1 - l));
        const d1 = V(s * 0.1, -Math.cos(a), Math.sin(a)).normalize(), el = sh.clone().add(d1.clone().multiplyScalar(DIM.uarm));
        const w = a + rad(95), d2 = V(s * 0.05, -Math.cos(w), Math.sin(w)).normalize(), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
        arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, Math.sin(a), Math.cos(a)), V(0, Math.sin(w), Math.cos(w)), V(0, Math.sin(w), Math.cos(w)));
      });
      if (seat) pose.equip.boxes = [box(0, 0.45, -0.12, 0.45, 0.08, 0.5, 'pad')];
      return pose;
    };
  };

  /* ---------- kettlebell / dumbbell swing, pull-through ---------- */
  FAM.swing = function (o) {
    return function (p) {
      const pose = newPose(), e = smooth(p), tau = rad(lerp(62, 3, e)), hipZ = lerp(-0.3, 0, e), hipY = lerp(0.76, 0.95, e), hipC = V(0, hipY, hipZ);
      const dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau)), sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6), FWD);
      [1, -1].forEach(function (s) { const a = V(s * 0.16, DIM.ankleH, 0); legIK(pose, s, hip(s, hipC), a, V(0, 0.2, 1), FWD, flatFoot(a, s, s * 0.2)); });
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s), low = sh.clone().add(V(-s * 0.14, -0.5, -0.12));
        const hi = o.kind === 'pull' ? sh.clone().add(V(s * 0.05, -0.54, 0.08)) : V(s * 0.05, sh.y - 0.12, sh.z + 0.5);
        const wr = low.clone().lerp(hi, e * e * (o.kind === 'pull' ? 1 : 1)); wr.y = Math.max(wr.y, 0.3);
        armIK(pose, s, sh, wr, V(s * 0.3, 0, -1), FWD, V(-s, 0, 0));
      });
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      if (o.tool === 'cable') pose.equip.lines = [{ a: c, b: V(0, 0.15, -0.9) }];
      else if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0, 0.15, -0.9), band: true }];
      else if (o.tool === 'db1') pose.equip.item = { type: 'db1', pos: c, axis: V(1, 0, 0) };
      else pose.equip.item = { type: 'kb', pos: c.clone().add(V(0, -0.08, 0)), axis: V(0, 1, 0) };
      return pose;
    };
  };

  /* ---------- single-leg Romanian deadlift ---------- */
  FAM.slRdl = function (o) {
    return function (p) {
      const pose = newPose(), e = smooth(p), tau = rad(lerp(3, 78, e)), hipC = V(0, lerp(0.95, 0.9, e) , lerp(0, -0.04, e));
      const dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau)), sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6), FWD);
      const sup = V(DIM.hipHalf, DIM.ankleH, 0);
      const rs = ik(hip(1, hipC), sup, DIM.thigh, DIM.shin, V(0, 0, 1)); pose.clamped = pose.clamped || rs.clamped;
      leg(pose, 1, hip(1, hipC), rs.mid, sup, flatFoot(sup, 1, 0.1), FWD, FWD, UP);
      const b = rad(lerp(3, 76, e)), h2 = hip(-1, hipC), d = V(0, -Math.cos(b), -Math.sin(b)), k = h2.clone().add(d.clone().multiplyScalar(DIM.thigh)), a = k.clone().add(d.clone().multiplyScalar(DIM.shin));
      if (o.kick) { a.y = Math.max(a.y, 0.09); }
      leg(pose, -1, h2, k, a, a.clone().add(V(0, -0.05 * Math.cos(b), 0.18 * Math.cos(b))).add(V(0, 0.1 * Math.sin(b), 0)), FWD, FWD, UP);
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s);
        if (o.arms === 'head') { armsFor(pose, sp, dir, fr, hipC, { arms: 'head' }); return; }
        armIK(pose, s, sh, V(s * (o.tool === 'bar' ? 0.22 : 0.1), Math.max(0.3, sh.y - 0.55), sh.z + 0.02), V(0, 0, -1), FWD, o.tool === 'bar' ? FWD : V(-s, 0, 0), V(0, -1, 0));
      });
      if (o.arms !== 'head') { if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) }; else if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), axis: V(0, 1, 0) }; else if (o.tool === 'db1') pose.equip.item = { type: 'db1', pos: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), axis: V(0, 1, 0) }; else if (o.tool === 'dumbbells') pose.equip.dumbbells = true; }
      return pose;
    };
  };

  /* ---------- sumo deadlift and other wide-stance pulls ---------- */
  FAM.sumo = function (o) {
    return function (p) {
      const pose = newPose(), q = 1 - p, tau = rad(lerp(3, 40, q)), hipZ = lerp(0, -0.16, q), hipY = lerp(0.9, 0.55, q), hipC = V(0, hipY, hipZ);
      const dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau)), sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6), FWD);
      [1, -1].forEach(function (s) { const a = V(s * 0.3, DIM.ankleH, 0); legIK(pose, s, hip(s, hipC), a, V(s * 0.5, 0, 1), FWD, flatFoot(a, s, s * 0.6)); });
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s), wr = V(s * (o.tool === 'bar' ? 0.2 : 0.1), Math.max(0.22, sh.y - 0.5), sh.z + 0.02);
        armIK(pose, s, sh, wr, V(0, 0, -1), FWD, o.tool === 'bar' ? FWD : V(-s, 0, 0), V(0, -1, 0));
      });
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) };
      else if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: c, axis: V(0, 1, 0) };
      else pose.equip.dumbbells = true;
      return pose;
    };
  };

  /* ---------- hip abduction / adduction, seated ---------- */
  FAM.hipAbd = function (o) {
    return function (p) {
      const pose = newPose(), q = o.rev ? 1 - p : p, B = V(0, 0.5, -0.12), sp = spine(pose, B, V(0, 1, -0.06), FWD, UP, FWD);
      [1, -1].forEach(function (s) { const ank = V(s * lerp(0.16, 0.42, q), DIM.ankleH, 0.34); legIK(pose, s, hip(s, B), ank, V(s * 0.5, 1, 0.5), FWD, flatFoot(ank, s, s * (0.1 + 0.4 * q))); });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.25, 0.6, 0.15), V(s * 0.5, -0.3, -0.5), FWD, FWD); });
      pose.equip.boxes = [box(0, 0.45, -0.1, 0.4, 0.08, 0.5, 'pad'), box(0, 0.95, -0.2, 0.4, 0.7, 0.07, 'pad', -4)];
      if (o.band) { pose.equip.lines = [{ a: pose.joints.kneeL, b: pose.joints.kneeR, band: true }]; }
      return pose;
    };
  };

  /* ---------- standing kickback / side leg raise (cable, band, machine) ---------- */
  FAM.standKick = function (o) {
    return function (p) {
      const pose = newPose(), lean = 16, t = rad(lean), hipC = V(0, 0.95, 0), dir = V(0, Math.cos(t), Math.sin(t)), fr = V(0, -Math.sin(t), Math.cos(t));
      const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
      [1, -1].forEach(function (s) {
        const hp = hip(s, hipC), work = s > 0;
        if (!work) { const a = V(s * 0.12, DIM.ankleH, 0); const r = ik(hp, a, DIM.thigh, DIM.shin, FWD); leg(pose, s, hp, r.mid, a, flatFoot(a, s, s * 0.1), FWD, FWD, UP); return; }
        const a = rad(lerp(2, o.dir === 'side' ? 38 : 32, p)), d = o.dir === 'side' ? V(Math.sin(a), -Math.cos(a), 0) : V(0, -Math.cos(a), -Math.sin(a));
        const L = DIM.thigh + DIM.shin - 0.012, k = hp.clone().add(d.clone().multiplyScalar(DIM.thigh)), an = hp.clone().add(d.clone().multiplyScalar(L)), kk = hp.clone().add(d.clone().multiplyScalar(DIM.thigh * L / (DIM.thigh + DIM.shin) * 0 + DIM.thigh));
        const r = ik(hp, an, DIM.thigh, DIM.shin, FWD);
        leg(pose, s, hp, r.mid, an, an.clone().add(V(0, -0.06, 0.18)), FWD, FWD, UP);
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.2, 1.1, 0.36), V(s * 0.3, -0.5, -0.5), FWD, FWD); });
      const an = pose.segs.footL.a;
      if (o.tool === 'cable') pose.equip.lines = [{ a: an, b: V(0.1, 0.15, o.dir === 'side' ? 0.0 : -1.0) }];
      else if (o.tool === 'band') pose.equip.lines = [{ a: an, b: V(0.1, 0.15, o.dir === 'side' ? 0.0 : -1.0), band: true }];
      pose.equip.boxes = [box(0, 0.5, 0.42, 0.5, 1.0, 0.06, 'dark')];
      return pose;
    };
  };

  /* ---------- seated calf raise (knees bent) ---------- */
  FAM.seatCalf = function (o) {
    return function (p) {
      const pose = newPose(), up = 0.1 * p, B = V(0, 0.5, -0.12), sp = spine(pose, B, V(0, 1, -0.04), FWD, UP, FWD);
      [1, -1].forEach(function (s) {
        const h = hip(s, B), ay = DIM.ankleH + up, az = 0.5, an = V(s * 0.1, ay, az), kr = ik(h, an, DIM.thigh, DIM.shin, V(0, 1, 0.2)), k = kr.mid, toe = V(s * 0.1, 0.02, az + Math.sqrt(Math.max(0.0001, 0.19 * 0.19 - (ay - 0.02) * (ay - 0.02))));
        leg(pose, s, h, k, an, toe, UP, FWD, UP);
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.15, 0.66, 0.25), V(s * 0.3, -0.5, -0.5), FWD, FWD); });
      pose.equip.boxes = [box(0, 0.45, -0.12, 0.4, 0.08, 0.5, 'pad')];
      if (o.tool === 'dumbbells') pose.equip.boxes.push(box(0, 0.64, 0.28, 0.3, 0.05, 0.1, 'dark'));
      return pose;
    };
  };

  /* ---------- prone back-extension family: superman, cobra, reverse angel, T/Y/W raises ---------- */
  FAM.prone = function (o) {
    return function (p) {
      const pose = newPose(), psi = rad(o.chest === 0 ? 0 : lerp(2, o.chest || 28, p)), hipC = V(0, 0.13, -0.1);
      const dir = V(0, Math.sin(psi), Math.cos(psi)), fr = V(0, -Math.cos(psi), Math.sin(psi));
      const sp = spine(pose, hipC, dir, fr, dir.clone().add(V(0, 0.15, 0)).normalize(), V(0, -1, 0.2));
      [1, -1].forEach(function (s) {
        const h = hip(s, hipC), b = rad(o.legs ? lerp(0, o.legs, p) : 0), d = V(0, Math.sin(b), -Math.cos(b)), L = DIM.thigh + DIM.shin - 0.01;
        const a = h.clone().add(d.clone().multiplyScalar(L)); a.y = Math.max(a.y, 0.09);
        const r = ik(h, a, DIM.thigh, DIM.shin, V(0, 1, 0));
        leg(pose, s, h, r.mid, a, a.clone().add(V(0, -0.02, -0.19)), V(0, -1, 0), V(0, -1, 0), UP);
      });
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s), lift = o.lift === 0 ? 0 : 0.28 * p, a = o.arms;
        let wr, pole = V(s * 0.6, 0.5, -0.5);
        if (a === 'T') wr = sh.clone().add(V(s * 0.5, lift * 0.6, 0));
        else if (a === 'Y') wr = sh.clone().add(V(s * 0.28, lift * 0.6, 0.44));
        else if (a === 'W') { wr = sh.clone().add(V(s * 0.28, lift * 0.5, 0.1)); pole = V(s * 0.6, 0.2, -1); }
        else if (a === 'head') wr = sh.clone().add(dir.clone().multiplyScalar(0.2)).add(V(s * 0.06, 0.0, 0)).add(fr.clone().multiplyScalar(-0.12));
        else if (a === 'cobra') wr = V(s * 0.2, 0.04, sh.z - 0.02);
        else if (a === 'back') wr = hipC.clone().add(V(s * 0.17, 0.08, -0.05));
        else wr = sh.clone().add(V(s * 0.08, lift * 0.5, 0.5));
        if (wr.y < 0.11) wr.y = 0.11;
        armIK(pose, s, sh, wr, pole, FWD, V(0, -1, 0), a === 'T' || a === 'Y' ? V(0, 0, 1) : null);
      });
      pose.equip.boxes = [];
      return pose;
    };
  };

  /* ================= text ================= */
  const TX3 = {
    lpress: { start: 'Sit back with your feet flat on the platform, knees bent to about 90 degrees.', con: ['Press', 'Push the platform away with your whole foot. Do not lock out your knees.'], top: ['Top position', 'Legs almost straight, knees soft.'], ecc: ['Lower slowly', 'Bring the platform back until your knees are bent. Keep your lower back on the pad.'] },
    lext: { start: 'Sit tall with your knees bent and the pad above your ankles.', con: ['Extend', 'Straighten your knees and lift the pad until your legs are almost straight.'], top: ['Squeeze', 'Squeeze your thighs for a second.'], ecc: ['Lower slowly', 'Let your legs bend back down under control.'] },
    lcurl: { start: 'Lie face down with your legs straight and the pad just above your heels.', con: ['Curl', 'Bend your knees and bring your heels toward your glutes.'], top: ['Squeeze', 'Squeeze the back of your thighs.'], ecc: ['Lower slowly', 'Straighten your legs slowly without letting your hips lift.'] },
    scurl: { start: 'Stand tall, holding on for balance, working leg straight down.', con: ['Curl', 'Bend your knee and bring your heel toward your glute. Keep your thigh still.'], top: ['Squeeze', 'Squeeze the back of your thigh.'], ecc: ['Lower slowly', 'Lower your foot back to the start.'] },
    step: { start: 'Stand in front of the box with one foot on top of it.', con: ['Step up', 'Push through the heel of the foot on the box and stand up tall.'], top: ['Top position', 'Stand tall on the box with your hips under you.'], ecc: ['Lower slowly', 'Step back down under control. Do not drop.'] },
    stepdown: { start: 'Stand tall on the box.', ecc: ['Step down', 'Lower yourself slowly until the other heel touches the floor.'], top: ['Light tap', 'Touch down gently.'], con: ['Come back up', 'Push back up through the heel on the box.'] },
    slunge: { start: 'Stand with your feet together.', con: ['Step wide and sit', 'Step to the side and sit your hips back over that leg. The other leg stays straight.'], top: ['Bottom position', 'Chest up, whole foot on the floor.'], ecc: ['Push back', 'Push off the bent leg and return to the start.'] },
    pist: { start: 'Stand on one leg with the other leg extended in front and your arms forward.', ecc: ['Sit down', 'Lower slowly on one leg. Keep your whole foot on the floor and your chest up.'], top: ['Bottom position', 'Pause as deep as you can control.'], con: ['Stand up', 'Drive through your heel and stand back up.'] },
    jump: { start: 'Stand tall with your feet about shoulder width apart.', con: ['Jump', 'Sit into a quarter squat, then jump up as high as you can, swinging your arms.'], top: ['In the air', 'Stretch out tall.'], ecc: ['Land softly', 'Land on the balls of your feet, then sink into a soft squat.'] },
    jack: { start: 'Stand with your feet together and your arms by your sides.', con: ['Open up', 'Jump your feet out wide and swing your arms overhead.'], top: ['Open position', 'Feet wide, arms overhead.'], ecc: ['Close', 'Jump your feet back together and lower your arms.'] },
    march: { start: 'Stand tall with a relaxed upper body.', con: ['Drive your knees', 'Lift one knee, then the other, swinging your opposite arm.'], top: ['Keep going', 'Stay light on your feet.'], ecc: ['Settle', 'Slow down and return to standing.'] },
    swing: { start: 'Hinge forward with the weight between your legs and your back flat.', con: ['Snap your hips', 'Drive your hips forward and let the weight swing up to chest height. Your arms stay loose.'], top: ['Top position', 'Stand tall, glutes tight, weight floating at chest height.'], ecc: ['Swing back', 'Let the weight fall and hinge your hips back.'] },
    pullthru: { start: 'Hinge forward with the cable between your legs and your back flat.', con: ['Stand tall', 'Drive your hips forward and squeeze your glutes. Your arms stay straight.'], top: ['Squeeze', 'Stand tall, glutes tight.'], ecc: ['Hinge back', 'Push your hips back and let the cable pull your hands between your legs.'] },
    slrdl: { start: 'Stand on one leg with a soft knee, weight in your hands.', ecc: ['Hinge', 'Tip forward from the hips while your free leg reaches back. Keep your back flat.'], top: ['Stretch', 'Stop when your torso is about level.'], con: ['Stand up', 'Squeeze your glute and stand back up.'] },
    sumo: { start: 'Wide stance, toes out, hips low and back flat, hands inside your knees.', con: ['Stand up', 'Push the floor apart with your feet and stand tall.'], top: ['Lockout', 'Squeeze your glutes at the top.'], ecc: ['Lower', 'Hinge back down with control.'] },
    abd: { start: 'Sit tall with your knees together.', con: ['Open', 'Press your knees out against the pads.'], top: ['Squeeze', 'Hold briefly with your glutes tight.'], ecc: ['Close slowly', 'Bring your knees back together with control.'] },
    kick: { start: 'Stand tall, holding on for balance, with a light lean.', con: ['Kick', 'Keep your leg straight and push it back (or out) using your glute.'], top: ['Squeeze', 'Pause with your glute tight. Do not arch your back.'], ecc: ['Return', 'Bring your leg back to the start.'] },
    calf: { start: 'Sit with the weight on your knees and the balls of your feet on the floor.', con: ['Rise up', 'Lift your heels as high as you can.'], top: ['Top position', 'Squeeze your calves.'], ecc: ['Lower slowly', 'Lower your heels all the way down for a full stretch.'] },
    prone: { start: 'Lie face down with your arms extended and your legs straight.', con: ['Lift', 'Lift your chest, arms and legs off the floor by squeezing your back and glutes.'], top: ['Hold', 'Keep your neck long and look at the floor.'], ecc: ['Lower slowly', 'Lower down with control.'] }
  };

  /* ================= rules ================= */
  rule(/^(leg_press|leg_press_narrow_feet)$/, 'legPress', { stance: 0.1 }, 'con', TX3.lpress, 'side');
  rule(/^(leg_press_wide_feet)$/, 'legPress', { stance: 0.3 }, 'con', TX3.lpress, 'side');
  rule(/^leg_press_high_feet$/, 'legPress', { high: true }, 'con', TX3.lpress, 'side');
  rule(/^single_leg_press$/, 'legPress', { single: 'L' }, 'con', TX3.lpress, 'side');
  rule(/^leg_extension$/, 'legExt', { machine: true }, 'con', TX3.lext, 'side');
  rule(/^single_leg_leg_extension$/, 'legExt', { machine: true, single: 'L' }, 'con', TX3.lext, 'side');
  rule(/^(seated_leg_extension_bw|band_leg_extension|cable_leg_extension_seated)$/, 'legExt', {}, 'con', TX3.lext, 'side');
  rule(/^(prone_leg_curl|leg_curl)$/, 'legCurl', {}, 'con', TX3.lcurl, 'side');
  rule(/^single_leg_machine_curl$/, 'legCurl', { single: 'L' }, 'con', TX3.lcurl, 'side');
  rule(/^seated_leg_curl$/, 'legExt', { rev: true, machine: true }, 'con', TX3.lcurl, 'side');
  rule(/^(cable_leg_curl_standing|standing_leg_curl_machine)$/, 'legCurl', { stand: true }, 'con', TX3.scurl, 'side');
  rule(/^butt_kicks$/, 'march', { kind: 'butt' }, 'con', TX3.march, 'side');
  rule(/^(high_knees|march_in_place|sprint_in_place|running_man|fast_feet)$/, 'march', {}, 'con', TX3.march, 'side');
  rule(/^seated_march$/, 'march', { seated: true }, 'con', TX3.march, 'side');
  rule(/^(step_up|db_step_up_weighted|backpack_step_up|barbell_step_up|step_up_knee_drive)$/, 'stepUp', {}, 'con', TX3.step, 'side');
  rule(/^step_down_chair$/, 'stepUp', { down: true }, 'ecc', TX3.stepdown, 'side');
  rule(/^(lateral_lunge|db_lateral_lunge|backpack_lateral_lunge|kb_goblet_lateral_lunge|side_lunge_balance)$/, 'sideLunge', { kind: 'lat', arms: 'hips' }, 'ecc', TX3.slunge, 'front');
  rule(/^(cossack_squat|db_cossack_squat|kb_goblet_cossack)$/, 'sideLunge', { kind: 'cossack', arms: 'goblet' }, 'ecc', TX3.slunge, 'front');
  rule(/^(pistol_squat|shrimp_squat|dragon_squat|skater_squat|skater_squat_bw|single_leg_chair_squat)$/, 'pistol', {}, 'ecc', TX3.pist, 'side');
  rule(/^(box_pistol_squat|single_leg_box_squat|pistol_squat_assisted|db_pistol_assisted)$/, 'pistol', { box: true, psi: 80 }, 'ecc', TX3.pist, 'side');
  rule(/^(jump_squat|squat_jump_stick|pop_squat|db_squat_jump|squat_punch)$/, 'jump', {}, 'con', TX3.jump, 'side');
  rule(/^tuck_jump$/, 'jump', { kind: 'tuck' }, 'con', TX3.jump, 'side');
  rule(/^star_jump$/, 'jump', { kind: 'star' }, 'con', TX3.jump, 'front');
  rule(/^(box_jump|box_jump_step)$/, 'jump', { box: true }, 'con', TX3.jump, 'side');
  rule(/^(jumping_jack|cross_jack|scissor_jacks)$/, 'jack', {}, 'con', TX3.jack, 'front');
  rule(/^low_impact_jack$/, 'jack', { low: true }, 'con', TX3.jack, 'front');
  rule(/^seal_jack$/, 'jack', { seal: true }, 'con', TX3.jack, 'front');
  rule(/^(kb_swing|backpack_swing|kb_single_arm_swing|db_swing)$/, 'swing', {}, 'con', TX3.swing, 'side');
  rule(/^(cable_pull_through|cable_pullthrough_single_leg)$/, 'swing', { kind: 'pull', tool: 'cable' }, 'con', TX3.pullthru, 'side');
  rule(/^(band_pull_through|band_deadlift)$/, 'swing', { kind: 'pull', tool: 'band' }, 'con', TX3.pullthru, 'side');
  rule(/^(single_leg_rdl|db_single_leg_rdl|db_kickstand_rdl)$/, 'slRdl', { tool: D }, 'ecc', TX3.slrdl, 'side');
  rule(/^(kb_single_leg_rdl|backpack_single_leg_rdl)$/, 'slRdl', { tool: 'kb' }, 'ecc', TX3.slrdl, 'side');
  rule(/^barbell_single_leg_rdl$/, 'slRdl', { tool: 'bar' }, 'ecc', TX3.slrdl, 'side');
  rule(/^single_leg_good_morning$/, 'slRdl', { arms: 'head' }, 'ecc', TX3.slrdl, 'side');
  rule(/^barbell_sumo_deadlift$/, 'sumo', { tool: 'bar' }, 'con', TX3.sumo, 'front');
  rule(/^kb_sumo_deadlift$/, 'sumo', { tool: 'kb' }, 'con', TX3.sumo, 'front');
  rule(/^db_sumo_deadlift$/, 'sumo', {}, 'con', TX3.sumo, 'front');
  rule(/^hip_abduction_machine$/, 'hipAbd', {}, 'con', TX3.abd, 'front');
  rule(/^(hip_adduction_machine)$/, 'hipAbd', { rev: true }, 'con', TX3.abd, 'front');
  rule(/^band_seated_abduction$/, 'hipAbd', { band: true }, 'con', TX3.abd, 'front');
  rule(/^(standing_kickback|glute_kickback_machine|cable_glute_kickback|band_glute_kickback|band_standing_hip_extension)$/, 'standKick', { tool: 'cable' }, 'con', TX3.kick, 'side');
  rule(/^(cable_hip_abduction|abductor_standing)$/, 'standKick', { dir: 'side', tool: 'cable' }, 'con', TX3.kick, 'front');
  rule(/^(seated_calf_raise_machine|seated_calf_raise_bw|machine_seated_leg_press_calf)$/, 'seatCalf', {}, 'con', TX3.calf, 'side');
  rule(/^seated_db_calf_raise$/, 'seatCalf', { tool: 'dumbbells' }, 'con', TX3.calf, 'side');
  rule(/^(superman|superman_pulse|superman_pull_back)$/, 'prone', { legs: 24, chest: 26 }, 'con', TX3.prone, 'side');
  rule(/^(floor_back_extension|machine_back_extension)$/, 'prone', { arms: 'head', chest: 28 }, 'con', TX3.prone, 'side');
  rule(/^(cobra_hold|cobra_lift)$/, 'prone', { arms: 'cobra', chest: 34, lift: 0 }, 'con', TX3.prone, 'side');
  rule(/^(prone_i_raise|reverse_angel_hold)$/, 'prone', { chest: 14 }, 'con', TX3.prone, 'side');
  rule(/^prone_t_raise$/, 'prone', { arms: 'T', chest: 14 }, 'con', TX3.prone, 'front');
  rule(/^prone_y_raise$/, 'prone', { arms: 'Y', chest: 14 }, 'con', TX3.prone, 'front');
  rule(/^prone_w_raise$/, 'prone', { arms: 'W', chest: 14 }, 'con', TX3.prone, 'front');

  /* ---- more variants of the squat / lunge / hinge / bridge / calf / shrug patterns ---- */
  const HOLDSQ = { start: 'Stand with your feet about shoulder-width apart.', con: 'Sit down into a squat until your thighs are about parallel to the floor.', top: 'Hold the position. Keep your chest up, heels down and knees over your toes.' };
  const HOLDDEEP = { start: 'Stand with your feet a bit wider than your hips, toes turned out slightly.', con: 'Sit down as deep as you comfortably can.', top: 'Hold the deep squat with your chest up and heels flat. Stop if your heels lift or your back rounds.' };
  const HOLDBR = { start: 'Lie on your back with your knees bent and feet flat on the floor.', con: 'Lift your hips until your body makes a straight line from shoulders to knees.', top: 'Hold with your glutes squeezed. Do not arch your lower back.' };
  rule(/^squat_hold$/, 'squatV', {}, 'hold', HOLDSQ, 'side');
  rule(/^deep_squat_hold$/, 'squatV', { depth: 1.1, stance: 0.16, yaw: 0.3 }, 'hold', HOLDDEEP, 'side');
  rule(/^sit_to_stand$/, 'squatV', { depth: 0.8 }, 'ecc', K.TX.squat, 'side');
  rule(/^(db_front_squat)$/, 'squatV', { arms: 'front', tool: D }, 'ecc', K.TX.squat, 'side');
  rule(/^smith_machine_squat$/, 'squatV', { arms: 'back', tool: 'bar' }, 'ecc', K.TX.squat, 'side');
  rule(/^(smith_front_squat|barbell_squat_pause_front)$/, 'squatV', { arms: 'front', tool: 'bar' }, 'ecc', K.TX.squat, 'side');
  rule(/^(backpack_squat|backpack_goblet_squat|backpack_pause_squat)$/, 'squatV', { arms: 'goblet', tool: 'db1' }, 'ecc', K.TX.squat, 'side');
  rule(/^db_box_squat$/, 'squatV', { arms: 'sides', tool: D }, 'ecc', K.TX.squat, 'side');
  rule(/^tempo_lunge$/, 'lunge', { kind: 'fwd', arms: 'hips' }, 'ecc', K.TX.lunge, 'side');
  rule(/^(walking_lunge|db_walking_lunge_stationary)$/, 'lunge', { kind: 'fwd', arms: 'hips' }, 'ecc', K.TX.lunge, 'side');
  rule(/^db_walking_lunge$/, 'lunge', { kind: 'fwd', arms: 'sides', tool: D }, 'ecc', K.TX.lunge, 'side');
  rule(/^barbell_walking_lunge$/, 'lunge', { kind: 'fwd', arms: 'back', tool: 'bar' }, 'ecc', K.TX.lunge, 'side');
  rule(/^smith_lunge$/, 'lunge', { kind: 'fwd', arms: 'back', tool: 'bar' }, 'ecc', K.TX.lunge, 'side');
  rule(/^smith_split_squat$/, 'lunge', { kind: 'split', arms: 'back', tool: 'bar' }, 'ecc', K.TX.lunge, 'side');
  rule(/^db_deficit_reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'sides', tool: D }, 'ecc', K.TX.lunge, 'side');
  rule(/^smith_rdl$/, 'hinge', { kind: 'rdl', tool: 'bar' }, 'ecc', K.TX.hinge, 'side');
  rule(/^smith_machine_good_morning$/, 'hinge', { kind: 'rdl', arms: 'back', tool: 'bar' }, 'ecc', K.TX.hinge, 'side');
  rule(/^backpack_good_morning$/, 'hinge', { kind: 'rdl', arms: 'head' }, 'ecc', K.TX.hinge, 'side');
  rule(/^backpack_rdl$/, 'hinge', { kind: 'rdl', tool: 'db1' }, 'ecc', K.TX.hinge, 'side');
  rule(/^backpack_deadlift$/, 'hinge', { kind: 'deadlift', tool: 'db1' }, 'con', K.TX.deadlift, 'side');
  rule(/^backpack_hip_thrust$/, 'bridge', { bench: true, tool: 'db1' }, 'con', K.TX.bridge, 'side');
  rule(/^smith_hip_thrust$/, 'bridge', { bench: true, tool: 'bar' }, 'con', K.TX.bridge, 'side');
  rule(/^glute_bridge_hold$/, 'bridge', {}, 'hold', HOLDBR, 'side');
  rule(/^hip_thrust_hold_core$/, 'bridge', { bench: true }, 'hold', HOLDBR, 'side');
  rule(/^smith_calf_raise$/, 'calfRaise', { tool: 'bar' }, 'con', K.TX.calf, 'side');
  rule(/^supported_calf_raise$/, 'calfRaise', {}, 'con', K.TX.calf, 'side');
  rule(/^(bar_shrug|smith_shrug)$/, 'shrug', { tool: 'bar' }, 'con', K.TX.shrug, 'front');
}
