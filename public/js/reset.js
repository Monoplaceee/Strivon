(function () {
  'use strict'; var $ = UI.$;
  // Supabase puts the recovery token in the URL #fragment. Read it, then remove it from the address bar and history.
  var h = new URLSearchParams(location.hash.replace(/^#/, '')), token = h.get('access_token');
  history.replaceState(null, '', location.pathname);
  PasswordRules.attach($('pw'), $('pw-h'), $('meter'), $('pw-label'), null);
  if (!token) UI.say($('msg'), 'This reset link is missing or has expired. Request a new one.');
  $('f').addEventListener('submit', async function (e) {
    e.preventDefault(); UI.say($('msg'), '');
    if (!token) return;
    if (!PasswordRules.check($('pw').value, '').ok) { UI.say($('msg'), 'Your password does not meet all the requirements yet.'); UI.flag($('pw'), true); return; }
    try { await sb.updatePassword(token, $('pw').value); token = null; $('pw').value = ''; UI.say($('ok'), 'Password changed. You can now sign in.'); setTimeout(function () { location.assign('/login.html'); }, 1500); }
    catch (err) { UI.say($('msg'), /same|different/i.test(err.message) ? 'Choose a password you have not used before.' : 'That link has expired. Request a new one.'); }
  });
})();
