/* STRIVON public website behaviour: mobile menu, sticky header, scroll reveal, scroll-spy and the product showcase.
   Loaded in <head> so the "js" class is set before first paint. Everything is visible without JavaScript. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

    /* header: solid background after scrolling, mobile menu */
    var top = $('#top'), burger = $('.burger'), nav = $('#nav');
    function stick() { if (top) top.classList.toggle('stuck', window.scrollY > 12); }
    stick(); window.addEventListener('scroll', stick, { passive: true });
    function closeMenu() { if (!burger) return; burger.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); top.classList.remove('open'); }
    if (burger && nav) {
      burger.addEventListener('click', function () {
        var open = burger.getAttribute('aria-expanded') !== 'true';
        burger.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); top.classList.toggle('open', open);
      });
      $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
      window.addEventListener('resize', function () { if (window.innerWidth > 760) closeMenu(); });
    }

    /* scroll reveal and scroll-spy */
    var rv = $$('.rv, .step, .c-prog');
    if (!('IntersectionObserver' in window) || reduce) { rv.forEach(function (n) { n.classList.add('in'); }); }
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
      rv.forEach(function (n) { io.observe(n); });
    }
    var links = $$('.nav a[href^="#"]'), secs = links.map(function (a) { return $(a.getAttribute('href')); });
    if ('IntersectionObserver' in window) {
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a, i) { if (secs[i] === e.target) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach(function (s) { if (s) spy.observe(s); });
    }

    /* product showcase: tabs, crossfading screens, gentle auto-advance until the visitor takes over */
    var tabs = $$('.tab'), shots = $$('.show-ph img'), section = $('.show'), timer = null, touched = false, visible = false, cur = 0;
    function show(i, auto) {
      cur = i;
      tabs.forEach(function (t, k) { var on = k === i; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; t.classList.remove('auto'); if (on && auto) { void t.offsetWidth; t.classList.add('auto'); } });
      shots.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    }
    function schedule() { clearTimeout(timer); if (touched || reduce || !visible) return; tabs[cur].classList.add('auto'); timer = setTimeout(function () { show((cur + 1) % tabs.length, true); schedule(); }, 6000); }
    tabs.forEach(function (t, i) {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', function () { touched = true; clearTimeout(timer); show(i, false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 0;
        if (!n) return; e.preventDefault(); touched = true; clearTimeout(timer); var j = (i + n + tabs.length) % tabs.length; show(j, false); tabs[j].focus();
      });
    });
    if (section && 'IntersectionObserver' in window && tabs.length) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) schedule(); else clearTimeout(timer); }, { threshold: 0.35 }).observe(section);
    }
  });
})();
