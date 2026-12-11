/* Welcome page: Create account / Log in. The account is the person's Claude account,
   so "Log in" checks whether this account already has STRIVON data. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h;

  F.views.welcome = function (params) {
    var name = (F.account && F.account.name) ? F.account.name.split(' ')[0] : '';
    var feats = [['dumbbell', 'AI workouts built from your answers'], ['food', 'Meal plans that fit your food and budget'], ['chart', 'Progress, records and a coach that knows your plan']];
    var root = h('div', { class: 'welcome' },
      h('div', { class: 'glow g1', 'aria-hidden': 'true' }), h('div', { class: 'glow g2', 'aria-hidden': 'true' }),
      h('div', { class: 'w-inner' },
        h('div', { class: 'brand big pulse' }, F.logoMark(), F.wordmark()),
        h('h1', { class: 'w-title' }, 'Train with purpose.', h('br'), h('span', { class: 'accent-text' }, 'Build yourself.')),
        h('p', { class: 'muted w-sub' }, 'A plan designed around your body, your equipment and your week. Not a template.'),
        h('div', { class: 'w-stats' }, [['400+', 'exercises'], ['6', 'programs'], ['30/60', 'day plans']].map(function (x, i) { return h('div', { style: 'animation-delay:' + (0.1 + i * 0.12) + 's' }, h('b', null, x[0]), h('span', null, x[1])); })),
        h('div', { class: 'w-feats' }, feats.map(function (f, i) {
          return h('div', { class: 'w-feat', style: 'animation-delay:' + (0.25 + i * 0.1) + 's' }, h('span', { class: 'w-ic' }, F.icon(f[0], 20)), h('span', null, f[1]));
        })),
        h('div', { class: 'card stack w-card' },
          name ? h('p', { class: 'muted' }, 'Signed in to Claude as ', h('strong', { class: 'fg' }, F.account.name)) : h('p', { class: 'muted' }, 'You are signed in with your Claude account.'),
          h('button', { class: 'btn primary big', onclick: function () { F.go('signup'); } }, 'Create my account'),
          h('button', { class: 'btn big', onclick: function () { F.go('login'); } }, 'Log in'),
          F.store.legacyProfile() ? h('button', { class: 'btn small ghost', onclick: function () { F.go('signup', { claim: true }); } }, 'Keep my existing profile' + (F.store.legacyProfile().name ? ' (' + F.store.legacyProfile().name + ')' : '') + ' and add a login') : null,
          h('p', { class: 'muted small' }, 'Create an email and password for the app. Your data stays private to you.')),
        h('button', { class: 'btn ghost', onclick: function () { F.go('intro', { after: 'welcome' }); } }, F.icon('play', 16), 'See how it works'),
        h('button', { class: 'btn small ghost', onclick: function () { F.sheet('Restore a backup', F.restoreBox(function () { F.go('home'); })); } }, 'I have a backup to restore')));
    return root;
  };
})();
