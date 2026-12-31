#!/usr/bin/env node
// The Filigree capture tool (U01, 2026-12-29): the /capture contract of docs/filigree/sheet-spec.json, word for word.
//
//   node tools/filigree-capture.js --views <views.json> [--only V2,V3] [--modes dense,sparse] [--themes day,night]
//     [--dpr 1,2] [--mask auto|none] [--mask-scale 1|1.5] [--cells <hexes.json>]
//     [--metrics labels,counts,tiles,stack,appear,loaf,phone,net,city,edges,fog] [--viewport 1280x800]
//     [--phone 390x664@3] [--throttle none|slow4g] [--cpu 1|4] [--port 8544] [--cdn-dir <dir>] --out <dir>
//   -> <out>/<view>-<mode>-<theme>-dpr<k>.jpg (<= 300 KB each), <out>/<view>-<mode>-phone-<w>x<h>.jpg and <out>/metrics.json
//
// Every count is read through ATLAS.filigree (pane opacity > 0.5 and in view); the DOM is read only for what the hook
// cannot say (type sizes, overlaps, taps, pixels). A setup failure sets infra_error and exits 2; a map fault never does.
// Times (loaf) and the slow4g/cpu settings are recorded, never gated here. No clock or unseeded random is read.
'use strict'
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), http = require('http')

const REPO = path.resolve(__dirname, '..')
const TOOL = 'filigree-capture/1 U01 2026-12-29'
const SHOT_MAX = 300 * 1024
const NZ = 4                                     // one atlas px = 2^(z-4) CSS px (/label_ranks/unit)
const LEAFLET_PANES = new Set(['mapPane', 'tilePane', 'overlayPane', 'shadowPane', 'markerPane', 'tooltipPane', 'popupPane'])
const SLOW4G = {offline: false, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, latency: 150}
const ALL_METRICS = ['labels', 'counts', 'tiles', 'stack', 'appear', 'loaf', 'phone', 'net', 'city', 'edges', 'fog', 'panes']
// each filigree pane as its /paint_order id (overlay panes by their own names), after the spec's /paint/panes table
const PANE_IDS = {pFilElderInk: 'old_survey', pFilCover: 'cover', pFilShade: 'relief', pFilLight: 'relief', pFilContour: 'contours', pFilWater: 'water',
  pFilRoad: 'rust_road', pFilReserve: 'reserves', pFilHome: 'homesteads', pFilCityTone: 'city_grain', pFilCityPool: 'city_grain', pFilCity: 'city_grain',
  pFilFog: 'fog', pFilPath: 'blazed_paths', pFilStruct: 'structures', pFilHalt: 'caravan_halts', pFilMark: 'names_heights', pFilName: 'names_heights',
  pFilMuster: 'muster_days', pFilShut: 'shut_ways', pFilNotice: 'notices', pFilNotices: 'notices'}
const sleep = ms => new Promise(r => setTimeout(r, ms))
const log = (...a) => process.stderr.write('[filigree-capture] ' + a.join(' ') + '\n')
const now = () => performance.now()
const rnd = (v, d = 2) => v == null || !isFinite(v) ? null : +(+v).toFixed(d)
const abs = p => path.isAbsolute(p) ? p : path.join(process.cwd(), p)
const readJson = p => JSON.parse(fs.readFileSync(abs(p), 'utf8'))
const p95 = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] }
class Infra extends Error {}

// ------------------------------------------------------------------ options
function parseArgs(argv) {
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    if (!k.startsWith('--')) throw new Infra('unexpected argument ' + k)
    const v = argv[i + 1]
    if (v == null || v.startsWith('--')) throw new Infra(k + ' needs a value')
    a[k.slice(2)] = v; i++
  }
  const known = ['views', 'only', 'modes', 'themes', 'dpr', 'mask', 'mask-scale', 'cells', 'metrics', 'viewport', 'phone', 'throttle', 'cpu', 'port', 'cdn-dir', 'out']
  for (const k of Object.keys(a)) if (!known.includes(k)) throw new Infra('unknown flag --' + k)
  if (!a.out) throw new Infra('--out <dir> is required')
  const list = (s, d) => (s || d).split(',').map(x => x.trim()).filter(Boolean)
  const wh = (s, what) => { const m = /^(\d+)x(\d+)(?:@([\d.]+))?$/.exec(s || ''); if (!m) throw new Infra(what + ' must be WxH or WxH@D, not ' + s); return {w: +m[1], h: +m[2], dpr: m[3] ? +m[3] : null} }
  const o = {
    views: a.views || 'docs/filigree/gates/views.json', only: a.only ? list(a.only) : null,
    modes: list(a.modes, 'dense'), themes: list(a.themes, 'day'), dprs: list(a.dpr, '1').map(Number),
    mask: a.mask || 'auto', maskScale: a['mask-scale'] ? +a['mask-scale'] : 1, cells: a.cells || null,
    metrics: new Set(list(a.metrics, 'counts,labels')), throttle: a.throttle || 'none', cpu: a.cpu ? +a.cpu : 1,
    port: a.port ? +a.port : 8544, cdnDir: a['cdn-dir'] || null, out: abs(a.out), phoneGiven: !!a.phone
  }
  const vp = wh(a.viewport || '1280x800', '--viewport'); o.viewport = {w: vp.w, h: vp.h}
  const ph = wh(a.phone || '390x664@3', '--phone'); o.phone = {w: ph.w, h: ph.h, dpr: ph.dpr || 3}
  for (const m of o.modes) if (m !== 'dense' && m !== 'sparse') throw new Infra('--modes takes dense,sparse, not ' + m)
  for (const t of o.themes) if (t !== 'day' && t !== 'night') throw new Infra('--themes takes day,night, not ' + t)
  for (const d of o.dprs) if (!(d > 0)) throw new Infra('--dpr must be positive numbers')
  for (const m of o.metrics) if (!ALL_METRICS.includes(m)) throw new Infra('unknown metric ' + m)
  if (o.mask !== 'auto' && o.mask !== 'none') throw new Infra('--mask takes auto|none')
  if (!(o.maskScale > 0)) throw new Infra('--mask-scale must be positive')
  if (o.throttle !== 'none' && o.throttle !== 'slow4g') throw new Infra('--throttle takes none|slow4g')
  if (!(o.cpu >= 1)) throw new Infra('--cpu must be >= 1')
  if (!(o.port > 0 && o.port < 65536)) throw new Infra('--port must be a port number')
  o.wantPhone = o.metrics.has('phone') || o.phoneGiven
  return o
}

// ------------------------------------------------------------------ server (S-s12-18: our own unless the port already serves this tree)
const portFree = port => new Promise(r => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(port, '127.0.0.1', () => s.close(() => r(true))) })
const freePort = () => new Promise((r, j) => { const s = net.createServer(); s.once('error', j); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)) }) })
const fetchBuf = (port, p) => new Promise(r => {
  const q = http.get({host: '127.0.0.1', port, path: p, headers: {'accept-encoding': 'identity'}}, res => { const b = []; res.on('data', c => b.push(c)); res.on('end', () => r({status: res.statusCode, body: Buffer.concat(b)})) })
  q.on('error', () => r(null)); q.setTimeout(4000, () => { q.destroy(); r(null) })
})
async function serves(port) {
  const r = await fetchBuf(port, '/maps-site/index.html')
  return !!r && r.status === 200 && r.body.equals(fs.readFileSync(path.join(REPO, 'maps-site/index.html')))
}
async function spawnServer(port) {
  const ch = cp.spawn(process.execPath, ['server.js'], {cwd: REPO, env: {...process.env, PORT: String(port)}, stdio: 'ignore'})
  let dead = null; ch.on('exit', c => { dead = 'server.js exited with ' + c })
  const t0 = now()
  while (now() - t0 < 15000) {
    if (dead) throw new Infra(dead + ' on port ' + port)
    if (await serves(port)) return ch
    await sleep(150)
  }
  ch.kill(); throw new Infra('server.js did not answer on port ' + port)
}
async function startServer(o) {
  if (await portFree(o.port)) return {port: o.port, how: 'spawned', child: await spawnServer(o.port)}
  // a busy port is never reused: its owner may stop it mid-run (parallel captures share one --port), so take a port of our own
  const p = await freePort()
  return {port: p, how: 'spawned (port ' + o.port + ' busy)', child: await spawnServer(p)}
}

