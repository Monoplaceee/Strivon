/* Food log: add anything you ate that is not in the meal plan (snacks, eating out, swaps).
   Entries count toward today's calories and macros on the Nutrition screen. Stored in settings.foodlog by date.
   Foods come from F.FOOD_DB (fooddb.js) plus "My foods" (settings.myfoods), which people add with calories, protein, carbs and fat. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var KEEP = 30, MEALS = [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner'], ['s', 'Snack']];

  function today() { return F.dateKey(); }
  function mealNow() { var hr = new Date().getHours(); return hr < 10 ? 'b' : hr < 15 ? 'l' : hr < 18 ? 's' : 'd'; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function logs() { return ((F.store.get().settings || {}).foodlog) || {}; }
  F.foodToday = function (key) {
    var list = logs()[key || today()] || [];
    var o = { k: 0, p: 0, c: 0, f: 0, list: list };
    list.forEach(function (x) { o.k += x.k || 0; o.p += x.p || 0; o.c += x.c || 0; o.f += x.f || 0; });
    o.k = Math.round(o.k); o.p = Math.round(o.p); o.c = Math.round(o.c); o.f = Math.round(o.f);
    return o;
  };
  function save(fn, key) {
    F.commit(function (s) {
      s.settings = s.settings || {}; var fl = s.settings.foodlog || (s.settings.foodlog = {});
      var k = key || today(); fl[k] = fl[k] || []; fn(fl[k]); if (!fl[k].length) delete fl[k];
      var ks = Object.keys(fl).sort(); while (ks.length > KEEP) delete fl[ks.shift()];
    });
  }
  /* Used by the photo scan: adds ready-made entries to the log. */
  F.foodAdd = function (entries, key) { save(function (a) { entries.forEach(function (e) { a.push(e); }); }, key); };
  F.foodMealNow = mealNow; F.FOOD_MEALS = MEALS;
  function myFoods() { return ((F.store.get().settings || {}).myfoods) || []; }
  function num(v, max) { if (v === '' || v == null) return null; var n = parseFloat(v); return isFinite(n) && n >= 0 && n <= max ? r1(n) : NaN; }
  function kcalOf(p, c, f) { return Math.round(p * 4 + c * 4 + f * 9); }

  /* recently logged foods (per-serving values), newest first */
  function recents() {
    var fl = logs(), seen = {}, out = [];
    Object.keys(fl).sort().reverse().forEach(function (d) {
      fl[d].slice().reverse().forEach(function (x) {
        if (seen[x.n] || out.length >= 14) return; seen[x.n] = 1;
        var q = x.q > 0 ? x.q : 1;
        out.push({ n: x.n, k: r1(x.k / q), p: r1(x.p / q), c: r1((x.c || 0) / q), f: r1((x.f || 0) / q), s: x.bs || x.s || '1 serving' });
      });
    });
    return out;
  }

  function macroTiles(k, p, c, f) {
    return h('div', { class: 'fl-macros' },
      h('div', { class: 'fl-m k' }, h('b', null, String(Math.round(k))), h('span', null, 'kcal')),
      h('div', { class: 'fl-m p' }, h('b', null, String(Math.round(p)) + ' g'), h('span', null, 'protein')),
      h('div', { class: 'fl-m c' }, h('b', null, String(Math.round(c)) + ' g'), h('span', null, 'carbs')),
      h('div', { class: 'fl-m f' }, h('b', null, String(Math.round(f)) + ' g'), h('span', null, 'fat')));
  }

  function addSheet(after) {
    var box = h('div', { class: 'stack fl-sheet' });
    var meal = mealNow(), tab = 'all', closeFn = null;
    function done(msg) { if (closeFn) closeFn(); F.toast(msg); if (F.beep) F.beep(); after(); }
    function mealChips() {
      return h('div', { class: 'row gap wrap fl-meals', role: 'group', 'aria-label': 'Meal' }, MEALS.map(function (m) {
        return h('button', { class: 'chip' + (m[0] === meal ? ' on' : ''), 'aria-pressed': m[0] === meal ? 'true' : 'false', onclick: function () { meal = m[0]; Array.prototype.forEach.call(this.parentNode.children, function (b) { var on = b.textContent === m[1]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); } }, m[1]);
      }));
    }
    var mealRow = mealChips();

    /* ----- browse ----- */
    function browse() {
      box.textContent = '';
      var q = h('input', { type: 'search', placeholder: 'Search ' + F.FOOD_DB.length + ' foods', 'aria-label': 'Search foods', id: 'fl-q' });
      var list = h('div', { class: 'fl-list' });
      var tabs = h('div', { class: 'fl-cats', role: 'tablist' });
      var tabDefs = [['all', 'All'], ['recent', 'Recent'], ['mine', 'My foods']].concat(F.FOOD_CATS.map(function (c) { return ['c:' + c, c]; }));
      function row(f, mine) {
        return h('div', { class: 'fl-row' },
          h('button', { class: 'fl-item', onclick: function () { detail(f); } },
            h('span', { class: 'grow' }, h('b', null, f.n), h('small', { class: 'muted' }, ' ' + f.s)),
            h('span', { class: 'fl-kc' }, Math.round(f.k) + ' kcal'), h('span', { class: 'muted small fl-p' }, Math.round(f.p) + 'P · ' + Math.round(f.c) + 'C · ' + Math.round(f.f) + 'F')),
          mine ? h('button', { class: 'icon-btn', 'aria-label': 'Delete ' + f.n + ' from My foods', onclick: function () {
            F.commit(function (s) { s.settings.myfoods = (s.settings.myfoods || []).filter(function (x) { return x.n !== f.n; }); }); paint();
          } }, F.icon('x', 16)) : null);
      }
      function paint() {
        var t = q.value.trim().toLowerCase(); list.textContent = '';
        Array.prototype.forEach.call(tabs.children, function (b) { var on = b.getAttribute('data-t') === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
        var src;
        if (t) src = myFoods().concat(F.FOOD_DB).filter(function (f) { return (f.n + ' ' + (f.cat || '')).toLowerCase().indexOf(t) !== -1; });
        else if (tab === 'recent') src = recents();
        else if (tab === 'mine') src = myFoods();
        else if (tab.indexOf('c:') === 0) src = F.FOOD_DB.filter(function (f) { return f.cat === tab.slice(2); });
        else src = myFoods().concat(F.FOOD_DB);
        src.slice(0, 80).forEach(function (f) { list.appendChild(row(f, tab === 'mine' && !t)); });
        if (!list.children.length) list.appendChild(h('p', { class: 'muted fl-empty' }, tab === 'mine' && !t ? 'Nothing saved yet. Add your own food below and it will be saved here.' : tab === 'recent' && !t ? 'Foods you log will show up here for quick adding.' : 'Not found. Add it yourself below and set its calories, protein, carbs and fat.'));
        else if (src.length > 80) list.appendChild(h('p', { class: 'muted small fl-empty' }, 'Showing 80 of ' + src.length + '. Search to narrow it down.'));
      }
      tabDefs.forEach(function (d) { tabs.appendChild(h('button', { class: 'chip', role: 'tab', 'data-t': d[0], onclick: function () { tab = d[0]; q.value = ''; paint(); } }, d[1])); });
      q.addEventListener('input', paint); paint();
      box.appendChild(mealRow); box.appendChild(q); box.appendChild(tabs); box.appendChild(list);
      box.appendChild(h('button', { class: 'btn primary block', onclick: function () { custom(q.value.trim()); } }, F.icon('plus', 16), 'Add your own food'));
    }

    /* ----- one food: choose how much ----- */
    function detail(f) {
      box.textContent = '';
      var qty = 1;
      var inp = h('input', { type: 'number', inputmode: 'decimal', min: 0.25, max: 20, step: 0.25, value: '1', 'aria-label': 'Number of servings', id: 'fl-qty' });
      var tiles = h('div', { 'aria-live': 'polite' });
      function show() { var v = parseFloat(inp.value); qty = isFinite(v) && v > 0 ? Math.min(v, 20) : 0; tiles.textContent = ''; tiles.appendChild(macroTiles(f.k * qty, f.p * qty, f.c * qty, f.f * qty)); }
      function step(d) { var v = parseFloat(inp.value); v = (isFinite(v) ? v : 1) + d; v = Math.max(0.25, Math.min(20, Math.round(v * 4) / 4)); inp.value = String(v); show(); }
      inp.addEventListener('input', show); show();
      box.appendChild(h('button', { class: 'link-btn small', onclick: browse }, 'Back to foods'));
      box.appendChild(h('div', { class: 'stack tight' }, h('h3', null, f.n), h('p', { class: 'muted' }, '1 serving = ' + f.s + ' · ' + Math.round(f.k) + ' kcal')));
      box.appendChild(h('div', { class: 'row gap center fl-stepper' },
        h('button', { class: 'icon-btn big', 'aria-label': 'Fewer servings', onclick: function () { step(-0.5); } }, '−'), h('label', { class: 'grow' }, h('span', { class: 'lbl' }, 'Servings'), inp),
        h('button', { class: 'icon-btn big', 'aria-label': 'More servings', onclick: function () { step(0.5); } }, '+')));
      box.appendChild(h('div', { class: 'row gap wrap' }, [0.5, 1, 1.5, 2, 3].map(function (m) { return h('button', { class: 'chip', onclick: function () { inp.value = String(m); show(); } }, m + '×'); })));
      box.appendChild(tiles);
      box.appendChild(mealRow);
      box.appendChild(h('button', { class: 'btn primary block', onclick: function () {
        if (!(qty > 0)) { F.toast('Enter how many servings.'); return; }
        var e = { n: f.n, k: Math.round(f.k * qty), p: r1(f.p * qty), c: r1(f.c * qty), f: r1(f.f * qty), s: (qty === 1 ? '' : qty + ' × ') + f.s, bs: f.s, q: qty, m: meal };
        save(function (a) { a.push(e); }); done('Added ' + f.n + '.');
      } }, 'Add to my log'));
    }

    /* ----- your own food: asks for calories, protein, carbs and fat ----- */
    function custom(prefill) {
      box.textContent = '';
      var nm = h('input', { type: 'text', maxlength: 60, placeholder: 'e.g. Mom\'s lasagne', 'aria-label': 'Food name', id: 'cf-name', value: prefill || '' });
      var sv = h('input', { type: 'text', maxlength: 30, placeholder: 'e.g. 1 plate, 200 g', 'aria-label': 'Serving size', id: 'cf-serving' });
      function nf(id, lbl, max) { return h('input', { type: 'number', inputmode: 'decimal', min: 0, max: max, step: 'any', placeholder: '0', 'aria-label': lbl, id: id }); }
      var kc = nf('cf-kcal', 'Calories', 5000), pr = nf('cf-protein', 'Protein in grams', 400), cb = nf('cf-carbs', 'Carbs in grams', 800), ft = nf('cf-fat', 'Fat in grams', 400);
      var qty = h('input', { type: 'number', inputmode: 'decimal', min: 0.25, max: 20, step: 0.25, value: '1', 'aria-label': 'How many servings did you eat', id: 'cf-qty' });
      var keep = h('input', { type: 'checkbox', id: 'cf-keep', checked: true });
      var hint = h('p', { class: 'muted small', 'aria-live': 'polite' });
      function upd() {
        var p = parseFloat(pr.value) || 0, c = parseFloat(cb.value) || 0, f = parseFloat(ft.value) || 0, k = parseFloat(kc.value);
        if (!(p || c || f)) { hint.textContent = 'Fill in what is on the label. Calories can be worked out from protein, carbs and fat.'; return; }
        var est = kcalOf(p, c, f);
        hint.textContent = isFinite(k) && k > 0 ? (Math.abs(est - k) > Math.max(40, k * 0.25) ? 'Heads up: protein, carbs and fat add up to about ' + est + ' kcal, not ' + Math.round(k) + '. Check the label.' : 'Macros add up to about ' + est + ' kcal. Looks right.') : 'Calories will be set to about ' + est + ' kcal from your macros.';
      }
      [kc, pr, cb, ft].forEach(function (i) { i.addEventListener('input', upd); }); upd();
      box.appendChild(h('button', { class: 'link-btn small', onclick: browse }, 'Back to foods'));
      box.appendChild(h('div', { class: 'stack tight' }, h('h3', null, 'Add your own food'), h('p', { class: 'muted' }, 'Enter the values for one serving, as on the packet or from a recipe.')));
      box.appendChild(h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Food name'), nm));
      box.appendChild(h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'One serving is (optional)'), sv));
      box.appendChild(h('div', { class: 'fl-grid' },
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Calories (kcal)'), kc), h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Protein (g)'), pr),
        h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Carbs (g)'), cb), h('label', { class: 'field' }, h('span', { class: 'lbl' }, 'Fat (g)'), ft)));
      box.appendChild(hint);
      box.appendChild(h('div', { class: 'row gap center between wrap' }, h('label', { class: 'field fl-qty' }, h('span', { class: 'lbl' }, 'Servings eaten'), qty),
        h('label', { class: 'check' }, keep, h('span', null, 'Save to My foods'))));
      box.appendChild(mealRow);
      box.appendChild(h('button', { class: 'btn primary block', onclick: function () {
        var name = nm.value.trim().slice(0, 60);
        if (!name) { F.toast('Give it a name.'); nm.focus(); return; }
        var k = num(kc.value, 5000), p = num(pr.value, 400), c = num(cb.value, 800), f = num(ft.value, 400), n = parseFloat(qty.value);
        if ([k, p, c, f].some(function (v) { return v !== v; })) { F.toast('Check the numbers. Calories up to 5000, macros up to 400 to 800 g.'); return; }
        p = p || 0; c = c || 0; f = f || 0;
        if (k == null) { if (!(p || c || f)) { F.toast('Enter calories, or protein, carbs and fat.'); return; } k = kcalOf(p, c, f); }
        if (!(n > 0 && n <= 20)) { F.toast('Servings must be between 0.25 and 20.'); return; }
        var base = { n: name, k: k, p: p, c: c, f: f, s: sv.value.trim().slice(0, 30) || '1 serving' };
        var e = { n: name, k: Math.round(k * n), p: r1(p * n), c: r1(c * n), f: r1(f * n), s: (n === 1 ? '' : n + ' × ') + base.s, bs: base.s, q: n, m: meal, my: 1 };
        save(function (a) { a.push(e); });
        F.commit(function (s) {
          s.settings = s.settings || {};
          s.settings.customAdded = (s.settings.customAdded || 0) + 1;
          if (keep.checked) { var l = (s.settings.myfoods || []).filter(function (x) { return x.n !== name; }); l.unshift(base); s.settings.myfoods = l.slice(0, 80); }
        });
        done('Added ' + name + (keep.checked ? ' and saved it to My foods.' : '.'));
      } }, 'Add to my log'));
    }

    browse();
    closeFn = F.sheet('Add food', box);
  }

  F.foodLogCard = function () {
    var card = h('div', { class: 'card stack fl-card' });
    function paint() {
      card.textContent = '';
      var o = F.foodToday(), t = F.nutritionTargets(F.store.get().profile || {});
      card.appendChild(h('div', { class: 'row between wrap gap' }, h('div', null, h('p', { class: 'eyebrow' }, 'Food log'), h('h3', null, 'Anything else you ate')),
        h('div', { class: 'row gap wrap' }, F.foodPhoto ? h('button', { class: 'btn small', id: 'fl-photo', onclick: function () { F.foodPhoto.open(function () { F.go('nutrition'); }); } }, F.icon('camera', 16), 'Scan photo') : null,
          h('button', { class: 'btn small primary', onclick: function () { addSheet(function () { F.go('nutrition'); }); } }, F.icon('plus', 16), 'Add food'))));
      if (!o.list.length) {
        card.appendChild(h('p', { class: 'muted' }, 'Snacks, eating out, swaps from the plan. Search ' + F.FOOD_DB.length + ' foods or add your own with its calories, protein, carbs and fat.'));
        var y = new Date(); y.setDate(y.getDate() - 1); var yl = logs()[F.dateKey(y)] || [];
        if (yl.length) card.appendChild(h('div', null, h('button', { class: 'btn small ghost', onclick: function () {
          save(function (a) { yl.forEach(function (x) { a.push(JSON.parse(JSON.stringify(x))); }); }); F.toast('Copied yesterday\'s ' + yl.length + ' item' + (yl.length === 1 ? '' : 's') + '.'); F.go('nutrition');
        } }, 'Copy yesterday (' + yl.length + ')')));
        return;
      }
      card.appendChild(macroTiles(o.k, o.p, o.c, o.f));
      if (t && t.kcal) card.appendChild(h('div', { class: 'fl-bar', 'aria-hidden': 'true' }, h('span', { style: 'width:' + Math.min(100, Math.round(o.k / t.kcal * 100)) + '%' })));
      var groups = MEALS.concat([['', 'Other']]);
      groups.forEach(function (g) {
        var items = o.list.map(function (x, i) { return { x: x, i: i }; }).filter(function (z) { return (z.x.m || '') === g[0]; });
        if (!items.length) return;
        card.appendChild(h('p', { class: 'fl-meal-h' }, g[1]));
        card.appendChild(h('div', { class: 'list' }, items.map(function (z) {
          var x = z.x;
          return h('div', { class: 'li fl-li' }, h('span', { class: 'grow' }, h('b', null, x.n), h('small', { class: 'muted' }, x.s ? ' ' + x.s : ''), h('small', { class: 'muted fl-sub' }, Math.round(x.p || 0) + 'P · ' + Math.round(x.c || 0) + 'C · ' + Math.round(x.f || 0) + 'F')),
            h('span', { class: 'muted small' }, Math.round(x.k) + ' kcal'),
            h('button', { class: 'icon-btn', 'aria-label': 'Log ' + x.n + ' again', onclick: function () { save(function (a) { a.push(JSON.parse(JSON.stringify(x))); }); F.toast('Added again.'); F.go('nutrition'); } }, F.icon('plus', 16)),
            h('button', { class: 'icon-btn', 'aria-label': 'Remove ' + x.n, onclick: function () { save(function (a) { a.splice(z.i, 1); }); F.go('nutrition'); } }, F.icon('x', 16)));
        })));
      });
      card.appendChild(h('p', { class: 'muted small' }, 'Typical values, so treat them as estimates.'));
    }
    paint();
    return card;
  };
})();
