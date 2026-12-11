/* Early-access form on the landing page. The code is checked on the server (/api/early-access, answered by the edge middleware), never in the browser.
   A correct code sets an HttpOnly cookie, then the app opens. */
(function () {
  'use strict';
  var form = document.getElementById('early-access');
  if (!form) return;
  var input = document.getElementById('ea-code'), msg = document.getElementById('ea-msg'), btn = form.querySelector('button');
  function say(text, bad) { msg.textContent = text; msg.className = 'lp-access-msg' + (bad ? ' is-bad' : ''); }
  if (/[?&]access=1\b/.test(location.search)) { say('STRIVON is in early access. Enter your code to open the app.'); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var code = (input.value || '').trim();
    if (!code) { say('Enter your access code.', true); input.focus(); return; }
    btn.disabled = true; say('Checking...');
    fetch('/api/early-access', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ code: code }) })
      .then(function (r) {
        if (r.ok) { say('Access granted. Opening STRIVON...'); location.href = '/app/'; return; }
        input.value = ''; input.focus();
        say(r.status === 429 ? 'Too many tries. Wait a few minutes and try again.' : 'That code is not valid.', true);
        btn.disabled = false;
      })
      .catch(function () { say('Could not connect. Check your internet and try again.', true); btn.disabled = false; });
  });
})();
