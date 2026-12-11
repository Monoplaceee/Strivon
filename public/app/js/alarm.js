/* Wake-up alarm for the Routine Maker (My day).
   How it works, honestly: at the chosen time the server sends a notification to your phone (and a new one every 30 seconds for 10 minutes,
   until you open the app and tap "I'm up"). If the app is open at that time it also rings with sound on a full-screen alarm.
   A web app cannot play a looping ring while closed or force through Silent or Focus mode, so keep your phone's own alarm for critical mornings. */
(function () {
  'use strict';
  var F = (window.FORGE = window.FORGE || {}), h = null, ringEl = null, loop = null, snoozeT = null;
  var DN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], DL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function cfg() { var a = (F.push && F.push.prefs().alarm) || {}; return { on: !!a.on, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(a.time || '') ? a.time : '07:00', days: Array.isArray(a.days) && a.days.length ? a.days : [0, 1, 2, 3, 4, 5, 6], repeat: a.repeat !== false }; }
  function doneToday() { try { return sessionStorage.getItem('forge_alarm_done') === dayKey(); } catch (e) { return false; } }
  function markDone() { try { sessionStorage.setItem('forge_alarm_done', dayKey()); } catch (e) { /* ignore */ } }

  function stopRing() { if (loop) { clearInterval(loop); loop = null; } if (ringEl && ringEl.parentNode) ringEl.parentNode.removeChild(ringEl); ringEl = null; }
  async function tellServer() {
    try {
      var r = await navigator.serviceWorker.getRegistration('/app/'), s = r && (await r.pushManager.getSubscription());
      if (r && r.getNotifications) (await r.getNotifications()).forEach(function (n) { if (/^forge-alarm/.test(n.tag || '')) n.close(); });
      if (s && window.sb) await window.sb.api('/api/push/subscribe', 'POST', { action: 'alarm-done', endpoint: s.endpoint });
    } catch (e) { /* the repeats just continue; harmless */ }
  }
  function ring() {
    if (ringEl) return; h = F.h; if (!h) return;
    if (snoozeT) { clearTimeout(snoozeT); snoozeT = null; }
    var time = h('div', { class: 'ar-time', 'aria-live': 'off' });
    function tick() { var d = new Date(); time.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    tick();
    function beep() { try { F.push.sound('alarm'); if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) { /* no sound */ } tick(); }
    var up = h('button', { type: 'button', class: 'ar-up', onclick: function () { markDone(); stopRing(); tellServer(); if (F.go) F.go('dayplan'); } }, 'I\'m up');
    var sn = h('button', { type: 'button', class: 'ar-snooze', onclick: function () { stopRing(); snoozeT = setTimeout(ring, 5 * 60 * 1000); if (F.toast) F.toast('Snoozed for 5 minutes. Keep the app open.'); } }, 'Snooze 5 min');
    ringEl = h('div', { class: 'alarm-ring', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Wake-up alarm' },
      h('div', { class: 'ar-sun', 'aria-hidden': 'true' }), time, h('h2', { class: 'ar-title' }, 'Good morning'),
      h('p', { class: 'ar-sub' }, 'Time to get up. Your day is planned and waiting.'), h('div', { class: 'ar-actions' }, up, sn));
    document.body.appendChild(ringEl); up.focus(); beep(); loop = setInterval(beep, 2600);
  }

  /* While the app is open, ring on time even if the notification is slow. */
  function check() {
    var c = cfg(); if (!c.on || document.hidden || ringEl || snoozeT || doneToday()) return;
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), t = +c.time.slice(0, 2) * 60 + +c.time.slice(3);
    if (c.days.indexOf(d.getDay()) !== -1 && m >= t && m < t + 10) ring();
  }
  setInterval(check, 15000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e.data || {}; if (d.type === 'forge-alarm-open' || (d.type === 'forge-push' && d.kind === 'alarm' && !document.hidden)) ring();
  });
  try { if (/[?&]alarm=1/.test(location.search)) { history.replaceState(null, '', location.pathname); setTimeout(ring, 1500); } } catch (e) { /* ignore */ }

  /* The card on the My day page. P = the day-plan answers (its wake time is the default alarm time). */
  F.alarm = { ring: ring, card: function (P) {
    h = F.h; var c = cfg(), box = h('div', { class: 'card stack alarm-card' }), msg = h('p', { class: 'muted small', role: 'status' });
    if (!F.push) return box;
    var a = { on: c.on, time: F.push.prefs().alarm && F.push.prefs().alarm.time ? c.time : (/^([01]\d|2[0-3]):[0-5]\d$/.test((P && P.wake) || '') ? P.wake : '07:00'), days: c.days.slice(), repeat: c.repeat };
    var cb = h('input', { type: 'checkbox', checked: a.on, onchange: function () { a.on = cb.checked; body.hidden = !a.on; } });
    var tm = h('input', { type: 'time', value: a.time, 'aria-label': 'Alarm time', onchange: function (e) { a.time = e.target.value || '07:00'; } });
    var rp = h('input', { type: 'checkbox', checked: a.repeat, onchange: function () { a.repeat = rp.checked; } });
    var chips = h('div', { class: 'row gap wrap', role: 'group', 'aria-label': 'Alarm days' }, DN.map(function (l, d) {
      var b = h('button', { type: 'button', class: 'chip' + (a.days.indexOf(d) >= 0 ? ' on' : ''), 'aria-pressed': a.days.indexOf(d) >= 0 ? 'true' : 'false', 'aria-label': DL[d], onclick: function () {
        var i = a.days.indexOf(d); if (i >= 0) { if (a.days.length === 1) return; a.days.splice(i, 1); } else a.days.push(d);
        a.days.sort(); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false');
      } }, l); return b;
    }));
    var save = h('button', { type: 'button', class: 'btn primary', onclick: async function () {
      save.disabled = true; msg.textContent = '';
      var p = F.push.prefs(); p.alarm = { on: a.on, time: a.time, days: a.days, repeat: a.repeat };
      try {
        if (a.on) { await F.push.enable(p); markDoneReset(); } else { try { localStorage.setItem('forge_push_prefs', JSON.stringify(p)); } catch (e) { /* ignore */ } if ((await F.push.state()) === 'on') await F.push.enable(p); }
        if (F.toast) F.toast(a.on ? 'Alarm set for ' + a.time + '.' : 'Alarm is off.');
      } catch (e) { msg.textContent = (e && e.message) || 'Could not save the alarm.'; }
      save.disabled = false;
    } }, F.icon ? F.icon('bell', 16) : null, 'Save alarm');
    function markDoneReset() { try { sessionStorage.removeItem('forge_alarm_done'); } catch (e) { /* ignore */ } }
    var body = h('div', { class: 'stack' },
      h('div', { class: 'row gap center' }, h('span', { class: 'lbl' }, 'Wake me at'), tm), chips,
      h('label', { class: 'check', style: 'align-items:flex-start' }, rp, h('span', null, h('strong', null, 'Keep ringing until I get up'), h('br'), h('span', { class: 'muted small' }, 'A new notification every 30 seconds for 10 minutes, each with its own sound, until you tap I\'m up.'))),
      h('div', { class: 'row gap wrap' }, save, h('button', { type: 'button', class: 'btn', onclick: function () { ring(); } }, 'Try the alarm')),
      msg,
      h('p', { class: 'muted small' }, 'It arrives as a notification on your phone and rings with sound if STRIVON is open. A web app cannot ring through Silent mode or when closed, so for important mornings keep your phone\'s own alarm too. On iPhone, add STRIVON to your Home Screen first.'));
    body.hidden = !a.on;
    box.appendChild(h('div', { class: 'row gap center' }, h('div', { class: 'grow stack tight' }, h('h3', null, 'Wake-up alarm'), h('span', { class: 'muted small' }, 'Start your planned day on time')), h('label', { class: 'check', 'aria-label': 'Alarm on' }, cb)));
    box.appendChild(body);
    return box;
  } };
})();
