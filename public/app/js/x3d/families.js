/* STRIVON 3D: movement-pattern animations for exercises beyond the five hand-built benchmarks.
   Each family is a pose function driven by exercise options (grip, tool, stance, bench angle...). An exercise only gets an
   animation when a rule below says its movement really is that family. Everything else stays "no animation yet".
   These are pattern-based: the figure's joints really move through the pattern, but the exact style of one exercise
   (for example a specific grip width) is an approximation until a coach reviews it. */
import * as THREE from '../../vendor/three/three.module.min.js';
import { install as installUpper } from './fam-upper.js';
import { install as installLower } from './fam-lower.js';
import { install as installCore } from './fam-core.js';
import { install as installKf } from './fam-kf.js';
import { DIM, V, rad, lerp, UP, FWD, ik, newPose, seg, spine, leg, arm, flatFoot, standingLegs, T, ANIMS, PULLDOWN } from './anims.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mid = (s) => s.a.clone().add(s.b).multiplyScalar(0.5);

/* ---------- timelines ---------- */
function tlCon(t) { /* concentric first */
  return [T('start', 'Start position', t.start, 0.7, 0, 0), T('concentric', t.con[0], t.con[1], 1.3, 0, 1), T('transition', t.top[0], t.top[1], 0.6, 1, 1), T('eccentric', t.ecc[0], t.ecc[1], 2.1, 1, 0), T('end', 'End of rep', t.end || 'Back at the start. Reset before the next rep.', 0.5, 0, 0)];
}
function tlEcc(t) { /* lowering first */
  return [T('start', 'Start position', t.start, 0.7, 0, 0), T('eccentric', t.ecc[0], t.ecc[1], 1.9, 0, 1), T('transition', t.top[0], t.top[1], 0.5, 1, 1), T('concentric', t.con[0], t.con[1], 1.2, 1, 0), T('end', 'End of rep', t.end || 'Back at the start. Reset before the next rep.', 0.5, 0, 0)];
}
function tlHold(t) {
  return [T('start', 'Start position', t.start, 0.7, 0, 0), T('concentric', 'Get into position', t.con || 'Move smoothly into the hold.', 1.4, 0, 1), T('transition', 'Hold', t.top || 'Hold still and breathe steadily.', 4.5, 1, 1), T('eccentric', 'Come out slowly', t.ecc || 'Release with control.', 1.4, 1, 0), T('end', 'End', 'Rest, then repeat.', 0.5, 0, 0)];
}

/* ---------- shared pose pieces ---------- */
function armIK(pose, s, sh, wr, pole, f1, f2, handDir) {
  const r = ik(sh, wr, DIM.uarm, DIM.farm, pole);
  pose.clamped = pose.clamped || r.clamped;
  const fd = handDir ? handDir.clone().normalize() : r.end.clone().sub(r.mid).normalize();
  arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), f1, f2 || f1, f2 || f1);
  return r;
}
function legIK(pose, s, hip, ankle, pole, f1, toe, f3) {
  const r = ik(hip, ankle, DIM.thigh, DIM.shin, pole);
  pose.clamped = pose.clamped || r.clamped;
  const fr = f1 || FWD;
  leg(pose, s, hip, r.mid, r.end, toe || flatFoot(r.end, s, s * 0.15), fr, fr, f3 || UP);
  return r;
}
function shoulders(sp, s, lift) { return sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf)).add(V(0, lift || 0, 0)); }
function holdTool(pose, tool, fn) {
  if (tool === 'dumbbells') pose.equip.dumbbells = true;
  else if (tool === 'bar') pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR) };
  else if (tool === 'kb' || tool === 'db1' || tool === 'plate') pose.equip.item = Object.assign({ type: tool, pos: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), axis: V(0, 1, 0) }, fn || {});
}
function palmsFacing(kind, s, ang) { /* forearm "front" (palm side) for a grip */
  if (kind === 'neu') return V(-s, 0, 0);
  if (kind === 'pro') return V(0, -Math.sin(ang), -Math.cos(ang));
  return V(0, Math.sin(ang), Math.cos(ang));
}
const box = (cx, cy, cz, w, h, d, col, rotX) => ({ c: [cx, cy, cz], s: [w, h, d], col: col || 'pad', rotX: rotX || 0 });

/* ---------- 1. curls (standing) ---------- */
function curl(o) {
  return function (p) {
    const pose = newPose(), hipC = V(0, 0.95, 0);
    const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    const a = rad(lerp(3, 12, p)), th = rad(lerp(4, 142, p)), w = a + th;
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), out = lerp(0.15, 0.07, p);
      const d1 = V(s * out, -Math.cos(a), Math.sin(a)).normalize(), el = sh.clone().add(d1.clone().multiplyScalar(DIM.uarm));
      const d2 = V(s * out * lerp(1, 0.4, p), -Math.cos(w), Math.sin(w)).normalize(), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
      const f2 = palmsFacing(o.grip, s, w);
      arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, Math.sin(a), Math.cos(a)), f2, f2);
    });
    holdTool(pose, o.tool);
    if (o.tool === 'band') { pose.equip.lines = [1, -1].map(function (s) { return { a: mid(pose.segs[s > 0 ? 'handL' : 'handR']), b: V(s * 0.12, 0.03, 0.05), band: true }; }); }
    if (o.tool === 'cable') pose.equip.lines = [{ a: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), b: V(0, 0.2, 0.9) }];
    return pose;
  };
}

/* ---------- 2. standing overhead press ---------- */
function press(o) {
  return function (p00) {
    const dipP = o.dip ? clamp(p00 / 0.4, 0, 1) : 0, p0 = o.dip ? (function (x) { x = clamp((x - 0.2) / 0.8, 0, 1); return x * x * (3 - 2 * x); })(p00) : p00;
    const pose = newPose(), hipC = V(0, 0.95 - (o.dip ? 0.14 * Math.sin(Math.PI * dipP) : 0), 0);
    const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.03), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    const gx = o.tool === 'bar' ? 0.1 : 0.115;
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), p = (o.single && s < 0) ? 0 : p0;
      if (o.single && o.tool !== 'dumbbells' && s < 0) { armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.52, 0.03)), V(0, 0, -1), FWD, V(-s, 0, 0)); return; }
      const wr = sh.clone().add(V(s * lerp(gx, o.tool === 'bar' ? 0.05 : 0.06, p), lerp(0.13, 0.5, p), lerp(o.tool === 'bar' ? 0.1 : 0.07, 0, p)));
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.7, -1, -0.15)); pose.clamped = pose.clamped || r.clamped;
      const fd = r.end.clone().sub(r.mid).normalize(), f = o.grip === 'neu' ? V(-s, 0, 0) : FWD;
      arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), FWD, f, f);
    });
    holdTool(pose, o.tool);
    if (o.single && (o.tool === 'kb' || o.tool === 'db1')) pose.equip.item = { type: o.tool, pos: mid(pose.segs.handL), axis: V(0, 1, 0) };
    if (o.tool === 'band') pose.equip.lines = [1, -1].map(function (s) { return { a: mid(pose.segs[s > 0 ? 'handL' : 'handR']), b: V(s * 0.12, 0.03, 0), band: true }; });
    return pose;
  };
}

/* ---------- 3. raises (lateral / front) ---------- */
function raise(o) {
  return function (p) {
    const pose = newPose(), hipC = V(0, 0.95, 0);
    const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.04), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    const a = rad(lerp(6, o.kind === 'y' ? 150 : 88, p));
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      const dir = o.kind === 'y' ? V(s * 0.55 * Math.sin(a), -Math.cos(a), 0.45 * Math.sin(a)) : o.kind === 'lateral' ? V(s * Math.sin(a), -Math.cos(a), 0.12) : V(s * 0.05, -Math.cos(a), Math.sin(a));
      const wr = sh.clone().add(dir.normalize().multiplyScalar(0.53));
      const f1 = o.kind === 'lateral' || o.kind === 'y' ? FWD : V(0, Math.sin(a), Math.cos(a));
      const f2 = o.grip === 'neu' ? V(-s, 0, 0) : V(0, -1, 0);
      armIK(pose, s, sh, wr, o.kind === 'lateral' || o.kind === 'y' ? V(0, -0.2, -1) : V(0, -1, -0.1), f1, f2);
    });
    holdTool(pose, o.tool);
    if (o.tool === 'band') pose.equip.lines = [1, -1].map(function (s) { return { a: mid(pose.segs[s > 0 ? 'handL' : 'handR']), b: V(s * 0.12, 0.03, 0), band: true }; });
    if (o.tool === 'cable') pose.equip.lines = [1, -1].map(function (s) { return { a: mid(pose.segs[s > 0 ? 'handL' : 'handR']), b: V(-s * 0.5, 0.1, 0.1) }; });
    return pose;
  };
}

/* ---------- 4. triceps: pushdown and overhead extension ---------- */
function triceps(o) {
  return function (p) {
    const lean = o.kind === 'pushdown' ? 0.2 : 0; /* pushdown: a slight forward hip hinge, as in the gym */
    const pose = newPose(), hipC = V(0, 0.95, -lean * 0.2);
    const sp = spine(pose, hipC, UP.clone().lerp(FWD, lean), FWD.clone().lerp(UP.clone().negate(), lean), UP.clone().lerp(FWD, 0.04 + lean * 0.5), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.kind === 'pushdown' && o.single && s < 0) { armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.52, 0.03)), V(0, 0, -1), FWD, V(-s, 0, 0)); return; }
      if (o.kind === 'pushdown') {
        const a = rad(lerp(2, -4, p)), th = rad(lerp(95, 6, p)), w = a + th;
        const d1 = V(s * 0.1, -Math.cos(a), Math.sin(a)).normalize(), el = sh.clone().add(d1.clone().multiplyScalar(DIM.uarm));
        const d2 = V(s * 0.08, -Math.cos(w), Math.sin(w)).normalize(), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
        const f2 = palmsFacing(o.grip || 'pro', s, w);
        arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, Math.sin(a), Math.cos(a)), f2, f2);
      } else { /* overhead extension: upper arms up, forearm folds behind the head */
        const th = rad(lerp(135, 8, p));
        const d1 = V(s * 0.05, 0.99, 0.1).normalize(), el = sh.clone().add(d1.clone().multiplyScalar(DIM.uarm));
        const d2 = V(s * 0.03, Math.cos(th), -Math.sin(th) + 0.05).normalize(), wr = el.clone().add(d2.clone().multiplyScalar(DIM.farm));
        const f = V(0, 0, -1).add(d2.clone().multiplyScalar(0)).normalize();
        arm(pose, s, sh, el, wr, wr.clone().add(d2.clone().multiplyScalar(DIM.hand)), V(0, 0, -1), V(0, Math.sin(th) * 0 + 0.0, 1).add(V(0, 0.3, 0)), V(0, 0.3, 1));
      }
    });
    if (o.kind === 'pushdown' && o.single) {
      const c = mid(pose.segs.handL);
      pose.equip.lines = [{ a: c, b: V(0.1, 2.2, 0.25) }];
      pose.equip.item = { type: 'db1', pos: c, axis: V(1, 0, 0) };
    } else if (o.kind === 'pushdown') {
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0, 2.2, 0.15), band: true }]; else pose.equip.lines = [{ a: c, b: V(0, 2.2, 0.25) }];
      pose.equip.barbell = { a: mid(pose.segs.handL), b: mid(pose.segs.handR), short: true };
    } else {
      const c = mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5);
      const ax = pose.segs.farmL.b.clone().sub(pose.segs.farmL.a).normalize();
      if (o.tool === 'band') pose.equip.lines = [{ a: c, b: V(0, 0.03, -0.1), band: true }];
      else pose.equip.item = { type: o.tool === 'kb' ? 'kb' : 'db1', pos: c, axis: ax };
      if (o.tool === 'cable') pose.equip.lines = [{ a: c, b: V(0, 0.2, -0.9) }];
    }
    return pose;
  };
}

