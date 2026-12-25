/* Animation player for the Muscle Explorer: builds the rig on first use, runs the push-up, owns the playback controls. */
import { buildRig, skinMesh } from './rig.js?v=36';
const MODULES = { pushup: './pushup.js', squat: './squat.js', backpack_squat: './squat.js', backpack_pause_squat: './squat.js', backpack_tempo_squat: './squat.js', backpack_goblet_squat: './squat.js', backpack_sumo_squat: './squat.js', backpack_low_hold_squat: './squat.js', diamond_pushup: './pushup.js', close_grip_pushup: './pushup.js', wide_pushup: './pushup.js', hindu_pushup: './pushup.js', self_resisted_curl: './armwork.js', self_resisted_hammer_curl: './armwork.js', self_resisted_triceps: './armwork.js', doorframe_curl: './armwork.js', isometric_curl: './armwork.js', towel_wring: './armwork.js', towel_lat_pull: './armwork.js', doorframe_row: './armwork.js', plank: './pushup.js', plank_shoulder_tap: './pushup.js', plank_reach: './pushup.js', plank_jack: './pushup.js', plank_leg_lift: './pushup.js', mountain_climber: './pushup.js', mountain_climber_slow: './pushup.js', mountain_climber_sprint: './pushup.js', cross_body_mountain_climber: './pushup.js', twisting_mountain_climber: './pushup.js', reverse_lunge: './lunge.js', forward_lunge: './lunge.js', split_squat: './lunge.js', sumo_squat: './squat.js', pause_squat: './squat.js', tempo_squat: './squat.js', squat_hold: './squat.js', narrow_squat: './squat.js', arm_circles: './squat.js', tempo_lunge: './lunge.js', deep_squat_hold: './squat.js', db_curl: './armwork.js', hammer_curl: './armwork.js', db_shoulder_press: './armwork.js', db_lateral_raise: './armwork.js', db_front_raise: './armwork.js', db_upright_row: './armwork.js', db_arnold_press: './armwork.js', db_alternating_curl: './armwork.js', db_reverse_curl: './armwork.js', db_y_raise: './armwork.js', db_alternating_hammer_curl: './armwork.js', db_alternating_front_raise: './armwork.js', db_alternating_shoulder_press: './armwork.js', db_alternating_press: './armwork.js', db_neutral_press: './armwork.js', db_zottman_curl: './armwork.js', db_alternating_lateral_raise: './armwork.js', db_alternating_reverse_curl: './armwork.js', db_cross_body_hammer_curl: './armwork.js', db_alternating_neutral_press: './armwork.js', barbell_curl: './armwork.js', barbell_reverse_curl: './armwork.js', barbell_front_raise: './armwork.js', barbell_overhead_press: './armwork.js', barbell_upright_row: './armwork.js', backpack_curl: './armwork.js', backpack_front_raise: './armwork.js', backpack_overhead_press: './armwork.js', backpack_chest_press: './armwork.js', backpack_upright_row: './armwork.js', backpack_eye_raise: './armwork.js' };

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];
const el = (tag, attrs, ...kids) => { const n = document.createElement(tag); Object.keys(attrs || {}).forEach((k) => { if (k === 'class') n.className = attrs[k]; else if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); }); kids.forEach((c) => n.append(c)); return n; };

