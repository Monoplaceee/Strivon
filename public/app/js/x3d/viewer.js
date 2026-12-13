/* STRIVON 3D: the exercise guide (full screen, one scrolling page) and the inline player. Loaded lazily by x3d-launch.js. */
import { createStage, VIEWS, VIEW_LABEL } from './stage.js';
import { phaseStart } from './anims.js';
import { STATE_COLORS } from './figure.js';

const F = window.FORGE, h = F.h, X = F.X3D;
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
  restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5v14L9 12z"/></svg>',
  loop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',
  slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm1 4v4.4l3 1.8-.8 1.3L11 13V8z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v2H6v4H4zM20 4v6h-2V6h-4V4zM4 20v-6h2v4h4v2zM20 20h-6v-2h4v-4h2z"/></svg>'
};
const KIND = { start: 'Start', concentric: 'Concentric', transition: 'Transition', eccentric: 'Eccentric', end: 'End' };

function btn(cls, label, icon, onclick, extra) {
  const b = h('button', Object.assign({ type: 'button', class: 'x3d-btn ' + cls, onclick: onclick }, extra || {}));
  if (icon) b.appendChild(h('span', { class: 'ic', html: icon, 'aria-hidden': 'true' }));
  if (label) b.appendChild(h('span', { class: 'lb' }, label));
  return b;
}
function ul(items) { return h('ul', { class: 'x3d-list' }, (items || []).map(function (t) { return h('li', null, t); })); }
function ol(items) { return h('ol', { class: 'x3d-list x3d-ol' }, (items || []).map(function (t) { return h('li', null, t); })); }
function sec(id, title, body) { const s = h('section', { class: 'x3d-sec', id: 'x3d-s-' + id }, h('h3', null, title), body); return s; }
function kv(k, v) { return v ? h('div', { class: 'x3d-kv' }, h('b', null, k), h('span', null, v)) : null; }

/* Player controls shared by the guide and the inline player. */
function phaseBox(stage) {
  const kind = h('small', null), label = h('b', null), text = h('p', null), rep = h('span', { class: 'rep' });
  const el = h('div', { class: 'x3d-phase', 'aria-live': 'off' }, h('div', { class: 'row' }, kind, rep), label, text);
  return {
    el: el,
    set: function (s, r) { kind.textContent = KIND[s.phase.kind]; label.textContent = s.phase.label; text.textContent = s.phase.text; rep.textContent = 'Rep ' + r; el.setAttribute('data-kind', s.phase.kind); },
    rep: function (r) { rep.textContent = 'Rep ' + r; }
  };
}

