/* Profile: who you are and how you are doing. Editing and account actions live in Settings. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function stat(big, small, icon) {
    return h('div', { class: 'me-stat' }, h('span', { class: 'me-ic' }, F.icon(icon, 18)), h('strong', /^\d+$/.test(big) ? { 'data-count': big } : null, big), h('span', { class: 'muted small' }, small));
  }
  function row(label, value) { return h('div', { class: 'kv' }, h('span', null, label), h('strong', null, value)); }

  F.views.profile = function () {
    var st = F.store.get(), p = st.profile, u = p.units || { w: 'kg', h: 'cm' };
    var xi = F.xpInfo();
    var totalSets = 0, totalSec = 0;
    st.sessions.forEach(function (s) { totalSec += s.durationSec || 0; s.sets.forEach(function (x) { if (x.done) totalSets++; }); });
    var root = h('div', { class: 'stack lg' });

    root.appendChild(h('div', { class: 'page-head' },
      h('div', { class: 'grow' }, h('h1', null, 'Profile')),
      h('button', { class: 'btn small', 'aria-label': 'Settings', onclick: function () { F.go('settings'); } }, F.icon('gear', 18), 'Settings')));

    /* identity */
    root.appendChild(h('div', { class: 'card me-hero stack' },
      h('div', { class: 'row gap center' },
        h('span', { class: 'avatar xl' }, (p.name || '?').charAt(0).toUpperCase()),
        h('div', { class: 'grow stack tight' }, h('h2', null, p.name),
          h('div', { class: 'row gap wrap' }, h('span', { class: 'pill accent' }, F.goalLabel(p.primaryGoal)), h('span', { class: 'pill' }, F.cap(p.experience))),
          F.auth && F.auth.email() ? h('span', { class: 'muted small' }, F.auth.email()) : null)),
      h('button', { class: 'lvl-row', onclick: function () { F.go('achievements'); } },
        h('div', { class: 'row between' }, h('strong', null, xi.title + '  ·  Level ' + xi.level), h('span', { class: 'muted small' }, xi.xp + ' XP')),
        h('div', { class: 'xpbar' }, h('span', { style: 'width:' + Math.round(xi.pct * 100) + '%' })),
        h('span', { class: 'muted small' }, xi.toNext + ' XP to level ' + (xi.level + 1)))));

    /* numbers */
    root.appendChild(h('div', { class: 'me-stats' },
      stat(String(st.sessions.length), 'Workouts', 'dumbbell'),
      stat(String(F.dayStreak ? F.dayStreak() : 0), 'Day streak', 'bolt'),
      stat(String(F.streakWeeks()), 'Week streak', 'clock'),
      stat(String(xi.xp), 'Total XP', 'star'),
      stat(Object.keys(st.badges || {}).length + '/' + F.BADGES.length, 'Badges', 'trophy'),
      stat(String(totalSets), 'Sets done', 'check'),
      stat(F.fmtDur(totalSec), 'Time trained', 'clock'),
      stat('L' + xi.level, xi.title, 'trophy')));

    /* ongoing daily streaks */
    if (F.streakCard) root.appendChild(F.streakCard());

    /* about */
    var d = (p.days || []).slice().sort(function (a, b) { return a - b; }).map(function (i) { return F.DAY_NAMES[i]; }).join(' ');
    var eq = (p.equipment || []).length ? (p.equipment.length + ' item' + (p.equipment.length === 1 ? '' : 's')) : 'Bodyweight only';
    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'About you'),
      h('div', { class: 'kv-grid' },
        row('Age', p.age ? String(p.age) : 'Not set'),
        row('Height', p.heightCm ? (u.h === 'ft' ? (function (x) { return x.ft + ' ft ' + x.inch + ' in'; })(F.units.cmToFtIn(p.heightCm)) : Math.round(p.heightCm) + ' cm') : 'Not set'),
        row('Weight', p.weightKg ? F.fmtW(p.weightKg) : 'Not set'),
        row('Trains', p.location === 'gym' ? 'At the gym' : p.location === 'home' ? 'At home' : F.cap(p.location || 'Anywhere')),
        row('Days', d || 'Not set'),
        row('Session', (p.duration || 45) + ' min'),
        row('Equipment', eq)),
      h('div', null, h('button', { class: 'btn small ghost', onclick: function () { F.go('settings', { open: 'basic' }); } }, 'Edit your information'))));

    /* body trend */
    var ms = st.measurements.filter(function (m) { return m.weightKg; }).sort(function (a, b) { return a.ts - b.ts; });
    var body = h('div', { class: 'card stack' }, h('h3', null, 'Body'));
    if (ms.length >= 2) {
      var diff = ms[ms.length - 1].weightKg - ms[0].weightKg;
      body.appendChild(h('div', { class: 'tiles' }, F.tile(F.fmtW(ms[ms.length - 1].weightKg), 'Latest weight'), F.tile((diff > 0 ? '+' : '') + F.units.kgToDisp(diff, u.w) + ' ' + u.w, 'Since ' + F.fmtShort(ms[0].ts))));
    } else body.appendChild(h('p', { class: 'muted' }, ms.length ? 'Add one more entry to see your trend.' : 'Record your weight to see how it changes over time.'));
    body.appendChild(h('div', null, h('button', { class: 'btn small', onclick: function () { F.go('progress', { focus: 'measure' }); } }, F.icon('ruler', 16), 'Record measurements')));
    root.appendChild(body);

    /* recent badges */
    var got = Object.keys(st.badges || {}).map(function (id) { return { id: id, ts: st.badges[id] }; }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 4);
    var bc = h('div', { class: 'card stack' }, h('div', { class: 'row between center' }, h('h3', null, 'Latest badges'), h('button', { class: 'link-btn small', onclick: function () { F.go('achievements'); } }, 'See all')));
    if (got.length) bc.appendChild(h('div', { class: 'row gap wrap' }, got.map(function (g) {
      var b = F.BADGES.filter(function (x) { return x[0] === g.id; })[0]; if (!b) return null;
      return h('div', { class: 'mini-badge ' + b[5] }, h('span', { class: 'b-ic' }, F.icon(b[4], 18)), h('span', null, b[1]));
    })));
    else bc.appendChild(h('p', { class: 'muted' }, 'Finish a workout to earn your first badge.'));
    root.appendChild(bc);

    root.appendChild(h('p', { class: 'muted small' }, 'STRIVON gives general training and nutrition guidance, not medical advice. Stop any exercise that causes sharp or lasting pain and speak to a doctor or physiotherapist.'));
    return root;
  };
})();
