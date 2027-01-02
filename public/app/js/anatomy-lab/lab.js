/* STRIVON Anatomy Lab (TEST PAGE, not linked from the app).
   Loads the real Open Anatomy 3D male GLB (CC BY 4.0, see docs/ASSET-LICENCES.md) and offers Body / Anatomy / Highlight modes,
   layers, tap-to-select muscles, a muscle card connected to the STRIVON exercise library, and exercise muscle highlighting. */
import { fitBriefs, makeBriefsMaterial } from './briefs.js';
import * as THREE from '/app/vendor/three/three.module.min.js';
import { OrbitControls } from '/app/vendor/three/OrbitControls.js';
import { GLTFLoader } from '/app/vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '/app/vendor/three/meshopt_decoder.module.js';
import { GROUPS, NOT_IN_MODEL, baseKey, forgeIds, rolesFor, missing, RANK } from './mapping.js';

const F = window.FORGE, X = F.X3D;
const MODEL = '/app/models/anatomy/anatomy-male.glb', CATALOG = '/app/models/anatomy/catalog.json';
const ATTRIBUTION = 'Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0. Further modified for STRIVON: system colours, a covering colour on the skin, and eye meshes shown in Body mode.';
const ROLE_COL = { primary: 0xff3a2d, secondary: 0xffa133, stabilizer: 0xffd23a };
const LAYERS = [['skin', 'Skin'], ['muscles', 'Muscles'], ['skeleton', 'Skeleton'], ['organs', 'Organs'], ['vessels', 'Vessels'], ['nerves', 'Nerves']];
const VIEWS = { front: [0, 0.08, 1], side: [1, 0.08, 0], back: [0, 0.08, -1], threeq: [0.7, 0.2, 0.9] };
const VIEW_LABEL = { front: 'Front', side: 'Side', back: 'Back', threeq: '3/4' };
const $ = (id) => document.getElementById(id);
const el = (tag, attrs, ...kids) => { const n = document.createElement(tag); Object.keys(attrs || {}).forEach((k) => { if (k === 'class') n.className = attrs[k]; else if (k === 'style') n.style.cssText = attrs[k]; else if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); }); kids.forEach((c) => n.append(c)); return n; };

const S = { mode: 'body', layers: { skin: true, muscles: true, skeleton: false, organs: false, vessels: false, nerves: false }, selected: null, roles: {}, exId: null, view: 'front' };
let renderer, scene, camera, controls, root, dirty = true, tween = null;
const meshes = [], muscleMeshes = [], byKey = {};
let keyLight, catalog = {}, skinMat, eyeMat, briefsMat, briefsInfo = null;

function fail(msg) { $('load').textContent = msg; $('load').hidden = false; }

function makeSkinMaterial() { return new THREE.MeshStandardMaterial({ color: 0xd9ab8e, roughness: 0.6, metalness: 0 }); }

