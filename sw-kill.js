// Kill switch for the sim worker: copy this file over sw.js on the server (DEPLOY.md).
// It takes over at once, deletes the sim's caches and unregisters itself. Only the sim- caches:
// on Pages the atlas shares this origin, and its own worker and kill switch keep its caches.
// No fetch handler, so every request goes to the network; pages are not reloaded from here
// (a page that registers sw.js again would only meet this file again, never a loop).
'use strict';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('sim-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.registration.unregister(); }));
});