// ------------------------------------------------------------------ browser
function loadPlaywright() {
  for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { return require(m) } catch (e) { /* next */ } }
  throw new Infra('playwright not found: set NODE_PATH=/opt/node22/lib/node_modules')
}
async function launch(pw) {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/opt/pw-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers'
  const args = ['--enable-unsafe-swiftshader']
  try { return await pw.chromium.launch({args}) } catch (e) {
    const dirs = fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers').filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : []
    for (const d of dirs) for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join('/opt/pw-browsers', d, sub)
      if (fs.existsSync(p)) return pw.chromium.launch({args, executablePath: p})
    }
    throw new Infra('chromium did not launch: ' + String(e.message).split('\n')[0])
  }
}
function resolveCdn(dir) {   // the extracted `npm pack leaflet@1.9.4 three@0.128.0` files: <dir>/leaflet/dist and <dir>/three/build/three.min.js (or package/ under each)
  if (!dir) return null
  dir = abs(dir)
  const pick = (...c) => c.find(p => fs.existsSync(p))
  const L = pick(path.join(dir, 'leaflet/dist'), path.join(dir, 'leaflet/package/dist'), path.join(dir, 'leaflet-1.9.4/package/dist'))
  const T = pick(path.join(dir, 'three/build/three.min.js'), path.join(dir, 'three/package/build/three.min.js'), path.join(dir, 'three-0.128.0/package/build/three.min.js'))
  if (!L || !T) throw new Infra('--cdn-dir ' + dir + ' holds no extracted leaflet@1.9.4/dist and three@0.128.0 build')
  return {leaflet: L, three: T}
}
function cdnFile(cdn, url) {
  if (!cdn) return null
  const u = new URL(url), m = /\/leaflet@1\.9\.4\/dist\/(.+)$/.exec(u.pathname)
  const f = m ? path.join(cdn.leaflet, m[1]) : /\/three\.js\/r128\/three\.min\.js$/.test(u.pathname) ? cdn.three : null
  if (!f || !fs.existsSync(f)) return null
  const ext = path.extname(f)
  return {body: fs.readFileSync(f), contentType: ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : ext === '.png' ? 'image/png' : 'application/octet-stream'}
}

// page-side helpers, installed before the atlas runs
function pageLib(cfg) {
  try { localStorage.setItem('atlas-seen-contents', '1'); localStorage.setItem('atlasTheme', cfg.theme) } catch (e) { /* storage off */ }
  const fc = window.__fc = {loaf: [], last: 0, hooked: false}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) fc.loaf.push({t: e.startTime, d: e.duration}) }).observe({type: 'long-animation-frame', buffered: true}) } catch (e) { /* no LoAF */ }
  const shown = el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' }
  fc.opacity = el => { let o = 1; for (; el && el.nodeType === 1; el = el.parentElement) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity } return o }
  fc.paneOf = el => { const p = el.closest && el.closest('.leaflet-pane'); const m = p && /(?:^|\s)leaflet-(\w+)-pane(?:\s|$)/.exec(p.className); return m ? m[1] : null }
  fc.hook = () => {
    if (fc.hooked || !window.ATLAS || !window.ATLAS.map) return
    fc.hooked = true; fc.last = performance.now()
    window.ATLAS.map.on('zoomstart movestart zoomend moveend', () => { fc.last = performance.now() })
  }
  fc.state = () => {
    fc.hook()
    const M = window.ATLAS && window.ATLAS.map; let tiles = 0, anim = false
    if (M) {
      M.eachLayer(l => { if (typeof l.isLoading === 'function' && l.isLoading()) tiles++ })
      anim = !!(M._animatingZoom || (M._panAnim && M._panAnim._inProgress) || M._flyToFrame)
    }
    return {ready: !!(window.ATLAS && window.ATLAS.ready), tiles, anim, since: performance.now() - fc.last, fonts: document.fonts ? document.fonts.status : 'loaded'}
  }
  fc.toAtlas = (cx, cy) => { const M = window.ATLAS.map, r = M.getContainer().getBoundingClientRect(), p = M.project(M.containerPointToLatLng([cx - r.left, cy - r.top]), cfg.nz); return [p.x, p.y] }
  fc.toScreen = (ax, ay) => { const M = window.ATLAS.map, r = M.getContainer().getBoundingClientRect(), p = M.latLngToContainerPoint(M.unproject([ax, ay], cfg.nz)); return [p.x + r.left, p.y + r.top] }
  fc.view = () => { const M = window.ATLAS.map, c = M.project(M.getCenter(), cfg.nz); return [c.x, c.y, M.getZoom()] }
  fc.setView = (x, y, z) => { const M = window.ATLAS.map; if (M.getMaxZoom() < z) M.setMaxZoom(z); M.setView(M.unproject([x, y], cfg.nz), z, {animate: false}) }
  fc.filPanes = () => [...document.querySelectorAll('.leaflet-pane')].filter(p => /^pFil/.test(fc.paneOf(p) || ''))
  const inView = r => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight
  fc.labelEls = grouped => {   // every drawn filigree name: an element in a pFil pane carrying its own text, seen (opacity > 0.5) and in view
    const out = [], lbs = [...document.querySelectorAll('.fil-lb')], root = lbs.map((_, i) => i)
    const find = i => root[i] === i ? i : (root[i] = find(root[i]))
    if (grouped) {   // one block's lines sit in one .fil-lb per z threshold (a peak's name and its height): same left edge and width, stacked
      const rs = lbs.map(e => e.getBoundingClientRect())
      for (let i = 0; i < lbs.length; i++) for (let j = i + 1; j < lbs.length; j++) {
        const a = rs[i], b = rs[j]
        if (Math.abs(a.left - b.left) < 0.5 && lbs[i].style.width === lbs[j].style.width && (g => g > -0.5 && g < 1.5)(Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom))) root[find(j)] = find(i)   // stacked, never overlapping
      }
    }
    for (const pane of fc.filPanes()) for (const el of pane.querySelectorAll('*')) {
      const own = el.tagName.toLowerCase() === 'text' || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (!own || !shown(el) || fc.opacity(el) <= 0.5) continue
      const r = el.getBoundingClientRect(); if (!inView(r)) continue
      const cs = getComputedStyle(el)
      out.push({text: el.textContent.replace(/\s+/g, ' ').trim(), l: r.left, t: r.top, r: r.right, b: r.bottom, fs: parseFloat(cs.fontSize), italic: cs.fontStyle === 'italic' || cs.fontStyle.startsWith('oblique'), pane: fc.paneOf(el)})
      if (grouped) { const lb = el.closest('.fil-lb'); out[out.length - 1].g = lb ? 'lb' + find(lbs.indexOf(lb)) : 'el' + out.length }   // the lines of one name (a peak and its height) are one label
    }
    return out
  }
  fc.labelEl = (text, ax, ay) => {   // the element behind a names() entry, nearest its anchor; null when it is not a DOM element
    let best = null, bd = Infinity
    const [sx, sy] = fc.toScreen(ax, ay)
    for (const pane of fc.filPanes()) for (const el of pane.querySelectorAll('*')) {
      if (el.textContent.replace(/\s+/g, ' ').trim() !== text || [...el.children].some(c => c.textContent.replace(/\s+/g, ' ').trim() === text)) continue
      const r = el.getBoundingClientRect(), d = Math.hypot((r.left + r.right) / 2 - sx, (r.top + r.bottom) / 2 - sy)
      if (d < bd) { bd = d; best = el }
    }
    return best
  }
  fc.labelOpacity = (text, ax, ay) => { const el = fc.labelEl(text, ax, ay); return el ? fc.opacity(el) : null }   // its drawn opacity
  fc.chromeCover = () => {   // union of visible fixed/absolute chrome outside the map panes, as a share of the viewport (2 px grid)
    const rects = fc.chromeRects()
    let hit = 0, n = 0
    for (let y = 1; y < innerHeight; y += 2) for (let x = 1; x < innerWidth; x += 2) { n++; if (rects.some(q => x >= q[0] && x < q[2] && y >= q[1] && y < q[3])) hit++ }
    return n ? hit / n : 0
  }
  fc.chromeRects = () => {   // the visible fixed/absolute chrome outside the map panes, as viewport rects [x0, y0, x1, y1]
    const map = window.ATLAS && window.ATLAS.map && window.ATLAS.map.getContainer(), rects = []
    const mr = map ? map.getBoundingClientRect() : null, mapArea = mr ? Math.max(0, Math.min(innerWidth, mr.right) - Math.max(0, mr.left)) * Math.max(0, Math.min(innerHeight, mr.bottom) - Math.max(0, mr.top)) : innerWidth * innerHeight
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('.leaflet-pane') || (map && (el === map || el.contains(map)))) continue
      if (/^(script|style|link|meta|svg|path|g|defs|canvas)$/i.test(el.tagName)) continue
      const cs = getComputedStyle(el), pe = el.parentElement && getComputedStyle(el.parentElement).pointerEvents === 'none' && cs.pointerEvents !== 'none'
      if (cs.position !== 'fixed' && cs.position !== 'absolute' && !pe) continue   // a control inside a click-through corner (Leaflet's) is chrome too
      if (!shown(el) || fc.opacity(el) === 0) continue
      const r = el.getBoundingClientRect(); if (!inView(r)) continue
      const paints = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || parseFloat(cs.borderTopWidth) > 0 || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || /^(img|input|button|select|textarea)$/i.test(el.tagName)
      if (cs.pointerEvents === 'none' && !paints) continue
      if (cs.pointerEvents === 'none' && r.width * r.height >= 0.9 * Math.min(innerWidth * innerHeight, mapArea)) continue   // a texture over the whole map (the uncharted grain) is not chrome
      rects.push([Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)])
    }
    return rects
  }
  fc.hscroll = () => { const d = document.documentElement, b = document.body; const over = d.scrollWidth > d.clientWidth + 1 || (b && b.scrollWidth > innerWidth + 1); const x0 = scrollX; scrollTo(x0 + 64, scrollY); const moved = scrollX !== x0; scrollTo(x0, scrollY); return over || moved }
  fc.glyphs = () => {   // interactive filigree glyphs, drawn and seen, with their drawn centre
    const out = []
    for (const pane of fc.filPanes()) for (const el of pane.querySelectorAll('.leaflet-interactive, .leaflet-marker-icon, [role=button]')) {
      if (el.parentElement && el.parentElement.closest('.leaflet-marker-icon, [role=button]') && el.parentElement.closest('.leaflet-pane') === pane) continue
      if (!shown(el) || fc.opacity(el) <= 0.5) continue
      const g = el.querySelector('.glyph') || el, r = g.getBoundingClientRect(); if (!inView(r)) continue
      const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim()
      out.push({name, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2})
    }
    return out
  }
  fc.card = () => {
    const p = document.getElementById('panel'), vis = e => shown(e) && e.getAttribute('aria-hidden') !== 'true' && e.getBoundingClientRect().width > 0
    const ch = [...document.querySelectorAll('.chooser, [class*=chooser]')].find(vis)
    const rows = ch ? [...ch.querySelectorAll('li, button, a, [role=option]')].filter(vis).map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean) : []
    const h = p && p.querySelector('h2, h3'); let title = ''
    if (h) { const c = h.cloneNode(true); c.querySelectorAll('sup, .prov-star').forEach(e => e.remove()); title = c.textContent.replace(/\s+/g, ' ').trim() }
    return {hash: decodeURIComponent(location.hash), open: !!p && p.getAttribute('aria-hidden') === 'false', title, chooser: ch ? rows : null}
  }
}

