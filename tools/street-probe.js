#!/usr/bin/env node
// street-probe.js, stamped 2026-12-27: the street track's read-only instrument (docs/street/README.md 5.2, probe q01).
// Read-only on the repo: it writes only --out and --shots. Playwright comes from NODE_PATH.
// Exact fields are byte-stable: sorted object keys, stable array order, a virtual clock, one cold load per view.
// Street 3 extends this file and never breaks it. Run --help for the flags.
'use strict'
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto')

const REPO = path.resolve(__dirname, '..')
const V_BUST = 20261227
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
const FLAGS = ['--port', '--cdn-dir', '--view', '--views', '--freeze-views', '--out', '--shots', '--dark-scan', '--seed', '--metrics', '--layers', '--fingerprint', '--days', '--walk', '--perturb', '--paths', '--vfps', '--device', '--stats-keys', '--help']
const BOOL = ['--dark-scan', '--fingerprint', '--device', '--stats-keys', '--help']
const METRICS = ['calls', 'tris', 'geoms', 'textures', 'objects', 'stats_keys']
const PATH_NAMES = ['descent', 'oscillate', 'flyaway']
const BROWSERS = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium']
const VIEW_SIZE = {width: 1280, height: 720}
const PATH_SIZE = {width: 640, height: 360}   // same aspect as VIEW_SIZE, so culling and counts match; only fill is cheaper
const SETTLE = 600
const SHOT_MAX = 300 * 1024
const SV1 = {id: 'SV1', seed: 'epeshu', day: 120, focus: 'label:Epēshīn Forum', R: 30, tod: 0.5}

const HELP = `street-probe: read-only measuring tool for the street track (stamped 2026-12-27)
usage: node tools/street-probe.js <actions> [options]
  --port <n>                 static server port over the repo; 0 (default) = an OS-assigned free port; 8544 is refused
  --cdn-dir <dir>            serve three and leaflet from <dir>/three/build and <dir>/leaflet/dist
  --view <seed>:<day>:<focus>:<R>:<tod>   one view; focus = x,z or a token written with "=", e.g. settlement=Epēshu
  --views <views.json>       every view in the file (x, z or a focus token)
  --freeze-views <rules.json>  resolve the view rules; needs --out <views.json> and --shots <dir>
  --out <path>               write the JSON result here (with --freeze-views: the frozen views file)
  --shots <dir>              one JPEG still per frozen view
  --dark-scan                dark-hour midpoint tod at --days (default 120), from index.html's own formula
  --seed <s>                 world seed (default epeshu)
  --metrics <csv>            calls,tris,geoms,textures,objects,stats_keys
  --layers street=0          assert ANNALS.street is absent
  --fingerprint              sim-state sha256 after --days sim-days
  --days <n>                 sim-days for --fingerprint and --dark-scan
  --walk <views.json>        fingerprint in 8 chunks with the camera parked at SV1..SV8
  --perturb departDay        sensitivity test: the first caravan departs one day later
  --paths <a,b,..>           descent, oscillate, flyaway (comma-separated, one flag)
  --vfps <30,60>             virtual frame rate for --paths: 30, 60 or 30,60 (default 60)
  --device                   OWNER ONLY, never in a workflow: real clock, 60 s SV1 descent; needs --out docs/street/device/<YYYY-MM-DD>.json
  --stats-keys               print Object.keys(ANNALS.stats())
  --help                     this text
exit: 0 ok, 1 a check failed, 2 usage, 3 infra_error (port, browser, CDN)
`

class Usage extends Error {}
class Infra extends Error {}
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const sleep = ms => new Promise(r => setTimeout(r, ms))
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v
const json = v => JSON.stringify(canon(v), null, 2) + '\n'
const note = s => process.stderr.write('street-probe: ' + s + '\n')

function parseArgs(argv) {
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    if (!FLAGS.includes(k)) throw new Usage('unknown argument ' + k)
    if (a[k] !== undefined) throw new Usage('repeated flag ' + k)
    if (BOOL.includes(k)) a[k] = true
    else {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Usage(k + ' needs a value')
      a[k] = argv[++i]
    }
  }
  return a
}

