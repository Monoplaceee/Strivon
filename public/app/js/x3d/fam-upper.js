/* STRIVON 3D: more movement-pattern families (upper body): machine/cable presses, flys, lying extensions, pullovers,
   straight-arm pulldowns, kickbacks, seated/preacher/incline curls, seated rows and one-arm rows.
   Same rules as families.js: an exercise only gets an animation when the rule says its movement really is that family.
   These are pattern-based approximations until a coach reviews them. */
import { DIM, V, rad, lerp, UP, FWD, ik, spine, leg, arm, flatFoot, standingLegs } from './anims.js';

export function install(K) {
  const { FAM, rule, D, armIK, legIK, shoulders, holdTool, box: box0, mid, clamp, lyingBase, lyingBoxes } = K;
  /* a box with a tilt given in degrees (the lab converts it to radians) */
  const box = (cx, cy, cz, w, h, d, col, rotX) => { const b = box0(cx, cy, cz, w, h, d, col, rotX); if (rotX) b.rotDeg = true; return b; };
  const newPose = () => ({ segs: {}, joints: {}, clamped: false, equip: {} });
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hands = (pose) => mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);

  /* ----- shared bases ----- */
  function standBase(pose, lean) {
    const hipC = V(0, 0.95, 0), t = rad(lean || 0);
    const dir = V(0, Math.cos(t), Math.sin(t)), fr = V(0, -Math.sin(t), Math.cos(t));
    const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    return { sp: sp, dir: dir, fr: fr, hipC: hipC };
  }
  function seatedBase(pose, rec, seatH, lean) {
    seatH = seatH || 0.5;
    const r = rad(rec || 0), hipC = V(0, seatH, -0.12), dir = V(0, Math.cos(r), -Math.sin(r) + (lean ? Math.sin(rad(lean)) : 0)).normalize();
    const fr = V(0, -dir.z, dir.y).normalize();
    const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(dir, 0.4), FWD);
    [1, -1].forEach(function (s) { const ank = V(s * 0.16, DIM.ankleH, 0.34); legIK(pose, s, V(s * DIM.hipHalf, seatH, -0.12), ank, V(0, 1, 0.5), FWD, flatFoot(ank, s, s * 0.1)); });
    return { sp: sp, dir: dir, fr: fr, hipC: hipC };
  }
  function seatBoxes(B, rec, seatH) {
    seatH = seatH || 0.5;
    const r = rec || 0;
    return [box(0, seatH - 0.05, -0.1, 0.4, 0.08, 0.5, 'pad'), box(0, seatH + 0.02, -0.12, 0.06, seatH, 0.06, 'steel'),
      box(B.hipC.x, B.hipC.y + B.dir.y * 0.4 - B.fr.y * 0.19, B.hipC.z + B.dir.z * 0.4 - B.fr.z * 0.19, 0.4, 0.72, 0.08, 'pad', -r)];
  }
  function bentBase(pose, tau) {
    tau = rad(tau || 60);
    const hipC = V(0, 0.83, -0.2), dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6), FWD);
    [1, -1].forEach(function (s) { const a = V(s * 0.13, DIM.ankleH, 0); legIK(pose, s, V(s * DIM.hipHalf, hipC.y, hipC.z), a, V(0, 0.2, 1), FWD, flatFoot(a, s, s * 0.12)); });
    return { sp: sp, dir: dir, fr: fr, hipC: hipC };
  }
  /* an arm whose upper arm points along d1 and whose forearm turns in the front-back plane by th degrees from d1 */
  function sagArm(pose, s, sh, d1, th, f2, tool) {
    const a1 = Math.atan2(d1.y, d1.z), a2 = a1 + rad(th), x1 = d1.x;
    const u1 = V(x1, Math.sin(a1) * Math.hypot(d1.y, d1.z), Math.cos(a1) * Math.hypot(d1.y, d1.z)).normalize();
    const el = sh.clone().add(u1.clone().multiplyScalar(DIM.uarm));
    const u2 = V(x1 * 0.4, Math.sin(a2), Math.cos(a2)).normalize(), wr = el.clone().add(u2.clone().multiplyScalar(DIM.farm));
    arm(pose, s, sh, el, wr, wr.clone().add(u2.clone().multiplyScalar(DIM.hand)), V(0, Math.sin(a1), Math.cos(a1)), f2 || V(0, Math.sin(a2), Math.cos(a2)), f2 || V(0, Math.sin(a2), Math.cos(a2)));
    return { el: el, wr: wr };
  }
  function cableLines(pose, tool, pts) {
    if (tool !== 'cable' && tool !== 'band') return;
    pose.equip.lines = [pose.segs.handL, pose.segs.handR].map(function (h, i) { return { a: mid(h), b: pts[i] || pts[0], band: tool === 'band' }; });
  }

  /* ---------- machine / cable / band presses ---------- */
  FAM.machinePress = function (o) {
    return function (p) {
      const pose = newPose(), shoulderKind = o.kind === 'shoulder';
      const B = o.stand ? standBase(pose, 6) : seatedBase(pose, shoulderKind ? 4 : (o.kind === 'incline' ? 38 : o.kind === 'decline' ? 18 : 10));
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), q = (o.single && ((s > 0) !== (o.single === 'L'))) ? 0 : p;
        let a, b, pole;
        if (shoulderKind) { a = V(s * 0.17, 0.02, 0.05); b = V(s * 0.1, 0.52, 0.03); pole = V(s * 0.6, -0.4, -0.5); }
        else if (o.kind === 'incline') { a = V(s * 0.12, -0.04, 0.1); b = V(s * 0.09, 0.28, 0.44); pole = V(s * 0.8, -0.4, -0.3); }
        else if (o.kind === 'decline') { a = V(s * 0.12, -0.02, 0.1); b = V(s * 0.09, -0.24, 0.46); pole = V(s * 0.8, 0, -0.4); }
        else { a = V(s * 0.12, -0.06, 0.1); b = V(s * 0.09, -0.03, 0.5); pole = V(s * 0.8, -0.4, -0.3); }
        const wr = sh.clone().add(a.clone().lerp(b, q));
        armIK(pose, s, sh, wr, pole, FWD, FWD, shoulderKind ? V(0, 1, 0) : FWD);
      });
      if (o.tool === 'cable') cableLines(pose, 'cable', [V(0.45, shoulderKind ? 0.6 : 1.3, -0.9), V(-0.45, shoulderKind ? 0.6 : 1.3, -0.9)]);
      if (o.tool === 'band') cableLines(pose, 'band', [V(0.2, 1.2, -0.9), V(-0.2, 1.2, -0.9)]);
      pose.equip.boxes = o.stand ? [] : seatBoxes(B, shoulderKind ? 4 : (o.kind === 'incline' ? 38 : o.kind === 'decline' ? 18 : 10));
      return pose;
    };
  };

  /* ---------- flys: pec deck, cable fly, reverse fly ---------- */
  FAM.fly = function (o) {
    return function (p) {
      const pose = newPose(), rear = o.dir === 'rear';
      const B = o.bent ? bentBase(pose, 60) : o.stand ? standBase(pose, o.lean === undefined ? 10 : o.lean) : seatedBase(pose, 4);
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), q = (o.single && ((s > 0) !== (o.single === 'L'))) ? 0 : p;
        let wr;
        if (o.bent) { const th = rad(lerp(6, 92, q)); wr = sh.clone().add(V(s * 0.5 * Math.sin(th), -0.5 * Math.cos(th) + 0.0, 0.0)); }
        else if (rear) { const th = rad(lerp(8, 100, q)); wr = sh.clone().add(V(s * 0.5 * Math.sin(th), -0.02, 0.5 * Math.cos(th) - 0.04)); }
        else {
          const th = rad(lerp(96, 6, q)), dy = o.h === 'low' ? lerp(-0.34, 0.08, q) : o.h === 'high' ? lerp(0.26, -0.3, q) : lerp(0.0, -0.1, q), R = o.h === 'low' || o.h === 'high' ? 0.43 : 0.5;
          wr = sh.clone().add(V(s * R * Math.sin(th), dy, R * Math.cos(th) - 0.03));
        }
        armIK(pose, s, sh, wr, o.bent ? V(s * 0.3, 0, -1) : rear ? V(s * 0.2, 0, -1) : V(s * 0.5, -0.2, -0.8), FWD, o.tool === 'db' ? V(-s, 0, 0) : FWD);
      });
      if (o.tool === 'db') pose.equip.dumbbells = true;
      const hy = o.h === 'low' ? 0.1 : o.h === 'high' ? 1.95 : 1.4;
      if (o.tool === 'cable') cableLines(pose, 'cable', [V(0.85, hy, 0.0), V(-0.85, hy, 0.0)]);
      if (o.tool === 'band') cableLines(pose, 'band', [V(0.7, hy, -0.2), V(-0.7, hy, -0.2)]);
      pose.equip.boxes = o.bent || o.stand ? [] : seatBoxes(B, 4);
      return pose;
    };
  };

  /* ---------- lying triceps extension (skull-crusher) ---------- */
  FAM.lyingExt = function (o) {
    return function (p) {
      const pose = newPose(), surf = o.surf === undefined ? 0.45 : o.surf, L = lyingBase(pose, surf, 0);
      const th = rad(lerp(4, 100, p)), gx = o.tool === 'bar' ? 0.13 : 0.08;
      [1, -1].forEach(function (s) {
        const sh = shoulders(L.sp, s), el = sh.clone().add(V(s * (gx - 0.2) * 0.4, 0.3, 0.02));
        const d2 = V(0, Math.cos(th), -Math.sin(th)), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
        arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, 0, -1), V(0, Math.sin(th), Math.cos(th)), V(0, 1, 0));
        pose.joints['elbow' + (s > 0 ? 'L' : 'R')] = el.clone();
      });
      if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) };
      else if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
      else if (o.tool === 'band') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.1, -0.9), band: true }];
      else if (o.tool === 'cable') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.2, -1.1) }];
      pose.equip.boxes = lyingBoxes(surf, 0);
      return pose;
    };
  };

  /* ---------- pullover (lying, arms nearly straight) ---------- */
  FAM.pullover = function (o) {
    return function (p) {
      const pose = newPose(), surf = o.surf === undefined ? 0.45 : o.surf, L = lyingBase(pose, surf, 0);
      const a = rad(lerp(8, surf < 0.1 ? 84 : 112, p)), R = 0.5;
      [1, -1].forEach(function (s) {
        const sh = shoulders(L.sp, s), wr = sh.clone().add(V(s * 0.05, R * Math.cos(a), -R * Math.sin(a)));
        armIK(pose, s, sh, wr, V(s * 0.8, 0.4, 0.5), FWD, V(0, 0, 1), V(0, Math.cos(a), -Math.sin(a)));
      });
      const c = hands(pose);
      if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: c, axis: V(0, 1, 0) };
      else if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) };
      else pose.equip.item = { type: 'db1', pos: c, axis: V(1, 0, 0) };
      pose.equip.boxes = lyingBoxes(surf, 0);
      return pose;
    };
  };

  /* ---------- straight-arm pulldown (standing) ---------- */
  FAM.straightPull = function (o) {
    return function (p) {
      const pose = newPose(), B = standBase(pose, 14);
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), q = (o.single && ((s > 0) !== (o.single === 'L'))) ? 0.0 : p, R = 0.53;
        const ang = rad(lerp(145, 8, q)), tgt = sh.clone().add(V(s * 0.09, R * Math.cos(ang), R * Math.sin(ang)));
        armIK(pose, s, sh, tgt, V(0, 0, -1), FWD, FWD, V(0, -1, 0));
      });
      const c = hands(pose);
      pose.equip.lines = o.tool === 'band' ? [{ a: c, b: V(0, 2.2, 0.35), band: true }] : [{ a: c, b: V(0, 2.3, 0.3) }];
      pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR), short: true };
      return pose;
    };
  };

  /* ---------- triceps kickback (bent over) ---------- */
  FAM.kickback = function (o) {
    return function (p) {
      const pose = newPose(), B = bentBase(pose, 58);
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s);
        if (o.single && ((s > 0) !== (o.single === 'L'))) { armIK(pose, s, sh, sh.clone().add(V(s * 0.05, -0.5, 0.05)), V(0, 0, -1), FWD, V(-s, 0, 0)); return; }
        const d1 = B.dir.clone().multiplyScalar(-1), el = sh.clone().add(d1.clone().normalize().multiplyScalar(DIM.uarm));
        const dd = d1.clone().normalize(), d2 = V(0, -1, 0).lerp(dd, p).normalize(), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
        arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, 0.6, -0.8), V(0, 0.3, 1).normalize(), V(-s, 0, 0));
      });
      if (o.tool === 'cable') pose.equip.lines = [{ a: mid(pose.segs.handL), b: V(0.1, 0.2, 0.9) }];
      else pose.equip.dumbbells = true;
      return pose;
    };
  };

  /* ---------- curls with support: preacher, concentration, incline, seated ---------- */
  FAM.seatCurl = function (o) {
    return function (p) {
      const pose = newPose(), kind = o.kind;
      const rec = kind === 'incline' ? 55 : 0, B = seatedBase(pose, rec, kind === 'conc' ? 0.5 : 0.5, kind === 'preacher' ? 12 : kind === 'conc' ? 40 : 0);
      const boxes = seatBoxes(B, rec);
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s);
        const work = !o.single || ((s > 0) === (o.single === 'L'));
        let q = work ? p : 0;
        if (o.alt) q = s > 0 ? smooth(p * 2) : smooth(p * 2 - 1);
        let d1, th0 = 4, th1 = 135;
        if (kind === 'preacher') { d1 = V(s * 0.04, -0.55, 0.83); th1 = 122; }
        else if (kind === 'incline') { d1 = V(s * 0.04, -1, -0.12); th1 = 125; }
        else if (kind === 'conc') { d1 = V(s * -0.1, -0.85, 0.45); th1 = 125; if (!work) { armIK(pose, s, sh, V(s * 0.1, 0.62, 0.1), V(0, 0, -1), FWD, FWD); return; } }
        else { d1 = V(s * 0.12, -1, 0.03); th1 = 138; if (o.drag) { d1 = V(s * 0.1, -1, -0.12); } }
        const f2 = o.grip === 'neu' ? V(-s, 0, 0) : o.tool === 'dumbbells' && o.zott ? V(0, 1, 0) : null;
        sagArm(pose, s, sh, d1, lerp(th0, th1, q), f2);
      });
      if (kind === 'preacher') { const sh = shoulders(B.sp, 1), d = V(0, -0.55, 0.83).normalize(); boxes.push(box(0, sh.y - 0.2, sh.z + 0.18, 0.42, 0.05, 0.55, 'pad', 33)); boxes.push(box(0, sh.y - 0.5, sh.z + 0.28, 0.06, 0.5, 0.06, 'steel')); }
      pose.equip.boxes = boxes;
      if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) };
      else if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
      else if (o.tool === 'cable') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.15, 0.6) }];
      return pose;
    };
  };

  /* ---------- seated / standing row (cable, machine, band) ---------- */
  FAM.seatRow = function (o) {
    return function (p) {
      const pose = newPose(), rec = 0;
      const B = o.stand ? standBase(pose, 8) : seatedBase(pose, rec, 0.46, 0);
      const wide = o.grip === 'wide', face = o.kind === 'face';
      /* a little lean back at the end */
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), q = (o.single && ((s > 0) !== (o.single === 'L'))) ? 0 : p;
        const gx = wide ? 0.3 : o.grip === 'neu' ? 0.1 : 0.14;
        const a = V(s * gx, -0.1, wide ? 0.44 : 0.5), b = face ? V(s * 0.2, 0.06, 0.12) : wide ? V(s * 0.28, -0.12, 0.0) : o.tool === 'machine' ? V(s * (gx + 0.05), -0.17, 0.2) : V(s * (gx - 0.04), -0.26, 0.0);
        const wr = sh.clone().add(a.clone().lerp(b, q));
        armIK(pose, s, sh, wr, wide || face ? V(s * 1, 0, -0.4) : V(s * 0.5, -0.1, -1), FWD, o.grip === 'neu' ? V(-s, 0, 0) : o.grip === 'sup' ? V(0, 0, -1) : V(0, -0.2, 1));
      });
      const c = hands(pose);
      if (o.tool === 'cable') pose.equip.lines = [{ a: c, b: V(0, 0.4, 1.6) }];
      else if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0, 0.4, 1.6), band: true }];
      if (!o.single && o.tool !== 'band' && !o.rope) pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR), short: true };
      pose.equip.boxes = o.stand ? [] : o.tool === 'machine' ? seatBoxes(B, 0).slice(0, 2).concat([box(0, B.hipC.y + B.dir.y * 0.38 + B.fr.y * 0.17, B.hipC.z + B.dir.z * 0.38 + B.fr.z * 0.17, 0.22, 0.3, 0.06, 'pad')]) : [box(0, 0.4, -0.12, 0.4, 0.08, 0.5, 'pad'), box(0, 0.9, 0.3, 0.36, 0.42, 0.06, 'pad')];
      return pose;
    };
  };

  /* ---------- one-arm row: wraps the bent-over row, supported by a bench ---------- */
  FAM.oneArmRow = function (o) {
    return function (p) {
      const pose = FAM.bentRow({ tool: D, grip: 'neu' })(p), work = o.side === 'R' ? -1 : 1, rest = -work;
      const sh = pose.segs[rest > 0 ? 'uarmL' : 'uarmR'].a, wr = V(rest * 0.17, 0.54, sh.z);
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(rest * 0.3, 0.2, -0.5)); pose.clamped = pose.clamped || r.clamped;
      arm(pose, rest, sh, r.mid, r.end, r.end.clone().add(V(0, -0.01, DIM.hand)), FWD, V(0, 0.2, 1), V(0, -1, 0));
      delete pose.equip.dumbbells;
      const c = mid(pose.segs[work > 0 ? 'handL' : 'handR']);
      if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: c, axis: V(0, 1, 0) }; else pose.equip.item = { type: 'db1', pos: c, axis: V(0, 1, 0) };
      pose.equip.boxes = [box(rest * 0.17, 0.26, sh.z + 0.14, 0.3, 0.5, 0.5, 'pad')];
      return pose;
    };
  };

  /* ---------- upright row (standing, elbows lead) ---------- */
  FAM.upright = function (o) {
    return function (p) {
      const pose = newPose(), B = standBase(pose, 3), gx = o.tool === 'bar' ? 0.11 : 0.1;
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), wr = sh.clone().add(V(s * -0.09, lerp(-0.54, -0.2, p), lerp(0.08, 0.13, p)));
        armIK(pose, s, sh, wr, V(s * 1, 0.6, -0.1), FWD, o.tool === 'bar' ? V(0, -1, 0.2) : V(0, -1, 0.2));
      });
      if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
      else if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR), short: true };
      else if (o.tool === 'cable') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.08, 0.5) }];
      else if (o.tool === 'band') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.03, 0.1), band: true }];
      else if (o.tool === 'kb') pose.equip.item = { type: 'kb', pos: hands(pose), axis: V(0, 1, 0) };
      return pose;
    };
  };

  /* ---------- inverted row: body straight, hang under a bar, pull the chest up ---------- */
  FAM.invRow = function (o) {
    return function (p) {
      const pose = newPose(), A = V(0, DIM.ankleH + (o.feetUp ? 0.42 : 0), 1.3), L = 1.36, barY = 1.02;
      const ys = lerp(0.5, 0.88, p) + (o.feetUp ? 0.2 : 0), sa = clamp((ys - A.y) / L, 0.1, 0.8), ca = Math.sqrt(1 - sa * sa);
      const dir = V(0, sa, -ca), fr = V(0, ca, sa);
      const hipC = A.clone().add(V(0, 0, 0)).add(dir.clone().multiplyScalar(DIM.thigh + DIM.shin - 0.005)).sub(V(0, 0, 0));
      const sp = spine(pose, hipC, dir, fr, dir, fr);
      [1, -1].forEach(function (s) {
        const hp = V(s * DIM.hipHalf, hipC.y, hipC.z), an = V(s * 0.1, A.y, A.z);
        legIK(pose, s, hp, an, V(0, 1, 0), fr, an.clone().add(V(0, o.feetUp ? 0.0 : -0.0, 0.0)).add(V(s * 0.0, -0.0, 0.0)).add(V(0, 0, 0)).add(V(0, 0.02, 0.17)).sub(V(0, 0.02 - (o.feetUp ? 0 : 0), 0)).add(V(0, 0, 0)));
      });
      const gx = o.grip === 'wide' ? 0.36 : o.grip === 'sup' ? 0.15 : 0.22;
      [1, -1].forEach(function (s) {
        const sh = shoulders(sp, s), wr = V(s * gx, barY, 0);
        armIK(pose, s, sh, wr, V(s * 0.4, -1, 0.3), fr, o.grip === 'sup' ? V(0, -1, 0) : V(0, 1, 0), V(0, 1, 0));
      });
      pose.equip.pullbar = { y: barY, w: gx * 2 + 0.5, neutral: false };
      pose.equip.boxes = o.feetUp ? [box(0, 0.21, 1.3, 0.4, 0.42, 0.5, 'pad')] : [];
      return pose;
    };
  };

  /* ---------- wrist curl: forearms rest on the thighs, only the wrists move ---------- */
  FAM.wristCurl = function (o) {
    return function (p) {
      const pose = newPose(), B = seatedBase(pose, 0, 0.46, 32), rev = !!o.rev;
      const t = rad(rev ? lerp(-45, 25, p) : lerp(-40, 45, p));
      [1, -1].forEach(function (s) {
        const sh = shoulders(B.sp, s), tgt = V(s * 0.15, 0.6, 0.12), el = sh.clone().add(tgt.clone().sub(sh).normalize().multiplyScalar(DIM.uarm));
        const wr = el.clone().add(V(0, -0.03, 0.97).normalize().multiplyScalar(DIM.farm));
        arm(pose, s, sh, el, wr, wr.clone().add(V(0, Math.sin(t), Math.cos(t)).multiplyScalar(DIM.hand)), V(0, 1, 0), V(0, rev ? -1 : 1, 0), V(0, rev ? -1 : 1, 0));
      });
      if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
      else if (o.tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR), short: true };
      else if (o.tool === 'band') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.03, 0.4), band: true }];
      else if (o.tool === 'cable') pose.equip.lines = [{ a: hands(pose), b: V(0, 0.15, 1.4) }];
      pose.equip.boxes = [box(0, 0.4, -0.12, 0.4, 0.08, 0.5, 'pad')];
      return pose;
    };
  };

  /* ================= text ================= */
  const TX2 = {
    upright: { start: 'Stand tall holding the weight at your thighs, hands close together.', con: ['Pull up', 'Lift your elbows out to the sides and up. Your hands travel up the front of your body.'], top: ['Top', 'Elbows are higher than your wrists. Stop around chest height.'], ecc: ['Lower', 'Lower with control until your arms are straight again.'] },
    invrow: { start: 'Hang under the bar with your body in one straight line, heels on the floor, arms straight.', con: ['Pull up', 'Pull your chest to the bar. Keep your body straight and squeeze your shoulder blades together.'], top: ['Top', 'Chest touches the bar. Do not let your hips sag.'], ecc: ['Lower', 'Lower slowly until your arms are straight.'] },
    wrist: { start: 'Sit with your forearms resting on your thighs, wrists past your knees, palms up.', con: ['Curl up', 'Bend only your wrists and curl the weight up. Your forearms stay on your thighs.'], top: ['Top', 'Squeeze your forearms for a moment.'], ecc: ['Lower', 'Lower slowly until your hands hang open.'] },
    rwrist: { start: 'Sit with your forearms resting on your thighs, wrists past your knees, palms down.', con: ['Lift up', 'Bend only your wrists and lift the back of your hands up. Your forearms stay on your thighs.'], top: ['Top', 'Squeeze the top of your forearms.'], ecc: ['Lower', 'Lower slowly until your hands hang down.'] },
    mpress: { start: 'Sit tall with your back on the pad and the handles at chest level.', con: ['Press forward', 'Push the handles away until your arms are almost straight. Keep your shoulders down.'], top: ['Squeeze', 'Pause briefly. Do not lock your elbows hard.'], ecc: ['Return slowly', 'Let the handles come back under control until you feel a stretch across your chest.'] },
    spress: { start: 'Sit tall, handles at shoulder height, elbows under your wrists.', con: ['Press up', 'Push the handles straight overhead.'], top: ['Top position', 'Arms almost straight, ribs down.'], ecc: ['Lower slowly', 'Bring the handles back to shoulder height with control.'] },
    fly: { start: 'Arms open wide with a soft bend in the elbows, chest up.', con: ['Bring together', 'Sweep your arms forward in a wide arc until your hands meet. The elbow bend stays the same.'], top: ['Squeeze', 'Pause with your chest tight.'], ecc: ['Open slowly', 'Return in the same arc until you feel a stretch across your chest.'] },
    rfly: { start: 'Arms in front of you with a soft bend in the elbows.', con: ['Open wide', 'Sweep your arms out and back, leading with your elbows. Squeeze your shoulder blades.'], top: ['Squeeze', 'Pause at the back of the movement.'], ecc: ['Return slowly', 'Bring your arms back to the front with control.'] },
    skull: { start: 'Lie back with your arms straight above your shoulders.', ecc: ['Lower', 'Bend only your elbows and lower the weight toward your forehead. Your upper arms stay still.'], top: ['Bottom position', 'Pause just above your head.'], con: ['Extend', 'Straighten your elbows and press the weight back up.'] },
    pullover: { start: 'Lie back with the weight above your chest and your arms almost straight.', ecc: ['Lower back', 'Take the weight in an arc behind your head. Keep a slight bend in your elbows.'], top: ['Stretch', 'Feel the stretch in your chest and back.'], con: ['Pull over', 'Bring the weight back above your chest in the same arc.'] },
    spull: { start: 'Arms nearly straight above you, hinge slightly forward.', con: ['Pull down', 'Sweep your straight arms down to your thighs. Squeeze your lats.'], top: ['Squeeze', 'Pause with your arms by your thighs.'], ecc: ['Return slowly', 'Let your arms rise back up in the same arc.'] },
    kick: { start: 'Hinge forward, upper arm tight against your body, elbow bent to 90 degrees.', con: ['Extend', 'Straighten your elbow and push the weight back. Only your forearm moves.'], top: ['Squeeze', 'Arm straight, triceps tight.'], ecc: ['Return slowly', 'Bend your elbow back to 90 degrees.'] },
    pcurl: { start: 'Upper arms rest on the pad with your arms almost straight.', con: ['Curl up', 'Bend your elbows and curl the weight up toward your shoulders.'], top: ['Squeeze', 'Pause at the top without lifting your elbows off the pad.'], ecc: ['Lower slowly', 'Lower all the way down under control.'] },
    seatrow: { start: 'Sit tall with your arms straight and your shoulders pulled slightly back.', con: ['Row', 'Pull your elbows back and bring the handle toward your lower ribs.'], top: ['Squeeze', 'Squeeze your shoulder blades together.'], ecc: ['Return slowly', 'Let your arms straighten with control. Keep your chest up.'] },
    row1: { start: 'One hand on the bench, back flat, the other arm hanging down holding the weight.', con: ['Row', 'Pull your elbow up and back toward your hip.'], top: ['Squeeze', 'Squeeze your shoulder blade toward your spine.'], ecc: ['Lower slowly', 'Lower the weight until your arm is straight.'] }
  };

  /* ================= rules ================= */
  const M = 'machine';
  /* presses */
  rule(/^machine_chest_press$/, 'machinePress', { kind: 'chest', tool: M }, 'con', TX2.mpress, 'side');
  rule(/^plate_loaded_chest_press$/, 'machinePress', { kind: 'chest', tool: M }, 'con', TX2.mpress, 'side');
  rule(/^single_arm_chest_press_machine$/, 'machinePress', { kind: 'chest', tool: M, single: 'L' }, 'con', TX2.mpress, 'side');
  rule(/^(machine_incline_press|plate_loaded_incline_press)$/, 'machinePress', { kind: 'incline', tool: M }, 'con', TX2.mpress, 'side');
  rule(/^machine_decline_press$/, 'machinePress', { kind: 'decline', tool: M }, 'con', TX2.mpress, 'side');
  rule(/^(machine_shoulder_press|plate_loaded_shoulder_press)$/, 'machinePress', { kind: 'shoulder', tool: M }, 'con', TX2.spress, 'front');
  rule(/^cable_chest_press$/, 'machinePress', { kind: 'chest', tool: 'cable', stand: true }, 'con', TX2.mpress, 'side');
  rule(/^cable_standing_press$/, 'machinePress', { kind: 'chest', tool: 'cable', stand: true }, 'con', TX2.mpress, 'side');
  rule(/^single_arm_cable_press$/, 'machinePress', { kind: 'chest', tool: 'cable', stand: true, single: 'L' }, 'con', TX2.mpress, 'side');
  rule(/^band_chest_press$/, 'machinePress', { kind: 'chest', tool: 'band', stand: true }, 'con', TX2.mpress, 'side');
  rule(/^band_incline_press$/, 'machinePress', { kind: 'incline', tool: 'band', stand: true }, 'con', TX2.mpress, 'side');
  rule(/^(band_single_arm_press|band_single_arm_chest_press)$/, 'machinePress', { kind: 'chest', tool: 'band', stand: true, single: 'L' }, 'con', TX2.mpress, 'side');
  rule(/^smith_machine_bench_press$/, 'lyingPress', { surf: 0.45, tool: 'bar' }, 'ecc', K.TX.bench, 'side');
  rule(/^(smith_incline_press|barbell_decline_press)$/, 'lyingPress', { surf: 0.45, tool: 'bar', incline: 30 }, 'ecc', K.TX.bench, 'side');
  rule(/^(db_hex_press|db_squeeze_press|db_close_grip_press|db_tate_press)$/, 'lyingPress', { surf: 0.45, tool: D, grip: 'neu' }, 'ecc', K.TX.bench, 'side');
  rule(/^db_single_arm_floor_press$/, 'lyingPress', { surf: 0, tool: D }, 'ecc', K.TX.bench, 'side');
  rule(/^kb_floor_press$/, 'lyingPress', { surf: 0, tool: D }, 'ecc', K.TX.bench, 'side');
  rule(/^barbell_pin_press$/, 'lyingPress', { surf: 0.45, tool: 'bar' }, 'ecc', K.TX.bench, 'side');
  /* flys */
  rule(/^(cable_fly|cable_crossover_mid)$/, 'fly', { tool: 'cable', stand: true }, 'con', TX2.fly, 'front');
  rule(/^cable_single_arm_fly$/, 'fly', { tool: 'cable', stand: true, single: 'L' }, 'con', TX2.fly, 'front');
  rule(/^pec_deck$/, 'fly', { tool: M }, 'con', TX2.fly, 'front');
  rule(/^machine_pec_fly_single$/, 'fly', { tool: M, single: 'L' }, 'con', TX2.fly, 'front');
  rule(/^band_chest_fly$/, 'fly', { tool: 'band', stand: true }, 'con', TX2.fly, 'front');
  rule(/^(low_to_high_cable_fly|cable_low_fly)$/, 'fly', { tool: 'cable', stand: true, h: 'low' }, 'con', TX2.fly, 'front');
  rule(/^(high_to_low_cable_fly)$/, 'fly', { tool: 'cable', stand: true, h: 'high' }, 'con', TX2.fly, 'front');
  rule(/^cable_incline_fly$/, 'fly', { tool: 'cable', stand: true, h: 'low' }, 'con', TX2.fly, 'front');
  rule(/^db_decline_fly_flat$/, 'lyingFly', { surf: 0.45 }, 'ecc', K.TX.fly, 'front');
  rule(/^(reverse_pec_deck|machine_rear_delt_row)$/, 'fly', { dir: 'rear', tool: M }, 'con', TX2.rfly, 'front');
  rule(/^(cable_rear_delt_fly|cable_reverse_fly_low)$/, 'fly', { dir: 'rear', tool: 'cable', stand: true, lean: 0 }, 'con', TX2.rfly, 'front');
  rule(/^(band_reverse_fly|band_pull_apart|pull_apart_isometric)$/, 'fly', { dir: 'rear', tool: 'band', stand: true, lean: 0 }, 'con', TX2.rfly, 'front');
  rule(/^(db_rear_delt_fly|db_incline_rear_fly|bent_over_reverse_fly_bw|db_bent_lateral_raise)$/, 'fly', { dir: 'rear', bent: true, tool: 'db' }, 'con', TX2.rfly, 'front');
  rule(/^db_seated_rear_fly$/, 'fly', { dir: 'rear', bent: true, tool: 'db' }, 'con', TX2.rfly, 'front');
  /* lying extensions and pullovers */
  rule(/^(db_skullcrusher|bodyweight_skullcrusher)$/, 'lyingExt', { tool: D }, 'ecc', TX2.skull, 'side');
  rule(/^(barbell_skullcrusher|barbell_jm_press)$/, 'lyingExt', { tool: 'bar' }, 'ecc', TX2.skull, 'side');
  rule(/^band_skullcrusher$/, 'lyingExt', { tool: 'band' }, 'ecc', TX2.skull, 'side');
  rule(/^cable_lying_triceps_extension$/, 'lyingExt', { tool: 'cable' }, 'ecc', TX2.skull, 'side');
  rule(/^floor_triceps_extension$/, 'lyingExt', { surf: 0, tool: D }, 'ecc', TX2.skull, 'side');
  rule(/^db_pullover$/, 'pullover', {}, 'ecc', TX2.pullover, 'side');
  rule(/^db_floor_pullover$/, 'pullover', { surf: 0 }, 'ecc', TX2.pullover, 'side');
  rule(/^kb_pullover$/, 'pullover', { tool: 'kb' }, 'ecc', TX2.pullover, 'side');
  rule(/^barbell_floor_pullover_straight$/, 'pullover', { surf: 0, tool: 'bar' }, 'ecc', TX2.pullover, 'side');
  rule(/^band_straight_arm_pulldown$/, 'straightPull', { tool: 'band' }, 'con', TX2.spull, 'side');
  rule(/^(cable_straight_arm_pulldown|cable_lat_pullover)$/, 'straightPull', { tool: 'cable' }, 'con', TX2.spull, 'side');
  rule(/^cable_single_arm_pulldown$/, 'straightPull', { single: 'L' }, 'con', TX2.spull, 'side');
  /* kickbacks */
  rule(/^db_triceps_kickback$/, 'kickback', { tool: D }, 'con', TX2.kick, 'side');
  rule(/^cable_triceps_kickback$/, 'kickback', { tool: 'cable', single: 'L' }, 'con', TX2.kick, 'side');
  /* curls with support */
  rule(/^(machine_preacher_curl|machine_biceps_curl)$/, 'seatCurl', { kind: 'preacher', tool: M }, 'con', TX2.pcurl, 'side');
  rule(/^machine_bicep_curl_single$/, 'seatCurl', { kind: 'preacher', tool: M, single: 'L' }, 'con', TX2.pcurl, 'side');
  rule(/^db_preacher_curl$/, 'seatCurl', { kind: 'preacher', tool: D }, 'con', TX2.pcurl, 'side');
  rule(/^cable_preacher_curl$/, 'seatCurl', { kind: 'preacher', tool: 'cable' }, 'con', TX2.pcurl, 'side');
  rule(/^barbell_preacher_curl$/, 'seatCurl', { kind: 'preacher', tool: 'bar' }, 'con', TX2.pcurl, 'side');
  rule(/^db_concentration_curl$/, 'seatCurl', { kind: 'conc', tool: D, single: 'L' }, 'con', TX2.pcurl, 'side');
  rule(/^db_incline_curl$/, 'seatCurl', { kind: 'incline', tool: D }, 'con', TX2.pcurl, 'side');
  rule(/^db_incline_hammer_curl$/, 'seatCurl', { kind: 'incline', tool: D, grip: 'neu' }, 'con', TX2.pcurl, 'side');
  rule(/^db_seated_alternating_curl$/, 'seatCurl', { kind: 'seat', tool: D, alt: true }, 'con', TX2.pcurl, 'front');
  rule(/^(db_zottman_curl|db_21s_curl)$/, 'curl', { tool: D }, 'con', K.TX.curl, 'threeq');
  rule(/^(db_cross_body_hammer|db_hammer_curl_cross_body)$/, 'curl', { grip: 'neu', tool: D }, 'con', K.TX.curl, 'threeq');
  rule(/^db_drag_curl$/, 'curl', { tool: D }, 'con', K.TX.curl, 'threeq');
  rule(/^barbell_drag_curl$/, 'curl', { tool: 'bar' }, 'con', K.TX.curl, 'threeq');
  rule(/^cable_overhead_curl$/, 'curl', { tool: 'cable' }, 'con', K.TX.curl, 'threeq');
  rule(/^cable_bayesian_curl$/, 'curl', { tool: 'cable' }, 'con', K.TX.curl, 'threeq');
  rule(/^kb_goblet_curl$/, 'curl', { tool: 'kb' }, 'con', K.TX.curl, 'threeq');
  /* rows */
  rule(/^(seated_cable_row|cable_neutral_row)$/, 'seatRow', { tool: 'cable', grip: 'neu' }, 'con', TX2.seatrow, 'side');
  rule(/^(wide_grip_cable_row|cable_seated_row_wide_overhand)$/, 'seatRow', { tool: 'cable', grip: 'wide' }, 'con', TX2.seatrow, 'front');
  rule(/^(machine_row|machine_chest_supported_row|plate_loaded_high_row|plate_loaded_low_row)$/, 'seatRow', { tool: M, grip: 'neu' }, 'con', TX2.seatrow, 'side');
  rule(/^machine_single_arm_row$/, 'seatRow', { tool: M, grip: 'neu', single: 'L' }, 'con', TX2.seatrow, 'side');
  rule(/^band_row$/, 'seatRow', { tool: 'band', grip: 'neu' }, 'con', TX2.seatrow, 'side');
  rule(/^band_face_level_row$/, 'seatRow', { tool: 'band', kind: 'face', grip: 'wide' }, 'con', TX2.seatrow, 'front');
  rule(/^(single_arm_cable_row|cable_single_arm_row_standing|band_single_arm_row)$/, 'seatRow', { tool: 'cable', stand: true, grip: 'neu', single: 'L' }, 'con', TX2.seatrow, 'side');
  rule(/^(db_row|db_single_arm_row_incline)$/, 'oneArmRow', { tool: D }, 'con', TX2.row1, 'side');
  rule(/^kb_row$/, 'oneArmRow', { tool: 'kb' }, 'con', TX2.row1, 'side');
  rule(/^(t_bar_row|landmine_row|smith_bent_row|yates_row|barbell_rack_pull)$/, 'bentRow', { tool: 'bar' }, 'con', K.TX.row, 'side');
  rule(/^smith_machine_row_underhand$/, 'bentRow', { grip: 'sup', tool: 'bar' }, 'con', K.TX.row, 'side');
  rule(/^(db_gorilla_row|db_seal_row|backpack_row|backpack_bent_row_hold)$/, 'bentRow', { tool: D, grip: 'neu' }, 'con', K.TX.row, 'side');
  rule(/^(meadows_row)$/, 'oneArmRow', {}, 'con', TX2.row1, 'side');

  rule(/^(db_upright_row)$/, 'upright', { tool: D }, 'con', TX2.upright, 'front');
  rule(/^(barbell_upright_row|smith_upright_row)$/, 'upright', { tool: 'bar' }, 'con', TX2.upright, 'front');
  rule(/^band_upright_row$/, 'upright', { tool: 'band' }, 'con', TX2.upright, 'front');
  rule(/^cable_upright_row$/, 'upright', { tool: 'cable' }, 'con', TX2.upright, 'front');
  rule(/^inverted_row_bar$/, 'invRow', {}, 'con', TX2.invrow, 'side');
  rule(/^inverted_row_wide$/, 'invRow', { grip: 'wide' }, 'con', TX2.invrow, 'side');
  rule(/^inverted_row_underhand$/, 'invRow', { grip: 'sup' }, 'con', TX2.invrow, 'side');
  rule(/^inverted_row_feet_elevated$/, 'invRow', { feetUp: true }, 'con', TX2.invrow, 'side');
  rule(/^ring_row$/, 'invRow', {}, 'con', TX2.invrow, 'side');
  rule(/^ring_row_feet_elevated$/, 'invRow', { feetUp: true }, 'con', TX2.invrow, 'side');
  rule(/^db_wrist_curl$/, 'wristCurl', { tool: D }, 'con', TX2.wrist, 'side');
  rule(/^barbell_wrist_curl$/, 'wristCurl', { tool: 'bar' }, 'con', TX2.wrist, 'side');
  rule(/^band_wrist_curl$/, 'wristCurl', { tool: 'band' }, 'con', TX2.wrist, 'side');
  rule(/^cable_wrist_curl$/, 'wristCurl', { tool: 'cable' }, 'con', TX2.wrist, 'side');
  rule(/^db_reverse_wrist_curl$/, 'wristCurl', { tool: D, rev: true }, 'con', TX2.rwrist, 'side');
  rule(/^(face_pull|cable_kneeling_face_pull)$/, 'seatRow', { tool: 'cable', stand: true, kind: 'face', grip: 'wide', rope: true }, 'con', TX2.seatrow, 'front');
  rule(/^band_face_pull$/, 'seatRow', { tool: 'band', stand: true, kind: 'face', grip: 'wide' }, 'con', TX2.seatrow, 'front');
  rule(/^cable_lateral_raise$/, 'raise', { kind: 'lateral', tool: 'cable' }, 'con', K.TX.lateral, 'front');
  rule(/^cable_front_raise$/, 'raise', { kind: 'front', tool: 'cable' }, 'con', K.TX.front, 'side');
  rule(/^smith_shoulder_press$/, 'press', { tool: 'bar' }, 'con', K.TX.press, 'front');
  rule(/^backpack_overhead_press$/, 'press', { tool: 'db1' }, 'con', K.TX.press, 'front');
  rule(/^(incline_diamond_pushup)$/, 'pushupV', { handH: 0.45, hx: 0.07, flare: 0.1 }, 'ecc', K.TX.pushup, 'side');
  rule(/^knee_diamond_pushup$/, 'pushupV', { knees: true, hx: 0.07, flare: 0.1 }, 'ecc', K.TX.pushup, 'side');
  rule(/^(decline_diamond_pushup|decline_close_pushup)$/, 'pushupV', { feetH: 0.45, hx: 0.07, flare: 0.1 }, 'ecc', K.TX.pushup, 'side');
  rule(/^backpack_pushup$/, 'pushupV', {}, 'ecc', K.TX.pushup, 'side');
  rule(/^backpack_curl$/, 'curl', { tool: 'db1' }, 'con', K.TX.curl, 'threeq');
}
