/* STRIVON: opens the 3D exercise screen. The 3D code (Three.js and the viewer) is only downloaded when this is called. */
(function () {
  var F = (window.FORGE = window.FORGE || {});
  var busy = false, mod = null;
  F.x3d = F.x3d || {};
  F.has3D = function (exId) { return !!(F.X3D && F.X3D.hasAnimation(exId)); };
  /* Works for every library exercise: exercises without an animation get an information screen that says so. */
  /* Inline player: shows the 3D anatomy right inside a screen. Returns a handle with dispose(). */
  /* Exercises with the realistic character animation (see models/anatomy/animated.json) show it in a same-origin frame; the rest use the original figure. */
  var animList = null, ALIAS = { pushup: 'pushup', bodyweight_squat: 'squat' };
  function loadList() { if (!animList) animList = fetch('/app/models/anatomy/animated.json?v=38').then(function (r) { return r.json(); }).catch(function () { return []; }); return animList; }
  /* Synchronous lookup used by the challenge workout: which realistic animation (if any) shows this move. Warm-up ids map to their library twins. */
  var WU3D = { wu_arm_circles: 'arm_circles', wu_birddog: 'bird_dog', wu_bridge: 'glute_bridge', wu_inchworm: 'inchworm', wu_jacks: 'jumping_jack', wu_lunge: 'forward_lunge', wu_pushup: 'pushup', wu_squat: 'bodyweight_squat' }, animArr = null;
  F.load3DList = function () { return loadList().then(function (l) { animArr = l; return l; }); };
  F.anim3dFor = function (id) {
    var ex = WU3D[id] || id; if (!animArr || !F.EX || !F.EX[ex]) return null;
    var a = ALIAS[ex] || (animArr.some(function (x) { return x.id === ex && x.app; }) ? ex : null);
    return a ? { ex: ex, anim: a } : null;
  };
  var warmed = false; F.prefetch3D = function () { loadList(); if (warmed) return; warmed = true; try { fetch('/app/models/anatomy/anatomy-male.glb', { cache: 'force-cache' }).catch(function () {}); } catch (e) { /* optional */ } };
  F.mount3D = function (host, exId, opener) {
    var handle = { dispose: function () { this.dead = true; if (this.inner) this.inner.dispose(); if (this.off) this.off(); }, dead: false, inner: null, off: null };
    if (!F.EX || !F.EX[exId]) return handle;
    host.textContent = '';
    var boot = F.h('div', { class: 'x3d-boot inline', role: 'status' }, F.h('span', { class: 'spin', 'aria-hidden': 'true' }), F.h('span', null, 'Loading 3D'));
    host.appendChild(boot);
    loadList().then(function (list) {
      var id = ALIAS[exId] || (list.some(function (x) { return x.id === exId && x.app; }) ? exId : null);
      if (!id || handle.dead || !host.isConnected) return false;
      var fr = F.h('iframe', { class: 'x3d-embed', title: '3D animation: ' + F.EX[exId].name, src: '/app/anatomy-lab.html?v=38&embed=1&ex=' + encodeURIComponent(exId) + '&anim=' + encodeURIComponent(id), allow: '' });
      fr.style.cssText = 'width:100%;height:560px;border:1px solid var(--line, #232834);border-radius:16px;background:#0a0a0a;display:block;position:absolute;inset:0;opacity:0;transition:opacity .25s';
      host.style.cssText += ';position:relative;min-height:560px'; host.appendChild(fr);
      function on(e) { if (e.origin === location.origin && e.source === fr.contentWindow && e.data && e.data.forge3d === 'ready') { fr.style.opacity = '1'; boot.remove(); } }
      window.addEventListener('message', on); handle.off = function () { window.removeEventListener('message', on); };
      return true;
    }).then(function (done) { if (done) return; startOld(); });
    return handle;
    function startOld() {
    (mod ? Promise.resolve(mod) : import('/app/js/x3d/viewer.js')).then(function (m) {
      mod = m; if (handle.dead || !host.isConnected) return; host.textContent = ''; handle.inner = m.mountInline(host, exId, opener);
    }).catch(function (e) {
      if (window.console) console.error('3D inline failed', e);
      host.textContent = ''; host.appendChild(F.h('p', { class: 'x3d-fine' }, 'The 3D view could not load. Check your connection.'));
    });
    }
  };
  F.open3D = function (exId, opener) {
    if (busy || !F.EX || !F.EX[exId]) return;
    if (F.x3d.current) F.x3d.current.close();
    busy = true;
    var wait = F.h('div', { class: 'x3d-boot', role: 'status' }, F.h('span', { class: 'spin', 'aria-hidden': 'true' }), F.h('span', null, 'Loading 3D guide'));
    document.body.appendChild(wait);
    (mod ? Promise.resolve(mod) : import('/app/js/x3d/viewer.js')).then(function (m) {
      mod = m; wait.remove(); busy = false; m.open(exId, opener || document.activeElement);
    }).catch(function (e) {
      if (window.console) console.error('3D guide failed', e);
      busy = false; wait.remove();
      if (F.toast) F.toast('The 3D guide could not load. Check your connection and try again.');
    });
  };
})();
