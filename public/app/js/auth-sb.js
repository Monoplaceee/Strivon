/* Sign-in for the app comes from Supabase Auth (the pages /login.html, /signup.html, /forgot.html and /account.html).
   This file keeps the small F.auth interface the rest of the app was written against, so every screen keeps working.
   Passwords are never handled here except for "Change password", which goes straight to Supabase over HTTPS. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h, sb = window.sb;
  var LOGIN = '/login.html?next=' + encodeURIComponent('/app/');

  function sess() { try { return sb.session(); } catch (e) { return null; } }
  function me() {
    var s = sess(); if (!s || !s.user) return null;
    var m = s.user.user_metadata || {};
    return { key: 'main', email: (s.user.email || '').toLowerCase(), name: m.display_name || '', createdAt: Date.parse(s.user.created_at || '') || Date.now(), termsV: F.TERMS_VERSION, termsAt: Date.parse(s.user.created_at || '') || Date.now(), hash: 'supabase', salt: 'supabase' };
  }
  /* The store's login list is simply "you": one profile per Supabase account. */
  F.authVirtual = function () { var a = me(); return a ? [a] : []; };

  F.auth = {
    hasAccount: function () { return !!me(); },
    current: function () { return me(); },
    email: function () { var a = me(); return a ? a.email : ''; },
    isSignedIn: function () { return !!me(); },
    validEmail: function (e) { return /^[^\s@]+@[^\s@]{1,}\.[^\s@]{2,}$/.test(e); },
    markSignedIn: function () { /* the Supabase session is the login */ },
    accounts: function () { return F.authVirtual(); },
    signUp: async function () { window.location.assign('/signup.html'); },
    logIn: async function () { window.location.assign(LOGIN); return false; },
    resetPassword: async function (email, password) {
      var s = await sb.ensure(); if (!s) { window.location.assign(LOGIN); return; }
      await sb.updatePassword(s.access_token, password);
    },
    logOut: function () {
      if (F.admin && F.admin.banned() && F.admin.banned().scope === 'login') F.admin.clearBan();
      var fin = async function () { try { if (F.push && F.push.disable) await Promise.race([F.push.disable(), new Promise(function (ok) { setTimeout(ok, 4000); })]); } catch (e) { /* the phone reports it gone */ } try { await sb.signOut(); } catch (e) { /* token already gone */ } try { F.store.close(); } catch (e) { /* closed */ } window.location.assign('/login.html'); };
      F.store.flushAll().then(fin, fin);
    },
    /* Removes this person's app data. The login itself is deleted on the Account page (it asks for the password again). */
    deleteAccount: async function () {
      var a = me(); if (!a) return;
      await F.store.removeDocs(a.key);
      if (F.admin) await F.admin.forget(a.key);
      F.store.close();
      window.location.assign('/account.html?delete=1');
    }
  };

  function leave() { window.location.replace(LOGIN); return h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Taking you to sign in...')); }
  F.views.welcome = leave; F.views.login = leave; F.views.signup = leave;

  /* "Change password" box used in Settings. */
  F.pwField = function (id, label, autocomplete, hint) {
    var inp = h('input', { id: id, type: 'password', autocomplete: autocomplete, placeholder: '••••••••' });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': 'Show password', onclick: function () {
      var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; eye.textContent = show ? 'Hide' : 'Show'; eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    } }, 'Show');
    return { input: inp, node: h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), h('span', { class: 'pw' }, inp, eye), hint ? h('span', { class: 'hint muted small' }, hint) : null) };
  };
  F.resetPasswordBox = function () {
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var p1 = F.pwField('rs-pw', 'New password', 'new-password', 'At least 12 characters with upper and lower case, a number and a symbol.');
    var p2 = F.pwField('rs-pw2', 'Confirm new password', 'new-password');
    return h('form', { class: 'stack', novalidate: true, onsubmit: async function (ev) {
      ev.preventDefault();
      var R = window.PasswordRules, r = R ? R.check(p1.input.value, F.auth.email()) : { ok: p1.input.value.length >= 12, bad: '' };
      if (!r.ok) { err.textContent = r.bad || 'Use at least 12 characters with upper and lower case letters, a number and a symbol.'; err.hidden = false; return; }
      if (p1.input.value !== p2.input.value) { err.textContent = 'The two passwords do not match.'; err.hidden = false; return; }
      try { await F.auth.resetPassword(F.auth.email(), p1.input.value); F.toast('Password changed.'); Array.prototype.forEach.call(document.querySelectorAll('.sheet-back'), function (n) { n.parentNode.removeChild(n); }); }
      catch (e) { err.textContent = 'Could not change it: ' + ((e && e.message) || 'unknown error'); err.hidden = false; }
    } },
      h('p', { class: 'muted small' }, 'Account: ' + F.auth.email()),
      p1.node, p2.node, err, h('button', { class: 'btn primary', type: 'submit' }, 'Set new password'));
  };
})();