// ---------------------------------------------------------------- index.html's own dark-hour formula
let INDEX_TEXT = ''
function grabLine(re, what) {
  const m = INDEX_TEXT.match(re)
  if (!m) throw new Error('index.html anchor lost: ' + what)
  return m[0]
}
function grabFunction(name) {
  const at = INDEX_TEXT.indexOf('function ' + name + '(')
  if (at < 0) throw new Error('index.html anchor lost: function ' + name)
  let depth = 0
  for (let i = INDEX_TEXT.indexOf('{', at); i < INDEX_TEXT.length; i++) {
    if (INDEX_TEXT[i] === '{') depth++
    else if (INDEX_TEXT[i] === '}' && --depth === 0) return INDEX_TEXT.slice(at, i + 1)
  }
  throw new Error('index.html: unbalanced function ' + name)
}
let SKY = null
function sky() {
  if (SKY) return SKY
  const helpers = [grabLine(/^const clamp01 = .*$/m, 'clamp01'), grabLine(/^const lerp = .*$/m, 'lerp'), grabLine(/^const smooth = .*$/m, 'smooth'), grabFunction('seasonWeights')].join('\n')
  const tamar = grabLine(/_tamarDir = new THREE\.Vector3\([^)]*\)/, '_tamarDir').match(/\(([^)]*)\)/)[1].split(',').map(Number)
  const from = INDEX_TEXT.indexOf('const maxElev'), to = INDEX_TEXT.indexOf('\n', INDEX_TEXT.indexOf('const darkHour =', from))
  if (from < 0 || to < from) throw new Error('index.html anchor lost: const maxElev .. const darkHour =')
  const body = `${helpers}
const vec = (x, y, z) => ({x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c }, dot(o) { return this.x * o.x + this.y * o.y + this.z * o.z }})
const _tamarDir = vec(${tamar.join(', ')}), _sunDir = vec(0, 0, 0)
return {seasonWeights, at(renderTod, sw) { ${INDEX_TEXT.slice(from, to)}
return {darkHour, sunElev} }}`
  SKY = Object.assign(new Function(body)(), {seasonSrc: helpers})
  return SKY
}
const darkAt = (tod, day) => sky().at(tod, sky().seasonWeights(day)).darkHour
function darkScan(day) {
  let best = null, start = -1
  for (let k = 0; k <= 1000; k++) {
    const on = k < 1000 && darkAt(k / 1000, day) >= 0.5
    if (on && start < 0) start = k
    if (!on && start >= 0) {
      if (!best || k - start > best[1] - best[0] + 1) best = [start, k - 1]
      start = -1
    }
  }
  return best ? {tod: (best[0] + best[1]) / 2000, run: [best[0] / 1000, best[1] / 1000]} : {tod: null, run: null}
}

// ---------------------------------------------------------------- page-side code (serialised into the page)
/* VCLOCK */
function vclockInstall(cfg) {   // runs before any page script: rAF, performance.now, Date and Math.random on a fixed timeline
  window.__fastForge = true   // the sim's own switch: the forge takes no frames and no timers, so load length cannot move the clock
  const vc = window.__vc = {t: 1000, dt: 1000 / cfg.vfps, id: 0, q: []}
  const BASE = 1.7e12
  window.requestAnimationFrame = cb => { vc.q.push([++vc.id, cb]); return vc.id }
  window.cancelAnimationFrame = id => { vc.q = vc.q.filter(x => x[0] !== id) }
  performance.now = () => vc.t
  const RD = Date
  window.Date = class extends RD {
    constructor(...a) { if (a.length === 0) super(BASE + vc.t); else super(...a) }
    static now() { return BASE + vc.t }
  }
  vc.pump = () => { vc.t += vc.dt; const cur = vc.q; vc.q = []; for (const [, cb] of cur) { try { cb(vc.t) } catch (e) { console.error(e && e.stack || String(e)) } } }
  function xmur3(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0 } }
  function sfc32(a, b, c, d) { return () => { a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0; let t = (a + b) | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11); d = d + 1 | 0; t = t + d | 0; c = c + t | 0; return (t >>> 0) / 4294967296 } }
  const h = xmur3('probe'); Math.random = sfc32(h(), h(), h(), h())
}
/* /VCLOCK */

function hookInstall() {   // keeps the renderer and the last scene; index.html on disk is never edited
  const P = window.__probe = {renderer: null, scene: null, draw: true}
  let T
  Object.defineProperty(window, 'THREE', {configurable: true, enumerable: true, get: () => T, set: v => {
    T = v
    let Ctor
    Object.defineProperty(v, 'WebGLRenderer', {configurable: true, enumerable: true, get: () => Ctor, set: F => {
      Ctor = function (p) {
        const r = new F(p), render = r.render   // r128 assigns render per instance
        P.renderer = r
        r.render = function (scene, camera) {
          P.scene = scene
          if (!P.draw) { scene.updateMatrixWorld(); camera.updateMatrixWorld(); return }   // a settle frame: what render() updates on the CPU, no GPU draw
          return render.apply(this, arguments)
        }
        return r
      }
      Ctor.prototype = F.prototype
    }})
  }})
  P.pump = (tod, draw) => { if (tod !== null) window.ANNALS.tod(tod); P.draw = draw; window.__vc.pump(); P.draw = true }
  P.settle = (tod, max) => {
    let n = 0
    while (n < max - 2) {
      P.pump(tod, false); n++
      const st = window.ANNALS.street
      const q = window.ANNALS.world.rebuildQueue   // settled: the street's jobs and the sim's own building rebuilds are both done
      if (st && st.stats && st.stats().pending === 0 && !(q && q.size)) break
    }
    P.pump(tod, true); P.pump(tod, true)
    return n + 2
  }
  P.info = () => { const i = P.renderer && P.renderer.info; return i ? {calls: i.render.calls, tris: i.render.triangles, geoms: i.memory.geometries, textures: i.memory.textures} : null }
  P.walk = (x, z, Rs, tod) => {
    const records = []
    let degrade = 0
    Rs.forEach((R, f) => {
      if (f % 30 === 0) window.ANNALS.ladder(0)   // resets the frame ladder's window: a 30 fps virtual clock must not read as a slow host
      window.ANNALS.goto(x, z, R, true); window.ANNALS.yaw(0)
      P.pump(tod, true)
      const i = P.info()
      degrade = Math.max(degrade, window.ANNALS.device().degrade_step)
      records.push({f, R, calls: i && i.calls, tris: i && i.tris, geoms: i && i.geoms})
    })
    return {records, degrade}
  }
}

