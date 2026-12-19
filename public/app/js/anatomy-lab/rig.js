/* Rig for the Open Anatomy male model.
   The GLB has no skeleton (128 static meshes). This module builds one from the model's own joint anchors (catalog.json),
   computes skin weights for every mesh, and swaps each mesh for a SkinnedMesh sharing that skeleton. Nothing about the
   shape, the face, the briefs or the anatomy changes: vertices are only given bone weights. Rest pose = the model's own pose.
   Weights are automatic (distance to the bone segments, soft-min), not hand painted: see docs for limits. */

const FING = [['pk', 0.225, 0.757, 0.060], ['ri', 0.252, 0.750, 0.083], ['mi', 0.280, 0.737, 0.102], ['ix', 0.309, 0.746, 0.084]]; /* name, x, tip y, length */
const THUMB = [[0.300, 0.862, 0.030], [0.322, 0.838, 0.046], [0.329, 0.814, 0.063], [0.329, 0.797, 0.079]];
/* Joint positions in the rest pose (metres, Y up, facing +Z). L/R are mirrored from the catalog anchors. */
export function restJoints(catalog) {
  const a = (k) => catalog[k].anchor.slice();
  const J = {
    pelvis: [0, 0.895, -0.024], spine: [0, 1.1, -0.045], neck: [0, 1.43, -0.045], head: [0, 1.51, -0.03], headTop: [0, 1.74, -0.02],
  };
  for (const s of ['l', 'r']) {
    const m = s === 'l' ? 1 : -1;
    J['clav_' + s] = [0.02 * m, 1.4, 0.0]; J['shoulder_' + s] = a('shoulder_' + s); J['elbow_' + s] = a('elbow_' + s); J['wrist_' + s] = a('wrist_' + s); J['fingers_' + s] = [0.255 * m, 0.725, 0.05]; J['knuckle_' + s] = [0, 1, 2].map((k) => J['wrist_' + s][k] + 0.5 * (J['fingers_' + s][k] - J['wrist_' + s][k]));
    /* fingers and thumb, measured from the hand mesh (anatomical pose: palm forward, thumb outward). Four points per finger: knuckle, two joints, tip. */
    for (const [f, fx, tipY, L] of FING) { const tip = [fx * m, tipY, 0.092], mcp = [tip[0], tip[1] + 0.83 * L, tip[2] - 0.55 * L]; J[f + '0_' + s] = mcp; J[f + '1_' + s] = [0, 1, 2].map((k) => mcp[k] + (tip[k] - mcp[k]) * 0.5); J[f + '2_' + s] = [0, 1, 2].map((k) => mcp[k] + (tip[k] - mcp[k]) * 0.78); J[f + '3_' + s] = tip; }
    THUMB.forEach((p, i) => { J['th' + i + '_' + s] = [p[0] * m, p[1], p[2]]; });
    J['hip_' + s] = a('hip_' + s); J['knee_' + s] = a('knee_' + s); J['ankle_' + s] = a('ankle_' + s); J['toe_' + s] = [0.09 * m, 0.02, 0.145];
  }
  return J;
}

/* name, parent, head joint, tail joint */
export const BONES = [
  ['hips', null, 'pelvis', 'spine'], ['chest', 'hips', 'spine', 'neck'], ['neck', 'chest', 'neck', 'head'], ['head', 'neck', 'head', 'headTop'],
  ...['l', 'r'].flatMap((s) => [
    ['clav_' + s, 'chest', 'clav_' + s, 'shoulder_' + s], ['upperarm_' + s, 'clav_' + s, 'shoulder_' + s, 'elbow_' + s], ['forearm_' + s, 'upperarm_' + s, 'elbow_' + s, 'wrist_' + s], ['hand_' + s, 'forearm_' + s, 'wrist_' + s, 'knuckle_' + s], ['fing_' + s, 'hand_' + s, 'knuckle_' + s, 'fingers_' + s],
    ...FING.flatMap(([f]) => [1, 2, 3].map((i) => ['fing_' + f + i + '_' + s, i === 1 ? 'fing_' + s : 'fing_' + f + (i - 1) + '_' + s, f + (i - 1) + '_' + s, f + i + '_' + s])),
    ...[1, 2, 3].map((i) => ['fing_th' + i + '_' + s, i === 1 ? 'hand_' + s : 'fing_th' + (i - 1) + '_' + s, 'th' + (i - 1) + '_' + s, 'th' + i + '_' + s]),
    ['thigh_' + s, 'hips', 'hip_' + s, 'knee_' + s], ['shin_' + s, 'thigh_' + s, 'knee_' + s, 'ankle_' + s], ['foot_' + s, 'shin_' + s, 'ankle_' + s, 'toe_' + s],
  ]),
];