// ------------------------------------------------------------------ a page
async function openPage(env, prof, theme, rec, label) {
  const ctx = await env.browser.newContext({viewport: {width: prof.w, height: prof.h}, screen: {width: prof.w, height: prof.h}, deviceScaleFactor: prof.dpr,
    isMobile: !!prof.touch, hasTouch: !!prof.touch, serviceWorkers: 'block'})
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page)
  const P = {ctx, page, cdp, label, pending: 0, urls: [], fin: [], routed: new Set(), loads: 0}
  const origin = env.origin, reqs = {}
  page.on('console', m => { if (m.type() === 'error') rec.push('[' + label + '] ' + m.text().slice(0, 240)) })
  page.on('pageerror', e => rec.push('[' + label + '] ' + String(e.message).slice(0, 240)))
  page.on('load', () => { P.loads++ })
  page.on('request', r => { P.urls.push(r.url()); if (r.url().startsWith(origin + '/')) P.pending++ })
  const done = r => { if (r.url().startsWith(origin + '/')) P.pending = Math.max(0, P.pending - 1) }
  page.on('requestfinished', done); page.on('requestfailed', done)
  await cdp.send('Network.enable')
  cdp.on('Network.requestWillBeSent', e => { reqs[e.requestId] = e.request.url })
  cdp.on('Network.loadingFinished', e => { const u = reqs[e.requestId]; if (u && u.startsWith(origin + '/') && !P.routed.has(u)) P.fin.push({url: u, bytes: e.encodedDataLength}) })
  if (env.o.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: env.o.cpu})
  if (env.o.throttle === 'slow4g') await cdp.send('Network.emulateNetworkConditions', SLOW4G)
  await page.route(() => true, async route => {
    const url = route.request().url()
    const c = cdnFile(env.cdn, url)
    if (c) { P.routed.add(url); return route.fulfill({status: 200, contentType: c.contentType, body: c.body, headers: {'access-control-allow-origin': '*'}}) }
    const f = env.fixtures && env.fixtures[url]
    if (f) { P.routed.add(url); return route.fulfill({status: 200, contentType: 'application/json', body: f}) }
    if (!url.startsWith(origin + '/') && /^https?:/.test(url)) return route.abort()   // the sandbox has no outside world
    return route.continue()
  })
  await page.addInitScript(`(${pageLib.toString()})(${JSON.stringify({theme, nz: NZ})})`)
  return P
}
async function settle(P, quietMs = 400, max = 30000) {
  const t0 = now(); let quiet = 0
  while (now() - t0 < max) {
    let s = null
    try { s = await P.page.evaluate(() => window.__fc && window.__fc.state()) } catch (e) { /* navigating */ }
    const ok = s && s.ready && s.tiles === 0 && !s.anim && s.since >= quietMs && s.fonts === 'loaded' && P.pending === 0
    quiet = ok ? quiet + 100 : 0
    if (quiet >= quietMs) return true
    await sleep(100)
  }
  return false
}
const hashFor = (v, mode, extra) => '#view=' + v.x + ',' + v.y + ',' + v.zoom + '&filigree=' + (mode === 'dense' ? '1' : '0') + (extra || '')
async function load(P, env, v, mode, extra) {
  try { await P.page.goto(env.origin + '/maps-site/' + hashFor(v, mode, extra), {waitUntil: 'load', timeout: 60000}) } catch (e) { throw new Infra('the atlas did not load from ' + env.origin + ': ' + String(e.message).split('\n')[0]) }
  try { await P.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready && window.ATLAS.filigree, null, {timeout: 60000}) } catch (e) { return false }
  try { await P.page.evaluate(() => document.fonts && document.fonts.ready.then(() => true)) } catch (e) { /* kept */ }
  await settle(P)
  if (v.plate || v.id === 'V7') {   // S-s12-02: the V7 plate asks "Where can we go this week?"
    await P.page.evaluate(() => { const c = window.ATLAS.contents; if (c && c.theme) c.theme('week') })
    await settle(P)
  }
  return true
}
async function shot(P, file, maxBytes = SHOT_MAX) {
  let buf = null
  for (const scale of ['device', 'css']) for (const q of [82, 70, 58, 46, 34, 22]) {
    buf = await P.page.screenshot({type: 'jpeg', quality: q, scale})
    if (buf.length <= maxBytes) { fs.writeFileSync(file, buf); return path.basename(file) }
  }
  return null   // never write an image over the cap
}

// ------------------------------------------------------------------ masks (S-s12-03)
async function maskDiscs(P, v, o) {
  if (o.mask === 'none' || !v.mask) return []
  return P.page.evaluate(([name, k]) => {
    const A = window.ATLAS, fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const FOOT = {capital: 26, town: 14, village: 9, ruin: 8}, b = A.map.getBounds(), M = A.map
    // the radii are capped at 0.4 (settlement) and 0.2 (others) of the map's shorter side in atlas px, so a disc never
    // swallows a deep sheet: the caps never bind at the region zoom, and at z7 the settlement disc still hides its print lettering
    const sz = M.getSize(), S = Math.min(sz.x, sz.y) / Math.pow(2, M.getZoom() - 4), rO = Math.min(48, 0.2 * S)
    const tl = M.project(b.getNorthWest(), 4), br = M.project(b.getSouthEast(), 4)
    const near = (x, y, r) => x + r >= tl.x && x - r <= br.x && y + r >= tl.y && y - r <= br.y
    const pts = []
    for (const m of A.markers || []) if (m && isFinite(m.x) && isFinite(m.y)) pts.push({name: m.name, x: m.x, y: m.y, kind: m.type})
    for (const [key, a] of Object.entries(A.cityAnchors || {})) if (a && isFinite(a.atlasX)) pts.push({name: key, x: a.atlasX, y: a.atlasY, kind: a.kind, anchor: true})
    const own = pts.filter(p => fold(p.name) === fold(name)), anc = own.find(p => p.anchor) || own[0]
    const discs = []
    if (anc) { const f = FOOT[anc.kind] != null ? FOOT[anc.kind] : 9; discs.push({x: anc.x, y: anc.y, r: Math.min(Math.max(96, 1.5 * 2 * f), 0.4 * S) * k, town: true}) }
    for (const p of pts) if (fold(p.name) !== fold(name) && near(p.x, p.y, rO * k)) discs.push({x: p.x, y: p.y, r: rO * k})
    return discs
  }, [v.mask, o.maskScale])
}
async function withMask(P, discs, fn) {
  if (!discs.length) return fn()
  await P.page.evaluate(ds => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const mr = window.ATLAS.map.getContainer().getBoundingClientRect()   // the discs cover the map only, never the chrome
    svg.id = 'fcMask'; svg.setAttribute('style', 'position:fixed;left:' + mr.left + 'px;top:' + mr.top + 'px;width:' + mr.width + 'px;height:' + mr.height + 'px;z-index:2147483647;pointer-events:none;overflow:hidden')
    const k = Math.pow(2, window.ATLAS.map.getZoom() - 4)
    for (const d of ds) { const [sx, sy] = window.__fc.toScreen(d.x, d.y), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', sx - mr.left); c.setAttribute('cy', sy - mr.top); c.setAttribute('r', d.r * k); c.setAttribute('fill', '#c2ad7b'); svg.appendChild(c) }
    document.body.appendChild(svg)
  }, discs)
  try { return await fn() } finally { await P.page.evaluate(() => { const e = document.getElementById('fcMask'); if (e) e.remove() }) }
}
const inDiscs = (x, y, ds) => ds.some(d => Math.hypot(x - d.x, y - d.y) <= d.r)