function resolveFocusInPage(focus) {
  const W = window.ANNALS.world, S = W.settlements
  const named = n => S.find(s => s.name === n)
  const turn = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d) }
  const least = (list, f) => { let best = -1, bd = Infinity; list.forEach((v, i) => { const d = f(v, i); if (d < bd) { bd = d; best = i } }); return best }
  const labelPoint = name => {
    const s = named('Epēshu'), c = s && (s.cityLabels || []).find(c => c.name === name)
    return c ? {s, x: s.x + c.dx, z: s.z + c.dz} : null
  }
  let m
  if ((m = focus.match(/^(-?[\d.]+),(-?[\d.]+)$/))) return {x: +m[1], z: +m[2]}
  if (focus === 'largest-settlement') { const s = S[least(S, s => -s.pop)]; return {x: s.x, z: s.z} }
  if ((m = focus.match(/^settlement:(.+)$/))) { const s = named(m[1]); return s ? {x: s.x, z: s.z} : {error: 'no settlement ' + m[1]} }
  if ((m = focus.match(/^label:(.+)$/))) { const p = labelPoint(m[1]); return p ? {x: p.x, z: p.z} : {error: 'no city label ' + m[1]} }
  if ((m = focus.match(/^building-near-label:(.+)$/))) {
    const p = labelPoint(m[1])
    if (!p || !p.s.buildings.length) return {error: 'no building near label ' + m[1]}
    const b = p.s.buildings[least(p.s.buildings, b => Math.hypot(b.x - p.x, b.z - p.z))]
    return {x: b.x, z: b.z}
  }
  if ((m = focus.match(/^gate:(.+)>(.+)$/))) {
    const s = named(m[1]), t = named(m[2])
    if (!s || !t || !(s.gates && s.gates.length) || !s.wall) return {error: 'no gate ' + focus}
    const to = Math.atan2(t.z - s.z, t.x - s.x), g = s.gates[least(s.gates, g => turn(g, to))]   // s.gates holds bearings
    const n = s.wall.length, mid = i => ({x: (s.wall[i].x + s.wall[(i + 1) % n].x) / 2, z: (s.wall[i].z + s.wall[(i + 1) % n].z) / 2})
    return mid(least(s.wall, (_, i) => turn(Math.atan2(mid(i).z - s.z, mid(i).x - s.x), g)))   // buildTownWall's own gate-edge choice
  }
  if ((m = focus.match(/^bridge:(.+)$/))) {
    const s = named(m[1])
    if (!s) return {error: 'no settlement ' + m[1]}
    const segDist = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) }
    const routes = [...W.routes.values()]
    const mids = W.bridges.map(b => ({x: (b.a.x + b.b.x) / 2, z: (b.a.z + b.b.z) / 2}))
      .filter(p => routes.some(r => r.pts.some((q, i) => i && segDist(p, r.pts[i - 1], q) <= 30)))
    if (!mids.length) return {error: 'no bridge on a route near ' + m[1]}
    return mids[least(mids, p => Math.hypot(p.x - s.x, p.z - s.z))]
  }
  return {error: 'unknown focus token ' + focus}
}

// ---------------------------------------------------------------- server and browser
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'}
function serve(port) {
  const srv = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end() }
    let p
    try { p = decodeURIComponent(req.url.split('?')[0]) } catch (e) { res.writeHead(400); return res.end() }
    if (p.endsWith('/')) p += 'index.html'
    const f = path.join(REPO, path.normalize(p))
    if (!f.startsWith(REPO + path.sep)) { res.writeHead(403); return res.end() }
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404); return res.end('not found') }
      res.writeHead(200, {'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream'})
      res.end(req.method === 'HEAD' ? undefined : data)
    })
  })
  return new Promise((resolve, reject) => {
    srv.on('error', e => reject(new Infra('port: ' + e.message)))
    srv.listen(port, '127.0.0.1', () => resolve({origin: 'http://localhost:' + srv.address().port, close: () => { srv.closeAllConnections(); srv.close() }}))
  })
}

