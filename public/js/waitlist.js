/* Early-access application form on the landing page. Sends the details to /api/waitlist; the server emails a confirm link. */
(function () {
  'use strict';
  var form = document.getElementById('apply-form');
  if (!form) return;
  var msg = document.getElementById('ap-msg'), btn = document.getElementById('ap-go');
  function say(t, bad) { msg.textContent = t; msg.className = 'access-msg' + (bad ? ' is-bad' : ''); }
  var m = /[?&]plan=(calisthenics|gym|weight_loss)\b/.exec(location.search);
  if (m) { var r = form.querySelector('input[name="plan"][value="' + m[1] + '"]'); if (r) r.checked = true; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var plan = form.querySelector('input[name="plan"]:checked'), name = document.getElementById('ap-name').value.trim(), email = document.getElementById('ap-email').value.trim();
    if (!plan) { say('Choose a plan first.', true); return; }
    if (!name) { say('Enter your name.', true); document.getElementById('ap-name').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Enter a valid email address.', true); document.getElementById('ap-email').focus(); return; }
    if (!document.getElementById('ap-consent').checked) { say('Please tick the box to agree to get emails about your early access.', true); return; }
    btn.disabled = true; say('Sending...');
    fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ action: 'apply', name: name, email: email, plan: plan.value, consent: true }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (x.ok && x.j.status === 'already') { say('This email is already confirmed on the early-access list. We will email you when STRIVON opens.'); btn.disabled = false; return; }
        if (x.ok) { form.querySelectorAll('input').forEach(function (i) { i.disabled = true; }); say('Check your email. We sent a link to ' + email + '. Press it to confirm your spot. Check your spam folder too. Your spot is not saved until you confirm.'); return; }
        say(x.j.error || 'Something went wrong. Please try again.', true); btn.disabled = false;
      })
      .catch(function () { say('Could not connect. Check your internet and try again.', true); btn.disabled = false; });
  });
})();