// ------------------------------------------------------------------ per-view reads
async function viewRead(P, discs) {
  const r = await P.page.evaluate(ds => {
    const F = window.ATLAS.filigree, M = window.ATLAS.map, mr = M.getContainer().getBoundingClientRect(), k = Math.pow(2, M.getZoom() - 4)
    const sd = ds.map(d => { const [x, y] = window.__fc.toScreen(d.x, d.y); return {x, y, r: d.r * k} })
    const ch = window.__fc.chromeRects().filter(q => q[2] > mr.left && q[0] < mr.right && q[3] > mr.top && q[1] < mr.bottom)
    const under = (x, y) => ch.some(q => x >= q[0] && x < q[2] && y >= q[1] && y < q[3])
    // share of the drawn text's middle line inside the map, clear of every disc and of the chrome (null when no element draws it)
    const clear = (text, ax, ay) => {
      const el = window.__fc.labelEl(text, ax, ay), t = el && el.firstChild
      if (!t) return null
      const g = document.createRange(); g.selectNodeContents(t)
      const q = g.getBoundingClientRect(), y = (q.top + q.bottom) / 2
      if (!(q.width > 0)) return 0
      let n = 0
      for (let i = 0; i < 40; i++) {
        const x = q.left + q.width * (i + 0.5) / 40
        if (x >= mr.left && x <= mr.right && y >= mr.top && y <= mr.bottom && !under(x, y) && !sd.some(d => Math.hypot(x - d.x, y - d.y) <= d.r)) n++
      }
      return n / 40
    }
    const names = F.names().map(n => ({text: n.text, class: n.class, rank: n.rank, x: n.x, y: n.y, opacity: window.__fc.labelOpacity(n.text, n.x, n.y), clear: clear(n.text, n.x, n.y)}))
    // the chrome over the map, in map-container px: tools/filigree-handq.js reads it back from gates/hand-chrome.json
    const chrome = ch.map(q => [Math.max(0, q[0] - mr.left), Math.max(0, q[1] - mr.top), Math.min(mr.width, q[2] - mr.left), Math.min(mr.height, q[3] - mr.top)].map(Math.round))
    return {counts: F.count(), labels: names, chrome, map_px: [Math.round(mr.width), Math.round(mr.height)]}
  }, discs)
  r.heights = r.labels.filter(l => /^\d+$/.test(String(l.text).trim())).length   // R20: heights are bare numerals
  // a name counts as outside the mask only when NAME_SHARE (0.8) of its drawn text is clear, as tools/filigree-handq.js asks
  r.visible_landform_labels_outside_mask = r.labels.filter(l => l.class === 'landform_name' && (l.clear == null ? !inDiscs(l.x, l.y, discs) : l.clear >= 0.8)).map(l => l.text)
  return r
}
async function paneOrder(P) {   // the filigree panes in document order (bottom to top), as ids, repeats collapsed
  const names = await P.page.evaluate(() => [...document.querySelectorAll('.leaflet-pane')].map(p => window.__fc.paneOf(p)).filter(n => /^pFil/.test(n || '')))
  const ids = names.map(n => PANE_IDS[n] || n)
  return {names, ids: ids.filter((x, i) => i === 0 || x !== ids[i - 1])}
}
async function panesNow(P) {
  return P.page.evaluate(() => {
    const s = new Set(Object.keys(window.ATLAS.map._panes || {}))
    for (const p of document.querySelectorAll('.leaflet-pane')) { const n = window.__fc.paneOf(p); if (n) s.add(n) }
    return [...s]
  }).then(a => a.filter(n => !LEAFLET_PANES.has(n) && !LEAFLET_PANES.has(n + 'Pane')))   // the DOM spells Leaflet's own panes leaflet-map-pane, leaflet-tile-pane, ...
}

// edges (S-s12-13): the wash pane alone over black and over white gives its alpha and premultiplied colour; composited over the
// flat ground hex it is read as CIE L*: band_mean within band/5 of the wash's edge, interior_mean at or past band; ink left out
async function edgesRead(P, v, spec) {
  const city = v.sheet === 'city', pe = spec.paint.pooled_edge, ground = spec.paint.ground
  const kind = city ? {pane: 'pFilCityPool', band: pe.park.band_atlas_px, ground: ground.chart_wood} : {pane: 'pFilWater', band: pe.coast.band_atlas_px, ground: ground.sea}
  const has = await P.page.evaluate(n => !!window.ATLAS.map.getPane(n), kind.pane)
  if (!has) return {band_mean: null, interior_mean: null}
  const rect = await P.page.evaluate(() => { const r = window.ATLAS.map.getContainer().getBoundingClientRect(); return {x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(innerWidth, r.right) - Math.max(0, r.left), height: Math.min(innerHeight, r.bottom) - Math.max(0, r.top)} })
  const take = async bg => {
    await P.page.evaluate(([pane, bg]) => {
      let s = document.getElementById('fcIso'); if (!s) { s = document.createElement('style'); s.id = 'fcIso'; document.head.appendChild(s) }
      s.textContent = 'body *{visibility:hidden !important;transition:none !important} #map{visibility:visible !important;background:' + bg + ' !important} #map .leaflet-' + pane + '-pane, #map .leaflet-' + pane + '-pane *{visibility:visible !important}'
    }, [kind.pane, bg])
    await sleep(120)
    return (await P.page.screenshot({type: 'png', clip: rect, scale: 'css'})).toString('base64')
  }
  let black, white
  try { black = await take('#000'); white = await take('#fff') } finally { await P.page.evaluate(() => { const s = document.getElementById('fcIso'); if (s) s.remove() }) }
  return P.page.evaluate(async ([b64b, b64w, groundHex, band, z]) => {
    const px = async b64 => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return {w: bm.width, h: bm.height, d: g.getImageData(0, 0, bm.width, bm.height).data} }
    const B = await px(b64b), W = await px(b64w), w = B.w, h = B.h, n = w * h
    const G = [1, 3, 5].map(i => parseInt(groundHex.slice(i, i + 2), 16))
    const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
    const Lstar = (r, g, b) => { const Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : Y * 24389 / 27 }
    const wash = new Uint8Array(n), L = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      let a = 0; const c = [0, 0, 0]
      for (let k = 0; k < 3; k++) a += 1 - (W.d[i * 4 + k] - B.d[i * 4 + k]) / 255
      a = Math.max(0, Math.min(1, a / 3))
      if (a < 0.02) continue
      wash[i] = 1
      for (let k = 0; k < 3; k++) c[k] = B.d[i * 4 + k] + (1 - a) * G[k]
      L[i] = Lstar(c[0], c[1], c[2])
    }
    const INF = 1e9, D = new Float32Array(n).fill(INF)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!wash[i]) continue
      if ((x > 0 && !wash[i - 1]) || (x < w - 1 && !wash[i + 1]) || (y > 0 && !wash[i - w]) || (y < h - 1 && !wash[i + w])) D[i] = 0.5
    }
    const relax = (i, j, c) => { if (D[j] + c < D[i]) D[i] = D[j] + c }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!wash[i]) continue; if (x > 0) relax(i, i - 1, 1); if (y > 0) { relax(i, i - w, 1); if (x > 0) relax(i, i - w - 1, 1.4142); if (x < w - 1) relax(i, i - w + 1, 1.4142) } }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!wash[i]) continue; if (x < w - 1) relax(i, i + 1, 1); if (y < h - 1) { relax(i, i + w, 1); if (x < w - 1) relax(i, i + w + 1, 1.4142); if (x > 0) relax(i, i + w - 1, 1.4142) } }
    const toAtlas = Math.pow(2, 4 - z)   // CSS px -> atlas px
    const vals = []; for (let i = 0; i < n; i++) if (wash[i]) vals.push(L[i])
    vals.sort((a, b) => a - b)
    const med = vals.length ? vals[vals.length >> 1] : 0
    let bs = 0, bn = 0, is = 0, inn = 0
    for (let i = 0; i < n; i++) {
      if (!wash[i] || D[i] >= INF || L[i] < med - 20) continue   // ink-held samples (river and shore lines) are far darker than any pool
      const d = D[i] * toAtlas
      if (d <= band / 5) { bs += L[i]; bn++ } else if (d >= band) { is += L[i]; inn++ }
    }
    return {band_mean: bn ? +(bs / bn).toFixed(2) : null, interior_mean: inn ? +(is / inn).toFixed(2) : null}
  }, [black, white, kind.ground, kind.band, v.zoom])
}

