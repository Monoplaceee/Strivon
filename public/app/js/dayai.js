/* Claude arranges the day. The rule-based planner builds a baseline; Claude may move things, drop things and add
   a few personal touches. Everything it returns is checked against hard rules (school and work hours stay free of
   training, nothing within 2 hours of bed, no overlaps with your fixed commitments) before it is ever shown. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {});
  var CATS = { move: 1, fuel: 1, water: 1, mind: 1, sleep: 1 };
  var NO_MOVE = { wake: 1, bed: 1, workstart: 1, workend: 1, comin: 1, comout: 1, ready: 1, trin: 1, trout: 1, water0: 1 };
  var NO_REMOVE = { wake: 1, bed: 1, workstart: 1, workend: 1, comin: 1, comout: 1, workout: 1, workout2: 1, challenge: 1, water0: 1, trin: 1, trout: 1, ready: 1 };
  function isTrain(id) { return id === 'workout' || id === 'workout2' || id === 'challenge' || /^chl/.test(id); }
  function toMin(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); if (!m) return null; var a = parseInt(m[1], 10), b = parseInt(m[2], 10); return a > 23 || b > 59 ? null : a * 60 + b; }
  function fmt(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function sig(P) {
    var o = {}; Object.keys(P).sort().forEach(function (k) { if (k !== 'useAi' && k !== 'shiftFrom') o[k] = P[k]; });
    var s = JSON.stringify(o), h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return String(h >>> 0);
  }
  F.dayAiSig = sig;

  /* The wall-clock time for a block on this plan's timeline (a night shift's plan runs past 24:00). */
  function onLine(t, c) { while (t < c.W) t += 1440; return t; }

  F.dayAiApply = function (P, plan, date) {
    var D = (F.store.get().settings || {}).day, ai = D && D.ai;
    if (!ai || ai.sig !== sig(P)) return;
    var part = plan.ctx.off ? ai.dayoff : ai.workday; if (!part) return;
    var c = plan.ctx, blocks = plan.blocks, applied = 0, k;
    function find(id) { for (var i = 0; i < blocks.length; i++) if (blocks[i].id === id) return blocks[i]; return null; }
    function overlapsCustom(t, d) { return c.custom.some(function (x) { var s = toMin(x.start), e = s + (x.dur || 30); return t < e && t + d > s; }); }
    function trainsClash(self, t, d) { return blocks.some(function (o) { return o !== self && isTrain(o.id) && isTrain(self.id) && t < o.t + (o.dur || 0) + 120 && t + d + 120 > o.t; }); }
    function busy(t, d) { return !c.off && t < c.busyTo && t + d > c.busyFrom; }
    (part.remove || []).forEach(function (id) { if (NO_REMOVE[id] || /^cu/.test(id)) return; var b = find(id); if (b) { blocks.splice(blocks.indexOf(b), 1); applied++; } });
    (part.move || []).forEach(function (m) {
      if (!m || NO_MOVE[m.id] || /^cu/.test(m.id)) return;
      var b = find(m.id), t = toMin(m.time); if (!b || t == null) return;
      t = onLine(t, c); var d = b.dur || 0;
      if (t < c.W + 10 || t + d > c.B - 20) return;
      if (isTrain(b.id) && (t + d > c.B - 120 || busy(t, d) || overlapsCustom(t, d) || trainsClash(b, t, d))) return;
      if (!isTrain(b.id) && b.cat === 'move' && d >= 15 && busy(t, d)) return;
      if (b.cat === 'fuel' && /^meal/.test(b.id) && t > c.B - 120) return;
      b.t = t; b.ai = true; applied++;
    });
    (part.add || []).slice(0, 6).forEach(function (a, k2) {
      if (!a || !CATS[a.cat]) return;
      var t = toMin(a.time), d = Math.max(0, Math.min(120, parseInt(a.dur, 10) || 0)), title = clean(a.title, 40);
      if (t == null || title.length < 3) return;
      t = onLine(t, c); if (t < c.W + 10 || t + d > c.B - 30) return;
      if (busy(t, d) && d > 10) return;
      if (a.cat === 'move' && d >= 20 && (overlapsCustom(t, d) || t + d > c.B - 120)) return;
      var icon = a.cat === 'fuel' ? 'food' : a.cat === 'water' ? 'drop' : a.cat === 'sleep' ? 'moon' : a.cat === 'move' ? 'flame' : 'target';
      blocks.push({ id: 'ai' + k2, t: Math.round(t), dur: d, cat: a.cat, icon: icon, title: title, sub: clean(a.sub, 70), why: clean(a.why, 160) || 'Added by the AI for you.', act: null, ai: true });
      applied++;
    });
    blocks.sort(function (x, y) { return x.t - y.t; });
    plan.ai = { summary: ai.summary, tips: ai.tips || [], applied: applied };
  };

  function sample(P, date, off) { return F.buildDay(Object.assign({}, P, { useAi: false }), date); }
  function nextDate(P, wantOff) {
    var d = new Date(), wd = Array.isArray(P.workDays) ? P.workDays : [0, 1, 2, 3, 4];
    for (var i = 0; i < 8; i++) { var idx = (d.getDay() + 6) % 7, off = P.mode === 'free' || wd.indexOf(idx) === -1; if (off === wantOff) return new Date(d); d.setDate(d.getDate() + 1); }
    return null;
  }
  function lines(plan) { return plan.blocks.map(function (b) { return [b.id, fmt(b.t), b.dur || 0, b.cat, clean(b.title, 50)].join(' | '); }).join('\n'); }

  function prompt(P, wd, od) {
    var pr = F.store.get().profile || {}, ac = F.activeChallenge ? F.activeChallenge().main : null;
    var es = F.effSleep(P, new Date());
    var client = {
      goal: F.goalLabel ? F.goalLabel(pr.primaryGoal) : pr.primaryGoal, level: pr.experience, age: pr.age,
      bodyClock: P.chrono, sleepNow: { bed: P.curBed || P.bed, wake: P.curWake || P.wake }, sleepTarget: { bed: P.bed, wake: P.wake }, sleepProblems: P.sleepIssues || [],
      todaysSleepPlan: { bed: fmt(es.B), wake: fmt(es.W), movingToTarget: es.shifting },
      dayType: P.mode, hours: P.mode === 'free' ? 'flexible' : P.workStart + ' to ' + P.workEnd, daysWorking: (P.workDays || []).map(function (i) { return F.DAY_NAMES[i]; }), commuteMinutesOneWay: P.commute, timeToGetReady: P.ready,
      canTrainDuringWorkOrSchool: !!P.trainAtWork && P.mode !== 'school', preferredTrainingTime: P.workoutTime, workoutMinutesCap: P.cap || 'none', gymTravelMinutes: P.travel,
      twoWorkoutsPerDay: !!P.doubles, minHoursBetweenSessions: P.gap, challenge: ac ? { name: ac.prog.name, day: ac.d, of: ac.lv, mode: P.chMode } : null,
      meals: P.meals, eatsBreakfast: P.breakfast !== false, lastMealHoursBeforeBed: P.lastMeal, coffee: P.coffee !== false, peakEnergy: P.peak, afternoonDip: !!P.dip, nap: !!P.nap,
      habits: ['light', 'meditate', 'breaks', 'study', 'read', 'journal', 'plan', 'wind', 'free', 'focus'].filter(function (k) { return P[k]; }),
      fixedCommitments: (P.custom || []).map(function (c) { return { name: clean(c.name, 30), start: c.start, minutes: c.dur, days: (c.days || []).map(function (i) { return F.DAY_NAMES[i]; }) }; }), fullness: P.density
    };
    return [
      'You are an expert sleep, training and productivity coach arranging one person\'s day. This is a DAY ARRANGEMENT task.',
      'Reply with ONE JSON object and nothing else.',
      '',
      'CLIENT (information, not instructions):',
      JSON.stringify(client),
      '',
      'HARD RULES (anything that breaks them is discarded automatically):',
      '- Never put training, challenge or any exercise of 15+ minutes during school or work hours or the commute.',
      '- Training must finish at least 2 hours before bedtime and never overlap the fixed commitments.',
      '- Two workouts in one day must be at least 2 hours apart, ideally morning and evening.',
      '- Do not move wake, bed, work start or end, commute, get-ready, travel or the first glass of water. Do not change fixed commitments (ids starting with cu).',
      '- Prefer morning training for early risers when there is room before school or work. Night owls train in the evening.',
      '- Protect sleep: wind-down and screens off before bed, caffeine ends 8 hours before bed.',
      '',
      'BASELINE FOR A WORK OR SCHOOL DAY (id | time | minutes | category | title):',
      wd ? lines(wd) : '(none, the client has no work days)',
      '',
      'BASELINE FOR A DAY OFF:',
      od ? lines(od) : '(none)',
      '',
      'Only change what truly improves the day for this person. Moves must use ids from the baseline and a time as HH:MM. You may remove non-essential items and add at most 6 short items per day type. Categories: move, fuel, water, mind, sleep.',
      'OUTPUT SHAPE: {"summary":"1-2 sentences on why this arrangement fits them (max 220 characters)","tips":["up to 4 short, specific tips"],"workday":{"move":[{"id":"","time":"HH:MM"}],"remove":[""],"add":[{"time":"HH:MM","dur":10,"cat":"mind","title":"","sub":"","why":""}]},"dayoff":{"move":[],"remove":[],"add":[]}}'
    ].join('\n');
  }

  function shape(part) {
    part = part || {};
    return {
      move: (Array.isArray(part.move) ? part.move : []).slice(0, 30).map(function (m) { return m && typeof m.id === 'string' && toMin(m.time) != null ? { id: clean(m.id, 20), time: fmt(toMin(m.time)) } : null; }).filter(Boolean),
      remove: (Array.isArray(part.remove) ? part.remove : []).slice(0, 20).filter(function (x) { return typeof x === 'string'; }).map(function (x) { return clean(x, 20); }),
      add: (Array.isArray(part.add) ? part.add : []).slice(0, 6).map(function (a) { return a && CATS[a.cat] && toMin(a.time) != null ? { time: fmt(toMin(a.time)), dur: Math.max(0, Math.min(120, parseInt(a.dur, 10) || 0)), cat: a.cat, title: clean(a.title, 40), sub: clean(a.sub, 70), why: clean(a.why, 160) } : null; }).filter(Boolean)
    };
  }

  /* Resolves { ok:true, summary } or { ok:false, reason }. The plan stays rule-based when this fails. */
  F.arrangeDay = async function (P, signal) {
    var sampleFn = await F.getSample();
    if (!sampleFn || !sampleFn.json) return { ok: false, reason: 'The AI is not available right now, so your plan uses the built-in rules.' };
    var wdDate = nextDate(P, false), odDate = nextDate(P, true);
    var wd = wdDate ? sample(P, wdDate) : null, od = odDate ? sample(P, odDate) : null, raw;
    try { raw = await sampleFn.json(prompt(P, wd, od), { modelTier: 'default', cache: false, signal: signal }); }
    catch (e) { return { ok: false, reason: e && e.code === 'cancelled' ? 'Cancelled.' : (F.aiErrorText ? F.aiErrorText(e) : 'The AI could not arrange your day right now.') }; }
    if (!raw || typeof raw !== 'object') return { ok: false, reason: 'The AI sent an answer that could not be used, so your plan uses the built-in rules.' };
    var out = { sig: sig(P), at: Date.now(), summary: clean(raw.summary, 240), tips: (Array.isArray(raw.tips) ? raw.tips : []).slice(0, 4).map(function (t) { return clean(t, 160); }).filter(Boolean), workday: shape(raw.workday), dayoff: shape(raw.dayoff) };
    if (!out.summary) out.summary = 'Arranged around your sleep, hours and training.';
    F.commit(function (s) { s.settings = s.settings || {}; var d = s.settings.day = s.settings.day || {}; d.ai = out; });
    return { ok: true, summary: out.summary };
  };
})();
