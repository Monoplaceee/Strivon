/* Quick workout: build a one-off session for any muscle focus and length, then train it. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var FOCUS = [['full', 'Full body'], ['upper', 'Upper body'], ['lower', 'Lower body'], ['push', 'Push'], ['pull', 'Pull'], ['legs', 'Legs'], ['core', 'Core'], ['cardio', 'Cardio burn']];
  var TIMES = [15, 20, 30, 45, 60];
  var state = { focus: 'full', minutes: 20, equip: 'mine', seed: 1 };

  function shuffle(a, seed) {
    var r = a.slice(), s = seed || 1;
    for (var i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)); var t = r[i]; r[i] = r[j]; r[j] = t; }
    return r;
  }

  F.buildQuick = function (p, o) {
    var q = {}; for (var k in p) q[k] = p[k];
    q.equipment = o.equip === 'none' ? [] : (p.equipment || []);
    q.duration = o.minutes + 7;                      // the session estimate includes a 5 minute warm-up we skip
    var w = null, name = 'Quick ' + (FOCUS.filter(function (x) { return x[0] === o.focus; })[0] || ['', 'workout'])[1].toLowerCase();
    if (o.focus === 'core' || o.focus === 'cardio') {
      var pool = F.EXERCISES.filter(function (ex) {
        return F.exerciseAllowed(ex, q) && (o.focus === 'core' ? ex.m === 'core' && !ex.cardio : ex.cardio);
      });
      pool = shuffle(pool, o.seed);
      if (pool.length < 3) return null;
      var chosen = [];
      pool.slice(0, 4).forEach(function (ex) { var sc = F.schemeFor(q, ex); chosen.push({ exId: ex.id, sets: sc.sets, reps: sc.reps, rest: sc.rest, rir: sc.rir }); });
      var extra = {};
      if (o.focus === 'cardio') chosen.forEach(function (c) { c.sets = 3; c.rest = 20; });
      F.fitToDuration(chosen, q, q.duration, o.seed, extra);
      w = { exercises: chosen, muscles: F.musclesOf(chosen) };
    } else {
      var split = o.focus === 'full' ? 'full' : (o.focus === 'upper' || o.focus === 'lower') ? 'upper_lower' : 'ppl';
      q.splitPref = split; q.days = split === 'full' ? [0] : split === 'upper_lower' ? [0, 1] : [0, 1, 2];
      var prog = F.generateProgram(q, { seed: o.seed });
      w = prog.workouts.filter(function (x) { return x.type === o.focus; })[0] || prog.workouts[0];
      if (w) {                                         // short sessions: more variety, fewer sets per move
        w = { exercises: w.exercises.map(function (e) { var c = {}; for (var k in e) c[k] = e[k]; c.sets = Math.min(c.sets, 3); return c; }) };
        F.fitToDuration(w.exercises, q, q.duration, o.seed, {});
        w.muscles = F.musclesOf(w.exercises);
      }
    }
    if (!w || w.exercises.length < 3) return null;
    return { id: 'quick-' + Date.now(), name: name.charAt(0).toUpperCase() + name.slice(1), type: o.focus, exercises: w.exercises, muscles: w.muscles, quick: true };
  };

  function chips(list, cur, on) {
    return h('div', { class: 'chips row-chips' }, list.map(function (x) {
      return h('button', { class: 'chip' + (cur === x[0] ? ' on' : ''), type: 'button', onclick: function () { on(x[0]); } }, x[1]);
    }));
  }

  F.startQuick = function (w) {
    var d = F.store.getDraft();
    var go = function () { F.store.setDraft(null); F.go('session', { quick: w }); };
    if (d) F.confirmSheet('Replace unfinished workout?', 'You have an unfinished "' + d.name + '" workout saved. Starting a new one discards it.', 'Start new', go);
    else go();
  };

  F.views.quick = function () {
    var p = F.store.get().profile;
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Quick workout', 'A fast one-off session, built for you in seconds', function () { F.go('home'); }));
    var out = h('div', { class: 'stack' });
    function paint() {
      out.textContent = '';
      out.appendChild(h('div', { class: 'card stack' },
        h('p', { class: 'eyebrow' }, 'Focus'), chips(FOCUS, state.focus, function (v) { state.focus = v; paint(); }),
        h('p', { class: 'eyebrow' }, 'Time (minutes)'), chips(TIMES.map(function (t) { return [t, String(t)]; }), state.minutes, function (v) { state.minutes = v; paint(); }),
        h('p', { class: 'eyebrow' }, 'Equipment'), chips([['mine', 'What I have'], ['none', 'No equipment']], state.equip, function (v) { state.equip = v; paint(); })));
      var w = F.buildQuick(p, state);
      if (!w) { out.appendChild(h('div', { class: 'card' }, h('p', { class: 'muted' }, 'No suitable exercises for that combination. Try another focus or equipment.'))); return; }
      var min = F.estMinutes(w.exercises) - 5;
      out.appendChild(h('div', { class: 'card stack' },
        h('div', { class: 'row between wrap gap' }, h('h3', null, w.name), h('span', { class: 'pill' }, '~' + min + ' min')),
        h('div', { class: 'row gap wrap' }, w.muscles.map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); })),
        h('div', { class: 'list' }, w.exercises.map(function (e) {
          var ex = F.EX[e.exId];
          return h('div', { class: 'li' }, h('span', { class: 'grow' }, ex.name), h('span', { class: 'muted' }, e.sets + ' x ' + e.reps));
        })),
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn primary', onclick: function () { F.startQuick(w); } }, F.icon('play', 18), 'Start'),
          h('button', { class: 'btn ghost', onclick: function () { state.seed += 1; paint(); } }, F.icon('swap', 16), 'Shuffle'))));
    }
    paint();
    root.appendChild(out);
    return root;
  };
})();
