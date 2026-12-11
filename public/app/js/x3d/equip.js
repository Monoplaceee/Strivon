/* STRIVON 3D: equipment meshes (dumbbells, lat pulldown bar and machine, floor). Built from primitives. */
import * as THREE from '../../vendor/three/three.module.min.js';
import { PULLDOWN } from './anims.js';

export function createEquipment(figure) {
  const group = new THREE.Group(); group.name = 'equipment';
  const geos = [], mats = [];
  const G = (g) => { geos.push(g); return g; }, M = (m) => { mats.push(m); return m; };
  const steel = M(new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.8 }));
  const black = M(new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.6, metalness: 0.3 }));
  const accent = M(new THREE.MeshStandardMaterial({ color: 0xE43B4F, roughness: 0.5, metalness: 0.2 }));
  const pad = M(new THREE.MeshStandardMaterial({ color: 0x2b2e35, roughness: 0.85 }));

  /* dumbbells: handle along the hand's local x, so the plates sit left and right of the fist */
  const dbs = [];
  ['handL', 'handR'].forEach(function (n) {
    const d = new THREE.Group();
    const handle = new THREE.Mesh(G(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 14)), steel); handle.rotation.z = Math.PI / 2; d.add(handle);
    [-1, 1].forEach(function (s) {
      const plate = new THREE.Mesh(G(new THREE.CylinderGeometry(0.052, 0.052, 0.034, 6)), black); plate.rotation.z = Math.PI / 2; plate.position.x = s * 0.075; d.add(plate);
      const cap = new THREE.Mesh(G(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 12)), accent); cap.rotation.z = Math.PI / 2; cap.position.x = s * 0.096; d.add(cap);
    });
    d.position.set(0, 0.045, 0.012); d.visible = false;
    figure.segs[n].group.add(d); dbs.push(d);
  });

  /* lat pulldown machine (fixed in the world) + bar + cable */
  const machine = new THREE.Group(); machine.visible = false; group.add(machine);
  const P = PULLDOWN;
  function box(w, h, d, x, y, z, mat) { const m = new THREE.Mesh(G(new THREE.BoxGeometry(w, h, d)), mat || steel); m.position.set(x, y, z); machine.add(m); return m; }
  box(0.9, 0.04, 1.9, 0, 0.02, 0.5, black);
  box(0.42, 0.1, 0.46, 0, P.seatTop - 0.05, -0.06, pad);
  box(0.1, P.seatTop - 0.07, 0.1, 0, (P.seatTop - 0.07) / 2 + 0.04, -0.2, steel);
  /* the tower is drawn see-through so it never hides the lifter from the front camera */
  const ghost = M(new THREE.MeshStandardMaterial({ color: 0x4a4f58, roughness: 0.7, transparent: true, opacity: 0.16, depthWrite: false }));
  box(0.34, 2.3, 0.3, 0, 1.15, 1.0, ghost);
  box(0.4, 1.3, 0.28, 0, 0.7, 1.0, ghost);
  box(0.12, 0.06, 1.05, 0, 2.27, 0.52, steel);
  const wheel = new THREE.Mesh(G(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20)), accent); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, P.pulleyY, P.pulleyZ); machine.add(wheel);
  box(0.04, 0.04, 0.44, 0, 2.25, 0.03, steel);
  const padBar = new THREE.Mesh(G(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16)), pad); padBar.rotation.z = Math.PI / 2; padBar.position.set(0, P.padY, P.padZ); machine.add(padBar);
  [-1, 1].forEach(function (s) { box(0.04, 0.34, 0.04, s * 0.27, P.padY - 0.17, P.padZ + 0.0, steel); });
  const bar = new THREE.Group(); bar.visible = false; group.add(bar);
  const rod = new THREE.Mesh(G(new THREE.CylinderGeometry(0.015, 0.015, 1, 12)), steel); rod.rotation.z = Math.PI / 2; bar.add(rod);
  [-1, 1].forEach(function (s) { const b = new THREE.Mesh(G(new THREE.SphereGeometry(0.028, 12, 8)), steel); b.userData.end = s; bar.add(b); });
  const cable = new THREE.Mesh(G(new THREE.CylinderGeometry(0.006, 0.006, 1, 6)), black); bar.add(cable);

  /* ground and contact shadow */
  const floor = new THREE.Mesh(G(new THREE.CircleGeometry(2.6, 48)), M(new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 1 })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; group.add(floor);
  let spotTex = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(128, 128, 4, 128, 128, 126);
    gr.addColorStop(0, 'rgba(255,150,80,0.34)'); gr.addColorStop(0.45, 'rgba(255,110,50,0.12)'); gr.addColorStop(1, 'rgba(255,90,30,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    spotTex = new THREE.CanvasTexture(cv);
  }
  if (spotTex) { const sm = M(new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, depthWrite: false })); mats.push(spotTex); const spot = new THREE.Mesh(G(new THREE.CircleGeometry(1.5, 48)), sm); spot.rotation.x = -Math.PI / 2; spot.position.y = 0.002; group.add(spot); }
  const grid = new THREE.GridHelper(5.2, 26, 0x2d323c, 0x1b1e25); grid.position.y = 0.001; group.add(grid); mats.push(grid.material); geos.push(grid.geometry);

  /* generic barbell, single items, lines, boxes, pull-up rack */
  const X = new THREE.Vector3(1, 0, 0), Yv = new THREE.Vector3(0, 1, 0);
  const bb = new THREE.Group(); bb.visible = false; group.add(bb);
  const bbRod = new THREE.Mesh(G(new THREE.CylinderGeometry(0.014, 0.014, 1, 12)), steel); bb.add(bbRod);
  const bbPlates = [-1, 1].map(function (sg) { const m = new THREE.Mesh(G(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 22)), black); bb.add(m); const m2 = new THREE.Mesh(G(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 22)), black); bb.add(m2); return [m, m2, sg]; });
  const item = new THREE.Group(); item.visible = false; group.add(item);
  const kbBody = new THREE.Mesh(G(new THREE.SphereGeometry(0.09, 20, 14)), black), kbHandle = new THREE.Mesh(G(new THREE.TorusGeometry(0.055, 0.012, 8, 18, Math.PI)), black);
  kbHandle.position.y = 0.075; item.add(kbBody); item.add(kbHandle);
  const dbOne = new THREE.Group(); const dbH = new THREE.Mesh(G(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 12)), steel); dbOne.add(dbH);
  [-1, 1].forEach(function (sg) { const pl = new THREE.Mesh(G(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6)), black); pl.position.y = sg * 0.085; dbOne.add(pl); });
  item.add(dbOne);
  const lineMats = { cable: black, band: accent };
  const lines = [0, 1].map(function () { const m = new THREE.Mesh(G(new THREE.CylinderGeometry(0.006, 0.006, 1, 6)), black); m.visible = false; group.add(m); return m; });
  const boxMeshes = [], boxGeo = G(new THREE.BoxGeometry(1, 1, 1)), boxMats = { pad: pad, steel: steel, dark: M(new THREE.MeshStandardMaterial({ color: 0x20232a, roughness: 0.9 })) };
  const rack = new THREE.Group(); rack.visible = false; group.add(rack);
  const rackBar = new THREE.Mesh(G(new THREE.CylinderGeometry(0.018, 0.018, 1, 14)), steel); rackBar.rotation.z = Math.PI / 2; rack.add(rackBar);
  const rackPosts = [-1, 1].map(function (sg) { const m = new THREE.Mesh(G(new THREE.BoxGeometry(0.06, 1, 0.06)), steel); rack.add(m); return m; });
  const rackBase = new THREE.Mesh(G(new THREE.BoxGeometry(1, 0.04, 0.5)), black); rack.add(rackBase);

  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function update(pose) {
    const eq = pose.equip || {};
    dbs.forEach(function (d) { d.visible = !!eq.dumbbells; });
    machine.visible = !!eq.machine;
    if (eq.bar) {
      bar.visible = true; rod.scale.y = eq.bar.half * 2; rod.position.set(0, eq.bar.y, eq.bar.z);
      bar.children.forEach(function (c) { if (c.userData.end) c.position.set(c.userData.end * eq.bar.half, eq.bar.y, eq.bar.z); });
      tmpA.set(0, eq.bar.y, eq.bar.z); tmpB.set(0, PULLDOWN.pulleyY, PULLDOWN.pulleyZ);
      const len = tmpA.distanceTo(tmpB);
      cable.scale.y = len; cable.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
      cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmpB.clone().sub(tmpA).normalize());
    } else bar.visible = false;
    /* barbell */
    if (eq.barbell) {
      const a = eq.barbell.a, b = eq.barbell.b, ext = eq.barbell.short ? 0.1 : 0.38, ax = tmpB.clone().copy(b).sub(a), len = ax.length(); ax.normalize();
      bb.visible = true; const c = a.clone().add(b).multiplyScalar(0.5); bb.position.copy(c); bb.quaternion.setFromUnitVectors(X, ax);
      const half = len / 2 + ext; bbRod.rotation.z = Math.PI / 2; bbRod.scale.set(1, half * 2, 1);
      bbPlates.forEach(function (pl) { const x = pl[2] * (half - 0.05); [pl[0], pl[1]].forEach(function (m, i) { m.rotation.z = Math.PI / 2; m.position.set(x - pl[2] * i * 0.04, 0, 0); m.visible = !eq.barbell.short; }); });
    } else bb.visible = false;
    /* single item */
    if (eq.item) {
      item.visible = true; item.position.copy(eq.item.pos); const t = eq.item.type;
      kbBody.visible = kbHandle.visible = t === 'kb'; dbOne.visible = t !== 'kb';
      if (t === 'kb') item.quaternion.identity(); else item.quaternion.setFromUnitVectors(Yv, eq.item.axis.clone().normalize());
    } else item.visible = false;
    /* lines */
    const ls = eq.lines || [];
    lines.forEach(function (m, i) {
      const l = ls[i]; if (!l) { m.visible = false; return; }
      m.visible = true; m.material = l.band ? lineMats.band : lineMats.cable; const d = l.b.clone().sub(l.a);
      m.scale.set(l.band ? 1.6 : 1, d.length(), l.band ? 1.6 : 1); m.position.copy(l.a).add(l.b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Yv, d.normalize());
    });
    /* boxes (benches, steps, wall) */
    const bs = eq.boxes || [];
    while (boxMeshes.length < bs.length) { const m = new THREE.Mesh(boxGeo, pad); group.add(m); boxMeshes.push(m); }
    boxMeshes.forEach(function (m, i) { const b = bs[i]; if (!b) { m.visible = false; return; } m.visible = true; m.material = boxMats[b.col] || pad; m.position.set(b.c[0], b.c[1], b.c[2]); m.scale.set(b.s[0], b.s[1], b.s[2]); m.rotation.set(b.rotX * Math.PI / 180, 0, 0); });
    /* pull-up rack */
    if (eq.pullbar) {
      const y = eq.pullbar.y, w = eq.pullbar.w; rack.visible = true; rackBar.scale.set(1, w, 1); rackBar.position.set(0, y, 0);
      rackPosts.forEach(function (m, i) { m.scale.y = y + 0.1; m.position.set((i ? 1 : -1) * w / 2, (y + 0.1) / 2, -0.05); }); rackBase.scale.x = w + 0.2; rackBase.position.set(0, 0.02, -0.05);
    } else rack.visible = false;
  }
  return { group: group, update: update, dispose: function () { geos.forEach(function (g) { g.dispose(); }); mats.forEach(function (m) { m.dispose(); }); group.removeFromParent(); } };
}