/* ---------- 5. bent-over row ---------- */
function bentRow(o) {
  return function (p) {
    const pose = newPose(), tau = rad(60);
    const hipC = V(0, 0.83, -0.2), dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6), FWD);
    [1, -1].forEach(function (s) { legIK(pose, s, V(s * DIM.hipHalf, hipC.y, hipC.z), V(s * 0.13, DIM.ankleH, 0), V(0, 0.2, 1), FWD, flatFoot(V(s * 0.13, DIM.ankleH, 0), s, s * 0.15)); });
    const gx = o.grip === 'wide' ? 0.3 : 0.22;
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      const down = sh.clone().add(V(s * (gx - 0.2), -0.55, 0.02)), pull = V(s * gx * (o.tool === 'bar' ? 1 : 0.55), hipC.y + 0.1, hipC.z + 0.32 + 0.0);
      const wr = down.clone().lerp(pull, p);
      const f2 = o.grip === 'neu' || o.tool === 'dumbbells' ? V(-s, 0, 0) : o.grip === 'sup' ? V(0, 0, -1) : V(0, 0, 1);
      armIK(pose, s, sh, wr, V(s * 0.3, 0.45, -1), V(0, 0, 1), f2);
    });
    holdTool(pose, o.tool);
    return pose;
  };
}

/* ---------- 6. pull-ups ---------- */
function pullup(o) {
  const barY = 2.15;
  return function (p) {
    const pose = newPose();
    const gx = o.gx || 0.3, lean = rad(lerp(4, 14, p));
    const dir = V(0, Math.cos(lean), -Math.sin(lean)), fr = V(0, Math.sin(lean), Math.cos(lean));
    const neckY = lerp(1.57, 2.04, p), neck = V(0, neckY, lerp(0, -0.05, p));
    const hipC = neck.clone().sub(dir.clone().multiplyScalar(DIM.torso));
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(V(0, 1, 0.2), 0.5), FWD);
    [1, -1].forEach(function (s) {
      const hip = V(s * DIM.hipHalf, hipC.y, hipC.z);
      const ank = o.lsit ? hip.clone().add(V(0, -0.06, 0.78)) : hip.clone().add(V(0, -0.8, -0.28)), knee = hip.clone().add(V(0, -0.43, 0.02));
      const r = ik(hip, ank, DIM.thigh, DIM.shin, V(0, 0, 1));
      leg(pose, s, hip, r.mid, r.end, r.end.clone().add(V(0, -0.1, 0.12)), FWD, FWD, UP);
    });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), wr = V(s * gx, barY - 0.05, 0);
      const f2 = o.grip === 'sup' ? V(0, 0, -1) : o.grip === 'neu' ? V(-s, 0, 0) : V(0, 0, 1);
      armIK(pose, s, sh, wr, V(s * 0.5, -0.3, -1), V(0, 0, 1), f2, V(0, 1, 0));
    });
    pose.equip.pullbar = { y: barY, w: Math.max(0.8, gx * 2 + 0.3), neutral: o.grip === 'neu' };
    return pose;
  };
}

/* ---------- 7. lying presses and flys ---------- */
function lyingBase(pose, surf, incline, kneesUp) {
  const phi = rad(incline || 0), hipC = V(0, surf + 0.1, 0);
  const dir = V(0, Math.sin(phi), -Math.cos(phi)), fr = V(0, Math.cos(phi), Math.sin(phi));
  const sp = spine(pose, hipC, dir, fr, dir, fr);
  [1, -1].forEach(function (s) { legIK(pose, s, V(s * DIM.hipHalf, hipC.y, 0), V(s * 0.2, DIM.ankleH, 0.42), V(0, 1, 0.2), UP.clone().lerp(FWD, 0.3), flatFoot(V(s * 0.2, DIM.ankleH, 0.42), s, s * 0.1)); });
  return { sp: sp, hipC: hipC, dir: dir, fr: fr, phi: phi };
}
function lyingBoxes(surf, incline) {
  if (surf < 0.1) return [];
  const bs = [box(0, 0.42, 0.0, 0.34, 0.07, 0.55, 'pad'), box(0, 0.2, 0.1, 0.06, 0.4, 0.06, 'steel'), box(0, 0.2, -0.75, 0.06, 0.4, 0.06, 'steel')];
  if (incline) { bs.push(box(0, 0.45 + 0.28 * Math.sin(rad(incline)) , -0.3 * Math.cos(rad(incline)) - 0.05, 0.34, 0.07, 0.7, 'pad', -incline)); } else bs.push(box(0, 0.44, -0.55, 0.34, 0.07, 0.8, 'pad'));
  return bs;
}
function lyingPress(o) {
  return function (p) {
    const pose = newPose(), surf = o.surf, L = lyingBase(pose, surf, o.incline);
    const gx = o.grip === 'close' ? 0.16 : o.grip === 'wide' ? 0.36 : 0.28;
    [1, -1].forEach(function (s) {
      const sh = shoulders(L.sp, s);
      const lat = s * (gx - 0.2);
      const bottom = sh.clone().add(L.fr.clone().multiplyScalar(0.15)).sub(L.dir.clone().multiplyScalar(0.1)).add(V(lat, 0, 0));
      const top = sh.clone().add(V(lat * 0.6, 0.54, 0));
      const wr = bottom.clone().lerp(top, p); wr.x += s * 0.03 * Math.sin(Math.PI * p);
      armIK(pose, s, sh, wr, V(s * 0.9, -0.6, 0.3), FWD, o.tool === 'dumbbells' && o.grip === 'neu' ? V(-s, 0, 0) : FWD, V(0, 1, 0));
    });
    holdTool(pose, o.tool);
    pose.equip.boxes = lyingBoxes(surf, o.incline);
    return pose;
  };
}
function lyingFly(o) {
  return function (p) {
    const pose = newPose(), surf = o.surf, L = lyingBase(pose, surf, o.incline);
    [1, -1].forEach(function (s) {
      const sh = shoulders(L.sp, s);
      const wr = sh.clone().add(V(s * lerp(-0.15, 0.4, p), lerp(0.52, 0.11, p), 0));
      armIK(pose, s, sh, wr, V(s * 0.5, -1, 0.1), FWD, V(-s, 0, 0), V(0, 1, 0));
    });
    pose.equip.dumbbells = true;
    pose.equip.boxes = lyingBoxes(surf, o.incline);
    return pose;
  };
}

/* ---------- 8. push-up variants ---------- */
function pushupV(o) {
  return function (p) {
    if (o.depth) p = p * o.depth;
    const pose = newPose(), fh = o.feetH || 0, hh = o.handH || 0, kn = !!o.knees;
    const L = kn ? DIM.thigh + DIM.torso : DIM.thigh + DIM.shin + DIM.torso, legL = kn ? DIM.thigh : DIM.thigh + DIM.shin;
    const pivY = kn ? 0.07 : 0.19 + fh, pivZ = kn ? -0.55 : -0.65;
    const sTop = o.wall ? 1.45 : hh + 0.585, sBot = o.wall ? 1.12 : hh + 0.19, sH = lerp(sTop, sBot, p), amax = o.wall ? 1.0 : 0.6;
    const alpha = Math.asin(clamp((sH - pivY) / L, -0.5, amax)), alphaTop = Math.asin(clamp((sTop - pivY) / L, -0.5, amax));
    const u = V(0, Math.sin(alpha), Math.cos(alpha)), P = V(0, pivY, kn ? pivZ : pivZ + 0.1);
    const hipC = P.clone().add(u.clone().multiplyScalar(legL)), fr = V(0, -Math.cos(alpha), Math.sin(alpha));
    const sp = spine(pose, hipC, u, fr, u.clone().add(V(0, -0.28, 0)).normalize(), V(0, -1, 0.15));
    [1, -1].forEach(function (s) {
      const hip = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf));
      if (kn) {
        const knee = V(s * DIM.hipHalf, 0.07, pivZ), ank = knee.clone().add(V(0, 0.26, -0.34)), toe = ank.clone().add(V(0, -0.05, -0.17));
        leg(pose, s, hip, knee, ank, toe, fr, fr, V(0, 0.4, 0.9));
      } else {
        if (o.oneLeg && s < 0) { /* free leg raised */
          const lu = u.clone().negate().add(V(0, 0.32, 0)).normalize(), a = hip.clone().add(lu.multiplyScalar((DIM.thigh + DIM.shin) * 0.99));
          legIK(pose, s, hip, a, V(0, 0.4, 0.9), fr, a.clone().add(V(0, -0.05, -0.15))); return;
        }
        const ank = V(s * DIM.hipHalf, pivY, pivZ + 0.1), toe = V(s * DIM.hipHalf, 0.02 + fh, pivZ - 0.0);
        const knee = hip.clone().lerp(ank, DIM.thigh / (DIM.thigh + DIM.shin));
        leg(pose, s, hip, knee, ank, toe, fr, fr, V(0, 0.4, 0.9));
      }
    });
    const handZ = P.z + L * Math.cos(alphaTop) + (o.handZ || 0), hx = o.hx || 0.25;
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), wr = V(s * hx, o.wall ? 1.3 : hh + 0.045, handZ + (o.stag ? (s > 0 ? 0.07 : -0.12) : 0));
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * (o.flare || 0.6), 0.35, -1)); pose.clamped = pose.clamped || r.clamped;
      if (o.wall) arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, DIM.hand, 0.01)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, 0, 1));
      else arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, -0.01, DIM.hand)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, -1, 0));
    });
    const bs = [];
    if (o.wall) bs.push(box(0, 1.32, handZ + 0.065, 0.9, 0.5, 0.05, 'dark'));
    else if (hh && !o.noBox) bs.push(box(0, hh / 2, handZ + 0.05, 0.6, hh, 0.4, 'pad'));
    if (fh) bs.push(box(0, fh / 2, pivZ - 0.15, 0.5, fh, 0.4, 'pad'));
    pose.equip.boxes = bs;
    return pose;
  };
}

/* ---------- 9. squats (leg and arm options) ---------- */
/* thruster: squat with the weight racked, then drive up and press it overhead in one movement. p=0 bottom, p=1 locked out */
function thruster(o) {
  const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  return function (p) {
    const q = 1 - sm(p / 0.62), up = sm((p - 0.4) / 0.6);
    return squatV(Object.assign({}, o, { arms: 'front', up: up, lean: 34 }))(q);
  };
}

