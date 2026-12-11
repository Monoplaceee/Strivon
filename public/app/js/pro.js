/* Pro layer: daily rings, readiness check-in, activity heatmap, personal records board, global search and the quick-add button.
   Everything is worked out from data the app already saves. The only new saved data is settings.readiness[date]. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function st() { return F.store.get(); }
  function sett() { return st().settings || {}; }
  function still() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function buzz(p) { try { if (navigator.vibrate && p && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* optional */ } }
  function svg(tag, attrs) { var el = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }

  /* ---------- one day's numbers ---------- */
  function dayStats(key) {
    var s = st(), p = s.profile || {}, S = s.settings || {};
    var mins = 0;
    s.sessions.forEach(function (x) { if (F.dateKey(new Date(x.startedAt || x.endedAt)) === key) mins += Math.round((x.durationSec || 0) / 60); });
    var chDone = false;
    Object.keys(S.challenges || {}).forEach(function (k) { var c = S.challenges[k]; if (c && c.log) Object.keys(c.log).forEach(function (d) { if (c.log[d] === key) chDone = true; }); });
    if (chDone) mins = Math.max(mins, 30);
    var kcal = 0;
    (S.foodlog && S.foodlog[key] || []).forEach(function (e) { kcal += e.k || 0; });
    var mp = s.mealPlan, eaten = (s.eaten && s.eaten[key]) || {};
    if (mp && key === F.dateKey()) {
      var day = mp.days[F.todayIdx()] || [];
      day.forEach(function (x, i) { if (eaten[i] && F.MEAL && F.MEAL[x.mealId]) kcal += F.MEAL[x.mealId].kcal * x.mult; });
    }
    var sl = (S.sleep && S.sleep.log && S.sleep.log[key]) || null;
    var glasses = (s.water && s.water[key]) || 0;
    return { mins: mins, kcal: Math.round(kcal), glasses: glasses, sleep: sl ? sl.hrs : 0, hasSleep: !!sl, p: p, S: S };
  }

  /* ---------- today's rings ---------- */
  F.todayRings = function () {
    var key = F.dateKey(), d = dayStats(key), p = d.p;
    var tg = { kcal: 2000, need: (d.S.sleep && d.S.sleep.need) || 8, water: 8 };
    try { tg.kcal = F.nutritionTargets(p).kcal || 2000; } catch (e) { /* default */ }
    try { tg.water = F.waterGoal(p); } catch (e) { /* default */ }
    var todays = F.plannedWorkoutFor ? F.plannedWorkoutFor(F.todayIdx()) : null;
    var rows = [
      { id: 'move', label: 'Move', color: 'var(--accent)', v: Math.min(1, d.mins / 30), val: d.mins ? d.mins + ' min' : todays ? 'Not yet' : 'Rest day', sub: 'goal 30 min', go: function () { F.go('workouts'); } },
      { id: 'fuel', label: 'Fuel', color: 'var(--ring-2)', v: Math.min(1, d.kcal / tg.kcal), val: d.kcal + ' kcal', sub: 'of ' + tg.kcal, go: function () { F.go('nutrition'); } },
      { id: 'water', label: 'Water', color: 'var(--ring-3)', v: Math.min(1, d.glasses / tg.water), val: d.glasses + ' / ' + tg.water, sub: 'glasses', go: function () { F.go('nutrition'); } },
      { id: 'sleep', label: 'Sleep', color: 'var(--ring-4)', v: d.hasSleep ? Math.min(1, d.sleep / tg.need) : 0, val: d.hasSleep ? (Math.round(d.sleep * 10) / 10) + ' h' : 'Not logged', sub: 'goal ' + tg.need + ' h', go: function () { F.go('sleep'); } }
    ];
    var avg = rows.reduce(function (t, r) { return t + r.v; }, 0) / rows.length;
    var size = 132, c = size / 2, sw = 10, radii = [58, 45, 32, 19];
    var root = svg('svg', { viewBox: '0 0 ' + size + ' ' + size, width: size, height: size, role: 'img', 'aria-label': 'Today: ' + rows.map(function (r) { return r.label + ' ' + Math.round(r.v * 100) + ' percent'; }).join(', ') });
    var arcs = [];
    rows.forEach(function (r, i) {
      var rad = radii[i], len = 2 * Math.PI * rad;
      root.appendChild(svg('circle', { cx: c, cy: c, r: rad, fill: 'none', stroke: 'currentColor', 'stroke-opacity': '0.1', 'stroke-width': sw }));
      var arc = svg('circle', { cx: c, cy: c, r: rad, fill: 'none', stroke: r.color, 'stroke-width': sw, 'stroke-linecap': 'round', transform: 'rotate(-90 ' + c + ' ' + c + ')', 'stroke-dasharray': '0 ' + len, class: 'pr-arc' });
      arc.style.transitionDelay = (0.15 + i * 0.12) + 's';
      root.appendChild(arc); arcs.push([arc, len, r.v]);
    });
    var pct = h('b', { class: 'pr-pct' }, '0%');
    var center = h('div', { class: 'pr-center' }, pct, h('span', null, 'today'));
    var card = h('div', { class: 'card pr-card' },
      h('div', { class: 'pr-ring-wrap' }, h('div', { class: 'pr-ring' }, root, center),
        h('div', { class: 'pr-legend' }, rows.map(function (r, i) {
          return h('button', { type: 'button', class: 'pr-row', style: 'animation-delay:' + (0.1 + i * 0.08) + 's', onclick: r.go, 'aria-label': r.label + ': ' + r.val },
            h('i', { style: 'background:' + r.color }), h('span', { class: 'grow pr-name' }, r.label), h('strong', null, r.val), h('em', null, r.sub));
        }))));
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        arcs.forEach(function (a) { a[0].setAttribute('stroke-dasharray', (a[1] * a[2]).toFixed(1) + ' ' + a[1]); });
        var target = Math.round(avg * 100), t0 = null;
        if (still() || !target) { pct.textContent = target + '%'; return; }
        (function step(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / 1100); pct.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1 && card.isConnected) requestAnimationFrame(step); })(performance.now());
      });
    });
    return card;
  };

  /* ---------- readiness check-in ---------- */
  var RQ = [
    ['energy', 'Energy', ['Drained', 'Low', 'Okay', 'Good', 'Charged']],
    ['sleepq', 'Sleep last night', ['Awful', 'Poor', 'Okay', 'Good', 'Great']],
    ['sore', 'Muscle soreness', ['None', 'Mild', 'Some', 'Quite', 'Very sore']]
  ];
  function readinessAdvice(r) {
    var score = (r.energy + r.sleepq + (6 - r.sore)) / 3;
    if (score >= 4) return { tone: 'good', title: 'Green light', body: 'You are well recovered. A good day to push: add a rep or a little weight where your form stays clean.', score: score };
    if (score >= 3) return { tone: 'ok', title: 'Normal day', body: 'Train as planned. Keep one or two reps in reserve and stop sets before form breaks.', score: score };
    return { tone: 'low', title: 'Take it easy', body: 'Your body is asking for a lighter day. Cut about a fifth of the sets, stay well short of failure, or swap in mobility work. One easy day will not cost you progress.', score: score };
  }
  F.readinessCard = function () {
    var key = F.dateKey(), cur = (sett().readiness || {})[key] || null;
    var card = h('div', { class: 'card stack rd-card' });
    var draft = cur ? { energy: cur.energy, sleepq: cur.sleepq, sore: cur.sore } : {};
    function save() {
      F.commit(function (s) { s.settings = s.settings || {}; var m = s.settings.readiness = s.settings.readiness || {}; m[key] = { energy: draft.energy, sleepq: draft.sleepq, sore: draft.sore };
        var ks = Object.keys(m).sort(); while (ks.length > 60) delete m[ks.shift()]; });
      cur = draft; buzz([14, 30, 14]); draw();
    }
    function draw() {
      card.innerHTML = '';
      if (cur) {
        var a = readinessAdvice(cur);
        card.appendChild(h('div', { class: 'row between center' }, h('div', null, h('p', { class: 'eyebrow' }, 'Readiness'), h('h3', null, a.title)), h('span', { class: 'rd-score ' + a.tone }, (Math.round(a.score * 10) / 10).toFixed(1))));
        card.appendChild(h('div', { class: 'rd-meter' }, h('i', { class: a.tone, style: 'width:' + Math.round(a.score / 5 * 100) + '%' })));
        card.appendChild(h('p', { class: 'muted' }, a.body));
        card.appendChild(h('div', { class: 'row gap wrap' },
          a.tone === 'low' ? h('button', { class: 'btn small primary', onclick: function () { F.go('stretch'); } }, 'Open warm-up and stretch') : null,
          h('button', { class: 'btn small ghost', onclick: function () { cur = null; draw(); } }, 'Change')));
        return;
      }
      card.appendChild(h('div', null, h('p', { class: 'eyebrow' }, 'Daily check-in'), h('h3', null, 'How ready do you feel?'), h('p', { class: 'muted small' }, 'Ten seconds. Tells you whether to push or ease off today.')));
      RQ.forEach(function (q) {
        var row = h('div', { class: 'rd-q' }, h('span', { class: 'rd-l' }, q[1]), h('div', { class: 'rd-opts', role: 'group', 'aria-label': q[1] }, q[2].map(function (lab, i) {
          return h('button', { type: 'button', class: 'rd-opt' + (draft[q[0]] === i + 1 ? ' on' : ''), 'aria-pressed': draft[q[0]] === i + 1 ? 'true' : 'false', title: lab, onclick: function () {
            draft[q[0]] = i + 1; buzz(8);
            Array.prototype.forEach.call(row.querySelectorAll('.rd-opt'), function (b, j) { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
            cap.textContent = lab; go.disabled = !(draft.energy && draft.sleepq && draft.sore);
          } }, String(i + 1));
        })));
        var cap = h('span', { class: 'rd-cap muted small' }, draft[q[0]] ? q[2][draft[q[0]] - 1] : '');
        row.appendChild(cap); card.appendChild(row);
      });
      var go = h('button', { class: 'btn primary', disabled: !(draft.energy && draft.sleepq && draft.sore), onclick: save }, 'Get my advice');
      card.appendChild(go);
    }
    draw();
    return card;
  };

  /* ---------- activity heatmap ---------- */
  F.heatmapCard = function (weeks) {
    weeks = weeks || 16;
    var s = st(), S = s.settings || {}, goal = 8;
    try { goal = F.waterGoal(s.profile); } catch (e) { /* default */ }
    var any = {};
    function add(k, w) { any[k] = (any[k] || 0) + (w || 1); }
    var tr = {}, wt = {}, fu = {}, sl = {};
    s.sessions.forEach(function (x) { tr[F.dateKey(new Date(x.startedAt || x.endedAt))] = 1; tr[F.dateKey(new Date(x.endedAt))] = 1; });
    Object.keys(S.challenges || {}).forEach(function (k) { var c = S.challenges[k]; if (c && c.log) Object.keys(c.log).forEach(function (d) { if (c.log[d]) tr[c.log[d]] = 1; }); });
    Object.keys(s.water || {}).forEach(function (d) { if (s.water[d] >= goal) wt[d] = 1; });
    Object.keys(S.foodlog || {}).forEach(function (d) { if ((S.foodlog[d] || []).length) fu[d] = 1; });
    Object.keys(s.eaten || {}).forEach(function (d) { if (Object.keys(s.eaten[d] || {}).some(function (i) { return s.eaten[d][i]; })) fu[d] = 1; });
    Object.keys((S.sleep || {}).log || {}).forEach(function (d) { sl[d] = 1; });
    [tr, wt, fu, sl].forEach(function (m) { Object.keys(m).forEach(function (k) { add(k, 1); }); });
    var start = F.startOfWeek(); start.setDate(start.getDate() - (weeks - 1) * 7);
    var grid = h('div', { class: 'hm-grid', role: 'img', 'aria-label': 'Activity over the last ' + weeks + ' weeks' });
    var today = F.dateKey(), active = 0, trainDays = 0, total = 0;
    var d = new Date(start);
    for (var w = 0; w < weeks; w++) {
      for (var r = 0; r < 7; r++) {
        var k = F.dateKey(d), n = any[k] || 0, future = d.getTime() > Date.now();
        if (!future) { total++; if (n) active++; if (tr[k]) trainDays++; }
        grid.appendChild(h('i', { class: 'hm-c l' + Math.min(4, n) + (k === today ? ' today' : '') + (future ? ' fut' : ''), title: future ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ': ' + (n ? n + ' of 4 habits' : 'nothing logged'), style: 'animation-delay:' + (w * 0.025 + r * 0.01).toFixed(3) + 's' }));
        d.setDate(d.getDate() + 1);
      }
    }
    if (!active) return F.svEmpty('flame', 'Your consistency map starts today', 'Each day you train, hit your water goal, log food or log sleep fills a square here. Nothing is recorded yet.');
    var dn = h('div', { class: 'hm-days', 'aria-hidden': 'true' }, ['M', '', 'W', '', 'F', '', 'S'].map(function (x) { return h('span', null, x); }));
    return h('div', { class: 'card stack hm-card' },
      h('div', { class: 'row between center' }, h('div', null, h('p', { class: 'eyebrow' }, 'Consistency'), h('h3', null, 'Last ' + weeks + ' weeks')), h('span', { class: 'pill accent' }, active + ' active days')),
      h('div', { class: 'hm-wrap' }, dn, h('div', { class: 'hm-scroll' }, grid)),
      h('div', { class: 'row between center small muted' }, h('span', null, trainDays + ' training days'),
        h('span', { class: 'hm-legend' }, 'Less', [0, 1, 2, 3, 4].map(function (l) { return h('i', { class: 'hm-c l' + l }); }), 'More')),
      h('p', { class: 'muted small' }, 'A day counts up to four habits: a workout, hitting your water goal, logging food and logging sleep.'));
  };

  /* ---------- personal records ---------- */
  function buildRecords() {
    var rec = {};
    st().sessions.slice().sort(function (a, b) { return a.endedAt - b.endedAt; }).forEach(function (se) {
      se.sets.forEach(function (x) {
        if (!x.done || !(x.reps > 0) || !F.EX[x.exId]) return;
        var r = rec[x.exId] || (rec[x.exId] = { id: x.exId, e1: 0, e1set: null, e1ts: 0, reps: 0, repsTs: 0, heavy: 0, heavyReps: 0, heavyTs: 0, sets: 0 });
        r.sets++;
        if (x.weight > 0) {
          var e = F.est1RM(x.weight, x.reps);
          if (e > r.e1) { r.e1 = e; r.e1set = { w: x.weight, r: x.reps }; r.e1ts = se.endedAt; }
          if (x.weight > r.heavy) { r.heavy = x.weight; r.heavyReps = x.reps; r.heavyTs = se.endedAt; }
        }
        if (x.reps > r.reps) { r.reps = x.reps; r.repsTs = se.endedAt; }
      });
    });
    return Object.keys(rec).map(function (k) { return rec[k]; });
  }
  F.views.records = function () {
    var root = h('div', { class: 'stack lg' }), list = buildRecords(), now = Date.now(), recent = 14 * 86400000;
    root.appendChild(F.pageHead('Personal records', 'Your best lifts and rep counts, found in your logged workouts', function () { F.go('progress'); }));
    if (!list.length) { root.appendChild(F.emptyState('No records yet', 'Finish a workout and log your weight and reps. Your best sets show up here automatically.', 'Start training', function () { F.go('workouts'); })); return root; }
    var weighted = list.filter(function (r) { return r.e1 > 0; }).sort(function (a, b) { return b.e1 - a.e1; });
    var bw = list.filter(function (r) { return !(r.e1 > 0); }).sort(function (a, b) { return b.reps - a.reps; });
    var newCount = list.filter(function (r) { return (r.e1ts || r.repsTs) > now - recent; }).length;
    var top = weighted[0];
    root.appendChild(h('div', { class: 'tiles' }, F.tile(String(list.length), 'Exercises tracked'), F.tile(String(newCount), 'Improved in 14 days'), top ? F.tile(F.fmtW(top.heavy), 'Heaviest set') : F.tile('0', 'Heaviest set')));
    var q = '', filter = 'all', host = h('div', { class: 'stack' });
    var inp = h('input', { type: 'search', placeholder: 'Search your exercises', 'aria-label': 'Search records', oninput: function (e) { q = e.target.value.toLowerCase(); draw(); } });
    function when(ts) { var days = Math.round((now - ts) / 86400000); return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? days + ' days ago' : F.fmtShort(ts); }
    function row(r, i) {
      var ex = F.EX[r.id], isNew = (r.e1 > 0 ? r.e1ts : r.repsTs) > now - recent;
      var main = r.e1 > 0 ? F.fmtW(r.e1set.w) + ' × ' + r.e1set.r : r.reps + ' reps';
      var sub = r.e1 > 0 ? 'Est. 1RM ' + F.fmtW(r.e1) + ' · most reps ' + r.reps : r.sets + ' sets logged';
      return h('button', { type: 'button', class: 'card rec-row', style: 'animation-delay:' + Math.min(i, 12) * 0.04 + 's', onclick: function () { F.go('exercise', { id: r.id, back: { name: 'records', params: {} } }); } },
        h('span', { class: 'rec-rank' }, String(i + 1)),
        h('div', { class: 'grow stack tight' }, h('strong', null, ex.name), h('span', { class: 'muted small' }, sub)),
        h('div', { class: 'rec-best' }, h('b', null, main), h('span', { class: 'muted small' }, when(r.e1 > 0 ? r.e1ts : r.repsTs))),
        isNew ? h('span', { class: 'pill good rec-new' }, 'New') : null);
    }
    function draw() {
      host.innerHTML = '';
      var src = (filter === 'weighted' ? weighted : filter === 'bw' ? bw : weighted.concat(bw)).filter(function (r) { return !q || F.EX[r.id].name.toLowerCase().indexOf(q) !== -1; });
      if (filter === 'recent') src = weighted.concat(bw).filter(function (r) { return (r.e1 > 0 ? r.e1ts : r.repsTs) > now - recent && (!q || F.EX[r.id].name.toLowerCase().indexOf(q) !== -1); });
      if (!src.length) host.appendChild(h('p', { class: 'muted' }, 'Nothing matches.'));
      src.forEach(function (r, i) { host.appendChild(row(r, i)); });
    }
    var chips = h('div', { class: 'row gap wrap' }, [['all', 'All'], ['weighted', 'Weighted'], ['bw', 'Bodyweight'], ['recent', 'Recent']].map(function (c) {
      var b = h('button', { type: 'button', class: 'chip' + (filter === c[0] ? ' on' : ''), onclick: function () { filter = c[0]; Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle('on', x === b); }); draw(); } }, c[1]);
      return b;
    }));
    root.appendChild(h('div', { class: 'field' }, inp)); root.appendChild(chips); root.appendChild(host); draw();
    root.appendChild(h('p', { class: 'muted small' }, 'Estimated 1RM uses a standard formula and is a guide, not a test. Never attempt a true max without a spotter.'));
    return root;
  };

  /* ---------- global search ---------- */
  var SCREENS = [['Training plan', 'workouts', 'list'], ['My day (Routine Maker)', 'dayplan', 'clock'], ['Training routine', 'routine', 'target'], ['Quick workout', 'quick', 'play'], ['Challenges', 'challenges', 'flame'], ['Warm-up and stretch', 'stretch', 'reset'], ['Sleep and recovery', 'sleep', 'moon'], ['Exercise library', 'library', 'search'], ['Gym tools', 'tools', 'tool'],
    ['Nutrition and food log', 'nutrition', 'food'], ['Measurements', 'progress', 'ruler', { focus: 'measure' }], ['Progress', 'progress', 'chart'], ['Personal records', 'records', 'trophy'], ['Weekly review', 'week', 'target'], ['Workout history', 'history', 'clock'], ['Achievements', 'achievements', 'trophy'], ['Ask the coach', 'coach', 'chat'], ['Profile', 'profile', 'user'], ['Settings', 'settings', 'gear']];
  F.openSearch = function () {
    var close = null, out = h('div', { class: 'stack sr-out' });
    var inp = h('input', { type: 'search', class: 'sr-in', placeholder: 'Search exercises, foods and screens', 'aria-label': 'Search', autocomplete: 'off' });
    function go(fn) { return function () { if (close) close(); fn(); }; }
    function sec(title, items) { if (!items.length) return; out.appendChild(h('p', { class: 'eyebrow' }, title)); items.forEach(function (x) { out.appendChild(x); }); }
    function item(icon, main, sub, fn) { return h('button', { type: 'button', class: 'sr-item', onclick: go(fn) }, h('span', { class: 'sr-ic' }, F.icon(icon, 18)), h('span', { class: 'grow stack tight' }, h('strong', null, main), sub ? h('span', { class: 'muted small' }, sub) : null), F.icon('next', 16)); }
    function render() {
      var q = inp.value.trim().toLowerCase(); out.innerHTML = '';
      if (!q) { sec('Jump to', SCREENS.slice(0, 9).map(function (s) { return item(s[2], s[0], '', function () { F.go(s[1], s[3] || {}); }); })); return; }
      var words = q.split(/\s+/);
      function hit(t) { t = t.toLowerCase(); return words.every(function (w) { return t.indexOf(w) !== -1; }); }
      sec('Screens', SCREENS.filter(function (s) { return hit(s[0]); }).slice(0, 4).map(function (s) { return item(s[2], s[0], '', function () { F.go(s[1], s[3] || {}); }); }));
      sec('Exercises', F.EXERCISES.filter(function (e) { return hit(e.name + ' ' + e.m); }).slice(0, 8).map(function (e) { return item('dumbbell', e.name, F.MUSCLE_LABEL ? F.MUSCLE_LABEL[e.m] : e.m, function () { F.go('exercise', { id: e.id }); }); }));
      sec('Foods', (F.FOOD_DB || []).filter(function (f) { return hit(f.n); }).slice(0, 8).map(function (f) { return item('food', f.n, Math.round(f.k) + ' kcal · ' + f.s, function () { F.go('nutrition'); }); }));
      if (!out.children.length) out.appendChild(h('p', { class: 'muted' }, 'Nothing found. Try a shorter word.'));
    }
    inp.addEventListener('input', render);
    var box = h('div', { class: 'stack' }, h('div', { class: 'field' }, inp), out);
    close = F.sheet('Search', box);
    render(); setTimeout(function () { try { inp.focus(); } catch (e) { /* ignore */ } }, 200);
  };

  /* ---------- quick-add button ---------- */
  var fab = null, menu = null, openFab = false;
  function setFab(on) {
    openFab = on; if (!fab) return;
    fab.classList.toggle('open', on); fab.setAttribute('aria-expanded', on ? 'true' : 'false');
    menu.classList.toggle('open', on); menu.hidden = !on; buzz(on ? 10 : 0);
  }
  function addWater() {
    var key = F.dateKey(), goal = 8; try { goal = F.waterGoal(st().profile); } catch (e) { /* default */ }
    var n = ((st().water || {})[key] || 0) + 1;
    F.commit(function (s) { s.water = s.water || {}; s.water[key] = n; });
    buzz(20); F.toast('Water: ' + n + ' of ' + goal + ' glasses' + (n === goal ? '. Goal reached!' : ''));
    if (F.route.name === 'home') F.go('home');
  }
  function mountFab() {
    if (fab) return;
    menu = h('div', { class: 'fab-menu', hidden: true, role: 'menu' });
    fab = h('button', { class: 'fab', type: 'button', 'aria-label': 'Quick add', 'aria-expanded': 'false', onclick: function () { setFab(!openFab); } }, F.icon('plus', 26));
    var acts = [
      ['My day', 'clock', function () { F.go('dayplan'); }],
      ['Search', 'search', function () { F.openSearch(); }],
      ['Check-in', 'bolt', function () { F.sheet('Daily check-in', F.readinessCard()); }],
      ['Weigh in', 'ruler', function () { F.go('progress', { focus: 'measure' }); }],
      ['Log food', 'food', function () { F.go('nutrition'); }],
      ['Add a glass of water', 'drop', addWater]
    ];
    acts.forEach(function (a, i) {
      menu.appendChild(h('button', { class: 'fab-act', type: 'button', role: 'menuitem', style: '--i:' + i, onclick: function () { setFab(false); a[2](); } }, h('span', null, a[0]), h('i', null, F.icon(a[1], 18))));
    });
    var scrim = h('div', { class: 'fab-scrim', onclick: function () { setFab(false); } });
    menu.insertBefore(scrim, menu.firstChild);
    document.body.appendChild(menu); document.body.appendChild(fab);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openFab) setFab(false); });
  }
  F.proAfterRoute = function () {
    try { if (F.store.get().profile) mountFab(); } catch (e) { return; }
    if (fab) setFab(false);
  };
})();
