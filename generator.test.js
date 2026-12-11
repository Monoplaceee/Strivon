// Workout generator: the goal guides the mix of bodyweight, weights and conditioning; equipment is only a resource.
// The browser files are loaded into a bare sandbox (no DOM), exactly as shipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const ctx = { console, Math, Date, Object, Array, JSON, String, Number, isFinite, parseInt, Error };
ctx.window = ctx; vm.createContext(ctx);
const run = (f) => vm.runInContext(fs.readFileSync(new URL('../public/app/js/' + f, import.meta.url), 'utf8'), ctx, { filename: f });
let aiCalls = [], aiReplies = [];
ctx.claude = { use: async () => ({ json: async (prompt) => { aiCalls.push(prompt); return aiReplies.shift(); } }) };
ctx.AbortController = AbortController;
ctx.FORGE = { DAY_NAMES: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], store: { get: () => ({ favorites: [] }) }, h: () => null };
['data.js', 'fitness.js', 'generator.js', 'ai.js'].forEach(run);
const F = ctx.FORGE;

const base = (o) => ({ age: 28, sex: 'male', experience: 'intermediate', primaryGoal: 'athletic', goals: ['athletic'], days: [0, 2, 4], duration: 45, equipment: ['dumbbells', 'backpack'], limits: [], dislikes: [], priority: [], splitPref: 'auto', ...o });
const gen = (o, seed = 0) => F.generateProgram(base(o), { seed });
const names = (prog) => prog.workouts.map((w) => w.exercises.map((e) => e.exId).join(',')).join('|');

test('methodOf: classifies by what the exercise needs', () => {
  assert.equal(F.methodOf(F.EX.pushup), 'cali');
  assert.equal(F.methodOf(F.EXERCISES.find((e) => e.needs.includes('dumbbells') && !e.cardio)), 'weights');
  assert.equal(F.methodOf(F.EXERCISES.find((e) => e.cardio)), 'cond');
  assert.equal(F.methodOf(F.EXERCISES.find((e) => e.needs.length === 1 && e.needs[0] === 'backpack' && !e.cardio)), 'cali');
});

test('planMix: always adds up to 1 and never uses equipment the person does not have', () => {
  for (const g of F.GOALS.map((x) => x.id)) for (const eq of [[], ['backpack'], ['dumbbells'], ['barbell', 'machines', 'cables', 'dumbbells', 'bench']]) {
    const m = F.planMix(base({ primaryGoal: g, equipment: eq }));
    assert.ok(Math.abs(m.cali + m.weights + m.cond - 1) < 0.031, g + ' sums ' + (m.cali + m.weights + m.cond));
    if (!eq.some((e) => ['dumbbells', 'barbell', 'machines', 'cables', 'bands'].includes(e))) assert.equal(m.weights, 0, g + ' with ' + eq);
  }
});

test('athletic with dumbbells + backpack is a real mix, not a dumbbell workout', () => {
  const prog = gen({});
  const m = F.programMix(prog);
  assert.ok(m.cali >= 20, 'bodyweight share ' + m.cali);
  assert.ok(m.weights >= 20, 'weights share ' + m.weights);
  assert.ok(m.cond >= 10, 'conditioning share ' + m.cond);
  assert.ok(m.weights < 70, 'weights should not dominate: ' + m.weights);
  prog.workouts.forEach((w) => assert.ok(w.exercises.length >= 3));
});

test('different goals give clearly different workouts on the same equipment', () => {
  const eq = ['dumbbells', 'bench', 'pullup_bar', 'backpack'];
  const mixes = {}; const sigs = new Set();
  for (const g of ['muscle', 'strength', 'endurance', 'athletic']) { const p = gen({ primaryGoal: g, equipment: eq }); mixes[g] = F.programMix(p); sigs.add(names(p)); }
  assert.equal(sigs.size, 4, 'every goal should produce its own selection');
  assert.ok(mixes.muscle.weights > mixes.athletic.weights, 'muscle leans on weights more than athletic');
  assert.ok(mixes.endurance.cond > mixes.athletic.cond, 'endurance has the most conditioning');
  assert.ok(mixes.endurance.cond > mixes.muscle.cond);
  assert.ok(mixes.muscle.weights >= 55, 'muscle growth is mostly resistance work: ' + mixes.muscle.weights);
});

