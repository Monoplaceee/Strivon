/* STRIVON 3D: the WebGL stage (scene, camera, animation clock, muscle picking). Used by the full guide and the inline player. */
import * as THREE from '../../vendor/three/three.module.min.js';
import { OrbitControls } from '../../vendor/three/OrbitControls.js';
import { sample, duration, standingPose } from './anims.js';
import { getAnim } from './families.js';
import { createFigure } from './figure.js';
import { createEquipment } from './equip.js';

export const VIEWS = { front: [0, 0.14, 1], side: [1, 0.1, 0], back: [0, 0.14, -1], threeq: [0.72, 0.24, 0.9] };
export const VIEW_LABEL = { front: 'Front', side: 'Side', back: 'Back', threeq: '3/4' };

export function createStage(host, exId, opt) {
  opt = opt || {};
  const F = window.FORGE, X = F.X3D, ex = F.EX[exId];
  const anim = getAnim(exId, ex);
  const mm = X.muscleMap(exId), states = {};
  mm.stabilizers.forEach(function (m) { states[m] = 'stabilizer'; });
  mm.secondary.forEach(function (m) { states[m] = 'secondary'; });
  mm.primary.forEach(function (m) { states[m] = 'primary'; });
  const T = anim ? duration(anim) : 0;
  const S = { u: 0, playing: false, loop: true, slow: false, speed: 1, rep: 1, view: anim ? anim.view : 'front', selected: null, lastPhase: -1, closed: false, glOK: false, first: true, dirty: true, isolate: false };
  let renderer = null, scene, camera, controls, fig, eq, ro, tween = null, raf = 0, down = null, last = performance.now();

  function setup() {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
    if (!renderer || !renderer.getContext()) { if (opt.onFail) opt.onFail('3D view is not available on this device or browser. The exercise information below still works.'); return; }
    S.glOK = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, /Mobi|iPhone|iPad|Android/i.test(navigator.userAgent) ? 1.75 : 2));
    renderer.setClearColor(0x0a0a0a, 1);
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', '3D anatomy model' + (anim ? ' doing ' : ' for ') + ex.name + '. Drag to rotate, pinch or scroll to zoom.');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3c3c3c, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.4, 4, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0xe6e6e6, 0.55); rim.position.set(-3, 2.5, -3); scene.add(rim);
    fig = createFigure(); scene.add(fig.root);
    eq = createEquipment(fig); scene.add(eq.group);
    fig.setStates(states); fig.setMode(opt.mode || 'anatomy');
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.09; controls.enablePan = false; controls.minDistance = 1.3; controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03; controls.rotateSpeed = 0.9;
    controls.addEventListener('change', function () { S.dirty = true; });
    const fr = anim ? anim.frame : { target: [0, 0.95, 0], dist: 3.4 };
    controls.target.set(fr.target[0], fr.target[1], fr.target[2]);
    placeCamera(S.view, false);
    if (anim) apply(); else { const sp = standingPose(); fig.setPose(sp); eq.update(sp); }
    renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (opt.onFail) opt.onFail('The 3D view was interrupted by your device. Close and open it again.'); });
    renderer.domElement.addEventListener('webglcontextrestored', function () { S.dirty = true; if (opt.onRestore) opt.onRestore(); });
    renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
    ro = new ResizeObserver(resize); ro.observe(host); resize();
  }
  function resize() {
    if (!renderer) return;
    const w = Math.max(10, host.clientWidth), h = Math.max(10, host.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); S.dirty = true;
  }
  function camPosFor(name) {
    const fr = anim ? anim.frame : { target: [0, 0.95, 0], dist: 3.4 };
    return new THREE.Vector3().fromArray(VIEWS[name]).normalize().multiplyScalar(fr.dist).add(new THREE.Vector3().fromArray(fr.target));
  }
  function placeCamera(name, animate) {
    S.view = name; const to = camPosFor(name);
    if (animate) tween = { t0: performance.now(), from: camera.position.clone(), to: to };
    else { camera.position.copy(to); camera.lookAt(controls.target); }
    S.dirty = true; if (opt.onChange) opt.onChange();
  }
  function apply() {
    if (!anim || !fig) return;
    const s = sample(anim, S.u), pose = anim.pose(s.p);
    fig.setPose(pose); eq.update(pose); S.dirty = true;
    if (s.i !== S.lastPhase) { S.lastPhase = s.i; if (opt.onPhase) opt.onPhase(s, S.rep); }
    else if (opt.onTick) opt.onTick(s, S.rep);
  }
  function onDown(e) { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }
  function onUp(e) {
    if (!down || !fig) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 6 || dt > 450) return;
    const r = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
    const hit = rc.intersectObjects(fig.pickables(), false)[0];
    api.select(hit ? hit.object.userData.muscleId : null);
  }
  function frame(now) {
    if (S.closed) return;
    if (!host.isConnected) { api.dispose(); return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden || !S.glOK) return;
    if (S.playing && anim) {
      S.u += (dt * S.speed * (S.slow ? 0.25 : 1)) / T;
      if (S.u >= 1) { if (S.loop) { S.u -= 1; S.rep++; S.lastPhase = -1; } else { S.u = 0.99999; S.playing = false; if (opt.onPlay) opt.onPlay(false); } }
      apply();
    }
    if (tween) {
      const k = Math.min(1, (now - tween.t0) / 450), e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(tween.from, tween.to, e); camera.lookAt(controls.target); S.dirty = true; if (k >= 1) tween = null;
    }
    const moved = controls.update();
    if (S.dirty || moved) { renderer.render(scene, camera); S.dirty = false; if (S.first) { S.first = false; if (opt.onReady) opt.onReady(); } }
  }

  const api = {
    anim: anim, states: states, muscles: mm, hasAnim: !!anim, duration: T,
    get glOK() { return S.glOK; }, get view() { return S.view; }, get mode() { return fig ? fig.mode : null; }, get selected() { return S.selected; },
    play: function () { if (!anim) return; if (S.u >= 0.9999) S.u = 0; S.playing = true; if (opt.onPlay) opt.onPlay(true); },
    pause: function () { S.playing = false; if (opt.onPlay) opt.onPlay(false); },
    toggle: function () { if (S.playing) api.pause(); else api.play(); },
    replay: function () { S.u = 0; S.rep = 1; S.lastPhase = -1; apply(); api.play(); },
    restart: function () { S.u = 0; S.rep = 1; S.lastPhase = -1; apply(); api.pause(); },
    setU: function (v) { S.playing = false; S.u = Math.min(0.99999, Math.max(0, v)); apply(); if (opt.onPlay) opt.onPlay(false); },
    setLoop: function (b) { S.loop = !!b; }, setSlow: function (b) { S.slow = !!b; }, setSpeed: function (v) { S.speed = v; },
    setView: function (name) { if (S.glOK) placeCamera(name, true); },
    setMode: function (m) { if (fig) { fig.setMode(m); S.dirty = true; if (opt.onChange) opt.onChange(); } },
    select: function (id) { S.selected = id || null; if (fig) { fig.setSelected(S.selected); S.dirty = true; } if (opt.onSelect) opt.onSelect(S.selected); if (opt.onChange) opt.onChange(); },
    setIsolate: function (b) { S.isolate = !!b; if (fig) { fig.setIsolate(b); S.dirty = true; } },
    state: function () { return { u: S.u, playing: S.playing, loop: S.loop, slow: S.slow, speed: S.speed, view: S.view, mode: fig ? fig.mode : null, selected: S.selected, rep: S.rep, rendered: !S.first, glOK: S.glOK, isolate: S.isolate }; },
    camera: function () { return camera ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null; },
    resize: resize,
    dispose: function () {
      if (S.closed) return; S.closed = true; cancelAnimationFrame(raf);
      try { if (ro) ro.disconnect(); if (controls) controls.dispose(); if (fig) fig.dispose(); if (eq) eq.dispose(); if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); } } catch (e) { /* ignore */ }
      if (opt.onDispose) opt.onDispose();
    }
  };
  setup();
  raf = requestAnimationFrame(frame);
  return api;
}
