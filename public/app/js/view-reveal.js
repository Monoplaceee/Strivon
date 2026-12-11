/* Plan reveal: the first look at the finished program. Everything shown here is read from the saved plan and profile. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  F.views.reveal = function () {
    var st = F.store.get(), p = st.profile, prog = st.program;
    var root = h('div', { class: 'ob2' });
    root.appendChild(F.obDefs());
    root.appendChild(h('div', { class: 'ob2-bg', 'aria-hidden': 'true' }));
    if (!p || !prog || !prog.workouts || !prog.workouts.length) {
      root.appendChild(h('div', { class: 'rev2' }, h('div', { class: 'rev2-hero' }, h('h1', null, 'No plan yet'), h('p', null, 'Your plan is not ready. Go to your dashboard to build one.')),
        h('button', { type: 'button', class: 'ob2-go', onclick: function () { F.go('home'); } }, 'Go to my dashboard')));
      return root;
    }
    var wrap = h('div', { class: 'rev2' });
    var first = prog.workouts[0], trainDays = {};
    prog.workouts.forEach(function (w) { trainDays[w.dayIdx] = w; });

    wrap.appendChild(h('div', { class: 'rev2-hero' },
      h('small', null, prog.source === 'ai' ? 'Designed by AI from your answers' : 'Built from your answers'),
      h('h1', null, (p.name ? p.name + ', your' : 'Your') + ' plan is ready'),
      h('p', null, prog.workouts.length + ' workouts a week · ' + (p.duration >= 75 ? '75+' : p.duration) + ' minutes each')));

    wrap.appendChild(h('div', { class: 'rev2-week ob2-rise', role: 'list', 'aria-label': 'Weekly schedule' }, F.DAY_NAMES.map(function (n, i) { return h('div', { class: trainDays[i] ? 'on' : '', role: 'listitem', 'aria-label': n + (trainDays[i] ? ': ' + trainDays[i].name : ': rest') }, n); })));

    var pills = h('div', { class: 'rev2-pills ob2-rise' });
    var mix = prog.mix || (F.programMix ? F.programMix(prog) : null);
    if (mix) { var parts = []; if (mix.weights >= 5) parts.push(mix.weights + '% weights'); if (mix.cali >= 5) parts.push(mix.cali + '% bodyweight'); if (mix.cond >= 5) parts.push(mix.cond + '% conditioning'); if (parts.length) pills.appendChild(h('span', null, parts.join(' · '))); }
    pills.appendChild(h('span', null, 'Equipment: ' + ((p.equipment || []).length ? p.equipment.map(function (k) { return F.EQUIP_LABEL[k] || k; }).join(', ') : 'bodyweight only')));
    if (p.trainType) pills.appendChild(h('span', null, { weights: 'Weight training', calisthenics: 'Calisthenics', hybrid: 'Hybrid training', athletic: 'Athletic training' }[p.trainType]));
    wrap.appendChild(pills);
    if (prog.mixNote) wrap.appendChild(h('p', { class: 'ob2-note ob2-rise' }, prog.mixNote));

    prog.workouts.slice(0, 3).forEach(function (w, i) {
      var card = h('div', { class: 'rev2-card' }); card.style.setProperty('--i', i);
      card.appendChild(h('h3', null, w.name));
      card.appendChild(h('p', { class: 'm' }, F.DAY_NAMES[w.dayIdx] + (w.focus ? ' · ' + w.focus : '')));
      w.exercises.forEach(function (e) {
        var ex = F.EX[e.exId]; if (!ex) return;
        var how = e.note || ex.tech || '';
        card.appendChild(h('div', { class: 'rev2-ex' }, h('b', null, ex.name), h('span', null, e.sets + ' × ' + e.reps + (e.rest ? ' · ' + e.rest + 's rest' : '')), how ? h('small', null, how) : null));
      });
      wrap.appendChild(card);
    });
    if (prog.workouts.length > 3) wrap.appendChild(h('p', { class: 'ob2-note' }, '+ ' + (prog.workouts.length - 3) + ' more workouts in your full plan.'));
    if (prog.progression) wrap.appendChild(h('p', { class: 'ob2-note' }, 'Week by week: ' + (Array.isArray(prog.progression) ? prog.progression[0] : prog.progression)));

    root.appendChild(wrap);
    root.appendChild(h('div', { class: 'ob2-foot' },
      h('button', { type: 'button', class: 'ob2-go', onclick: function () { F.store.setDraft && F.store.setDraft(null); F.go('session', { workoutId: first.id }); } }, 'START YOUR FIRST WORKOUT'),
      h('button', { type: 'button', class: 'ob2-skip', onclick: function () { F.go('workouts'); } }, 'VIEW MY FULL PLAN'),
      h('button', { type: 'button', class: 'ob2-skip', onclick: function () { F.go('home'); } }, 'Go to my dashboard')));
    return root;
  };
})();
