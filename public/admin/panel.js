/* Served only to the admin (the /admin/** path is blocked by the Edge middleware for everybody else). */
(function () {
  'use strict';
  document.addEventListener('guard-ready', async function () {
    var rows = document.getElementById('rows');
    var r = await window.sb.api('/api/admin/overview', 'GET');
    if (!r.ok) { location.replace('/404.html'); return; }
    var labels = { profiles: 'Accounts', documents: 'Stored documents', marketing_optins: 'Marketing opt-ins' };
    rows.textContent = '';
    Object.keys(labels).forEach(function (k) { var tr = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.scope = 'row'; a.textContent = labels[k]; b.textContent = String(r.data[k]); tr.appendChild(a); tr.appendChild(b); rows.appendChild(tr); });
  });
})();
