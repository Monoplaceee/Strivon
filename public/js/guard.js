/* Front-end route guard. This is only the polite layer: the REAL protection is the Edge middleware and the database
   (RLS). If a page is shown here, it is because the server already allowed it. */
(function () {
  'use strict';
  var need = document.documentElement.getAttribute('data-guard'); // "user" or "admin"
  if (!need) return;
  function to404() { window.location.replace('/404.html'); }
  function toLogin() { window.location.replace('/login.html?next=' + encodeURIComponent(location.pathname)); }
  document.documentElement.setAttribute('data-ready', '0');
  (async function () {
    var s = await window.sb.ensure();
    if (!s) { need === 'admin' ? to404() : toLogin(); return; }
    if (need === 'admin') {
      var r = await window.sb.rest('rpc/is_admin', { method: 'POST', body: '{}' }).catch(function () { return false; });
      if (r !== true) { to404(); return; }
    }
    document.documentElement.setAttribute('data-ready', '1');
    if (document.readyState !== 'complete') await new Promise(function (r) { window.addEventListener('load', r, { once: true }); });   /* page scripts are deferred: let them attach first */
    document.dispatchEvent(new CustomEvent('guard-ready', { detail: s }));
  })();
})();