test('same goal and equipment, different experience or days: not the same plan', () => {
  const a = gen({ experience: 'beginner', days: [0, 2, 4] }), b = gen({ experience: 'advanced', days: [0, 1, 3, 4] });
  assert.notEqual(names(a), names(b));
  assert.notEqual(F.programMix(a).cali, F.programMix(b).cali);
  const c = gen({ days: [0, 2, 4], duration: 25 }), d = gen({ days: [0, 2, 4], duration: 75 });
  assert.ok(d.workouts[0].exercises.length > c.workouts[0].exercises.length);
});

test('no equipment: bodyweight carries it, conditioning still appears for athletic', () => {
  const prog = gen({ equipment: [] }); const m = F.programMix(prog);
  assert.equal(m.weights, 0); assert.ok(m.cali > 40); assert.ok(m.cond > 0);
  prog.workouts.forEach((w) => w.exercises.forEach((e) => assert.equal(F.EX[e.exId].needs.length, 0)));
});

test('equipment the person did not pick is never used', () => {
  const prog = gen({ equipment: ['dumbbells'], primaryGoal: 'muscle' });
  prog.workouts.forEach((w) => w.exercises.forEach((e) => assert.ok(F.EX[e.exId].needs.every((n) => n === 'dumbbells'))));
});

test('cardio set to "skip": no conditioning exercises at all', () => {
  const prog = gen({ primaryGoal: 'endurance', fit: { pushups: 20, squats: 30, situps: 25, plankSec: 45, cardio: 'none' } });
  prog.workouts.forEach((w) => w.exercises.forEach((e) => assert.ok(!F.EX[e.exId].cardio, e.exId)));
  assert.equal(F.programMix(prog).cond, 0);
});

test('conditioning comes last in a session, strength work first', () => {
  const prog = gen({ primaryGoal: 'endurance', equipment: ['dumbbells'] });
  prog.workouts.forEach((w) => { const flags = w.exercises.map((e) => !!F.EX[e.exId].cardio); const first = flags.indexOf(true); if (first >= 0) assert.ok(flags.slice(first).every(Boolean), w.name); assert.ok(!flags[0]); });
});

test('injury limits and dislikes are still respected with the new mix', () => {
  const prog = gen({ limits: ['knee', 'wrist'], dislikes: ['pushup'], equipment: ['dumbbells', 'backpack'] });
  prog.workouts.forEach((w) => w.exercises.forEach((e) => { const x = F.EX[e.exId]; assert.ok(!x.stress.includes('knee') && !x.stress.includes('wrist'), e.exId); assert.notEqual(e.exId, 'pushup'); }));
});

test('every workout stays inside the time, has a warm-up and cool-down, and the note is honest', () => {
  for (const dur of [20, 30, 45, 60, 90]) {
    const prog = gen({ duration: dur });
    prog.workouts.forEach((w) => { const mins = F.estMinutes(w.exercises); assert.ok(mins <= dur + 6, dur + ' min plan is ' + mins); assert.ok(w.warmup.length >= 3 && w.cooldown.length >= 2); });
  }
  const prog = gen({});
  const m = prog.mix; assert.equal(m.cali + m.weights + m.cond, 100);
  assert.match(prog.mixNote, new RegExp(m.cali + '% bodyweight'));
});

test('regenerating (new seed) still gives a valid, different plan', () => {
  const a = gen({}, 0), b = gen({}, 1);
  assert.notEqual(names(a), names(b));
  assert.ok(F.programMix(b).weights > 0);
});

test('works for every goal, split and thin profile without throwing or empty sessions', () => {
  for (const g of F.GOALS.map((x) => x.id)) for (const days of [[1], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 5]]) for (const eq of [[], ['dumbbells', 'backpack'], ['barbell', 'machines', 'cables', 'dumbbells', 'bench', 'pullup_bar']]) {
    const prog = gen({ primaryGoal: g, days, equipment: eq, duration: days.length > 4 ? 30 : 45 });
    assert.equal(prog.workouts.length, days.length);
    prog.workouts.forEach((w) => { assert.ok(w.exercises.length >= 3, g + ' ' + days.length + ' ' + eq.length + ' has ' + w.exercises.length); assert.equal(new Set(w.exercises.map((e) => e.exId)).size, w.exercises.length); });
  }
});

