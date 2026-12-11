/* Sound and feel. One shared audio context, every cue synthesised in code (no files to download).
   F.sfx('name') plays a cue. Sounds can be switched off in Profile > Look and feel, and haptics separately. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var ctx = null, master = null, last = {};

  function sett() { try { return F.store.get().settings || {}; } catch (e) { return {}; } }
  function soundOn() { return sett().sound !== false; }
  function hapticsOn() { return sett().haptics !== false; }
  function getCtx() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; var comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination); } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* needs a tap first */ } }
    return ctx;
  }
  /* Phones only allow sound after a tap, so warm the context up on the first one. */
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { if (soundOn()) getCtx(); }, { once: true, passive: true, capture: true }); });

  /* one note: type, start frequency, optional glide, start (s from now), length, peak volume */
  function note(c, type, f, f2, at, len, vol, attack) {
    var t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.012)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.03);
  }
  function noise(c, at, len, vol, hp) {
    var t = c.currentTime + at, n = Math.floor(c.sampleRate * len), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), i;
    for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'highpass'; f.frequency.value = hp || 2000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  var N = { c5: 523.25, d5: 587.33, e5: 659.25, g5: 783.99, a5: 880, c6: 1046.5, e6: 1318.5, g6: 1568, g4: 392, c4: 261.63, e4: 329.63, a4: 440 };

  var CUES = {
    tap: function (c) { note(c, 'triangle', 520, 380, 0, 0.06, 0.05, 0.004); },
    nav: function (c) { note(c, 'sine', 440, 560, 0, 0.07, 0.05, 0.005); },
    open: function (c) { noise(c, 0, 0.14, 0.03, 3500); note(c, 'sine', 330, 520, 0, 0.14, 0.04); },
    close: function (c) { note(c, 'sine', 520, 330, 0, 0.1, 0.035); },
    set: function (c) { note(c, 'triangle', 660, 0, 0, 0.1, 0.16); note(c, 'sine', 990, 0, 0.05, 0.12, 0.09); },
    check: function (c) { note(c, 'sine', 700, 0, 0, 0.08, 0.12); note(c, 'sine', 1050, 0, 0.06, 0.12, 0.1); },
    uncheck: function (c) { note(c, 'sine', 520, 380, 0, 0.09, 0.07); },
    water: function (c) { note(c, 'sine', 420, 900, 0, 0.12, 0.13); note(c, 'sine', 600, 1300, 0.09, 0.1, 0.09); noise(c, 0, 0.07, 0.02, 4500); },
    count: function (c) { note(c, 'square', 880, 0, 0, 0.07, 0.05, 0.004); },
    go: function (c) { [N.c5, N.e5, N.g5, N.c6].forEach(function (f, i) { note(c, 'triangle', f, 0, i * 0.09, 0.2, 0.15); }); },
    beep: function (c) { note(c, 'sine', 784, 0, 0, 0.18, 0.22, 0.02); note(c, 'sine', 1040, 0, 0.22, 0.18, 0.22, 0.02); },
    success: function (c) { [N.g5, N.c6, N.e6].forEach(function (f, i) { note(c, 'triangle', f, 0, i * 0.08, 0.22, 0.16); }); note(c, 'sine', N.c5, 0, 0, 0.4, 0.08); },
    finish: function (c) {
      [[N.c5, 0], [N.e5, 0.1], [N.g5, 0.2], [N.c6, 0.32], [N.e6, 0.46], [N.g6, 0.62]].forEach(function (a) { note(c, 'triangle', a[0], 0, a[1], 0.3, 0.17); });
      [N.c5, N.e5, N.g5, N.c6].forEach(function (f) { note(c, 'sine', f, 0, 0.8, 1.1, 0.07, 0.05); }); noise(c, 0.62, 0.5, 0.05, 5000);
    },
    level: function (c) { [N.c5, N.g5, N.c6, N.e6, N.g6].forEach(function (f, i) { note(c, 'triangle', f, 0, i * 0.07, 0.26, 0.15); }); [N.e6, N.g6].forEach(function (f) { note(c, 'sine', f, 0, 0.4, 0.8, 0.08, 0.04); }); },
    pr: function (c) { note(c, 'sawtooth', 330, 660, 0, 0.18, 0.06); [N.e5, N.a5, N.e6].forEach(function (f, i) { note(c, 'triangle', f, 0, 0.12 + i * 0.09, 0.24, 0.15); }); },
    error: function (c) { note(c, 'square', 220, 160, 0, 0.16, 0.06, 0.006); note(c, 'square', 190, 130, 0.1, 0.18, 0.06, 0.006); },
    toast: function (c) { note(c, 'sine', 620, 0, 0, 0.09, 0.07); note(c, 'sine', 830, 0, 0.07, 0.1, 0.06); },
    swap: function (c) { note(c, 'sine', 500, 800, 0, 0.1, 0.08); note(c, 'sine', 800, 500, 0.1, 0.1, 0.06); },
    start: function (c) { [N.g4, N.c5, N.e5].forEach(function (f, i) { note(c, 'triangle', f, 0, i * 0.07, 0.18, 0.13); }); }
  };
  var GAP = { tap: 40, nav: 60, count: 200, toast: 400, open: 150, close: 150 };
  var BUZZ = { tap: 6, set: 18, check: 12, count: 10, go: [60, 40, 60], beep: [80, 50, 80], success: [30, 30, 50], finish: [80, 60, 80, 60, 160], level: [40, 40, 40, 40, 120], pr: [40, 40, 90], error: [70, 40, 70], water: 14, start: 25 };

  F.sfx = function (name) {
    var now = Date.now(); if (last[name] && now - last[name] < (GAP[name] || 60)) return; last[name] = now;
    try {
      if (hapticsOn() && BUZZ[name] && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(BUZZ[name]);
    } catch (e) { /* optional */ }
    if (!soundOn() || !CUES[name]) return;
    try { var c = getCtx(); if (c && c.state !== 'closed') CUES[name](c); } catch (e) { /* sound is optional */ }
  };
  F.beep = function () { F.sfx('beep'); };
  F.tick = function () { F.sfx('set'); };

  /* ---------- automatic cues for taps across the app ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button, .btn, a.btn, .choice, .chip, .qa, .dp-sw, .dp-check, .nav-item, .icon-btn, .setdone, .cup') : null;
    if (!t || t.disabled) return;
    if (t.classList.contains('setdone')) return;               /* the session screen plays its own set sound */
    if (t.classList.contains('dp-check')) { F.sfx(t.getAttribute('aria-pressed') === 'true' ? 'uncheck' : 'check'); return; }
    if (t.classList.contains('nav-item')) { F.sfx('nav'); return; }
    if (t.classList.contains('dp-sw')) { F.sfx(t.getAttribute('aria-checked') === 'true' ? 'uncheck' : 'check'); return; }
    if (t.getAttribute && /glass/i.test(t.getAttribute('aria-label') || '') && !/Remove/i.test(t.getAttribute('aria-label') || '')) { F.sfx('water'); return; }
    F.sfx('tap');
  }, true);

  /* sheets, toasts and errors */
  function wrap() {
    if (F.toast && !F.toast._sfx) { var old = F.toast; F.toast = function (m, k) { if (k === 'error') F.sfx('error'); old.apply(this, arguments); }; F.toast._sfx = true; }
    if (F.sheet && !F.sheet._sfx) {
      var os = F.sheet; F.sheet = function () { F.sfx('open'); var close = os.apply(this, arguments); return typeof close === 'function' ? function () { F.sfx('close'); return close.apply(this, arguments); } : close; }; F.sheet._sfx = true;
    }
  }
  wrap();
  F.sfxWrapLate = wrap;

  /* ---------- a bigger confetti, drawn on a canvas so it can be lively without lag ---------- */
  var reduce = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  F.confetti = function (host, opts) {
    if (reduce()) return; opts = opts || {};
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
    var g = cv.getContext('2d'); if (!g) { cv.remove(); return; } g.scale(dpr, dpr);
    var colors = ['#E43B4F', '#FF596B', '#F5F5F7', '#4cd68f', '#f5b942', '#6aa8ff', '#c58bff'], n = opts.big ? 160 : 110, P = [], i;
    for (i = 0; i < n; i++) {
      var left = i % 2 === 0, a = (left ? -1 : 1) * (0.5 + Math.random() * 0.7), sp = 9 + Math.random() * 11;
      P.push({ x: left ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.2), vx: -Math.sin(a) * sp * (left ? -1 : 1) * 0 + (left ? 1 : -1) * (3 + Math.random() * 7), vy: -sp * (0.9 + Math.random() * 0.7), w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length], circle: Math.random() < 0.25, tilt: Math.random() * 6 });
    }
    var t0 = null, life = 2400;
    function frame(t) {
      if (t0 === null) t0 = t; var k = t - t0; g.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.vy += 0.34; p.vx *= 0.992; p.vy *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.tilt += 0.18;
        g.save(); g.globalAlpha = Math.max(0, Math.min(1, (life - k) / 600)); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
        if (p.circle) { g.beginPath(); g.arc(0, 0, p.w / 2, 0, 6.3); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.tilt)), p.w, p.h * Math.abs(Math.cos(p.tilt)) + 1);
        g.restore();
      });
      if (k < life && cv.isConnected) requestAnimationFrame(frame); else cv.remove();
    }
    requestAnimationFrame(frame);
  };

  /* pulse an element (used for rings, tiles and the water bottle) */
  F.pulse = function (el, cls) { if (!el || reduce()) return; cls = cls || 'fx-pop'; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, 800); };

  /* nav icon bounces when its tab opens */
  var prevTab = null;
  function navBounce() {
    var on = document.querySelector('.nav-item.on'); if (!on) return; var t = on.getAttribute('data-tab');
    if (t !== prevTab) { prevTab = t; F.pulse(on.querySelector('svg'), 'fx-bounce'); }
  }
  function watchNav() { var nav = document.getElementById('nav'); if (!nav) { setTimeout(watchNav, 300); return; } new MutationObserver(navBounce).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchNav); else watchNav();
})();
