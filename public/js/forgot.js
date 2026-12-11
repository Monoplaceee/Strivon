(function () {
  'use strict'; var $ = UI.$;
  $('f').addEventListener('submit', async function (e) {
    e.preventDefault(); UI.say($('msg'), ''); UI.say($('ok'), '');
    var email = $('email').value.trim();
    if (!email) { UI.say($('msg'), 'Enter your email.'); UI.flag($('email'), true); return; }
    var wait = UI.left('recover');
    if (wait) { UI.say($('msg'), 'Please wait ' + wait + ' seconds before asking for another email.'); return; }
    UI.hold('recover', 60);
    try { await sb.recover(email); } catch (err) { if (err.status === 429) { UI.hold('recover', err.retryAfter || 60); UI.say($('msg'), (err.retryAfter || 60) >= 3600 ? 'Too many emails were requested. Please try again in about an hour.' : 'Please wait a minute before asking again.'); return; } }
    // Same message whether or not the account exists, so nobody can test which emails are registered.
    UI.say($('ok'), 'If that email has an account, a reset link is on its way.');
  });
})();