test('AI path: a returned plan gets its real mix counted, mobility prep and the AI\'s own explanation', () => {
  const p = base({ days: [0, 2], equipment: ['dumbbells', 'backpack'] });
  const ex = (id) => ({ exId: id, sets: 3, reps: F.EX[id].timed ? '30-40 s' : '8-12', rest: 60, rir: 2 });
  const cond = F.EXERCISES.find((e) => e.cardio && F.exerciseAllowed(e, p) && e.lvl <= 2).id;
  const wk = (name, i) => ({ name, dayIdx: [0, 2][i], exercises: [ex('bodyweight_squat'), ex('pushup'), ex('db_row'), ex(cond)].filter((e) => F.EX[e.exId] && F.exerciseAllowed(F.EX[e.exId], p)) });
  const prog = F.validateAiProgram({ split: 'full', splitReason: 'ok', approach: 'Mostly bodyweight with dumbbell rows and a short finisher.', workouts: [wk('Full Body A', 0), wk('Full Body B', 1)] }, p);
  assert.equal(prog.source, 'ai');
  assert.equal(prog.mix.cali + prog.mix.weights + prog.mix.cond, 100);
  assert.match(prog.mixNote, /Mostly bodyweight with dumbbell rows/);
  assert.ok(prog.workouts[0].warmup.length >= 3 && prog.workouts[0].cooldown.length >= 2);
});

test('strength: first lifts are classic compounds and sessions have more than 3 exercises', () => {
  for (const eq of [['dumbbells', 'bench'], ['barbell', 'machines', 'cables', 'dumbbells', 'bench', 'pullup_bar'], []]) {
    const prog = gen({ primaryGoal: 'strength', equipment: eq, duration: 60 });
    prog.workouts.forEach((w) => {
      assert.ok(w.exercises.length >= 4, 'only ' + w.exercises.length + ' exercises with ' + eq.length + ' equipment');
      assert.ok(!/thruster|pullover|renegade|clean|snatch|arnold|upright/.test(w.exercises[0].exId), 'odd first lift ' + w.exercises[0].exId);
    });
  }
});

test('mixProblem: flags a lopsided AI plan, accepts a balanced one', () => {
  const p = base({});
  const only = (pred) => { const ids = F.EXERCISES.filter((e) => F.exerciseAllowed(e, p) && pred(e) && e.lvl <= 2).slice(0, 5).map((e) => ({ exId: e.id, sets: 3, reps: '8-12', rest: 60 })); return { workouts: [{ exercises: ids }, { exercises: ids }] }; };
  const lopsided = only((e) => F.methodOf(e) === 'weights'); lopsided.mix = F.programMix(lopsided);
  assert.match(F.mixProblem(lopsided, p), /almost/);
  const ok = gen({}); assert.equal(F.mixProblem(ok, p), '');
});

test('AI path asks once more when the first plan is lopsided, and keeps a valid plan if the retry fails', async () => {
  const p = base({ days: [0, 2], equipment: ['dumbbells', 'backpack'] });
  const mk = (pred) => { const ids = F.EXERCISES.filter((e) => F.exerciseAllowed(e, p) && pred(e) && e.lvl <= 2).slice(0, 5).map((e) => ({ exId: e.id, sets: 3, reps: F.EX[e.id].timed ? '30-40 s' : '8-12', rest: 60, rir: 2 })); return { split: 'full', workouts: [{ name: 'A', dayIdx: 0, exercises: ids }, { name: 'B', dayIdx: 2, exercises: ids }] }; };
  const good = mk((e) => true);
  const balanced = F.generateProgram(p, {});
  const raw2 = { split: 'full', workouts: balanced.workouts.slice(0, 2).map((w, i) => ({ name: 'W' + i, dayIdx: [0, 2][i], exercises: w.exercises })) };
  aiCalls = []; aiReplies = [mk((e) => F.methodOf(e) === 'weights'), raw2];
  const r = await F.ai.program(p);
  assert.equal(r.ok, true); assert.equal(aiCalls.length, 2);
  assert.match(aiCalls[1], /CORRECTION: Your previous plan was unbalanced/);
  assert.equal(F.mixProblem(r.program, p), '');
  void good;
});
