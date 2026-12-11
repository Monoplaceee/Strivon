/* Onboarding: one question per screen (see the v2 block below), then the plans are built. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;



  /* Build (or rebuild) the program and meal plan from a profile. */
  F.buildPlans = function (profile, opts) {
    opts = opts || {};
    var out = {};
    if (opts.program !== false) {
      var prev = F.store.get().program;
      out.program = F.generateProgram(profile, { seed: opts.reseed ? ((prev && prev.seed) || 0) + 1 : (prev && !opts.fresh ? prev.seed : 0) });
    }
    if (opts.meals !== false) {
      var prevMeal = F.store.get().mealPlan;
      var plan = F.buildMealPlan(profile, F.store.get().pantry || '', opts.reseed ? ((prevMeal && prevMeal.seed) || 0) + 1 : 0);
      if (plan && plan.error) out.mealError = plan.error; else out.mealPlan = plan;
    }
    return out;
  };

  /* ---------------------------------------------------------------------------------------------------------------
     Onboarding v2: one question per screen, 16 screens, answers saved as you go (so leaving and coming back is safe).
     Every answer lands in the same profile fields the plan builders already read. Nothing here is decoration.
     --------------------------------------------------------------------------------------------------------------- */
  var TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
  var GYM_KEYS = ['barbell', 'dumbbells', 'bench', 'machines', 'cables', 'pullup_bar', 'kettlebell'];
  var AREA = {
    chest: ['Chest', ['chest']], shoulders: ['Shoulders', ['shoulders']], arms: ['Arms', ['biceps', 'triceps', 'forearms']], back: ['Back', ['back', 'traps']],
    legs: ['Legs', ['quads', 'hamstrings', 'glutes']], core: ['Core', ['core']]
  };
  var TYPES = { weights: 'Weight training', calisthenics: 'Calisthenics', hybrid: 'Hybrid training', athletic: 'Athletic training' };
  var VENUES = { commercial: 'Commercial gym', homegym: 'Home gym', dumbbells: 'Home with dumbbells', bodyweight: 'Bodyweight only' };
  var ACT = { sedentary: 'Sedentary', light: 'Lightly active', moderate: 'Moderately active', high: 'Very active' };
  var SPLIT_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
  var SESSION_CYCLE = { full: ['Full body'], upper_lower: ['Upper body', 'Lower body'], ppl: ['Push', 'Pull', 'Legs'], ppl5: ['Push', 'Pull', 'Legs', 'Upper body', 'Lower body'] };
  var DUMBBELL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/></svg>';
  var BACK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

  function savedKey() { var u = F.account && (F.account.id || F.account.email); return 'forge_ob2_' + (u || 'me'); }
  function loadSaved() { try { var r = localStorage.getItem(savedKey()); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function storeSaved(o) { try { if (o) localStorage.setItem(savedKey(), JSON.stringify(o)); else localStorage.removeItem(savedKey()); } catch (e) { /* private mode: the flow still works */ } }
  F.clearOnboardingDraft = function () { storeSaved(null); };

  function mergeDraft(saved) {
    var d = F.defaultDraft();
    if (!saved) return d;
    Object.keys(saved).forEach(function (k) {
      if (saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) && d[k] && typeof d[k] === 'object') Object.keys(saved[k]).forEach(function (kk) { d[k][kk] = saved[k][kk]; });
      else d[k] = saved[k];
    });
    return d;
  }

  function optionCard(o) {   /* o: art, title, desc, on, onclick, cls, i; photo = image path for a photo card */
    if (o.photo) {
      var pb = h('button', { type: 'button', class: 'ob2-goal ob2-rise' + (o.on ? ' on' : ''), 'aria-pressed': o.on ? 'true' : 'false', onclick: o.onclick },
        h('img', { class: 'ph', src: o.photo, alt: '', loading: 'eager', decoding: 'async' }), h('span', { class: 'shade', 'aria-hidden': 'true' }),
        h('span', { class: 'rad', html: TICK, 'aria-hidden': 'true' }), h('span', { class: 'gt' }, h('strong', null, o.title), o.desc ? h('span', { class: 'd' }, o.desc) : null));
      pb.style.setProperty('--i', o.i || 0); return pb;
    }
    var b = h('button', { type: 'button', class: 'ob2-card ob2-rise ' + (o.cls || '') + (o.on ? ' on' : ''), 'aria-pressed': o.on ? 'true' : 'false', onclick: o.onclick });
    b.style.setProperty('--i', o.i || 0);
    if (o.art) b.appendChild(h('span', { class: 'art', html: o.art }));
    if (o.ico) b.appendChild(h('span', { class: 'ico', html: o.ico }));
    if (o.row) { b.appendChild(h('span', { class: 'txt' }, h('strong', null, o.title), o.desc ? h('span', { class: 'd' }, o.desc) : null)); }
    else { b.appendChild(h('strong', null, o.title)); if (o.desc) b.appendChild(h('span', { class: 'd' }, o.desc)); }
    b.appendChild(h('span', { class: 'tick', html: TICK }));
    return b;
  }
  function setOn(btn, on) { btn.classList.toggle('on', !!on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function chip(label, on, fn) {
    var b = h('button', { type: 'button', class: 'ob2-chip', 'aria-pressed': on ? 'true' : 'false', onclick: function () { fn(b); } }, label);
    return b;
  }
  function seg(options, current, fn) {
    var wrap = h('div', { class: 'ob2-seg', role: 'group' });
    options.forEach(function (o) { var b = h('button', { type: 'button', 'aria-pressed': current === o[0] ? 'true' : 'false', onclick: function () { Array.prototype.forEach.call(wrap.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); fn(o[0]); } }, o[1]); wrap.appendChild(b); });
    return wrap;
  }
  function field(label, input, id) { return h('div', { class: 'ob2-field ob2-rise' }, h('label', { for: id }, label), input); }
  function inView(n) { return n; }

  F.views.onboarding = function (params) {
    var A = F.obArt;
    var saved = loadSaved();
    var d = params && params.draft ? mergeDraft(params.draft) : mergeDraft(saved && saved.d);
    d._t = d._t || {};
    if (!d.name) { var nm = F.pendingName || (F.account && F.account.name) || ''; d.name = F.check.cleanName ? F.check.cleanName(nm.split(' ')[0]) : nm.split(' ')[0]; }
    var cur = params && params.draft ? 0 : Math.max(0, saved && saved.step ? saved.step : 0);

    var root = h('div', { class: 'ob2' });
    root.appendChild(F.obDefs());
    root.appendChild(h('div', { class: 'ob2-bg', 'aria-hidden': 'true' }));
    var back = h('button', { type: 'button', class: 'ob2-back', 'aria-label': 'Back', html: BACK_ICON, onclick: function () { go(cur - 1, 'back'); } });
    var progFill = h('i');
    var count = h('span', { class: 'ob2-count', 'aria-live': 'polite' });
    var prog = h('div', { class: 'ob2-prog', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, progFill);
    root.appendChild(h('div', { class: 'ob2-top' }, back, prog, count));
    var stageEl = h('main', { class: 'ob2-stage', id: 'ob-main' });
    root.appendChild(stageEl);
    var errEl = h('div', { class: 'ob2-err', role: 'alert' });
    var goBtn = h('button', { type: 'button', class: 'ob2-go' });
    var skipBtn = h('button', { type: 'button', class: 'ob2-skip', hidden: true });
    root.appendChild(h('div', { class: 'ob2-foot' }, errEl, goBtn, skipBtn));

    var editing = false, screen = null, S = null, busy = false, touchedScreen = false, mounts = [];
    var save = (function () { var t = null; return function () { clearTimeout(t); t = setTimeout(function () { storeSaved({ d: d, step: cur, at: Date.now() }); }, 250); }; })();

    /* shared by every screen */
    var api = {
      refresh: function (user) {
        if (user) touchedScreen = true;
        var msg = S && S.ready ? S.ready() : '';
        goBtn.disabled = !!msg;
        errEl.textContent = msg && touchedScreen ? msg : '';
        save();
      },
      mount: function (fn) { mounts.push(fn); }
    };

    /* ------------------------------------------------ screens ------------------------------------------------ */
    var STEPS = [];

    STEPS.push({ key: 'basic', title: 'Let’s start with you', sub: 'Your name and age. We use age to keep training safe.',
      build: function () {
        var nameIn = h('input', { id: 'ob-name', type: 'text', maxlength: 20, autocomplete: 'given-name', placeholder: 'What should we call you?', value: d.name, oninput: function (e) { d.name = e.target.value; api.refresh(true); } });
        var ageIn = h('input', { id: 'ob-age', type: 'number', inputmode: 'numeric', min: 15, max: 90, placeholder: '15 or older', value: d.age == null ? '' : d.age, oninput: function (e) { var v = parseFloat(e.target.value); d.age = isNaN(v) ? null : v; api.refresh(true); } });
        var sexWrap = h('div', { class: 'ob2-chips ob2-rise' });
        [['female', 'Female'], ['male', 'Male'], ['', 'Prefer not to say']].forEach(function (o) {
          var c = chip(o[1], d.sex === o[0], function () { d.sex = o[0]; Array.prototype.forEach.call(sexWrap.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); c.setAttribute('aria-pressed', 'true'); api.refresh(true); });
          sexWrap.appendChild(c);
        });
        return h('div', { class: 'ob2-screen-body' }, field('First name', nameIn, 'ob-name'), field('Age', ageIn, 'ob-age'),
          h('div', { class: 'ob2-field ob2-rise' }, h('span', { class: 'ob2-label' }, 'Sex (optional)'), sexWrap, h('p', { class: 'ob2-note' }, 'Only used to refine calorie estimates. STRIVON is for ages 15 and up.')),
          h('button', { type: 'button', class: 'ob2-skip', onclick: function () { F.sheet('Restore a backup', F.restoreBox(function () { F.go('home'); })); } }, 'I have a backup to restore'));
      },
      ready: function () { return F.check.name(d.name) || F.check.age(d.age) || ''; } });

    /* goal screen: eight photo cards, pick one or more (the first one picked leads the plan) */
    var GI = function (d1) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d1 + '</svg>'; };
    var GOALS8 = [
      ['muscle', 'Build Muscle', 'Increase muscle size and shape your body.', GI('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>')],
      ['strength', 'Get Stronger', 'Lift more and boost your strength.', GI('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>')],
      ['fitness', 'Improve Overall Fitness', 'Be healthier, more active and perform better.', GI('<path d="M2.5 17h19v-1.5c0-1.5-1-2.5-2.5-3l-4-1-2-3-2 1.5-2.5 1.5L4 13.5c-1 .5-1.5 1.5-1.5 2.5z"/><path d="M2.5 17v1.5h19V17"/>')],
      ['endurance', 'Improve Endurance', 'Train longer without getting exhausted.', GI('<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>')],
      ['athletic', 'Balanced, Athletic Physique', 'Build a lean, strong and proportional body.', GI('<path d="M8 3l-5 3 2 4 3-1v11h8V9l3 1 2-4-5-3c-.5 1.5-1.8 2.2-3 2.2S8.5 4.5 8 3z"/>')],
      ['fatloss', 'Lose Excess Body Fat', 'Reduce body fat and get leaner.', GI('<path d="M12 2c.5 3.5 5.5 6 5.5 11a5.5 5.5 0 01-11 0c0-2 1-3.200 2-4 .2 1.5.8 2.2 1.7 2.5C10 9 10.500 5 12 2z"/>')],
      ['maintain', 'Maintain Current Physique', 'Keep your current shape and stay fit.', GI('<path d="M20 11a8 8 0 00-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0014 4.5L20 15M20 20v-5h-5"/>')],
      ['habit', 'Build a Training Habit', 'Be consistent and make training a routine.', GI('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4"/>')]];
    STEPS.push({ key: 'goal', title: 'What are your main fitness goals?', accent: 'fitness goals?', sub: 'Choose one or more goals that matter most to you.',
      build: function () {
        if (!Array.isArray(d.goals)) d.goals = [];
        var grid = h('div', { class: 'ob2-grid ob2-goals' }), btns = {};
        function paint() { Object.keys(btns).forEach(function (k) { setOn(btns[k], d.goals.indexOf(k) >= 0); }); }
        function toggle(id) {
          var i = d.goals.indexOf(id);
          if (i >= 0) d.goals.splice(i, 1); else d.goals.push(id);
          d.primaryGoal = d.goals[0] || null; d._t.goal = d.goals.length ? 1 : 0; paint(); api.refresh(true);
        }
        GOALS8.forEach(function (g, i) {
          var b = h('button', { type: 'button', class: 'ob2-goal ob2-rise', 'aria-pressed': d.goals.indexOf(g[0]) >= 0 ? 'true' : 'false', onclick: function () { toggle(g[0]); } },
            h('img', { class: 'ph', src: '/app/img/goals/' + g[0] + '.jpg', alt: '', loading: i < 4 ? 'eager' : 'lazy', decoding: 'async' }),
            h('span', { class: 'shade', 'aria-hidden': 'true' }),
            h('span', { class: 'gi', html: g[3], 'aria-hidden': 'true' }),
            h('span', { class: 'rad', html: TICK, 'aria-hidden': 'true' }),
            h('span', { class: 'gt' }, h('strong', null, g[1]), h('span', { class: 'd' }, g[2])));
          b.style.setProperty('--i', i); btns[g[0]] = b; grid.appendChild(b);
        });
        paint();
        return h('div', { class: 'ob2-screen-body' }, grid);
      },
      ready: function () { return d.goals && d.goals.length ? '' : 'Pick at least one goal.'; } });

    var EXP = [['beginner', 'Beginner', 'Under 6 months of regular training', 'We will start light, teach the basics and build the habit first.'],
      ['intermediate', 'Intermediate', '6 months to 2 years', 'You know the main lifts, so we can add more volume and variety.'],
      ['advanced', 'Advanced', 'More than 2 years', 'Expect heavier, more demanding sessions and harder variations.']];
    STEPS.push({ key: 'exp', title: 'How much training experience do you have?', sub: 'Be honest: starting at the right level gets better results and keeps you injury-free.',
      build: function () {
        var list = h('div', { class: 'ob2-grid one' }), btns = {}, desc = h('p', { class: 'ob2-desc' });
        function paint() { EXP.forEach(function (e) { setOn(btns[e[0]], d._t.exp && d.experience === e[0]); }); list.classList.toggle('has-pick', !!d._t.exp); var e = EXP.filter(function (x) { return d._t.exp && x[0] === d.experience; })[0]; desc.textContent = e ? e[3] : ''; desc.hidden = !e; desc.style.animation = 'none'; void desc.offsetWidth; desc.style.animation = ''; }
        EXP.forEach(function (e, i) { btns[e[0]] = optionCard({ art: A.exp[e[0]], row: true, cls: 'rowcard', title: e[1], desc: e[2], i: i, on: d._t.exp && d.experience === e[0], onclick: function () { d.experience = e[0]; d._t.exp = 1; paint(); api.refresh(true); } }); list.appendChild(btns[e[0]]); });
        paint();
        return h('div', { class: 'ob2-screen-body' }, list, desc);
      },
      ready: function () { return d._t.exp ? '' : 'Choose your level to continue.'; } });

    STEPS.push({ key: 'fitness', title: 'A quick fitness check', sub: 'A few max-rep tests so your plan starts at the right level. Enter 0 if you cannot do one.',
      build: function () {
        var box = h('div', { class: 'card ob2-legacy ob2-rise' }, F.formFitness(d));
        ['input', 'change'].forEach(function (ev) { box.addEventListener(ev, function () { api.refresh(true); }); });
        api.mount(function () { var a = box.querySelector('#ft-act'); var f = a && a.closest('.field'); if (f) f.hidden = true; });
        return h('div', { class: 'ob2-screen-body' }, box);
      },
      ready: function () { return F.validate.fitness(d) || ''; } });

    /* height: vertical ruler */
    STEPS.push({ key: 'height', title: 'How tall are you?', sub: 'Scroll the ruler. Height helps size your calorie and nutrition targets.',
      build: function () {
        var unit = d.units.h === 'ft' ? 'ft' : 'cm', TH = 14, cm = d.heightCm || 170, current = null, settle = false;
        var big = h('div', { class: 'ob2-big' }), sup = h('div', { class: 'ob2-hint' });
        var holder = h('div', { class: 'ob2-vrul ob2-rise' });
        function R() { return unit === 'cm' ? { min: 120, max: 230 } : { min: 47, max: 91 }; }
        function toV(c) { return unit === 'cm' ? Math.round(c) : Math.round(c / 2.54); }
        function toCm(v) { return unit === 'cm' ? v : Math.round(v * 2.54); }
        function show(v, animate) {
          if (unit === 'cm') big.innerHTML = v + '<small>cm</small>'; else big.innerHTML = Math.floor(v / 12) + '<small>ft</small> ' + (v % 12) + '<small>in</small>';
          var c = toCm(v), f = F.units.cmToFtIn(c);
          sup.textContent = unit === 'cm' ? 'About ' + f.ft + ' ft ' + f.inch + ' in' : 'About ' + c + ' cm';
          if (animate) { big.classList.remove('tick'); void big.offsetWidth; big.classList.add('tick'); }
        }
        var sc;
        function build() {
          holder.innerHTML = ''; var r = R();
          sc = h('div', { class: 'ob2-vscroll', tabindex: 0, role: 'slider', 'aria-label': 'Height', 'aria-valuemin': r.min, 'aria-valuemax': r.max });
          var padT = h('div', { class: 'pad' }), padB = h('div', { class: 'pad' });
          sc.appendChild(padT);
          for (var v = r.max; v >= r.min; v--) {
            var major = unit === 'cm' ? v % 10 === 0 : v % 12 === 0, mid = unit === 'cm' ? v % 5 === 0 : v % 6 === 0;
            var t = h('div', { class: 't' + (major || mid ? ' m' : '') });
            if (major) t.appendChild(h('b', null, unit === 'cm' ? String(v) : (v / 12) + ' ft'));
            t.appendChild(h('i')); sc.appendChild(t);
          }
          sc.appendChild(padB);
          holder.appendChild(sc); holder.appendChild(h('div', { class: 'ob2-vind', 'aria-hidden': 'true' }));
          var raf = 0;
          sc.addEventListener('scroll', function () {
            if (raf) return;
            raf = requestAnimationFrame(function () {
              raf = 0; var rr = R(), idx = Math.max(0, Math.min(rr.max - rr.min, Math.round(sc.scrollTop / TH))), v2 = rr.max - idx;
              if (v2 === current) return; current = v2; show(v2, settle); sc.setAttribute('aria-valuenow', v2);
              if (settle) { d.heightCm = toCm(v2); d._t.height = 1; api.refresh(true); }
            });
          }, { passive: true });
          sc.addEventListener('keydown', function (e) { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); nudge(e.key === 'ArrowUp' ? 1 : -1); } });
        }
        function place(v) { var r = R(), pad = Math.max(0, holder.clientHeight / 2 - TH / 2); sc.firstChild.style.height = pad + 'px'; sc.lastChild.style.height = pad + 'px'; current = null; settle = false; sc.scrollTop = (r.max - Math.max(r.min, Math.min(r.max, v))) * TH; show(Math.max(r.min, Math.min(r.max, v)), false); setTimeout(function () { settle = true; }, 220); }
        function nudge(dv) { var r = R(), v = Math.max(r.min, Math.min(r.max, (current == null ? toV(cm) : current) + dv)); sc.scrollTo({ top: (r.max - v) * TH, behavior: 'smooth' }); }
        build();
        api.mount(function () { place(toV(cm)); d.heightCm = d.heightCm || cm; });
        var unitSeg = seg([['cm', 'cm'], ['ft', 'ft / in']], unit, function (u) { cm = current != null ? toCm(current) : cm; unit = u; d.units.h = u; build(); place(toV(cm)); d.heightCm = cm; api.refresh(true); });
        var minus = h('button', { type: 'button', 'aria-label': 'Shorter', onclick: function () { nudge(-1); } }, '−'), plus = h('button', { type: 'button', 'aria-label': 'Taller', onclick: function () { nudge(1); } }, '+');
        return h('div', { class: 'ob2-screen-body' }, unitSeg, h('div', { class: 'ob2-read ob2-rise' }, big, sup), holder, h('div', { class: 'ob2-step' }, minus, plus));
      },
      ready: function () { return d.heightCm ? F.check.heightCm(d.heightCm) : ''; } });

    /* weight: horizontal ruler, skippable */
    STEPS.push({ key: 'weight', title: 'What is your current weight?', sub: 'Scroll the ruler. It sets your starting calories. You can skip this and add it later.',
      build: function () {
        var unit = d.units.w === 'lb' ? 'lb' : 'kg', TW = 12, kg = d.weightEstimated ? null : d.weightKg, current = null, settle = false;
        var big = h('div', { class: 'ob2-big' }), sup = h('div', { class: 'ob2-hint' }), holder = h('div', { class: 'ob2-hrul ob2-rise' });
        function R() { return unit === 'kg' ? { min: 30, max: 250, step: 0.5 } : { min: 66, max: 551, step: 1 }; }
        function valOf(i) { var r = R(); return Math.round((r.min + i * r.step) * 10) / 10; }
        function idxOf(v) { var r = R(); return Math.round((v - r.min) / r.step); }
        function toKg(v) { return unit === 'kg' ? v : Math.round(v / 2.20462 * 10) / 10; }
        function show(v, animate) {
          big.innerHTML = (unit === 'kg' ? v.toFixed(1) : String(v)) + '<small>' + unit + '</small>';
          var k = toKg(v); sup.textContent = unit === 'kg' ? 'About ' + Math.round(k * 2.20462) + ' lb' : 'About ' + (Math.round(k * 10) / 10) + ' kg';
          if (animate) { big.classList.remove('tick'); void big.offsetWidth; big.classList.add('tick'); }
        }
        var sc;
        function build() {
          holder.innerHTML = ''; var r = R(), n = Math.round((r.max - r.min) / r.step);
          sc = h('div', { class: 'ob2-hscroll', tabindex: 0, role: 'slider', 'aria-label': 'Weight', 'aria-valuemin': r.min, 'aria-valuemax': r.max });
          sc.appendChild(h('div', { class: 'pad' }));
          for (var i = 0; i <= n; i++) {
            var v = valOf(i), whole = Math.abs(v - Math.round(v)) < 0.01;
            var major = unit === 'kg' ? whole && Math.round(v) % 5 === 0 : Math.round(v) % 10 === 0, t = h('div', { class: 't' + (major ? ' m' : '') });
            t.appendChild(h('i')); if (major && (unit === 'kg' ? Math.round(v) % 10 === 0 : Math.round(v) % 20 === 0)) t.appendChild(h('b', null, String(Math.round(v)))); sc.appendChild(t);
          }
          sc.appendChild(h('div', { class: 'pad' }));
          holder.appendChild(sc); holder.appendChild(h('div', { class: 'ob2-hind', 'aria-hidden': 'true' }));
          var raf = 0;
          sc.addEventListener('scroll', function () {
            if (raf) return;
            raf = requestAnimationFrame(function () {
              raf = 0; var rr = R(), n2 = Math.round((rr.max - rr.min) / rr.step), idx = Math.max(0, Math.min(n2, Math.round(sc.scrollLeft / TW))), v2 = valOf(idx);
              if (v2 === current) return; current = v2; show(v2, settle); sc.setAttribute('aria-valuenow', v2);
              if (settle) { d.weightKg = toKg(v2); d.weightEstimated = false; d._t.weight = 1; api.refresh(true); }
            });
          }, { passive: true });
          sc.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); nudge(e.key === 'ArrowRight' ? 1 : -1); } });
        }
        function place(v) { var r = R(), i = Math.max(0, Math.min(Math.round((r.max - r.min) / r.step), idxOf(v))); current = null; settle = false; sc.scrollLeft = i * TW; show(valOf(i), false); setTimeout(function () { settle = true; }, 220); }
        function nudge(dv) { var r = R(), n2 = Math.round((r.max - r.min) / r.step), i = Math.max(0, Math.min(n2, (current == null ? idxOf(70) : idxOf(current)) + dv)); sc.scrollTo({ left: i * TW, behavior: 'smooth' }); }
        build();
        api.mount(function () { place(kg ? (unit === 'kg' ? kg : Math.round(kg * 2.20462)) : (unit === 'kg' ? 70 : 154)); if (kg) d._t.weight = 1; api.refresh(false); });
        var unitSeg = seg([['kg', 'kg'], ['lb', 'lb']], unit, function (u) { var k = current != null ? toKg(current) : (kg || 70); unit = u; d.units.w = u; build(); place(u === 'kg' ? k : Math.round(k * 2.20462)); });
        var minus = h('button', { type: 'button', 'aria-label': 'Lighter', onclick: function () { nudge(-1); } }, '−'), plus = h('button', { type: 'button', 'aria-label': 'Heavier', onclick: function () { nudge(1); } }, '+');
        return h('div', { class: 'ob2-screen-body' }, unitSeg, h('div', { class: 'ob2-read ob2-rise' }, big, sup), holder, h('div', { class: 'ob2-step' }, minus, plus),
          h('p', { class: 'ob2-note ob2-rise' }, 'Weight is private. It is only used for calories and your own progress chart.'));
      },
      ready: function () { return d._t.weight ? F.check.weightKg(d.weightKg) || '' : 'Scroll to set your weight, or skip.'; },
      skip: { label: 'Skip for now', fn: function () {
        var hcm = d.heightCm || 170; d.weightKg = Math.round(22 * Math.pow(hcm / 100, 2) * 10) / 10; d.weightEstimated = true; d._t.weight = 1; } } });

    var ACTS = [['sedentary', 'Sedentary', 'Mostly sitting, such as a desk job.', A.activity.sedentary], ['light', 'Lightly Active', 'Some walking, on your feet a bit.', A.activity.light],
      ['moderate', 'Moderately Active', 'On your feet and moving most of the day.', A.activity.moderate], ['high', 'Very Active', 'Physical job or lots of sport.', A.activity.high]];
    STEPS.push({ key: 'activity', title: 'How active are you throughout the day?', sub: 'Outside your workouts. This sets how many calories your body uses each day.',
      build: function () {
        var grid = h('div', { class: 'ob2-grid' }), btns = {}, desc = h('p', { class: 'ob2-desc' });
        function paint() { ACTS.forEach(function (a) { setOn(btns[a[0]], d._t.act && d.fit && d.fit.activity === a[0]); }); grid.classList.toggle('has-pick', !!d._t.act); var a = ACTS.filter(function (x) { return d._t.act && d.fit && d.fit.activity === x[0]; })[0]; desc.textContent = a ? a[2] : ''; }
        ACTS.forEach(function (a, i) { btns[a[0]] = optionCard({ photo: '/app/img/opt/act-' + a[0] + '.jpg', title: a[1], desc: a[2], i: i, on: d._t.act && d.fit && d.fit.activity === a[0], onclick: function () { if (!d.fit) d.fit = F.defaultFit(); d.fit.activity = a[0]; d._t.act = 1; paint(); api.refresh(true); } }); grid.appendChild(btns[a[0]]); });
        paint(); return h('div', { class: 'ob2-screen-body' }, grid);
      },
      ready: function () { return d._t.act ? '' : 'Pick the one that fits your day best.'; } });

    var VEN = [['commercial', 'Commercial Gym', 'Machines, cables and free weights.', A.venue.commercial], ['homegym', 'Home Gym', 'A rack, barbell, bench and dumbbells.', A.venue.homegym],
      ['dumbbells', 'Home — Dumbbells', 'Dumbbells and a bit of space.', A.venue.dumbbells], ['bodyweight', 'Bodyweight Only', 'No equipment needed.', A.venue.bodyweight]];
    STEPS.push({ key: 'venue', title: 'Where will you train?', sub: 'This sets your starting list of equipment. You can change it on the equipment screen.',
      build: function () {
        var grid = h('div', { class: 'ob2-grid' }), btns = {};
        function paint() { VEN.forEach(function (v) { setOn(btns[v[0]], d.venue === v[0]); }); grid.classList.toggle('has-pick', !!d.venue); }
        function pick(id) {
          if (d.venue !== id) {
            d.venue = id; d.location = id === 'commercial' ? 'gym' : 'home';
            d.equipment = id === 'commercial' ? F.GYM_EQUIP.slice() : id === 'homegym' ? ['barbell', 'dumbbells', 'bench', 'pullup_bar'] : id === 'dumbbells' ? ['dumbbells'] : [];
            d._t.equip = 1;
          }
          paint(); api.refresh(true);
        }
        VEN.forEach(function (v, i) { btns[v[0]] = optionCard({ photo: '/app/img/opt/ven-' + v[0] + '.jpg', title: v[1], desc: v[2], i: i, on: d.venue === v[0], onclick: function () { pick(v[0]); } }); grid.appendChild(btns[v[0]]); });
        paint(); return h('div', { class: 'ob2-screen-body' }, grid);
      },
      ready: function () { return d.venue ? '' : 'Choose where you will train.'; } });

    var TYP = [['weights', 'Weight Training', 'Build strength through structured resistance training.', A.type.weights], ['calisthenics', 'Calisthenics', 'Develop strength through controlled bodyweight movements.', A.type.calisthenics],
      ['hybrid', 'Hybrid Training', 'Combine resistance training, calisthenics and conditioning.', A.type.hybrid], ['athletic', 'Athletic Training', 'Improve movement, coordination, mobility and physical performance.', A.type.athletic]];
    STEPS.push({ key: 'type', title: 'What type of training interests you?', sub: 'This changes the balance between weights, bodyweight work and conditioning in your plan.',
      build: function () {
        var grid = h('div', { class: 'ob2-grid' }), btns = {};
        function paint() { TYP.forEach(function (t) { setOn(btns[t[0]], d.trainType === t[0]); }); grid.classList.toggle('has-pick', !!d.trainType); }
        TYP.forEach(function (t, i) { btns[t[0]] = optionCard({ photo: '/app/img/opt/typ-' + t[0] + '.jpg', title: t[1], desc: t[2], i: i, on: d.trainType === t[0], onclick: function () { d.trainType = t[0]; paint(); api.refresh(true); } }); grid.appendChild(btns[t[0]]); });
        paint(); return h('div', { class: 'ob2-screen-body' }, grid);
      },
      ready: function () { return d.trainType ? '' : 'Pick the style you like most.'; } });

    STEPS.push({ key: 'days', title: 'How many sessions per week?', sub: 'Choose 2 to 6 training days. Tap a day to move it.',
      build: function () {
        if (!d.days || d.days.length < 2) d.days = SPLIT_DAYS[3].slice();
        var big = h('div', { class: 'ob2-big ob2-rise' }), cal = h('div', { class: 'ob2-days ob2-rise' }), pickRow = h('div', { class: 'ob2-count-pick ob2-rise' }), plan = h('div', { class: 'ob2-plan' }), why = h('p', { class: 'ob2-note' });
        var dayBtns = [], numBtns = {};
        F.DAY_NAMES.forEach(function (nm, i) { var b = h('button', { type: 'button', class: 'ob2-day', 'aria-pressed': 'false', 'aria-label': nm, onclick: function () { toggle(i); } }, h('span', null, nm), h('span', { html: DUMBBELL_ICON })); dayBtns.push(b); cal.appendChild(b); });
        [2, 3, 4, 5, 6].forEach(function (n) { var b = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': n + ' days a week', onclick: function () { d.days = SPLIT_DAYS[n].slice(); d._t.days = 1; paint(); api.refresh(true); } }, String(n)); numBtns[n] = b; pickRow.appendChild(b); });
        function toggle(i) {
          var at = d.days.indexOf(i), next = d.days.slice();
          if (at !== -1) { if (next.length <= 2) { errEl.textContent = 'Pick at least 2 days.'; return; } next.splice(at, 1); } else { if (next.length >= 6) { errEl.textContent = 'Pick 6 days or fewer so you keep a rest day.'; return; } next.push(i); }
          errEl.textContent = ''; d.days = next.sort(function (a, b) { return a - b; }); d._t.days = 1; paint(); api.refresh(true);
        }
        function paint() {
          var n = d.days.length; big.innerHTML = n + '<small>' + (n === 1 ? 'day' : 'days') + ' a week</small>'; big.classList.remove('tick'); void big.offsetWidth; big.classList.add('tick');
          dayBtns.forEach(function (b, i) { var on = d.days.indexOf(i) !== -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          Object.keys(numBtns).forEach(function (k) { numBtns[k].setAttribute('aria-pressed', String(+k === n)); });
          var rec = F.recommendSplit({ days: d.days, experience: d.experience, primaryGoal: d.primaryGoal }), cyc = SESSION_CYCLE[rec.split] || SESSION_CYCLE.full;
          plan.innerHTML = ''; d.days.forEach(function (di, k) { var row = h('div', null, h('b', null, F.DAY_NAMES[di]), h('span', null, cyc[k % cyc.length])); row.style.setProperty('--i', k); plan.appendChild(row); });
          why.textContent = rec.reason;
        }
        paint();
        return h('div', { class: 'ob2-screen-body' }, big, pickRow, cal, plan, why);
      },
      ready: function () { return d.days && d.days.length >= 2 && d.days.length <= 6 ? '' : 'Pick between 2 and 6 days.'; } });

    var DUR = [[20, '20 minutes', 'Short and focused'], [30, '30 minutes', 'Quick but complete'], [45, '45 minutes', 'A balanced session'], [60, '60 minutes', 'Room for more volume'], [75, '75+ minutes', 'Long, thorough sessions']];
    STEPS.push({ key: 'duration', title: 'How much time can you dedicate to each workout?', sub: 'Includes a short warm-up. Shorter sessions get fewer, more focused exercises.',
      build: function () {
        var list = h('div', { class: 'ob2-grid one' }), btns = {};
        function paint() { DUR.forEach(function (x) { setOn(btns[x[0]], d._t.dur && d.duration === x[0]); }); list.classList.toggle('has-pick', !!d._t.dur); }
        DUR.forEach(function (x, i) { btns[x[0]] = optionCard({ ico: A.clock(x[0]), row: true, cls: 'rowcard', title: x[1], desc: x[2], i: i, on: d._t.dur && d.duration === x[0], onclick: function () { d.duration = x[0]; d._t.dur = 1; paint(); api.refresh(true); } }); list.appendChild(btns[x[0]]); });
        return h('div', { class: 'ob2-screen-body' }, list);
      },
      ready: function () { return d._t.dur ? '' : 'Choose how long you can train.'; } });

    var EQ = [['dumbbells', 'Dumbbells'], ['barbell', 'Barbells'], ['machines', 'Weight machines'], ['bands', 'Resistance bands'], ['pullup_bar', 'Pull-up bar'], ['bench', 'Bench'], ['kettlebell', 'Kettlebell'], ['rings', 'Gym rings']];
    STEPS.push({ key: 'equipment', title: 'What equipment can you access?', sub: 'Select everything you can use. Your plan will never include an exercise that needs something you did not pick.',
      build: function () {
        var grid = h('div', { class: 'ob2-grid three' }), btns = {}, list = EQ.slice();
        if (d.location === 'gym' || d.equipment.indexOf('cables') !== -1) list.push(['cables', 'Cable machine']);
        list.push(['backpack', 'Loaded backpack'], ['none', 'No equipment']);
        var noneKey = 'none';
        function paint() { list.forEach(function (e) { var on = e[0] === noneKey ? d._t.equip && d.equipment.length === 0 : d.equipment.indexOf(e[0]) !== -1; setOn(btns[e[0]], on); }); }
        list.forEach(function (e, i) {
          btns[e[0]] = optionCard({ ico: A.equip[e[0]], title: e[1], cls: 'compact ob2-float', i: i, onclick: function () {
            if (e[0] === noneKey) d.equipment = []; else { var at = d.equipment.indexOf(e[0]); if (at === -1) d.equipment.push(e[0]); else d.equipment.splice(at, 1); }
            d._t.equip = 1; paint(); api.refresh(true);
          } });
          grid.appendChild(btns[e[0]]);
        });
        paint();
        return h('div', { class: 'ob2-screen-body' }, grid, h('p', { class: 'ob2-note' }, 'Bodyweight exercises are always included.'));
      },
      ready: function () { return d._t.equip ? '' : 'Select what you have, or choose No equipment.'; } });

    STEPS.push({ key: 'focus', title: 'Which areas would you like to focus on?', sub: 'Choose as many as you like. These get extra exercises when a session has room. It shapes exercise choice, not a promise of results.',
      build: function () {
        d.focusAreas = d.focusAreas || [];
        var grid = h('div', { class: 'ob2-grid three' }), btns = {}, keys = Object.keys(AREA).concat(['full']);
        function sync() {
          var set = {}; (d.focusAreas || []).forEach(function (k) { if (AREA[k]) AREA[k][1].forEach(function (m) { set[m] = 1; }); });
          d.priority = Object.keys(set);
        }
        function paint() { keys.forEach(function (k) { setOn(btns[k], d.focusAreas.indexOf(k) !== -1); }); }
        keys.forEach(function (k, i) {
          var label = k === 'full' ? 'Full body' : AREA[k][0];
          btns[k] = optionCard({ ico: A.body(k), title: label, cls: 'compact ob2-float', i: i, onclick: function () {
            if (k === 'full') d.focusAreas = d.focusAreas.indexOf('full') !== -1 ? [] : ['full'];
            else { d.focusAreas = d.focusAreas.filter(function (x) { return x !== 'full'; }); var at = d.focusAreas.indexOf(k); if (at === -1) d.focusAreas.push(k); else d.focusAreas.splice(at, 1); }
            sync(); paint(); api.refresh(true);
          } });
          grid.appendChild(btns[k]);
        });
        sync(); paint();
        return h('div', { class: 'ob2-screen-body' }, grid);
      },
      ready: function () { return ''; }, skip: { label: 'No preference', fn: function () { d.focusAreas = []; d.priority = []; } }, optional: true });

    STEPS.push({ key: 'avoid', title: 'Anything we should protect?', sub: 'Exercises that load these areas heavily are left out. This is not medical advice. If something hurts, see a doctor or physiotherapist.',
      build: function () {
        var chips = h('div', { class: 'ob2-chips ob2-rise' });
        Object.keys(F.LIMIT_KEYS).forEach(function (k) { var c = chip(F.LIMIT_KEYS[k], d.limits.indexOf(k) !== -1, function () { var at = d.limits.indexOf(k); if (at === -1) d.limits.push(k); else d.limits.splice(at, 1); c.setAttribute('aria-pressed', at === -1 ? 'true' : 'false'); api.refresh(true); }); chips.appendChild(c); });
        var note = h('input', { id: 'ob-limit', type: 'text', maxlength: 200, placeholder: 'Anything else to keep in mind (just for you)', value: d.limitNote || '', oninput: function (e) { d.limitNote = e.target.value; api.refresh(true); } });
        return h('div', { class: 'ob2-screen-body' }, chips, field('Notes (optional)', note, 'ob-limit'));
      },
      ready: function () { return ''; }, skip: { label: 'Nothing to avoid', fn: function () { /* keep whatever is ticked */ } }, optional: true });

    STEPS.push({ key: 'food', title: 'Your food', sub: 'So your meal plan fits your life, your budget and any allergies.',
      build: function () { return h('div', { class: 'ob2-screen-body' }, h('div', { class: 'card ob2-legacy ob2-rise' }, F.formNutrition(d))); },
      ready: function () { return ''; } });

    function rows() {
      var f = d.heightCm ? (d.units.h === 'ft' ? (function (c) { var x = F.units.cmToFtIn(c); return x.ft + ' ft ' + x.inch + ' in'; })(d.heightCm) : d.heightCm + ' cm') : 'Not given';
      var wt = d.weightEstimated ? 'Not given' : (d.weightKg ? F.units.kgToDisp(d.weightKg, d.units.w) + ' ' + d.units.w : 'Not given');
      return [
        ['Main goal', (d.goals && d.goals.length ? d.goals.map(F.goalLabel).join(', ') : 'Not chosen'), 1], ['Experience', d.experience ? d.experience.charAt(0).toUpperCase() + d.experience.slice(1) : '', 2],
        ['About you', (d.name || '') + (d.age ? ', ' + d.age : ''), 0], ['Height and weight', f + ' · ' + wt, 4], ['Daily activity', ACT[d.fit && d.fit.activity] || '', 6],
        ['Where you train', VENUES[d.venue] || '', 7], ['Training style', TYPES[d.trainType] || '', 8],
        ['Sessions per week', d.days.length + ' days (' + d.days.map(function (i) { return F.DAY_NAMES[i]; }).join(', ') + ')', 9], ['Workout length', d.duration + (d.duration >= 75 ? '+' : '') + ' minutes', 10],
        ['Equipment', d.equipment.length ? d.equipment.map(function (k) { return F.EQUIP_LABEL[k] || k; }).join(', ') : 'Bodyweight only', 11],
        ['Focus areas', d.focusAreas && d.focusAreas.length ? d.focusAreas.map(function (k) { return k === 'full' ? 'Full body' : AREA[k][0]; }).join(', ') : 'No preference', 12],
        ['Protecting', d.limits.length ? d.limits.map(function (k) { return F.LIMIT_KEYS[k]; }).join(', ') : 'Nothing', 13], ['Food', (d.nutrition && d.nutrition.diet && d.nutrition.diet !== 'any') ? d.nutrition.diet : 'Eats everything', 14]
      ];
    }
    STEPS.push({ key: 'review', title: 'Ready to build your plan?', sub: 'Check your answers. Tap any row to change it.', final: true,
      build: function () {
        var card = h('div', { class: 'ob2-review ob2-rise' });
        card.appendChild(h('div', { class: 'hd' }, h('b', null, (d.name ? d.name + '’s' : 'Your') + ' plan'), h('span', null, 'Built around your goals, equipment and schedule')));
        rows().forEach(function (r) { card.appendChild(h('button', { type: 'button', class: 'ob2-rrow', onclick: function () { editing = true; go(r[2], 'back'); } }, h('span', { class: 'k' }, r[0]), h('span', { class: 'v' }, r[1]), h('span', { class: 'e' }, 'Edit'))); });
        return h('div', { class: 'ob2-screen-body' }, card, d.weightEstimated ? h('p', { class: 'ob2-note' }, 'You skipped weight, so calories use an estimate for your height. Add your real weight in Profile any time.') : null);
      },
      ready: function () { return ''; } });

    /* ------------------------------------------------ engine ------------------------------------------------ */
    function buildScreen(i) {
      S = STEPS[i]; mounts = []; touchedScreen = false;
      var body = S.build();
      var el = h('section', { class: 'ob2-screen', 'aria-labelledby': 'ob-h' },
        h('div', { class: 'ob2-rise' }, h('h1', { id: 'ob-h', tabindex: -1 }, S.accent && S.title.indexOf(S.accent) > 0 ? [S.title.slice(0, S.title.indexOf(S.accent)), h('span', { class: 'acc' }, S.accent)] : S.title), h('p', { class: 'ob2-sub' }, S.sub), S.optional ? h('span', { class: 'ob2-opt' }, 'Optional') : null), body);
      return el;
    }
    function go(i, dir) {
      if (busy || i < 0 || i >= STEPS.length) return;
      busy = true; cur = i; dir = dir || 'fwd';
      var next = buildScreen(i), prev = screen;
      next.classList.add('in-' + dir);
      if (prev) { prev.classList.add('out-' + dir); prev.setAttribute('aria-hidden', 'true'); setTimeout(function () { if (prev.parentNode) prev.parentNode.removeChild(prev); }, 380); }
      stageEl.appendChild(next); screen = next;
      progFill.parentNode.setAttribute('aria-valuenow', Math.round((i + 1) / STEPS.length * 100));
      progFill.style.setProperty('--p', String((i + 1) / STEPS.length));
      prog.style.setProperty('--p', String((i + 1) / STEPS.length)); progFill.style.transform = '';
      count.textContent = (i + 1) + '/' + STEPS.length;
      back.disabled = i === 0;
      if (S.final) editing = false;
      goBtn.textContent = S.final ? 'Build my plan' : (editing ? 'Back to review' : 'Continue');
      if (!S.final) goBtn.appendChild(h('span', { class: 'arr', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' }));
      skipBtn.hidden = !S.skip; if (S.skip) skipBtn.textContent = S.skip.label;
      errEl.textContent = '';
      requestAnimationFrame(function () { mounts.forEach(function (fn) { try { fn(); } catch (e) { /* a ruler failing must not block the flow */ } }); api.refresh(false); var hd = next.querySelector('h1'); if (hd && dir !== 'init') try { hd.focus({ preventScroll: true }); } catch (e) { /* ignore */ } });
      window.scrollTo(0, 0);
      setTimeout(function () { busy = false; }, 120);
      save();
    }
    goBtn.addEventListener('click', function () {
      var msg = S.ready ? S.ready() : '';
      if (msg) { touchedScreen = true; errEl.textContent = msg; return; }
      if (S.final) { finish(); return; }
      go(editing ? STEPS.length - 1 : cur + 1, 'fwd');
    });
    skipBtn.addEventListener('click', function () { if (S.skip) { S.skip.fn(); go(editing ? STEPS.length - 1 : cur + 1, 'fwd'); } });

    function finish() {
      var dd = JSON.parse(JSON.stringify(d)); delete dd._t;
      var bad = F.validate.basic(dd);
      if (bad) { errEl.textContent = bad; var back2 = (!dd.name || !dd.age) ? 0 : 4; go(back2, 'back'); return; }
      var profile = F.finalizeProfile(dd);
      // A rule-based plan is saved first so the account always has a plan, then the AI designs the real one.
      var built = F.buildPlans(profile, { fresh: true });
      built.program.source = 'rules';
      if (built.mealPlan) built.mealPlan.source = 'rules';
      var ok = F.commit(function (st) { st.profile = profile; st.program = built.program; st.mealPlan = built.mealPlan || null; });
      if (!ok) { errEl.textContent = 'Your answers could not be saved to your account. Check your connection and try again.'; return; }
      storeSaved(null);
      F.go('generating', { program: true, meals: true, onboarding: true });
    }

    go(Math.min(cur, STEPS.length - 1), 'init');
    return root;
  };

  /* Shared by onboarding and Profile. */
  function restoreBox(done) {
    var ta = h('textarea', { id: 'restore-text', rows: 6, maxlength: 1000000, placeholder: 'Paste the text you copied from Profile > Back up your data' });
    var msg = h('div', { class: 'error', hidden: true });
    return h('div', { class: 'stack' },
      h('p', { class: 'muted' }, 'This replaces everything currently in the app with the backup.'),
      ta, msg,
      h('button', { class: 'btn primary', onclick: function () {
        var e = F.store.importJson(ta.value);
        if (e) { msg.textContent = e; msg.hidden = false; return; }
        F.toast('Backup restored.');
        done();
      } }, 'Restore'));
  }
  F.restoreBox = restoreBox;
})();