// city (sheet-spec 9.8)
async function cityRead(P, v) {
  await P.page.mouse.move(1, 1).catch(() => {})   // the pointer parked off the map
  await settle(P)
  const atRest = () => P.page.evaluate(() => {
    const F = window.ATLAS.filigree, fc = window.__fc, names = F.names()
    const nameTexts = new Set(names.map(n => n.text))
    const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return c && c !== 'transparent' ? 1 : 0; const q = m[1].split(/[\s,/]+/).filter(Boolean); return q.length > 3 ? +q[3] : 1 }
    const paintsEl = (el, cs) => alpha(cs.backgroundColor) > 0 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || (parseFloat(cs.borderTopWidth) > 0 && alpha(cs.borderTopColor) > 0) || ([...el.childNodes].some(t => t.nodeType === 3 && t.textContent.trim()) && alpha(cs.color) > 0) || el.tagName === 'IMG'
    const inV = r => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight
    let pins = 0
    for (const m of document.querySelectorAll('.leaflet-marker-icon')) {
      const pane = fc.paneOf(m); if (!pane) continue
      if (/^pFil/.test(pane) && nameTexts.has(m.textContent.replace(/\s+/g, ' ').trim())) continue
      if (fc.opacity(m.closest('.leaflet-pane')) <= 0.5 || getComputedStyle(m).visibility !== 'visible') continue
      if (!inV(m.getBoundingClientRect())) continue
      if ([m, ...m.querySelectorAll('*')].some(e => { const cs = getComputedStyle(e); return cs.visibility === 'visible' && cs.display !== 'none' && fc.opacity(e) > 0 && paintsEl(e, cs) })) pins++
    }
    let block = names.filter(n => n.class === 'block_label').length
    for (const pn of ['pFilCityTone', 'pCityWash', 'pCity', 'pFilCity', 'pFilFog', 'pCityPOI']) {
      const pane = window.ATLAS.map.getPane(pn); if (!pane) continue
      for (const el of pane.querySelectorAll('*')) {
        const own = el.tagName.toLowerCase() === 'text' || [...el.childNodes].some(t => t.nodeType === 3 && t.textContent.trim())
        if (!own) continue
        const cs = getComputedStyle(el), t = el.textContent.replace(/\s+/g, ' ').trim()
        if (nameTexts.has(t) || cs.visibility !== 'visible' || fc.opacity(el) === 0 || alpha(cs.color || cs.fill) === 0 || !inV(el.getBoundingClientRect())) continue
        block++
      }
    }
    const mr = window.ATLAS.map.getContainer().getBoundingClientRect()
    let controls = 0
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('.leaflet-pane')) continue
      const cs = getComputedStyle(el), ctl = el.classList.contains('leaflet-control')
      if (!ctl && cs.position !== 'fixed' && cs.position !== 'absolute') continue
      if (cs.display === 'none' || cs.visibility !== 'visible' || fc.opacity(el) === 0) continue
      const r = el.getBoundingClientRect()
      if (!inV(r) || r.right <= mr.left || r.left >= mr.right || r.bottom <= mr.top || r.top >= mr.bottom || el.contains(window.ATLAS.map.getContainer())) continue
      controls++
    }
    return {pins, block, controls, label_count: names.length, rank8: names.filter(n => n.rank === 8).length}
  })
  const on = await atRest()
  await P.page.evaluate(() => window.ATLAS.filigree.sparse(true)); await settle(P)
  const off = await atRest()
  await P.page.evaluate(() => window.ATLAS.filigree.sparse(false)); await settle(P)
  await P.page.evaluate(([x, y]) => window.__fc.setView(x, y, 8.25), [v.x, v.y]); await settle(P)
  const below = await P.page.evaluate(() => window.ATLAS.filigree.names().filter(n => n.rank === 8).length)
  await P.page.evaluate(([x, y, z]) => window.__fc.setView(x, y, z), [v.x, v.y, v.zoom]); await settle(P)
  return {pins_at_rest: on.pins, controls_at_rest: Math.max(0, on.controls - off.controls), block_labels: on.block, street_names_below: below, street_names_above: on.rank8, label_count: on.label_count}
}

// appear (R6): zoom steps across the view's sheet band +-0.5 in 0.25 steps, up then down; presence read at the zoomend
// (t0), 300 ms after it and settled; a class seen below its threshold or arriving later than 250 ms is reported
function thresholds(spec) {
  const T = {}, R = spec.label_ranks
  for (const [cls, rk] of Object.entries(R.by_class)) {
    const zs = [].concat(rk).map(r => R[String(r)] && R[String(r)].threshold).map(t => t == null ? Infinity : t)
    T[cls] = Math.min(...zs)
  }
  return T
}
async function appearRead(P, v, spec) {
  const T = thresholds(spec), band = (spec.sheets[v.sheet] || {}).band || [v.zoom - 1, v.zoom + 1]
  const lim = await P.page.evaluate(() => [window.ATLAS.map.getMinZoom(), window.ATLAS.map.getMaxZoom()])
  const zs = []
  for (let z = Math.max(lim[0], band[0] - 0.5); z <= band[1] + 0.5 + 1e-9; z += 0.25) zs.push(+z.toFixed(2))
  const walk = zs.concat(zs.slice(0, -1).reverse())
  const violations = [], below = new Set(); let prev = null, prevZ = null, steps = 0
  for (const z of walk) {
    const s = await P.page.evaluate(async ([x, y, z]) => {
      const F = window.ATLAS.filigree; window.__fc.setView(x, y, z)
      const t0 = F.count(); await new Promise(r => setTimeout(r, 300)); return {t0, t300: F.count()}
    }, [v.x, v.y, z])
    await settle(P, 400)
    const fin = await P.page.evaluate(() => window.ATLAS.filigree.count())
    steps++
    for (const cls of Object.keys(fin)) {
      const thr = T[cls] != null ? T[cls] : 0
      if (z < thr - 1e-9 && (s.t0[cls] > 0 || s.t300[cls] > 0 || fin[cls] > 0)) below.add(cls)
      if (fin[cls] > 0 && !(s.t300[cls] > 0)) violations.push({class: cls, z_from: prevZ, z_to: z, op_from: prev ? (prev[cls] > 0 ? 1 : 0) : null, op_to: 0})   // still under half its ink 300 ms after the settle
      else if (s.t0[cls] > 0 && !(fin[cls] > 0)) violations.push({class: cls, z_from: prevZ, z_to: z, op_from: 1, op_to: 0})   // came and went in one settle
    }
    prev = fin; prevZ = z
  }
  await P.page.evaluate(([x, y, z]) => window.__fc.setView(x, y, z), [v.x, v.y, v.zoom]); await settle(P)
  return {steps, violations, below_minzoom_visible: [...below].sort()}
}

// loaf (S-s09-10, /perf/run): 3 zoom in, 3 zoom out, 1 pan of half a screen; five runs; frame times and Long Animation Frames
async function loafRun(P, v, runs) {
  return P.page.evaluate(async ([x, y, z, runs]) => {
    const M = window.ATLAS.map, fc = window.__fc, frames = [], loafs = []
    let timeouts = 0
    const wait = ev => new Promise(r => { let done = false; M.once(ev, () => { done = true; r() }); setTimeout(() => { if (!done) { timeouts++; r() } }, 5000) })   // never hang on an event that does not come
    const step = async dz => {   // a step past the map's zoom limits is a no-op in Leaflet and fires no zoomend: skip it
      const z0 = M.getZoom(), z1 = Math.max(M.getMinZoom(), Math.min(M.getMaxZoom(), z0 + dz))
      if (Math.abs(z1 - z0) < 1e-6) return false
      const w = wait('zoomend'); M.setZoom(z1); await w; return true
    }
    for (let k = 0; k < runs; k++) {
      fc.setView(x, y, z); await new Promise(r => setTimeout(r, 300))
      const t0 = performance.now(); let last = t0, go = true
      const tick = t => { frames.push(t - last); last = t; if (go) requestAnimationFrame(tick) }
      requestAnimationFrame(t => { last = t; requestAnimationFrame(tick) })
      let up = 0; for (let i = 0; i < 3; i++) if (await step(0.5)) up++
      for (let i = 0; i < up; i++) await step(-0.5)   // back down as many steps as went up, so the pan is timed at the view's own zoom
      { const w = wait('moveend'); M.panBy([M.getSize().x / 2, 0]); await w }
      await new Promise(r => setTimeout(r, 200)); go = false
      const t1 = performance.now()
      for (const e of fc.loaf) if (e.t >= t0 && e.t <= t1) loafs.push(e.d)
    }
    fc.setView(x, y, z)
    return {frames, loafs, timeouts, names: window.ATLAS.filigree.names().length, dom_nodes: document.querySelectorAll('*').length}
  }, [v.x, v.y, v.zoom, runs])
}

