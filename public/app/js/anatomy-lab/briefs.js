/* Underwear for the Open Anatomy male skin mesh. The source skin is nude and static (one non-skinned mesh, no rig, no underwear mesh),
   so two real geometry steps are done once at load, in world space:
   1. the genital relief is flattened into the pelvis plane (vertex edit, smooth falloff), so nothing protrudes under or through the cover;
   2. a briefs shell is built from the skin's own triangles in the hip region and pushed out along the skin normals by a few millimetres,
      so it follows the body shape instead of being a scaled box. It is a child of the skin mesh, so it moves with it. */
export const BRIEFS = { yTop: 0.955, halfX: 0.19, offset: 0.0055, hullX: 0.2, hullYLow: 0.66, hullYHigh: 0.99 };

/* The shell is cut to a clean brief outline with a fragment clip in world space (waist line, leg openings rising from the crotch).
   The geometry underneath is real; the clip only shapes the border so it is not stair-stepped by the skin's triangle size. */
export function makeBriefsMaterial(THREE) {
  const m = new THREE.MeshStandardMaterial({ color: 0x1b2333, roughness: 0.75, metalness: 0, side: THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nfloat bx = abs(vWP.x); float lowEdge = min(0.82, 0.70 + 0.6 * bx); if (vWP.y > ' + BRIEFS.yTop.toFixed(3) + ' || vWP.y < lowEdge || bx > ' + BRIEFS.halfX.toFixed(3) + ') discard;');
  };
  m.customProgramCacheKey = () => 'forge-briefs-clip2';
  return m;
}

const FWD = { x: 0, y: 0, z: 1 };
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* Region helpers (world space, metres). */
const lowEdge = (ax) => Math.min(0.82, 0.70 + 0.6 * ax); /* keep in sync with the fragment clip */
const inBriefs = (x, y, margin = 0) => { const ax = Math.abs(x); return y <= BRIEFS.yTop - margin && y >= lowEdge(ax) + margin && ax <= BRIEFS.halfX - margin; };

export function fitBriefs(THREE, skin, material) {
  skin.updateWorldMatrix(true, false);
  const g = skin.geometry, mw = skin.matrixWorld, inv = mw.clone().invert();
  /* The loader can hand over quantised (normalised integer) attributes: take float copies. Work in world space. */
  const cnt = g.attributes.position.count, W = new Float32Array(cnt * 3), v = new THREE.Vector3();
  for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mw); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
  const idx = g.index ? Array.from(g.index.array) : Array.from({ length: cnt }, (_, i) => i);
  /* Weld vertices that share a position (UV/normal seams), so editing and shading never split along a seam. */
  const key = (i) => Math.round(W[i * 3] * 1e5) + ',' + Math.round(W[i * 3 + 1] * 1e5) + ',' + Math.round(W[i * 3 + 2] * 1e5);
  const rep = new Int32Array(cnt), first = new Map();
  for (let i = 0; i < cnt; i++) { const k = key(i); if (!first.has(k)) first.set(k, i); rep[i] = first.get(k); }
  const nbr = new Map(); const link = (a, b) => { a = rep[a]; b = rep[b]; if (a === b) return; (nbr.get(a) || nbr.set(a, new Set()).get(a)).add(b); (nbr.get(b) || nbr.set(b, new Set()).get(b)).add(a); };
  for (let t = 0; t < idx.length; t += 3) { link(idx[t], idx[t + 1]); link(idx[t + 1], idx[t + 2]); link(idx[t + 2], idx[t]); }

  /* 1. Remove the genital relief from the body mesh: pull it onto the pelvis plane, then relax the whole patch (Laplacian, boundary weights fade to 0). */
  const wOf = (i) => { const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2]; return ss(-0.005, 0.03, z) /* front of the body only: the back (buttocks) is not touched */ * (1 - ss(0.055, 0.09, Math.abs(x))) * ss(0.66, 0.7, y) * (1 - ss(0.88, 0.94, y)); };
  const wt = new Float32Array(cnt); let moved = 0;
  for (let i = 0; i < cnt; i++) {
    if (rep[i] !== i) continue; const w = wt[i] = wOf(i); if (w <= 0) continue;
    const y = W[i * 3 + 1], plane = 0.04 + 0.014 * ss(0.74, 0.82, y) + 0.026 * ss(0.84, 0.9, y);
    if (W[i * 3 + 2] > plane) { W[i * 3 + 2] += (plane - W[i * 3 + 2]) * w; moved++; }
  }
  const act = [...nbr.keys()].filter((i) => wt[i] > 0);
  for (let it = 0; it < 400; it++) {
    const upd = new Map();
    for (const i of act) { const ns = nbr.get(i); let sx = 0, sy = 0, sz = 0; for (const j of ns) { sx += W[j * 3]; sy += W[j * 3 + 1]; sz += W[j * 3 + 2]; } const k = ns.size, a = 0.6 * wt[i]; upd.set(i, [W[i * 3] + (sx / k - W[i * 3]) * a * 0.2, W[i * 3 + 1] + (sy / k - W[i * 3 + 1]) * a * 0.2, W[i * 3 + 2] + (sz / k - W[i * 3 + 2]) * a]); }
    for (const [i, p] of upd) { W[i * 3] = p[0]; W[i * 3 + 1] = p[1]; W[i * 3 + 2] = p[2]; }
  }
  for (let i = 0; i < cnt; i++) if (rep[i] !== i) { const r = rep[i]; W[i * 3] = W[r * 3]; W[i * 3 + 1] = W[r * 3 + 1]; W[i * 3 + 2] = W[r * 3 + 2]; }

  /* 2. Smooth, seam-free normals (area weighted over welded vertices). */
  const NW = new Float32Array(cnt * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    a.set(W[idx[t] * 3], W[idx[t] * 3 + 1], W[idx[t] * 3 + 2]); b.set(W[idx[t + 1] * 3], W[idx[t + 1] * 3 + 1], W[idx[t + 1] * 3 + 2]); c.set(W[idx[t + 2] * 3], W[idx[t + 2] * 3 + 1], W[idx[t + 2] * 3 + 2]);
    const f = b.sub(a).cross(c.sub(a));
    for (let k = 0; k < 3; k++) { const r = rep[idx[t + k]]; NW[r * 3] += f.x; NW[r * 3 + 1] += f.y; NW[r * 3 + 2] += f.z; }
  }
  const nrm = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) { const r = rep[i]; a.set(NW[r * 3], NW[r * 3 + 1], NW[r * 3 + 2]).normalize(); if (wt[r] > 0) { /* the patch had folded leftovers of the relief; their faces must not tilt the shading */ b.set(0, 0, 1); a.lerp(b, Math.min(1, wt[r] * 0.9)).normalize(); } nrm[i * 3] = a.x; nrm[i * 3 + 1] = a.y; nrm[i * 3 + 2] = a.z; }

  /* 3. Briefs: a separate mesh from the skin's own triangles, pushed out along the smooth normals. */
  const map = new Map(), P = [], N = [], I = [];
  const hull = (i) => W[i * 3 + 1] >= BRIEFS.hullYLow && W[i * 3 + 1] <= BRIEFS.hullYHigh && Math.abs(W[i * 3]) <= BRIEFS.hullX;
  const get = (i) => { if (map.has(i)) return map.get(i); P.push(W[i * 3] + nrm[i * 3] * BRIEFS.offset, W[i * 3 + 1] + nrm[i * 3 + 1] * BRIEFS.offset, W[i * 3 + 2] + nrm[i * 3 + 2] * BRIEFS.offset); N.push(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]); map.set(i, P.length / 3 - 1); return map.get(i); };
  /* 4. Body triangles that lie wholly under the briefs (with a 1.5 cm margin inside the cut line) are removed from the body mesh, so no body geometry exists under the cloth. */
  const keep = []; let removed = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t], B = idx[t + 1], C = idx[t + 2];
    if (hull(A) || hull(B) || hull(C)) I.push(get(A), get(B), get(C));
    const under = (i) => inBriefs(W[i * 3], W[i * 3 + 1], 0.015);
    if (under(A) && under(B) && under(C)) { removed++; continue; }
    keep.push(A, B, C);
  }
  /* write the corrected body back in the mesh's own local space */
  const lp = new Float32Array(cnt * 3), ln = new Float32Array(cnt * 3), nm = new THREE.Matrix3().getNormalMatrix(inv.clone().invert());
  const inm = nm.clone().invert();
  for (let i = 0; i < cnt; i++) { v.set(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]).applyMatrix4(inv); lp[i * 3] = v.x; lp[i * 3 + 1] = v.y; lp[i * 3 + 2] = v.z; a.set(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]).applyMatrix3(inm).normalize(); ln[i * 3] = a.x; ln[i * 3 + 1] = a.y; ln[i * 3 + 2] = a.z; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
  g.setIndex(keep); g.computeBoundingSphere(); g.computeBoundingBox();
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bg.setIndex(I);
  const mesh = new THREE.Mesh(bg, material); mesh.name = 'briefs'; mesh.userData.briefs = true;
  /* positions are in world space; give the mesh the inverse of its parent's transform so they stay put */
  skin.parent.add(mesh); skin.parent.updateWorldMatrix(true, false);
  mesh.applyMatrix4(new THREE.Matrix4().copy(skin.parent.matrixWorld).invert());
  return { moved, removedTris: removed, tris: I.length / 3 };
}
