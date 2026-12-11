/* Landing page plan builder. It runs the SAME workout generator the app uses (loaded from /app/js), in the visitor's browser.
   Nothing is sent anywhere and nothing is stored. The result is a preview: the app also uses age, injuries, a fitness test and more. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var host = document.getElementById('demo');
  if (!host) return;
  if (!F.generateProgram || !F.EXERCISES) { host.textContent = 'The plan builder could not load. You can still create an account and build your plan there.'; return; }
  F.store = { get: function () { return { favorites: [] }; } };

  var GOALS = [['athletic', 'Athletic look'], ['muscle', 'Build muscle'], ['strength', 'Get stronger'], ['endurance', 'Endurance'], ['fatloss', 'Lose fat']];
  var GEAR = [['dumbbells', 'Dumbbells'], ['backpack', 'Backpack'], ['pullup_bar', 'Pull-up bar'], ['bands', 'Bands'], ['bench', 'Bench or step']];
  var LEVELS = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
  var DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] };
  var METHOD = { cali: 'Bodyweight', weights: 'Weights', cond: 'Conditioning' };
  var st = { goal: 'athletic', gear: ['dumbbells', 'backpack'], level: 'intermediate', days: 3, seed: 0, tab: 0 };
  var prog = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function group(label, id) { var g = el('div', 'dm-group'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', id); var l = el('p', 'dm-label', label); l.id = id; g.appendChild(l); return g; }
  function chip(text, on, fn) { var b = el('button', 'dm-chip' + (on ? ' on' : ''), text); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.addEventListener('click', fn); return b; }

  var controls = el('div', 'dm-controls'), out = el('div', 'dm-out');
  var gGoal = group('Your goal', 'dm-l-goal'), gGear = group('What you have', 'dm-l-gear'), gLvl = group('Your level', 'dm-l-lvl'), gDays = group('Days a week', 'dm-l-days');
  [gGoal, gGear, gLvl, gDays].forEach(function (g) { g.appendChild(el('div', 'dm-chips')); controls.appendChild(g); });

  function paintControls() {
    [['dm-chips', gGoal, GOALS, function (v) { return st.goal === v; }, function (v) { st.goal = v; }],
      ['dm-chips', gLvl, LEVELS, function (v) { return st.level === v; }, function (v) { st.level = v; }],
      ['dm-chips', gDays, [[2, '2'], [3, '3'], [4, '4'], [5, '5']], function (v) { return st.days === v; }, function (v) { st.days = v; }]].forEach(function (c) {
      var box = c[1].lastChild; box.textContent = '';
      c[2].forEach(function (o) { box.appendChild(chip(o[1], c[3](o[0]), function () { c[4](o[0]); st.seed = 0; st.tab = 0; run(); })); });
    });
    var gb = gGear.lastChild; gb.textContent = '';
    GEAR.forEach(function (o) {
      gb.appendChild(chip(o[1], st.gear.indexOf(o[0]) !== -1, function () {
        var i = st.gear.indexOf(o[0]); if (i === -1) st.gear.push(o[0]); else st.gear.splice(i, 1);
        st.seed = 0; st.tab = 0; run();
      }));
    });
  }

  function paintResult() {
    out.textContent = '';
    var m = F.programMix(prog), w = prog.workouts[Math.min(st.tab, prog.workouts.length - 1)];
    var head = el('p', 'dm-label', 'Your training mix'); out.appendChild(head);
    var bar = el('div', 'dm-bar'); bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', 'Training mix: ' + ['cali', 'weights', 'cond'].filter(function (k) { return m[k] > 0; }).map(function (k) { return m[k] + ' percent ' + METHOD[k].toLowerCase(); }).join(', '));
    var legend = el('ul', 'dm-legend');
    ['cali', 'weights', 'cond'].forEach(function (k) {
      if (m[k] <= 0) return;
      var seg = el('span', 'dm-seg ' + k); seg.style.setProperty('width', m[k] + '%'); bar.appendChild(seg);
      var li = el('li'); li.appendChild(el('i', 'dm-dot ' + k)); li.appendChild(el('span', null, m[k] + '% ' + METHOD[k].toLowerCase())); legend.appendChild(li);
    });
    out.appendChild(bar); out.appendChild(legend);

    var tabs = el('div', 'dm-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Training days');
    prog.workouts.forEach(function (x, i) { tabs.appendChild(chip(F.DAY_NAMES_SHORT[x.dayIdx] + ' ' + x.name, i === st.tab, function () { st.tab = i; paintResult(); })); });
    out.appendChild(tabs);

    var sum = el('p', 'dm-sum', w.exercises.length + ' exercises, about ' + F.estMinutes(w.exercises) + ' minutes'); sum.setAttribute('aria-live', 'polite'); out.appendChild(sum);
    var ol = el('ol', 'dm-list');
    w.exercises.forEach(function (e) {
      var x = F.EX[e.exId], k = F.methodOf(x), li = el('li', 'dm-ex');
      var nm = el('span', 'dm-name'); nm.appendChild(el('i', 'dm-dot ' + k)); nm.appendChild(el('span', null, x.name)); nm.appendChild(el('span', 'dm-tag', METHOD[k]));
      li.appendChild(nm); li.appendChild(el('span', 'dm-sets', e.sets + ' × ' + e.reps)); ol.appendChild(li);
    });
    out.appendChild(ol);

    var row = el('div', 'dm-actions');
    var again = el('button', 'btn', 'Show another version'); again.type = 'button'; again.addEventListener('click', function () { st.seed++; run(); });
    var go = el('a', 'btn primary', 'Save this plan'); go.href = '/signup.html';
    row.appendChild(again); row.appendChild(go); out.appendChild(row);
    out.appendChild(el('p', 'dm-foot', 'A quick preview from the same builder the app uses. In the app it also uses your age, injuries, a fitness check and your schedule.'));
  }

  function run() {
    paintControls();
    try {
      prog = F.generateProgram({ age: 28, sex: 'male', experience: st.level, primaryGoal: st.goal, goals: [st.goal], days: DAYS[st.days], duration: 45, equipment: st.gear.slice(), limits: [], dislikes: [], priority: [], splitPref: 'auto' }, { seed: st.seed });
      paintResult();
    } catch (e) { out.textContent = 'This combination could not be built here. Try a different goal or equipment.'; }
  }

  F.DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  host.textContent = '';
  var title = el('h2', 'dm-title', 'Pick a goal and watch the plan change'); title.id = 'demo-h';
  host.appendChild(title); host.appendChild(controls); host.appendChild(out);
  host.classList.add('ready');
  run();
})();