// fog (sheet-spec 9.8): SHA-256 of the fog raster's RGBA; opacity = the overlay's computed opacity x its largest alpha
async function fogRead(P) {
  return P.page.evaluate(async () => {
    const pane = window.ATLAS.map.getPane('pFilFog'); if (!pane) return {opacity: 0, hash: null}
    const el = [...pane.querySelectorAll('canvas, img')].find(e => e.getBoundingClientRect().width > 0); if (!el) return {opacity: 0, hash: null}
    let data
    try {
      if (el.tagName === 'CANVAS') data = el.getContext('2d').getImageData(0, 0, el.width, el.height).data
      else { await el.decode().catch(() => {}); const c = document.createElement('canvas'); c.width = el.naturalWidth; c.height = el.naturalHeight; const g = c.getContext('2d'); g.drawImage(el, 0, 0); data = g.getImageData(0, 0, c.width, c.height).data }
    } catch (e) { return {opacity: 0, hash: null} }
    let amax = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > amax) amax = data[i]
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('')
    return {opacity: window.__fc.opacity(el) * amax / 255, hash: h}
  })
}

// phone (S-s12-09, S-s12-16): overlaps, gap, type sizes, scroll, chrome, nodes
async function phoneRead(P) {
  return P.page.evaluate(() => {
    const fc = window.__fc, L = fc.labelEls(true), G = {}
    for (const l of L) { const g = G[l.g]; if (!g) G[l.g] = {l: l.l, t: l.t, r: l.r, b: l.b}; else { g.l = Math.min(g.l, l.l); g.t = Math.min(g.t, l.t); g.r = Math.max(g.r, l.r); g.b = Math.max(g.b, l.b) } }
    const B = Object.values(G)   // gap and overlaps are between labels, never between the lines of one label
    let overlaps = 0, gap = null
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], dx = Math.max(0, Math.max(a.l, b.l) - Math.min(a.r, b.r)), dy = Math.max(0, Math.max(a.t, b.t) - Math.min(a.b, b.b))
      const ix = Math.min(a.r, b.r) - Math.max(a.l, b.l), iy = Math.min(a.b, b.b) - Math.max(a.t, b.t)
      if (ix > 0.5 && iy > 0.5) overlaps++
      const d = Math.hypot(dx, dy); if (gap == null || d < gap) gap = d
    }
    const up = L.filter(l => !l.italic).map(l => l.fs), it = L.filter(l => l.italic).map(l => l.fs)
    return {min_label_gap_px: gap, overlaps, hscroll: fc.hscroll(), min_name_px: up.length ? Math.min(...up) : null, min_italic_px: it.length ? Math.min(...it) : null,
      chrome_cover: fc.chromeCover(), dom_nodes: document.querySelectorAll('*').length}
  })
}
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[✶*†]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
const segs = t => { const f = fold(t); return [f, ...f.split(/\s+(?:[—–·|•]|-)\s+/)] }
function tapOutcome(name, res, before) {   // right = its own card, or a chooser that lists it (R7)
  const want = fold(name)
  if (res.chooser) return res.chooser.some(t => segs(t).includes(want)) ? 'chooser' : 'other'
  const hm = /^#?(?:place|faction|company|poi)=([^&]*)/.exec(res.hash || '')
  const opened = res.open || res.hash !== before
  if (!opened) return 'none'
  if (hm) return fold(hm[1]) === want ? 'own' : 'other'
  return segs(res.title).slice(0, 2).includes(want) ? 'own' : 'other'
}
async function tapCells(P, hexes) {
  let wrong = 0; const taps = []
  for (const hx of hexes) {
    await P.page.evaluate(([x, y]) => window.__fc.setView(x, y, 7), hx.center); await settle(P)
    const gl = await P.page.evaluate(b => window.__fc.glyphs().filter(g => { const [ax, ay] = window.__fc.toAtlas(g.x, g.y); return ax >= b[0] && ax < b[2] && ay >= b[1] && ay < b[3] }), hx.bbox)
    for (const g of gl) {
      const before = await P.page.evaluate(() => location.hash)
      await P.page.touchscreen.tap(g.x, g.y); await sleep(700)
      const res = await P.page.evaluate(() => window.__fc.card())
      const out = tapOutcome(g.name, res, before)
      if (out === 'other') wrong++
      taps.push({cell: hx.id, name: g.name, outcome: out})
      await P.page.keyboard.press('Escape').catch(() => {})
      await P.page.evaluate(() => { try { window.ATLAS.close() } catch (e) { /* none open */ } })
      await P.page.evaluate(([x, y]) => window.__fc.setView(x, y, 7), hx.center); await settle(P, 300)
    }
  }
  return {wrong, taps}
}