async function launch(headless) {
  let pw
  for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(m); break } catch (e) { /* next */ } }
  if (!pw) throw new Infra('browser: playwright not found (set NODE_PATH=/opt/node22/lib/node_modules)')
  const opts = {headless, args: ['--enable-unsafe-swiftshader']}
  let first
  try { return await pw.chromium.launch(opts) } catch (e) { first = e }
  for (const p of BROWSERS) if (fs.existsSync(p)) { try { return await pw.chromium.launch({...opts, executablePath: p}) } catch (e) { first = e } }
  throw new Infra('browser: ' + String(first.message).split('\n')[0])
}

function cdnFiles(dir) {
  if (!dir) return null
  const c = {three: path.resolve(dir, 'three/build/three.min.js'), leaflet: path.resolve(dir, 'leaflet/dist')}
  for (const f of [c.three, path.join(c.leaflet, 'leaflet.js')]) if (!fs.existsSync(f)) throw new Infra('cdn: missing ' + f)
  return c
}

// one cold load: a fresh context, so no storage or cache carries over
async function open(env, seed, o = {}) {
  const context = await env.browser.newContext({viewport: o.size || VIEW_SIZE, deviceScaleFactor: 1, serviceWorkers: 'block'})
  await context.route(u => FONT_HOSTS.includes(u.hostname), r => r.abort())
  if (env.cdn) {
    await context.route('**/three.js/r128/three.min.js', r => r.fulfill({path: env.cdn.three, contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}}))
    await context.route('**/leaflet@1.9.4/dist/*', r => {
      const f = path.join(env.cdn.leaflet, path.basename(new URL(r.request().url()).pathname))
      return fs.existsSync(f) ? r.fulfill({path: f, contentType: MIME[path.extname(f)] || 'application/octet-stream', headers: {'access-control-allow-origin': '*'}}) : r.fulfill({status: 404, body: 'not found'})
    })
  }
  const page = await context.newPage()
  page.setDefaultTimeout(600000)
  const log = s => env.errors.add(String(s).split(env.server.origin).join(''))
  page.on('console', m => {
    if (m.type() !== 'error') return
    const url = (m.location() || {}).url || ''
    if (FONT_HOSTS.some(h => url.includes('//' + h + '/'))) return
    log(m.text() + (url && /Failed to load resource/.test(m.text()) ? ' [' + url + ']' : ''))
  })
  page.on('pageerror', e => log('pageerror: ' + e.message))
  page.on('crash', () => { env.crashed = true })
  if (!o.real) await page.addInitScript(`(${vclockInstall.toString()})(${JSON.stringify({vfps: o.vfps || 60})})`)
  await page.addInitScript(`(${hookInstall.toString()})()`)
  await page.goto(env.server.origin + '/?v=' + env.v + '#s=' + encodeURIComponent(seed), {waitUntil: 'load'})
  if (await page.evaluate(() => typeof window.THREE === 'undefined')) throw new Infra('cdn: three.js did not load (pass --cdn-dir)')
  await ready(page)
  const P = {page, close: () => context.close()}
  if (seed === 'epeshu' && await page.evaluate(() => window.ANNALS.world.realmName) !== 'Epēshu') log('probe: seed epeshu did not load the Epēshu realm')
  if (env.layers && !await page.evaluate(() => window.ANNALS.street === undefined)) { log('probe: --layers street=0 failed, ANNALS.street is present'); env.failed = true }
  return P
}
async function ready(page) {
  for (let i = 0; i < 2400; i++) {
    const s = await page.evaluate(() => window.ANNALS && window.ANNALS.ready ? 'ready' : (document.getElementById('errbox') || {style: {}}).style.display === 'flex' ? document.getElementById('errTxt').textContent : '')
    if (s === 'ready') return
    if (s) throw new Error('the sim failed to start: ' + s)
    await sleep(50)
  }
  throw new Error('the sim never became ready')
}

// ---------------------------------------------------------------- views
const simTo = (page, day) => page.evaluate(d => { window.ANNALS.speed(0); return window.ANNALS.simDays(d) }, day)

async function dayToken(env, seed, token) {
  if (token === 'weather') {
    for (let d = 120; d <= 240; d++) {
      const P = await open(env, seed)
      await simTo(P.page, d)
      const state = await P.page.evaluate(() => window.ANNALS.world.weather.state)
      await P.close()
      if (['overcast', 'rain', 'storm'].includes(state)) return {day: d}
    }
    return {day: 120, fallback: 'weather: none in 120..240'}
  }
  if (token === 'queue') {
    let best = {day: 120, n: -1}
    for (let d = 120; d <= 240; d++) {
      const P = await open(env, seed)
      await simTo(P.page, d)
      const b = await P.page.evaluate(resolveFocusInPage, 'bridge:Epēshu')
      if (b.error) { await P.close(); throw new Error('queue: ' + b.error) }
      const n = await P.page.evaluate(b => window.ANNALS.world.agents.filter(a => a.kind === 'caravan' && Math.hypot(a.mesh.position.x - b.x, a.mesh.position.z - b.z) <= 300).length, b)
      await P.close()
      if (n >= 2) return {day: d}
      if (n > best.n) best = {day: d, n}
    }
    return {day: best.day, fallback: `queue: most caravans within 300 m was ${best.n}, at day ${best.day}`}
  }
  const d = Number(token)
  if (!Number.isInteger(d) || d < 0) throw new Usage('bad day ' + token)
  return {day: d}
}