export function open(exId, opener) {
  const ex = F.EX[exId];
  if (!ex) return null;
  const prof = X.profile(exId), mm = X.muscleMap(exId);
  const states = {}; mm.stabilizers.forEach(function (m) { states[m] = 'stabilizer'; }); mm.secondary.forEach(function (m) { states[m] = 'secondary'; }); mm.primary.forEach(function (m) { states[m] = 'primary'; });
  let closed = false, stage = null, selected = null, playing = false, root;

  const stageHost = h('div', { class: 'x3d-canvas' });
  const loading = h('div', { class: 'x3d-loading', role: 'status' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('span', null, 'Preparing 3D view'));
  const notice = h('div', { class: 'x3d-notice', hidden: true, role: 'status' });
  const camBar = h('div', { class: 'x3d-cams', role: 'group', 'aria-label': 'Camera angle' });
  const modeBar = h('div', { class: 'x3d-modes', role: 'group', 'aria-label': 'Display mode' });
  const legend = h('div', { class: 'x3d-legend', 'aria-label': 'Muscle colour key' },
    [['primary', 'Primary'], ['secondary', 'Secondary'], ['stabilizer', 'Stabilizer'], ['inactive', 'Other muscles']].map(function (l) { const sw = h('i', { 'aria-hidden': 'true' }); sw.style.setProperty('background', STATE_COLORS[l[0]]); return h('span', null, sw, l[1]); }));
  const pick = h('div', { class: 'x3d-pick', hidden: true });
  const floatPlay = btn('x3d-float', '', ICON.pause, function () { if (stage) stage.toggle(); }, { 'aria-label': 'Pause' });
  const hud = h('div', { class: 'x3d-hud', 'aria-label': 'Main muscles in this exercise' }, mm.primary.slice(0, 3).map(function (id) { const sw = h('i', { 'aria-hidden': 'true' }); sw.style.setProperty('background', STATE_COLORS.primary); return h('span', null, sw, X.MUSCLES[id].name); }));
  const stageBox = h('div', { class: 'x3d-stage' }, stageHost, loading, notice, hud, camBar, modeBar, legend, pick, floatPlay);

  /* controls */
  const phase = phaseBox();
  const playBtn = btn('play', 'Pause', ICON.pause, function () { if (stage) stage.toggle(); }, { 'aria-label': 'Pause' });
  const slowBtn = btn('', 'Slow', ICON.slow, function () { const on = slowBtn.getAttribute('aria-pressed') !== 'true'; slowBtn.setAttribute('aria-pressed', String(on)); stage.setSlow(on); sync(); }, { 'aria-pressed': 'false', 'aria-label': 'Slow motion' });
  const loopBtn = btn('on', 'Loop', ICON.loop, function () { const on = loopBtn.getAttribute('aria-pressed') !== 'true'; loopBtn.setAttribute('aria-pressed', String(on)); loopBtn.classList.toggle('on', on); stage.setLoop(on); sync(); }, { 'aria-pressed': 'true', 'aria-label': 'Loop' });
  const speedSel = h('select', { class: 'x3d-speed', 'aria-label': 'Playback speed', onchange: function () { stage.setSpeed(parseFloat(speedSel.value)); sync(); } }, [0.5, 0.75, 1, 1.25, 1.5, 2].map(function (s) { return h('option', { value: String(s), selected: s === 1 }, s + '×'); }));
  const scrub = h('input', { type: 'range', class: 'x3d-scrub', min: '0', max: '1000', value: '0', 'aria-label': 'Position in the repetition', oninput: function () { stage.setU(parseInt(scrub.value, 10) / 1000); } });
  const ticks = h('div', { class: 'x3d-ticks', 'aria-hidden': 'true' });
  const controls = h('div', { class: 'x3d-controls' },
    h('div', { class: 'x3d-scrubwrap' }, scrub, ticks),
    h('div', { class: 'x3d-btnrow' }, playBtn,
      btn('', 'Replay', ICON.replay, function () { stage.replay(); }, { 'aria-label': 'Replay this rep from the start' }),
      btn('', 'Restart', ICON.restart, function () { stage.restart(); }, { 'aria-label': 'Restart at the start position' }),
      slowBtn, loopBtn, h('label', { class: 'x3d-speedl' }, h('span', null, 'Speed'), speedSel)));

  const status = h('span', { class: 'x3d-status' });
  const closeBtn = btn('x3d-close', 'Back to workout', ICON.back, function () { close(); }, { 'aria-label': 'Close and return to your workout' });
  const head = h('header', { class: 'x3d-head' }, closeBtn, h('div', { class: 'ttl' }, h('h2', null, ex.name), status));

  /* ---------- information sections (all on one page) ---------- */
  const musclesHost = h('div');
  function chip(id) {
    const m = X.MUSCLES[id], st = states[id] || 'inactive';
    const sw = h('i', { 'aria-hidden': 'true' }); sw.style.setProperty('background', STATE_COLORS[st]);
    return h('button', { type: 'button', class: 'x3d-chip' + (selected === id ? ' on' : ''), 'aria-pressed': String(selected === id), onclick: function () { if (stage) stage.select(selected === id ? null : id); else selectMuscle(id); } }, sw, m.name);
  }
  function exLink(id) { const e = F.EX[id]; if (!e) return null; return h('button', { type: 'button', class: 'x3d-link', onclick: function () { openOther(id); } }, e.name, F.has3D(id) ? h('em', null, '3D') : null); }
  function openOther(id) { const op = opener; close(); window.setTimeout(function () { F.open3D(id, op); }, 30); }
  function renderMuscles() {
    musclesHost.textContent = '';
    musclesHost.appendChild(h('p', { class: 'x3d-fine' }, 'Tap a muscle on the model or here. Colours show each muscle’s role in this exercise, not how hard it works.'));
    [['primary', 'Primary'], ['secondary', 'Secondary'], ['stabilizers', 'Stabilizers']].forEach(function (k) {
      const list = mm[k[0]]; if (!list.length) return;
      musclesHost.appendChild(h('div', { class: 'x3d-grp' }, h('small', null, k[1]), h('div', { class: 'x3d-chips' }, list.map(chip))));
    });
    if (mm.derived) musclesHost.appendChild(h('p', { class: 'x3d-fine' }, 'This muscle map is estimated from the exercise’s muscle group. It has not been checked one by one.'));
    musclesHost.appendChild(h('label', { class: 'x3d-check' }, h('input', { type: 'checkbox', onchange: function (e) { if (stage) stage.setIsolate(e.target.checked); } }), 'Fade other muscles when one is selected'));
    if (selected) {
      const m = X.MUSCLES[selected], rel = X.exercisesFor(selected, 8).filter(function (e) { return e.id !== exId; });
      const note = Object.keys(X.GROUPS).map(function (g) { return X.GROUPS[g].ids.indexOf(selected) !== -1 ? X.GROUPS[g].note || '' : ''; }).join(' ').trim();
      musclesHost.appendChild(h('div', { class: 'x3d-card' }, h('h3', null, m.name), h('small', null, m.region),
        kv('Where it is', m.where), kv('What it does', m.does), kv('Movements', m.actions), note ? h('p', { class: 'x3d-fine' }, note) : null,
        rel.length ? h('div', { class: 'x3d-rel' }, h('small', null, 'Other exercises that train it'), h('div', { class: 'x3d-links' }, rel.map(function (e) { return exLink(e.id); }))) : null));
    }
  }
  function selectMuscle(id) {
    selected = id; renderMuscles(); renderPick();
  }
  function renderPick() {
    pick.textContent = '';
    if (!selected) { pick.hidden = true; return; }
    const m = X.MUSCLES[selected], st = states[selected] || 'inactive', names = { primary: 'primary muscle', secondary: 'secondary muscle', stabilizer: 'stabilizer', inactive: 'not a main muscle here' };
    pick.hidden = false;
    pick.appendChild(h('button', { type: 'button', class: 'x', 'aria-label': 'Clear muscle selection', onclick: function () { stage.select(null); } }, '×'));
    pick.appendChild(h('b', null, m.name)); pick.appendChild(h('small', null, m.region + ' · ' + names[st])); pick.appendChild(h('p', null, m.does));
    pick.appendChild(h('button', { type: 'button', class: 'more', onclick: function () { jump('muscles'); } }, 'Details'));
  }

  const sections = [];
  const overview = h('div');
  if (prof) {
    overview.appendChild(h('p', { class: 'x3d-lead' }, prof.description));
    overview.appendChild(h('div', { class: 'x3d-kvs' }, kv('Category', prof.category), kv('Goal', prof.purpose), kv('Equipment', prof.equipment), kv('Movement', prof.movement), kv('Joints', prof.joints), kv('Also called', (prof.alt || []).join(', '))));
  } else {
    overview.appendChild(h('p', { class: 'x3d-lead' }, ex.start || ex.tech || 'Exercise from the STRIVON library.'));
    overview.appendChild(h('div', { class: 'x3d-kvs' }, kv('Main muscle group', F.MUSCLE_LABEL[ex.m] || ex.m), kv('Also works', ex.sec), kv('Equipment', (ex.needs || []).length ? ex.needs.map(function (k) { return F.EQUIP_LABEL[k] || k; }).join(', ') : 'None')));
  }
  sections.push(['overview', 'Overview', overview]);

  const how = h('div');
  if (prof) {
    how.appendChild(h('h4', null, 'Setup')); how.appendChild(ol(prof.setup)); how.appendChild(h('h4', null, 'Movement')); how.appendChild(ol(prof.steps));
    how.appendChild(h('div', { class: 'x3d-kvs' }, kv('Path', prof.path), kv('Range of motion', prof.rom), kv('Breathing', prof.breathing), kv('Tempo', prof.tempo), kv('Finish', prof.ending)));
    how.appendChild(h('h4', null, 'Quick cues')); how.appendChild(ul(prof.cues));
  } else {
    if (ex.start) { how.appendChild(h('h4', null, 'Start')); how.appendChild(h('p', null, ex.start)); }
    if (ex.steps && ex.steps.length) { how.appendChild(h('h4', null, 'Steps')); how.appendChild(ol(ex.steps)); }
    if (ex.tech) { how.appendChild(h('h4', null, 'Key point')); how.appendChild(h('p', null, ex.tech)); }
    if (ex.breath) how.appendChild(h('div', { class: 'x3d-kvs' }, kv('Breathing', ex.breath)));
  }
  sections.push(['form', 'How to do it', how]);
  sections.push(['muscles', 'Muscles worked', musclesHost]);
  sections.push(['mistakes', 'Common mistakes', prof
    ? h('div', null, prof.mistakes.map(function (m) { return h('div', { class: 'x3d-card mist' }, h('b', null, m.what), kv('Why it matters', m.why), h('div', { class: 'x3d-kv fix' }, h('b', null, 'How to fix it'), h('span', null, m.fix))); }))
    : (ex.mist && ex.mist.length ? h('div', null, ex.mist.map(function (t) { return h('div', { class: 'x3d-card mist' }, h('b', null, t)); })) : h('p', { class: 'x3d-fine' }, 'A mistakes guide has not been written for this exercise yet.'))]);
  const safety = h('div');
  if (prof) safety.appendChild(ul(prof.safety)); else if (ex.stress && ex.stress.length) safety.appendChild(h('p', null, 'Joints under load: ' + ex.stress.join(', ') + '.'));
  safety.appendChild(h('p', { class: 'x3d-fine' }, 'General information, not medical advice. Stop if something hurts sharply, and speak to a doctor or physiotherapist about pain or an injury.'));
  sections.push(['safety', 'Safety', safety]);
  const vars = h('div');
  const easy = prof ? prof.variations.easier : (ex.easy && F.EX[ex.easy] ? [F.EX[ex.easy].name] : []), hard = prof ? prof.variations.harder : (ex.hard && F.EX[ex.hard] ? [F.EX[ex.hard].name] : []);
  if (easy.length) { vars.appendChild(h('h4', null, 'Easier')); vars.appendChild(ul(easy)); }
  if (hard.length) { vars.appendChild(h('h4', null, 'Harder')); vars.appendChild(ul(hard)); }
  const altIds = prof ? prof.alternatives : [ex.easy, ex.hard].filter(function (i) { return i && F.EX[i]; });
  const alts = altIds.map(exLink).filter(Boolean);
  if (alts.length) { vars.appendChild(h('h4', null, 'Open in STRIVON')); vars.appendChild(h('div', { class: 'x3d-links' }, alts)); }
  if (!vars.childNodes.length) vars.appendChild(h('p', { class: 'x3d-fine' }, 'No variations have been written for this exercise yet.'));
  sections.push(['variations', 'Variations', vars]);
  const q = h('div'), r = X.review(exId);
  q.appendChild(h('p', { class: 'x3d-fine' }, 'What has and has not been checked. Nothing is marked fully verified until a qualified person has reviewed it.'));
  q.appendChild(h('div', { class: 'x3d-kvs' }, Object.keys(r).map(function (k) { return kv(k, r[k]); })));
  q.appendChild(ul(X.SOURCES));
  sections.push(['quality', 'Quality check', q]);

  const nav = h('nav', { class: 'x3d-nav', 'aria-label': 'Jump to a section' }, sections.map(function (s) { return h('button', { type: 'button', class: 'x3d-chipbtn', onclick: function () { jump(s[0]); } }, s[1]); }));
  function jump(id) { const el = root.querySelector('#x3d-s-' + id); if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  const panel = h('div', { class: 'x3d-panel' }, nav, h('div', { class: 'x3d-secs' }, sections.map(function (s) { return sec(s[0], s[1], s[2]); })));

  const left = h('div', { class: 'x3d-left' }, stageBox, phase.el, controls);
  const body = h('div', { class: 'x3d-body' }, left, panel);
  root = h('div', { class: 'x3d', role: 'dialog', 'aria-modal': 'true', 'aria-label': ex.name + ' exercise guide', 'data-ex': exId }, head, body);

  /* ---------- wiring ---------- */
  function sync() {
    if (!stage) return; const s = stage.state();
    root.setAttribute('data-playing', String(s.playing)); root.setAttribute('data-slow', String(s.slow)); root.setAttribute('data-speed', String(s.speed)); root.setAttribute('data-loop', String(s.loop));
    root.setAttribute('data-view', s.view); root.setAttribute('data-mode', s.mode || ''); root.setAttribute('data-u', s.u.toFixed(3)); root.setAttribute('data-selected', s.selected || '');
    camBar.querySelectorAll('button').forEach(function (b) { const on = b.getAttribute('data-view') === s.view; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); });
    modeBar.querySelectorAll('button').forEach(function (b) { const on = b.getAttribute('data-mode') === s.mode; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); });
  }
  function setPlayUI(p) {
    playing = p;
    playBtn.querySelector('.lb').textContent = p ? 'Pause' : 'Play'; playBtn.querySelector('.ic').innerHTML = p ? ICON.pause : ICON.play; playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play'); playBtn.classList.toggle('on', p);
    floatPlay.querySelector('.ic').innerHTML = p ? ICON.pause : ICON.play; floatPlay.setAttribute('aria-label', p ? 'Pause' : 'Play'); sync();
  }
  Object.keys(VIEWS).forEach(function (k) { camBar.appendChild(h('button', { type: 'button', class: 'x3d-chipbtn', 'data-view': k, 'aria-pressed': 'false', onclick: function () { if (stage) stage.setView(k); } }, VIEW_LABEL[k])); });
  [['body', 'Body'], ['anatomy', 'Anatomy']].forEach(function (m) { modeBar.appendChild(h('button', { type: 'button', class: 'x3d-chipbtn', 'data-mode': m[0], 'aria-pressed': 'false', onclick: function () { if (stage) stage.setMode(m[0]); } }, m[1])); });

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') {
      const f = Array.prototype.filter.call(root.querySelectorAll('button, select, input, [tabindex="0"]'), function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }
  function close() {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey, true);
    if (stage) stage.dispose();
    root.remove(); document.documentElement.classList.remove('x3d-open');
    if (F.x3d && F.x3d.current === api) F.x3d.current = null;
    if (opener && opener.focus) { try { opener.focus(); } catch (e) { /* ignore */ } }
  }
  const api = {
    close: close, root: root, exId: exId,
    state: function () { return stage ? stage.state() : { glOK: false }; },
    setU: function (v) { if (stage) stage.setU(v); sync(); },
    camera: function () { return stage ? stage.camera() : null; },
    select: function (id) { if (stage) stage.select(id); }
  };
  F.x3d = F.x3d || {}; F.x3d.current = api;
  document.body.appendChild(root); document.documentElement.classList.add('x3d-open');
  document.addEventListener('keydown', onKey, true);
  renderMuscles();

  stage = createStage(stageHost, exId, {
    mode: 'body',
    onFail: function (t) { notice.hidden = false; notice.textContent = t; loading.hidden = true; },
    onRestore: function () { notice.hidden = true; },
    onReady: function () { loading.hidden = true; root.setAttribute('data-rendered', '1'); },
    onPhase: function (s, r) { phase.set(s, r); root.setAttribute('data-phase', s.phase.kind); scrub.value = String(Math.round((stage ? stage.state().u : 0) * 1000)); sync(); },
    onTick: function (s, r) { phase.rep(r); if (!stage) return; const u = stage.state().u; scrub.value = String(Math.round(u * 1000)); root.setAttribute('data-u', u.toFixed(3)); },
    onPlay: setPlayUI, onChange: sync,
    onSelect: function (id) { selected = id; renderMuscles(); renderPick(); }
  });
  root.setAttribute('data-anim', stage.anim ? stage.anim.id : 'none');
  if (stage.anim) {
    status.textContent = stage.anim.patternBased ? 'Pattern-based animation' : 'Animation ready'; status.className = 'x3d-status ok';
    stage.anim.timeline.forEach(function (ph, i) { if (!i) return; const t = h('i', null); t.style.setProperty('left', (phaseStart(stage.anim, i) * 100) + '%'); ticks.appendChild(t); });
    if (stage.glOK && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) stage.play(); else setPlayUI(false);
  } else {
    status.textContent = 'Coming soon'; controls.hidden = true; phase.el.hidden = true; floatPlay.hidden = true;
    notice.hidden = false; notice.className = 'x3d-notice low'; notice.textContent = 'Coming soon: the animation for this exercise is in the making. The model shows where the muscles are. Use Watch demo video to see how it is done.';
  }
  if (!stage.glOK) loading.hidden = true;
  sync();
  root.tabIndex = -1; window.setTimeout(function () { try { root.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 0);
  return api;
}

/* Inline player: sits right inside the workout screen so nobody has to open anything to see the movement. */
export function mountInline(host, exId, opener) {
  const ex = F.EX[exId]; if (!ex) return null;
  host.textContent = '';
  let stage = null;
  const stageHost = h('div', { class: 'x3d-canvas' });
  const loading = h('div', { class: 'x3d-loading', role: 'status' }, h('span', { class: 'spin', 'aria-hidden': 'true' }), h('span', null, 'Preparing 3D view'));
  const notice = h('div', { class: 'x3d-notice', hidden: true, role: 'status' });
  const camBar = h('div', { class: 'x3d-cams row', role: 'group', 'aria-label': 'Camera angle' });
  const modeBar = h('div', { class: 'x3d-modes', role: 'group', 'aria-label': 'Display mode' });
  const stageBox = h('div', { class: 'x3d-stage inline' }, stageHost, loading, notice, camBar, modeBar);
  const phase = phaseBox();
  const playBtn = btn('play', 'Pause', ICON.pause, function () { if (stage) stage.toggle(); }, { 'aria-label': 'Pause' });
  const full = btn('', 'Full guide', ICON.expand, function (ev) { F.open3D(exId, ev.currentTarget); }, { 'aria-label': 'Open the full guide for ' + ex.name });
  const bar = h('div', { class: 'x3d-btnrow' }, playBtn, full);
  const wrap = h('div', { class: 'x3d x3d-inline', 'data-ex': exId }, stageBox, phase.el, bar);
  host.appendChild(wrap);
  Object.keys(VIEWS).forEach(function (k) { camBar.appendChild(h('button', { type: 'button', class: 'x3d-chipbtn', 'data-view': k, 'aria-pressed': 'false', onclick: function () { if (stage) stage.setView(k); } }, VIEW_LABEL[k])); });
  [['body', 'Body'], ['anatomy', 'Anatomy']].forEach(function (m) { modeBar.appendChild(h('button', { type: 'button', class: 'x3d-chipbtn', 'data-mode': m[0], 'aria-pressed': 'false', onclick: function () { if (stage) stage.setMode(m[0]); } }, m[1])); });
  function sync() { if (!stage) return; const s = stage.state(); camBar.querySelectorAll('button').forEach(function (b) { const on = b.getAttribute('data-view') === s.view; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); modeBar.querySelectorAll('button').forEach(function (b) { const on = b.getAttribute('data-mode') === s.mode; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }); wrap.setAttribute('data-playing', String(s.playing)); }
  stage = createStage(stageHost, exId, {
    mode: 'body',
    onFail: function (t) { notice.hidden = false; notice.textContent = t; loading.hidden = true; },
    onReady: function () { loading.hidden = true; wrap.setAttribute('data-rendered', '1'); },
    onPhase: function (s, r) { phase.set(s, r); wrap.setAttribute('data-phase', s.phase.kind); },
    onTick: function (s, r) { phase.rep(r); },
    onPlay: function (p) { playBtn.querySelector('.lb').textContent = p ? 'Pause' : 'Play'; playBtn.querySelector('.ic').innerHTML = p ? ICON.pause : ICON.play; playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play'); sync(); },
    onChange: sync
  });
  wrap.setAttribute('data-anim', stage.anim ? stage.anim.id : 'none');
  if (stage.anim) { if (stage.glOK && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) stage.play(); }
  else { phase.el.hidden = true; playBtn.hidden = true; notice.hidden = false; notice.className = 'x3d-notice low'; notice.textContent = 'Coming soon: the animation for this exercise is in the making. Use Watch demo video below to see how it is done.'; }
  if (!stage.glOK) loading.hidden = true;
  sync();
  return { dispose: function () { if (stage) stage.dispose(); wrap.remove(); }, stage: stage };
}