const LAB_ = { get pendingSet() { return window.__lab && window.__lab.pendingSet; } };
function style() {
  if ((S.mode !== 'body' || S.selected) && window.__lab && window.__lab.pendingSet && window.__lab.needSkin) window.__lab.needSkin();
  const ghost = S.mode === 'highlight' || (S.mode === 'anatomy' && LAYERS.some((l) => l[0] !== 'skin' && S.layers[l[0]]));
  skinMat.transparent = ghost; skinMat.opacity = ghost ? (S.mode === 'highlight' ? 0.16 : 0.2) : 1; skinMat.depthWrite = !ghost; skinMat.needsUpdate = true;
  briefsMat.transparent = skinMat.transparent; briefsMat.opacity = skinMat.opacity; briefsMat.depthWrite = skinMat.depthWrite; briefsMat.needsUpdate = true;
  scene.traverse((o) => { if (o.userData.briefs) o.visible = S.mode === 'body' ? true : S.layers.skin; });
  const showAllMuscles = S.mode === 'anatomy';
  const sel = S.selected ? baseKey(S.selected) : null;
  meshes.forEach((o) => {
    const k = o.userData.key, sys = o.userData.system, grp = baseKey(k), mat = o.material;
    let vis = false, col = null, op = 1, em = 0, ei = 0;
    if (sys === 'skin') vis = S.mode === 'body' ? true : S.layers.skin;
    else if (sys === 'organs' && (k === 'eye_l' || k === 'eye_r') && S.mode !== 'anatomy') vis = S.layers.skin;
    else if (sys === 'muscles') {
      const role = S.roles[grp];
      if (S.mode === 'body') vis = !!sel && grp === sel;
      else if (S.mode === 'anatomy') vis = S.layers.muscles;
      else vis = !!role || grp === sel;
      if (role) { col = ROLE_COL[role]; em = col; ei = 0.35; }
      if (sel && grp === sel) { col = col || 0xffffff; em = 0xffffff; ei = 0.45; if (!role) col = 0xf2f2f2; }
      else if (sel && S.mode === 'anatomy') op = 0.3;
      if (S.mode === 'anatomy' && !col) col = 0xa8483f;
    } else if (S.mode === 'anatomy') vis = !!S.layers[sys];
    o.visible = vis && !(LAB_ && LAB_.pendingSet && LAB_.pendingSet.has(o));
    if (sys === 'skin') { o.material = skinMat; return; }
    if (k === 'eye_l' || k === 'eye_r') { o.material = eyeMat; return; }
    if (col !== null) mat.color.setHex(col);
    mat.emissive.setHex(ei ? em : 0); mat.emissiveIntensity = ei; const tr = op < 1; if (mat.transparent !== tr) { mat.transparent = tr; mat.needsUpdate = true; } mat.opacity = op; mat.depthWrite = !tr;
  });
  document.querySelectorAll('#modes .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.mode)));
  document.querySelectorAll('#layers .chip').forEach((b) => { b.setAttribute('aria-pressed', String(!!S.layers[b.dataset.l])); b.hidden = S.mode !== 'anatomy'; });
  document.querySelectorAll('#mlist .mi').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === sel)));
  $('exbox').hidden = S.mode !== 'highlight';
  dirty = true;
}