function todToken(token, day) {
  if (token === 'dark') { const s = darkScan(day); return s.tod === null ? {tod: 0.92, fallback: 'dark: none'} : {tod: s.tod} }
  const t = Number(token)
  if (!(t >= 0 && t < 1)) throw new Usage('bad tod ' + token)
  return {tod: t}
}

// the pinned time of day is set one frame early, so the drawn value is the pinned one (tick advances renderTod by dt/300, 2.9x at night)
function preTod(tod, sw, vfps) { return tod - (sky().at(tod, sw).sunElev < -0.045 ? 2.9 : 1) / (vfps * 300) }

// CAMERA_RULE on a loaded page; entry = {day, x?, z?, focus, R, tod, yaw?}
async function aim(P, entry, vfps = 60) {
  await simTo(P.page, entry.day)
  let at = {x: entry.x, z: entry.z}
  if (entry.x === undefined || entry.z === undefined) {
    at = await P.page.evaluate(resolveFocusInPage, entry.focus)
    if (at.error) throw new Error('focus: ' + at.error)
  }
  const sv = await P.page.evaluate(src => {
    const W = window.ANNALS.world
    W.sv = new Function(src + '\nreturn seasonWeights')()(W.clock.day)
    return {sw: W.sv, day: W.clock.day}
  }, sky().seasonSrc)
  const tod = preTod(entry.tod, sv.sw, vfps)
  await P.page.evaluate(([x, z, R, yaw, tod]) => {
    const A = window.ANNALS
    A.tod(tod); A.hold(1e12); A.goto(x, z, R, true); A.yaw(yaw)
  }, [at.x, at.z, entry.R, entry.yaw || 0, tod])
  return {x: at.x, z: at.z, tod, sw: sv.sw, clockDay: sv.day}
}

async function measure(env, spec, metrics) {
  const d = typeof spec.day === 'number' ? {day: spec.day} : await dayToken(env, spec.seed, spec.day)
  const t = typeof spec.tod === 'number' ? {tod: spec.tod} : todToken(spec.tod, d.day)
  const entry = {...spec, day: d.day, tod: t.tod}
  const P = await open(env, spec.seed)
  const cam = await aim(P, entry)
  const frames = await P.page.evaluate(([tod, max]) => window.__probe.settle(tod, max), [cam.tod, SETTLE])
  const out = {id: spec.id, seed: spec.seed, day: d.day, x: cam.x, z: cam.z, R: spec.R, tod: t.tod, yaw: spec.yaw || 0, focus: spec.focus}
  const fallback = [spec.fallback, d.fallback, t.fallback].filter(Boolean).join('; ')
  if (fallback) out.fallback = fallback
  if (metrics) {
    const r = await P.page.evaluate(() => {
      const Q = window.__probe, info = Q.info(), stats = window.ANNALS.stats()
      let objects = null, types = null
      if (Q.scene) { objects = 0; types = {}; Q.scene.traverse(o => { objects++; types[o.type] = (types[o.type] || 0) + 1 }) }
      return {info, objects, types, keys: Object.keys(stats), calls: stats.calls, tris: stats.tris,
        degrade: window.ANNALS.device().degrade_step, queue: window.ANNALS.world.rebuildQueue ? window.ANNALS.world.rebuildQueue.size : 0}
    })
    const i = r.info
    for (const m of metrics) {
      if (m === 'stats_keys') out.stats_keys = r.keys
      else if (m === 'objects') { out.objects = r.objects; out.objects_by_type = r.types }
      else out[m] = i ? i[m] : null
      if (m !== 'stats_keys' && out[m] === null) { env.errors.add(`probe: ${spec.id} ${m} unreadable (no renderer or scene hook)`); env.failed = true }
    }
    if (i && (i.calls !== r.calls || i.tris !== r.tris)) { env.errors.add(`probe: ${spec.id} renderer.info disagrees with ANNALS.stats()`); env.failed = true }
    Object.assign(out, {clock_day: cam.clockDay, dark_drawn: sky().at(t.tod, cam.sw).darkHour, degrade_step: r.degrade, rebuild_pending: r.queue, settle_frames: frames})
  }
  return {P, out}
}

function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { throw new Usage(file + ': ' + e.message) }
}
function readViews(file) {
  const j = readJSON(file)
  const list = Array.isArray(j) ? j : Array.isArray(j.views) ? j.views : [j]
  list.forEach(v => { if (!v.id || !v.seed || v.day === undefined || v.R === undefined || v.tod === undefined || (v.x === undefined && !v.focus)) throw new Usage(file + ': bad view entry ' + JSON.stringify(v)) })
  return list
}

