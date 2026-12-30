(function () {
  'use strict'; var $ = UI.$;
  document.addEventListener('guard-ready', async function (ev) {
    var s = ev.detail; $('who').textContent = 'Signed in as ' + (s.user && s.user.email ? s.user.email : '');
    try { var p = await sb.rest('email_preferences?select=marketing_email'); $('mk').checked = !!(p && p[0] && p[0].marketing_email); } catch (e) { UI.say($('msg'), ''); }
    $('mk').addEventListener('change', async function () {
      var on = $('mk').checked;
      try {
        await sb.rest('email_preferences?user_id=eq.' + encodeURIComponent(s.user.id), { method: 'PATCH', body: JSON.stringify({ marketing_email: on }), headers: { Prefer: 'return=minimal' } });
        await sb.rest('consents', { method: 'POST', body: JSON.stringify({ user_id: s.user.id, kind: 'marketing_email', version: window.APP_CONFIG.legalVersion, granted: on }), headers: { Prefer: 'return=minimal' } });
        UI.say($('msg'), on ? 'Marketing emails are on.' : 'Marketing emails are off.');
      } catch (e) { $('mk').checked = !on; UI.say($('msg'), ''); alert('We could not save that. Please try again.'); }
    });
  });
  $('export').addEventListener('click', async function () {
    var r = await sb.api('/api/account/export', 'GET');
    if (!r.ok) { UI.say($('msg'), ''); alert((r.data && r.data.error) || 'Export failed.'); return; }
    var url = URL.createObjectURL(new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' }));
    var a = document.createElement('a'); a.href = url; a.download = 'my-data.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });
  $('del-open').addEventListener('click', function () { $('del').hidden = false; $('del-pw').focus(); });
  $('del-cancel').addEventListener('click', function () { $('del').hidden = true; $('del-open').focus(); });
  $('del').addEventListener('submit', async function (e) {
    e.preventDefault(); UI.say($('del-msg'), '');
    var r = await sb.api('/api/account/delete', 'POST', { password: $('del-pw').value, confirm: $('del-ph').value });
    $('del-pw').value = '';
    if (!r.ok) { UI.say($('del-msg'), (r.data && r.data.error) || 'Deletion failed.'); return; }
    try { localStorage.clear(); sessionStorage.clear(); } catch (x) { /* ignore */ }
    location.assign('/?deleted=1');
  });
  $('out').addEventListener('click', async function () { await sb.signOut(); location.assign('/'); });
})();

(function () { if (/[?&]delete=1/.test(location.search)) { var b = document.getElementById('del-open'); if (b) b.click(); } })();

/* ---------- subscription ---------- */
(function () {
  'use strict'; var $ = UI.$;
  var PRICE = { starter: { month: 4.99, year: 39.99 }, pro: { month: 9.99, year: 79.99 }, elite: { month: 14.99, year: 119.99 } };
  var NAME = { starter: 'Starter', pro: 'Pro', elite: 'Elite' };
  var cur = null;
  function usd(n) { return '$' + n.toFixed(2); }
  function day(iso) { try { return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }
  function note(t) { $('sub-msg').textContent = t || ''; }
  function api(op, method, body) { return sb.api('/api/billing?op=' + op, method, body); }

  function paint(st) {
    cur = st; var line, extra = '';
    var meters = $('sub-meters'); meters.hidden = true;
    ['sub-choose', 'sub-portal', 'sub-change-open', 'sub-cancel'].forEach(function (id) { $(id).hidden = true; });
    if (!st.plan) {
      line = 'No active plan.';
      extra = st.enforced ? 'STRIVON has three paid plans: Starter, Pro and Elite. Pick one to use the app.' : 'Paid plans are not switched on yet. Everything works as before until they are.';
      if (st.status === 'past_due' || st.status === 'unpaid' || st.status === 'canceled' || st.status === 'expired') extra = 'Your last subscription has ended. You can pick a plan again at any time. Your workouts and data are still yours.';
      $('sub-choose').hidden = false; if (st.manageable) $('sub-portal').hidden = false;
    } else {
      var per = st.interval === 'year' ? 'yearly' : 'monthly';
      line = st.planName + ' plan (' + per + ').';
      if (st.cancelAtPeriodEnd) extra = 'Cancelled. You keep access until ' + day(st.periodEnd) + ', then the plan stops and you are not charged again.';
      else if (st.status === 'past_due') extra = 'Your last payment did not go through. Update your payment details to keep your plan. Access continues until ' + day(st.periodEnd) + '.';
      else extra = st.periodEnd ? 'Renews automatically on ' + day(st.periodEnd) + ' unless you cancel before then.' : '';
      if (st.manageable) { $('sub-portal').hidden = false; $('sub-change-open').hidden = false; if (!st.cancelAtPeriodEnd) $('sub-cancel').hidden = false; }
      else $('sub-choose').hidden = false;
      var any = false;
      ['generate', 'assist', 'photo'].forEach(function (k) {
        var lim = st.limits[k] || 0, used = st.used[k] || 0, m = $('m-' + k);
        if (lim > 0) { any = true; m.max = lim; m.value = Math.min(used, lim); $('t-' + k).textContent = used + ' of ' + lim + (used >= lim ? ' (used up)' : ''); }
        else { m.max = 1; m.value = 0; $('t-' + k).textContent = 'Not in your plan'; }
      });
      meters.hidden = !any;
    }
    $('sub-line').textContent = line; $('sub-note').textContent = extra;
  }
  function price() {
    var p = $('sub-plan').value, i = $('sub-int').value; $('sub-price').textContent = NAME[p] + ' ' + (i === 'year' ? 'yearly' : 'monthly') + ': ' + usd(PRICE[p][i]) + ' per ' + (i === 'year' ? 'year' : 'month') + '. The payment provider works out the difference for the rest of your current period.';
  }
  async function load() {
    var r = await api('status', 'GET');
    if (!r.ok || !r.data) { $('sub-line').textContent = 'We could not load your plan right now.'; $('sub-note').textContent = 'Please refresh the page in a moment.'; $('sub-choose').hidden = false; return null; }
    paint(r.data); return r.data;
  }
  document.addEventListener('guard-ready', async function () {
    var back = /[?&]billing=success/.test(location.search);
    var st = await load();
    if (back) {
      note('Confirming your payment with the provider...');
      for (var n = 0; n < 20 && !(st && st.plan); n++) { await new Promise(function (r) { setTimeout(r, 3000); }); st = await load(); }
      if (st && st.plan) note('Your ' + st.planName + ' plan is active.');
      else note('We have not received the payment confirmation yet. This can take a few minutes. If your plan does not show up soon, write to contact@strivon.site and we will sort it out.');
    }
  });
  async function go(op, body, btn) {
    note(''); var t = btn.textContent; btn.disabled = true;
    var r = await api(op, 'POST', body); btn.disabled = false; btn.textContent = t;
    if (r.ok && r.data && r.data.url) { location.assign(r.data.url); return null; }
    if (!r.ok) note((r.data && r.data.error) || 'That did not work. Nothing was changed. Please try again.');
    return r;
  }
  $('sub-portal').addEventListener('click', function (e) { go('portal', {}, e.currentTarget); });
  $('sub-cancel').addEventListener('click', async function (e) {
    if (!confirm('Cancel your subscription? You keep your plan until the end of the period you paid for, then it stops.')) return;
    var r = await go('cancel', {}, e.currentTarget);
    if (r && r.ok) { note('Cancellation requested. We will update this page when the provider confirms it.'); setTimeout(load, 2500); }
  });
  $('sub-change-open').addEventListener('click', function () { $('sub-change').hidden = false; if (cur && cur.plan) { $('sub-plan').value = cur.plan; $('sub-int').value = cur.interval || 'month'; } price(); $('sub-plan').focus(); });
  $('sub-change-x').addEventListener('click', function () { $('sub-change').hidden = true; });
  $('sub-plan').addEventListener('change', price); $('sub-int').addEventListener('change', price);
  $('sub-change').addEventListener('submit', async function (e) {
    e.preventDefault();
    var r = await go('change', { plan: $('sub-plan').value, interval: $('sub-int').value }, e.submitter || $('sub-change').querySelector('button[type=submit]'));
    if (r && r.ok) { $('sub-change').hidden = true; note('Change requested. Your plan updates when the provider confirms it, usually within a minute.'); setTimeout(load, 4000); }
  });
})();