function segDist(px, py, pz, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + dx * t - px, qy = ay + dy * t - py, qz = az + dz * t - pz; return Math.sqrt(qx * qx + qy * qy + qz * qz);
}

export function buildRig(THREE, catalog) {
  const J = restJoints(catalog), bones = {}, list = [];
  BONES.forEach(([name, parent, head]) => {
    const b = new THREE.Bone(); b.name = name; bones[name] = b; list.push(b);
    const h = J[head], p = parent ? J[BONES.find((x) => x[0] === parent)[2]] : [0, 0, 0];
    b.position.set(h[0] - p[0], h[1] - p[1], h[2] - p[2]); if (parent) bones[parent].add(b);
  });
  bones.hips.position.set(...J.pelvis);
  const root = bones.hips; root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list); /* inverses from the rest pose */
  const seg = BONES.map(([n, , h, t]) => [...J[h], ...J[t]]);
  BONES.forEach(([n], i) => { if (n === 'fing_l' || n === 'fing_r') seg[i] = [...J['knuckle_' + n.slice(-1)], ...J['knuckle_' + n.slice(-1)]]; }); /* the old single finger bone is now only the knuckle line: the digits below it have their own bones */
  const isDigit = BONES.map(([n]) => /^fing_(pk|ri|mi|ix|th)\d_/.test(n)), tauB = BONES.map(([n], i) => (isDigit[i] ? (n.startsWith('fing_th') ? 0.009 : 0.0075) : 0.016));
  /* Fingers. Rest hand (anatomical pose): fingers point along fRest, the palm faces nRest, the thumb is outward. Flexion about -x closes a finger toward the palm. */
  const fRest = new THREE.Vector3(0, -0.83, 0.55).normalize(), nRest = new THREE.Vector3(0, 0.55, 0.83).normalize(), flexAxis = new THREE.Vector3(-1, 0, 0);
  const thumbAxis = {};
  for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1, toward = nRest.clone().multiplyScalar(0.55).add(new THREE.Vector3(-m * 0.83, 0, 0)).normalize(); for (let i = 1; i <= 3; i++) { const t = new THREE.Vector3(...J['th' + i + '_' + s]).sub(new THREE.Vector3(...J['th' + (i - 1) + '_' + s])).normalize(); thumbAxis[s + i] = t.cross(toward).normalize(); } }
  /* pose = { ix: [a1, a2, a3], mi, ri, pk, th: [a1, a2, a3] } in radians; missing digits stay straight */
  const fingers = (s, P) => {
    for (const f of ['ix', 'mi', 'ri', 'pk']) { const a = (P && P[f]) || [0, 0, 0]; for (let i = 1; i <= 3; i++) bones['fing_' + f + i + '_' + s].quaternion.setFromAxisAngle(flexAxis, a[i - 1]); }
    const a = (P && P.th) || [0, 0, 0]; for (let i = 1; i <= 3; i++) bones['fing_th' + i + '_' + s].quaternion.setFromAxisAngle(thumbAxis[s + i], a[i - 1]);
  };
  /* relaxed curl: 0 = flat, about 1.8 = a closed fist. The four fingers close together with a little stagger; the thumb follows loosely. */
  const curl = (s, ang) => { const st = { ix: 0.92, mi: 1, ri: 1.06, pk: 1.12 }, P = {}; for (const f in st) { const a = ang * st[f]; P[f] = [a * 0.78, a * 0.85, a * 0.5]; } P.th = [ang * 0.15, ang * 0.2, ang * 0.2]; fingers(s, P); };
  /* Grip: wrap the fingers around a round bar. c = bar centre in the rest hand frame (metres, rest world coordinates), r = bar radius. Solved once per bar and cached. */
  const gripCache = new Map();
  const fingerGeom = (s, f) => { const m = s === 'l' ? 1 : -1, pts = [0, 1, 2, 3].map((i) => new THREE.Vector3(...J[f + i + '_' + s])); return pts; };
  const segDist2 = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
  const solveGrip = (s, c, r) => {
    const key = s + c.toArray().map((x) => x.toFixed(4)).join() + r.toFixed(4); if (gripCache.has(key)) return gripCache.get(key);
    const P = {};
    for (const f of ['ix', 'mi', 'ri', 'pk']) {
      const g = fingerGeom(s, f), L = [g[0].distanceTo(g[1]), g[1].distanceTo(g[2]), g[2].distanceTo(g[3])], cf = c.clone().sub(g[0]); cf.x = 0; const cu = cf.dot(fRest), cv = cf.dot(nRest), R = r + 0.0085;
      let best = null, bc = 1e9;
      for (let a1 = 0.3; a1 <= 1.6; a1 += 0.05) for (let a2 = 0.3; a2 <= 2.0; a2 += 0.05) for (let a3 = 0; a3 <= 1.4; a3 += 0.05) {
        let ang = 0, pt = [0, 0], cost = 0; const pts = [[0, 0]];
        for (let i = 0; i < 3; i++) { ang += [a1, a2, a3][i]; pt = [pt[0] + L[i] * Math.cos(ang), pt[1] + L[i] * Math.sin(ang)]; pts.push(pt); }
        const cc = new THREE.Vector3(cu, cv, 0), sg = pts.map((q) => new THREE.Vector3(q[0], q[1], 0));
        for (let i = 0; i < 3; i++) { const d = segDist2(cc, sg[i], sg[i + 1]); cost += (d - R) * (d - R) * (i === 2 ? 0.6 : 1); }
        cost += 0.0008 * (a2 - 1.1 * a1) ** 2 + 0.0008 * (a3 - 0.7 * a2) ** 2; /* the joints of a finger bend together */
        if (cost < bc) { bc = cost; best = [a1, a2, a3]; }
      }
      P[f] = best;
    }
    gripCache.set(key, P); return P;
  };
  /* Candy-wrapper fix: the hand is turned (pronation/supination) relative to the forearm, and the skin between them pinches at the wrist.
     A share of that roll is moved into the forearm bone itself (hand keeps its world orientation), so the twist spreads along the whole forearm. */
  const spreadTwist = (frac = 0.5) => {
    for (const s of ['l', 'r']) {
      const f = bones['forearm_' + s], h = bones['hand_' + s]; if (!f || !h) continue;
      const ax = h.position.clone().normalize(); if (ax.lengthSq() < 0.5) continue;
      const q = h.quaternion, pr = q.x * ax.x + q.y * ax.y + q.z * ax.z; let th = 2 * Math.atan2(pr, q.w); if (th > Math.PI) th -= 2 * Math.PI; if (th < -Math.PI) th += 2 * Math.PI;
      if (Math.abs(th) < 0.02) continue;
      const tw = new THREE.Quaternion().setFromAxisAngle(ax, th * frac);
      f.quaternion.multiply(tw); h.quaternion.premultiply(tw.clone().invert()); f.updateMatrixWorld(true);
    }
  };
  return { J, bones, list, root, skeleton, seg, tauB, isDigit, names: BONES.map((b) => b[0]), curl, fingers, solveGrip, fRest, nRest, spreadTwist };
}

