/* Progress: consistency, lifting performance, body measurements and milestones.
   Only recorded data is shown. Nothing here promises a rate of change. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var pv = { range: 30, exId: null };

  var RANGES = [[7, 'Last week'], [30, 'Last month'], [90, 'Three months'], [0, 'All time']];

  function sinceTs() { return pv.range ? Date.now() - pv.range * 86400000 : 0; }

  function weeklyBars(sessions) {
    var weeks = [];
    var cur = F.startOfWeek();
    var span = pv.range ? Math.max(1, Math.ceil(pv.range / 7)) : 12;
    for (var i = span - 1; i >= 0; i--) {
      var d = new Date(cur); d.setDate(d.getDate() - i * 7);
      weeks.push({ start: d.getTime(), count: 0, label: F.fmtShort(d.getTime()) });
    }
    sessions.forEach(function (s) {
      for (var k = weeks.length - 1; k >= 0; k--) { if (s.endedAt >= weeks[k].start) { weeks[k].count++; break; } }
    });
    return weeks;
  }

  function feedback(sessions, planned) {
    var st = F.store.get();
    if (!st.sessions.length) return 'Log your first workout to start building your history.';
    var n = sessions.length;
    var weeks = pv.range ? pv.range / 7 : null;
    var lines = [];
    if (pv.range) {
      lines.push('You completed ' + n + ' workout' + (n === 1 ? '' : 's') + ' in this period' + (planned && weeks >= 1 ? ', against about ' + Math.round(planned * weeks) + ' planned.' : '.'));
    } else lines.push('You have completed ' + n + ' workout' + (n === 1 ? '' : 's') + ' in total.');
    var streak = F.streakWeeks();
    if (streak >= 2) lines.push('You have trained in ' + streak + ' weeks in a row.');
    return lines.join(' ') + ' Progress in strength and muscle is slow and uneven, so look at the trend over several weeks instead of single sessions.';
  }

  F.views.progress = function (params) {
    var st = F.store.get(), p = st.profile, unit = p.units.w;
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Progress', 'What your training has produced so far'));
    if (F.heatmapCard) root.appendChild(F.heatmapCard());
    root.appendChild(h('button', { class: 'card link-card', onclick: function () { F.go('records'); } }, h('span', { class: 'me-ic' }, F.icon('trophy', 20)), h('div', { class: 'grow stack tight' }, h('strong', null, 'Personal records'), h('span', { class: 'muted small' }, 'Your best lifts and rep counts')), F.icon('next', 18)));

    if (!st.sessions.length) {
      root.appendChild(F.svEmpty('chart', 'No workouts logged yet',
        'Finish your first workout and this page fills with your real numbers: sessions, sets, training time, strength trends and personal records.',
        st.program ? 'Go to today\u2019s workout' : 'Build my plan', function () { F.go(st.program ? 'workouts' : 'generating', st.program ? undefined : { program: true }); }));
    }
    if (st.sessions.length) root.appendChild(h('div', { class: 'row gap wrap' }, RANGES.map(function (r) {
      return h('button', { class: 'chip' + (pv.range === r[0] ? ' on' : ''), 'aria-pressed': pv.range === r[0] ? 'true' : 'false', onclick: function () { pv.range = r[0]; F.go('progress'); } }, r[1]);
    })));

    var since = sinceTs();
    var sessions = st.sessions.filter(function (s) { return s.endedAt >= since; });
    var planned = st.program ? st.program.workouts.length : 0;

    /* summary */
    if (st.sessions.length) root.appendChild(h('div', { class: 'tiles' },
      F.tile(String(sessions.length), 'Workouts'),
      F.tile(String(F.streakWeeks()), 'Week streak'),
      F.tile(String(sessions.reduce(function (t, s) { return t + F.sessionStats(s).sets; }, 0)), 'Sets'),
      F.tile(F.fmtDur(sessions.reduce(function (t, s) { return t + s.durationSec; }, 0)), 'Time training')));
    if (st.sessions.length) root.appendChild(h('div', { class: 'card' }, h('p', null, feedback(sessions, planned))));
    root.appendChild(F.reviewCard());

    /* consistency */
    var consistency = h('div', { class: 'card stack' }, h('h3', null, 'Training consistency'), h('p', { class: 'muted' }, 'Workouts completed each week.'));
    if (st.sessions.length) consistency.appendChild(F.barChart(weeklyBars(sessions).map(function (w, i, a) { return { label: w.label, value: w.count, highlight: i === a.length - 1 }; }), { target: planned || 0, label: 'Workouts per week' }));
    else consistency.appendChild(h('p', { class: 'muted' }, 'Nothing to chart yet.'));
    if (st.sessions.length) { root.appendChild(consistency); root.appendChild(F.volumeCard('done')); }

    /* lifting */
    var ids = [];
    st.sessions.forEach(function (s) { s.sets.forEach(function (x) { if (x.done && ids.indexOf(x.exId) === -1) ids.push(x.exId); }); });
    ids.sort(function (a, b) { return F.EX[a].name < F.EX[b].name ? -1 : 1; });
    var lift = h('div', { class: 'card stack' }, h('h3', null, 'Exercise performance'));
    if (!ids.length) lift.appendChild(h('p', { class: 'muted' }, 'Log sets in workout mode and your weights and reps will be charted here.'));
    else {
      if (!pv.exId || ids.indexOf(pv.exId) === -1) pv.exId = ids[0];
      lift.appendChild(h('select', { id: 'prog-ex', 'aria-label': 'Exercise', onchange: function (e) { pv.exId = e.target.value; F.go('progress'); } },
        ids.map(function (id) { return h('option', { value: id, selected: id === pv.exId }, F.EX[id].name); })));
      var weighted = false;
      var pts = [];
      st.sessions.filter(function (s) { return s.endedAt >= since; }).sort(function (a, b) { return a.endedAt - b.endedAt; }).forEach(function (s) {
        var sets = s.sets.filter(function (x) { return x.exId === pv.exId && x.done && x.reps > 0; });
        if (!sets.length) return;
        var anyW = sets.some(function (x) { return x.weight > 0; });
        if (anyW) {
          weighted = true;
          var best = sets.reduce(function (a, b) { return F.est1RM(b.weight, b.reps) > F.est1RM(a.weight, a.reps) ? b : a; });
          pts.push({ x: s.endedAt, y: Math.round(F.units.kgToDisp(F.est1RM(best.weight, best.reps), unit) * 10) / 10, label: F.fmtDate(s.endedAt) });
        } else {
          pts.push({ x: s.endedAt, y: Math.max.apply(null, sets.map(function (x) { return x.reps; })), label: F.fmtDate(s.endedAt) });
        }
      });
      if (!pts.length) lift.appendChild(h('p', { class: 'muted' }, 'No sets for this exercise in the selected period.'));
      else {
        lift.appendChild(h('p', { class: 'muted' }, weighted ? 'Estimated one-rep max per session (' + unit + '), worked out from your best set. It is an estimate, not a tested max.' : 'Most reps in a single set per session.'));
        lift.appendChild(F.lineChart(pts, { unit: weighted ? unit : 'reps', label: F.EX[pv.exId].name + ' performance' }));
        if (pts.length === 1) lift.appendChild(h('p', { class: 'muted' }, 'One session so far. A trend appears after a few more.'));
      }
    }
    root.appendChild(lift);

    /* personal records */
    var prs = [];
    ids.forEach(function (id) {
      var best = null;
      st.sessions.forEach(function (s) {
        s.sets.forEach(function (x) {
          if (x.exId !== id || !x.done || x.reps < 1) return;
          var score = x.weight > 0 ? F.est1RM(x.weight, x.reps) : x.reps;
          if (!best || score > best.score) best = { score: score, set: x, ts: s.endedAt };
        });
      });
      if (best) prs.push({ id: id, best: best });
    });
    prs.sort(function (a, b) { return b.best.ts - a.best.ts; });
    var prCard = h('div', { class: 'card stack' }, h('h3', null, 'Personal bests'));
    if (!prs.length) prCard.appendChild(h('p', { class: 'muted' }, 'Your best set for each exercise will be listed here.'));
    prs.slice(0, 12).forEach(function (r) {
      var x = r.best.set;
      prCard.appendChild(h('div', { class: 'kv' }, h('span', null, F.EX[r.id].name), h('strong', null, (x.weight > 0 ? F.fmtW(x.weight) + ' × ' : '') + x.reps + (F.EX[r.id].timed ? ' s' : '') + '  ·  ' + F.fmtShort(r.best.ts))));
    });
    root.appendChild(prCard);

    /* body measurements */
    root.appendChild(measurements(params));

    /* milestones */
    var ms = milestones();
    var mCard = h('div', { class: 'card stack' }, h('h3', null, 'Milestones'));
    mCard.appendChild(h('div', { class: 'row gap wrap' }, ms.map(function (m) { return h('span', { class: 'badge' + (m.done ? ' on' : '') }, (m.done ? '✓ ' : '') + m.label); })));
    mCard.appendChild(h('p', { class: 'muted small' }, 'Milestones are worked out from your logged workouts. Rest days count as training too.'));
    root.appendChild(mCard);

    root.appendChild(h('div', null, h('button', { class: 'btn', onclick: function () { F.go('history'); } }, F.icon('clock', 18), 'Review all workouts')));
    return root;
  };

  function milestones() {
    var st = F.store.get();
    var n = st.sessions.length;
    var anyPR = st.sessions.some(function (s) {
      var prior = st.sessions.filter(function (x) { return x.endedAt < s.endedAt; });
      return F.computePRs(s, prior).some(function (r) { return r.kind === 'pr'; });
    });
    var planned = st.program ? st.program.workouts.length : 0;
    var fullWeek = false;
    if (planned) {
      var byWeek = {};
      st.sessions.forEach(function (s) { var k = F.startOfWeek(s.endedAt).getTime(); byWeek[k] = (byWeek[k] || 0) + 1; });
      fullWeek = Object.keys(byWeek).some(function (k) { return byWeek[k] >= planned; });
    }
    return [
      { label: 'First workout', done: n >= 1 },
      { label: 'A full planned week', done: fullWeek },
      { label: '10 workouts', done: n >= 10 },
      { label: 'First personal record', done: anyPR },
      { label: '4-week streak', done: F.streakWeeks() >= 4 },
      { label: '25 workouts', done: n >= 25 }
    ];
  }

  function measurements(params) {
    var st = F.store.get(), p = st.profile, unit = p.units.w;
    var card = h('div', { class: 'card stack', id: 'measure' }, h('h3', null, 'Body measurements'),
      h('p', { class: 'muted' }, 'Optional and private to your account. Measurements and photos tell a different story from training numbers, so track them only if it helps you.'));
    var list = st.measurements.slice().sort(function (a, b) { return a.ts - b.ts; });
    var wPts = list.filter(function (m) { return m.weightKg; }).filter(function (m) { return !pv.range || m.ts >= sinceTs(); }).map(function (m) { return { x: m.ts, y: F.units.kgToDisp(m.weightKg, unit), label: F.fmtDate(m.ts) }; });
    if (wPts.length) {
      card.appendChild(h('p', { class: 'eyebrow' }, 'Body weight (' + unit + ')'));
      card.appendChild(F.lineChart(wPts, { unit: unit, label: 'Body weight' }));
    }
    var fields = [['weight', 'Weight (' + unit + ')'], ['waist', 'Waist (cm)'], ['chest', 'Chest (cm)'], ['arm', 'Arm (cm)'], ['thigh', 'Thigh (cm)']];
    var inputs = {};
    var form = h('form', { class: 'stack', onsubmit: function (e) {
      e.preventDefault();
      var m = { id: F.store.uid(), ts: Date.now() }, any = false, bad = '';
      fields.forEach(function (f) {
        var v = inputs[f[0]].value;
        if (v === '' || bad) return;
        var n = parseFloat(v);
        bad = F.check.measure(f[0], n, unit);
        if (bad) { inputs[f[0]].focus(); return; }
        any = true;
        if (f[0] === 'weight') m.weightKg = Math.round(F.units.dispToKg(n, unit) * 10) / 10; else m[f[0]] = Math.round(n * 10) / 10;
      });
      if (bad) { F.toast(bad, 'error'); return; }
      if (!any) { F.toast('Enter at least one measurement.', 'error'); return; }
      if (F.commit(function (s) { s.measurements.push(m); }, 'Measurement saved.')) F.go('progress');
    } },
      h('div', { class: 'grid3' }, fields.map(function (f) {
        var rg = f[0] === 'weight' ? (unit === 'lb' ? [67, 551] : [30, 250]) : F.LIM.measure[f[0]];
        inputs[f[0]] = h('input', { id: 'm-' + f[0], type: 'number', inputmode: 'decimal', step: 0.1, min: rg[0], max: rg[1], placeholder: '-' });
        F.watchField(inputs[f[0]], function () { var v = inputs[f[0]].value; return v === '' ? '' : F.check.measure(f[0], parseFloat(v), unit); });
        return h('div', { class: 'field' }, h('label', { class: 'label', for: 'm-' + f[0] }, f[1]), inputs[f[0]], h('div', { class: 'ferr', role: 'alert', hidden: true }));
      })),
      h('div', null, h('button', { type: 'submit', class: 'btn primary' }, 'Save today\'s measurements')));
    card.appendChild(form);
    if (list.length) {
      card.appendChild(h('div', { class: 'list' }, list.slice().reverse().slice(0, 6).map(function (m) {
        var bits = [];
        if (m.weightKg) bits.push(F.fmtW(m.weightKg));
        ['waist', 'chest', 'arm', 'thigh'].forEach(function (k) { if (m[k]) bits.push(F.cap(k) + ' ' + m[k] + ' cm'); });
        return h('div', { class: 'li' }, h('span', { class: 'grow' }, F.fmtDate(m.ts) + ': ' + bits.join(', ')),
          h('button', { class: 'icon-btn', 'aria-label': 'Delete entry', onclick: function () { F.commit(function (s) { s.measurements = s.measurements.filter(function (x) { return x.id !== m.id; }); }, 'Entry deleted.'); F.go('progress'); } }, F.icon('x', 18)));
      })));
    }
    if (params && params.focus === 'measure') setTimeout(function () { var el = document.getElementById('measure'); if (el) el.scrollIntoView(); }, 0);
    return card;
  }
})();
