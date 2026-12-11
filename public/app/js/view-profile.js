/* Profile: edit everything entered in onboarding, back up or restore data, delete data.
   Saving never touches workout history. If a change affects the plan, the user is
   offered a rebuild instead of it happening silently. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  var SECTIONS = [
    { key: 'basic', title: 'About you', form: 'formBasic' },
    { key: 'fitness', title: 'Fitness test', form: 'formFitness' },
    { key: 'goals', title: 'Goals and priorities', form: 'formGoals' },
    { key: 'equipment', title: 'Equipment', form: 'formEquipment' },
    { key: 'schedule', title: 'Schedule and preferences', form: 'formSchedule' },
    { key: 'nutrition', title: 'Nutrition preferences', form: 'formNutrition' }
  ];

  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function changedAreas(oldP, d) {
    var plan = ['equipment', 'days', 'duration', 'splitPref', 'limits', 'dislikes', 'experience', 'primaryGoal', 'priority', 'age', 'fit'];
    var program = plan.some(function (k) { return !same(oldP[k], d[k]); });
    var mealKeys = ['nutrition', 'weightKg', 'heightCm', 'age', 'sex', 'primaryGoal', 'days'];
    var meals = mealKeys.some(function (k) { return !same(oldP[k], d[k]); });
    return { program: program, meals: meals };
  }

  F.views.settings = function (params) {
    var st = F.store.get();
    var draft = JSON.parse(JSON.stringify(st.profile));
    if (!draft.nutrition) draft.nutrition = F.defaultDraft().nutrition;
    if (!draft.fit) draft.fit = F.defaultFit();
    var root = h('div', { class: 'stack lg' });
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    root.appendChild(F.pageHead('Settings', 'Account, look and feel, and your information', function () { F.go('profile'); }));

    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Account'),
      h('div', { class: 'kv' }, h('span', null, 'Login email'), h('strong', null, F.auth.email() || 'Not set up')),
      h('div', { class: 'kv' }, h('span', null, 'Name'), h('strong', null, (F.account && F.account.name) || 'Not set')),
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn', onclick: function () { F.sheet('Change password', F.resetPasswordBox()); } }, 'Change password'),
        F.auth.hasAccount() ? h('button', { class: 'btn ghost', onclick: function () { F.confirmSheet('Log out?', 'You will need your email and password to get back in. Your data stays saved.', 'Log out', function () { F.auth.logOut(); }); } }, F.icon('logout', 18), 'Log out') : null)));
    var needAI = [];
    if (!st.program || st.program.source !== 'ai') needAI.push('workout program');
    if (!st.mealPlan || st.mealPlan.source !== 'ai') needAI.push('meal plan');
    if (needAI.length) root.appendChild(h('div', { class: 'card stack ai-card' }, h('p', { class: 'eyebrow' }, 'Your plan'), h('h3', null, 'Get your AI-designed plan'),
      h('p', { class: 'muted' }, 'Your ' + needAI.join(' and ') + (needAI.length > 1 ? ' were' : ' was') + ' built by the rule-based builder, because the AI was not available when you set up. It follows your answers, but the AI can design it more closely around you.'),
      h('div', null, h('button', { class: 'btn primary', id: 'build-ai', onclick: function () {
        F.go('generating', { program: !st.program || st.program.source !== 'ai', meals: !st.mealPlan || st.mealPlan.source !== 'ai' });
      } }, F.icon('bolt', 18), 'Build my plan with AI')),
      h('p', { class: 'muted small' }, 'Your workout history stays as it is. This button disappears once AI has designed your plan.')));
    var iconImg = h('img', { class: 'app-icon-img', alt: 'STRIVON app icon', width: 120, height: 120 });
    function loadIcon() { if (F.iconsReady && F.iconsReady.big) iconImg.src = F.iconsReady.big; else setTimeout(function () { if (iconImg.isConnected) loadIcon(); }, 400); }
    loadIcon();
    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Put STRIVON on your home screen'),
      h('div', { class: 'row gap center' }, iconImg, h('p', { class: 'muted small grow' }, 'This is the STRIVON icon. Press and hold it to save it to your photos.')),
      h('ol', { class: 'ch-list' },
        h('li', null, h('span', null, 'iPhone: open this page in Safari, tap Share, then Add to Home Screen.')),
        h('li', null, h('span', null, 'Android: open it in Chrome, tap the menu, then Add to Home screen or Install app.')),
        h('li', null, h('span', null, 'If the shortcut shows a plain icon, the page host chose it. On iPhone you can pick this saved image as the icon using the Shortcuts app (Open URL, then Add to Home Screen).'))),
      h('p', { class: 'muted small' }, 'Phones decide the icon from the page they add. STRIVON sets its icon, but when it is shown inside another site the phone may use that site\'s icon instead.')));
    if (F.admin && F.admin.isOwner() && F.views.admin) {
      root.appendChild(h('div', { class: 'card stack owner-card' }, h('h3', null, 'Owner tools'),
        h('p', { class: 'muted' }, 'You own this app. See every account, read coach chats, decide appeals, and ban (for a time or for good) anyone who breaks the terms.'),
        h('div', { id: 'owner-appeals', class: 'notice', hidden: true }),
        h('div', null, h('button', { class: 'btn primary', id: 'open-admin', onclick: function () { F.go('admin', { fresh: true }); } }, F.icon('user', 18), 'Open admin panel'))));
      F.admin.load().then(function () { var n = F.admin.pendingAppeals().length, el = document.getElementById('owner-appeals'); if (el && n) { el.textContent = n + (n === 1 ? ' appeal is' : ' appeals are') + ' waiting for your decision.'; el.hidden = false; } }, function () { /* ignore */ });
    }
    if (F.push) root.appendChild(h('div', { class: 'card stack' }, F.push.card(false)));
    root.appendChild(h('div', { class: 'card stack' }, h('h3', null, 'Look and feel'),
      h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'Appearance'), F.modePicker()),
      h('div', { class: 'stack tight' }, h('span', { class: 'lbl' }, 'Accent colour'), F.themePicker()),
      h('label', { class: 'check' }, h('input', { id: 'pref-sound', type: 'checkbox', checked: !(st.settings && st.settings.sound === false), onchange: function (ev) { var on = ev.target.checked; F.commit(function (s) { s.settings = s.settings || {}; s.settings.sound = on; }); if (on && F.beep) F.beep(); } }), h('span', null, 'Sounds (taps, sets, rest countdown, celebrations)')),
      h('label', { class: 'check' }, h('input', { id: 'pref-haptics', type: 'checkbox', checked: !(st.settings && st.settings.haptics === false), onchange: function (ev) { var on = ev.target.checked; F.commit(function (s) { s.settings = s.settings || {}; s.settings.haptics = on; }); if (on && navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* optional */ } } } }), h('span', null, 'Vibration on supported phones')),
      h('button', { class: 'btn small', type: 'button', onclick: function () { if (F.sfx) { F.sfx('finish'); } } }, F.icon('play', 16), 'Play a test sound')));
    root.appendChild(h('p', { class: 'eyebrow' }, 'Your information'));
    var open = (params && params.open) || null;
    SECTIONS.forEach(function (s) {
      root.appendChild(h('details', { class: 'card fold section', open: open === s.key || (!open && false) },
        h('summary', null, s.title), h('div', { class: 'pad-top' }, F[s.form](draft))));
    });

    root.appendChild(err);
    root.appendChild(h('div', { class: 'stack sticky-actions' },
      h('button', { class: 'btn primary big', onclick: save }, 'Save changes')));

    function save() {
      var order = ['basic', 'goals', 'schedule'];
      if (draft.fit && (draft.fit.pushups != null || draft.fit.squats != null || draft.fit.situps != null || draft.fit.plankSec != null)) order.splice(1, 0, 'fitness');
      for (var i = 0; i < order.length; i++) {
        var m = F.validate[order[i]](draft);
        if (m) { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center' }); return; }
      }
      err.hidden = true;
      var old = st.profile;
      var next = F.finalizeProfile(draft);
      var ch = changedAreas(old, next);
      var ok = F.commit(function (s) { s.profile = next; }, 'Profile saved.');
      if (!ok) return;
      if (!ch.program && !ch.meals) return;
      var what = ch.program && ch.meals ? 'workout plan and meal plan' : ch.program ? 'workout plan' : 'meal plan';
      F.confirmSheet('Update your ' + what + '?', 'You changed details that affect your ' + what + '. Rebuild it now so it matches. Your logged workouts stay exactly as they are.', 'Rebuild', function () {
        F.go('generating', { program: ch.program, meals: ch.meals });
      });
    }

    /* data and privacy */
    var backupOut = h('textarea', { id: 'backup-text', rows: 5, readonly: true, hidden: true });
    root.appendChild(h('div', { class: 'card stack' },
      h('h3', null, 'Data and privacy'),
      h('p', { class: 'muted' }, 'Your data is saved to your account in this app\'s private database. Your workouts, meals, measurements and injury notes can be read only by you. The app\'s owner can see a short account summary (login email, name, age, sex if given, height, weight, goal, experience, fitness test results, training days, join date, last active, workout count, level and streak), can read your AI coach conversations (a copy is kept up to 30 days, even if you clear the chat) to stop misuse, and can ban accounts that break the terms. Your meals, workouts, measurements and injury notes stay private. Your answers are sent to Google\'s Gemini AI only when you build a plan, ask the coach or write a review. Progress photos are not stored.'),
      h('button', { class: 'link-btn', onclick: F.showTerms }, 'Read the terms of use'),
      h('div', { class: 'row gap wrap' },
        h('button', { class: 'btn', onclick: function () {
          backupOut.value = F.store.exportJson(); backupOut.hidden = false; backupOut.select();
          var done = function () { F.toast('Backup copied. Paste it into a note or message to yourself.'); };
          try { navigator.clipboard.writeText(backupOut.value).then(done, function () { F.toast('Select the text below and copy it.'); }); } catch (e) { F.toast('Select the text below and copy it.'); }
        } }, 'Back up your data'),
        h('button', { class: 'btn ghost', onclick: function () { F.sheet('Restore a backup', F.restoreBox(function () { F.go('home'); })); } }, 'Restore a backup')),
      backupOut,
      h('p', { class: 'muted small' }, 'Reminders and push notifications are not available in this version.')));

    root.appendChild(h('div', { class: 'card stack' },
      h('h3', null, 'Delete my data'),
      h('p', { class: 'muted' }, 'Removes your profile, plans, workout history, measurements, meals and coach conversation from the app, then takes you to the Account page where you can also delete the login itself. This cannot be undone.'),
      h('div', null, h('button', { class: 'btn danger', onclick: function () {
        F.confirmSheet('Delete everything?', 'This login, its profile, plans and all workout history will be erased. Make a backup first if you might want it back.', 'Delete everything', function () {
          F.store.reset(); F.store.flushAll().then(function () { return F.auth.deleteAccount(); }).then(function () { F.toast('Your data was deleted.'); }, function () { F.toast('Your data was deleted, but the login could not be removed. Try again.', 'error'); });
        }, true);
      } }, 'Delete all my data'))));

    root.appendChild(h('p', { class: 'muted small' }, 'STRIVON gives general training and nutrition guidance, not medical advice. Stop any exercise that causes sharp or lasting pain and speak to a doctor or physiotherapist.'));
    return root;
  };
})();
