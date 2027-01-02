/* Workouts: plan overview, workout detail, exercise pages and the exercise library. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function equipText(ex) {
    return ex.needs.length ? ex.needs.map(function (n) { return F.EQUIP_LABEL[n]; }).join(', ') : 'Bodyweight only';
  }
  var LVL = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
  F.equipText = equipText;

  function isFav(id) { return F.store.get().favorites.indexOf(id) !== -1; }
  function toggleFav(id) {
    F.commit(function (s) { var i = s.favorites.indexOf(id); if (i === -1) s.favorites.push(id); else s.favorites.splice(i, 1); },
      isFav(id) ? 'Saved to your preferred exercises.' : 'Removed from your preferred exercises.');
  }

  function regenerate() {
    F.confirmSheet('Regenerate your plan?', 'The AI will design a fresh program from your profile. Your workout history stays as it is.', 'Regenerate', function () {
      F.go('generating', { program: true, reseed: true });
    });
  }

  /* The 4-week block: what this week asks for, so every session has a clear aim. */
  var BLOCK_TITLE = ['Build the base', 'Progress it', 'Push harder', 'Deload and recover'];
  function blockCard(prog) {
    var b = F.blockWeek(), steps = prog.progression || [], i = b.week - 1;
    return h('div', { class: 'card stack chx-block' },
      h('div', { class: 'row between center' }, h('p', { class: 'eyebrow' }, 'This week · ' + b.week + ' of 4'), b.deload ? h('span', { class: 'pill' }, 'Deload') : null),
      h('div', { class: 'chx-segs', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(function (n) { return h('i', { class: n < i ? 'on' : n === i ? 'cur' : '' }); })),
      h('h3', null, BLOCK_TITLE[i]),
      steps[i] ? h('p', { class: 'muted' }, steps[i].replace(/^Week \d:\s*/, '')) : null,
      h('p', { class: 'muted small' }, b.deload ? 'Keep the weights, do fewer sets. Recovery is when the last three weeks turn into strength.' : 'Write down your weight and reps every set. What you beat next time is what drives results.'));
  }

  /* ---------- plan overview ---------- */
  F.views.workouts = function () {
    if (F.fixPlanEquipment) F.fixPlanEquipment();
    var st = F.store.get(), prog = st.program, p = st.profile;
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Workouts', prog ? 'Your ' + splitName(prog.split) + ' program' : 'Your training plan'));
    if (F.dayEntry) root.appendChild(F.dayEntry());
    if (F.routineEntry) root.appendChild(F.routineEntry());
    if (!prog) {
      root.appendChild(F.emptyState('No workout plan yet', 'The AI will design one from your goals, equipment and schedule.', 'Create my plan', function () {
        F.go('generating', { program: true });
      }));
      return root;
    }
    var todayIdx = F.todayIdx();
    var doneDays = {};
    F.sessionsSince(F.startOfWeek().getTime()).forEach(function (x) { doneDays[F.sessionPlanDay(x)] = true; });
    var planned = {};
    prog.workouts.forEach(function (w) { planned[w.dayIdx] = w; });
    var wkTotal = prog.workouts.length, wkDone = Object.keys(doneDays).length;
    root.appendChild(h('div', { class: 'card stack plan-head' },
      h('div', { class: 'row between center wrap gap' },
        h('span', { class: 'pill ' + (prog.source === 'ai' ? 'accent' : '') }, prog.source === 'ai' ? 'Designed by AI from your answers' : 'Rule-based plan'),
        h('span', { class: 'muted small' }, wkTotal + ' workouts a week  ·  ' + Math.min(wkDone, wkTotal) + ' done')),
      h('div', { class: 'week-strip' }, F.DAY_NAMES.map(function (n, i) {
        var w = planned[i];
        var cls = 'wd' + (w ? ' train t-' + (w.type || 'full') : '') + (doneDays[i] ? ' done' : '') + (i === todayIdx ? ' today' : '');
        return h('button', { class: cls, 'aria-label': n + (w ? ': ' + w.name : ': rest day'), disabled: !w, onclick: function () { if (w) F.go('workout', { id: w.id }); } },
          h('span', { class: 'wd-n' }, n), h('span', { class: 'wd-d' }, doneDays[i] ? F.icon('check', 14) : w ? '' : '·'));
      })),
      h('p', { class: 'muted' }, prog.splitReason),
      prog.mixNote ? h('p', { class: 'muted small', id: 'mix-note' }, prog.mixNote) : null,
      prog.levelNote ? h('p', { class: 'notice', id: 'level-note' }, prog.levelNote) : null,
      prog.progression && prog.progression.length ? h('details', { class: 'fold', id: 'progression' }, h('summary', null, 'How to progress over 4 weeks'), h('ul', { class: 'bullets' }, prog.progression.map(function (x) { return h('li', null, x); }))) : null,
      prog.source === 'ai' ? null : h('p', { class: 'muted small' }, 'This plan was built by the rule-based builder. Regenerate to have the AI design it.'),
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn small primary', onclick: regenerate }, F.icon('swap', 16), 'Regenerate'),
        h('button', { class: 'btn small ghost', onclick: function () { F.go('settings', { open: 'schedule' }); } }, 'Days & time'),
        h('button', { class: 'btn small ghost', onclick: function () { F.go('settings', { open: 'equipment' }); } }, 'Equipment'),
        h('button', { class: 'btn small ghost', onclick: function () { F.go('library'); } }, F.icon('search', 16), 'Library'))));
    root.appendChild(blockCard(prog));
    root.appendChild(F.volumeCard('plan'));
    root.appendChild(h('div', { class: 'stack' }, prog.workouts.map(function (w, i) {
      var sets = w.exercises.reduce(function (t, e) { return t + e.sets; }, 0);
      return h('button', { class: 'card workout-card t-' + (w.type || 'full') + (w.dayIdx === todayIdx ? ' today' : ''), style: 'animation-delay:' + (i * 0.05) + 's', onclick: function () { F.go('workout', { id: w.id }); } },
        h('div', { class: 'wc-day' }, h('span', null, F.DAY_NAMES[w.dayIdx]), w.dayIdx === todayIdx ? h('b', null, 'Today') : doneDays[w.dayIdx] ? h('b', { class: 'ok' }, 'Done') : null),
        h('div', { class: 'grow stack tight' },
          h('strong', { class: 'wc-name' }, w.name),
          w.focus ? h('span', { class: 'muted small' }, w.focus) : null,
          h('div', { class: 'row gap wrap' }, w.muscles.slice(0, 4).map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); })),
          h('span', { class: 'wc-list' }, w.exercises.slice(0, 3).map(function (e) { return F.EX[e.exId].name; }).join(' · ') + (w.exercises.length > 3 ? ' +' + (w.exercises.length - 3) : '')),
          h('div', { class: 'row gap wrap' }, h('span', { class: 'mini-stat' }, w.exercises.length + ' exercises'), h('span', { class: 'mini-stat' }, sets + ' sets'), h('span', { class: 'mini-stat' }, '~' + F.estMinutes(w.exercises) + ' min'))),
        F.icon('next'));
    })));
    return root;
  };
  function splitName(s) { return { full: 'full-body', upper_lower: 'upper/lower', ppl: 'push/pull/legs', ppl5: 'push/pull/legs + upper/lower' }[s] || s; }

  /* ---------- workout detail ---------- */
  F.views.workout = function (params) {
    if (F.fixPlanEquipment) F.fixPlanEquipment();
    var st = F.store.get(), prog = st.program, p = st.profile;
    var w = prog && prog.workouts.filter(function (x) { return x.id === params.id; })[0];
    if (!w) return F.emptyState('Workout not found', 'It may have been replaced when the plan was regenerated.', 'Back to workouts', function () { F.go('workouts'); });
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead(w.name, F.DAY_NAMES[w.dayIdx] + '  ·  about ' + F.estMinutes(w.exercises) + ' min', function () { F.go('workouts'); }));
    var totalSets = w.exercises.reduce(function (t, e) { return t + e.sets; }, 0);
    root.appendChild(h('div', { class: 'card stack wd-hero t-' + (w.type || 'full') },
      h('div', { class: 'tiles' }, F.tile(String(w.exercises.length), 'Exercises'), F.tile(String(totalSets), 'Sets'), F.tile('~' + F.estMinutes(w.exercises), 'Minutes')),
      w.focus ? h('p', { class: 'muted' }, w.focus) : null,
      h('div', { class: 'row gap wrap' }, w.muscles.map(function (m) { return h('span', { class: 'tag' }, F.MUSCLE_LABEL[m]); }))));

    root.appendChild(h('details', { class: 'card fold' }, h('summary', null, 'Warm-up (optional)'),
      h('ul', { class: 'bullets' }, w.warmup.map(function (x) { return h('li', null, x); })),
      F.warmupFor ? h('button', { class: 'btn small', onclick: function () { F.go('stretchrun', { id: F.warmupFor(w.type) }); } }, F.icon('play', 16), 'Start guided warm-up') : null));

    var list = h('div', { class: 'stack' });
    w.exercises.forEach(function (e, idx) {
      var ex = F.EX[e.exId];
      var prog2 = F.progression(e.exId, e, p);
      list.appendChild(h('div', { class: 'card ex-row stack tight' },
        h('div', { class: 'row gap start' },
          h('span', { class: 'num' }, String(idx + 1)),
          h('div', { class: 'grow stack tight' },
            h('button', { class: 'link-btn', onclick: function () { F.go('exercise', { id: ex.id, back: { name: 'workout', params: { id: w.id } } }); } }, ex.name),
            h('div', { class: 'plan-chips small-chips' },
              h('span', { class: 'pc pc-sets' }, h('b', null, String(e.sets)), 'sets'),
              h('span', { class: 'pc pc-reps' }, h('b', null, e.reps), /s$/.test(e.reps) ? '' : 'reps'),
              h('span', { class: 'pc pc-rest' }, h('b', null, String(e.rest)), 's rest'),
              e.rir != null ? h('span', { class: 'pc pc-rir' }, h('b', null, String(e.rir)), 'in reserve') : null),
            e.note ? h('div', { class: 'cue' }, e.note) : null,
            h('details', { class: 'fold inline hint-fold' }, h('summary', null, 'What weight to use'), h('div', { class: 'hintline' }, prog2.text))),
          h('div', { class: 'row gap' },
            h('button', { class: 'icon-btn' + (isFav(ex.id) ? ' on' : ''), 'aria-label': 'Preferred exercise', 'aria-pressed': isFav(ex.id) ? 'true' : 'false', onclick: function () { toggleFav(ex.id); F.go('workout', params); } }, F.icon('star', 20)),
            h('button', { class: 'icon-btn', 'aria-label': 'Replace ' + ex.name, onclick: function () {
              var id = F.replaceExercise(prog, w.id, idx, p);
              if (!id) { F.toast('No other exercise fits your equipment and limits for this muscle.', 'error'); return; }
              F.commit(function (s) { s.program = prog; }, 'Replaced with ' + F.EX[id].name + '.');
              F.go('workout', params);
            } }, F.icon('swap', 20)))),
h('div', { class: 'row gap wrap edit-row' },
              h('button', { class: 'btn small ghost', onclick: function () { editSheet(prog, w, idx, params, p); } }, 'Edit sets & reps'),
              h('button', { class: 'btn small ghost', 'aria-label': 'Move ' + ex.name + ' up', disabled: idx === 0, onclick: function () { move(prog, w, idx, -1, params); } }, 'Move up'),
              h('button', { class: 'btn small ghost', 'aria-label': 'Move ' + ex.name + ' down', disabled: idx === w.exercises.length - 1, onclick: function () { move(prog, w, idx, 1, params); } }, 'Move down'),
              h('button', { class: 'btn small ghost danger', 'aria-label': 'Remove ' + ex.name, disabled: w.exercises.length <= 1, onclick: function () {
                F.confirmSheet('Remove ' + ex.name + '?', 'It is taken out of this workout. Your logged history stays.', 'Remove', function () {
                  w.exercises.splice(idx, 1); w.muscles = F.musclesOf(w.exercises);
                  F.commit(function (s) { s.program = prog; }, 'Exercise removed.'); F.go('workout', params);
                }, true);
              } }, 'Remove'))));
    });
    root.appendChild(list);
    root.appendChild(h('button', { class: 'btn', onclick: function () { addSheet(prog, w, params, p); } }, F.icon('plus', 18), 'Add an exercise'));

    root.appendChild(h('details', { class: 'card fold' }, h('summary', null, 'Cool-down (optional)'),
      h('ul', { class: 'bullets' }, w.cooldown.map(function (x) { return h('li', null, x); }))));

    root.appendChild(h('div', { class: 'stack sticky-actions' },
      h('button', { class: 'btn primary big', onclick: function () { F.startWorkout(w.id); } }, F.icon('play', 20), 'Start workout'),
      h('div', { class: 'row gap wrap' },
        h('span', { class: 'muted' }, 'Short on time?'),
        [20, 30, 45].filter(function (m) { return m < F.estMinutes(w.exercises); }).map(function (m) {
          return h('button', { class: 'btn small', onclick: function () { F.startWorkout(w.id, m); } }, m + ' min version');
        }))));
    return root;
  };


  /* ---------- editing a workout ---------- */
  function move(prog, w, idx, dir, params) {
    var j = idx + dir;
    if (j < 0 || j >= w.exercises.length) return;
    var t = w.exercises[idx]; w.exercises[idx] = w.exercises[j]; w.exercises[j] = t;
    F.commit(function (s) { s.program = prog; });
    F.go('workout', params);
  }

  function editSheet(prog, w, idx, params, p) {
    var e = w.exercises[idx], ex = F.EX[e.exId];
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var sets = h('input', { id: 'ed-sets', type: 'number', inputmode: 'numeric', min: 1, max: 8, step: 1, value: e.sets });
    var reps = h('input', { id: 'ed-reps', type: 'text', value: e.reps, placeholder: ex.timed ? '30-45 s' : '8-12', maxlength: 12 });
    var rest = h('input', { id: 'ed-rest', type: 'number', inputmode: 'numeric', min: 15, max: 300, step: 5, value: e.rest });
    var close;
    function field(label, input, hint) { return h('div', { class: 'field' }, h('label', { class: 'label', for: input.id }, label), input, hint ? h('div', { class: 'muted small' }, hint) : null); }
    var form = h('form', { class: 'stack', onsubmit: function (ev) {
      ev.preventDefault();
      var ns = parseInt(sets.value, 10), nr = parseInt(rest.value, 10), rp = reps.value.trim().replace(/\s+/g, ' ');
      var okReps = ex.timed ? /^\d{1,3}(-\d{1,3})? ?s$/.test(rp) : /^\d{1,3}(-\d{1,3})?$/.test(rp);
      var m = rp.match(/\d+/g) || [];
      if (!(ns >= 1 && ns <= 8)) { err.textContent = 'Sets must be between 1 and 8.'; err.hidden = false; return; }
      if (!okReps || (m[1] && +m[1] < +m[0]) || m.some(function (x) { return +x < 1 || +x > (ex.timed ? 600 : 100); })) { err.textContent = ex.timed ? 'Time looks like 30-45 s.' : 'Reps look like 8-12 or 10.'; err.hidden = false; return; }
      if (!(nr >= 15 && nr <= 300)) { err.textContent = 'Rest must be between 15 and 300 seconds.'; err.hidden = false; return; }
      e.sets = ns; e.reps = rp.replace(/ ?s$/, ex.timed ? ' s' : ''); e.rest = nr;
      F.commit(function (s) { s.program = prog; }, 'Workout updated.');
      close(); F.go('workout', params);
    } },
      h('p', { class: 'muted' }, ex.name + '. Changes apply from your next session.'),
      h('div', { class: 'grid3' }, field('Sets', sets), field(ex.timed ? 'Time' : 'Reps', reps), field('Rest (s)', rest)),
      err,
      h('button', { type: 'submit', class: 'btn primary' }, 'Save changes'));
    close = F.sheet('Edit ' + ex.name, form);
  }

  function addSheet(prog, w, params, p) {
    var q = '', muscle = '';
    var list = h('div', { class: 'stack' });
    var close;
    function paint() {
      var inW = w.exercises.map(function (x) { return x.exId; });
      var rows = F.EXERCISES.filter(function (ex) {
        if (inW.indexOf(ex.id) !== -1 || !F.exerciseAllowed(ex, p)) return false;
        if (muscle && ex.m !== muscle) return false;
        if (q && ex.name.toLowerCase().indexOf(q) === -1) return false;
        return true;
      }).slice(0, 40);
      list.innerHTML = '';
      if (!rows.length) list.appendChild(h('p', { class: 'muted' }, 'Nothing matches. Your equipment and movement limits decide what can be added.'));
      rows.forEach(function (ex) {
        list.appendChild(h('button', { class: 'card lib-row', type: 'button', onclick: function () {
          var sc = F.schemeFor(p, ex);
          w.exercises.push({ exId: ex.id, sets: sc.sets, reps: sc.reps, rest: sc.rest, rir: sc.rir });
          w.muscles = F.musclesOf(w.exercises);
          F.commit(function (s) { s.program = prog; }, ex.name + ' added.');
          close(); F.go('workout', params);
        } }, h('div', { class: 'grow stack tight' }, h('strong', null, ex.name), h('span', { class: 'muted' }, F.MUSCLE_LABEL[ex.m] + '  ·  ' + (ex.needs.length ? equipText(ex) : 'Bodyweight'))), F.icon('plus', 18)));
      });
    }
    var chips = h('div', { class: 'row gap wrap' });
    function paintChips() {
      chips.innerHTML = '';
      chips.appendChild(h('button', { class: 'chip' + (!muscle ? ' on' : ''), type: 'button', onclick: function () { muscle = ''; paintChips(); paint(); } }, 'All'));
      F.MUSCLES.forEach(function (m) { chips.appendChild(h('button', { class: 'chip' + (muscle === m ? ' on' : ''), type: 'button', onclick: function () { muscle = m; paintChips(); paint(); } }, F.MUSCLE_LABEL[m])); });
    }
    var body = h('div', { class: 'stack' },
      h('input', { id: 'add-q', type: 'search', placeholder: 'Search exercises', oninput: function (ev) { q = ev.target.value.toLowerCase(); paint(); } }),
      chips, list);
    paintChips(); paint();
    close = F.sheet('Add an exercise', body);
  }

  /* ---------- exercise page ---------- */
  F.views.exercise = function (params) {
    var ex = F.EX[params.id];
    var p = F.store.get().profile;
    var backFn = function () { var b = params.back; if (b) F.go(b.name, b.params); else F.go('library'); };
    if (!ex) return F.emptyState('Exercise not found', 'It is not in the library.', 'Back', backFn);
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead(ex.name, F.MUSCLE_LABEL[ex.m] + '  ·  ' + LVL[ex.lvl], backFn));
    var owned = p.equipment || [];
    var can = F.hasEquip(ex, owned);

    if (F.mount3D) root.appendChild(h('div', { class: 'x3d-slot' }));
    var slot3 = root.lastChild;
    if (F.mount3D) F.mount3D(slot3, ex.id);
    root.appendChild(h('a', { class: 'btn small', href: '/app/anatomy-lab.html?v=4&ex=' + encodeURIComponent(ex.id) }, 'See these muscles on the anatomy model'));
    root.appendChild(h('div', { class: 'card stack' },
      h('div', { class: 'kv' }, h('span', null, 'Target muscles'), h('strong', null, F.MUSCLE_LABEL[ex.m] + (ex.sec ? ' (also: ' + ex.sec + ')' : ''))),
      h('div', { class: 'kv' }, h('span', null, 'Equipment'), h('strong', null, equipText(ex))),
      !can ? h('div', { class: 'banner warn' }, 'You have not ticked all the equipment for this exercise, so it will not appear in your generated plan.') : null,
      h('div', { class: 'row gap wrap' },
        F.open3D ? h('button', { class: 'btn primary', type: 'button', onclick: function (ev) { F.open3D(ex.id, ev.currentTarget); } }, F.icon('play', 18), 'Full 3D guide') : null,
        h('button', { class: 'btn' + (isFav(ex.id) ? ' on' : ''), 'aria-pressed': isFav(ex.id) ? 'true' : 'false', onclick: function () { toggleFav(ex.id); F.go('exercise', params); } }, F.icon('star', 18), isFav(ex.id) ? "Preferred" : "Mark as preferred"))));

    function sec(title, body) { return h('div', { class: 'card stack tight' }, h('h3', null, title), body); }
    root.appendChild(sec('Starting position', h('p', null, ex.start)));
    root.appendChild(sec('Step by step', h('ol', { class: 'steps-list' }, ex.steps.map(function (s) { return h('li', null, s); }))));
    root.appendChild(sec('Technique', h('p', null, ex.tech)));
    root.appendChild(sec('Breathing', h('p', null, ex.breath)));
    root.appendChild(sec('Common mistakes', h('ul', { class: 'bullets' }, ex.mist.map(function (s) { return h('li', null, s); }))));

    var vars = h('div', { class: 'stack tight' });
    if (ex.easy && F.EX[ex.easy]) vars.appendChild(h('div', { class: 'row gap' }, h('span', { class: 'muted w60' }, 'Easier'), exLink(F.EX[ex.easy], params)));
    if (ex.hard && F.EX[ex.hard]) vars.appendChild(h('div', { class: 'row gap' }, h('span', { class: 'muted w60' }, 'Harder'), exLink(F.EX[ex.hard], params)));
    if (!vars.childNodes.length) vars.appendChild(h('p', { class: 'muted' }, 'No easier or harder version is listed. Adjust reps, tempo or load instead.'));
    root.appendChild(sec('Easier and harder versions', vars));

    var alts = F.alternatives(ex, p);
    root.appendChild(sec('Alternatives', h('div', { class: 'stack tight' },
      alts.map(function (a) {
        return h('div', { class: 'row gap between' }, exLink(a.ex, params),
          h('span', { class: 'muted small' }, a.ok ? (a.ex.needs.length ? equipText(a.ex) : 'Bodyweight') : 'Needs ' + equipText(a.ex)));
      }))));

    var last = F.lastSetsFor(ex.id);
    var hist = h('div', { class: 'stack tight' });
    if (last) {
      hist.appendChild(h('p', null, 'Last logged ' + F.fmtDate(last.session.endedAt) + ': ' + last.sets.map(function (s) { return (s.weight ? F.units.kgToDisp(s.weight, p.units.w) + ' ' + p.units.w + ' × ' : '') + s.reps; }).join(', ') + (ex.timed ? ' (seconds)' : ' reps') + '.'));
    } else hist.appendChild(h('p', { class: 'muted' }, 'You have not logged this exercise yet.'));
    root.appendChild(sec('Your history', hist));
    return root;
  };

  function exLink(ex, params) {
    return h('button', { class: 'link-btn', onclick: function () { F.go('exercise', { id: ex.id, back: params.back }); } }, ex.name);
  }

  /* ---------- library ---------- */
  var libState = { q: '', muscle: '', mine: true, lvl: 0 };
  F.views.library = function () {
    var p = F.store.get().profile;
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Exercise library', F.EXERCISES.length + ' exercises with instructions', function () { F.go('workouts'); }));
    root.appendChild(h('a', { class: 'card lib-row', href: '/app/anatomy-lab.html?v=4' }, h('div', { class: 'grow stack tight' }, h('strong', null, 'Muscle Explorer'), h('span', { class: 'muted' }, 'Tap a muscle on a 3D anatomy model, then find the exercises that train it')), F.icon('next', 18)));
    var results = h('div', { class: 'stack' });
    function paint() {
      var q = libState.q.toLowerCase();
      var list = F.EXERCISES.filter(function (e) {
        if (libState.muscle && e.m !== libState.muscle) return false;
        if (libState.lvl && e.lvl !== libState.lvl) return false;
        if (libState.mine && !F.hasEquip(e, p.equipment || [])) return false;
        if (q && e.name.toLowerCase().indexOf(q) === -1 && F.MUSCLE_LABEL[e.m].toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      results.innerHTML = '';
      results.appendChild(h('p', { class: 'muted' }, list.length + ' shown'));
      if (!list.length) results.appendChild(F.emptyState('Nothing matches', 'Try clearing a filter or search.', null));
      list.forEach(function (e) {
        results.appendChild(h('button', { class: 'card lib-row', onclick: function () { F.go('exercise', { id: e.id }); } },
          h('div', { class: 'grow stack tight' }, h('strong', null, e.name), h('span', { class: 'muted' }, F.MUSCLE_LABEL[e.m] + '  ·  ' + LVL[e.lvl] + '  ·  ' + (e.needs.length ? equipText(e) : 'Bodyweight'))),
          isFav(e.id) ? F.icon('star', 18) : null, F.icon('next', 18)));
      });
    }
    var filters = h('div', { class: 'stack' });
    function paintFilters() {
      filters.innerHTML = '';
      filters.appendChild(h('input', { id: 'lib-q', type: 'search', placeholder: 'Search exercises', value: libState.q, oninput: function (e) { libState.q = e.target.value; paint(); } }));
      filters.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'chip' + (!libState.muscle ? ' on' : ''), onclick: function () { libState.muscle = ''; paintFilters(); paint(); } }, 'All muscles'),
        F.MUSCLES.map(function (m) { return h('button', { class: 'chip' + (libState.muscle === m ? ' on' : ''), onclick: function () { libState.muscle = m; paintFilters(); paint(); } }, F.MUSCLE_LABEL[m]); })));
      filters.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'chip' + (libState.mine ? ' on' : ''), 'aria-pressed': libState.mine ? 'true' : 'false', onclick: function () { libState.mine = !libState.mine; paintFilters(); paint(); } }, 'Only my equipment'),
        [0, 1, 2, 3].map(function (l) { return h('button', { class: 'chip' + (libState.lvl === l ? ' on' : ''), onclick: function () { libState.lvl = l; paintFilters(); paint(); } }, l ? LVL[l] : 'Any level'); })));
    }
    paintFilters();
    root.appendChild(filters);
    root.appendChild(results);
    paint();
    return root;
  };
})();