function setView(name, animate) {
  S.view = name; const t = controls.target.clone(), d = camera.position.distanceTo(t);
  const to = new THREE.Vector3(...VIEWS[name]).normalize().multiplyScalar(d).add(t);
  if (animate) tween = { t0: performance.now(), from: camera.position.clone(), to }; else { camera.position.copy(to); camera.lookAt(t); }
  document.querySelectorAll('#views .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === name))); dirty = true;
}

/* ---------- muscle card ---------- */
function groupLabel(g) { const s = catalog[g + '_l'] || catalog[g]; return s ? s.label.replace(/\s*\((L|R)\)|\s+(L|R)$/, '').replace(/ [LR]$/, '') : g; }
function exercisesFor(g) {
  const ids = GROUPS[g] || [], prim = [], sec = [];
  (F.EXERCISES || []).forEach((e) => {
    const mm = X.muscleMap(e.id);
    if (ids.some((i) => mm.primary.indexOf(i) !== -1)) prim.push(e); else if (ids.some((i) => mm.secondary.indexOf(i) !== -1)) sec.push(e);
  });
  const anim = (a, b) => (X.hasAnimation(b.id) ? 1 : 0) - (X.hasAnimation(a.id) ? 1 : 0);
  return { prim: prim.sort(anim), sec: sec.sort(anim) };
}
function renderCard() {
  const card = $('card'); card.textContent = '';
  const k = S.selected; if (!k) { card.append(el('p', { class: 'fine' }, 'Tap a muscle on the model, or choose one from the list.')); return; }
  const g = baseKey(k), ids = GROUPS[g] || [];
  card.append(el('h2', {}, groupLabel(g)));
  card.append(el('p', { class: 'fine' }, ids.length > 1 ? 'This model holds ' + ids.length + ' muscles in one piece, so they light up together.' : ''));
  const roleNow = S.roles[g]; if (roleNow) card.append(el('p', {}, 'Role in this exercise: ' + roleNow));
  card.append(el('h3', {}, 'Where it is'));
  ids.forEach((i) => { const m = X.MUSCLES[i]; if (m) card.append(el('p', {}, el('b', {}, m.name + ': '), m.where)); });
  card.append(el('h3', {}, 'What it does'));
  ids.forEach((i) => { const m = X.MUSCLES[i]; if (m) card.append(el('p', {}, el('b', {}, m.name + ': '), m.does)); });
  const btn = el('button', { class: 'btn', type: 'button', onclick: () => { more.hidden = !more.hidden; btn.textContent = more.hidden ? 'Find exercises' : 'Hide exercises'; } }, 'Find exercises');
  const more = el('div', {}); more.hidden = true;
  const ex = exercisesFor(g);
  const fill = (title, arr) => { more.append(el('h3', {}, title + ' (' + arr.length + ')')); const ul = el('ul', {}); arr.slice(0, 12).forEach((e) => ul.append(el('li', {}, el('a', { class: 'exl', href: '/app/?exercise=' + encodeURIComponent(e.id) }, e.name), X.hasAnimation(e.id) ? el('span', { class: 'tag' }, '3D') : ''))); more.append(ul); if (arr.length > 12) more.append(el('p', { class: 'fine' }, '+ ' + (arr.length - 12) + ' more in the library')); };
  fill('Primary exercises', ex.prim); fill('Secondary exercises', ex.sec);
  card.append(btn, more);
}
function select(k) { S.selected = k; if (k && S.mode === 'body') S.mode = 'highlight'; renderCard(); style(); }

/* ---------- exercise highlight ---------- */
function setExercise(id) {
  const e = F.EX[id]; if (!e) return;
  S.exId = id; const mm = X.muscleMap(id); S.roles = rolesFor(mm);
  const miss = missing(mm), note = [];
  if (mm.derived) note.push('Muscle roles are estimated from the library muscle group.');
  if (miss.length) note.push('Not shown on this model: ' + miss.map((i) => (X.MUSCLES[i] ? X.MUSCLES[i].name : i)).join(', ') + '.');
  $('exnote').textContent = e.name + '. ' + note.join(' '); S.mode = 'highlight'; style(); renderCard();
}

/* ---------- picking: a tap picks the muscle under the skin ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
function onUp(ev) {
  if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(muscleMeshes, false)[0];
  select(hit ? hit.object.userData.key : null);
}

async function boot() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !/Mobi|iPhone|iPad|Android/i.test(navigator.userAgent), powerPreference: 'high-performance' });
  } catch (e) { return fail('3D is not available on this device.'); }
  const host = $('stage'); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, /Mobi|iPhone|iPad|Android/i.test(navigator.userAgent) ? 1.25 : 2)); renderer.setClearColor(0x0a0a0a, 1); host.prepend(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3c3c3c, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2.4, 4, 3); scene.add(key); keyLight = key; const rim = new THREE.DirectionalLight(0xe6e6e6, 0.6); rim.position.set(-3, 2.5, -3); scene.add(rim);
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 0.9; controls.maxDistance = 7; controls.target.set(0, 0.88, 0); controls.maxPolarAngle = Math.PI / 2 + 0.2;
  controls.addEventListener('change', () => { dirty = true; });
  camera.position.set(0, 1.0, 3.7); camera.lookAt(controls.target);
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }); renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The 3D view was interrupted. Reload the page.'); });
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; };
  new ResizeObserver(resize).observe(host); resize();

  skinMat = makeSkinMaterial(); briefsMat = makeBriefsMaterial(THREE); eyeMat = new THREE.MeshStandardMaterial({ color: 0xe9e5df, roughness: 0.3 });
  try {
    const E = window.__early, loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const catP = E && E.cat ? E.cat.catch(() => fetch(CATALOG).then((r) => r.json())) : fetch(CATALOG).then((r) => r.json());
    const gltfP = (E && E.glb ? E.glb.then((buf) => new Promise((ok, no) => loader.parse(buf.slice(0), '/app/models/anatomy/', ok, no))) : Promise.reject(new Error('no early')))
      .catch(() => loader.loadAsync(MODEL, (p) => { if (p.total) $('load').textContent = 'Loading anatomy model... ' + Math.round((p.loaded / p.total) * 100) + '%'; }));
    const [cat, gltf] = await Promise.all([catP, gltfP]); cat.forEach((s) => { catalog[s.key] = s; });
    root = gltf.scene; scene.add(root);
    root.traverse((o) => {
      if (!o.isMesh) return; const key = catalog[o.name] ? o.name : o.name.replace(/_\d+$/, ''), s = catalog[key]; if (!s) return;
      o.userData.key = key; o.userData.system = s.system; o.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(s.color), roughness: 0.55 });
      meshes.push(o); if (s.system === 'muscles' && key !== 'diaphragm' && key !== 'pelvic_floor') muscleMeshes.push(o);
    });
    const sk = meshes.find((m) => m.userData.system === 'skin'); if (sk) briefsInfo = fitBriefs(THREE, sk, briefsMat);
  } catch (e) { return fail('The anatomy model could not be loaded. Check your connection and reload. (' + (e && e.message ? e.message : 'error') + ')'); }
  $('load').hidden = true;
  buildUI(); style(); setView('front', false); $('stage').dataset.ready = '1';
  try { const q = new URLSearchParams(location.search), ex = q.get('ex'), m = q.get('m'); if (ex && F.EX[ex]) { setExercise(ex); if (q.get('embed') === '1') { S.mode = 'body'; style(); } } else if (m && GROUPS[m]) select(catalog[m + '_l'] ? m + '_l' : m); } catch (e) { /* optional */ }
  const LAB = { THREE, scene, camera, controls, renderer, meshes, muscleMeshes, catalog, keyLight, S, setView, setExercise, style, setMode: (m) => { S.mode = m; style(); }, invalidate: () => { dirty = true; }, frame: null, openBtn: null };
  LAB.openBtn = $('animpick'); LAB.openBtn.hidden = false;
  const embed = new URLSearchParams(location.search).get('embed') === '1'; if (embed) { $('lab').classList.add('embed'); if (new URLSearchParams(location.search).get('clean') === '1') $('lab').classList.add('clean'); }
  const startAnim = async (ex, meta) => { LAB.openBtn.hidden = true; const msg = $('animmsg'); try { const m = await import('./player.js?v=38'); await m.openExercise(LAB, $('animbox'), (t) => { msg.textContent = t; }, ex, meta); style(); } catch (e) { msg.textContent = 'The animation could not start: ' + (e && e.message ? e.message : 'error'); LAB.openBtn.hidden = false; } };
  LAB.openBtn.querySelectorAll('button').forEach((bt) => bt.addEventListener('click', () => startAnim(bt.dataset.ex)));
  /* the batch of exercises retargeted from the library's movement patterns (each one passed the floor-contact and reach checks) */
  fetch('/app/models/anatomy/animated.json?v=38').then((r) => r.json()).then((list) => {
    const sel = $('animsel'); if (!sel) return; $('animcount').textContent = String(list.length); const seen = {}; list.forEach((x) => { seen[x.name] = (seen[x.name] || 0) + 1; });
    list.forEach((x) => { const o = document.createElement('option'); o.value = x.id; o.textContent = seen[x.name] > 1 ? x.name + ' (' + x.id.replace(/_/g, ' ') + ')' : x.name; sel.append(o); });
    sel.addEventListener('change', () => { const x = list.find((q) => q.id === sel.value); if (x) startAnim(x.id, x); }); const q = new URLSearchParams(location.search).get('anim'), auto = new URLSearchParams(location.search).get('play'); if (q) { const x = list.find((z) => z.id === q), alias = { pushup: 'pushup', squat: 'squat' }; (async () => { if (x) await startAnim(x.id, x); else if (alias[q]) await startAnim(alias[q]); if ((auto || embed) && window.__push) window.__push.setPlaying(true); if (embed && window.parent !== window) window.parent.postMessage({ forge3d: 'ready' }, location.origin); })(); }
    /* a host page (the challenge workout) keeps this frame alive and asks it to switch exercise, so the large model loads once */
    if (embed) window.addEventListener('message', (e) => { if (e.origin !== location.origin || e.source !== window.parent) return; const d = e.data; if (!d || d.forge3d !== 'play' || typeof d.anim !== 'string') return; const x = list.find((z) => z.id === d.anim), alias = { pushup: 'pushup', squat: 'squat' }; (async () => { if (x) await startAnim(x.id, x); else if (alias[d.anim]) await startAnim(alias[d.anim]); if (window.__push) window.__push.setPlaying(true); window.parent.postMessage({ forge3d: 'played', anim: d.anim }, location.origin); })(); });
  }).catch(() => {});
  window.__lab = Object.assign(LAB, { briefsInfo, select });
  /* slow devices: if frames take too long, drop the soft shadows and lower the resolution step by step so the motion stays smooth */
  let qLvl = 0, ema = 16, nF = 0, lastT = 0;
  const degrade = () => { qLvl++; if (qLvl === 1) { renderer.shadowMap.enabled = false; if (keyLight) keyLight.castShadow = false; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); }); renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.25)); } else renderer.setPixelRatio(1); resize(); LAB.quality = qLvl; };
  (function loop(now) { requestAnimationFrame(loop); if (lastT) { const dt = now - lastT; if (dt < 250) { ema = ema * 0.92 + dt * 0.08; if (++nF > 50 && nF % 25 === 0 && ema > 26 && qLvl < 2 && LAB.push && LAB.push.at) degrade(); } } lastT = now; if (tween) { const t = Math.min(1, (performance.now() - tween.t0) / 450), e = t * t * (3 - 2 * t); camera.position.lerpVectors(tween.from, tween.to, e); camera.lookAt(controls.target); dirty = true; if (t >= 1) tween = null; } if (LAB.frame) LAB.frame(now); if (controls.update()) dirty = true; if (dirty) { dirty = false; renderer.render(scene, camera); } })();
}

