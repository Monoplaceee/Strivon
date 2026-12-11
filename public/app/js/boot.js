/* Start the app once every script has loaded. */
(function () {
  var F = window.FORGE;
  Promise.resolve().then(function () { return F.boot(); }).catch(function (e) {
    var v = document.getElementById('view');
    if (v) v.textContent = 'STRIVON could not start: ' + (e && e.message ? e.message : e);
    if (window.console) console.error(e);
  });
})();
