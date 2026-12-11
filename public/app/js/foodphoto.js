/* Food photo scan: take or choose a photo of a meal, the AI estimates what is on the plate, you check it and add it to your log.
   The photo is shrunk and stripped of its location data in your browser, sent once to the server, and never saved.
   Photos that are not food, or are not allowed, are reported to the app's admin. This is shown to the person before the first scan. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {}), h = F.h;
  var OK_KEY = 'forge_photo_ok', MAXSIDE = 1024, MAXBYTES = 1300000;

  function accepted() { try { return localStorage.getItem(OK_KEY) === '1'; } catch (e) { return false; } }
  function accept() { try { localStorage.setItem(OK_KEY, '1'); } catch (e) { /* ignore */ } }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* Reads the chosen file into a small JPEG. Drawing it on a canvas also removes EXIF data such as GPS. Resolves {b64, preview}. */
  function shrink(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type || '')) return no(new Error('Please choose a photo.'));
      if (file.size > 10 * 1024 * 1024) return no(new Error('That photo is larger than 10 MB. Choose a smaller one.'));
      var fr = new FileReader();
      fr.onerror = function () { no(new Error('That photo could not be read.')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { no(new Error('That photo could not be opened. Try a JPEG or PNG.')); };
        img.onload = function () {
          var w = img.naturalWidth, hh = img.naturalHeight; if (!w || !hh) return no(new Error('That photo could not be opened.'));
          var sc = Math.min(1, MAXSIDE / Math.max(w, hh)), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(hh * sc));
          var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(img, 0, 0, cw, ch);
          var q = 0.82, url = cv.toDataURL('image/jpeg', q);
          while (url.length * 0.75 > MAXBYTES && q > 0.4) { q -= 0.1; url = cv.toDataURL('image/jpeg', q); }
          if (url.indexOf('data:image/jpeg;base64,') !== 0) return no(new Error('This browser could not prepare the photo.'));
          ok({ b64: url.slice(url.indexOf(',') + 1), preview: url });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  F.foodPhoto = { open: function (after) {
    var box = h('div', { class: 'stack fp-sheet' }), closeFn = null, busy = false;
    function done(msg) { if (closeFn) closeFn(); F.toast(msg); if (F.beep) F.beep(); if (after) after(); }

    function intro() {
      box.textContent = '';
      var cb = h('input', { type: 'checkbox', id: 'fp-ok', checked: accepted() });
      var pick = h('input', { type: 'file', accept: 'image/*', id: 'fp-file', style: 'display:none', onchange: function () { var f = pick.files && pick.files[0]; pick.value = ''; if (f) run(f); } });
      var go = h('button', { class: 'btn primary block', id: 'fp-go', type: 'button', onclick: function () { if (!cb.checked) { F.toast('Please tick the box first.'); return; } accept(); pick.click(); } }, F.icon('camera', 18), 'Take or choose a photo');
      box.appendChild(h('p', { class: 'muted' }, 'Take a clear photo of your meal from above, with the whole plate in view. The AI estimates the food, calories and macros. You check the result before it is added.'));
      box.appendChild(h('label', { class: 'check', style: 'align-items:flex-start' }, cb, h('span', null, h('strong', null, 'I understand'), h('br'), h('span', { class: 'muted small' }, 'The photo is sent once to Google\'s AI and is not saved by STRIVON. Photos that are not food, or are inappropriate, are reported to the app\'s admin and can lead to a warning or a ban.'))));
      box.appendChild(go); box.appendChild(pick);
      box.appendChild(h('p', { class: 'muted small' }, 'Estimates from a photo can be off by 20% or more. Hidden oil, sauces and portion size are hard to see, so adjust if you know better.'));
    }

    function problem(msg, reported) {
      box.textContent = '';
      box.appendChild(h('div', { class: 'card stack' }, h('h3', null, reported ? 'Photo not accepted' : 'Could not scan that photo'), h('p', { role: 'alert' }, msg)));
      box.appendChild(h('button', { class: 'btn primary block', type: 'button', onclick: intro }, 'Try another photo'));
    }

    async function run(file) {
      if (busy) return; busy = true;
      box.textContent = '';
      box.appendChild(h('p', { class: 'muted', role: 'status' }, 'Looking at your meal...'));
      try {
        var s = await shrink(file);
        box.textContent = '';
        box.appendChild(h('img', { src: s.preview, alt: 'Your meal photo', class: 'fp-img', style: 'width:100%;max-height:260px;object-fit:cover;border-radius:14px' }));
        box.appendChild(h('p', { class: 'muted', role: 'status' }, 'Estimating calories and macros...'));
        var r = await window.sb.api('/api/food-photo', 'POST', { image: s.b64 });
        busy = false;
        if (r.ok && r.data && r.data.ok) return result(r.data.meal, s.preview);
        var d = r.data || {};
        if (r.status === 401) return problem('Please sign in again.', false);
        problem(d.error || 'Something went wrong. Please try again.', !!d.reported);
      } catch (e) { busy = false; problem((e && e.message) || 'Something went wrong. Please try again.', false); }
    }

    function result(meal, preview) {
      var items = meal.items.map(function (x) { return { n: x.name, g: x.grams, k: x.k, p: x.p, c: x.c, f: x.f, on: true }; });
      var portion = 1, mealKey = F.foodMealNow ? F.foodMealNow() : 'l';
      var list = h('div', { class: 'list' }), tiles = h('div', { class: 'fl-macros' });
      function sums() { var t = { k: 0, p: 0, c: 0, f: 0 }; items.forEach(function (x) { if (x.on) { t.k += x.k * portion; t.p += x.p * portion; t.c += x.c * portion; t.f += x.f * portion; } }); return t; }
      function paint() {
        var t = sums();
        tiles.textContent = '';
        [['k', Math.round(t.k), 'kcal'], ['p', Math.round(t.p) + ' g', 'protein'], ['c', Math.round(t.c) + ' g', 'carbs'], ['f', Math.round(t.f) + ' g', 'fat']].forEach(function (m) { tiles.appendChild(h('div', { class: 'fl-m ' + m[0] }, h('b', null, String(m[1])), h('span', null, m[2]))); });
        list.textContent = '';
        items.forEach(function (x) {
          list.appendChild(h('div', { class: 'li fl-li' }, h('span', { class: 'grow' }, h('b', { style: x.on ? '' : 'text-decoration:line-through;opacity:.6' }, x.n), h('small', { class: 'muted' }, ' ' + Math.round(x.g * portion) + ' g'), h('small', { class: 'muted fl-sub' }, Math.round(x.p * portion) + 'P · ' + Math.round(x.c * portion) + 'C · ' + Math.round(x.f * portion) + 'F')),
            h('span', { class: 'muted small' }, Math.round(x.k * portion) + ' kcal'),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': (x.on ? 'Remove ' : 'Put back ') + x.n, onclick: function () { x.on = !x.on; paint(); } }, F.icon(x.on ? 'x' : 'plus', 16))));
        });
      }
      box.textContent = '';
      box.appendChild(h('img', { src: preview, alt: 'Your meal photo', class: 'fp-img', style: 'width:100%;max-height:200px;object-fit:cover;border-radius:14px' }));
      box.appendChild(h('div', { class: 'stack tight' }, h('h3', null, meal.name), h('p', { class: 'muted small' }, meal.confidence >= 0.7 ? 'The AI is fairly sure about this.' : 'The AI is not very sure. Check the foods and portions.')));
      box.appendChild(h('div', { class: 'row gap wrap', role: 'group', 'aria-label': 'Portion size' }, [['Small', 0.75], ['Normal', 1], ['Large', 1.25]].map(function (o) {
        return h('button', { type: 'button', class: 'chip' + (o[1] === 1 ? ' on' : ''), 'aria-pressed': o[1] === 1 ? 'true' : 'false', onclick: function () { portion = o[1]; Array.prototype.forEach.call(this.parentNode.children, function (b) { var on = b === this; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }, this); paint(); } }, o[0]);
      })));
      box.appendChild(tiles); box.appendChild(list);
      box.appendChild(h('div', { class: 'row gap wrap fl-meals', role: 'group', 'aria-label': 'Meal' }, (F.FOOD_MEALS || [['l', 'Lunch']]).map(function (m) {
        return h('button', { type: 'button', class: 'chip' + (m[0] === mealKey ? ' on' : ''), 'aria-pressed': m[0] === mealKey ? 'true' : 'false', onclick: function () { mealKey = m[0]; Array.prototype.forEach.call(this.parentNode.children, function (b) { var on = b === this; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }, this); } }, m[1]);
      })));
      box.appendChild(h('button', { class: 'btn primary block', id: 'fp-add', type: 'button', onclick: function () {
        var chosen = items.filter(function (x) { return x.on; });
        if (!chosen.length) { F.toast('Keep at least one food.'); return; }
        F.foodAdd(chosen.map(function (x) { var g = Math.round(x.g * portion); return { n: x.n, k: Math.round(x.k * portion), p: r1(x.p * portion), c: r1(x.c * portion), f: r1(x.f * portion), s: g + ' g', bs: g + ' g', q: 1, m: mealKey, src: 'photo' }; }));
        done('Added ' + chosen.length + ' item' + (chosen.length === 1 ? '' : 's') + ' to your log.');
      } }, 'Add to my log'));
      box.appendChild(h('button', { class: 'btn ghost block', type: 'button', onclick: intro }, 'Scan a different photo'));
      box.appendChild(h('p', { class: 'muted small' }, 'This is an estimate from a photo. Adjust it if you know the real amounts.'));
      paint();
    }

    intro();
    closeFn = F.sheet('Scan a meal photo', box);
  } };
})();
