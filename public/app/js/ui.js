/* Small UI toolkit: element builder, icons, toasts, confirm sheet and SVG charts. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  /* h('div', {class:'x', onclick: fn}, child, [children], 'text') */
  F.h = function (tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'string') el.style.cssText = v;   /* CSSOM, not an inline attribute: allowed by a strict Content-Security-Policy */
        else if (k === 'html') el.innerHTML = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked' || k === 'disabled' || k === 'selected') { if (v) el[k] = true; }
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    /* Decimal fields accept both 0.5 and 0,5 (many phone keyboards and locales use a comma). */
    if (tag === 'input' && attrs && attrs.type === 'number' && attrs.inputmode === 'decimal') {
      el.setAttribute('type', 'text'); el.setAttribute('autocomplete', 'off'); el.setAttribute('pattern', '[0-9]*[.,]?[0-9]*');
      el.addEventListener('input', function () {
        var v = el.value, c = v.replace(/,/g, '.').replace(/[^0-9.]/g, ''), i = c.indexOf('.');
        if (i !== -1) c = c.slice(0, i + 1) + c.slice(i + 1).replace(/\./g, '');
        if (c !== v) el.value = c;
      }, true);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  };
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    if (c.nodeType) { el.appendChild(c); return; }
    el.appendChild(document.createTextNode(String(c)));
  }
  var h = F.h;

  /* The STRIVON mark: a forward-leaning S with a crimson tab (the "next step"). Original artwork, drawn as SVG.
     square=true draws the full-bleed version used for home-screen icons (iOS rounds the corners itself). */
  var LOGO_S = '<path d="M32.6 13.6H20.6a5 5 0 0 0 0 10h6.8a5 5 0 0 1 0 10H14.6" fill="none" stroke="#F5F5F7" stroke-width="5.4"/><path d="M34 10.9h4.6v5.4H34z" fill="#E43B4F"/>';
  function logoSvg(square) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%" role="img" aria-label="STRIVON logo">' +
      '<rect width="48" height="48" rx="' + (square ? 0 : 11) + '" fill="#111318"/>' + (square ? '' : '<rect x=".5" y=".5" width="47" height="47" rx="10.5" fill="none" stroke="#292D36"/>') +
      '<g transform="' + (square ? 'translate(24 24) scale(.86) translate(-24 -24) ' : '') + 'translate(-1.2 0) skewX(-12) translate(5.2 0)">' + LOGO_S + '</g></svg>';
  }
  F.logoSvg = logoSvg;
  /* Home-screen and tab icons need PNG files, so the logo is drawn to a canvas and added to the page head. */
  F.installIcons = function () {
    try {
      var img = new Image();
      img.onload = function () {
        try {
          function png(n) { var c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(img, 0, 0, n, n); return c.toDataURL('image/png'); }
          var p180 = png(180), p192 = png(192), p512 = png(512);
          function link(rel, href, sizes, type) {
            var old = document.head.querySelectorAll('link[rel="' + rel + '"]' + (sizes ? '[sizes="' + sizes + '"]' : ''));
            Array.prototype.forEach.call(old, function (n) { n.parentNode.removeChild(n); });
            var l = document.createElement('link'); l.rel = rel; l.href = href; if (sizes) l.setAttribute('sizes', sizes); if (type) l.type = type; document.head.appendChild(l);
          }
          function meta(name, content) { var m = document.head.querySelector('meta[name="' + name + '"]'); if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m); } m.content = content; }
          link('icon', p192, '192x192', 'image/png');
          link('apple-touch-icon', p180, '180x180');
          meta('apple-mobile-web-app-title', 'STRIVON'); meta('apple-mobile-web-app-capable', 'yes'); meta('mobile-web-app-capable', 'yes'); meta('application-name', 'STRIVON');
          F.iconsReady = { apple: p180, big: p512, size: p512.length };
        } catch (e) { /* icons are optional */ }
      };
      img.src = F.logoDataUri(true);
    } catch (e) { /* icons are optional */ }
  };
  F.logoMark = function () { return h('span', { class: 'mark logo', html: logoSvg() }); };
  /* The STRIVON wordmark: spaced condensed capitals, with the crimson tab from the mark after the N. */
  F.wordmark = function () { return h('span', { class: 'word wm', 'aria-label': 'STRIVON' }, 'STRIVON', h('i', { class: 'wm-tab', 'aria-hidden': 'true' })); };
  F.logoDataUri = function (square) { return 'data:image/svg+xml,' + encodeURIComponent(logoSvg(square)); };

  var PATHS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21a2 2 0 0 0 4 0"/>',
    dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
    food: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4"/><path d="M17 3c-2 2-2.5 5-2.5 8h2.5v10"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v2a3 3 0 0 0 4 3M16 6h4v2a3 3 0 0 1-4 3M12 14v4M8 21h8M10 18h4"/>',
    tool: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9a4 4 0 0 0-2-2z"/>',
    logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M17 3v3M15.5 4.5h3"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'
  };
  F.icon = function (name, size) {
    var s = size || 22;
    return h('span', { class: 'ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (PATHS[name] || '') + '</svg>' });
  };

  /* ---------- toast ---------- */
  var toastTimer = null;
  F.toast = function (msg, kind) {
    var host = document.getElementById('toast');
    if (!host) return;
    host.textContent = msg;
    host.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { host.className = 'toast'; }, kind === 'error' ? 6000 : 2600);
  };

  /* Save and tell the truth about the result. */
  F.commit = function (fn, okMsg) {
    var ok;
    try { ok = F.store.update(fn); } catch (e) { ok = false; }
    if (!ok) F.toast('Could not save to this browser. Your change is kept only until you close the page.', 'error');
    else if (okMsg) F.toast(okMsg);
    if (ok && F.checkBadges && !F._inBadges) { F._inBadges = true; try { F.checkBadges(); } catch (e) { /* never blocks saving */ } F._inBadges = false; }
    return ok;
  };

  /* ---------- confirm sheet (the viewer blocks window.confirm) ---------- */
  F.confirmSheet = function (title, body, confirmLabel, onConfirm, danger) {
    var back = h('div', { class: 'sheet-back', onclick: function (e) { if (e.target === back) close(); } });
    function close() { if (back.parentNode) back.parentNode.removeChild(back); }
    var sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h3', null, title),
      h('p', { class: 'muted' }, body),
      h('div', { class: 'row gap end' },
        h('button', { class: 'btn ghost', onclick: close }, 'Cancel'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: function () { close(); onConfirm(); } }, confirmLabel)));
    back.appendChild(sheet);
    document.body.appendChild(back);
    var first = sheet.querySelector('button');
    if (first) first.focus();
  };
  F.sheet = function (title, content) {
    var back = h('div', { class: 'sheet-back', onclick: function (e) { if (e.target === back) close(); } });
    function close() { if (back.parentNode) back.parentNode.removeChild(back); }
    var sheet = h('div', { class: 'sheet tall', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'row between' }, h('h3', null, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, F.icon('x'))),
      content);
    back.appendChild(sheet);
    document.body.appendChild(back);
    return close;
  };

  /* ---------- formatting ---------- */
  F.fmtDur = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) { var hh = Math.floor(m / 60); return hh + ':' + pad(m % 60) + ':' + pad(s); }
    return m + ':' + pad(s);
  };
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  F.fmtDate = function (ts) {
    return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  };
  F.fmtShort = function (ts) {
    return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  };
  F.cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };

  /* ---------- charts (SVG, theme tokens only) ---------- */
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10));
    var n = v / p;
    var r = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return r * p;
  }
  function svgEl(name, attrs, text) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /* points: [{x: timestamp, y: number, label?}] */
  F.lineChart = function (points, opts) {
    opts = opts || {};
    var W = 640, H = 250, L = 58, R = 18, T = 16, B = 40;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': opts.label || 'Line chart' });
    if (!points.length) return svg;
    var xs = points.map(function (p) { return p.x; }), ys = points.map(function (p) { return p.y; });
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
    var ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    var pad = (ymax - ymin) * 0.15 || Math.max(1, ymax * 0.1);
    ymin = Math.max(0, ymin - pad); ymax = ymax + pad;
    if (opts.zero) ymin = 0;
    var step = niceMax((ymax - ymin) / 4);
    ymin = Math.floor(ymin / step) * step; ymax = Math.ceil(ymax / step) * step;
    if (xmax === xmin) { xmin -= 86400000; xmax += 86400000; }
    function X(v) { return L + (v - xmin) / (xmax - xmin) * (W - L - R); }
    function Y(v) { return T + (1 - (v - ymin) / (ymax - ymin)) * (H - T - B); }
    for (var g = ymin; g <= ymax + step / 2; g += step) {
      svg.appendChild(svgEl('line', { x1: L, x2: W - R, y1: Y(g), y2: Y(g), class: 'grid' }));
      svg.appendChild(svgEl('text', { x: L - 8, y: Y(g) + 4, class: 'axis', 'text-anchor': 'end' }, String(Math.round(g * 10) / 10)));
    }
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(' ');
    svg.appendChild(svgEl('path', { d: d, class: 'line', fill: 'none' }));
    points.forEach(function (p, i) {
      var c = svgEl('circle', { cx: X(p.x), cy: Y(p.y), r: i === points.length - 1 ? 5 : 3, class: i === points.length - 1 ? 'dot last' : 'dot' });
      c.appendChild(svgEl('title', {}, (p.label || '') + (p.label ? ': ' : '') + p.y + (opts.unit ? ' ' + opts.unit : '')));
      svg.appendChild(c);
    });
    var n = Math.min(3, points.length);
    for (var i = 0; i < n; i++) {
      var v = n === 1 ? xmin + (xmax - xmin) / 2 : xmin + (xmax - xmin) * i / (n - 1);
      svg.appendChild(svgEl('text', { x: X(v), y: H - 10, class: 'axis', 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, F.fmtShort(v)));
    }
    return svg;
  };

  /* bars: [{label, value, highlight?}] with an optional target line */
  F.barChart = function (bars, opts) {
    opts = opts || {};
    var W = 640, H = 230, L = 44, R = 12, T = 22, B = 40;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': opts.label || 'Bar chart' });
    if (!bars.length) return svg;
    var max = niceMax(Math.max(opts.target || 0, Math.max.apply(null, bars.map(function (b) { return b.value; })), 1));
    if (max < 4 && max > 1) max = Math.ceil(max);
    function Y(v) { return T + (1 - v / max) * (H - T - B); }
    var ticks = max <= 5 ? max : 4;
    for (var i = 0; i <= ticks; i++) {
      var v = max * i / ticks;
      svg.appendChild(svgEl('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'grid' }));
      svg.appendChild(svgEl('text', { x: L - 6, y: Y(v) + 4, class: 'axis', 'text-anchor': 'end' }, String(Math.round(v * 10) / 10)));
    }
    var slot = (W - L - R) / bars.length, bw = Math.min(44, slot * 0.6);
    bars.forEach(function (b, i) {
      var x = L + slot * i + (slot - bw) / 2;
      var y = Y(b.value);
      var r = svgEl('rect', { x: x, y: y, width: bw, height: Math.max(0, Y(0) - y), rx: 4, class: b.highlight ? 'bar hi' : 'bar' });
      r.appendChild(svgEl('title', {}, b.label + ': ' + b.value));
      svg.appendChild(r);
      var every = bars.length > 6 ? Math.ceil(bars.length / 6) : 1;
      if (i % every === 0) svg.appendChild(svgEl('text', { x: x + bw / 2, y: H - 12, class: 'axis', 'text-anchor': 'middle' }, b.label));
    });
    if (opts.target) {
      svg.appendChild(svgEl('line', { x1: L, x2: W - R, y1: Y(opts.target), y2: Y(opts.target), class: 'target' }));
      svg.appendChild(svgEl('text', { x: W - R, y: Y(opts.target) - 5, class: 'axis', 'text-anchor': 'end' }, 'Planned ' + opts.target));
    }
    return svg;
  };

  F.ring = function (pct, label, sub) {
    var r = 34, c = 2 * Math.PI * r;
    pct = Math.max(0, Math.min(1, pct));
    var svg = svgEl('svg', { viewBox: '0 0 84 84', class: 'ring', role: 'img', 'aria-label': label + ' ' + Math.round(pct * 100) + ' percent' });
    svg.appendChild(svgEl('circle', { cx: 42, cy: 42, r: r, class: 'ring-bg', fill: 'none' }));
    svg.appendChild(svgEl('circle', { cx: 42, cy: 42, r: r, class: 'ring-fg', fill: 'none', 'stroke-dasharray': (c * pct) + ' ' + c, transform: 'rotate(-90 42 42)' }));
    svg.appendChild(svgEl('text', { x: 42, y: 47, class: 'ring-text', 'text-anchor': 'middle' }, label));
    return svg;
  };
})();

/* ---------- extra motion: tap ripple and a small celebration ---------- */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var reduce = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  document.addEventListener('pointerdown', function (ev) {
    if (reduce()) return;
    var b = ev.target && ev.target.closest && ev.target.closest('.btn, .qa, .chip');
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.6;
    var s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (ev.clientX - r.left - d / 2) + 'px;top:' + (ev.clientY - r.top - d / 2) + 'px';
    b.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
  }, { passive: true });

  F.confetti = function (host) {
    if (reduce() || !host) return;
    var box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    var colors = ['#F2F2F2', '#FFFFFF', '#F5F5F7', '#4cd68f', '#f5b942'];
    for (var i = 0; i < 28; i++) {
      var p = document.createElement('i');
      var a = (Math.PI * 2 * i) / 28, dist = 90 + Math.random() * 120;
      p.style.cssText = 'background:' + colors[i % colors.length] + ';--x:' + Math.round(Math.cos(a) * dist) + 'px;--y:' + Math.round(Math.sin(a) * dist - 40) + 'px;--r:' + Math.round(Math.random() * 540) + 'deg;animation-delay:' + (Math.random() * 0.15) + 's';
      box.appendChild(p);
    }
    host.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1800);
  };
})();