// ------------------------------------------------------------------ main
async function main() {
  const M = {viewport: null, phone_viewport: null, views: {}, cells: null, tiles: null, stack: null, appear: null, loaf: null, phone: null, city: null, edges: null, fog: null, net: null,
    panes_when_off: null, filigree_counts_when_off: null, console_errors: [], infra_error: null,
    run: {tool: TOOL, date: '2026-12-29'}}
  let o = null, srv = null, browser = null
  const write = () => { if (!o) return; fs.mkdirSync(o.out, {recursive: true}); fs.writeFileSync(path.join(o.out, 'metrics.json'), JSON.stringify(M, null, 1) + '\n') }
  const kill = () => { if (srv && srv.child) { try { srv.child.kill() } catch (e) { /* gone */ } } }
  process.on('SIGINT', () => { kill(); process.exit(130) }); process.on('SIGTERM', () => { kill(); process.exit(143) })
  try {
    o = parseArgs(process.argv.slice(2))
    fs.mkdirSync(o.out, {recursive: true})
    let VJ; try { VJ = readJson(o.views) } catch (e) { throw new Infra('cannot read --views ' + o.views + ': ' + e.message) }
    let views = VJ.views || []
    if (o.only) { const miss = o.only.filter(id => !views.some(v => v.id === id)); if (miss.length) throw new Infra('--only names views not in ' + o.views + ': ' + miss.join(',')); views = views.filter(v => o.only.includes(v.id)) }
    if (!views.length) throw new Infra('no views to capture')
    let spec; try { spec = readJson(path.join(REPO, 'docs/filigree/sheet-spec.json')) } catch (e) { throw new Infra('cannot read docs/filigree/sheet-spec.json: ' + e.message) }
    let hexes = null
    if (o.cells) { try { hexes = readJson(o.cells).hexes } catch (e) { throw new Infra('cannot read --cells ' + o.cells + ': ' + e.message) } if (!Array.isArray(hexes) || !hexes.length) throw new Infra('--cells holds no hexes') }
    M.viewport = {w: o.viewport.w, h: o.viewport.h, dpr: o.dprs[0]}
    M.run = {tool: TOOL, date: '2026-12-29', views: views.map(v => v.id), modes: o.modes, themes: o.themes, dpr: o.dprs, mask: o.mask, mask_scale: o.maskScale, metrics: [...o.metrics], throttle: o.throttle, cpu: o.cpu, cells: o.cells}
    const cdn = resolveCdn(o.cdnDir)
    srv = await startServer(o)
    M.run.server = srv.how; M.run.port = srv.port
    const pw = loadPlaywright()
    browser = await launch(pw)
    const env = {o, browser, cdn, origin: 'http://localhost:' + srv.port, fixtures: {}}
    const rec = M.console_errors, want = k => o.metrics.has(k)
    const desk = dpr => ({w: o.viewport.w, h: o.viewport.h, dpr, touch: false})
    const offPanes = new Set(), offCounts = {}
    const noteOff = async P => {
      for (const n of await panesNow(P)) offPanes.add(n)
      const c = await P.page.evaluate(() => window.ATLAS.filigree.count())
      for (const [k, n] of Object.entries(c)) offCounts[k] = (offCounts[k] || 0) + n
    }
    const netViews = {}, reqSets = {}, lowresExempt = new Set(); let firstAsset = null
    const loafAcc = {}, loafViews = {}

    // desktop pages: every view x mode x theme x dpr; the metrics are read on the first theme and dpr
    for (const v of views) {
      M.views[v.id] = {}
      for (const mode of o.modes) for (const theme of o.themes) for (const dpr of o.dprs) {
        const first = theme === o.themes[0] && dpr === o.dprs[0], label = v.id + ' ' + mode + ' ' + theme + ' dpr' + dpr
        log(label)
        const P = await openPage(env, desk(dpr), theme, rec, label)
        try {
          const ok = await load(P, env, v, mode)
          if (!ok) { rec.push('[' + label + '] ATLAS.ready or ATLAS.filigree never came'); if (first) M.views[v.id][mode] = null; continue }
          if (first) {
            reqSets[v.id + '|' + mode] = new Set(P.urls)
            if (want('net')) {
              const f = P.fin.slice()
              netViews[v.id] = netViews[v.id] || {}
              netViews[v.id][mode] = {bytes: f.reduce((s, r) => s + r.bytes, 0), requests: f.length}
              const lowres = r => { const pth = new URL(r.url).pathname, s7 = pth.replace(/(\.(jpe?g|png|webp))$/i, '-720$1'); return s7 !== pth && fs.existsSync(path.join(REPO, decodeURIComponent(s7))) }
              for (const r of f) if (lowres(r)) lowresExempt.add(new URL(r.url).pathname)
              const big = f.filter(r => !lowres(r)).sort((a, b) => b.bytes - a.bytes)[0]   // the largest single asset over every view's first load that ships without a small first step (a -720 sibling, as the DM charts' coarse-pointer plate)
              if (!firstAsset || (big && big.bytes > firstAsset.bytes)) firstAsset = big ? {bytes: big.bytes, path: new URL(big.url).pathname} : {bytes: 0, path: null}
            }
          }
          const discs = await maskDiscs(P, v, o)
          const read = await viewRead(P, discs)
          if (first) M.views[v.id][mode] = read
          if (mode === 'sparse') await noteOff(P)
          await withMask(P, discs, () => shot(P, path.join(o.out, v.id + '-' + mode + '-' + theme + '-dpr' + dpr + '.jpg')))
          if (!first) continue
          if (want('panes') && mode === o.modes[0]) {
            const po = await paneOrder(P)
            M.panes_by_view = M.panes_by_view || {}; M.panes_by_view[v.id] = po
            if (!M.panes || po.ids.length > M.panes.length) M.panes = po.ids   // the fullest view's order
          }
          if (want('edges') && mode === o.modes[0]) { M.edges = M.edges || {}; M.edges[v.id] = await edgesRead(P, v, spec) }
          if (want('city') && mode === o.modes[0] && !M.city && (v.sheet === 'city' || v === views[views.length - 1])) M.city = await cityRead(P, v)
          if (want('appear') && mode === o.modes[0] && !M.appear) M.appear = await appearRead(P, v, spec)
          if (want('loaf')) {
            const L = await loafRun(P, v, (spec.perf && spec.perf.run && spec.perf.run.runs) || 5)
            const a = loafAcc[mode] = loafAcc[mode] || {frames: [], loafs: []}
            a.frames.push(...L.frames); a.loafs.push(...L.loafs)
            loafViews[v.id] = loafViews[v.id] || {}
            loafViews[v.id][mode] = {frame_p95_ms: rnd(p95(L.frames)), loafs: L.loafs.length, loaf_max_ms: rnd(L.loafs.length ? Math.max(...L.loafs) : 0), timeouts: L.timeouts, names: L.names, dom_nodes: L.dom_nodes}
          }
          if (hexes && v === views[0]) {
            M.cells = M.cells || {}
            for (const hx of hexes) {
              await P.page.evaluate(([x, y]) => window.__fc.setView(x, y, 7), hx.center); await settle(P)
              M.cells[hx.id] = M.cells[hx.id] || {}
              M.cells[hx.id][mode] = await P.page.evaluate(b => window.ATLAS.filigree.count(b), hx.bbox)
            }
          }
        } finally { await P.ctx.close() }
      }
    }

    // net: the toggle-off counterpart, when the run did not load it
    if (want('net')) {
      const v = views[0]
      for (const mode of ['dense', 'sparse']) if (!reqSets[v.id + '|' + mode]) {
        const P = await openPage(env, desk(o.dprs[0]), o.themes[0], rec, v.id + ' ' + mode + ' (net pair)')
        try { if (await load(P, env, v, mode)) { reqSets[v.id + '|' + mode] = new Set(P.urls); if (mode === 'sparse') await noteOff(P) } } finally { await P.ctx.close() }
      }
      // toggle off: a fetch of anything the table map owns (its data, the Elder Chart's tiles, the notices) on any view's first load with filigree=0
      const FIL_PATH = /^\/maps-site\/(data\/(filigree-|rivers\.json$|sim-roads\.json$)|tiles-(imperial|war)\/|notices\/)/   // the atlas's own filKeep list plus the Elder Chart tiles and the notices
      const offSets = Object.keys(reqSets).filter(k => k.endsWith('|sparse')).map(k => reqSets[k])
      const offFil = [...new Set(offSets.flatMap(st => [...st].filter(u => { try { return FIL_PATH.test(new URL(u).pathname) } catch (e) { return false } })))].sort()
      M.net = {views: netViews, max_asset_bytes: firstAsset ? firstAsset.bytes : null, max_asset_path: firstAsset ? firstAsset.path : null, lowres_exempt: [...lowresExempt].sort(),
        toggle_off_requests: offSets.length ? offFil.length : null, toggle_off_paths: offFil.slice(0, 20), toggle_off_loads: offSets.length}
    }

    // tiles + stack: one page loaded with the switch off; every switch is turned on in turn
    if (want('tiles') || want('stack')) {
      const v = views[0], P = await openPage(env, desk(o.dprs[0]), o.themes[0], rec, v.id + ' stack')
      try {
        if (await load(P, env, v, 'sparse')) {
          await noteOff(P)
          const loads0 = P.loads
          const base = await P.page.evaluate(() => { const t = document.querySelector('.leaflet-tile-pane img.leaflet-tile'); const m = t && /^(.*\/)\d+\/\d+\/\d+\.\w+(\?.*)?$/.exec(t.src); return m ? m[1] : null })
          await P.page.evaluate(() => { window.__fcToken = 'kept'; window.__fcNodes = [window.ATLAS.map.getContainer(), window.ATLAS.map.getPane('tilePane'), document.querySelector('.leaflet-tile-pane .leaflet-layer')] })
          const tiles = {}
          const flip = async (key, fn, arg) => {
            const n0 = P.urls.length
            await P.page.evaluate(fn, arg); await settle(P)
            tiles[key] = {base_requests: base ? P.urls.slice(n0).filter(u => u.startsWith(base)).length : 0}
          }
          await flip('filigree', () => { const b = document.querySelector('.tablemap-row input[type=checkbox]'); if (b && !b.checked) b.click(); else if (!b) window.ATLAS.filigree.sparse(false) })
          const rows = await P.page.evaluate(() => [...document.querySelectorAll('.fil-rows input[type=checkbox]')].map((b, i) => ({i, name: (b.closest('label') || b.parentElement).textContent.replace(/\s+/g, ' ').trim() || 'row' + i})))
          for (const r of rows) await flip(r.name, i => { const b = document.querySelectorAll('.fil-rows input[type=checkbox]')[i]; if (b && !b.checked) b.click() }, r.i)
          if (want('tiles')) M.tiles = tiles
          if (want('stack')) {
            const st = await P.page.evaluate(() => ({token: window.__fcToken === 'kept', nodes: (window.__fcNodes || []).every(n => !n || document.contains(n)), hash: location.hash,
              on: window.ATLAS.filigree.on, counts: JSON.stringify(window.ATLAS.filigree.count())}))
            const reload = P.loads !== loads0 || !st.token
            // round trip: a fresh page opened at the written address writes the same address back and shows the same thing
            const Q = await openPage(env, desk(o.dprs[0]), o.themes[0], rec, v.id + ' roundtrip')
            let roundtrip = false, keeps = false
            try {
              await Q.page.goto(env.origin + '/maps-site/' + st.hash, {waitUntil: 'load', timeout: 60000})
              await Q.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready && window.ATLAS.filigree, null, {timeout: 60000}); await settle(Q)
              const q = await Q.page.evaluate(() => ({hash: location.hash, on: window.ATLAS.filigree.on, counts: JSON.stringify(window.ATLAS.filigree.count())}))
              roundtrip = q.hash === st.hash && q.on === st.on && q.counts === st.counts
              // moveend keeps every trailing part: an unknown key rides along through a pan
              const h0 = q.hash + '&fcprobe=1'
              await Q.page.evaluate(h => history.replaceState(null, '', location.pathname + location.search + h), h0)
              await Q.page.evaluate(() => new Promise(r => { const M = window.ATLAS.map; M.once('moveend', () => setTimeout(r, 50)); M.panBy([M.getSize().x / 4, 0], {animate: false}) }))
              const h1 = await Q.page.evaluate(() => location.hash)
              const tail = h => h.replace(/^#/, '').split('&').filter(p => !/^view=/.test(p))
              const v0 = (/view=([^&]*)/.exec(h0) || [])[1], v1 = (/view=([^&]*)/.exec(h1) || [])[1]
              keeps = /^#view=/.test(h1) && v1 !== v0 && JSON.stringify(tail(h1)) === JSON.stringify(tail(h0))
            } catch (e) { rec.push('[' + v.id + ' roundtrip] ' + String(e.message).split('\n')[0]) } finally { await Q.ctx.close() }
            M.stack = {node_identity_kept: st.nodes, reload, roundtrip_equal: roundtrip, moveend_keeps_params: keeps}
          }
        }
      } finally { await P.ctx.close() }
    }

    // fog: two fresh loads on one tidings day (none in force: day 400), one load a day later
    if (want('fog')) {
      const v = views.find(x => x.sheet === 'city') || views[0]
      let cried = 494280 + 400
      try { const s = readJson(path.join(REPO, 'maps-site/notices/sample.json')); if (Number.isInteger(s.cried_ab)) cried = s.cried_ab } catch (e) { /* no sample yet */ }
      const fx = 'fcap-notices-d' + (cried + 1 - 494280) + '.json'
      env.fixtures[env.origin + '/maps-site/' + fx] = JSON.stringify({schema: 'annals-notices/1', date: '2026-12-29', made: 'snapshot', seed: 'epeshu', sim_days: cried + 1 - 494280, cried_ab: cried + 1, notices: []})
      const fogLoad = async (extra, tag) => {
        const P = await openPage(env, desk(o.dprs[0]), o.themes[0], rec, v.id + ' fog ' + tag)
        try { return (await load(P, env, v, 'dense', extra)) ? await fogRead(P) : {opacity: 0, hash: null} } finally { await P.ctx.close() }
      }
      const a = await fogLoad('', 'a'), b = await fogLoad('', 'b'), c = await fogLoad('&notices=' + encodeURIComponent(fx), 'next day')
      M.fog = {opacity: rnd(a.opacity, 4), same_day_equal: !!a.hash && a.hash === b.hash, diff_day_differs: !!a.hash && !!c.hash && a.hash !== c.hash}
    }

    if (want('loaf')) {
      const all = Object.values(loafAcc).reduce((s, a) => ({frames: s.frames.concat(a.frames), loafs: s.loafs.concat(a.loafs)}), {frames: [], loafs: []})
      const pick = loafAcc.dense || all
      const by = {}; for (const [m, a] of Object.entries(loafAcc)) by[m] = {frame_p95_ms: rnd(p95(a.frames)), loafs: a.loafs.length, p95_ms: rnd(p95(a.loafs) || 0), max_ms: rnd(a.loafs.length ? Math.max(...a.loafs) : 0), frames: a.frames.length}
      const g = spec.perf.gesture, over = []
      if (by.dense && by.dense.frame_p95_ms > g.frame_p95_ms_max) over.push('frame_p95_ms ' + by.dense.frame_p95_ms + ' > ' + g.frame_p95_ms_max)
      if (by.dense && by.sparse && by.dense.frame_p95_ms - by.sparse.frame_p95_ms > g.frame_p95_over_toggle_off_ms_max) over.push('frame_p95 over toggle off ' + rnd(by.dense.frame_p95_ms - by.sparse.frame_p95_ms) + ' > ' + g.frame_p95_over_toggle_off_ms_max)
      if (by.dense && by.sparse && g.loafs_not_above_toggle_off && by.dense.loafs > by.sparse.loafs) over.push('loafs on ' + by.dense.loafs + ' > off ' + by.sparse.loafs)
      M.loaf = {p95_ms: rnd(p95(pick.loafs) || 0), max_ms: rnd(pick.loafs.length ? Math.max(...pick.loafs) : 0), frames: pick.frames.length,
        frame_p95_ms: rnd(p95(pick.frames)), gesture_loafs: Object.fromEntries(Object.entries(by).map(([m, a]) => [m === 'dense' ? 'on' : 'off', a.loafs])), by_mode: by, views: loafViews, over,
        headless: true}
    }

    // phone: a second page per view at --phone, touch; the block keeps the worst case over the views
    if (o.wantPhone) {
      const prof = {w: o.phone.w, h: o.phone.h, dpr: o.phone.dpr, touch: true}
      M.phone_viewport = {w: prof.w, h: prof.h, dpr: prof.dpr}
      const mode = o.modes.includes('dense') ? 'dense' : o.modes[0]
      const ph = {min_label_gap_px: null, overlaps: 0, hscroll: false, min_name_px: null, min_italic_px: null, wrong_taps: null, chrome_cover: 0, dom_nodes: 0, views_failed: []}
      const minN = (a, b) => a == null ? b : b == null ? a : Math.min(a, b)
      const counts = {}, frames = {}
      for (const v of views) {
        const label = v.id + ' ' + mode + ' phone ' + prof.w + 'x' + prof.h + '@' + prof.dpr
        log(label)
        const P = await openPage(env, prof, o.themes[0], rec, label)
        try {
          if (!(await load(P, env, v, mode))) { rec.push('[' + label + '] ATLAS.ready or ATLAS.filigree never came'); ph.views_failed.push(v.id); continue }
          const r = await phoneRead(P)
          ph.overlaps += r.overlaps; ph.hscroll = ph.hscroll || r.hscroll
          ph.min_label_gap_px = minN(ph.min_label_gap_px, r.min_label_gap_px); ph.min_name_px = minN(ph.min_name_px, r.min_name_px); ph.min_italic_px = minN(ph.min_italic_px, r.min_italic_px)
          ph.chrome_cover = Math.max(ph.chrome_cover, r.chrome_cover); ph.dom_nodes = Math.max(ph.dom_nodes, r.dom_nodes)
          if (want('counts')) {
            counts[v.id] = await P.page.evaluate(() => window.ATLAS.filigree.count())
            frames[v.id] = await P.page.evaluate(nz => { const M = window.ATLAS.map, b = M.getBounds(), tl = M.project(b.getNorthWest(), nz), br = M.project(b.getSouthEast(), nz); return [tl.x, tl.y, br.x, br.y].map(x => Math.round(x * 100) / 100) }, NZ)
          }
          const discs = await maskDiscs(P, v, o)
          await withMask(P, discs, () => shot(P, path.join(o.out, v.id + '-' + mode + '-phone-' + prof.w + 'x' + prof.h + '.jpg')))
          if (hexes && v === views[0]) { const t = await tapCells(P, hexes); ph.wrong_taps = t.wrong; ph.taps = t.taps }
        } finally { await P.ctx.close() }
      }
      ph.min_label_gap_px = rnd(ph.min_label_gap_px); ph.chrome_cover = rnd(ph.chrome_cover, 4)
      if (ph.views_failed.length) { ph.min_label_gap_px = null; ph.overlaps = null; ph.hscroll = null; ph.chrome_cover = null }   // a view not read leaves the worst case unknown, never 0
      if (want('counts')) {
        ph.counts = counts   // /fixtures/capture_phone_counts: per view, not the worst case
        // parity reference: the desktop page's count inside the phone page's frame, so a feature the phone's narrower frame leaves out is not a dropped class
        const ref = {}
        for (const v of views) {
          if (!frames[v.id]) continue
          const label = v.id + ' ' + mode + ' parity ref ' + o.viewport.w + 'x' + o.viewport.h
          const P = await openPage(env, desk(o.dprs[0]), o.themes[0], rec, label)
          try {
            if (!(await load(P, env, v, mode))) { rec.push('[' + label + '] ATLAS.ready or ATLAS.filigree never came'); continue }
            ref[v.id] = await P.page.evaluate(b => window.ATLAS.filigree.count(b), frames[v.id])
          } finally { await P.ctx.close() }
        }
        ph.frames = frames; ph.parity_ref = ref
      }
      M.phone = ph
    }

    if (offPanes.size) M.panes_when_off = [...offPanes]
    if (Object.keys(offCounts).length) M.filigree_counts_when_off = offCounts
    if (o.metrics.has('phone') && !M.phone) M.phone = null
  } catch (e) {
    M.infra_error = e instanceof Infra ? e.message : 'capture failed: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')
  } finally {
    if (browser) await browser.close().catch(() => {})
    kill()
  }
  if (!o) { process.stderr.write('[filigree-capture] ' + M.infra_error + '\n'); process.exit(2) }
  write()
  if (M.infra_error) { log('infra_error: ' + M.infra_error); process.exit(2) }
  log('wrote ' + path.join(o.out, 'metrics.json'))
}

if (require.main === module) main()
module.exports = {parseArgs, tapOutcome, thresholds, pageLib}
