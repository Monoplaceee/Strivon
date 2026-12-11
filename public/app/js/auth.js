/* App login layered on the Claude account. The Claude account proves who you are; this adds an
   email + password lock so the app asks for them each session (and after Log out).
   Only a salted PBKDF2 hash is stored, in the person's private database area. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var ITER = 150000;
  var SKEY = 'forge-ai.session.';

  function b64(buf) { var s = ''; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function unb64(str) { var s = atob(str), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  async function derive(password, salt, iter) {
    if (!window.crypto || !crypto.subtle) throw new Error('This browser cannot hash passwords securely. Open the app over https in a current browser.');
    var key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, key, 256));
  }
  var mem = { session: null, local: null };   // used when the browser blocks storage
  function slot(store) { return store === window.sessionStorage ? 'session' : 'local'; }
  function sget(store) { var v = null; try { v = store.getItem(SKEY + F.account.id); } catch (e) { v = null; } return v || mem[slot(store)]; }
  function sset(store, v) { mem[slot(store)] = v || null; try { if (v) store.setItem(SKEY + F.account.id, v); else store.removeItem(SKEY + F.account.id); } catch (e) { /* kept in memory */ } }

  function find(email) { var e = (email || '').trim().toLowerCase(); return F.store.accounts().filter(function (a) { return a.email === e; })[0] || null; }
  function newKey() { return 'k' + Math.random().toString(36).slice(2, 8).padEnd(6, '0'); }
  function lastEmail(v) { try { var k = 'forge-ai.lastemail.' + F.account.id; if (v) localStorage.setItem(k, v); else return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  F.auth = {
    hasAccount: function () { return F.store.accounts().length > 0; },
    current: function () { var k = sget(sessionStorage) || sget(localStorage) || (F.store.sessionKey && F.store.sessionKey()); return F.store.accounts().filter(function (a) { return a.key === k; })[0] || null; },
    email: function () { var a = F.auth.current(); return a ? a.email : lastEmail(); },
    isSignedIn: function () { return !!F.auth.current(); },
    validEmail: function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); },
    markSignedIn: function (key, remember) { sset(sessionStorage, key); sset(localStorage, remember ? key : null); if (remember) F.store.setSession(key); else F.store.clearSession(); },
    /* Creates a NEW account with its own empty profile and opens it. opts.claimLegacy adopts older saved data instead. */
    signUp: async function (email, password, remember, opts) {
      opts = opts || {};
      email = email.trim().toLowerCase();
      var bad = F.check.email(email) || F.check.password(password, email) || (opts.name ? F.check.name(opts.name) : '');
      if (bad) throw new Error(bad);
      if (F.admin) { await F.admin.checkBan(); if (F.admin.banned()) throw new Error('This account is suspended.'); }
      if (F.admin && await F.admin.emailBanned(email)) throw new Error('This email address has been banned.');
      var dup = find(email);
      if (dup) {
        // A earlier attempt may have saved the login but not finished. If the password matches, just carry on with it.
        var same = false;
        try { same = (await derive(password, unb64(dup.salt), dup.iter || ITER)) === dup.hash; } catch (e) { same = false; }
        if (!same) throw new Error('An account for ' + email + ' already exists and that password does not match it. Log in instead, or use a different email.');
        lastEmail(email); F.auth.markSignedIn(dup.key, remember);
        await F.store.open(dup.key);
        if (F.admin) F.admin.schedule(true);
        return dup;
      }
      var key = opts.claimLegacy ? 'main' : newKey();
      var salt = crypto.getRandomValues(new Uint8Array(16));
      var hash = await derive(password, salt, ITER);
      var entry = { key: key, email: email, name: opts.name || '', salt: b64(salt), hash: hash, iter: ITER, createdAt: Date.now(), termsV: F.TERMS_VERSION, termsAt: Date.now() };
      await F.store.updateRegistry(function (list) {
        if (list.some(function (x) { return x.email === email; })) throw new Error('An account for ' + email + ' already exists. Log in instead.');
        return list.concat([entry]);
      });
      try {
        lastEmail(email);
        F.auth.markSignedIn(key, remember);
        await F.store.open(key, { claimLegacy: !!opts.claimLegacy });
      } catch (e) {
        // Do not leave a half-created login behind.
        sset(sessionStorage, null); sset(localStorage, null); F.store.clearSession();
        try { await F.store.updateRegistry(function (list) { return list.filter(function (x) { return x.key !== key || x.email !== email; }); }); } catch (x) { /* ignore */ }
        throw new Error('Your new profile could not be opened (' + ((e && e.message) || 'unknown error') + ').');
      }
      if (F.admin) F.admin.schedule(true);
      return entry;
    },
    /* Resolves true/false. Throws only for environment problems. */
    logIn: async function (email, password, remember) {
      try { await F.store.refreshAccounts(); } catch (e) { /* use what is already loaded */ }
      if (F.admin) { await F.admin.checkBan(); if (F.admin.banned()) { F.go('suspended'); return 'banned'; } }
      var a = find(email);
      if (!a) return 'noaccount';
      var hash = await derive(password, unb64(a.salt), a.iter || ITER);
      if (hash !== a.hash) return false;
      if (F.admin) { await F.admin.checkBan(a.key); if (F.admin.banned()) { F.go('suspended'); return 'banned'; } }
      lastEmail(a.email);
      F.auth.markSignedIn(a.key, remember);
      await F.store.open(a.key);
      if (F.admin) F.admin.schedule(true);
      return true;
    },
    /* The Claude sign-in already proves identity, so a reset only needs confirmation. */
    resetPassword: async function (email, password) {
      var a = find(email); if (!a) throw new Error('There is no account with that email.');
      var salt = crypto.getRandomValues(new Uint8Array(16));
      var hash = await derive(password, salt, ITER);
      await F.store.updateRegistry(function (list) { return list.map(function (x) { return x.key === a.key ? Object.assign({}, x, { salt: b64(salt), hash: hash, iter: ITER }) : x; }); });
      F.auth.markSignedIn(a.key, false);
      await F.store.open(a.key);
    },
    logOut: function () { if (F.admin && F.admin.banned() && F.admin.banned().scope === 'login') F.admin.clearBan(); sset(sessionStorage, null); sset(localStorage, null); var fin = function () { F.store.close(); F.go('login', { loggedOut: true }); }; var clr = F.store.clearSession(); F.store.flushAll().then(function () { return clr; }).then(fin, fin); },
    /* Removes the current account and everything saved under it. */
    deleteAccount: async function () {
      var a = F.auth.current(); if (!a) return;
      await F.store.removeDocs(a.key);
      if (F.admin) await F.admin.forget(a.key);
      await F.store.updateRegistry(function (list) { return list.filter(function (x) { return x.key !== a.key; }); });
      sset(sessionStorage, null); sset(localStorage, null); await F.store.clearSession(); F.store.close();
    }
  };

  /* ---------- screens ---------- */
  var h = F.h;
  function brand() { return h('div', { class: 'brand big pulse' }, F.logoMark(), F.wordmark()); }
  function field(label, input, hint) { return h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), input, h('span', { class: 'ferr', role: 'alert', hidden: true }), hint ? h('span', { class: 'muted small' }, hint) : null); }
  function pwField(id, label, autocomplete, hint) {
    var inp = h('input', { id: id, type: 'password', autocomplete: autocomplete, placeholder: '••••••••' });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': 'Show password', onclick: function () {
      var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; eye.textContent = show ? 'Hide' : 'Show'; eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    } }, 'Show');
    return { input: inp, node: h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), h('span', { class: 'pw' }, inp, eye), h('span', { class: 'ferr', role: 'alert', hidden: true }), hint ? h('span', { class: 'muted small' }, hint) : null) };
  }
  function shell(children) {
    return h('div', { class: 'welcome' }, h('div', { class: 'glow g1', 'aria-hidden': 'true' }), h('div', { class: 'glow g2', 'aria-hidden': 'true' }),
      h('div', { class: 'w-inner' }, children));
  }
  function busy(btn, on, label) { btn.disabled = on; btn.classList.toggle('loading', on); btn.textContent = ''; if (on) btn.appendChild(h('span', { class: 'spinner', 'aria-hidden': 'true' })); btn.appendChild(document.createTextNode(label)); }
  function fail(err, msg) { err.textContent = msg; err.hidden = false; err.classList.remove('shake'); void err.offsetWidth; err.classList.add('shake'); }
  function strength(pw) {
    var s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; if (/\d/.test(pw) && /[^A-Za-z0-9]|[A-Za-z]/.test(pw)) s++;
    return Math.min(4, s);
  }
  function meter(input) {
    var bar = h('span', { class: 'bar-fill' }), txt = h('span', { class: 'muted small' }, 'At least 8 characters.');
    var wrap = h('div', { class: 'meter' }, h('span', { class: 'bar-track' }, bar), txt);
    input.addEventListener('input', function () {
      var s = input.value ? strength(input.value) : 0;
      bar.style.width = (s * 25) + '%'; bar.className = 'bar-fill s' + s;
      txt.textContent = !input.value ? 'At least 8 characters.' : ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][s];
    });
    return wrap;
  }
  function proceed() { if (F.store.get().profile) F.go('home'); else F.go('intro', { after: 'onboarding' }); }
  F.auth.accounts = function () { return F.store.accounts(); };

  F.views.signup = function (params) {
    var claim = !!(params && params.claim), legacy = claim ? F.store.legacyProfile() : null;
    var acc = F.account || {};
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var name = h('input', { id: 'su-name', type: 'text', maxlength: 20, autocomplete: 'name', value: (legacy && legacy.name) || acc.name || '' });
    var email = h('input', { id: 'su-email', type: 'email', autocomplete: 'email', placeholder: 'you@example.com' });
    var p1 = pwField('su-pw', 'Password', 'new-password');
    var p2 = pwField('su-pw2', 'Confirm password', 'new-password');
    var remember = h('input', { id: 'su-rem', type: 'checkbox', checked: true });
    var terms = h('input', { id: 'su-terms', type: 'checkbox' });
    var btn = h('button', { class: 'btn primary big', type: 'submit' }, 'Create account');
    F.watchField(name, function () { return F.check.name(name.value); });
    F.watchField(email, function () { return F.check.email(email.value); });
    F.watchField(p1.input, function () { return p1.input.value ? F.check.password(p1.input.value, email.value) : ''; });
    F.watchField(p2.input, function () { return p2.input.value && p2.input.value !== p1.input.value ? 'The two passwords do not match.' : ''; });
    var form = h('form', { class: 'card stack w-card', novalidate: true, onsubmit: async function (ev) {
      ev.preventDefault();
      var msg = F.check.name(name.value) || F.check.email(email.value) || F.check.password(p1.input.value, email.value) || (p1.input.value !== p2.input.value ? 'The two passwords do not match.' : '') || (!terms.checked ? 'Please tick the box to confirm you are 13 or older and accept the terms.' : '');
      if (msg) { fail(err, msg); return; }
      err.hidden = true; busy(btn, true, 'Creating your account...');
      try {
        var nm = F.check.cleanName(name.value);
        await F.auth.signUp(email.value, p1.input.value, remember.checked, { claimLegacy: claim, name: nm });
        F.pendingName = nm;
        F.toast('Account created. Welcome, ' + nm.split(' ')[0] + '.');
        proceed();
      } catch (e) {
        fail(err, 'Your account could not be created: ' + ((e && e.message) || 'unknown error') + ' Nothing was saved.');
        busy(btn, false, 'Create account');
      }
    } },
      h('h2', null, claim ? 'Add a login to your profile' : 'Create your account'),
      claim ? h('p', { class: 'muted' }, 'Your existing profile' + (legacy && legacy.name ? ' (' + legacy.name + ')' : '') + ' and workout history will be kept and protected by this login.') : h('p', { class: 'muted' }, 'You will answer a few questions next and get a fresh plan built just for you.'),
      field('Name', name), field('Email', email), p1.node, meter(p1.input), p2.node,
      h('label', { class: 'check' }, remember, h('span', null, 'Keep me logged in on this device')),
      h('label', { class: 'check terms-check' }, terms, h('span', null, 'I am 13 or older and I accept the ', h('button', { type: 'button', class: 'link-btn inline', onclick: function (e) { e.preventDefault(); F.showTerms(); } }, 'terms of use'), '. I will give my real details.')),
      err, btn,
      h('p', { class: 'muted small' }, 'Your login is saved to your private area of this app, as a salted hash. The password itself is never stored. The app owner can see a short account summary (name, email, age, height, weight, goal) and can read your AI coach conversations to keep the app safe. See the terms for the full list.'));
    return shell([brand(), form, h('div', { class: 'auth-links' },
      h('button', { class: 'btn small ghost', onclick: function () { F.go('welcome'); } }, F.icon('back', 16), 'Back'),
      h('span', { class: 'muted' }, 'Already have an account?'),
      h('button', { class: 'link-btn', onclick: function () { F.go('login'); } }, 'Log in'))]);
  };

  F.views.login = function (params) {
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var email = h('input', { id: 'li-email', type: 'email', autocomplete: 'email', value: (params && params.email) || F.auth.email() });
    var p = pwField('li-pw', 'Password', 'current-password');
    var remember = h('input', { id: 'li-rem', type: 'checkbox', checked: true });
    var btn = h('button', { class: 'btn primary big', type: 'submit' }, 'Log in');
    var fails = 0, lockUntil = 0;
    var form = h('form', { class: 'card stack w-card', novalidate: true, onsubmit: async function (ev) {
      ev.preventDefault();
      if (Date.now() < lockUntil) { fail(err, 'Too many attempts. Wait ' + Math.ceil((lockUntil - Date.now()) / 1000) + ' seconds.'); return; }
      if (!F.auth.hasAccount()) { fail(err, 'There is no account yet. Create one first.'); return; }
      err.hidden = true; busy(btn, true, 'Checking...');
      try {
        var ok = await F.auth.logIn(email.value, p.input.value, remember.checked);
        if (ok === true) { F.toast('Welcome back.'); proceed(); return; }
        if (ok === 'banned') return;
        if (ok === 'noaccount') { fail(err, 'No account uses that email. Check the spelling, or create an account.'); busy(btn, false, 'Log in'); return; }
        fails++; if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; }
        fail(err, 'That email or password is not right.'); p.input.value = ''; p.input.focus();
      } catch (e) { fail(err, 'Could not log you in: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'); }
      busy(btn, false, 'Log in');
    } },
      h('h2', null, 'Log in'),
      params && params.loggedOut ? h('div', { class: 'notice' }, 'You are logged out.') : null,
      field('Email', email), p.node, h('label', { class: 'check' }, remember, h('span', null, 'Keep me logged in on this device')),
      err, btn,
      h('button', { type: 'button', class: 'link-btn', onclick: function () {
        F.sheet('Reset your password', resetBox(email.value));
      } }, 'Forgot your password?'));
    var links = h('div', { class: 'auth-links' },
      h('button', { class: 'btn small ghost', onclick: function () { F.go('welcome'); } }, F.icon('back', 16), 'Back'),
      h('span', { class: 'muted' }, 'New here?'),
      h('button', { class: 'link-btn', onclick: function () { F.go('signup'); } }, 'Create an account'));
    var kids = [brand(), form, links];
    if (!F.auth.hasAccount()) kids = [brand(), h('div', { class: 'card stack w-card' }, h('h2', null, 'No account yet'), h('p', { class: 'muted' }, 'This Claude account has no STRIVON login. Create one to continue.'), h('button', { class: 'btn primary big', onclick: function () { F.go('signup'); } }, 'Create my account')), h('button', { class: 'btn small ghost', onclick: function () { F.go('welcome'); } }, 'Back')];
    return shell(kids);
  };

  function mask(e) { var i = e.indexOf('@'); return e.slice(0, Math.min(2, i)) + '***' + e.slice(i); }
  function chips(email, pw) {
    var list = F.store.accounts();
    if (!list.length) return null;
    return h('div', { class: 'chips' }, h('span', { class: 'lbl' }, list.length > 1 ? 'Your accounts' : 'Your account'),
      h('div', { class: 'row gap wrap' }, list.map(function (a) {
        return h('button', { type: 'button', class: 'chip', onclick: function () { email.value = a.email; pw.focus(); } }, h('span', { class: 'dot' }, (a.name || a.email).charAt(0).toUpperCase()), a.name ? a.name.split(' ')[0] + ' · ' + mask(a.email) : mask(a.email));
      })));
  }
  function resetBox(presetEmail) {
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var em = presetEmail === undefined ? null : h('input', { id: 'rs-email', type: 'email', autocomplete: 'email', value: presetEmail || '' });
    var p1 = pwField('rs-pw', 'New password', 'new-password', 'At least 8 characters.');
    var p2 = pwField('rs-pw2', 'Confirm new password', 'new-password');
    return h('form', { class: 'stack', novalidate: true, onsubmit: async function (ev) {
      ev.preventDefault();
      var pm = F.check.password(p1.input.value, em ? em.value : F.auth.email());
      if (pm) { err.textContent = pm; err.hidden = false; return; }
      if (p1.input.value !== p2.input.value) { err.textContent = 'The two passwords do not match.'; err.hidden = false; return; }
      try { await F.auth.resetPassword(em ? em.value : F.auth.email(), p1.input.value); F.toast('Password changed.'); proceed(); }
      catch (e) { err.textContent = 'Could not change it: ' + ((e && e.message) || 'unknown error'); err.hidden = false; }
    } },
      h('p', { class: 'muted' }, 'You are signed in to Claude as ' + ((F.account && F.account.name) || 'this account') + ', which confirms it is you. Choose a new password. Your data is not touched.'),
      em ? field('Email of the account', em) : h('p', { class: 'muted small' }, 'Account: ' + F.auth.email()),
      p1.node, p2.node, err, h('button', { class: 'btn primary', type: 'submit' }, 'Set new password'));
  }
  F.resetPasswordBox = function () { return resetBox(); };
  F.pwField = pwField;
})();