function parseView(s) {
  const p = s.split(':')
  if (p.length !== 5) throw new Usage('--view wants <seed>:<day>:<focus>:<R>:<tod>')
  const [seed, day, focus, R, tod] = p
  if (!(+R > 0)) throw new Usage('bad R ' + R)
  return {id: 'view', seed, day: /^\d+$/.test(day) ? +day : day, focus: focus.replace('=', ':'), R: +R, tod: tod === 'dark' ? tod : +tod}
}

async function freeze(env, rules, outFile, shots) {
  const views = []
  fs.mkdirSync(shots, {recursive: true})
  for (const rule of rules.views) {
    note('freezing ' + rule.id)
    const {P, out} = await measure(env, rule, null)
    await P.page.addStyleTag({content: 'body > *:not(#app):not(#labels) { display: none !important; }'})   // UI chrome off; place labels stay
    await P.page.evaluate(([tod]) => window.__probe.pump(tod, true), [preTod(out.tod, await P.page.evaluate(() => window.ANNALS.world.sv), 60)])
    let jpg
    for (const quality of [82, 70, 55, 40, 25]) {
      jpg = await P.page.screenshot({type: 'jpeg', quality})
      if (jpg.length <= SHOT_MAX) break
    }
    if (jpg.length > SHOT_MAX) throw new Error(rule.id + ': still exceeds 300 KB')
    fs.writeFileSync(path.join(shots, rule.id + '.jpg'), jpg)
    await P.close()
    views.push(out)
  }
  fs.mkdirSync(path.dirname(path.resolve(outFile)), {recursive: true})
  fs.writeFileSync(outFile, json({date: rules.date, frozen: true, rules: rules.rules, views}))
  return views
}

// ---------------------------------------------------------------- fingerprint
async function fingerprint(env, seed, days, walk, perturb) {
  const P = await open(env, seed)
  await P.page.evaluate(() => { window.ANNALS.speed(0); window.ANNALS.hold(1e12) })
  if (perturb) await P.page.evaluate(() => {
    const list = window.ANNALS.world.agents
    window.__perturbed = 0
    const bump = a => { if (!window.__perturbed && a.kind === 'caravan') { a.departDay += 1; window.__perturbed = 1 } }
    list.forEach(bump)
    // a fresh forge has no caravan yet: catch the first one as it is spawned
    Object.defineProperty(list, 'push', {configurable: true, writable: true, enumerable: false, value(...a) { a.forEach(bump); return Array.prototype.push.apply(this, a) }})
  })
  if (!walk) await P.page.evaluate(n => window.ANNALS.simDays(n), days)
  else {
    const list = readViews(walk)
    const parks = [1, 2, 3, 4, 5, 6, 7, 8].map(k => list.find(v => v.id === 'SV' + k) || list[(k - 1) % list.length])
    const start = await P.page.evaluate(() => window.ANNALS.world.clock.day)
    for (let k = 0; k < 8; k++) {
      const v = parks[k]
      let at = {x: v.x, z: v.z}
      if (v.x === undefined) at = await P.page.evaluate(resolveFocusInPage, v.focus)
      if (at.error) throw new Error('walk: ' + at.error)
      const tod = typeof v.tod === 'number' ? v.tod : 0.5
      await P.page.evaluate(([x, z, R, tod, target]) => {
        const A = window.ANNALS
        A.goto(x, z, R, true); A.yaw(0)
        for (let f = 0; f < 120; f++) window.__probe.pump(tod, f === 119)
        A.simDays(target - A.world.clock.day)   // cumulative targets: the final day matches the unchunked run bit for bit
      }, [at.x, at.z, v.R, tod, start + days * (k + 1) / 8])
    }
  }
  const state = await P.page.evaluate(() => {
    const W = window.ANNALS.world, keys = new Map()
    for (const [k, r] of W.routes) keys.set(r, 'land ' + k)
    for (const [k, r] of W.seaRoutes || []) keys.set(r, 'sea ' + k)
    const end = p => p.x + ',' + p.z
    return {
      clock: W.clock, dayTicked: W.dayTicked,
      settlements: W.settlements.map(s => ({name: s.id !== undefined ? s.id : s.name, pop: s.pop, kind: s.kind, prosperity: s.prosperity})),
      agents: W.agents.map(a => ({kind: a.kind, departDay: a.departDay, route: keys.get(a.route) || 'straight ' + end(a.route.pts[0]) + ' ' + end(a.route.pts[a.route.pts.length - 1]), speed: a.speed})),
      chron: W.chron.map(e => e.text), treasury: W.treasury, routeVolume: [...W.routeVolume].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)
    }
  })
  if (perturb && !await P.page.evaluate(() => window.__perturbed)) { env.errors.add('probe: --perturb departDay found no caravan'); env.failed = true }
  await P.close()
  return {seed, days, walk: walk ? sha(fs.readFileSync(walk)) : false, perturb: perturb || null, sha256: sha(JSON.stringify(canon(state)))}
}

