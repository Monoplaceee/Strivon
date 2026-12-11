/* Reusable profile forms. Used by onboarding (one step at a time) and by the
   Profile screen (all sections, editable at any time). Each form edits a plain
   draft object and never touches saved data until the caller saves it. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  function field(label, input, hint, id) {
    return h('div', { class: 'field' },
      h('label', { class: 'label', for: id }, label),
      input,
      h('div', { class: 'ferr', role: 'alert', hidden: true }),
      hint ? h('div', { class: 'hint' }, hint) : null);
  }
  /* Inline feedback: shows the problem under the field once the person leaves it, and keeps it current while they fix it. */
  function watch(el, getMsg) {
    function show() {
      var box = el.closest ? el.closest('.field') : null; box = box && box.querySelector('.ferr');
      var m = getMsg();
      el.setAttribute('aria-invalid', m ? 'true' : 'false');
      if (box) { box.textContent = m; box.hidden = !m; }
    }
    var touched = false;
    el.addEventListener('blur', function () { touched = true; show(); });
    el.addEventListener('input', function () { if (touched) show(); });
    return el;
  }
  F.watchField = watch;
  function chip(label, on, toggle, extra) {
    var b = h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
      onclick: function () { toggle(); } }, label, extra || null);
    return b;
  }
  function num(id, val, min, max, step, onInput, ph, check) {
    var el = h('input', { id: id, type: 'number', inputmode: 'decimal', min: min, max: max, step: step || 1, value: val === '' || val == null ? '' : val, placeholder: ph || '',
      oninput: function (e) { var v = parseFloat(e.target.value); onInput(e.target.value === '' || !isFinite(v) ? null : v); } });
    return check ? watch(el, function () { return check(el.value === '' ? null : parseFloat(el.value)); }) : el;
  }
  function select(id, options, val, onChange) {
    var s = h('select', { id: id, onchange: function (e) { onChange(e.target.value); } },
      options.map(function (o) { return h('option', { value: o[0], selected: o[0] === val }, o[1]); }));
    return s;
  }
  function toggleIn(arr, v) { var i = arr.indexOf(v); if (i === -1) arr.push(v); else arr.splice(i, 1); }

  /* A section that re-renders itself when a chip changes. */
  function live(build) {
    var host = h('div', { class: 'live' });
    function paint() { host.innerHTML = ''; host.appendChild(build(paint)); }
    paint();
    return host;
  }

  F.defaultDraft = function () {
    return {
      name: '', age: null, heightCm: null, weightKg: null, sex: '', experience: 'beginner', units: { w: 'kg', h: 'cm' },
      goals: [], primaryGoal: '', priority: [], location: 'home', equipment: [], days: [0, 2, 4], duration: 45, splitPref: 'auto',
      dislikes: [], limits: [], limitNote: '',
      fit: F.defaultFit ? F.defaultFit() : null,
      nutrition: { likes: '', dislikes: '', allergies: [], otherAllergies: '', diet: 'any', budget: 'medium', meals: 3, cooking: 'easy' },
      reminders: true
    };
  };

  /* ---------- step 1: about you ---------- */
  F.formBasic = function (d) {
    return live(function (repaint) {
      var wu = d.units.w, hu = d.units.h;
      var wShown = d.weightKg == null ? '' : F.units.kgToDisp(d.weightKg, wu);
      var heightField;
      if (hu === 'ft') {
        var fi = d.heightCm ? F.units.cmToFtIn(d.heightCm) : { ft: '', inch: '' };
        var chkH = function () { return F.check.heightCm(d.heightCm); };
        var ftEl = num('f-ft', fi.ft, 3, 7, 1, upd, 'ft', chkH);
        var inEl = num('f-in', fi.inch, 0, 11, 1, upd, 'in', chkH);
        function upd() {
          var f = parseFloat(ftEl.value), i = parseFloat(inEl.value || '0');
          d.heightCm = isNaN(f) ? null : F.units.ftInToCm(f, isNaN(i) ? 0 : i);
        }
        heightField = field('Height', h('div', { class: 'row gap' }, ftEl, inEl), null, 'f-ft');
      } else {
        heightField = field('Height (cm)', num('f-h', d.heightCm, 120, 230, 1, function (v) { d.heightCm = v; }, '', function () { return F.check.heightCm(d.heightCm); }), null, 'f-h');
      }
      return h('div', { class: 'stack' },
        field('First name', watch(h('input', { id: 'f-name', type: 'text', maxlength: 20, autocomplete: 'given-name', value: d.name, placeholder: 'What should we call you?',
          oninput: function (e) { d.name = e.target.value; } }), function () { return F.check.name(d.name); }), null, 'f-name'),
        h('div', { class: 'grid2' },
          field('Age', num('f-age', d.age, 15, 90, 1, function (v) { d.age = v; }, '', function () { return F.check.age(d.age); }), 'STRIVON is for ages 15 and up.', 'f-age'),
          field('Sex (optional)', select('f-sex', [['', 'Prefer not to say'], ['female', 'Female'], ['male', 'Male']], d.sex, function (v) { d.sex = v; }),
            'Only used to refine calorie estimates.', 'f-sex')),
        h('div', { class: 'grid2' },
          heightField,
          field('Weight (' + wu + ')', num('f-w', wShown, wu === 'lb' ? 67 : 30, wu === 'lb' ? 551 : 250, 0.1, function (v) { d.weightKg = v == null ? null : F.units.dispToKg(v, d.units.w); }, '', function () { return F.check.weightKg(d.weightKg) || F.check.bmi(d.heightCm, d.weightKg); }), null, 'f-w')),
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Units'),
          h('div', { class: 'row gap wrap' },
            chip('Kilograms', wu === 'kg', function () { d.units.w = 'kg'; repaint(); }),
            chip('Pounds', wu === 'lb', function () { d.units.w = 'lb'; repaint(); }),
            chip('Centimetres', hu === 'cm', function () { d.units.h = 'cm'; repaint(); }),
            chip('Feet and inches', hu === 'ft', function () { d.units.h = 'ft'; repaint(); }))),
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Training experience'),
          h('div', { class: 'row gap wrap' }, [['beginner', 'Beginner', 'Under 6 months'], ['intermediate', 'Intermediate', '6 months to 2 years'], ['advanced', 'Advanced', 'Over 2 years']].map(function (o) {
            return h('button', { type: 'button', class: 'choice' + (d.experience === o[0] ? ' on' : ''), 'aria-pressed': d.experience === o[0] ? 'true' : 'false',
              onclick: function () { d.experience = o[0]; repaint(); } }, h('strong', null, o[1]), h('span', null, o[2]));
          }))));
    });
  };

  /* ---------- step 2: goals ---------- */
  var AREAS = [['chest', 'Chest', ['chest']], ['back', 'Back', ['back', 'traps']], ['shoulders', 'Shoulders', ['shoulders']], ['arms', 'Arms', ['biceps', 'triceps', 'forearms']], ['legs', 'Legs and glutes', ['quads', 'hamstrings', 'glutes']], ['core', 'Core', ['core']]];
  F.formGoals = function (d) {
    return live(function (repaint) {
      function areaOn(a) { return a[2].every(function (m) { return d.priority.indexOf(m) !== -1; }); }
      return h('div', { class: 'stack' },
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'What do you want from training? Pick one or more.'),
          h('div', { class: 'row gap wrap' }, F.GOALS.map(function (g) {
            return chip(g.label, d.goals.indexOf(g.id) !== -1, function () {
              toggleIn(d.goals, g.id);
              if (d.goals.indexOf(d.primaryGoal) === -1) d.primaryGoal = d.goals[0] || '';
              repaint();
            });
          }))),
        d.goals.length > 1 ? h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Which one matters most?'),
          h('div', { class: 'row gap wrap' }, d.goals.map(function (g) {
            return chip(F.goalLabel(g), d.primaryGoal === g, function () { d.primaryGoal = g; repaint(); });
          })),
          h('div', { class: 'hint' }, 'Your program sets, reps and rest follow this goal.')) : null,
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Areas to prioritise (optional)'),
          h('div', { class: 'row gap wrap' }, AREAS.map(function (a) {
            return chip(a[1], areaOn(a), function () {
              var on = areaOn(a);
              a[2].forEach(function (m) { var i = d.priority.indexOf(m); if (on && i !== -1) d.priority.splice(i, 1); else if (!on && i === -1) d.priority.push(m); });
              repaint();
            });
          })),
          h('div', { class: 'hint' }, 'Priority areas get extra exercises when a session has room.')));
    });
  };

  /* ---------- step 3: equipment ---------- */
  F.formEquipment = function (d) {
    return live(function (repaint) {
      function preset(list, loc) { d.location = loc; d.equipment = list.slice(); repaint(); }
      return h('div', { class: 'stack' },
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Where do you train?'),
          h('div', { class: 'row gap wrap' },
            h('button', { type: 'button', class: 'choice' + (d.location === 'home' ? ' on' : ''), 'aria-pressed': d.location === 'home' ? 'true' : 'false', onclick: function () { d.location = 'home'; repaint(); } }, h('strong', null, 'At home'), h('span', null, 'Bodyweight and what you own')),
            h('button', { type: 'button', class: 'choice' + (d.location === 'gym' ? ' on' : ''), 'aria-pressed': d.location === 'gym' ? 'true' : 'false', onclick: function () { d.location = 'gym'; repaint(); } }, h('strong', null, 'At a gym'), h('span', null, 'Machines, cables, free weights')))),
        d.location === 'gym' ? h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Quick set-up'),
          h('div', { class: 'row gap wrap' },
            h('button', { type: 'button', class: 'btn small', onclick: function () { preset(F.GYM_EQUIP, 'gym'); } }, 'Full gym'),
            h('button', { type: 'button', class: 'btn small', onclick: function () { preset(['machines', 'cables'], 'gym'); } }, 'Machines and cables'),
            h('button', { type: 'button', class: 'btn small', onclick: function () { preset(['dumbbells', 'barbell', 'bench'], 'gym'); } }, 'Free weights only'),
            h('button', { type: 'button', class: 'btn small', onclick: function () { preset(['dumbbells', 'barbell', 'bench', 'machines', 'cables'], 'gym'); } }, 'Mixed'))) : null,
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Exactly what you can use'),
          h('div', { class: 'row gap wrap' },
            h('button', { type: 'button', class: 'chip on locked', 'aria-pressed': 'true', disabled: true }, 'Bodyweight (always)'),
            Object.keys(F.EQUIP_LABEL).map(function (k) {
              return chip(F.EQUIP_LABEL[k], d.equipment.indexOf(k) !== -1, function () { toggleIn(d.equipment, k); repaint(); });
            })),
          h('div', { class: 'hint' }, 'Your program will never include an exercise that needs something not ticked here. Loaded backpack means a backpack filled with books or water bottles.')));
    });
  };

  /* ---------- step 4: schedule ---------- */
  F.formSchedule = function (d) {
    return live(function (repaint) {
      var rec = F.recommendSplit({ days: d.days, experience: d.experience, primaryGoal: d.primaryGoal });
      var SPLITS = [['auto', 'Let STRIVON choose'], ['full', 'Full body'], ['upper_lower', 'Upper / lower'], ['ppl', 'Push / pull / legs']];
      var q = (d._exQ || '').toLowerCase();
      var shown = F.EXERCISES.filter(function (e) { return !q || e.name.toLowerCase().indexOf(q) !== -1 || e.m.indexOf(q) !== -1; }).slice(0, 80);
      return h('div', { class: 'stack' },
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Which days can you train?'),
          h('div', { class: 'row gap wrap' }, F.DAY_NAMES.map(function (n, i) {
            return chip(n, d.days.indexOf(i) !== -1, function () { toggleIn(d.days, i); d.days.sort(); repaint(); });
          })),
          h('div', { class: 'hint' }, d.days.length + ' day' + (d.days.length === 1 ? '' : 's') + ' selected. Choose 1 to 6 so you keep at least one rest day.')),
        h('div', { class: 'field' },
          h('label', { class: 'label', for: 'f-dur' }, 'Session length: ' + d.duration + ' minutes'),
          h('input', { id: 'f-dur', type: 'range', min: 20, max: 90, step: 5, value: d.duration,
            oninput: function (e) { d.duration = parseInt(e.target.value, 10); e.target.previousSibling.textContent = 'Session length: ' + d.duration + ' minutes'; } }),
          h('div', { class: 'hint' }, 'Includes a short warm-up. Shorter sessions get fewer exercises.')),
        field('Training split', select('f-split', SPLITS, d.splitPref, function (v) { d.splitPref = v; repaint(); }),
          d.splitPref === 'auto' ? 'Recommended for you: ' + rec.reason : 'You chose this split.', 'f-split'),
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Areas to protect (movements to avoid)'),
          h('div', { class: 'row gap wrap' }, Object.keys(F.LIMIT_KEYS).map(function (k) {
            return chip(F.LIMIT_KEYS[k], d.limits.indexOf(k) !== -1, function () { toggleIn(d.limits, k); repaint(); });
          })),
          h('div', { class: 'hint' }, 'Exercises that load these areas heavily are left out. This is not medical advice. If something hurts, see a doctor or physiotherapist.'),
          h('input', { id: 'f-limitnote', type: 'text', maxlength: 200, placeholder: 'Anything else to keep in mind (just for you)', value: d.limitNote || '', oninput: function (e) { d.limitNote = e.target.value; } })),
        h('details', { class: 'field fold' },
          h('summary', null, 'Exercises I dislike' + (d.dislikes.length ? ' (' + d.dislikes.length + ')' : '')),
          h('input', { id: 'f-exq', type: 'search', placeholder: 'Search exercises', value: d._exQ || '', oninput: function (e) { d._exQ = e.target.value; var pos = e.target.selectionStart; repaintKeep(e.target, pos); } }),
          h('div', { class: 'row gap wrap scrollbox' }, shown.map(function (e) {
            return chip(e.name, d.dislikes.indexOf(e.id) !== -1, function () { toggleIn(d.dislikes, e.id); repaint(); });
          }))));
      function repaintKeep(el, pos) {
        repaint();
        var again = document.getElementById('f-exq');
        if (again) { var det = again.closest('details'); if (det) det.open = true; again.focus(); try { again.setSelectionRange(pos, pos); } catch (x) { /* ignore */ } }
      }
    });
  };

  /* ---------- step 5: nutrition ---------- */
  var ALLERGENS = [['dairy', 'Dairy'], ['egg', 'Egg'], ['gluten', 'Gluten'], ['nuts', 'Nuts'], ['soy', 'Soy'], ['fish', 'Fish']];
  F.formNutrition = function (d) {
    var n = d.nutrition;
    return live(function (repaint) {
      return h('div', { class: 'stack' },
        field('Diet', select('f-diet', [['any', 'I eat everything'], ['pescatarian', 'No meat (fish is fine)'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan']], n.diet, function (v) { n.diet = v; }), null, 'f-diet'),
        h('div', { class: 'field' },
          h('div', { class: 'label' }, 'Allergies and foods to exclude'),
          h('div', { class: 'row gap wrap' }, ALLERGENS.map(function (a) {
            return chip(a[1], n.allergies.indexOf(a[0]) !== -1, function () { toggleIn(n.allergies, a[0]); repaint(); });
          })),
          h('input', { id: 'f-oal', type: 'text', maxlength: 120, placeholder: 'Other allergies, separated by commas', value: n.otherAllergies, oninput: function (e) { n.otherAllergies = e.target.value; } }),
          h('div', { class: 'hint' }, 'Meals are filtered by ingredient name. Always read food labels yourself.')),
        field('Foods you like', h('input', { id: 'f-like', type: 'text', maxlength: 160, placeholder: 'e.g. chicken, rice, eggs', value: n.likes, oninput: function (e) { n.likes = e.target.value; } }), null, 'f-like'),
        field('Foods you dislike', h('input', { id: 'f-dis', type: 'text', maxlength: 160, placeholder: 'e.g. mushrooms, tuna', value: n.dislikes, oninput: function (e) { n.dislikes = e.target.value; } }), null, 'f-dis'),
        h('div', { class: 'grid2' },
          field('Food budget', select('f-bud', [['low', 'Tight: cheapest staples'], ['medium', 'Moderate'], ['high', 'Flexible']], n.budget, function (v) { n.budget = v; }), null, 'f-bud'),
          field('Meals per day', select('f-meals', [['3', '3 meals'], ['4', '3 meals + 1 snack'], ['5', '3 meals + 2 snacks']], String(n.meals), function (v) { n.meals = parseInt(v, 10); }), null, 'f-meals')),
        field('Cooking effort', select('f-cook', [['easy', 'Quick and easy'], ['medium', 'Some cooking is fine'], ['any', 'I enjoy cooking']], n.cooking, function (v) { n.cooking = v; }), null, 'f-cook'));
    });
  };

  /* ---------- validation ---------- */
  F.validate = {
    basic: function (d) {
      return F.check.name(d.name) || F.check.age(d.age) || F.check.heightCm(d.heightCm) || F.check.weightKg(d.weightKg) || F.check.bmi(d.heightCm, d.weightKg) || '';
    },
    goals: function (d) { return d.goals.length ? '' : 'Pick at least one goal.'; },
    equipment: function () { return ''; },
    schedule: function (d) {
      if (d.days.length < 1) return 'Pick at least one training day.';
      if (d.days.length > 6) return 'Pick 6 days or fewer so you keep a rest day.';
      return '';
    },
    nutrition: function () { return ''; },
    fitness: function (d) { return F.checkFit(d.fit); }
  };

  /* Turn a draft into the saved profile (derived fields included). */
  F.finalizeProfile = function (d) {
    var p = JSON.parse(JSON.stringify(d));
    delete p._exQ;
    if (p.fit) { ['pushups', 'squats', 'situps', 'pullups', 'plankSec', 'runMin', 'sleepH'].forEach(function (k) { if (p.fit[k] != null) p.fit[k] = Math.round(p.fit[k]); }); }
    p.name = F.check.cleanName(p.name);
    p.age = Math.round(p.age); p.heightCm = Math.round(p.heightCm); p.weightKg = Math.round(p.weightKg * 10) / 10;
    p.daysPerWeek = p.days.length;
    p.primaryGoal = p.primaryGoal || p.goals[0];
    return p;
  };
})();