function squatV(o) {
  return function (p) {
    const pose = newPose(), q = p * (o.depth || 1);
    const stance = o.stance || 0.13, yaw = o.yaw || 0.18;
    const phi = rad(lerp(3, 32, q)), psi = rad(lerp(3, 82, q)), tau = rad(lerp(3, o.lean || 40, q));
    const A0 = V(stance, DIM.ankleH, 0);
    const K = V(0, A0.y + DIM.shin * Math.cos(phi), A0.z + DIM.shin * Math.sin(phi));
    const H = V(0, K.y + DIM.thigh * Math.cos(psi), K.z - DIM.thigh * Math.sin(psi));
    const dx = stance - DIM.hipHalf, maxY = A0.y + Math.sqrt(Math.pow(DIM.thigh + DIM.shin - 0.01, 2) - dx * dx);
    const hipC = V(0, Math.min(H.y, maxY), H.z);
    const dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.55).add(V(0, 0, 0.05)), FWD);
    [1, -1].forEach(function (s) {
      const ank = V(s * stance, DIM.ankleH, 0);
      legIK(pose, s, V(s * DIM.hipHalf, hipC.y, hipC.z), ank, V(s * 0.35, 0, 1), FWD, flatFoot(ank, s, s * yaw));
    });
    const chest = hipC.clone().add(dir.clone().multiplyScalar(0.42)).add(fr.clone().multiplyScalar(0.15));
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.arms === 'goblet') armIK(pose, s, sh, chest.clone().add(sp.left.clone().multiplyScalar(s * 0.05)), V(0, -1, 0), FWD, V(-s, 0, 0), dir);
      else if (o.arms === 'back') { const c = sp.neck.clone().sub(fr.clone().multiplyScalar(0.08)).sub(dir.clone().multiplyScalar(0.03)); armIK(pose, s, sh, c.add(sp.left.clone().multiplyScalar(s * 0.3)), V(0, -1, -0.5), FWD, FWD); }
      else if (o.arms === 'front') { const up = o.up || 0, c = sp.neck.clone().add(fr.clone().multiplyScalar(0.1)).sub(dir.clone().multiplyScalar(0.02)).add(UP.clone().multiplyScalar(0.5 * up)).add(V(0, 0, -0.1 * up)); armIK(pose, s, sh, c.add(sp.left.clone().multiplyScalar(s * lerp(o.tool === 'bar' ? 0.27 : 0.22, 0.17, up))), V(s * 0.5 * up, 0.4 - 1.2 * up, 1 - 1.8 * up), FWD, FWD, UP); }
      else if (o.arms === 'head') armIK(pose, s, sh, sp.neck.clone().add(dir.clone().multiplyScalar(0.2)).sub(fr.clone().multiplyScalar(0.09)).add(sp.left.clone().multiplyScalar(s * 0.07)), V(s, 0.2, 0), FWD, FWD);
      else if (o.arms === 'overhead') { const c = sp.neck.clone().add(UP.clone().multiplyScalar(0.46)).add(V(0, 0, 0.03)); armIK(pose, s, sh, c.add(sp.left.clone().multiplyScalar(s * (o.tool === 'bar' ? 0.34 : 0.2))), V(s * 0.6, 0, -1), FWD, FWD); }
      else if (o.arms === 'sides') armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.55, 0.03)), V(0, 0, -1), FWD, V(-s, 0, 0));
      else if (o.arms === 'hips') armIK(pose, s, sh, hipC.clone().add(sp.left.clone().multiplyScalar(s * 0.2)).add(dir.clone().multiplyScalar(0.05)), V(s, 0, -0.6), FWD, FWD);
      else armIK(pose, s, sh, V(s * 0.17, sh.y, sh.z + 0.55), V(0, -1, 0), V(0, -1, 0), V(0, -1, 0), FWD);
    });
    if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
    else if (o.tool === 'bar' && o.arms === 'overhead') pose.equip.barbell = { a: sp.neck.clone().add(UP.clone().multiplyScalar(0.46)).add(V(0.34, 0, 0.03)), b: sp.neck.clone().add(UP.clone().multiplyScalar(0.46)).add(V(-0.34, 0, 0.03)) };
    else if (o.tool === 'bar') pose.equip.barbell = { a: sp.neck.clone().add(sp.left.clone().multiplyScalar(0.3)).add(o.arms === 'front' ? fr.clone().multiplyScalar(0.1).add(UP.clone().multiplyScalar(0.5 * (o.up || 0))).add(V(0, 0, -0.1 * (o.up || 0))) : fr.clone().multiplyScalar(-0.08)), b: sp.neck.clone().add(sp.left.clone().multiplyScalar(-0.3)).add(o.arms === 'front' ? fr.clone().multiplyScalar(0.1).add(UP.clone().multiplyScalar(0.5 * (o.up || 0))).add(V(0, 0, -0.1 * (o.up || 0))) : fr.clone().multiplyScalar(-0.08)) };
    else if (o.tool === 'kb' || o.tool === 'db1' || o.tool === 'plate') pose.equip.item = { type: o.tool, pos: chest.clone().add(fr.clone().multiplyScalar(0.03)), axis: dir.clone() };
    return pose;
  };
}

/* ---------- 10. lunges and split squats ---------- */
function lunge(o) {
  return function (p) {
    const pose = newPose(), kind = o.kind;
    let s1 = 1, d = p;
    if (kind === 'rev' || kind === 'fwd' || kind === 'curt') { s1 = clamp(p / 0.4, 0, 1); s1 = s1 * s1 * (3 - 2 * s1); d = clamp((p - 0.35) / 0.65, 0, 1); d = d * d * (3 - 2 * d); }
    const step = 0.75, rev = kind === 'rev', fwd = kind === 'fwd', bulg = kind === 'bulg';
    const curt = kind === 'curt', frontZ = fwd ? lerp(0, step, s1) : 0, rearZ = (rev || curt) ? lerp(0, -step * (curt ? 0.55 : 1), s1) : fwd ? 0 : -step;
    const hipY = lerp(lerp(0.95, 0.8, s1), 0.55, d), hipZ = (frontZ + rearZ) / 2 - 0.02;
    const hipC = V(0, hipY, hipZ);
    const lift = (rev || fwd) ? 0.14 * Math.sin(Math.PI * s1) * (1 - d) : 0;
    const dir = UP.clone().add(V(0, 0, 0.06)).normalize(), fr = V(0, -0.06, 1).normalize();
    const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(FWD, 0.04), FWD);
    let rearY = 0.2, frontY = DIM.ankleH;
    if (bulg) rearY = 0.56; else if (rev || curt) rearY = lerp(DIM.ankleH, 0.2, s1) + lift; else if (fwd) { rearY = lerp(DIM.ankleH, 0.2, d); frontY = DIM.ankleH + lift; }
    const frontA = V(0.11, frontY, frontZ), rearA = V(curt ? lerp(-0.11, 0.2, s1) : -0.11, rearY, rearZ - (bulg ? 0.05 : 0));
    const toeOf = (A) => { const dy = Math.max(0, A.y - 0.02); return A.clone().add(V(0, -dy, Math.sqrt(Math.max(0.0004, 0.04 - dy * dy)))); };
    legIK(pose, 1, V(DIM.hipHalf, hipY, hipZ), frontA, V(0.1, 0.3, 1), FWD, toeOf(frontA));
    legIK(pose, -1, V(-DIM.hipHalf, hipY, hipZ), rearA, V(-0.1, -1, -0.2), FWD, bulg ? rearA.clone().add(V(0, -0.02, -0.17)) : toeOf(rearA));
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.arms === 'hips') armIK(pose, s, sh, hipC.clone().add(V(s * 0.2, 0.05, 0.0)), V(s, 0, -0.6), FWD, FWD);
      else if (o.arms === 'goblet') armIK(pose, s, sh, sp.neck.clone().add(V(s * 0.05, -0.18, 0.15)), V(0, -1, 0), FWD, V(-s, 0, 0), dir);
      else if (o.arms === 'back') { const c = sp.neck.clone().sub(fr.clone().multiplyScalar(0.08)); armIK(pose, s, sh, c.add(sp.left.clone().multiplyScalar(s * 0.3)), V(0, -1, -0.5), FWD, FWD); }
      else armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.55, 0.02)), V(0, 0, -1), FWD, V(-s, 0, 0));
    });
    if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
    else if (o.tool === 'db1' || o.tool === 'kb') pose.equip.item = { type: o.tool, pos: sp.neck.clone().add(V(0, -0.2, 0.17)), axis: V(0, 1, 0) };
    else if (o.tool === 'bar') pose.equip.barbell = { a: sp.neck.clone().add(sp.left.clone().multiplyScalar(0.3)).sub(fr.clone().multiplyScalar(0.08)), b: sp.neck.clone().add(sp.left.clone().multiplyScalar(-0.3)).sub(fr.clone().multiplyScalar(0.08)) };
    if (bulg) pose.equip.boxes = [box(0, 0.25, rearZ - 0.2, 0.5, 0.5, 0.4, 'pad')];
    return pose;
  };
}

/* ---------- 11. hip hinge: Romanian deadlift, deadlift, good morning ---------- */
function hinge(o) {
  return function (p) {
    const pose = newPose(), dl = o.kind === 'deadlift', q = dl ? 1 - p : p;
    const tau = rad(dl ? lerp(3, 52, q) : lerp(4, 74, q)), hipZ = lerp(0, dl ? -0.3 : -0.2, q), hipY = dl ? lerp(0.95, 0.54, q) : lerp(0.95, 0.9, q); /* RDL: hips travel back, knees keep a soft bend (not a squat) */
    const hipC = V(0, hipY, hipZ), dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(UP, 0.6).add(V(0, 0, 0.1)), FWD);
    [1, -1].forEach(function (s) { const a = V(s * 0.12, DIM.ankleH, 0); legIK(pose, s, V(s * DIM.hipHalf, hipY, hipZ), a, V(0, 0.2, 1), FWD, flatFoot(a, s, s * 0.12)); });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.arms === 'back') { const c = sp.neck.clone().sub(fr.clone().multiplyScalar(0.08)); armIK(pose, s, sh, c.add(sp.left.clone().multiplyScalar(s * 0.3)), V(0, -1, -0.5), FWD, FWD); }
      else if (o.arms === 'head') armIK(pose, s, sh, sp.neck.clone().add(dir.clone().multiplyScalar(0.2)).sub(fr.clone().multiplyScalar(0.09)).add(sp.left.clone().multiplyScalar(s * 0.07)), V(s, 0.2, 0), FWD, FWD);
      else { const wr = V(s * (o.tool === 'bar' ? 0.22 : 0.13), Math.max(dl ? 0.225 : 0.2, sh.y - 0.55), sh.z + 0.02); armIK(pose, s, sh, wr, V(0, 0, -1), FWD, o.tool === 'dumbbells' || o.tool === 'kb' ? V(-s, 0, 0) : FWD, V(0, -1, 0)); }
    });
    if (o.arms === 'back' && o.tool === 'bar') pose.equip.barbell = { a: sp.neck.clone().add(sp.left.clone().multiplyScalar(0.3)).sub(fr.clone().multiplyScalar(0.08)), b: sp.neck.clone().add(sp.left.clone().multiplyScalar(-0.3)).sub(fr.clone().multiplyScalar(0.08)) };
    else holdTool(pose, o.arms ? null : o.tool);
    if (!o.arms && o.tool === 'kb') { pose.equip.item = { type: 'kb', pos: mid(pose.segs.handL).add(mid(pose.segs.handR)).multiplyScalar(0.5), axis: V(0, 1, 0) }; delete pose.equip.dumbbells; }
    return pose;
  };
}