/* Where the arm starts, as half-width of the torso by height (measured on the skin: the gap between hip/ribs and the hanging arm).
   Arm bones may only claim vertices outside this envelope, so hips, waist and ribs cannot be dragged by the hands or forearms
   that hang beside them in the rest pose. Above the armpit the arm joins the torso and distance decides. */
const ARM_EDGE = [[0, 0.19], [0.95, 0.19], [1.0, 0.17], [1.05, 0.16], [1.15, 0.155], [1.2, 0.172], [1.28, 0.165], [1.36, 0.12], [1.4, 0]];
const ARM_PENALTY = 10; /* extra distance per metre a vertex lies inside the torso envelope */
function armEdge(y) { if (y >= 1.4) return 0; for (let i = 1; i < ARM_EDGE.length; i++) if (y <= ARM_EDGE[i][0]) { const a = ARM_EDGE[i - 1], b = ARM_EDGE[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 0; }

/* Skin weights for one geometry given in world space. Returns { index: Uint16Array(4n), weight: Float32Array(4n) }. */
export function weigh(rig, pos, tau = 0.016) {
  const isArm = rig.names.map((nm) => /^(upperarm|forearm|hand|fing)_/.test(nm)), isDig = rig.isDigit || [], tauB = rig.tauB, n = pos.length / 3, seg = rig.seg, nb = seg.length, idx = new Uint16Array(n * 4), wgt = new Float32Array(n * 4), d = new Float32Array(nb);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let dm = 1e9;
    const pen = ARM_PENALTY * Math.max(0, armEdge(y) - Math.abs(x));
    const nearHand = Math.abs(x) > 0.19 && y < 0.93 && y > 0.66; /* digit bones only compete near the hands */
    for (let b = 0; b < nb; b++) { if (isDig[b] && !nearHand) { d[b] = 1e9; continue; } const s = seg[b], v = segDist(x, y, z, s[0], s[1], s[2], s[3], s[4], s[5]) + (isArm[b] ? pen : 0); d[b] = v; if (v < dm) dm = v; }
    let i0 = -1, i1 = -1, i2 = -1, i3 = -1, w0 = 0, w1 = 0, w2 = 0, w3 = 0;
    for (let b = 0; b < nb; b++) {
      const w = Math.exp(-(d[b] - dm) / (tauB ? tauB[b] : tau)); if (w < 0.02) continue;
      if (w > w0) { i3 = i2; w3 = w2; i2 = i1; w2 = w1; i1 = i0; w1 = w0; i0 = b; w0 = w; } else if (w > w1) { i3 = i2; w3 = w2; i2 = i1; w2 = w1; i1 = b; w1 = w; } else if (w > w2) { i3 = i2; w3 = w2; i2 = b; w2 = w; } else if (w > w3) { i3 = b; w3 = w; }
    }
    const sum = w0 + w1 + w2 + w3, o = i * 4;
    idx[o] = Math.max(0, i0); idx[o + 1] = Math.max(0, i1); idx[o + 2] = Math.max(0, i2); idx[o + 3] = Math.max(0, i3);
    wgt[o] = w0 / sum; wgt[o + 1] = i1 < 0 ? 0 : w1 / sum; wgt[o + 2] = i2 < 0 ? 0 : w2 / sum; wgt[o + 3] = i3 < 0 ? 0 : w3 / sum;
  }
  return { index: idx, weight: wgt };
}

/* Smooth the weights across the mesh in the armpit / lat zone. The arm/torso decision flips between neighbouring vertices there,
   and under a 70 degree arm change that tears thin stretched triangles. Plain neighbour averaging (position-welded) removes the jump. */
export function smoothWeights(THREE, rig, g, pos, w, iters = 40) {
  const n = pos.length / 3, nb = rig.seg.length, key = new Map(), rep = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = Math.round(pos[i * 3] * 1e4) + ',' + Math.round(pos[i * 3 + 1] * 1e4) + ',' + Math.round(pos[i * 3 + 2] * 1e4); if (key.has(k)) rep[i] = key.get(k); else { key.set(k, i); rep[i] = i; } }
  const zone = new Uint8Array(n), nbrs = new Map(); let nz = 0;
  for (let i = 0; i < n; i++) { const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1]; if (rep[i] === i && y > 1.05 && y < 1.42 && x > 0.08 && x < 0.28) { zone[i] = 1; nz++; } }
  if (!nz || !g.index) return w;
  const ix = g.index.array; const nb2 = (i) => { let l = nbrs.get(i); if (!l) { l = []; nbrs.set(i, l); } return l; };
  for (let f = 0; f < ix.length; f += 3) for (let e = 0; e < 3; e++) { const a = rep[ix[f + e]], b = rep[ix[f + (e + 1) % 3]]; if (a !== b) { if (zone[a]) nb2(a).push(b); if (zone[b]) nb2(b).push(a); } }
  let dense = new Map(); const get = (i) => { let d = dense.get(i); if (!d) { d = new Float32Array(nb); for (let k = 0; k < 4; k++) d[w.index[i * 4 + k]] += w.weight[i * 4 + k]; dense.set(i, d); } return d; };
  for (let it = 0; it < iters; it++) { const next = new Map(); for (let i = 0; i < n; i++) if (zone[i]) { const d = get(i), r = new Float32Array(nb), ns = nbrs.get(i); if (!ns || !ns.length) continue; for (let j = 0; j < ns.length; j++) { const o = get(ns[j]); for (let k = 0; k < nb; k++) r[k] += o[k] / ns.length; } for (let k = 0; k < nb; k++) r[k] = 0.5 * d[k] + 0.5 * r[k]; next.set(i, r); } next.forEach((r, i) => dense.set(i, r)); }
  for (let i = 0; i < n; i++) { const r = rep[i]; if (!zone[r]) continue; const d = dense.get(r), top = [0, 1, 2, 3].map(() => [-1, 0]); for (let k = 0; k < nb; k++) { if (d[k] <= 0.01) continue; for (let t = 0; t < 4; t++) if (d[k] > top[t][1]) { top.splice(t, 0, [k, d[k]]); top.pop(); break; } } let sum = 0; top.forEach((q) => { sum += q[1]; }); if (!sum) continue; for (let t = 0; t < 4; t++) { w.index[i * 4 + t] = Math.max(0, top[t][0]); w.weight[i * 4 + t] = top[t][1] / sum; } }
  return w;
}

