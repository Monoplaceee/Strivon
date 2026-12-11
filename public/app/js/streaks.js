/* Ongoing daily streaks. A streak is the number of days in a row you did the thing, counted back from today.
   If today is not done yet, the streak stays alive until the day ends (it is counted from yesterday).
   Everything is worked out from data the app already saves. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function daySets() {
    var st = F.store.get(), p = st.profile || {}, S = st.settings || {};
    var train = {}, water = {}, fuel = {}, sleep = {}, any = {}, full = {};
    /* a workout counts on the day it started AND the day it ended, so one that runs past midnight never breaks a streak */
    st.sessions.forEach(function (s) {
      train[F.dateKey(new Date(s.endedAt))] = 1;
      if (s.startedAt) train[F.dateKey(new Date(s.startedAt))] = 1;
    });
    Object.keys(S.challenges || {}).forEach(function (k) { var x = S.challenges[k]; if (x && x.log) Object.keys(x.log).forEach(function (d) { if (x.log[d]) train[x.log[d]] = 1; }); });
    var goal = 8; try { goal = F.waterGoal(p); } catch (e) { /* default */ }
    Object.keys(st.water || {}).forEach(function (d) { if (st.water[d] >= goal) water[d] = 1; });
    Object.keys(st.eaten || {}).forEach(function (d) { if (Object.keys(st.eaten[d] || {}).some(function (i) { return st.eaten[d][i]; })) fuel[d] = 1; });
    Object.keys(S.foodlog || {}).forEach(function (d) { if ((S.foodlog[d] || []).length) fuel[d] = 1; });
    Object.keys((S.sleep || {}).log || {}).forEach(function (d) { sleep[d] = 1; });
    [train, water, fuel, sleep].forEach(function (m) { Object.keys(m).forEach(function (d) { any[d] = 1; }); });
    st.measurements.forEach(function (m) { any[F.dateKey(new Date(m.ts))] = 1; });
    Object.keys(st.quests || {}).forEach(function (d) { if (st.quests[d] === 3) any[d] = 1; });
    Object.keys(train).forEach(function (d) { if (water[d] && fuel[d]) full[d] = 1; });
    return { any: any, train: train, water: water, fuel: fuel, sleep: sleep, full: full };
  }
  function runNow(set) {
    var n = 0, d = new Date();
    if (!set[F.dateKey(d)]) d.setDate(d.getDate() - 1);
    while (set[F.dateKey(d)] && n < 4000) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function runBest(set) {
    var keys = Object.keys(set).sort(), best = 0, cur = 0, prev = null;
    keys.forEach(function (k) {
      var d = new Date(k + 'T12:00:00');
      if (prev && Math.round((d - prev) / 86400000) === 1) cur++; else cur = 1;
      if (cur > best) best = cur; prev = d;
    });
    return best;
  }
  var DEFS = [
    ['any', 'Daily streak', 'Any activity: workout, meals, water, sleep or a measurement', 'bolt'],
    ['train', 'Training streak', 'Days in a row with a workout or challenge day', 'dumbbell'],
    ['water', 'Hydration streak', 'Days in a row you hit your water goal', 'drop'],
    ['fuel', 'Fuel streak', 'Days in a row you ate from the plan or logged food', 'food'],
    ['sleep', 'Sleep streak', 'Nights in a row logged in Recharge', 'moon']
  ];
  /* [{id,title,desc,icon,now,best,doneToday}] */
  F.streaks = function () {
    var sets = daySets(), key = F.dateKey();
    return DEFS.map(function (d) {
      var s = sets[d[0]];
      return { id: d[0], title: d[1], desc: d[2], icon: d[3], now: runNow(s), best: runBest(s), doneToday: !!s[key] };
    });
  };
  /* best-ever values by id plus count of full days, used by badges */
  F.streakBest = function () {
    var sets = daySets(), o = {};
    DEFS.forEach(function (d) { o[d[0]] = Math.max(runBest(sets[d[0]]), runNow(sets[d[0]])); });
    o.fullDays = Object.keys(sets.full).length; o.sleepNights = Object.keys(sets.sleep).length;
    return o;
  };
  F.dayStreak = function () { return runNow(daySets().any); };

  function last14(set) {
    var out = [], d = new Date(); d.setDate(d.getDate() - 13);
    for (var i = 0; i < 14; i++) { out.push({ on: !!set[F.dateKey(d)], today: i === 13 }); d.setDate(d.getDate() + 1); }
    return out;
  }

  /* profile card: "Ongoing streaks" */
  F.streakCard = function () {
    var sets = daySets(), list = F.streaks();
    var card = h('div', { class: 'card stack streak-card' });
    var main = list[0];
    card.appendChild(h('div', { class: 'row between center' }, h('div', null, h('p', { class: 'eyebrow' }, 'Ongoing streaks'), h('h3', null, 'Keep the chain going')),
      h('span', { class: 'pill ' + (main.doneToday ? 'good' : '') }, main.doneToday ? 'Today done' : 'Do something today')));
    card.appendChild(h('div', { class: 'sk-hero' },
      h('span', { class: 'sk-flame' + (main.now ? ' on' : '') }, F.icon('bolt', 34)),
      h('div', null, h('b', { class: 'sk-big', 'data-count': main.now }, String(main.now)), h('span', { class: 'muted' }, main.now === 1 ? ' day in a row' : ' days in a row')),
      h('span', { class: 'muted small sk-best' }, 'Best ' + main.best)));
    card.appendChild(h('div', { class: 'sk-dots', 'aria-label': 'Last 14 days' }, last14(sets.any).map(function (d, i) {
      return h('i', { class: 'sk-dot' + (d.on ? ' on' : '') + (d.today ? ' today' : ''), style: 'animation-delay:' + i * 0.04 + 's' });
    })));
    card.appendChild(h('div', { class: 'sk-list' }, list.slice(1).map(function (s, i) {
      return h('div', { class: 'sk-item' + (s.now ? ' on' : ''), style: 'animation-delay:' + (0.1 + i * 0.07) + 's', title: s.desc },
        h('span', { class: 'me-ic' }, F.icon(s.icon, 18)), h('b', null, String(s.now)), h('span', { class: 'muted small' }, s.title.replace(' streak', '')), h('span', { class: 'muted small' }, 'best ' + s.best));
    })));
    card.appendChild(h('p', { class: 'muted small' }, 'A streak stays alive until the end of today, so you still have time. Training weeks in a row (' + F.streakWeeks() + ') is shown above.'));
    return card;
  };
})();