/* ---------- 12. hip thrust and glute bridge ---------- */
function bridge(o) {
  return function (p) {
    if (o.slide) { /* heels slide out along the floor while the hips stay lifted */
      const pose = newPose(), N = V(0, 0.13, -0.55), h = lerp(0.5, 0.4, p);
      const dy = h - N.y, zz = N.z + Math.sqrt(Math.max(0.0001, DIM.torso * DIM.torso - dy * dy));
      const hipC = V(0, h, zz), dir = N.clone().sub(hipC).normalize(), fr = V(0, -dir.z, dir.y);
      const sp = spine(pose, hipC, dir, fr, V(0, 0.12, -1), V(0, 1, 0.12));
      const ank = lerp(0.3, 0.8, p);
      [1, -1].forEach(function (s) { const a = V(s * 0.12, DIM.ankleH, zz + ank); legIK(pose, s, V(s * DIM.hipHalf, h, zz), a, V(0, 1, 0.3), UP.clone().lerp(FWD, 0.3), flatFoot(a, s, s * 0.05)); });
      [1, -1].forEach(function (s) { const sh0 = shoulders(sp, s); armIK(pose, s, sh0, V(s * 0.3, 0.06, sh0.z + 0.5), V(s * 0.2, -1, 0), FWD, V(0, -1, 0)); });
      pose.equip.boxes = [];
      return pose;
    }
    const pose = newPose(), N = V(0, o.bench ? 0.52 : 0.13, -0.55), h = lerp(o.bench ? 0.2 : 0.11, o.bench ? 0.56 : 0.42, p);
    const dy = h - N.y, zz = N.z + Math.sqrt(Math.max(0.0001, DIM.torso * DIM.torso - dy * dy));
    const hipC = V(0, h, zz), dir = N.clone().sub(hipC).normalize(), fr = V(0, -dir.z, dir.y);
    const sp = spine(pose, hipC, dir, fr, o.bench ? dir : V(0, 0.12, -1), o.bench ? fr : V(0, 1, 0.12));
    const ankZ = o.bench ? zz + 0.3 : 0.48;
    [1, -1].forEach(function (s) {
      if (o.single && s < 0) { /* free leg: straight, in line with the torso */
        const hp = V(s * DIM.hipHalf, h, zz), ld = dir.clone().negate(); if (ld.y < 0.25) { ld.y = 0.25; ld.normalize(); }
        const a = hp.clone().add(ld.multiplyScalar((DIM.thigh + DIM.shin) * 0.995));
        legIK(pose, s, hp, a, V(0, 0, 1), UP.clone().lerp(FWD, 0.3), a.clone().add(V(0, 0.1, 0.1))); return;
      }
      const a = V(s * (o.wide ? 0.34 : 0.2), DIM.ankleH, ankZ); legIK(pose, s, V(s * DIM.hipHalf, h, zz), a, V(s * (o.wide ? 0.4 : 0), 1, 0.3), UP.clone().lerp(FWD, 0.3), flatFoot(a, s, s * (o.wide ? 0.4 : 0.1)));
    });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.tool === 'bar' || o.tool === 'db1') armIK(pose, s, sh, hipC.clone().add(V(s * (o.tool === 'bar' ? 0.28 : 0.12), 0.03, 0.02)), V(s, -0.5, 0.3), FWD, FWD);
      else if (o.bench) armIK(pose, s, sh, hipC.clone().add(dir.clone().multiplyScalar(0.4)).add(fr.clone().multiplyScalar(0.13)).add(V(-s * 0.07, 0, 0)), V(s, 0.4, 0), FWD, FWD);
      else armIK(pose, s, sh, V(s * 0.3, 0.06, sh.z + 0.5), V(s * 0.2, -1, 0), FWD, V(0, -1, 0));
    });
    const c = hipC.clone().add(V(0, 0.14, 0.03));
    if (o.tool === 'bar') pose.equip.barbell = { a: c.clone().add(V(0.3, 0, 0)), b: c.clone().add(V(-0.3, 0, 0)) };
    else if (o.tool === 'db1') pose.equip.item = { type: 'db1', pos: c, axis: V(1, 0, 0) };
    pose.equip.boxes = o.bench ? [box(0, 0.42, -0.62, 0.45, 0.07, 0.5, 'pad'), box(0, 0.2, -0.62, 0.06, 0.4, 0.4, 'steel')] : [];
    return pose;
  };
}

/* ---------- 13. calf raise ---------- */
function calfRaise(o) {
  return function (p) {
    const pose = newPose(), hipC0 = 0.865 + DIM.ankleH;
    if (o.toeUp) {
      const q = p, pose2 = newPose(), hipC2 = V(0, DIM.ankleH + 0.86, -0.0);
      const sp2 = spine(pose2, hipC2, UP, FWD, UP.clone().lerp(FWD, 0.03), FWD);
      [1, -1].forEach(function (s) {
        const hp = V(s * DIM.hipHalf, hipC2.y, 0), a = V(s * 0.12, DIM.ankleH, 0), r = ik(hp, a, DIM.thigh, DIM.shin, FWD); pose2.clamped = pose2.clamped || r.clamped;
        const dy = lerp(-(DIM.ankleH - 0.02), 0.11, q), toe = a.clone().add(V(0, dy, Math.sqrt(Math.max(0.0004, 0.04 - dy * dy))));
        leg(pose2, s, hp, r.mid, r.end, toe, FWD, FWD, UP);
      });
      [1, -1].forEach(function (s) { const sh = shoulders(sp2, s); armIK(pose2, s, sh, sh.clone().add(V(s * 0.06, -0.55, -0.02)), V(0, 0, -1), FWD, V(-s, 0, 0)); });
      pose2.equip.boxes = o.wall ? [box(0, 1.0, -0.2, 1.2, 2.0, 0.05, 'dark')] : [];
      return pose2;
    }
    const up = 0.1 * p, az = 0.19 - Math.sqrt(0.2 * 0.2 - Math.pow(0.165 - (0.165 - 0), 2)) * 0 - (Math.sqrt(0.2 * 0.2 - Math.pow(0.165 - 0.1 * p * 0, 2))) * 0;
    const ankY = DIM.ankleH + up, toeZ = 0.19, ankZ = toeZ - Math.sqrt(Math.max(0.0001, 0.2 * 0.2 - Math.pow(ankY - 0.02, 2)));
    const hipC = V(0, ankY + 0.86, ankZ);
    const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.03), FWD);
    [1, -1].forEach(function (s) {
      const hp = V(s * DIM.hipHalf, hipC.y, hipC.z);
      if (o.single && s < 0) { /* free leg folded behind */
        const a = hp.clone().add(V(0, -0.5, -0.36)), r = ik(hp, a, DIM.thigh, DIM.shin, FWD); pose.clamped = pose.clamped || r.clamped;
        leg(pose, s, hp, r.mid, r.end, r.end.clone().add(V(0, -0.1, -0.1)), FWD, FWD, UP); return;
      }
      const a = V(s * (o.single ? 0.07 : 0.12), ankY, ankZ); const r = ik(hp, a, DIM.thigh, DIM.shin, FWD); pose.clamped = pose.clamped || r.clamped; leg(pose, s, hp, r.mid, r.end, V(s * (o.single ? 0.07 : 0.12), 0.02, toeZ), FWD, FWD, UP);
    });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s);
      if (o.arms === 'hips') armIK(pose, s, sh, hipC.clone().add(V(s * 0.2, 0.05, 0)), V(s, 0, -0.6), FWD, FWD);
      else armIK(pose, s, sh, sh.clone().add(V(s * 0.06, -0.55, 0.0)), V(0, 0, -1), FWD, V(-s, 0, 0));
    });
    if (o.tool === 'dumbbells') pose.equip.dumbbells = true;
    else if (o.tool === 'bar') pose.equip.barbell = { a: sp.neck.clone().add(sp.left.clone().multiplyScalar(0.3)).add(V(0, 0, -0.08)), b: sp.neck.clone().add(sp.left.clone().multiplyScalar(-0.3)).add(V(0, 0, -0.08)) };
    pose.equip.boxes = [];
    return pose;
  };
}

/* ---------- 14. shrug ---------- */
function shrug(o) {
  return function (p) {
    const pose = newPose(), hipC = V(0, 0.95, 0);
    const sp = spine(pose, hipC, UP, FWD, UP.clone().lerp(FWD, 0.03), FWD);
    standingLegs(pose, hipC, 0.12, 0.12);
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s, 0.055 * p), wr = sh.clone().add(V(s * (o.tool === 'bar' ? 0.04 : 0.07), -0.55, 0.0));
      armIK(pose, s, sh, wr, V(0, 0, -1), FWD, o.tool === 'bar' ? FWD : V(-s, 0, 0), V(0, -1, 0));
    });
    holdTool(pose, o.tool);
    return pose;
  };
}

/* ---------- 15. crunch, sit-up, leg raise ---------- */
function crunch(o) {
  return function (p) {
    const pose = newPose(), phi = rad(lerp(0, o.max || 32, p)), hipC = V(0, 0.1, 0);
    const dir = V(0, Math.sin(phi), -Math.cos(phi)), fr = V(0, Math.cos(phi), Math.sin(phi));
    const bend = Math.min(1, phi / rad(40));
    const head = dir.clone().add(V(0, 0.18 * bend + 0.05, 0)).normalize();
    const sp = spine(pose, hipC, dir, fr, head, V(0, 1, 0.2));
    [1, -1].forEach(function (s) { const a = V(s * 0.15, DIM.ankleH, 0.46); legIK(pose, s, V(s * DIM.hipHalf, 0.1, 0), a, V(0, 1, 0.2), UP.clone().lerp(FWD, 0.3), flatFoot(a, s, s * 0.1)); });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), hc = sp.neck.clone().add(head.clone().multiplyScalar(0.16));
      if (o.arms === 'chest') armIK(pose, s, sh, sp.neck.clone().add(fr.clone().multiplyScalar(0.12)).add(dir.clone().multiplyScalar(-0.08)).add(sp.left.clone().multiplyScalar(s * -0.02)), V(0, 0.6, 0.4), FWD, FWD);
      else armIK(pose, s, sh, hc.clone().sub(V(0, 0.07, 0).add(fr.clone().multiplyScalar(0.0))).add(sp.left.clone().multiplyScalar(s * 0.08)).add(V(0, 0.0, 0)), V(s, 0.3, -0.2), FWD, FWD);
    });
    pose.equip.boxes = [];
    return pose;
  };
}
function legRaise() {
  return function (p) {
    const pose = newPose(), hipC = V(0, 0.1, 0), dir = V(0, 0, -1), fr = UP;
    const sp = spine(pose, hipC, dir, fr, dir.clone().add(V(0, 0.2, 0)).normalize(), V(0, 1, 0.2));
    const a = rad(lerp(8, 88, p));
    [1, -1].forEach(function (s) {
      const hip = V(s * DIM.hipHalf, 0.1, 0), d = V(0, Math.sin(a), Math.cos(a)), knee = hip.clone().add(d.clone().multiplyScalar(DIM.thigh)), ank = knee.clone().add(d.clone().multiplyScalar(DIM.shin));
      leg(pose, s, hip, knee, ank, ank.clone().add(V(0, Math.cos(a) * -0.05 + Math.sin(a) * 0.2, Math.cos(a) * 0.2 - Math.sin(a) * 0.05)), FWD.clone().lerp(UP, 0.0).add(V(0, 1, 0).multiplyScalar(0.0)).add(V(0, 0, 0)), UP, d);
    });
    [1, -1].forEach(function (s) { const sh = shoulders(sp, s); armIK(pose, s, sh, V(s * 0.3, 0.09, -0.1), V(s * 0.3, 0.5, 0), V(0, 1, 0), V(0, -1, 0)); });
    pose.equip.boxes = [];
    return pose;
  };
}

/* ---------- 16. holds ---------- */
function plank() {
  return function (p) {
    const pose = newPose(), pivZ = -0.7, ankY = 0.19, elbowZ = 0.05;
    const sH = lerp(0.3, 0.3, p), L = DIM.thigh + DIM.shin + DIM.torso;
    const alpha = Math.asin((0.35 - ankY) / L);
    const u = V(0, Math.sin(alpha), Math.cos(alpha)), fr = V(0, -Math.cos(alpha), Math.sin(alpha));
    const A = V(0, ankY, pivZ + 0.1), hipC = A.clone().add(u.clone().multiplyScalar(DIM.thigh + DIM.shin));
    const sp = spine(pose, hipC, u, fr, u.clone().add(V(0, -0.3, 0)).normalize(), V(0, -1, 0.15));
    [1, -1].forEach(function (s) {
      const hip = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf)), ank = V(s * DIM.hipHalf, ankY, pivZ + 0.1), knee = hip.clone().lerp(ank, 0.5);
      leg(pose, s, hip, knee, ank, V(s * DIM.hipHalf, 0.02, pivZ), fr, fr, V(0, 0.4, 0.9));
    });
    const ez = pivZ + L * Math.cos(alpha) + 0.0;
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), el = V(s * 0.2, 0.05, sh.z), wr = V(s * 0.17, 0.05, sh.z + DIM.farm);
      arm(pose, s, sh, el, wr, wr.clone().add(V(0, 0, DIM.hand)), V(0, 0.2, 1), V(0, 1, 0), V(0, -1, 0));
      pose.joints['elbow' + (s > 0 ? 'L' : 'R')] = el.clone();
    });
    pose.equip.boxes = [];
    return pose;
  };
}
function wallSit() {
  return function (p) {
    const pose = newPose(), q = Math.min(1, p) * 0.93, hold = squatV({ arms: 'hips', depth: 1, lean: 3 })(q);
    hold.equip.boxes = [box(0, 1.0, -0.42, 1.2, 2.0, 0.05, 'dark')];
    return hold;
  };
}



