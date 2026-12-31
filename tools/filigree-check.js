#!/usr/bin/env node
// filigree-check.js - the Filigree checks that no baking tool runs on its own output (U04, 2026-12-29; sheet-spec /checks,
// /rivers/check, /relief/imhof_check_def, S-s06-07, S-s06-18, S-s12-11, S-s12-12). Read-only; prints one line of JSON,
// the pass condition is the caller's.
// Usage: node tools/filigree-check.js rivers_overlap   {overlap, samples, bridged}: maps-site/data/rivers.json sampled once
//                                                      each atlas px, bridge and mouth spans left out, against the print's
//                                                      river ink within 3 atlas px (the ink and the measure are
//                                                      tools/filigree-rivers.js's; never any dark mark)
//        node tools/filigree-check.js imhof_F01        {nw_mean, se_mean, n_nw, n_se}: green minus red of the written
//                                                      maps-site/data/filigree-relief.png over hex F01, on land cells of
//                                                      slope >= 0.3 m per atlas px (raw decode, four side neighbours)
//                                                      whose downhill bearing lies within 60 degrees of NW and of SE
//        node tools/filigree-check.js elder_keep       {elder_entries, elder_requests, via_worker, caches, infra_error}
//                                                      (U26, 2026-12-31; D.elder_not_kept, S-s04-09, S-s04-38): the atlas
//                                                      with its worker (?sw=1) at V2, the switch on and the Elder Chart
//                                                      shown over the modern live era, loaded twice (the second through
//                                                      the worker) and zoomed in; elder_entries counts the tiles-imperial/
//                                                      and tiles-war/ entries of every cache the page can open (null when
//                                                      no Elder Chart tile was asked for, an infra error)
//        node tools/filigree-check.js keep_off         {filigree_requests, requested, pack_requests, infra_error} (U26,
//                                                      2026-12-31; D.keep_off_requests, S-s04-37, R18): the same view with
//                                                      the switch off on a 390 x 664 phone, the Elder Chart's row in the
//                                                      address; "Keep this chart for the table" pressed from the drawer;
//                                                      filigree_requests counts the data/filigree-, data/rivers.json,
//                                                      data/sim-roads.json, notices/ and Elder Chart tile requests made
//                                                      from the press until it ends (null when the press fetched nothing)
// The two browser checks serve the tree from a server.js of their own on a free port and read no clock but the monotonic
// one; a failure of the server, the browser or the page is reported as infra_error, never as a count.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), http = require('http');
const DEM = require('./filigree-dem.js');
const RIVERS = require('./filigree-rivers.js');

const DATA = path.join(__dirname, '..', 'maps-site', 'data');
const X0 = 1060, Y0 = 1240, N = 768, K = 800 / N;                // cell (gx,gy), centre at +0.5; atlas y runs south
const F01 = [1632, 1600, 1664, 1632], MIN_SLOPE = 0.3, HALF_WIDTH = 60, NW = 315, SE = 135;
const r2 = v => Math.round(v * 100) / 100;

function riversOverlap() {
  return RIVERS.overlap(JSON.parse(fs.readFileSync(path.join(DATA, 'rivers.json'), 'utf8')));
}

function imhofF01() {
  const file = path.join(DATA, 'filigree-relief.png');
  const img = cp.execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 24 });
  if (img.length !== N * N * 3) throw new Error('unexpected image size ' + file);
  const H = DEM.load(), sum = [0, 0], n = [0, 0];
  const cells = (a, b, o) => [Math.ceil((a - o) / K - 0.5), Math.ceil((b - o) / K - 0.5) - 1];   // centre in [a, b)
  const [gx0, gx1] = cells(F01[0], F01[2], X0), [gy0, gy1] = cells(F01[1], F01[3], Y0);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const i = gy * N + gx; if (H[i] < 0) continue;
    const dx = (H[i + 1] - H[i - 1]) / (2 * K), dy = (H[i + N] - H[i - N]) / (2 * K);
    if (Math.hypot(dx, dy) < MIN_SLOPE) continue;
    const bearing = (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360;       // of the downhill (-dx, -dy), from north
    [NW, SE].forEach((c, s) => {
      if (Math.abs((bearing - c + 540) % 360 - 180) > HALF_WIDTH) return;
      sum[s] += img[i * 3 + 1] - img[i * 3]; n[s]++;
    });
  }
  const mean = s => n[s] ? r2(sum[s] / n[s]) : null;
  return { nw_mean: mean(0), se_mean: mean(1), n_nw: n[0], n_se: n[1] };
}

