(function () {
  'use strict'; var $ = UI.$;
  var attempts = 0;
  /* Already signed in on this device (the page cookie only lasts an hour, the saved login lasts much longer): renew it and go straight on. */
  (async function () {
    var saved = null; try { saved = sb.session(); } catch (e) { saved = null; }
    try { var t = +sessionStorage.getItem('fa_resume') || 0; if (Date.now() - t < 15000) return; sessionStorage.setItem('fa_resume', String(Date.now())); } catch (e) { /* no storage */ }   // never loop
    if (saved) { $('f').hidden = true; $('resume').hidden = false; }
    var s = null; try { s = await Promise.race([sb.resume(), new Promise(function (r) { setTimeout(function () { r(null); }, 12000); })]); } catch (e) { s = null; }   // never stay on "signing you back in"   // also asks the server, in case Safari cleared this page's storage
    if (s) { $('f').hidden = true; $('resume').hidden = false; location.assign(UI.next()); return; }
    $('resume').hidden = true; $('f').hidden = false;
  })();
  $('f').addEventListener('submit', async function (e) {
    e.preventDefault(); UI.say($('msg'), '');
    var email = $('email').value.trim(), pw = $('pw').value;
    if (!email || !pw) { UI.say($('msg'), 'Enter your email and password.'); UI.flag(email ? $('pw') : $('email'), true); return; }
    var wait = UI.left('login');
    if (wait) { UI.say($('msg'), 'Too many wrong attempts. Try again in ' + wait + ' seconds.'); return; }
    UI.busy($('go'), true, 'Signing in...');
    try { await sb.signIn(email, pw, $('keep').checked); UI.clear('login'); location.assign(UI.next()); }
    catch (err) {
      attempts++; if (err.status !== 429 && UI.fail('login', 5, 60 * Math.min(10, attempts - 4))) { UI.say($('msg'), 'Too many wrong attempts. Please wait a minute before trying again.'); $('pw').value = ''; return; }
      // One generic message: never reveal whether the email exists.
      UI.say($('msg'), err.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : /banned/i.test(err.message) ? 'Your 7-day early access has ended. Choose a plan to keep your account: contact@strivon.site' : /confirm/i.test(err.message) ? 'Please confirm your email first. Check your inbox.' : 'That email and password do not match.');
      $('pw').value = '';
    } finally { UI.busy($('go'), false); }
  });
})();