/* ---------- flow: floor/standing sequences built from keyed poses (burpee, inchworm...). p=0 start, p=1 the far end of the movement ---------- */
const FLH = 0.4;
function fk(t, o) { return Object.assign({ t: t, hipY: 0.95, hipZ: 0, tau: 3, fm: 0, offY: -0.52, offZ: 0.02, hz: FLH, ay: DIM.ankleH, az: 0, toe: 0, air: 0 }, o); }
function plankK(t, alpha, AZ) {
  const a = rad(alpha);
  return fk(t, { hipY: 0.19 + 0.85 * Math.sin(a), hipZ: AZ + 0.85 * Math.cos(a), tau: 90 - alpha, fm: 1, hz: AZ + 1.333, ay: 0.19, az: AZ, toe: 1 });
}
const FLOWKEYS = {
  burpee: [fk(0, { offY: 0.55, offZ: 0 }), fk(0.08), fk(0.16, { hipY: 0.62, hipZ: -0.12, tau: 40, offY: -0.5 }),
    fk(0.28, { hipY: 0.38, hipZ: -0.22, tau: 72, fm: 1, hz: FLH }), fk(0.45, { hipY: 0.41, hipZ: -0.16, tau: 73, fm: 1, hz: FLH, ay: 0.3, az: -0.5, toe: 0.5 }),
    plankK(0.62, 16.5, -0.933), plankK(1, 2, -0.933)],
  thrust: [fk(0), fk(0.2, { hipY: 0.62, hipZ: -0.12, tau: 40, offY: -0.5 }),
    fk(0.38, { hipY: 0.38, hipZ: -0.22, tau: 72, fm: 1, hz: FLH }), fk(0.66, { hipY: 0.41, hipZ: -0.16, tau: 73, fm: 1, hz: FLH, ay: 0.3, az: -0.5, toe: 0.5 }),
    plankK(1, 16.5, -0.933)],
  inchworm: [fk(0), fk(0.22, { hipY: 0.93, hipZ: -0.06, tau: 160, fm: 1, hz: 0.25 }), fk(0.4, { hipY: 0.94, hipZ: 0.15, tau: 140, fm: 1, hz: 0.5 }),
    fk(0.62, { hipY: 0.75, hipZ: 0.45, tau: 110, fm: 1, hz: 0.95, ay: 0.13, toe: 0.5 }), plankK(1, 16.5, 0)],
  dog: [plankK(0, 16.5, 0), fk(0.55, { hipY: 0.62, hipZ: 0.76, tau: 95, fm: 1, hz: 1.333, ay: 0.14, az: 0.12, toe: 0.7 }), fk(1, { hipY: 0.8, hipZ: 0.677, tau: 119, fm: 1, hz: 1.333, ay: 0.085, az: 0.237, toe: 0.2 })],
  pikePush: [plankK(0, 16.5, 0), plankK(0.4, 2, 0), plankK(0.62, 16.5, 0), fk(1, { hipY: 0.8, hipZ: 0.677, tau: 119, fm: 1, hz: 1.333, ay: 0.085, az: 0.237, toe: 0.2 })],
  inchwormPush: [fk(0), fk(0.18, { hipY: 0.93, hipZ: -0.06, tau: 160, fm: 1, hz: 0.25 }), fk(0.32, { hipY: 0.94, hipZ: 0.15, tau: 140, fm: 1, hz: 0.5 }),
    fk(0.5, { hipY: 0.75, hipZ: 0.45, tau: 110, fm: 1, hz: 0.95, ay: 0.13, toe: 0.5 }), plankK(0.7, 16.5, 0), plankK(1, 2, 0)]
};
function flow(o) {
  const keys = o.keys, sm = (x) => x * x * (3 - 2 * x), N = ['hipY', 'hipZ', 'tau', 'fm', 'offY', 'offZ', 'hz', 'ay', 'az', 'toe', 'air'];
  return function (p) {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], u = sm(clamp((p - a.t) / (b.t - a.t), 0, 1)), k = {};
    N.forEach(function (n) { k[n] = lerp(a[n], b[n], u); });
    const pose = newPose(), tau = rad(k.tau), dir = V(0, Math.cos(tau), Math.sin(tau)), fr = V(0, -Math.sin(tau), Math.cos(tau));
    const ht = rad(k.tau - 17 * clamp((k.tau - 30) / 40, 0, 1) + 27 * clamp((k.tau - 100) / 30, 0, 1)), hipC = V(0, k.hipY, k.hipZ);
    const sp = spine(pose, hipC, dir, fr, V(0, Math.cos(ht), Math.sin(ht)), fr);
    const fL = FWD.clone().lerp(fr, clamp((k.tau - 20) / 50, 0, 1)).normalize();
    [1, -1].forEach(function (s) {
      const hip = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf)), sx = lerp(0.12, DIM.hipHalf, k.toe), ank = V(s * sx, k.ay + k.air, k.az);
      const tf = flatFoot(ank, s, s * 0.08), td = V(s * sx, 0.02 + k.air, k.az - 0.1), lv = ank.clone().sub(hip); if (lv.length() > 0.84) ank.copy(hip).add(lv.multiplyScalar(0.84 / lv.length()));
      legIK(pose, s, hip, ank, V(s * 0.3, 0.3, 1), fL, tf.lerp(td, k.toe));
    });
    [1, -1].forEach(function (s) {
      const sh = shoulders(sp, s), fm = k.fm, rel = sh.clone().add(V(s * 0.04, k.offY, k.offZ)), fl = V(s * 0.2, 0.045, k.hz);
      const wr = rel.lerp(fl, fm), vv = wr.clone().sub(sh); if (vv.length() > 0.545) wr.copy(sh).add(vv.multiplyScalar(0.545 / vv.length()));
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.3, -0.3, -1).lerp(V(s * 0.6, 0.35, -1), fm));
      pose.clamped = pose.clamped || r.clamped;
      const fd = r.end.clone().sub(r.mid).normalize().lerp(V(0, -0.05, 1), fm).normalize();
      arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), FWD.clone().lerp(V(0, 0.2, 1), fm), V(-s, 0, 0).lerp(V(0, 0.1, -1), fm).normalize(), V(-s, 0, 0).lerp(V(0, -1, 0), fm).normalize());
    });
    pose.equip.boxes = [];
    return pose;
  };
}


/* seated lat pulldown family: grip width / orientation variants of the benchmark pulldown (the machine is drawn by the viewer) */
function pulldown(o) {
  return function (p) {
    const pose = newPose(), G = PULLDOWN, gh = o.gx || G.gripHalf, hipC = V(0, G.hipY, 0);
    const tau = rad(lerp(8, 22, p)), dir = V(0, Math.cos(tau), -Math.sin(tau)), fr = V(0, Math.sin(tau), Math.cos(tau));
    const sp = spine(pose, hipC, dir, fr, UP.clone().lerp(dir, 0.4), FWD);
    [1, -1].forEach(function (s) {
      const hip = V(s * DIM.hipHalf, G.hipY, 0), ankle = V(s * 0.15, DIM.ankleH, G.anklesZ), r = ik(hip, ankle, DIM.thigh, DIM.shin, V(0, 1, 0.45));
      leg(pose, s, hip, r.mid, ankle, flatFoot(ankle, s, s * 0.1), UP.clone().lerp(FWD, 0.2), FWD, UP);
    });
    const S0 = sp.neck, barY = lerp(S0.y + 0.55, S0.y - 0.06, p), barZ = lerp(S0.z + 0.12, S0.z + 0.19, p);
    pose.equip = { machine: true };
    [1, -1].forEach(function (s) {
      const sh = sp.neck.clone().add(sp.left.clone().multiplyScalar(s * DIM.shoulderHalf));
      if (o.single && s < 0) { armIK(pose, s, sh, V(s * 0.2, G.hipY + 0.12, 0.1), V(s * 0.5, -1, -0.5), FWD, V(-s, 0, 0)); return; }
      const wr = V(s * gh, barY - 0.05, barZ - 0.02), r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * 0.55, -1, -0.45));
      pose.clamped = pose.clamped || r.clamped;
      const fd = r.end.clone().sub(r.mid).normalize();
      arm(pose, s, sh, r.mid, r.end, r.end.clone().add(fd.multiplyScalar(DIM.hand)), FWD, FWD, FWD);
    });
    return pose;
  };
}

/* ---------- registry ---------- */
function deadHang() { const pu = pullup({ grip: 'pro', gx: 0.3 }); return function () { return pu(0); }; }
/* pike push-up: hips high in an inverted V, head lowers between the hands */
function pikeV(o) {
  return function (p) {
    if (o.rev) p = 1 - p;
    const pose = newPose(), fh = o.feetH || 0, hx = o.hx || 0.25, legL = DIM.thigh + DIM.shin - 0.01;
    const A0 = V(0, 0.12 + fh, -0.62 - (o.back || 0)), hz = lerp(-0.26 - (o.back || 0) * 0.5, -0.06, p), dz = hz - A0.z;
    const hy = A0.y + Math.sqrt(Math.max(0.01, legL * legL - dz * dz)), hipC = V(0, hy, hz);
    const hz0 = 0.1 + (o.handZ || 0), shT = V(0, lerp(0.64, 0.36, p) + fh * 0.2, lerp(hz0 + 0.02, hz0 + 0.12, p));
    const dir = shT.clone().sub(hipC).normalize(), fr = V(0, -dir.z, dir.y).normalize();
    const sp = spine(pose, hipC, dir, fr, dir.clone().lerp(V(0, -1, 0.2), 0.45).normalize(), V(0, -1, 0.1));
    [1, -1].forEach(function (s) {
      const hip = hipC.clone().add(sp.left.clone().multiplyScalar(s * DIM.hipHalf)), ank = V(s * 0.1, A0.y, A0.z), toe = V(s * 0.1, 0.02 + fh, A0.z - 0.1);
      legIK(pose, s, hip, ank, V(0, 0.3, 1), fr, toe);
      const sh = shoulders(sp, s), wr = V(s * hx, 0.045, hz0);
      const r = ik(sh, wr, DIM.uarm, DIM.farm, V(s * (o.flare || 0.5), 0.35, -1)); pose.clamped = pose.clamped || r.clamped;
      arm(pose, s, sh, r.mid, r.end, r.end.clone().add(V(0, -0.01, DIM.hand)), V(0, 0.2, 1), V(0, 0.1, -1), V(0, -1, 0));
    });
    pose.equip.boxes = fh ? [box(0, fh / 2, A0.z - 0.12, 0.5, fh, 0.4, 'pad')] : [];
    return pose;
  };
}
const FAM = { pulldown, flow, thruster, pikeV, deadHang, curl, press, raise, triceps, bentRow, pullup, lyingPress, lyingFly, pushupV, squatV, lunge, hinge, bridge, calfRaise, shrug, crunch, legRaise, plank, wallSit };

const D = 'dumbbells';
/* Each rule: [test(id), family, options, timeline kind, extra text, camera view]. First match wins. */
const R = [];
function rule(re, fam, opts, tl, text, view, extra) { R.push({ re: re, fam: fam, o: opts || {}, tl: tl, text: text, view: view || 'side', extra: extra || {} }); }