// ---------------------------------------------------------------- paths
const lerpLog = (a, b, t) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t)
const leg = (a, b, n) => Array.from({length: n}, (_, i) => lerpLog(a, b, i / (n - 1)))
const swing = (lo, hi, n) => Array.from({length: n}, (_, i) => lo + (hi - lo) * (1 - Math.abs(i % 60 - 30) / 30))   // triangle wave, period 60 frames

async function runPath(env, name, vfps, sv1) {
  const P = await open(env, sv1.seed, {vfps, size: PATH_SIZE})
  const park = async () => {
    const cam = await aim(P, sv1, vfps)
    await P.page.evaluate(([tod]) => window.__probe.settle(tod, 60), [cam.tod])
    return cam
  }
  const run = (cam, Rs) => P.page.evaluate(([x, z, Rs, tod]) => window.__probe.walk(x, z, Rs, tod), [cam.x, cam.z, Rs, cam.tod])
  let cam = await park()
  const parts = []
  if (name === 'descent') parts.push(await run(cam, leg(11000, 9, 900)))
  else if (name === 'oscillate') parts.push(await run(cam, swing(170, 230, 300).concat(swing(2150, 2450, 300))))
  else {
    const out = leg(sv1.R, 11000, 150), back = leg(11000, sv1.R, 150)
    parts.push(await run(cam, out.concat(back, out, back)))
    for (const seed of ['tamar1374', sv1.seed]) {
      await P.page.evaluate(async s => { await window.ANNALS.seed(s); window.ANNALS.speed(0) }, seed)
      await ready(P.page)
      if (seed !== sv1.seed) await P.page.evaluate(() => window.__probe.settle(null, 10))
    }
    cam = await park()
    parts.push(await run(cam, Array(60).fill(sv1.R)))
  }
  await P.close()
  const records = parts.flatMap(p => p.records).map((r, f) => ({...r, f}))
  const degrade = Math.max(...parts.map(p => p.degrade))
  if (degrade > 0 || records.some(r => r.calls === null)) { env.errors.add(`probe: path ${name} at ${vfps} fps: degrade step ${degrade} or an unreadable frame`); env.failed = true }
  return {degrade_step_max: degrade, records}
}

