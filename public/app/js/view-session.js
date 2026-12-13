/* Workout mode, workout summary and workout history.
   The unfinished workout is saved after every change, so closing the page or
   losing the connection does not lose logged sets. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  /* ---------- personal records ---------- */
  F.computePRs = function (session, prior) {
    var out = [];
    var ids = [];
    session.sets.forEach(function (s) { if (s.done && ids.indexOf(s.exId) === -1) ids.push(s.exId); });
    ids.forEach(function (id) {
      var now = session.sets.filter(function (s) { return s.exId === id && s.done && s.reps > 0; });
      if (!now.length) return;
      var before = [];
      prior.forEach(function (ps) { ps.sets.forEach(function (s) { if (s.exId === id && s.done && s.reps > 0) before.push(s); }); });
      var ex = F.EX[id];
      var weighted = now.some(function (s) { return s.weight > 0; });
      if (weighted) {
        var best = now.reduce(function (a, b) { return F.est1RM(b.weight, b.reps) > F.est1RM(a.weight, a.reps) ? b : a; });
        if (!before.length) { out.push({ exId: id, kind: 'first', text: ex.name + ': first time logged at ' + F.fmtW(best.weight) + ' × ' + best.reps }); return; }
        var pb = Math.max.apply(null, before.map(function (s) { return s.weight > 0 ? F.est1RM(s.weight, s.reps) : 0; }));
        if (F.est1RM(best.weight, best.reps) > pb * 1.005) out.push({ exId: id, kind: 'pr', text: ex.name + ': ' + F.fmtW(best.weight) + ' × ' + best.reps + ' is a new best' });
      } else {
        var mx = Math.max.apply(null, now.map(function (s) { return s.reps; }));
        if (!before.length) { out.push({ exId: id, kind: 'first', text: ex.name + ': first time logged, ' + mx + (ex.timed ? ' s' : ' reps') }); return; }
        var pm = Math.max.apply(null, before.map(function (s) { return s.reps; }));
        if (mx > pm) out.push({ exId: id, kind: 'pr', text: ex.name + ': ' + mx + (ex.timed ? ' s' : ' reps') + ' beats your previous best of ' + pm });
      }
    });
    return out;
  };

  F.sessionStats = function (s) {
    var done = s.sets.filter(function (x) { return x.done && x.reps > 0; });
    var vol = 0;
    done.forEach(function (x) { vol += (x.weight || 0) * x.reps; });
    var exs = [];
    done.forEach(function (x) { if (exs.indexOf(x.exId) === -1) exs.push(x.exId); });
    return { sets: done.length, volume: vol, exercises: exs };
  };

  /* ---------- workout mode ---------- */
  F.views.session = function (params) {
    var st = F.store.get(), p = st.profile, unit = p.units.w;
    var S = null;
    var player = null; /* inline 3D player, kept between renders so the model does not reload on every set */
    if (params.resume) S = F.store.getDraft();
    else {
      var w = params.quick || (st.program && st.program.workouts.filter(function (x) { return x.id === params.workoutId; })[0]);
      if (!w) return F.emptyState('Workout not found', 'Go back and pick a workout from your plan.', 'Back', function () { F.go('workouts'); });
      var exercises = params.shortMin ? F.shorten(w, params.shortMin) : w.exercises;
      var deload = F.isDeloadWeek();
      S = {
        workoutId: w.id, name: w.name + (params.shortMin ? ' (short)' : ''), startedAt: Date.now(), cur: 0,
        exs: exercises.map(function (e) {
          var prog = F.progression(e.exId, e, p);
          var last = F.lastSetsFor(e.exId);
          var sets = [], nSets = deload ? Math.max(2, e.sets - 1) : e.sets;
          for (var i = 0; i < nSets; i++) {
            var prev = last ? (last.sets[i] || last.sets[last.sets.length - 1]) : null;
            var wKg = prog.weight ? prog.weight : (prev ? prev.weight : null);
            if (deload && wKg) wKg = F.deloadKg(wKg);
            sets.push({ reps: prev && !(prog.kind === 'up') ? prev.reps : null, weight: wKg || null, done: false });
          }
          return { exId: e.exId, planned: { sets: nSets, reps: e.reps, rest: e.rest, rir: e.rir, note: e.note }, sets: sets };
        }),
        deload: deload
      };
      F.store.setDraft(S);
    }
    if (!S) return F.emptyState('No unfinished workout', 'There is nothing to resume.', 'Home', function () { F.go('home'); });

    var root = h('div', { class: 'session' });
    var rest = { total: 0, left: 0, running: false, endsAt: 0, over: false };
    var elapsedEl = h('span', { class: 'elapsed' }, '0:00');
    var barFill = h('div', { class: 'bar-fill' });
    var progLabel = h('span', { class: 'muted' }, '');
    var body = h('div', { class: 'stack lg' });
    var restTime = h('div', { class: 'rest-time' }, '0:00');
    var restFill = h('span', { class: 'rest-fill' });
    var restBtn = h('button', { class: 'btn primary small', onclick: toggleRest }, F.icon('play', 18), 'Start');
    var restBox = h('div', { class: 'rest' });
    var SV = 'http://www.w3.org/2000/svg', RING = 2 * Math.PI * 92;
    var ringArc = document.createElementNS(SV, 'circle');
    ['cx:100', 'cy:100', 'r:92', 'fill:none', 'stroke-width:10', 'stroke-linecap:round', 'transform:rotate(-90 100 100)', 'class:rov-arc'].forEach(function (kv) { var i = kv.indexOf(':'); ringArc.setAttribute(kv.slice(0, i), kv.slice(i + 1)); });
    ringArc.setAttribute('stroke-dasharray', RING.toFixed(1)); ringArc.setAttribute('stroke-dashoffset', '0');
    var ringBg = document.createElementNS(SV, 'circle');
    ['cx:100', 'cy:100', 'r:92', 'fill:none', 'stroke-width:10', 'class:rov-bg'].forEach(function (kv) { var i = kv.indexOf(':'); ringBg.setAttribute(kv.slice(0, i), kv.slice(i + 1)); });
    var ringSvg = document.createElementNS(SV, 'svg'); ringSvg.setAttribute('viewBox', '0 0 200 200'); ringSvg.setAttribute('class', 'rov-ring'); ringSvg.setAttribute('aria-hidden', 'true');
    ringSvg.appendChild(ringBg); ringSvg.appendChild(ringArc);
    var ovTime = h('div', { class: 'rov-time' }, '0:00'), ovLabel = h('div', { class: 'rov-label' }, 'Rest');
    var ovTitle = h('p', { class: 'eyebrow' }, 'Rest'), ovNext = h('div', { class: 'rov-next' });
    var restOv = h('div', { class: 'rest-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Rest timer', hidden: true },
      h('div', { class: 'rov-card' }, ovTitle,
        h('div', { class: 'rov-ringwrap' }, ringSvg, h('div', { class: 'rov-mid' }, ovLabel, ovTime)),
        ovNext,
        h('div', { class: 'rov-btns' },
          h('button', { class: 'btn', onclick: function () { addRest(-15); } }, '-15 s'),
          h('button', { class: 'btn', onclick: function () { addRest(15); } }, '+15 s')),
        h('button', { class: 'btn primary rest-skip', onclick: skipRest }, 'Skip rest')));
    var ovHide = 0;
    var wake = null;
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { wake = l; }).catch(function () {}); } catch (e) { /* optional */ }

    function save() { F.store.setDraft(S); }
    function nextIncomplete(from) {
      var n = S.exs.length;
      for (var k = 1; k < n; k++) { var j = (from + k) % n; if (S.exs[j].sets.some(function (x) { return !x.done; })) return j; }
      return -1;
    }
    function counts() {
      var t = 0, d = 0;
      S.exs.forEach(function (e) { t += e.sets.length; e.sets.forEach(function (s) { if (s.done) d++; }); });
      return { t: t, d: d };
    }
    function paintProgress() {
      var c = counts();
      barFill.style.width = (c.t ? Math.round(c.d / c.t * 100) : 0) + '%';
      progLabel.textContent = c.d + ' of ' + c.t + ' sets done';
    }

    /* ----- rest timer ----- */
    function currentRest() { return S.exs[S.cur].planned.rest; }
    function startRest(sec, info) {
      rest.total = sec; rest.left = sec; rest.endsAt = Date.now() + sec * 1000; rest.running = true; rest.over = false;
      rest.info = info || null; clearTimeout(ovHide);
      if (rest.info) showOv();
      paintRest();
    }
    function showOv() {
      var i = rest.info; if (!i) return;
      ovTitle.textContent = i.title;
      ovNext.innerHTML = '';
      ovNext.appendChild(h('span', { class: 'rov-up' }, i.up));
      ovNext.appendChild(h('strong', null, i.line1));
      if (i.line2) ovNext.appendChild(h('span', { class: 'muted' }, i.line2));
      restOv.hidden = false; restOv.classList.remove('over'); restOv.classList.add('show');
      document.body.classList.add('rov-open');
    }
    function hideOv() { restOv.hidden = true; restOv.classList.remove('show', 'over'); document.body.classList.remove('rov-open'); }
    function skipRest() {
      clearTimeout(ovHide);
      rest.running = false; rest.over = false; rest.left = rest.total = 0; rest.info = null;
      hideOv(); paintRest();
      var f = body.querySelector('.srow:not(.head):not(.done) input:nth-of-type(2)'); if (f && window.scrollTo) { try { f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* optional */ } }
    }
    function toggleRest() {
      if (rest.running) { rest.left = Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000)); rest.running = false; }
      else {
        if (!rest.total || rest.over || rest.left === 0) { rest.total = currentRest(); rest.left = rest.total; }
        rest.endsAt = Date.now() + rest.left * 1000; rest.running = true; rest.over = false;
      }
      paintRest();
    }
    function resetRest() { rest.total = rest.total || currentRest(); rest.left = rest.total; rest.running = false; rest.over = false; paintRest(); }
    function addRest(d) {
      d = typeof d === 'number' ? d : 15;
      if (rest.running) { var left = Math.max(0, (rest.endsAt - Date.now()) / 1000); if (left + d < 3) d = 3 - left; rest.endsAt += d * 1000; rest.total = Math.max(5, rest.total + d); }
      else { rest.total = Math.max(5, (rest.total || currentRest()) + d); rest.left = Math.max(1, rest.left + d); rest.over = false; }
      paintRest();
    }
    function paintRest() {
      restTime.textContent = F.fmtDur(rest.running ? Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000)) : (rest.total ? rest.left : currentRest()));
      restBox.className = 'rest' + (rest.running ? ' running' : '') + (rest.over ? ' over' : '');
      if (!restOv.hidden) {
        var lf = rest.running ? Math.max(0, (rest.endsAt - Date.now()) / 1000) : rest.left, fr = rest.total ? Math.max(0, Math.min(1, lf / rest.total)) : 0;
        ringArc.setAttribute('stroke-dashoffset', (RING * (1 - fr)).toFixed(1));
        ovTime.textContent = F.fmtDur(Math.ceil(lf));
        ovLabel.textContent = rest.over ? 'Go!' : lf <= 5 ? 'Get ready' : 'Rest';
        restOv.classList.toggle('over', !!rest.over); restOv.classList.toggle('soon', lf <= 5 && !rest.over);
      }
      restFill.style.width = (rest.total ? Math.max(0, Math.min(100, Math.round((rest.running ? Math.max(0, (rest.endsAt - Date.now()) / 1000) : rest.left) / rest.total * 100))) : 0) + '%';
      restBtn.innerHTML = '';
      restBtn.appendChild(F.icon(rest.running ? 'pause' : 'play', 18));
      restBtn.appendChild(document.createTextNode(rest.running ? 'Pause' : (rest.total && rest.left > 0 && rest.left < rest.total ? 'Resume' : 'Start')));
    }
    var ticker = setInterval(function () {
      elapsedEl.textContent = F.fmtDur((Date.now() - S.startedAt) / 1000);
      if (rest.running) {
        var left = Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000));
        rest.left = left;
        if (left > 0 && left <= 3 && rest.tickAt !== left) { rest.tickAt = left; if (F.sfx) F.sfx('count'); }
        if (left === 0) {
          rest.running = false; rest.over = true;
          F.toast('Rest is over. Next set when you are ready.');
          if (!restOv.hidden) { paintRest(); clearTimeout(ovHide); ovHide = setTimeout(function () { hideOv(); }, 1800); }
          if (F.sfx) F.sfx('go');
        }
        paintRest();
      }
    }, 500);
    root._cleanup = function () {
      clearInterval(ticker); clearTimeout(ovHide); document.body.classList.remove('rov-open'); if (restOv.parentNode) restOv.parentNode.removeChild(restOv);
      if (wake) { try { wake.release(); } catch (e) { /* ignore */ } }
    };

    /* ----- exercise card ----- */
    function render() {
      body.innerHTML = '';
      var e = S.exs[S.cur], ex = F.EX[e.exId];
      var last = F.lastSetsFor(e.exId);
      var prog = F.progression(e.exId, e.planned, p);

      body.appendChild(h('div', { class: 'ex-nav', role: 'tablist', 'aria-label': 'Exercises' }, S.exs.map(function (x, i) {
        var all = x.sets.every(function (s) { return s.done; });
        var some = x.sets.some(function (s) { return s.done; });
        return h('button', { class: 'exn' + (i === S.cur ? ' cur' : '') + (all ? ' done' : some ? ' part' : ''), role: 'tab', 'aria-selected': i === S.cur ? 'true' : 'false',
          'aria-label': F.EX[x.exId].name + (all ? ', complete' : ''), onclick: function () { S.cur = i; save(); render(); } }, all ? F.icon('check', 16) : String(i + 1));
      })));

      var card = h('div', { class: 'card stack' });
      card.appendChild(h('div', { class: 'row between gap start' },
        h('div', { class: 'stack tight grow' }, h('p', { class: 'eyebrow' }, 'Exercise ' + (S.cur + 1) + ' of ' + S.exs.length), h('h2', null, ex.name),
          h('div', { class: 'row gap wrap' }, h('span', { class: 'tag' }, F.MUSCLE_LABEL[ex.m] || ex.m))),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn small', 'aria-label': 'Swap this exercise', onclick: function () { swapSheet(e, ex); } }, F.icon('swap', 16), 'Swap'))));
      if (F.prefetch3D) F.prefetch3D();
      if (F.mount3D) {
        if (!player || player.exId !== ex.id || player.handle.dead) {
          if (player) player.handle.dispose();
          var host3 = h('div', { class: 'x3d-slot' });
          player = { exId: ex.id, host: host3, handle: F.mount3D(host3, ex.id) };
        }
        card.appendChild(player.host);
      }
      var animated = F.has3D ? F.has3D(ex.id) : false;
      card.appendChild(h('div', { class: 'demo-row' },
        h('span', { class: 'demo-badge ' + (animated ? 'is-ready' : 'is-soon') }, animated ? '3D animation' : 'Coming soon: animation in the making'),
        h('a', { class: 'btn small demo-link', href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.name + ' exercise proper form'), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Watch a demo video of ' + ex.name + ' (opens YouTube in a new tab)' }, 'Watch demo video')));
      card.appendChild(h('div', { class: 'plan-chips' },
        h('span', { class: 'pc pc-sets' }, h('b', null, String(e.planned.sets)), 'sets'),
        h('span', { class: 'pc pc-reps' }, h('b', null, e.planned.reps), ex.timed ? '' : 'reps'),
        h('span', { class: 'pc pc-rest' }, h('b', null, String(e.planned.rest)), 's rest'),
        e.planned.rir != null ? h('span', { class: 'pc pc-rir' }, h('b', null, String(e.planned.rir)), 'in reserve') : null));
      if (e.planned.note) card.appendChild(h('div', { class: 'cue' }, e.planned.note));
      card.appendChild(h('details', { class: 'fold inline' }, h('summary', null, 'How to do it'),
        h('p', null, ex.start), h('ol', { class: 'steps-list' }, ex.steps.map(function (s) { return h('li', null, s); })), h('p', { class: 'muted' }, ex.tech)));
      if (S.deload) card.appendChild(h('div', { class: 'notice deload' }, 'Deload week: you have trained 3 weeks in a row, so this week is one set fewer and about 10% lighter. You come back stronger next week.'));
      card.appendChild(h('div', { class: 'hintline' }, prog.text));
      var topKg = e.sets.reduce(function (m, s) { return Math.max(m, s.weight || 0); }, 0);
      var wu = ex.type === 'compound' ? F.warmupSets(topKg, unit) : [];
      if (wu.length) card.appendChild(h('details', { class: 'fold inline warmup' }, h('summary', null, 'Warm-up sets (before your first working set)'),
        h('ul', { class: 'bullets' }, wu.map(function (x) { return h('li', null, F.units.kgToDisp(x.kg, unit) + ' ' + unit + ' × ' + x.reps); })),
        h('p', { class: 'muted small' }, 'Rest about a minute between these. They do not count as sets.')));
      if (last) {
        card.appendChild(h('div', { class: 'muted' }, 'Previous (' + F.fmtShort(last.session.endedAt) + '): ' + last.sets.map(function (s) { return (s.weight ? F.units.kgToDisp(s.weight, unit) + ' ' + unit + ' × ' : '') + s.reps; }).join(', ')));
      }

      var weighted = ['dumbbells', 'barbell', 'machines', 'cables'].some(function (n) { return ex.needs.indexOf(n) !== -1; });
      var table = h('div', { class: 'sets' },
        h('div', { class: 'srow head' }, h('span', null, 'Set'), h('span', null, weighted ? 'Weight (' + unit + ')' : 'Load (' + unit + ')'), h('span', null, ex.timed ? 'Seconds' : 'Reps'), h('span', null, 'Done')));
      if (ex.needs.indexOf('barbell') !== -1 && F.plateCalc) {
        card.appendChild(h('button', { type: 'button', class: 'chip', onclick: function () { var w = e.sets.find(function (x) { return x.weight; }); F.plateCalc(w ? F.units.kgToDisp(w.weight, unit) : ''); } }, 'Plate calculator'));
      }
      var nextSetIdx = e.sets.findIndex(function (x) { return !x.done; });
      e.sets.forEach(function (s, i) {
        var wIn = h('input', { id: 'w-' + S.cur + '-' + i, type: 'number', inputmode: 'decimal', step: unit === 'lb' ? 1 : 0.5, min: 0, max: unit === 'lb' ? 1322 : 600, 'aria-label': 'Set ' + (i + 1) + ' weight',
          value: s.weight ? F.units.kgToDisp(s.weight, unit) : '', placeholder: weighted ? '0' : 'BW',
          oninput: function (ev) { var v = parseFloat(ev.target.value); var kg = isNaN(v) || v <= 0 ? null : F.units.dispToKg(v, unit); if (kg != null && !F.check.liftKg(kg)) { ev.target.value = ''; kg = null; F.toast('That weight is not realistic. Enter up to ' + (unit === 'lb' ? '1320 lb' : '600 kg') + '.', 'error'); } s.weight = kg; save(); } });
        var rIn = h('input', { id: 'r-' + S.cur + '-' + i, type: 'number', inputmode: 'numeric', step: 1, min: 0, max: ex.timed ? 3600 : 300, 'aria-label': 'Set ' + (i + 1) + ' ' + (ex.timed ? 'seconds' : 'reps'),
          value: s.reps || '', placeholder: String(F.repsTop(e.planned.reps)),
          oninput: function (ev) { var v = parseInt(ev.target.value, 10); if (!isNaN(v) && !F.check.reps(v, ex.timed)) { ev.target.value = ''; v = NaN; F.toast('That number is not realistic. Enter up to ' + (ex.timed ? '3600 seconds' : '300 reps') + '.', 'error'); } s.reps = isNaN(v) || v < 0 ? null : v; save(); } });
        var doneBtn = h('button', { class: 'setdone' + (s.done ? ' on' : ''), 'aria-pressed': s.done ? 'true' : 'false', 'aria-label': 'Mark set ' + (i + 1) + (s.done ? ' not done' : ' done'),
          onclick: function () {
            if (!s.done) {
              if (!s.reps || s.reps < 1) { F.toast('Enter the ' + (ex.timed ? 'seconds' : 'reps') + ' you completed first.', 'error'); rIn.focus(); return; }
              s.done = true;
              var nxt = e.sets[i + 1]; if (nxt && !nxt.done) { if (!nxt.reps) nxt.reps = s.reps; if (!nxt.weight && s.weight) nxt.weight = s.weight; }
              save(); if (F.tick) F.tick();
              try { if (F.pulse) F.pulse(doneBtn); var r = doneBtn.getBoundingClientRect(); F.burstAt && F.burstAt(r.left + r.width / 2, r.top + r.height / 2); } catch (er) { /* decoration only */ }
              var exDone = e.sets.every(function (x) { return x.done; }), all = counts();
              if (exDone && F.sfx) setTimeout(function () { F.sfx('success'); }, 170);
              if (all.d + 0 >= all.t && exDone) { F.toast('All sets done. Finish your workout when you are ready.'); }
              else if (exDone) {
                var nx = nextIncomplete(S.cur);
                if (nx !== -1) {
                  var ne = S.exs[nx], nex = F.EX[ne.exId], nl = F.lastSetsFor(ne.exId);
                  S.cur = nx; save();
                  startRest(e.planned.rest, { title: 'Exercise complete', up: 'Next exercise', line1: nex.name, line2: ne.planned.sets + ' sets · ' + ne.planned.reps + (nex.timed ? '' : ' reps') + (nl && nl.sets.length && nl.sets[0].weight ? ' · last time ' + F.units.kgToDisp(nl.sets[0].weight, unit) + ' ' + unit : '') });
                  render(); paintProgress(); window.scrollTo(0, 0);
                  return;
                }
              } else {
                var ni = e.sets.findIndex(function (x) { return !x.done; }), nset = e.sets[ni];
                startRest(e.planned.rest, { title: 'Set ' + (i + 1) + ' done', up: 'Up next', line1: ex.name + ' · set ' + (ni + 1) + ' of ' + e.sets.length, line2: e.planned.reps + (ex.timed ? '' : ' reps') + (nset && nset.weight ? ' · ' + F.units.kgToDisp(nset.weight, unit) + ' ' + unit : '') });
              }
            } else { s.done = false; save(); }
            render(); paintProgress();
          } }, F.icon('check', 20));
        table.appendChild(h('div', { class: 'srow' + (s.done ? ' done' : i === nextSetIdx ? ' next' : '') }, h('span', { class: 'sn' }, String(i + 1)), wIn, rIn, doneBtn));
      });
      card.appendChild(table);
      card.appendChild(h('div', { class: 'row gap' },
        h('button', { class: 'btn small', onclick: function () {
          var l = e.sets[e.sets.length - 1];
          e.sets.push({ reps: l ? l.reps : null, weight: l ? l.weight : null, done: false }); save(); render(); paintProgress();
        } }, F.icon('plus', 16), 'Add set'),
        e.sets.length > 1 && !e.sets[e.sets.length - 1].done ? h('button', { class: 'btn small ghost', onclick: function () { e.sets.pop(); save(); render(); paintProgress(); } }, 'Remove last set') : null));
      body.appendChild(card);

      body.appendChild(h('div', { class: 'row gap between' },
        h('button', { class: 'btn', disabled: S.cur === 0, onclick: function () { S.cur--; save(); render(); } }, F.icon('back', 18), 'Previous'),
        S.cur < S.exs.length - 1
          ? h('button', { class: 'btn primary', onclick: function () { S.cur++; save(); render(); window.scrollTo(0, 0); } }, 'Next exercise', F.icon('next', 18))
          : h('button', { class: 'btn primary' + (counts().d === counts().t ? ' ready' : ''), onclick: finish }, 'Finish workout', F.icon('check', 18))));
      paintRest();
    }

    function swapSheet(e, ex) {
      if (e.sets.some(function (x) { return x.done; })) { F.toast('You already logged sets here. Swap before the first set, or add the other exercise after.', 'error'); return; }
      var alts = F.alternatives(ex, p).filter(function (a) { return a.ok; });
      var close;
      var list = alts.length ? h('div', { class: 'stack' }, alts.map(function (a) {
        return h('button', { class: 'card lib-row', onclick: function () {
          e.exId = a.ex.id; e.sets.forEach(function (x) { x.weight = null; x.reps = null; }); save(); close(); render(); paintProgress(); F.toast('Swapped to ' + a.ex.name + '.');
        } }, h('div', { class: 'grow stack tight' }, h('strong', null, a.ex.name), h('span', { class: 'muted small' }, F.equipText ? F.equipText(a.ex) : '')), F.icon('next', 18));
      })) : h('p', { class: 'muted' }, 'No other exercise for this muscle fits your equipment and limits.');
      close = F.sheet('Swap ' + ex.name, h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Same muscle, only things you can do with your equipment.'), list));
    }
    function finish() {
      var c = counts();
      if (c.d === 0) {
        F.confirmSheet('Nothing logged yet', 'You have not marked any sets as done. Leave without saving?', 'Discard workout', function () { F.store.setDraft(null); F.go('home'); }, true);
        return;
      }
      if (c.d < c.t) {
        F.confirmSheet('Finish with sets left?', (c.t - c.d) + ' set' + (c.t - c.d === 1 ? ' is' : 's are') + ' not marked done. Only completed sets are saved.', 'Finish and save', save2);
        return;
      }
      save2();
    }
    function save2() {
      var end = Date.now();
      var sets = [];
      S.exs.forEach(function (e) {
        e.sets.forEach(function (s, i) { if (s.done && s.reps > 0) sets.push({ exId: e.exId, setNo: i + 1, reps: s.reps, weight: s.weight || 0, done: true }); });
      });
      var session = { id: F.store.uid(), workoutId: S.workoutId, name: S.name, startedAt: S.startedAt, endedAt: end, durationSec: Math.round((end - S.startedAt) / 1000), sets: sets, feel: null };
      var ok = F.commit(function (state) { state.sessions.push(session); });
      if (!ok) {
        F.toast('Your workout could not be saved to this browser. It is still open here; copy a backup from Profile before closing.', 'error');
        return;
      }
      F.store.setDraft(null);
      F.go('sessionsummary', { id: session.id, fresh: true });
    }
    function exitSheet() {
      var back = h('div', { class: 'sheet-back', onclick: function (ev) { if (ev.target === back) back.remove(); } });
      back.appendChild(h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Leave workout' },
        h('h3', null, 'Leave this workout?'),
        h('p', { class: 'muted' }, 'You can save it and carry on later. Logged sets are kept either way until you discard.'),
        h('div', { class: 'stack' },
          h('button', { class: 'btn primary', onclick: function () { save(); back.remove(); F.go('home'); } }, 'Save and leave'),
          h('button', { class: 'btn danger', onclick: function () { back.remove(); F.store.setDraft(null); F.go('home'); } }, 'Discard workout'),
          h('button', { class: 'btn ghost', onclick: function () { back.remove(); } }, 'Keep training'))));
      document.body.appendChild(back);
    }

    root.appendChild(h('div', { class: 'session-top' },
      h('div', { class: 'row between gap' },
        h('div', { class: 'grow' }, h('strong', { class: 'sname' }, S.name), h('div', { class: 'row gap center' }, F.icon('clock', 16), elapsedEl, progLabel)),
        h('button', { class: 'btn small ghost', onclick: exitSheet }, 'Leave')),
      h('div', { class: 'bar' }, barFill)));
    root.appendChild(body);
    restBox.appendChild(h('div', { class: 'row between gap center' },
      h('div', { class: 'rest-left' }, h('div', { class: 'eyebrow' }, 'Rest'), restTime),
      h('div', { class: 'row gap center' }, restBtn,
        h('button', { class: 'btn small ghost', onclick: addRest }, '+15 s'),
        h('button', { class: 'icon-btn', 'aria-label': 'Reset rest timer', onclick: resetRest }, F.icon('reset', 18)))));
    restBox.appendChild(h('div', { class: 'rest-bar' }, restFill));
    root.appendChild(restBox);
    document.body.appendChild(restOv);
    render();
    paintProgress();
    elapsedEl.textContent = F.fmtDur((Date.now() - S.startedAt) / 1000);
    return root;
  };

  /* ---------- summary and session detail ---------- */
  function summary(session, opts) {
    var p = F.store.get().profile, unit = p.units.w;
    var all = F.store.get().sessions;
    var prior = all.filter(function (s) { return s.endedAt < session.endedAt; });
    var stats = F.sessionStats(session);
    var prs = F.computePRs(session, prior);
    var root = h('div', { class: 'stack lg' });
    if (opts.fresh) setTimeout(function () { if (F.sfx) F.sfx(prs && prs.length ? 'pr' : 'finish'); setTimeout(function () { if (F.sfx && prs && prs.length) F.sfx('finish'); }, 900); F.confetti(document.getElementById('view'), { big: true }); }, 250);
    root.appendChild(F.pageHead(opts.fresh ? 'Workout complete' : session.name, opts.fresh ? session.name : F.fmtDate(session.endedAt), opts.fresh ? null : function () { F.go('history'); }));
    root.appendChild(h('div', { class: 'tiles' },
      F.tile(F.fmtDur(session.durationSec), 'Duration'),
      F.tile(String(stats.sets), 'Sets completed'),
      F.tile(String(stats.exercises.length), 'Exercises'),
      F.tile(stats.volume ? Math.round(F.units.kgToDisp(stats.volume, unit)).toLocaleString() + ' ' + unit : '-', 'Total weight lifted')));

    var prCard = h('div', { class: 'card stack' }, h('h3', null, 'Personal records'));
    var realPrs = prs.filter(function (x) { return x.kind === 'pr'; }), firsts = prs.filter(function (x) { return x.kind === 'first'; });
    if (realPrs.length) prCard.appendChild(h('ul', { class: 'bullets good' }, realPrs.map(function (x) { return h('li', null, x.text); })));
    else prCard.appendChild(h('p', { class: 'muted' }, 'No new personal records this time. That is normal. Records come from steady training.'));
    if (firsts.length) {
      prCard.appendChild(h('p', { class: 'muted' }, 'First time logging these, so they set your starting point:'));
      prCard.appendChild(h('ul', { class: 'bullets' }, firsts.map(function (x) { return h('li', null, x.text); })));
    }
    root.appendChild(prCard);

    if (opts.fresh) {
      var feelBox = h('div', { class: 'card stack' }, h('h3', null, 'How did it feel?'),
        h('p', { class: 'muted' }, 'This tunes your next weight suggestions.'));
      var row = h('div', { class: 'row gap wrap' });
      [['easy', 'Too easy'], ['right', 'About right'], ['hard', 'Very hard']].forEach(function (f) {
        var b = h('button', { class: 'chip' + (session.feel === f[0] ? ' on' : ''), 'aria-pressed': session.feel === f[0] ? 'true' : 'false', onclick: function () {
          var ok = F.commit(function (s) { var t = s.sessions.filter(function (x) { return x.id === session.id; })[0]; if (t) t.feel = f[0]; });
          if (ok) { session.feel = f[0]; Array.prototype.forEach.call(row.children, function (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); F.toast('Saved.'); }
        } }, f[1]);
        row.appendChild(b);
      });
      feelBox.appendChild(row);
      root.appendChild(feelBox);
    }

    var prev = null;
    all.slice().sort(function (a, b) { return b.endedAt - a.endedAt; }).forEach(function (s) { if (!prev && s.endedAt < session.endedAt && s.workoutId === session.workoutId) prev = s; });
    var detail = h('div', { class: 'card stack' }, h('h3', null, 'Sets'));
    stats.exercises.forEach(function (id) {
      var ex = F.EX[id];
      var sets = session.sets.filter(function (s) { return s.exId === id && s.done; });
      var line = sets.map(function (s) { return (s.weight ? F.units.kgToDisp(s.weight, unit) + ' ' + unit + ' × ' : '') + s.reps; }).join('  ·  ');
      var cmp = '';
      if (prev) {
        var ps = prev.sets.filter(function (s) { return s.exId === id; });
        if (ps.length) {
          var a = Math.max.apply(null, sets.map(function (s) { return s.weight; })), b = Math.max.apply(null, ps.map(function (s) { return s.weight; }));
          if (a > 0 || b > 0) cmp = a > b ? 'Heavier than last time (+' + F.units.kgToDisp(a - b, unit) + ' ' + unit + ')' : a < b ? 'Lighter than last time' : 'Same top weight as last time';
          else {
            var ra = sets.reduce(function (t, s) { return t + s.reps; }, 0), rb = ps.reduce(function (t, s) { return t + s.reps; }, 0);
            cmp = ra > rb ? 'More total reps than last time (+' + (ra - rb) + ')' : ra < rb ? 'Fewer total reps than last time' : 'Same total reps as last time';
          }
        }
      }
      detail.appendChild(h('div', { class: 'kv col' }, h('button', { class: 'link-btn', onclick: function () { F.go('exercise', { id: id, back: { name: opts.fresh ? 'sessionsummary' : 'sessiondetail', params: { id: session.id, fresh: opts.fresh } } }); } }, ex.name),
        h('span', null, line), cmp ? h('span', { class: 'muted' }, cmp) : null));
    });
    root.appendChild(detail);

    var actions = h('div', { class: 'row gap wrap' },
      h('button', { class: 'btn primary', onclick: function () { F.go('home'); } }, 'Done'),
      h('button', { class: 'btn ghost', onclick: function () { F.go('history'); } }, 'All workouts'));
    if (!opts.fresh) {
      actions.appendChild(h('button', { class: 'btn danger ghost', onclick: function () {
        F.confirmSheet('Delete this workout?', 'It is removed from your history and progress charts.', 'Delete', function () {
          F.commit(function (s) { s.sessions = s.sessions.filter(function (x) { return x.id !== session.id; }); }, 'Workout deleted.');
          F.go('history');
        }, true);
      } }, 'Delete'));
    }
    root.appendChild(actions);
    return root;
  }

  F.views.sessionsummary = function (params) {
    var s = F.store.get().sessions.filter(function (x) { return x.id === params.id; })[0];
    if (!s) return F.emptyState('Workout not found', 'It may have been deleted.', 'Back to history', function () { F.go('history'); });
    return summary(s, { fresh: !!params.fresh });
  };
  F.views.sessiondetail = function (params) { return F.views.sessionsummary({ id: params.id, fresh: false }); };

  F.views.history = function () {
    var sessions = F.store.get().sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; });
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Workout history', sessions.length + ' saved', function () { F.go('progress'); }));
    if (!sessions.length) {
      root.appendChild(F.emptyState('No workouts yet', 'Finish a workout and it will be saved here.', 'Go to workouts', function () { F.go('workouts'); }));
      return root;
    }
    sessions.forEach(function (s) {
      var stats = F.sessionStats(s);
      root.appendChild(h('button', { class: 'card lib-row', onclick: function () { F.go('sessiondetail', { id: s.id }); } },
        h('div', { class: 'grow stack tight' }, h('strong', null, s.name), h('span', { class: 'muted' }, F.fmtDate(s.endedAt) + '  ·  ' + F.fmtDur(s.durationSec) + '  ·  ' + stats.sets + ' sets')),
        F.icon('next', 18)));
    });
    return root;
  };
})();
