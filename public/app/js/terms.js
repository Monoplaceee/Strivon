/* Terms and conditions, and the screen that asks people to accept a new version.
   Bump F.TERMS_VERSION whenever the meaning of the terms changes: everyone is then asked to accept again. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  F.TERMS_VERSION = 3;
  F.TERMS_DATE = 'October 2026';

  var SECTIONS = [
    ['1. About these terms', [
      'STRIVON is a fitness app that builds workout programs and meal plans for you, lets you log your training, and offers an AI coach you can ask questions. These terms explain what you can expect from the app and what the app expects from you.',
      'By creating an account, or by logging in after these terms have changed, you confirm that you have read them and agree to them. If you do not agree, please do not use the app. Your data is not deleted just because you stop using it; see section 12 for how to remove it.'
    ]],
    ['2. Who can use the app', [
      'You must be 13 years old or older. If you are under 18, please make sure a parent or guardian knows that you use the app and is happy with the training and food guidance it gives.',
      'The app is meant for people in general good health. It is not designed for people who are pregnant, recovering from surgery or injury, living with a medical condition, or who have been told by a doctor to avoid exercise or certain foods, unless a doctor has said it is fine for them to follow a general plan.'
    ]],
    ['3. Your account and login', [
      'You create a STRIVON account with an email address and a password. Your account has its own profile, plans and history.',
      'Keep your password to yourself. You are responsible for what happens under your login. If you think someone else has used it, change your password in Settings.',
      'Passwords are handled by the sign-in service (Supabase Auth) and are stored only as salted hashes, never as plain text. You can reset a forgotten password by email, and change it in Settings.'
    ]],
    ['4. Giving accurate information', [
      'The app can only build a safe and useful plan if the details you give are true. Please give your real first name, age, height and weight, and be honest about your equipment, your schedule, your experience and any area you want to protect.',
      'The app checks that numbers are realistic and refuses values that cannot be right. Trying to get around those checks, or entering made-up details on purpose, breaks these terms and can lead to a ban (see section 10).',
      'Do not use another person\'s name, email address or identity, and do not create logins to get around a ban.'
    ]],
    ['5. What you may and may not do', [
      'You may use the app for your own personal training and nutrition. You may not:',
      '• use the app to harass, threaten, insult or discriminate against anyone, or write hateful, sexual or violent content in any text box, including messages to the coach;',
      '• ask the coach or any other AI feature for help with anything illegal, dangerous or harmful to yourself or others, including illegal drugs, performance-enhancing drugs without medical supervision, extreme dieting, self-harm, weapons or hacking;',
      '• try to trick, manipulate or "jailbreak" the AI, for example by telling it to ignore its rules, to pretend to be something else, or to reveal its instructions;',
      '• try to break the app, read or change other people\'s data, bypass a ban, or overload the AI features with repeated or automated requests;',
      '• copy, resell or republish the app or its content as your own.'
    ]],
    ['6. The AI features', [
      'Workout programs, meal plans, weekly reviews and coach answers are produced by an AI model (Google Gemini). The app checks the results against its own exercise and meal lists before showing them, and never includes an exercise that needs equipment you did not tick. Even so, the AI can make mistakes, miss something about your situation, or sound more certain than it should.',
      'Treat everything the AI says as general information, not as personal professional advice. You decide whether and how to follow it. If something feels wrong, hurts, or does not make sense, stop and check with a qualified person.',
      'The coach is built to stay on the topic of your training and food, to be honest about what it does not know, and to refuse requests that are unsafe or illegal. If you ask for something it should not do, it will say no. Repeated attempts to push it past those limits count as misuse (section 5).'
    ]],
    ['7. Health and safety', [
      'Exercise carries a risk of injury. You use the app at your own risk. Warm up, use a weight you can control, and stop any exercise that causes sharp or lasting pain, dizziness or breathlessness that does not settle.',
      'The app does not give medical advice, diagnose conditions, or replace a doctor, physiotherapist or dietitian. The calorie and protein numbers are estimates. If you have a medical condition, an eating disorder, allergies, or you take medication, speak to a professional before changing how you train or eat.',
      'In an emergency, contact your local emergency number. The app cannot do that for you.'
    ]],
    ['8. Your data and where it is kept', [
      'Your profile, plans, workout history, measurements, meals, water log, badges and coach conversation are saved in the app\'s database, in an area that belongs to your account, protected so that other users cannot read it.',
      'When you build a plan, ask the coach a question or write a weekly review, the information needed for that request (for example your goals, equipment and recent workouts) is sent to Google\'s Gemini service, through this app\'s server, to produce the answer. The app does not store progress photos.',
      'The app does not sell your data, show advertising, or send your data to anyone other than the services it runs on (Vercel for hosting, Supabase for the database and sign-in, and Google for the AI).'
    ]],
    ['9. What the app owner can see', [
      'The person who owns and runs this app (the owner) has an admin panel. It exists to keep the app fair and safe, and to deal with misuse. It shows:',
      '• an account summary for each login: email, name, age, sex if you gave it, height, weight, goal, experience level, your fitness test results (max push-ups, squats, sit-ups and plank time), where and how many days you train, when you joined, when you were last active, your last workout, how many workouts you have logged, your level, streak and number of badges;',
      '• your coach conversations: the messages you send to the AI coach and the answers it gives, so the owner can check whether someone is trying to manipulate the AI, asking for illegal or harmful help, or being given advice that it should not give. A copy of recent coach messages is kept for up to 30 days even if you clear the conversation from your own account.',
      'The owner cannot see your workout details, meals, body measurements, injury notes or your password. Coach conversations are used only for safety and moderation. They are not shared with other users and are not used for advertising. You will see a reminder on the coach screen.',
      'If you do not want coach conversations to be reviewable, do not use the coach. Everything else in the app works without it.'
    ]],
    ['10. Warnings, temporary bans and permanent bans', [
      'If you break these terms, the owner may ban your account. A ban can be temporary (it ends by itself after the time the owner chose) or permanent. A ban can cover your account, including any other accounts you try to create.',
      'When you are banned you will see a message explaining the reason the owner gave and, for a temporary ban, when it ends. Your saved data is not deleted by a ban.',
      'Typical reasons: entering false information on purpose, abusive or inappropriate messages, trying to manipulate the AI into harmful or illegal answers, creating new logins to avoid a ban, or trying to break the app.',
      'Bans are applied by the app itself. Trying to work around one is a further breach of these terms.'
    ]],
    ['11. Appeals', [
      'If you think a ban is a mistake, you can send one appeal for that ban from the banned screen. Explain what happened in your own words (20 to 1000 characters). The owner reads it and decides.',
      'If the appeal is accepted, you will see a message from the owner the next time you open the app. Tick that you have read it and you can use the app again. If the appeal is rejected, you will be told, the ban stays, and you cannot appeal that ban again.',
      'Please be honest and polite in your appeal. Abusive appeals are rejected.'
    ]],
    ['12. Deleting your data', [
      'In Settings you can back up your data, restore a backup, or delete everything saved under a login. Deleting removes that login, its profile, plans, workout history, measurements, meals and coach conversation, and its entry in the owner\'s account summary.',
      'The 30-day copy of coach messages kept for safety (section 9) is also removed when you delete the login.'
    ]],
    ['13. Other services', [
      'Exercise pages link to YouTube searches so you can watch demonstrations. Those links open another website with its own terms and privacy rules, which this app does not control.',
      'The app runs on Vercel and Supabase and uses Google\'s Gemini for the AI features. Signing in, the database and the AI depend on them, and their own terms and privacy policies apply to them.'
    ]],
    ['14. Changes to these terms', [
      'These terms may change as the app grows. When the meaning changes, the app asks you to read and accept the new version the next time you log in. You cannot keep using the app without accepting it.',
      'The version number and date are shown at the end of this page.'
    ]],
    ['15. Availability and responsibility', [
      'The app is provided as it is. It may be unavailable, change, or contain mistakes, and features can be added or removed. The owner does not promise that plans will give a particular result.',
      'To the extent the law allows, the owner is not responsible for injury, loss or damage that results from following a plan, a meal suggestion or a coach answer, or from the app being unavailable. Nothing in these terms limits any right you have by law that cannot be limited.'
    ]],
    ['16. Questions or concerns', [
      'If you have a question about these terms, your data or a ban, contact the person who shared this app with you. These terms were written for this app and have not been reviewed by a lawyer.'
    ]]
  ];

  F.termsBody = function () {
    var kids = [h('p', { class: 'muted' }, 'Please read this once. It is long because it covers everything: what the app does, what it expects from you, what the owner can see, and how bans and appeals work.')];
    SECTIONS.forEach(function (s) {
      kids.push(h('h3', { class: 'terms-h' }, s[0]));
      s[1].forEach(function (p) { kids.push(h('p', { class: p.charAt(0) === '•' ? 'terms-bullet' : '' }, p)); });
    });
    kids.push(h('p', { class: 'muted small' }, 'Terms version ' + F.TERMS_VERSION + ', ' + F.TERMS_DATE + '.'));
    return h('div', { class: 'stack terms' }, kids);
  };
  F.showTerms = function () { F.sheet('Terms and conditions', F.termsBody()); };

  /* Shown after log in when the saved login has accepted an older version. */
  F.views.terms = function () {
    var a = F.auth.current();
    var agree = h('input', { id: 'tm-agree', type: 'checkbox' });
    var err = h('div', { class: 'error', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn primary big', id: 'tm-accept', type: 'button', onclick: async function () {
      if (!agree.checked) { err.textContent = 'Tick the box to confirm you have read and accept the new terms.'; err.hidden = false; return; }
      err.hidden = true; btn.disabled = true;
      try {
        await F.store.updateRegistry(function (list) { return list.map(function (x) { return a && x.key === a.key ? Object.assign({}, x, { termsV: F.TERMS_VERSION, termsAt: Date.now() }) : x; }); });
        if (F.admin) F.admin.schedule(true);
        if (F.store.get().profile) F.go('home'); else F.go('intro', { after: 'onboarding' });
      } catch (e) { btn.disabled = false; err.textContent = 'Could not save your answer: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'; err.hidden = false; }
    } }, 'Accept and continue');
    return h('div', { class: 'welcome' }, h('div', { class: 'glow g1', 'aria-hidden': 'true' }), h('div', { class: 'glow g2', 'aria-hidden': 'true' }),
      h('div', { class: 'w-inner' },
        h('div', { class: 'brand big' }, F.logoMark(), F.wordmark()),
        h('div', { class: 'card stack w-card' },
          h('h2', null, 'Updated terms'),
          h('p', { class: 'muted' }, 'We updated the terms and conditions. The main changes: the owner can now also see your fitness test results (max reps) in your account summary, besides the rules on bans, appeals and coach conversation review. Please read them and accept to continue.'),
          h('div', { class: 'terms-scroll' }, F.termsBody()),
          h('label', { class: 'check terms-check' }, agree, h('span', null, 'I have read the terms and conditions and I accept them.')),
          err, btn,
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { F.auth.logOut(); } }, 'Log out instead'))));
  };
})();
