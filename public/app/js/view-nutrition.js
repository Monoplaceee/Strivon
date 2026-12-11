/* Nutrition: targets, a 7-day meal plan, swaps, eaten tracking and a grocery list. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var nv = { tab: 'day', day: null, open: {} };

  var WHY = {
    muscle: 'To build muscle your body needs enough total energy, steady protein through the day and carbohydrates to fuel hard sessions. A small surplus makes this easier, so the plan sits a little above maintenance.',
    strength: 'Strength training runs on carbohydrates and recovers on protein. The plan sits slightly above maintenance so you have energy for heavy sets.',
    fatloss: 'A small, steady deficit is easier to keep up than a crash diet, and higher protein helps you hold on to muscle. This plan avoids aggressive cuts on purpose.',
    endurance: 'Endurance work uses a lot of carbohydrate, so the plan leans on rice, oats, potatoes and fruit, with protein for recovery.',
    default: 'This plan matches roughly what you burn, with protein at every meal and carbohydrates around training. It aims for steady energy and good recovery.'
  };

  function pantryText() { return F.store.get().pantry || ''; }

  function rebuild(reseed, quiet) {
    var st = F.store.get();
    var out = F.buildPlans(st.profile, { program: false, reseed: reseed });
    if (out.mealError) {
      F.toast('No ' + out.mealError + ' option fits your food rules. Loosen diet, allergy or dislike settings in Profile.', 'error');
      return false;
    }
    F.commit(function (s) { s.mealPlan = out.mealPlan; s.eaten = {}; }, quiet ? null : 'Meal plan ready.');
    return true;
  }

  function macroBar(label, have, need, cls) {
    var pct = need ? Math.min(100, Math.round(have / need * 100)) : 0;
    return h('div', { class: 'macro ' + cls },
      h('div', { class: 'row between' }, h('span', { class: 'm-label' }, label), h('span', { class: 'muted small' }, Math.round(have) + ' / ' + need + ' g')),
      h('div', { class: 'm-track' }, h('span', { class: 'm-fill', style: 'width:' + pct + '%' })));
  }

  function targetsCard(t, p, pin, plan) {
    return h('div', { class: 'stack lg' },
      h('div', { class: 'card stack' },
        h('p', { class: 'eyebrow' }, 'Daily targets (estimates)'),
        h('div', { class: 'tiles nut-tiles' }, F.tile(t.kcal.toLocaleString(), 'Calories'), F.tile(t.protein + ' g', 'Protein'), F.tile(t.carbs + ' g', 'Carbs'), F.tile(t.fat + ' g', 'Fat')),
        h('p', { class: 'muted' }, WHY[p.primaryGoal] || WHY['default']),
        h('details', { class: 'fold inline' }, h('summary', null, 'How these were estimated'),
          h('p', null, 'Resting energy about ' + t.bmr + ' kcal (Mifflin-St Jeor formula), multiplied for your training load gives about ' + t.tdee + ' kcal to maintain weight. Your target is ' + t.why + '.'),
          h('p', null, 'Protein is set per kilogram of body weight, fat is about 27% of calories, and carbohydrates fill the rest. Real needs vary from person to person, so treat these as a starting point and adjust based on energy, performance and how your body changes over several weeks.'),
          t.young ? h('p', null, 'Because you are under 18, the plan keeps energy at maintenance or above so growth and recovery come first. Please do not diet to lose weight without a doctor or dietitian.') : null)),
      h('div', { class: 'card stack' },
        h('h3', null, 'Cook with what you have'),
        h('p', { class: 'muted' }, 'List ingredients you already have. Meals that use them are favoured when the plan is rebuilt.'),
        pin,
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn primary', onclick: function () {
            F.commit(function (s) { s.pantry = pin.value.trim(); });
            F.go('generating', { meals: true, reseed: true });
          } }, plan ? 'Rebuild meals around these' : 'Build my meal plan'),
          plan ? h('button', { class: 'btn ghost', onclick: function () { F.commit(function (s) { s.pantry = pin.value.trim(); }); F.go('generating', { meals: true, reseed: true }); } }, F.icon('swap', 18), 'New meal plan') : null)),
      plan ? h('p', { class: 'muted small' }, plan.source === 'ai' ? 'This meal plan was chosen by AI within your food rules. Calories and macros are estimates.' : 'This meal plan was built by the rule-based builder. Rebuild to have the AI choose the meals.') : null);
  }

  F.views.nutrition = function () {
    var st = F.store.get(), p = st.profile, plan = st.mealPlan;
    var t = F.nutritionTargets(p);
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Nutrition', 'Daily targets are estimates from your profile' + (F.goalLabel(p.primaryGoal) ? ', set for ' + F.goalLabel(p.primaryGoal).toLowerCase() : '') + '.'));
    var pin = h('input', { id: 'pantry', type: 'text', maxlength: 200, placeholder: 'e.g. eggs, oats, milk, bananas, chicken, rice, yogurt', value: pantryText() });

    if (!plan) {
      root.appendChild(F.emptyState('No meal plan yet', 'Build a 7-day plan from your food preferences, budget and cooking effort.', null));
      root.appendChild(F.foodLogCard());
      root.appendChild(targetsCard(t, p, pin, plan));
      return root;
    }

    var todayIdx = F.todayIdx(), key = F.dateKey();
    var todayDay = plan.days[todayIdx], eatenToday = (st.eaten && st.eaten[key]) || {};

    /* today at a glance: energy ring and macro bars */
    var ek = 0, ep = 0, ec = 0, ef = 0, eatenN = 0;
    todayDay.forEach(function (x, i) { if (eatenToday[i]) { var m = F.MEAL[x.mealId]; eatenN++; ek += m.kcal * x.mult; ep += m.p * x.mult; ec += m.c * x.mult; ef += m.f * x.mult; } });
    var xf = F.foodToday(); ek += xf.k; ep += xf.p; ec += xf.c; ef += xf.f;
    var kp = t.kcal ? ek / t.kcal : 0;
    root.appendChild(h('div', { class: 'card nut-today' },
      h('div', { class: 'row gap center' },
        h('div', { class: 'kring' }, F.ring(Math.max(0.02, Math.min(1, kp)), Math.round(kp * 100) + '%')),
        h('div', { class: 'grow stack tight' },
          h('div', { class: 'row gap center' }, h('p', { class: 'eyebrow' }, 'Today'), h('span', { class: 'pill', title: 'Worked out from your age, height, weight, activity and goal. Not a prescription.' }, 'Estimated target')),
          h('strong', { class: 'kbig' }, Math.round(ek).toLocaleString() + ' kcal'),
          h('span', { class: 'muted small' }, 'of about ' + t.kcal.toLocaleString() + '  ·  ' + eatenN + ' of ' + todayDay.length + ' meals eaten' + (xf.list.length ? ' + ' + xf.list.length + ' extra' : '')))),
      h('div', { class: 'macros' }, macroBar('Protein', ep, t.protein, 'mp'), macroBar('Carbs', ec, t.carbs, 'mc'), macroBar('Fat', ef, t.fat, 'mf'))));
    root.appendChild(F.waterCard());
    root.appendChild(F.foodLogCard());

    /* tabs */
    var tabs = h('div', { class: 'tabs', role: 'tablist' }, [['day', 'Meals'], ['groceries', 'Groceries'], ['plan', 'Plan']].map(function (x) {
      return h('button', { class: 'tab' + (nv.tab === x[0] ? ' on' : ''), role: 'tab', 'aria-selected': nv.tab === x[0] ? 'true' : 'false', onclick: function () { nv.tab = x[0]; F.go('nutrition'); } }, x[1]);
    }));
    root.appendChild(tabs);

    if (nv.tab === 'groceries') { root.appendChild(groceries(plan)); return root; }
    if (nv.tab === 'plan') { root.appendChild(targetsCard(t, p, pin, plan)); return root; }

    if (nv.day === null) nv.day = todayIdx;
    root.appendChild(h('div', { class: 'row gap wrap daypick' }, F.DAY_NAMES.map(function (n, i) {
      return h('button', { class: 'chip' + (nv.day === i ? ' on' : '') + (i === todayIdx ? ' today' : ''), 'aria-pressed': nv.day === i ? 'true' : 'false', onclick: function () { nv.day = i; F.go('nutrition'); } }, n + (i === todayIdx ? ' (today)' : ''));
    })));

    var day = plan.days[nv.day];
    var isToday = nv.day === todayIdx;
    var eaten = isToday ? eatenToday : {};
    var tot = F.dayTotals(day);

    root.appendChild(h('div', { class: 'card stack tight day-total' },
      h('div', { class: 'row between wrap gap' }, h('strong', null, 'Plan for ' + F.DAY_NAMES[nv.day]), h('span', { class: 'muted small' }, 'target ' + t.kcal.toLocaleString() + ' kcal')),
      h('div', { class: 'row gap wrap' }, h('span', { class: 'mchip k' }, '~' + tot.kcal.toLocaleString() + ' kcal'), h('span', { class: 'mchip p' }, 'P ' + tot.p + ' g'), h('span', { class: 'mchip c' }, 'C ' + tot.c + ' g'), h('span', { class: 'mchip f' }, 'F ' + tot.f + ' g')),
      h('div', { class: 'muted small' }, 'All figures are estimates. Portions are scaled to get close to your target.')));

    day.forEach(function (x, i) {
      var m = F.MEAL[x.mealId];
      var openKey = nv.day + ':' + i;
      var ings = F.scaledIngredients(m, x.mult);
      var card = h('div', { class: 'card stack meal slot-' + x.slotType + (isToday && eaten[i] ? ' eaten' : ''), style: 'animation-delay:' + (i * 0.05) + 's' });
      card.appendChild(h('div', { class: 'row between gap start' },
        h('div', { class: 'stack tight grow' }, h('span', { class: 'slot-tag' }, F.cap(x.slotType)), h('strong', { class: 'mname' }, m.name),
          h('span', { class: 'muted small' }, x.mult + ' serving' + (x.mult === 1 ? '' : 's'))),
        isToday ? h('button', { class: 'setdone' + (eaten[i] ? ' on' : ''), 'aria-pressed': eaten[i] ? 'true' : 'false', 'aria-label': 'Mark ' + m.name + (eaten[i] ? ' not eaten' : ' eaten'),
          onclick: function () {
            F.commit(function (s) { s.eaten = s.eaten || {}; s.eaten[key] = s.eaten[key] || {}; if (s.eaten[key][i]) delete s.eaten[key][i]; else s.eaten[key][i] = true; });
            F.go('nutrition');
          } }, F.icon('check', 20)) : null));
      card.appendChild(h('div', { class: 'row gap wrap' },
        h('span', { class: 'mchip k' }, '~' + Math.round(m.kcal * x.mult) + ' kcal'), h('span', { class: 'mchip p' }, 'P ' + Math.round(m.p * x.mult) + ' g'),
        h('span', { class: 'mchip c' }, 'C ' + Math.round(m.c * x.mult) + ' g'), h('span', { class: 'mchip f' }, 'F ' + Math.round(m.f * x.mult) + ' g')));
      if (nv.open[openKey]) {
        card.appendChild(h('div', { class: 'stack tight' }, h('h4', null, 'Ingredients'),
          h('ul', { class: 'bullets' }, ings.map(function (g) { return h('li', null, F.ingLine(g)); }))));
        card.appendChild(h('div', { class: 'stack tight' }, h('h4', null, 'How to make it'), h('ol', { class: 'steps-list' }, m.steps.map(function (s) { return h('li', null, s); }))));
        card.appendChild(h('div', { class: 'stack tight' }, h('h4', null, 'Substitutions'), h('ul', { class: 'bullets' }, m.subs.map(function (s) { return h('li', null, s); }))));
        card.appendChild(h('div', { class: 'muted' }, 'Budget level: ' + ['', 'low', 'medium', 'higher'][m.cost] + '  ·  Effort: ' + ['', 'quick', 'some cooking', 'more cooking'][m.cook]));
      }
      card.appendChild(h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn small', onclick: function () { nv.open[openKey] = !nv.open[openKey]; F.go('nutrition'); } }, nv.open[openKey] ? 'Hide details' : 'Ingredients and steps'),
        h('button', { class: 'btn small ghost', onclick: function () {
          var ok = F.swapMeal(plan, nv.day, i, p, pantryText());
          if (!ok) { F.toast('No other meal fits your food rules for this slot.', 'error'); return; }
          F.commit(function (s) { s.mealPlan = plan; if (s.eaten && s.eaten[key] && nv.day === todayIdx) delete s.eaten[key][i]; }, 'Meal swapped.');
          F.go('nutrition');
        } }, F.icon('swap', 16), 'Swap meal')));
      root.appendChild(card);
    });

    root.appendChild(h('p', { class: 'muted small' }, 'Nutrition information here is general guidance, not medical advice. If you have a medical condition, are pregnant, or have a history of disordered eating, talk to a doctor or registered dietitian before changing how you eat.'));
    return root;
  };

  function groceries(plan) {
    var st = F.store.get();
    var checked = st.grocery || {};
    var items = F.groceryList(plan);
    var root = h('div', { class: 'stack' });
    root.appendChild(h('div', { class: 'card stack' },
      h('h3', null, 'Grocery list for the week'),
      h('p', { class: 'muted' }, 'Quantities add up every meal in your 7-day plan and are rounded. Check your cupboard first. Prices are not shown because they differ by shop and area.'),
      h('button', { class: 'btn small ghost', onclick: function () { F.commit(function (s) { s.grocery = {}; }); F.go('nutrition'); } }, 'Clear ticks')));
    root.appendChild(h('div', { class: 'card list' }, items.map(function (g) {
      var k = g.n + '|' + g.u;
      return h('label', { class: 'li check' },
        h('input', { type: 'checkbox', checked: !!checked[k], onchange: function (e) { F.commit(function (s) { s.grocery = s.grocery || {}; if (e.target.checked) s.grocery[k] = true; else delete s.grocery[k]; }); e.target.closest('.li').classList.toggle('struck', e.target.checked); } }),
        h('span', { class: 'grow' }, g.n), h('span', { class: 'muted' }, F.fmtQty(g.q, g.u)));
    })));
    Array.prototype.forEach.call(root.querySelectorAll('.li.check'), function (li) { if (li.querySelector('input').checked) li.classList.add('struck'); });
    return root;
  }
})();
