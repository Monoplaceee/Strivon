// A session counts for the plan day it was trained from, not the weekday it happened on.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

let state;
const ctx = { console, Math, Date, Object, Array, JSON, String, Number, isFinite, parseInt, Error };
ctx.window = ctx; vm.createContext(ctx);
ctx.FORGE = { store: { get: () => state } };
// store.js needs a browser, so pull out just the helper under test
const src = fs.readFileSync(new URL('../public/app/js/store.js', import.meta.url), 'utf8');
const m = src.match(/F\.sessionPlanDay = function[\s\S]*?\n  \};/);
assert.ok(m, 'F.sessionPlanDay exists');
vm.runInContext("var F = FORGE;" + m[0], ctx);
const F = ctx.FORGE;
const tue = new Date('2026-12-08T10:00:00').getTime(); // a Tuesday

test('Monday plan trained on Tuesday counts for Monday', () => {
  state = { program: { workouts: [{ id: 'w1', dayIdx: 0 }, { id: 'w2', dayIdx: 1 }] } };
  assert.equal(F.sessionPlanDay({ workoutId: 'w1', startedAt: tue, endedAt: tue + 3600e3 }), 0);
  assert.equal(F.sessionPlanDay({ workoutId: 'w2', startedAt: tue, endedAt: tue + 3600e3 }), 1);
});
test('quick or unknown workouts fall back to the weekday they were done', () => {
  state = { program: { workouts: [{ id: 'w1', dayIdx: 0 }] } };
  assert.equal(F.sessionPlanDay({ workoutId: 'q', startedAt: tue, endedAt: tue + 1 }), 1);
  state = {};
  assert.equal(F.sessionPlanDay({ startedAt: tue, endedAt: tue + 1 }), 1);
});