// ------------------------------------------------------------------ the browser checks (U26)
const REPO = path.join(__dirname, '..');
const V2 = '1448.6,1527.5,5.1', V2_IN = '1440,1500,6.2';            // docs/filigree/gates/views.json V2, then a closer look
const ELDER_TILE = /\/tiles-(imperial|war)\//;
const KEEP_FIL = /\/data\/filigree-|\/data\/rivers\.json(\?|$)|\/data\/sim-roads\.json(\?|$)|\/notices\/|\/tiles-(imperial|war)\//;
class Infra extends Error {}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => performance.now();

const freePort = () => new Promise((r, j) => { const s = net.createServer(); s.once('error', j); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
function answers(port) {
  return new Promise(r => {
    const q = http.get({ host: '127.0.0.1', port, path: '/maps-site/index.html' }, res => { res.resume(); res.on('end', () => r(res.statusCode === 200)); });
    q.on('error', () => r(false)); q.setTimeout(4000, () => { q.destroy(); r(false); });
  });
}
async function serve() {
  const port = await freePort();
  const ch = cp.spawn(process.execPath, ['server.js'], { cwd: REPO, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  let dead = null; ch.on('exit', c => { dead = 'server.js exited with ' + c; });
  const t0 = now();
  while (now() - t0 < 15000) {
    if (dead) throw new Infra(dead);
    if (await answers(port)) return { port, ch };
    await sleep(150);
  }
  ch.kill(); throw new Infra('server.js did not answer on port ' + port);
}
function loadPlaywright() {
  for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { return require(m); } catch (e) { /* next */ } }
  throw new Infra('playwright not found: set NODE_PATH=/opt/node22/lib/node_modules');
}
async function launch(pw) {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/opt/pw-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
  const args = ['--enable-unsafe-swiftshader'];
  try { return await pw.chromium.launch({ args }); } catch (e) {
    const dirs = fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers').filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : [];
    for (const d of dirs) for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join('/opt/pw-browsers', d, sub);
      if (fs.existsSync(p)) return pw.chromium.launch({ args, executablePath: p });
    }
    throw new Infra('chromium did not launch: ' + String(e.message).split('\n')[0]);
  }
}
// one server, one browser and one context with the worker allowed, torn down whatever happens
async function withAtlas(ctxOpt, body) {
  let srv = null, browser = null;
  try {
    srv = await serve();
    browser = await launch(loadPlaywright());
    const ctx = await browser.newContext({ serviceWorkers: 'allow', ...ctxOpt });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e.message).split('\n')[0]));
    return await body({ ctx, page, errors, base: 'http://127.0.0.1:' + srv.port + '/maps-site/' });
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (srv) srv.ch.kill();
  }
}
async function ready(page, errors) {
  try { await page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, { timeout: 60000 }); } catch (e) {
    throw new Infra('the atlas never came ready' + (errors.length ? ': ' + errors[0] : ''));
  }
}
async function controlled(page) {
  try { await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 30000 }); } catch (e) {
    throw new Infra('the atlas worker never took the page (sw.js with ?sw=1)');
  }
}
// quiet: no request outstanding for 800 ms (at most 30 s)
async function quiet(ctx, live) {
  const t0 = now(); let last = now(), n = live.n;
  while (now() - t0 < 30000) {
    await sleep(100);
    if (live.n !== n || live.open > 0) { n = live.n; last = now(); continue; }
    if (now() - last > 800) return;
  }
}
function track(ctx) {
  const live = { n: 0, open: 0, urls: [] };
  ctx.on('request', r => { live.n++; live.open++; live.urls.push(r.url()); });
  const done = () => { live.open = Math.max(0, live.open - 1); };
  ctx.on('requestfinished', done); ctx.on('requestfailed', done);
  return live;
}

