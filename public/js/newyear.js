/* STRIVON New Year 2027 celebration.
   A small countdown bar plus a full-screen fireworks show drawn on a canvas. Shown from 26 Dec 2026 until 7 Jan 2027 (visitor's local time).
   - Fireworks start when the visitor taps "Celebrate", at local midnight if the page is open, and once on 1 Jan for visitors on public pages.
   - Respects "reduce motion": no moving particles, just the message.
   - No offers, discounts or tracking. Preview any time with ?ny=1 (bar), ?ny=show (fireworks now) or ?ny=2 (the "after midnight" state).
   - Plain script and CSS from our own origin, so it works under the strict CSP. Used by the website and by the app. */
(function () {
  'use strict';
  var YEAR = 2027;
  var TARGET = new Date(YEAR, 0, 1, 0, 0, 0).getTime();
  var FROM = new Date(YEAR - 1, 11, 26, 0, 0, 0).getTime();
  var UNTIL = new Date(YEAR, 0, 7, 0, 0, 0).getTime();
  var KEY = 'strivon.ny' + YEAR;
  var q = (location.search.match(/[?&]ny=([a-z0-9]+)/) || [])[1] || '';
  var now0 = Date.now();
  if (!q && (now0 < FROM || now0 >= UNTIL)) return;
  if (window.__strivonNY) return; window.__strivonNY = true;

  var inApp = /^\/app(\/|$)/.test(location.pathname);
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fake = q === '2' ? 1 : 0;                       // preview of the "after midnight" state
  function now() { return fake ? TARGET + 5000 : Date.now(); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(KEY + k); localStorage.setItem(KEY + k, v); } catch (e) { /* storage blocked */ } return null; }

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  var link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/css/newyear.css?v=3'; document.head.appendChild(link);

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  ready(function () {
    var bar, head, sub, goBtn, xBtn, stage, canvas, ctx, closeBtn, again, running = false, lastFocus = null, raf = 0, timers = [], autoClose = 0;
    var dismissedAt = +store('x') || 0;
    var dismissed = dismissedAt && dismissedAt > (now() < TARGET ? FROM : TARGET) && !q;

    /* ---------- the bar ---------- */
    function build() {
      bar = el('div', 'ny-bar' + (inApp ? ' ny-top' : ''));
      bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'New Year ' + YEAR);
      var spark = el('span', 'ny-spark'); spark.setAttribute('aria-hidden', 'true'); spark.appendChild(el('i')); spark.appendChild(el('i')); spark.appendChild(el('i'));
      var txt = el('div', 'ny-txt'); head = el('strong', 'ny-head'); sub = el('span', 'ny-sub'); txt.appendChild(head); txt.appendChild(sub);
      goBtn = el('button', 'ny-go', 'Celebrate'); goBtn.type = 'button';
      xBtn = el('button', 'ny-x'); xBtn.type = 'button'; xBtn.setAttribute('aria-label', 'Dismiss the New Year banner'); xBtn.textContent = '\u00d7';
      bar.appendChild(spark); bar.appendChild(txt); bar.appendChild(goBtn); bar.appendChild(xBtn);
      document.body.appendChild(bar);
      goBtn.addEventListener('click', function () { show(); });
      xBtn.addEventListener('click', function () { store('x', String(Date.now())); bar.classList.add('ny-out'); setTimeout(function () { if (bar && bar.parentNode) bar.parentNode.removeChild(bar); bar = null; }, 400); });
      requestAnimationFrame(function () { bar && bar.classList.add('ny-in'); });
    }
    function lift() {
      if (!bar || inApp) return; var cc = document.querySelector('.cc'), h = cc && !cc.hidden ? cc.offsetHeight + 26 : 0;
      bar.style.bottom = h ? 'calc(' + h + 'px + max(14px, env(safe-area-inset-bottom)))' : '';
    }
    function tick() {
      lift();
      var t = now();
      if (t >= TARGET) {
        if (!bar) return;
        head.textContent = 'Happy New Year ' + YEAR; sub.textContent = 'Here\u2019s to a stronger year.'; bar.classList.add('ny-live');
        return;
      }
      var s = Math.max(0, Math.floor((TARGET - t) / 1000));
      var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      head.textContent = YEAR + ' starts in';
      sub.textContent = (d > 0 ? d + 'd ' : '') + pad(h) + 'h ' + pad(m) + 'm ' + pad(sec) + 's';
    }

    /* ---------- the show ---------- */
    var PAL = [['#ffffff', '#d9d9d9'], ['#f2f2f2', '#9a9a9a'], ['#ffffff', '#e8dcc0'], ['#d9d9d9', '#ffffff'], ['#e8dcc0', '#ffffff'], ['#ffffff', '#b5b5b5']];
    var P = [], R = [], W = 0, H = 0, DPR = 1, MAX = 1400, last = 0, born = 0, formed = false;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[(Math.random() * a.length) | 0]; }

    function size() {
      DPR = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      MAX = W < 640 ? 650 : 1400;
    }
    function spawn(x, y, vx, vy, col, life, o) {
      if (P.length >= MAX) return;
      var p = { x: x, y: y, vx: vx, vy: vy, c: col, l: life, a: life, r: 1.2, g: 1, d: .985 };
      if (o) for (var k in o) p[k] = o[k];
      P.push(p);
    }
    function rocket(tx, ty, big) {
      var x = rnd(W * .15, W * .85); if (typeof tx !== 'number') tx = x + rnd(-W * .12, W * .12);
      if (typeof ty !== 'number') ty = rnd(H * .14, H * .46);
      var x0 = Math.abs(tx - W / 2) < W * .45 ? tx + rnd(-60, 60) : x;
      var dist = H - ty, dur = rnd(.8, 1.15);
      R.push({ x: x0, y: H + 6, tx: tx, ty: ty, vx: (tx - x0) / dur, vy: -dist / dur, big: !!big, pal: pick(PAL) });
    }
    function burst(x, y, pal, kind) {
      var c1 = pal[0], c2 = pal[1], n, i, a, sp;
      var s = W < 640 ? .72 : 1;
      kind = kind || pick(['peony', 'peony', 'ring', 'willow', 'heart', 'double', 'crackle']);
      if (kind === 'peony') { n = 90 * s | 0; for (i = 0; i < n; i++) { a = Math.random() * 6.283; sp = rnd(90, 230) * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, i % 3 ? c1 : c2, rnd(1.1, 1.9), { d: .975 }); } }
      else if (kind === 'ring') { n = 64 * s | 0; var tilt = rnd(.35, 1); for (i = 0; i < n; i++) { a = i / n * 6.283; sp = 190 * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp * tilt, c1, 1.5, { d: .972 }); } for (i = 0; i < 18 * s; i++) { a = Math.random() * 6.283; sp = rnd(20, 70); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, c2, rnd(.8, 1.3)); } }
      else if (kind === 'willow') { n = 80 * s | 0; for (i = 0; i < n; i++) { a = Math.random() * 6.283; sp = rnd(60, 190) * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, '#e8dcc0', rnd(2.2, 3.4), { d: .98, g: .75, r: 1.1 }); } }
      else if (kind === 'heart') { n = 70 * s | 0; for (i = 0; i < n; i++) { a = i / n * 6.283; var hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); spawn(x, y, hx * 9 * s, hy * 9 * s, '#ffffff', 1.7, { d: .965 }); } }
      else if (kind === 'double') { n = 70 * s | 0; for (i = 0; i < n; i++) { a = Math.random() * 6.283; sp = rnd(130, 220) * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, c1, 1.5, { d: .975 }); } for (i = 0; i < n * .6; i++) { a = Math.random() * 6.283; sp = rnd(40, 100) * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, c2, 1.2, { d: .975 }); } }
      else { n = 46 * s | 0; for (i = 0; i < n; i++) { a = Math.random() * 6.283; sp = rnd(110, 210) * s; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, c1, rnd(.9, 1.3), { d: .975, crk: Math.random() < .5 ? c2 : 0 }); } }
      flash = Math.min(.5, flash + .22);
    }
    var flash = 0;
    function formText() {
      /* A burst that draws the year: sample the pixels of "2027" and let sparks fly to those points. */
      var off = document.createElement('canvas'), fs = Math.min(W * .34, 220), oc = off.getContext('2d');
      off.width = Math.ceil(fs * 2.9); off.height = Math.ceil(fs * 1.3);
      oc.font = '900 ' + fs + 'px Inter, "Helvetica Neue", Arial, sans-serif'; oc.textAlign = 'center'; oc.textBaseline = 'middle'; oc.fillStyle = '#fff'; oc.fillText(String(YEAR), off.width / 2, off.height / 2);
      var d = oc.getImageData(0, 0, off.width, off.height).data, step = W < 640 ? 5 : 4, cx = W / 2, cy = H * .36, pts = [];
      for (var y = 0; y < off.height; y += step) for (var x = 0; x < off.width; x += step) if (d[(y * off.width + x) * 4 + 3] > 140) pts.push([cx - off.width / 2 + x, cy - off.height / 2 + y]);
      var ox = cx, oy = cy + fs * .1;
      MAX = (W < 640 ? 650 : 1400) + pts.length;
      for (var i = 0; i < pts.length; i++) {
        var gold = Math.random() < .22;
        P.push({ x: ox, y: oy, vx: 0, vy: 0, tx: pts[i][0], ty: pts[i][1], f: 0, ft: rnd(.7, 1.05), hold: rnd(2.2, 3.1), c: gold ? '#e8dcc0' : (Math.random() < .6 ? '#ffffff' : '#bdbdbd'), l: 9, a: 9, r: 1.5, g: 0, d: 1, form: 1 });
      }
      flash = .5;
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (flash > .01) { var g = ctx.createRadialGradient(W / 2, H * .4, 10, W / 2, H * .4, Math.max(W, H) * .8); g.addColorStop(0, 'rgba(255,255,255,' + (flash * .30) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); flash *= .9; }
      var i, p, r, k;
      for (i = R.length - 1; i >= 0; i--) {
        r = R[i]; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 40 * dt;
        spawn(r.x, r.y, rnd(-14, 14), rnd(10, 40), '#f5efe0', .42, { r: .9, g: .2, d: .95 });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r.x, r.y, 2, 0, 6.283); ctx.fill();
        if (r.y <= r.ty || r.vy > -30) { burst(r.x, r.y, r.pal, r.big ? 'double' : undefined); R.splice(i, 1); }
      }
      for (i = P.length - 1; i >= 0; i--) {
        p = P[i];
        if (p.form) {
          p.f += dt; var e = Math.min(1, p.f / p.ft), ee = 1 - Math.pow(1 - e, 3);
          if (e < 1) { p.x += (p.tx - p.x) * (.12 + ee * .1); p.y += (p.ty - p.y) * (.12 + ee * .1); }
          else if (p.f < p.ft + p.hold) { p.x = p.tx + Math.sin(p.f * 9 + p.tx) * .5; p.y = p.ty + Math.cos(p.f * 7 + p.ty) * .5; }
          else { p.form = 0; p.g = 1; p.d = .98; p.vx = rnd(-30, 30); p.vy = rnd(10, 60); p.l = p.a = rnd(.7, 1.4); }
          var fa = p.form ? (e < 1 ? ee : (.65 + .35 * Math.sin(p.f * 12 + p.tx))) : 0; if (p.form) { ctx.globalAlpha = fa * .85; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 1.9, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; continue; }
        }
        p.l -= dt;
        if (p.l <= 0) { if (p.crk) { for (k = 0; k < 4; k++) { var aa = Math.random() * 6.283; spawn(p.x, p.y, Math.cos(aa) * 60, Math.sin(aa) * 60, p.crk, .5, { d: .96, r: 1 }); } } P.splice(i, 1); continue; }
        var f = Math.pow(p.d, dt * 60); p.vx *= f; p.vy = p.vy * f + 150 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        var al = Math.max(0, Math.min(1, p.l / (p.a * .6)));
        ctx.globalAlpha = al; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.6 + al * .6), 0, 6.283); ctx.fill();
        if (Math.random() < .035 && p.l < p.a * .7) { ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(p.x, p.y, 2, 2); }
      }
      ctx.globalAlpha = 1;
      /* the script: a first rocket, building salvos, the year drawn in the sky, a finale, then calm bursts until it is closed */
      var el2 = (t - born) / 1000;
      if (sched.length && el2 >= sched[0][0]) { var s = sched.shift(); s[1](); }
      if (!sched.length && running && R.length + P.length < 200 && Math.random() < dt * .9) rocket();
    }
    var sched = [];
    function script() {
      sched = [];
      function at(s, f) { sched.push([s, f]); }
      at(.1, function () { rocket(W * .5, H * .3, true); });
      at(.9, function () { rocket(W * .3); rocket(W * .7); });
      at(1.9, function () { rocket(); rocket(); rocket(); });
      at(3.3, function () { for (var i = 0; i < 5; i++) (function (j) { timers.push(setTimeout(function () { rocket(); }, j * 260)); })(i); });
      at(5.6, function () { rocket(W * .5, H * .34, true); });
      at(6.9, function () { formText(); });
      at(11.4, function () { for (var i = 0; i < 9; i++) (function (j) { timers.push(setTimeout(function () { rocket(W * (.12 + j * .095) + rnd(-20, 20), rnd(H * .12, H * .5), j % 3 === 0); }, j * 170)); })(i); });
      at(14, function () { for (var i = 0; i < 6; i++) (function (j) { timers.push(setTimeout(function () { rocket(); }, j * 300)); })(i); });
    }

    function buildStage() {
      stage = el('div', 'ny-stage'); stage.setAttribute('role', 'dialog'); stage.setAttribute('aria-modal', 'true'); stage.setAttribute('aria-label', 'Happy New Year ' + YEAR);
      canvas = el('canvas', 'ny-canvas'); canvas.setAttribute('aria-hidden', 'true');
      var msg = el('div', 'ny-msg');
      msg.appendChild(el('p', 'ny-k', 'From all of us at STRIVON'));
      msg.appendChild(el('h2', 'ny-h1', 'Happy New Year'));
      msg.appendChild(el('p', 'ny-yr', String(YEAR)));
      msg.appendChild(el('p', 'ny-line', 'Show up. Log the work. Keep moving forward.'));
      var row = el('div', 'ny-row');
      again = el('button', 'ny-btn', 'More fireworks'); again.type = 'button';
      closeBtn = el('button', 'ny-btn ny-btn-solid', 'Close'); closeBtn.type = 'button';
      row.appendChild(again); row.appendChild(closeBtn); msg.appendChild(row);
      stage.appendChild(canvas); stage.appendChild(msg); document.body.appendChild(stage);
      ctx = canvas.getContext('2d');
      closeBtn.addEventListener('click', hide);
      again.addEventListener('click', function () { if (reduce) return; for (var i = 0; i < 4; i++) rocket(); });
      canvas.addEventListener('pointerdown', function (e) { if (!reduce) rocket(e.clientX, e.clientY); });
      stage.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { hide(); return; }
        if (e.key === 'Tab') { var b = [again, closeBtn]; var i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
      });
      window.addEventListener('resize', function () { if (running) size(); });
    }
    function show() {
      if (running) return; running = true; lastFocus = document.activeElement;
      if (!stage) buildStage();
      store('seen', String(Date.now()));
      document.documentElement.classList.add('ny-lock');
      stage.classList.add('ny-open');
      if (reduce) { stage.classList.add('ny-still'); again.hidden = true; } else { again.hidden = false; size(); P = []; R = []; script(); last = performance.now(); born = last; flash = .4; raf = requestAnimationFrame(frame); }
      closeBtn.focus({ preventScroll: true });
      autoClose = setTimeout(hide, 60000);
    }
    function hide() {
      if (!running) return; running = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; clearTimeout(autoClose);
      stage.classList.remove('ny-open'); document.documentElement.classList.remove('ny-lock');
      if (ctx) ctx.clearRect(0, 0, W, H); P = []; R = []; sched = [];
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* element gone */ } }
    }

    /* ---------- start ---------- */
    if (!dismissed) { build(); tick(); }
    var tickId = setInterval(function () {
      if (bar) tick();
      if (!fake && !midnightDone && Date.now() >= TARGET) { midnightDone = true; if (!dismissed) { if (!bar) build(); tick(); show(); } }
    }, 1000);
    var midnightDone = now() >= TARGET;
    if (q === 'show') setTimeout(show, 400);
    /* one automatic show for visitors who arrive after midnight, on public pages only (never interrupting a workout in the app) */
    else if (!inApp && !q && now() >= TARGET && !store('seen') && !dismissed) setTimeout(show, 1200);
    window.addEventListener('pagehide', function () { clearInterval(tickId); });
  });
})();
