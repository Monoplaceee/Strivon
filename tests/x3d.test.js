// 3D exercise system: knowledge data and animation kinematics (no browser needed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../public/app/js/', import.meta.url);
function loadForge() {
  const ctx = { window: {}, console };
  ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['data.js', 'x3d-data.js']) { try { vm.runInContext(readFileSync(new URL(f, root), 'utf8'), ctx, { filename: f }); } catch (e) { if (f !== 'data.js') throw e; } }
  return ctx.FORGE;
}
const F = loadForge();
const { ANIMS, DIM, sample, duration } = await import(new URL('x3d/anims.js', root));
const { createFigure, MUSCLE_IDS } = await import(new URL('x3d/figure.js', root));

const BENCH = ['db_curl', 'pushup', 'bodyweight_squat', 'db_shoulder_press', 'lat_pulldown'];

test('five benchmark exercises have profile, animation and unique animation ids', () => {
  const ids = new Set();
  for (const id of BENCH) {
    assert.ok(F.EX[id], id + ' in library'); assert.ok(F.X3D.PROFILES[id], id + ' profile'); assert.ok(ANIMS[id], id + ' animation');
    assert.equal(ANIMS[id].exId, id); assert.equal(F.X3D.PROFILES[id].anim, ANIMS[id].id);
    assert.ok(!ids.has(ANIMS[id].id)); ids.add(ANIMS[id].id);
  }
});
test('every muscle id used anywhere exists in the muscle library and has a mesh', () => {
  for (const id of BENCH) {
    const m = F.X3D.muscleMap(id);
    for (const k of ['primary', 'secondary', 'stabilizers']) for (const x of m[k]) { assert.ok(F.X3D.MUSCLES[x], x); assert.ok(MUSCLE_IDS.includes(x), x + ' has a mesh'); }
    assert.ok(m.primary.length > 0);
  }
  for (const id of Object.keys(F.X3D.MUSCLES)) assert.ok(MUSCLE_IDS.includes(id), id + ' needs a mesh');
  for (const id of MUSCLE_IDS) assert.ok(F.X3D.MUSCLES[id], id + ' needs a library entry');
});
test('profiles are complete: 3+ mistakes with why and fix, breathing, safety, variations, alternatives that exist', () => {
  for (const id of BENCH) {
    const p = F.X3D.PROFILES[id];
    assert.ok(p.mistakes.length >= 3);
    for (const m of p.mistakes) assert.ok(m.what && m.why && m.fix);
    for (const k of ['breathing', 'tempo', 'rom', 'path', 'ending']) assert.ok(p[k], id + ' ' + k);
    assert.ok(p.setup.length && p.steps.length && p.safety.length && p.cues.length);
    assert.ok(p.variations.easier.length && p.variations.harder.length);
    for (const a of p.alternatives) assert.ok(F.EX[a], a);
  }
});
test('no exercise is marked fully verified, and exercises without animation say so', () => {
  for (const id of BENCH) assert.match(F.X3D.review(id).Overall, /Not yet fully verified/);
  const r = F.X3D.review('sprawl'); assert.match(r.Animation, /Missing/); assert.ok(!F.X3D.hasAnimation('sprawl'));
  const q = F.X3D.review('goblet_squat'); assert.match(q.Animation, /Pattern-based/); assert.match(q.Overall, /Not verified/);
});
test('muscle map exists for every library exercise (derived ones are flagged as estimates)', () => {
  let none = 0;
  for (const e of F.EXERCISES) { const m = F.X3D.muscleMap(e.id); if (!BENCH.includes(e.id)) assert.equal(m.derived, true); if (!m.primary.length) none++; for (const x of m.primary.concat(m.secondary)) assert.ok(F.X3D.MUSCLES[x], e.id + ' ' + x); }
  assert.ok(none < F.EXERCISES.length * 0.12, none + ' exercises without a mapped primary muscle');
});
test('animation kinematics: finite, bones keep their length, feet and hands stay above the floor, no reach clamping', () => {
  const nominal = { uarm: DIM.uarm, farm: DIM.farm, thigh: DIM.thigh, shin: DIM.shin };
  for (const id of BENCH) {
    const a = ANIMS[id];
    for (let i = 0; i <= 200; i++) {
      const p = a.pose(i / 200);
      assert.equal(p.clamped, false, id + ' reach clamped at ' + i);
      for (const [n, s] of Object.entries(p.segs)) {
        for (const v of [s.a, s.b, s.front]) assert.ok(Number.isFinite(v.x + v.y + v.z), id + ' ' + n);
        const base = n.replace(/[LR]$/, '');
        if (nominal[base]) assert.ok(Math.abs(s.a.distanceTo(s.b) / nominal[base] - 1) < 0.03, id + ' ' + n + ' length');
        if (/foot|hand/.test(base)) assert.ok(Math.min(s.a.y, s.b.y) > -0.005, id + ' ' + n + ' below floor');
        if (/^(foot|shin|thigh)/.test(base)) assert.ok(Math.min(s.a.y, s.b.y) > -0.005, id + ' ' + n + ' below floor');
      }
    }
  }
});
test('contacts stay planted: push-up hands and toes, squat feet, pulldown feet and hand-bar distance', () => {
  const pts = (id, f) => Array.from({ length: 41 }, (_, i) => f(ANIMS[id].pose(i / 40)));
  const spread = (arr) => Math.max(...arr.map(v => v.distanceTo(arr[0])));
  assert.ok(spread(pts('pushup', p => p.joints.wristL)) < 0.02, 'push-up hand moves');
  assert.ok(spread(pts('pushup', p => p.segs.footL.b)) < 0.02, 'push-up toe moves');
  assert.ok(spread(pts('bodyweight_squat', p => p.joints.ankleL)) < 0.02, 'squat foot moves');
  assert.ok(spread(pts('lat_pulldown', p => p.joints.ankleL)) < 0.02, 'pulldown foot moves');
  const bar = pts('lat_pulldown', p => p.joints.wristL.clone().sub(p.joints.wristR));
  assert.ok(Math.max(...bar.map(v => Math.abs(v.length() - 0.6))) < 0.04, 'grip width must stay constant');
});
test('joint angles stay in a human range', () => {
  const ang = (a, b, c) => { const u = a.clone().sub(b).normalize(), v = c.clone().sub(b).normalize(); return Math.acos(Math.min(1, Math.max(-1, u.dot(v)))) * 180 / Math.PI; };
  for (const id of BENCH) for (let i = 0; i <= 100; i++) {
    const p = ANIMS[id].pose(i / 100), j = p.joints;
    for (const s of ['L', 'R']) {
      const elbow = ang(j['shoulder' + s], j['elbow' + s], j['wrist' + s]), knee = ang(j['hip' + s], j['knee' + s], j['ankle' + s]);
      assert.ok(elbow > 25 && elbow <= 180.01, id + ' elbow ' + elbow.toFixed(0));
      assert.ok(knee > 40 && knee <= 180.01, id + ' knee ' + knee.toFixed(0));
    }
  }
});
test('curl: upper arm barely moves while the elbow flexes a lot; squat reaches thigh-parallel', () => {
  const a = ANIMS.db_curl, p0 = a.pose(0), p1 = a.pose(1);
  const dir = (p) => p.joints.elbowL.clone().sub(p.joints.shoulderL).normalize();
  assert.ok(Math.acos(dir(p0).dot(dir(p1))) * 180 / Math.PI < 15, 'upper arm swings');
  const ang = (p) => { const u = p.joints.shoulderL.clone().sub(p.joints.elbowL).normalize(), v = p.joints.wristL.clone().sub(p.joints.elbowL).normalize(); return Math.acos(u.dot(v)) * 180 / Math.PI; };
  assert.ok(ang(p0) > 160 && ang(p1) < 60, 'elbow range ' + ang(p0) + ' to ' + ang(p1));
  const sq = ANIMS.bodyweight_squat.pose(1), th = sq.joints.kneeL.clone().sub(sq.joints.hipL);
  assert.ok(Math.abs(th.y) < 0.12, 'thigh should be near horizontal, dy=' + th.y);
});
test('timelines: five phases, start/end poses match, phases in the expected order', () => {
  for (const id of BENCH) {
    const a = ANIMS[id], kinds = a.timeline.map(t => t.kind);
    assert.deepEqual(kinds.filter(k => k === 'start' || k === 'transition' || k === 'end'), ['start', 'transition', 'end']);
    assert.ok(kinds.includes('concentric') && kinds.includes('eccentric'));
    assert.ok(duration(a) > 3);
    const s0 = sample(a, 0), s1 = sample(a, 0.99999); assert.equal(s0.p, 0); assert.equal(s1.p, 0);
  }
});
test('figure builds with every muscle mesh, poses without error and disposes', () => {
  const f = createFigure();
  assert.ok(f.muscleMeshes.length >= MUSCLE_IDS.length);
  for (const id of BENCH) f.setPose(ANIMS[id].pose(0.5));
  f.setStates({ biceps_brachii: 'primary' }); f.setMode('anatomy'); f.setSelected('biceps_brachii'); f.dispose();
});

