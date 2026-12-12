/* Extra features: level and badges, water tracker, training tools, sound, weekly review card. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  /* ---------- stats from saved data ---------- */
  function stats() {
    var st = F.store.get(), p = st.profile;
    var sets = 0, vol = 0, early = false, perfect = false, weekend = false, night = false, longest = 0, shortest = 1e9, minutes = 0, right = 0, prs = 0, daySet = {}, musc = {}, best = {};
    var perWeek = {}, wkDays = {};
    st.sessions.slice().sort(function (a, b) { return a.endedAt - b.endedAt; }).forEach(function (s) {
      s.sets.forEach(function (x) { if (x.done) { sets++; vol += (x.weight || 0) * (x.reps || 0); } });
      var seenEx = {};
      s.sets.forEach(function (x) {
        if (!x.done || !(x.weight > 0) || !(x.reps > 0)) return;
        var e1 = F.est1RM(x.weight, x.reps);
        if (best[x.exId] !== undefined && e1 > best[x.exId] * 1.005 && !seenEx[x.exId]) { prs++; seenEx[x.exId] = true; }
        if (best[x.exId] === undefined || e1 > best[x.exId]) best[x.exId] = e1;
      });
      s.sets.forEach(function (x) { var ex = F.EX[x.exId]; if (x.done && ex) musc[ex.m] = true; });
      var mins = Math.round((s.durationSec || 0) / 60); minutes += mins; if (mins > longest) longest = mins; if (mins >= 3 && mins < shortest) shortest = mins;
      if (s.feel === 'right') right++;
      if (new Date(s.startedAt).getHours() >= 21) night = true;
      daySet[F.dateKey(new Date(s.endedAt))] = true;
      if (s.startedAt) daySet[F.dateKey(new Date(s.startedAt))] = true;
      if (new Date(s.startedAt).getHours() < 8) early = true;
      var wk = F.startOfWeek(s.endedAt).getTime();
      perWeek[wk] = (perWeek[wk] || 0) + 1;
      (wkDays[wk] = wkDays[wk] || {})[(new Date(s.endedAt).getDay())] = true;
    });
    var planned = st.program ? st.program.workouts.length : 0;
    Object.keys(perWeek).forEach(function (k) { if (planned >= 2 && perWeek[k] >= planned) perfect = true; if (wkDays[k][6] && wkDays[k][0]) weekend = true; });
    var eatenDays = Object.keys(st.eaten || {}).filter(function (d) { return Object.keys(st.eaten[d] || {}).filter(function (i) { return st.eaten[d][i]; }).length >= 3; }).length;
    var goal = F.waterGoal(p);
    var waterDays = Object.keys(st.water || {}).filter(function (d) { return st.water[d] >= goal; }).length;
    var qd = Object.keys(st.quests || {}).filter(function (d) { return st.quests[d] === 3; }).length;
    var foodEntries = 0, S0 = st.settings || {}, chDays = 0;
    Object.keys(S0.foodlog || {}).forEach(function (d) { foodEntries += (S0.foodlog[d] || []).length; });
    Object.keys(S0.challenges || {}).forEach(function (k) { var x = S0.challenges[k]; if (x && x.done) chDays += x.done.length; });
    var base = st.sessions.length * 100 + sets * 5 + st.measurements.length * 15 + waterDays * 10 + eatenDays * 10 + qd * 40;
    return { level: 1 + Math.floor(Math.sqrt(base / 150)), questDays: qd, prs: prs, longest: longest, shortest: shortest === 1e9 ? 0 : shortest, minutes: minutes, right: right, night: night, days: Object.keys(daySet).length, muscles: Object.keys(musc).length, reviews: st.review ? 1 : 0, workouts: st.sessions.length, sets: sets, volume: vol, streak: F.streakWeeks(), measures: st.measurements.length,
      coach: st.coach.filter(function (m) { return m.role === 'user'; }).length, eatenDays: eatenDays, waterDays: waterDays, early: early, perfect: perfect, weekend: weekend,
      sk: (F.streakBest ? F.streakBest() : {}), foodEntries: foodEntries, foodDays: Object.keys(((st.settings || {}).foodlog) || {}).length, custom: (st.settings || {}).customAdded || 0, myFoods: ((st.settings || {}).myfoods || []).length, chDays: chDays, lowGi: 0 };
  }

  // [id, title, description, progress(stats) -> [have, need], icon, tier, category]
  var BADGES = [];
  function B(id, title, desc, fn, icon, tier, cat) { BADGES.push([id, title, desc, fn, icon, tier, cat]); }
  var W = function (n) { return function (s) { return [s.workouts, n]; }; };
  B('first', 'First rep', 'Log your first workout', W(1), 'dumbbell', 'bronze', 'Training');
  B('w5', 'Getting going', 'Log 5 workouts', W(5), 'dumbbell', 'bronze', 'Training');
  B('w10', 'Double digits', 'Log 10 workouts', W(10), 'dumbbell', 'bronze', 'Training');
  B('w25', 'Regular', 'Log 25 workouts', W(25), 'dumbbell', 'silver', 'Training');
  B('w50', 'Fifty strong', 'Log 50 workouts', W(50), 'dumbbell', 'silver', 'Training');
  B('w100', 'The hundred', 'Log 100 workouts', W(100), 'trophy', 'gold', 'Training');
  B('w200', 'Iron habit', 'Log 200 workouts', W(200), 'trophy', 'gold', 'Training');
  B('sets100', 'Century of sets', 'Complete 100 sets', function (s) { return [s.sets, 100]; }, 'check', 'bronze', 'Training');
  B('sets500', 'Volume builder', 'Complete 500 sets', function (s) { return [s.sets, 500]; }, 'check', 'silver', 'Training');
  B('sets1000', 'Thousand sets', 'Complete 1,000 sets', function (s) { return [s.sets, 1000]; }, 'check', 'gold', 'Training');
  B('vol10k', 'Ten tonnes', 'Lift 10,000 kg in total', function (s) { return [Math.round(s.volume), 10000]; }, 'chart', 'bronze', 'Strength');
  B('vol50k', 'Fifty tonnes', 'Lift 50,000 kg in total', function (s) { return [Math.round(s.volume), 50000]; }, 'chart', 'silver', 'Strength');
  B('vol250k', 'Quarter million', 'Lift 250,000 kg in total', function (s) { return [Math.round(s.volume), 250000]; }, 'chart', 'gold', 'Strength');
  B('pr1', 'New best', 'Beat a personal best', function (s) { return [s.prs, 1]; }, 'star', 'bronze', 'Strength');
  B('pr5', 'Record setter', 'Set 5 personal bests', function (s) { return [s.prs, 5]; }, 'star', 'silver', 'Strength');
  B('pr15', 'Record breaker', 'Set 15 personal bests', function (s) { return [s.prs, 15]; }, 'star', 'gold', 'Strength');
  B('muscles5', 'Well rounded', 'Train 5 different muscle groups', function (s) { return [s.muscles, 5]; }, 'user', 'bronze', 'Strength');
  B('muscles9', 'Head to toe', 'Train 9 different muscle groups', function (s) { return [s.muscles, 9]; }, 'user', 'silver', 'Strength');
  B('streak2', 'Two in a row', 'Train in 2 weeks in a row', function (s) { return [s.streak, 2]; }, 'clock', 'bronze', 'Consistency');
  B('streak3', 'Three-week streak', 'Train in 3 weeks in a row', function (s) { return [s.streak, 3]; }, 'clock', 'bronze', 'Consistency');
  B('streak8', 'Eight-week streak', 'Train in 8 weeks in a row', function (s) { return [s.streak, 8]; }, 'clock', 'silver', 'Consistency');
  B('streak16', 'Four-month streak', 'Train in 16 weeks in a row', function (s) { return [s.streak, 16]; }, 'clock', 'gold', 'Consistency');
  B('days10', 'Ten training days', 'Train on 10 different days', function (s) { return [s.days, 10]; }, 'clock', 'bronze', 'Consistency');
  B('days30', 'Thirty training days', 'Train on 30 different days', function (s) { return [s.days, 30]; }, 'clock', 'silver', 'Consistency');
  B('perfect', 'Perfect week', 'Finish every planned session in one week', function (s) { return [s.perfect ? 1 : 0, 1]; }, 'star', 'silver', 'Consistency');
  B('early', 'Early bird', 'Start a workout before 8 am', function (s) { return [s.early ? 1 : 0, 1]; }, 'play', 'bronze', 'Lifestyle');
  B('night', 'Night owl', 'Start a workout after 9 pm', function (s) { return [s.night ? 1 : 0, 1]; }, 'play', 'bronze', 'Lifestyle');
  B('weekend', 'Weekend warrior', 'Train on Saturday and Sunday of one week', function (s) { return [s.weekend ? 1 : 0, 1]; }, 'play', 'silver', 'Lifestyle');
  B('long', 'Long haul', 'Complete a workout of 60+ minutes', function (s) { return [s.longest, 60]; }, 'clock', 'silver', 'Lifestyle');
  B('quick', 'Quick hit', 'Complete a workout in 25 minutes or less', function (s) { return [s.shortest > 0 && s.shortest <= 25 ? 1 : 0, 1]; }, 'play', 'bronze', 'Lifestyle');
  B('hours10', 'Ten hours', 'Train for 10 hours in total', function (s) { return [s.minutes, 600]; }, 'clock', 'silver', 'Lifestyle');
  B('right5', 'Dialed in', 'Rate 5 workouts "About right"', function (s) { return [s.right, 5]; }, 'check', 'silver', 'Lifestyle');
  B('measure', 'Tracking', 'Record a body measurement', function (s) { return [s.measures, 1]; }, 'ruler', 'bronze', 'Tracking');
  B('measure5', 'Consistent tracker', 'Record 5 body measurements', function (s) { return [s.measures, 5]; }, 'ruler', 'silver', 'Tracking');
  B('measure15', 'Data lover', 'Record 15 body measurements', function (s) { return [s.measures, 15]; }, 'ruler', 'gold', 'Tracking');
  B('meals', 'Fuelled', 'Eat 3+ planned meals on a day, 3 days', function (s) { return [s.eatenDays, 3]; }, 'food', 'bronze', 'Nutrition');
  B('meals14', 'Meal master', 'Eat 3+ planned meals on 14 days', function (s) { return [s.eatenDays, 14]; }, 'food', 'silver', 'Nutrition');
  B('water', 'Hydrated', 'Hit your water goal on 3 days', function (s) { return [s.waterDays, 3]; }, 'drop', 'bronze', 'Nutrition');
  B('water14', 'Water champion', 'Hit your water goal on 14 days', function (s) { return [s.waterDays, 14]; }, 'drop', 'silver', 'Nutrition');
  B('quests3', 'Quest starter', 'Complete all daily quests on 3 days', function (s) { return [s.questDays, 3]; }, 'trophy', 'bronze', 'Fun');
  B('quests10', 'Quest hunter', 'Complete all daily quests on 10 days', function (s) { return [s.questDays, 10]; }, 'trophy', 'silver', 'Fun');
  B('coach', 'Ask the coach', 'Ask the coach a question', function (s) { return [s.coach, 1]; }, 'chat', 'bronze', 'Fun');
  B('coach10', 'Chatty', 'Ask the coach 10 questions', function (s) { return [s.coach, 10]; }, 'chat', 'silver', 'Fun');
  B('review', 'Reflective', 'Write a weekly review', function (s) { return [s.reviews, 1]; }, 'chat', 'bronze', 'Fun');
  B('lvl3', 'Level 3', 'Reach level 3', function (s) { return [s.level, 3]; }, 'trophy', 'bronze', 'Fun');
  B('lvl6', 'Level 6', 'Reach level 6', function (s) { return [s.level, 6]; }, 'trophy', 'silver', 'Fun');
  B('lvl10', 'Level 10', 'Reach level 10', function (s) { return [s.level, 10]; }, 'trophy', 'gold', 'Fun');
  var K = function (id, n) { return function (s) { return [(s.sk && s.sk[id]) || 0, n]; }; };
  B('dstreak3', 'Three days straight', 'Be active 3 days in a row', K('any', 3), 'bolt', 'bronze', 'Streaks');
  B('dstreak7', 'One-week chain', 'Be active 7 days in a row', K('any', 7), 'bolt', 'bronze', 'Streaks');
  B('dstreak14', 'Fortnight', 'Be active 14 days in a row', K('any', 14), 'bolt', 'silver', 'Streaks');
  B('dstreak30', 'Unbreakable month', 'Be active 30 days in a row', K('any', 30), 'bolt', 'gold', 'Streaks');
  B('dstreak60', 'Two months strong', 'Be active 60 days in a row', K('any', 60), 'bolt', 'gold', 'Streaks');
  B('dstreak100', 'The hundred chain', 'Be active 100 days in a row', K('any', 100), 'bolt', 'gold', 'Streaks');
  B('tstreak3', 'Three-day grind', 'Train 3 days in a row', K('train', 3), 'dumbbell', 'bronze', 'Streaks');
  B('tstreak7', 'Seven-day grind', 'Train 7 days in a row', K('train', 7), 'dumbbell', 'silver', 'Streaks');
  B('tstreak21', 'Habit formed', 'Train 21 days in a row', K('train', 21), 'dumbbell', 'gold', 'Streaks');
  B('wstreak3', 'Water habit', 'Hit your water goal 3 days in a row', K('water', 3), 'drop', 'bronze', 'Streaks');
  B('wstreak7', 'Hydration week', 'Hit your water goal 7 days in a row', K('water', 7), 'drop', 'silver', 'Streaks');
  B('wstreak30', 'Hydration master', 'Hit your water goal 30 days in a row', K('water', 30), 'drop', 'gold', 'Streaks');
  B('fstreak7', 'Fuel week', 'Eat from your plan or log food 7 days in a row', K('fuel', 7), 'food', 'silver', 'Streaks');
  B('fstreak21', 'Fuel discipline', 'Eat from your plan or log food 21 days in a row', K('fuel', 21), 'food', 'gold', 'Streaks');
  B('sstreak3', 'Sleep routine', 'Log your sleep 3 nights in a row', K('sleep', 3), 'moon', 'bronze', 'Streaks');
  B('sstreak7', 'Sleep week', 'Log your sleep 7 nights in a row', K('sleep', 7), 'moon', 'silver', 'Streaks');
  B('sstreak21', 'Rested for real', 'Log your sleep 21 nights in a row', K('sleep', 21), 'moon', 'gold', 'Streaks');
  B('full1', 'Full day', 'Train, hit water and eat well on one day', function (s) { return [(s.sk && s.sk.fullDays) || 0, 1]; }, 'target', 'bronze', 'Streaks');
  B('full7', 'Seven full days', 'Have 7 full days (train, water, food)', function (s) { return [(s.sk && s.sk.fullDays) || 0, 7]; }, 'target', 'silver', 'Streaks');
  B('full30', 'Thirty full days', 'Have 30 full days (train, water, food)', function (s) { return [(s.sk && s.sk.fullDays) || 0, 30]; }, 'target', 'gold', 'Streaks');
  B('log1', 'Food logged', 'Log a food in the food log', function (s) { return [s.foodEntries, 1]; }, 'food', 'bronze', 'Nutrition');
  B('log25', 'Honest eater', 'Log 25 foods', function (s) { return [s.foodEntries, 25]; }, 'food', 'silver', 'Nutrition');
  B('log100', 'Food diary', 'Log 100 foods', function (s) { return [s.foodEntries, 100]; }, 'food', 'gold', 'Nutrition');
  B('logdays7', 'Week of logging', 'Log food on 7 different days', function (s) { return [s.foodDays, 7]; }, 'food', 'silver', 'Nutrition');
  B('custom1', 'Your own recipe', 'Add your own food with its macros', function (s) { return [s.custom, 1]; }, 'plus', 'bronze', 'Nutrition');
  B('custom5', 'Chef mode', 'Add 5 of your own foods', function (s) { return [s.custom, 5]; }, 'plus', 'silver', 'Nutrition');
  B('ch1', 'Challenge accepted', 'Finish a day of a challenge program', function (s) { return [s.chDays, 1]; }, 'target', 'bronze', 'Fun');
  B('ch10', 'Challenger', 'Finish 10 challenge days', function (s) { return [s.chDays, 10]; }, 'target', 'silver', 'Fun');
  B('ch30', 'Thirty-day finisher', 'Finish 30 challenge days', function (s) { return [s.chDays, 30]; }, 'target', 'gold', 'Fun');
  B('sleep7', 'Rested', 'Log 7 nights of sleep', function (s) { return [(s.sk && s.sk.sleepNights) || 0, 7]; }, 'moon', 'bronze', 'Lifestyle');
  B('sleep30', 'Sleep scientist', 'Log 30 nights of sleep', function (s) { return [(s.sk && s.sk.sleepNights) || 0, 30]; }, 'moon', 'silver', 'Lifestyle');
  B('lvl15', 'Level 15', 'Reach level 15', function (s) { return [s.level, 15]; }, 'trophy', 'gold', 'Fun');
  B('w300', 'Three hundred', 'Log 300 workouts', W(300), 'trophy', 'gold', 'Training');
  B('pr30', 'PR machine', 'Set 30 personal bests', function (s) { return [s.prs, 30]; }, 'star', 'gold', 'Strength');
  B('vol1m', 'One million kilos', 'Lift 1,000,000 kg in total', function (s) { return [Math.round(s.volume), 1000000]; }, 'chart', 'gold', 'Strength');
  B('hours50', 'Fifty hours', 'Train for 50 hours in total', function (s) { return [s.minutes, 3000]; }, 'clock', 'gold', 'Lifestyle');
  B('water30', 'Water legend', 'Hit your water goal on 30 days', function (s) { return [s.waterDays, 30]; }, 'drop', 'gold', 'Nutrition');
  B('meals30', 'Meal prep pro', 'Eat 3+ planned meals on 30 days', function (s) { return [s.eatenDays, 30]; }, 'food', 'gold', 'Nutrition');
  B('quests30', 'Quest legend', 'Complete all daily quests on 30 days', function (s) { return [s.questDays, 30]; }, 'trophy', 'gold', 'Fun');
  B('days100', 'Hundred training days', 'Train on 100 different days', function (s) { return [s.days, 100]; }, 'clock', 'gold', 'Consistency');
  F.BADGES = BADGES;

  function baseXp(s) { return s.workouts * 100 + s.sets * 5 + s.measures * 15 + s.waterDays * 10 + s.eatenDays * 10 + s.questDays * 40; }
  F.xpInfo = function () {
    var s = stats(), xp = baseXp(s) + Object.keys(F.store.get().badges || {}).reduce(function (t, id) { var b = BADGES.filter(function (x) { return x[0] === id; })[0]; return t + (b ? { bronze: 40, silver: 80, gold: 150 }[b[5]] : 0); }, 0);
    var level = 1 + Math.floor(Math.sqrt(xp / 150));
    var lo = 150 * Math.pow(level - 1, 2), hi = 150 * Math.pow(level, 2);
    var titles = ['Rookie', 'Starter', 'Regular', 'Committed', 'Athlete', 'Veteran', 'Machine', 'Elite', 'Legend'];
    return { xp: xp, level: level, title: titles[Math.min(titles.length - 1, Math.floor((level - 1) / 1.5))], pct: (xp - lo) / (hi - lo), toNext: hi - xp };
  };

  /* Unlocks new badges and tells the person once. Called after every successful save. */
  F.checkBadges = function () {
    var st = F.store.get(); if (!st.profile) return;
    var s = stats(), fresh = [], changed = false, notes = [];
    // daily quests
    var qs = F.todaysQuests();
    if (qs.every(function (q) { return q.done; }) && (st.quests || {})[F.dateKey()] !== 3) {
      st.quests = st.quests || {}; st.quests[F.dateKey()] = 3; changed = true; notes.push('Daily quests complete! +40 XP');
      s = stats();
    }
    BADGES.forEach(function (b) { var pr = b[3](s); if (pr[0] >= pr[1] && !(st.badges && st.badges[b[0]])) fresh.push(b); });
    if (fresh.length) {
      st.badges = st.badges || {};
      fresh.forEach(function (b) { st.badges[b[0]] = Date.now(); });
      changed = true;
      notes.push('Badge unlocked: ' + fresh.map(function (b) { return b[1]; }).join(', ') + '.');
    }
    var lvl = F.xpInfo().level;
    st.settings = st.settings || {};
    if (st.settings.lastLevel === undefined) { st.settings.lastLevel = lvl; changed = true; }
    else if (lvl > st.settings.lastLevel) { st.settings.lastLevel = lvl; changed = true; notes.push('Level up! You are now level ' + lvl + '.'); }
    if (!changed) return;
    F.store.save();
    if (notes.length) { F.toast(notes.join('  ')); if (F.confetti) F.confetti(document.getElementById('view')); if (F.sfx && /Level up|quests/.test(notes.join(''))) F.sfx('level'); }
  };

  /* ---------- daily quests: three small goals that change every day ---------- */
  function todayTs(ts) { return F.dateKey(new Date(ts)) === F.dateKey(); }
  function hash(str) { var h2 = 0; for (var i = 0; i < str.length; i++) h2 = (h2 * 31 + str.charCodeAt(i)) >>> 0; return h2; }
  F.todaysQuests = function () {
    var st = F.store.get(), p = st.profile, key = F.dateKey();
    var goal = F.waterGoal(p), glasses = Math.min(goal, 6 + (hash(key) % 3));
    var pool = [];
    pool.push({ id: 'water', title: 'Drink ' + glasses + ' glasses of water', done: function () { return ((st.water || {})[key] || 0) >= glasses; }, prog: function () { return [((st.water || {})[key] || 0), glasses]; } });
    if (st.program) pool.push({ id: 'train', title: 'Finish a workout today', done: function () { return st.sessions.some(function (x) { return todayTs(x.endedAt); }); }, prog: function () { return [st.sessions.some(function (x) { return todayTs(x.endedAt); }) ? 1 : 0, 1]; } });
    if (st.program) pool.push({ id: 'sets', title: 'Complete 12 sets', done: function () { return setsToday() >= 12; }, prog: function () { return [setsToday(), 12]; } });
    if (st.mealPlan) pool.push({ id: 'meals', title: 'Tick off 3 planned meals', done: function () { return eatenToday() >= 3; }, prog: function () { return [eatenToday(), 3]; } });
    pool.push({ id: 'measure', title: 'Record a body measurement', done: function () { return st.measurements.some(function (m) { return todayTs(m.ts); }); }, prog: function () { return [st.measurements.some(function (m) { return todayTs(m.ts); }) ? 1 : 0, 1]; } });
    pool.push({ id: 'coach', title: 'Ask the coach a question', done: function () { return st.coach.some(function (m) { return m.role === 'user' && m.ts && todayTs(m.ts); }); }, prog: function () { return [st.coach.some(function (m) { return m.role === 'user' && m.ts && todayTs(m.ts); }) ? 1 : 0, 1]; } });
    function setsToday() { return st.sessions.filter(function (x) { return todayTs(x.endedAt); }).reduce(function (t, x) { return t + x.sets.filter(function (y) { return y.done; }).length; }, 0); }
    function eatenToday() { return Object.keys((st.eaten || {})[key] || {}).filter(function (i) { return st.eaten[key][i]; }).length; }
    var water = pool.shift(), rest = pool.sort(function (a, b) { return hash(key + a.id) - hash(key + b.id); }).slice(0, 2);
    return [water].concat(rest).map(function (q) { var pr = q.prog(); return { id: q.id, title: q.title, have: Math.min(pr[0], pr[1]), need: pr[1], done: pr[0] >= pr[1] }; });
  };
  F.questCard = function () {
    var qs = F.todaysQuests(), n = qs.filter(function (q) { return q.done; }).length;
    return h('div', { class: 'card stack quests' },
      h('div', { class: 'row between center' }, h('p', { class: 'eyebrow' }, 'Daily quests'), h('span', { class: 'pill' + (n === 3 ? ' good' : '') }, n + ' of 3')),
      h('div', { class: 'list' }, qs.map(function (q) {
        return h('div', { class: 'li quest' + (q.done ? ' done' : '') }, h('span', { class: 'q-dot' }, q.done ? F.icon('check', 14) : ''), h('span', { class: 'grow' }, q.title), q.need > 1 ? h('span', { class: 'muted small' }, q.have + '/' + q.need) : null);
      })),
      h('p', { class: 'muted small' }, n === 3 ? 'All done. +40 XP earned today.' : 'Finish all three for +40 XP. New quests every day.'));
  };

  /* ---------- accent colour ---------- */
  /* 'orange' is the saved key of the default accent (STRIVON white). Index 3/4 are a deeper tone used in light mode so text stays readable. */
  var THEMES = { orange: ['#F2F2F2', '242 242 242', '#0A0A0A', '#0B0B0C', '11 11 12'], ember: ['#FF5B2E', '255 91 46', '#1A0A04', '#C93C0C', '201 60 12'], crimson: ['#E43B4F', '228 59 79', '#FFFFFF'], blue: ['#3b9cff', '59 156 255', '#031427'], green: ['#2fd27f', '47 210 127', '#03180e'], purple: ['#a078ff', '160 120 255', '#120626'], pink: ['#ff5fa2', '255 95 162', '#26091a'] };
  var THEME_NAMES = { orange: 'White', ember: 'Ember', crimson: 'Crimson', blue: 'Blue', green: 'Green', purple: 'Purple', pink: 'Pink' };
  F.applyTheme = function () {
    var st = F.store.get(), key = null;
    try { key = st.profile && st.settings && st.settings.accent; } catch (e) { key = null; }
    if (!key) { try { key = localStorage.getItem('forge-ai.accent'); } catch (e) { key = null; } }
    var t = THEMES[key] || THEMES.orange;
    /* light, dark or follow the phone */
    var mode = 'dark';
    try { mode = (st.settings && st.settings.theme) || localStorage.getItem('forge-ai.theme') || 'dark'; } catch (e) { mode = 'dark'; }
    var light = mode === 'light' || (mode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
    if (light && t[3]) t = [t[3], t[4], '#FFFFFF'];
    /* Set through the CSSOM (not a <style> element), so a strict Content-Security-Policy can stay on. */
    var rs = document.documentElement.style;
    rs.setProperty('--accent', t[0], 'important'); rs.setProperty('--accent-rgb', t[1], 'important'); rs.setProperty('--accent-ink', t[2], 'important');
    rs.setProperty('--accent-soft', 'rgb(' + t[1] + ' / 0.15)', 'important');
    document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', light ? '#f5f6f8' : '#080808');
  };
  F.modePicker = function () {
    var row = h('div', { class: 'tabs mode-tabs', role: 'group', 'aria-label': 'Appearance' });
    var cur = function () { return (F.store.get().settings || {}).theme || 'dark'; };
    [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Auto']].forEach(function (m) {
      var b = h('button', { type: 'button', class: 'tab' + (cur() === m[0] ? ' on' : ''), 'aria-pressed': cur() === m[0] ? 'true' : 'false', 'data-mode': m[0] }, m[1]);
      b.addEventListener('click', function () {
        F.commit(function (s) { s.settings = s.settings || {}; s.settings.theme = m[0]; });
        try { localStorage.setItem('forge-ai.theme', m[0]); } catch (e) { /* optional */ }
        F.applyTheme();
        Array.prototype.forEach.call(row.children, function (c) { var on = c.getAttribute('data-mode') === m[0]; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      });
      row.appendChild(b);
    });
    return row;
  };
  F.themePicker = function () {
    var row = h('div', { class: 'swatches' });
    var current = function () { return (F.store.get().settings || {}).accent || 'orange'; };
    Object.keys(THEMES).forEach(function (k) {
      var btn = h('button', { type: 'button', class: 'swatch-tile' + (current() === k ? ' on' : ''), 'aria-label': THEME_NAMES[k] + ' accent', 'aria-pressed': current() === k ? 'true' : 'false', 'data-accent': k },
        h('span', { class: 'swatch', style: 'background:' + THEMES[k][0] }), h('span', { class: 'small' }, THEME_NAMES[k]));
      btn.addEventListener('click', function () {
        F.commit(function (s) { s.settings = s.settings || {}; s.settings.accent = k; });
        try { localStorage.setItem('forge-ai.accent', k); } catch (e) { /* optional */ }
        F.applyTheme();
        Array.prototype.forEach.call(row.children, function (c) { var on = c.getAttribute('data-accent') === k; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        F.toast(THEME_NAMES[k] + ' accent selected.');
      });
      row.appendChild(btn);
    });
    return row;
  };
  F.tick = function () {
    var st = F.store.get(); if (st.settings && st.settings.sound === false) return;
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; var c = new AC(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.12, c.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.09); o.start(); o.stop(c.currentTime + 0.1); setTimeout(function () { try { c.close(); } catch (e) { /* ignore */ } }, 300); } catch (e) { /* optional */ }
  };

  /* ---------- sound ---------- */
  F.beep = function () {
    var st = F.store.get();
    if (st.settings && st.settings.sound === false) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var ctx = new AC(), t = ctx.currentTime;
      [0, 0.22].forEach(function (d, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = i ? 1040 : 784; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
        o.start(t + d); o.stop(t + d + 0.2);
      });
      setTimeout(function () { try { ctx.close(); } catch (e) { /* ignore */ } }, 800);
    } catch (e) { /* sound is optional */ }
  };

  /* ---------- water ---------- */
  F.waterGoal = function (p) { var kg = (p && p.weightKg) || 70; return Math.max(6, Math.min(14, Math.round(kg * 35 / 250))); };
  F.waterCard = function () {
    var st = F.store.get(), key = F.dateKey(), goal = F.waterGoal(st.profile), n = (st.water && st.water[key]) || 0;
    var fill = h('div', { class: 'wfill' });
    var label = h('strong', null, '');
    var cups = h('div', { class: 'cups' });
    function paint() {
      n = (F.store.get().water || {})[key] || 0;
      fill.style.height = Math.min(100, Math.round(n / goal * 100)) + '%';
      label.textContent = n + ' of ' + goal + ' glasses';
      cups.innerHTML = '';
      for (var i = 0; i < goal; i++) cups.appendChild(h('span', { class: 'cup' + (i < n ? ' on' : '') }));
    }
    function set(v) {
      v = Math.max(0, Math.min(30, v));
      F.commit(function (s) { s.water = s.water || {}; s.water[key] = v; if (!v) delete s.water[key]; });
      var up = v > n; paint();
      if (up && F.pulse) { F.pulse(fill.parentNode, 'fx-splash'); if (v === goal) { setTimeout(function () { if (F.sfx) F.sfx('success'); }, 200); F.toast('Water goal reached. Nice.'); } }
    }
    paint();
    return h('div', { class: 'card row gap center water' },
      h('div', { class: 'bottle', 'aria-hidden': 'true' }, fill),
      h('div', { class: 'grow stack tight' },
        h('p', { class: 'eyebrow' }, 'Water today'), label, cups,
        h('p', { class: 'muted small' }, 'A glass is about 250 ml. The goal is a rough estimate from your weight.')),
      h('div', { class: 'stack tight' },
        h('button', { class: 'btn small primary', 'aria-label': 'Add a glass', onclick: function () { set(n + 1); } }, F.icon('plus', 16), 'Glass'),
        h('button', { class: 'btn small ghost', 'aria-label': 'Remove a glass', onclick: function () { set(n - 1); } }, 'Undo')));
  };

  /* ---------- achievements screen ---------- */
  F.views.achievements = function () {
    var st = F.store.get(), s = stats(), x = F.xpInfo();
    var root = h('div', { class: 'stack lg' });
    root.appendChild(F.pageHead('Achievements', 'Earned only by training, eating and tracking for real', function () { F.go('home'); }));
    root.appendChild(h('div', { class: 'card row gap center level-card' },
      F.ring(Math.max(0.02, x.pct), 'L' + x.level),
      h('div', { class: 'grow stack tight' }, h('p', { class: 'eyebrow' }, x.title), h('h2', null, 'Level ' + x.level),
        h('div', { class: 'xpbar' }, h('span', { style: 'width:' + Math.round(x.pct * 100) + '%' })),
        h('p', { class: 'muted small' }, x.xp + ' XP  ·  ' + x.toNext + ' to level ' + (x.level + 1)),
        h('p', { class: 'muted small' }, 'XP: 100 per workout, 5 per set, plus tracking, meals, water and badges.'))));
    var got = Object.keys(st.badges || {}).length;
    root.appendChild(h('p', { class: 'eyebrow' }, got + ' of ' + BADGES.length + ' badges'));
    var cats = ['All'].concat(BADGES.reduce(function (a, b) { if (a.indexOf(b[6]) === -1) a.push(b[6]); return a; }, []));
    var cur = F._badgeCat || 'All', grid = h('div', { class: 'badges' });
    var chipsRow = h('div', { class: 'row gap wrap' }, cats.map(function (c) {
      return h('button', { class: 'chip' + (c === cur ? ' on' : ''), 'aria-pressed': c === cur ? 'true' : 'false', onclick: function () { F._badgeCat = c; F.go('achievements'); } }, c);
    }));
    root.appendChild(chipsRow);
    root.appendChild(grid);
    grid.appendChild(h('span', { hidden: true }));
    BADGES.filter(function (b) { return cur === 'All' || b[6] === cur; }).forEach(function (b, i) {
      var pr = b[3](s), done = !!(st.badges && st.badges[b[0]]) || pr[0] >= pr[1], pct = Math.min(1, pr[0] / pr[1]);
      grid.appendChild(h('div', { class: 'badge ' + b[5] + (done ? ' got' : ''), style: 'animation-delay:' + Math.min(i, 12) * 0.04 + 's' },
        h('span', { class: 'b-ic' }, F.icon(b[4], 22)), h('strong', null, b[1]), h('span', { class: 'muted small' }, b[2]),
        done ? h('span', { class: 'pill good' }, st.badges && st.badges[b[0]] ? 'Unlocked ' + F.fmtShort(st.badges[b[0]]) : 'Unlocked')
          : h('div', { class: 'xpbar thin' }, h('span', { style: 'width:' + Math.round(pct * 100) + '%' })), h('span', { class: 'tier-tag' }, b[5])));
    });
    return root;
  };

  /* ---------- tools ---------- */
  var PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25], PLATES_LB = [45, 35, 25, 10, 5, 2.5];
  function plateCalc(unit) {
    var plates = unit === 'lb' ? PLATES_LB : PLATES_KG, bar = unit === 'lb' ? 45 : 20;
    var target = h('input', { id: 'pc-target', type: 'number', inputmode: 'decimal', min: 0, step: 'any', placeholder: unit === 'lb' ? 'e.g. 185' : 'e.g. 80' });
    var barIn = h('input', { id: 'pc-bar', type: 'number', inputmode: 'decimal', min: 0, step: 'any', value: bar });
    var out = h('div', { class: 'stack tight', 'aria-live': 'polite' });
    function calc() {
      out.innerHTML = '';
      var t = parseFloat(target.value), b = parseFloat(barIn.value);
      if (!(t > 0) || !(b >= 0)) { out.appendChild(h('p', { class: 'muted' }, 'Enter the total weight you want on the bar.')); return; }
      if (t < b) { out.appendChild(h('p', { class: 'muted' }, 'That is lighter than the bar (' + b + ' ' + unit + ').')); return; }
      var side = (t - b) / 2, used = [];
      plates.forEach(function (pl) { var c = Math.floor(side / pl + 1e-9); if (c > 0) { used.push([pl, c]); side -= c * pl; } });
      var rest = Math.round(side * 100) / 100, total = t - rest * 2;
      out.appendChild(used.length ? h('div', { class: 'plates' }, used.map(function (u) { return h('span', { class: 'plate p' + String(u[0]).replace('.', '_') }, u[0] + ' × ' + u[1]); })) : h('p', { class: 'muted' }, 'Just the bar.'));
      out.appendChild(h('p', null, 'Each side: ' + (used.map(function (u) { return u[1] + ' × ' + u[0]; }).join(' + ') || 'nothing') + '.'));
      if (rest > 0) out.appendChild(h('p', { class: 'muted' }, 'Closest loadable weight: ' + (Math.round(total * 100) / 100) + ' ' + unit + ' (' + rest * 2 + ' ' + unit + ' short with standard plates).'));
    }
    target.addEventListener('input', calc); barIn.addEventListener('input', calc); calc();
    return h('div', { class: 'card stack' }, h('h3', null, 'Plate calculator'),
      h('p', { class: 'muted' }, 'Which plates go on each side of the bar.'),
      h('div', { class: 'row gap' }, h('label', { class: 'field grow' }, h('span', { class: 'lbl' }, 'Target (' + unit + ')'), target), h('label', { class: 'field grow' }, h('span', { class: 'lbl' }, 'Bar (' + unit + ')'), barIn)), out);
  }
  function oneRm(unit) {
    var w = h('input', { id: 'rm-w', type: 'number', inputmode: 'decimal', min: 0, step: 'any', placeholder: 'Weight (' + unit + ')' });
    var r = h('input', { id: 'rm-r', type: 'number', inputmode: 'numeric', min: 1, max: 20, step: 1, placeholder: 'Reps' });
    var out = h('div', { class: 'stack tight', 'aria-live': 'polite' });
    function calc() {
      out.innerHTML = '';
      var wt = parseFloat(w.value), rp = parseInt(r.value, 10);
      if (!(wt > 0) || !(rp >= 1)) { out.appendChild(h('p', { class: 'muted' }, 'Enter a weight and how many clean reps you did.')); return; }
      if (rp > 12) out.appendChild(h('p', { class: 'muted' }, 'Estimates get less accurate above about 10 reps.'));
      var e1 = rp === 1 ? wt : wt * (1 + rp / 30), round = function (v) { return Math.round(v * 2) / 2; };
      out.appendChild(h('div', { class: 'tiles' }, F.tile(round(e1) + ' ' + unit, 'Estimated 1-rep max')));
      out.appendChild(h('div', { class: 'pct-table' }, [95, 90, 85, 80, 75, 70, 65, 60].map(function (p) { return h('div', { class: 'li' }, h('span', { class: 'tag' }, p + '%'), h('span', { class: 'grow' }, round(e1 * p / 100) + ' ' + unit)); })));
      out.appendChild(h('p', { class: 'muted small' }, 'Epley formula. An estimate only: test heavy singles with a spotter and good form.'));
    }
    w.addEventListener('input', calc); r.addEventListener('input', calc); calc();
    return h('div', { class: 'card stack' }, h('h3', null, 'One-rep max'),
      h('p', { class: 'muted' }, 'Estimate your max from a set you have done, and see working weights.'),
      h('div', { class: 'row gap' }, h('label', { class: 'field grow' }, h('span', { class: 'lbl' }, 'Weight'), w), h('label', { class: 'field grow' }, h('span', { class: 'lbl' }, 'Reps'), r)), out);
  }
  F.views.tools = function () {
    var unit = (F.store.get().profile.units || {}).w || 'kg';
    return h('div', { class: 'stack lg' }, F.pageHead('Tools', 'Handy calculators for the gym', function () { F.go('home'); }), plateCalc(unit), oneRm(unit));
  };

  /* ---------- weekly review (progress screen) ---------- */
  F.reviewCard = function () {
    var st = F.store.get();
    var body = h('div', { class: 'review-txt' }, st.review ? st.review.text : '');
    var note = h('div', { class: 'error', hidden: true, role: 'alert' });
    var stop = h('button', { class: 'btn small', hidden: true }, 'Stop');
    var go = h('button', { class: 'btn primary small' }, F.icon('chat', 16), st.review ? 'New review' : 'Write my weekly review');
    var ctl = null;
    go.onclick = async function () {
      var sample = await F.getSample();
      if (!sample) { note.textContent = 'The weekly review needs the AI, which is not available right now.'; note.hidden = false; return; }
      note.hidden = true; go.disabled = true; stop.hidden = false; body.textContent = 'Reading your week...';
      ctl = new AbortController();
      try {
        var r = await sample(F.ai.reviewInput(), { cache: false, modelTier: 'default', signal: ctl.signal, onText: function (u) { body.textContent = u.text; } });
        var text = (r.text || '').trim().slice(0, 3000);
        F.commit(function (s) { s.review = { ts: Date.now(), text: text }; });
        body.textContent = text;
      } catch (e) {
        body.textContent = (F.store.get().review && F.store.get().review.text) || '';
        if (e && e.code !== 'cancelled') { note.textContent = F.aiErrorText(e); note.hidden = false; }
      } finally { go.disabled = false; stop.hidden = true; go.lastChild.textContent = 'New review'; }
    };
    stop.onclick = function () { if (ctl) ctl.abort(); };
    return h('div', { class: 'card stack' }, h('h3', null, 'Weekly review'),
      h('p', { class: 'muted' }, 'Your coach looks at the last 7 days of your own data. General guidance, not medical advice.'),
      body, st.review ? h('p', { class: 'muted small' }, 'Written ' + F.fmtDate(st.review.ts)) : null, note, h('div', { class: 'row gap' }, go, stop));
  };
})();
