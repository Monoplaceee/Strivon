(function () {
  'use strict'; var $ = UI.$, C = window.APP_CONFIG;
  PasswordRules.attach($('pw'), $('pw-h'), $('meter'), $('pw-label'), $('email'));
  function ageOk(v) { var d = new Date(v + 'T00:00:00'); if (isNaN(d)) return false; var t = new Date(), a = t.getFullYear() - d.getFullYear(); var m = t.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--; return a >= C.minAge && a < 120 && d <= t; }
  $('f').addEventListener('submit', async function (e) {
    e.preventDefault(); UI.say($('msg'), '');
    var email = $('email').value.trim(), pw = $('pw').value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { UI.say($('msg'), 'Enter a valid email address.'); UI.flag($('email'), true); return; }
    if (!$('dob').value) { UI.say($('msg'), 'Enter your date of birth.'); UI.flag($('dob'), true); return; }
    if (!ageOk($('dob').value)) { UI.say($('msg'), 'You must be at least ' + C.minAge + ' years old to create an account.'); UI.flag($('dob'), true); return; }
    if (!PasswordRules.check(pw, email).ok) { UI.say($('msg'), 'Your password does not meet all the requirements yet.'); UI.flag($('pw'), true); return; }
    if (pw !== $('pw2').value) { UI.say($('msg'), 'The two passwords do not match.'); UI.flag($('pw2'), true); return; }
    if (!$('terms').checked) { UI.say($('msg'), 'You must accept the Terms of Service, Privacy Policy, Cookie Policy and Refund Policy to create an account.'); UI.flag($('terms'), true); return; }
    if (!$('health').checked) { UI.say($('msg'), 'You must confirm the health and fitness disclaimer to create an account.'); UI.flag($('health'), true); return; }
    if (!$('hdata').checked) { UI.say($('msg'), 'You must give your explicit consent to process the health and fitness data you enter, or the app cannot work.'); UI.flag($('hdata'), true); return; }
    var wait = UI.left('signup');
    if (wait) { UI.say($('msg'), 'Please wait ' + wait + ' seconds before trying again.'); return; }
    UI.hold('signup', 60);
    UI.busy($('go'), true, 'Creating account (can take up to a minute)...');
    try {
      await sb.signUp(email, pw, { birth_date: $('dob').value, terms_accepted: 'true', policies_accepted: 'true', health_ack: 'true', health_consent: 'true', marketing_opt_in: $('mk').checked ? 'true' : 'false', display_name: $('name').value.trim().slice(0, 20), legal_version: C.legalVersion });
      $('f').innerHTML = '<h2>Check your email</h2><p>We sent a confirmation link to <strong></strong>. Press the button in that email to confirm you accept our Terms, Privacy, Cookie and Refund policies and to open STRIVON.</p>';
      $('f').querySelector('strong').textContent = email;
    } catch (err) {
      if (err.status === 409) { UI.hold('signup', 0); UI.say($('msg'), 'This email already has a STRIVON account. '); var m = $('msg'), a = document.createElement('a'); a.href = '/login.html'; a.textContent = 'Sign in'; var b = document.createElement('a'); b.href = '/forgot.html'; b.textContent = 'Forgot your password?'; m.appendChild(a); m.appendChild(document.createTextNode(' or ')); m.appendChild(b); return; }
      UI.say($('msg'), err.status >= 500 ? (UI.hold('signup', 120), (err.message && /slow/i.test(err.message) ? err.message : 'Something went wrong on our side. Your account may already exist: check your inbox and spam, wait two minutes, then try again or sign in.')) : err.status === 429 ? (UI.hold('signup', err.retryAfter || 3600), err.message) : /email.*(invalid|valid)|invalid.*email/i.test(err.message || '') ? 'That email address was not accepted. Please use a real, working email address.' : /already|registered/i.test(err.message || '') ? 'This email already has an account. Try signing in.' : /age|old|birth|terms|Privacy/i.test(err.message) ? err.message : /password/i.test(err.message) ? err.message : 'We could not create the account. If you already have one, try signing in.');
    } finally { UI.busy($('go'), false); }
  });
})();
