/* One place for "is this value believable?". Used by sign-up, onboarding, Settings, measurements,
   set logging and backup restore. Every check returns '' when fine, or a short message that says
   what is wrong and what range is accepted. Limits are deliberately generous enough to include
   real people at the extremes, and tight enough to reject typos and made-up values. */
(function () {
  var F = (window.FORGE = window.FORGE || {});

  var LIM = F.LIM = {
    age: [15, 90],
    heightCm: [120, 230],
    weightKg: [30, 250],
    bmi: [13, 60],
    measure: { waist: [40, 200], chest: [50, 200], arm: [15, 70], thigh: [25, 110] },
    liftKg: 600,      // heaviest single set weight the log accepts
    reps: 300,
    secs: 3600,
    nameLen: [2, 20],
    emailMax: 120,
    pwMax: 128
  };

  function isNum(n) { return typeof n === 'number' && isFinite(n); }
  var COMMON = ['password', '12345678', '123456789', '1234567890', 'qwertyuiop', 'iloveyou', 'password1', 'abcdefgh', '11111111', '00000000', 'letmein1', 'forgeai123'];

  F.check = {
    name: function (s) {
      s = (s == null ? '' : String(s)).replace(/\s+/g, ' ').trim();
      if (!s) return 'Enter your first name.';
      if (s.length < LIM.nameLen[0]) return 'Use at least 2 letters.';
      if (s.length > LIM.nameLen[1]) return 'Use 20 characters or fewer.';
      var ok = true;
      try { ok = /^\p{L}[\p{L}\p{M}'’. -]*$/u.test(s); } catch (e) { ok = /^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’. -]*$/.test(s); }
      if (!ok) return 'Letters only, please (no numbers or links).';
      if (/(.)\1{3,}/i.test(s.replace(/\s/g, ''))) return 'That does not look like a real name.';
      if (/https?|www|\.com|@/i.test(s)) return 'Use your name, not a link.';
      return '';
    },
    cleanName: function (s) { return (s == null ? '' : String(s)).replace(/\s+/g, ' ').trim(); },
    email: function (s) {
      s = (s || '').trim();
      if (!s) return 'Enter your email address.';
      if (s.length > LIM.emailMax) return 'That email is too long.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) || /\.\./.test(s) || /^\.|\.@/.test(s)) return 'Enter a valid email, like you@example.com.';
      return '';
    },
    password: function (pw, email) {
      pw = pw || '';
      if (pw.length < 8) return 'Use at least 8 characters.';
      if (pw.length > LIM.pwMax) return 'Use 128 characters or fewer.';
      if (COMMON.indexOf(pw.toLowerCase()) !== -1 || /^(.)\1+$/.test(pw)) return 'Too easy to guess. Try another.';
      if (email && pw.toLowerCase() === String(email).trim().toLowerCase()) return 'Password cannot be your email.';
      return '';
    },
    age: function (n) {
      if (!isNum(n)) return 'Enter your age.';
      if (Math.floor(n) !== n) return 'Use a whole number.';
      if (n < LIM.age[0]) return 'STRIVON is for ages 15 and up.';
      if (n > LIM.age[1]) return 'Enter an age from 15 to 90.';
      return '';
    },
    heightCm: function (n) {
      if (!isNum(n)) return 'Enter your height.';
      if (n < LIM.heightCm[0] || n > LIM.heightCm[1]) return 'Height must be 120–230 cm (3 ft 11 – 7 ft 6).';
      return '';
    },
    weightKg: function (n) {
      if (!isNum(n)) return 'Enter your weight.';
      if (n < LIM.weightKg[0] || n > LIM.weightKg[1]) return 'Weight must be 30–250 kg (67–551 lb).';
      return '';
    },
    bmi: function (hCm, wKg) {
      if (!isNum(hCm) || !isNum(wKg)) return '';
      var b = wKg / Math.pow(hCm / 100, 2);
      if (b < LIM.bmi[0] || b > LIM.bmi[1]) return 'Height and weight do not match. Check both.';
      return '';
    },
    /* A body measurement field: key is waist | chest | arm | thigh | weight. Value is in the display unit for weight, cm otherwise. */
    measure: function (key, v, unit) {
      if (!isNum(v)) return 'Enter a number.';
      if (key === 'weight') { var kg = unit === 'lb' ? v / 2.20462 : v; return F.check.weightKg(kg) ? 'Weight must be between ' + (unit === 'lb' ? '67 and 551 lb' : '30 and 250 kg') + '.' : ''; }
      var r = LIM.measure[key]; if (!r) return '';
      return v < r[0] || v > r[1] ? F.cap(key) + ' must be between ' + r[0] + ' and ' + r[1] + ' cm.' : '';
    },
    liftKg: function (kg) { return isNum(kg) && kg >= 0 && kg <= LIM.liftKg; },
    reps: function (n, timed) { return isNum(n) && n >= 0 && n <= (timed ? LIM.secs : LIM.reps); }
  };

  /* Everything about a profile in one pass. Returns the first problem, or ''. */
  F.checkProfile = function (p) {
    if (!p || typeof p !== 'object') return 'The profile is missing.';
    return F.check.name(p.name) || F.check.age(p.age) || F.check.heightCm(p.heightCm) || F.check.weightKg(p.weightKg) || F.check.bmi(p.heightCm, p.weightKg) || '';
  };

  /* Make a loaded or restored state safe to use: right types, plausible numbers, bounded sizes.
     It never invents data and never throws. Returns the number of things it had to repair. */
  F.sanitizeState = function (st) {
    var fixed = 0;
    function arr(k) { if (!Array.isArray(st[k])) { st[k] = []; fixed++; } }
    function obj(k) { if (!st[k] || typeof st[k] !== 'object' || Array.isArray(st[k])) { st[k] = {}; fixed++; } }
    ['sessions', 'measurements', 'favorites', 'coach'].forEach(arr);
    ['eaten', 'grocery', 'water', 'badges', 'quests'].forEach(obj);
    if (!st.settings || typeof st.settings !== 'object') { st.settings = { sound: true, accent: 'orange' }; fixed++; }
    var before = st.sessions.length;
    st.sessions = st.sessions.filter(function (s) { return s && typeof s === 'object' && s.id && isNum(s.endedAt) && Array.isArray(s.sets); });
    st.sessions.forEach(function (s) {
      s.sets = s.sets.filter(function (x) { return x && typeof x === 'object'; });
      s.sets.forEach(function (x) {
        if (x.weight != null && !F.check.liftKg(x.weight)) { x.weight = null; fixed++; }
        if (x.reps != null && !F.check.reps(x.reps, true)) { x.reps = null; x.done = false; fixed++; }
      });
    });
    fixed += before - st.sessions.length;
    var mb = st.measurements.length;
    st.measurements = st.measurements.filter(function (m) {
      if (!m || typeof m !== 'object' || !isNum(m.ts)) return false;
      if (m.weightKg != null && F.check.weightKg(m.weightKg)) return false;
      return Object.keys(F.LIM.measure).every(function (k) { return m[k] == null || !F.check.measure(k, m[k]); });
    }).slice(-1000);
    fixed += mb - st.measurements.length;
    st.coach = st.coach.filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'; }).slice(-60);
    st.coach.forEach(function (m) { if (m.content.length > 6000) m.content = m.content.slice(0, 6000); });
    if (st.profile && typeof st.profile === 'object') {
      var p = st.profile;
      if (!Array.isArray(p.goals)) p.goals = [];
      if (!Array.isArray(p.equipment)) p.equipment = [];
      if (!Array.isArray(p.days)) p.days = [];
      if (!Array.isArray(p.priority)) p.priority = [];
      if (!Array.isArray(p.limits)) p.limits = [];
      if (!Array.isArray(p.dislikes)) p.dislikes = [];
      p.units = p.units && typeof p.units === 'object' ? { w: p.units.w === 'lb' ? 'lb' : 'kg', h: p.units.h === 'ft' ? 'ft' : 'cm' } : { w: 'kg', h: 'cm' };
      if (p.fit && typeof p.fit === 'object') { ['pushups', 'squats', 'situps', 'pullups', 'plankSec', 'runMin', 'sleepH'].forEach(function (k) { var v = p.fit[k]; if (v != null && (typeof v !== 'number' || !isFinite(v) || v < 0 || v > 600)) { p.fit[k] = null; fixed++; } }); } else if (p.fit) { p.fit = null; fixed++; }
      if (typeof p.name === 'string') p.name = F.check.cleanName(p.name).slice(0, 20);
    }
    return fixed;
  };
})();
