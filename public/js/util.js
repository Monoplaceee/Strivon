/* Shared form helpers. Never logs form values. */
(function () {
  'use strict';
  window.UI = {
    $: function (id) { return document.getElementById(id); },
    say: function (el, text) { el.textContent = text || ''; },
    busy: function (btn, on, label) { btn.disabled = !!on; if (label) btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = on ? (label || 'Please wait...') : (btn.dataset.label || btn.textContent); },
    flag: function (input, bad) { if (bad) { input.setAttribute('aria-invalid', 'true'); input.focus(); } else input.removeAttribute('aria-invalid'); },
    /* Client-side cooldowns (a courtesy that saves email and server quota; the real limits are enforced on the server). */
    left: function (name) { var t = 0; try { t = +localStorage.getItem('fa_cd_' + name) || 0; } catch (e) { t = (UI._m || {})[name] || 0; } return Math.max(0, Math.ceil((t - Date.now()) / 1000)); },
    hold: function (name, sec) { var t = Date.now() + sec * 1000; try { localStorage.setItem('fa_cd_' + name, String(t)); } catch (e) { (UI._m = UI._m || {})[name] = t; } },
    fail: function (name, max, lockSec) { var k = 'fa_n_' + name, n = 0; try { n = (+localStorage.getItem(k) || 0) + 1; localStorage.setItem(k, n >= max ? '0' : String(n)); } catch (e) { n = ((UI._n = UI._n || {})[name] || 0) + 1; UI._n[name] = n >= max ? 0 : n; } if (n >= max) { UI.hold(name, lockSec); return true; } return false; },
    clear: function (name) { try { localStorage.removeItem('fa_n_' + name); localStorage.removeItem('fa_cd_' + name); } catch (e) { /* ignore */ } },
    next: function () { var n = new URLSearchParams(location.search).get('next'); return n && /^\/[A-Za-z0-9_\-\/.]*$/.test(n) && n.indexOf('//') !== 0 ? n : '/app/'; }
  };
})();