const TX = {
  pull: { start: 'Sit tall with your thighs under the pad and your arms nearly straight.', con: ['Pull down', 'Drive your elbows down and back and bring the bar to your upper chest.'], top: ['Squeeze', 'Chest up, squeeze your back.'], ecc: ['Return slowly', 'Let the bar rise until your arms are straight again.'] },
  crunchx: { start: 'Set up with your core braced and your lower back controlled.', con: ['Curl up', 'Lift with your abs, not by pulling on your neck.'], top: ['Squeeze', 'Pause at the top with your abs tight.'], ecc: ['Lower slowly', 'Lower back down under control.'] },
  curl: { start: 'Stand tall with your arms down and the weights in your hands. Keep your upper arms still.', con: ['Curl up', 'Bend only at the elbows and bring the weight toward your shoulders.'], top: ['Squeeze at the top', 'Pause briefly without letting your elbows drift forward.'], ecc: ['Lower slowly', 'Lower under control until your arms are straight.'] },
  press: { start: 'Weights at shoulder height, ribs down, glutes tight.', con: ['Press up', 'Press straight up until your arms are almost straight.'], top: ['Top position', 'Hold briefly overhead without shrugging.'], ecc: ['Lower slowly', 'Lower back to shoulder height under control.'] },
  lateral: { start: 'Arms by your sides with a soft bend in the elbows.', con: ['Raise', 'Lift your arms out to the side up to about shoulder height.'], top: ['Top position', 'Pause with your arms level with your shoulders.'], ecc: ['Lower slowly', 'Lower slowly. Do not let the weights drop.'] },
  front: { start: 'Arms down in front of your thighs with a soft bend in the elbows.', con: ['Raise', 'Lift your arms forward up to about shoulder height.'], top: ['Top position', 'Pause with your arms level with your shoulders.'], ecc: ['Lower slowly', 'Lower slowly, keeping your body still.'] },
  pushdown: { start: 'Elbows at your sides, forearms level with the floor.', con: ['Press down', 'Straighten your elbows and push the handle down. The upper arms stay still.'], top: ['Squeeze', 'Arms straight with the triceps tight. Do not lean over the handle.'], ecc: ['Return slowly', 'Let your forearms rise back up under control.'] },
  overhead: { start: 'Weight overhead with your arms straight and your elbows pointing up.', con: ['Extend', 'Straighten your elbows and press the weight back up.'], top: ['Top position', 'Arms straight overhead. Keep your ribs down.'], ecc: ['Lower slowly', 'Bend only at the elbows to lower the weight behind your head.'] },
  row: { start: 'Hinge forward with a flat back and your arms hanging straight down.', con: ['Row', 'Pull your elbows back and bring the weight toward your lower ribs.'], top: ['Squeeze', 'Squeeze your shoulder blades together. Keep your back flat.'], ecc: ['Lower slowly', 'Lower the weight until your arms are straight again.'] },
  pullup: { start: 'Hang from the bar with your arms straight and your shoulders pulled down.', con: ['Pull up', 'Pull your elbows down toward your sides until your chin is over the bar.'], top: ['Top position', 'Chin over the bar, chest up. Do not swing.'], ecc: ['Lower slowly', 'Lower all the way down with control until your arms are straight.'] },
  bench: { start: 'Lie on your back with your feet flat on the floor and the weight over your chest, arms straight.', ecc: ['Lower down', 'Lower the weight to your chest with your elbows at about 45 degrees.'], top: ['Bottom position', 'The weight lightly touches the chest. Keep your shoulder blades pinched.'], con: ['Press up', 'Press the weight straight up until your arms are straight.'] },
  fly: { start: 'Lie back with the weights together above your chest and a soft bend in the elbows.', ecc: ['Open wide', 'Lower the weights out to the sides in a wide arc. Keep the elbow bend the same.'], top: ['Stretch', 'Stop when your upper arms are about level with your chest.'], con: ['Bring together', 'Squeeze your chest and bring the weights back together above you.'] },
  pushup: { start: 'Arms straight, hands under the shoulders, body in one straight line.', ecc: ['Lower down', 'Bend your elbows and lower your whole body as one piece.'], top: ['Bottom position', 'Chest close to the surface. Keep the body straight.'], con: ['Push up', 'Push away until your arms are straight.'] },
  squat: { start: 'Stand tall with your feet planted. Brace your abs.', ecc: ['Lower down', 'Push your hips back and bend your knees together. Keep your whole foot on the floor.'], top: ['Bottom position', 'Chest up, back flat, knees in line with your toes.'], con: ['Stand up', 'Push through your whole foot and squeeze your glutes to stand.'] },
  lunge: { start: 'Stand tall with your torso upright.', ecc: ['Lower down', 'Lower straight down. Your front knee tracks over your toes.'], top: ['Bottom position', 'Front thigh about level with the floor, torso upright.'], con: ['Drive up', 'Push through the front foot to stand back up.'] },
  hinge: { start: 'Stand tall with a soft bend in the knees.', ecc: ['Hinge down', 'Push your hips back, keep your back flat and let the weight slide down your legs.'], top: ['Stretch', 'Stop when you feel a stretch in the back of your thighs. Keep your back flat.'], con: ['Stand up', 'Drive your hips forward to stand tall.'] },
  deadlift: { start: 'Set up with the bar over your mid-foot, hips above your knees, back flat.', con: ['Lift', 'Push the floor away and stand up, keeping the bar close to your legs.'], top: ['Lockout', 'Stand tall with your glutes squeezed. Do not lean back.'], ecc: ['Lower', 'Push your hips back, then bend your knees to return the bar to the floor.'] },
  bridge: { start: 'Lie with your knees bent and your feet flat on the floor.', con: ['Lift', 'Drive through your heels and lift your hips until your body is in a straight line.'], top: ['Squeeze', 'Squeeze your glutes at the top. Do not arch your lower back.'], ecc: ['Lower', 'Lower your hips back down slowly.'] },
  calf: { start: 'Stand tall with your feet flat.', con: ['Rise up', 'Lift your heels as high as you can, up onto the balls of your feet.'], top: ['Top position', 'Pause at the top with your calves squeezed.'], ecc: ['Lower slowly', 'Lower your heels slowly until your feet are flat.'] },
  shrug: { start: 'Stand tall with your arms hanging straight.', con: ['Shrug', 'Lift your shoulders straight up toward your ears. Keep your arms straight.'], top: ['Squeeze', 'Pause at the top.'], ecc: ['Lower slowly', 'Lower your shoulders down slowly.'] },
  crunch: { start: 'Lie on your back with your knees bent and your feet flat.', con: ['Curl up', 'Curl your ribs toward your hips. Keep your lower back on the floor.'], top: ['Squeeze', 'Pause at the top with your abs tight.'], ecc: ['Lower slowly', 'Lower back down slowly.'] },
  legraise: { start: 'Lie flat with your legs straight and your hands by your sides.', con: ['Raise legs', 'Lift your straight legs up until they are vertical. Keep your lower back on the floor.'], top: ['Top position', 'Legs vertical.'], ecc: ['Lower slowly', 'Lower your legs slowly. Stop before your back arches.'] }
};