const { getAnim } = await import(new URL('x3d/families.js', root));
test('families: the data-side mapped list matches families.js exactly', () => {
  const real = F.EXERCISES.filter((e) => getAnim(e.id, e)).map((e) => e.id).sort();
  assert.deepEqual(F.X3D.mappedIds().sort(), real);
  assert.ok(real.length >= 400);
  for (const id of F.X3D.mappedIds()) assert.ok(F.EX[id], id);
});
test('families: every mapped exercise has sane kinematics, unique ids and a full timeline', () => {
  const nominal = { uarm: DIM.uarm, farm: DIM.farm, thigh: DIM.thigh, shin: DIM.shin }, ids = new Set();
  for (const e of F.EXERCISES) {
    const a = getAnim(e.id, e); if (!a || ANIMS[e.id]) continue;
    assert.ok(!ids.has(a.id), a.id); ids.add(a.id); assert.equal(a.patternBased, true);
    assert.ok(a.timeline.length >= 3, e.id);
    for (let i = 0; i <= 24; i++) {
      const p = a.pose(i / 24); assert.ok(!p.clamped, e.id + ' clamped at ' + i);
      for (const [nm, sg] of Object.entries(p.segs)) {
        assert.ok([sg.a, sg.b, sg.front].every((v) => Number.isFinite(v.x + v.y + v.z)), e.id + ' ' + nm);
        const base = nm.replace(/[LR]$/, ''); if (nominal[base]) assert.ok(Math.abs(sg.a.distanceTo(sg.b) / nominal[base] - 1) < 0.03, e.id + ' length ' + nm);
        if (/foot|shin|thigh|hand/.test(base)) assert.ok(Math.min(sg.a.y, sg.b.y) > -0.01, e.id + ' below floor ' + nm);
      }
    }
  }
});
test('families: unmapped exercises get no animation, never another exercise\'s', () => {
  assert.equal(getAnim('sprawl', F.EX.sprawl), null);
  assert.equal(getAnim('definitely_not_real', null), null);
});
