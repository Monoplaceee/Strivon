// Anatomy Lab (Open Anatomy 3D male model): data integrity, licence records and the scoped CSP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import vm from 'node:vm';

const app = new URL('../public/app/', import.meta.url);
const read = (p) => readFileSync(new URL(p, app), 'utf8');
function forge() { const ctx = { window: {}, console }; ctx.window = ctx; vm.createContext(ctx); for (const f of ['data.js', 'x3d-data.js']) vm.runInContext(read('js/' + f), ctx); return ctx.FORGE; }

test('the model file is a real GLB and the catalog lists every muscle group we map', async () => {
  const buf = readFileSync(new URL('models/anatomy/anatomy-male.glb', app));
  assert.equal(buf.subarray(0, 4).toString('latin1'), 'glTF');
  assert.ok(statSync(new URL('models/anatomy/anatomy-male.glb', app)).size > 5e6);
  const cat = JSON.parse(read('models/anatomy/catalog.json')), keys = new Set(cat.map((s) => s.key));
  const { GROUPS } = await import(new URL('js/anatomy-lab/mapping.js', app));
  for (const g of Object.keys(GROUPS)) assert.ok(keys.has(g) || (keys.has(g + '_l') && keys.has(g + '_r')), 'catalog has ' + g);
});

test('every FORGE muscle id is either on the model or listed as missing', async () => {
  const F = forge(), { groupOf, NOT_IN_MODEL } = await import(new URL('js/anatomy-lab/mapping.js', app));
  for (const id of Object.keys(F.X3D.MUSCLES)) assert.ok(groupOf(id) || NOT_IN_MODEL.includes(id), id + ' is mapped or declared missing');
});

test('roles use the strongest role and never invent muscles', async () => {
  const { rolesFor, missing } = await import(new URL('js/anatomy-lab/mapping.js', app));
  const r = rolesFor({ primary: ['triceps_brachii'], secondary: ['biceps_brachii', 'anterior_deltoid'], stabilizers: ['rectus_abdominis'] });
  assert.equal(r.upper_arm_muscles, 'primary'); assert.equal(r.deltoid, 'secondary'); assert.equal(r.abdominal_muscles, 'stabilizer');
  assert.deepEqual(missing({ primary: ['latissimus_dorsi'] }), ['latissimus_dorsi']);
});

test('licence records and the required credit are present', () => {
  const doc = readFileSync(new URL('../docs/ASSET-LICENCES.md', import.meta.url), 'utf8');
  assert.match(doc, /CC BY 4\.0/); assert.match(doc, /BodyParts3D/); assert.match(doc, /sha-256/i);
  assert.ok(existsSync(new URL('models/anatomy/LICENSE-MODELS.md', app)));
  const lab = read('js/anatomy-lab/lab.js'); assert.match(lab, /BodyParts3D/); assert.match(lab, /CC BY 4\.0/);
});

test('only the lab page may use wasm, the rest of the app keeps the strict policy', () => {
  const v = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')), csp = (h) => h.headers.find((x) => x.key === 'Content-Security-Policy');
  const lab = v.headers.find((h) => h.source === '/app/anatomy-lab.html'), main = v.headers[0];
  assert.match(csp(lab).value, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.doesNotMatch(csp(main).value, /wasm-unsafe-eval/); assert.match(main.source, /anatomy-lab/);
  assert.doesNotMatch(csp(lab).value, /unsafe-inline|'unsafe-eval'/);
});

/* ---- rig + push-up ---- */
const catalogJson = () => { const o = {}; JSON.parse(read('models/anatomy/catalog.json')).forEach((s) => { o[s.key] = s; }); return o; };

test('rig: bone list is a valid tree and every joint it uses exists in the catalog', async () => {
  const { BONES, restJoints } = await import(new URL('js/anatomy-lab/rig.js', app)), J = restJoints(catalogJson()), names = new Set();
  for (const [n, parent, head, tail] of BONES) { assert.ok(!names.has(n), 'unique ' + n); assert.ok(parent === null || names.has(parent), n + ' parent comes first'); names.add(n); assert.ok(J[head] && J[tail], n + ' joints'); }
  assert.equal(BONES.length, 50); /* 18 body bones + per hand: the knuckle bone, 4 fingers x 3 joints and a 3-joint thumb */
});

test('rig: hip-side skin cannot be claimed by the hands or forearms hanging beside it (regression: hands dragged the hips)', async () => {
  const { BONES, restJoints, weigh } = await import(new URL('js/anatomy-lab/rig.js', app)), J = restJoints(catalogJson());
  const rig = { names: BONES.map((b) => b[0]), seg: BONES.map(([, , h, t]) => [...J[h], ...J[t]]) };
  const pts = [0.165, 0.8, 0.0, 0.168, 0.88, -0.02, -0.165, 0.83, 0.02, 0.16, 0.95, 0.0]; // the measured hip edge of the skin is x <= 0.17
  const w = weigh(rig, Float32Array.from(pts));
  for (let v = 0; v < pts.length / 3; v++) for (let k = 0; k < 4; k++) if (w.weight[v * 4 + k] > 0) assert.ok(!/^(hand|forearm|upperarm)_/.test(rig.names[w.index[v * 4 + k]]), 'vertex ' + v + ' not on an arm bone');
  const hand = weigh(rig, Float32Array.from([0.27, 0.78, 0.04])); assert.ok(/^(hand|fing)_/.test(rig.names[hand.index[0]]) && /_l$/.test(rig.names[hand.index[0]]), 'a vertex in the hand still belongs to the hand');
});

test('push-up timeline: phases add up and the camera is exercise specific', async () => {
  const { PUSHUP, PUSHUP_PHASES } = await import(new URL('js/anatomy-lab/pushup.js', app));
  assert.ok(Math.abs(PUSHUP.cycle - PUSHUP_PHASES.reduce((a, p) => a + p.dur, 0)) < 1e-9);
  assert.deepEqual(PUSHUP_PHASES.map((p) => p.id), ['plank', 'down', 'bottom', 'up', 'lock']);
  assert.ok(PUSHUP.camera.target.length === 3 && PUSHUP.intro > 0);
});

test('player: speeds include 0.5, 1 and 1.5 and the lab loads the player lazily', () => {
  const p = read('js/anatomy-lab/player.js'); for (const s of ['0.5', '1', '1.5']) assert.ok(new RegExp('SPEEDS = \\[[^\\]]*\\b' + s.replace('.', '\\.') + '\\b').test(p), s);
  assert.ok(/import\('\.\/player\.js(\?v=\d+)?'\)/.test(read('js/anatomy-lab/lab.js')), 'dynamic import keeps the 3D rig out of the first load');
});

test('animated exercise list: 550 unique ids, each with a name', async () => {
  const fs = await import('node:fs'), list = JSON.parse(fs.readFileSync(new URL('public/app/models/anatomy/animated.json', new URL('../', import.meta.url)), 'utf8'));
  assert.equal(list.length, 550); assert.equal(new Set(list.map((x) => x.id)).size, 550); assert.ok(list.every((x) => x.name && /^[a-z0-9_]+$/.test(x.id)));
});