export async function openExercise(LAB, host, status, id = 'pushup', meta = null) {
  const mod = await import((MODULES[id] || './retarget.js') + '?v=36'); let X = mod.CFG;
  const { THREE, scene, meshes, muscleMeshes, catalog } = LAB;
  if (!LAB.rig) {
    status('Preparing the skeleton and skin weights...'); await new Promise((r) => setTimeout(r, 40));
    const rig = buildRig(THREE, catalog); scene.add(rig.root);
    const t0 = performance.now(), early = (o) => o.userData.system === 'skin' || o.userData.briefs || o.userData.key === 'eye_l' || o.userData.key === 'eye_r', all = [];
    scene.traverse((o) => { if (o.isMesh && (o.userData.key || o.userData.briefs)) all.push(o); });
    const doSwap = (list) => { const swap = new Map(); for (const o of list.slice().sort((a, b) => (a.userData.briefs ? 1 : 0) - (b.userData.briefs ? 1 : 0))) { const n = skinMesh(THREE, rig, o, scene, o.userData.briefs ? LAB.skinRef : null); if (n.userData.system === 'skin') LAB.skinRef = n; swap.set(o, n); } meshes.forEach((m, i) => { if (swap.get(m)) meshes[i] = swap.get(m); }); muscleMeshes.forEach((m, i) => { if (swap.get(m)) muscleMeshes[i] = swap.get(m); }); swap.forEach((n) => { if (n.userData.system === 'skin' || n.userData.briefs) n.castShadow = true; }); };
    /* the skin, briefs and eyes are skinned first so the body appears at once; muscles, bones and organs are skinned the first time they are shown */
    doSwap(all.filter(early)); LAB.pendingSet = new Set(all.filter((o) => !early(o)));
    LAB.needSkin = () => {
      if (LAB.skinning || !LAB.pendingSet || !LAB.pendingSet.size) return; LAB.skinning = true; status('Preparing the muscle layers...');
      setTimeout(() => { const list = [...LAB.pendingSet]; LAB.pendingSet = null; doSwap(list); LAB.skinning = false; status(''); LAB.style(); LAB.invalidate(); }, 40);
    };
    /* pre-skin the muscle layers in small slices while the demo plays, so Show muscles opens instantly instead of freezing the page */
    LAB.warm = () => {
      if (LAB.warming || LAB.skinning || !LAB.pendingSet || !LAB.pendingSet.size) return; LAB.warming = true;
      const step = () => {
        if (!LAB.pendingSet || !LAB.pendingSet.size || LAB.skinning) { LAB.warming = false; if (LAB.pendingSet && !LAB.pendingSet.size) LAB.pendingSet = null; return; }
        const t0 = performance.now(), batch = []; for (const o of LAB.pendingSet) { batch.push(o); LAB.pendingSet.delete(o); if (performance.now() - t0 > 6 || batch.length >= 1) break; }
        LAB.skinning = true; try { doSwap(batch); } finally { LAB.skinning = false; }
        if (!LAB.pendingSet.size) { LAB.pendingSet = null; LAB.warming = false; LAB.style(); LAB.invalidate(); return; }
        setTimeout(step, 24);
      }; setTimeout(step, 400);
    };
    LAB.rig = rig; LAB.skinned = true; LAB.rigMs = Math.round(performance.now() - t0);
    const skin = meshes.find((m) => m.userData.system === 'skin');
    status('Measuring floor contact on the model...'); await new Promise((r) => setTimeout(r, 40));
    LAB.skinForCal = skin;
    /* floor and shadows */
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; floor.visible = false; scene.add(floor); LAB.floor = floor;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.215, 96), new THREE.MeshBasicMaterial({ color: 0x2e2e2e })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0; ring.visible = false; scene.add(ring); LAB.ring = ring;
    const key = LAB.keyLight; key.castShadow = true; const lite = /Mobi|iPhone|iPad|Android/i.test(navigator.userAgent) || new URLSearchParams(location.search).get('embed') === '1'; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); const sc = key.shadow.camera; sc.left = -2; sc.right = 2; sc.top = 2; sc.bottom = -2; sc.near = 0.5; sc.far = 12; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    LAB.renderer.shadowMap.enabled = true; LAB.renderer.shadowMap.type = lite ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    meshes.forEach((m) => { m.material.needsUpdate = true; });
  }
  LAB.engines = LAB.engines || {}; if (!LAB.engines[id]) { status('Measuring floor contact on the model...'); await new Promise((r) => setTimeout(r, 40)); LAB.engines[id] = MODULES[id] ? mod.makeExercise(THREE, LAB.rig, LAB.skinForCal, mod.VARIANTS && mod.VARIANTS[id] || {}) : mod.makeRetarget(THREE, LAB.rig, LAB.skinForCal, id, meta); LAB.engines[id].cal = LAB.engines[id].calibrate(); }
  if (!MODULES[id]) X = LAB.engines[id].CFG; else if (mod.VARIANTS && mod.VARIANTS[id]) X = Object.assign({}, mod.CFG, mod.VARIANTS[id].cfg || {}, { id, name: mod.VARIANTS[id].name, muscleExercise: id });
  const push = LAB.push = LAB.engines[id]; LAB.cal = push.cal; const S = { t: 0, playing: false, speed: 1, loop: true, last: 0, done: 0 };
  LAB.floor.visible = true; LAB.ring.visible = true;
  const cam = X.camera; const fitDistance = () => { const tv = Math.tan(LAB.camera.fov * Math.PI / 360); return Math.max(2.6, cam.halfLength * 1.12 / (tv * Math.max(0.5, LAB.camera.aspect)), (cam.halfHeight || 0) * 1.12 / tv); }; LAB.controls.target.set(...cam.target); LAB.controls.minDistance = 1.2; LAB.controls.maxDistance = 9; LAB.controls.maxPolarAngle = Math.PI / 2 - 0.02;
  LAB.camera.position.set(...cam.target).add(new THREE.Vector3(1, 0.12, 0).normalize().multiplyScalar(fitDistance())); LAB.camera.lookAt(LAB.controls.target); LAB.camera.near = 0.05; LAB.camera.updateProjectionMatrix();
  LAB.setView(X.camera && ['front', 'back', 'threeq'].includes(X.camera.view) ? X.camera.view : 'side', false);

  /* UI */
  host.textContent = ''; host.hidden = false;
  const cue = el('p', { class: 'cue fine' }, ''), phase = el('div', { class: 'ph' }, ''), rep = el('div', { class: 'rep' }, 'Rep 0');
  const bar = el('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Animation progress' });
  const play = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'false' }, 'Play');
  const loop = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'true' }, 'Loop');
  const speeds = el('div', { class: 'row small', role: 'group', 'aria-label': 'Playback speed' });
  SPEEDS.forEach((s) => speeds.append(el('button', { class: 'chip', type: 'button', 'data-s': String(s), 'aria-pressed': String(s === 1), onclick: () => setSpeed(s) }, s + 'x')));
  const musc = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'false' }, 'Show muscles');
  if (!X.muscleExercise) musc.hidden = true;
  const tgt = el('p', { class: 'fine tgt' }, '');
  try { if (X.muscleExercise) { const mm = window.FORGE.X3D.muscleMap(X.muscleExercise), hu = (i) => i.replace(/_/g, ' '); const pr = (mm.primary || []).map(hu), se = (mm.secondary || []).map(hu);
    tgt.textContent = 'Targets: ' + (pr.join(', ') || '-') + (se.length ? '. Also works: ' + se.join(', ') : '') + '. Red = main, orange = helping (tap Show muscles).'; } else tgt.hidden = true; } catch (e) { tgt.hidden = true; }
  host.append(el('h2', {}, X.name), el('p', { class: 'fine' }, X.blurb), tgt,
    el('div', { class: 'row' }, play, el('button', { class: 'chip', type: 'button', onclick: () => { S.t = 0; S.done = 0; setPlaying(true); } }, 'Restart'), loop),
    el('div', { class: 'pl' }, phase, rep), cue, bar, speeds,
    el('div', { class: 'row small' }, musc, el('button', { class: 'chip', type: 'button', onclick: () => zoom(0.85) }, 'Zoom in'), el('button', { class: 'chip', type: 'button', onclick: () => zoom(1.18) }, 'Zoom out'), el('button', { class: 'chip closebtn', type: 'button', onclick: close }, 'Close')));
  function setPlaying(p) { S.playing = p; play.textContent = p ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(p)); S.last = performance.now(); LAB.invalidate(); }
  function setSpeed(s) { S.speed = s; speeds.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s === s))); }
  function zoom(f) { const t = LAB.controls.target, d = LAB.camera.position.clone().sub(t); const L = Math.min(9, Math.max(1.2, d.length() * f)); LAB.camera.position.copy(t).add(d.setLength(L)); LAB.invalidate(); }
  play.addEventListener('click', () => setPlaying(!S.playing));
  loop.addEventListener('click', () => { S.loop = !S.loop; loop.setAttribute('aria-pressed', String(S.loop)); });
  musc.addEventListener('click', () => { const on = musc.getAttribute('aria-pressed') !== 'true'; musc.setAttribute('aria-pressed', String(on)); musc.textContent = on ? 'Show skin' : 'Show muscles'; if (on) LAB.setExercise(X.muscleExercise); else LAB.setMode('body'); });
  bar.addEventListener('input', () => { const v = bar.value / 1000, r = S.t < X.intro ? 0 : Math.floor((S.t - X.intro) / X.cycle); S.t = X.intro + r * X.cycle + v * X.cycle; apply(); });
  function close() { setPlaying(false); LAB.props.clear(); push.resetBones(); LAB.rig.skeleton.update(); LAB.floor.visible = false; LAB.ring.visible = false; host.hidden = true; LAB.frame = null; LAB.controls.target.set(0, 0.88, 0); LAB.controls.maxPolarAngle = Math.PI / 2 + 0.2; LAB.setView('front', false); LAB.openBtn.hidden = false; LAB.invalidate(); }
  /* camera: frames the standing figure first, then eases to the plank framing while the body tips over; any manual orbit/zoom takes over */
  LAB.controls.addEventListener('start', () => { S.user = true; });
  const place = (t) => {
    if (S.user) return; const e = 1, v = Math.tan(LAB.camera.fov * Math.PI / 360);
    const standD = Math.max(0.95 * 1.28 / v, 1.0 * 1.28 / (v * Math.max(0.5, LAB.camera.aspect))), plankD = fitDistance();
    const tg = new THREE.Vector3(0, 0.88 + (cam.target[1] - 0.88) * e, cam.target[2] * e), dist = standD + (plankD - standD) * e;
    const dir = LAB.camera.position.clone().sub(LAB.controls.target).normalize(); LAB.controls.target.copy(tg); LAB.camera.position.copy(tg).addScaledVector(dir, dist);
  };
  /* simple props (boxes: mats, benches, steps) drawn from the pose's own equipment list */
  LAB.props = LAB.props || new THREE.Group(); scene.add(LAB.props);
  let lastEq = null; if (!LAB.fadeHook) { LAB.fadeHook = true; LAB.controls.addEventListener('change', () => { if (LAB.drawLast) LAB.drawLast(); }); }
  const GEO = LAB.GEO = LAB.GEO || { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 32).rotateZ(Math.PI / 2), hex: new THREE.CylinderGeometry(0.5, 0.5, 1, 6).rotateZ(Math.PI / 2), sph: new THREE.SphereGeometry(0.5, 24, 16), tor: new THREE.TorusGeometry(0.5, 0.06, 12, 40) };
  const drawProps = (eq) => {
    const boxes = eq && eq.boxes || []; while (LAB.props.children.length < boxes.length) { const b = new THREE.Mesh(GEO.box, new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.55, metalness: 0.25 })); b.castShadow = b.receiveShadow = true; LAB.props.add(b); }
    LAB.props.children.forEach((b, i) => { const q = boxes[i]; b.visible = !!q; if (!q || !push.T) return; { const g = GEO[q.shape] || GEO.box; if (b.geometry !== g) b.geometry = g; } { const col = q.color === undefined ? 0x3a3a3a : q.color; if (b.material.color.getHex() !== col) b.material.color.setHex(col); } const k = q.world ? 1 : push.st.k, c = q.world ? new THREE.Vector3(...q.c) : push.T(new THREE.Vector3(...q.c)); b.position.copy(c); b.scale.set(q.s[0] * k, q.s[1] * k, q.s[2] * k); b.rotation.set(q.rotX || 0, 0, 0); if (q.q) b.quaternion.set(q.q[0], q.q[1], q.q[2], q.q[3]); if (q.s[1] * k > 1.2 && q.fade !== false) { const behind = LAB.camera.position.z < b.position.z - q.s[2] * k / 2 - 0.05; if (!b.material.transparent) { b.material.transparent = true; b.material.needsUpdate = true; } b.material.opacity = behind ? 0.1 : 1; b.material.depthWrite = !behind; } else if (q.near) { const nr = LAB.camera.position.x * c.x > 0 && Math.abs(LAB.camera.position.x) > Math.abs(LAB.camera.position.z); if (!b.material.transparent) { b.material.transparent = true; b.material.needsUpdate = true; } b.material.opacity = nr ? 0.12 : 1; b.material.depthWrite = !nr; } });
    lastEq = eq;
  };
  LAB.drawLast = () => { if (lastEq && !host.hidden) { drawProps(lastEq); LAB.invalidate(); } };
  function apply() {
    place(S.t); const r = push.pose(S.t); LAB.rig.spreadTwist(); LAB.rig.skeleton.update(); drawProps(r.equip); phase.textContent = r.phase; cue.textContent = r.text || ''; const upEnd = X.phases.length > 3 ? (X.phases[0].dur + X.phases[1].dur + X.phases[2].dur + X.phases[3].dur) / X.cycle : 1;
    const done = r.intro ? 0 : r.rep + (r.cycleT >= upEnd ? 1 : 0); rep.textContent = 'Rep ' + done; bar.value = String(Math.round((r.intro ? S.t / X.intro : r.cycleT) * 1000)); LAB.invalidate();
  }
  LAB.frame = (now) => {
    if (!S.playing) return; const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now; S.t += dt * S.speed;
    if (!S.loop && S.t > X.intro) { const n = Math.floor((S.t - X.intro) / X.cycle); if (S.done === 0) S.done = 1; if (n >= S.done) { S.t = X.intro + S.done * X.cycle; S.done += 1; apply(); setPlaying(false); return; } }
    apply();
  };
  apply(); LAB.S.mode = LAB.S.mode; status(''); if (X.muscleExercise && LAB.warm) LAB.warm();
  window.__push = { S, push, apply, setPlaying, X };
  return S;
}