// ---------------------------------------------------------------- device (owner-run only)
async function device(env, outFile) {
  const date = (path.basename(outFile).match(/\d{4}-\d{2}-\d{2}/) || [])[0]
  const P = await open(env, SV1.seed, {real: true})
  const cam = await aim(P, SV1)
  await P.page.evaluate(([x, z, tod]) => {
    let t0 = null
    const step = t => {
      if (t0 === null) t0 = t
      const k = Math.min(1, (t - t0) / 60000)
      window.ANNALS.tod(tod); window.ANNALS.goto(x, z, Math.exp(Math.log(11000) + (Math.log(9) - Math.log(11000)) * k), true)
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [cam.x, cam.z, SV1.tod])
  const seconds = []
  for (let s = 1; s <= 60; s++) {
    await sleep(1000)
    seconds.push(await P.page.evaluate(t => ({t, fps: window.ANNALS.stats().fps, degrade_step: window.ANNALS.device().degrade_step}), s))
  }
  await P.close()
  const v = seconds.map(x => x.fps).sort((a, b) => a - b)
  return {date, seconds, fps_min: v[0], fps_median: v[v.length >> 1], degrade_max: Math.max(...seconds.map(x => x.degrade_step))}
}

// ---------------------------------------------------------------- main
async function main() {
  const a = parseArgs(process.argv.slice(2))
  if (a['--help']) { process.stdout.write(HELP); return 0 }
  const port = a['--port'] === undefined ? 0 : Number(a['--port'])
  if (!Number.isInteger(port) || (port !== 0 && (port < 1024 || port > 65535)) || port === 8544) throw new Usage('--port must be 0 or 1024..65535 and never 8544')
  const metrics = a['--metrics'] !== undefined ? a['--metrics'].split(',') : null
  if (metrics && metrics.some(m => !METRICS.includes(m))) throw new Usage('--metrics takes ' + METRICS.join(','))
  if (a['--layers'] !== undefined && a['--layers'] !== 'street=0') throw new Usage('--layers supports street=0 (Street 3 adds street=1)')
  if (a['--perturb'] !== undefined && a['--perturb'] !== 'departDay') throw new Usage('--perturb takes departDay')
  const paths = a['--paths'] !== undefined ? a['--paths'].split(',') : []
  if (paths.some(p => !PATH_NAMES.includes(p))) throw new Usage('--paths takes ' + PATH_NAMES.join(','))
  const vfps = (a['--vfps'] || '60').split(',').map(Number)
  if (vfps.some(v => v !== 30 && v !== 60)) throw new Usage('--vfps takes 30, 60 or 30,60')
  const seed = a['--seed'] || 'epeshu'
  const days = a['--days'] === undefined ? null : Number(a['--days'])
  if (days !== null && !(Number.isInteger(days) && days >= 0)) throw new Usage('--days takes a whole number')
  if (a['--fingerprint'] && days === null) throw new Usage('--fingerprint needs --days')
  if (!a['--fingerprint'] && (a['--walk'] || a['--perturb'])) throw new Usage('--walk and --perturb go with --fingerprint')
  const freezing = a['--freeze-views'] !== undefined
  if (freezing && !(a['--out'] && a['--shots'])) throw new Usage('--freeze-views needs --out and --shots')
  if (a['--device'] && !(a['--out'] && /\d{4}-\d{2}-\d{2}/.test(path.basename(a['--out'])))) throw new Usage('--device needs --out docs/street/device/<YYYY-MM-DD>.json (the date is the caller\'s)')
  const specs = []
  if (a['--view']) specs.push(parseView(a['--view']))
  if (a['--views']) specs.push(...readViews(a['--views']))
  if (!(specs.length || freezing || paths.length || a['--dark-scan'] || a['--fingerprint'] || a['--stats-keys'] || a['--device'] || a['--layers'])) throw new Usage('nothing to do (see --help)')

  const env = {errors: new Set(), failed: false, layers: a['--layers'] !== undefined, v: V_BUST}
  const out = {tool_sha: '', index_sha: '', views: {}, fingerprint: {}, dark: {}, paths: {}, console_errors: [], console_errors_filter: FONT_HOSTS, infra_error: ''}
  let code = 0
  try {
    const bytes = fs.readFileSync(path.join(REPO, 'index.html'))
    INDEX_TEXT = bytes.toString('utf8')
    out.tool_sha = sha(fs.readFileSync(__filename))
    out.index_sha = sha(bytes)
    if (a['--dark-scan']) {
      const day = days === null ? 120 : days, s = darkScan(day)
      out.dark = {seed, day, tod: s.tod, run: s.run}
      if (s.tod === null) env.failed = true
    }
    const rules = freezing ? readJSON(a['--freeze-views']) : null
    if (rules && !(Array.isArray(rules.views) && typeof rules.rules === 'string')) throw new Usage(a['--freeze-views'] + ': wants {date, v, rules (a string), views}')
    if (rules && rules.v) env.v = rules.v
    if (specs.length || freezing || paths.length || a['--fingerprint'] || a['--stats-keys'] || a['--device'] || a['--layers']) {
      env.cdn = cdnFiles(a['--cdn-dir'])
      env.server = await serve(port)
      const headed = a['--device'] && !!(process.env.DISPLAY || process.env.WAYLAND_DISPLAY || process.platform !== 'linux')
      env.browser = await launch(!headed)
    }
    for (const spec of specs) {
      note('view ' + spec.id)
      const r = await measure(env, spec, metrics ? metrics : METRICS.slice(0, 5))
      await r.P.close()
      out.views[spec.id] = r.out
    }
    if (freezing) for (const v of await freeze(env, rules, a['--out'], a['--shots'])) out.views[v.id] = v
    if (a['--stats-keys'] || (env.layers && !specs.length && !freezing && !paths.length && !a['--fingerprint'])) {
      const P = await open(env, seed)
      if (a['--stats-keys']) out.stats_keys = await P.page.evaluate(() => Object.keys(window.ANNALS.stats()))
      await P.close()
    }
    if (a['--fingerprint']) out.fingerprint = await fingerprint(env, seed, days, a['--walk'], a['--perturb'])
    if (paths.length) {
      const sv1 = {...SV1, ...(a['--views'] ? specs.find(s => s.id === 'SV1') : null)}
      if (typeof sv1.day !== 'number' || typeof sv1.tod !== 'number') throw new Usage('--paths needs a resolved SV1 (numeric day and tod)')
      for (const name of paths) {
        out.paths[name] = {}
        for (const f of vfps) { note(`path ${name} at ${f} fps`); out.paths[name][f] = await runPath(env, name, f, sv1) }
      }
    }
    if (a['--device']) Object.assign(out, await device(env, a['--out']))   // top level, beside index_sha
  } catch (e) {
    if (e instanceof Usage) throw e
    const lost = env.crashed || (env.browser && !env.browser.isConnected()) || /(Target page, context or browser|Browser|Target) (has been )?closed|Target crashed/.test(e.message)
    if (e instanceof Infra) { out.infra_error = e.message; code = 3 }
    else if (lost) { out.infra_error = 'browser: ' + String(e.message).split('\n')[0]; code = 3 }
    else { env.errors.add('probe: ' + e.message); env.failed = true }
  } finally {
    if (env.browser) await env.browser.close().catch(() => {})
    if (env.server) env.server.close()
  }
  out.console_errors = [...env.errors].sort()
  const text = json(out)
  if (a['--out'] && !freezing) {
    fs.mkdirSync(path.dirname(path.resolve(a['--out'])), {recursive: true})
    fs.writeFileSync(a['--out'], text)
    note('wrote ' + a['--out'])
  } else process.stdout.write(text)
  return code || (env.failed ? 1 : 0)
}

main().then(c => { process.exitCode = c }, e => {
  note(e instanceof Usage ? e.message : e.stack)
  process.exitCode = e instanceof Usage ? 2 : 1
})
