#!/usr/bin/env node
// Anchor track instrument (docs/anchor/plan/plan.md §2.4, Anchor 1a). It measures; scoring is tools/anchor-drift.js --score.
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), cp = require('child_process')
// installed before anything that can throw at load: node's own crash code, 1, means "--check differs" here
const die = e => { process.stderr.write('anchor-measure: ' + (e && e.message || e) + '\n'); process.exit(2) }
if (require.main === module) for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, die)
const M = require('./mobile-capture.js')

const REPO = path.resolve(__dirname, '..')
const TOOL_VERSION = 1
const PROFILE_KEYS = Object.keys(M.PROFILES)
const CONSUMER_PROFILES = ['desktop', 'desktop2x', 'iphone13']
const SEEDS = ['epeshu', 'tamar1374']
const FLOORS = {atlas_px: 0.5, atlas_px2: 1, screen_px: 1, zoom: 0.05, deg: 1, deltaE: 1, ms: 50, count: 0, bool: 0, categorical: 0, iou: 0.005, pct_pt: 0.1}
const PIN_FNS = ['xmur3', 'mulberry32', 'genCityCanvas', 'washMake', 'sampleCityMask']
const OPACITY_FNS = ['worldOpacityUpdate', 'overlayOpacity']
const NZ = 4, ATLAS_W = 4390, ATLAS_H = 2188, FOOT_Z = 7.3, WASH_F = 1.7
const HOOK_AT = 'window.ATLAS={map:map'
const HOOKS = ['placedAnchor', 'capAt', 'worldPOICoord', 'cityBox', 'cityMaxZ', 'footR', 'nearestCity', 'washRefresh', 'overlayOpacity']
const TRIO = ['Tamaron', 'Sokundo', 'Kanae']   // the towns Anchor 6 moves; every other unit must leave their plans alone
const CLASS_REF = {'1x': 'desktop', hidpi: 'iphone13'}   // per DPR class the profile that generates every town; the others a sample
const GEN_RUNS = 2, GEN_LIMIT_MS = 60000, SETVIEW_Z = 7
const DROP = ['timing', 'shots', 'meta']
const MOBILE_DROP = DROP.concat('reach_vs_controls', 'extra_errors')

// ---------------------------------------------------------------- small things
const sleep = ms => new Promise(r => setTimeout(r, ms))
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const log = (...a) => process.stderr.write(a.join(' ') + '\n')
const fail = m => { throw new Error(m) }
const read = f => fs.readFileSync(f, 'utf8')
const readJson = f => { try { return JSON.parse(read(f)) } catch (e) { return fail('cannot read ' + f + ': ' + e.message) } }
const text = v => JSON.stringify(v, null, 1) + '\n'
const writeFile = (f, s) => { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, s) }
const inside = (dir, p) => { const r = path.relative(dir, p); return r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r) }
const rel = p => inside(REPO, p) ? path.relative(REPO, p).split(path.sep).join('/') : p
const canon = v => JSON.stringify(v, (k, x) => isObj(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x)
const r4 = v => v === null ? null : Math.round(v * 1e4) / 1e4
function merge(a, b) { for (const [k, v] of Object.entries(b)) { if (isObj(v) && isObj(a[k])) merge(a[k], v); else a[k] = v } return a }
async function pool(items, jobs, fn) {
  let i = 0
  await Promise.all(Array.from({length: Math.max(1, Math.min(jobs, items.length))}, async () => { while (i < items.length) await fn(items[i++]) }))
}

// ---------------------------------------------------------------- compare, declare, city canvas
function strip(v, drop, skip, pre = '') {
  if (!isObj(v)) return v
  const o = {}
  for (const [k, x] of Object.entries(v)) { const p = pre ? pre + '.' + k : k; if (!drop.includes(k) && !(skip && skip.has(p))) o[k] = strip(x, drop, skip, p) }
  return o
}
function diffKeys(a, b, pre = '', out = []) {
  if (isObj(a) && isObj(b)) for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffKeys(a[k], b[k], pre ? pre + '.' + k : k, out)
  else if (canon(a) !== canon(b)) out.push(pre)
  return out
}
function leafKeys(a, b, pre = '', out = []) {   // diffKeys, but a subtree on one side only names each of its leaves
  const oa = isObj(a), ob = isObj(b)
  if ((oa || ob) && (oa || a == null) && (ob || b == null)) for (const k of new Set([...(oa ? Object.keys(a) : []), ...(ob ? Object.keys(b) : [])])) leafKeys(oa ? a[k] : undefined, ob ? b[k] : undefined, pre ? pre + '.' + k : k, out)
  else if (canon(a) !== canon(b)) out.push(pre)
  return out
}
function compare(a, b) {
  const skip = new Set([a, b].flatMap(c => (c.meta && c.meta.ref_keys) || []))
  const keys = diffKeys(strip(a, DROP, skip), strip(b, DROP, skip)).sort()
  return {n: keys.length, keys, equal: !keys.length}
}
function declare(before, after, accept) {
  if (!isObj(before.atlas) || !isObj(after.atlas)) fail('--declare needs two mobile captures with an atlas section')
  const a = strip(before.atlas, MOBILE_DROP), b = strip(after.atlas, MOBILE_DROP)
  const keys = leafKeys(a, b, 'atlas').sort()
  const allowed = accept.allowed_declared || []
  return {keys, surplus_keys: keys.filter(k => !allowed.includes(k)).length}
}
function cityCanvas(before, after, after2) {
  const caps = [before, after, after2]
  if (caps.some(c => !isObj(c.atlas))) fail('--compare-city-canvas needs three mobile captures with an atlas section')
  const profiles = Object.keys(after.atlas).sort()
  if (caps.some(c => canon(Object.keys(c.atlas).sort()) !== canon(profiles))) fail('the three captures hold different profiles')
  const get = (c, p) => { const v = c.atlas[p].city_canvas; if (!isObj(v) || !Object.keys(v).length) fail('no city_canvas for ' + p); return v }
  const differing = new Set(), keyset = new Set(), classes = new Set(); let unstable = 0
  for (const p of profiles) {
    const [b, a, a2] = caps.map(c => get(c, p))
    for (const t of new Set([...Object.keys(b), ...Object.keys(a)])) { if (!(t in a) || !(t in b)) keyset.add(t); else if (a[t] !== b[t]) differing.add(t) }
    for (const t of new Set([...Object.keys(a), ...Object.keys(a2)])) if (a[t] !== a2[t]) unstable++
    if (!M.PROFILES[p]) fail('unknown profile ' + p)
    if (M.PROFILES[p].dpr > 1) classes.add(canon(a))
  }
  return {city_canvas: {differing: differing.size, keyset_changed: keyset.size, dpr_gt1_classes: classes.size, unstable}, differing_towns: [...differing].sort(), keyset_towns: [...keyset].sort(), profiles}
}

// ---------------------------------------------------------------- the capture lock (tools/mobile-capture.js holds the same file; it exports no helper)
const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')
const BOOT_ID = (() => { try { return read('/proc/sys/kernel/random/boot_id').trim() } catch (e) { return '' } })()
let held = false
const pidAlive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
function unlock() {
  if (!held) return
  held = false
  try { if (JSON.parse(read(LOCK_FILE)).pid === process.pid) fs.unlinkSync(LOCK_FILE) } catch (e) { /* already gone */ }
}
async function lock() {
  if (held) return
  const t0 = Date.now(); let told = false
  for (;;) {
    try {
      fs.writeFileSync(LOCK_FILE, JSON.stringify({pid: process.pid, boot: BOOT_ID, started: new Date().toISOString(), argv: process.argv.slice(2)}), {flag: 'wx'})
      held = true; process.on('exit', unlock); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(2))
      return
    } catch (e) { if (e.code !== 'EEXIST') throw e }
    let raw = null, cur = null; try { raw = read(LOCK_FILE); cur = JSON.parse(raw) } catch (e) { /* being written, or gone */ }
    if (raw !== null && !cur && Date.now() - t0 < 1000) { await sleep(50); continue }
    if (!cur || !Number.isInteger(cur.pid) || cur.pid === process.pid || !pidAlive(cur.pid) || (cur.boot && BOOT_ID && cur.boot !== BOOT_ID)) {
      try { if (read(LOCK_FILE) === raw) fs.unlinkSync(LOCK_FILE) } catch (e) { /* lost the race: look again */ }
      continue
    }
    if (Date.now() - t0 > 3 * 3600e3) fail('another capture still holds the lock (pid ' + cur.pid + ')')
    if (!told) { log('waiting for the capture lock (pid ' + cur.pid + ', since ' + cur.started + ')'); told = true }
    await sleep(15000)
  }
}

// ---------------------------------------------------------------- browser plumbing
async function withBrowser(ctx, fn) {
  await lock()
  const env = {cdn: M.resolveCdn(ctx.cdnDir), pw: M.loadPlaywright(), server: await M.startServer(ctx.root, 0)}
  if (env.server.port === 8544) { await env.server.close(); env.server = await M.startServer(ctx.root, 0) }
  try { env.browser = await M.launch(env.pw); ctx.env = env; return await fn() } finally { if (env.browser) await env.browser.close(); await env.server.close() }
}
async function withServers(ctxs, jobs, fn) {   // one browser, one server per tree (the self-test's replayed apps)
  await lock()
  const pw = M.loadPlaywright(), browser = await M.launch(pw)
  try {
    await pool(ctxs, jobs, async c => {
      let server = await M.startServer(c.root, 0)
      if (server.port === 8544) { await server.close(); server = await M.startServer(c.root, 0) }
      try { c.env = {cdn: null, pw, server, browser}; c.result = await fn(c) } finally { await server.close() }
    })
  } finally { await browser.close() }
}
function errorCount(P) {   // mobile-capture's errorsOf: a "Failed to load resource" line is explained only when its own URL is on a host this run aborted
  const hostOf = u => { try { return new URL(u).host } catch (e) { return null } }
  const own = hostOf(P.net.origin), gone = new Set(P.aborted.map(a => hostOf(a.url)).concat(P.rec.failed.filter(u => !u.startsWith(P.net.origin)).map(hostOf)).filter(h => h && h !== own))
  const explained = P.rec.console.filter((t, i) => /Failed to load resource/.test(t) && gone.has(hostOf(P.rec.consoleUrl[i] || ''))).length
  const fixed = t => own ? t.split(own).join('localhost:PORT') : t   // the server port is new every run; a stack quoting it is still the same message
  return {console: P.rec.console.length, page: P.rec.page.length, unexplained: P.rec.console.length - explained + P.rec.page.length, messages: P.rec.console.concat(P.rec.page).slice(0, 6).map(fixed)}
}
async function settle(P, quietMs = 600, max = 90000) {   // no map image loading, the app origin idle, and the same image set and map box from poll to poll
  const t0 = Date.now(); let quiet = 0, last = null
  while (Date.now() - t0 < max) {
    const s = await P.page.evaluate(() => {
      const m = document.getElementById('map'), imgs = [...document.querySelectorAll('#map img')]
      return {busy: document.querySelectorAll('#map .leaflet-tile-loading').length + imgs.filter(i => !i.complete).length + (document.fonts.status === 'loaded' ? 0 : 1),
        sig: (m ? m.clientWidth + 'x' + m.clientHeight : '') + imgs.map(i => i.src.length + ':' + i.src.slice(-48)).join('|')}
    })
    quiet = !s.busy && P.net.pending <= 0 && s.sig === last ? quiet + 100 : 0
    last = s.sig
    if (quiet >= quietMs) return
    await sleep(100)
  }
  fail('the page never settled')
}
async function readyOrFault(P) {   // the errors tour counts an app that throws during boot: it stops waiting 5 s after a page error
  const t0 = Date.now(); let fault = 0
  while (Date.now() - t0 < 120000) {
    if (await P.page.evaluate(() => !!(window.ATLAS && window.ATLAS.ready))) return true
    if (P.rec.page.length && !fault) fault = Date.now()
    if (fault && Date.now() - fault > 5000) break
    await sleep(250)
  }
  P.rec.page.push('ATLAS.ready was never set')
  return false
}
// tolerant: a page that never becomes ready is returned with P.unready set. opt: prof (a viewport in place of the profile's own),
// hash (a deep link at boot), boot (record what the first worldCityUpdate and handleHash saw), before (routes, added before the load)
async function openAtlas(ctx, profile, hook, tolerant, opt = {}) {
  const env = ctx.env, P = await M.openPage(env, profile, 'atlas', {profile: opt.prof || M.PROFILES[profile], hw: 8, mem: 8, sw: 'block', vclock: 'auto'})
  try {
    if (hook) {   // the page's closure-local readers are published in the served bytes only; the file on disk and its sha are untouched
      const src = read(path.join(ctx.root, 'maps-site/index.html')), i = src.indexOf(HOOK_AT)
      if (i < 0) fail('maps-site/index.html lost the literal ' + HOOK_AT)
      const mask = "window.__am.maskApplied=function(k){return typeof MASKQ==='undefined'?null:!!(MASKQ[k]&&MASKQ[k].applied);};"   // the melded plan has replaced the synthetic one
      const frame = "window.__am.filBusy=function(){return typeof FIL==='undefined'?0:FIL.q.length+FIL.pq.length+(FIL.pump?1:0)+(FIL.pt?1:0);};" +   // the table map's queued work
        "window.__am.filData=function(){return typeof FIL==='undefined'?Promise.resolve(0):Promise.all([FIL.cty,FIL.ctr].filter(Boolean)).then(function(){return 0;});};" +   // 0, never the data: nothing is serialised back
        "window.__am.frameBusy=function(){return typeof FEATHERQ==='number'?FEATHERQ:0;};"
      let body = src.slice(0, i) + 'window.__am={' + HOOKS.concat(opt.hooks || []).map(n => n + ':typeof ' + n + "==='function'?" + n + ':null').join(',') + '};' + mask + frame + src.slice(i)
      if (opt.boot) for (const fn of ['worldCityUpdate', 'handleHash']) {
        const head = 'function ' + fn + '(){'
        if (body.split(head).length !== 2) fail('maps-site/index.html lost the literal ' + head)
        body = body.replace(head, () => head + "(function(F){if(F." + fn + ")return;var a=CITY_ANCHORS['Epēshu'],p=typeof placedAnchor==='function'?placedAnchor('Epēshu'):null;F." + fn + "=JSON.parse(JSON.stringify({raw:a||null,placed:p||null}));})(window.__amFirst=window.__amFirst||{});")
      }
      await P.page.route(u => u.origin === env.server.origin && /\/maps-site\/(index\.html)?$/.test(u.pathname), r => r.fulfill({status: 200, contentType: 'text/html; charset=utf-8', body}).catch(() => {}))
    }
    if (opt.before || ctx.before) await (opt.before || ctx.before)(P)
    await P.page.goto(env.server.origin + '/maps-site/?v=am' + (opt.hash || ''), {waitUntil: 'load'})
    if (tolerant) { if (!await readyOrFault(P)) { P.unready = true; return P } }
    else await P.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, {timeout: 120000})
    await P.page.evaluate(() => { const c = window.ATLAS.contents; if (c && c.close) c.close() })
    await settle(P)
    return P
  } catch (e) { await P.close(); throw e }
}
async function view(P, x, y, z) {   // z 'fit' = the whole chart; the zoom cap rises on moveend, so a capped first setView is repeated
  for (let i = 0; i < 3; i++) {
    const short = await P.page.evaluate(([x, y, z, nz, w, h]) => {
      const m = window.ATLAS.map, to = z === 'fit' ? m.getBoundsZoom(window.L.latLngBounds(m.unproject([0, 0], nz), m.unproject([w, h], nz))) : z
      m.setView(m.unproject([x, y], nz), to, {animate: false})
      return m.getZoom() < to - 0.01
    }, [x, y, z, NZ, ATLAS_W, ATLAS_H])
    await settle(P, 400)
    if (!short) break
  }
  await P.page.evaluate(() => window.__vc.pump(90))
  await settle(P, 300)
}
async function shoot(P) {
  await P.page.emulateMedia({reducedMotion: 'reduce'})
  await P.page.evaluate(() => { window.__vc.auto = false })
  await sleep(150)
  try { return await P.page.screenshot({animations: 'disabled', caret: 'hide', scale: 'css'}) } finally { await P.page.emulateMedia({reducedMotion: null}); await P.page.evaluate(() => { window.__vc.auto = true }) }
}
function viewState(P) {   // screen = origin + scale * atlas px (CRS.Simple is linear)
  return P.page.evaluate(nz => {
    const L = window.L, map = window.ATLAS.map, mc = map.getContainer(), off = mc.getBoundingClientRect(), R = Math.round
    const at = ll => { const p = map.latLngToContainerPoint(ll); return [p.x + off.left, p.y + off.top] }
    const shown = el => { if (!el || !el.isConnected) return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = el.getBoundingClientRect(); return r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight ? r : null }
    const markers = []; let overlay = null
    map.eachLayer(l => {
      if (l instanceof L.ImageOverlay && l.options.pane === 'pCity') { const b = l.getBounds(), p = map.project(b.getNorthWest(), nz), q = map.project(b.getSouthEast(), nz); overlay = [p.x, p.y, q.x, q.y].map(v => +v.toFixed(3)) }
      if (!(l instanceof L.Marker)) return
      const a = at(l.getLatLng()), name = String(l.options.title || (l._icon && l._icon.textContent) || '').trim().slice(0, 60), tip = l.getTooltip && l.getTooltip()
      for (const [kind, el] of [['icon', l._icon], ['tip', tip && tip._container]]) { const r = shown(el); if (r) markers.push([kind, l.options.pane, name, R(r.x), R(r.y), R(r.width), R(r.height), R(a[0]), R(a[1])]) }
    })
    markers.sort((p, q) => JSON.stringify(p) < JSON.stringify(q) ? -1 : 1)
    return {zoom: +map.getZoom().toFixed(4), origin: at(map.unproject([0, 0], nz)).map(R), scale: +Math.pow(2, map.getZoom() - nz).toFixed(6), overlay, panes: Object.keys(map.getPanes()).sort(), tiers: [...mc.classList].filter(c => /tier|uncharted/.test(c)).sort(), markers}
  }, NZ)
}
async function cityFacts(P) {   // every raw anchor, and the registered footprint of each canon chart
  const f = await P.page.evaluate(() => {
    const A = window.ATLAS, H = window.__am, anchors = {}, canonBox = {}
    if (!H.cityBox) return null
    for (const k of Object.keys(A.cityAnchors).sort()) {
      const a = A.cityAnchors[k], reg = A.cityReg[k]
      anchors[k] = [a.atlasX, a.atlasY]
      if (reg && reg.prov === 'canon') { const p = H.placedAnchor ? H.placedAnchor(k) : a, b = H.cityBox(p, reg.w, reg.h); canonBox[k] = {x: p.atlasX, y: p.atlasY, hw: b.hw, hh: b.hh} }
    }
    return {anchors, canon: canonBox}
  })
  if (!f || !Object.keys(f.canon).length) fail('the atlas exposes no cityBox or no canon chart')
  return f
}
function nearestOther(facts) {   // the generated town nearest the first canon chart: a derived name, never a typed one
  const skip = Object.keys(facts.canon), [x, y] = facts.anchors[skip.sort()[0]]
  const d = k => Math.hypot(facts.anchors[k][0] - x, facts.anchors[k][1] - y)
  return Object.keys(facts.anchors).filter(k => !skip.includes(k)).sort((a, b) => d(a) - d(b) || (a < b ? -1 : 1))[0]
}
function viewDefs(facts) {
  const charts = Object.keys(facts.canon).sort(), at = (k, z) => ({x: facts.anchors[k][0], y: facts.anchors[k][1], z})
  const defs = {whole: {x: ATLAS_W / 2, y: ATLAS_H / 2, z: 'fit'}, region: at(charts[0], 5)}
  for (const k of charts) defs['city_' + k] = at(k, FOOT_Z)
  const other = nearestOther(facts)
  if (other) defs.census = at(other, FOOT_Z)
  return defs
}

// ---------------------------------------------------------------- footprint shots, identity, the below-z_native diff
async function footprintViews(ctx, refFoot) {
  const views = {}, shots = {}, at = {}, atShots = {}; let facts = null
  await pool(PROFILE_KEYS, ctx.jobs, async p => {
    const P = await openAtlas(ctx, p, true)
    try {
      const f = await cityFacts(P)
      if (p === PROFILE_KEYS[0]) facts = f
      const take = async (def, name) => {
        await view(P, def.x, def.y, def.z)
        const state = await viewState(P), buf = await shoot(P), file = path.join(ctx.shotsDir, p + '-' + name + '.png')
        writeFile(file, buf)
        return [{x: def.x, y: def.y, z: def.z, ...state}, {path: rel(file), sha: sha(buf)}]
      }
      views[p] = {}; shots[p] = {}; at[p] = {}; atShots[p] = {}
      for (const [name, def] of Object.entries(viewDefs(f))) [views[p][name], shots[p][name]] = await take(def, name)
      for (const [name, r] of Object.entries((refFoot && refFoot.views[p]) || {})) {   // identity looks where the reference looked, even if an anchor has since moved
        const own = views[p][name]
        if (own && own.x === r.x && own.y === r.y && own.z === r.z) { at[p][name] = own; atShots[p][name] = shots[p][name] }
        else [at[p][name], atShots[p][name]] = await take(r, name + '.ref')
      }
    } finally { await P.close() }
  })
  const ordered = o => Object.fromEntries(PROFILE_KEYS.map(p => [p, o[p]]))
  return {anchors: facts.anchors, canon: facts.canon, views: ordered(views), shots: ordered(shots), at: ordered(at), atShots: ordered(atShots)}
}
function readShot(ctx, s) {
  const f = [path.resolve(REPO, s.path), path.resolve(ctx.root, s.path)].find(x => fs.existsSync(x))
  if (!f) fail('missing shot ' + s.path)
  const buf = fs.readFileSync(f)
  if (sha(buf) !== s.sha) fail('shot changed since its capture: ' + s.path)
  return M.pngDecode(buf)
}
const screenRect = (v, x0, y0, x1, y1, pad) => [Math.floor(v.origin[0] + x0 * v.scale) - pad, Math.floor(v.origin[1] + y0 * v.scale) - pad, Math.ceil(v.origin[0] + x1 * v.scale) + pad, Math.ceil(v.origin[1] + y1 * v.scale) + pad]
const inRect = (x, y, r) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]
const washRects = (v, canonBoxes) => {   // every registered footprint x WASH_F: the canon charts, and whichever generated plan the view draws
  const boxes = Object.values(canonBoxes), o = v.overlay
  if (o) boxes.push({x: (o[0] + o[2]) / 2, y: (o[1] + o[3]) / 2, hw: (o[2] - o[0]) / 2, hh: (o[3] - o[1]) / 2})
  return boxes.map(c => screenRect(v, c.x - c.hw * WASH_F, c.y - c.hh * WASH_F, c.x + c.hw * WASH_F, c.y + c.hh * WASH_F, 2))
}
function diffPixels(a, b, include, exclude) {   // mobile-capture's threshold: a pixel differs when a channel moves by more than 8
  if (a.w !== b.w || a.h !== b.h) return a.w * a.h
  const box = include || [0, 0, a.w, a.h]; let n = 0
  for (let y = Math.max(0, box[1]); y < Math.min(a.h, box[3]); y++) for (let x = Math.max(0, box[0]); x < Math.min(a.w, box[2]); x++) {
    const i = (y * a.w + x) * 4
    if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > 8 && !(exclude || []).some(r => inRect(x, y, r))) n++
  }
  return n
}
function movedPoints(ctx, ref, cur) {   // old and new places of every moved anchor and alias-table twin
  const old = [], neu = []
  for (const k of new Set([...Object.keys(ref.anchors), ...Object.keys(cur.anchors)])) {
    const a = ref.anchors[k], b = cur.anchors[k]
    if (canon(a) !== canon(b)) { if (a) old.push(a); if (b) neu.push(b) }
  }
  const file = path.join(ctx.root, 'docs/anchor/data/aliases.json')
  if (fs.existsSync(file)) {
    const pt = v => Array.isArray(v) && v.length === 2 ? v : v && typeof v.x === 'number' ? [v.x, v.y] : v && typeof v.atlasX === 'number' ? [v.atlasX, v.atlasY] : null
    const walk = v => { if (!v || typeof v !== 'object') return; const a = pt(v.from || v.old), b = pt(v.to || v.new); if (a) old.push(a); if (b) neu.push(b); Object.values(v).forEach(walk) }
    walk(readJson(file))
  }
  return {old, neu}
}
const glyphRects = (v, points) => points.flatMap(([x, y]) => {
  const sx = v.origin[0] + x * v.scale, sy = v.origin[1] + y * v.scale
  return [[Math.floor(sx) - 12, Math.floor(sy) - 12, Math.ceil(sx) + 12, Math.ceil(sy) + 12]]
    .concat(v.markers.filter(m => Math.abs(m[7] - sx) <= 3 && Math.abs(m[8] - sy) <= 3).map(m => [m[3] - 2, m[4] - 2, m[3] + m[5] + 2, m[4] + m[6] + 2]))
})
function identity(ctx, refCap, cur) {
  const ref = refCap.footprint, refShots = refCap.shots.footprint, moved = movedPoints(ctx, ref, cur), failing = []
  for (const p of PROFILE_KEYS) {
    if (!ref.views[p] || !Object.keys(ref.views[p]).length) { failing.push({profile: p, view: '*', what: 'missing'}); continue }
    for (const name of Object.keys(ref.views[p])) {
      const a = ref.views[p][name], b = cur.at[p][name], add = (what, n) => failing.push({profile: p, view: name, what, n})
      const mask = [...washRects(a, ref.canon), ...washRects(b, cur.canon), ...glyphRects(a, moved.old), ...glyphRects(b, moved.neu)]
      const px = diffPixels(readShot(ctx, refShots[p][name]), readShot(ctx, cur.atShots[p][name]), null, mask)
      if (px) add('pixels', px)
      const outside = v => v.markers.filter(m => !mask.some(r => inRect(m[7], m[8], r))).map(m => canon(m))
      const x = outside(a), y = outside(b)
      if (canon(x) !== canon(y)) add('markers', x.filter(m => !y.includes(m)).length + y.filter(m => !x.includes(m)).length)
      for (const what of ['zoom', 'panes', 'tiers']) if (canon(a[what]) !== canon(b[what])) add(what, 1)
    }
  }
  return {identity_outside_footprints_failing: failing.length, identity: {failing, moved_points: moved.old.length + moved.neu.length}}
}
function overlayDiff(ctx, refCap, cur) {
  const per = {}; let total = 0, compared = 0
  for (const p of PROFILE_KEYS) for (const [name, a] of Object.entries(refCap.footprint.views[p] || {})) {
    if (a.z !== FOOT_Z || !a.overlay) continue
    const n = diffPixels(readShot(ctx, refCap.shots.footprint[p][name]), readShot(ctx, cur.atShots[p][name]), screenRect(a, a.overlay[0], a.overlay[1], a.overlay[2], a.overlay[3], -1))
    compared++; total += n; if (n) per[p + ' ' + name] = n
  }
  return {overlay_below_z_native_diff: compared ? total : null, overlay_below_z_native: {compared, per}}
}
async function footprints(ctx) {   // one walk serves footprint-shots and identity
  if (!ctx.foot) ctx.foot = await footprintViews(ctx, ctx.ref && ctx.ref.footprint)
  return ctx.foot
}
const hasFoot = c => !!(c && c.footprint && c.footprint.views && c.shots && c.shots.footprint)
function needFootRef(ctx, id) {
  if (!ctx.ref) fail('--probe ' + id + ' needs --ref <capture>')
  if (!hasFoot(ctx.ref)) fail(ctx.refPath + ' holds no footprint shots')
}
async function probeFootprints(ctx) {
  if (ctx.probeMode && ctx.ref) needFootRef(ctx, 'footprint-shots')
  const cur = await footprints(ctx)
  const out = {footprint: {anchors: cur.anchors, canon: cur.canon, views: cur.views}, shots: {footprint: cur.shots}}
  if (!hasFoot(ctx.ref)) return {out}
  return {out: merge(out, overlayDiff(ctx, ctx.ref, cur)), refKeys: ['overlay_below_z_native_diff', 'overlay_below_z_native']}
}
async function probeIdentity(ctx) {
  if (ctx.probeMode) needFootRef(ctx, 'identity')
  if (!hasFoot(ctx.ref)) return {out: {}}
  return {out: identity(ctx, ctx.ref, await footprints(ctx)), refKeys: ['identity_outside_footprints_failing', 'identity']}
}

// ---------------------------------------------------------------- consumers: does every reader of a DM chart's place agree
// Every value is atlas px. A zoom is scored as the footprint side it implies (mx / 2^(z - NZ)), so a cap or fly zoom off by
// one scale step reads like a footprint drawn at the wrong size. full = also the pure readers (one reading per chart is enough)
function pageCity([key, nz, full]) {
  const L = window.L, A = window.ATLAS, H = window.__am, map = A.map, reg = A.cityReg[key], a = H.placedAnchor ? H.placedAnchor(key) : A.cityAnchors[key]
  const box = H.cityBox(a, reg.w, reg.h), ref = reg.poiRef || {w: reg.w, h: reg.h}, pois = reg.pois || []
  const proj = (ll, z) => map.project(ll, z === undefined ? nz : z)
  const poiAt = p => [box.x0 + p.x / ref.w * box.fw, box.y0 + p.y / ref.h * box.fh]
  const layers = []; map.eachLayer(l => layers.push(l))
  const images = pane => layers.filter(l => l instanceof L.ImageOverlay && l.options.pane === pane)
  const edgeDev = (b, want) => Math.max(Math.abs(b[0] - want[0]), Math.abs(b[1] - want[1]), Math.abs(b[2] - want[2]), Math.abs(b[3] - want[3]))
  const boxDev = (o, want) => {
    if (!o.length) return null
    return Math.max(...o.map(l => { const b = l.getBounds(), p = proj(b.getNorthWest()), q = proj(b.getSouthEast()); return edgeDev([p.x, p.y, q.x, q.y], want) }))
  }
  // washMake's overlay only: another image in pCityWash (Anchor 4's sea fill, zIndex 2, an svg) is placed by its own polygon
  const washes = images('pCityWash').filter(l => (l.options.zIndex == null || l.options.zIndex === 1) && !/^data:image\/svg/i.test(String(l._url)))
  const marks = layers.filter(l => l instanceof L.Marker && l.options.pane === 'pCityPOI').map(m => ({m, p: pois.find(q => String(q.n) === m._icon.textContent.trim())}))
  const whole = pois.length > 0 && marks.length === pois.length && marks.every(k => k.p)
  const mx = Math.max(reg.w, reg.h), side = Math.max(box.fw, box.fh), cmz = H.cityMaxZ(a, reg.w, reg.h)
  const sizeDev = z => nz + Math.log2(mx / side) >= 11.5 ? (Math.abs(z - 11.5) < 1e-3 ? 0 : side) : Math.abs(mx / Math.pow(2, z - nz) - side)
  const zDev = (z, w) => Math.abs(mx / Math.pow(2, z - nz) - mx / Math.pow(2, w - nz))
  // the cap this chart may have at its centre: Z_STREET only where cityRecord reports the drawn band (Anchors 7, 8) or cityMaxZ is
  // itself clamped there; otherwise cityMaxZ of the placed record, or the record's own z_native
  let rec = null
  if (typeof A.cityRecord === 'function') try { rec = A.cityRecord(key) } catch (e) { rec = null }
  const allowed = [cmz].concat(rec && typeof rec.z_native === 'number' ? [rec.z_native] : [], rec && rec.hasDrawn !== false && (rec.top === 11.5 || rec.hasDrawn === true) ? [11.5] : [])
  const capDev = (z, f) => Math.min(...allowed.map(v => Math.abs(z - v) < 1e-6 ? 0 : f(v)))
  // the map's applied cap: capAt at the centre, or max(capAt, zoom) under Anchor 2's ratchet; before capAt, cityMaxZ. Scored
  // against the allowed cap, not capAt's own answer, so a wrong capAt shows here as well
  const cap = map.getMaxZoom(), zoom = map.getZoom(), c = H.capAt ? H.capAt(a.atlasX, a.atlasY) : null
  const r = {
    overlay: boxDev(images('pCity'), [box.x0, box.y0, box.x1, box.y1]),
    wash: boxDev(washes, [a.atlasX - box.hw * 1.7, a.atlasY - box.hh * 1.7, a.atlasX + box.hw * 1.7, a.atlasY + box.hh * 1.7]),
    halos: whole ? Math.max(...marks.map(k => { const g = proj(k.m.getLatLng()), w = poiAt(k.p); return Math.hypot(g.x - w[0], g.y - w[1]) })) : null,
    mapCap: c === null ? zDev(cap, cmz) : capDev(cap, v => Math.min(zDev(cap, v), zDev(cap, Math.min(11.5, Math.max(v, zoom))))),
    pois: pois.length, markers: marks.length, halo_to_badge: null, anchor_to_badge: null}
  if (full) {
    r.worldPOICoord = H.worldPOICoord && pois.length ? Math.max(...pois.map(p => { const ll = H.worldPOICoord(key, p.n), w = poiAt(p); if (!ll) return 1e9; const g = proj(ll); return Math.hypot(g.x - w[0], g.y - w[1]) })) : null
    r.cityMaxZ = sizeDev(cmz)
    // a catchment's edge names its own centre. Walk 72 rays out from the placed anchor until the predicate fails. An edge that a
    // neighbour may have cut (another anchor, placed or raw, within edge + max(2, edge/4) of it) is a bisector, not the catchment:
    // only the other edges are fitted, whatever radius the catchment has
    const others = Object.keys(A.cityAnchors).filter(k => k !== key).flatMap(k => [A.cityAnchors[k], H.placedAnchor ? H.placedAnchor(k) : null]).filter(Boolean)
    const walk = inside => {
      const edge = (dx, dy) => {
        const is = t => inside(a.atlasX + dx * t, a.atlasY + dy * t)
        let lo = 0, hi = 1
        while (is(hi)) { lo = hi; hi += 1; if (hi > 20 * side) return null }
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (is(m)) lo = m; else hi = m }
        return lo
      }
      const pts = []
      for (let i = 0; i < 72; i++) {
        const x = Math.cos(i * Math.PI / 36), y = Math.sin(i * Math.PI / 36), t = edge(x, y)
        if (t === null) continue
        const ex = a.atlasX + x * t, ey = a.atlasY + y * t
        if (others.some(o => Math.hypot(ex - o.atlasX, ey - o.atlasY) <= t + Math.max(2, t / 4))) continue
        pts.push([x * t, y * t])
      }
      if (pts.length < 3) return null
      // least-squares circle, exact for points on one circle; a catchment of another shape counts its worst point off it
      const mean = i => pts.reduce((s, p) => s + p[i], 0) / pts.length, gx = mean(0), gy = mean(1)
      let uu = 0, uv = 0, vv = 0, bu = 0, bv = 0
      for (const p of pts) { const u = p[0] - gx, v = p[1] - gy, q = u * u + v * v; uu += u * u; uv += u * v; vv += v * v; bu += u * q / 2; bv += v * q / 2 }
      const det = uu * vv - uv * uv, cu = (bu * vv - bv * uv) / det, cv = (bv * uu - bu * uv) / det, rad = Math.sqrt(cu * cu + cv * cv + (uu + vv) / pts.length)
      return Math.max(Math.hypot(gx + cu, gy + cv), ...pts.map(p => Math.abs(Math.hypot(p[0] - gx - cu, p[1] - gy - cv) - rad)))
    }
    // capAt and placedAnchor arrive together, so one without the other is unmeasured, never skipped. Its value is a cap, not a size:
    // one of the allowed caps above, else off by the footprint side the nearest of them implies
    r.capAt = H.placedAnchor ? null : 'absent'
    if (H.capAt) {
      const fit = walk((x, y) => Math.abs(H.capAt(x, y) - c) < 1e-9)
      r.capAt = fit === null ? null : Math.max(fit, capDev(c, v => zDev(c, v)))
    }
    r.nearestCity = 'absent'
    if (H.nearestCity) {   // the overlay-selection catchment: the record at the placed centre, centred on it
      const n = H.nearestCity(a.atlasX, a.atlasY)
      if (!n || n.name !== key || !n.a) r.nearestCity = 1e9
      else {
        let at = Math.hypot(n.a.atlasX - a.atlasX, n.a.atlasY - a.atlasY)
        if (!at && JSON.stringify(n.a) !== JSON.stringify(a)) { const b = H.cityBox(n.a, reg.w, reg.h); at = edgeDev([b.x0, b.y0, b.x1, b.y1], [box.x0, box.y0, box.x1, box.y1]) }
        const fit = walk((x, y) => { const m = H.nearestCity(x, y); return !!m && m.name === key })
        r.nearestCity = fit === null ? null : Math.max(at, fit)
      }
    }
    r.record = 'absent'
    if (typeof A.cityRecord === 'function') {   // Anchor 4's hand-off: its box and z_native are the placed chart's
      const b = !rec || !rec.box ? null : Array.isArray(rec.box) && rec.box.length === 4 ? rec.box
        : typeof rec.box.x0 === 'number' ? [rec.box.x0, rec.box.y0, rec.box.x1, rec.box.y1]
        : typeof rec.box.hw === 'number' ? ((x, y) => typeof x === 'number' ? [x - rec.box.hw, y - rec.box.hh, x + rec.box.hw, y + rec.box.hh] : null)(rec.box.x === undefined ? rec.box.atlasX : rec.box.x, rec.box.y === undefined ? rec.box.atlasY : rec.box.y) : null
      r.record = !b || b.some(v => typeof v !== 'number') || typeof rec.z_native !== 'number' ? 1e9 : Math.max(edgeDev(b, [box.x0, box.y0, box.x1, box.y1]), zDev(rec.z_native, cmz))
    }
  }
  const chart = images('pCity')[0]
  if (whole && chart) {   // exact projections: Leaflet's whole-pixel rounding of each layer is not a registration error
    const z = map.getZoom(), b = chart.getBounds(), p = proj(b.getNorthWest(), z), q = proj(b.getSouthEast(), z)
    let halo = 0, anchor = 0
    for (const k of marks) {
      const icon = k.m._icon, ring = icon.querySelector('.poi-mk') || icon, i = icon.getBoundingClientRect(), h = ring.getBoundingClientRect(), ia = L.point(k.m.options.icon.options.iconAnchor || [0, 0])
      const g = proj(k.m.getLatLng(), z), bx = p.x + k.p.x / ref.w * (q.x - p.x), by = p.y + k.p.y / ref.h * (q.y - p.y)
      halo = Math.max(halo, Math.hypot(g.x + h.left + h.width / 2 - i.left - ia.x - bx, g.y + h.top + h.height / 2 - i.top - ia.y - by))
      anchor = Math.max(anchor, Math.hypot(g.x - bx, g.y - by))
    }
    r.halo_to_badge = halo; r.anchor_to_badge = anchor
  }
  return r
}
async function pageFly([key, nz]) {   // the destination, and the target zoom flyIntoCity asks for from below it (z_native - 0.5)
  const A = window.ATLAS, H = window.__am, map = A.map, reg = A.cityReg[key], a = H.placedAnchor ? H.placedAnchor(key) : A.cityAnchors[key]
  const box = H.cityBox(a, reg.w, reg.h), ref = reg.poiRef || {w: reg.w, h: reg.h}, poi = (reg.pois || [])[0]
  const mx = Math.max(reg.w, reg.h), cmz = H.cityMaxZ(a, reg.w, reg.h), zDev = (z, w) => Math.abs(mx / Math.pow(2, z - nz) - mx / Math.pow(2, w - nz))
  const goals = [[0, [a.atlasX, a.atlasY]]].concat(poi ? [[poi.n, [box.x0 + poi.x / ref.w * box.fw, box.y0 + poi.y / ref.h * box.fh]]] : [])
  const real = map.flyTo, got = []; let dev = 0
  map.flyTo = (d, z) => { got.push([d, z]); return map }
  try {
    for (const [n, want] of goals) {
      got.length = 0
      map.setView(map.unproject([a.atlasX, a.atlasY], nz), 6, {animate: false})
      const z0 = map.getZoom()
      A.descend(key, n || undefined)
      for (let i = 0; i < 200 && !got.length; i++) await new Promise(r => setTimeout(r, 25))
      if (!got.length || typeof got[0][1] !== 'number') return null
      const g = map.project(got[0][0], nz), z = got[0][1], wz = Math.max(z0, cmz - 0.5), clamp = H.capAt ? Math.min(wz, H.capAt(g.x, g.y)) : wz   // Anchor 2: min(request, capAt(dest))
      dev = Math.max(dev, Math.hypot(g.x - want[0], g.y - want[1]), Math.min(zDev(z + 0.5, wz + 0.5), zDev(z + 0.5, clamp + 0.5)))
    }
  } finally { map.flyTo = real }
  return dev
}
const CONSUMERS = ['overlay', 'wash', 'halos', 'worldPOICoord', 'cityMaxZ', 'mapCap', 'capAt', 'nearestCity', 'record', 'fly']
function foldReadings(rs) {   // the worst of several readings of one chart; an unmeasured (null) reading stays unmeasured
  const out = {...rs[0]}
  for (const r of rs.slice(1)) for (const [n, v] of Object.entries(r)) {
    if (n === 'pois' || n === 'markers') continue
    const u = out[n]
    out[n] = !(n in out) ? v : typeof u === 'number' && typeof v === 'number' ? Math.max(u, v) : u === null || v === null ? null : u
  }
  return out
}
function pageSea([w, h]) {   // the atlas point farthest from every anchor, raw or placed: a view there drops the city overlay
  const A = window.ATLAS, H = window.__am, pts = Object.keys(A.cityAnchors).flatMap(k => [A.cityAnchors[k], H.placedAnchor ? H.placedAnchor(k) : null]).filter(Boolean)
  let best = null
  for (let y = 100; y <= h - 100; y += 50) for (let x = 100; x <= w - 100; x += 50) {
    const d = Math.min(...pts.map(p => Math.hypot(p.atlasX - x, p.atlasY - y)))
    if (!best || d > best.d) best = {x, y, d}
  }
  return best
}
// The per-city records Anchor 4 writes (plan.md Anchor 4, AN10): name -> {dx, dy, s}, at the top level or under charts, cities or
// records. Read from the tree, never from the app: the app must not decide which keys may move. No file (Anchor 2) = no records
function registration(root) {
  const f = path.join(root, 'maps-site/data/city-registration.json')
  if (!fs.existsSync(f)) return {}
  const d = readJson(f), box = ['charts', 'cities', 'records'].map(k => d[k]).find(isObj) || d, out = {}
  for (const [k, r] of Object.entries(isObj(box) ? box : {})) if (k[0] !== '_' && isObj(r)) out[k] = r
  return out
}
function placedWant(raw, r) {   // the raw anchor shifted by the record's (dx, dy), with its s; an unreadable shift is no shift (then a moved key fails)
  const num = v => typeof v === 'number' && Number.isFinite(v)
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(num) ? v : isObj(v) ? [[v.dx, v.dy], [v.x, v.y]].find(q => q.every(num)) || null : null
  const d = num(r.dx) || num(r.dy) ? [num(r.dx) ? r.dx : 0, num(r.dy) ? r.dy : 0] : pair(r.shift) || pair(r.translate) || pair(r.offset) || pair(r.d)
  const at = d ? [raw.atlasX + d[0], raw.atlasY + d[1]] : num(r.atlasX) && num(r.atlasY) ? [r.atlasX, r.atlasY] : [raw.atlasX, raw.atlasY]
  return {...raw, atlasX: at[0], atlasY: at[1], s: num(r.s) ? r.s : num(r.scale) ? r.scale : 1}
}
function placedOk(raw, placed, r) {   // unrecorded: deep-equal the raw anchor. Recorded: every field placedAnchor returns is the record's
  if (!r) return canon(placed) === canon(raw)
  if (!isObj(placed)) return false
  const want = placedWant(raw, r), same = (u, v) => typeof u === 'number' && typeof v === 'number' ? Math.abs(u - v) < 1e-9 : canon(u) === canon(v)
  return Object.keys(placed).every(n => n in want && same(placed[n], want[n])) && same(placed.s === undefined ? 1 : placed.s, want.s)
    && ['atlasX', 'atlasY', 'kind', 'harbor', 'sea'].every(n => !(n in raw) || n in placed)
}
async function probeConsumers(ctx) {
  const profiles = ctx.profiles || CONSUMER_PROFILES, got = {}, records = registration(ctx.root); let anchors = null, placed = null
  await pool(profiles, ctx.jobs, async p => {
    const P = await openAtlas(ctx, p, true)
    try {
      const facts = await cityFacts(P), charts = Object.keys(facts.canon).sort(), sea = await P.page.evaluate(pageSea, [ATLAS_W, ATLAS_H])
      got[p] = {}
      for (const k of charts) {
        // both washMake call sites: ensureCityOverlay builds the wash on entry, and washRefresh replaces it once the mask sample
        // lands. Read on arrival, again after leaving the catchment and coming back (ensureCityOverlay's), and after washRefresh
        const at = () => view(P, facts.canon[k].x, facts.canon[k].y, 9), rs = []
        await at(); rs.push(await P.page.evaluate(pageCity, [k, NZ, true]))
        await view(P, sea.x, sea.y, 7); await at(); rs.push(await P.page.evaluate(pageCity, [k, NZ, false]))
        if (await P.page.evaluate(k => { const H = window.__am; if (!H.washRefresh) return false; H.washRefresh(k); return true }, k)) { await settle(P, 300); rs.push(await P.page.evaluate(pageCity, [k, NZ, false])) }
        got[p][k] = foldReadings(rs)
      }
      if (p === profiles[0]) {
        const s = await P.page.evaluate(() => {
          const A = window.ATLAS, H = window.__am; if (!H.placedAnchor) return {anchors: A.cityAnchors, placed: null}
          return {anchors: A.cityAnchors, placed: Object.fromEntries(Object.keys(A.cityAnchors).map(k => [k, H.placedAnchor(k)]))}
        })
        anchors = s.anchors; placed = s.placed
      }
      for (const k of charts) got[p][k].fly = await P.page.evaluate(pageFly, [k, NZ])   // last: a stubbed fly leaves the app's arrival timers running
    } finally { await P.close() }
  })
  const detail = {}, spread = [], halo = [], anchor = []
  for (const p of profiles) {
    detail[p] = {}
    for (const [k, r] of Object.entries(got[p])) {
      detail[p][k] = Object.fromEntries(Object.entries(r).map(([n, v]) => [n, typeof v === 'number' ? r4(v) : v]))
      for (const c of CONSUMERS) if (r[c] !== 'absent') spread.push(r[c])
      halo.push(r.halo_to_badge); anchor.push(r.anchor_to_badge)
    }
  }
  const worst = l => !l.length || l.some(v => v === null || v === undefined) ? null : r4(Math.max(...l))
  const own = k => Object.prototype.hasOwnProperty.call(records, k) ? records[k] : null
  const moved = placed ? Object.keys(anchors).sort().filter(k => !placedOk(anchors[k], placed[k], own(k))) : null
  return {out: {placedAnchor_vs_CITY_ANCHORS_mismatch: moved ? moved.length : null, placedAnchor_mismatch_keys: moved ? moved.slice(0, 20) : null,
    reg: {consumer_spread: worst(spread), halo_to_badge: worst(halo), anchor_to_badge: worst(anchor), by_profile: detail}}}
}

// ---------------------------------------------------------------- errors: a tour of the atlas on every profile
async function tour(ctx, p) {   // an app that throws, at boot or in an ATLAS call, is counted as page errors, never a tool error
  const P = await openAtlas(ctx, p, false, true)
  try {
    if (P.unready) return errorCount(P)
    const facts = await P.page.evaluate(() => {
      const A = window.ATLAS, anchors = {}, canonBox = {}
      for (const k of Object.keys(A.cityAnchors).sort()) { anchors[k] = [A.cityAnchors[k].atlasX, A.cityAnchors[k].atlasY]; if (A.cityReg[k] && A.cityReg[k].prov === 'canon') canonBox[k] = 1 }
      return {anchors, canon: canonBox}
    })
    const charts = Object.keys(facts.canon).sort(), other = charts.length ? nearestOther(facts) : null
    const act = async (name, arg, ms) => {
      const thrown = await P.page.evaluate(([n, a]) => {
        const A = window.ATLAS; if (typeof A[n] !== 'function') return null
        try { A[n](...a); return null } catch (e) { return String(e && e.name && e.message ? e.name + ': ' + e.message : e).slice(0, 200) }
      }, [name, arg])
      if (thrown) P.rec.page.push(thrown)
      await sleep(ms); await settle(P)
    }
    await view(P, ATLAS_W / 2, ATLAS_H / 2, 'fit')
    for (const k of charts) {
      await act('descend', [k], 2500)
      await view(P, facts.anchors[k][0], facts.anchors[k][1], 9)
      await act('chart', [k], 800)
      await act('exitChart', [], 800)
    }
    if (other) await act('descend', [other], 2500)
    for (const era of ['war', 'imperial', 'modern']) await act('era', [era], 200)
    if (charts.length) await act('fly', [charts[0]], 2500)
    return errorCount(P)
  } finally { await P.close() }
}
async function probeErrors(ctx) {
  const got = {}
  await pool(PROFILE_KEYS, ctx.jobs, async p => { got[p] = await tour(ctx, p) })
  const by = Object.fromEntries(PROFILE_KEYS.map(p => [p, got[p]])), count = PROFILE_KEYS.reduce((n, p) => n + got[p].unexplained, 0)
  return {out: {page_errors: count, errors: {count, by_profile: by}}}
}

// ---------------------------------------------------------------- pins (node only)
function fnSource(t, name) {   // as tools/mobile-capture.js reads atlas_fn_sha
  const i = t.indexOf('function ' + name + '('); if (i < 0) return null
  let j = t.indexOf('{', i), d = 0
  for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}') { d--; if (d === 0) break } }
  return t.slice(i, j + 1)
}
function pinSha(t, name) {   // a second declaration or an assignment anywhere else replaces the pinned body at run time (hoisting): a distinct marker
  const s = fnSource(t, name); if (s === null) return null
  const i = t.indexOf(s), rest = t.slice(0, i) + ' ' + t.slice(i + s.length)
  const again = new RegExp('\\bfunction\\s+' + name + '\\s*\\(').test(rest) || new RegExp('(?<![\\w$.])' + name + '\\s*=(?!=)').test(rest)
  return again ? 'shadowed:' + sha(s) : sha(s)
}
function pinState(root) {
  const atlas = read(path.join(root, 'maps-site/index.html')), road = path.join(root, 'maps-site/data/named-ways.json')
  const shas = names => Object.fromEntries(names.map(n => [n, pinSha(atlas, n)]))
  return {atlas_fn_sha: shas(PIN_FNS), opacity_fn_sha: shas(OPACITY_FNS), clock_tokens: M.clockTokens(atlas).W, create_pane: (atlas.match(/createPane\(/g) || []).length,
    road_data_sha: fs.existsSync(road) ? sha(fs.readFileSync(road)) : null}
}
const changedShas = (a, b) => Object.keys(b).filter(k => b[k] === null || a[k] !== b[k]).length   // a pinned function that is gone counts
function multisetChanged(a, b) {
  const n = new Map(), add = (m, d) => { const k = m.sha + canon(m.tokens); n.set(k, (n.get(k) || 0) + d) }
  a.forEach(m => add(m, 1)); b.forEach(m => add(m, -1))
  return [...n.values()].reduce((s, v) => s + Math.abs(v), 0)
}
// the road inputs of Anchor 6 (never the live named-ways.json, which that unit rewrites)
function roadDataSha(root) {
  const f = path.join(root, 'maps-site/data/traced-roads.json')
  const r = cp.spawnSync(process.execPath, [path.join(root, 'tools/roads-to-ways.js'), '--plan'], {cwd: root, maxBuffer: 1 << 26})
  return (fs.existsSync(f) ? sha(fs.readFileSync(f)) : null) + ':' + (r.status === 0 ? sha(r.stdout) : null)
}
function probePins(ctx) {
  let ref = ctx.ref
  if (!ref && ctx.probeMode && ctx.unit) { const f = path.join(REPO, 'docs/anchor/captures', ctx.unit + '-before.anchor.json'); if (fs.existsSync(f)) ref = readJson(f) }
  const s = pinState(ctx.root), out = {static: s, road_data_sha256: roadDataSha(ctx.root), prediction_stale: null}, refKeys = []
  const pred = path.join(ctx.root, PREDICTION)
  if (fs.existsSync(pred)) {
    const p = readJson(pred), rec = isObj(p.atlas_fn_sha) ? p.atlas_fn_sha : {}
    out.prediction_stale = !Object.keys(rec).length || Object.entries(rec).some(([k, v]) => s.atlas_fn_sha[k] !== v) || p.road_data_sha256 !== out.road_data_sha256 ? 1 : 0
  }
  const r = ref && ref.static
  if (r && r.atlas_fn_sha) {
    out.static = {...s, atlas_fn_sha_changed: changedShas(r.atlas_fn_sha, s.atlas_fn_sha), clock_tokens_multiset_changed: multisetChanged(r.clock_tokens.multiset, s.clock_tokens.multiset)}
    out.opacity_fn_source_sha_changed = changedShas(r.opacity_fn_sha, s.opacity_fn_sha)
    refKeys.push('static.atlas_fn_sha_changed', 'static.clock_tokens_multiset_changed', 'opacity_fn_source_sha_changed')
  } else if (ctx.ref && ctx.probeMode) fail(ctx.refPath + ' holds no static pins')
  else if (ctx.probeMode) { out.static = {...s, atlas_fn_sha_changed: null, clock_tokens_multiset_changed: null}; out.opacity_fn_source_sha_changed = null }   // no before state: never a silent 0
  return {out, refKeys}
}

// ---------------------------------------------------------------- sim fingerprint
const simTasks = () => PROFILE_KEYS.flatMap(p => SEEDS.map(s => [p, s]))
async function probeSim(ctx) {
  const got = {}; let errors = 0
  await pool(simTasks(), ctx.jobs, async ([p, seed]) => {
    const P = await M.openPage(ctx.env, p, 'sim', {profile: M.PROFILES[p], hw: 8, mem: 8, sw: 'block', vclock: 'manual'})
    try {
      await M.simStart(P, ctx.env.server.origin, seed, {})
      await P.page.evaluate(() => { window.ANNALS.simDays(400) })
      const [fp, rng] = await P.page.evaluate(() => [window.__mc.fingerprint(), window.__mc.rngNext()])
      got[p + ' ' + seed] = {fingerprint: sha(JSON.stringify(fp)), rng_next: rng}
      errors += errorCount(P).unexplained
    } finally { await P.close() }
  })
  const sim = {}
  for (const [p, s] of simTasks()) (sim[p] = sim[p] || {})[s] = got[p + ' ' + s]
  const out = {static: {sim}, sim_page_errors: errors}
  const r = ctx.ref && ctx.ref.static && ctx.ref.static.sim
  if (!r) { if (ctx.ref && ctx.probeMode) fail(ctx.refPath + ' holds no sim fingerprints'); return {out} }
  out.static.sim_fingerprint_changed = simTasks().reduce((n, [p, s]) => n + ['fingerprint', 'rng_next'].filter(k => canon(((r[p] || {})[s] || {})[k]) !== canon(sim[p][s][k])).length, 0)
  return {out, refKeys: ['static.sim_fingerprint_changed']}
}

// ---------------------------------------------------------------- town set (AN33)
function staticTownSet(root) {
  const html = read(path.join(root, 'maps-site/index.html')), data = readJson(path.join(root, 'maps-site/data/city-anchors.json')), kinds = {}
  for (const [k, a] of Object.entries(data)) if (k[0] !== '_') kinds[k] = a.kind
  for (const m of html.matchAll(/CITY_ANCHORS\['([^']+)'\]\s*=\s*\{([^}]*)\}/g)) kinds[m[1]] = (/kind:\s*'([^']+)'/.exec(m[2]) || [])[1] || null
  const charts = [...html.matchAll(/registerCityOverlay\('([^']+)','art\/[^']*',\{prov:'canon'/g)].map(m => m[1])
  charts.forEach(k => delete kinds[k])
  return {kinds, canon: charts.sort()}
}
async function townSet(ctx, suffix) {
  const s = staticTownSet(ctx.root), P = await openAtlas(ctx, 'desktop', false)
  let live
  try {
    live = await P.page.evaluate(() => Object.fromEntries(Object.entries(window.ATLAS.cityAnchors).filter(([k]) => { const r = window.ATLAS.cityReg[k]; return !r || r.prov === 'invented' }).map(([k, a]) => [k, a.kind])))
  } finally { await P.close() }
  const names = Object.keys(s.kinds).sort(), split = {}
  for (const k of names) split[s.kinds[k]] = (split[s.kinds[k]] || 0) + 1
  const mismatched = [...new Set([...names, ...Object.keys(live)])].filter(k => !(k in live) || !(k in s.kinds)).sort()
  return {unit: suffix, town_set: {N: names.length, split, static_vs_live_mismatch: mismatched.length, mismatched, kind_mismatch: names.filter(k => k in live && live[k] !== s.kinds[k]), canon: s.canon, sha: sha(JSON.stringify(names))},
    names, kinds: Object.fromEntries(names.map(k => [k, s.kinds[k]]))}
}
const unitSuffix = unit => unit.replace(/-.*$/, '').replace(/^A/, '')

// ---------------------------------------------------------------- camera probes (A1a-U2): the app runs on a clock the probe steps
// After boot the page's rAF, timers and idle callback are virtual, and a frame is stepped only once every image it asked for has
// landed, so a load takes no virtual time; the one delayed load is chosen by a probe (the plan's mask tiles, held and released).
// Every distance is atlas px unless its key says screen_px; a zoom change counts from 0.01.
const CAM_PROFILES = ['desktop', 'iphone13']
const DZ = 0.01
const DOSSIER_MAP = {w: 1200, h: 800}   // shift:setminmax-zoom-race was stated on a map of this size; the atlas header sits above it
const MASK_PATH = /\/tiles\/5\/\d+\/\d+\.jpg$/   // sampleCityMask asks without a query; a base tile carries ?t=
const r2 = v => v === null || v === undefined ? null : Math.round(v * 100) / 100 + 0
const worstOf = l => l.length && l.every(v => typeof v === 'number') ? r4(Math.max(...l)) : null
const xmur = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0 }

function camPage(nz) {
  const vc = window.__vc, map = window.ATLAS.map, L = window.L
  const realST = window.setTimeout.bind(window), realCT = window.clearTimeout.bind(window)
  const C = window.__cam = {timers: [], seq: 0, imgs: new Set(), held: null, log: [], frames: [], keys: new Map()}
  vc.auto = false; vc.t = 1e6
  const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.appendChild(st)
  window.requestIdleCallback = undefined
  window.setTimeout = (f, ms, ...a) => { const id = 1e9 + (++C.seq); C.timers.push({id, due: vc.t + Math.max(0, +ms || 0), f, a}); return id }
  window.clearTimeout = id => { const i = C.timers.findIndex(t => t.id === id); if (i >= 0) C.timers.splice(i, 1); else realCT(id) }
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
  const landed = e => { e.target.__amWait = false }
  Object.defineProperty(HTMLImageElement.prototype, 'src', {configurable: true, enumerable: true, get() { return d.get.call(this) },
    set(v) { d.set.call(this, v); this.__amWait = true; this.addEventListener('load', landed); this.addEventListener('error', landed); C.imgs.add(this) }})
  document.querySelectorAll('img').forEach(i => C.imgs.add(i))
  C.idle = async () => {
    for (let n = 0, quiet = 0; n < 6000; n++) {
      let busy = 0
      // complete turns true before the load event runs, and Leaflet acts on the event; a load nobody will ever report times out
      for (const im of C.imgs) { if (im.complete && (!im.__amWait || n > 200)) C.imgs.delete(im); else if (!(C.held && C.held.test(im.getAttribute('src') || ''))) busy++ }
      quiet = busy ? 0 : quiet + 1
      if (quiet >= 2) return
      await new Promise(r => realST(r, busy ? 3 : 0))
    }
    throw new Error('an image never loaded')
  }
  const keyOf = src => {
    if (C.keys.has(src)) return C.keys.get(src)
    const reg = window.ATLAS.cityReg, plain = src.replace('-720', '')
    let key = '?'
    for (const k in reg) { const u = reg[k].url; if (u && (u === src || (!u.startsWith('data:') && new URL(u, location.href).href === plain))) { key = k; break } }
    if (key !== '?') C.keys.set(src, key)
    return key
  }
  const opacity = i => i.style.opacity === '' ? 1 : +(+i.style.opacity).toFixed(4)
  C.overlays = () => {
    const m = map.getContainer().getBoundingClientRect()
    return [...document.querySelectorAll('.leaflet-pCity-pane img')].map(i => {
      const r = i.getBoundingClientRect(), w = Math.min(r.right, m.right) - Math.max(r.left, m.left), h = Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top)
      return {k: keyOf(i.src), op: opacity(i), on: r.width && r.height && w > 0 && h > 0 ? +(w * h / (r.width * r.height)).toFixed(3) : 0}
    })
  }
  C.view = () => { const c = map.project(map.getCenter(), nz); return {z: +map.getZoom().toFixed(4), max: +map.getMaxZoom().toFixed(4), x: +c.x.toFixed(3), y: +c.y.toFixed(3)} }
  // the screen offset of each city image and base tile from the exact projection of the corner it stands for (refs:C1)
  C.offsets = () => {
    const m = map.getContainer().getBoundingClientRect(), off = (el, ll) => { const r = el.getBoundingClientRect(), p = map.latLngToContainerPoint(ll); return [r.left - m.left - p.x, r.top - m.top - p.y] }
    const over = []; map.eachLayer(l => { if (l instanceof L.ImageOverlay && l.options.pane === 'pCity' && l._image) over.push(off(l._image, l.getBounds().getNorthWest())) })
    if (!over.length) return null
    let worst = null
    for (const t of document.querySelectorAll('.leaflet-tile-pane img.leaflet-tile-loaded')) {
      const q = /\/(\d+)\/(\d+)\/(\d+)\.jpg/.exec(t.src); if (!q) continue
      const s = 256 * Math.pow(2, nz - q[1]), b = off(t, map.unproject([q[2] * s, q[3] * s], nz))
      for (const a of over) worst = Math.max(worst || 0, Math.hypot(a[0] - b[0], a[1] - b[1]))
    }
    return worst === null ? null : +worst.toFixed(3)
  }
  C.sample = () => C.frames.push({t: vc.t, ...C.view(), ov: C.overlays()})
  C.step = async (n, opt) => {
    for (let i = 0; i < n; i++) {
      if (opt && opt.stall) vc.t += vc.dt; else vc.pump(1)   // stall: timers run, no frame is drawn (a hidden tab, a long task)
      for (let j = 0; j < 500; j++) {
        const due = C.timers.filter(t => t.due <= vc.t).sort((a, b) => a.due - b.due || a.id - b.id)[0]
        if (!due) break
        C.timers.splice(C.timers.indexOf(due), 1)
        try { due.f(...due.a) } catch (e) { console.error(e) }
      }
      await C.idle()
      C.sample()
      if (opt && opt.offsets) { const o = C.offsets(); if (o !== null) C.c1 = Math.max(C.c1 || 0, o) }
    }
  }
  // every view call and every settle, with the zoom and cap the app left behind (this listener runs after the app's own)
  for (const fn of ['setView', 'setMaxZoom', 'setMinZoom', 'flyTo', 'panTo', 'panBy', 'setZoom', 'setZoomAround']) {
    const real = map[fn]
    map[fn] = function (...a) {
      const e = {fn, t: vc.t, z: map.getZoom()}
      if (a[0] && typeof a[0].lat === 'number') { const p = map.project(a[0], nz); e.x = p.x; e.y = p.y }
      if (typeof a[1] === 'number') e.to = a[1]; else if (typeof a[0] === 'number') e.to = a[0]
      C.log.push(e)
      return real.apply(this, a)
    }
  }
  map.on('zoomend moveend', e => C.log.push({ev: e.type, t: vc.t, z: map.getZoom(), max: map.getMaxZoom()}))
}

async function camOpen(ctx, profile, o = {}) {
  const hold = {on: !!o.hold, waiting: []}
  const P = await openAtlas(ctx, profile, true, false, {prof: o.viewport, hash: o.hash, boot: o.boot, before: async P => {
    await P.page.route(u => u.origin === ctx.env.server.origin && MASK_PATH.test(u.pathname) && !u.search, r => { if (hold.on) hold.waiting.push(r); else r.continue().catch(() => {}) })
  }})
  await P.page.evaluate(camPage, NZ)
  const ev = (f, a) => P.page.evaluate(f, a)
  const C = {P, ev, hold}
  C.step = (ms, opt) => ev(([n, opt]) => window.__cam.step(n, opt), [Math.max(1, Math.round(ms * 60 / 1000)), opt || null])
  C.holdMask = async () => { hold.on = true; await ev(s => { window.__cam.held = new RegExp(s) }, '(^|/)tiles/5/\\d+/\\d+\\.jpg$') }
  C.release = async () => {
    hold.on = false
    await ev(() => { window.__cam.held = null })
    for (const r of hold.waiting.splice(0)) await r.continue().catch(() => {})
  }
  C.view = () => ev(() => window.__cam.view())
  C.mark = () => ev(() => window.__cam.frames.length)
  C.frames = from => ev(n => window.__cam.frames.slice(n), from || 0)
  C.logMark = () => ev(() => window.__cam.log.length)
  C.logs = from => ev(n => window.__cam.log.slice(n), from || 0)
  C.overlays = () => ev(() => window.__cam.overlays())
  C.anchors = () => ev(() => Object.fromEntries(Object.entries(window.ATLAS.cityAnchors).map(([k, a]) => [k, {x: a.atlasX, y: a.atlasY, kind: a.kind, r: window.__am.footR(a.kind)}])))
  C.set = (x, y, z) => ev(([x, y, z, nz]) => { const m = window.ATLAS.map; m.setView(m.unproject([x, y], nz), z, {animate: false}) }, [x, y, z, NZ])
  // the reader's own view: the cap rises only after a move that lands near a city, so a capped request is made again
  C.go = async (x, y, z, ms) => {
    for (let i = 0; i < 3; i++) {
      await C.set(x, y, z)
      await C.step(ms || 600)
      if ((await C.view()).z >= z - DZ) break
    }
    return C.view()
  }
  C.call = (name, ...a) => ev(([n, a]) => window.ATLAS[n](...a), [name, a])
  C.close = () => P.close()
  // whether the boot's own refit (web fonts, a resize) ran before the clock was taken is a race: run it and its bounds clamp now,
  // so every run starts from the same opening view
  await ev(() => window.dispatchEvent(new Event('resize')))
  await C.step(600)
  for (let i = 0; i < 2; i++) { await ev(() => window.ATLAS.map.fire('moveend')); await C.step(300) }
  await ev(() => { const c = window.__cam; c.log.length = 0; c.frames.length = 0 })
  return C
}
// figures read off an app that threw (on a stepped timer or frame, or natively) measure the throw: the probe has not run
async function withCam(ctx, profile, o, fn) {
  const C = await camOpen(ctx, profile, o)
  try {
    const r = await fn(C), e = errorCount(C.P)
    if (e.unexplained) fail('the app raised errors during a camera probe (' + profile + '): ' + e.messages.join(' | '))
    return r
  } finally { await C.close() }
}
// one fresh page per case, --jobs at once; results keyed [profile][case name]
async function camCases(ctx, profiles, cases, opt) {
  const got = Object.fromEntries(profiles.map(p => [p, {}]))
  await pool(profiles.flatMap(p => cases.map(c => [p, c])), ctx.jobs, async ([p, c]) => { got[p][c.name] = await withCam(ctx, p, {...opt, ...c.open}, C => c.run(C, p)) })
  return Object.fromEntries(profiles.map(p => [p, Object.fromEntries(cases.map(c => [c.name, got[p][c.name]]))]))
}
const flat = by => Object.values(by).flatMap(o => Object.values(o))

// the sites a probe stands on, read from the tree: the generated-town set (newest town-set@ file, else derived) and the sample
function townSample(root) {
  const s = staticTownSet(root), samples = path.join(root, 'docs/anchor/measure/samples.json'), newest = newestSet(root)
  const names = newest ? newest.names : Object.keys(s.kinds).sort()
  const frozen = fs.existsSync(samples) ? readJson(samples) : null
  const sample = (frozen && (frozen.profiles || frozen.profile_sample)) || hashOrder('profiles', names).slice(0, 12)
  return {names, kinds: s.kinds, canon: s.canon, sample: [...sample].sort()}
}
const distTo = (a, x, y) => Math.hypot(a.x - x, a.y - y)
const nearestName = (anchors, x, y) => Object.keys(anchors).reduce((b, k) => b === null || distTo(anchors[k], x, y) < distTo(anchors[b], x, y) ? k : b, null)
const nearestOfKind = (A, from, kind, skip) => Object.keys(A).filter(k => A[k].kind === kind && !skip.includes(k) && nearestName(A, A[k].x, A[k].y) === k)
  .sort((a, b) => distTo(A[a], A[from].x, A[from].y) - distTo(A[b], A[from].x, A[from].y) || (a < b ? -1 : 1))[0]
const capital = A => Object.keys(A).filter(k => A[k].kind === 'capital').sort()[0]
function camSites(A) {
  const cap = capital(A)
  return {capital: cap, village: nearestOfKind(A, cap, 'village', ['Kanae']), ruin: nearestOfKind(A, cap, 'ruin', []), town: nearestOfKind(A, cap, 'town', [])}
}
const openPoint = P => P.ev(pageSea, [ATLAS_W, ATLAS_H])
// zoom changes nobody asked for: the largest fall below the zoom the run had already reached
const fall = (frames, z0) => { let peak = z0, worst = 0; for (const f of frames) { peak = Math.max(peak, f.z); worst = Math.max(worst, peak - f.z) } return r4(worst) }

// P1 -- the cap drops after a pan and the map eases out. The reader pans 1800 screen px at a time until the centre has left the
// city's catchment (3 footR), then touches nothing for 3 s. Two starts: where a descent lands, and the deepest zoom allowed there
async function probeP1(ctx) {
  const leave = async (C, A, name, from) => {
    const a = A[name], z0 = (await C.view()).z, m = await C.mark()
    let pans = 0
    while (pans < 8 && distTo(a, (await C.view()).x, (await C.view()).y) <= 3 * a.r) { await C.ev(() => window.ATLAS.map.panBy([1800, 0], {animate: false})); pans++; await C.step(200) }
    await C.step(3000)
    const f = await C.frames(m)
    return {from, zoom: r2(z0), pans, dz: r4(z0 - Math.min(...f.map(q => q.z)))}
  }
  const names = async C => { const A = await C.anchors(), s = camSites(A); return {A, list: {Kanae: 'Kanae', capital: s.capital, village: s.village, ruin: s.ruin}} }
  const cases = ['Kanae', 'capital', 'village', 'ruin'].flatMap(site => ['landing', 'cap'].map(from => ({name: site + '.' + from, run: async C => {
    const {A, list} = await names(C), n = list[site]
    if (from === 'landing') { await C.call('descend', n); await C.step(4000) } else await C.go(A[n].x, A[n].y, 11.5, 1200)
    return {site: n, ...await leave(C, A, n, from)}
  }})))
  cases.push({name: 'open_drag', run: async C => {   // the drag of plan.md: at z9 from the capital into open country
    const {A, list} = await names(C), a = A[list.capital], sea = await openPoint(C)
    await C.go(a.x, a.y, 9, 1200)
    const z0 = (await C.view()).z, m = await C.mark()
    await C.ev(([dx, dy]) => window.ATLAS.map.panBy([dx, dy], {animate: false}), [(sea.x - a.x) * Math.pow(2, z0 - NZ), (sea.y - a.y) * Math.pow(2, z0 - NZ)])
    await C.step(3000)
    return {site: list.capital, from: 'drag', zoom: r2(z0), dz: r4(z0 - Math.min(...(await C.frames(m)).map(q => q.z)))}
  }})
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, cases)
  const at = Object.values(by).map(o => o['Kanae.landing'].dz)
  return {out: {cam: {ease_down: {dz_max: worstOf(flat(by).map(v => v.dz)), dz_max_at_head: worstOf(at)}}, detail: {P1: by}}}
}

// P2 -- a POI flight whose plan changes under it: the destination frozen at take-off against the POI of the plan that landed
const POI_SITES = ['Hordon', 'Ion Ephel', 'Penthelon', 'Sokundo', 'Kanae']
async function probeP2(ctx) {
  const run = name => async C => {
    const A = await C.anchors(), site = name || capital(A), m = await C.logMark()
    await C.holdMask()
    await C.call('descend', site, 1)
    const points = () => C.ev(([k, nz]) => { const H = window.__am, A = window.ATLAS; return Object.fromEntries((A.cityReg[k].pois || []).map(p => { const q = A.map.project(H.worldPOICoord(k, p.n), nz); return [p.n, [q.x, q.y]] })) }, [site, NZ])
    const was = await points()
    await C.step(300)
    await C.release()
    await C.step(5000)
    const fly = (await C.logs(m)).find(e => e.fn === 'flyTo'), now = await points(), v = await C.view()
    const drift = fly && now[1] ? Math.hypot(fly.x - now[1][0], fly.y - now[1][1]) : null, px = d => d === null ? null : r2(d * Math.pow(2, v.z - NZ))
    const shift = worstOf(Object.keys(was).filter(n => now[n]).map(n => Math.hypot(was[n][0] - now[n][0], was[n][1] - now[n][1])))
    return {site, side_less_harbour: await C.ev(k => { const a = window.ATLAS.cityAnchors[k]; return !!a.harbor && !a.sea }, site), drift: r2(drift), drift_screen_px: px(drift), plan_shift: r2(shift), plan_shift_screen_px: px(shift)}
  }
  const cases = [{name: 'capital', run: run(null)}].concat(POI_SITES.map(n => ({name: n, run: run(n)})))
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, cases)
  const flown = flat(by).filter(v => v.drift !== null)
  return {out: {cam: {poi_dest_drift: worstOf(flown.map(v => v.drift)), poi_dest_drift_screen_px: worstOf(flown.map(v => v.drift_screen_px)),
    poi_dest_drift_side_less_screen_px: worstOf(flown.filter(v => v.side_less_harbour).map(v => v.drift_screen_px)),
    poi_plan_shift_screen_px_max: worstOf(flown.filter(v => v.plan_shift_screen_px !== null).map(v => v.plan_shift_screen_px)), poi_flights_unmeasured: flat(by).length - flown.length}, detail: {P2: by}}}
}

// P5 -- #chart=Maeges on a cold, slow load: the mask tiles arrive 250 ms after the descent has landed and before its 1.7 s timer.
// Whose plan is on screen at the end, and how far the map pulled out on the way
async function probeP5(ctx) {
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, [{name: 'Maeges', run: async C => {
    const z0 = (await C.view()).z, m = await C.mark()
    await C.holdMask()
    await C.ev(() => { location.hash = '#chart=Maeges' })
    await C.step(1650)
    await C.release()
    await C.step(5000)
    const shown = (await C.overlays()).map(o => o.k), v = await C.view()
    return {shown, zoom: r2(v.z), dz: fall(await C.frames(m), z0)}
  }}])
  const all = flat(by)
  return {out: {p5: {maeges_selects_hordon_plan_at_head: all.every(v => v.shown.length === 1 && v.shown[0] === 'Hordon')}, hordon: {maeges: {max_unrequested_dz: worstOf(all.map(v => v.dz))}}, detail: {P5: by}}}
}

// P6 -- Back from a full chart: does the world view return, and does the next fly still arrive. The view saved is the opening one
// or a z6 one over the capital; the reader presses Back as the chart came, or after zooming out to see all of it
async function probeP6(ctx) {
  const run = (chart, zoom, whole) => async C => {
    const A = await C.anchors(), a = A[capital(A)]
    if (zoom) await C.go(a.x, a.y, zoom, 1000)
    const was = await C.view()
    if (!await C.call('chart', chart)) fail('no chart ' + chart)
    await C.step(2000)
    if (whole) { await C.ev(() => window.ATLAS.map.setZoom(window.ATLAS.map.getMinZoom(), {animate: false})); await C.step(1000) }
    await C.call('exitChart')
    await C.step(3000)
    const got = await C.view(), m = await C.logMark()
    // ATLAS.fly knows marker names only; an anchor-only city is flown the way its card does it
    let via = 'fly'
    if (!await C.call('fly', 'Kanae')) { via = 'descend'; await C.call('descend', 'Kanae') }
    await C.step(5000)
    const req = (await C.logs(m)).filter(e => e.fn === 'flyTo').pop(), end = await C.view()
    return {centre_err: r2(Math.hypot(got.x - was.x, got.y - was.y)), zoom_err: r4(Math.abs(got.z - was.z)), saved: {x: r2(was.x), y: r2(was.y), z: r2(was.z)}, restored: {x: r2(got.x), y: r2(got.y), z: r2(got.z)},
      next: {via, zoom_err: req ? r4(Math.abs(end.z - req.to)) : null}}
  }
  const cases = ['Epēshu', 'Seat'].flatMap(n => [null, 6].flatMap(z => [false, true].map(w => ({name: n + (z ? '.z' + z : '') + (w ? '.whole' : ''), run: run(n, z, w)}))))
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, cases)
  const bare = {...DOSSIER_MAP, dpr: 1, touch: false}
  const header = await withCam(ctx, 'desktop', {viewport: bare}, C => C.ev(() => innerHeight - window.ATLAS.map.getContainer().clientHeight))
  const old = await camCases(ctx, ['desktop'], [{name: 'Epēshu', open: {viewport: {...bare, h: DOSSIER_MAP.h + header}}, run: async C => {
    const map = await C.ev(() => { const s = window.ATLAS.map.getSize(); return [s.x, s.y] })
    if (map[0] !== DOSSIER_MAP.w || map[1] !== DOSSIER_MAP.h) fail('P6: the map is ' + map.join('x') + ', not the dossier\'s ' + DOSSIER_MAP.w + 'x' + DOSSIER_MAP.h)
    return {map, ...await run('Epēshu', null, true)(C)}
  }}])
  return {out: {cam: {exitchart: {centre_err: worstOf(flat(by).map(v => v.centre_err)), zoom_err: worstOf(flat(by).map(v => v.zoom_err)), fly_after_zoom_err: worstOf(flat(by).map(v => v.next.zoom_err)),
    centre_err_1200x800: old.desktop['Epēshu'].centre_err}}, detail: {P6: {...by, viewport_1200x800: old.desktop}}}}
}

// P7 -- a cold descent with the plan's mask landing 300 ms into the fly: frames with no city art, and what the reader sees swap
async function probeP7(ctx) {
  const fly = async (C, departing) => {
    const m = await C.mark()
    await C.holdMask()
    // read in the task of the call itself: a mask already in the image cache lands right after it
    const eager = await C.ev(() => { window.ATLAS.descend('Sokundo'); return window.__cam.overlays().map(o => o.k) })
    await C.step(300, {offsets: true})
    await C.release()
    await C.step(5000, {offsets: true})
    const f = await C.frames(m), up = f.filter(q => q.z >= 6.8), shown = (await C.overlays()).map(o => o.k)
    const landed = f.findIndex(q => q.z >= f[f.length - 1].z - DZ)
    return {bare_frames: up.filter(q => !q.ov.length).length, dropped_in_flight: f.slice(0, landed).filter(q => !q.ov.length).length, eager, shown, c1: await C.ev(() => window.__cam.c1 || null),
      pending: shown.length === 1 && shown[0] === 'Sokundo' ? 0 : 1,
      departing_removed_before_the_fly: departing ? !eager.includes(departing) : null}
  }
  const cases = [
    {name: 'from_start', run: C => fly(C, null)},
    {name: 'from_Kanae', run: async C => {
      const A = await C.anchors(), a = A.Kanae
      await C.go(a.x, a.y, 9, 1500)
      const before = await C.overlays(), r = await fly(C, 'Kanae')
      r.before = before.map(o => o.k)
      return r
    }}]
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, cases)
  const all = flat(by)
  return {out: {cam: {midfly_no_overlay_frames: all.reduce((n, v) => n + v.bare_frames, 0), midfly_overlay_dropped_frames: all.reduce((n, v) => n + v.dropped_in_flight, 0),
    midfly_overlay_dropped: all.some(v => v.dropped_in_flight > 0), eager_swap_removes_art: Object.values(by).every(o => o.from_Kanae.before.includes('Kanae') && o.from_Kanae.departing_removed_before_the_fly),
    melded_swap_pending_after_settle: all.reduce((n, v) => n + v.pending, 0), leaflet_offset_screen_px: worstOf(all.map(v => v.c1))}, detail: {P7: by}}}
}

// P8 -- ensureArrival: a reader who takes over 300 ms into a descent onto the capital, and a fly that never drew a frame.
// The timer re-arms up to twice (1.7, 3.4, 5.1 s), so both cases are watched past the third
// gestures are dispatched in the page: CDP input is delivered on the browser's own frames, which the stepped clock cannot order.
// pts: viewport points of each finger (a mouse is one). Leaflet reads native touch events on a touch browser, mouse events otherwise
function pageGesture([type, pts, touch]) {
  const el = window.__camTarget = type === 'down' ? document.elementFromPoint(pts[0].x, pts[0].y) : window.__camTarget
  const at = p => ({clientX: p.x, clientY: p.y, screenX: p.x, screenY: p.y})
  if (!touch) {
    el.dispatchEvent(new MouseEvent('mouse' + type, {bubbles: true, cancelable: true, view: window, ...at(pts[0]), button: 0, buttons: type === 'up' ? 0 : 1}))
    return
  }
  const fingers = pts.map((p, i) => new Touch({identifier: i + 1, target: el, ...at(p)})), down = type === 'up' ? [] : fingers
  el.dispatchEvent(new TouchEvent({down: 'touchstart', move: 'touchmove', up: 'touchend'}[type], {bubbles: true, cancelable: true, view: window, touches: down, targetTouches: down, changedTouches: fingers}))
}
const gesture = (C, profile, type, pts) => C.ev(pageGesture, [type, pts, !!M.PROFILES[profile].touch])
async function drag(C, profile) {   // held still before release, so no inertia: every later move is the app's own
  const p = await mapPoint(C, 0), finger = i => [{x: p.x + 20 * i, y: p.y}]
  await gesture(C, profile, 'down', finger(0))
  for (let i = 1; i <= 6; i++) { await gesture(C, profile, 'move', finger(i)); await C.step(17) }
  await C.step(200)
  await gesture(C, profile, 'up', finger(6))
  await C.step(50)
}
function jumps(frames, v0) {   // runs of frames in which the view moved
  let prev = v0, n = 0, moving = false, dz = 0, first = 0
  for (const f of frames) {
    const moved = Math.abs(f.z - prev.z) > DZ || Math.hypot(f.x - prev.x, f.y - prev.y) * Math.pow(2, f.z - NZ) > 2
    if (moved && !moving) n++
    if (n === 1 && moved) first = Math.max(first, Math.abs(f.z - v0.z))
    moving = moved; prev = f; dz = Math.max(dz, Math.abs(f.z - v0.z))
  }
  return {n, dz: r4(dz), first_dz: r4(first)}
}
async function probeP8(ctx) {
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, [
    {name: 'takeover', run: async (C, profile) => {
      await C.call('descend', capital(await C.anchors()))
      await C.step(300)
      const seen = await C.view()
      await drag(C, profile)
      const v0 = await C.view(), m = await C.mark()
      await C.step(5500)
      return {took_over_at_zoom: r2(seen.z), released_at_zoom: r2(v0.z), ...jumps(await C.frames(m), v0)}
    }},
    {name: 'stalled', run: async C => {
      await C.call('descend', capital(await C.anchors()))
      await C.step(17)
      const v0 = await C.view(), m = await C.mark()
      await C.step(5500, {stall: true})
      const j = jumps(await C.frames(m), v0)
      return {stalled_at_zoom: r2(v0.z), ...j}
    }}])
  const all = Object.values(by)
  return {out: {cam: {jump_after_input: all.reduce((n, o) => n + o.takeover.n, 0), jump_after_input_dz: worstOf(all.map(o => o.takeover.dz)), hard_arrival_jump_dz: worstOf(all.map(o => o.stalled.dz))}, detail: {P8: by}}}
}

// the cap the app means for a place: capAt once it exists, else the cap it applies on a view there (the plan generated first).
// null where the chart's bounds keep the centre off the point, so no view can be asked
async function capThere(C, x, y) {
  await C.go(x, y, 7, 900)
  const cap = await C.ev(([x, y]) => window.__am.capAt ? window.__am.capAt(x, y) : null, [x, y])
  if (cap !== null) return cap
  const v = await C.view()
  return Math.hypot(v.x - x, v.y - y) > 1 ? null : v.max
}

// P9 -- #view links at boot, the hash a settled view writes, the placement record at the first pass, a fly onto a DM chart
const ROUND_Z = [6.15, 9.5, 10.5, 11.5]
function hashView(h) { const m = /view=([-\d.]+),([-\d.]+),([-\d.]+)/.exec(h || ''); return m ? {x: +m[1], y: +m[2], z: +m[3]} : null }
async function probeP9(ctx) {
  const profiles = ctx.profiles || CAM_PROFILES, records = registration(ctx.root), ruin = {}
  await withCam(ctx, profiles[0], {}, async C => { const A = await C.anchors(), r = A[camSites(A).ruin]; ruin.x = Math.round(r.x); ruin.y = Math.round(r.y) })
  const firstOk = (s, record) => !!(record && s && s.placed && placedOk(s.raw, s.placed, record))
  const links = {epeshu: {x: 1236, y: 1415, z: 9.5}, summarch: {x: 542, y: 50, z: 10.5}, ruin: {...ruin, z: 11}}
  const boots = Object.entries(links).map(([name, v]) => ({name, open: {hash: '#view=' + v.x + ',' + v.y + ',' + v.z, boot: true}, run: async C => {
    await C.step(3000)
    const got = await C.view(), first = await C.ev(() => window.__amFirst || null), A = await C.anchors(), k = nearestName(A, v.x, v.y)
    let cap = 8
    if (distTo(A[k], v.x, v.y) <= 3 * A[k].r) { await C.call('descend', k); await C.step(5000); cap = await C.ev(([k, x, y]) => {
      const H = window.__am, reg = window.ATLAS.cityReg[k], a = H.placedAnchor ? H.placedAnchor(k) : window.ATLAS.cityAnchors[k]
      return H.capAt ? H.capAt(x, y) : H.cityMaxZ(a, reg.w, reg.h)
    }, [k, v.x, v.y]) }
    const want = Math.min(v.z, cap)
    return {landed: {z: r4(got.z), x: r2(got.x), y: r2(got.y)}, want_zoom: r4(want), zoom_err: r4(Math.abs(got.z - want)), centre_err: r4(Math.hypot(got.x - v.x, got.y - v.y)), first}
  }}))
  boots.push({name: 'chart', open: {hash: '#chart=Ep%C4%93shu', boot: true}, run: async C => ({first: await C.ev(() => window.__amFirst || null)})})
  const by = await camCases(ctx, profiles, boots)
  const trip = await camCases(ctx, profiles, [{name: 'roundtrip', run: async C => {
    const rows = []
    await C.ev(() => { const m = window.ATLAS.map; m.setMaxZoom(11.5); m.setMaxZoom = () => m })   // the writer is read at zooms no cap allows today
    for (const z of ROUND_Z) {
      await C.ev(() => history.replaceState(null, '', location.pathname + location.search))
      await C.set(1236.37, 1415.41, z); await C.step(600)
      const v = await C.view(), back = hashView(await C.ev(() => location.hash))
      rows.push({z, screen_px: back ? r2(Math.hypot(back.x - v.x, back.y - v.y) * Math.pow(2, v.z - NZ)) : null, zoom_err: back ? r4(Math.abs(back.z - v.z)) : null})
    }
    return rows
  }}])
  const dm = await camCases(ctx, profiles, ['Epēshu', 'Summarch'].map(k => ({name: k, run: async C => {
    await C.call('descend', k); await C.step(5000)
    const want = await C.ev(k => { const H = window.__am, A = window.ATLAS, reg = A.cityReg[k], a = H.placedAnchor ? H.placedAnchor(k) : A.cityAnchors[k], rec = A.cityRecord && A.cityRecord(k); return (rec && rec.z_native || H.cityMaxZ(a, reg.w, reg.h)) - 0.5 }, k)
    return {zoom_err: r4(Math.abs((await C.view()).z - want))}
  }})))
  const views = profiles.flatMap(p => Object.keys(links).map(k => by[p][k]))
  const ready = profiles.every(p => Object.values(by[p]).every(v => v.first && ['worldCityUpdate', 'handleHash'].every(n => firstOk(v.first[n], records['Epēshu']))))
  const rows = profiles.flatMap(p => trip[p].roundtrip)
  return {out: {cam: {view_boot: {zoom_err: worstOf(views.map(v => v.zoom_err)), centre_err: worstOf(views.map(v => v.centre_err)), landed_zoom_epeshu: worstOf(profiles.map(p => by[p].epeshu.landed.z))}},
    view_hash: {roundtrip_screen_err: worstOf(rows.map(r => r.screen_px)), roundtrip_zoom_err: worstOf(rows.map(r => r.zoom_err))},
    record_ready_before_first_worldCityUpdate: ready, fly: {dm_landing_zoom_err: worstOf(flat(dm).map(v => v.zoom_err))},
    detail: {P9: {boot: Object.fromEntries(profiles.map(p => [p, Object.fromEntries(Object.keys(links).map(k => { const {first, ...v} = by[p][k]; return [k, v] }))])), roundtrip: trip, dm}}}}
}

// view-hash -- every '#view=' string the mobile reference holds, rewritten by the current writer on the same profile. The strings
// are those of --ref and of the newest rebase capture that holds any (the app's taps write '#place=' since the mobile lane).
// A copy without docs/mobile/ (the build's fresh-copy --write) takes the strings, and the file names, the camera baseline froze
function viewStrings(v, pre, out) {
  if (typeof v === 'string') { if (v.startsWith('#view=')) out.push({leaf: pre, hash: v}) } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) viewStrings(x, pre + '.' + k, out)
  return out
}
const atlasStrings = cap => viewStrings(cap.atlas || {}, 'atlas', []).filter(s => hashView(s.hash))
function mobileReference(ctx) {
  const dir = path.join(ctx.root, 'docs/mobile/captures'), got = []
  if (ctx.ref && isObj(ctx.ref.atlas)) got.push({file: ctx.refPath, strings: atlasStrings(ctx.ref)})
  const rebases = fs.existsSync(dir) ? fs.readdirSync(dir).map(f => /^rebase-(\d+)\.json$/.exec(f)).filter(Boolean).sort((a, b) => b[1] - a[1]) : []
  for (const f of rebases) {
    const strings = atlasStrings(readJson(path.join(dir, f[0])))
    if (strings.length) { got.push({file: rel(path.join(dir, f[0])), strings}); break }
  }
  const frozen = path.join(ctx.root, 'docs/anchor/measure/baseline-camera.json')
  if (!fs.existsSync(dir) && fs.existsSync(frozen)) {
    const h = (readJson(frozen).detail || {}).view_hash
    if (h) h.references.forEach((file, i) => got.push({file, strings: i ? [] : h.rows.map(r => ({leaf: r.leaf, hash: r.reference}))}))
  }
  const seen = new Set()
  return {files: got.map(g => g.file), strings: got.flatMap(g => g.strings).filter(s => !seen.has(s.leaf + s.hash) && seen.add(s.leaf + s.hash))}
}
async function probeViewHash(ctx) {
  const {files, strings} = mobileReference(ctx), rows = []
  if (!strings.length) fail('--probe view-hash: no mobile capture holds a #view= string; pass --ref')
  for (const p of PROFILE_KEYS) {
    const own = strings.filter(s => s.leaf.startsWith('atlas.' + p + '.'))
    if (!own.length) continue
    await withCam(ctx, p, {}, async C => {
      for (const s of own) {
        const v = hashView(s.hash)
        await C.ev(() => history.replaceState(null, '', location.pathname + location.search))
        await C.go(v.x, v.y, v.z)
        const now = await C.ev(() => location.hash), b = hashView(now)
        const same = v.z > NZ ? !!b && Math.abs(b.x - v.x) < 0.5 && Math.abs(b.y - v.y) < 0.5 && Math.abs(b.z - v.z) < 0.005 : now === s.hash
        rows.push({leaf: s.leaf, reference: s.hash, now, same})
      }
    })
  }
  return {out: {view_hash: {reference_strings: rows.length, reference_strings_changed: rows.filter(r => !r.same).length}, detail: {view_hash: {references: files, rows}}}, refKeys: ctx.ref && isObj(ctx.ref.atlas) ? ['view_hash.reference_strings', 'view_hash.reference_strings_changed', 'detail.view_hash'] : []}
}

// P12 -- what the base layer draws past z10: a layer freshly added at the view (no tile left over from a lower zoom)
const TILE_Z = [10.5, 11, 11.5], ERAS = ['modern', 'war', 'imperial']
function pageTiles() {
  const m = window.ATLAS.map.getContainer().getBoundingClientRect()
  return [...document.querySelectorAll('.leaflet-tile-pane img.leaflet-tile-loaded')].filter(t => { const r = t.getBoundingClientRect(); return t.naturalWidth && r.right > m.left && r.bottom > m.top && r.left < m.right && r.top < m.bottom && +getComputedStyle(t.closest('.leaflet-layer')).opacity > 0 }).length
}
async function probeP12(ctx) {
  const by = await camCases(ctx, ctx.profiles || PROFILE_KEYS, [{name: 'tiles', run: async C => {
    const A = await C.anchors(), a = A[capital(A)], out = {}
    await C.ev(() => { const m = window.ATLAS.map; m.setMaxZoom(11.5); m.setMaxZoom = () => m })   // the tile cap is read apart from the camera's
    for (const z of TILE_Z) {
      await C.set(a.x, a.y, z); await C.step(300)
      for (const era of ERAS) {
        await C.call('era', ERAS.find(e => e !== era)); await C.step(100)
        await C.call('era', era); await C.step(600)
        out[era + '_z' + String(z).replace('.', '_')] = await C.ev(pageTiles)
      }
    }
    return out
  }}])
  const pick = (ps, zs) => ps.filter(p => by[p]).flatMap(p => zs.flatMap(z => ERAS.map(e => by[p].tiles[e + '_z' + String(z).replace('.', '_')])))
  const retina = pick(['iphone13', 'pixel7', 'desktop2x'], [10.5]), gate = pick(['iphone13', 'pixel7', 'desktop2x', 'desktop'], TILE_Z)
  return {out: {base: {tiles_visible_at_z10_5_dpr_gt1: retina.length ? retina.reduce((n, v) => n + v, 0) : null, tiles_visible_z10_5_11_11_5: gate.length ? Math.min(...gate) : null}, detail: {P12: by}}}
}

// sweep -- twelve pans from a settled deep view to every kind of city, open country and the frame edge
async function probeSweep(ctx) {
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, [{name: 'pans', run: async C => {
    const A = await C.anchors(), s = camSites(A), sea = await openPoint(C), at = n => n === 'open' ? sea : n === 'edge' ? {x: ATLAS_W - 2, y: ATLAS_H / 2} : n === 'edge_w' ? {x: 2, y: A[s.capital].y} : A[n]
    const pans = [[s.capital, 'open'], [s.town, 'open'], [s.village, 'open'], [s.ruin, 'open'], [s.capital, s.village], [s.village, s.town], [s.town, s.ruin], [s.ruin, s.capital], [s.town, 'edge'], [s.village, 'edge_w'], ['Summarch', 'open'], ['Kanae', 'Sokundo']]
    const rows = []
    for (const [from, to] of pans) {
      await C.go(at(from).x, at(from).y, 9.5, 1200)
      const v0 = await C.view(), m = await C.mark(), l = await C.logMark()
      await C.ev(([x, y, nz]) => { const map = window.ATLAS.map; map.panTo(map.unproject([x, y], nz), {animate: false}) }, [at(to).x, at(to).y, NZ])
      await C.step(1500)
      rows.push({from, to, start_zoom: r2(v0.z), dz: r4(Math.max(...(await C.frames(m)).map(q => Math.abs(q.z - v0.z)))), cap_below_zoom: (await C.logs(l)).filter(e => e.ev && e.max < e.z - 1e-3).length})
    }
    return rows
  }}])
  const rows = Object.values(by).flatMap(o => o.pans)
  return {out: {cam: {unrequested_zoom_changes: rows.filter(r => r.dz > DZ).length, cap_below_zoom: rows.reduce((n, r) => n + r.cap_below_zoom, 0)}, detail: {sweep: by}}}
}

// catchment -- ten swings of a quarter footR across the Sokundo/Kanae bisector
async function probeCatchment(ctx) {
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, [{name: 'bisector', run: async C => {
    const A = await C.anchors(), a = A.Sokundo, b = A.Kanae, d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d
    const side = k => ({x: (a.x + b.x) / 2 + k * 0.25 * a.r * ux, y: (a.y + b.y) / 2 + k * 0.25 * a.r * uy})
    for (const p of [a, b]) await C.go(p.x, p.y, 7.6, 1200)   // both plans exist before the swinging starts
    await C.go(side(-1).x, side(-1).y, 7.6, 1200)
    const seen = [(await C.overlays()).map(o => o.k).join()], m = await C.mark()
    let prev = await C.overlays()
    for (let i = 0; i < 20; i++) { const s = side(i % 2 ? -1 : 1); await C.set(s.x, s.y, 7.6); await C.step(250) }
    let drop = 0
    for (const q of await C.frames(m)) {
      for (const o of prev) if (o.on >= 0.25) { const n = q.ov.find(n => n.k === o.k); drop = Math.max(drop, o.op - (n ? n.op : 0)) }
      const key = q.ov.map(o => o.k).join(); if (key !== seen[seen.length - 1]) seen.push(key)
      prev = q.ov
    }
    return {swaps: seen.length - 1, opacity_drop: r4(drop)}
  }}])
  const all = flat(by)
  return {out: {cam: {catchment_swaps_10_oscillations: Math.max(...all.map(v => v.swaps)), catchment_opacity_drop_max: worstOf(all.map(v => v.opacity_drop))}, detail: {catchment: by}}}
}

// flies -- every fly entry, from the whole-chart start and from deep inside a ruin
const FLIES = [
  ['descend', C => C.call('descend', 'Sokundo')],
  ['marker', C => C.call('fly', 'Tamaron')],
  ['company', C => C.call('company', 'Leon Mallister')],
  ['faction', C => C.call('faction', 'The Orondēs')],
  ['gazetteer', C => C.ev(() => { location.hash = '#place=Kanae' })],
  // the census gave Kanae its own marker; Lepon the Old is the one place left that only the index knows
  ['search_gaz', C => C.ev(() => {
    const q = document.getElementById('search'); q.value = 'Lepon'; q.dispatchEvent(new Event('input', {bubbles: true}))
    const row = [...document.querySelectorAll('#suggest .sug')].find(e => e.querySelector('span').textContent === 'Lepon the Old' && /· index/.test(e.textContent))
    if (!row) throw new Error('no index row for Lepon the Old in the search list')
    row.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}))
  })],
  ['hash_place', C => C.ev(() => { location.hash = '#place=Tamaron' })],
  ['hash_chart', C => C.ev(() => { location.hash = '#chart=Kanae' })],
  ['waypoint', async C => {
    await C.ev(() => { let m = null; window.ATLAS.map.eachLayer(l => { if (!m && l.options && l.options.pane === 'pRouteWp' && l._icon) m = l }); if (!m) throw new Error('no route waypoint'); m.fire('click') })
    await C.ev(() => { const b = document.querySelector('[data-j="next"]:not([disabled])'); if (!b) throw new Error('no next waypoint'); b.click() })
  }]]
// one entry: what it asked for against the cap of its destination. The map's own cap after landing says nothing once the cap
// ratchets to the zoom (Anchor 2)
async function flyCase(C, act) {
  const z0 = (await C.view()).z, l = await C.logMark(), m = await C.mark()
  await act(C)
  await C.step(5000)
  const log = await C.logs(l), at = log.findIndex(e => e.fn === 'flyTo')
  if (at < 0) return {from_zoom: r2(z0), flown: false}
  const fly = log[at], landed = log.slice(at).find(e => e.ev === 'moveend' && e.t > fly.t), end = await C.view()
  const second = landed ? Math.max(Math.abs(end.z - landed.z), ...(await C.frames(m)).filter(q => q.t > landed.t).map(q => Math.abs(q.z - landed.z))) : null
  const cap = await capThere(C, fly.x, fly.y)   // moves the view: last
  return {from_zoom: r2(z0), flown: true, target: r4(fly.to), end: r4(end.z), second_stage_dz: r4(second), dest_cap: cap === null ? null : r4(cap), over_cap: cap === null ? null : r4(Math.max(0, fly.to - cap))}
}
async function probeFlies(ctx) {
  const run = (act, deep) => async C => {
    if (deep) { const A = await C.anchors(), r = A[camSites(A).ruin]; await C.go(r.x, r.y, 11.5, 1500) }
    return flyCase(C, act)
  }
  const cases = FLIES.flatMap(([name, act]) => [false, true].map(deep => ({name: name + (deep ? '.deep' : ''), run: run(act, deep)})))
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, cases)
  const all = flat(by), flown = all.filter(v => v.flown)
  return {out: {cam: {fly_overshoot: flown.filter(v => v.second_stage_dz === null || v.second_stage_dz > DZ || v.over_cap === null || v.over_cap > DZ).length, fly_second_stage_dz_max: worstOf(flown.map(v => v.second_stage_dz)), fly_entries_not_flown: all.length - flown.length}, detail: {flies: by}}}
}

// pinch-gen -- a wheel (desktop) or two-finger (phone) descent onto a town nobody has visited, with no fly
async function zoomIn(C, profile, at, goal) {
  const prof = M.PROFILES[profile]
  for (let i = 0; i < 24 && (await C.view()).z < goal; i++) {
    const before = (await C.view()).z
    if (prof.touch) {
      const two = d => [{x: at.x - d, y: at.y}, {x: at.x + d, y: at.y}]
      await gesture(C, profile, 'down', two(40))
      for (const d of [55, 70, 85, 100, 120]) { await gesture(C, profile, 'move', two(d)); await C.step(34) }
      await gesture(C, profile, 'up', two(120))
    } else await C.ev(p => { const mc = window.ATLAS.map.getContainer(); mc.dispatchEvent(new WheelEvent('wheel', {deltaY: -120, clientX: p.x, clientY: p.y, bubbles: true, cancelable: true})) }, at)
    await C.step(700)
    if ((await C.view()).z <= before + 1e-3) break
  }
  return (await C.view()).z
}
const mapPoint = (C, dx) => C.ev(dx => { const r = window.ATLAS.map.getContainer().getBoundingClientRect(); return {x: Math.round(r.left + r.width / 2 + dx), y: Math.round(r.top + r.height / 2)} }, dx)
async function probePinchGen(ctx) {
  const cases = ['village', 'ruin', 'town'].map(kind => ({name: kind, run: async (C, profile) => {
    const A = await C.anchors(), name = camSites(A)[kind], a = A[name]
    await C.go(a.x, a.y, 3.5, 600)
    const had = await C.ev(k => !!window.ATLAS.cityReg[k], name)
    const z = await zoomIn(C, profile, await mapPoint(C, 0), 7.2)
    await C.step(3000)
    return {site: name, registered_before: had, zoom: r2(z), registered: await C.ev(k => !!window.ATLAS.cityReg[k], name) ? 1 : 0}
  }}))
  const profiles = ctx.profiles || CAM_PROFILES, by = await camCases(ctx, profiles, cases)
  // the wheel aims 150 atlas px (600 screen px at z6) from an open centre at the most isolated village: where does the zoom stop.
  // At z8 such a centre is still 37 px from it, outside 3 footR; a phone's half width cannot hold that, so desktop only
  const aim = await camCases(ctx, profiles.filter(p => !M.PROFILES[p].touch), [{name: 'cursor', run: async (C, profile) => {
    const A = await C.anchors(), alone = k => Math.min(...Object.keys(A).filter(n => n !== k).map(n => distTo(A[n], A[k].x, A[k].y)))
    const name = Object.keys(A).filter(k => A[k].kind === 'village').sort((a, b) => alone(b) - alone(a) || (a < b ? -1 : 1))[0]
    await C.go(A[name].x - 150, A[name].y, 6, 900)
    return {site: name, zoom: r2(await zoomIn(C, profile, await mapPoint(C, 150 * Math.pow(2, 6 - NZ)), 9.5))}
  }}])
  const got = Object.values(by).flatMap(o => ['village', 'ruin', 'town'].map(k => o[k]))
  return {out: {gen: {pinch_descent_registered: Math.min(...got.map(v => v.registered_before ? 0 : v.registered))}, cam: {cursor_wall_zoom: worstOf(flat(aim).map(o => o.zoom))}, detail: {pinch_gen: by, cursor_aim: aim}}}
}

// bands -- the city art's opacity against overlayOpacity(z), over sampled generated towns and, apart, the two DM catchments
const BAND_Z = [6.6, 6.8, 7, 7.2, 7.4, 7.6, 7.8, 8.2, 9, 9.8, 10.6, 11.5]
async function bandSweep(C, k, x, y) {   // the zooms at this place where the shown art or wash is not at overlayOpacity(z)
  const bad = []; let last = -1
  for (const z of BAND_Z) {
    const v = await C.go(x, y, z, 500)
    if (v.z <= last + DZ) break
    last = v.z
    const r = await C.ev(() => {
      const H = window.__am, map = window.ATLAS.map, want = H.overlayOpacity(map.getZoom()), art = window.__cam.overlays(), c = map.project(map.getCenter(), 4)
      const wash = [...document.querySelectorAll('.leaflet-pCityWash-pane img')].map(i => i.style.opacity === '' ? 1 : +i.style.opacity)
      return {want, art, wash}
    })
    const off = o => Math.abs(o - r.want) > 0.001
    if (r.art.some(a => off(a.op)) || r.wash.some(off) || (r.want > 0 && !r.art.some(a => a.k === k))) bad.push(r2(v.z))
  }
  return bad
}
async function probeBands(ctx) {
  const set = townSample(ctx.root), profiles = ctx.profiles || CAM_PROFILES
  const towns = set.sample.map(name => ({name, run: async C => {
    const A = await C.anchors(), a = A[name]
    if (nearestName(A, a.x, a.y) !== name) return {skipped: 'another anchor on the same point'}
    return {off: await bandSweep(C, name, a.x, a.y)}
  }}))
  const gen = await camCases(ctx, profiles, towns)
  const dm = await camCases(ctx, profiles, set.canon.map(name => ({name, run: async C => {
    const A = await C.ev(pagePlaced), p = A[name], R = 1.5 * p.r, off = {}
    for (const [at, dx, dy] of [['centre', 0, 0], ['east', R, 0], ['north', 0, -R], ['west', -R, 0], ['south', 0, R]])
      if (nearestName(A, p.x + dx, p.y + dy) === name) off[at] = await bandSweep(C, name, p.x + dx, p.y + dy)
    const epeshu = name === 'Epēshu' ? await C.ev(([k, nz]) => { const H = window.__am, A = window.ATLAS, reg = A.cityReg[k], a = H.placedAnchor ? H.placedAnchor(k) : A.cityAnchors[k]; return Math.abs(H.cityMaxZ(a, reg.w, reg.h) - (nz + Math.log2(3072 / (52 * (a.s || 1))))) }, [name, NZ]) : null
    return {off, cap_err: epeshu === null ? null : r4(epeshu)}
  }})))
  const count = l => l.reduce((n, v) => n + v, 0)
  return {out: {overlay_wash_opacity_vs_overlayOpacity: count(flat(gen).map(v => v.off ? v.off.length : 0)), dm: {overlay_wash_opacity_vs_overlayOpacity: count(flat(dm).map(v => count(Object.values(v.off).map(a => a.length))))},
    cityMaxZ: {epeshu_err: worstOf(profiles.map(p => dm[p]['Epēshu'] && dm[p]['Epēshu'].cap_err).filter(v => v !== undefined))}, detail: {bands: {sample: set.sample, generated: gen, dm}}}}
}

// every anchor where its chart is placed (placedAnchor, Anchors 2 and 4; the raw entry before), r = footR·s
function pagePlaced() {
  const H = window.__am
  return Object.fromEntries(Object.entries(window.ATLAS.cityAnchors).map(([k, raw]) => { const a = H.placedAnchor ? H.placedAnchor(k) : raw; return [k, {x: a.atlasX, y: a.atlasY, kind: raw.kind, r: H.footR(raw.kind) * (a.s || 1)}] }))
}
// capAt -- the cap inside sampled catchments and just outside every one
async function capSweep(C, A, name, R) {
  const a = A[name], inside = [], outside = []
  const covered = (x, y) => Object.values(A).some(o => distTo(o, x, y) <= 3 * o.r)
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const x = a.x + dx * 0.8 * R, y = a.y + dy * 0.8 * R
    if (nearestName(A, x, y) === name) inside.push(await capThere(C, x, y))
  }
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const x = a.x + dx * 1.15 * R, y = a.y + dy * 1.15 * R
    if (x > 0 && y > 0 && x < ATLAS_W && y < ATLAS_H && !covered(x, y)) outside.push(await capThere(C, x, y))
  }
  return {inside: inside.filter(v => v !== null).map(r4), outside: outside.filter(v => v !== null).map(r4)}
}
async function probeCapAt(ctx) {
  const set = townSample(ctx.root), profiles = ctx.profiles || CAM_PROFILES
  const run = name => ({name, run: async C => {
    const A = await C.ev(pagePlaced)
    if (nearestName(A, A[name].x, A[name].y) !== name) return {inside: [], outside: []}
    return capSweep(C, A, name, 3 * A[name].r)
  }})
  const gen = await camCases(ctx, profiles, set.sample.map(run)), dm = await camCases(ctx, profiles, set.canon.map(run))
  return {out: {capAt: {town_catchment: capValue(flat(gen)), dm_catchment: capValue(flat(dm)), outside_not_open: flat(gen).concat(flat(dm)).flatMap(v => v.outside).filter(notOpen).length}, detail: {capAt: {sample: set.sample, generated: gen, dm}}}}
}
const notOpen = v => Math.abs(v - 8) > DZ
// the lowest cap inside, and only while every point outside is at Z_OPEN_MAX: a wrong or unread outside is null, so that a
// catchment drawn too wide cannot score as the inside cap
function capValue(rows) {
  const inside = rows.flatMap(v => v.inside), outside = rows.flatMap(v => v.outside)
  return inside.length && outside.length && !outside.some(notOpen) ? Math.min(...inside) : null
}

// deeplinks -- #chart=Epēshu&poi=n for every point of the chart: where the view lands against the point on the placed chart
async function probeDeeplinks(ctx) {
  const by = await camCases(ctx, ctx.profiles || CAM_PROFILES, ['Epēshu', 'Summarch'].map(k => ({name: k, run: async C => {
    const ns = await C.ev(k => (window.ATLAS.cityReg[k].pois || []).map(p => p.n), k), errs = []
    for (const n of ns) {
      await C.ev(([k, n]) => { location.hash = '#chart=' + encodeURIComponent(k) + '&poi=' + n }, [k, n])
      await C.step(3000)
      errs.push(await C.ev(([k, n, nz]) => {
        const H = window.__am, A = window.ATLAS, map = A.map, reg = A.cityReg[k], a = H.placedAnchor ? H.placedAnchor(k) : A.cityAnchors[k], box = H.cityBox(a, reg.w, reg.h), ref = reg.poiRef || {w: reg.w, h: reg.h}, p = reg.pois.find(p => p.n === n), c = map.project(map.getCenter(), nz)
        return Math.hypot(c.x - (box.x0 + p.x / ref.w * box.fw), c.y - (box.y0 + p.y / ref.h * box.fh))
      }, [k, n, NZ]))
    }
    return {points: ns.length, err: worstOf(errs)}
  }})))
  const all = k => Object.values(by).map(o => o[k].err)
  return {out: {deeplink: {poi_err: worstOf(all('Epēshu')), poi_err_summarch: worstOf(all('Summarch'))}, detail: {deeplinks: by}}}
}

// ---------------------------------------------------------------- plan hashes by name (A1a-U3, AN33): each town in a fresh page
const newestSet = root => {
  const dir = path.join(root, 'docs/anchor/measure')
  const sets = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^town-set@\d+\w?\.json$/.test(f)).sort((a, b) => parseInt(a.slice(9), 10) - parseInt(b.slice(9), 10) || (a < b ? -1 : 1)) : []
  return sets.length ? {suffix: sets[sets.length - 1].slice(9, -5), ...readJson(path.join(dir, sets[sets.length - 1]))} : null
}
const dprClass = p => M.PROFILES[p].dpr > 1 ? 'hidpi' : '1x'
async function genPlan(ctx, profile, name, how, opt = {}) {   // the sha of the plan the reader is left with, or null when none settles
  const P = await openAtlas(ctx, profile, true, false, opt)
  try {
    const got = await P.page.evaluate(async ([name, how, nz, z]) => {
      await Promise.all([...document.fonts].map(f => f.load().catch(() => {})))   // the plan's canvas text must not race a face
      const A = window.ATLAS, a = A.cityAnchors[name]
      if (!a) return null
      const out = {anchor: [a.atlasX, a.atlasY]}
      try {
        if (how === 'descend') A.descend(name)
        else A.map.setView(A.map.unproject([a.atlasX, a.atlasY], nz), z, {animate: false})
      } catch (e) { out.threw = true }
      return out
    }, [name, how, NZ, SETVIEW_Z])
    if (!got || got.threw) return {anchor: got && got.anchor, sha: null}
    const read = () => P.page.evaluate(n => { const r = window.ATLAS.cityReg[n]; return {applied: window.__am.maskApplied(n), url: r && r.prov === 'invented' ? r.url : null} }, name)
    const t0 = Date.now()
    for (;;) {
      const s = await read()
      if (s.applied === null) fail('maps-site/index.html has no MASKQ: the applied mask cannot be read')
      if (s.applied && s.url && P.net.pending <= 0) break
      if (Date.now() - t0 > (ctx.genLimit || GEN_LIMIT_MS)) return {anchor: got.anchor, sha: null}
      await sleep(100)
    }
    const a = await read()
    await sleep(500)
    const b = await read()
    const out = {anchor: got.anchor, sha: a.url && a.url === b.url ? sha(a.url) : null}
    if (opt.appr) out.appr = await P.page.evaluate(n => { const a = window.ATLAS.cityAnchors[n]._appr; return a ? {land: a.land, sea: a.sea} : null }, name)
    return out
  } finally { await P.close() }
}
function resumeStore(ctx) {   // --resume: finished generations by town, only for the same served bytes and tool
  if (!ctx.resume) return {get: () => undefined, put: () => {}}
  const file = path.resolve(ctx.resume)
  if (inside(REPO, file) && !inside(path.join(REPO, 'docs/anchor/shots'), file)) fail('--resume must be under docs/anchor/shots/ or outside the repo: ' + file)
  const h = crypto.createHash('sha256').update(read(__filename))
  const walk = d => fs.readdirSync(d, {withFileTypes: true}).sort((a, b) => a.name < b.name ? -1 : 1).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else h.update(path.relative(ctx.root, f)).update(fs.readFileSync(f)) })
  h.update(read(path.join(ctx.root, 'maps-site/index.html'))).update(ctx.coordsBody || '')
  for (const d of ['maps-site/data', 'maps-site/tiles/5']) if (fs.existsSync(path.join(ctx.root, d))) walk(path.join(ctx.root, d))
  const key = h.digest('hex'), done = new Map()
  if (fs.existsSync(file)) for (const l of read(file).split('\n')) { let r = null; try { r = JSON.parse(l) } catch (e) { continue } if (r && r.key === key) done.set(r.id, r.got) }
  return {get: id => done.get(id), put: (id, got) => { fs.mkdirSync(path.dirname(file), {recursive: true}); fs.appendFileSync(file, JSON.stringify({key, id, got}) + '\n') }}
}
async function generate(ctx, tasks, how) {   // tasks [run, profile, name]; a town with no settled plan is not stored, so --resume retries it
  const store = resumeStore(ctx), got = new Map(), t0 = Date.now(); let n = 0
  await pool(tasks, ctx.jobs, async t => {
    const id = how + ' ' + t.join(' ')
    let r = store.get(id)
    if (!r) { r = await genPlan(ctx, t[1], t[2], how); if (r.sha) store.put(id, r) }
    got.set(t.join(' '), r)
    if (++n % 25 === 0 || n === tasks.length) log('plans ' + how + ' ' + n + '/' + tasks.length + ' ' + Math.round((Date.now() - t0) / 1000) + ' s')
  })
  return got
}
const planTasks = (names, sample, runs) => Array.from({length: runs}, (_, i) => i + 1).flatMap(run => PROFILE_KEYS.flatMap(p => (p === CLASS_REF[dprClass(p)] ? names : sample).map(n => [run, p, n])))
// rows keyed by town; a sha is the first run's. unequal: a (town, profile) cell that differs between runs or from its class reference
function planRows(names, sample, kinds, got, runs, how, added) {
  const rows = {}, unequal = [], ungenerated = []
  for (const name of names) {
    const row = {anchor: null, kind: kinds[name], path: how, sha: {}}
    let missing = false
    for (const p of PROFILE_KEYS) {
      if (p !== CLASS_REF[dprClass(p)] && !sample.includes(name)) continue
      const cells = Array.from({length: runs}, (_, i) => got.get([i + 1, p, name].join(' ')))
      row.anchor = row.anchor || cells[0].anchor || null
      row.sha[p] = cells[0].sha
      if (cells.some(c => !c.sha)) missing = true
      else if (cells.some(c => c.sha !== cells[0].sha) || cells[0].sha !== got.get([1, CLASS_REF[dprClass(p)], name].join(' ')).sha) unequal.push([name, p])
    }
    if (added.includes(name)) row.added = true
    if (missing) ungenerated.push(name)
    rows[name] = row
  }
  return {rows, unequal, ungenerated}
}
const samePlace = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1]
function twinDuplicates(rows) {
  const names = Object.keys(rows).sort(); let n = 0
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = rows[names[i]], b = rows[names[j]]
    if (samePlace(a.anchor, b.anchor) && Object.values(CLASS_REF).some(p => a.sha[p] && a.sha[p] === b.sha[p])) n++
  }
  return n
}
// against a before-state: moved = a town whose anchor or kind differs, any town on one of those points (a twin), or on a point the
// alias table moves. Only cells both sides hold are compared (a sample frozen later adds cells, not changes)
function planDiff(before, after, aliases) {
  const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()
  const changed = names.filter(k => !before[k] || !after[k] || Object.keys(before[k].sha).some(p => p in after[k].sha && before[k].sha[p] !== after[k].sha[p]))
  const own = names.filter(k => !before[k] || !after[k] || !samePlace(before[k].anchor, after[k].anchor) || before[k].kind !== after[k].kind)
  const points = [...aliases, ...own.flatMap(k => [before[k] && before[k].anchor, after[k] && after[k].anchor])].filter(Boolean)
  const moved = new Set(own.concat(names.filter(k => [before[k], after[k]].some(r => r && points.some(p => samePlace(r.anchor, p))))))
  return {changed, trio_changed: TRIO.filter(k => changed.includes(k)).length, unexpected_changed: changed.filter(k => !moved.has(k)).length}
}
const aliasPoints = ctx => { const m = movedPoints(ctx, {anchors: {}}, {anchors: {}}); return m.old.concat(m.neu) }
async function setViewProbe(ctx, names, ref, twins) {   // the pan-and-zoom path must leave the plan a descent left before
  const want = names.filter(n => !twins.includes(n)), profiles = Object.values(CLASS_REF)
  const got = await generate(ctx, profiles.flatMap(p => want.map(n => [1, p, n])), 'setView')
  const off = want.filter(n => !profiles.every(p => { const r = ref[n] && ref[n].sha[p]; return r && got.get([1, p, n].join(' ')).sha === r }))
  return {setview_probe_complete: want.length - off.length, setview_probe_expected: want.length, setview: {twins, differing: off}}
}
async function probePlanShas(ctx) {
  const census = await townSet(ctx, null), names = census.names, kinds = census.kinds
  const newest = newestSet(ctx.root), first = path.join(ctx.root, 'docs/anchor/measure/town-set@1a.json')
  const added = fs.existsSync(first) ? (base => names.filter(n => !base.includes(n)))(readJson(first).names) : null
  const before = ctx.ref && ctx.ref.plan_shas && ctx.ref.plan_shas.rows
  if (ctx.ref && ctx.probeMode && !before) fail(ctx.refPath + ' holds no plan shas')
  if (ctx.onlyAdded && !added) fail('--only-added needs docs/anchor/measure/town-set@1a.json')
  const unknown = (ctx.towns || []).filter(n => !names.includes(n))
  if (unknown.length) fail('--only names no town: ' + unknown.join(', '))
  const list = ctx.onlyAdded ? added : ctx.towns || names, partial = list.length !== names.length
  const sample = townSample(ctx.root).sample.filter(n => list.includes(n))
  const twins = before && list.length ? await withPlacedTwins(ctx, list) : []
  if (ctx.path === 'setView') {
    if (!before) fail('--path setView needs --ref <capture>')
    return {out: {gen: await setViewProbe(ctx, list, before, twins)}, refKeys: ['gen.setview_probe_complete', 'gen.setview_probe_expected', 'gen.setview']}
  }
  const r = planRows(list, sample, kinds, await generate(ctx, planTasks(list, sample, GEN_RUNS), 'descend'), GEN_RUNS, 'descend', added || [])
  const rowsN = Object.keys(r.rows).length, suffix = newest && newest.suffix
  const out = {
    town_set: {...census.town_set, added_without_plan_sha: added && added.filter(n => !r.rows[n] || r.ungenerated.includes(n)).length},
    plan_shas: {rows_minus_town_set_n: newest && !partial ? rowsN - newest.town_set.N : null, ungenerated: r.ungenerated.length, twin_duplicate: twinDuplicates(r.rows), ungenerated_towns: r.ungenerated, unequal: r.unequal, runs: GEN_RUNS,
      sample: [...sample].sort(), classes: Object.fromEntries(Object.keys(CLASS_REF).map(c => [c, PROFILE_KEYS.filter(p => dprClass(p) === c)])), rows: r.rows, partial},
    plan_shas_rows: rowsN,
    plan_shas_unequal_within_dpr_class: r.unequal.length
  }
  if (suffix && !partial) out['plan_shas_at_' + suffix + '_rows'] = rowsN
  const frozen = path.join(ctx.root, 'docs/anchor/measure/samples.json')
  if (fs.existsSync(frozen)) out.samples_frozen = samplesFrozen(readJson(frozen), newest)
  const refKeys = []
  if (before) {
    const d = planDiff(before, partial ? Object.fromEntries(Object.entries(before).map(([k, v]) => [k, r.rows[k] || v])) : r.rows, aliasPoints(ctx))
    Object.assign(out.plan_shas, d)
    out.plan_shas_vs_before = d.changed.length
    out.gen = await setViewProbe(ctx, list, before, twins)
    refKeys.push('plan_shas.changed', 'plan_shas.trio_changed', 'plan_shas.unexpected_changed', 'plan_shas_vs_before', 'gen.setview_probe_complete', 'gen.setview_probe_expected', 'gen.setview')
  }
  return {out, refKeys}
}
async function withPlacedTwins(ctx, names) {   // towns a pan cannot select: another anchor on the same point wins nearestCity
  const P = await openAtlas(ctx, CLASS_REF['1x'], true)
  try {
    return await P.page.evaluate(names => names.filter(n => { const a = window.ATLAS.cityAnchors[n], near = window.__am.nearestCity && window.__am.nearestCity(a.atlasX, a.atlasY); return near && near.name !== n }), names)
  } finally { await P.close() }
}
// samples.json (AN33): frozen once from the newest town set; hash order of xmur3('anchor|<use>|' + name)
const hashOrder = (use, names) => [...names].sort((a, b) => xmur('anchor|' + use + '|' + a) - xmur('anchor|' + use + '|' + b) || (a < b ? -1 : 1))
const TAPS = {town: 5, village: 4, ruin: null}   // null = every one
function drawSamples(set) {
  if (!set) fail('no town-set file under docs/anchor/measure/')
  const taps = {}
  for (const [kind, want] of Object.entries(TAPS)) {
    const of = set.names.filter(n => set.kinds[n] === kind)
    if (of.length < (want || 1)) fail('the town set holds ' + of.length + ' of kind ' + kind + ', the taps sample needs ' + (want || 1))
    taps[kind] = hashOrder('taps', of).slice(0, want || of.length).sort()
  }
  if (set.names.length < 12) fail('the town set holds fewer than 12 towns')
  return {town_set: set.suffix, town_set_sha: set.town_set.sha, profiles: hashOrder('profiles', set.names).slice(0, 12).sort(), taps}
}
const samplesFrozen = (s, set) => set && s.town_set_sha === set.town_set.sha ? ['profiles', 'taps'].filter(k => s[k]).length : 0
function freezeSamples(root, out) {
  const file = path.resolve(out || path.join(root, 'docs/anchor/measure/samples.json')), body = text(drawSamples(newestSet(root)))
  if (!inside(path.join(root, 'docs/anchor'), file) && !inside(os.tmpdir(), file)) fail('--freeze-samples writes under docs/anchor/ only')
  if (fs.existsSync(file) && read(file) !== body) fail(rel(file) + ' already holds other samples: they are frozen once')
  writeFile(file, body)
  return {samples_frozen: samplesFrozen(JSON.parse(body), newestSet(root)), file: rel(file)}
}
async function calibrate(ctx) {   // wall-time estimate from 5 towns on both class references; times are advisory, not reproducible
  const names = Object.keys(staticTownSet(ctx.root).kinds), sample = townSample(ctx.root).sample.slice(0, 5)
  const tasks = Object.values(CLASS_REF).flatMap(p => sample.map(n => [p, n])), ms = {}, t0 = Date.now()
  await pool(tasks, ctx.jobs, async ([p, n]) => {
    const t = Date.now(), r = await genPlan(ctx, p, n, 'descend')
    if (!r.sha) fail('no plan for ' + n + ' on ' + p)
    ms[p + ' ' + n] = Date.now() - t
  })
  const wall = Date.now() - t0, per = wall / tasks.length
  const full = planTasks(names, names.slice(0, 12), GEN_RUNS).length, withRef = full + names.length * Object.keys(CLASS_REF).length
  const est = n => ({generations: n, wall_s: Math.round(n * per / 1000)})
  return {tool: 'anchor-measure', towns: sample, jobs: ctx.jobs, cpus: os.cpus().length, calibration_generations: tasks.length, calibration_wall_ms: wall,
    ms_per_generation: Object.fromEntries(Object.keys(ms).sort().map(k => [k, ms[k]])), wall_ms_per_generation_at_jobs: Math.round(per),
    estimate: {plan_shas: est(full), plan_shas_with_ref: est(withRef), note: 'N = ' + names.length + ' towns, ' + GEN_RUNS + ' runs; --ref adds one setView pass per DPR class'}}
}

// ---------------------------------------------------------------- pixel models (Anchor 1b): pure functions of decoded pixels
// An image is {w, h, d} with 3 bytes a pixel. Atlas px = z5 px / 2, pixel index + 0.5 (the frame data/ and unproject use, y down).
const MODEL_VERSION = 2
const Z5 = {w: 8960, h: 4608}, LAND_RGB = [198, 178, 128], STRONG_INK = 0.97
const RIVER_REPORT = 'docs/anchor/rivers-vs-plans.json', MODEL_FILE = 'docs/anchor/measure/print-model.json'
const CHARTS = {'Epēshu': {file: 'maps-site/art/overlay-Epeshu.jpg', keep: 1}, 'Summarch': {file: 'maps-site/art/overlay-Summarch.jpg', keep: 0.05}}
const P4_PLANS = ['Sokundo', 'Damoklir'], P4_ZOOMS = [7.1, 7.3, 7.5, 7.8]
const PLAN_SEA = [127, 163, 160]   // genCityCanvas paints a mask's water this colour
const G0_12 = {s: 0.6, dx: 3, land_over_sea: 91.9, sea_over_land: 74.4}
const SUN_ROAD = {way: 'Road that Walks with the Sun', finding: 'gap-print:vop-01', dossier: 31.3}
const CLIP_DPS = {dp025: 0.25, dp05: 0.5}, CLIP_DP = 'dp025'
const luma = (d, i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
const l1 = (d, i, c) => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2])
const fin = v => typeof v === 'number' && Number.isFinite(v)
const pt2 = p => [r2(p[0]), r2(p[1])]

function label(m, w, h) {   // 8-connected components of the set pixels
  const lab = new Int32Array(m.length), comps = [], st = new Int32Array(m.length)
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || lab[i]) continue
    const c = {id: comps.length + 1, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0}
    let top = 0
    st[top++] = i; lab[i] = c.id
    while (top) {
      const p = st[--top], x = p % w, y = (p - x) / w
      c.n++; c.sx += x; c.sy += y
      if (x < c.x0) c.x0 = x
      if (x > c.x1) c.x1 = x
      if (y < c.y0) c.y0 = y
      if (y > c.y1) c.y1 = y
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, q = ny * w + nx
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[q] && !lab[q]) { lab[q] = c.id; st[top++] = q }
      }
    }
    comps.push(c)
  }
  return {lab, comps}
}
function neighbours(p, w, h) {
  const x = p % w, y = (p - x) / w
  return [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]
}
function fromFrame(open, w, h) {   // the open pixels 4-connected to the frame
  const out = new Uint8Array(w * h), st = []
  const push = i => { if (i >= 0 && open[i] && !out[i]) { out[i] = 1; st.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  while (st.length) neighbours(st.pop(), w, h).forEach(push)
  return out
}
function cropImg(img, x0, y0, w, h) {   // off the sheet reads as land
  const d = new Uint8Array(w * h * 3)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y, o = (y * w + x) * 3, on = X >= 0 && Y >= 0 && X < img.w && Y < img.h, s = (Y * img.w + X) * 3
    for (let c = 0; c < 3; c++) d[o + c] = on ? img.d[s + c] : LAND_RGB[c]
  }
  return {w, h, d}
}
function printMask(img) {   // the port of buildCityMask (maps-site/index.html) to a rectangle: 1 = water
  const {w, h, d} = img, N = w * h, wat = new Float32Array(N), wgt = new Float32Array(N)
  for (let i = 0; i < N; i++) if (luma(d, 3 * i) >= 110) { wgt[i] = 1; if (d[3 * i] - d[3 * i + 2] <= 54) wat[i] = 1 }
  for (const a of [wat, wgt]) {
    const t = new Float32Array(N)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += a[y * w + Math.min(w - 1, Math.max(0, x + k))]; t[y * w + x] = s / 5 }
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let s = 0; for (let k = -2; k <= 2; k++) s += t[Math.min(h - 1, Math.max(0, y + k)) * w + x]; a[y * w + x] = s / 5 }
  }
  const m = new Uint8Array(N)
  for (let i = 0; i < N; i++) m[i] = wgt[i] > 1e-3 && wat[i] / wgt[i] >= 0.5 ? 1 : 0
  return fromFrame(m, w, h)
}
// docs/anchor/anchors-off-print.json ring detector: hole-filled enclosed non-ink components; ○ 7-9 px round with no core, ◉ 10-14 px with one
function rings(img) {
  const {w, h, d} = img, N = w * h, free = new Uint8Array(N), seen = new Uint8Array(N), found = []
  for (let i = 0; i < N; i++) free[i] = luma(d, 3 * i) >= 100 ? 1 : 0
  for (let i = 0; i < N; i++) {
    if (!free[i] || seen[i]) continue
    const px = [], st = [i]
    let x0 = w, y0 = h, x1 = 0, y1 = 0, big = false
    seen[i] = 1
    while (st.length) {
      const p = st.pop(), x = p % w, y = (p - x) / w
      if (!big) px.push(p)
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      if (x1 - x0 >= 14 || y1 - y0 >= 14) big = true
      for (const q of neighbours(p, w, h)) if (q >= 0 && free[q] && !seen[q]) { seen[q] = 1; st.push(q) }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1
    if (big || x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1 || bw < 7 || bh < 7 || bw > 14 || bh > 14) continue
    const gw = bw + 2, gh = bh + 2, g = new Uint8Array(gw * gh)
    for (const p of px) g[(Math.floor(p / w) - y0 + 1) * gw + (p % w - x0 + 1)] = 1
    const s = [0]
    g[0] = 2
    while (s.length) for (const q of neighbours(s.pop(), gw, gh)) if (q >= 0 && !g[q]) { g[q] = 2; s.push(q) }
    const filled = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && g[y * gw + x] !== 2
    let area = 0, sx = 0, sy = 0, core = 0, per = 0
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (filled(x, y)) {
      area++; sx += x; sy += y; if (g[y * gw + x] === 0) core++
      per += [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !filled(x + a, y + b)).length
    }
    const cx = x0 - 1 + sx / area, cy = y0 - 1 + sy / area, circ = 4 * Math.PI * area / Math.pow(per * Math.PI / 4, 2)
    // the method's 0.88 is read to two places: a clean 8 x 8 ring of area 44 measures 0.8754
    const plain = bw <= 9 && bh <= 9 && area >= 40 && area <= 60 && core < 4 && r2(circ) >= 0.88, dbl = bw >= 10 && bh >= 10 && core >= 25
    if (!plain && !dbl) continue
    const r = Math.max(bw, bh) / 2
    let ink = 0, tot = 0
    for (let y = Math.floor(cy - r - 4); y <= Math.ceil(cy + r + 4); y++) for (let x = Math.floor(cx - r - 4); x <= Math.ceil(cx + r + 4); x++) {
      const dd = Math.hypot(x - cx, y - cy)
      if (dd > r && dd <= r + 3 && x >= 0 && y >= 0 && x < w && y < h) { tot++; if (!free[y * w + x]) ink++ }
    }
    found.push({x: (cx + 0.5) / 2, y: (cy + 0.5) / 2, kind: dbl ? 'double' : 'ring', ink: ink / tot})
  }
  return found
}
function grid(pts, cell) {
  const m = new Map(), key = (i, j) => i + ',' + j
  for (const p of pts) { const k = key(Math.floor(p[0] / cell), Math.floor(p[1] / cell)); (m.get(k) || m.set(k, []).get(k)).push(p) }
  let lo = 0, hi = 0, loj = 0, hij = 0
  for (const p of pts) { const i = Math.floor(p[0] / cell), j = Math.floor(p[1] / cell); lo = Math.min(lo, i); hi = Math.max(hi, i); loj = Math.min(loj, j); hij = Math.max(hij, j) }
  return {
    within(p, r) {
      const out = [], n = Math.ceil(r / cell), i = Math.floor(p[0] / cell), j = Math.floor(p[1] / cell)
      for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const q of m.get(key(a, b)) || []) if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= r) out.push(q)
      return out
    },
    nearest(p) {   // Infinity for an empty set
      if (!pts.length) return Infinity
      const i = Math.floor(p[0] / cell), j = Math.floor(p[1] / cell), last = Math.max(Math.abs(i - lo), Math.abs(i - hi), Math.abs(j - loj), Math.abs(j - hij))
      let best = Infinity
      for (let n = 0; n <= last && best > (n - 1) * cell; n++) {
        for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b += a === i - n || a === i + n || !n ? 1 : 2 * n) for (const q of m.get(key(a, b)) || []) best = Math.min(best, Math.hypot(q[0] - p[0], q[1] - p[1]))
      }
      return best
    }
  }
}
// docs/anchor/vector-overlays-vs-print.json: printed road dots are small round ink blobs chained to another within 8 atlas px
function roadDots(img) {
  const {w, h, d} = img, ink = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) ink[i] = luma(d, 3 * i) < 110 ? 1 : 0
  const cand = label(ink, w, h).comps.filter(c => {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1
    return bw >= 4 && bh >= 4 && bw <= 11 && bh <= 11 && c.n / (bw * bh) > 0.55 && Math.max(bw, bh) / Math.min(bw, bh) <= 1.6
  }).map(c => [(c.sx / c.n + 0.5) / 2, (c.sy / c.n + 0.5) / 2])
  const g = grid(cand, 8)
  return cand.filter(p => g.within(p, 8).length > 1)
}
// a ruled line (graticule, label leader) keeps 85 % of a 300 px straight chord inked, which no river does
function ruled(ink, w, h) {
  const out = new Uint8Array(w * h), px = [], D = Math.ceil(Math.hypot(w, h))
  for (let i = 0; i < w * h; i++) if (ink[i]) px.push(i)
  for (let k = 0; k < 720; k++) {
    const a = k * Math.PI / 720, c = Math.cos(a), s = Math.sin(a), votes = new Int32Array(2 * D + 1)
    for (const p of px) votes[Math.round((p % w) * c + Math.floor(p / w) * s) + D]++
    for (let b = 0; b < votes.length; b++) {
      if (votes[b] < 255) continue
      const r = b - D, at = t => [Math.round(r * c - t * s), Math.round(r * s + t * c)]
      const on = t => { const [x, y] = at(t); return x >= 0 && y >= 0 && x < w && y < h ? ink[y * w + x] : 0 }
      for (let t = -D, n = 0, done = -D - 1; t <= D; t++) {
        n += on(t) - (t - 300 >= -D ? on(t - 300) : 0)
        if (t - 299 < -D || n < 255) continue
        for (let u = Math.max(t - 299, done + 1); u <= t; u++) {
          const [x, y] = at(u)
          for (let Y = Math.max(0, y - 3); Y <= Math.min(h - 1, y + 3); Y++) for (let X = Math.max(0, x - 3); X <= Math.min(w - 1, x + 3); X++) if (Math.abs(X * c + Y * s - r) <= 2.5) out[Y * w + X] = 1
        }
        done = t
      }
    }
  }
  return out
}
function erode(m, w, h, r) {   // by a square of half-side r, the image edge not eating
  return [[w, h, (i, j) => j * w + i], [h, w, (i, j) => i * w + j]].reduce((t, [len, lines, at]) => {
    const u = new Uint8Array(w * h), n = new Int32Array(len + 1)
    for (let j = 0; j < lines; j++) {
      for (let i = 0; i < len; i++) n[i + 1] = n[i] + t[at(i, j)]
      for (let i = 0; i < len; i++) { const a = Math.max(0, i - r), b = Math.min(len - 1, i + r); u[at(i, j)] = n[b + 1] - n[a] === b - a + 1 ? 1 : 0 }
    }
    return u
  }, m)
}
// marks a line runs into, so no rule of shape parts them: read by eye off a 6x montage, as rivers-vs-plans.json checked its flags
const NOT_RIVER = [   // z5 px [x0, y0, x1, y1)
  [2620, 3422, 2644, 3445], [2718, 3430, 2733, 3446],   // the D and z of Drāmūz
  [322, 1594, 337, 1617], [345, 1602, 350, 1617],   // the S and a of Sau Taran
  [7619, 2503, 7638, 2523],   // an I of MENDIKA beside Lokri
  [6686, 2800, 6713, 2814], [6718, 2800, 6744, 2807], [3000, 1564, 3030, 1584], [2842, 3096, 2864, 3110],   // region letters by Nāron, Palagnon, Aldorūs
  [2326, 994, 2340, 1013], [2318, 1021, 2332, 1032],   // island shores off Iorundo
  [2789, 1405, 2807, 1422],   // the town ring of Iet Ford, sat on its river
  [1119, 93, 1216, 112], [950, 244, 1028, 312]]   // Summarch's own name and a region letter, in its riverline shore
// printed rivers (solid lines): long ink strokes that are no coast (no water on one side with land on the other; a tinted
// region reads as water on both sides of its rivers). A line's pale edge reads as water too, so only a water body wider
// than that fringe makes a coast. (x0, y0) places the image on the z5 sheet
function riverMask(img, water, x0 = 0, y0 = 0) {
  const {w, h, d} = img, ink = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) ink[i] = luma(d, 3 * i) < 110 ? 1 : 0
  const cut = ruled(ink, w, h)
  for (const [a, b, c, e] of NOT_RIVER) for (let y = Math.max(0, b - y0); y < Math.min(h, e - y0); y++) for (let x = Math.max(0, a - x0); x < Math.min(w, c - x0); x++) cut[y * w + x] = 1
  const {lab, comps} = label(Uint8Array.from(ink, (v, i) => v && !cut[i] ? 1 : 0), w, h), long = new Set(comps.filter(c => Math.hypot(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1) >= 60).map(c => c.id))
  const body = label(water, w, h).lab, wide = new Set()
  erode(water, w, h, 5).forEach((v, i) => { if (v) wide.add(body[i]) })
  const [wet, dry] = [i => wide.has(body[i]), i => !water[i]].map(paper => {   // the paper of one class, grown 8 px over the line beside it
    let near = Uint8Array.from(ink, (v, i) => !v && paper(i) ? 1 : 0)
    for (let k = 0; k < 8; k++) { const t = Uint8Array.from(near); for (let i = 0; i < w * h; i++) if (!near[i] && neighbours(i, w, h).some(q => q >= 0 && near[q])) t[i] = 1; near = t }
    return near
  })
  return Uint8Array.from(ink, (v, i) => long.has(lab[i]) && !(wet[i] && dry[i]) ? 1 : 0)
}
// docs/anchor/three-coasts-epeshu.json art rule: the flat sea fill, opened twice, the large components, holes filled
function artWater(img, keepShare) {
  const {w, h, d} = img, N = w * h
  let m = new Uint8Array(N)
  for (let i = 0; i < N; i++) { const a = l1(d, 3 * i, [119, 153, 136]); m[i] = a < 36 && a < l1(d, 3 * i, [102, 119, 85]) ? 1 : 0 }
  for (const want of [0, 0, 1, 1]) {
    const t = Uint8Array.from(m)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i] !== want && ((x > 0 && m[i - 1] === want) || (x < w - 1 && m[i + 1] === want) || (y > 0 && m[i - w] === want) || (y < h - 1 && m[i + w] === want))) t[i] = want }
    m = t
  }
  const {lab, comps} = label(m, w, h), big = comps.reduce((n, c) => Math.max(n, c.n), 0), keep = new Set(comps.filter(c => c.n >= big * keepShare).map(c => c.id))
  const out = fromFrame(Uint8Array.from(lab, v => keep.has(v) ? 0 : 1), w, h)
  return Uint8Array.from(out, v => v ? 0 : 1)
}
// a DM chart's open-country roads: a pale lane with one ink line each side. The legend (long dark frame lines) is left out
function artRoads(img) {
  const {w, h, d} = img, hw = w >> 1, hh = h >> 1, ink = new Uint8Array(hw * hh), pale = new Uint8Array(hw * hh)
  for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
    let lo = 999
    const sum = [0, 0, 0]
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = ((2 * y + b) * w + 2 * x + a) * 3; lo = Math.min(lo, luma(d, i)); for (let c = 0; c < 3; c++) sum[c] += d[i + c] / 4 }
    ink[y * hw + x] = lo < 150 ? 1 : 0; pale[y * hw + x] = l1(sum, 0, [254, 239, 198]) < 40 ? 1 : 0
  }
  const legend = [w, h, 0, 0]
  for (const [lines, len, at] of [[h, w, (i, j) => j * w + i], [w, h, (i, j) => i * w + j]]) for (let j = 0; j < lines; j++) {
    let s = 0
    for (let i = 0; i <= len; i++) {
      if (i < len && luma(d, 3 * at(i, j)) < 90) continue
      if (i - s >= 350) for (const k of [s, i - 1]) { const p = at(k, j), x = p % w, y = (p - x) / w; legend[0] = Math.min(legend[0], x); legend[1] = Math.min(legend[1], y); legend[2] = Math.max(legend[2], x); legend[3] = Math.max(legend[3], y) }
      s = i + 1
    }
  }
  const side = (x, y, dx, dy) => { for (let k = 1; k <= 6; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= hw || Y >= hh) return 0; if (ink[Y * hw + X]) return k } return 0 }
  const lines = (x, y, dx, dy) => { let n = 0, p = ink[y * hw + x]; for (let k = -16; k <= 16; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= hw || Y >= hh) continue; const q = ink[Y * hw + X]; if (q !== p) n++; p = q } return n }
  const road = new Uint8Array(hw * hh)
  for (let y = 1; y < hh - 1; y++) for (let x = 1; x < hw - 1; x++) {
    if (!pale[y * hw + x] || ink[y * hw + x]) continue
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const a = side(x, y, dx, dy), b = a && side(x, y, -dx, -dy)
      if (a && b && a + b <= 6 && lines(x, y, dx, dy) <= 6) { road[y * hw + x] = 1; break }
    }
  }
  let wide = Uint8Array.from(road)
  for (let k = 0; k < 3; k++) { const t = Uint8Array.from(wide); for (let i = 0; i < hw * hh; i++) if (!wide[i] && neighbours(i, hw, hh).some(q => q >= 0 && wide[q])) t[i] = 1; wide = t }
  const {lab, comps} = label(wide, hw, hh), keep = new Set(comps.filter(c => { const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1; return Math.max(bw, bh) >= 100 && (c.n / (bw * bh) < 0.3 || Math.min(bw, bh) < 40) }).map(c => c.id))
  const pts = []
  for (let i = 0; i < hw * hh; i++) if (road[i] && keep.has(lab[i])) {
    const x = (i % hw) * 2 + 1, y = Math.floor(i / hw) * 2 + 1
    if (x < 40 || y < 40 || x > w - 40 || y > h - 40 || (x >= legend[0] && x <= legend[2] && y >= legend[1] && y <= legend[3])) continue
    pts.push([x, y])
  }
  return pts
}
function edges(m, w, h, skip) {   // mid-points of the pixel edges between the classes, in pixel units; skip = a class no edge is read against
  const pts = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (x < w - 1 && m[i] !== m[i + 1] && m[i] !== skip && m[i + 1] !== skip) pts.push([x + 1, y + 0.5])
    if (y < h - 1 && m[i] !== m[i + w] && m[i] !== skip && m[i + w] !== skip) pts.push([x + 0.5, y + 1])
  }
  return pts
}
function rleOf(m) {   // run lengths in base 36, the first run unset
  const runs = []
  let v = 0, n = 0
  for (const x of m) { if (x === v) n++; else { runs.push(n.toString(36)); v = x; n = 1 } }
  runs.push(n.toString(36))
  return runs.join(',')
}
function unrle(s, len) {
  const m = new Uint8Array(len)
  let i = 0, v = 0
  for (const t of s.split(',')) { const n = parseInt(t, 36); if (v) m.fill(1, i, i + n); i += n; v ^= 1 }
  if (i !== len) fail('a run-length mask of ' + i + ' pixels, not ' + len)
  return m
}
// atlas points of a window's mask: its class edges, or its set pixels
const winEdges = (W, m) => edges(m, W.w, W.h).map(p => [(W.x0 + p[0]) / 2, (W.y0 + p[1]) / 2])
const winPixels = (W, m) => { const out = []; for (let i = 0; i < m.length; i++) if (m[i]) out.push([(W.x0 + i % W.w + 0.5) / 2, (W.y0 + Math.floor(i / W.w) + 0.5) / 2]); return out }
const winAt = (W, m, x, y) => { const i = Math.floor(x * 2) - W.x0, j = Math.floor(y * 2) - W.y0; return i >= 0 && j >= 0 && i < W.w && j < W.h ? m[j * W.w + i] : 0 }

function stats(d) {
  const v = d.filter(fin).sort((a, b) => a - b), n = v.length
  return n ? {n, rms: r4(Math.sqrt(v.reduce((s, x) => s + x * x, 0) / n)), p95: r4(v[Math.floor(n * 0.95)]), max: r4(v[n - 1])} : {n: 0, rms: null, p95: null, max: null}
}
const inBox = (p, b, pad) => p[0] > b[0] + pad && p[0] < b[2] - pad && p[1] > b[1] + pad && p[1] < b[3] - pad
function chamfer(art, print, box) {   // print -> art reads only the print inside the placed box
  const P = grid(print, 4), A = grid(art, 4)
  return {art_to_print: stats(art.map(p => P.nearest(p))), print_to_art: stats(print.filter(p => inBox(p, box, 1)).map(p => A.nearest(p)))}
}
const placeUV = (uv, b) => uv.map(([u, v]) => [b[0] + u * (b[2] - b[0]), b[1] + v * (b[3] - b[1])])
const boxAt = (x, y, r, w, h) => { const hw = r * w / Math.max(w, h), hh = r * h / Math.max(w, h); return [x - hw, y - hh, x + hw, y + hh] }   // cityBox's aspect fit
function inPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside
  }
  return inside
}
const artAt = (art, u, v) => art.mask[Math.min(art.h - 1, Math.floor(v * art.h)) * art.w + Math.min(art.w - 1, Math.floor(u * art.w))]
// seam areas of a chart placed in box, on the print window W, sampled 8 a px; clip = the applied polygon in box fractions
function seamAreas(W, water, art, box, clip) {
  const [x0, y0, x1, y1] = box, nx = Math.round((x1 - x0) * 8), ny = Math.round((y1 - y0) * 8), poly = clip && placeUV(clip, box)
  let n = 0, band1 = 0, band2 = 0, wet = 0
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx, v = (j + 0.5) / ny, x = x0 + u * (x1 - x0), y = y0 + v * (y1 - y0), a = artAt(art, u, v), p = winAt(W, water, x, y)
    n++; wet += a
    if (poly && !inPoly(x, y, poly)) continue
    if (!a && p) band1++
    if (a && !p) band2++
  }
  const cell = (x1 - x0) * (y1 - y0) / n
  return {area: r4(n * cell), art_water_share: r4(wet / n), land_over_sea: r4(band1 * cell), sea_over_land: r4(band2 * cell)}
}
function simplifyRing(pts, tol) {   // Douglas-Peucker on a closed ring, split at the point farthest from the first
  const far = pts.reduce((b, p, i) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > Math.hypot(pts[b][0] - pts[0][0], pts[b][1] - pts[0][1]) ? i : b, 0)
  const run = line => {
    const keep = new Set([0, line.length - 1]), st = [[0, line.length - 1]]
    while (st.length) {
      const [a, b] = st.pop()
      let worst = tol, at = -1
      for (let i = a + 1; i < b; i++) { const d = segDist(line[i], line[a], line[b]); if (d > worst) { worst = d; at = i } }
      if (at >= 0) { keep.add(at); st.push([a, at], [at, b]) }
    }
    return [...keep].sort((a, b) => a - b).map(i => line[i])
  }
  return run(pts.slice(0, far + 1)).slice(0, -1).concat(run(pts.slice(far).concat([pts[0]])).slice(0, -1))
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
function densify(pts, step, closed) {
  const out = []
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
  }
  if (!closed && pts.length) out.push(pts[pts.length - 1])
  return out
}
// the outer boundary of the largest 4-connected part of a mask, as cell corners; its holes (islets, lettering) are filled by construction
function outerRing(m, w, h) {
  const seen = new Uint8Array(w * h)
  let best = []
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || seen[i]) continue
    const part = [i]
    seen[i] = 1
    for (let k = 0; k < part.length; k++) for (const q of neighbours(part[k], w, h)) if (q >= 0 && m[q] && !seen[q]) { seen[q] = 1; part.push(q) }
    if (part.length > best.length) best = part
  }
  if (!best.length) return []
  const on = new Uint8Array(w * h)
  for (const p of best) on[p] = 1
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x]
  // walk the cell edges with the set cells on the right, from the top-left corner of the first set cell
  const sx = best[0] % w, sy = (best[0] - sx) / w, DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], AHEAD = [[[0, -1], [0, 0]], [[0, 0], [-1, 0]], [[-1, 0], [-1, -1]], [[-1, -1], [0, -1]]]
  const ring = []
  let x = sx, y = sy, d = 0
  do {
    ring.push([x, y])
    x += DIR[d][0]; y += DIR[d][1]
    const [[lx, ly], [rx, ry]] = AHEAD[d]
    if (!at(x + rx, y + ry)) d = (d + 1) % 4; else if (at(x + lx, y + ly)) d = (d + 3) % 4
  } while (x !== sx || y !== sy || d !== 0)
  return ring
}
// the clip of AN11: one ring of print land ∩ chart land for a chart placed in box, as box fractions, simplified to dp atlas px
function clipRing(W, water, art, box, dp) {
  const [x0, y0, x1, y1] = box, nx = Math.round((x1 - x0) * 8), ny = Math.round((y1 - y0) * 8), m = new Uint8Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) m[j * nx + i] = !artAt(art, (i + 0.5) / nx, (j + 0.5) / ny) && !winAt(W, water, x0 + (i + 0.5) / nx * (x1 - x0), y0 + (j + 0.5) / ny * (y1 - y0)) ? 1 : 0
  const raw = outerRing(m, nx, ny).map(([i, j]) => [x0 + i / nx * (x1 - x0), y0 + j / ny * (y1 - y0)])
  if (raw.length < 3) fail('no land ring for the clip')
  const ring = simplifyRing(raw, dp)
  return {raw, ring, uv: ring.map(([x, y]) => [r4((x - x0) / (x1 - x0)), r4((y - y0) / (y1 - y0))])}
}
const hausdorff = (a, b) => { const A = grid(a, 2), B = grid(b, 2), far = (l, g) => l.reduce((n, p) => Math.max(n, g.nearest(p)), 0); return r4(Math.max(far(a, B), far(b, A))) }
function fitCircle(pts) {   // least squares; rms = the points' radial misfit
  const mean = i => pts.reduce((s, p) => s + p[i], 0) / pts.length, gx = mean(0), gy = mean(1)
  let uu = 0, uv = 0, vv = 0, bu = 0, bv = 0
  for (const p of pts) { const u = p[0] - gx, v = p[1] - gy, q = u * u + v * v; uu += u * u; uv += u * v; vv += v * v; bu += u * q / 2; bv += v * q / 2 }
  const det = uu * vv - uv * uv, cu = (bu * vv - bv * uv) / det, cv = (bv * uu - bu * uv) / det, r = Math.sqrt(cu * cu + cv * cv + (uu + vv) / pts.length)
  return {x: gx + cu, y: gy + cv, r, rms: Math.sqrt(pts.reduce((s, p) => s + Math.pow(Math.hypot(p[0] - gx - cu, p[1] - gy - cv) - r, 2), 0) / pts.length)}
}
function ringFit(img, cx, cy) {   // the inner edge of the ring stroke along 72 rays, sub-pixel, then a circle
  const L = (x, y) => { const i = Math.floor(x - 0.5), j = Math.floor(y - 0.5), fx = x - 0.5 - i, fy = y - 0.5 - j, v = (a, b) => luma(img.d, 3 * (b * img.w + a)); return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy }
  const pts = []
  for (let k = 0; k < 72; k++) {
    const a = k * Math.PI / 36, ux = Math.cos(a), uy = Math.sin(a)
    let prev = L(cx, cy)
    for (let t = 0.25; t < 8; t += 0.25) {
      const v = L(cx + ux * t, cy + uy * t)
      if (prev >= 110 && v < 110) { const s = t - 0.25 + 0.25 * (prev - 110) / (prev - v); pts.push([cx + ux * s, cy + uy * s]); break }
      prev = v
    }
  }
  return pts.length >= 36 ? fitCircle(pts) : null
}
function deltaE76(a, b) {
  const lab = rgb => {
    const [r, g, bl] = rgb.map(v => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92 })
    const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * bl), z = f((0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883)
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
  }
  const p = lab(a), q = lab(b)
  return r4(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))
}
// width in image px of the 10-90 % rise of every strong luminance step along the rows
function edgeWidths(img, channels) {
  const out = []
  for (let y = 0; y < img.h; y++) {
    const L = []
    for (let x = 0; x < img.w; x++) L.push(luma(img.data, (y * img.w + x) * channels))
    for (let x = 1; x < img.w; x++) {
      const s = Math.sign(L[x] - L[x - 1])
      if (!s) continue
      let b = x
      while (b + 1 < img.w && Math.sign(L[b + 1] - L[b]) === s) b++
      const lo = L[x - 1], amp = L[b] - lo
      if (Math.abs(amp) >= 60) {
        const cross = f => { for (let k = x; k <= b; k++) if ((L[k] - lo) / amp >= f) return k - 1 + (f - (L[k - 1] - lo) / amp) / ((L[k] - L[k - 1]) / amp); return b }
        out.push(cross(0.9) - cross(0.1))
      }
      x = b
    }
  }
  return out.sort((a, b) => a - b)
}

// ---------------------------------------------------------------- the shipped ways and the printed roads
function normalOffsets(pts, dots) {   // gap-print:vop-01: samples every 1 atlas px of the raw vertices; the nearest dot across the road
  const g = grid(dots, 16), off = []
  let n = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L
    for (let t = 0; t < L; t++) {
      const p = [ax + ux * t, ay + uy * t]
      let best = null
      n++
      for (const q of g.within(p, 101)) {
        const dx = q[0] - p[0], dy = q[1] - p[1], along = Math.abs(dx * ux + dy * uy), across = Math.abs(dy * ux - dx * uy)
        if (along <= 4 && across <= 100 && (best === null || across < best)) best = across
      }
      if (best !== null) off.push(best)
    }
  }
  off.sort((a, b) => a - b)
  const q = f => off.length ? r2(off[Math.floor((off.length - 1) * f + 0.5)]) : null
  return {median: q(0.5), p90: q(0.9), max: q(1), n: off.length, samples: n, no_dot_share: n ? r4(1 - off.length / n) : null}
}
function roadMeasures(ways, dots, anchors, footR) {   // a window for every anchor: the set compared never depends on the art scored
  const samples = ways.flatMap(w => densify(w.pts, 1, false)), D = grid(dots, 8), W = grid(samples, 8), windows = {}
  for (const k of Object.keys(anchors).sort()) {
    const a = anchors[k], r = 2.5 * footR[a.kind], inside = p => Math.hypot(p[0] - a.atlasX, p[1] - a.atlasY) <= r
    windows[k] = {r, art_to_print: stats(samples.filter(inside).map(p => D.nearest(p))), print_to_art: stats(dots.filter(inside).map(p => W.nearest(p)))}
  }
  const covered = dots.filter(p => W.within(p, 4).length).length
  return {windows, network: {art_to_print: stats(samples.map(p => D.nearest(p))), print_to_art: stats(dots.map(p => W.nearest(p))), road_dots: dots.length, dots_within_4px_of_a_way: covered, coverage: dots.length ? r4(covered / dots.length) : null}}
}
function missingMeasures(doc, keys) {   // keys = the windows the record must hold
  const need = [doc.named_ways_sha, at(doc, 'sun_road.offset_px.median'), at(doc, 'sun_road.remeasure.verdict'), at(doc, 'network.coverage')]
  let n = need.filter(v => v === null || v === undefined).length
  const windows = keys.map(k => (doc.windows || {})[k] || {})
  if (!windows.length) n++
  for (const w of windows.concat(doc.network ? [doc.network] : [])) for (const dir of ['art_to_print', 'print_to_art']) if (!w[dir] || (w[dir].n !== 0 && !(fin(w[dir].rms) && fin(w[dir].p95)))) n++
  return n
}
function staticSites(root) {   // every anchor of the tree (rows and literals) and FOOT_R
  const html = read(path.join(root, 'maps-site/index.html')), data = readJson(path.join(root, 'maps-site/data/city-anchors.json')), anchors = {}
  for (const [k, a] of Object.entries(data)) if (k[0] !== '_') anchors[k] = {atlasX: a.atlasX, atlasY: a.atlasY, kind: a.kind}
  for (const m of html.matchAll(/CITY_ANCHORS\['([^']+)'\]\s*=\s*\{([^}]*)\}/g)) anchors[m[1]] = {atlasX: +/atlasX:\s*([\d.]+)/.exec(m[2])[1], atlasY: +/atlasY:\s*([\d.]+)/.exec(m[2])[1], kind: /kind:\s*'([^']+)'/.exec(m[2])[1]}
  const f = /var FOOT_R=\{([^}]*)\}/.exec(html)
  if (!f) fail('maps-site/index.html lost the literal var FOOT_R')
  return {anchors, footR: Object.fromEntries(f[1].split(',').map(s => s.split(':').map(t => t.trim())).map(([k, v]) => [k, +v]))}
}
const riverTowns = root => readJson(path.join(root, RIVER_REPORT)).per_city.filter(c => c.verdict === 'printed-river' && c.plan === 'generated' && c.approach_2_5x && c.approach_2_5x.crossed).map(c => c.name).sort()

// ---------------------------------------------------------------- decoding (Node has no JPEG reader: the browser's, without colour conversion)
async function decode(ctx, urls, rgba) {
  const env = ctx.env
  if (!env.decoder) {
    const c = await env.browser.newContext(), page = await c.newPage()
    await page.route('**/__decode', r => r.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html>'}))
    await page.goto(env.server.origin + '/__decode')
    env.decoder = page
  }
  const out = []
  for (let i = 0; i < urls.length; i += 35) {
    const got = await env.decoder.evaluate(async ([urls, rgba]) => {
      const out = []
      for (const u of urls) {
        const res = await fetch(u)
        if (!res.ok) throw new Error('cannot read ' + u)
        const bm = await createImageBitmap(await res.blob(), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'})
        const cv = new OffscreenCanvas(bm.width, bm.height), g = cv.getContext('2d', {willReadFrequently: true})
        g.drawImage(bm, 0, 0)
        let d = g.getImageData(0, 0, bm.width, bm.height).data
        if (!rgba) { const t = new Uint8Array(bm.width * bm.height * 3); for (let k = 0, j = 0; k < d.length; k += 4) { t[j++] = d[k]; t[j++] = d[k + 1]; t[j++] = d[k + 2] } d = t }
        let s = ''
        for (let k = 0; k < d.length; k += 32768) s += String.fromCharCode.apply(null, d.subarray(k, k + 32768))
        out.push({w: bm.width, h: bm.height, b: btoa(s)})
      }
      return out
    }, [urls.slice(i, i + 35), !!rgba])
    out.push(...got.map(g => ({w: g.w, h: g.h, d: Buffer.from(g.b, 'base64')})))
  }
  return out
}
function z5Tiles(root, dir = 'tiles') {
  const base = path.join(root, 'maps-site', dir, '5'), tiles = []
  for (const x of fs.readdirSync(base).sort((a, b) => a - b)) for (const f of fs.readdirSync(path.join(base, x)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))) tiles.push({x: +x, y: parseInt(f, 10), url: '/maps-site/' + dir + '/5/' + x + '/' + f, file: path.join(base, x, f)})
  const shas = Object.fromEntries(tiles.map(t => [t.x + '/' + t.y, sha(fs.readFileSync(t.file))]))
  return {tiles, shas, sha: sha(canon(shas))}
}
async function mosaic(ctx, tiles) {
  const d = new Uint8Array(Z5.w * Z5.h * 3)
  for (let i = 0; i < d.length; i += 3) d.set(LAND_RGB, i)
  const imgs = await decode(ctx, tiles.map(t => t.url))
  imgs.forEach((im, i) => {
    const X = tiles[i].x * 256, Y = tiles[i].y * 256
    for (let y = 0; y < im.h && Y + y < Z5.h; y++) d.set(im.d.subarray(y * im.w * 3, (y * im.w + Math.min(im.w, Z5.w - X)) * 3), ((Y + y) * Z5.w + X) * 3)
  })
  return {w: Z5.w, h: Z5.h, d}
}

// ---------------------------------------------------------------- the print model (committed; rebuilt only when tile bytes change)
// mask on a padded rectangle, then cropped: the water test keeps what reaches the frame, so the frame must lie well outside
function printWindow(mos, x, y, half, outer) {
  const x0 = Math.floor((x - half) * 2), y0 = Math.floor((y - half) * 2), n = Math.round(half * 4)
  const pad = Math.max(160, Math.ceil((440 - n) / 2))   // ruled() needs its 300 px chord
  const o = outer || [x0 - pad, y0 - pad, n + 2 * pad, n + 2 * pad], img = cropImg(mos, o[0], o[1], o[2], o[3]), water = printMask(img), river = riverMask(img, water, o[0], o[1])
  const cut = m => { const t = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t[j * n + i] = m[(y0 - o[1] + j) * o[2] + x0 - o[0] + i]; return t }
  const sea = [0, 0, 0]
  let wet = 0
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (y0 - o[1] + j) * o[2] + x0 - o[0] + i; if (water[k] && luma(img.d, 3 * k) >= 110) { wet++; for (let c = 0; c < 3; c++) sea[c] += img.d[3 * k + c] } }
  return {x0, y0, w: n, h: n, sea_rgb: wet ? sea.map(v => Math.round(v / wet)) : null, water: rleOf(cut(water)), river: rleOf(cut(river))}
}
const EPESHU_OUTER = [2120, 2480, 1600, 1600]   // the window of three-coasts-epeshu.json: atlas [1060,1860) x [1240,2040)
async function buildModel(ctx, z5) {
  const S = staticSites(ctx.root), mos = await mosaic(ctx, z5.tiles)
  const windows = {}, rivers = {}
  for (const k of [...Object.keys(CHARTS), ...P4_PLANS]) {
    const a = S.anchors[k]
    if (!a) fail('no anchor for ' + k)
    windows[k] = printWindow(mos, a.atlasX, a.atlasY, 100, k === 'Epēshu' ? EPESHU_OUTER : null)
  }
  for (const k of riverTowns(ctx.root)) {
    const a = S.anchors[k]
    if (!a) continue
    const w = printWindow(mos, a.atlasX, a.atlasY, Math.ceil(2.5 * S.footR[a.kind]) + 4)
    rivers[k] = {x0: w.x0, y0: w.y0, w: w.w, h: w.h, river: w.river}
  }
  return {
    _meta: {tool: 'tools/anchor-measure.js', model_version: MODEL_VERSION, frame: 'atlas px = z5 px / 2, pixel index + 0.5, y down', tiles_sha: z5.sha, tile_shas: z5.shas,
      rings: '[x, y, ring|double, strong]: anchors-off-print.json method; strong = ink share of the surrounding annulus >= ' + STRONG_INK,
      road_dots: 'vector-overlays-vs-print.json method', windows: 'run-length masks in base 36, first run unset; water = buildCityMask port; river = long ink strokes off that coast, ruled lines and the lettering that touches a river left out'},
    rings: rings(mos).map(r => [r2(r.x), r2(r.y), r.kind, r.ink >= STRONG_INK ? 1 : 0]),
    road_dots: roadDots(mos).map(pt2), windows, rivers
  }
}
const modelText = m => JSON.stringify(m, null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (s, inner) => '[' + inner.replace(/\s*\n\s*/g, ' ') + ']') + '\n'
function hydrate(m) {
  for (const W of Object.values(m.windows)) { W.waterMask = unrle(W.water, W.w * W.h); W.riverMask = unrle(W.river, W.w * W.h) }
  for (const W of Object.values(m.rivers)) W.riverMask = unrle(W.river, W.w * W.h)
  return m
}
async function printModel(ctx) {
  if (!ctx.env.model) ctx.env.model = (async () => {
    const z5 = z5Tiles(ctx.root), file = path.join(ctx.root, MODEL_FILE)
    if (!ctx.rebuild && fs.existsSync(file)) {
      const m = readJson(file)
      if (m._meta && m._meta.model_version === MODEL_VERSION && m._meta.tiles_sha === z5.sha) return hydrate(m)
    }
    return hydrate(await buildModel(ctx, z5))
  })()
  return ctx.env.model
}
function shore(W) {   // a sheet with no sea (under 1 % water) has only its printed rivers for a shore
  const wet = W.waterMask.reduce((s, v) => s + v, 0) / W.waterMask.length
  return wet >= 0.01 ? {ref: 'sea', pts: winEdges(W, W.waterMask)} : {ref: 'rivers', pts: winPixels(W, W.riverMask)}
}
async function artModel(ctx, name) {
  const key = 'art ' + name
  if (!ctx.env[key]) ctx.env[key] = (async () => {
    const [img] = await decode(ctx, ['/' + CHARTS[name].file]), mask = artWater(img, CHARTS[name].keep)
    const uv = p => [p[0] / img.w, p[1] / img.h]
    return {w: img.w, h: img.h, mask, coast: edges(mask, img.w, img.h).filter(p => p[0] >= 40 && p[0] <= img.w - 40 && p[1] >= 40 && p[1] <= img.h - 40).map(uv), roads: artRoads(img).map(uv)}
  })()
  return ctx.env[key]
}

// ---------------------------------------------------------------- reading the app: where it puts a chart, what it drew
function pageSite(k) {
  const A = window.ATLAS, H = window.__am, a = H.placedAnchor ? H.placedAnchor(k) : A.cityAnchors[k], reg = A.cityReg[k]
  if (!a || !reg || !H.cityBox) return null
  const b = H.cityBox(a, reg.w, reg.h)
  return {x: a.atlasX, y: a.atlasY, raw: [A.cityAnchors[k].atlasX, A.cityAnchors[k].atlasY], kind: a.kind, box: [b.x0, b.y0, b.x1, b.y1], maxZ: H.cityMaxZ(a, reg.w, reg.h), footR: H.footR(a.kind), w: reg.w, h: reg.h,
    url: reg.prov === 'invented' ? reg.url : null, stubs: reg.stubs || []}
}
async function pageGen(k) {
  const H = window.__am
  if (!H.ensureCityGen) return false
  H.ensureCityGen(k)
  for (let i = 0; i < 600 && !H.maskApplied(k); i++) await new Promise(r => setTimeout(r, 50))
  return !!H.maskApplied(k)
}
async function withAtlas(ctx, profile, fn, opt) {
  const P = await openAtlas(ctx, profile, true, false, {hooks: ['ensureCityGen', 'cityApproaches'], ...opt})
  try {
    const r = await fn(P)
    for (let i = P.rec.console.length - 1; i >= 0; i--) {
      const m = /\/(maps-site\/tiles(-\w+)?\/\d+\/-?\d+\/-?\d+\.jpg)/.exec(P.rec.consoleUrl[i] || '')
      if (m && /Failed to load resource/.test(P.rec.console[i]) && !fs.existsSync(path.join(ctx.root, m[1]))) { P.rec.console.splice(i, 1); P.rec.consoleUrl.splice(i, 1) }
    }
    const e = errorCount(P)
    if (e.unexplained) fail('the app raised errors during a probe (' + profile + '): ' + e.messages.join(' | '))
    return r
  } finally { await P.close() }
}
async function siteOf(P, k) {
  const s = await P.page.evaluate(pageSite, k)
  if (!s) fail('the atlas has no placed chart for ' + k)
  return s
}
async function genSite(P, k) {
  if (!await P.page.evaluate(pageGen, k)) fail('no plan was generated for ' + k)
  return siteOf(P, k)
}
async function planImage(ctx, site) {   // classes of the plan's pixels: 1 water, 0 ground, 2 not painted
  const [img] = await decode(ctx, [site.url], true), m = new Uint8Array(img.w * img.h)
  for (let i = 0; i < m.length; i++) m[i] = img.d[4 * i + 3] < 200 ? 2 : l1(img.d, 4 * i, PLAN_SEA) < 40 ? 1 : 0
  return {w: img.w, h: img.h, mask: m}
}
const anchorSites = ctx => ctx.env.sites || (ctx.env.sites = staticSites(ctx.root))
const ringNear = (model, x, y, r) => {
  const near = model.rings.filter(q => Math.hypot(q[0] - x, q[1] - y) <= r).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))
  return near.find(q => q[2] === 'double') || near[0] || null
}
const atZooms = (maxZ, v) => {
  const out = {}
  for (const [n, z] of P4_ZOOMS.map(z => ['z' + String(z).replace('.', '_'), z]).concat([['zmax', maxZ]])) out[n] = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === null ? null : r2(x * Math.pow(2, z - NZ))]))
  return out
}
const flatChamfer = c => ({art_to_print_rms: c.art_to_print.rms, art_to_print_p95: c.art_to_print.p95, art_to_print_max: c.art_to_print.max, print_to_art_rms: c.print_to_art.rms, print_to_art_p95: c.print_to_art.p95, print_to_art_max: c.print_to_art.max, art_points: c.art_to_print.n, print_points: c.print_to_art.n})
function siteChamfer(model, name, coastUV, roadPts, box, maxZ) {
  const s = shore(model.windows[name]), coast = chamfer(placeUV(coastUV, box), s.pts, box), roads = chamfer(roadPts, model.road_dots, box)
  return {box: box.map(r4), print_shore: s.ref, ...flatChamfer(coast), roads: flatChamfer(roads),
    screen_px: atZooms(maxZ, {coast_art_to_print_rms: coast.art_to_print.rms, coast_print_to_art_rms: coast.print_to_art.rms, road_art_to_print_rms: roads.art_to_print.rms, road_print_to_art_rms: roads.print_to_art.rms})}
}
const moveBox = (b, x, y) => { const hw = (b[2] - b[0]) / 2, hh = (b[3] - b[1]) / 2; return [x - hw, y - hh, x + hw, y + hh] }
async function chartChamfers(ctx, P, model) {
  const out = {}
  for (const name of Object.keys(CHARTS)) {
    const site = await siteOf(P, name), art = await artModel(ctx, name)
    const run = (box, maxZ) => siteChamfer(model, name, art.coast, placeUV(art.roads, box), box, maxZ)
    const ring = ringNear(model, site.x, site.y, 3 * site.footR)
    out[name] = {site, ring, literal: run(site.box, site.maxZ), atRing: ring ? run(moveBox(site.box, ring[0], ring[1]), site.maxZ) : null,
      ringdot_to_plan_centre: ring ? r4(Math.hypot(ring[0] - (site.box[0] + site.box[2]) / 2, ring[1] - (site.box[1] + site.box[3]) / 2)) : null}
  }
  return out
}

// ---------------------------------------------------------------- the drawn DM city (Anchors 7, 8), for P4 and P13
// cityDraw's own canvas in pCity, sampled every step atlas px of box: '0' land, '1' water (the chart's flat sea by artWater's test,
// or the plan's), '2' not painted there
function pageDrawn([nz, box, step, nx, ny, planSea]) {
  const map = window.ATLAS.map, mc = map.getContainer().getBoundingClientRect(), out = new Array(nx * ny).fill('2')
  const layers = [...document.querySelectorAll('.leaflet-pCity-pane canvas')].filter(c => c.width && c.height)
    .map(c => ({r: c.getBoundingClientRect(), w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data}))
  const at = (x, y) => map.project(map.unproject([x, y], nz), map.getZoom()).subtract(map.getPixelOrigin()).add(map._getMapPanePos()).add([mc.left, mc.top])
  const o = at(box[0], box[1]), k = at(box[0] + 1, box[1] + 1).subtract(o)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = o.x + (i + 0.5) * step * k.x, y = o.y + (j + 0.5) * step * k.y
    if (x < mc.left || y < mc.top || x >= mc.right || y >= mc.bottom) continue
    for (const c of layers) {
      const u = Math.floor((x - c.r.left) * c.w / c.r.width), v = Math.floor((y - c.r.top) * c.h / c.r.height), p = (v * c.w + u) * 4
      if (u < 0 || v < 0 || u >= c.w || v >= c.h || c.d[p + 3] < 200) continue
      const far = rgb => Math.abs(c.d[p] - rgb[0]) + Math.abs(c.d[p + 1] - rgb[1]) + Math.abs(c.d[p + 2] - rgb[2]), sea = far([119, 153, 136])
      out[j * nx + i] = (sea < 36 && sea < far([102, 119, 85])) || far(planSea) < 40 ? '1' : '0'
    }
  }
  return out.join('')
}
// the drawn coast against the printed one, and the drawn paint on the wrong side of it (atlas px2); null where nothing is drawn.
// Water is read as artWater reads the chart: the largest body, its holes filled, so a sea-coloured speck is no coast
function drawnMeasure(W, got, box, step, nx) {
  const at = ([x, y]) => [box[0] + x * step, box[1] + y * step], {lab, comps} = label(got.map(v => v === 1 ? 1 : 0), nx, got.length / nx)
  const sea = comps.reduce((a, c) => c.n > a.n ? c : a, {n: 0}).id, land = fromFrame(Uint8Array.from(lab, v => v && v === sea ? 0 : 1), nx, got.length / nx)
  const cls = got.map((v, i) => v === 2 ? 2 : land[i] ? 0 : 1)
  let drawn = 0, wrong = 0
  cls.forEach((v, i) => {
    if (v === 2) return
    drawn++
    if (winAt(W, W.waterMask, ...at([i % nx + 0.5, Math.floor(i / nx) + 0.5])) !== v) wrong++
  })
  const coast = edges(cls, nx, cls.length / nx, 2).map(at)
  return {coast_vs_print_rms: coast.length ? chamfer(coast, winEdges(W, W.waterMask), box).art_to_print.rms : null, seam_bands_visible: drawn ? r4(wrong * step * step) : null}
}
const probeDrawn = ctx => ctx.env.drawn || (ctx.env.drawn = withAtlas(ctx, 'desktop', async P => {   // Epēshu at z_native + 0.5, view by view
  const z = await P.page.evaluate(() => { const A = window.ATLAS, r = A.drawnStats && A.cityRecord && A.cityRecord('Epēshu'); return r && r.z_native ? r.z_native + 0.5 : null })
  if (z === null) return {coast_vs_print_rms: null, seam_bands_visible: null}
  const model = await printModel(ctx), {box} = await siteOf(P, 'Epēshu'), step = 0.125, nx = Math.round((box[2] - box[0]) / step), ny = Math.round((box[3] - box[1]) / step), cls = new Uint8Array(nx * ny).fill(2)
  const size = await P.page.evaluate(() => { const s = window.ATLAS.map.getSize(); return [s.x, s.y] })
  const [xs, ys] = [0, 1].map(a => { const span = box[a + 2] - box[a], n = Math.ceil(span / (0.8 * size[a] * Math.pow(2, NZ - z))); return Array.from({length: n}, (_, i) => box[a] + (i + 0.5) * span / n) })
  for (const y of ys) for (const x of xs) {
    await view(P, x, y, z)
    const got = await P.page.evaluate(pageDrawn, [NZ, box, step, nx, ny, PLAN_SEA])
    for (let i = 0; i < cls.length; i++) if (got[i] !== '2') cls[i] = +got[i]
  }
  return drawnMeasure(model.windows['Epēshu'], cls, box, step, nx)
}))

// ---------------------------------------------------------------- probes: P4, roads, summarch-coast, crop (static or one page)
async function probeP4(ctx) {
  const model = await printModel(ctx), {coast_vs_print_rms} = await probeDrawn(ctx)
  return withAtlas(ctx, 'desktop', async P => {
    const charts = await chartChamfers(ctx, P, model), E = charts['Epēshu'], S = charts.Summarch, plans = {}
    for (const name of P4_PLANS) {
      const site = await genSite(P, name), plan = await planImage(ctx, site), coast = edges(plan.mask, plan.w, plan.h, 2).map(p => [p[0] / plan.w, p[1] / plan.h])
      const stubs = site.stubs.flatMap(s => densify([[s.x0, s.y0], [s.x1, s.y1]], 0.25, false))
      plans[name.toLowerCase()] = {...siteChamfer(model, name, coast, stubs, site.box, site.maxZ), ringdot_to_plan_centre: (q => q ? r4(Math.hypot(q[0] - site.x, q[1] - site.y)) : null)(ringNear(model, site.x, site.y, 3 * site.footR))}
    }
    return {out: {reg: {epeshu: {...E.literal, ringdot_to_plan_centre: E.ringdot_to_plan_centre}},
      summarch: {ringdot_to_plan_centre: S.ringdot_to_plan_centre, ring_dot: S.ring && S.ring.slice(0, 2), anchor: [S.site.x, S.site.y], literal: S.literal, ring: S.atRing}, ...plans, drawn: {coast_vs_print_rms}}}
  })
}
async function probeSummarchCoast(ctx) {
  const model = await printModel(ctx)
  return withAtlas(ctx, 'desktop', async P => {
    const site = await siteOf(P, 'Summarch'), art = await artModel(ctx, 'Summarch'), c = chamfer(placeUV(art.coast, site.box), shore(model.windows.Summarch).pts, site.box)
    return {out: {summarch: {coast_rms_art_to_print: c.art_to_print.rms, coast_rms_print_to_art: c.print_to_art.rms}}}
  })
}
async function roadsDoc(ctx) {
  const model = await printModel(ctx), file = path.join(ctx.root, 'maps-site/data/named-ways.json'), ways = JSON.parse(read(file)), S = anchorSites(ctx)
  const sun = ways.find(w => w.name === SUN_ROAD.way)
  const offset = sun ? normalOffsets(sun.pts, model.road_dots) : null, measured = offset ? offset.median : null
  const m = roadMeasures(ways, model.road_dots, S.anchors, S.footR)
  const doc = {tool: 'tools/anchor-measure.js', frame: 'atlas px', named_ways_sha: sha(fs.readFileSync(file)), tiles_sha: model._meta.tiles_sha,
    note: 'art = the shipped named-ways polylines (every 1 px), print = the printed road dots. Sun Road offset: across the raw vertices, dots within 4 px along and 100 px across. Windows: every anchor, 2.5 x FOOT_R of its kind; each side\'s points inside it against the nearest of the other side anywhere (n 0: that side has none there).',
    sun_road: {way: SUN_ROAD.way, offset_px: offset, remeasure: {finding: SUN_ROAD.finding, dossier_value: SUN_ROAD.dossier, measured, unit: 'atlas_px', probe: 'roads', ...judge(SUN_ROAD.dossier, measured, 'atlas_px'), keys: ['sun_road.offset_px_median'], note: 'median offset of the shipped Road that Walks with the Sun from the printed road'}},
    other_ways: Object.fromEntries(ways.filter(w => w !== sun).map(w => [w.name, normalOffsets(w.pts, model.road_dots)])), network: m.network, windows: m.windows}
  return doc
}
async function probeRoads(ctx) {
  const doc = await roadsDoc(ctx)
  return {out: {roads: {missing_measures: missingMeasures(doc, Object.keys(anchorSites(ctx).anchors)), named_ways_sha: doc.named_ways_sha, network: doc.network, windows: doc.windows},
    sun_road: {offset_px_median: doc.sun_road.offset_px && doc.sun_road.offset_px.median, offset_px: doc.sun_road.offset_px}}}
}
async function probeCrop(ctx) {
  const model = await printModel(ctx), S = anchorSites(ctx), trio = {}
  for (const k of TRIO) {
    const a = S.anchors[k], ring = a && ringNear(model, a.atlasX, a.atlasY, 12)
    if (!ring) { trio[k] = {ring: null, residual: null, anchor_to_ring: null}; continue }
    const X = Math.floor(ring[0] * 2) - 16, Y = Math.floor(ring[1] * 2) - 16
    const tiles = [...new Set([[0, 0], [31, 0], [0, 31], [31, 31]].map(([i, j]) => Math.floor((X + i) / 256) + '/' + Math.floor((Y + j) / 256)))].map(s => s.split('/').map(Number))
    const imgs = await decode(ctx, tiles.map(([x, y]) => '/maps-site/tiles/5/' + x + '/' + y + '.jpg')), d = new Uint8Array(32 * 32 * 3)
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
      const n = tiles.findIndex(([x, y]) => x === Math.floor((X + i) / 256) && y === Math.floor((Y + j) / 256)), s = (((Y + j) % 256) * 256 + (X + i) % 256) * 3
      d.set(imgs[n].d.subarray(s, s + 3), (j * 32 + i) * 3)
    }
    const fit = ringFit({w: 32, h: 32, d}, ring[0] * 2 - X, ring[1] * 2 - Y), c = fit && [(X + fit.x) / 2, (Y + fit.y) / 2]
    trio[k] = fit ? {ring: pt2(c), kind: ring[2], radius: r2(fit.r / 2), residual: r4(fit.rms / 2), anchor_to_ring: r4(Math.hypot(a.atlasX - c[0], a.atlasY - c[1]))} : {ring: null, residual: null, anchor_to_ring: null}
  }
  const worst = [trio.Sokundo, trio.Kanae].map(t => t.residual)
  return {out: {trio: {crop_fit_residual: worst.every(fin) ? Math.max(...worst) : null, ...trio}}}
}

// ---------------------------------------------------------------- P13: the seam bands, and the G0-12 reproduction
const clipOf = s => { const m = /^polygon\((?:(?:nonzero|evenodd),\s*)?(.*)\)$/.exec(s || ''); return m ? m[1].split(',').map(p => p.trim().split(/\s+/).map(v => parseFloat(v) / 100)) : null }
function pageChart([nz, name]) {   // the chart overlay on screen: its bounds in atlas px, its img rect and clip, and the exact projection of those bounds
  const L = window.L, map = window.ATLAS.map, mc = map.getContainer().getBoundingClientRect()
  let out = null
  map.eachLayer(l => {
    if (!(l instanceof L.ImageOverlay) || l.options.pane !== 'pCity' || !l._image || !String(l._url).includes(name)) return
    const b = l.getBounds(), p = map.project(b.getNorthWest(), nz), q = map.project(b.getSouthEast(), nz), r = l._image.getBoundingClientRect(), s = map.latLngToContainerPoint(b.getNorthWest()), t = map.latLngToContainerPoint(b.getSouthEast())
    out = {box: [p.x, p.y, q.x, q.y], rect: [r.left - mc.left, r.top - mc.top, r.right - mc.left, r.bottom - mc.top], want: [s.x, s.y, t.x, t.y], clip: getComputedStyle(l._image).clipPath, natural: l._image.naturalWidth}
  })
  return out
}
const artStem = name => CHARTS[name].file.replace(/^.*\/|\.jpg$/g, '')
async function liveChart(ctx) {   // Epēshu as the app shows it, and whether it already wears a clip (Anchor 4)
  return ctx.env.live || (ctx.env.live = withAtlas(ctx, 'desktop', async P => {
    const site = await siteOf(P, 'Epēshu')
    await view(P, site.x, site.y, 8)
    const c = await P.page.evaluate(pageChart, [NZ, artStem('Epēshu')])
    if (!c) fail('no Epēshu overlay at z8')
    return {site, box: c.box, clip: clipOf(c.clip)}
  }))
}
async function probeP13(ctx) {
  const model = await printModel(ctx), art = await artModel(ctx, 'Epēshu'), W = model.windows['Epēshu'], live = await liveChart(ctx)
  const [rx, ry] = live.site.raw, g = seamAreas(W, W.waterMask, art, boxAt(rx + G0_12.dx, ry, G0_12.s * live.site.footR, live.site.w, live.site.h))
  const applied = seamAreas(W, W.waterMask, art, live.box, live.clip), bare = seamAreas(W, W.waterMask, art, live.box), {seam_bands_visible} = await probeDrawn(ctx)
  const rel = (v, ref) => Math.abs(v - ref) / ref * 100
  return {out: {seam: {band1_visible: applied.land_over_sea, band2_visible: applied.sea_over_land, band1_box: bare.land_over_sea, band2_box: bare.sea_over_land, clip_applied: !!live.clip, box: live.box.map(r4)},
    drawn: {seam_bands_visible}, 'G0-12_reproduction_rel_delta': r4(Math.max(rel(g.land_over_sea, G0_12.land_over_sea), rel(g.sea_over_land, G0_12.sea_over_land))),
    g0_12: {s: G0_12.s, dx: G0_12.dx, box_area: g.area, chart_water_share: g.art_water_share, land_over_sea: g.land_over_sea, sea_over_land: g.sea_over_land}}}
}

// ---------------------------------------------------------------- seam rendering on throwaway copies (P14, P16, P19)
// the prototype: the candidate placement (G0-12's), a percent polygon on the img and an svg of print sea in pCityWash, added by
// a snippet in a COPY of the atlas under a temporary directory; the tree itself is never written
function protoSnippet(c) {
  return `(function(c){var cur=null,fill=null;function at(x,y){return map.unproject([x,y],${NZ});}function box(b){return L.latLngBounds(at(b[0],b[1]),at(b[2],b[3]));}
function ride(){if(fill&&cur)fill.setOpacity(cur.options.opacity);}
map.on('layeradd',function(e){var l=e.layer;if(!l.options||l.options.pane!=='pCity'||String(l._url).indexOf(c.art)<0)return;cur=l;l.setBounds(box(c.box));var s=l.getElement().style;
if(c.mask){s.maskImage=s.webkitMaskImage='url("'+c.mask+'")';s.maskSize=s.webkitMaskSize='100% 100%';}else s.clipPath=c.clip;
if(c.fill){fill=fill||L.imageOverlay(c.fill,box(c.wash),{pane:'pCityWash',zIndex:2,interactive:false,opacity:0});fill.addTo(map);}ride();});
map.on('layerremove',function(e){if(e.layer===cur){cur=null;if(fill)map.removeLayer(fill);}});map.on('zoom zoomend moveend',ride);})(${JSON.stringify(c)});
`
}
function protoTree(root, snippet) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'am-seam-'))
  fs.mkdirSync(path.join(tmp, 'maps-site'))
  for (const f of fs.readdirSync(path.join(root, 'maps-site'))) if (f !== 'index.html') fs.symlinkSync(path.resolve(root, 'maps-site', f), path.join(tmp, 'maps-site', f))
  const src = read(path.join(root, 'maps-site/index.html')), i = src.indexOf(HOOK_AT)
  if (i < 0) fail('maps-site/index.html lost the literal ' + HOOK_AT)
  fs.writeFileSync(path.join(tmp, 'maps-site/index.html'), src.slice(0, i) + snippet + src.slice(i))
  return tmp
}
async function onTree(ctx, root, fn) {   // the same browser on another tree
  const server = await M.startServer(root, 0)
  if (server.port === 8544) { await server.close(); fail('the server took port 8544') }
  try { return await fn({...ctx, root, env: {...ctx.env, server}}) } finally { await server.close() }
}
const svgUrl = (vw, vh, body) => 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw + ' ' + vh + '" preserveAspectRatio="none" shape-rendering="crispEdges">' + body + '</svg>').toString('base64')
function seaFill(W, box) {   // print sea inside the wash box, one rect per run of each mask row, in the window's measured sea colour
  if (!W.sea_rgb) fail('the print window measures no sea: no colour to fill or score it with')
  const x0 = Math.floor(box[0] * 2), y0 = Math.floor(box[1] * 2), x1 = Math.ceil(box[2] * 2), y1 = Math.ceil(box[3] * 2)
  let d = ''
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    let k = i
    while (k < x1 && winAt(W, W.waterMask, (k + 0.5) / 2, (j + 0.5) / 2)) k++
    if (k > i) { d += 'M' + (i - x0) + ' ' + (j - y0) + 'h' + (k - i) + 'v1h-' + (k - i) + 'z'; i = k }
  }
  return {url: svgUrl(x1 - x0, y1 - y0, '<path fill="rgb(' + W.sea_rgb.join(',') + ')" d="' + d + '"/>'), box: [x0 / 2, y0 / 2, x1 / 2, y1 / 2]}
}
const polygonCss = uv => 'polygon(' + uv.map(([u, v]) => r4(u * 100) + '% ' + r4(v * 100) + '%').join(', ') + ')'
// the clip Anchor 4's record stores: `clip` (or `polygon`, `ring`, clip.ring, clip.polygon), a CSS polygon() string or [x %, y %]
// pairs of the chart's registered box
function recordClip(r) {
  let c = r && (r.clip || r.polygon || r.ring)
  if (isObj(c)) c = c.ring || c.polygon
  return typeof c === 'string' ? clipOf(c) : Array.isArray(c) ? c.map(([u, v]) => [u / 100, v / 100]) : null
}
async function seamPlan(ctx) {   // what P14, P16 and P19 look at: the record's clip in its registered box when the tree has one, else the prototype
  const model = await printModel(ctx), art = await artModel(ctx, 'Epēshu'), W = model.windows['Epēshu'], live = await liveChart(ctx)
  const [rx, ry] = live.site.raw, rec = registration(ctx.root)['Epēshu'], stored = recordClip(rec)
  if (!!stored !== !!live.clip) fail(stored ? 'city-registration.json stores a clip the Epēshu chart does not wear' : 'the Epēshu chart wears a clip city-registration.json does not store')
  const at = stored ? placedWant({atlasX: rx, atlasY: ry}, rec) : {atlasX: rx + G0_12.dx, atlasY: ry, s: G0_12.s}
  const box = boxAt(at.atlasX, at.atlasY, at.s * live.site.footR, live.site.w, live.site.h)
  const rings = Object.fromEntries(Object.entries(CLIP_DPS).map(([n, dp]) => [n, clipRing(W, W.waterMask, art, box, dp)]))
  const c = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], hw = (box[2] - box[0]) / 2 * WASH_F, hh = (box[3] - box[1]) / 2 * WASH_F
  const fill = seaFill(W, [c[0] - hw, c[1] - hh, c[0] + hw, c[1] + hh])
  return {shipped: !!stored, stored, live, model, art, W, box, centre: c, rings, fill}
}
function withSeam(ctx, plan, opt, fn) {   // opt: {dp, fill, mask}; a recorded clip is measured on the tree itself
  if (plan.shipped) return fn(ctx)
  const uv = plan.rings[opt.dp || CLIP_DP].uv
  const snippet = protoSnippet({art: artStem('Epēshu'), box: plan.box, clip: polygonCss(uv), mask: opt.mask ? svgUrl(1000, 1000, '<path d="M' + uv.map(([u, v]) => r2(u * 1000) + ' ' + r2(v * 1000)).join('L') + 'Z"/>') : null,
    fill: opt.fill ? plan.fill.url : null, wash: plan.fill.box})
  const tmp = protoTree(ctx.root, snippet)
  return onTree(ctx, tmp, fn).finally(() => fs.rmSync(tmp, {recursive: true, force: true}))
}
// installed as window.__clip: the outline an img's clip-path wears (box fractions; anything but a polygon reads as the whole box)
// and the worst gap between two outlines, each one's vertices to the other's edges
function pageClipTools() {
  const off = (p, ring) => ring.reduce((best, a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy))
  }, Infinity)
  window.__clip = {
    worn: el => {
      const css = /^polygon\((?:(?:nonzero|evenodd),\s*)?(.*)\)$/.exec(getComputedStyle(el).clipPath)
      return css ? css[1].split(',').map(p => p.trim().split(/\s+/).map(v => parseFloat(v) / 100)) : [[0, 0], [1, 0], [1, 1], [0, 1]]
    },
    gap: (a, b) => Math.max(...a.map(p => off(p, b)), ...b.map(p => off(p, a)))
  }
}
function pageClipDev([nz, name, box, uv]) {   // screen px between the record's polygon through the map and the clip the img wears this frame
  const L = window.L, map = window.ATLAS.map, mc = map.getContainer().getBoundingClientRect()
  // unrounded: latLngToContainerPoint rounds as the img's own position does, and would hide it
  const exact = ll => map.project(ll, map.getZoom()).subtract(map.getPixelOrigin()).add(map._getMapPanePos())
  let worst = null
  map.eachLayer(l => {
    if (!(l instanceof L.ImageOverlay) || l.options.pane !== 'pCity' || !l._image || !l._image.isConnected || !String(l._url).includes(name)) return
    const r = l._image.getBoundingClientRect(), worn = window.__clip.worn(l._image).map(([u, v]) => [r.left - mc.left + u * r.width, r.top - mc.top + v * r.height])
    const want = uv.map(([u, v]) => { const p = exact(map.unproject([box[0] + u * (box[2] - box[0]), box[1] + v * (box[3] - box[1])], nz)); return [p.x, p.y] })
    worst = Math.max(worst || 0, window.__clip.gap(worn, want))
  })
  return worst
}
async function watchFrames(C, fn, args) {   // runs a page reader after every stepped frame; __probe holds the worst and how many it read
  await C.ev(([src, args]) => {
    const c = window.__cam, read = new Function('return (' + src + ')')()
    window.__probe = {worst: 0, frames: 0}
    if (!c.plainSample) c.plainSample = c.sample
    c.sample = () => { c.plainSample(); const v = read(args); if (v !== null) { window.__probe.frames++; window.__probe.worst = Math.max(window.__probe.worst, v) } }
  }, [fn.toString(), args])
}
const probeRead = async C => { const p = await C.ev(() => window.__probe); return {worst: p.frames ? r2(p.worst) : null, frames: p.frames} }
// a button zoom, paused at fixed times of its CSS transition: screen px between the clip the img wears, where it is drawn, and the
// record's polygon carried by the img's own computed transform
function pageZoomAnim([uv, name]) {
  return new Promise((resolve, reject) => {
    const map = window.ATLAS.map, img = () => [...document.querySelectorAll('.leaflet-pCity-pane img')].find(i => i.src.includes(name))
    let tries = 0
    map.zoomIn(1)
    const look = () => {
      const anims = document.getAnimations().filter(a => a.effect && a.effect.target === img())
      if (!anims.length) return ++tries > 200 ? reject(new Error('no zoom transition on the chart')) : setTimeout(look, 0)
      let worst = 0
      const all = document.getAnimations()
      all.forEach(a => a.pause())
      for (const t of [0, 60, 125, 190]) {
        all.forEach(a => { a.currentTime = t })
        const el = img(), m = new DOMMatrix(getComputedStyle(el).transform), o = el.parentNode.getBoundingClientRect(), r = el.getBoundingClientRect()
        const worn = window.__clip.worn(el).map(([u, v]) => [r.left + u * r.width, r.top + v * r.height])
        worst = Math.max(worst, window.__clip.gap(worn, uv.map(([u, v]) => [o.left + m.e + u * el.offsetWidth * m.a, o.top + m.f + v * el.offsetHeight * m.d])))
      }
      all.forEach(a => a.play())
      const done = () => map._animatingZoom ? setTimeout(done, 30) : resolve(worst)   // a setView before this would be undone
      done()
    }
    look()
  })
}
// screen pixels of a shot whose atlas point satisfies test; pad = a margin in screen px every neighbour must satisfy too
function screenPixels(v, box, test, pad) {
  const [x0, y0, x1, y1] = screenRect(v, box[0], box[1], box[2], box[3], 0), out = []
  const at = (x, y) => test((x + 0.5 - v.origin[0]) / v.scale, (y + 0.5 - v.origin[1]) / v.scale)
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (at(x, y) && at(x - pad, y) && at(x + pad, y) && at(x, y - pad) && at(x, y + pad)) out.push([x, y])
  return out
}
const onShot = (px, shot) => px.filter(([x, y]) => x >= 0 && y >= 0 && x < shot.w && y < shot.h)
const atlasView = P => P.page.evaluate(nz => {   // viewState's origin unrounded
  const map = window.ATLAS.map, off = map.getContainer().getBoundingClientRect(), p = map.latLngToContainerPoint(map.unproject([0, 0], nz))
  return {origin: [p.x + off.left, p.y + off.top], scale: Math.pow(2, map.getZoom() - nz)}
}, NZ)
async function shotFile(ctx, P, name) {
  const buf = await shoot(P), file = path.join(ctx.shotsDir, name + '.png')
  writeFile(file, buf)
  return {img: M.pngDecode(buf), rec: {path: rel(file), sha: sha(buf)}}
}
const chartHidden = (P, hide) => P.page.evaluate(h => { const i = document.querySelector('.leaflet-pCity-pane img'); if (i) i.style.visibility = h ? 'hidden' : '' }, hide)
// pixels are sampled off the map alone: everything outside the panes (header, controls, chips) is hidden first
const bareMap = P => P.page.evaluate(() => { const s = document.createElement('style'); s.textContent = '*:not(html):not(body):not(.leaflet-map-pane):not(.leaflet-map-pane *):not(:has(.leaflet-map-pane)){visibility:hidden!important}'; document.head.appendChild(s) })
const mapRect = P => P.page.evaluate(() => { const r = window.ATLAS.map.getContainer().getBoundingClientRect(); return [Math.ceil(r.left), Math.ceil(r.top), Math.floor(r.right), Math.floor(r.bottom)] })
async function probeP14(ctx) {
  const plan = await seamPlan(ctx), {box, centre} = plan, uv = plan.stored || plan.rings[CLIP_DP].uv, name = artStem('Epēshu'), shots = {}
  const detail = {mode: plan.shipped ? 'shipped' : 'prototype', box: box.map(r4), dp: {}}
  const printLand = plan.rings[CLIP_DP].raw
  for (const [n, c] of Object.entries(plan.rings)) detail.dp[n] = {vertices: c.ring.length, ring_hausdorff_to_print_land: hausdorff(densify(c.ring, 0.1, true), printLand)}
  const worst = [], anim = []
  let chart, maskDiff = null
  await withSeam(ctx, plan, {fill: true}, async c => {
    for (const profile of ['desktop', 'iphone13']) await withCam(c, profile, {}, async C => {
      const frames = {}
      await C.ev(pageClipTools)
      await watchFrames(C, pageClipDev, [NZ, name, box, uv])
      const run = async (key, act) => { await watchFrames(C, pageClipDev, [NZ, name, box, uv]); await act(); frames[key] = await probeRead(C) }
      await run('rest_z7_3', async () => { await C.go(centre[0], centre[1], 7.3, 900) })
      await run('rest_cap', async () => { await C.go(centre[0], centre[1], 11.5, 900) })
      await C.go(centre[0] - 120, centre[1], 5, 900)
      await run('descend', async () => { await C.call('descend', 'Epēshu'); await C.step(3500) })
      await C.go(centre[0], centre[1], 7.1, 900)
      await run('flyTo', async () => { await C.ev(([x, y, nz]) => { const m = window.ATLAS.map; m.flyTo(m.unproject([x, y], nz), 9, {duration: 1}) }, [centre[0] + 4, centre[1] + 3, NZ]); await C.step(2000) })
      await C.go(centre[0], centre[1], 7.3, 900)
      await run('gesture', async () => { await zoomIn(C, profile, await mapPoint(C, 0), 8.6); await C.step(600) })
      detail[profile] = frames
      worst.push(...Object.values(frames).map(f => f.worst))
    })
    await withAtlas(c, 'desktop', async P => {
      await view(P, centre[0], centre[1], 7.3)
      await P.page.evaluate(pageClipTools)
      anim.push(r2(await P.page.evaluate(pageZoomAnim, [uv, name])))
      await view(P, centre[0], centre[1], 7.3)
      await bareMap(P)
      const v = await atlasView(P), poly = placeUV(uv, box), on = await mapRect(P), a = await shotFile(ctx, P, 'P14-z7_3-clip')
      await chartHidden(P, true)
      const b = await shotFile(ctx, P, 'P14-z7_3-no-chart')
      await chartHidden(P, false)
      // the seam band = what the clip removes from the box: there the screen must look as if no chart were drawn
      const band = onShot(screenPixels(v, box, (x, y) => inBox([x, y], box, 0) && !inPoly(x, y, poly), 1), a.img).filter(([x, y]) => inRect(x, y, on))
      const differs = (p, q, [x, y]) => { const i = (y * p.w + x) * 4; return Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])) > 8 }
      chart = {zoom: r4(await P.page.evaluate(() => window.ATLAS.map.getZoom())), band_px: band.length, percent: band.length ? r4(band.filter(q => differs(a.img, b.img, q)).length / band.length * 100) : null}
      shots.clip = a.rec; shots.no_chart = b.rec
    })
  })
  if (!plan.shipped) await withSeam(ctx, plan, {fill: true, mask: true}, c => withAtlas(c, 'desktop', async P => {
    await view(P, centre[0], centre[1], 7.3)
    await bareMap(P)
    const a = await shotFile(ctx, P, 'P14-z7_3-mask'), want = fs.readFileSync(path.resolve(REPO, shots.clip.path))
    maskDiff = diffPixels(M.pngDecode(want), a.img, screenRect(await atlasView(P), box[0], box[1], box[2], box[3], 0))
    shots.mask = a.rec
  }))
  return {out: {clip: {polygon_vs_record_screen: worstOf(worst), polygon_vs_img_transform_during_zoomanim: worstOf(anim), ring_hausdorff_to_print_land: plan.shipped ? hausdorff(densify(placeUV(uv, box), 0.1, true), printLand) : detail.dp[CLIP_DP].ring_hausdorff_to_print_land,
    chart_colour_in_seam_band_z7_3: chart.percent, seam_band_screen_px: chart.band_px, seam_band_zoom: chart.zoom, mask_fallback_diff_px: maskDiff, ...detail}}, shots: {P14: shots}}
}
const P16_EDGE_Z = 8.6, P16_EDGE_D = 1, P16_EDGE_MIN = 8
async function probeP16(ctx) {
  const plan = await seamPlan(ctx), {box, centre, W, art} = plan, poly = placeUV(plan.stored || plan.rings[CLIP_DP].uv, box), shots = {}
  // band 1 as clipped: chart land over print sea, outside the polygon
  const test = (x, y) => inBox([x, y], box, 0) && !inPoly(x, y, poly) && !!winAt(W, W.waterMask, x, y) && !artAt(art, (x - box[0]) / (box[2] - box[0]), (y - box[1]) / (box[3] - box[1]))
  const sample = async (P, key) => {
    await bareMap(P)
    const v = await atlasView(P), on = await mapRect(P), a = await shotFile(ctx, P, 'P16-' + key), px = onShot(screenPixels(v, box, test, 1), a.img).filter(([x, y]) => inRect(x, y, on))
    shots[key] = a.rec
    if (!px.length) return {px: 0, rgb: null, deltaE76: null}
    const rgb = [0, 1, 2].map(c => r2(px.reduce((s, [x, y]) => s + a.img.data[(y * a.img.w + x) * 4 + c], 0) / px.length))
    return {px: px.length, rgb, deltaE76: deltaE76(rgb, W.sea_rgb)}
  }
  // the fill box's own edge where the print fades (baseOpacity 0.12 from z8): print sea 1 atlas px inside against 1 px outside, per side,
  // only where the print is sea at both points and on the edge itself, so nothing but the fill can tell them apart
  const rec = registration(ctx.root)['Epēshu'], fb = (plan.shipped && rec && rec.seaFill && rec.seaFill.box) || plan.fill.box
  const edgeStep = async P => {
    await bareMap(P)
    const v = await atlasView(P), on = await mapRect(P), a = await shotFile(ctx, P, 'P16-edge'), sides = {}
    shots.edge = a.rec
    const water = ([x, y]) => !!winAt(W, W.waterMask, x, y), scr = ([x, y]) => [Math.floor(x * v.scale + v.origin[0]), Math.floor(y * v.scale + v.origin[1])]
    const ok = ([x, y]) => x >= 0 && y >= 0 && x < a.img.w && y < a.img.h && inRect(x, y, on), rgb = ([x, y]) => [0, 1, 2].map(c => a.img.data[(y * a.img.w + x) * 4 + c])
    const med = L => [0, 1, 2].map(c => { const s = L.map(p => p[c]).sort((p, q) => p - q); return s[s.length >> 1] })
    for (const [k, e, vert, inw] of [['W', fb[0], true, 1], ['E', fb[2], true, -1], ['N', fb[1], false, 1], ['S', fb[3], false, -1]]) {
      const ins = [], outs = [], lo = vert ? fb[1] : fb[0], hi = vert ? fb[3] : fb[2], pt = (d, t) => vert ? [e + d, t] : [t, e + d]
      for (let t = lo + 1; t <= hi - 1; t += 0.25) {
        const pi = pt(inw * P16_EDGE_D, t), po = pt(-inw * P16_EDGE_D, t)
        if (![pi, po, pt(0, t)].every(water)) continue
        const si = scr(pi), so = scr(po)
        if (ok(si) && ok(so)) { ins.push(rgb(si)); outs.push(rgb(so)) }
      }
      if (ins.length >= P16_EDGE_MIN) { const i = med(ins), o = med(outs); sides[k] = {n: ins.length, inner_rgb: i, outer_rgb: o, deltaE76: r2(deltaE76(i, o))} }
    }
    const d = Object.values(sides).map(s => s.deltaE76)
    return {step_deltaE76: d.length ? Math.max(...d) : null, sides, zoom: P16_EDGE_Z, box: fb, inset_px: P16_EDGE_D}
  }
  let filled, refreshed, washOnly = null, edge
  await withSeam(ctx, plan, {fill: true}, c => withAtlas(c, 'desktop', async P => {
    await view(P, centre[0], centre[1], 9)
    filled = await sample(P, 'fill')
    if (!await P.page.evaluate(() => { const H = window.__am; if (!H.washRefresh) return false; H.washRefresh('Epēshu'); return true })) fail('the atlas exposes no washRefresh')
    await settle(P, 300)
    refreshed = await sample(P, 'fill-after-washRefresh')
    await view(P, centre[0], centre[1], P16_EDGE_Z)
    edge = await edgeStep(P)
  }))
  if (!plan.shipped) await withSeam(ctx, plan, {}, c => withAtlas(c, 'desktop', async P => {
    await view(P, centre[0], centre[1], 9)
    washOnly = await sample(P, 'wash-only')
  }))
  return {out: {fill: {deltaE76: filled.deltaE76, edge_step_deltaE76: edge.step_deltaE76, edge, deltaE76_after_washRefresh: refreshed.deltaE76, wash_only_deltaE76: washOnly && washOnly.deltaE76, sample_rgb: filled.rgb, sample_px: filled.px, target_rgb: W.sea_rgb, zoom: 9, mode: plan.shipped ? 'shipped' : 'prototype'}}, shots: {P16: shots}}
}
async function probeP19(ctx) {
  const plan = await seamPlan(ctx), {centre} = plan
  const eras = ['modern', 'war', 'imperial'], got = {}, clips = {}
  await withSeam(ctx, plan, {fill: true}, c => withAtlas(c, 'desktop', async P => {
    for (const era of eras) {
      await P.page.evaluate(e => window.ATLAS.era(e), era)
      const read = async z => {
        await view(P, centre[0], centre[1], z)
        const chart = await P.page.evaluate(pageChart, [NZ, artStem('Epēshu')])
        if (!chart) fail('no Epēshu overlay at z' + z + ' in the ' + era + ' era')
        const pois = await P.page.evaluate(() => [...document.querySelectorAll('.leaflet-pCityPOI-pane .leaflet-marker-icon')].map(i => { const r = i.getBoundingClientRect(); return [r.left, r.top] }))
        return {chart, pois}
      }
      const low = await read(7.8), high = await read(8.2)
      got[era] = [...low.chart.rect, ...high.chart.rect, ...high.pois.flat()]
      clips[era] = low.chart.clip + '|' + high.chart.clip
    }
  }))
  const moved = eras.slice(1).map(e => got[e].length !== got.modern.length || clips[e] !== clips.modern ? null : Math.max(0, ...got[e].map((v, i) => Math.abs(v - got.modern[i]))))
  // the wash is toned from the modern sheet: how far each era's printed land lies from it (a colour item, not a registration one)
  const tone = async dir => {
    const x = Math.floor(centre[0] * 2), y = Math.floor(centre[1] * 2), urls = [], keys = []
    for (let i = Math.floor((x - 100) / 256); i <= Math.floor((x + 100) / 256); i++) for (let j = Math.floor((y - 100) / 256); j <= Math.floor((y + 100) / 256); j++) { urls.push('/maps-site/' + dir + '/5/' + i + '/' + j + '.jpg'); keys.push([i, j]) }
    const imgs = await decode(ctx, urls), sum = [0, 0, 0]
    let n = 0
    imgs.forEach((im, k) => {
      for (let v = 0; v < im.h; v++) for (let u = 0; u < im.w; u++) {
        const X = keys[k][0] * 256 + u, Y = keys[k][1] * 256 + v, o = (v * im.w + u) * 3
        if (Math.abs(X - x) > 100 || Math.abs(Y - y) > 100 || winAt(plan.W, plan.W.waterMask, (X + 0.5) / 2, (Y + 0.5) / 2) || luma(im.d, o) < 110) continue
        n++
        for (let c = 0; c < 3; c++) sum[c] += im.d[o + c]
      }
    })
    return sum.map(s => s / n)
  }
  const base = await tone('tiles'), diff = async dir => { const t = await tone(dir); return {dR: r2(t[0] - base[0]), dG: r2(t[1] - base[1]), dB: r2(t[2] - base[2])} }
  return {out: {P19: {era_move: moved.every(fin) ? r2(Math.max(...moved)) : null, mode: plan.shipped ? 'shipped' : 'prototype', wash_tone: {war: await diff('tiles-war'), imperial: await diff('tiles-imperial')}}}}
}

// ---------------------------------------------------------------- R1 rounding, R2 swipe, P18 crispness
function pageImgBox([nz, name]) {   // the chart img against the exact projection of its box; and one base tile against its corner
  const L = window.L, map = window.ATLAS.map, mc = map.getContainer().getBoundingClientRect()
  let worst = null
  map.eachLayer(l => {
    if (!(l instanceof L.ImageOverlay) || l.options.pane !== 'pCity' || !l._image || !l._image.isConnected || !String(l._url).includes(name)) return
    const b = l.getBounds(), H = window.__am, a = H.placedAnchor ? H.placedAnchor('Epēshu') : window.ATLAS.cityAnchors['Epēshu'], reg = window.ATLAS.cityReg['Epēshu'], box = H.cityBox(a, reg.w, reg.h)
    const exact = ll => map.project(ll, map.getZoom()).subtract(map.getPixelOrigin()).add(map._getMapPanePos())   // unrounded, as in pageClipDev
    const r = l._image.getBoundingClientRect(), p = exact(map.unproject([box.x0, box.y0], nz)), q = exact(map.unproject([box.x1, box.y1], nz))
    worst = Math.max(worst || 0, Math.abs(r.left - mc.left - p.x), Math.abs(r.top - mc.top - p.y), Math.abs(r.right - mc.left - q.x), Math.abs(r.bottom - mc.top - q.y))
  })
  return worst
}
async function probeR1(ctx) {
  const by = {}
  for (const profile of ['desktop', 'iphone13']) await withCam(ctx, profile, {}, async C => {
    const name = artStem('Epēshu'), a = (await C.anchors())['Epēshu']
    await C.go(a.x + 20, a.y + 12, 9, 900)   // the chart is on screen when the marker fly starts
    await watchFrames(C, pageImgBox, [NZ, name])
    if (!await C.call('fly', 'Epēshu')) fail('ATLAS.fly found no Epēshu marker')
    await C.step(3000)
    const fly = await probeRead(C), landed = (await C.view()).z
    await watchFrames(C, pageImgBox, [NZ, name])
    for (const z of [7.37, 8.61, 9.885]) await C.go(a.x, a.y, z, 900)
    const rest = await probeRead(C)
    const tile = await C.ev(() => window.__cam.offsets())
    by[profile] = {fly, fly_landed_zoom: landed, rest, tile_vs_img: tile === null ? null : r2(tile)}
  })
  const all = Object.values(by).flatMap(o => [o.fly.worst, o.rest.worst])
  return {out: {R1: {img_vs_box: worstOf(all), by_profile: by}}}
}
async function probeR2(ctx) {   // tools-only (AN13): the chart over the left half of its box at full ink, the bare print under it
  const model = await printModel(ctx), by = {}, shots = {}
  for (const profile of ['desktop', 'iphone13']) await withAtlas(ctx, profile, async P => {
    const charts = await chartChamfers(ctx, P, model)
    for (const [name, c] of Object.entries(charts)) {
      const x = name === 'Summarch' && c.ring ? c.ring[0] : c.site.x, y = name === 'Summarch' && c.ring ? c.ring[1] : c.site.y, key = name === 'Summarch' ? 'summarch' : 'epeshu'
      for (const z of [7, 7.5, 8]) {
        await view(P, x, y, z)
        const on = await P.page.evaluate(stem => {
          const L = window.L; let n = 0
          window.ATLAS.map.getPane('pCityWash').style.visibility = 'hidden'   // the wash and any fill lie over the print around the chart
          window.ATLAS.map.eachLayer(l => {
            if (l instanceof L.TileLayer) l.setOpacity(1)
            if (l instanceof L.ImageOverlay && l.options.pane === 'pCity' && String(l._url).includes(stem)) { l.setOpacity(1); l.getElement().style.clipPath = 'inset(0 50% 0 0)'; n++ }
          })
          return n
        }, artStem(name))
        await settle(P, 300)
        const zk = 'z' + String(z).replace('.', '_'), a = await shotFile(ctx, P, 'R2-' + profile + '-' + key + '-' + zk)
        shots[profile + ' ' + key + ' ' + zk] = a.rec
        const f = Math.pow(2, z - NZ), s = v => v === null ? null : r2(v * f)
        ;((by[profile] = by[profile] || {})[key] = by[profile][key] || {})[zk] = {chart_drawn: on, coast_art_to_print_rms_screen_px: s(c.literal.art_to_print_rms), road_print_to_art_rms_screen_px: s(c.literal.roads.print_to_art_rms)}
      }
    }
  })
  return {out: {R2: {by_profile: by}}, shots: {R2: shots}}
}
async function probeP18(ctx) {
  const by = {}
  for (const profile of ['desktop2x', 'iphone13']) await withAtlas(ctx, profile, async P => {
    const site = await siteOf(P, 'Epēshu'), dpr = M.PROFILES[profile].dpr
    by[profile] = {}
    for (const z of [8.3, 8.885, 9.385, 9.885]) {
      await view(P, site.x, site.y, z)
      const info = await P.page.evaluate(pageChart, [NZ, artStem('Epēshu')])
      if (!info) fail('no Epēshu overlay at z' + z)
      const mid = await P.page.evaluate(([x, y, nz]) => { const m = window.ATLAS.map, p = m.latLngToContainerPoint(m.unproject([x, y], nz)), r = m.getContainer().getBoundingClientRect(); return [p.x + r.left, p.y + r.top] }, [site.x, site.y, NZ])
      // the chart alone, so the widths are its own: tiles, wash, ways and marks hidden for the shot
      await P.page.evaluate(() => { const s = document.createElement('style'); s.id = 'am-alone'; s.textContent = '#map .leaflet-pane:not(.leaflet-map-pane):not(.leaflet-pCity-pane){visibility:hidden}#map .leaflet-pCity-pane svg{display:none}'; document.head.appendChild(s); window.__vc.auto = false })
      await sleep(150)
      const buf = await P.page.screenshot({clip: {x: Math.round(mid[0]) - 100, y: Math.round(mid[1]) - 100, width: 200, height: 200}, scale: 'device', animations: 'disabled', caret: 'hide'})
      await P.page.evaluate(() => { document.getElementById('am-alone').remove(); window.__vc.auto = true })
      const im = M.pngDecode(buf), w = edgeWidths(im, 4)
      by[profile]['z' + String(z).replace('.', '_')] = {zoom: r4(await P.page.evaluate(() => window.ATLAS.map.getZoom())), edge_px_median: w.length ? r2(w[w.length >> 1]) : null, edges: w.length,
        texels_per_device_px: r4(info.natural / ((info.rect[2] - info.rect[0]) * dpr))}
    }
  })
  return {out: {P18: by}}
}

// ---------------------------------------------------------------- P15 rivers under plans, the road stubs
async function probeP15(ctx) {
  const model = await printModel(ctx), towns = riverTowns(ctx.root), per = {}
  await withAtlas(ctx, 'desktop', async P => {
    for (const k of towns) {
      const W = model.rivers[k]
      if (!W) fail('the print model holds no river window for ' + k)
      const site = await genSite(P, k), plan = await planImage(ctx, site), [x0, y0, x1, y1] = site.box, wash = WASH_F * (x1 - x0) / 2
      // under the plan's painted ground, or under the wash's opaque heart (washUrl: .5 alpha at 0.78 of its radius)
      const river = winPixels(W, W.riverMask).filter(p => Math.hypot(p[0] - site.x, p[1] - site.y) <= WASH_F * site.footR)
      let hidden = 0, drawn = 0
      for (const [x, y] of river) {
        const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0), cls = u >= 0 && u < 1 && v >= 0 && v < 1 ? plan.mask[Math.floor(v * plan.h) * plan.w + Math.floor(u * plan.w)] : 2
        if (cls === 1) drawn++; else if (cls === 0 || Math.hypot(x - site.x, y - site.y) <= 0.78 * wash) hidden++
      }
      const plan_river = await P.page.evaluate(n => !!(window.__am.traitsFor(n) || {}).river, k)
      per[k] = {river_px: river.length, hidden_share: river.length ? r4(hidden / river.length) : null, drawn_water_share: river.length ? r4(drawn / river.length) : null, plan_river}
    }
  }, {hooks: ['ensureCityGen', 'cityApproaches', 'traitsFor']})
  return {out: {P15: {river_towns: towns.length, hidden: towns.filter(k => per[k].hidden_share !== null && per[k].hidden_share >= 0.5).length, no_river_in_wash: towns.filter(k => !per[k].river_px).length,
    riverless: towns.filter(k => per[k].river_px && !per[k].plan_river).length, per_town: per}}}
}
async function probeStubMiss(ctx) {
  const model = await printModel(ctx), dots = grid(model.road_dots, 8), per = {}
  await withAtlas(ctx, 'desktop', async P => {
    const towns = await P.page.evaluate(() => {
      const A = window.ATLAS, H = window.__am
      if (!H.cityApproaches) return null
      return Object.keys(A.cityAnchors).filter(k => { const r = A.cityReg[k], a = A.cityAnchors[k]; return (!r || r.prov === 'invented') && a.kind !== 'ruin' && H.cityApproaches(k).land.length }).sort()
    })
    if (!towns) fail('the atlas exposes no cityApproaches')
    const drawn = await P.page.evaluate(nz => {   // the world roads as drawn: the named ways and the party's route
      const L = window.L, map = window.ATLAS.map, out = []
      const walk = ll => Array.isArray(ll[0]) ? ll.forEach(walk) : out.push(ll.map(p => { const q = map.project(p, nz); return [q.x, q.y] }))
      map.eachLayer(l => { if (l instanceof L.Polyline && ['pWay', 'pRouteLine'].includes(l.options.pane)) walk(l.getLatLngs()) })
      return out
    }, NZ)
    if (!drawn.length) fail('the atlas draws no way or route line')
    const roads = grid(drawn.flatMap(l => densify(l, 0.25, false)), 8)
    for (const k of towns) {
      const site = await genSite(P, k)
      if (site.stubs.length) per[k] = {stubs: site.stubs.length, to_drawn_road: site.stubs.map(s => r2(roads.nearest([s.x1, s.y1]))), to_printed_dot: site.stubs.map(s => r2(dots.nearest([s.x1, s.y1])))}
    }
  })
  const all = f => Object.values(per).flatMap(f).sort((a, b) => a - b), a = all(o => o.to_drawn_road), b = all(o => o.to_printed_dot), mid = v => v.length ? v[v.length >> 1] : null
  const worst = Object.keys(per).sort((x, y) => Math.max(...per[y].to_drawn_road) - Math.max(...per[x].to_drawn_road))[0] || null
  return {out: {stub_miss: {towns: Object.keys(per).length, stubs: a.length, median: mid(a), max: a.length ? a[a.length - 1] : null, max_town: worst, printed_median: mid(b), printed_max: b.length ? b[b.length - 1] : null, per_town: per}}}
}

// ---------------------------------------------------------------- the anchor-to-ring table (Anchor 1b, node only)
const RINGS_FILE = 'docs/roads/rings.json', CENSUS_FILE = 'docs/roads/census.json', ROWS_FILE = 'docs/anchor/measure/anchor-3-rows.json'
const GLYPH = {ring: '○', double: '◉'}, ON_RING_PX = 3, HIT_PX = 0.2
const CENSUS_ALIAS = {'Lepon the Old': 'Lepon'}   // the census ring carries the marker's name
const OFF_DOT = {'Penthelon': 'kept off-dot (AN5): on its ring the pinned sampleCityMask colour test drowns the plan (gap-anchor:C3)'}
const CANDIDATES = {   // where each rule would put the anchor of a town with ring centre c and marker m
  ring_minus_1_1: (g, c) => [c[0] - 1, c[1] - 1],
  ring_centre: (g, c) => c,
  marker_minus_0_2: (g, c, m) => m ? [m[0], m[1] - 2] : null,
  census_marker: (g, c) => g === '◉' ? [c[0], c[1] + 2] : [c[0] - 1, c[1]]
}
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null }
const byCode = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0
const plus = (a, b) => [r2(a[0] + b[0]), r2(a[1] + b[1])]
const settlements = root => new Map(readJson(path.join(root, 'maps-site/data/maps_markers.json')).filter(m => m.type === 'Settlements').map(m => [m.name, [m.x, m.y]]))

function conventionOf(glyph, on) {   // on: rows of this glyph standing on their own ring
  const candidates = {}
  for (const [id, rule] of Object.entries(CANDIDATES)) {
    const d = on.map(r => { const p = rule(glyph, r.ring.at, r.marker); return p && dist2(r.anchor, p) }).filter(x => x !== null)
    candidates[id] = {within_0_2: d.filter(x => x <= HIT_PX).length, n: d.length, median_residual: d.length ? r4(median(d)) : null,
      rms_residual: d.length ? r4(Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length)) : null}
  }
  // ◉ defaults to the ring centre unless another point is shown by more anchors (AN4)
  const order = glyph === '◉' ? ['ring_centre', ...Object.keys(CANDIDATES)] : Object.keys(CANDIDATES)
  const chosen = order.reduce((best, id) => candidates[id].within_0_2 > candidates[best].within_0_2 ? id : best, order[0])
  let offset = CANDIDATES[chosen](glyph, [0, 0])
  if (!offset) offset = [0, 1].map(i => r2(median(on.filter(r => r.marker).map(r => CANDIDATES[chosen](glyph, r.ring.at, r.marker)[i] - r.ring.at[i]))))
  return {chosen, offset, on_ring: on.length, candidates}
}
function ringAnalysis(root) {
  const rings = readJson(path.join(root, RINGS_FILE)).rings, census = readJson(path.join(root, CENSUS_FILE))
  const ringsSha = sha(JSON.stringify(rings))
  if (census.rings_sha256 !== ringsSha) fail(CENSUS_FILE + ' was cut from other rings than ' + RINGS_FILE)
  const {anchors} = staticSites(root), data = readJson(path.join(root, 'maps-site/data/city-anchors.json')), markers = settlements(root)
  const byId = new Map(rings.map(r => [r.id, r])), renames = census.renames
  const ringOf = q => ({id: q.id, at: [q.x, q.y], glyph: GLYPH[q.kind] || fail('ring ' + q.id + ' is neither ring nor double')})
  const measured = (q, a) => ({...ringOf(q), dist: r2(dist2(a, [q.x, q.y]))})
  const own = name => {
    const p = census.points.find(x => x.src === 'anchor' && x.name === name)
    if (p) return p.ring ? byId.get(p.ring) || fail('census.json names no such ring: ' + p.ring) : null
    const names = [name, renames[name], CENSUS_ALIAS[name], ...Object.keys(renames).filter(k => renames[k] === name)]   // either side of a rename
    const c = census.rings.find(x => names.includes(x.name))
    return c ? byId.get(c.ring) || fail('census.json names no such ring: ' + c.ring) : null
  }
  const keyOf = printed => Object.keys(renames).find(k => renames[k] === printed && anchors[k]) || printed
  const a3c = new Set(census.points.filter(p => p.owner === 'a3c').map(p => p.name)
    .concat(census.rings.filter(r => r.marker_owner === 'a3c' || r.anchor_owner === 'a3c').map(r => keyOf(r.name))))
  const rows = Object.keys(anchors).map(name => {
    const a = anchors[name], anchor = [a.atlasX, a.atlasY], q = own(name)
    const nearest = rings.reduce((b, r) => !b || dist2(anchor, [r.x, r.y]) < dist2(anchor, [b.x, b.y]) ? r : b, null)
    const ring = q ? measured(q, anchor) : null
    let verdict = 'keep', reason = null
    if (census.removals.includes(name)) verdict = 'remove'
    else if (!q) reason = census.keeps.includes(name) ? 'no printed ring of its own: kept off-dot, an uncharted place (census.json keeps)' : 'census.json names no printed ring for it'
    else if (OFF_DOT[name]) reason = OFF_DOT[name]
    else if (dist2(anchor, ring.at) > ON_RING_PX) verdict = 'move'
    const group = verdict === 'keep' ? null : TRIO.includes(name) ? 'trio' : a3c.has(name) || verdict === 'remove' ? 'census' : null
    return {name, source: name in data ? 'city-anchors.json' : 'literal', kind: a.kind, anchor, marker: markers.get(name) || null,
      glyph: (ring || ringOf(nearest)).glyph, nearest_ring: measured(nearest, anchor), ring, off: plus(anchor, (ring ? ring.at : [nearest.x, nearest.y]).map(v => -v)), verdict, group, reason}
  }).sort(byCode)
  const convention = Object.fromEntries(Object.values(GLYPH).map(g => [g, conventionOf(g, rows.filter(r => r.glyph === g && r.ring && dist2(r.anchor, r.ring.at) <= ON_RING_PX))]))
  const added = census.rings.filter(r => r.marker_act === 'add' && r.anchor_owner === 'a3c' && !anchors[r.name])
  return {rows, convention, added: added.map(r => ({name: r.name, ...ringOf(byId.get(r.ring))})), anchors, ringsSha, rings, census}
}
function ringTable(root) {
  const a = ringAnalysis(root), count = v => a.rows.filter(r => r.verdict === v).length
  return {tool: 'tools/anchor-measure.js', frame: 'atlas px, y down; ring = the town\'s own printed ring (docs/roads/census.json), nearest_ring = the closest traced one; off = anchor - ring (the nearest ring where a town has none)',
    rings_sha256: a.ringsSha, move_over_px: ON_RING_PX, hit_px: HIT_PX, convention: a.convention,
    summary: {anchors: a.rows.length, move: count('move'), keep: count('keep'), remove: count('remove')},
    rows: a.rows.map(({marker, ...r}) => ({...r, to: r.verdict === 'move' ? plus(r.ring.at, a.convention[r.glyph].offset) : null}))}
}
function movedRows(a) {   // anchor-3-rows.json: the plan's expected/anchor-3.json
  const conv = Object.fromEntries(Object.entries(a.convention).map(([g, c]) => [g, c.offset]))
  const rows = a.rows.filter(r => r.verdict !== 'keep').map(r => r.verdict === 'move'
    ? {name: r.name, glyph: r.glyph, ring: r.ring.at, from: r.anchor, to: plus(r.ring.at, conv[r.glyph]), group: r.group}
    : {name: r.name, glyph: r.glyph, ring: null, from: r.anchor, to: null, group: r.group})
  const added = a.added.map(r => ({name: r.name, glyph: r.glyph, ring: r.at, from: null, to: plus(r.at, conv[r.glyph]), group: 'census'}))
  return {convention: conv, rows: rows.concat(added).sort(byCode)}
}
// every later unit that cites --probe rings reads its key here: the frozen moved rows against the anchors of the tree
function movedState(root, a, unitName) {
  const unit = unitName && unitName.replace(/-before$/, '')   // a before-capture is named for the unit it precedes
  const file = path.join(root, ROWS_FILE), doc = fs.existsSync(file) ? readJson(file) : movedRows(a), renames = a.census.renames
  const here = name => { const q = a.anchors[name] || a.anchors[renames[name]]; return q ? [q.atlasX, q.atlasY] : null }
  const applied = r => r.to ? !!here(r.name) && dist2(here(r.name), r.to) <= 0.5 : !here(r.name)
  const units = path.join(REPO, 'docs/anchor/units.json')
  const find = o => { if (!o || typeof o !== 'object') return null; if (o.id === unit && o.rings_include) return o; for (const v of Object.values(o)) { const r = find(v); if (r) return r } return null }
  const include = unit && fs.existsSync(units) ? (find(readJson(units)) || {}).rings_include : null
  const groups = new Set([null, include || null, ...doc.rows.filter(applied).map(r => r.group)])
  const scored = doc.rows.filter(r => r.to && groups.has(r.group)), missing = scored.filter(r => !here(r.name)).map(r => r.name)
  return {conv: doc.convention, moved_missing: missing.length, moved_ring_dist_max: missing.length || !scored.length ? null : r2(Math.max(...scored.map(r => dist2(here(r.name), r.to))))}
}
function summarchPoints(root, a) {   // the literal and its exact copies (the second visit of the party route is kept on purpose)
  const json = f => { const p = path.join(root, 'maps-site/data', f); return fs.existsSync(p) ? readJson(p) : [] }
  const out = [], take = p => { if (p && fin(p.x) && fin(p.y)) out.push([p.x, p.y]) }
  const walk = v => { if (v && typeof v === 'object') { if (v.label === 'Summarch') take(v); Object.values(v).forEach(walk) } }
  walk(json('factions.json')); walk(json('party.json'))
  take(json('party-route.json').find(p => p.name === 'Summarch'))
  if (a.anchors.Summarch) out.unshift([a.anchors.Summarch.atlasX, a.anchors.Summarch.atlasY])
  return out
}
function probeRings(ctx) {
  const a = ringAnalysis(ctx.root), correction = readJson(path.join(ctx.root, 'docs/anchor/anchor-correction-table.json')).rows.map(r => r.name)
  const scope = a.rows.filter(r => !correction.includes(r.name)), over = scope.filter(r => r.nearest_ring.dist > ON_RING_PX).map(r => r.name)
  const known = readJson(path.join(ctx.root, 'docs/anchor/anchors-off-print.json')).summary.over_3px
  const gt5 = a.rows.filter(r => r.marker && dist2(r.anchor, r.marker) > 5).map(r => r.name)
  const toRing = name => { const r = a.rows.find(x => x.name === name); return r && r.ring ? r.ring.dist : null }
  const moved = movedState(ctx.root, a, ctx.unit), at = r => plus(r.at, moved.conv[r.glyph])
  const summarch = a.rows.find(r => r.name === 'Summarch'), twins = summarch && summarch.ring ? summarchPoints(ctx.root, a).map(p => dist2(p, at(summarch.ring))) : []
  const trio = TRIO.map(k => a.rows.find(r => r.name === k)).filter(r => r && r.ring)
  return {out: {
    rings: {anchors: a.rows.length, scope: scope.length, within3px_of_98: scope.length - over.length,
      over3px_set_mismatch: over.filter(k => !known.includes(k)).length + known.filter(k => !over.includes(k)).length, over3px: over,
      gt5px_count: gt5.length, gt5px: gt5, convention_blocks: Object.values(a.convention).filter(c => c.on_ring > 0 && Object.values(c.candidates).some(x => x.n > 0 && fin(x.rms_residual))).length,
      convention: a.convention},
    penthelon: {literal_to_ring: toRing('Penthelon')},
    summarch: {literal_to_ring: toRing('Summarch'), twin_offset_max: twins.length ? r2(Math.max(...twins)) : null, twins: twins.length},
    anchor: {moved_ring_dist_max: moved.moved_ring_dist_max, moved_missing: moved.moved_missing},
    trio: {ring_dist_max: trio.length === TRIO.length ? r2(Math.max(...trio.map(r => dist2(r.anchor, at(r.ring))))) : null}
  }}
}

// ---------------------------------------------------------------- G0-3: the trio's plans under each point convention, and the 6m prediction
const PREDICTION = 'docs/anchor/measure/pre-anchor6/g0-3.json'
const G03_VARIANTS = ['head', 'ring_minus_1_1', 'ring_centre', 'census_marker']
const compass = list => list.map(a => Math.round((a * 180 / Math.PI + 450) % 360 * 10) / 10).sort((a, b) => a - b)
const classShas = f => Object.fromEntries(Object.keys(CLASS_REF).map(c => [c, Object.fromEntries(TRIO.map(t => [t, f(t, CLASS_REF[c])]))]))
const g03Head = (ctx, label, reportOnly) => ({tool: 'tools/anchor-measure.js', label, report_only: reportOnly, atlas_fn_sha: pinState(ctx.root).atlas_fn_sha, road_data_sha256: roadDataSha(ctx.root), classes: CLASS_REF})
// serves body as the page's data/city-anchors.json, so the anchors, the mask cache and the cached approaches all start from it
const serveAnchors = body => P => P.page.route(u => u.pathname.endsWith('/maps-site/data/city-anchors.json'), r => r.fulfill({status: 200, contentType: 'application/json; charset=utf-8', body}).catch(() => {}))
const atPoint = (got, p, what) => { if (!got || got[0] !== p[0] || got[1] !== p[1]) fail(what + ': the page did not take the served anchor (' + JSON.stringify(got) + ', served ' + JSON.stringify(p) + ')') }

async function g03Report(ctx) {
  const a = ringAnalysis(ctx.root), file = path.join(ctx.root, 'maps-site/data/city-anchors.json'), towns = {}, tasks = []
  for (const name of TRIO) {
    const row = a.rows.find(r => r.name === name)
    if (!row || !row.ring) fail(name + ' has no anchor or no printed ring')
    towns[name] = {glyph: row.glyph, ring: row.ring.at, variants: {}}
    for (const v of G03_VARIANTS) {
      const point = v === 'head' ? row.anchor : plus(CANDIDATES[v](row.glyph, row.ring.at), [0, 0])
      towns[name].variants[v] = {anchor: point, sha: {}, gates: null}
      for (const c of Object.keys(CLASS_REF)) tasks.push({name, v, c, point})
    }
  }
  let done = 0
  await pool(tasks, ctx.jobs, async t => {   // a fresh page each: a page that has drawn the town would reuse its mask
    const data = readJson(file), what = 'G0-3 ' + t.name + ' ' + t.v + ' ' + t.c
    Object.assign(data[t.name], {atlasX: t.point[0], atlasY: t.point[1]})
    const got = await genPlan(ctx, CLASS_REF[t.c], t.name, 'descend', {appr: true, before: serveAnchors(JSON.stringify(data))})
    atPoint(got.anchor, t.point, what)
    if (!got.sha || !got.appr) fail(what + ': no plan settled')
    const slot = towns[t.name].variants[t.v], gates = {land: compass(got.appr.land), sea: compass(got.appr.sea)}
    if (slot.gates && canon(slot.gates) !== canon(gates)) fail(what + ': the approaches differ by DPR class')
    slot.gates = gates; slot.sha[t.c] = got.sha
    log('G0-3 ' + ++done + '/' + tasks.length)
  })
  for (const t of Object.values(towns)) {
    for (const s of Object.values(t.variants)) s.sha = Object.fromEntries(Object.keys(CLASS_REF).map(c => [c, s.sha[c]]))
    t.distinct_plans = Object.fromEntries(Object.keys(CLASS_REF).map(c => [c, new Set(Object.values(t.variants).map(s => s.sha[c])).size]))
  }
  return {...g03Head(ctx, 'HEAD genCityCanvas; convention sensitivity only; never a gate reference', true), towns}
}
const trioShas = async (ctx, towns) => {
  const r = (await probePlanShas({...ctx, ref: null, towns})).out, rows = r.plan_shas.rows, what = TRIO.filter(t => !rows[t])
  if (what.length) fail('no such town: ' + what.join(', '))
  return {r, rows}
}
async function g03Predict(ctx) {
  const missing = TRIO.filter(t => !isObj(ctx.coords[t]))
  if (missing.length) fail('city_anchors holds no ' + missing.join(', '))
  const body = JSON.stringify(ctx.coords), routed = {...ctx, coordsBody: body, before: serveAnchors(body)}
  const {r, rows} = await trioShas(routed, ctx.outDir ? null : TRIO)
  for (const t of TRIO) atPoint(rows[t].anchor, [ctx.coords[t].atlasX, ctx.coords[t].atlasY], 'G0-3 ' + t)
  const unsettled = TRIO.filter(t => r.plan_shas.ungenerated_towns.includes(t) || r.plan_shas.unequal.some(u => u[0] === t))
  if (unsettled.length) fail('no stable plan for ' + unsettled.join(', '))
  const head = g03Head(ctx, 'prediction on the served data/city-anchors.json (central Anchor 6m): the reference of the Anchor 6 trio plans', false)
  const doc = {...head, trio_shas: classShas((t, p) => rows[t].sha[p]), towns: Object.fromEntries(TRIO.map(t => [t, {anchor: rows[t].anchor}]))}
  if (ctx.outDir) {
    writeFile(path.join(ctx.outDir, 'g0-3.json'), text(doc))
    writeFile(path.join(ctx.outDir, 'plan-shas.json'), text({tool: head.tool, label: head.label, atlas_fn_sha: head.atlas_fn_sha, road_data_sha256: head.road_data_sha256, ...r}))
  }
  return doc
}
async function probeG03(ctx) {
  if (ctx.coords) return {out: await g03Predict(ctx)}
  const file = path.join(ctx.root, PREDICTION)
  const ref = ctx.probeMode ? ctx.ref : fs.existsSync(file) ? readJson(file) : null
  if (!ref) return {out: ctx.probeMode ? await g03Report(ctx) : {trio_hash_vs_prediction_mismatch: null}}
  if (!isObj(ref.trio_shas)) fail('not an Anchor 6m prediction: no trio_shas')
  const {rows} = await trioShas(ctx, TRIO), live = classShas((t, p) => rows[t].sha[p])
  const off = Object.keys(CLASS_REF).flatMap(c => TRIO.filter(t => !live[c][t] || live[c][t] !== (ref.trio_shas[c] || {})[t]).map(t => c + ' ' + t))
  return {out: {trio_hash_vs_prediction_mismatch: off.length, road_data_sha256: roadDataSha(ctx.root), g03: {differing: off, trio_shas: live}}}
}

// ---------------------------------------------------------------- probes (a later unit adds its own here), capture, write
// ---------------------------------------------------------------- the Epēshu scale sheet (Anchor 1b): nine scales, an adaptive centre grid, no preference
const SHEET_JSON = 'docs/anchor/measure/epeshu-scale-options.json', SHEET_MD = 'docs/anchor/measure/epeshu-scale-options.md', SHEET_JPG = 'docs/anchor/evidence/epeshu-scale-options.jpg'
const SHEET_S = Array.from({length: 9}, (_, i) => (60 + 5 * i) / 100)
const TC4 = {s: 0.6, dx: 3, dy: 0, rms: 3.58}
const GRID_HALF = 16, GRID_STEP = 8, GRID_MAX = 32
const SIM_FRAME = {gridX: 169, gridZ: 168, size: 9000, n: 768, radius_m: 265, x0: 1060, y0: 1240, span: 800}
const SIM_STUDY = 'docs/anchor/epeshu-scale-vs-sim.json'
const BUILT_AT = '0.5', JPG_MAX = 300000
const HARBOUR = 'the middle of the longest run of sea on the chart\'s west edge, where the harbour opens off the sheet'
const SHEET_MEASURES = ['best_dx', 'best_dy', 'grid.dx.0', 'grid.dx.1', 'grid.dy.0', 'grid.dy.1', 'edge_hit',
  ...['coast', 'coast_screen_px.z7_3', 'coast_screen_px.z_native'].flatMap(p => ['art_to_print', 'print_to_art'].flatMap(k => ['rms', 'p95', 'max'].map(n => p + '.' + k + '.' + n))),
  'seam.clip_dp', ...['before', 'after'].flatMap(k => ['band1_land_over_sea', 'band2_sea_over_land'].map(n => 'seam.' + k + '.' + n)),
  'sim.label_spread_ratio', 'sim.label_spread_ratio_without_fairy_arch', 'sim.built_up_over_disc',
  'forum_to_ring.dx', 'forum_to_ring.dy', 'forum_to_ring.dist', 'harbour_mouth_to_ring.dx', 'harbour_mouth_to_ring.dy', 'harbour_mouth_to_ring.dist',
  'poi_displacement.median', 'poi_displacement.max', 'z_native', 'texels_per_device_px_iphone13']
const poiFold = n => n.toLowerCase().replace(/^the /, '').replace('amphitheater', 'amphitheatre')
const rmsOf = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
function simLabels(root) {   // the sim's hand-placed Epēshu labels, read from its source: cityLabels (metre offsets) and extraLandmarks (grid cells)
  const src = read(path.join(root, 'index.html')), fn = src.slice(src.indexOf('function buildEpeshuMapData'))
  const block = (re, what) => { const m = re.exec(fn); if (!m) fail('index.html lost the Epēshu ' + what); return m[1] }
  const F = SIM_FRAME, atlas = (gx, gz) => [F.x0 + gx * F.span / F.n, F.y0 + gz * F.span / F.n], cells = m => m / F.size * (F.n - 1)
  const near = [...block(/cityLabels:\s*\[([\s\S]*?)\]/, 'cityLabels').matchAll(/\{name:'([^']+)',\s*dx:(-?\d+),\s*dz:(-?\d+)\}/g)].map(m => ({name: m[1], at: atlas(F.gridX + cells(+m[2]), F.gridZ + cells(+m[3]))}))
  const far = [...block(/extraLandmarks:\s*\[([\s\S]*?)\]/, 'extraLandmarks').matchAll(/\{name:'([^']+)',\s*gridX:(\d+),\s*gridZ:(\d+)/g)].map(m => ({name: m[1], at: atlas(+m[2], +m[3])}))
  return {centre: atlas(F.gridX, F.gridZ), labels: near.concat(far)}
}
function harbourUV(art) {
  let best = [0, 0], from = -1
  for (let y = 0; y <= art.h; y++) {
    const wet = y < art.h && art.mask[y * art.w + 2]
    if (wet && from < 0) from = y
    if (!wet && from >= 0) { if (y - from > best[1] - best[0]) best = [from, y]; from = -1 }
  }
  if (!best[1]) fail('the Epēshu chart has no sea on its west edge')
  return [0, (best[0] + best[1]) / 2 / art.h]
}
function sheetInputs(ctx) {
  if (!ctx.env.sheetIn) ctx.env.sheetIn = (async () => {
    const root = ctx.root, S = staticSites(root), a = S.anchors['Epēshu'], model = await printModel(ctx), art = await artModel(ctx, 'Epēshu'), W = model.windows['Epēshu'], print = shore(W)
    const ref = readJson(path.join(root, 'maps-site/data/detail-charts.json'))['Epēshu'], pois = readJson(path.join(root, 'maps-site/data/chart-pois.json'))['Epēshu']
    if (!a || !ref || !pois) fail('the tree has no Epēshu anchor, chart size or chart points')
    const built = readJson(path.join(root, SIM_STUDY)).chart_extent_art_px.built_up_by_max_cream_fraction_win61[BUILT_AT].r_eq_art_px
    const ring = ringNear(model, a.atlasX, a.atlasY, 3 * S.footR[a.kind])
    if (!ring) fail('no printed ring near the Epēshu anchor')
    return {a, footR: S.footR[a.kind], art, W, model, print, P: grid(print.pts, 4), ring, built, sim: simLabels(root), harbour: harbourUV(art),
      pois: pois.map(p => ({n: p.n, name: p.name, uv: [p.x / ref.w, p.y / ref.h]}))}
  })()
  return ctx.env.sheetIn
}
const sheetBox = (I, s, dx, dy) => boxAt(I.a.atlasX + dx, I.a.atlasY + dy, s * I.footR, I.art.w, I.art.h)
const sheetChamfer = (I, box) => chamfer(placeUV(I.art.coast, box), I.print.pts, box)
function adaptiveFit(score) {   // AN9: whole-pixel translation only; a best on the boundary widens that side by 8 and is searched again, to 32
  const seen = new Map(), at = (dx, dy) => { const k = dx + ',' + dy; if (!seen.has(k)) seen.set(k, score(dx, dy)); return seen.get(k) }
  const lo = [-GRID_HALF, -GRID_HALF], hi = [GRID_HALF, GRID_HALF]
  for (;;) {
    let best = null
    for (let dx = lo[0]; dx <= hi[0]; dx++) for (let dy = lo[1]; dy <= hi[1]; dy++) {
      const v = at(dx, dy), near = Math.abs(dx) + Math.abs(dy)
      if (!best || v < best.v || (v === best.v && near < best.near)) best = {v, dx, dy, near}
    }
    const p = [best.dx, best.dy], sides = []
    for (const i of [0, 1]) { if (p[i] === lo[i]) sides.push([i, -1]); if (p[i] === hi[i]) sides.push([i, 1]) }
    const wider = sides.filter(([i, d]) => Math.abs(d < 0 ? lo[i] : hi[i]) < GRID_MAX)
    if (!wider.length) return {dx: best.dx, dy: best.dy, grid: {dx: [lo[0], hi[0]], dy: [lo[1], hi[1]]}, edge_hit: sides.length > 0, edge_sides: sides.map(([i, d]) => (i ? ['N', 'S'] : ['W', 'E'])[d < 0 ? 0 : 1])}
    for (const [i, d] of wider) { if (d < 0) lo[i] -= GRID_STEP; else hi[i] += GRID_STEP }
  }
}
function fitAt(I, s) {
  const base = placeUV(I.art.coast, sheetBox(I, s, 0, 0))
  const f = adaptiveFit((dx, dy) => base.reduce((sum, p) => { const d = I.P.nearest([p[0] + dx, p[1] + dy]); return sum + d * d }, 0))
  const box = sheetBox(I, s, f.dx, f.dy)
  return {...f, box, c: sheetChamfer(I, box)}
}
// owner answer epeshu_placement (2026-12-29, rulings.json overrides.AN9): at the pick the chart stays on its printed ring.
// The anchor point may move only inside the printed double-ring glyph (outer radius 5 atlas px, tools/trace-roads.py);
// every whole-pixel move in that disc is scored, so there is no window edge to hit.
const RING_HOLD_R = 5
function heldFitAt(I, s) {
  const base = placeUV(I.art.coast, sheetBox(I, s, 0, 0))
  const score = (dx, dy) => base.reduce((sum, p) => { const d = I.P.nearest([p[0] + dx, p[1] + dy]); return sum + d * d }, 0)
  const inside = (dx, dy) => Math.hypot(I.a.atlasX + dx - I.ring[0], I.a.atlasY + dy - I.ring[1]) <= RING_HOLD_R
  const R = Math.ceil(RING_HOLD_R) + 1
  let best = null
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
    if (!inside(dx, dy)) continue
    const v = score(dx, dy), near = Math.abs(dx) + Math.abs(dy)
    if (!best || v < best.v || (v === best.v && near < best.near)) best = {v, dx, dy, near}
  }
  if (!best) fail('no whole-pixel move keeps the Epēshu anchor inside its printed ring')
  const box = sheetBox(I, s, best.dx, best.dy), free = fitAt(I, s)
  const on_limit = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => !inside(best.dx + x, best.dy + y) && score(best.dx + x, best.dy + y) < best.v)
  const forum = I.pois.find(p => poiFold(p.name) === poiFold('Epēshīn Forum'))
  if (!forum) fail('the chart has no Epēshīn Forum')
  const f = placeUV([forum.uv], box)[0], fx = f[0] - I.ring[0], fy = f[1] - I.ring[1]
  return {dx: best.dx, dy: best.dy, edge_hit: false, box, c: sheetChamfer(I, box),
    ring_hold: {r: RING_HOLD_R, ring: [I.ring[0], I.ring[1]], on_limit, forum_to_ring: {dx: r2(fx), dy: r2(fy), dist: r2(Math.hypot(fx, fy))},
      free_fit: {centre: [free.dx, free.dy], rms: free.c.art_to_print.rms}}}
}
function sheetColumn(I, s) {
  const f = fitAt(I, s), {box, c} = f, {w, h} = I.art, zNative = NZ + Math.log2(Math.max(w, h) / (2 * s * I.footR))
  const both = m => Object.fromEntries(['art_to_print', 'print_to_art'].map(k => [k, Object.fromEntries(['rms', 'p95', 'max'].map(n => [n, m === 1 ? c[k][n] : r2(c[k][n] * m)]))]))
  const ring = clipRing(I.W, I.W.waterMask, I.art, box, CLIP_DPS[CLIP_DP])
  const bands = v => ({band1_land_over_sea: v.land_over_sea, band2_sea_over_land: v.sea_over_land})
  const place = (uv, b) => placeUV([uv], b)[0]
  const fromRing = uv => { const p = place(uv, box), dx = p[0] - I.ring[0], dy = p[1] - I.ring[1]; return {dx: r2(dx), dy: r2(dy), dist: r2(Math.hypot(dx, dy))} }
  const today = sheetBox(I, 1, 0, 0), moved = I.pois.map(p => { const a = place(p.uv, box), b = place(p.uv, today); return Math.hypot(a[0] - b[0], a[1] - b[1]) }).sort((a, b) => a - b)
  const centre = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]
  const spread = without => {   // rms radius of the matched labels about their own centre: the sim's over the chart's
    const pairs = I.sim.labels.filter(l => l.name !== without).map(l => ({l, p: I.pois.find(p => poiFold(p.name) === poiFold(l.name))})).filter(q => q.p)
    if (!pairs.length) fail('no sim label matches a chart point')
    const sim = rmsOf(pairs.map(q => Math.hypot(q.l.at[0] - I.sim.centre[0], q.l.at[1] - I.sim.centre[1])))
    return r4(sim / rmsOf(pairs.map(q => { const a = place(q.p.uv, box); return Math.hypot(a[0] - centre[0], a[1] - centre[1]) })))
  }
  const forum = I.pois.find(p => poiFold(p.name) === poiFold('Epēshīn Forum'))
  if (!forum) fail('the chart has no Epēshīn Forum')
  const discPx = SIM_FRAME.radius_m / (SIM_FRAME.size / ((SIM_FRAME.n - 1) * SIM_FRAME.span / SIM_FRAME.n))
  return {s, best_dx: f.dx, best_dy: f.dy, grid: f.grid, edge_hit: f.edge_hit, edge_sides: f.edge_sides, box: box.map(r4),
    coast: both(1), coast_screen_px: {z7_3: both(Math.pow(2, FOOT_Z - NZ)), z_native: both(Math.pow(2, zNative - NZ))},
    seam: {clip_dp: CLIP_DPS[CLIP_DP], ring_vertices: ring.ring.length, before: bands(seamAreas(I.W, I.W.waterMask, I.art, box)), after: bands(seamAreas(I.W, I.W.waterMask, I.art, box, ring.uv))},
    sim: {label_spread_ratio: spread(), label_spread_ratio_without_fairy_arch: spread('Fairy Arch'), built_up_over_disc: r4(I.built * (box[2] - box[0]) / w / discPx)},
    forum_to_ring: fromRing(forum.uv), harbour_mouth_to_ring: fromRing(I.harbour),
    poi_displacement: {median: r2(moved[Math.floor(moved.length / 2)]), max: r2(moved[moved.length - 1])},
    z_native: r4(zNative), texels_per_device_px_iphone13: r4(w / (box[2] - box[0]) / Math.pow(2, zNative - 0.5 - NZ) / M.PROFILES.iphone13.dpr)}
}
const lowest = (cols, f) => cols.reduce((a, b) => f(b) < f(a) ? b : a).s
async function sheetDoc(ctx) {
  const I = await sheetInputs(ctx)
  if (!I.doc) {
    const columns = SHEET_S.map(s => sheetColumn(I, s))
    I.doc = {tool: 'tools/anchor-measure.js', frame: 'atlas px, y down; dx is east, dy is south; box = [x0, y0, x1, y1]; s = share of today\'s footprint box', anchor: [I.a.atlasX, I.a.atlasY], ring: {at: [I.ring[0], I.ring[1]], kind: I.ring[2]},
      print_shore: I.print.ref, tiles_sha: I.model._meta.tiles_sha, built_up_r_eq_art_px: {value: I.built, cream_fraction_at_most: +BUILT_AT, from: SIM_STUDY}, harbour_mouth: HARBOUR,
      tc4: {s: TC4.s, dx: TC4.dx, dy: TC4.dy, rms: sheetChamfer(I, sheetBox(I, TC4.s, TC4.dx, TC4.dy)).art_to_print.rms, dossier_rms: TC4.rms}, today: {s: 1, dx: 0, dy: 0, rms: sheetChamfer(I, sheetBox(I, 1, 0, 0)).art_to_print.rms}, columns,
      highlighted: {coast_fit: lowest(columns, c => c.coast.art_to_print.rms), sim_fit: lowest(columns, c => Math.abs(c.sim.label_spread_ratio - 1))}}
  }
  return I.doc
}
const sheetKeys = doc => ({tc4_reproduction_abs_delta: r4(Math.abs(doc.tc4.rms - doc.tc4.dossier_rms)),
  scale_sheet: {columns: doc.columns.length, missing_measures: doc.columns.reduce((n, c) => n + SHEET_MEASURES.filter(k => { const v = at(c, k); return !(typeof v === 'boolean' || fin(v)) }).length, 0),
    highlighted: new Set(Object.values(doc.highlighted)).size, edge_hit_columns: doc.columns.filter(c => c.edge_hit).length}})
async function probeEpeshuFit(ctx) {
  if (ctx.s !== null && ctx.s !== undefined) {   // the re-fit Anchor 4o records and Anchor 4's preflight checks
    const file = path.join(ctx.root, SHEET_JSON)
    if (!fs.existsSync(file)) fail(SHEET_JSON + ' is absent: write the sheet first')
    const I = await sheetInputs(ctx), f = heldFitAt(I, ctx.s)
    return {out: {s: ctx.s, centre: [f.dx, f.dy], rms: f.c.art_to_print.rms, sheet_sha: sha(read(file)), edge_hit: f.edge_hit, ring_hold: f.ring_hold}}
  }
  const doc = await sheetDoc(ctx)
  return {out: {...sheetKeys(doc), epeshu_fit: {tc4_rms: doc.tc4.rms, today_rms: doc.today.rms, highlighted: doc.highlighted, fits: Object.fromEntries(doc.columns.map(c => [c.s.toFixed(2).replace('.', '_'), {centre: [c.best_dx, c.best_dy], rms: c.coast.art_to_print.rms, edge_hit: c.edge_hit}]))}}}
}
// words that would lean the owner toward a column
const LEANING = /\b(?:prefer\w*|recommend\w*|suggest\w*|advis\w*|favou?r\w*|best|better|worse|worst|optim\w*|ideal\w*|superior|inferior|should|winner|wins|good|bad|clearly|strong\w*|weak\w*)\b/gi
const lintSheet = s => { const hits = s.match(LEANING) || []; return {preference_words: hits.length, hits} }
const signed = v => (v > 0 ? '+' : '') + v
const span = v => Math.min(...v) + ' to ' + Math.max(...v)
function sheetMd(doc) {
  const C = doc.columns, mark = c => [c.s === doc.highlighted.coast_fit ? 'coast fit' : '', c.s === doc.highlighted.sim_fit ? 'sim fit' : ''].filter(Boolean).join(', ')
  const row = (name, f) => '| ' + name + ' | ' + C.map(f).join(' | ') + ' |'
  const three = (o, k) => o[k].rms + ' / ' + o[k].p95 + ' / ' + o[k].max
  const pair = (a, b) => a + ' -> ' + b
  const off = o => signed(o.dx) + ', ' + signed(o.dy) + ' (' + o.dist + ')'
  return ['# Epēshu scale sheet', '',
    'The Epēshu city chart laid over the atlas at nine shares of today\'s footprint box (1.00 is today\'s box, about 48.5 by 52 atlas px).',
    'Each column moves the chart by whole atlas pixels, without turning or warping it, to where its coast lies closest to the atlas coast (chart to atlas, rms). The atlas and Epēshu\'s anchor do not move. The owner picks the column.',
    'That search moves the columns ' + span(C.map(c => c.best_dy)) + ' atlas px south and ' + span(C.map(c => c.best_dx)) + ' atlas px east of the anchor (a negative figure is north or west); the ring distances in the table follow from it.', '',
    '![Three placements, each as a swipe at z7.3 and as the atlas coast over the chart at z9](../evidence/epeshu-scale-options.jpg)', '',
    'Offsets are atlas px from the anchor (east, south). Coast figures are rms / p95 / max. Two columns are marked: the coast fit (closest coast) and the sim fit (the sim\'s labels spread most like the chart\'s).', '',
    '| measure | ' + C.map(c => c.s.toFixed(2)).join(' | ') + ' |',
    '|---|' + C.map(() => '---').join('|') + '|',
    row('marked', c => mark(c) || ' '),
    row('centre offset E, S', c => signed(c.best_dx) + ', ' + signed(c.best_dy)),
    row('search window E; S', c => c.grid.dx.join('..') + '; ' + c.grid.dy.join('..')),
    row('edge hit (offset on the window\'s edge)', c => c.edge_hit ? 'YES ' + c.edge_sides.join('') : 'no'),
    row('coast, chart to atlas (atlas px)', c => three(c.coast, 'art_to_print')),
    row('coast, atlas to chart (atlas px)', c => three(c.coast, 'print_to_art')),
    row('chart to atlas, screen px at z7.3', c => three(c.coast_screen_px.z7_3, 'art_to_print')),
    row('atlas to chart, screen px at z7.3', c => three(c.coast_screen_px.z7_3, 'print_to_art')),
    row('chart to atlas, screen px at z_native', c => three(c.coast_screen_px.z_native, 'art_to_print')),
    row('atlas to chart, screen px at z_native', c => three(c.coast_screen_px.z_native, 'print_to_art')),
    row('chart land over atlas sea (atlas px2), before -> after clip and fill', c => pair(c.seam.before.band1_land_over_sea, c.seam.after.band1_land_over_sea)),
    row('chart sea over atlas land (atlas px2), before -> after clip and fill', c => pair(c.seam.before.band2_sea_over_land, c.seam.after.band2_sea_over_land)),
    row('clip ring: tolerance (atlas px), vertices', c => c.seam.clip_dp + ', ' + c.seam.ring_vertices),
    row('sim label spread over chart label spread', c => c.sim.label_spread_ratio),
    row('the same without the Fairy Arch', c => c.sim.label_spread_ratio_without_fairy_arch),
    row('chart built-up radius over sim disc radius', c => c.sim.built_up_over_disc),
    row('Epēshīn Forum from the printed ring: E, S (distance)', c => off(c.forum_to_ring)),
    row('harbour mouth from the printed ring: E, S (distance)', c => off(c.harbour_mouth_to_ring)),
    row('chart points moved from today: median / max', c => c.poi_displacement.median + ' / ' + c.poi_displacement.max),
    row('z_native (zoom where the chart is shown pixel for pixel)', c => c.z_native),
    row('chart texels per device px at the fly landing, iPhone 13', c => c.texels_per_device_px_iphone13), '',
    '## How the figures are read', '',
    '- Atlas coast: the sea of the z5 tiles round the anchor, by the rule the atlas uses for its town plans. Chart coast: the sea colour of the city chart, its largest body.',
    '- Seam: land and sea that disagree inside the chart\'s box. After clip and fill, the chart is cut to the land both share and the atlas sea is painted under it.',
    '- Sim labels: the hand-placed names of the simulation, matched by name with the chart\'s numbered points. Built-up radius: from `' + SIM_STUDY + '`.',
    '- Printed ring: ' + doc.ring.kind + ' ring at atlas ' + doc.ring.at.join(', ') + '. Harbour mouth: ' + doc.harbour_mouth + '.',
    '- Check against the research figure: at ' + doc.tc4.s.toFixed(2) + ' with the centre ' + doc.tc4.dx + ' px east the coast rms reads ' + doc.tc4.rms + ' (research: ' + doc.tc4.dossier_rms + '). Today\'s box reads ' + doc.today.rms + '.', ''].join('\n')
}
const PANEL = {w: 500, h: 520, bar: 40, zSwipe: 7.3, zCoast: 9}
async function sheetJpg(ctx, doc) {   // drawn on a canvas from the tiles and the chart themselves: no app page, so no fade or timer in the pixels
  const I = await sheetInputs(ctx), cols = [0.6, 0.8, 1].map(s => doc.columns.find(c => c.s === s))
  const b = cols[1].box, focus = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]   // one view for every column, on the middle placement
  const near = I.print.pts.filter(p => Math.hypot(p[0] - focus[0], p[1] - focus[1]) <= 16)
  if (!near.length) fail('no atlas coast within 16 px of the middle placement')
  const half = v => Math.round(v * 2) / 2, coastAt = [0, 1].map(i => half(near.reduce((s, p) => s + p[i], 0) / near.length))
  const W = I.W, m = W.waterMask, segs = []
  for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
    const i = y * W.w + x, X = (W.x0 + x) / 2, Y = (W.y0 + y) / 2
    if (x < W.w - 1 && m[i] !== m[i + 1]) segs.push([X + 0.5, Y, X + 0.5, Y + 0.5])
    if (y < W.h - 1 && m[i] !== m[i + W.w]) segs.push([X, Y + 0.5, X + 0.5, Y + 0.5])
  }
  const title = c => c.s.toFixed(2) + '   E ' + signed(c.best_dx) + ', S ' + signed(c.best_dy) + '   coast rms ' + c.coast.art_to_print.rms + '   edge hit: ' + (c.edge_hit ? 'YES' : 'no')
  const marked = c => [c.s === doc.highlighted.coast_fit ? 'coast fit' : '', c.s === doc.highlighted.sim_fit ? 'sim fit' : ''].filter(Boolean).join(', ')
  const panels = cols.map(c => ({box: c.box, title: title(c), marked: marked(c)}))
  await decode(ctx, [])
  const got = await ctx.env.decoder.evaluate(async ([panels, P, chart, focus, coastAt, segs, max]) => {
    const bitmap = async u => { const r = await fetch(u); return r.ok ? createImageBitmap(await r.blob()) : null }
    const art = await bitmap(chart), tiles = new Map()
    const cv = new OffscreenCanvas(P.w * panels.length, (P.h + P.bar) * 2), g = cv.getContext('2d', {willReadFrequently: true})
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, cv.width, cv.height)
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
    for (let col = 0; col < panels.length; col++) for (let row = 0; row < 2; row++) {
      const p = panels[col], k = Math.pow(2, (row ? P.zCoast : P.zSwipe) - 4), c = row ? coastAt : focus, ox = c[0] - P.w / 2 / k, oy = c[1] - P.h / 2 / k
      const X = col * P.w, Y = row * (P.h + P.bar), top = Y + P.bar
      g.save(); g.beginPath(); g.rect(X, top, P.w, P.h); g.clip()
      g.fillStyle = 'rgb(198,178,128)'; g.fillRect(X, top, P.w, P.h)
      for (let tx = Math.floor(ox / 128); tx <= Math.floor((ox + P.w / k) / 128); tx++) for (let ty = Math.floor(oy / 128); ty <= Math.floor((oy + P.h / k) / 128); ty++) {
        const u = '/maps-site/tiles/5/' + tx + '/' + ty + '.jpg'
        if (!tiles.has(u)) tiles.set(u, await bitmap(u))
        if (tiles.get(u)) g.drawImage(tiles.get(u), X + (tx * 128 - ox) * k, top + (ty * 128 - oy) * k, 128 * k, 128 * k)
      }
      const [x0, y0, x1, y1] = p.box
      g.save()
      if (!row) { g.beginPath(); g.rect(X, top, P.w, P.h / 2); g.clip() }
      g.drawImage(art, X + (x0 - ox) * k, top + (y0 - oy) * k, (x1 - x0) * k, (y1 - y0) * k)
      g.restore()
      if (row) {
        g.strokeStyle = '#b0122a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath()
        for (const s of segs) { g.moveTo(X + (s[0] - ox) * k, top + (s[1] - oy) * k); g.lineTo(X + (s[2] - ox) * k, top + (s[3] - oy) * k) }
        g.stroke()
      } else { g.strokeStyle = '#b0122a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, top + P.h / 2); g.lineTo(X + P.w, top + P.h / 2); g.stroke() }
      g.restore()
      g.fillStyle = '#2b2118'; g.font = 'bold 15px sans-serif'; g.fillText(p.title, X + 8, Y + 17)
      g.font = '13px sans-serif'
      g.fillText((row ? 'atlas coast in red over the chart, z9' : 'swipe at z7.3: chart above the line, atlas below') + (p.marked ? '   [' + p.marked + ']' : ''), X + 8, Y + 34)
      g.strokeStyle = '#2b2118'; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, P.w - 1, P.h + P.bar - 1)
    }
    for (let q = 86; q >= 30; q -= 4) {
      const bytes = new Uint8Array(await (await cv.convertToBlob({type: 'image/jpeg', quality: q / 100})).arrayBuffer())
      if (bytes.length > max) continue
      let s = ''
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768))
      return btoa(s)
    }
    return null
  }, [panels, PANEL, '/' + CHARTS['Epēshu'].file, focus, coastAt, segs, JPG_MAX])
  if (!got) fail('the composite does not fit in ' + JPG_MAX + ' bytes')
  return Buffer.from(got, 'base64')
}

// ---------------------------------------------------------------- timing probes (AN25: advisory, under "timing", never compared or gated)
const pageLongTasks = () => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(e.duration) }).observe({type: 'longtask'}) }
const longStats = d => ({count: d.length, total_ms: Math.round(d.reduce((s, v) => s + v, 0)), max_ms: Math.round(Math.max(0, ...d))})
async function rawPage(ctx, profile, opt, fn) {   // the real clock: no virtual time in a timing run
  const P = await M.openPage(ctx.env, profile, 'atlas', {profile: M.PROFILES[profile], hw: 8, mem: 8, sw: 'block', ...opt})
  P.page.setDefaultTimeout(600000)
  try { return await fn(P) } finally { await P.close() }
}
async function atlasUp(ctx, P) {
  await P.page.goto(ctx.env.server.origin + '/maps-site/?v=am', {waitUntil: 'load', timeout: 600000})
  await P.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, {timeout: 600000})
  await P.page.evaluate(() => { const c = window.ATLAS.contents; if (c && c.close) c.close() })
}
async function probeP10(ctx) {   // generation long tasks on a pinch onto an ungenerated town, and the chart's arrival on a slow line
  const by = {}
  for (const profile of ['pixel7', 'iphone13']) {
    const gen = await rawPage(ctx, profile, {cpu: 4}, async P => {
      await atlasUp(ctx, P)
      await P.page.evaluate(pageLongTasks)
      const r = await P.page.evaluate(async ([k, nz]) => {
        const A = window.ATLAS, map = A.map, a = A.cityAnchors[k], to = map.unproject([a.atlasX, a.atlasY], nz), wait = ms => new Promise(r => setTimeout(r, ms))
        map.setView(to, 5, {animate: false})   // below the zoom that pre-bakes a plan: the descent is the first ask
        await wait(2000)
        const before = !!A.cityReg[k]
        window.__lt.length = 0
        const t0 = performance.now()
        map.flyTo(to, 9, {duration: 1.5})
        while (!A.cityReg[k] && performance.now() - t0 < 60000) await wait(100)
        const planMs = A.cityReg[k] ? Math.round(performance.now() - t0) : null
        await wait(4000)
        return {generated_before: before, plan_ms: planMs, long: window.__lt.slice()}
      }, ['Sokundo', NZ])
      return {town: 'Sokundo', generated_before: r.generated_before, plan_ms: r.plan_ms, longtasks: longStats(r.long)}
    })
    const chart = await rawPage(ctx, profile, {cpu: 4, throttle: 'slow4g'}, async P => {
      await atlasUp(ctx, P)
      return P.page.evaluate(async () => {
        const A = window.ATLAS, t0 = performance.now(), seen = {}
        A.descend('Epēshu')
        while (!seen.full && performance.now() - t0 < 180000) {
          const img = [...document.querySelectorAll('.leaflet-pCity-pane img')].find(i => i.complete && i.naturalWidth && /overlay-Epeshu/.test(i.src))
          if (img) {
            const at = {load_ms: Math.round(performance.now() - t0), zoom: Math.round(A.map.getZoom() * 100) / 100, width: img.naturalWidth}
            seen.first = seen.first || at
            if (img.naturalWidth > 1000) seen.full = at
          }
          await new Promise(r => setTimeout(r, 100))
        }
        return {first: seen.first || null, full: seen.full || null}
      })
    })
    by[profile] = {generation: gen, chart_on_slow_4g: chart}
  }
  if (ctx.probeMode) handDown(ctx.root, P10_ROW)
  return {out: {timing: {P10: by}}}
}
const P11_PAGE = `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#m{margin:0;height:100%}</style>
<div id="m"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>
window.__lt=[];new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__lt.push(e.duration);});}).observe({type:'longtask'});
window.run=async function(n,kind,smooth){
var map=L.map('m',{crs:L.CRS.Simple,zoomSnap:0,minZoom:-4,maxZoom:11,attributionControl:false});map.createPane('pCity').style.zIndex=450;
var ren=kind==='canvas'?L.canvas({pane:'pCity',padding:.5}):L.svg({pane:'pCity',padding:.5}),s=1;
function rnd(){s=s*48271%2147483647;return s/2147483647;}
function px(x,y){return map.unproject([x,y],4);}
var classes=[[],[],[],[]],ink=['#c77b4e','#f0ead2','#7fa3a0','#5f7148'];
for(var i=0;i<n;i++){var x=1210+rnd()*52,y=1389+rnd()*52,w=.15+rnd()*.4,h=.15+rnd()*.4;classes[i%4].push([[px(x,y),px(x+w,y),px(x+w,y+h),px(x,y+h)]]);}
map.setView(px(1236,1415),6,{animate:false});
var t0=performance.now();classes.forEach(function(c,i){L.polygon(c,{renderer:ren,stroke:false,fillColor:ink[i],fillOpacity:1,smoothFactor:smooth,interactive:false}).addTo(map);});
function frame(){return new Promise(function(r){requestAnimationFrame(r);});}
await frame();await frame();var build=performance.now()-t0;
window.__lt.length=0;var gaps=[],last=performance.now(),on=true;
(function tick(){requestAnimationFrame(function(t){gaps.push(t-last);last=t;if(on)tick();});})();
var landed=new Promise(function(r){map.once('moveend',r);setTimeout(r,30000);});map.flyTo(px(1236,1415),9.4,{duration:1.2});await landed;
for(var z=9.2;z>=6;z-=.2){map.setZoom(z,{animate:false});await frame();}
on=false;var out={build_ms:Math.round(build),frames:gaps.length,frame_ms_max:Math.round(Math.max.apply(null,[0].concat(gaps))),long:window.__lt.slice()};map.remove();return out;};
</script>
`
const P11_N = [300, 1000, 2100, 3000, 7758]   // four vertices each: the last is the largest city the research counted, about 30k vertices
async function probeP11(ctx) {   // synthetic vector cities on a throwaway Leaflet page: SVG merged by class against a canvas in pCity
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'am-p11-')), by = {}
  writeFile(path.join(tmp, 'maps-site/p11.html'), P11_PAGE)
  try {
    await onTree(ctx, tmp, async c => {
      for (const [profile, cpu] of [['iphone13', 4], ['pixel7', 4], ['desktop', 1]]) await rawPage(c, profile, {cpu}, async P => {
        await P.page.goto(c.env.server.origin + '/maps-site/p11.html', {waitUntil: 'load'})
        by[profile] = {}
        for (const n of P11_N) for (const kind of ['svg', 'canvas']) for (const smooth of [0, 1]) {
          const r = await P.page.evaluate(([n, k, s]) => window.run(n, k, s), [n, kind, smooth])
          by[profile][n + '_' + kind + (smooth ? '' : '_sf0')] = {build_ms: r.build_ms, frames: r.frames, frame_ms_max: r.frame_ms_max, longtasks: longStats(r.long)}
        }
      })
    })
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  return {out: {timing: {P11: by}}}
}
const P17_PAGE = 'prototypes/epeshu-chart.html'
async function probeP17(ctx) {   // the chart-conditioned build of the prototype, five builds a run
  const by = {}
  if (!fs.existsSync(path.join(ctx.root, P17_PAGE))) {   // the build's fresh-copy --write holds no prototypes/; timing only, so a capture says it did not run
    if (ctx.probeMode) fail('--probe P17: the tree has no ' + P17_PAGE)
    return {out: {timing: {P17: {not_run: 'the tree has no ' + P17_PAGE}}}}
  }
  for (const profile of ['pixel7', 'iphone13']) for (const cpu of [1, 4]) await rawPage(ctx, profile, {cpu}, async P => {
    await P.page.goto(ctx.env.server.origin + '/' + P17_PAGE, {waitUntil: 'load', timeout: 600000})
    await P.page.waitForFunction(() => window.PROTO && window.PROTO.ready, null, {timeout: 600000})
    await P.page.evaluate(pageLongTasks)
    const r = await P.page.evaluate(async () => {
      const ms = []
      for (let i = 0; i < 5; i++) { const t0 = performance.now(); window.PROTO.build(); ms.push(Math.round(performance.now() - t0)); await new Promise(r => setTimeout(r, 200)) }
      return {ms, long: window.__lt.slice()}
    })
    by[profile + (cpu > 1 ? '_cpu4' : '')] = {build_ms: r.ms, median_ms: r.ms.slice().sort((a, b) => a - b)[2], longtasks: longStats(r.long)}
  })
  return {out: {timing: {P17: by}}}
}

// ---------------------------------------------------------------- frame-seam and frame-cost (AFP-U1): straight hard frame seams of the DM charts over print land
const FRAME_CITIES = [['Epēshu', 'epeshu', 8.69, [1236.1, 1415]], ['Summarch', 'summarch', 8.3, [542, 45]]]   // Z_FLAG and the POLISH view
const FRAME_D = 2.6, FRAME_DEN = 60, FRAME_HOLD = 0.36, FRAME_SIDE = 0.12, FRAME_STEP = 0.8, FRAME_EDGES = ['T', 'B', 'L', 'R']
const FRAME_STATES = ['off', 'flatK', 'flatW', 'flatbareK', 'flatbareW'], FRAME_CTL = ['ctlRK', 'ctlRW', 'ctlIK', 'ctlIW'], FRAME_KEEP = ['on', 'bare']
const FRAME_PER = ['max_straight_run_px', 'bare_max_straight_run_px', 'table_max_straight_run_px', 'night_max_straight_run_px', 'hard_share_pct', 'coverage_missing_px', 'unmasked_layers',
  'keep_changed_px', 'keep_px_measured', 'feather_changed_px', 'band_px_measured', 'interior_changed_px', 'interior_px_measured', 'sea_px', 'control_ramp_run_px', 'control_inset_run_px']
const FRAME_KEYS = ['frame.views_without_chart', 'frame.epeshu.table_chart_layers', 'frame.epeshu.table_clip_layers_unpicked'].concat(FRAME_CITIES.flatMap(([, c]) => FRAME_PER.map(k => 'frame.' + c + '.' + k)))
const zLabel = z => 'z' + String(r2(z)).replace('.', '_')
const frameSeries = (zf, zn) => [
  {name: 'base', table: false, night: false, at: {desktop: [7.3, 8, zf, zn], iphone13: [7.3, 8, zf, zn]}},
  {name: 'table', table: true, night: false, at: {desktop: [7.3, zf, zn], iphone13: [zf]}},
  {name: 'night', table: false, night: true, at: {desktop: [zf]}},
  {name: 'night_table', table: true, night: true, at: {desktop: [zf]}}]
// the first d in [-1, W - 2] where a rises by 0.6 over three px, when a reaches 0.5 somewhere in [0, W]; a[d + 2] holds depth d
function frameHard(a, W) {
  let top = 0
  for (let d = 0; d <= W; d++) top = Math.max(top, a[d + 2])
  if (top < 0.5) return null
  for (let d = -1; d <= W - 2; d++) if (a[d + 4] - a[d + 1] >= 0.6) return d
  return null
}
// S[d + 2] = channel sums [off, flatK, flatW, flatbareK, flatbareW, then more flat K/W pairs] at d = -2..W; per pixel the pair with the larger
// denominator (K against black, W against white) cancels the under; alpha_eff = flat / bare coverage, beta = bare coverage / its value at W.
function frameProfile(S, W) {
  const n = W + 3, pairs = 1 + (S[0].length - 5) / 2, den = new Array(n), ref = new Array(n), flat = Array.from({length: pairs}, () => new Array(n))
  for (let i = 0; i < n; i++) {
    const s = S[i], o = s[0], k = o - s[3], w = s[4] - o, K = Math.abs(k) >= Math.abs(w)
    if (i >= 3 && Math.max(Math.abs(k), Math.abs(w)) < FRAME_DEN) return null
    den[i] = K ? k : w; ref[i] = K ? o : 765 - o
    for (let p = 0; p < pairs; p++) { const j = p ? 3 + 2 * p : 1; flat[p][i] = K ? o - s[j] : s[j + 1] - o }
  }
  const cov = i => ref[i] > 0 ? den[i] / ref[i] : 0, top = cov(n - 1)
  return {h: flat.map(f => frameHard(f.map((v, i) => i < 2 || Math.abs(den[i]) < FRAME_DEN ? 0 : v / den[i]), W)), hb: frameHard(den.map((v, i) => i < 2 || !top ? 0 : cov(i) / top), W)}
}
// the longest stretch of consecutive kept, measured, hard samples of one edge whose h stays within 3
function frameRuns(line, get) {
  const h = line.map(s => s.st === 'kept' && s.r ? get(s.r) : null)
  let best = 0, at = -1
  for (let i = 0; i < h.length;) {
    if (h[i] === null) { i++; continue }
    let j = i
    while (j < h.length && h[j] !== null) j++
    const mx = [], mn = []
    for (let k = i, lo = i; k < j; k++) {
      while (mx.length && h[mx[mx.length - 1]] <= h[k]) mx.pop()
      while (mn.length && h[mn[mn.length - 1]] >= h[k]) mn.pop()
      mx.push(k); mn.push(k)
      while (h[mx[0]] - h[mn[0]] > 3) { lo++; if (mx[0] < lo) mx.shift(); if (mn[0] < lo) mn.shift() }
      if (k - lo + 1 > best) { best = k - lo + 1; at = lo }
    }
    i = j
  }
  return {run: best, at}
}
function frameCount(lines, get) {
  const c = {kept: 0, held: 0, sea: 0, clipped: 0, measured: 0, hard: 0}
  for (const l of lines) for (const s of l) { c[s.st]++; if (s.st === 'kept' && s.r) { c.measured++; if (get(s.r) !== null) c.hard++ } }
  return {...c, missing: c.kept - c.measured}
}
const frameShare = c => c.measured ? Math.round(c.hard / c.measured * 1000) / 10 : null
const frameTake = (line, i, r) => { if (!r || line[i].r) return 0; line[i].r = r; return 1 }   // stitched: the first view that measures a grid point keeps it
// the flat shots a chart of coverage cov(d) under masks alphas(d) leaves over a grey under(d), rounded as a screenshot is
function frameSynth(W, under, cov, ...alphas) {
  const S = []
  for (let d = -2; d <= W; d++) {
    const U = under(d), c = d < 0 ? 0 : cov(d), row = [3 * U, 0, 0, 3 * Math.round(U * (1 - c)), 3 * Math.round(U + (255 - U) * c)]
    alphas.forEach((al, p) => { const a = d < 0 ? 0 : al(d), j = p ? 3 + 2 * p : 1; row[j] = 3 * Math.round(U * (1 - c * a)); row[j + 1] = 3 * Math.round(U + (255 - U) * c * a) })
    S.push(row)
  }
  return S
}
// keep shapes, held by the seam rule and counted by the keep/band split alike: the trace-masks legend, the compass as its inscribed ellipse,
// and discs of the badge r + 40 poiRef px at the registered POIs (not the badge centres, up to 32 trace px off), in atlas px
function frameGeom(box, clip, water, trace, pois, poiRef) {
  const [x0, y0, x1, y1] = box, fx = (x1 - x0) / trace.size[0], fy = (y1 - y0) / trace.size[1], shapes = [{rect: [x0 + trace.legend.x0 * fx, y0 + trace.legend.y0 * fy, x0 + trace.legend.x1 * fx, y0 + trace.legend.y1 * fy]}]
  const c = trace.compass
  if (c) shapes.push({ell: [x0 + (c.x0 + c.x1) / 2 * fx, y0 + (c.y0 + c.y1) / 2 * fy, (c.x1 - c.x0) / 2 * fx, (c.y1 - c.y0) / 2 * fy]})
  const r = Math.max(...trace.badges.map(b => b.r)), gx = (x1 - x0) / poiRef.w, gy = (y1 - y0) / poiRef.h
  const keep = shapes.concat(pois.map(([x, y]) => ({ell: [x0 + x * gx, y0 + y * gy, (r + 40) * gx, (r + 40) * gy]})))
  return {box, poly: clip && placeUV(clip, box), water, keep, hold: keep}
}
const inShape = (s, x, y, g) => s.rect ? x >= s.rect[0] - g && x <= s.rect[2] + g && y >= s.rect[1] - g && y <= s.rect[3] + g
  : s.ell[2] + g > 0 && s.ell[3] + g > 0 && ((x - s.ell[0]) / (s.ell[2] + g)) ** 2 + ((y - s.ell[1]) / (s.ell[3] + g)) ** 2 <= 1
const frameEdge = (box, e) => ({T: [box[0], box[2], t => [t, box[1]], [0, 1]], B: [box[0], box[2], t => [t, box[3]], [0, -1]],
  L: [box[1], box[3], t => [box[0], t], [1, 0]], R: [box[1], box[3], t => [box[2], t], [-1, 0]]})[e]
// s = CSS px per atlas px at the rung: past s = 10 the profile's first px (d = 1, its centre 0.5 to 1.5 CSS px in) lies shallower than 0.05 atlas px,
// so the clip is also read at those px centres, else a coast that meets the frame within 0.05 leaves a kept sample no view can measure
function frameStatus(g, e, t, s) {   // clipped, sea, held, in that order, else kept
  const [, , at, [nx, ny]] = frameEdge(g.box, e), [px, py] = at(t), p = d => [px + nx * d, py + ny * d]
  if (g.poly) for (let k = 1; k <= 52; k++) { const q = p(k * 0.05); if (!inPoly(q[0], q[1], g.poly)) return 'clipped' }
  if (g.poly) for (let d = 0.5; d / s < 0.05; d += 0.5) { const q = p(d / s); if (!inPoly(q[0], q[1], g.poly)) return 'clipped' }
  const o = p(-0.25)
  if (winAt(g.water, g.water.waterMask, o[0], o[1])) return 'sea'
  for (let k = -1; k <= 52; k++) { const q = p(k * 0.05); if (g.hold.some(s => inShape(s, q[0], q[1], FRAME_HOLD))) return 'held' }
  return 'kept'
}
function frameGrid(g, z) {   // one sample a CSS px at the rung, on one atlas-anchored grid per edge
  const s = Math.pow(2, z - NZ), out = {}
  for (const e of FRAME_EDGES) {
    const [a, b] = frameEdge(g.box, e)
    out[e] = Array.from({length: Math.floor((b - a) * s)}, (_, i) => { const t = a + (i + 0.5) / s; return {t, st: frameStatus(g, e, t, s), r: null} })
  }
  return out
}
const central = rect => { const [l, t, r, b] = rect, dx = 0.05 * (r - l), dy = 0.05 * (b - t); return [l + dx, t + dy, r - dx, b - dy] }
// every unmeasured kept sample whose whole profile lies in the central 90 % of the map; imgs in FRAME_STATES order, then the control pairs
function frameRead(g, grid, v, imgs, rect, W) {
  const [cl, ct, cr, cb] = central(rect), w = imgs[0].w, ins = ([x, y]) => x >= cl && x + 1 <= cr && y >= ct && y + 1 <= cb
  let got = 0, occluded = 0
  for (const e of FRAME_EDGES) {
    const [, , at, [nx, ny]] = frameEdge(g.box, e), line = grid[e]
    for (let i = 0; i < line.length; i++) {
      if (line[i].st !== 'kept' || line[i].r) continue
      const [px, py] = at(line[i].t), X = Math.floor(v.origin[0] + px * v.scale), Y = Math.floor(v.origin[1] + py * v.scale), pix = d => [X + nx * d, Y + ny * d]
      if (!ins(pix(-2)) || !ins(pix(W))) continue
      const S = []
      for (let d = -2; d <= W; d++) { const [x, y] = pix(d), o = (y * w + x) * 4; S.push(imgs.map(im => im.data[o] + im.data[o + 1] + im.data[o + 2])) }
      if (frameTake(line, i, frameProfile(S, W))) got++; else occluded++
    }
  }
  return [got, occluded]
}
// on against bare inside the box: the eroded keep shapes and the band within 2.6 atlas px of the frame, and the interior; a pixel is read by the
// first view of its rung whose central 90 % holds it
function frameKeepPx(g, v, on, bare, rect, acc) {
  const [cl, ct, cr, cb] = central(rect), S = v.scale, [ox, oy] = v.origin, [x0, y0, x1, y1] = g.box, er = -Math.max(2 / S, 1 / 12), w = on.w
  const A = [(cl - ox) / S, (ct - oy) / S, (cr - ox) / S, (cb - oy) / S], X1 = Math.min(cr, ox + x1 * S + 1, w), Y1 = Math.min(cb, oy + y1 * S + 1, on.h)
  for (let y = Math.max(0, Math.ceil(ct), Math.floor(oy + y0 * S)); y + 1 <= Y1; y++) for (let x = Math.max(0, Math.ceil(cl), Math.floor(ox + x0 * S)); x + 1 <= X1; x++) {
    const ax = (x + 0.5 - ox) / S, ay = (y + 0.5 - oy) / S
    if (ax < x0 || ax >= x1 || ay < y0 || ay >= y1 || acc.seen.some(q => ax >= q[0] && ax < q[2] && ay >= q[1] && ay < q[3])) continue
    const o = (y * w + x) * 4, moved = Math.max(Math.abs(on.data[o] - bare.data[o]), Math.abs(on.data[o + 1] - bare.data[o + 1]), Math.abs(on.data[o + 2] - bare.data[o + 2])) > 8
    const cls = Math.min(ax - x0, x1 - ax, ay - y0, y1 - ay) > FRAME_D ? 'interior' : g.keep.some(s => inShape(s, ax, ay, er)) ? 'keep' : 'band'
    acc[cls]++
    if (moved) acc[cls + '_changed']++
  }
  acc.seen.push(A)
}
// page side: pick the chart layers (mode pick), build a control mask (mode ctl), or set one state (mode set); every set first restores the last
async function pageFrame([mode, a]) {
  const F = window.__amF || (window.__amF = {saved: new Map(), css: null, ctl: {}})
  const PANES = ['.leaflet-pCity-pane', '.leaflet-pFilCityPool-pane', '.leaflet-pFilCity-pane']
  const PROPS = ['filter', 'maskImage', 'webkitMaskImage', 'maskSize', 'webkitMaskSize', 'maskPosition', 'webkitMaskPosition', 'maskRepeat', 'webkitMaskRepeat']
  for (const [e, v] of F.saved) PROPS.forEach((p, i) => { e.style[p] = v[i] })
  F.saved.clear()
  if (F.css) F.css.textContent = ''
  document.querySelectorAll('[data-am-up]').forEach(e => e.removeAttribute('data-am-up'))
  if (mode === 'pick') {
    document.querySelectorAll('[data-am-chart],[data-am-keep]').forEach(e => { e.removeAttribute('data-am-chart'); e.removeAttribute('data-am-keep') })
    const [l, t, r, b] = a, pc = document.querySelector(PANES[0]), fil = []
    const img = pc ? [...pc.children].filter(e => /^(IMG|CANVAS)$/.test(e.tagName) && (q => q.right > l && q.left < r && q.bottom > t && q.top < b)(e.getBoundingClientRect())) : []
    for (const s of PANES.slice(1)) for (const g of document.querySelectorAll(s + ' div.fil-g')) for (const e of g.children) {
      const q = e.getBoundingClientRect()
      if (Math.abs(q.left - l) <= 1 && Math.abs(q.top - t) <= 1 && Math.abs(q.right - r) <= 1 && Math.abs(q.bottom - b) <= 1) { fil.push(e); g.setAttribute('data-am-keep', '') }
    }
    img.concat(fil).forEach(e => e.setAttribute('data-am-chart', ''))
    const clip = img.length ? img[0].style.clipPath : '', none = v => !v || v === 'none'
    return {table: fil.length, unpicked: clip ? PANES.slice(1).flatMap(s => [...document.querySelectorAll(s + ' *')]).filter(e => e.style && e.style.clipPath === clip && !e.hasAttribute('data-am-chart')).length : 0,
      unmasked: img.concat(fil).filter(e => { const c = getComputedStyle(e); return none(c.getPropertyValue('mask-image')) && none(c.getPropertyValue('-webkit-mask-image')) }).length}
  }
  if (mode === 'ctl') {   // R: a smoothstep over the first 1.5 atlas px of every edge; I: 0 within 0.4 atlas px of any edge, 1 beyond; 12 texels an atlas px
    const [kind, fw, fh] = a, key = kind + fw + 'x' + fh
    if (!F.ctl[key]) {
      const mw = Math.ceil(fw * 12), mh = Math.ceil(fh * 12), c = document.createElement('canvas'), sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
      c.width = mw; c.height = mh
      const g = c.getContext('2d'), im = g.createImageData(mw, mh)
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
        const u = (i + 0.5) * fw / mw, v = (j + 0.5) * fh / mh, d = [u, fw - u, v, fh - v]
        im.data[(j * mw + i) * 4 + 3] = Math.round(255 * (kind === 'R' ? d.reduce((p, x) => p * sm(x / 1.5), 1) : d.every(x => x >= 0.4) ? 1 : 0))
      }
      g.putImageData(im, 0, 0)
      F.ctl[key] = c.toDataURL('image/png')
    }
    return key
  }
  const st = a.st, hide = []
  if (st !== 'restore') {
    document.querySelectorAll('.leaflet-map-pane > .leaflet-pane').forEach(p => { if (+getComputedStyle(p).zIndex > 452) p.setAttribute('data-am-up', '') })
    hide.push('[data-am-up]')
    if (st === 'off') hide.push(...PANES, '.chart-feather')
    if (/^(flat|ctl)/.test(st)) hide.push(...PANES.map(s => s + ' > :not([data-am-chart]):not([data-am-keep])'), '.fil-g[data-am-keep] > :not([data-am-chart])', '.chart-feather')
    if (st === 'bare') hide.push('.chart-feather')
    for (const e of document.querySelectorAll('[data-am-chart]')) {
      F.saved.set(e, PROPS.map(p => e.style[p]))
      if (/K$/.test(st)) e.style.filter = 'brightness(0)'
      if (/W$/.test(st)) e.style.filter = 'brightness(0) invert(1)'
      if (/^flatbare/.test(st) || st === 'bare') e.style.maskImage = e.style.webkitMaskImage = 'none'
      if (/^ctl/.test(st)) {
        const q = e.getBoundingClientRect(), [l, t, r, b] = a.box
        e.style.maskImage = e.style.webkitMaskImage = 'url("' + F.ctl[a.ctl[st[3]]] + '")'
        e.style.maskSize = e.style.webkitMaskSize = (r - l) + 'px ' + (b - t) + 'px'
        e.style.maskPosition = e.style.webkitMaskPosition = (l - q.left) + 'px ' + (t - q.top) + 'px'
        e.style.maskRepeat = e.style.webkitMaskRepeat = 'no-repeat'
      }
    }
  }
  if (hide.length) { F.css = F.css || document.head.appendChild(document.createElement('style')); F.css.textContent = hide.map(s => s + ',' + s + ' *').join(',') + '{visibility:hidden!important}' }
  const urls = new Set()
  for (const e of document.querySelectorAll(PANES.map(s => s + ' > *').concat(['.fil-g > *', '.chart-feather']).join(','))) {
    const c = getComputedStyle(e)
    for (const p of ['mask-image', '-webkit-mask-image']) { const m = /url\("?(data:[^")]+)"?\)/.exec(c.getPropertyValue(p) || ''); if (m) urls.add(m[1]) }
  }
  await Promise.all([...urls].map(u => { const i = new Image(); i.src = u; return i.decode().catch(() => 0) }))
  window.__vc.pump(2)
  return urls.size
}
async function frameSet(P, st, box, ctl) {
  await P.page.evaluate(pageFrame, ['set', {st, box: box || null, ctl: ctl || null}])
  await settle(P, 300)
}
async function frameWait(P, name, table) {   // the sampled hue, the table map's data and queue, and the feather's queue, then a settled page
  if (!await P.page.evaluate(pageGen, name)) fail('the ' + name + ' chart never took its sampled hue')
  await P.page.evaluate(() => window.__am.filData())
  for (let i = 0; ; i++) {
    if (!await P.page.evaluate(t => (t ? window.__am.filBusy() : 0) + window.__am.frameBusy(), table)) break
    if (i >= 1200) fail('the table map or the frame feather never drained its queue')
    await sleep(100)
  }
  await settle(P)
}
const screenBox = (v, b) => [v.origin[0] + b[0] * v.scale, v.origin[1] + b[1] * v.scale, v.origin[0] + b[2] * v.scale, v.origin[1] + b[3] * v.scale]
async function probeFrameSeam(ctx) {
  const model = await printModel(ctx), trace = readJson(path.join(ctx.root, 'docs/anchor/data/trace-masks.json')), shots = {}
  const C = Object.fromEntries(FRAME_CITIES.map(([, c]) => [c, {walks: [], unmasked: 0, table: 0, unpicked: 0, empty: 0, keep: {}}]))
  for (const profile of ['desktop', 'iphone13']) await withAtlas(ctx, profile, async P => {
    await bareMap(P)
    const mr = await P.page.evaluate(() => { const r = window.ATLAS.map.getContainer().getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })
    for (const [name, slug, zf, pv] of FRAME_CITIES) {
      const c = C[slug], site = await siteOf(P, name)
      await P.page.evaluate(() => { window.ATLAS.filigree.sparse(true); window.__atlasSetTheme('day', false) })
      await view(P, site.x, site.y, zf)
      const chart = await P.page.evaluate(pageChart, [NZ, artStem(name)])
      if (!chart) fail('no ' + name + ' chart at z' + zf)
      const reg = await P.page.evaluate(k => { const r = window.ATLAS.cityReg[k]; return {pois: (r.pois || []).map(p => [p.x, p.y]), ref: r.poiRef || {w: r.w, h: r.h}} }, name)
      const g = frameGeom(site.box, clipOf(chart.clip), model.windows[name], trace[slug], reg.pois, reg.ref)
      const ctl = {}
      for (const k of ['R', 'I']) ctl[k] = await P.page.evaluate(pageFrame, ['ctl', [k, site.box[2] - site.box[0], site.box[3] - site.box[1]]])
      for (const sr of frameSeries(zf, site.maxZ)) for (const z of sr.at[profile] || []) {
        await P.page.evaluate(([t, th]) => { window.ATLAS.filigree.sparse(!t); window.__atlasSetTheme(th, false) }, [sr.table, sr.night ? 'night' : 'day'])
        const grid = frameGrid(g, z), s = Math.pow(2, z - NZ), W = Math.floor(FRAME_D * s), mw = mr[2] - mr[0], mh = mr[3] - mr[1]
        const control = profile === 'desktop' && z === zf && sr.name === 'table', keepView = profile === 'desktop' && (z === zf || z === site.maxZ) && /^(base|table)$/.test(sr.name)
        const walk = {series: sr.name, profile, z, zl: zLabel(z), box: g.box, grid, zoom: null, control}, acc = keepView ? (c.keep[sr.name + ' ' + walk.zl] = {seen: [], keep: 0, keep_changed: 0, band: 0, band_changed: 0, interior: 0, interior_changed: 0}) : null
        const states = FRAME_STATES.concat(control ? FRAME_CTL : [])
        const shootView = async ([x, y]) => {
          await view(P, x, y, z)
          await frameWait(P, name, sr.table)
          const v = await atlasView(P), box = screenBox(v, g.box), pick = await P.page.evaluate(pageFrame, ['pick', box]), imgs = {}
          c.unmasked = Math.max(c.unmasked, pick.unmasked)
          if (sr.table) c.unpicked += pick.unpicked
          if (sr.name === 'table' && profile === 'desktop' && z === zf) c.table = Math.max(c.table, pick.table)
          for (const st of states.concat(keepView ? FRAME_KEEP : [])) { await frameSet(P, st, box, ctl); imgs[st] = M.pngDecode(await shoot(P)) }
          await frameSet(P, 'restore')
          if (walk.zoom === null) walk.zoom = r4(NZ + Math.log2(v.scale))
          const [got] = frameRead(g, grid, v, states.map(st => imgs[st]), mr, W)
          if (keepView) frameKeepPx(g, v, imgs.on, imgs.bare, mr, acc)
          return got
        }
        for (const e of FRAME_EDGES) {
          const line = grid[e], kept = line.filter(q => q.st === 'kept')
          if (!kept.length) continue
          const flat = e === 'T' || e === 'B', along = (flat ? mw : mh) / s, inward = (0.5 - FRAME_SIDE) * (flat ? mh : mw) / s
          const at = t => ({T: [t, g.box[1] + inward], B: [t, g.box[3] - inward], L: [g.box[0] + inward, t], R: [g.box[2] - inward, t]})[e]
          for (let k = 0, t = kept[0].t + 0.4 * along; t - 0.45 * along <= kept[kept.length - 1].t; t = kept[0].t + 0.4 * along + ++k * FRAME_STEP * along) {
            if (!line.some(q => q.st === 'kept' && !q.r && Math.abs(q.t - t) <= 0.45 * along)) continue
            if (!await shootView(at(t)) && !await shootView(at(t + 0.25 * along))) c.empty++
          }
        }
        c.walks.push(walk)
      }
      for (const table of [false, true]) {
        await P.page.evaluate(t => { window.ATLAS.filigree.sparse(!t); window.__atlasSetTheme('day', false) }, table)
        await view(P, pv[0], pv[1], zf)
        await frameWait(P, name, table)
        const box = screenBox(await atlasView(P), g.box)
        await P.page.evaluate(pageFrame, ['pick', box])
        for (const st of ['off', 'on']) {
          await frameSet(P, st, box)
          shots[[slug, profile, table ? 'table' : 'plain', st].join(' ')] = (await shotFile(ctx, P, ['frame-seam', slug, profile, table ? 'table' : 'plain', st].join('-'))).rec
        }
        await frameSet(P, 'restore')
      }
      await P.page.evaluate(() => { window.ATLAS.filigree.sparse(true); window.__atlasSetTheme('day', false) })
    }
  })
  const A = r => r.h[0], lines = ws => ws.flatMap(w => FRAME_EDGES.map(e => w.grid[e]))
  const best = (ws, get) => {
    let b = {run: 0, at: null, edge: null}
    for (const w of ws) for (const e of FRAME_EDGES) {
      const r = frameRuns(w.grid[e], get)
      if (r.run > b.run) b = {run: r.run, at: frameEdge(w.box, e)[2](w.grid[e][r.at].t).map(r2), edge: e}
    }
    return b
  }
  const frame = {views_without_chart: 0}, detail = {}
  for (const [, slug, zf] of FRAME_CITIES) {
    const c = C[slug], of = f => c.walks.filter(f), base = of(w => w.series === 'base'), ctlw = of(w => w.control)
    const sum = k => Object.values(c.keep).reduce((n, a) => n + a[k], 0)
    frame.views_without_chart += c.empty
    const o = {max_straight_run_px: best(base, A).run, bare_max_straight_run_px: best(base.filter(w => w.z <= zf), r => r.hb).run, table_max_straight_run_px: best(of(w => w.series === 'table'), A).run,
      night_max_straight_run_px: best(of(w => /^night/.test(w.series)), A).run, hard_share_pct: frameShare(frameCount(lines(base), A)), coverage_missing_px: frameCount(lines(c.walks), A).missing,
      unmasked_layers: c.unmasked, keep_changed_px: sum('keep_changed'), keep_px_measured: sum('keep'), feather_changed_px: sum('band_changed'), band_px_measured: sum('band'),
      interior_changed_px: sum('interior_changed'), interior_px_measured: sum('interior'), sea_px: frameCount(lines(base), A).sea,
      control_ramp_run_px: best(ctlw, r => r.h[1]).run, control_inset_run_px: best(ctlw, r => r.h[2]).run}
    frame[slug] = slug === 'epeshu' ? {table_chart_layers: c.table, table_clip_layers_unpicked: c.unpicked, ...o} : o
    for (const w of c.walks) {
      const put = (series, get) => {
        const n = frameCount(lines([w]), get), b = best([w], get)
        ;(((detail[slug] = detail[slug] || {})[w.profile] = detail[slug][w.profile] || {})[w.zl] = detail[slug][w.profile][w.zl] || {})[series] =
          {run: b.run, run_at: b.at, edge: b.edge, kept_px: n.kept, held_px: n.held, sea_px: n.sea, clipped_px: n.clipped, hard_px: n.hard, occluded_px: n.missing, zoom: w.zoom}
      }
      put(w.series, A)
      if (w.control) { put('control_ramp', r => r.h[1]); put('control_inset', r => r.h[2]) }
    }
  }
  return {out: {frame, 'frame-seam': detail, shots: {'frame-seam': shots}}}
}
// frame-cost (AN25, advisory): the real clock on a phone profile, masked as shipped and unmasked; rAF stamps and long tasks only
async function pageFrameCost([k, nz, bare]) {
  const map = window.ATLAS.map, a = window.ATLAS.cityAnchors[k], to = map.unproject([a.atlasX, a.atlasY], nz)
  if (bare) {
    const s = document.createElement('style'), p = ['pCity', 'pFilCityPool', 'pFilCity'].map(n => '.leaflet-' + n + '-pane, .leaflet-' + n + '-pane *').join(',')
    s.textContent = p + '{mask-image:none!important;-webkit-mask-image:none!important}.chart-feather{visibility:hidden!important}'
    document.head.appendChild(s)
  }
  const frame = () => new Promise(r => requestAnimationFrame(r)), idle = async n => { for (let i = 0; i < n; i++) await frame() }
  const zoom = async f => { const end = new Promise(r => map.once('zoomend', r)); f(); await Promise.race([end, idle(900)]) }
  const win = async go => {
    await idle(60)
    window.__lt.length = 0
    const ts = []
    let on = true
    const rec = t => { ts.push(t); if (on) requestAnimationFrame(rec) }
    requestAnimationFrame(rec)
    await go()
    await idle(30)
    on = false
    const dt = ts.slice(1).map((t, i) => t - ts[i]).sort((p, q) => p - q), lt = window.__lt.slice(), R = v => Math.round(v * 10) / 10
    return {raf_p95_ms: dt.length ? R(dt[Math.floor(dt.length * 0.95)]) : null, raf_max_ms: dt.length ? R(dt[dt.length - 1]) : null, frames: ts.length,
      longtasks: {count: lt.length, total_ms: Math.round(lt.reduce((s, v) => s + v, 0)), max_ms: Math.round(Math.max(0, ...lt))}}
  }
  map.setView(to, 5, {animate: false})
  await idle(120)
  const warm = await win(() => zoom(() => map.flyTo(to, 7.3)))
  map.setView(to, 7.3, {animate: false})
  const fly = await win(() => zoom(() => map.flyTo(to, 9, {duration: 2})))
  map.setView(to, 7.3, {animate: false})
  const steps = await win(async () => { for (let i = 0; i < 7; i++) await zoom(() => map.setZoom(map.getZoom() + 0.25, {animate: true})) })
  return {warm, fly, steps}
}
async function probeFrameCost(ctx) {
  const by = {}
  for (const state of ['masked', 'unmasked']) by[state] = await rawPage(ctx, 'iphone13', {cpu: 4}, async P => {
    await atlasUp(ctx, P)
    await P.page.evaluate(pageLongTasks)
    return P.page.evaluate(pageFrameCost, ['Epēshu', NZ, state === 'unmasked'])
  })
  return {out: {timing: {'frame-cost': {iphone13: by}}}}
}
// the self-test's pure cases (AFP-U1 contract cases 1-12), on profiles frameSynth composes
function frameCases(ok) {
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }, edge = f => d => Math.max(0, Math.min(1, d + 1 - f)), one = () => 1, grey = () => 180, W = 67
  const kept = S => ({st: 'kept', r: frameProfile(S, W)}), line = (n, f) => Array.from({length: n}, (_, i) => f(i)), A = r => r.h[0]
  const hard = frameSynth(W, grey, edge(0.3), one), wavy = line(400, i => kept(frameSynth(W, grey, one, edge(6 + 5 * Math.sin(2 * Math.PI * i / 12)))))
  const runOf = l => frameRuns(l, A).run, stripes = d => d & 2 ? 220 : 60
  ok('frame 1: a hard straight edge of 400 px runs 400', runOf(line(400, () => kept(hard))) === 400, runOf(line(400, () => kept(hard))))
  ok('frame 2: a 12 px smoothstep ramp runs 0', runOf(line(400, () => kept(frameSynth(W, grey, one, d => sm(d / 12))))) === 0)
  ok('frame 3: a hard edge wandering +-5 px with a 12 px period runs under 24', runOf(wavy) < 24 && runOf(wavy) > 0, runOf(wavy))
  ok('frame 4: a held span ends a run', runOf(line(400, i => i >= 100 && i < 120 ? {st: 'held', r: null} : kept(hard))) === 280)
  ok('frame 5: sea samples end a run', runOf(line(400, i => i >= 200 && i < 210 ? {st: 'sea', r: null} : kept(hard))) === 200)
  const stitched = line(400, () => ({st: 'kept', r: null})), first = frameProfile(hard, W), second = frameProfile(frameSynth(W, grey, edge(0.8), one), W)
  for (let i = 0; i < 250; i++) frameTake(stitched, i, first)
  for (let i = 150; i < 400; i++) frameTake(stitched, i, second)
  ok('frame 6: two stitched views give the one-view run', runOf(stitched) === 400 && stitched[200].r === first && stitched[300].r === second, runOf(stitched))
  ok('frame 7: stripes in the under and the art behind a 12 px ramp run 0', runOf(line(400, () => kept(frameSynth(W, stripes, d => d & 2 ? 1 : 0.9, d => sm(d / 12))))) === 0)
  const inset = [9.85, 25.8, 109.9].map(s => { const w = Math.floor(FRAME_D * s), r = frameProfile(frameSynth(w, grey, one, edge(0.4 * s)), w); return r && r.h[0] })
  ok('frame 8: a hard line inset 0.4 atlas px is caught at 9.85, 25.8 and 109.9 px per atlas px', inset.every(h => h !== null), inset)
  ok('frame 9: a black under at one depth and a near-white one at another stay measured', frameProfile(frameSynth(W, d => d === 5 ? 0 : d === 9 ? 250 : 150, one, one), W) !== null)
  const dim = line(10, i => kept(frameSynth(W, () => 128, d => i === 4 && d === 7 ? 0.05 : 1, one))), Wn = Math.floor(FRAME_D * 109.9)
  const near = line(10, i => ({st: 'kept', r: frameProfile(frameSynth(Wn, () => 128, d => i === 4 && d === 1 ? 0.05 : 1, one), Wn)}))
  ok('frame 10: a pixel dim in both pairs counts in coverage_missing, at d = 1 at 109.9 px per atlas px too', frameCount([dim], A).missing === 1 && frameCount([near], A).missing === 1, [frameCount([dim], A), frameCount([near], A)])
  const ink = frameProfile(frameSynth(W, d => d === 0 ? 0 : 200, edge(0), one), W)
  ok('frame 11: dark ink in the under at d = 0 still gives a hard bare step', !!ink && ink.hb !== null, ink)
  ok('frame 12: the wavy edge is all hard', frameShare(frameCount([wavy], A)) === 100, frameShare(frameCount([wavy], A)))
}
// ---------------------------------------------------------------- S13 and S22: reports for the sim side (ST1: the sim is never edited here)
const HANDED_SIM = 'Sim ↔ atlas continuity; Street 1 q11'
const S13_LABELS = ['Epēshīn Forum', 'Whitestreet', 'the Marble Quarter', 'Wood Quay'], S13_MOVE = 20   // the frozen street views SV1, SV3, SV6, SV8
function movedLabelTree(root) {   // a throwaway tree whose Epēshu labels sit 20 m off; everything else links back
  const src = read(path.join(root, 'index.html')), i = src.indexOf('function buildEpeshuMapData'), block = /cityLabels:\s*\[([\s\S]*?)\]/.exec(src.slice(i))
  if (i < 0 || !block) fail('index.html lost the Epēshu cityLabels')
  let n = 0
  const moved = block[0].replace(/(d[xz]):(-?\d+)/g, (m, k, v) => { n++; return k + ':' + (+v + S13_MOVE) })
  if (!n) fail('the Epēshu cityLabels carry no dx or dz')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'am-s13-')), at = i + block.index
  for (const f of fs.readdirSync(root)) if (f !== 'index.html' && f !== '.git') fs.symlinkSync(path.resolve(root, f), path.join(tmp, f))
  fs.writeFileSync(path.join(tmp, 'index.html'), src.slice(0, at) + moved + src.slice(at + block[0].length))
  return tmp
}
async function simPage(ctx, fn) {
  const P = await M.openPage(ctx.env, 'desktop', 'sim', {profile: M.PROFILES.desktop, hw: 8, mem: 8, sw: 'block', vclock: 'manual'})
  try {
    await M.simStart(P, ctx.env.server.origin, 'epeshu', {})
    const r = await fn(P), e = errorCount(P)
    if (e.unexplained) fail('the sim raised errors during a probe: ' + e.messages.join(' | '))
    return r
  } finally { await P.close() }
}
async function probeS13(ctx) {
  const run = c => simPage(c, async P => {
    const targets = await P.page.evaluate(names => {
      const s = window.ANNALS.world.settlements.find(x => x.name === 'Epēshu')
      return names.map(n => { const c = s && (s.cityLabels || []).find(l => l.name === n); return [n, c ? [Math.round((s.x + c.dx) * 100) / 100, Math.round((s.z + c.dz) * 100) / 100] : null] })
    }, S13_LABELS)
    await P.page.evaluate(() => { window.ANNALS.simDays(400) })
    const [fp, rng] = await P.page.evaluate(() => [window.__mc.fingerprint(), window.__mc.rngNext()])
    return {fingerprint: sha(JSON.stringify(fp)), rng_next: rng, targets: Object.fromEntries(targets)}
  })
  const tmp = movedLabelTree(ctx.root)
  let before, after
  try { before = await run(ctx); after = await onTree(ctx, tmp, run) } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  const out = {S13: {moved_m: S13_MOVE, fingerprint_unchanged: before.fingerprint === after.fingerprint, rng_next_unchanged: canon(before.rng_next) === canon(after.rng_next), before, after}}
  if (ctx.probeMode) handDown(ctx.root, s13Row(out.S13))
  return {out}
}
const bearing = (dx, dy) => (Math.atan2(dy, dx) * 180 / Math.PI + 450) % 360   // compass degrees; y (the sim's z) grows southward
const turn = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180)
function pairGates(atlas, sim) {   // closest pairs first, each gate and entry used once
  const pairs = atlas.flatMap((a, i) => sim.map((b, j) => [turn(a, b), i, j])).sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]), A = new Set(), B = new Set(), matched = []
  for (const [d, i, j] of pairs) if (!A.has(i) && !B.has(j)) { A.add(i); B.add(j); matched.push({atlas_deg: r2(atlas[i]), sim_deg: r2(sim[j]), diff_deg: r2(d)}) }
  return {matched, unmatched_atlas: atlas.filter((v, i) => !A.has(i)).map(r2), unmatched_sim: sim.filter((v, j) => !B.has(j)).map(r2)}
}
async function probeS22(ctx) {
  const atlas = await withAtlas(ctx, 'desktop', P => P.page.evaluate(() => {
    const A = window.ATLAS, H = window.__am
    if (!H.cityApproaches) return null
    return Object.fromEntries(Object.keys(A.cityAnchors).sort().map(k => [k, H.cityApproaches(k).land]).filter(([, v]) => v.length))
  }))
  if (!atlas) fail('the atlas exposes no cityApproaches')
  const sim = await simPage(ctx, P => P.page.evaluate(() => Object.fromEntries(window.ANNALS.world.settlements.map(s => [s.name, (s.entries || []).map(e => [e.x - s.x, e.z - s.z])]))))
  const towns = {}
  for (const [k, land] of Object.entries(atlas)) if (sim[k]) towns[k] = pairGates(land.map(a => bearing(Math.cos(a), Math.sin(a))), sim[k].map(([x, z]) => bearing(x, z)))
  const diffs = Object.values(towns).flatMap(t => t.matched.map(m => m.diff_deg)).sort((a, b) => a - b), count = k => Object.values(towns).reduce((n, t) => n + t[k].length, 0)
  const out = {S22: {towns, matched: diffs.length, median_deg: diffs.length ? diffs[Math.floor(diffs.length / 2)] : null, max_deg: diffs.length ? diffs[diffs.length - 1] : null, unmatched_atlas: count('unmatched_atlas'), unmatched_sim: count('unmatched_sim')}}
  if (ctx.probeMode) handDown(ctx.root, s22Row(out.S22))
  return {out}
}

// ---------------------------------------------------------------- the rows A1b writes (plan §2.6 and §2.4)
const handed = (probe, reason, action, to, trips_when = 'never (handed off)') => ({probe, verdict: 'handed_off', tripped: false, trips_when, reason, action, to})
const P10_ROW = handed('P10', 'generation long tasks are advisory only', 'read with the per-frame counts', 'Anchor 9 per-frame lens (L3 frame)', 'never (advisory, AN25)')
const s13Row = r => handed('S13', 'the simDays(400) fingerprint of seed epeshu ' + (r.fingerprint_unchanged && r.rng_next_unchanged ? 'is unchanged' : 'changes') + ' under a +20 m cityLabels move', 'a later label move re-freezes the street views SV1, SV3, SV6 and SV8', HANDED_SIM)
const s22Row = r => handed('S22', r.matched + ' atlas land gates match sim entries, median bearing difference ' + r.median_deg + ' deg; ' + r.unmatched_atlas + ' atlas gates and ' + r.unmatched_sim + ' sim entries have no pair', 'road-to-gate ties follow the atlas approaches', HANDED_SIM)
const handDown = (root, row) => upsert(path.join(root, 'docs/anchor/measure/deferred.json'), [row], 'probe', {})
const deferredRows = c => [...DEFERRED,
  {probe: 'summarch-coast', verdict: 'pending', tripped: false, trips_when: 'rms > 5 atlas px after the Anchor 3 translation', reason: 'Summarch is translated in Anchor 3', action: 'Summarch scale: a uniform-scale term in its registration record',
    title: 'Anchor later · Summarch scale', above: 'Anchor 5', class: 'registration'},
  handed('P15', 'printed river hidden in ' + c.P15.hidden + ' of ' + c.P15.river_towns + ' river towns (gap-G0:G0-7, G0-9)', 'plan rivers in genCityCanvas', 'Filigree 3 slice C via docs/filigree/README.md §7 row 4, or Living later · trace the rivers'),
  P10_ROW, s13Row(c.S13), s22Row(c.S22)]
const fnOf = (src, name) => fnSource(src, name) || fail('maps-site/index.html lost function ' + name)   // the app's rule runs here as written
function crossfadeTop(html) {   // the highest zoom where the base is still at 0.32 and the chart already at 0.30
  const f = new Function(fnOf(html, 'baseOpacity') + fnOf(html, 'overlayOpacity') + 'return [baseOpacity, overlayOpacity]')()
  let top = null
  for (let i = 6000; i <= 9000; i++) if (f[0](i / 1000) >= 0.32 && f[1](i / 1000) >= 0.3 - 1e-9) top = i / 1000
  return top
}
function washShare(html) {   // how far out, in chart half-sizes, the wash keeps its full 0.94
  const stops = [...fnOf(html, 'washUrl').matchAll(/addColorStop\(([\d.]+),'rgba\('\+col\+',([\d.]*)\)'\)/g)].map(m => [+m[1], +m[2]]), f = /\bf=([\d.]+);/.exec(fnOf(html, 'washMake'))
  if (!stops.length || !f) fail('the wash gradient is not the literal it was')
  return r2(Math.max(...stops.filter(s => s[1] >= 0.94).map(s => s[0])) * +f[1] * 100)
}
function offMarker(root) {   // the pairs the research counted: an anchor more than 3 px from its marker, under either spelling
  const markers = settlements(root)
  return ringAnalysis(root).rows.map(r => ({...r, marker: r.marker || markers.get(CENSUS_ALIAS[r.name]) || null})).filter(r => r.marker && dist2(r.anchor, r.marker) > ON_RING_PX)
}
function approachChanges(root, pairs) {   // the app's own approach rule, at each off-marker anchor and at its marker
  const html = read(path.join(root, 'maps-site/index.html')), data = f => readJson(path.join(root, 'maps-site/data', f)), {anchors, footR} = staticSites(root), table = {}
  const app = new Function('CITY_ANCHORS', 'footR', 'var APPR_POLYS=null;' + ['buildApprPolys', 'segCircleHits', 'angDelta', 'mergeAngles', 'cityApproaches'].map(n => fnOf(html, n)).join('\n') + 'return {load: buildApprPolys, of: cityApproaches}')(table, k => footR[k])
  app.load(data('party-route.json'), data('named-ways.json'), data('sea-lanes.json'))
  const sets = (k, x, y) => { table[k] = {atlasX: x, atlasY: y, kind: anchors[k].kind}; const r = app.of(k); return [r.land, r.sea].map(s => s.map(a => bearing(Math.cos(a), Math.sin(a))).sort((a, b) => a - b)) }
  return pairs.filter(p => { const a = sets(p.name, ...p.anchor), b = sets(p.name, ...p.marker); return a.some((s, i) => s.length !== b[i].length || s.some((v, j) => turn(v, b[i][j]) > 0.5)) }).map(p => p.name)
}
async function seaMaskPasses(ctx, pairs) {   // the living sea-mask done-when, approximated as C5 did: 8 x 8 atlas px blocks, water when half the signal pixels pass r-b <= 54
  const rows = readJson(path.join(ctx.root, 'maps-site/data/city-anchors.json')), mos = await mosaic(ctx, z5Tiles(ctx.root).tiles), seen = new Map()
  const water = (bx, by) => {
    const key = bx + ',' + by
    if (!seen.has(key)) {
      let wet = 0, signal = 0
      for (let y = by * 16; y < by * 16 + 16; y++) for (let x = bx * 16; x < bx * 16 + 16; x++) {
        const i = (y * mos.w + x) * 3
        if (x < mos.w && y < mos.h && luma(mos.d, i) >= 110) { signal++; if (mos.d[i] - mos.d[i + 2] <= 54) wet++ }
      }
      seen.set(key, signal > 0 && wet / signal >= 0.5)
    }
    return seen.get(key)
  }
  const passes = (a, [x, y]) => {
    const r = a.harbor ? Math.ceil((a.sea ? a.sea.distPx : 0) / 8) + 1 : 1, bx = Math.floor(x / 8), by = Math.floor(y / 8)
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (water(bx + i, by + j) === !!a.harbor) return true
    return false
  }
  const own = pairs.filter(p => rows[p.name])
  return {n: own.length, anchor: own.filter(p => passes(rows[p.name], p.anchor)).length, marker: own.filter(p => passes(rows[p.name], p.marker)).length}
}
async function sheetRows(ctx, c, doc) {   // the disputed figures this unit re-measures, from a full run and the tree
  const html = read(path.join(ctx.root, 'maps-site/index.html')), pairs = offMarker(ctx.root), changed = approachChanges(ctx.root, pairs), sea = await seaMaskPasses(ctx, pairs)
  const soft = c.P18.iphone13.z8_3, move = pairs.filter(p => p.verdict === 'move').length, coastSim = doc.highlighted.coast_fit !== doc.highlighted.sim_fit
  const manifest = read(path.join(ctx.root, 'tools/build-offline-manifest.js')), tripsManifest = /RASTER_DIRS = \[[^\]]*'art'/.test(manifest) && /RASTER_EXT = \/[^\n]*png/.test(manifest)
  const row = (finding, dossier_value, measured, unit, probe, keys, note, verdict) => ({finding, dossier_value, measured, unit, probe, ...(verdict || judge(dossier_value, measured, unit)), keys, note})
  return [
    row('shift:canon-art-fit-by-box', [6, 8.5], c.reg.epeshu.art_to_print_rms, 'atlas_px', 'P4', ['reg.epeshu.art_to_print_rms', 'reg.epeshu.print_to_art_rms'], 'Epēshu chart coast to atlas coast, rms, at today\'s box'),
    row('shift:crossfade-double-image', 7.59, crossfadeTop(html), 'zoom', 'bands', [], 'highest zoom with base opacity >= 0.32 and chart opacity >= 0.30, from the app\'s two ramps'),
    row('gap-G0:G0-2', 7.45, Math.max(c.trio.Sokundo.anchor_to_ring, c.trio.Kanae.anchor_to_ring), 'atlas_px', 'crop', ['trio.ring_dist_max', 'trio.crop_fit_residual'],
      'Sokundo ' + c.trio.Sokundo.anchor_to_ring + ' and Kanae ' + c.trio.Kanae.anchor_to_ring + ' from anchor to ring centre (dossier 5.81 and 7.45)'),
    row('gap-G0:G0-15', true, coastSim, 'bool', 'epeshu-fit', [], 'the two criteria pick different scales: coast fit ' + doc.highlighted.coast_fit + ', sim label fit ' + doc.highlighted.sim_fit),
    row('gap-G0:G0-18', 8.3, r4(soft.zoom + Math.log2(soft.texels_per_device_px)), 'zoom', 'P18', [], 'zoom where an iPhone 13 passes one chart texel per device px; the fly lands at ' + doc.columns[8].texels_per_device_px_iphone13 + ' texels per device px (dossier 0.471)'),
    row('gap-G8:G8-1', [0, 0.5], c.clip.ring_hausdorff_to_print_land, 'atlas_px', 'P14', ['clip.ring_hausdorff_to_print_land'], 'clip ring at DP 0.25 against print land, ' + c.clip.dp.dp025.vertices + ' vertices (' + c.clip.dp.dp05.vertices + ' at DP 0.5)'),
    row('gap-G8:G8-4', 85, washShare(html), 'pct_pt', 'P16', ['fill.deltaE76'], 'share of the chart half-size out to which the wash holds 0.94 alpha, in percent'),
    row('gap-G8:G8-8', true, tripsManifest, 'bool', 'pins', [], 'a PNG under maps-site/art is a raster the offline manifest hashes under TILES_V (tools/build-offline-manifest.js)'),
    row('gap-G8:G8-9', 0, c.clip.polygon_vs_img_transform_during_zoomanim, 'screen_px', 'P14', ['clip.polygon_vs_record_screen', 'clip.polygon_vs_img_transform_during_zoomanim', 'clip.chart_colour_in_seam_band_z7_3'],
      'percent clip-path against the img transform during zoom animation; ' + c.clip.polygon_vs_record_screen + ' screen px against the record polygon'),
    row('gap-G8:G8-11', 665.8, c.seam.band1_box, 'atlas_px2', 'P13', ['seam.band1_visible', 'seam.band2_visible'], 'Epēshu chart land over print sea at today\'s box'),
    row('gap-anchor:C2', 37, move, 'count', 'rings', ['summarch.twin_offset_max', 'summarch.ringdot_to_plan_centre'], move + ' of ' + pairs.length + ' anchors more than 3 px off their marker move to a printed ring'),
    row('gap-anchor:C5', '14 at anchor, 21 at marker', sea.anchor + ' at anchor, ' + sea.marker + ' at marker', 'categorical', 'rings', [], 'approximated sea-mask rule over ' + sea.n + ' off-marker rows of city-anchors.json (dossier 38)'),
    row('gap-anchor:C6', 6, changed.length, 'count', 'rings', [], 'off-marker pairs whose approach bearings differ at the marker: ' + changed.join(', ')),
    row('gap-print:vop-01', SUN_ROAD.dossier, c.sun_road.offset_px_median, 'atlas_px', 'roads', ['sun_road.offset_px_median'], 'median offset of the shipped Road that Walks with the Sun from the printed road'),
    row('own-sim:S13', true, c.S13.fingerprint_unchanged && c.S13.rng_next_unchanged, 'bool', 'S13', [], 'simDays(400) fingerprint and next rng draws under a +20 m move of every Epēshu cityLabels entry'),
    row('own-sim:S22', 'not measured', c.S22.matched + ' gates, median ' + c.S22.median_deg + ' deg', 'categorical', 'S22', [], 'atlas land approaches against sim s.entries, seed epeshu')
  ]
}
// the two full runs of the baseline and everything written from them, once per --write
const U3_UNIT = 'A1b-U3'
async function u3Outputs(ctx) {
  if (!ctx.u3) ctx.u3 = (async () => {
    const fresh = () => ({...ctx, env: undefined, unit: U3_UNIT, ref: null, refPath: null, probeMode: false, s: null, planJobs: 4, shotsDir: path.join(ctx.root, 'docs/anchor/shots', U3_UNIT + '.write')})
    const run = async n => { log('baseline run ' + n); const c = fresh(); return JSON.parse(JSON.stringify(await withBrowser(c, () => capture(c, Object.keys(PROBES))))) }
    const a = await run(1), b = await run(2), diff = compare(a, b)
    if (diff.n) fail('the two full runs differ in ' + diff.n + ' keys: ' + diff.keys.slice(0, 12).join(', '))
    const c = fresh()
    return withBrowser(c, async () => {
      const doc = await sheetDoc(c), sheet = text(doc), md = sheetMd(doc), jpg = await sheetJpg(c, doc), rows = await sheetRows(c, a, doc)
      const {meta, baseline_runs_differing_keys, ...rest} = a, keep = strip(rest, ['timing', 'shots'])
      if (keep.scale_sheet) delete keep.scale_sheet.preference_words
      const base = {meta: {tool: meta.tool, tool_version: meta.tool_version, unit: meta.unit, index_sha: meta.index_sha, atlas_sha: meta.atlas_sha, profiles: meta.profiles, ran: meta.ran, ref_keys: meta.ref_keys.filter(k => !OWN_KEYS.includes(k))}, ...keep}
      const merged = (f, list, key, head) => { const file = path.join(ctx.root, f), tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'am-rows-')), 'r.json'); if (fs.existsSync(file)) fs.copyFileSync(file, tmp); upsert(tmp, list, key, head); const out = read(tmp); fs.rmSync(path.dirname(tmp), {recursive: true, force: true}); return out }
      return {[SHEET_JPG]: jpg, [SHEET_JSON]: sheet, [SHEET_MD]: md, 'docs/anchor/measure/baseline.json': text(JSON.parse(canon(base))),   // sorted: pages finish in no fixed order
        'docs/anchor/measure/deferred.json': merged('docs/anchor/measure/deferred.json', deferredRows(a), 'probe', {}),
        'docs/anchor/measure/remeasure.json': merged('docs/anchor/measure/remeasure.json', rows, 'finding', {floors: FLOORS}),
        ran: meta.ran}
    })
  })()
  return ctx.u3
}
const OWN_KEYS = ['baseline_runs_differing_keys', 'scale_sheet.preference_words']
function againstFull(ctx, ids, meta, out) {   // a full run is compared with the committed M0; null = nothing comparable
  const file = path.join(ctx.root, 'docs/anchor/measure/baseline.json')
  if (!Object.keys(PROBES).every(k => ids.includes(k)) || !fs.existsSync(file)) return null
  const base = readJson(file)
  if (!base.meta || base.meta.atlas_sha !== meta.atlas_sha || base.meta.index_sha !== meta.index_sha) return null
  return compare(base, {meta, ...JSON.parse(JSON.stringify(out))}).n
}

const camera = (run, keys) => ({unit: 'A1a-U2', browser: true, camera: true, run, keys})
const reg = (run, keys) => ({unit: 'A1b-U1', browser: true, run, keys})   // registration probes: the print and art models
const PROBES = {   // in capture order
  pins: {unit: 'A1a-U1', run: probePins, keys: ['road_data_sha256', 'prediction_stale', 'static.atlas_fn_sha_changed', 'static.clock_tokens_multiset_changed', 'opacity_fn_source_sha_changed']},
  consumers: {unit: 'A1a-U1', browser: true, run: probeConsumers, keys: ['placedAnchor_vs_CITY_ANCHORS_mismatch', 'reg.consumer_spread', 'reg.halo_to_badge']},
  errors: {unit: 'A1a-U1', browser: true, run: probeErrors, keys: ['page_errors', 'errors.count'], print: o => ({count: o.errors.count, ...o})},
  'footprint-shots': {unit: 'A1a-U1', browser: true, run: probeFootprints, keys: ['overlay_below_z_native_diff']},
  identity: {unit: 'A1a-U1', browser: true, run: probeIdentity, keys: ['identity_outside_footprints_failing']},
  'sim-fingerprint': {unit: 'A1a-U1', browser: true, cdn: true, run: probeSim, keys: ['static.sim_fingerprint_changed']},
  'plan-shas': {unit: 'A1a-U3', browser: true, run: probePlanShas, keys: ['town_set.static_vs_live_mismatch', 'town_set.added_without_plan_sha', 'plan_shas_rows', 'plan_shas.rows_minus_town_set_n', 'plan_shas.ungenerated', 'plan_shas.twin_duplicate',
    'plan_shas_unequal_within_dpr_class', 'plan_shas.trio_changed', 'plan_shas.unexpected_changed', 'plan_shas_vs_before', 'gen.setview_probe_complete', 'samples_frozen']},
  P1: camera(probeP1, ['cam.ease_down.dz_max', 'cam.ease_down.dz_max_at_head']),
  P2: camera(probeP2, ['cam.poi_dest_drift']),
  P5: camera(probeP5, ['p5.maeges_selects_hordon_plan_at_head', 'hordon.maeges.max_unrequested_dz']),
  P6: camera(probeP6, ['cam.exitchart.centre_err', 'cam.exitchart.zoom_err']),
  P7: camera(probeP7, ['cam.midfly_no_overlay_frames', 'cam.melded_swap_pending_after_settle']),
  P8: camera(probeP8, ['cam.jump_after_input']),
  P9: camera(probeP9, ['cam.view_boot.zoom_err', 'cam.view_boot.centre_err', 'view_hash.roundtrip_screen_err', 'record_ready_before_first_worldCityUpdate', 'fly.dm_landing_zoom_err']),
  P12: camera(probeP12, ['base.tiles_visible_at_z10_5_dpr_gt1', 'base.tiles_visible_z10_5_11_11_5']),
  bands: camera(probeBands, ['overlay_wash_opacity_vs_overlayOpacity', 'dm.overlay_wash_opacity_vs_overlayOpacity', 'cityMaxZ.epeshu_err']),
  capAt: camera(probeCapAt, ['capAt.town_catchment', 'capAt.dm_catchment']),
  catchment: camera(probeCatchment, ['cam.catchment_swaps_10_oscillations']),
  deeplinks: camera(probeDeeplinks, ['deeplink.poi_err']),
  flies: camera(probeFlies, ['cam.fly_overshoot']),
  'pinch-gen': camera(probePinchGen, ['gen.pinch_descent_registered']),
  sweep: camera(probeSweep, ['cam.cap_below_zoom', 'cam.unrequested_zoom_changes']),
  'view-hash': camera(probeViewHash, ['view_hash.reference_strings_changed']),
  P4: reg(probeP4, ['reg.epeshu.art_to_print_rms', 'reg.epeshu.print_to_art_rms', 'drawn.coast_vs_print_rms', 'summarch.ringdot_to_plan_centre']),
  roads: reg(probeRoads, ['roads.missing_measures', 'sun_road.offset_px_median']),
  'summarch-coast': reg(probeSummarchCoast, ['summarch.coast_rms_art_to_print', 'summarch.coast_rms_print_to_art']),
  crop: reg(probeCrop, ['trio.crop_fit_residual']),
  P13: reg(probeP13, ['seam.band1_visible', 'seam.band2_visible', 'drawn.seam_bands_visible', 'G0-12_reproduction_rel_delta']),
  P14: reg(probeP14, ['clip.polygon_vs_record_screen', 'clip.polygon_vs_img_transform_during_zoomanim', 'clip.ring_hausdorff_to_print_land', 'clip.chart_colour_in_seam_band_z7_3']),
  P15: reg(probeP15, ['P15.hidden']),
  P16: reg(probeP16, ['fill.deltaE76', 'fill.edge_step_deltaE76']),
  P18: reg(probeP18, ['P18']),
  P19: reg(probeP19, ['P19.era_move']),
  R1: reg(probeR1, ['R1.img_vs_box']),
  'frame-seam': {unit: 'AFP-U1', browser: true, run: probeFrameSeam, keys: FRAME_KEYS},
  R2: reg(probeR2, ['R2']),
  'stub-miss': reg(probeStubMiss, ['stub_miss.median', 'stub_miss.max']),
  rings: {unit: 'A1b-U2', run: probeRings, keys: ['rings.within3px_of_98', 'rings.over3px_set_mismatch', 'rings.gt5px_count', 'rings.convention_blocks', 'penthelon.literal_to_ring', 'summarch.literal_to_ring',
    'summarch.twin_offset_max', 'anchor.moved_ring_dist_max', 'trio.ring_dist_max']},
  'G0-3': {unit: 'A1b-U2', browser: true, run: probeG03, keys: ['trio_hash_vs_prediction_mismatch', 'road_data_sha256']},
  'epeshu-fit': {unit: 'A1b-U3', browser: true, run: probeEpeshuFit, keys: ['tc4_reproduction_abs_delta', 'scale_sheet.columns', 'scale_sheet.missing_measures', 'scale_sheet.highlighted', 'scale_sheet.edge_hit_columns']},
  S13: {unit: 'A1b-U3', browser: true, cdn: true, run: probeS13, keys: ['S13']},
  S22: {unit: 'A1b-U3', browser: true, cdn: true, run: probeS22, keys: ['S22']},
  P10: {unit: 'A1b-U3', browser: true, cdn: true, timing: true, run: probeP10, keys: []},
  P11: {unit: 'A1b-U3', browser: true, cdn: true, timing: true, run: probeP11, keys: []},
  P17: {unit: 'A1b-U3', browser: true, cdn: true, timing: true, run: probeP17, keys: []},
  'frame-cost': {unit: 'AFP-U1', browser: true, cdn: true, timing: true, run: probeFrameCost, keys: []}
}
const BEFORE_STATE = ['pins', 'sim-fingerprint']   // every capture holds these: an --only before-capture is still the state a later --ref is compared with
async function capture(ctx, ids) {
  const out = {}, refKeys = [], timing = {}
  for (const id of Object.keys(PROBES).filter(k => ids.includes(k))) {
    const t0 = Date.now(), r = await PROBES[id].run(id === 'plan-shas' && ctx.planJobs ? {...ctx, jobs: ctx.planJobs} : ctx), {timing: own, ...got} = r.out
    merge(out, got); refKeys.push(...(r.refKeys || [])); timing[id] = Date.now() - t0
    log(id + ' ' + timing[id] + ' ms')
    if (own) Object.assign(timing, Object.fromEntries(Object.entries(own).map(([k, v]) => [k, {ms: timing[k], ...v}])))
  }
  const shaOf = f => { const p = path.join(ctx.root, f); return fs.existsSync(p) ? sha(read(p)) : null }
  const meta = {tool: 'anchor-measure', tool_version: TOOL_VERSION, tool_sha: sha(read(__filename)), unit: ctx.unit, index_sha: shaOf('index.html'), atlas_sha: shaOf('maps-site/index.html'),
    profiles: PROFILE_KEYS, ran: Object.keys(PROBES).filter(k => ids.includes(k)), ref_keys: [...new Set(refKeys)].sort()}
  if (ctx.refPath) meta.ref = ctx.refPath
  const runs = againstBaseline(ctx, ids, meta, out)
  if (runs !== null) { out.camera_baseline_runs_differing_keys = runs; meta.ref_keys = [...meta.ref_keys, 'camera_baseline_runs_differing_keys'].sort() }
  const md = path.join(ctx.root, SHEET_MD)
  if (out.scale_sheet && fs.existsSync(md)) { out.scale_sheet.preference_words = lintSheet(read(md)).preference_words; meta.ref_keys = [...meta.ref_keys, OWN_KEYS[1]].sort() }
  meta.ref_keys = [...new Set([...meta.ref_keys, OWN_KEYS[0]])].sort()
  const full = againstFull(ctx, ids, meta, out)
  if (full !== null) out.baseline_runs_differing_keys = full
  return {meta, ...out, timing}
}
// ---------------------------------------------------------------- the camera baseline, the remeasure rows (AN2), the deferred rows
const CAMERA_PARTS = ['cam', 'p5', 'hordon', 'view_hash', 'record_ready_before_first_worldCityUpdate', 'fly', 'base', 'gen', 'overlay_wash_opacity_vs_overlayOpacity', 'dm', 'cityMaxZ', 'capAt', 'deeplink']
const CAMERA_DETAIL = ['P1', 'P2', 'P5', 'P6', 'P7', 'P8', 'P9', 'P12', 'bands', 'capAt', 'catchment', 'deeplinks', 'flies', 'pinch_gen', 'cursor_aim', 'sweep', 'view_hash']
const pickKeys = (o, keys) => Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k]]))
const cameraPart = c => ({...pickKeys(c, CAMERA_PARTS), ...(c.gen ? {gen: pickKeys(c.gen, ['pinch_descent_registered'])} : {}), detail: pickKeys(c.detail || {}, CAMERA_DETAIL)})
const cameraIds = () => Object.keys(PROBES).filter(k => PROBES[k].camera)
function againstBaseline(ctx, ids, meta, out) {   // a full camera run is the baseline's second run; null = nothing comparable
  const file = path.join(ctx.root, 'docs/anchor/measure/baseline-camera.json')
  if (!cameraIds().every(k => ids.includes(k)) || !fs.existsSync(file)) return null
  const base = readJson(file)
  if (!base.meta || base.meta.atlas_sha !== meta.atlas_sha) return null
  return compare(cameraPart(base), cameraPart(JSON.parse(JSON.stringify(out)))).n
}
// verdict (plan.md §2.4): confirmed iff |delta| <= max(10 % of |dossier value|, floor[unit]); a dossier range [lo, hi] is met inside it
function judge(dossier, measured, unit) {
  if (!(unit in FLOORS)) fail('no floor for ' + unit)
  if (measured === null || measured === undefined) return {delta: null, verdict: 'revised'}
  if (unit === 'bool' || unit === 'categorical') return {delta: measured === dossier ? 0 : 1, verdict: measured === dossier ? 'confirmed' : 'revised'}
  const near = Array.isArray(dossier) ? Math.min(Math.max(measured, dossier[0]), dossier[1]) : dossier, delta = r4(measured - near)
  return {delta, verdict: Math.abs(delta) <= Math.max(0.1 * Math.abs(near), FLOORS[unit]) + 1e-9 ? 'confirmed' : 'revised'}
}
const at = (o, k) => k.split('.').reduce((v, n) => v === null || v === undefined ? v : v[n], o)
const worstAt = (by, f) => worstOf(Object.values(by || {}).map(f))
// [finding, dossier value, unit, probe, accept keys whose targets this row authors, reader of the baseline, what was read]
const ROWS = [
  ['shift:hordon-maeges-duplicate', 2.33, 'zoom', 'P5', ['hordon.maeges.max_unrequested_dz'], c => at(c, 'hordon.maeges.max_unrequested_dz'), 'pull-out of #chart=Maeges on a slow cold load'],
  ['shift:maxzoom-ease-down', 2.3, 'zoom', 'P1', ['cam.ease_down.dz_max'], c => at(c, 'cam.ease_down.dz_max_at_head'), 'Kanae from a descent\'s landing zoom, panned out of its catchment (dossier ~2.3)'],
  ['shift:catchment-swap-pop', true, 'bool', 'catchment', ['cam.catchment_swaps_10_oscillations'], c => { const d = worstAt(at(c, 'detail.catchment'), o => o.bisector.opacity_drop); return d === null ? null : d > 0.25 }, 'an on-screen plan loses more than 0.25 opacity in one frame at the Sokundo/Kanae bisector'],
  ['shift:ensurearrival-hijack', 4.7, 'zoom', 'P8', ['cam.jump_after_input'], c => at(c, 'cam.jump_after_input_dz'), 'zoom jump by a timer after a drag 300 ms into a descent from the opening view'],
  ['shift:hard-arrival-setview', [6.4, 8.2], 'zoom', 'P8', ['cam.jump_after_input'], c => at(c, 'cam.hard_arrival_jump_dz'), 'zoom jump of the 1.7 s timer when no frame of the fly was drawn'],
  ['shift:setminmax-zoom-race', 1113, 'atlas_px', 'P6', ['cam.exitchart.centre_err', 'cam.exitchart.zoom_err'], c => at(c, 'cam.exitchart.centre_err_1200x800'), 'centre error after Back from the whole Epēshu chart, saved view the opening one, on a 1200x800 map (the dossier\'s)'],
  ['shift:view-hash-lossy', 8, 'zoom', 'P9', ['cam.view_boot.zoom_err', 'cam.view_boot.centre_err'], c => at(c, 'cam.view_boot.landed_zoom_epeshu'), 'zoom landed by #view=1236,1415,9.5 at boot'],
  ['shift:midfly-mask-callback', true, 'bool', 'P7', ['cam.midfly_no_overlay_frames'], c => at(c, 'cam.midfly_overlay_dropped'), 'a mask landing mid-fly removes the plan until landing'],
  ['shift:eager-overlay-swap-on-fly', true, 'bool', 'P7', ['cam.midfly_no_overlay_frames'], c => at(c, 'cam.eager_swap_removes_art'), 'a descent from Kanae removes its plan inside the call, before the fly starts (a mask already cached puts it back a task later)'],
  ['shift:synthetic-to-melded-swap', 287, 'screen_px', 'P2', ['cam.poi_dest_drift'], c => at(c, 'cam.poi_dest_drift_side_less_screen_px'), 'move of a side-less harbour\'s square (its plan centre) when the melded plan lands, screen px at the landed zoom; 287 is the geometric bound 0.14 of 2048'],
  ['shift:flyto-unclamped-target', 3, 'zoom', 'flies', ['cam.fly_overshoot'], c => at(c, 'cam.fly_second_stage_dz_max'), 'largest second-stage zoom change after a fly lands'],
  ['shift:ceiling-by-centre-not-cursor', 8, 'zoom', 'pinch-gen', [], c => at(c, 'cam.cursor_wall_zoom'), 'zoom at which a wheel aimed at an off-centre village stops'],
  ['shift:retina-base-dropout', 0, 'count', 'P12', ['base.tiles_visible_z10_5_11_11_5'], c => at(c, 'base.tiles_visible_at_z10_5_dpr_gt1'), 'base tiles on screen at z10.5 on iphone13, pixel7, desktop2x, three eras'],
  ['refs:C1', 1, 'screen_px', 'P7', [], c => at(c, 'cam.leaflet_offset_screen_px'), 'largest offset between the city image and a base tile over the frames of a descent']
]
function remeasureRows(cam) {
  return ROWS.map(([finding, dossier_value, unit, probe, keys, read, note]) => {
    const measured = read(cam), m = measured === undefined ? null : measured
    return {finding, dossier_value, measured: m, unit, probe, ...judge(dossier_value, m, unit), keys, note}
  })
}
const DEFERRED = [{probe: 'R3', verdict: 'handed_off', tripped: false, trips_when: 'never (handed off)', reason: 'needs street=1 (Street 3/4)', action: 'the H2z camera mapping as a defined probe', to: 'Living 3z'}]
function upsert(file, rows, key, head) {   // rows are only added or updated, never dropped
  const old = fs.existsSync(file) ? readJson(file).rows || [] : [], next = new Map(rows.map(r => [r[key], r]))
  const merged = old.map(r => next.get(r[key]) || r).concat(rows.filter(r => !old.some(o => o[key] === r[key])))
  writeFile(file, text({...head, rows: merged}))
}
function baseline(root, a, b) {
  const runs = compare(a, b)
  if (runs.n) fail('the two camera runs differ in ' + runs.n + ' keys: ' + runs.keys.slice(0, 8).join(', '))
  if (!cameraIds().every(k => (a.meta.ran || []).includes(k) && (b.meta.ran || []).includes(k))) fail('--baseline needs two captures that ran every camera probe')
  const dir = path.join(root, 'docs/anchor/measure'), cam = JSON.parse(JSON.stringify(cameraPart(a)))
  const meta = {tool: a.meta.tool, tool_version: a.meta.tool_version, index_sha: a.meta.index_sha, atlas_sha: a.meta.atlas_sha, ran: cameraIds(), ref_keys: []}
  writeFile(path.join(dir, 'baseline-camera.json'), text({meta, camera_baseline_runs_differing_keys: runs.n, ...cam}))
  upsert(path.join(dir, 'remeasure.json'), remeasureRows(cam), 'finding', {floors: FLOORS})
  upsert(path.join(dir, 'deferred.json'), DEFERRED, 'probe', {})
  return {camera_baseline_runs_differing_keys: runs.n, written: ['baseline-camera.json', 'remeasure.json', 'deferred.json'].map(f => 'docs/anchor/measure/' + f)}
}

function probesDoc(ran = []) {   // measured: the probe ran in the runs the baseline is written from
  return {tool: 'tools/anchor-measure.js', probes: Object.fromEntries(Object.keys(PROBES).sort().map(id => [id, {status: ran.includes(id) ? 'measured' : 'implemented', unit: PROBES[id].unit, browser: !!PROBES[id].browser, cdn_required: !!PROBES[id].cdn, keys: PROBES[id].keys, ...(PROBES[id].timing ? {timing_only: true} : {})}]))}
}
const baselineRan = root => { const f = path.join(root, 'docs/anchor/measure/baseline.json'); return fs.existsSync(f) ? (readJson(f).meta || {}).ran || [] : [] }
const WRITERS = [
  {re: /^docs\/anchor\/measure\/probes\.json$/, make: async ctx => text(probesDoc(ctx.u3 ? (await ctx.u3).ran : baselineRan(ctx.root)))},
  {re: /^docs\/anchor\/(measure\/(baseline\.json|deferred\.json|remeasure\.json|epeshu-scale-options\.(json|md))|evidence\/epeshu-scale-options\.jpg)$/, page: true, own: true, make: async (ctx, m) => (await u3Outputs(ctx))[m[0]]},
  {re: /^docs\/anchor\/measure\/town-set@(\w+)\.json$/, page: true, make: async (ctx, m) => text(await townSet(ctx, m[1]))},
  // decoding and placing need the browser; neither record holds a time, a port or a path of the run
  {re: /^docs\/anchor\/measure\/print-model\.json$/, page: true, make: async ctx => { const {model} = await rebuilt(ctx); return modelText(model) }},
  {re: /^docs\/anchor\/measure\/roads\.json$/, page: true, make: async ctx => { await rebuilt(ctx); return text(await roadsDoc(ctx)) }},
  {re: /^docs\/anchor\/measure\/anchor-rings-table\.json$/, make: ctx => text(ringTable(ctx.root))},
  {re: /^docs\/anchor\/measure\/anchor-3-rows\.json$/, make: ctx => text(movedRows(ringAnalysis(ctx.root)))},
  {re: /^docs\/anchor\/measure\/g0-3\.json$/, page: true, make: async ctx => text(await g03Report(ctx))}
]
async function rebuilt(ctx) {   // --write never trusts a committed model
  ctx.rebuild = true
  const m = await printModel(ctx)
  return {model: {...m, windows: Object.fromEntries(Object.entries(m.windows).map(([k, W]) => [k, plainWindow(W)])), rivers: Object.fromEntries(Object.entries(m.rivers).map(([k, W]) => [k, plainWindow(W)]))}}
}
const plainWindow = W => { const o = {...W}; delete o.waterMask; delete o.riverMask; return o }
async function write(ctx, unit) {
  if (!/^[\w-]+$/.test(unit)) fail('not a unit id: ' + unit)
  const expected = readJson(path.join(REPO, 'docs/anchor/measure/expected', unit + '.json')), outputs = Object.keys(expected.outputs || {}).sort()
  const units = readJson(path.join(REPO, 'docs/anchor/units.json'))
  const find = o => { if (!o || typeof o !== 'object') return null; if (o.id === unit && o.files) return o; for (const v of Object.values(o)) { const r = find(v); if (r) return r } return null }
  const own = (find(units) || {}).files || []
  const jobs = outputs.map(o => {
    if (!own.includes(o) || !inside(ctx.out, path.resolve(ctx.out, o))) fail(o + ' is not one of the files of ' + unit)
    const w = WRITERS.find(x => x.re.test(o))
    if (!w) fail('this tool has no writer for ' + o)
    if (w.page && !ctx.cdnDir) fail('--write ' + unit + ' needs a page: pass --cdn-dir')
    return {o, w, m: w.re.exec(o)}
  })
  const made = []
  const run = async () => { for (const j of jobs) made.push([j.o, await j.w.make(ctx, j.m)]) }
  if (jobs.some(j => j.w.page && !j.w.own)) await withBrowser(ctx, run); else await run()
  for (const [o, body] of made) writeFile(path.join(ctx.out, o), body)
  return {unit, written: made.map(x => x[0])}
}

// ---------------------------------------------------------------- command line
const USAGE = `node tools/anchor-measure.js <command> [options]

commands
  --capture FILE                 write one anchor capture (all probes; --only narrows)
  --probe ID                     run one probe and print one JSON object
  --compare A B                  count the deterministic keys two captures differ in
  --compare-city-canvas BEFORE AFTER AFTER2
                                 city_canvas verdict over three mobile captures
  --declare UNIT --before FILE --after FILE --accept FILE
                                 list the mobile leaves that differ, and those the accept file does not allow
  --census-set                   write the generated-town set (docs/anchor/measure/town-set@<item of --unit>.json, or --out;
                                 an existing set of other names is replaced only through --out); with --probe plan-shas
                                 it is that probe
  --freeze-samples               write docs/anchor/measure/samples.json from the newest town set (once; under --root)
  --calibrate                    time 5 towns and write the wall-time estimate (docs/anchor/measure/run-time.json, or --out)
  --write UNIT                   regenerate the unit's output files (under --root)
  --baseline RUN1 RUN2           two camera captures that agree: write baseline-camera.json, remeasure.json and deferred.json
                                 (under --root)
  --lint-sheet                   count the words in the scale sheet that lean toward a column
  --self-test                    check the tool on synthetic pages in temporary directories; --root names the tree whose
                                 atlas the replays rewrite (n/a when it is not the atlas they were written against)
  --help                         this text

options
  --ref FILE        the reference capture (the unit's before-capture)
  --only A,B        capture: run only these probes; ${BEFORE_STATE.join(' and ')} always run
                    --probe plan-shas: generate only these towns
  --only-added      plan-shas: generate only the towns absent from town-set@1a.json
  --path P          plan-shas: descend (default) or setView (with --ref: towns a pan leaves with the plan of before)
  --resume FILE     plan-shas: keep finished towns here and skip them on a rerun over the same bytes
  --check FILE      probe: exit 0 when the result equals the record, 1 when it differs
  --out FILE        probe, census-set: also write the result here
  --s NUM           --probe epeshu-fit: print only the best coast fit at this scale (0.6 to 1.0), for --out and --check
  --coords FILE     probe G0-3: serve FILE's "city_anchors" object as data/city-anchors.json and predict the trio's plans
  --out-dir DIR     with --coords: write DIR/g0-3.json and DIR/plan-shas.json (every town) and nothing else
  --root DIR        the tree to serve and hash (default: this repo)
  --cdn-dir D       npm pack tarballs that answer every CDN request
  --shots-dir DIR   screenshots go here (default docs/anchor/shots/<unit>)
  --unit ID         the unit (default: the capture file name up to its first ".")
  --jobs N          pages at once (default 1)

probes: ${Object.keys(PROBES).join(', ')}
exit: 0 done; 1 only for --check "differs" and --self-test "failed"; 2 any error
`
const VALUE = ['capture', 'ref', 'only', 'declare', 'before', 'after', 'accept', 'root', 'jobs', 'probe', 's', 'check', 'out', 'cdn-dir', 'shots-dir', 'unit', 'write', 'path', 'resume', 'coords', 'out-dir']
const ARITY = {compare: 2, 'compare-city-canvas': 3, baseline: 2}
const BOOL = ['census-set', 'freeze-samples', 'calibrate', 'only-added', 'lint-sheet', 'self-test', 'help']
const COMMANDS = ['capture', 'probe', 'compare', 'compare-city-canvas', 'declare', 'census-set', 'freeze-samples', 'calibrate', 'write', 'baseline', 'lint-sheet', 'self-test', 'help']
function parse(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].startsWith('--') ? argv[i].slice(2) : null, n = k && (VALUE.includes(k) ? 1 : ARITY[k] || (BOOL.includes(k) ? 0 : null))
    if (n === null || n === undefined) fail('unknown argument ' + argv[i])
    const v = argv.slice(i + 1, i + 1 + n)
    if (v.length !== n || v.some(x => x.startsWith('--'))) fail('--' + k + ' needs ' + n + ' value' + (n > 1 ? 's' : ''))
    o[k] = n === 0 ? true : n === 1 ? v[0] : v
    i += n
  }
  if (o.probe === 'plan-shas') delete o['census-set']   // the probe runs the census itself
  const cmd = COMMANDS.filter(c => c in o)
  if (cmd.length !== 1 && !o.help) fail(cmd.length ? 'one command at a time: ' + cmd.join(', ') : 'no command (--help)')
  return {o, cmd: o.help ? 'help' : cmd[0]}
}
function shotsDir(o, root, unit) {
  const dir = path.resolve(o['shots-dir'] || path.join(REPO, 'docs/anchor/shots', unit))
  if (!inside(path.join(REPO, 'docs/anchor/shots'), dir) && !(root !== REPO && inside(root, dir))) fail('--shots-dir must be under docs/anchor/shots/ (or the --root tree): ' + dir)
  return dir
}
function context(o, unit) {
  const root = path.resolve(o.root || REPO)
  if (!fs.existsSync(path.join(root, 'maps-site/index.html'))) fail('--root has no maps-site/index.html: ' + root)
  const jobs = o.jobs === undefined ? 1 : Number(o.jobs)
  if (!Number.isInteger(jobs) || jobs < 1) fail('--jobs needs a positive integer')
  const s = o.s === undefined ? null : Number(o.s)
  if (Number.isNaN(s)) fail('--s needs a number')
  if (o.path !== undefined && !['descend', 'setView'].includes(o.path)) fail('--path is descend or setView')
  return {root, jobs, s, unit, cdnDir: o['cdn-dir'] || null, refPath: o.ref || null, ref: o.ref ? readJson(path.resolve(o.ref)) : null,
    path: o.path || null, resume: o.resume || null, onlyAdded: !!o['only-added'], towns: null}
}
const emit = v => process.stdout.write(text(v))

async function main(argv) {
  const {o, cmd} = parse(argv)
  if (o.check && cmd !== 'probe') fail('--check goes with --probe')
  if (o.s !== undefined && (cmd !== 'probe' || o.probe !== 'epeshu-fit')) fail('--s goes with --probe epeshu-fit')
  if ((o.coords || o['out-dir']) && (cmd !== 'probe' || o.probe !== 'G0-3')) fail('--coords and --out-dir go with --probe G0-3')
  if (o['out-dir'] && !o.coords) fail('--out-dir goes with --coords')
  if (cmd === 'help') { process.stdout.write(USAGE); return 0 }
  if (cmd === 'lint-sheet') { emit(lintSheet(read(path.join(path.resolve(o.root || REPO), SHEET_MD)))); return 0 }
  if (cmd === 'compare') { const [a, b] = o.compare.map(readJson); emit(compare(a, b)); return 0 }
  if (cmd === 'compare-city-canvas') { emit(cityCanvas(...o['compare-city-canvas'].map(readJson))); return 0 }
  if (cmd === 'baseline') { emit(baseline(path.resolve(o.root || REPO), ...o.baseline.map(readJson))); return 0 }
  if (cmd === 'declare') {
    for (const k of ['before', 'after', 'accept']) if (!o[k]) fail('--declare needs --' + k)
    emit(declare(readJson(o.before), readJson(o.after), readJson(o.accept))); return 0
  }
  if (cmd === 'self-test') {
    const root = path.resolve(o.root || REPO)
    if (!fs.existsSync(path.join(root, 'maps-site/index.html'))) fail('--root has no maps-site/index.html: ' + root)
    return selfTest(root)
  }
  if (cmd === 'write') {
    const ctx = context(o, o.write)
    ctx.out = ctx.root
    emit(await write(ctx, o.write)); return 0
  }
  if (cmd === 'census-set') {   // no default item: town-set@1a.json is the frozen set every later set is measured against (AN33)
    if (!o.unit && !o.out) fail('--census-set needs --unit <unit id> or --out FILE')
    const ctx = context(o, o.unit || null), named = o.out && /town-set@(\w+)\.json$/.exec(o.out)
    const suffix = ctx.unit ? unitSuffix(ctx.unit) : named ? named[1] : null
    const file = path.resolve(o.out || path.join(ctx.root, 'docs/anchor/measure/town-set@' + suffix + '.json'))
    const r = await withBrowser(ctx, () => townSet(ctx, suffix))
    if (!o.out && fs.existsSync(file)) {
      let old = null; try { old = JSON.parse(read(file)) } catch (e) { /* unreadable: refused below */ }
      if (!old || !old.town_set || old.town_set.sha !== r.town_set.sha) fail(rel(file) + ' already holds another town set: name it with --out to replace it')
    }
    writeFile(file, text(r))
    emit(r); return 0
  }
  if (cmd === 'freeze-samples') { emit(freezeSamples(path.resolve(o.root || REPO), o.out)); return 0 }
  if (cmd === 'calibrate') {
    const ctx = context(o, o.unit || null), file = path.resolve(o.out || path.join(ctx.root, 'docs/anchor/measure/run-time.json'))
    const r = await withBrowser(ctx, () => calibrate(ctx))
    writeFile(file, text(r))
    emit(r); return 0
  }
  if (cmd === 'probe') {
    const id = o.probe
    if (!Object.prototype.hasOwnProperty.call(PROBES, id)) fail('unknown probe ' + id + ' (' + Object.keys(PROBES).join(', ') + ')')
    const probe = PROBES[id], ctx = context(o, o.unit || null)
    ctx.probeMode = true
    if (o.only && id !== 'plan-shas') fail('--only goes with --capture or --probe plan-shas')
    ctx.towns = o.only ? o.only.split(',').filter(Boolean) : null
    if (probe.cdn && !ctx.cdnDir) fail('--probe ' + id + ' needs a page from the CDN: pass --cdn-dir')
    if (id === 'epeshu-fit' && ctx.s !== null && !(ctx.s >= 0.6 && ctx.s <= 1)) fail('--s is from 0.6 to 1.0')
    ctx.shotsDir = shotsDir(o, ctx.root, o.unit || 'probe')
    // every argument error before the capture lock: the --ref a probe needs, and the --check record as it is before this run
    if (id === 'identity' || (id === 'footprint-shots' && ctx.ref)) needFootRef(ctx, id)
    if (id === 'plan-shas' && ctx.ref && !(ctx.ref.plan_shas && ctx.ref.plan_shas.rows)) fail(ctx.refPath + ' holds no plan shas')
    if (id === 'plan-shas' && ctx.path === 'setView' && !ctx.ref) fail('--path setView needs --ref <capture>')
    if (id === 'pins' && ctx.ref && !(ctx.ref.static && ctx.ref.static.atlas_fn_sha)) fail(ctx.refPath + ' holds no static pins')
    if (id === 'sim-fingerprint' && ctx.ref && !(ctx.ref.static && ctx.ref.static.sim)) fail(ctx.refPath + ' holds no sim fingerprints')
    if (o.coords) {
      if (ctx.ref) fail('--coords predicts and --ref compares: one of the two')
      const c = readJson(path.resolve(o.coords))
      if (!isObj(c) || !isObj(c.city_anchors)) fail(o.coords + ' holds no "city_anchors" object')
      ctx.coords = c.city_anchors
      ctx.outDir = o['out-dir'] ? path.resolve(o['out-dir']) : null
    }
    if (id === 'G0-3' && ctx.ref && !isObj(ctx.ref.trio_shas)) fail(ctx.refPath + ' holds no predicted trio shas (only an Anchor 6m prediction is a reference)')
    const want = o.check ? readJson(path.resolve(o.check)) : null
    const r = probe.browser ? await withBrowser(ctx, () => probe.run(ctx)) : await probe.run(ctx)
    const out = probe.print ? probe.print(r.out) : r.out
    if (o.out) writeFile(path.resolve(o.out), text(out))
    emit(out)
    if (!o.check) return 0
    if (id === 'epeshu-fit' && ctx.s !== null) {   // the pick file: sheet_sha is provenance and never compared
      const keys = ['s', 'centre', 'rms', 'edge_hit']
      if (!isObj(want) || keys.some(k => want[k] === undefined)) fail(o.check + ' is not an epeshu-fit record')
      return canon(pickKeys(out, keys)) === canon(pickKeys(want, keys)) ? 0 : 1
    }
    return canon(strip(JSON.parse(JSON.stringify(out)), DROP)) === canon(strip(want, DROP)) ? 0 : 1
  }
  const file = path.resolve(o.capture), ctx = context(o, o.unit || path.basename(o.capture).split('.')[0])
  ctx.shotsDir = shotsDir(o, ctx.root, ctx.unit)
  const named = o.only ? o.only.split(',').filter(Boolean) : Object.keys(PROBES)
  const unknown = named.filter(k => !Object.prototype.hasOwnProperty.call(PROBES, k))
  if (unknown.length) fail('--only names no probe: ' + unknown.join(', '))
  if (ctx.path || ctx.onlyAdded) fail('--path and --only-added go with --probe plan-shas')
  const ids = [...new Set(named.concat(BEFORE_STATE))]
  if (ids.some(k => PROBES[k].cdn) && !ctx.cdnDir) fail('--capture fingerprints the sim: pass --cdn-dir')
  const cap = await withBrowser(ctx, () => capture(ctx, ids))
  writeFile(file, text(cap))
  log('wrote ' + rel(file))
  return 0
}

// ---------------------------------------------------------------- self-test: synthetic pages, temporary directories only
// the print and art models on drawn pixels: every expectation is set by the drawing itself
function modelSynth(same, ok) {
  const paper = (w, h, rgb) => { const d = new Uint8Array(w * h * 3); for (let i = 0; i < d.length; i += 3) d.set(rgb, i); return {w, h, d} }
  const paint = (img, rgb, test) => { for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (test(x + 0.5, y + 0.5)) img.d.set(rgb, (y * img.w + x) * 3) }
  const SEA = [159, 152, 117], INK = [20, 20, 20], disc = (cx, cy, r, hole = 0) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r && d >= hole }
  const coast = paper(60, 40, LAND_RGB)
  paint(coast, SEA, x => x < 30); paint(coast, SEA, disc(46, 20, 6))
  const sea = printMask(coast)
  same('print mask: sea that reaches the frame is water, an inland pool is not', [sea[20 * 60 + 10], sea[20 * 60 + 46], sea[20 * 60 + 55]], [1, 0, 0])
  const sheet = paper(80, 50, LAND_RGB)
  paint(sheet, INK, disc(20, 25, 6, 4)); paint(sheet, INK, disc(55, 25, 8, 6)); paint(sheet, INK, disc(55, 25, 3))
  const found = rings(sheet).map(r => [r.kind, r2(r.x), r2(r.y)]).sort()
  same('rings: a ring and a double ring are read with their centres in atlas px', found, [['double', 27.5, 12.5], ['ring', 10, 12.5]])
  const clean = paper(40, 30, LAND_RGB), rows = [4, 4, 6, 8, 8, 6, 4, 4]
  paint(clean, INK, disc(20, 14, 8)); paint(clean, LAND_RGB, (x, y) => Math.abs(x - 20) < rows[Math.floor(y) - 10] / 2)
  same('rings: a clean 8 x 8 ring of area 44 is read', rings(clean).map(r => [r.kind, r2(r.x), r2(r.y)]), [['ring', 10, 7]])
  // a wavy river with a thread of water-pale paper beside it, a ruled line, and a wavy coast on open water
  const bank = y => 60 + 8 * Math.sin(y / 17), bed = x => 250 + 20 * Math.sin(x / 25), chart = paper(440, 440, LAND_RGB), wetted = new Uint8Array(440 * 440)
  paint(chart, INK, (x, y) => (x > bank(y) + 20 && Math.abs(y - bed(x)) < 2) || (x > bank(y) + 20 && Math.abs(y - 100) < 1.5) || Math.abs(x - bank(y)) < 2)
  for (let i = 0; i < wetted.length; i++) { const x = i % 440 + 0.5, y = Math.floor(i / 440) + 0.5, under = y - bed(x); wetted[i] = x < bank(y) - 2 || (x > bank(y) + 20 && under > 2 && under < 6) ? 1 : 0 }
  const stream = riverMask(chart, wetted), inked = test => stream.some((v, i) => v && test(i % 440 + 0.5, Math.floor(i / 440) + 0.5))
  same('rivers: the river stays, its pale edge being no sea; the ruled line and the coast do not', [inked((x, y) => x > 200 && Math.abs(y - bed(x)) < 2), inked((x, y) => x > 200 && Math.abs(y - 100) < 2), inked((x, y) => Math.abs(x - bank(y)) < 3 && y < 90)], [true, false, false])
  const dotted = paper(80, 40, LAND_RGB)
  for (const x of [10, 22, 70]) paint(dotted, INK, disc(x, 20, 3))
  same('road dots: chained dots count, a lone one does not', roadDots(dotted).map(pt2), [[5, 10], [11, 10]])
  const m = Uint8Array.from({length: 500}, (_, i) => i % 7 < 3 || i > 450 ? 1 : 0)
  same('run-length masks round trip', sha(unrle(rleOf(m), m.length)), sha(m))
  const line = Array.from({length: 40}, (_, i) => [i, 10])
  same('chamfer: a chart one px off its print reads 1 px both ways', (c => [c.art_to_print.rms, c.print_to_art.rms])(chamfer(line.map(p => [p[0], 11]), line, [-5, 0, 45, 20])), [1, 1])
  same('road offset: dots 3 px beside a way', normalOffsets([[0, 0], [100, 0]], Array.from({length: 26}, (_, i) => [i * 4, 3])).median, 3)
  // a chart that is all land over a print whose left half is sea
  const W = {x0: 0, y0: 0, w: 80, h: 80}, half = Uint8Array.from({length: 6400}, (_, i) => i % 80 < 40 ? 1 : 0), art = {w: 4, h: 4, mask: new Uint8Array(16)}, box = [10, 10, 30, 30]
  const cut = clipRing(W, half, art, box, 0.25)
  same('seam: the clip cuts the chart back to print land', [seamAreas(W, half, art, box).land_over_sea, seamAreas(W, half, art, box, cut.uv).land_over_sea, cut.ring.length, hausdorff(densify(cut.ring, 0.1, true), cut.raw) <= 0.25], [200, 0, 4, true])
  const fit = fitCircle(Array.from({length: 24}, (_, i) => [7 + 3 * Math.cos(i), -2 + 3 * Math.sin(i)]))
  const paint1 = Uint8Array.from({length: 1600}, (_, i) => i % 40 < 22 || i === 835 ? 1 : 0)
  same('drawn: a coast one px off its print, and the paint that lands on the wrong side', (m => [m.coast_vs_print_rms, m.seam_bands_visible])(drawnMeasure({...W, waterMask: half}, paint1, box, 0.5, 40)), [1, 20])
  same('record clip: percent pairs and a CSS polygon read alike', [recordClip({clip: [[0, 0], [100, 0], [100, 50]]}), recordClip({clip: {ring: 'polygon(0% 0%, 100% 0%, 100% 50%)'}}), recordClip({s: 1})], [[[0, 0], [1, 0], [1, 0.5]], [[0, 0], [1, 0], [1, 0.5]], null])
  same('circle fit', [r4(fit.x), r4(fit.y), r4(fit.r), r4(fit.rms)], [7, -2, 3, 0])
  const whole = {named_ways_sha: 'x', sun_road: {offset_px: {median: 1}, remeasure: {verdict: 'confirmed'}}, network: {coverage: 0, art_to_print: {n: 1, rms: 1, p95: 1}, print_to_art: {n: 0, rms: null, p95: null}}, windows: {a: {art_to_print: {n: 1, rms: 1, p95: 1}, print_to_art: {n: 1, rms: 1, p95: 1}}}}
  same('roads: a whole record misses nothing', missingMeasures(whole, ['a']), 0)
  same('roads: an absent window is missed both ways', missingMeasures(whole, ['a', 'b']), 2)
  ok('roads: an empty record misses its measures', missingMeasures({}, []) >= 5, missingMeasures({}, []))
  const here = {atlasX: 100, atlasY: 100, kind: 'town'}, far = roadMeasures([{pts: [[0, 0], [10, 0]]}], [[100, 100]], {a: here, b: {...here, atlasX: 500}}, {town: 4}).windows
  same('roads: a printed road with no way near keeps its window, and so does a bare anchor', ['a', 'b'].map(k => [far[k].art_to_print.n, far[k].print_to_art.n]), [[0, 1], [0, 0]])
  same('colour distance of a colour from itself', deltaE76(SEA, SEA), 0)
  const fillOf = sea_rgb => Buffer.from(seaFill({...W, sea_rgb, waterMask: half}, box).url.split(',')[1], 'base64').toString()
  ok('sea fill: painted in the colour the window measures', fillOf([1, 2, 3]).includes('fill="rgb(1,2,3)"'), fillOf([1, 2, 3]))
  same('sea fill: a window with no measured sea fails', (() => { try { fillOf(null); return 'painted' } catch (e) { return 'failed' } })(), 'failed')
}
// a six-town print: two on their ○ by the (-1,-1) rule, one on its label, one trio town, one uncharted, one removed, one census add
function ringsSynth(put, root, same) {
  const rings = [['r1', 100, 100, 'ring'], ['r2', 200, 100, 'ring'], ['r3', 300, 100, 'ring'], ['r4', 400, 100, 'double'], ['r5', 500, 100, 'ring'], ['r6', 600, 100, 'ring']].map(([id, x, y, kind]) => ({id, x, y, kind}))
  const named = (ring, name, extra) => ({ring, name, marker_act: 'matched', marker_owner: 'census', anchor_owner: 'none', ...extra})
  const census = {rings_sha256: sha(JSON.stringify(rings)), renames: {Oldname: 'Newname'}, removals: ['Gone'], keeps: ['Blank'], points: [],
    rings: [named('r1', 'Onea'), named('r2', 'Newname'), named('r3', 'Label'), named('r4', 'Kanae'), named('r5', 'Summarch'), named('r6', 'Added', {marker_act: 'add', anchor_owner: 'a3c'})]}
  const file = (f, v) => put('table/' + f, text(v)), at = (atlasX, atlasY) => ({atlasX, atlasY, kind: 'town'})
  const data = {Onea: at(99, 99), Oldname: at(199, 99), Label: at(330, 100), Kanae: at(410, 100), Blank: at(900, 900), Gone: at(120, 100)}
  put('table/maps-site/index.html', "CITY_ANCHORS['Summarch']={atlasX:520,atlasY:100,kind:'town'};var FOOT_R={town:14};")
  file('maps-site/data/city-anchors.json', data)
  file('maps-site/data/maps_markers.json', [['Label', 300, 102], ['Onea', 100, 100]].map(([name, x, y]) => ({type: 'Settlements', name, x, y})))
  file(RINGS_FILE, {rings}); file(CENSUS_FILE, census)
  file('docs/anchor/anchor-correction-table.json', {rows: [{name: 'Label'}, {name: 'Summarch'}]})
  file('docs/anchor/anchors-off-print.json', {summary: {over_3px: ['Kanae', 'Blank', 'Gone']}})
  file('maps-site/data/factions.json', [{seat: {label: 'Summarch', x: 520, y: 100}}])
  const before = probeRings({root}).out
  same('rings probe: scope, known positives and the marker count', [before.rings.anchors, before.rings.scope, before.rings.within3px_of_98, before.rings.over3px_set_mismatch, before.rings.gt5px, before.summarch.literal_to_ring, before.summarch.twins], [7, 5, 2, 0, ['Label'], 20, 2])
  const a = ringAnalysis(root), moved = movedRows(a)
  same('table: the (-1,-1) rule is read off the on-ring anchors', [a.convention['○'].chosen, a.convention['○'].offset, a.convention['◉'].chosen], ['ring_minus_1_1', [-1, -1], 'ring_centre'])
  same('table: verdicts, the renamed town and the keeps', a.rows.map(r => [r.name, r.verdict, r.group]),
    [['Blank', 'keep', null], ['Gone', 'remove', 'census'], ['Kanae', 'move', 'trio'], ['Label', 'move', null], ['Oldname', 'keep', null], ['Onea', 'keep', null], ['Summarch', 'move', null]])
  same('moved rows: move, removal and census add, by name', moved.rows.map(r => [r.name, r.from, r.to, r.group]),
    [['Added', null, [599, 99], 'census'], ['Gone', [120, 100], null, 'census'], ['Kanae', [410, 100], [400, 100], 'trio'], ['Label', [330, 100], [299, 99], null], ['Summarch', [520, 100], [499, 99], null]])
  file(ROWS_FILE, moved)
  const red = probeRings({root}).out
  file('maps-site/data/city-anchors.json', {...data, Label: at(299, 99)})
  put('table/maps-site/index.html', "CITY_ANCHORS['Summarch']={atlasX:499,atlasY:99,kind:'town'};var FOOT_R={town:14};")
  file('maps-site/data/factions.json', [{seat: {label: 'Summarch', x: 499, y: 99}}])
  const green = probeRings({root}).out, census3c = probeRings({root, unit: 'A3c-U1-before'}).out
  same('moved distance: the ungrouped rows before and after, the census group once its unit is named', [red.anchor.moved_ring_dist_max, green.anchor.moved_ring_dist_max, green.summarch.twin_offset_max, census3c.anchor.moved_missing, census3c.anchor.moved_ring_dist_max], [31.02, 0, 0, fs.existsSync(path.join(REPO, 'docs/anchor/units.json')) ? 1 : 0, fs.existsSync(path.join(REPO, 'docs/anchor/units.json')) ? null : 0])
  same('a tree short of a trio town has no trio distance', green.trio.ring_dist_max, null)
  file(CENSUS_FILE, {...census, rings_sha256: 'x'})
  same('a census cut from other rings is refused', (() => { try { ringAnalysis(root); return 'read' } catch (e) { return 'refused' } })(), 'refused')
  file(CENSUS_FILE, census)
}
// the camera harness on the synthetic page: an ease-down after a pan, a fly on the stepped clock, a timer that waits for its step
function cameraSynth(ctx) {
  return withCam(ctx, 'desktop', {}, async C => {
    await C.go(1236, 1415, 11, 900)
    const z0 = (await C.view()).z, m = await C.mark()
    await C.ev(() => { window.__t = 0; setTimeout(() => { window.__t = 1 }, 1000); window.ATLAS.map.panBy([7200, 0], {animate: false}) })
    await C.step(500)
    const early = await C.ev(() => window.__t)
    await C.step(600)
    const late = await C.ev(() => window.__t), dz = r4(z0 - Math.min(...(await C.frames(m)).map(q => q.z)))
    await C.call('descend', 'Epēshu')
    await C.step(3000)
    return {z0, dz, early, late, landed: (await C.view()).z, frames: await C.frames()}
  })
}
function synthPage(v) {
  return `<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="leaflet.css">
<style>html,body,#map{margin:0;height:100%}.poi-mk{width:22px;height:22px;box-sizing:border-box;border:2px solid #222;border-radius:50%}</style>
<div id="map"></div><script src="leaflet.js"></script><script>
(function(){
var NZ=4,map=L.map('map',{crs:L.CRS.Simple,zoomSnap:0,minZoom:-4,maxZoom:11.5,fadeAnimation:false,zoomAnimation:${!!v.anim},markerZoomAnimation:false,attributionControl:false});
['pCityWash','pCity','pCityPOI'].forEach(function(n,i){map.createPane(n).style.zIndex=450+i;});
function px(x,y){return map.unproject([x,y],NZ);}
function art(c){var e=document.createElement('canvas');e.width=e.height=64;var g=e.getContext('2d');g.fillStyle=c;g.fillRect(0,0,64,64);return e.toDataURL();}
var CITY_ANCHORS={'Epēshu':{atlasX:1236,atlasY:1415,kind:'capital'},'Summarch':{atlasX:523,atlasY:58,kind:'town'},'Testby':{atlasX:${1300 + (v.move || 0)},atlasY:1444,kind:'town'}};
var CITYREG={'Epēshu':{url:art('${v.art || '#a33'}'),w:3072,h:3072,prov:'canon',pois:[{n:1,name:'Gate',x:768,y:768},{n:2,name:'Quay',x:2304,y:1920}]},
'Summarch':{url:art('#3a3'),w:3072,h:3072,prov:'canon',pois:[{n:1,name:'Hall',x:1536,y:1536}]}};
function footR(k){return k==='capital'?26:14;}
var S=${v.s || 1};
function cityBox(a,w,h){var r=S*footR(a.kind),m=Math.max(w,h),hw=r*w/m,hh=r*h/m;return{hw:hw,hh:hh,x0:a.atlasX-hw,y0:a.atlasY-hh,x1:a.atlasX+hw,y1:a.atlasY+hh,fw:2*hw,fh:2*hh};}
function cityMaxZ(a,w,h){return Math.min(11.5,NZ+Math.log2(Math.max(w,h)/(2*S*footR(a.kind))));}
function worldPOICoord(k,n){var a=CITY_ANCHORS[k],r=CITYREG[k],p=r.pois.filter(function(q){return q.n===n;})[0],b=cityBox(a,r.w,r.h);return px(b.x0+p.x/r.w*b.fw,b.y0+p.y/r.h*b.fh);}
function box(a,b,f,o){return L.latLngBounds(px(a.atlasX-b.hw*f+o,a.atlasY-b.hh*f),px(a.atlasX+b.hw*f+o,a.atlasY+b.hh*f));}
function pin(ll,title,pane,html,size){var m=L.marker(ll,{pane:pane||'markerPane',title:title,icon:L.divIcon({className:'',iconSize:[size,size],iconAnchor:[size/2,size/2],html:html})});m.addTo(map);return m;}
var curName=null,cur=[],pois=[],SWAPPED={};
function clear(){cur.concat(pois).forEach(function(l){map.removeLayer(l);});cur=[];pois=[];curName=null;}
function update(){var c=map.project(map.getCenter(),NZ),z=map.getZoom(),near=null;
for(var k in CITYREG){var p=CITY_ANCHORS[k];if(Math.hypot(c.x-p.atlasX,c.y-p.atlasY)<=3*footR(p.kind))near=k;}
var a=near&&CITY_ANCHORS[near],r=near&&CITYREG[near],cap=r?cityMaxZ(a,r.w,r.h):8;${v.ratchet ? 'cap=Math.max(cap,z);' : ''}
if(Math.abs(map.getMaxZoom()-cap)>0.001)map.setMaxZoom(cap);
var want=(r&&z>6.5)?near:null;
if(want!==curName){clear();if(want){curName=want;var b=cityBox(a,r.w,r.h),wash=L.imageOverlay(art('#cc8'),box(a,b,1.7,${v.washOff || 0}),{pane:'pCityWash'}).addTo(map);cur.push(wash);
${v.washSwap ? `if(!SWAPPED[want]){SWAPPED[want]=1;setTimeout(function(){if(curName!==want)return;map.removeLayer(wash);cur.push(L.imageOverlay(art('#cc9'),box(a,b,1.7,0),{pane:'pCityWash'}).addTo(map));},300);}` : ''}
cur.push(L.imageOverlay(r.url,box(a,b,1,0),{pane:'pCity'}).addTo(map));}}
if(curName&&z>=8&&!pois.length)CITYREG[curName].pois.forEach(function(q){pois.push(pin(worldPOICoord(curName,q.n),q.name,'pCityPOI','<div class="poi-mk">'+q.n+'</div>',22));});
if((!curName||z<8)&&pois.length){pois.forEach(function(l){map.removeLayer(l);});pois=[];}}
map.on('moveend zoomend',update);
map.setView(px(1236,1415),5,{animate:false});
pin(px(1236,1415),'Epēshu',null,'<b>o</b>',10);
pin(px(CITY_ANCHORS.Testby.atlasX,1444),'Testby',null,'<b>t</b>',10);
${v.extra ? "pin(px(2400,900),'Elsewhere',null,'<b>x</b>',10);" : ''}
${v.error ? "console.error(new Error('synthetic fault'));" : ''}
${v.cap ? `CITY_ANCHORS.Ruinby={atlasX:1146,atlasY:1420,kind:'ruin'};CITY_ANCHORS.Southby={atlasX:1165,atlasY:1510,kind:'village'};
function placedAnchor(k){var a=CITY_ANCHORS[k];return ${v.placed ? '{atlasX:a.atlasX-6,atlasY:a.atlasY+4,kind:a.kind,s:0.6}' : 'a'};}
function capAt(x,y){x-=${v.capOff || 0};var best,bd=1e9;for(var k in CITY_ANCHORS){var d=Math.hypot(CITY_ANCHORS[k].atlasX-x,CITY_ANCHORS[k].atlasY-y);if(d<bd){bd=d;best=k;}}
var a=CITY_ANCHORS[best],r=CITYREG[best];return r&&bd<=3*footR(a.kind)?cityMaxZ(a,r.w,r.h):8;}` : ''}
var MASKQ={};
function grow(k){var g=${JSON.stringify(v.gen || {})};if(!${!!v.gen}||CITYREG[k]||MASKQ[k])return;MASKQ[k]={applied:false};
setTimeout(function(){if(g.stuck===k)return;var u=art('#'+(10+k.length)+'8')+'|'+(g.twin&&g.twin.indexOf(k)>=0?'twin':k);
if(g.flaky===k)u+=crypto.getRandomValues(new Uint32Array(1))[0];if(g.dpr===k&&devicePixelRatio>2.5&&devicePixelRatio<2.7)u+='dpr';
${v.data ? "u+='|'+CITY_ANCHORS[k].atlasX;CITY_ANCHORS[k]._appr={land:[0],sea:[Math.PI/2]};" : ''}CITYREG[k]={url:u,w:64,h:64,prov:'invented'};MASKQ[k].applied=true;},100);}
map.on('moveend',function(){if(map.getZoom()<=6.5)return;var c=map.project(map.getCenter(),NZ),best,bd=1e9;for(var k in CITY_ANCHORS){var p=CITY_ANCHORS[k],d=Math.hypot(c.x-p.atlasX,c.y-p.atlasY);if(d<bd){bd=d;best=k;}}grow(best);});
for(var t of ${JSON.stringify(v.towns || [])})CITY_ANCHORS[t[0]]={atlasX:t[1],atlasY:t[2],kind:t[3]};
${v.gen ? "function nearestCity(x,y){var best,bd=1e9;for(var k in CITY_ANCHORS){var p=CITY_ANCHORS[k],d=Math.hypot(x-p.atlasX,y-p.atlasY);if(d<bd){bd=d;best=k;}}return {name:best};}" : ''}
function flyIntoCity(k,n){if(CITY_ANCHORS[k]&&!CITYREG[k]&&${!!v.gen}){grow(k);return true;}var a=CITY_ANCHORS[k],r=CITYREG[k];if(!r)return false;${v.lateThrow ? 'setTimeout(function(){null.boom();},500);' : ''}var d=n?worldPOICoord(k,n):px(a.atlasX,a.atlasY),t=Math.max(map.getZoom(),cityMaxZ(a,r.w,r.h)-0.5);requestAnimationFrame(function(){map.flyTo(d,t${v.ratchet ? ',{duration:1.4}' : ''});});return true;}
${v.bootThrow ? "throw new Error('boot fault');" : ''}
function publish(){window.ATLAS={map:map,ready:true,cityAnchors:CITY_ANCHORS,cityReg:CITYREG,descend:${v.throwDescend ? "function(){throw new TypeError('app regression');}" : 'flyIntoCity'},contents:{close:function(){}}};}
${v.data ? "var FOOT_R={town:14,village:9};fetch('data/city-anchors.json').then(function(r){return r.json();}).then(function(d){for(var k in d)CITY_ANCHORS[k]=d[k];publish();});" : 'publish();'}
})();
</script>
`
}
// The consumers findings replayed on the real atlas (a copy of maps-site with exact replacements, each asserted to apply once).
// BASE plays Anchors 2 and 4 as the plan words them: Epēshu placed (-6,+4) at s 0.6, every reader through placedAnchor, capAt
// (3 footR around the placed record) and worldCityUpdate's ratchet max(capAt, z). The strings are those of the pre-Anchor-2 atlas:
// a unit that rewrites these lines updates them here with it. REPLAY_ATLAS_SHA is that atlas (HEAD at Anchor 1a): on any other
// maps-site/index.html the replays are reported n/a, never failed, and every other check still runs.
const REPLAY_ATLAS_SHA = '5bff0bb1dd9de1562bb634670c38a6f613c277d281749342378044113117bad9'
const REPLAY_BASE = [
  ['function cityBox(a,w,h){var r=footR(a.kind),mx', 'function cityBox(a,w,h){var r=footR(a.kind)*(a.s||1),mx'],
  ['function cityMaxZ(a,w,h){var r=footR(a.kind),mx', 'function cityMaxZ(a,w,h){var r=footR(a.kind)*(a.s||1),mx'],
  ['    return Math.min(Z_STREET,NZ+log2(mx/(2*r)));}\n', `    return Math.min(Z_STREET,NZ+log2(mx/(2*r)));}
  function placedAnchor(k){var a=CITY_ANCHORS[k];if(k!=='Epēshu'||!a)return a;
    return {atlasX:a.atlasX-6,atlasY:a.atlasY+4,kind:a.kind,harbor:a.harbor,sea:a.sea,s:0.6};}
  function capAt(x,y){var best=null,bd=Infinity,ba=null;
    for(var j in CITY_ANCHORS){var q=placedAnchor(j),d=Math.hypot(q.atlasX-x,q.atlasY-y);if(d<bd){bd=d;best=j;ba=q;}}
    var reg=best&&bd<=3*footR(ba.kind)&&registryFor(best);
    return reg?Math.min(Z_STREET,cityMaxZ(ba,reg.w,reg.h)):Z_OPEN_MAX;}
`],
  ['    for(var k in CITY_ANCHORS){var a=CITY_ANCHORS[k];', '    for(var k in CITY_ANCHORS){var a=placedAnchor(k);'],
  ['a=CITY_ANCHORS[cityAnchorKey(name)],p=poiByN(name,n);', 'a=placedAnchor(cityAnchorKey(name)),p=poiByN(name,n);'],
  ['    var reg=CITYREG[key],a=CITY_ANCHORS[key]; if(!reg||!a)return;\n', '    var reg=CITYREG[key],a=placedAnchor(key); if(!reg||!a)return;\n'],
  ['CITYVIEW.wash=washMake(key,CITYREG[key],CITY_ANCHORS[key]);', 'CITYVIEW.wash=washMake(key,CITYREG[key],placedAnchor(key));'],
  ['    var reg=CITYREG[key],a=CITY_ANCHORS[key]; if(!reg||!a)return false;', '    var reg=CITYREG[key],a=placedAnchor(key); if(!reg||!a)return false;'],
  ['    var allowed=reg?cityMaxZ(near.a,reg.w,reg.h):Z_OPEN_MAX;', '    var allowed=Math.max(capAt(cp.x,cp.y),z);']
]
const REPLAY_FILES = {'data/city-registration.json': text({_readme: 'per-city placement records', charts: {'Epēshu': {dx: -6, dy: 4, s: 0.6}}})}   // BASE's record; null = no file
const PLACED_AT = "if(k!=='Epēshu'||!a)return a;"
const RECORD_AT = '      descend:function(n,poi){return flyIntoCity(n,poi||0);},\n'
const recordFn = (a, drawn) => RECORD_AT + `      cityRecord:function(n){var k=cityAnchorKey(n),a=CITY_ANCHORS[k],p=placedAnchor(k),r=CITYREG[k];return {box:cityBox(${a},r.w,r.h),s:p.s||1,z_native:cityMaxZ(p,r.w,r.h),${drawn ? 'top:11.5,hasDrawn:true' : 'hasDrawn:false'}};},\n`
const CANON_STREET = ['    var reg=best&&bd<=3*footR(ba.kind)&&registryFor(best);\n    return reg?Math.min(Z_STREET,cityMaxZ(ba,reg.w,reg.h)):Z_OPEN_MAX;}',
  "    var reg=best&&bd<=3*footR(ba.kind)*(ba.s||1)&&registryFor(best);\n    return reg?(reg.prov==='canon'?Z_STREET:Math.min(Z_STREET,cityMaxZ(ba,reg.w,reg.h))):Z_OPEN_MAX;}"]
// zero: the spread a correct app must score; key: the consumer the mutation breaks, and the value the finding measured for Epēshu;
// shows: consumers that must read above 0 for Epēshu (with a spread), whatever the size;
// unplaced: placedAnchor_vs_CITY_ANCHORS_mismatch the mutation must score, as every key of the town set less this many
const REPLAYS = [
  {name: 'a4-full', zero: true, what: 'a full Anchor 4 app (sea fill in pCityWash, cityRecord, a {charts:...} registration file)', muts: [
    ['    CITYVIEW.wash=washMake(key,reg,a);\n', `    CITYVIEW.wash=washMake(key,reg,a);
    if(key==='Epēshu'){var sb=cityBox(a,reg.w,reg.h);CITYVIEW.sea=L.imageOverlay('data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#9f9875"/></svg>'),L.latLngBounds(px(a.atlasX-sb.hw*1.7,a.atlasY),px(a.atlasX,a.atlasY+sb.hh*1.7)),{pane:'pCityWash',zIndex:2,interactive:false,opacity:overlayOpacity(map.getZoom())}).addTo(map);}
`],
    ['    if(CITYVIEW.wash&&map.hasLayer(CITYVIEW.wash))map.removeLayer(CITYVIEW.wash);\n', '    if(CITYVIEW.wash&&map.hasLayer(CITYVIEW.wash))map.removeLayer(CITYVIEW.wash);\n    if(CITYVIEW.sea&&map.hasLayer(CITYVIEW.sea))map.removeLayer(CITYVIEW.sea);CITYVIEW.sea=null;\n'],
    [RECORD_AT, recordFn('p')]]},
  {name: 'a2-pass', zero: true, what: 'Anchor 2\'s pass-through placedAnchor with no record file', muts: [[PLACED_AT, 'return a;']], files: {'data/city-registration.json': null}},
  {name: 'fp1-anchor8', zero: true, what: 'capAt returning Z_STREET in the canon catchments of a drawn band (Anchor 8: hasDrawn, top 11.5)', muts: [CANON_STREET, [RECORD_AT, recordFn('p', true)]]},
  {name: 'reg1-street', shows: ['capAt', 'mapCap'], what: 'an Anchor 4 app (hasDrawn:false) whose capAt returns Z_STREET in the canon catchments', muts: [CANON_STREET, [RECORD_AT, recordFn('p')]]},
  {name: 'fp3-wide', zero: true, what: 'a 4 footR catchment at s 0.6', muts: [
    ['    var reg=best&&bd<=3*footR(ba.kind)&&registryFor(best);', '    var reg=best&&bd<=4*footR(ba.kind)&&registryFor(best);'],
    ['if(best&&bd<=3*footR(ba.kind))', 'if(best&&bd<=4*footR(ba.kind))']]},
  {name: 'fn1-ensure', key: 'wash', want: 22.4772, what: 'a raw anchor at ensureCityOverlay\'s washMake', muts: [['    CITYVIEW.wash=washMake(key,reg,a);', '    CITYVIEW.wash=washMake(key,reg,CITY_ANCHORS[key]);']]},
  {name: 'fn1-refresh', key: 'wash', want: 22.4772, what: 'a raw anchor at washRefresh\'s washMake', muts: [['CITYVIEW.wash=washMake(key,CITYREG[key],placedAnchor(key));', 'CITYVIEW.wash=washMake(key,CITYREG[key],CITY_ANCHORS[key]);']]},
  {name: 'fn2-fly', key: 'fly', want: 20.8, what: 'flyIntoCity\'s cz from the raw anchor', muts: [['    var cz=cityMaxZ(a,reg.w,reg.h);', '    var cz=cityMaxZ(CITY_ANCHORS[key],reg.w,reg.h);']]},
  {name: 'fn3-nearest', key: 'nearestCity', want: 7.2111, what: 'nearestCity over the raw anchors', muts: [['    for(var k in CITY_ANCHORS){var a=placedAnchor(k);', '    for(var k in CITY_ANCHORS){var a=CITY_ANCHORS[k];']]},
  {name: 'fn4-record', key: 'record', want: 15.6924, what: 'cityRecord\'s box from the raw anchor', muts: [[RECORD_AT, recordFn('a')]]},
  {name: 'reg1-shifted', unplaced: 0, what: 'a pass-through that returns every anchor shifted 5 px with s:1, no record file', files: {'data/city-registration.json': null}, muts: [
    ['  function placedAnchor(k){var a=CITY_ANCHORS[k];' + PLACED_AT + '\n    return {atlasX:a.atlasX-6,atlasY:a.atlasY+4,kind:a.kind,harbor:a.harbor,sea:a.sea,s:0.6};}',
      '  function placedAnchor(k){var a=CITY_ANCHORS[k];return a&&{atlasX:a.atlasX+5,atlasY:a.atlasY,kind:a.kind,harbor:a.harbor,sea:a.sea,prov:a.prov,s:1};}']]},
  {name: 'reg1-leaked', unplaced: 1, what: 'Epēshu\'s record right and every other key 5 px off with s:1', muts: [
    [PLACED_AT, "if(!a)return a;if(k!=='Epēshu')return {atlasX:a.atlasX+5,atlasY:a.atlasY,kind:a.kind,harbor:a.harbor,sea:a.sea,prov:a.prov,s:1};"]]},
  {name: 'reg1-spread', unplaced: 1, what: 'Epēshu\'s record applied to every generated town', muts: [[PLACED_AT, 'if(!a)return a;']]}
]
function replaySite(tmp, c, root) {   // a copy of the tree's maps-site: the html rewritten, data/ a real directory, everything else linked
  const src = path.join(root, 'maps-site'), dir = path.join(tmp, c.name, 'maps-site'), missed = []
  fs.mkdirSync(path.join(dir, 'data'), {recursive: true})
  for (const e of fs.readdirSync(src)) if (e !== 'index.html' && e !== 'data') fs.symlinkSync(path.join(src, e), path.join(dir, e))
  for (const e of fs.readdirSync(path.join(src, 'data'))) fs.symlinkSync(path.join(src, 'data', e), path.join(dir, 'data', e))
  let t = read(path.join(src, 'index.html'))
  for (const [from, to] of REPLAY_BASE.concat(c.muts)) { const n = t.split(from).length - 1; if (n !== 1) missed.push({times: n, text: from.slice(0, 70)}); else t = t.split(from).join(to) }
  fs.writeFileSync(path.join(dir, 'index.html'), t)
  for (const [f, body] of Object.entries({...REPLAY_FILES, ...c.files})) { fs.rmSync(path.join(dir, f), {force: true}); if (body !== null) writeFile(path.join(dir, f), body) }
  return {root: path.join(tmp, c.name), missed}
}
async function selfTest(atlasRoot = REPO) {   // atlasRoot: the tree whose maps-site the replays rewrite (--root)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-self-')), checks = [], replays = {}
  const ok = (name, pass, got) => { checks.push({name, pass: !!pass, ...(pass ? {} : {got})}); log((pass ? 'ok   ' : 'FAIL ') + name + (pass ? '' : ' ' + JSON.stringify(got))) }
  const put = (f, s) => { writeFile(path.join(tmp, f), s); return path.join(tmp, f) }
  const same = (name, got, want) => ok(name, canon(got) === canon(want), got)
  try {
    const remeasure = path.join(REPO, 'docs/anchor/measure/remeasure.json')
    const units = ['atlas_px', 'atlas_px2', 'screen_px', 'zoom', 'deg', 'deltaE', 'ms', 'count', 'bool', 'categorical']
    modelSynth(same, ok)
    frameCases(ok)
    same('every plan §2.4 unit has its floor', units.map(u => FLOORS[u]), [0.5, 1, 1, 0.05, 1, 1, 50, 0, 0, 0])
    same('every remeasure row of this unit has a floor', ROWS.map(r => r[2]).filter(u => !(u in FLOORS)), [])
    same('verdict: confirmed within max(10 %, floor) of the figure or inside its range, else revised',
      [[2.3, 2.33, 'zoom'], [1113, 754.92, 'atlas_px'], [1, 1.27, 'screen_px'], [0, 0, 'count'], [0, 1, 'count'], [[6.4, 8.2], 7.33, 'zoom'], [[6.4, 8.2], 5.65, 'zoom'], [true, true, 'bool'], [true, false, 'bool'], [3, null, 'zoom']]
        .map(a => judge(...a).verdict === 'confirmed' ? 1 : 0), [1, 0, 1, 1, 0, 1, 0, 1, 0, 0])
    const sheetDeferred = deferredRows({P15: {hidden: 3, river_towns: 4}, S13: {fingerprint_unchanged: true, rng_next_unchanged: true}, S22: {matched: 1, median_deg: 2, unmatched_atlas: 0, unmatched_sim: 0}})
    same('deferred rows follow the README §9 schema', sheetDeferred.filter(r => !(typeof r.probe === 'string' && ['reason', 'trips_when', 'action'].every(k => typeof r[k] === 'string') &&
      ['pending', 'clear', 'tripped', 'handed_off'].includes(r.verdict) && r.tripped === (r.verdict === 'tripped') && (r.verdict !== 'handed_off' || (r.to && !r.title && !r.above && !r.class)))), [])
    same('one deferred row per probe, and no report ever trips', [new Set(sheetDeferred.map(r => r.probe)).size, sheetDeferred.filter(r => r.tripped).length], [sheetDeferred.length, 0])
    same('the sheet lint counts leaning words only', [lintSheet('the better column; we recommend 0.60').preference_words, lintSheet('coast fit 0.60, sim fit 1.00, goods of the Māmban').preference_words], [2, 0])
    const bowl = (x, y) => (dx, dy) => (dx - x) ** 2 + (dy - y) ** 2, fit = f => [f.dx, f.dy, f.edge_hit, f.grid.dx, f.edge_sides]
    same('the centre grid widens toward a best on its edge, to 32, and then reports the edge', [fit(adaptiveFit(bowl(3, -2))), fit(adaptiveFit(bowl(25, 0))), fit(adaptiveFit(bowl(-50, 0)))],
      [[3, -2, false, [-16, 16], []], [25, 0, false, [-16, 32], []], [-32, 0, true, [-32, 16], ['W']]])
    same('gate bearings pair closest first, each once', pairGates([10, 180], [350, 12, 90]), {matched: [{atlas_deg: 10, sim_deg: 12, diff_deg: 2}, {atlas_deg: 180, sim_deg: 90, diff_deg: 90}], unmatched_atlas: [], unmatched_sim: [350]})
    const unitsFile = path.join(REPO, 'docs/anchor/units.json')
    if (fs.existsSync(unitsFile)) {
      const doc = readJson(unitsFile), wanted = {}
      const walk = o => { if (o && typeof o === 'object') { if (['A2-U1', 'A3-U1'].includes(o.unit || o.id) && o.remeasure_first) wanted[o.unit || o.id] = o.remeasure_first; Object.values(o).forEach(walk) } }
      walk(doc.items)
      same('every camera probe units.json gives this unit is registered', Object.keys(doc.probe_registry.probes).filter(k => doc.probe_registry.probes[k] === 'A1a-U2' && !(PROBES[k] && PROBES[k].camera)), [])
      same('every camera figure A2 and A3 wait for has a remeasure row', (wanted['A2-U1'] || []).concat((wanted['A3-U1'] || []).filter(k => k.startsWith('hordon.'))).filter(k => !ROWS.some(r => r[4].includes(k))), [])
    }
    const baseFile = path.join(REPO, 'docs/anchor/measure/baseline-camera.json')
    if (fs.existsSync(baseFile)) same('the retina gate of the camera baseline ran all five profiles', Object.keys(readJson(baseFile).detail.P12), Object.keys(M.PROFILES))
    const noMobile = path.join(tmp, 'no-mobile'), frozenView = {references: ['docs/mobile/captures/rebase-1.json'], rows: [{leaf: 'atlas.landscape.tap', reference: '#view=1,2,3.00', now: '#view=1,2,3.00'}]}
    writeFile(path.join(noMobile, 'docs/anchor/measure/baseline-camera.json'), text({detail: {view_hash: frozenView}}))
    same('a copy without docs/mobile/ takes the view strings the camera baseline froze', mobileReference({root: noMobile}), {files: frozenView.references, strings: [{leaf: 'atlas.landscape.tap', hash: '#view=1,2,3.00'}]})
    same('P17 in a tree without its prototype: not run in a capture, an error as a probe', [Object.keys((await probeP17({root: noMobile})).out.timing.P17), await probeP17({root: noMobile, probeMode: true}).then(() => 0, () => 2)], [['not_run'], 2])

    const shot = t => ({meta: {tool: 'anchor-measure', atlas_sha: 'x', ran: cameraIds()}, cam: {ease_down: {dz_max_at_head: 2.33}}, detail: {}, timing: {t}})
    const measure = f => path.join(tmp, 'two', 'docs/anchor/measure', f), written = () => ['baseline-camera.json', 'remeasure.json', 'deferred.json'].map(f => read(measure(f)))
    put('two/docs/anchor/measure/deferred.json', text({rows: [{probe: 'P15', kept: true}]}))
    baseline(path.join(tmp, 'two'), shot(1), shot(2))
    const first = written()
    baseline(path.join(tmp, 'two'), shot(3), shot(4))
    same('--baseline writes the same bytes twice, whatever the times', written(), first)
    same('--baseline keeps a deferred row another unit added', readJson(measure('deferred.json')).rows.map(r => r.probe), ['P15', 'R3'])
    const unlike = shot(5); unlike.cam.ease_down.dz_max_at_head = 1
    let refused = false
    try { baseline(path.join(tmp, 'two'), shot(1), unlike) } catch (e) { refused = true }
    same('--baseline refuses two runs that differ', refused, true)
    if (fs.existsSync(remeasure)) { const r = readJson(remeasure); same('every remeasure unit has a floor', (r.rows || []).map(x => x.unit).filter(u => !(u in FLOORS)), []); same('remeasure floors are the tool floors', r.floors, FLOORS) }
    ok('the capture lock is the mobile tool\'s', read(path.join(REPO, 'tools/mobile-capture.js')).includes("path.join(os.tmpdir(), '" + path.basename(LOCK_FILE) + "')"), LOCK_FILE)
    same('the sim fingerprints all five profiles by both seeds', simTasks(), Object.keys(M.PROFILES).flatMap(p => [[p, 'epeshu'], [p, 'tamar1374']]))

    same('compare drops timing, shots, meta and both captures\' ref_keys', compare(
      {meta: {ref_keys: ['s.changed']}, s: {a: 1, changed: 0}, timing: 1, shots: 2, deep: {timing: 3}},
      {meta: {ref_keys: ['gone']}, s: {a: 1}, timing: 9, shots: 8, deep: {timing: 7}, gone: {x: 1}}), {n: 0, keys: [], equal: true})
    same('compare counts differing keys', compare({a: {b: 1, c: [1]}, d: 1}, {a: {b: 2, c: [1]}}).keys, ['a.b', 'd'])
    same('declare lists leaves and the undeclared', declare(
      {atlas: {desktop: {first_load: {bytes: 1, requests: 2}, timing: 1}}}, {atlas: {desktop: {first_load: {bytes: 3, requests: 4}, timing: 2, reach_vs_controls: {}}}},
      {allowed_declared: ['atlas.desktop.first_load.bytes']}), {keys: ['atlas.desktop.first_load.bytes', 'atlas.desktop.first_load.requests'], surplus_keys: 1})
    same('declare names each leaf of a subtree on one side only', declare(
      {atlas: {desktop: {first_load: {bytes: 1, by_cat: {data: {requests: 1, bytes: 1}}}}}},
      {atlas: {desktop: {first_load: {bytes: 2, by_cat: {data: {requests: 1, bytes: 1}, images: {requests: 1, bytes: 500}}}}, pixel7: {first_load: {bytes: 3}}}},
      {allowed_declared: ['atlas.desktop.first_load.bytes', 'atlas.desktop.first_load.by_cat.images.bytes', 'atlas.desktop.first_load.by_cat.images.requests']}),
    {keys: ['atlas.desktop.first_load.by_cat.images.bytes', 'atlas.desktop.first_load.by_cat.images.requests', 'atlas.desktop.first_load.bytes', 'atlas.pixel7.first_load.bytes'], surplus_keys: 1})
    const canvas = (a, b) => ({atlas: Object.fromEntries(PROFILE_KEYS.map(p => [p, {city_canvas: M.PROFILES[p].dpr > 1 ? a : b}]))})
    same('city canvas verdict', cityCanvas(canvas({A: '1', B: '2'}, {A: '1', B: '2'}), canvas({A: '3', B: '2'}, {A: '4', B: '2'}), canvas({A: '3', B: '2'}, {A: '4', B: '2'})).city_canvas,
      {differing: 1, keyset_changed: 0, dpr_gt1_classes: 1, unstable: 0})

    const fns = PIN_FNS.concat(OPACITY_FNS).map(n => 'function ' + n + '(x){return x}').join('\n')
    put('pins/maps-site/index.html', fns)
    const root = path.join(tmp, 'pins'), before = probePins({root}).out
    put('pins/maps-site/index.html', fns.replace('function washMake(x){return x}', 'function washMake(x){return Math.random()}').replace('function overlayOpacity(x){return x}', 'function overlayOpacity(x){return 1}'))
    const after = probePins({root, ref: before}).out
    same('pins count a changed function, clock line and fade', [after.static.atlas_fn_sha_changed, after.static.clock_tokens_multiset_changed, after.opacity_fn_source_sha_changed], [1, 1, 1])
    put('pins/maps-site/index.html', fns + '\nfunction washMake(k,r,a){a=CITY_ANCHORS[k];return a}')
    const twice = probePins({root, ref: before}).out
    put('pins/maps-site/index.html', fns + '\nvar f=1;mulberry32=function(x){return 0};overlayOpacity = function(z){return 1};ATLAS.xmur3=1;if(genCityCanvas==null)f=2')
    const assigned = probePins({root, ref: before}).out
    same('a second declaration or an assignment of a pinned name counts as changed', [twice.static.atlas_fn_sha_changed, assigned.static.atlas_fn_sha_changed, assigned.opacity_fn_source_sha_changed], [1, 1, 1])
    put('pins/maps-site/index.html', fns)
    same('the road-data sha is null:null with no traced roads and no tool', before.road_data_sha256, 'null:null')
    put('pins/maps-site/data/traced-roads.json', 'roads')
    put('pins/tools/roads-to-ways.js', "process.stdout.write('ways')")
    const roads = probePins({root}).out.road_data_sha256
    same('the road-data sha is the traced file and the planned ways', roads, sha('roads') + ':' + sha('ways'))
    put('pins/tools/roads-to-ways.js', 'process.exit(1)')
    same('a plan that fails is a null part', probePins({root}).out.road_data_sha256, sha('roads') + ':null')
    put('pins/tools/roads-to-ways.js', "process.stdout.write('ways')")
    put('pins/docs/anchor/measure/pre-anchor6/g0-3.json', text({atlas_fn_sha: before.static.atlas_fn_sha, road_data_sha256: roads}))
    same('a matching prediction is not stale', probePins({root}).out.prediction_stale, 0)
    put('pins/maps-site/data/traced-roads.json', 'other roads')
    same('other road data makes the prediction stale', probePins({root}).out.prediction_stale, 1)
    put('pins/maps-site/data/traced-roads.json', 'roads')
    put('pins/maps-site/index.html', fns.replace('function washMake(x){return x}', 'function washMake(x){var _am=1;return x}'))
    same('a moved pin makes the prediction stale', probePins({root}).out.prediction_stale, 1)

    ringsSynth(put, path.join(tmp, 'table'), same)

    put('set/maps-site/index.html', "CITY_ANCHORS['Summarch']={atlasX:1,kind:'town'};CITY_ANCHORS['Extra']={atlasX:2,kind:'village'};registerCityOverlay('Summarch','art/a.jpg',{prov:'canon'})")
    put('set/maps-site/data/city-anchors.json', text({_readme: 'x', One: {kind: 'ruin'}}))
    same('town set: data plus literals minus canon', staticTownSet(path.join(tmp, 'set')), {kinds: {One: 'ruin', Extra: 'village'}, canon: ['Summarch']})

    const run = (...a) => cp.spawnSync(process.execPath, [__filename, ...a], {encoding: 'utf8', timeout: 60000}).status
    const bad = put('bad.json', '{'), rec = path.join(tmp, 'pins.json')
    same('--help exits 0', run('--help'), 0)
    same('an unknown probe exits 2', run('--probe', 'no-such'), 2)
    same('an unreadable capture exits 2', run('--compare', bad, bad), 2)
    same('the sim probe without --cdn-dir exits 2', run('--probe', 'sim-fingerprint'), 2)
    same('an unknown --only name exits 2', run('--capture', path.join(tmp, 'x.json'), '--only', 'no-such', '--root', root, '--shots-dir', path.join(root, 'shots')), 2)
    same('shots outside docs/anchor/shots and --root exit 2', run('--capture', path.join(tmp, 'x.json'), '--root', root, '--shots-dir', path.join(tmp, 'elsewhere')), 2)
    same('--census-set without --unit or --out exits 2', run('--census-set', '--root', root), 2)
    same('--probe writes --out', [run('--probe', 'pins', '--root', root, '--out', rec), fs.existsSync(rec)], [0, true])
    same('--check equal exits 0', run('--probe', 'pins', '--root', root, '--check', rec), 0)
    put('pins.json', text({...readJson(rec), prediction_stale: 7}))
    same('--check differing exits 1', run('--probe', 'pins', '--root', root, '--check', rec), 1)
    same('--check against the --out file compares the record as it was', run('--probe', 'pins', '--root', root, '--check', rec, '--out', rec), 1)
    same('--check unreadable exits 2', run('--probe', 'pins', '--root', root, '--check', bad), 2)
    const lone = put('lone/anchor-measure.js', read(__filename)), crash = () => cp.spawnSync(process.execPath, [lone, '--help'], {encoding: 'utf8', timeout: 60000}).status
    const missing = crash()
    put('lone/mobile-capture.js', '{')
    same('a crash while loading exits 2', [missing, crash()], [2, 2])

    const leaflet = path.join(REPO, 'maps-site/vendor/leaflet@1.9.4/dist')
    const site = (name, v) => {
      put(name + '/maps-site/index.html', synthPage(v))
      for (const f of ['leaflet.js', 'leaflet.css']) fs.copyFileSync(path.join(leaflet, f), path.join(tmp, name, 'maps-site', f))
      return path.join(tmp, name)
    }
    const on = (name, v, fn, more) => { const root = site(name, v), ctx = {root, jobs: Math.min(4, os.cpus().length), shotsDir: path.join(root, 'shots'), ...more}; return withBrowser(ctx, () => fn(ctx)) }
    const good = (await on('good', {}, probeConsumers)).out
    same('consumers agree on a true page', [good.reg.consumer_spread, good.reg.halo_to_badge, good.placedAnchor_vs_CITY_ANCHORS_mismatch], [0, 0, null])
    same('a shifted wash shows as spread', (await on('shifted', {washOff: 5}, probeConsumers)).out.reg.consumer_spread, 5)
    same('a first-built wash replaced later by a true one shows as spread', (await on('swapped', {washOff: 5, washSwap: true}, probeConsumers)).out.reg.consumer_spread, 5)
    const capped = (await on('capped', {cap: true}, probeConsumers)).out
    same('a true capAt cut short by nearer neighbours is no spread', [capped.reg.consumer_spread, capped.placedAnchor_vs_CITY_ANCHORS_mismatch], [0, 0])
    same('a mis-centred capAt shows as spread', (await on('cap-off', {cap: true, capOff: 5}, probeConsumers)).out.reg.consumer_spread, 5)
    same('a chart scaled below its catchment is no spread either', (await on('cap-small', {cap: true, s: 0.6}, probeConsumers)).out.reg.consumer_spread, 0)

    const tri = [[0.1, 0.1], [0.9, 0.2], [0.5, 0.9]]
    const worn = await on('anim', {anim: true}, ctx => withAtlas(ctx, 'desktop', async P => {
      const out = []
      for (const css of [polygonCss(tri), 'none', polygonCss(tri.map(([u, v]) => [u + 0.05, v]))]) {
        await view(P, 1236, 1415, 7.3)
        await P.page.evaluate(pageClipTools)
        await P.page.evaluate(css => { document.querySelector('.leaflet-pCity-pane img').style.clipPath = css }, css)
        out.push(r2(await P.page.evaluate(pageZoomAnim, [tri, 'data:'])))
      }
      return out
    }))
    ok('zoom transition: the worn polygon reads true, no clip and a shifted one do not', worn[0] <= 0.5 && worn[1] > 5 && worn[2] > 5, worn)

    const run1 = await on('cam', {}, cameraSynth), run2 = await on('cam', {}, cameraSynth)
    same('camera harness: two runs give the same frames', sha(canon(run2)), sha(canon(run1)))
    same('camera harness: a pan out of the catchment eases the cap down, a fly lands on the stepped clock, a timer waits for its step',
      [run1.z0, run1.dz, run1.landed, run1.early, run1.late], [9.8845, 1.8845, 9.3845, 0, 1])
    const thrownLate = await on('cam-late', {lateThrow: true}, cameraSynth).then(() => 'the probe ran', e => e.message)
    ok('camera harness: an app that throws on a stepped timer fails the probe', /boom/.test(thrownLate), thrownLate)

    same('capAt: a cap wrong or unread outside the catchment never scores as the inside cap',
      [[[11.5], [8, 8]], [[11.5], [8, 11.5]], [[11.5], []], [[10.5, 11.5], [8]]].map(([inside, outside]) => capValue([{inside, outside}])), [11.5, null, null, 10.5])
    const led = await on('ratchet', {cap: true, ratchet: true, placed: true}, ctx => withCam(ctx, 'desktop', {}, async C => {
      const A = await C.ev(pagePlaced), sweep = await capSweep(C, A, 'Epēshu', 3 * A['Epēshu'].r)
      await C.go(523, 58, 11.5, 900)
      return {a: A['Epēshu'], sweep, fly: await flyCase(C, c => c.call('descend', 'Epēshu'))}
    }))
    same('capAt: the sweep stands on the placed record, footR·s, and an unscaled catchment fails its outside points',
      [led.a.x, led.a.y, r4(led.a.r), led.sweep.outside.length, capValue([led.sweep])], [1230, 1419, 15.6, 4, null])
    same('flies: an unclamped target under a ratcheted cap is over the destination cap', [led.fly.target, led.fly.end, led.fly.second_stage_dz, led.fly.dest_cap, led.fly.over_cap], [10.7776, 10.7776, 0, 9.8845, 0.8931])

    // the replayed findings: one browser, one page per app (desktop: the probe reads every profile the same way)
    const atlasSha = sha(fs.readFileSync(path.join(atlasRoot, 'maps-site/index.html'))), past = atlasSha !== REPLAY_ATLAS_SHA
    if (past) for (const c of REPLAYS) { replays[c.name] = 'n/a: tree past A1a'; log('n/a  replay ' + c.name + ': tree past A1a (atlas ' + atlasSha.slice(0, 12) + ')') }
    const cases = past ? [] : REPLAYS.map(c => ({...c, ...replaySite(tmp, c, atlasRoot)}))
    for (const c of cases) { replays[c.name] = 'run'; same('replay ' + c.name + ': every replacement applies once', c.missed, []) }
    const live = cases.filter(c => !c.missed.length).map(c => ({...c, jobs: 1, profiles: ['desktop'], shotsDir: path.join(c.root, 'shots')}))
    await withServers(live, Math.min(4, os.cpus().length), c => probeConsumers(c))
    for (const c of live) {
      const o = c.result.out, e = o.reg.by_profile.desktop['Epēshu']
      log('     ' + c.name + ': spread ' + o.reg.consumer_spread + ' ' + JSON.stringify(e))
      if (c.zero) same('replay ' + c.name + ': ' + c.what + ' is no spread', [o.reg.consumer_spread, o.placedAnchor_vs_CITY_ANCHORS_mismatch], [0, 0])
      else if ('unplaced' in c) {   // the town set as the tree declares it (data plus literals), so a later census does not move the number
        const t = staticTownSet(c.root), want = Object.keys(t.kinds).length + t.canon.length - c.unplaced
        same('replay ' + c.name + ': ' + c.what + ' is ' + want + ' unplaced keys', o.placedAnchor_vs_CITY_ANCHORS_mismatch, want)
      } else if (c.shows) ok('replay ' + c.name + ': ' + c.what + ' shows as ' + c.shows.join(' and ') + ' spread', o.reg.consumer_spread > 0 && c.shows.every(k => e[k] > 0), {spread: o.reg.consumer_spread, ...Object.fromEntries(c.shows.map(k => [k, e[k]]))})
      else ok('replay ' + c.name + ': ' + c.what + ' shows as ' + c.key + ' ' + c.want, o.reg.consumer_spread > 0 && Math.abs(e[c.key] - c.want) < 0.01, {spread: o.reg.consumer_spread, [c.key]: e[c.key]})
    }
    const full = live.find(c => c.name === 'a4-full')
    if (full) same('replay a4-full: the record and the selection catchment are measured', ['record', 'nearestCity', 'capAt', 'mapCap'].map(k => typeof full.result.out.reg.by_profile.desktop['Epēshu'][k]), ['number', 'number', 'number', 'number'])

    const shots = async (name, v, ref) => {
      const r = await on(name, v, async ctx => {
        const a = await probeFootprints(ctx), b = await probeIdentity(ctx)
        return merge(merge({}, a.out), b.out)
      }, ref ? {ref, refPath: 'ref'} : {})
      return JSON.parse(JSON.stringify(r))
    }
    const ref = await shots('foot-ref', {})
    same('footprint views ran on all five profiles', Object.keys(ref.footprint.views), Object.keys(M.PROFILES))
    const again = await shots('foot-same', {}, ref)
    same('two runs of one tree give the same views', compare({footprint: ref.footprint}, {footprint: again.footprint}).keys, [])
    same('an unchanged tree passes identity', [again.identity_outside_footprints_failing, again.overlay_below_z_native_diff], [0, 0])
    const far = await shots('foot-far', {extra: true}, ref)
    ok('a change outside the footprints fails identity on every profile', new Set(far.identity.failing.map(f => f.profile)).size === PROFILE_KEYS.length, far.identity.failing.slice(0, 4))
    const moved = await shots('foot-moved', {move: 20}, ref)
    same('a moved anchor\'s old and new glyphs are masked', [moved.identity_outside_footprints_failing, moved.identity.moved_points], [0, 2])
    const art = await shots('foot-art', {art: '#33a'}, ref)
    same('a change inside a footprint keeps identity', art.identity_outside_footprints_failing, 0)
    ok('a change inside a footprint shows in the below-z_native diff', art.overlay_below_z_native_diff > 0, art.overlay_below_z_native_diff)

    const err = (await on('errors', {error: true}, probeErrors)).out
    same('errors count all five profiles', [err.page_errors, Object.keys(err.errors.by_profile)], [Object.keys(M.PROFILES).length, Object.keys(M.PROFILES)])
    const said = JSON.stringify(err.errors.by_profile)
    ok('error messages hold no server port', said.includes('localhost:PORT') && !/localhost:\d/.test(said), err.errors.by_profile.desktop.messages)
    const thrown = (await on('errors-act', {throwDescend: true}, probeErrors)).out
    ok('an ATLAS call that throws counts as a page error on every profile', PROFILE_KEYS.every(p => thrown.errors.by_profile[p].page >= 1) && thrown.page_errors >= PROFILE_KEYS.length, thrown.errors.by_profile.desktop)
    const boot = (await on('errors-boot', {bootThrow: true}, probeErrors)).out
    ok('an app that throws at boot counts as page errors on every profile', PROFILE_KEYS.every(p => boot.errors.by_profile[p].page >= 1) && boot.page_errors >= PROFILE_KEYS.length, boot.errors.by_profile.desktop)

    // plan hashes on synthetic towns: two twins share a point, one town never settles, one differs run to run, one on a single profile
    const towns = [['Twina', 1100, 1300, 'village'], ['Twinb', 1100, 1300, 'ruin'], ['Kanae', 1500, 1300, 'town'], ['Stuckby', 1700, 1300, 'village']]
    const kindsOf = [...towns, ['Testby', 1300, 1444, 'town']], rows = Object.fromEntries(kindsOf.map(t => [t[0], {kind: t[3]}]))   // Testby is synthPage's own
    const planSite = async (name, gen, extra) => {
      const root = site(name, {towns, gen})
      put(name + '/maps-site/data/city-anchors.json', text(rows))
      put(name + '/docs/anchor/measure/town-set@1a.json', text({town_set: {N: kindsOf.length, sha: 'x'}, names: kindsOf.map(t => t[0]).sort(), kinds: Object.fromEntries(kindsOf.map(t => [t[0], t[3]]))}))
      const ctx = {root, jobs: Math.min(4, os.cpus().length), shotsDir: path.join(root, 'shots'), genLimit: 5000, ...extra}
      return JSON.parse(JSON.stringify((await withBrowser(ctx, () => probePlanShas(ctx))).out))
    }
    const planned = await planSite('plans', {}, {})
    same('plan shas: a true page scores zero everywhere',
      [planned.town_set.static_vs_live_mismatch, planned.plan_shas_rows, planned.plan_shas.rows_minus_town_set_n, planned.plan_shas.ungenerated, planned.plan_shas.twin_duplicate, planned.plan_shas_unequal_within_dpr_class, planned.town_set.added_without_plan_sha], [0, 5, 0, 0, 0, 0, 0])
    same('plan shas ran all five profiles', [...new Set(Object.values(planned.plan_shas.rows).flatMap(r => Object.keys(r.sha)))].sort(), Object.keys(M.PROFILES).sort())
    const bad2 = await planSite('plans-bad', {stuck: 'Stuckby', twin: ['Twina', 'Twinb'], flaky: 'Kanae', dpr: 'Twina'}, {})
    same('plan shas: a town that never settles, a twin pair, a run-to-run change and a one-profile change each count',
      [bad2.plan_shas.ungenerated_towns, bad2.plan_shas.twin_duplicate, [...new Set(bad2.plan_shas.unequal.map(u => u[0]))].sort(), bad2.plan_shas.unequal.filter(u => u[0] === 'Twina')], [['Stuckby'], 1, ['Kanae', 'Twina'], [['Twina', 'pixel7']]])
    const againstRef = await planSite('plans-ref', {}, {ref: planned, refPath: 'ref'})
    same('plan shas against its own before-state: nothing changed, and every town a pan can select keeps its plan (a twin it cannot is listed)',
      [againstRef.plan_shas_vs_before, againstRef.plan_shas.trio_changed, againstRef.plan_shas.unexpected_changed, againstRef.gen.setview_probe_complete, againstRef.gen.setview_probe_expected, againstRef.gen.setview.twins], [0, 0, 0, 4, 4, ['Twinb']])
    const was = {A: {anchor: [1, 1], kind: 'town', sha: {desktop: 'a'}}, B: {anchor: [1, 1], kind: 'ruin', sha: {desktop: 'b'}}, C: {anchor: [5, 5], kind: 'village', sha: {desktop: 'c'}}, Kanae: {anchor: [9, 9], kind: 'village', sha: {desktop: 'k'}}}
    const now = {...was, A: {...was.A, anchor: [2, 2], sha: {desktop: 'a2'}}, B: {...was.B, sha: {desktop: 'b2', iphone13: 'new'}}, C: {...was.C, sha: {desktop: 'c2'}}, Kanae: {...was.Kanae, sha: {desktop: 'k2'}}}
    same('plan diff: a moved town and its twin are expected, others are not', planDiff(was, now, []), {changed: ['A', 'B', 'C', 'Kanae'], trio_changed: 1, unexpected_changed: 2})
    same('plan diff: an alias point excuses its town', planDiff(was, now, [[5, 5]]).unexpected_changed, 1)
    // G0-3 on synthetic towns: the served anchors reach the page before boot, and only a prediction is a reference
    const trio = [['Tamaron', 1500, 1300, 'town'], ['Sokundo', 1700, 1300, 'town'], ['Kanae', 1900, 1300, 'village']], trioRows = Object.fromEntries(trio.map(t => [t[0], {atlasX: t[1], atlasY: t[2], kind: t[3]}]))
    const g3 = site('g03', {gen: {}, data: true})
    put('g03/maps-site/data/city-anchors.json', text(trioRows))
    put('g03/maps-site/data/maps_markers.json', '[]')
    const printed = trio.map(([name, x, y], i) => ({id: 'r' + i, x: x + 6, y: y + 6, kind: i ? 'ring' : 'double', name}))
    put('g03/' + RINGS_FILE, text({rings: printed.map(({name, ...r}) => r)}))
    put('g03/' + CENSUS_FILE, text({rings_sha256: sha(JSON.stringify(printed.map(({name, ...r}) => r))), renames: {}, removals: [], keeps: ['Epēshu', 'Summarch', 'Testby'], points: [], rings: printed.map(r => ({ring: r.id, name: r.name}))}))
    const g3ctx = {root: g3, jobs: Math.min(4, os.cpus().length), shotsDir: path.join(g3, 'shots'), genLimit: 5000, probeMode: true}
    const rep = await withBrowser(g3ctx, () => g03Report(g3ctx))
    same('G0-3: four points per town, each with its own plan and its gates', [Object.keys(rep.towns).length, Object.keys(rep.towns.Sokundo.variants), rep.towns.Sokundo.variants.ring_centre.anchor, rep.towns.Sokundo.distinct_plans['1x'], rep.towns.Sokundo.variants.head.gates, rep.report_only],
      [3, G03_VARIANTS, [1706, 1306], 3, {land: [90], sea: [180]}, true])
    const served = {...trioRows, Sokundo: {...trioRows.Sokundo, atlasX: 1705}}, outDir = path.join(tmp, 'g03-out')
    const pctx = {...g3ctx, coords: served, outDir}
    const pred = await withBrowser(pctx, () => probeG03(pctx))
    same('G0-3 --coords --out-dir writes the two files, on the served anchors', [fs.readdirSync(outDir).sort(), pred.out.towns.Sokundo.anchor, pred.out.road_data_sha256, Object.keys(readJson(path.join(outDir, 'plan-shas.json')).plan_shas.rows).length >= 3],
      [['g0-3.json', 'plan-shas.json'], [1705, 1300], 'null:null', true])
    const against = async () => { const c = {...g3ctx, ref: pred.out}; return (await withBrowser(c, () => probeG03(c))).out.trio_hash_vs_prediction_mismatch }
    same('G0-3 --ref counts, per DPR class, the trio plans that are not the predicted ones', await against(), 2)
    put('g03/maps-site/data/city-anchors.json', text(served))
    same('G0-3 --ref on the predicted tree counts none', await against(), 0)

    const set = {suffix: '3c', town_set: {sha: 's'}, names: [], kinds: {}}
    for (const [kind, n] of [['town', 7], ['village', 8], ['ruin', 3]]) for (let i = 0; i < n; i++) { set.names.push(kind + i); set.kinds[kind + i] = kind }
    const drawn = drawSamples(set)
    same('samples: 12 profile towns; 5 towns, 4 villages and every ruin to tap; twice the same', [drawn.profiles.length, drawn.taps.town.length, drawn.taps.village.length, drawn.taps.ruin.length, samplesFrozen(drawn, set), canon(drawSamples(set)) === canon(drawn)], [12, 5, 4, 3, 2, true])
    let short = false
    try { drawSamples({...set, names: set.names.filter(n => n !== 'town0' && !/town[1-3]/.test(n))}) } catch (e) { short = true }
    same('samples: a kind short of the taps sample fails', short, true)
    const resumed = path.join(tmp, 'resume.jsonl'), rctx = {root: path.join(tmp, 'plans'), resume: resumed}
    resumeStore(rctx).put('a', {sha: 'x'})
    same('--resume gives back a finished town, and nothing once the served bytes change', [resumeStore(rctx).get('a'), (fs.appendFileSync(path.join(tmp, 'plans/maps-site/index.html'), ' '), resumeStore(rctx).get('a'))], [{sha: 'x'}, undefined])
    const unitsDoc = fs.existsSync(unitsFile) ? readJson(unitsFile) : null
    if (unitsDoc) same('every probe and flag units.json gives A1b-U3 is known', [Object.keys(unitsDoc.probe_registry.probes).filter(k => unitsDoc.probe_registry.probes[k] === 'A1b-U3' && !PROBES[k]),
      Object.entries(unitsDoc.probe_registry.flags).filter(([, u]) => u === 'A1b-U3').map(([f]) => f.slice(2)).filter(f => !VALUE.includes(f) && !BOOL.includes(f))], [[], []])
    if (unitsDoc) same('every flag units.json gives A1a-U3 is known', Object.entries(unitsDoc.probe_registry.flags).filter(([, u]) => u === 'A1a-U3').map(([f]) => f.slice(2)).filter(f => !VALUE.includes(f) && !BOOL.includes(f)), [])

    // this process now holds the capture lock: an argument error that reached lock() would wait out the timeout instead of exiting 2
    const quick = (...a) => cp.spawnSync(process.execPath, [__filename, ...a], {encoding: 'utf8', timeout: 30000}).status
    const noShots = put('noshots.json', text({static: {}}))
    const noCoords = put('nocoords.json', text({city_anchors: []})), oldRef = put('oldref.json', text({towns: {}}))
    same('G0-3 argument errors exit 2 before the capture lock', [quick('--probe', 'G0-3', '--root', root, '--coords', noCoords), quick('--probe', 'G0-3', '--root', root, '--coords', noShots),
      quick('--probe', 'G0-3', '--root', root, '--out-dir', tmp), quick('--probe', 'G0-3', '--root', root, '--ref', oldRef), quick('--probe', 'pins', '--root', root, '--coords', noShots)], [2, 2, 2, 2, 2])
    same('argument errors exit 2 before the capture lock', [quick('--probe', 'identity', '--root', root), quick('--probe', 'footprint-shots', '--root', root, '--ref', noShots),
      quick('--probe', 'consumers', '--root', root, '--check', path.join(tmp, 'missing.json')), quick('--probe', 'sim-fingerprint', '--root', root, '--cdn-dir', tmp, '--ref', noShots)], [2, 2, 2, 2])
    same('--s goes with --probe epeshu-fit alone, inside 0.6 to 1.0', [quick('--probe', 'pins', '--root', root, '--s', '0.6'), quick('--probe', 'epeshu-fit', '--root', root, '--s', '2')], [2, 2])
  } catch (e) {
    ok('the self-test ran to its end', false, String(e && e.stack || e).slice(0, 600))
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  const pass = checks.every(c => c.pass)
  const tally = s => Object.keys(replays).filter(k => s ? replays[k] === 'run' : replays[k] !== 'run')
  log('replays run ' + tally(true).length + ' [' + tally(true).join(', ') + '], n/a ' + tally(false).length + ' [' + tally(false).join(', ') + ']')
  emit({pass, failed: checks.filter(c => !c.pass), checks: checks.length, replays: {run: tally(true).length, na: tally(false).length, cases: replays}})
  return pass ? 0 : 1
}

if (require.main === module) main(process.argv.slice(2)).then(code => { process.exitCode = code }, die)
module.exports = {compare, declare, cityCanvas, judge, FLOORS, PROBES, probesDoc, planDiff}
