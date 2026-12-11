/* Password rules. These match the Supabase Auth settings in supabase/AUTH-SETTINGS.md (the server enforces them too).
   Passwords are only ever sent to Supabase over HTTPS. They are never stored, logged or put in the URL. */
(function () {
  'use strict';
  var RULES = [
    ['len', 'At least 12 characters', function (p) { return p.length >= 12; }],
    ['low', 'A lowercase letter', function (p) { return /[a-z]/.test(p); }],
    ['up', 'An uppercase letter', function (p) { return /[A-Z]/.test(p); }],
    ['num', 'A number', function (p) { return /[0-9]/.test(p); }],
    ['sym', 'A special character (like ! ? # $ %)', function (p) { return /[^A-Za-z0-9]/.test(p); }]
  ];
  var COMMON = ['password', 'qwerty', '123456', 'letmein', 'welcome', 'iloveyou', 'admin', 'forge'];
  function check(p, email) {
    var met = RULES.map(function (r) { return r[2](p); });
    var lower = p.toLowerCase(), local = (email || '').split('@')[0].toLowerCase(), bad = '';
    if (COMMON.some(function (w) { return lower.indexOf(w) !== -1; })) bad = 'Avoid common words like "password" or "qwerty".';
    else if (local.length >= 4 && lower.indexOf(local) !== -1) bad = 'Do not use your email name in your password.';
    var n = met.filter(Boolean).length, score = met.every(Boolean) && !bad ? (p.length >= 16 ? 4 : 3) : Math.min(2, Math.ceil(n / 2.5));
    return { ok: met.every(Boolean) && !bad, met: met, score: score, bad: bad };
  }
  function attach(input, list, meter, label, emailInput) {
    list.innerHTML = RULES.map(function (r) { return '<li data-r="' + r[0] + '">' + r[1] + '</li>'; }).join('');
    function paint() {
      var r = check(input.value, emailInput && emailInput.value);
      RULES.forEach(function (x, i) { list.querySelector('[data-r="' + x[0] + '"]').classList.toggle('met', r.met[i]); });
      if (meter) meter.setAttribute('data-s', String(input.value ? r.score : 0));
      if (label) label.textContent = input.value ? (['', 'Weak', 'Fair', 'Good', 'Strong'][r.score] || 'Weak') + (r.bad ? '. ' + r.bad : '') : '';
    }
    input.addEventListener('input', paint); paint();
  }
  window.PasswordRules = { check: check, attach: attach };
})();
