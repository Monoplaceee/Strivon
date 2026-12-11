/* AI coach chat. Claude sees the person's saved profile, program, recent workouts and
   measurements (built fresh on every message) plus fixed safety rules. The conversation is
   saved with the rest of the account so it is there on the next visit.
   The Coach tab also holds quick guides that work without AI. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  var TOPICS = [
    ['Training', 'dumbbell', ['Walk me through today\'s workout step by step.', 'I missed a workout. How should I adjust my week?', 'How do I know when to add weight?', 'How can I improve my weakest lift?', 'Is my program balanced? What would you change?']],
    ['Food', 'food', ['What can I eat today to hit my targets?', 'Give me 3 high-protein snacks that are cheap.', 'How should I eat before and after training?', 'I ate too much yesterday. What now?', 'Build a quick meal from what I have at home.']],
    ['Recovery', 'moon', ['I feel sore and tired. Should I train today?', 'How can I sleep better this week?', 'What should I do on rest days?', 'Give me a 5 minute mobility routine for my goals.']],
    ['Progress', 'chart', ['Why might my progress have slowed down?', 'Review my last 2 weeks of training.', 'How fast should I expect results?', 'Help me set a realistic goal for the next month.']],
    ['Mindset', 'bolt', ['I have no motivation today. Help.', 'How do I build the habit and not quit?', 'Give me a plan for a busy week with only 3 short workouts.']]
  ];
  var FOLLOW = ['Explain it simpler', 'Give me a step-by-step plan', 'Why is that?', 'What should I do today?'];

  var GUIDES = [
    ['Progressive overload in 30 seconds', 'Your body only grows or gets fitter when the work gets slightly harder over time. When you can finish every set of an exercise at the top of the rep range with good form, add a little weight next time (about 2.5 kg or 5 lb). If you cannot add weight, add a rep or a set instead. Slow, steady jumps beat big jumps.'],
    ['I missed a workout. Now what?', 'Do not double up. Just do the next planned session. If you missed one in a week, that is fine: one missed session barely changes your results. If you missed a whole week, start again at about 80% of your last weights and build back over a week.'],
    ['How much protein do I need?', 'A solid target for most people who train is about 1.6 to 2.2 g per kg of body weight per day, spread over 3 to 4 meals. Your exact target is on the Nutrition screen. Eating a bit under it is still far better than skipping it.'],
    ['Sore muscles: train or rest?', 'Mild soreness is normal and you can train. Train different muscles if one area is very sore. Sharp, sudden or joint pain is different: stop that exercise and see a doctor or physiotherapist if it lasts.'],
    ['A 10 minute form checklist', 'Before each set: feet set and stable, core tight, shoulders down, a controlled lowering phase (2 to 3 seconds), full range you can control, and stop 1 to 3 reps before failure on most sets. Film one set a week from the side to spot form drift.'],
    ['Sleep and results', 'Muscle repair and hunger hormones depend on sleep. Aim for 7 to 9 hours, keep a steady wake time, stop caffeine 8 hours before bed and dim lights an hour before. The Recharge tab has a 7-night plan.']
  ];

  /* ---------- tiny markdown: **bold**, `code`, bullets, numbers, headings ---------- */
  function inline(text) {
    var out = [], re = /(\*\*[^*]+\*\*|`[^`]+`)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push(m[0].charAt(0) === '*' ? h('strong', null, m[0].slice(2, -2)) : h('code', null, m[0].slice(1, -1)));
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }
  function md(text) {
    var root = h('div', { class: 'md' }), list = null, kind = null, para = [];
    function flushPara() { if (para.length) { var p = h('p', null); para.forEach(function (l, i) { if (i) p.appendChild(document.createElement('br')); inline(l).forEach(function (n) { p.appendChild(typeof n === 'string' ? document.createTextNode(n) : n); }); }); root.appendChild(p); para = []; } }
    function flushList() { list = null; kind = null; }
    String(text || '').split('\n').forEach(function (line) {
      var b = /^\s*(?:[-*•])\s+(.*)$/.exec(line), n = /^\s*\d+[.)]\s+(.*)$/.exec(line), hd = /^#{1,4}\s+(.*)$/.exec(line);
      if (b || n) {
        flushPara(); var k = b ? 'ul' : 'ol';
        if (kind !== k) { list = h(k); root.appendChild(list); kind = k; }
        var li = h('li', null); inline((b || n)[1]).forEach(function (x) { li.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); list.appendChild(li);
      } else if (hd) { flushPara(); flushList(); root.appendChild(h('h4', null, hd[1].replace(/\*\*/g, ''))); }
      else if (!line.trim()) { flushPara(); flushList(); }
      else { flushList(); para.push(line); }
    });
    flushPara();
    return root;
  }
  function timeOf(ts) { if (!ts) return ''; var d = new Date(ts); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
  function copyText(t) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { F.toast('Copied.'); }, function () { F.toast('Could not copy.'); }); return; } } catch (e) { /* fall through */ }
    F.toast('Press and hold the text to copy it.');
  }

  F.views.coach = function () {
    var st = F.store.get(), p = st.profile || {};
    var root = h('div', { class: 'coach' });
    var list = h('div', { class: 'msgs', 'aria-live': 'polite' });
    var input = h('textarea', { id: 'coach-input', rows: 1, maxlength: 1500, placeholder: 'Ask about your training, form or food', 'aria-label': 'Message to your coach' });
    var send = h('button', { class: 'btn primary coach-send', type: 'button', 'aria-label': 'Send' }, F.icon('play', 18), h('span', null, 'Send'));
    var stop = h('button', { class: 'btn', type: 'button', hidden: true }, 'Stop');
    var count = h('span', { class: 'muted small coach-count', hidden: true });
    var note = h('div', { class: 'error', role: 'alert', hidden: true });
    var ctl = null, busy = false, topic = 0;

    /* header with live context */
    var todayW = st.program ? st.program.workouts.filter(function (w) { return w.dayIdx === F.todayIdx(); })[0] : null;
    var focus = todayW ? 'Today: ' + todayW.name : st.program ? 'Rest day today' : 'No plan yet';
    root.appendChild(h('div', { class: 'card coach-head' },
      h('span', { class: 'coach-av' }, F.logoMark ? F.logoMark() : F.icon('chat', 22)),
      h('div', { class: 'grow stack tight' },
        h('div', { class: 'row gap center wrap' }, h('h1', { class: 'coach-title' }, 'Coach'), h('span', { class: 'pill good coach-live' }, h('i', { class: 'live-dot' }), 'Online')),
        h('p', { class: 'muted small' }, 'Knows your goal, schedule, equipment and logged workouts.'),
        h('div', { class: 'row gap wrap coach-ctx' },
          h('span', { class: 'pill accent' }, F.goalLabel(p.primaryGoal)), h('span', { class: 'pill' }, focus),
          F.dayStreak ? h('span', { class: 'pill' }, F.dayStreak() + ' day streak') : null))));

    root.appendChild(list);
    root.appendChild(note);

    function bubble(m, idx) {
      var isUser = m.role === 'user';
      var body = isUser ? h('div', { class: 'txt' }, m.content) : h('div', { class: 'txt' }, md(m.content));
      var meta = h('div', { class: 'who' }, h('span', null, isUser ? 'You' : 'Coach'), h('span', { class: 'when' }, timeOf(m.ts)));
      var el = h('div', { class: 'msg ' + m.role }, meta, body);
      if (!isUser && m.content && m.content !== 'Thinking...') el.appendChild(h('div', { class: 'msg-actions' }, h('button', { class: 'link-btn small', onclick: function () { copyText(m.content); } }, 'Copy')));
      return el;
    }
    function typing() {
      return h('div', { class: 'msg assistant typing', 'aria-label': 'Coach is typing' }, h('div', { class: 'who' }, h('span', null, 'Coach')), h('div', { class: 'dots' }, h('i'), h('i'), h('i')));
    }
    function prompts() {
      var t = TOPICS[topic];
      return h('div', { class: 'card stack coach-start' },
        h('h3', null, 'What do you want help with?'),
        h('div', { class: 'row gap wrap coach-topics', role: 'tablist' }, TOPICS.map(function (x, i) {
          return h('button', { class: 'chip' + (i === topic ? ' on' : ''), role: 'tab', 'aria-selected': i === topic ? 'true' : 'false', onclick: function () { topic = i; paint(); } }, F.icon(x[1], 16), x[0]);
        })),
        h('div', { class: 'stack tight' }, t[2].map(function (q, i) {
          return h('button', { class: 'coach-q', style: 'animation-delay:' + i * 0.05 + 's', onclick: function () { input.value = q; grow(); ask(); } }, h('span', null, q), F.icon('play', 14));
        })));
    }
    function guides() {
      return h('div', { class: 'card stack coach-guides' }, h('div', null, h('p', { class: 'eyebrow' }, 'Quick guides'), h('h3', null, 'Answers that work without AI')),
        h('div', { class: 'stack tight' }, GUIDES.map(function (g) { return h('details', { class: 'guide' }, h('summary', null, g[0]), h('p', { class: 'muted' }, g[1])); })));
    }
    function paint() {
      list.innerHTML = '';
      var msgs = F.store.get().coach;
      if (!msgs.length) { list.appendChild(prompts()); list.appendChild(guides()); }
      msgs.forEach(function (m, i) { list.appendChild(bubble(m, i)); });
      if (msgs.length && !busy && msgs[msgs.length - 1].role === 'assistant') {
        list.appendChild(h('div', { class: 'row gap wrap coach-follow' }, FOLLOW.map(function (q) { return h('button', { class: 'chip small', onclick: function () { input.value = q; grow(); ask(); } }, q); })));
      }
    }
    function grow() { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; var n = input.value.length; count.hidden = n < 1200; count.textContent = n + ' / 1500'; }
    input.addEventListener('input', grow);

    async function ask() {
      var text = input.value.trim().slice(0, 1500);
      if (!text || busy) return;
      var sample = await F.getSample();
      if (!sample) { note.hidden = false; note.textContent = 'The coach needs the AI, which is not available right now. The quick guides still work.'; return; }
      note.hidden = true;
      busy = true; send.disabled = true; stop.hidden = false;
      input.value = ''; grow();
      var msgs = F.store.get().coach;
      msgs.push({ role: 'user', content: text, ts: Date.now() });
      paint();
      var live = typing();
      list.appendChild(live);
      live.scrollIntoView({ block: 'end' });
      ctl = new AbortController();
      var holder = null;
      try {
        var r = await sample(F.ai.coachInput(msgs), { cache: false, modelTier: 'default', signal: ctl.signal, onText: function (u) {
          if (!u.text) return;
          if (!holder) { live.remove(); live = bubble({ role: 'assistant', content: '', ts: Date.now() }); list.appendChild(live); holder = live.querySelector('.txt'); }
          holder.textContent = ''; holder.appendChild(md(u.text)); live.scrollIntoView({ block: 'end' });
        } });
        msgs.push({ role: 'assistant', content: r.text + (r.truncated ? '\n\n(The answer was cut short. Ask me to continue.)' : ''), ts: Date.now() });
      } catch (e) {
        if (e && e.text && e.code !== 'refused') msgs.push({ role: 'assistant', content: e.text + '\n\n(Interrupted.)', ts: Date.now() });
        else if (e && e.code !== 'cancelled') { note.hidden = false; note.textContent = F.aiErrorText(e); }
        if (e && e.code === 'cancelled' && !(e.text)) { msgs.pop(); input.value = text; grow(); }
      } finally {
        while (msgs.length > 60) msgs.shift();
        var total = 0; for (var i = msgs.length - 1; i >= 0; i--) { total += msgs[i].content.length; if (total > 90000) { msgs.splice(0, i + 1); break; } }
        F.commit(function () { /* conversation saved with the account */ });
        busy = false; send.disabled = false; stop.hidden = true;
        paint();
        var last = list.lastChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'end' });
        if (F.checkBadges) F.checkBadges();
      }
    }
    send.onclick = ask;
    stop.onclick = function () { if (ctl) ctl.abort(); };
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ask(); } });

    root.appendChild(h('div', { class: 'composer card stack' },
      h('div', { class: 'row gap end composer-row' }, input, send),
      h('div', { class: 'row gap between wrap center' },
        h('button', { class: 'btn small ghost', type: 'button', onclick: function () {
          if (!F.store.get().coach.length) return;
          F.confirmSheet('Clear this conversation?', 'The messages are deleted from your account.', 'Clear', function () { F.commit(function (s) { s.coach = []; }, 'Conversation cleared.'); paint(); }, true);
        } }, 'Clear conversation'), count, stop),
      h('details', { class: 'coach-legal' }, h('summary', null, 'Safety and privacy'),
        h('p', { class: 'muted small coach-note' }, 'The app\'s owner can read coach conversations to stop misuse. Copies are kept up to 30 days. See the terms.'),
        h('p', { class: 'muted small' }, 'General guidance, not medical advice. For pain, injury or health concerns, see a doctor or physiotherapist.'))));
    paint();
    root._cleanup = function () { if (ctl) ctl.abort(); };
    return root;
  };
})();
