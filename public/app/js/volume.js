/* Training volume per muscle: how many hard sets each muscle gets in a week.
   A rough, widely used guide is about 10 to 20 sets per muscle per week for growth
   (about 6 to 12 for beginners). Shown for the plan and for what was really done. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  /* kind: 'plan' counts planned sets, 'done' counts sets logged in the last 7 days. */
  F.muscleSets = function (kind) {
    var st = F.store.get(), out = {};
    Object.keys(F.MUSCLE_LABEL).forEach(function (m) { out[m] = 0; });
    if (kind === 'plan') {
      if (!st.program) return out;
      st.program.workouts.forEach(function (w) { w.exercises.forEach(function (e) { var ex = F.EX[e.exId]; if (ex && out[ex.m] != null) out[ex.m] += e.sets; }); });
    } else {
      var since = Date.now() - 7 * 864e5;
      st.sessions.forEach(function (s) {
        if (s.endedAt < since) return;
        s.sets.forEach(function (x) { var ex = F.EX[x.exId]; if (x.done && ex && out[ex.m] != null) out[ex.m]++; });
      });
    }
    return out;
  };

  function band(p) {
    var beginner = p && (p.experience === 'beginner' || (F.effExp && F.effExp(p) === 'beginner'));
    return beginner ? [6, 12] : [10, 20];
  }

  F.volumeCard = function (kind) {
    var st = F.store.get(), p = st.profile;
    var sets = F.muscleSets(kind), b = band(p), max = Math.max(b[1] + 4, 1);
    var any = Object.keys(sets).some(function (m) { return sets[m] > 0; });
    var title = kind === 'plan' ? 'Plan balance' : 'Weekly volume';
    var sub = kind === 'plan'
      ? 'Hard sets per muscle in one week of your plan. The green zone is ' + b[0] + ' to ' + b[1] + ' sets, a common range for steady growth.'
      : 'Sets you completed in the last 7 days. The green zone is ' + b[0] + ' to ' + b[1] + ' sets per muscle.';
    var card = h('div', { class: 'card stack vol-card' }, h('h3', null, title), h('p', { class: 'muted' }, sub));
    if (!any) { card.appendChild(h('p', { class: 'muted' }, kind === 'plan' ? 'No plan yet.' : 'Finish a workout and your weekly volume shows up here.')); return card; }
    var low = [], high = [], planned = kind === 'done' ? F.muscleSets('plan') : null, inZone = 0;
    Object.keys(F.MUSCLE_LABEL).forEach(function (m, i) {
      var n = sets[m];
      var state = n === 0 ? 'none' : n < b[0] ? 'low' : n > b[1] ? 'high' : 'ok';
      if (n >= b[0] && n <= b[1]) inZone++;
      if (n < b[0] && m !== 'traps' && m !== 'forearms' && (kind === 'plan' || planned[m] >= b[0])) low.push(F.MUSCLE_LABEL[m]);
      if (n > b[1]) high.push(F.MUSCLE_LABEL[m]);
      var fill = h('span', { class: 'vol-fill ' + state, style: 'width:' + Math.min(100, Math.round(n / max * 100)) + '%;animation-delay:' + (i * 60) + 'ms' });
      card.appendChild(h('div', { class: 'vol-row', style: 'animation-delay:' + (i * 40) + 'ms' },
        h('span', { class: 'vol-name' }, F.MUSCLE_LABEL[m]),
        h('span', { class: 'vol-bar', role: 'img', 'aria-label': F.MUSCLE_LABEL[m] + ': ' + n + ' sets' },
          h('span', { class: 'vol-zone', style: 'left:' + (b[0] / max * 100) + '%;width:' + ((b[1] - b[0]) / max * 100) + '%' }), fill),
        h('span', { class: 'vol-n' }, String(n))));
    });
    var tip = [];
    if (low.length && kind === 'plan') tip.push(low.slice(0, 4).join(', ') + (low.length > 4 ? ' and more' : '') + ' get fewer than ' + b[0] + ' sets a week. Add a set or two on a training day, or add a day, if you want them to grow faster.');
    if (high.length) tip.push(high.join(', ') + ' are above ' + b[1] + ' sets. That is a lot, so watch your recovery and sleep.');
    if (low.length && kind === 'done') tip.push(inZone ? inZone + ' muscle' + (inZone === 1 ? ' is' : 's are') + ' in the green zone. ' : '', 'Still building: ' + low.slice(0, 5).join(', ') + '. Finishing this week\'s planned sessions gets them there.');
    if (!tip.length) tip.push(kind === 'plan' ? 'Your plan covers every muscle in a sensible range.' : 'Your volume is in a good range. Keep the quality of each set high.');
    card.appendChild(h('p', { class: 'cue' }, tip.join(' ')));
    card.appendChild(h('p', { class: 'muted small' }, 'A rough guide from training research, not a rule. Sleep, food and effort matter as much as the number.'));
    return card;
  };
})();
