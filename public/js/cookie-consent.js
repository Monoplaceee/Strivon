/* Cookie consent. Rules this follows:
   - Nothing except strictly-necessary storage before the person chooses.
   - "Reject all" is exactly as easy and as visible as "Accept all". No pre-ticked boxes. No nagging (asked again after 6 months).
   - The choice is remembered, can be changed any time (footer button "Cookie settings"), and gates every optional script.
   Use:  if (window.Consent.has('analytics')) { start your analytics here }
   and listen with  window.addEventListener('consent-change', fn)  */
(function () {
  'use strict';
  var KEY = 'fa_consent', VERSION = 1, MAX_AGE = 1000 * 60 * 60 * 24 * 183;
  function read() { try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.v === VERSION && Date.now() - c.t < MAX_AGE) return c; } catch (e) { /* ignore */ } return null; }
  function write(a) { var c = { v: VERSION, t: Date.now(), analytics: !!a }; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* private mode: choice lasts this page only */ } window.dispatchEvent(new CustomEvent('consent-change', { detail: c })); return c; }
  window.Consent = { has: function (k) { var c = read(); return !!(c && c[k]); }, answered: function () { return !!read(); } };

  function el(tag, attrs, kids) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  var banner, dialog, lastFocus;

  function pad() { var h = banner && !banner.hidden ? banner.offsetHeight + 24 : 0; document.body.style.paddingBottom = h + 'px'; document.documentElement.style.scrollPaddingBottom = h + 'px'; }
  function close() { if (banner) banner.hidden = true; pad(); if (dialog && dialog.open) dialog.close(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function choose(a) { write(a); close(); }

  function buildBanner() {
    banner = el('section', { class: 'cc', 'aria-labelledby': 'cc-title', role: 'region' });
    banner.appendChild(el('h2', { id: 'cc-title', text: 'Your privacy choices' }));
    banner.appendChild(el('p', { text: 'We use only the storage the app needs to work (like keeping you signed in). With your permission we would also use anonymous analytics to improve the app. You can say no and still use everything.' }));
    banner.appendChild(el('p', {}, [el('a', { href: '/legal/cookie-policy.html', text: 'Cookie Policy' }), document.createTextNode(' · '), el('a', { href: '/legal/privacy-policy.html', text: 'Privacy Policy' })]));
    var row = el('div', { class: 'row' });
    var rej = el('button', { type: 'button', class: 'btn', text: 'Reject all' }), cus = el('button', { type: 'button', class: 'btn', text: 'Choose' }), acc = el('button', { type: 'button', class: 'btn', text: 'Accept all' });
    rej.addEventListener('click', function () { choose(false); }); acc.addEventListener('click', function () { choose(true); }); cus.addEventListener('click', openDialog);
    [rej, cus, acc].forEach(function (b) { row.appendChild(b); }); banner.appendChild(row);
    document.body.appendChild(banner); pad(); window.addEventListener('resize', pad);
  }

  function openDialog() {
    if (!dialog) {
      dialog = el('dialog', { class: 'cc-dialog', 'aria-labelledby': 'ccd-title' });
      dialog.appendChild(el('h2', { id: 'ccd-title', text: 'Cookie settings' }));
      var f = el('form', { method: 'dialog', class: 'stack' });
      var n = el('label', { class: 'check' }, [el('input', { type: 'checkbox', checked: 'checked', disabled: 'disabled' }), el('span', { text: 'Strictly necessary. Keeps you signed in and remembers this choice. Always on.' })]);
      var a = el('label', { class: 'check' }, [el('input', { type: 'checkbox', id: 'cc-analytics' }), el('span', { text: 'Analytics. Anonymous usage statistics that help us fix and improve the app. Off unless you turn it on.' })]);
      var row = el('div', { class: 'row' });
      var save = el('button', { type: 'submit', class: 'btn', text: 'Save choices' }), cancel = el('button', { type: 'button', class: 'btn', text: 'Cancel' });
      save.addEventListener('click', function (e) { e.preventDefault(); choose(dialog.querySelector('#cc-analytics').checked); });
      cancel.addEventListener('click', function () { dialog.close(); });
      row.appendChild(save); row.appendChild(cancel); [n, a, row].forEach(function (x) { f.appendChild(x); }); dialog.appendChild(f); document.body.appendChild(dialog);
      dialog.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    }
    dialog.querySelector('#cc-analytics').checked = window.Consent.has('analytics');
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }

  function init() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookie-settings]');
      if (t) { e.preventDefault(); lastFocus = t; openDialog(); }
    });
    if (!read()) { buildBanner(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
