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
