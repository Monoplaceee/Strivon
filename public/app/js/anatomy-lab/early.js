/* Starts the big downloads at once, while the 3D code is still loading (they used to wait for each other). */
(function () {
  var q = new URLSearchParams(location.search);
  if (q.get('ex') === null && q.get('anim') === null && q.get('m') === null) { /* the explorer opens too: still warm the model */ }
  var E = window.__early = {};
  try {
    E.cat = fetch('/app/models/anatomy/catalog.json', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('catalog'); return r.json(); });
    E.glb = fetch('/app/models/anatomy/anatomy-male.glb', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('model'); return r.arrayBuffer(); });
    E.cat.catch(function () {}); E.glb.catch(function () {});
  } catch (e) { window.__early = null; }
})();
