// The sim worker. Its scope is the sim's directory (/ on its own host, /annals-kingdom/ on Pages),
// which also covers maps-site/ and docs/: those are the atlas worker's pages and the notes, so this
// worker never answers them (no respondWith; they go to the network, or to the atlas worker once it
// holds them by its narrower scope), and it answers only the sim's own files below.
// Roll back by copying sw-kill.js over this file on the server (DEPLOY.md, "Kill switch").
// The page (/, index.html) and offline-manifest.json: network-first (3 s for the page), kept under
// one key. vendor/**: cache-first in sim-vendor-<n> (bump n when a vendored file changes in place).
// Cross-origin and everything else: untouched. Only 200 same-origin ("basic") responses are kept.
'use strict';
var SHELL = 'sim-shell', VENDOR = 'sim-vendor-1', KEEP = [SHELL, VENDOR];
var BASE = new URL('./', self.location.href), PAGE = BASE.href;
var newer = false, settle = Promise.resolve();
function noop() {}
function ok(r) { return !!r && r.status === 200 && r.type === 'basic' && !r.redirected; }

// the path below the scope, or null for another origin, outside the scope, maps-site/ or docs/
function rel(url) {
  var u = new URL(url);
  if (u.origin !== BASE.origin || u.pathname.indexOf(BASE.pathname) !== 0) return null;
  var p = u.pathname.slice(BASE.pathname.length);
  return /^(maps-site|docs)(\/|$)/.test(p) ? null : p;
}
function mine(url) { var p = rel(url); return p === '' || p === 'index.html'; }
function kind(req) {
  if (req.method !== 'GET') return null;
  var p = rel(req.url);
  if (p === '' || p === 'index.html') return 'page';
  if (p === 'offline-manifest.json') return 'fresh';
  if (p !== null && /^vendor\//.test(p)) return 'vendor';
  return null;
}
function keyOf(k, req) { return k === 'page' ? PAGE : k === 'fresh' ? new URL(req.url).origin + new URL(req.url).pathname : req; }
function tell(skip) {
  return self.clients.matchAll({type: 'window'}).then(function (cs) {
    cs.forEach(function (c) { if (c.id !== skip && mine(c.url)) c.postMessage({newer: 1, sim: 1}); });
  });
}

self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(Promise.resolve(warm(PAGE)).catch(noop)); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('sim-') === 0 && KEEP.indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// network first; the page waits at most 3 s before the kept copy. A changed page body is a new cut:
// pages still showing the old one are told (the one that just got the new body is not)
function first(req, k, finish, e) {
  var key = keyOf(k, req);
  return caches.open(SHELL).then(function (c) {
    return c.match(key).then(function (old) {
      var was = k === 'page' && old ? old.clone().text() : null, shown;
      var net = fetch(req).then(function (r) {
        if (!ok(r)) { finish(); return r; }
        var r2 = r.clone();
        finish(Promise.all([r2.clone().text(), was, shown]).then(function (t) {
          if (t[1] === null || t[0] === t[1]) return;
          var stale = t[2] === old;
          if (stale && req.mode === 'navigate') newer = true;   // answered when that page asks
          return tell(stale || req.mode !== 'navigate' ? null : e.resultingClientId);
        }).catch(noop).then(function () { return c.put(key, r2); }));
        return r;
      }, function (err) { finish(); throw err; });
      var safe = net.catch(function () { return old || Response.error(); });
      shown = k === 'page' && old ? Promise.race([safe, new Promise(function (res) { setTimeout(res, 3000, old); })]) : safe;
      return shown;
    });
  });
}
function vendor(req, finish) {
  return caches.open(VENDOR).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) { finish(); return hit; }
      return fetch(req).then(function (r) { finish(ok(r) ? c.put(req, r.clone()) : null); return r; }, function (err) { finish(); throw err; });
    });
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request, k = kind(req);
  if (!k) return;
  var finish, bg = new Promise(function (res) { finish = res; });
  if (k === 'page') settle = bg.catch(noop);
  e.waitUntil(bg.catch(noop));
  e.respondWith((k === 'vendor' ? vendor(req, finish) : first(req, k, finish, e)).catch(function (err) { finish(); throw err; }));
});

// first visit: the page lists what it fetched before this worker took it over, so the page, three.js
// and the fonts are kept too
function warm(u) {
  var req = new Request(u, {cache: 'force-cache'}), k = kind(req);   // the copy the page just used
  if (!k) return null;
  var key = keyOf(k, req);
  return caches.open(k === 'vendor' ? VENDOR : SHELL).then(function (c) {
    return c.match(key).then(function (hit) { return hit || fetch(req).then(function (r) { if (ok(r)) return c.put(key, r); }); });
  });
}
self.addEventListener('message', function (e) {
  var d = e.data || {}, src = e.source;
  if (!src || !mine(src.url)) return;   // an atlas page held here until its own worker claims it
  if (Array.isArray(d.seen)) e.waitUntil(Promise.all(d.seen.map(function (u) { return Promise.resolve().then(function () { return warm(u); }).catch(noop); })));
  if (d.ask) e.waitUntil(settle.then(function () { if (newer) { newer = false; src.postMessage({newer: 1, sim: 1}); } }));
});
