/* STRIVON 3D: the human figure. A jointed anatomical mannequin built in code: skin, skeleton and 28 named muscles.
   Each body segment is a group; muscles are separate named meshes parented to their segment, one material per muscle id. */
import * as THREE from '../../vendor/three/three.module.min.js';
import { DIM } from './anims.js';

/* Segment skin shapes. rt/rb = radius at start/end, len = length (m). */
const SEGS = {
  pelvis: { len: DIM.pelvis }, torso: { len: DIM.torso - DIM.pelvis }, head: { len: DIM.head },
  uarm: { len: DIM.uarm, rt: 0.044, rb: 0.036, j: 0.038 }, farm: { len: DIM.farm, rt: 0.036, rb: 0.026, j: 0.028 }, hand: { len: DIM.hand },
  thigh: { len: DIM.thigh, rt: 0.078, rb: 0.056, j: 0.056 }, shin: { len: DIM.shin, rt: 0.056, rb: 0.036, j: 0.04 }, foot: { len: DIM.footLen }
};
/* lateral sign: which local x is "outward" for the left side segment. Midline segments: left = +x. Limbs: left = -x. */
const LAT = { pelvis: 1, torso: 1, head: 1, uarm: -1, farm: -1, hand: -1, thigh: -1, shin: -1, foot: -1 };

/* Muscle placement in segment space: [segment, y along segment, outward, forward, radii(out, along, fwd), paired?] */
export const MUSCLES = {
  pectoralis_major: ['torso', 0.27, 0.075, 0.085, [0.078, 0.07, 0.03], 1],
  rectus_abdominis: ['torso', 0.085, 0.03, 0.09, [0.024, 0.1, 0.016], 1],
  external_oblique: ['torso', 0.1, 0.12, 0.04, [0.03, 0.1, 0.065], 1],
  serratus_anterior: ['torso', 0.19, 0.145, 0.03, [0.02, 0.07, 0.05], 1],
  latissimus_dorsi: ['torso', 0.15, 0.095, -0.08, [0.075, 0.15, 0.03], 1],
  teres_major: ['torso', 0.29, 0.145, -0.065, [0.026, 0.04, 0.025], 1],
  trapezius: ['torso', 0.31, 0.05, -0.088, [0.09, 0.09, 0.028], 1],
  rhomboids: ['torso', 0.25, 0.032, -0.074, [0.032, 0.06, 0.02], 1],
  erector_spinae: ['torso', 0.08, 0.036, -0.078, [0.03, 0.17, 0.03], 1],
  anterior_deltoid: ['uarm', 0.05, 0.0, 0.04, [0.04, 0.062, 0.036], 1],
  lateral_deltoid: ['uarm', 0.05, 0.052, 0.0, [0.036, 0.066, 0.042], 1],
  posterior_deltoid: ['uarm', 0.05, 0.0, -0.04, [0.04, 0.062, 0.036], 1],
  biceps_brachii: ['uarm', 0.15, 0.0, 0.03, [0.03, 0.09, 0.026], 1],
  brachialis: ['uarm', 0.225, 0.032, 0.024, [0.02, 0.05, 0.018], 1],
  triceps_brachii: ['uarm', 0.14, 0.0, -0.032, [0.032, 0.1, 0.03], 1],
  brachioradialis: ['farm', 0.07, 0.026, 0.01, [0.02, 0.07, 0.02], 1],
  forearm_flexors: ['farm', 0.1, -0.004, 0.022, [0.026, 0.09, 0.018], 1],
  forearm_extensors: ['farm', 0.1, 0.0, -0.026, [0.026, 0.09, 0.018], 1],
  gluteus_maximus: ['pelvis', -0.02, 0.085, -0.092, [0.068, 0.08, 0.056], 1],
  gluteus_medius: ['pelvis', 0.05, 0.125, -0.04, [0.04, 0.04, 0.05], 1],
  rectus_femoris: ['thigh', 0.2, 0.0, 0.058, [0.03, 0.15, 0.03], 1],
  vastus_lateralis: ['thigh', 0.24, 0.048, 0.036, [0.03, 0.14, 0.036], 1],
  vastus_medialis: ['thigh', 0.34, -0.036, 0.042, [0.03, 0.09, 0.03], 1],
  hamstrings: ['thigh', 0.22, 0.0, -0.054, [0.046, 0.16, 0.036], 1],
  adductors: ['thigh', 0.17, -0.052, -0.006, [0.03, 0.13, 0.036], 1],
  gastrocnemius: ['shin', 0.12, 0.0, -0.042, [0.04, 0.1, 0.036], 1],
  soleus: ['shin', 0.23, 0.022, -0.03, [0.03, 0.11, 0.02], 1],
  tibialis_anterior: ['shin', 0.15, 0.008, 0.034, [0.018, 0.12, 0.016], 1]
};
export const MUSCLE_IDS = Object.keys(MUSCLES);

