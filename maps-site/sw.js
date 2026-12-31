// The atlas worker. Scope is its own directory (/ when the atlas is served from its root,
// /annals-kingdom/maps-site/ on Pages), so it never controls the sim page.
// Roll back by copying sw-kill.js over this file on the server (DEPLOY.md, "Kill switch").
// HTML: network-first (3 s), kept without its query. vendor/** and ?t= rasters: cache-first in
// atlas-raster-t<TILES_V>. data JSON: stale-while-revalidate. Cross-origin: untouched.
// The city-land mask's tiles/5/<x>/<y>.jpg reads carry no ?t= and are cache-first there too,
// answered from the layer's ?t=<TILES_V> copy of the same tile when only that one is kept.
// Only 200 same-origin ("basic") responses are kept; opaque ones never are.
// The Elder Chart's tiles (tiles-imperial/ or tiles-war/ with an e= key, the table map, 2026-12-31) are 'elder': answered
// from atlas-raster-t<TILES_V> under the same tile's ?t= address where the page's table pack kept it, else from the
// network with nothing written, so viewing the Elder Chart keeps none of its tiles by itself (R14, S-s04-38).
'use strict';
var TV = new URL(self.location.href).searchParams.get('tiles') || '0';
var SHELL = 'atlas-shell', DATA = 'atlas-data', RASTER = 'atlas-raster-t' + TV, KEEP = [SHELL, DATA, RASTER];
var BASE = new URL('./', self.location.href);
var newer = false, settle = Promise.resolve();
// no ?t= on these, so the browser's own month-long copy is checked before it is kept: a TILES_V bump renews them
var MASK = /\/tiles\/5\/-?\d+\/-?\d+\.jpg$/;
function noop() {}
function ok(r) { return !!r && r.status === 200 && r.type === 'basic'; }
function bare(u) { u = new URL(u); return u.origin + u.pathname; }

function kind(req) {
  var u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== BASE.origin || u.pathname.indexOf(BASE.pathname) !== 0) return null;
  var p = u.pathname.slice(BASE.pathname.length);
  if (req.mode === 'navigate' || p === '' || /\.html$/.test(p)) return 'html';
  if (/^tiles-(imperial|war)\//.test(p) && u.searchParams.has('e')) return 'elder';
  if (/^vendor\//.test(p) || u.searchParams.has('t')) return 'raster';
  if (!u.search && /^tiles\/5\//.test(p) && MASK.test(u.pathname)) return 'raster';
  if (/^data\/[^?]+\.(geo)?json$/.test(p)) return 'data';
  return null;
}

// a changed html or data body means a new cut: tell the open pages, and the next page that asks
function changed(fresh, was) {
  return Promise.all([fresh.clone().text(), was]).then(function (t) {
    if (t[1] === null || t[0] === t[1]) return;
    newer = true;
    return self.clients.matchAll({type: 'window'}).then(function (cs) { cs.forEach(function (c) { c.postMessage({newer: 1}); }); });
  });
}

self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(Promise.resolve(warm(BASE.href)).catch(noop)); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('atlas-') === 0 && KEEP.indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// each strategy hands its background work (compare, store) to finish(), exactly once per path
var STRATEGY = {
  html: function (req, finish) {
    var key = bare(req.url);
    return caches.open(SHELL).then(function (c) {
      return c.match(key).then(function (old) {
        var was = old ? old.clone().text() : null;
        var net = fetch(req).then(function (r) {
          if (ok(r)) { var r2 = r.clone(); finish(changed(r2, was).then(function () { return c.put(key, r2); })); } else finish();
          return r;
        }, function (err) { finish(); throw err; });
        var safe = net.catch(function () { return old || Response.error(); });
        return old ? Promise.race([safe, new Promise(function (res) { setTimeout(res, 3000, old); })]) : safe;
      });
    });
  },
  data: function (req, finish) {
    return caches.open(DATA).then(function (c) {
      return c.match(req).then(function (old) {
        var was = old ? old.clone().text() : null;
        var net = fetch(req).then(function (r) {
          if (ok(r)) { var r2 = r.clone(); finish(changed(r2, was).then(function () { return c.put(req, r2); })); } else finish();
          return r;
        }, function (err) { finish(); throw err; });
        if (old) { net.catch(noop); return old; }
        return net;
      });
    });
  },
  elder: function (req, finish) {
    var u = new URL(req.url);
    finish();
    u.search = '?t=' + TV;
    return caches.open(RASTER).then(function (c) { return c.match(u.href); }).then(function (hit) { return hit || fetch(req); });
  },
  raster: function (req, finish) {
    return caches.open(RASTER).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || (MASK.test(req.url) ? c.match(req.url + '?t=' + TV) : null);   // the layer keeps the same tile under its ?t= address
      }).then(function (hit) {
        if (hit) { finish(); return hit; }
        return fetch(req, MASK.test(req.url) ? {cache: 'no-cache'} : {}).then(function (r) { finish(ok(r) ? c.put(req, r.clone()) : null); return r; }, function (err) { finish(); throw err; });
      });
    });
  }
};
self.addEventListener('fetch', function (e) {
  var req = e.request, k = kind(req);
  if (!k) return;
  var finish, bg = new Promise(function (res) { finish = res; });
  if (k === 'html') settle = bg.catch(noop);
  e.waitUntil(bg.catch(noop));
  e.respondWith(STRATEGY[k](req, finish).catch(function (err) { finish(); throw err; }));
});

// first visit: the page lists what it fetched before this worker took it over, so those tiles,
// data and the page itself are kept too
function warm(u) {
  var req = new Request(u, {cache: MASK.test(u) ? 'no-cache' : 'force-cache'}), k = kind(req);   // the copy the page just used
  if (!k || k === 'elder') return null;   // an Elder Chart tile is kept only by the table pack
  var key = k === 'html' ? bare(u) : req;
  return caches.open(k === 'html' ? SHELL : k === 'data' ? DATA : RASTER).then(function (c) {
    return c.match(key).then(function (hit) { return hit || fetch(req).then(function (r) { if (ok(r)) return c.put(key, r); }); });
  });
}
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (Array.isArray(d.seen)) e.waitUntil(Promise.all(d.seen.map(function (u) { return Promise.resolve().then(function () { return warm(u); }).catch(noop); })));
  if (d.ask) e.waitUntil(settle.then(function () { if (newer && e.source) { newer = false; e.source.postMessage({newer: 1}); } }));
});