function buildUI() {
  [['body', 'Body'], ['anatomy', 'Anatomy'], ['highlight', 'Highlight']].forEach(([m, t]) => $('modes').append(el('button', { class: 'chip', type: 'button', 'data-m': m, 'aria-pressed': 'false', onclick: () => { S.mode = m; if (m === 'highlight' && !S.exId) setExercise('bodyweight_squat'); else style(); } }, t)));
  Object.keys(VIEWS).forEach((v) => $('views').append(el('button', { class: 'chip', type: 'button', 'data-v': v, 'aria-pressed': 'false', onclick: () => setView(v, true) }, VIEW_LABEL[v])));
  LAYERS.forEach(([l, t]) => $('layers').append(el('button', { class: 'chip', type: 'button', 'data-l': l, 'aria-pressed': 'false', onclick: () => { S.layers[l] = !S.layers[l]; style(); } }, t)));
  const names = (F.EXERCISES || []).filter((e) => X.hasAnimation(e.id));
  names.forEach((e) => $('exlist').append(el('option', { value: e.name })));
  $('exin').addEventListener('change', () => { const q = $('exin').value.trim().toLowerCase(), e = (F.EXERCISES || []).find((x) => x.name.toLowerCase() === q); if (e) setExercise(e.id); });
  [['bodyweight_squat', 'Squat'], ['pushup', 'Push-up'], ['pullup', 'Pull-up'], ['barbell_deadlift', 'Deadlift'], ['barbell_bench_press', 'Bench press'], ['barbell_curl', 'Curl'], ['db_lateral_raise', 'Lateral raise']].forEach(([id, t]) => { if (F.EX[id]) $('quick').append(el('button', { class: 'chip', type: 'button', onclick: () => setExercise(id) }, t)); });
  const seen = {};
  Object.keys(GROUPS).forEach((g) => { if (seen[g]) return; seen[g] = 1; const k = catalog[g + '_l'] ? g + '_l' : g; $('mlist').append(el('button', { class: 'mi', type: 'button', 'data-g': g, 'aria-pressed': 'false', onclick: () => select(k) }, el('i', { style: 'background:#a8483f' }), groupLabel(g))); });
  const c = $('credit'); c.textContent = ATTRIBUTION + ' Licence: '; c.append(el('a', { href: 'https://creativecommons.org/licenses/by/4.0/', rel: 'noopener' }, 'CC BY 4.0'), ' For education and visualisation, not for diagnosis.');
  if (NOT_IN_MODEL.length) c.append(el('br'), 'Not in this model: latissimus dorsi.');
}
boot();
