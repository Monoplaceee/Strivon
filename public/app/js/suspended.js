/* The screen a banned person sees (and the appeal form). Public on purpose: banned people must be able to reach it. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var h = F.h, A = F.admin;

  function ago(ts) {
    if (!ts) return 'never';
    var s = Math.max(0, (Date.now() - ts) / 1000);
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.round(s / 86400) + ' d ago';
    return F.fmtDate(ts);
  }
  function left(ts) {
    var s = Math.max(0, (ts - Date.now()) / 1000);
    if (s < 90) return 'less than a minute';
    if (s < 3600) return Math.round(s / 60) + ' minutes';
    if (s < 86400) return Math.round(s / 3600) + ' hours';
    return Math.round(s / 86400) + ' days';
  }
  function when(ts) { return new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function kv(label, value) { return h('div', { class: 'kv' }, h('span', null, label), h('strong', null, value == null || value === '' ? '-' : String(value))); }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  var catLabel = A.catLabel;

  /* ---------- banned screen ---------- */
  F.views.suspended = function () {
    var b = A.banned() || {}, root, timer = null;
    var shell = function (kids) {
      return h('div', { class: 'welcome' }, h('div', { class: 'glow g1', 'aria-hidden': 'true' }), h('div', { class: 'glow g2', 'aria-hidden': 'true' }),
        h('div', { class: 'w-inner' }, h('div', { class: 'brand big' }, F.logoMark(), F.wordmark()), kids));
    };
    var msg = h('div', { class: 'notice', hidden: true });

    if (b.mode === 'note') {
      var okBtn = h('button', { class: 'btn primary big', id: 'ban-accept', onclick: async function () {
        okBtn.disabled = true;
        try { await A.acknowledge(); F.toast('Welcome back.'); F.boot(); }
        catch (e) { okBtn.disabled = false; msg.textContent = 'Could not save that: ' + ((e && e.message) || 'unknown error') + ' Nothing was changed.'; msg.hidden = false; }
      } }, 'Accept and continue');
      return shell(h('div', { class: 'card stack w-card' },
        h('h2', null, 'Your appeal was accepted'),
        h('p', { class: 'muted' }, 'The owner reviewed your appeal and lifted the ban. Here is their note:'),
        h('blockquote', { class: 'appeal-quote' }, (b.appeal && b.appeal.note) || 'The ban has been lifted.'),
        h('p', { class: 'muted small' }, 'Please follow the terms of use from now on. Another violation can lead to a new ban.'),
        msg, okBtn, h('button', { class: 'btn ghost', onclick: F.showTerms }, 'Read the terms')));
    }

    var temp = !!b.until, rejected = b.appeal && b.appeal.status === 'rejected', sent = b.appealItem;
    var kids = [
      h('h2', null, temp ? 'You are banned for now' : (b.scope === 'login' ? 'This login has been banned' : 'Your account has been banned')),
      h('p', { class: 'muted' }, 'The app\'s owner banned ' + (b.scope === 'login' ? 'this login' : 'this account') + ' for breaking the terms of use.'),
      h('div', { class: 'stack tight' }, kv('Reason', catLabel(b.category)), b.reason ? kv('Note', b.reason) : null, b.bannedAt ? kv('Since', when(b.bannedAt)) : null,
        temp ? kv('Ends', when(b.until) + ' (in ' + left(b.until) + ')') : kv('Length', 'Permanent until the owner lifts it'))
    ];
    if (temp) kids.push(h('p', { class: 'muted small' }, 'You do not need to do anything. When the time is up you can use the app again. This page checks by itself.'));
    // appeal
    if (rejected) {
      kids.push(h('div', { class: 'notice flag', id: 'ap-rejected' }, h('strong', null, 'Your appeal was rejected. '), 'You cannot appeal this ban again.', b.appeal.note ? h('div', { class: 'pad-top' }, 'Owner\'s note: ' + b.appeal.note) : null));
    } else if (sent) {
      kids.push(h('div', { class: 'notice', id: 'ap-sent' }, h('strong', null, 'Appeal sent ' + ago(sent.createdAt) + '. '), 'The owner will review it. Come back later and press "Check again".', h('blockquote', { class: 'appeal-quote' }, sent.message)));
    } else {
      var ta = h('textarea', { id: 'ap-text', rows: 5, maxlength: A.APPEAL_MAX, placeholder: 'Explain why you think this ban was a mistake or should be lifted.' });
      var count = h('span', { class: 'muted small' }, '0 / ' + A.APPEAL_MAX + ' (at least ' + A.APPEAL_MIN + ')');
      ta.addEventListener('input', function () { count.textContent = ta.value.length + ' / ' + A.APPEAL_MAX + ' (at least ' + A.APPEAL_MIN + ')'; });
      var send = h('button', { class: 'btn primary', id: 'ap-send', onclick: async function () {
        send.disabled = true; msg.hidden = true;
        try { await A.sendAppeal(ta.value); F.toast('Appeal sent.'); F.go('suspended'); }
        catch (e) { send.disabled = false; msg.textContent = (e && e.message) || 'The appeal could not be sent.'; msg.hidden = false; }
      } }, 'Send appeal');
      kids.push(h('div', { class: 'stack tight appeal-box' }, h('h3', null, 'Think this is a mistake?'),
        h('p', { class: 'muted small' }, 'You can send one appeal for this ban. The owner decides. If it is rejected, you cannot appeal this ban again.'), ta, count, send));
    }
    kids.push(msg);
    kids.push(h('button', { class: 'btn primary', id: 'ban-recheck', onclick: async function () {
      await A.checkBan();
      if (!A.banned()) { F.toast('You can use the app again.'); F.boot(); }
      else if (A.banned().mode === 'note' || (A.banned().appeal && A.banned().appeal !== b.appeal) || (A.banned().appealItem && !sent)) F.go('suspended');
      else { msg.textContent = temp ? 'Still banned. It ends in ' + left(b.until) + '.' : 'Still banned.'; msg.hidden = false; }
    } }, 'Check again'));
    if (b.scope === 'login') kids.push(h('button', { class: 'btn', id: 'ban-switch', onclick: function () { A.clearBan(); F.auth.logOut(); } }, 'Use a different login'));
    kids.push(h('button', { class: 'btn ghost', onclick: F.showTerms }, 'Read the terms'));
    root = shell(h('div', { class: 'card stack w-card' }, kids));
    if (temp) { var ms = Math.min(2147000000, Math.max(1000, b.until - Date.now() + 800)); timer = setTimeout(function () { A.recheck(); }, ms); }
    root._cleanup = function () { clearTimeout(timer); };
    return root;
  };
})();
