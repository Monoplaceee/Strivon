/* First page: if you are already signed in, the sign-up buttons turn into "Open STRIVON". */
(function () {
  var s = null; try { s = window.sb.session(); } catch (e) { s = null; }
  if (!s) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-auth="out"]'), function (el) { el.hidden = true; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-auth="in"]'), function (el) { el.hidden = false; });
})();
