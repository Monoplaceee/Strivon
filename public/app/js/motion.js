/* Small bits of motion: a spark burst where you tap, used when a set is completed.
   Skipped when the person asks their device for reduced motion. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  F.burstAt = function (x, y) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var host = document.createElement('div');
    host.className = 'spark-burst'; host.style.left = x + 'px'; host.style.top = y + 'px'; host.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 10; i++) {
      var a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4, d = 26 + Math.random() * 26, el = document.createElement('i');
      el.style.setProperty('--dx', Math.round(Math.cos(a) * d) + 'px'); el.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px');
      host.appendChild(el);
    }
    document.body.appendChild(host);
    setTimeout(function () { if (host.parentNode) host.parentNode.removeChild(host); }, 700);
  };

  /* numbers count up when a screen shows them (any element with data-count) */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el) {
    if (el._counted) return; el._counted = true;
    var to = parseInt(el.getAttribute('data-count'), 10); if (!isFinite(to) || to < 2 || reduce) return;
    var t0 = null, dur = Math.min(900, 350 + to * 12);
    function step(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = String(Math.round(to * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = String(to); }
    el.textContent = '0'; requestAnimationFrame(step);
  }
  F.countUps = function (root) { Array.prototype.forEach.call((root || document).querySelectorAll('[data-count]'), countUp); };
  function watch() {
    var v = document.getElementById('view'); if (!v) { setTimeout(watch, 300); return; }
    new MutationObserver(function () { F.countUps(v); }).observe(v, { childList: true, subtree: true });
    F.countUps(v);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