async function elderKeep() {
  return withAtlas({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, async ({ ctx, page, errors, base }) => {
    const live = track(ctx);
    let elder = 0, viaWorker = 0;
    page.on('response', r => { if (ELDER_TILE.test(r.url())) { elder++; if (r.fromServiceWorker()) viaWorker++; } });
    const at = v => base + '?sw=1#view=' + v + '&filigree=1&layers=old_survey,t,0.5';
    await page.goto(at(V2), { waitUntil: 'load' });
    await ready(page, errors);
    await controlled(page);
    await quiet(ctx, live);
    await page.reload({ waitUntil: 'load' });                 // every request of this load goes through the worker
    await ready(page, errors);
    await quiet(ctx, live);
    const shown = await page.evaluate(() => !!document.querySelector('.leaflet-tile-pane .fil-elder'));
    await page.evaluate(v => { const p = v.split(',').map(Number), m = window.ATLAS.map; m.setView(m.unproject([p[0], p[1]], 4), p[2], { animate: false }); }, V2_IN);
    await quiet(ctx, live);
    await sleep(1500);                                        // the worker's own work after its last answer
    const caches = await page.evaluate(async () => {
      const out = {};
      for (const k of await caches.keys()) {
        const ks = await (await caches.open(k)).keys();
        out[k] = { entries: ks.length, elder: ks.filter(q => /\/tiles-(imperial|war)\//.test(q.url)).length };
      }
      return out;
    });
    if (!shown || !elder) throw new Infra('no Elder Chart tile was asked for (shown ' + shown + ')' + (errors.length ? ': ' + errors[0] : ''));
    const entries = Object.values(caches).reduce((t, c) => t + c.elder, 0);
    return { elder_entries: entries, elder_requests: elder, via_worker: viaWorker, caches, page_errors: errors, infra_error: null };
  });
}

async function keepOff() {
  return withAtlas({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, hasTouch: true }, async ({ ctx, page, errors, base }) => {
    const live = track(ctx);
    await page.goto(base + '?sw=1#view=' + V2 + '&layers=old_survey,t,0.5', { waitUntil: 'load' });
    await ready(page, errors);
    await controlled(page);
    await quiet(ctx, live);
    const on = await page.evaluate(() => !!(window.ATLAS.filigree && window.ATLAS.filigree.on));
    if (on) throw new Infra('the table map is on in the sparse view');
    const stop = await page.evaluate(() => window.ATLAS.sheet ? window.ATLAS.sheet.stop('half') : null);
    if (stop !== 'half') throw new Infra('the table drawer did not open (no phone sheet)');
    try {
      await page.waitForFunction(() => { const b = document.getElementById('tdKeep'); return b && !b.hidden && /^Keep this chart for the table/.test(b.textContent); }, null, { timeout: 30000 });
    } catch (e) { throw new Infra('"Keep this chart for the table" was never offered'); }
    await quiet(ctx, live);
    const mark = live.urls.length;
    await page.evaluate(() => document.getElementById('tdKeep').click());
    try {
      await page.waitForFunction(() => document.getElementById('tdKeep').getAttribute('aria-busy') !== 'true', null, { timeout: 300000, polling: 250 });
    } catch (e) { throw new Infra('the press never ended'); }
    await quiet(ctx, live);
    const after = live.urls.slice(mark), fil = after.filter(u => KEEP_FIL.test(u));
    if (!after.length) throw new Infra('the press fetched nothing');
    return { filigree_requests: fil.length, requested: Array.from(new Set(fil)).sort(), pack_requests: after.length, page_errors: errors, infra_error: null };
  });
}

const CHECKS = { rivers_overlap: riversOverlap, imhof_F01: imhofF01, elder_keep: elderKeep, keep_off: keepOff };
const NULLS = { elder_keep: { elder_entries: null }, keep_off: { filigree_requests: null } };

const [name, ...rest] = process.argv.slice(2);
if (!Object.prototype.hasOwnProperty.call(CHECKS, name) || rest.length) {
  console.error('usage: filigree-check.js ' + Object.keys(CHECKS).join(' | '));
  process.exit(2);
}
Promise.resolve().then(() => CHECKS[name]()).then(r => {
  process.stdout.write(JSON.stringify(r) + '\n');
}, e => {
  if (!(e instanceof Infra) && !NULLS[name]) throw e;
  process.stdout.write(JSON.stringify({ ...(NULLS[name] || {}), infra_error: String(e.message || e).split('\n')[0] }) + '\n');
}).catch(e => { console.error(e); process.exit(1); });
