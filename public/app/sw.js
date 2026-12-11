/* STRIVON service worker: shows reminder notifications and opens the app when one is tapped. It caches nothing. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  var title = typeof d.title === 'string' && d.title ? d.title.slice(0, 80) : 'STRIVON';
  var body = typeof d.body === 'string' ? d.body.slice(0, 200) : '';
  var kind = typeof d.kind === 'string' && /^[a-z]{3,10}$/.test(d.kind) ? d.kind : 'workout';
  var seq = Number.isInteger(d.seq) && d.seq > 0 && d.seq < 30 ? d.seq : 0;
  var url = typeof d.url === 'string' && d.url.charAt(0) === '/' && d.url.indexOf('//') !== 0 ? d.url : '/app/';
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: body, icon: '/app/icons/icon-192.png', badge: '/app/icons/icon-192.png', tag: seq ? 'forge-alarm-' + seq : 'forge-' + kind, renotify: true, data: { url: url, kind: kind } }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) { list.forEach(function (c) { try { c.postMessage({ type: 'forge-push', kind: kind }); } catch (e) { /* ignore */ } }); })
  ]));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/app/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var alarm = event.notification.data && event.notification.data.kind === 'alarm';
    var go = /[?&]go=(week)\b/.exec(url);
    for (var i = 0; i < list.length; i++) { if (list[i].url.indexOf('/app/') !== -1 && 'focus' in list[i]) { if (alarm) { try { list[i].postMessage({ type: 'forge-alarm-open' }); } catch (e) { /* ignore */ } } else if (go) { try { list[i].postMessage({ type: 'forge-go', to: go[1] }); } catch (e) { /* ignore */ } } return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
