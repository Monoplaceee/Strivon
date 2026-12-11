/* Nutrition: calorie and macro estimates plus a rule-based meal planner.
   All numbers are estimates. Calories are computed from protein, carbs and fat
   (4, 4 and 9 kcal per gram) so every meal adds up. No local prices are shown
   because they cannot be known reliably; meals carry a budget level instead. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  var meals = [];
  function ing(s) {
    return s.map(function (x) { var a = x.split('|'); return { n: a[0], q: parseFloat(a[1]), u: a[2] }; });
  }
  function M(id, name, type, macros, contains, cost, cook, ingredients, steps, subs) {
    meals.push({
      id: id, name: name, type: type, p: macros[0], c: macros[1], f: macros[2],
      kcal: Math.round(4 * macros[0] + 4 * macros[1] + 9 * macros[2]),
      contains: contains, cost: cost, cook: cook, ing: ing(ingredients), steps: steps, subs: subs
    });
  }

  /* ----- breakfast ----- */
  M('oats_banana', 'Oats with banana and milk', 'breakfast', [15, 75, 8], ['dairy', 'gluten'], 1, 1,
    ['Rolled oats|60|g', 'Milk|250|ml', 'Banana|1|pcs'],
    ['Heat the oats with the milk for 3 to 5 minutes, stirring.', 'Slice the banana on top.'],
    ['Use any plant milk to make it dairy-free.', 'Swap the banana for an apple or berries.']);
  M('eggs_toast', 'Scrambled eggs on toast', 'breakfast', [24, 30, 20], ['egg', 'gluten'], 1, 1,
    ['Eggs|3|pcs', 'Bread|2|pcs', 'Olive oil|1|tsp'],
    ['Whisk the eggs with a pinch of salt.', 'Scramble in a pan with the oil over medium heat for 2 minutes.', 'Serve on toasted bread.'],
    ['Use gluten-free bread if needed.']);
  M('yogurt_bowl', 'Greek yogurt bowl with oats and berries', 'breakfast', [28, 55, 6], ['dairy', 'gluten'], 2, 1,
    ['Greek yogurt|250|g', 'Rolled oats|40|g', 'Berries|80|g', 'Honey|1|tsp'],
    ['Spoon the yogurt into a bowl.', 'Top with oats, berries and honey.'],
    ['Any fruit works in place of berries.', 'Use soy yogurt for a dairy-free version.']);
  M('pb_banana_toast', 'Peanut butter banana toast', 'breakfast', [17, 62, 19], ['nuts', 'gluten'], 1, 1,
    ['Bread|2|pcs', 'Peanut butter|30|g', 'Banana|1|pcs'],
    ['Toast the bread.', 'Spread the peanut butter and top with sliced banana.'],
    ['Use seed butter if you avoid nuts.']);
  M('tofu_scramble', 'Tofu scramble on toast', 'breakfast', [28, 32, 15], ['soy', 'gluten'], 2, 2,
    ['Firm tofu|200|g', 'Bell pepper|0.5|pcs', 'Onion|0.5|pcs', 'Bread|2|pcs', 'Olive oil|1|tsp'],
    ['Crumble the tofu into a hot pan with the oil, chopped onion and pepper.', 'Cook 5 to 6 minutes, season with salt, pepper and a pinch of turmeric if you have it.', 'Serve on toast.'],
    ['Eggs can replace tofu if you eat them.']);
  M('cottage_fruit', 'Cottage cheese with fruit and toast', 'breakfast', [28, 40, 6], ['dairy', 'gluten'], 2, 1,
    ['Cottage cheese|200|g', 'Apple|1|pcs', 'Bread|1|pcs'],
    ['Spoon the cottage cheese into a bowl and add sliced apple.', 'Serve with a slice of toast.'],
    ['Yogurt can replace cottage cheese.']);
  M('omelette_potato', 'Vegetable omelette with potatoes', 'breakfast', [26, 38, 18], ['egg'], 1, 2,
    ['Eggs|3|pcs', 'Potatoes|200|g', 'Bell pepper|0.5|pcs', 'Olive oil|2|tsp'],
    ['Dice the potatoes and cook in a pan with half the oil for 12 minutes until golden.', 'Whisk the eggs, add chopped pepper and cook as an omelette in the rest of the oil.', 'Serve together.'],
    ['Leftover boiled potatoes save time.']);
  M('overnight_oats_soy', 'Overnight oats with soy milk and apple', 'breakfast', [15, 70, 9], ['soy', 'gluten'], 1, 1,
    ['Rolled oats|60|g', 'Soy milk|250|ml', 'Apple|1|pcs', 'Peanut butter|15|g'],
    ['The evening before, mix the oats and soy milk in a jar and refrigerate.', 'In the morning top with grated apple and peanut butter.'],
    ['Use any plant or dairy milk.']);

  /* ----- lunch and dinner ----- */
  M('chicken_rice_veg', 'Chicken, rice and vegetables', 'lunch', [45, 70, 8], ['meat'], 2, 1,
    ['Chicken breast|150|g', 'Rice (dry)|80|g', 'Frozen vegetables|150|g', 'Olive oil|1|tsp'],
    ['Cook the rice following the pack.', 'Slice the chicken and fry in the oil for 6 to 8 minutes until cooked through (no pink inside).', 'Steam or microwave the vegetables and combine.'],
    ['Use tofu or beans instead of chicken for a vegetarian version.', 'Cook extra for the next day.']);
  M('tuna_pasta', 'Tuna tomato pasta', 'lunch', [40, 75, 8], ['fish', 'gluten'], 2, 1,
    ['Pasta (dry)|90|g', 'Canned tuna|1|can', 'Tomato sauce|100|g', 'Olive oil|1|tsp'],
    ['Boil the pasta following the pack.', 'Warm the tomato sauce with the oil and flaked tuna.', 'Mix with the pasta.'],
    ['Use canned chickpeas instead of tuna if you avoid fish.', 'Use gluten-free pasta if needed.']);
  M('beef_potato', 'Lean beef mince and potato bowl', 'dinner', [38, 55, 18], ['meat'], 2, 2,
    ['Lean beef mince|150|g', 'Potatoes|300|g', 'Frozen vegetables|100|g', 'Onion|0.5|pcs'],
    ['Boil or roast the potatoes until soft.', 'Brown the mince with the chopped onion for 8 minutes.', 'Serve over the potatoes with the vegetables.'],
    ['Use lentils instead of mince for a vegetarian version.']);
  M('lentil_curry', 'Lentil and rice curry', 'dinner', [24, 95, 9], [], 1, 2,
    ['Red lentils (dry)|80|g', 'Rice (dry)|60|g', 'Canned tomatoes|200|g', 'Onion|1|pcs', 'Vegetable oil|1|tbsp'],
    ['Fry the chopped onion in the oil for 5 minutes.', 'Add lentils, tomatoes, curry powder or spices and 300 ml water.', 'Simmer 15 to 20 minutes.', 'Serve with cooked rice.'],
    ['Add spinach or frozen vegetables for more fibre.']);
  M('chickpea_wrap', 'Chickpea salad wrap', 'lunch', [20, 70, 14], ['gluten'], 1, 1,
    ['Large wrap|1|pcs', 'Canned chickpeas|150|g', 'Cucumber|0.5|pcs', 'Tomato|1|pcs', 'Hummus|40|g'],
    ['Mash the chickpeas lightly with the hummus.', 'Fill the wrap with chickpeas, sliced cucumber and tomato.', 'Roll and slice.'],
    ['Add chicken or tuna for more protein if you eat them.']);
  M('egg_fried_rice', 'Egg fried rice with vegetables', 'dinner', [27, 70, 18], ['egg', 'soy'], 1, 2,
    ['Eggs|3|pcs', 'Rice (dry)|80|g', 'Frozen vegetables|100|g', 'Soy sauce|1|tbsp', 'Vegetable oil|1|tbsp'],
    ['Cook and cool the rice (day-old rice works best).', 'Scramble the eggs in the oil, add the vegetables and rice.', 'Stir in the soy sauce and heat through.'],
    ['Use salt instead of soy sauce for a soy-free version.']);
  M('baked_thighs', 'Baked chicken thighs, potatoes and salad', 'dinner', [48, 50, 20], ['meat'], 2, 2,
    ['Chicken thighs|200|g', 'Potatoes|300|g', 'Mixed salad|80|g', 'Olive oil|2|tsp'],
    ['Heat the oven to 200 C.', 'Toss chicken and cubed potatoes with the oil, salt and spices.', 'Bake 35 to 40 minutes until the chicken is cooked through (no pink inside).', 'Serve with salad.'],
    ['Use chicken breast for a leaner meal.']);
  M('salmon_rice', 'Salmon with rice and broccoli', 'dinner', [38, 68, 20], ['fish'], 3, 2,
    ['Salmon fillet|150|g', 'Rice (dry)|80|g', 'Broccoli|150|g', 'Olive oil|1|tsp'],
    ['Cook the rice.', 'Pan-fry or bake the salmon for 10 to 12 minutes until it flakes easily.', 'Steam the broccoli and serve together.'],
    ['Canned or frozen fish is a cheaper option.']);
  M('chicken_sandwich', 'Chicken salad sandwich', 'lunch', [38, 55, 12], ['meat', 'gluten'], 2, 1,
    ['Cooked chicken breast|120|g', 'Bread|3|pcs', 'Tomato|1|pcs', 'Lettuce|30|g', 'Mayonnaise|1|tbsp'],
    ['Slice the chicken.', 'Build the sandwich with lettuce, tomato and mayonnaise.'],
    ['Use mashed chickpeas or egg instead of chicken.']);
  M('bean_chili', 'Bean chili with rice', 'dinner', [22, 100, 5], [], 1, 2,
    ['Canned kidney beans|200|g', 'Canned tomatoes|200|g', 'Rice (dry)|70|g', 'Onion|1|pcs', 'Bell pepper|1|pcs'],
    ['Soften the chopped onion and pepper in a pot with a splash of water or oil.', 'Add beans, tomatoes, chili or paprika and simmer 15 minutes.', 'Serve over cooked rice.'],
    ['Add lean mince if you eat meat.']);
  M('tofu_noodles', 'Tofu vegetable stir-fry with noodles', 'dinner', [32, 75, 16], ['soy', 'gluten'], 2, 2,
    ['Firm tofu|200|g', 'Noodles (dry)|80|g', 'Frozen stir-fry vegetables|200|g', 'Soy sauce|1|tbsp', 'Vegetable oil|1|tbsp'],
    ['Boil the noodles following the pack.', 'Fry cubed tofu in the oil until golden, 6 to 8 minutes.', 'Add the vegetables and soy sauce, then the noodles.'],
    ['Use rice instead of noodles to avoid gluten.']);
  M('cheese_omelette', 'Cheese omelette with bread and salad', 'dinner', [32, 28, 28], ['egg', 'dairy', 'gluten'], 1, 1,
    ['Eggs|3|pcs', 'Cheese|30|g', 'Bread|2|pcs', 'Mixed salad|60|g', 'Olive oil|1|tsp'],
    ['Whisk the eggs and cook in the oil.', 'Add the cheese, fold and serve with bread and salad.'],
    ['Skip the cheese to reduce fat.']);
  M('chicken_soup', 'Chicken and vegetable soup with bread', 'dinner', [40, 50, 8], ['meat', 'gluten'], 2, 2,
    ['Chicken breast|150|g', 'Potatoes|150|g', 'Carrot|1|pcs', 'Onion|0.5|pcs', 'Bread|2|pcs'],
    ['Simmer chopped chicken, potatoes, carrot and onion in 600 ml of water or stock for 25 minutes.', 'Season and serve with bread.'],
    ['Make a large batch and refrigerate for two days.']);

  /* ----- snacks ----- */
  M('banana_milk', 'Banana and a glass of milk', 'snack', [9, 40, 5], ['dairy'], 1, 1,
    ['Banana|1|pcs', 'Milk|250|ml'], ['Eat the banana and drink the milk.'], ['Use any plant milk.']);
  M('yogurt_honey', 'Greek yogurt with honey', 'snack', [22, 20, 4], ['dairy'], 1, 1,
    ['Greek yogurt|200|g', 'Honey|1|tsp'], ['Stir the honey into the yogurt.'], ['Use soy yogurt for dairy-free.']);
  M('boiled_eggs_fruit', 'Two boiled eggs and a piece of fruit', 'snack', [14, 20, 11], ['egg'], 1, 1,
    ['Eggs|2|pcs', 'Apple|1|pcs'], ['Boil the eggs 9 to 10 minutes, cool and peel.', 'Eat with the fruit.'], ['Boil several at once for the week.']);
  M('pb_ricecakes', 'Peanut butter on rice cakes', 'snack', [9, 25, 10], ['nuts'], 1, 1,
    ['Rice cakes|3|pcs', 'Peanut butter|25|g'], ['Spread the peanut butter on the rice cakes.'], ['Use seed butter if you avoid nuts.']);
  M('nuts_fruit', 'Handful of nuts and a piece of fruit', 'snack', [8, 28, 18], ['nuts'], 2, 1,
    ['Mixed nuts|30|g', 'Apple|1|pcs'], ['Eat together.'], ['Use sunflower seeds if you avoid nuts.']);
  M('hummus_carrots', 'Hummus with carrot sticks', 'snack', [6, 22, 10], [], 1, 1,
    ['Hummus|60|g', 'Carrot|2|pcs'], ['Cut the carrots into sticks and dip.'], ['Cucumber or pepper strips work too.']);
  M('cottage_cucumber', 'Cottage cheese with cucumber', 'snack', [20, 10, 5], ['dairy'], 1, 1,
    ['Cottage cheese|150|g', 'Cucumber|0.5|pcs'], ['Slice the cucumber and eat with the cottage cheese.'], ['Yogurt can replace cottage cheese.']);
  M('tuna_crackers', 'Tuna on crackers', 'snack', [25, 18, 3], ['fish', 'gluten'], 2, 1,
    ['Canned tuna|1|can', 'Crackers|4|pcs'], ['Drain the tuna and spoon it onto crackers.'], ['Use chickpeas mashed with lemon if you avoid fish.']);
  M('soy_yogurt_banana', 'Soy yogurt with banana', 'snack', [8, 35, 5], ['soy'], 1, 1,
    ['Soy yogurt|200|g', 'Banana|1|pcs'], ['Slice the banana into the yogurt.'], ['Any plant yogurt works.']);


  M('oats_water_apple', 'Apple cinnamon porridge', 'breakfast', [10, 72, 6], ['gluten'], 1, 1,
    ['Rolled oats|70|g', 'Apple|1|pcs', 'Raisins|20|g'],
    ['Cook the oats in 300 ml of water for 4 to 5 minutes.', 'Stir in grated apple, raisins and cinnamon.'],
    ['Use any milk instead of water if it suits you.']);
  M('bean_hash', 'Potato and bean breakfast hash', 'breakfast', [18, 65, 9], [], 1, 2,
    ['Potatoes|250|g', 'Canned white beans|150|g', 'Onion|0.5|pcs', 'Vegetable oil|2|tsp'],
    ['Dice the potatoes and fry in the oil for 12 minutes.', 'Add chopped onion and beans and heat through.'],
    ['Add an egg on top if you eat eggs.']);
  M('rice_porridge', 'Banana rice porridge', 'breakfast', [8, 80, 2], [], 1, 1,
    ['Rice (dry)|60|g', 'Banana|1|pcs', 'Raisins|15|g'],
    ['Simmer the rice in 400 ml of water for 18 to 20 minutes until soft and creamy.', 'Top with sliced banana and raisins.'],
    ['Cook extra rice the day before to save time.']);
  M('rice_beans_veg', 'Rice, black beans and vegetables', 'lunch', [20, 90, 6], [], 1, 1,
    ['Rice (dry)|80|g', 'Canned black beans|150|g', 'Frozen vegetables|100|g', 'Vegetable oil|1|tsp'],
    ['Cook the rice following the pack.', 'Warm the beans and vegetables in the oil.', 'Serve over the rice.'],
    ['Add chicken or egg if you eat them.']);
  M('baked_potato_beans', 'Baked potatoes with beans and salad', 'dinner', [22, 100, 3], [], 1, 2,
    ['Potatoes|350|g', 'Canned baked beans|200|g', 'Mixed salad|80|g'],
    ['Prick the potatoes and bake at 200 C for 50 minutes (or microwave 8 to 10 minutes).', 'Warm the beans and spoon over the potatoes.', 'Serve with salad.'],
    ['Add cheese if you eat dairy.']);
  M('apple_seeds', 'Apple with sunflower seeds', 'snack', [6, 28, 12], [], 1, 1,
    ['Apple|1|pcs', 'Sunflower seeds|25|g'], ['Slice the apple and eat with the seeds.'], ['Any fruit works.']);

  F.MEALS = meals;
  F.MEAL = {};
  meals.forEach(function (m) { F.MEAL[m.id] = m; });

  /* ---------- targets ---------- */
  F.nutritionTargets = function (p) {
    var w = p.weightKg, h = p.heightCm, a = p.age || 25;
    var base = 10 * w + 6.25 * h - 5 * a;
    var bmr = p.sex === 'male' ? base + 5 : p.sex === 'female' ? base - 161 : base - 78;
    var days = (p.days || []).length || 3;
    var daily = { sedentary: 1.2, light: 1.3, moderate: 1.45, high: 1.6 }[p.fit && p.fit.activity];   /* how active the day is outside workouts */
    var act = daily ? daily + (days <= 2 ? 0 : days <= 4 ? 0.05 : 0.1) : (days <= 2 ? 1.375 : days <= 5 ? 1.5 : 1.6);
    var tdee = bmr * act;
    var goal = p.primaryGoal || 'fitness';
    var young = a < 18;
    var adj = 1, why = '';
    if (goal === 'muscle') { adj = young ? 1.05 : 1.08; why = 'a small surplus to support muscle growth'; }
    else if (goal === 'strength') { adj = 1.05; why = 'a slight surplus to fuel heavy training'; }
    else if (goal === 'fatloss') {
      if (young) { adj = 1; why = 'maintenance, because growing bodies need enough energy'; }
      else { adj = 0.9; why = 'a modest deficit of about 10%, which is gentle and sustainable'; }
    } else { adj = 1; why = 'maintenance, matching what you burn'; }
    var kcal = tdee * adj;
    if (adj < 1) kcal = Math.max(kcal, bmr * 1.05);
    kcal = Math.round(kcal / 10) * 10;
    var gPerKg = young ? 1.4 : (goal === 'muscle' || goal === 'strength' || goal === 'fatloss') ? 1.8 : 1.4;
    var protein = Math.round(w * gPerKg);
    var fat = Math.round(kcal * 0.27 / 9);
    var carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { kcal: kcal, protein: protein, carbs: carbs, fat: fat, bmr: Math.round(bmr), tdee: Math.round(tdee), why: why, young: young };
  };

  /* ---------- planner ---------- */
  var SLOT_SETS = {
    3: [['breakfast', 0.28], ['lunch', 0.36], ['dinner', 0.36]],
    4: [['breakfast', 0.25], ['lunch', 0.32], ['snack', 0.10], ['dinner', 0.33]],
    5: [['breakfast', 0.22], ['snack', 0.09], ['lunch', 0.30], ['snack', 0.09], ['dinner', 0.30]]
  };
  F.MEAL_SLOTS = SLOT_SETS;
  function lc(s) { return String(s || '').toLowerCase(); }
  function tokens(s) {
    return lc(s).split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
  }
  function hasText(meal, token) {
    return meal.ing.some(function (i) { var n = lc(i.n); return n.indexOf(token) !== -1 || token.indexOf(n) !== -1; }) || lc(meal.name).indexOf(token) !== -1;
  }
  function dietOk(m, diet) {
    var c = m.contains;
    if (diet === 'vegan') return c.indexOf('meat') === -1 && c.indexOf('fish') === -1 && c.indexOf('dairy') === -1 && c.indexOf('egg') === -1;
    if (diet === 'vegetarian') return c.indexOf('meat') === -1 && c.indexOf('fish') === -1;
    if (diet === 'pescatarian') return c.indexOf('meat') === -1;
    return true;
  }
  F.mealAllowed = function (m, np) {
    np = np || {};
    if (!dietOk(m, np.diet || 'any')) return false;
    var al = np.allergies || [];
    for (var i = 0; i < al.length; i++) if (m.contains.indexOf(al[i]) !== -1) return false;
    var bad = tokens(np.dislikes).concat(tokens(np.otherAllergies));
    for (var j = 0; j < bad.length; j++) if (hasText(m, bad[j])) return false;
    if (np.budget === 'low' && m.cost >= 3) return false;
    return true;
  };

  function mult(meal, targetKcal) {
    var x = targetKcal / meal.kcal;
    x = Math.max(0.6, Math.min(1.75, x));
    return Math.round(x * 4) / 4;
  }

  function choose(type, targetKcal, np, pantry, usedCount, usedToday, seed) {
    var likes = tokens(np.likes);
    var types = (type === 'lunch' || type === 'dinner') ? ['lunch', 'dinner'] : [type];
    var pool = meals.filter(function (m) { return types.indexOf(m.type) !== -1 && F.mealAllowed(m, np) && usedToday.indexOf(m.id) === -1; });
    if (np.cooking === 'easy') {
      var easy = pool.filter(function (m) { return m.cook <= 1; });
      if (easy.length >= 2) pool = easy;
    } else if (np.cooking === 'medium') {
      var med = pool.filter(function (m) { return m.cook <= 2; });
      if (med.length >= 2) pool = med;
    }
    if (!pool.length) return null;
    function score(m) {
      var s = Math.abs(mult(m, targetKcal) - 1) * 4;
      s += (usedCount[m.id] || 0) * 3.5;
      if (np.budget === 'low') s += (m.cost - 1) * 2; else if (np.budget === 'medium') s += (m.cost - 1) * 0.5;
      likes.forEach(function (t) { if (hasText(m, t)) s -= 2; });
      var hits = 0;
      pantry.forEach(function (t) { if (hasText(m, t)) hits++; });
      s -= Math.min(hits, 4) * 1.5;
      s += (hashStr(m.id + seed) % 100) / 100 * 1.5;
      return s;
    }
    pool.sort(function (a, b) { return score(a) - score(b); });
    return pool[0];
  }
  function hashStr(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }

  /* Build a 7-day plan. Returns { days: [[{mealId, mult}...] x7], targets, seed } or null when nothing fits. */
  F.buildMealPlan = function (p, pantryText, seed) {
    seed = seed || 0;
    var np = p.nutrition || {};
    var t = F.nutritionTargets(p);
    var slots = SLOT_SETS[np.meals] || SLOT_SETS[3];
    var pantry = tokens(pantryText);
    var usedCount = {};
    var days = [];
    for (var d = 0; d < 7; d++) {
      var day = [], usedToday = [];
      for (var s = 0; s < slots.length; s++) {
        var type = slots[s][0];
        var m = choose(type, t.kcal * slots[s][1], np, pantry, usedCount, usedToday, seed + ':' + d + ':' + s);
        if (!m) return { error: type };
        usedToday.push(m.id);
        usedCount[m.id] = (usedCount[m.id] || 0) + 1;
        day.push({ mealId: m.id, mult: mult(m, t.kcal * slots[s][1]), slotType: type, share: slots[s][1] });
      }
      days.push(day);
    }
    return { createdAt: Date.now(), seed: seed, days: days, targets: t };
  };

  /* Swap one meal for a different one that still fits the preferences. */
  F.swapMeal = function (plan, dayIdx, slotIdx, p, pantryText) {
    var np = p.nutrition || {};
    var slot = plan.days[dayIdx][slotIdx];
    var t = F.nutritionTargets(p);
    var usedToday = plan.days[dayIdx].map(function (x) { return x.mealId; });
    var usedCount = {};
    plan.days.forEach(function (dd) { dd.forEach(function (x) { usedCount[x.mealId] = (usedCount[x.mealId] || 0) + 1; }); });
    plan.swaps = (plan.swaps || 0) + 1;
    var m = choose(slot.slotType, t.kcal * slot.share, np, tokens(pantryText), usedCount, usedToday, 'swap' + plan.swaps);
    if (!m) return false;
    plan.days[dayIdx][slotIdx] = { mealId: m.id, mult: mult(m, t.kcal * slot.share), slotType: slot.slotType, share: slot.share };
    return true;
  };

  F.dayTotals = function (day) {
    var tot = { kcal: 0, p: 0, c: 0, f: 0 };
    day.forEach(function (x) {
      var m = F.MEAL[x.mealId];
      tot.kcal += m.kcal * x.mult; tot.p += m.p * x.mult; tot.c += m.c * x.mult; tot.f += m.f * x.mult;
    });
    return { kcal: Math.round(tot.kcal), p: Math.round(tot.p), c: Math.round(tot.c), f: Math.round(tot.f) };
  };

  F.scaledIngredients = function (meal, mult) {
    return meal.ing.map(function (i) {
      var q = i.q * mult;
      if (i.u === 'pcs' || i.u === 'can') q = Math.max(0.5, Math.round(q * 2) / 2);
      else q = Math.round(q * 10) / 10;
      return { n: i.n, q: q, u: i.u };
    });
  };

  function fmtQty(q, u) {
    if (u === 'g' && q >= 1000) return (Math.round(q / 100) / 10) + ' kg';
    if (u === 'ml' && q >= 1000) return (Math.round(q / 100) / 10) + ' l';
    if (u === 'pcs') return (Math.round(q * 2) / 2) + ' pcs';
    if (u === 'can') return (Math.round(q * 2) / 2) + (q > 1 ? ' cans' : ' can');
    return (Math.round(q)) + ' ' + u;
  }
  F.fmtQty = fmtQty;
  F.ingLine = function (g) {
    if (g.u === 'pcs' || g.u === 'can') return (Math.round(g.q * 2) / 2) + ' × ' + g.n;
    return fmtQty(g.q, g.u) + ' ' + g.n.toLowerCase();
  };

  /* Weekly grocery list, rounded up to whole packs where that is sensible. */
  F.groceryList = function (plan, dayIdxs) {
    var map = {};
    (dayIdxs || [0, 1, 2, 3, 4, 5, 6]).forEach(function (d) {
      plan.days[d].forEach(function (x) {
        F.scaledIngredients(F.MEAL[x.mealId], x.mult).forEach(function (i) {
          var k = i.n + '|' + i.u;
          map[k] = map[k] || { n: i.n, q: 0, u: i.u };
          map[k].q += i.q;
        });
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  };
})();
