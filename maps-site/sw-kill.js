// Kill switch for the atlas worker: copy this file over sw.js on the server (DEPLOY.md).
// It takes over at once, deletes every cache this origin holds and unregisters itself.
// No fetch handler, so every request goes to the network; pages are not reloaded from here
// (a page that registers sw.js again would only meet this file again, never a loop).
'use strict';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.registration.unregister(); }));
});