/* Replace a static mesh by a SkinnedMesh with the same geometry (baked to world space), material, name and userData. */
export function skinMesh(THREE, rig, old, parent, ref) {
  old.updateWorldMatrix(true, false);
  const g = old.geometry.clone();
  /* quantised (normalised integer) attributes would be clamped by applyMatrix4: convert to float first */
  for (const nm of ['position', 'normal']) { const a = g.attributes[nm]; if (a && (a.normalized || !(a.array instanceof Float32Array))) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute(nm, new THREE.Float32BufferAttribute(f, 3)); } }
  g.applyMatrix4(old.matrixWorld); /* clone: left/right parts can share one geometry */
  const pos = g.attributes.position, arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { arr[i * 3] = pos.getX(i); arr[i * 3 + 1] = pos.getY(i); arr[i * 3 + 2] = pos.getZ(i); }
  let w;
  if (ref && old.userData.briefs && ref.geometry.attributes.skinIndex) { /* briefs ride the skin: copy the weights of the nearest skin vertex so the two never separate in deep hip bends */
    const rp = ref.geometry.attributes.position, rI = ref.geometry.attributes.skinIndex.array, rW = ref.geometry.attributes.skinWeight.array, C = 0.02, grid = new Map(), key = (x, y, z) => Math.floor(x / C) + ',' + Math.floor(y / C) + ',' + Math.floor(z / C);
    for (let i = 0; i < rp.count; i++) { const k = key(rp.getX(i), rp.getY(i), rp.getZ(i)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    const idx = new Uint16Array(pos.count * 4), wg = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C); let best = -1, bd = 1e9;
      for (let r = 1; r <= 3 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const l = grid.get((cx + a) + ',' + (cy + b) + ',' + (cz + c)); if (!l) continue; for (const j of l) { const d = (rp.getX(j) - x) ** 2 + (rp.getY(j) - y) ** 2 + (rp.getZ(j) - z) ** 2; if (d < bd) { bd = d; best = j; } } }
      if (best < 0) best = 0; for (let k = 0; k < 4; k++) { idx[i * 4 + k] = rI[best * 4 + k]; wg[i * 4 + k] = rW[best * 4 + k]; }
    }
    w = { index: idx, weight: wg };
  } else w = smoothWeights(THREE, rig, g, arr, weigh(rig, arr));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(w.index, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w.weight, 4));
  const sm = new THREE.SkinnedMesh(g, old.material); sm.name = old.name; sm.userData = old.userData; sm.visible = old.visible; sm.frustumCulled = false;
  sm.bind(rig.skeleton, new THREE.Matrix4());
  sm.raycast = THREE.Mesh.prototype.raycast; /* picking uses the rest pose (valid while the model is not animating) */
  if (old.parent) old.parent.remove(old); parent.add(sm); return sm;
}

