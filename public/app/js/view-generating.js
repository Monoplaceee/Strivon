/* "Building your plan": asks Claude for the workout program and/or meal plan in parallel,
   validates the answers, and falls back to the rule-based builders when needed.
   The person always sees which one produced their plan. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  F.views.generating = function (params) {
    params = params || {};
    var p = F.store.get().profile;
    var ctl = new AbortController();
    var finished = false;
    var rows = {};
    var cine = !!params.onboarding;   /* first plan after onboarding gets the cinematic screen; re-builds from Profile keep the plain one */
    var root = cine ? h('div', { class: 'ob2' }) : h('div', { class: 'onboard' });
    var stepsUl = h('ul', { class: 'gen2-steps' }), barFill = h('i'), timer = 0;

    function row(key, title) {
      if (cine) {
        var li = h('li', { class: 'wait' }), st = h('small', null, 'Waiting'), dotc = h('span', { class: 's' });
        li.appendChild(dotc); li.appendChild(h('div', { class: 't' }, h('strong', null, title), st));
        li.style.setProperty('animation-delay', (Object.keys(rows).length * 90) + 'ms');
        rows[key] = { el: li, status: st, dot: dotc, cine: true };
        return li;
      }
      var status = h('div', { class: 'muted' }, 'Waiting');
      var dot = h('span', { class: 'spin', 'aria-hidden': 'true' });
      var el = h('div', { class: 'card row gap center gen-row' }, dot, h('div', { class: 'grow stack tight' }, h('strong', null, title), status));
      rows[key] = { el: el, status: status, dot: dot };
      return el;
    }
    function set(key, text, state) {
      var r = rows[key]; if (!r) return;
      r.status.textContent = text;
      if (r.cine) {
        var cls = { working: 'working', good: 'done', warn: 'warn', bad: 'bad', stopped: 'warn' }[state] || 'wait';
        r.el.className = cls; r.dot.innerHTML = cls === 'done' || cls === 'warn' ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>' : cls === 'bad' ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' : '';
        var all = Object.keys(rows).length, fin = Object.keys(rows).filter(function (k) { return /done|warn|bad/.test(rows[k].el.className); }).length;
        barFill.style.setProperty('--p', String(Math.max(0.04, fin / all)));
        return;
      }
      r.el.className = 'card row gap center gen-row ' + (state || '');
    }

    var eyeEl, h1El, subEl, wrapEl;
    if (cine) {
      var bellSvg = '<svg viewBox="0 0 300 150" aria-hidden="true"><defs><clipPath id="obBellClip"><rect x="20" y="60" width="30" height="30" rx="4"/><rect x="56" y="30" width="26" height="90" rx="5"/><rect x="82" y="44" width="20" height="62" rx="4"/><rect x="100" y="66" width="100" height="18" rx="6"/><rect x="198" y="44" width="20" height="62" rx="4"/><rect x="218" y="30" width="26" height="90" rx="5"/><rect x="250" y="60" width="30" height="30" rx="4"/></clipPath></defs>' +
        '<g stroke="#E43B4F" stroke-opacity=".55" stroke-width="1.4"><rect x="20" y="60" width="30" height="30" rx="4" fill="url(#obMetal)"/><rect x="56" y="30" width="26" height="90" rx="5" fill="url(#obPlate)"/><rect x="82" y="44" width="20" height="62" rx="4" fill="url(#obPlate)"/><rect x="100" y="66" width="100" height="18" rx="6" fill="url(#obMetal)"/><rect x="198" y="44" width="20" height="62" rx="4" fill="url(#obPlate)"/><rect x="218" y="30" width="26" height="90" rx="5" fill="url(#obPlate)"/><rect x="250" y="60" width="30" height="30" rx="4" fill="url(#obMetal)"/></g>' +
        '<g clip-path="url(#obBellClip)"><rect class="sweep" x="120" y="20" width="26" height="120" fill="#FF596B" opacity=".45" transform="skewX(-20)"/></g></svg>';
      var ringSvg = function (cls) { return '<svg class="gen2-ring ' + cls + '" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="url(#obRing)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="46 12 6 12"/></svg>'; };
      eyeEl = h('p', { class: 'gen2-eye' }, 'Your plan is taking shape');
      h1El = h('h1', null, 'Building your plan'); subEl = h('p', { class: 'gen2-sub' }, 'Using your answers: goal, equipment, schedule, limits and food.');
      var pts = h('div'); for (var q = 1; q <= 6; q++) { var pt = h('span', { class: 'gen2-pt' }); pt.style.setProperty('--i', q); pts.appendChild(pt); }
      wrapEl = h('div', { class: 'gen2' },
        h('div', { class: 'gen2-flash', 'aria-hidden': 'true' }),
        eyeEl, h('div', { class: 'gen2-stage', 'aria-hidden': 'true' }, h('div', { class: 'gen2-light' }), h('span', { html: ringSvg('a') }), h('span', { html: ringSvg('b') }), h('div', { class: 'gen2-bell', html: bellSvg }), pts),
        h('div', { class: 'gen2-check', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }),
        h1El, subEl, h('div', { class: 'gen2-bar', role: 'progressbar', 'aria-label': 'Plan progress' }, barFill), stepsUl);
      root.appendChild(F.obDefs()); root.appendChild(h('div', { class: 'ob2-bg', 'aria-hidden': 'true' })); root.appendChild(wrapEl);
      /* the first two steps are already true when this screen opens: the answers are saved and a rule-based plan exists */
      stepsUl.appendChild(row('answers', 'Answers saved to your account')); set('answers', 'Goal, body, equipment, schedule and food', 'good');
      stepsUl.appendChild(row('local', 'Plan matched to your equipment and schedule')); set('local', 'Built on this device first, so you always have a plan', 'good');
    } else {
      root.appendChild(h('div', { class: 'ob-head' },
        h('p', { class: 'eyebrow' }, params.onboarding ? 'Almost there' : 'Working'),
        h('h1', null, 'Building your plan'),
        h('p', { class: 'muted' }, 'The AI is designing this from your answers: goals, equipment, schedule, limits and food preferences. It can take up to a minute.')));
    }
    var listHost = cine ? stepsUl : root;
    if (params.program) listHost.appendChild(row('program', cine ? 'AI is designing your workouts' : 'Workout program'));
    if (cine && params.program) listHost.appendChild(row('check', 'Checking balance, equipment and limits'));
    if (params.meals) listHost.appendChild(row('meals', cine ? 'AI is choosing your meals' : 'Meal plan'));
    if (cine) listHost.appendChild(row('save', 'Saving your program'));
    var note = h('div', { class: 'banner', hidden: true });
    var actions = h('div', { class: 'row gap wrap' });
    var stop = h('button', { class: 'btn', onclick: function () { ctl.abort(); } }, 'Stop');
    actions.appendChild(stop);
    (cine ? wrapEl : root).appendChild(note);
    (cine ? wrapEl : root).appendChild(actions);
    root._cleanup = function () { clearTimeout(timer); if (!finished) ctl.abort(); };

    function done(dest, label) {
      finished = true;
      actions.innerHTML = '';
      if (cine) { wrapEl.classList.add('ready'); eyeEl.textContent = 'Your plan is ready'; h1El.textContent = 'YOUR PLAN IS READY.'; subEl.textContent = 'Built around your goals. Designed around your training.'; barFill.style.setProperty('--p', '1'); timer = setTimeout(function () { F.go(dest); }, 3200); }
      actions.appendChild(h('button', { class: 'btn primary', onclick: function () { F.go(dest); } }, label));
    }

    (async function run() {
      var st = F.store.get();
      var results = {};
      var prevProg = st.program, prevMeals = st.mealPlan;
      var sample = await F.getSample();
      if (!sample) {
        note.hidden = false;
        note.textContent = 'AI is not available in this view, so the rule-based builder is used. It still follows all your answers.';
      }
      if (cine && params.program) set('check', 'Waiting for the workouts', 'wait');
      if (params.program) set('program', sample ? 'The AI is designing your program' : 'Building with the rule-based builder', 'working');
      if (params.meals) set('meals', sample ? 'The AI is choosing your meals' : 'Building with the rule-based builder', 'working');

      var jobs = [];
      if (params.program) jobs.push((async function () {
        var r = await F.ai.program(p, ctl.signal);
        if (r.ok) { r.program.seed = prevProg ? prevProg.seed : 0; results.program = r.program; set('program', 'Done. ' + r.program.workouts.length + ' workouts designed by AI and checked against your equipment and limits.', 'good'); return; }
        if (r.code === 'cancelled') { set('program', prevProg ? 'Stopped. Your current program is unchanged.' : 'Stopped.', 'stopped'); results.stopped = true; return; }
        var b = F.buildPlans(p, { meals: false, reseed: !!params.reseed, fresh: !params.reseed });
        b.program.source = 'rules';
        results.program = b.program;
        set('program', (sample ? 'The AI part did not work: ' + r.reason + ' ' : '') + 'Built with the rule-based builder instead, which follows the same answers.', 'warn');
      })());
      if (params.meals) jobs.push((async function () {
        var r = await F.ai.meals(p, st.pantry || '', ctl.signal);
        if (r.ok) { results.meals = r.plan; set('meals', 'Done. 7 days of meals chosen by AI within your food rules.', 'good'); return; }
        if (r.code === 'cancelled') { set('meals', prevMeals ? 'Stopped. Your current meal plan is unchanged.' : 'Stopped.', 'stopped'); results.stopped = true; return; }
        var m = F.buildPlans(p, { program: false, reseed: !!params.reseed });
        if (m.mealPlan) { m.mealPlan.source = 'rules'; results.meals = m.mealPlan; set('meals', (sample ? 'The AI part did not work: ' + r.reason + ' ' : '') + 'Built with the rule-based builder instead.', 'warn'); }
        else set('meals', 'No full week of meals fits your food rules. Loosen a diet, allergy or dislike setting in Profile.', 'bad');
      })());
      await Promise.all(jobs);
      if (cine && params.program) { var pr = results.program; set('check', !pr ? 'Nothing to check' : pr.source === 'ai' ? 'Every exercise passed the equipment, limits and balance checks' : 'The rule-based builder applies the same equipment and limit rules', pr ? (pr.source === 'ai' ? 'good' : 'warn') : 'bad'); }
      if (cine) set('save', 'Saving…', 'working');

      var changed = results.program || results.meals;
      if (changed) {
        var ok = F.commit(function (s) {
          if (results.program) s.program = results.program;
          if (results.meals) { s.mealPlan = results.meals; s.eaten = {}; }
        });
        if (!ok) { note.hidden = false; note.className = 'error'; note.textContent = 'The new plan could not be saved. Your previous plan is still shown elsewhere in the app.'; }
      }
      if (cine) set('save', changed ? 'Saved to your account' : 'Nothing new to save', changed ? 'good' : 'warn');
      finished = true;
      if (params.onboarding) done('reveal', 'See my plan');
      else done(params.program ? 'workouts' : 'nutrition', params.program ? 'See my workouts' : 'See my meals');
      if (results.stopped && !changed) { /* nothing changed */ }
    })();
    return root;
  };
})();
