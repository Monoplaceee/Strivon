/* Plate calculator: which plates to load on each side of a barbell. Pure maths plus a small sheet. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;
  var SETS = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
  var BARS = { kg: [20, 15], lb: [45, 35] };

  /* target and bar in the display unit. Returns { perSide:[{plate,n}], loaded, short } or null for a bad number. */
  F.platesFor = function (target, bar, unit) {
    var plates = SETS[unit === 'lb' ? 'lb' : 'kg'];
    target = +target; bar = +bar;
    if (!isFinite(target) || !isFinite(bar) || target <= 0 || target > 1500 || bar <= 0) return null;
    if (target < bar) return { perSide: [], loaded: bar, short: true };
    var left = Math.round(((target - bar) / 2) * 100) / 100, out = [];
    plates.forEach(function (p) {
      var n = Math.floor(left / p + 1e-9);
      if (n > 0) { out.push({ plate: p, n: n }); left = Math.round((left - n * p) * 100) / 100; }
    });
    var side = out.reduce(function (t, x) { return t + x.plate * x.n; }, 0);
    return { perSide: out, loaded: Math.round((bar + 2 * side) * 100) / 100, short: false };
  };

  F.plateCalc = function (startWeight) {
    var unit = F.wLabel(), bar = BARS[unit][0];
    var input = h('input', { id: 'pc-target', type: 'number', inputmode: 'decimal', min: 0, max: 1500, step: unit === 'lb' ? 1 : 0.5, 'aria-label': 'Total weight (' + unit + ')', value: startWeight || '' });
    var out = h('div', { class: 'stack tight', 'aria-live': 'polite' });
    var barRow = h('div', { class: 'row gap wrap' });
    function draw() {
      barRow.textContent = '';
      BARS[unit].forEach(function (b) {
        barRow.appendChild(h('button', { type: 'button', class: 'chip' + (bar === b ? ' on' : ''), 'aria-pressed': bar === b ? 'true' : 'false', onclick: function () { bar = b; draw(); } }, 'Bar ' + b + ' ' + unit));
      });
      out.textContent = '';
      var r = F.platesFor(input.value, bar, unit);
      if (input.value === '') { out.appendChild(h('p', { class: 'muted' }, 'Enter the total weight you want on the bar.')); return; }
      if (!r) { out.appendChild(h('p', { class: 'muted' }, 'Enter a weight between 1 and 1500 ' + unit + '.')); return; }
      if (r.short) { out.appendChild(h('p', { class: 'muted' }, 'That is lighter than the empty bar (' + bar + ' ' + unit + ').')); return; }
      if (!r.perSide.length) { out.appendChild(h('p', null, 'Just the empty bar.')); return; }
      out.appendChild(h('strong', null, 'Each side'));
      out.appendChild(h('p', null, r.perSide.map(function (x) { return x.n + ' × ' + x.plate + ' ' + unit; }).join(', ')));
      var diff = Math.round((+input.value - r.loaded) * 100) / 100;
      out.appendChild(h('p', { class: 'muted' }, diff > 0 ? 'Closest you can load with standard plates: ' + r.loaded + ' ' + unit + '.' : 'Total on the bar: ' + r.loaded + ' ' + unit + '.'));
    }
    input.addEventListener('input', draw);
    draw();
    return F.sheet('Plate calculator', h('div', { class: 'stack' }, h('label', { for: 'pc-target' }, 'Total weight (' + unit + ')'), input, barRow, out, h('p', { class: 'muted' }, 'Uses standard plates in ' + (unit === 'lb' ? '45, 35, 25, 10, 5 and 2.5 lb.' : '25, 20, 15, 10, 5, 2.5 and 1.25 kg.'))));
  };
})();