const COL = {
  skin: 0xcfc4b8, joint: 0xbfb4a8,
  inactive: 0x8b6a63, primary: 0xff3a2d, secondary: 0xffa133, stabilizer: 0xffd23a, selected: 0xffffff
};
export const STATE_COLORS = { primary: '#ff3a2d', secondary: '#ffa133', stabilizer: '#ffd23a', inactive: '#8b6a63' };

export function createFigure() {
  const root = new THREE.Group(); root.name = 'figure';
  const geos = [], mats = [];
  const reg = (g) => { geos.push(g); return g; };
  const regM = (m) => { mats.push(m); return m; };
  const unitSphere = reg(new THREE.SphereGeometry(1, 20, 14));
  /* fusiform (spindle) muscle belly: pointed tendon ends, full belly. 'broad' is rounder for flat muscles. */
  function lathe(pw) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.0001, Math.pow(Math.sin(Math.PI * t), pw)), t * 2 - 1)); } return reg(new THREE.LatheGeometry(pts, 22)); }
  const spindle = lathe(0.72), broad = lathe(0.46);
  const BROAD = { pectoralis_major: 1, latissimus_dorsi: 1, trapezius: 1, gluteus_maximus: 1, gluteus_medius: 1, external_oblique: 1, rectus_abdominis: 1, serratus_anterior: 1 };
  const skinMat = regM(new THREE.MeshStandardMaterial({ color: COL.skin, roughness: 0.78, metalness: 0.02 }));
  const jointMat = skinMat;
  /* hands and feet: always solid, so fingers and toes stay readable in the see-through Anatomy mode */
  const digitMat = regM(new THREE.MeshStandardMaterial({ color: COL.skin, roughness: 0.7, metalness: 0.02 }));
  const headMat = regM(new THREE.MeshStandardMaterial({ color: 0x7a7f87, roughness: 0.7, metalness: 0.02 }));
  const caps = {};
  function cap(r, len, mat, x, y, z, rx, rz) { const k = r + '_' + len; const g = caps[k] || (caps[k] = reg(new THREE.CapsuleGeometry(r, len, 4, 10))); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); return m; }
  const segs = {}, muscleMeshes = [], muscleMats = {}, byId = {}, bones = [];
  const boneMat = regM(new THREE.MeshStandardMaterial({ color: 0xe9e1d2, roughness: 0.6 }));

  function ell(geo, mat, sx, sy, sz, x, y, z) { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m; }
  function taper(rt, rb, len, sx, sz) { const g = reg(new THREE.CylinderGeometry(rb, rt, len, 18, 1)); g.translate(0, len / 2, 0); const m = new THREE.Mesh(g, skinMat); m.scale.set(sx || 1, 1, sz || 1); return m; }
  /* note: CylinderGeometry(radiusTop, radiusBottom). Local +y is toward the segment end, so "top" is the end. */

  function buildHand(g, side) {
    const inward = side > 0 ? 1 : -1;                         /* local +x is toward the body on the left hand, away on the right */
    g.add(ell(unitSphere, digitMat, 0.036, 0.04, 0.015, 0, 0.034, 0));                       /* palm */
    g.add(ell(unitSphere, digitMat, 0.03, 0.02, 0.016, 0, 0.012, 0));                         /* wrist base */
    const L = [0.036, 0.042, 0.038, 0.03], X0 = [-0.0255, -0.0085, 0.0085, 0.0255];
    for (let i = 0; i < 4; i++) {
      const x = inward * X0[i] * -1, len = L[i];
      g.add(cap(0.0078, len * 0.55, digitMat, x, 0.062 + len * 0.3, 0.003, 0.18, 0));
      g.add(cap(0.0072, len * 0.5, digitMat, x, 0.062 + len * 0.78, 0.014, 0.55, 0));
    }
    g.add(cap(0.0095, 0.022, digitMat, inward * 0.036, 0.04, 0.012, 0.25, -inward * 0.55));   /* thumb */
    g.add(cap(0.0085, 0.018, digitMat, inward * 0.048, 0.062, 0.02, 0.5, -inward * 0.3));
  }
  function buildFoot(g, side) {
    const inward = side > 0 ? 1 : -1;
    g.add(ell(unitSphere, digitMat, 0.036, 0.05, 0.038, 0, -0.005, -0.004));                  /* heel */
    g.add(ell(unitSphere, digitMat, 0.043, 0.085, 0.03, 0, 0.075, -0.012));                   /* arch and ball */
    g.add(ell(unitSphere, digitMat, 0.026, 0.05, 0.028, 0, 0.0, 0.02));                       /* ankle */
    const W = [0.0145, 0.0105, 0.01, 0.0092, 0.0085], XS = [0.03, 0.015, 0.0, -0.014, -0.027], Ls = [0.014, 0.012, 0.011, 0.01, 0.008];
    for (let i = 0; i < 5; i++) g.add(cap(W[i], Ls[i], digitMat, inward * XS[i], 0.158 + Ls[i] * 0.4, -0.02, 1.4, 0));   /* toes */
  }
  function buildSkin(base, g, side) {
    const c = SEGS[base];
    if (base === 'pelvis') g.add(ell(unitSphere, skinMat, 0.165, 0.11, 0.11, 0, 0.0, 0));
    else if (base === 'torso') {
      const prof = [[0, 0.118], [0.15, 0.112], [0.32, 0.108], [0.55, 0.128], [0.78, 0.146], [0.93, 0.15], [1, 0.13]].map(function (p) { return new THREE.Vector2(p[1], p[0] * c.len); });
      const tg = reg(new THREE.LatheGeometry(prof, 28)), t = new THREE.Mesh(tg, skinMat); t.scale.set(1.12, 1, 0.7); g.add(t);
      g.add(ell(unitSphere, skinMat, 0.05, 0.07, 0.05, 0, c.len + 0.02, -0.005));
      g.add(ell(unitSphere, skinMat, 0.175, 0.05, 0.1, 0, c.len - 0.03, 0));
    } else if (base === 'head') {
      const gm = headMat;
      const nk = new THREE.Mesh(reg(new THREE.CylinderGeometry(0.045, 0.048, 0.1, 18)), gm); nk.position.y = 0.04; g.add(nk);
      g.add(ell(unitSphere, gm, 0.086, 0.106, 0.098, 0, 0.17, 0.004));
    } else if (base === 'hand') buildHand(g, side);
    else if (base === 'foot') buildFoot(g, side);
    else {
      g.add(taper(c.rt, c.rb, c.len));
      g.add(ell(unitSphere, jointMat, c.rt, c.rt, c.rt, 0, 0, 0));
    }
  }

  const V = THREE.Vector3, UP = new V(0, 1, 0);
  function between(p, q, r, mat) { const d = new V().subVectors(q, p), len = d.length(), gg = reg(new THREE.CylinderGeometry(r, r, len, 8)), m = new THREE.Mesh(gg, mat || boneMat); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
  /* long bone: knobbed ends, slimmer shaft */
  function longBone(len, r) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(r * (1 + 1.3 * Math.pow(1 - Math.sin(Math.PI * t), 3)), t * len)); } return new THREE.Mesh(reg(new THREE.LatheGeometry(pts, 12)), boneMat); }
  function addBones(base, g) {
    const c = SEGS[base], add = (m) => { m.userData.bone = true; m.visible = false; g.add(m); bones.push(m); };
    if (base === 'torso') {
      for (let i = 0; i < 12; i++) { const v = ell(unitSphere, boneMat, 0.017, 0.012, 0.016, 0, -0.01 + i * ((c.len + 0.03) / 11), -0.052); add(v); }
      for (let i = 0; i < 10; i++) {
        const k = i / 9, y = 0.09 + i * 0.026, w = 0.075 + 0.05 * Math.sin(Math.min(1, 0.25 + k * 0.9) * Math.PI * 0.62) - 0.018 * k;
        const rib = new THREE.Mesh(reg(new THREE.TorusGeometry(1, 0.028, 5, 24, Math.PI * 1.55)), boneMat);
        rib.scale.set(w * 1.12, w * 0.74, w * 0.74); rib.rotation.set(Math.PI / 2 + 0.13, 0, Math.PI * 0.225 - 0.0); rib.position.set(0, y, -0.006); add(rib);
      }
      add(ell(unitSphere, boneMat, 0.015, 0.075, 0.009, 0, 0.245, 0.088));
      [1, -1].forEach(function (sd) {
        add(between(new V(sd * 0.02, c.len - 0.025, 0.075), new V(sd * 0.17, c.len - 0.012, 0.0), 0.0085));
        const sc = ell(unitSphere, boneMat, 0.058, 0.07, 0.01, sd * 0.1, 0.27, -0.082); sc.rotation.set(0.1, sd * 0.35, sd * 0.12); add(sc);
      });
    } else if (base === 'pelvis') {
      const r = new THREE.Mesh(reg(new THREE.TorusGeometry(1, 0.1, 6, 22)), boneMat); r.scale.set(0.095, 0.07, 0.07); r.rotation.x = Math.PI / 2; r.position.y = 0.0; add(r);
      [1, -1].forEach(function (sd) { const w = ell(unitSphere, boneMat, 0.062, 0.055, 0.018, sd * 0.098, 0.035, -0.004); w.rotation.set(0, sd * -0.55, sd * 0.25); add(w); });
      add(ell(unitSphere, boneMat, 0.032, 0.045, 0.014, 0, 0.0, -0.075));
    } else if (base === 'head') {
      add(between(new V(0, -0.04, -0.012), new V(0, 0.1, -0.01), 0.014));
      add(ell(unitSphere, boneMat, 0.074, 0.08, 0.088, 0, 0.18, -0.004));
      add(ell(unitSphere, boneMat, 0.05, 0.036, 0.05, 0, 0.115, 0.03));
      [1, -1].forEach(function (sd) { add(ell(unitSphere, new THREE.MeshStandardMaterial({ color: 0x2a2522, roughness: 0.9 }), 0.019, 0.017, 0.012, sd * 0.032, 0.18, 0.082)); });
    } else if (base === 'uarm' || base === 'farm' || base === 'thigh' || base === 'shin') {
      const lb = longBone(c.len, base === 'thigh' ? 0.017 : base === 'uarm' ? 0.013 : 0.0095); add(lb);
      if (base === 'farm') { const ul = longBone(c.len, 0.008); ul.position.set(0.012, 0, 0); add(ul); }
      if (base === 'shin') { add(ell(unitSphere, boneMat, 0.02, 0.026, 0.012, 0, 0.0, 0.045)); const fb = longBone(c.len * 0.94, 0.007); fb.position.set(-0.024, c.len * 0.02, -0.006); add(fb); }
      if (base === 'thigh') add(ell(unitSphere, boneMat, 0.026, 0.026, 0.026, 0, c.len, 0));
    } else if (base === 'foot') {
      add(ell(unitSphere, boneMat, 0.03, 0.085, 0.016, 0, 0.065, -0.012));
      for (let i = 0; i < 5; i++) add(ell(unitSphere, boneMat, 0.0065, 0.028, 0.008, -0.026 + i * 0.013, 0.17, -0.006));
    } else if (base === 'hand') {
      add(ell(unitSphere, boneMat, 0.032, 0.026, 0.008, 0, 0.026, 0));
      for (let i = 0; i < 4; i++) add(ell(unitSphere, boneMat, 0.0055, 0.03, 0.0055, -0.019 + i * 0.0127, 0.07, 0));
    }
  }
  const NAMES = [];
  ['pelvis', 'torso', 'head'].forEach(function (b) { NAMES.push([b, b, 0]); });
  ['uarm', 'farm', 'hand', 'thigh', 'shin', 'foot'].forEach(function (b) { NAMES.push([b + 'L', b, 1]); NAMES.push([b + 'R', b, -1]); });
  NAMES.forEach(function (n) {
    const g = new THREE.Group(); g.name = n[0]; g.matrixAutoUpdate = true;
    buildSkin(n[1], g, n[2]); addBones(n[1], g);
    root.add(g);
    segs[n[0]] = { group: g, base: n[1], side: n[2] };
  });

  /* muscles */
  Object.keys(MUSCLES).forEach(function (id) {
    const d = MUSCLES[id];
    const mat = regM(new THREE.MeshStandardMaterial({ color: COL.inactive, roughness: 0.55, metalness: 0.0, emissive: 0x000000, transparent: true }));
    muscleMats[id] = mat; byId[id] = [];
    const midline = d[0] === 'pelvis' || d[0] === 'torso';
    [1, -1].forEach(function (s) {
      const name = midline ? d[0] : d[0] + (s > 0 ? 'L' : 'R');
      /* midline segments hold both halves (left = +x); each limb segment is its own group (outward = -x on the left, +x on the right) */
      const x = midline ? s * d[2] : (s > 0 ? -1 : 1) * d[2];
      const m = ell(BROAD[id] ? broad : spindle, mat, d[4][0] * 1.15, d[4][1] * 1.05, d[4][2] * 1.2, x, d[1], d[3] * 1.08);
      m.name = id; m.userData = { muscleId: id, side: s > 0 ? 'L' : 'R' };
      segs[name].group.add(m); byId[id].push(m); muscleMeshes.push(m);
    });
  });
  /* A midline muscle with out=0 on a limb would be doubled by the loop above: limbs create one mesh per limb group, which is right.
     Torso/pelvis muscles with out=0 would overlap exactly; none exist. */

  let effort = 0.3;
  const state = { mode: 'body', states: {}, selected: null, isolate: false };
  function applyStyle() {
    const anatomy = state.mode === 'anatomy';
    skinMat.transparent = anatomy; skinMat.opacity = anatomy ? 0.14 : 1; bones.forEach(function (b) { b.visible = false; }); skinMat.depthWrite = !anatomy; skinMat.needsUpdate = true;
    skinMat.opacity = anatomy ? 0.14 : 1; digitMat.color.setHex(anatomy ? 0x8b6a63 : COL.skin);
    Object.keys(muscleMats).forEach(function (id) {
      const mat = muscleMats[id], st = state.states[id] || 'inactive', sel = state.selected === id;
      let vis = true, op = 1, col = COL.inactive, em = 0x000000, ei = 0;
      if (st === 'primary') { col = COL.primary; em = 0xb3150b; ei = 0.55; }
      else if (st === 'secondary') { col = COL.secondary; em = 0x8a4a00; ei = 0.3; }
      else if (st === 'stabilizer') { col = COL.stabilizer; em = 0x6a5200; ei = 0.3; }
      else if (!anatomy) vis = false;
      if (sel) { em = 0xffffff; ei = 0.5; vis = true; }
      if (state.isolate && state.selected && !sel) { op = 0.12; }
      mat.color.setHex(col); mat.emissive.setHex(em); mat.emissiveIntensity = ei; mat.opacity = op; mat.depthWrite = op === 1;
      byId[id].forEach(function (m) { m.visible = vis; });
    });
  }
  applyStyle();

  const tmpM = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  function setPose(pose) {
    Object.keys(segs).forEach(function (name) {
      const s = pose.segs[name]; if (!s) return;
      Y.copy(s.b).sub(s.a); if (Y.lengthSq() < 1e-10) return; Y.normalize();
      Z.copy(s.front); Z.addScaledVector(Y, -Z.dot(Y));
      if (Z.lengthSq() < 1e-6) { Z.set(0, 0, 1); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(1, 0, 0); }
      Z.normalize(); X.crossVectors(Y, Z);
      tmpM.makeBasis(X, Y, Z);
      const g = segs[name].group; g.position.copy(s.a); g.quaternion.setFromRotationMatrix(tmpM);
    });
    root.updateMatrixWorld(true);
  }

  return {
    root: root, segs: segs, muscleMeshes: muscleMeshes, muscleIds: MUSCLE_IDS,
    setPose: setPose,
    setMode: function (m) { state.mode = m; applyStyle(); },
    setStates: function (map) { state.states = map || {}; applyStyle(); },
    setSelected: function (id) { state.selected = id || null; applyStyle(); },
    setIsolate: function (b) { state.isolate = !!b; applyStyle(); },
    get mode() { return state.mode; }, get selected() { return state.selected; },
    pickables: function () { return muscleMeshes.filter(function (m) { return m.visible; }); },
    pick: function (rc) { const hit = rc.intersectObjects(muscleMeshes.filter(function (m) { return m.visible; }), false)[0]; return hit ? hit.object.userData.muscleId : null; },
    body: root,
    /* 0..1: how hard the movement works the muscles right now. Makes the working muscles glow stronger. */
    setEffort: function (e) { effort = e; Object.keys(muscleMats).forEach(function (id) { const st = state.states[id]; if (st === 'primary') muscleMats[id].emissiveIntensity = 0.35 + 0.6 * e; else if (st === 'secondary') muscleMats[id].emissiveIntensity = 0.2 + 0.25 * e; }); },
    onTexture: function () {},
    skinMaterial: skinMat,
    dispose: function () { geos.forEach(function (g) { g.dispose(); }); mats.forEach(function (m) { m.dispose(); }); root.removeFromParent(); }
  };
}