/* curls */
rule(/^band_curl$/, 'curl', { tool: 'band' }, 'con', TX.curl, 'threeq');
rule(/^cable_curl$/, 'curl', { tool: 'cable' }, 'con', TX.curl, 'threeq');
rule(/^(barbell_curl|barbell_curl_wide|barbell_curl_close)$/, 'curl', { tool: 'bar' }, 'con', TX.curl, 'threeq');
rule(/^hammer_curl$/, 'curl', { grip: 'neu', tool: D }, 'con', TX.curl, 'threeq');
rule(/^band_hammer_curl$/, 'curl', { grip: 'neu', tool: 'band' }, 'con', TX.curl, 'threeq');
rule(/^(cable_hammer_curl|cable_rope_hammer_curl)$/, 'curl', { grip: 'neu', tool: 'cable' }, 'con', TX.curl, 'threeq');
rule(/^barbell_reverse_curl$/, 'curl', { grip: 'pro', tool: 'bar' }, 'con', TX.curl, 'threeq');
rule(/^db_reverse_curl$/, 'curl', { grip: 'pro', tool: D }, 'con', TX.curl, 'threeq');
rule(/^(cable_reverse_curl|cable_reverse_curl_ez)$/, 'curl', { grip: 'pro', tool: 'cable' }, 'con', TX.curl, 'threeq');
/* presses overhead */
rule(/^band_shoulder_press$/, 'press', { tool: 'band' }, 'con', TX.press, 'front');
rule(/^barbell_overhead_press$/, 'press', { tool: 'bar' }, 'con', TX.press, 'front');
rule(/^db_neutral_press$/, 'press', { grip: 'neu', tool: D }, 'con', TX.press, 'front');
/* raises */
rule(/^db_lateral_raise$/, 'raise', { kind: 'lateral', tool: D }, 'con', TX.lateral, 'front');
rule(/^band_lateral_raise$/, 'raise', { kind: 'lateral', tool: 'band' }, 'con', TX.lateral, 'front');
rule(/^db_front_raise$/, 'raise', { kind: 'front', tool: D }, 'con', TX.front, 'side');
rule(/^band_front_raise$/, 'raise', { kind: 'front', tool: 'band' }, 'con', TX.front, 'side');
rule(/^barbell_front_raise$/, 'raise', { kind: 'front', tool: 'bar' }, 'con', TX.front, 'side');
/* triceps */
rule(/^triceps_pushdown$/, 'triceps', { kind: 'pushdown' }, 'con', TX.pushdown, 'side');
rule(/^band_triceps_pushdown$/, 'triceps', { kind: 'pushdown', tool: 'band' }, 'con', TX.pushdown, 'side');
rule(/^db_overhead_triceps$/, 'triceps', { kind: 'overhead', tool: 'db1' }, 'con', TX.overhead, 'side');
rule(/^kb_overhead_triceps$/, 'triceps', { kind: 'overhead', tool: 'kb' }, 'con', TX.overhead, 'side');
rule(/^band_overhead_triceps$/, 'triceps', { kind: 'overhead', tool: 'band' }, 'con', TX.overhead, 'side');
/* rows */
rule(/^(barbell_row|barbell_pendlay_row|barbell_row_pause)$/, 'bentRow', { tool: 'bar' }, 'con', TX.row, 'side');
rule(/^db_bent_row_two$/, 'bentRow', { tool: D, grip: 'neu' }, 'con', TX.row, 'side');
rule(/^barbell_underhand_row$/, 'bentRow', { grip: 'sup', tool: 'bar' }, 'con', TX.row, 'side');
/* pull-ups */
rule(/^(pullup|chest_to_bar_pullup)$/, 'pullup', { grip: 'pro' }, 'con', TX.pullup, 'threeq');
rule(/^wide_pullup$/, 'pullup', { grip: 'pro', gx: 0.4 }, 'con', TX.pullup, 'threeq');
rule(/^(chinup|close_grip_pullup)$/, 'pullup', { grip: 'sup', gx: 0.17 }, 'con', TX.pullup, 'threeq');
rule(/^neutral_pullup$/, 'pullup', { grip: 'neu', gx: 0.2 }, 'con', TX.pullup, 'threeq');
rule(/^ring_pullup$/, 'pullup', { grip: 'neu', gx: 0.2 }, 'con', TX.pullup, 'threeq');
rule(/^ring_chinup$/, 'pullup', { grip: 'sup', gx: 0.17 }, 'con', TX.pullup, 'threeq');
/* bench */
rule(/^(db_bench_press|db_bench_press_pause)$/, 'lyingPress', { surf: 0.45, tool: D }, 'ecc', TX.bench, 'side');
rule(/^(barbell_bench_press|barbell_wide_grip_press)$/, 'lyingPress', { surf: 0.45, tool: 'bar' }, 'ecc', TX.bench, 'side');
rule(/^barbell_close_grip_press$/, 'lyingPress', { surf: 0.45, tool: 'bar', grip: 'close' }, 'ecc', TX.bench, 'side');
rule(/^db_incline_press$/, 'lyingPress', { surf: 0.45, tool: D, incline: 30 }, 'ecc', TX.bench, 'side');
rule(/^db_incline_press_neutral$/, 'lyingPress', { surf: 0.45, tool: D, incline: 30, grip: 'neu' }, 'ecc', TX.bench, 'side');
rule(/^barbell_incline_press$/, 'lyingPress', { surf: 0.45, tool: 'bar', incline: 30 }, 'ecc', TX.bench, 'side');
rule(/^floor_db_press$/, 'lyingPress', { surf: 0, tool: D }, 'ecc', TX.bench, 'side');
rule(/^barbell_floor_press$/, 'lyingPress', { surf: 0, tool: 'bar' }, 'ecc', TX.bench, 'side');
rule(/^db_floor_fly$/, 'lyingFly', { surf: 0 }, 'ecc', TX.fly, 'front');
rule(/^db_incline_fly$/, 'lyingFly', { surf: 0.45, incline: 30 }, 'ecc', TX.fly, 'front');
/* push-ups */
rule(/^(incline_pushup)$/, 'pushupV', { handH: 0.45 }, 'ecc', TX.pushup, 'side');
rule(/^wide_incline_pushup$/, 'pushupV', { handH: 0.45, hx: 0.36, flare: 1.0 }, 'ecc', TX.pushup, 'side');
rule(/^feet_elevated_pushup$/, 'pushupV', { feetH: 0.45 }, 'ecc', TX.pushup, 'side');
rule(/^decline_pushup_wide$/, 'pushupV', { feetH: 0.45, hx: 0.36, flare: 1.0 }, 'ecc', TX.pushup, 'side');
rule(/^knee_pushup$/, 'pushupV', { knees: true }, 'ecc', TX.pushup, 'side');
rule(/^wide_knee_pushup$/, 'pushupV', { knees: true, hx: 0.36, flare: 1.0 }, 'ecc', TX.pushup, 'side');
rule(/^wide_pushup$/, 'pushupV', { hx: 0.36, flare: 1.0 }, 'ecc', TX.pushup, 'side');
rule(/^(diamond_pushup|close_grip_pushup)$/, 'pushupV', { hx: 0.07, flare: 0.1 }, 'ecc', TX.pushup, 'side');
rule(/^(tempo_pushup|negative_pushup)$/, 'pushupV', {}, 'ecc', TX.pushup, 'side');
/* squats */
rule(/^goblet_squat$/, 'squatV', { arms: 'goblet', tool: 'db1' }, 'ecc', TX.squat, 'side');
rule(/^kb_goblet_squat$/, 'squatV', { arms: 'goblet', tool: 'kb' }, 'ecc', TX.squat, 'side');
rule(/^(barbell_squat|barbell_pause_squat|barbell_box_squat)$/, 'squatV', { arms: 'back', tool: 'bar' }, 'ecc', TX.squat, 'side');
rule(/^barbell_front_squat$/, 'squatV', { arms: 'front', tool: 'bar' }, 'ecc', TX.squat, 'side');
rule(/^sumo_squat$/, 'squatV', { stance: 0.27, yaw: 0.75, lean: 20 }, 'ecc', TX.squat, 'front');
rule(/^db_sumo_squat$/, 'squatV', { stance: 0.27, yaw: 0.75, lean: 20, arms: 'goblet', tool: 'db1' }, 'ecc', TX.squat, 'front');
rule(/^(pause_squat|tempo_squat|box_squat_chair)$/, 'squatV', {}, 'ecc', TX.squat, 'side');
rule(/^narrow_squat$/, 'squatV', { stance: 0.085, yaw: 0.05 }, 'ecc', TX.squat, 'side');
rule(/^prisoner_squat$/, 'squatV', { arms: 'head' }, 'ecc', TX.squat, 'side');
/* lunges */
rule(/^reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'hips' }, 'ecc', TX.lunge, 'side');
rule(/^db_reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'side');
rule(/^barbell_reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'back', tool: 'bar' }, 'ecc', TX.lunge, 'side');
rule(/^forward_lunge$/, 'lunge', { kind: 'fwd', arms: 'hips' }, 'ecc', TX.lunge, 'side');
rule(/^db_lunge$/, 'lunge', { kind: 'fwd', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'side');
rule(/^barbell_lunge$/, 'lunge', { kind: 'fwd', arms: 'back', tool: 'bar' }, 'ecc', TX.lunge, 'side');
rule(/^split_squat$/, 'lunge', { kind: 'split', arms: 'hips' }, 'ecc', TX.lunge, 'side');
rule(/^db_split_squat$/, 'lunge', { kind: 'split', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'side');
rule(/^barbell_split_squat$/, 'lunge', { kind: 'split', arms: 'back', tool: 'bar' }, 'ecc', TX.lunge, 'side');
rule(/^bulgarian_split_squat$/, 'lunge', { kind: 'bulg', arms: 'hips' }, 'ecc', TX.lunge, 'side');
rule(/^db_bulgarian_split_squat$/, 'lunge', { kind: 'bulg', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'side');
rule(/^barbell_bulgarian_split_squat$/, 'lunge', { kind: 'bulg', arms: 'back', tool: 'bar' }, 'ecc', TX.lunge, 'side');
/* hinges */
rule(/^(romanian_deadlift|barbell_rdl|barbell_stiff_leg_deadlift)$/, 'hinge', { kind: 'rdl', tool: 'bar' }, 'ecc', TX.hinge, 'side');
rule(/^db_stiff_leg_deadlift$/, 'hinge', { kind: 'rdl', tool: D }, 'ecc', TX.hinge, 'side');
rule(/^(barbell_deadlift|barbell_pause_deadlift)$/, 'hinge', { kind: 'deadlift', tool: 'bar' }, 'con', TX.deadlift, 'side');
rule(/^db_deadlift$/, 'hinge', { kind: 'deadlift', tool: D }, 'con', TX.deadlift, 'side');
rule(/^kb_deadlift$/, 'hinge', { kind: 'deadlift', tool: 'kb' }, 'con', TX.deadlift, 'side');
rule(/^barbell_good_morning$/, 'hinge', { kind: 'rdl', arms: 'back', tool: 'bar' }, 'ecc', TX.hinge, 'side');
rule(/^good_morning_bw$/, 'hinge', { kind: 'rdl', arms: 'head' }, 'ecc', TX.hinge, 'side');
/* bridges and thrusts */
rule(/^glute_bridge$/, 'bridge', {}, 'con', TX.bridge, 'side');
rule(/^hip_thrust_bench$/, 'bridge', { bench: true }, 'con', TX.bridge, 'side');
rule(/^barbell_hip_thrust$/, 'bridge', { bench: true, tool: 'bar' }, 'con', TX.bridge, 'side');
rule(/^(db_hip_thrust|kb_hip_thrust)$/, 'bridge', { bench: true, tool: 'db1' }, 'con', TX.bridge, 'side');
rule(/^(db_glute_bridge)$/, 'bridge', { tool: 'db1' }, 'con', TX.bridge, 'side');
rule(/^(barbell_glute_bridge)$/, 'bridge', { tool: 'bar' }, 'con', TX.bridge, 'side');
/* calves */
rule(/^calf_raise$/, 'calfRaise', {}, 'con', TX.calf, 'side');
rule(/^db_calf_raise$/, 'calfRaise', { tool: 'dumbbells' }, 'con', TX.calf, 'side');
rule(/^barbell_calf_raise$/, 'calfRaise', { tool: 'bar' }, 'con', TX.calf, 'side');
/* shrugs */
rule(/^db_shrug$/, 'shrug', { tool: D }, 'con', TX.shrug, 'front');
rule(/^barbell_shrug$/, 'shrug', { tool: 'bar' }, 'con', TX.shrug, 'front');
/* core */
rule(/^crunch$/, 'crunch', { arms: 'head' }, 'con', TX.crunch, 'side');
rule(/^situp$/, 'crunch', { arms: 'chest', max: 75 }, 'con', TX.crunch, 'side');
rule(/^leg_raise$/, 'legRaise', {}, 'con', TX.legraise, 'side');
/* holds */
rule(/^plank$/, 'plank', {}, 'hold', { start: 'Forearms on the floor, elbows under your shoulders, body in one straight line.', top: 'Squeeze your glutes and abs. Do not let your hips sag or pike.' }, 'side');
rule(/^wall_sit$/, 'wallSit', {}, 'hold', { start: 'Stand with your back against a wall.', con: 'Slide down until your thighs are about parallel to the floor.', top: 'Keep your back flat on the wall and your knees over your ankles.' }, 'side');
rule(/^dead_hang$/, 'deadHang', {}, 'hold', { start: 'Hang from the bar with your arms straight.', top: 'Hold with your shoulders pulled down away from your ears.' }, 'threeq');

const KIT = { FAM, rule, D, TX, armIK, legIK, shoulders, holdTool, palmsFacing, box, mid, clamp, lyingBase, lyingBoxes };
installKf(KIT);
installUpper(KIT);
installLower(KIT);
installCore(KIT);

const CACHE = {};
const FRAME = { side: { target: [0, 0.9, 0.05], dist: 4.0 }, front: { target: [0, 1.0, 0.05], dist: 4.0 }, threeq: { target: [0, 1.05, 0.05], dist: 4.2 } };
function tlFor(r) {
  if (r.tl === 'ecc') return tlEcc(r.text);
  if (r.tl === 'hold') return tlHold({ start: r.text.start, con: r.text.con, top: r.text.top });
  return tlCon(r.text);
}
function frameFor(r, fam) {
  const f = FRAME[r.view] || FRAME.side;
  const fr = { target: f.target.slice(), dist: f.dist };
  if (fam === 'pullup') { fr.target = [0, 1.15, 0]; fr.dist = 4.8; }
  if (fam === 'pushupV' || fam === 'plank' || fam === 'crunch' || fam === 'legRaise' || fam === 'lyingPress' || fam === 'lyingFly' || fam === 'bridge') { fr.target = [0, 0.45, 0]; fr.dist = 4.2; }
  return fr;
}
/* Returns an animation object for any library exercise that has a movement-family rule, else null. */
const LOOPS = { march: 1, jack: 1, jump: 1, climber: 1, plankJack: 1, plankTap: 1, flutter: 1, crunchT: 1, rtwist: 1, deadBug: 1, birdDog: 1, hydrant: 1, donkey: 1, vsit: 1, revCrunch: 1, kf: 1 };

/* ---------- additional variants built on the families above ---------- */
rule(/^(tuck_crunch)$/, 'crunchT', { legsUp: true }, 'con', TX.crunchx, 'side');
rule(/^jackknife_situp$/, 'vsit', {}, 'con', TX.crunchx, 'side');
rule(/^pike_crunch$/, 'vsit', { max: 50 }, 'con', TX.crunchx, 'side');
rule(/^seated_torso_twist$/, 'rtwist', {}, 'con', TX.crunchx, 'front');
rule(/^pushup_shoulder_tap$/, 'plankTap', {}, 'con', TX.crunchx, 'front');
rule(/^(walking_lunge_pulse|isometric_lunge_pulse)$/, 'lunge', { kind: 'split', arms: 'hips', win: [0.5, 1] }, 'ecc', TX.lunge, 'side');
rule(/^frog_squat$/, 'squatV', { stance: 0.32, yaw: 0.8, lean: 32, arms: 'hips' }, 'ecc', TX.squat, 'front');
rule(/^overhead_squat_bw$/, 'squatV', { arms: 'overhead', lean: 28 }, 'ecc', TX.squat, 'side');
rule(/^barbell_overhead_squat$/, 'squatV', { arms: 'overhead', tool: 'bar', lean: 28 }, 'ecc', TX.squat, 'side');
rule(/^(db_goblet_reverse_lunge)$/, 'lunge', { kind: 'rev', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^(db_goblet_lunge)$/, 'lunge', { kind: 'fwd', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^cable_overhead_triceps$/, 'triceps', { kind: 'overhead' }, 'con', TX.overhead, 'side');
rule(/^cable_reverse_pushdown$/, 'triceps', { kind: 'pushdown', grip: 'sup' }, 'con', TX.pushdown, 'side');
rule(/^single_leg_bridge$/, 'bridge', { single: true }, 'con', TX.bridge, 'side');
rule(/^single_leg_hip_thrust$/, 'bridge', { bench: true, single: true }, 'con', TX.bridge, 'side');
rule(/^kb_reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'goblet', tool: 'kb' }, 'ecc', TX.lunge, 'side');
rule(/^kb_lunge_forward$/, 'lunge', { kind: 'fwd', arms: 'goblet', tool: 'kb' }, 'ecc', TX.lunge, 'side');
rule(/^staggered_squat$/, 'lunge', { kind: 'split', arms: 'hips' }, 'ecc', TX.lunge, 'side');
rule(/^db_staggered_squat$/, 'lunge', { kind: 'split', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'side');
rule(/^db_thruster$/, 'thruster', { tool: 'dumbbells' }, 'con', TX.squat, 'side');
rule(/^barbell_thruster$/, 'thruster', { tool: 'bar' }, 'con', TX.squat, 'side');
rule(/^bodyweight_thruster$/, 'thruster', {}, 'con', TX.squat, 'side');
rule(/^db_push_press$/, 'press', { tool: D, dip: true }, 'con', TX.press, 'side');
rule(/^barbell_push_press$/, 'press', { tool: 'bar', dip: true }, 'con', TX.press, 'side');
rule(/^single_leg_calf_raise$/, 'calfRaise', { single: true, arms: 'hips' }, 'con', TX.calf, 'side');
rule(/^staggered_pushup$/, 'pushupV', { stag: true }, 'ecc', TX.pushup, 'side');
rule(/^one_leg_pushup$/, 'pushupV', { oneLeg: true }, 'ecc', TX.pushup, 'side');
rule(/^l_sit_pullup$/, 'pullup', { grip: 'pro', lsit: true }, 'con', TX.pullup, 'threeq');
rule(/^(backpack_lunge)$/, 'lunge', { kind: 'fwd', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^backpack_reverse_lunge$/, 'lunge', { kind: 'rev', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^backpack_split_squat$/, 'lunge', { kind: 'split', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^backpack_bulgarian_split_squat$/, 'lunge', { kind: 'bulg', arms: 'goblet', tool: 'db1' }, 'ecc', TX.lunge, 'side');
rule(/^backpack_overhead_triceps$/, 'triceps', { kind: 'overhead', tool: 'db1' }, 'con', TX.overhead, 'side');
rule(/^kb_press$/, 'press', { tool: 'kb', single: true }, 'con', TX.press, 'front');
rule(/^kb_push_press$/, 'press', { tool: 'kb', single: true, dip: true }, 'con', TX.press, 'front');
rule(/^cable_triceps_pushdown_single$/, 'triceps', { kind: 'pushdown', single: true, tool: 'cable' }, 'con', TX.pushdown, 'side');
rule(/^(toe_raise)$/, 'calfRaise', { toeUp: true, wall: true }, 'con', TX.calf, 'side');
rule(/^slider_hamstring_curl$/, 'bridge', { slide: true }, 'con', TX.bridge, 'side');
rule(/^burpee$/, 'flow', { keys: FLOWKEYS.burpee }, 'con', TX.crunchx, 'side');
rule(/^(half_burpee|squat_thrust)$/, 'flow', { keys: FLOWKEYS.thrust }, 'con', TX.crunchx, 'side');
rule(/^(inchworm|plank_walkout)$/, 'flow', { keys: FLOWKEYS.inchworm }, 'con', TX.crunchx, 'side');
rule(/^(inchworm_pushup|walkout_pushup)$/, 'flow', { keys: FLOWKEYS.inchwormPush }, 'con', TX.crunchx, 'side');
rule(/^plank_to_down_dog$/, 'flow', { keys: FLOWKEYS.dog }, 'con', TX.crunchx, 'side');
rule(/^pushup_to_pike$/, 'flow', { keys: FLOWKEYS.pikePush }, 'con', TX.crunchx, 'side');
rule(/^reverse_hyper_floor$/, 'prone', { legs: 10, chest: 0, arms: 'head' }, 'con', TX.crunchx, 'side');
rule(/^close_grip_lat_pulldown$/, 'pulldown', { gx: 0.09 }, 'con', TX.pull, 'threeq');
rule(/^reverse_grip_lat_pulldown$/, 'pulldown', { gx: 0.13 }, 'con', TX.pull, 'threeq');
rule(/^machine_wide_pulldown$/, 'pulldown', { gx: 0.36 }, 'con', TX.pull, 'threeq');
rule(/^machine_neutral_pulldown$/, 'pulldown', { gx: 0.14 }, 'con', TX.pull, 'threeq');
rule(/^pike_pushup$/, 'pikeV', {}, 'ecc', TX.pushup, 'side');
rule(/^ring_pushup$/, 'pushupV', { handH: 0.22, noBox: true, hx: 0.22, flare: 0.8 }, 'ecc', TX.pushup, 'side');
rule(/^flexed_arm_hang$/, 'pullup', { grip: 'pro' }, 'hold', { start: 'Grip the bar with your palms facing away.', con: 'Pull until your chin is above the bar.', top: 'Hold with your chin over the bar and your elbows bent.' }, 'threeq');
rule(/^(eccentric_calf_drop|heel_drop_calf)$/, 'calfRaise', {}, 'ecc', TX.calf, 'side');
rule(/^wall_tibialis_raise$/, 'calfRaise', { toeUp: true, wall: true }, 'con', { start: 'Lean your back against a wall with your feet a step in front and your legs straight.', con: ['Lift', 'Pull your toes up toward your shins, keeping your heels on the floor.'], top: ['Squeeze', 'Squeeze the front of your shins for a second.'], ecc: ['Lower', 'Lower your toes slowly back to the floor.'] }, 'side');
rule(/^halfway_hold_pushup$/, 'pushupV', { depth: 0.5 }, 'hold', { start: 'Start in a plank with your hands under your shoulders.', con: 'Lower halfway, until your elbows are at 90 degrees.', top: 'Hold halfway down with your body in a straight line.' }, 'side');
rule(/^db_single_leg_calf_raise$/, 'calfRaise', { single: true, tool: 'dumbbells' }, 'con', TX.calf, 'side');
rule(/^pike_hold$/, 'pikeV', { rev: true }, 'hold', { start: 'Start in a plank, then walk your feet in and lift your hips high.', con: 'Push the floor away and send your hips up.', top: 'Hold an upside-down V with straight arms and a long back.' }, 'side');
rule(/^(static_lunge_hold|split_squat_hold)$/, 'lunge', { kind: 'split', arms: 'hips' }, 'hold', { start: 'Step one foot far forward and stand tall.', con: 'Lower until both knees are bent to about 90 degrees.', top: 'Hold here with your weight even, your chest up and your front knee over your ankle.' }, 'side');
rule(/^calf_isometric_hold$/, 'calfRaise', {}, 'hold', { start: 'Stand on the floor with your feet hip-width apart.', con: 'Rise as high as you can on your toes.', top: 'Hold at the top with your ankles straight and not rolling out.' }, 'side');
rule(/^single_leg_calf_hold$/, 'calfRaise', { single: true, arms: 'hips' }, 'hold', { start: 'Stand on one foot with your hands on your hips.', con: 'Rise as high as you can on your toes.', top: 'Hold at the top and keep your ankle straight.' }, 'side');
rule(/^chinup_hold$/, 'pullup', { grip: 'sup', gx: 0.17 }, 'hold', { start: 'Grip the bar with your palms facing you.', con: 'Pull until your chin is above the bar.', top: 'Hold with your shoulders down and your core tight.' }, 'threeq');
rule(/^squat_pulse$/, 'squatV', { win: [0.55, 1] }, 'ecc', TX.squat, 'side');
rule(/^sumo_squat_pulse$/, 'squatV', { stance: 0.27, yaw: 0.75, lean: 20, win: [0.55, 1] }, 'ecc', TX.squat, 'front');
rule(/^curtsy_lunge$/, 'lunge', { kind: 'curt', arms: 'hips' }, 'ecc', TX.lunge, 'front');
rule(/^db_curtsy_lunge$/, 'lunge', { kind: 'curt', arms: 'sides', tool: D }, 'ecc', TX.lunge, 'front');
rule(/^curtsy_lunge_pulse$/, 'lunge', { kind: 'curt', arms: 'hips', win: [0.5, 1] }, 'ecc', TX.lunge, 'front');
rule(/^split_squat_pulse$/, 'lunge', { kind: 'split', arms: 'hips', win: [0.5, 1] }, 'ecc', TX.lunge, 'side');
rule(/^wide_glute_bridge$/, 'bridge', { wide: true }, 'con', TX.bridge, 'side');
rule(/^bridge_pulse$/, 'bridge', { win: [0.55, 1] }, 'con', TX.bridge, 'side');
rule(/^slow_negative_calf_raise$/, 'calfRaise', {}, 'ecc', TX.calf, 'side');
rule(/^db_single_arm_press$/, 'press', { tool: D, single: true }, 'con', TX.press, 'front');
rule(/^(band_y_raise|cable_y_raise)$/, 'raise', { kind: 'y' }, 'con', TX.lateral, 'front');
rule(/^(band_shrug|cable_shrug)$/, 'shrug', {}, 'con', TX.shrug, 'front');
rule(/^band_good_morning$/, 'hinge', { kind: 'rdl', arms: 'head' }, 'ecc', TX.hinge, 'side');
rule(/^band_squat$/, 'squatV', { arms: 'front' }, 'ecc', TX.squat, 'side');
rule(/^cable_deadlift$/, 'hinge', { kind: 'deadlift' }, 'con', TX.deadlift, 'side');
rule(/^(negative_pullup|negative_chinup)$/, 'pullup', { grip: 'pro' }, 'ecc', TX.pullup, 'threeq');
rule(/^(scapular_pullup|pullup_bar_scap_shrug_hang)$/, 'pullup', { grip: 'pro', win: [0, 0.18] }, 'con', TX.pullup, 'threeq');

export function getAnim(exId, ex) {
  if (ANIMS[exId]) return ANIMS[exId];
  if (exId in CACHE) return CACHE[exId];
  let out = null;
  for (let i = 0; i < R.length; i++) {
    const r = R[i];
    if (!r.re.test(exId)) continue;
    if (ex && ex.timed && r.tl !== 'hold' && !LOOPS[r.fam]) continue; /* timed exercises only get a hold animation, unless the movement is a continuous loop (jacks, marching, climbers, kicks) */
    const fn = FAM[r.fam];
    const o = Object.assign({}, r.o);
    const f0 = fn(o), w = o.win; out = { id: 'anim.' + exId + '.v1', exId: exId, family: r.fam, patternBased: true, pose: w ? function (p) { return f0(w[0] + (w[1] - w[0]) * p); } : f0, view: r.view, frame: frameFor(r, r.fam), timeline: tlFor(r) };
    break;
  }
  CACHE[exId] = out;
  return out;
}
export function familyRules() { return R.map(function (r) { return r.re; }); }
