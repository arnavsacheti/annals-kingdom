#!/usr/bin/env node
// filigree-notices.js - the herald's tidings sample (U27, 2026-12-31; sheet-spec §10.7, S-s04-24, S-s04-25, S-s04-30,
// S-s12-18).
// Usage: node tools/filigree-notices.js --seed epeshu --days 400 --out maps-site/notices/sample.json
//
// Writes one annals-notices/1 file from a fixed seed and a fixed sim day and nothing else, byte-identical between runs.
// The tool starts its own server.js on a free port and its own Chromium (Playwright, as tools/filigree-capture.js
// does). The sim is opened with its own __fastForge switch, no animation frames and a fixed performance clock, so no
// sim day passes until the tool asks; it is then carried to sim day --days (the clock day: A.B. day = 494280 + d, so
// cried_ab = 494280 + days and every notice dates at or before it) and read: the Pebros camp chronicle line,
// W.banditCamps (the 260-unit ambush reach and the W.roads stretches inside it), W.dragon, and each settlement's
// plagueFlag and hungerFlag. The atlas is opened for the one source the sim lacks: each town plan inside the DEM window
// that rolls "The Muster Ground" (its plan is seeded by the city's name, so the roll is fixed). Sim places come through
// B-50 (atlas = (1060,1240) + (g + 0.5) * 800/768, g = clamp((x/9000 + 0.5) * 767, 0, 767)); only places inside the
// window are kept. Canon adds Tamar's daily dark hour. ANNALS.fate() is never called; no clock or chance is read.
'use strict'
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), http = require('http')

const REPO = path.resolve(__dirname, '..')
const DATE = '2026-12-31'
const SCHEMA = 'annals-notices/1'
const AB0 = 494280                                   // A.B. day of sim day 0 (1st of Spring, 1374 A.B.)
const WIN = [1060, 1240, 1860, 2040]                 // the DEM window (FIL_WIN), atlas px
const AMBUSH = 260                                   // tickBandits' ambush reach, world units
const MAX_NOTICES = 200, MAX_BYTES = 262144
const KINDS = ['levy_muster', 'army_afield', 'bandit_hold', 'dragon_flight', 'dark_hour',
  'flooded_ford', 'rockfall_pass', 'plague_gate', 'war_gate', 'hunger_gate', 'bandit_road']
const VOICES = ['levy_master', 'innkeeper', 'old_local', 'gate_watch', 'herald']
const log = (...a) => process.stderr.write('[filigree-notices] ' + a.join(' ') + '\n')
const sleep = ms => new Promise(r => setTimeout(r, ms))
class Infra extends Error {}

// ------------------------------------------------------------------ options
function parseArgs(argv) {
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1]
    if (!k.startsWith('--')) throw new Infra('unexpected argument ' + k)
    if (v == null || v.startsWith('--')) throw new Infra(k + ' needs a value')
    a[k.slice(2)] = v; i++
  }
  for (const k of Object.keys(a)) if (!['seed', 'days', 'out'].includes(k)) throw new Infra('unknown flag --' + k)
  if (!a.out) throw new Infra('--out <file> is required')
  const seed = a.seed || 'epeshu', days = a.days == null ? 400 : +a.days
  if (seed !== 'epeshu') throw new Infra('B-50 holds for seed epeshu alone; procedural seeds get no overlay')
  if (!Number.isInteger(days) || days < 75 || days > 36000) throw new Infra('--days must be an integer sim day from 75 (the sim opens on day 74.4)')
  return {seed, days, out: path.isAbsolute(a.out) ? a.out : path.join(process.cwd(), a.out)}
}

// ------------------------------------------------------------------ seeded streams, as the atlas has them
function xmur3(s) {
  let h = 1779033703 ^ s.length
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0 }
}
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}

// ------------------------------------------------------------------ B-50 and the window
const r1 = v => Math.round(v * 10) / 10
const grid = w => Math.min(767, Math.max(0, (w / 9000 + 0.5) * 767))
const toAtlas = (x, z) => [r1(WIN[0] + (grid(x) + 0.5) * 800 / 768), r1(WIN[1] + (grid(z) + 0.5) * 800 / 768)]
const inWin = p => p[0] >= WIN[0] && p[0] < WIN[2] && p[1] >= WIN[1] && p[1] < WIN[3]
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter']
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
const abStr = ab => ord(ab % 90 + 1) + ' of ' + SEASONS[Math.floor((ab % 360) / 90)] + ', ' + (Math.floor(ab / 360) + 1) + ' A.B.'
function thin(pts, max) {                             // keep the ends; at most max vertices, evenly by index
  if (pts.length <= max) return pts
  const out = []
  for (let i = 0; i < max; i++) out.push(pts[Math.round(i * (pts.length - 1) / (max - 1))])
  return out
}

// ------------------------------------------------------------------ server and browser (S-s12-18: our own, on a free port)
const freePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)) }) })
const answers = port => new Promise(ok => {
  const q = http.get({host: '127.0.0.1', port, path: '/index.html'}, res => { res.resume(); ok(res.statusCode === 200) })
  q.on('error', () => ok(false)); q.setTimeout(3000, () => { q.destroy(); ok(false) })
})
async function startServer() {
  const port = await freePort()
  const ch = cp.spawn(process.execPath, ['server.js'], {cwd: REPO, env: {...process.env, PORT: String(port)}, stdio: 'ignore'})
  let dead = null; ch.on('exit', c => { dead = 'server.js exited with ' + c })
  for (let i = 0; i < 100; i++) { if (dead) throw new Infra(dead); if (await answers(port)) return {port, ch}; await sleep(150) }
  ch.kill(); throw new Infra('server.js did not answer on port ' + port)
}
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
async function newPage(browser, errors) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, deviceScaleFactor: 1, serviceWorkers: 'block'})
  const page = await ctx.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  const P = {page, ctx, pending: 0}
  page.on('request', () => P.pending++)
  page.on('requestfinished', () => P.pending--)
  page.on('requestfailed', () => P.pending--)
  return P
}
async function until(page, fn, what, tries = 3000, arg) {
  for (let i = 0; i < tries; i++) {
    let v = null
    try { v = await page.evaluate(fn, arg) } catch (e) { /* navigating */ }
    if (v) return v
    await sleep(100)
  }
  throw new Infra(what)
}
async function idle(P, ms = 1200) {
  let quiet = 0
  for (let t = 0; t < 900; t++) {
    quiet = P.pending <= 0 ? quiet + 100 : 0
    if (quiet >= ms) return
    await sleep(100)
  }
  throw new Infra('the atlas never went quiet')
}

// ------------------------------------------------------------------ page side: the sim
// runs before any page script: the forge takes no frames or timers, no frame is ever drawn, and the performance clock
// stands still, so the sim moves only when simDays asks
function simFreeze() {
  window.__fastForge = true
  window.requestAnimationFrame = () => 0
  window.cancelAnimationFrame = () => {}
  performance.now = () => 1000
}
function simRead(days) {
  const A = window.ANNALS, W = A.world
  A.speed(0)
  const at = W.clock.day
  if (days > at) A.simDays(days - at)
  const pt = o => o ? {x: o.x, z: o.z} : null
  const last = re => { let e = null; for (const c of W.chron) if (re.test(c.text)) e = c; return e }
  const pebros = last(/^General Pebros and the army of the city lie encamped/)
  return {
    realm: W.realmName, day: W.clock.day, ticked: W.dayTicked,
    pebros: pebros && {day: pebros.day, text: pebros.text, x: pebros.x, z: pebros.z},
    camps: W.banditCamps.map(c => ({x: c.x, z: c.z, day: c.day, strength: c.strength, ambushes: c.ambushes})),
    roads: W.roads.map(r => ({from: r.from && r.from.name, to: r.to && r.to.name, pts: r.pts.map(p => [p.x, p.z])})),
    dragon: W.dragon && {name: W.dragon.name, state: W.dragon.state, dead: !!W.dragon.dead, lair: pt(W.dragon.lair),
      target: W.dragon.target ? {name: W.dragon.target.name, x: W.dragon.target.x, z: W.dragon.target.z} : null,
      phaseStart: W.dragon.phaseStart, sleepUntil: W.dragon.sleepUntil},
    capital: {name: W.settlements[0].name, x: W.settlements[0].x, z: W.settlements[0].z},
    settlements: W.settlements.map(s => {
      const p = s.plagueFlag ? last(new RegExp('^Plague in ' + s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\. ')) : null
      return {name: s.name, kind: s.kind, x: s.x, z: s.z, plague: !!s.plagueFlag, plagueDay: p ? p.day : null,
        hunger: !!s.hungerFlag, hungerDay: s.hungerFlag && s.lastFamineChron != null ? s.lastFamineChron : null}
    })
  }
}

// ------------------------------------------------------------------ page side: the atlas
function atlasTowns(win) {
  const A = window.ATLAS, out = []
  for (const k of Object.keys(A.cityAnchors).sort()) {
    const a = A.cityAnchors[k]; if (!a || typeof a.atlasX !== 'number') continue
    if (!(a.atlasX >= win[0] && a.atlasX < win[2] && a.atlasY >= win[1] && a.atlasY < win[3])) continue
    const t = A.cityTraits[k], kind = (t && t.kind) || a.kind, reg = A.cityReg[k]
    if (kind !== 'town' && kind !== 'capital') continue
    if (reg && reg.prov === 'canon') continue           // a real chart: its places are canon, never rolled
    out.push({key: k, x: a.atlasX, y: a.atlasY})
  }
  return out
}
function atlasPlan(key) {
  const r = window.ATLAS.cityReg[key]
  return r && r.pois ? {prov: r.prov, pois: r.pois.map(p => p.name)} : null
}

// ------------------------------------------------------------------ the notices
function buildNotices(S, towns, days) {
  const cried = AB0 + days, N = []
  const abOf = d => AB0 + Math.max(0, Math.min(days, Math.floor(d)))
  const add = n => { if (n.geom && n.geom.type === 'Point' && !inWin(n.geom.coordinates)) return; N.push(n) }

  // canon: Tamar's daily dark hour (no place)
  add({id: 'dark-hour', kind: 'dark_hour', voice: 'herald', start_ab: cried, end_ab: null, geom: null,
    text: 'Each afternoon Tamar takes the sun for the dark hour. Carters halt where they stand and lamps are lit at the gates until the light comes back; no caravan is counted late for it.'})

  // the Pebros camp chronicle line
  if (S.pebros) {
    const p = toAtlas(S.pebros.x, S.pebros.z)
    add({id: 'army-afield-pebros', kind: 'army_afield', voice: 'levy_master', start_ab: abOf(S.pebros.day), end_ab: null,
      geom: {type: 'Point', coordinates: p}, place: 'Pebros’s Camp, by the ruins of Lepon',
      text: S.pebros.text + ' Carts for the camp go out on the levy-master’s tally.'})
  }

  // the levy musters: each town plan in the window that rolls The Muster Ground
  for (const t of towns) {
    if (!t.muster) continue
    const R = mulberry32(xmur3('levy_muster|' + t.key + '|' + cried)())
    const start = cried + 1 + Math.floor(R() * 20)
    add({id: ('levy-muster-' + slug(t.key)).slice(0, 40), kind: 'levy_muster', voice: 'levy_master', start_ab: start, end_ab: start + 2,
      geom: {type: 'Point', coordinates: [r1(t.x), r1(t.y)]}, place: 'The Muster Ground, ' + t.key,
      text: 'The levies of ' + t.key + ' muster on the sling-field from the ' + abStr(start) + ', three days of drill. Beasts and carts on the near roads may be pressed for the baggage.'})
  }

  // W.banditCamps: the ambush reach, and every W.roads stretch inside it
  S.camps.forEach((c, i) => {
    const ring = []
    for (let k = 0; k <= 24; k++) { const a = (k % 24) / 24 * Math.PI * 2; ring.push(toAtlas(c.x + Math.cos(a) * AMBUSH, c.z + Math.sin(a) * AMBUSH)) }
    const centre = toAtlas(c.x, c.z); if (!inWin(centre)) return
    add({id: 'bandit-hold-' + (i + 1), kind: 'bandit_hold', voice: 'innkeeper', start_ab: abOf(c.day), end_ab: null,
      geom: {type: 'Polygon', coordinates: [ring]}, place: 'the greenwood',
      text: 'Masterless men are camped in the deep woods here. Carters travel in company or not at all, and the wise do not stop to water their beasts.'})
    let s = 0
    S.roads.forEach(rd => {
      let run = []
      const flush = () => {
        if (run.length >= 2) {
          s++
          const way = rd.from && rd.to ? ('the road from ' + rd.from + ' to ' + rd.to).slice(0, 60) : ''
          add({id: 'bandit-road-' + (i + 1) + '-' + s, kind: 'bandit_road', voice: 'innkeeper', start_ab: abOf(c.day), end_ab: null,
            geom: {type: 'LineString', coordinates: thin(run, 200)}, place: 'the greenwood', way, detour: null,
            text: 'The ' + (way ? way.replace(/^the /, '') : 'road') + ' runs through bandit-held woods. No way round is known; go in company and keep moving.'})
        }
        run = []
      }
      for (const [x, z] of rd.pts) { if (Math.hypot(x - c.x, z - c.z) < AMBUSH) run.push(toAtlas(x, z)); else flush() }
      flush()
    })
  })

  // W.dragon: its flight from the lair (asleep, the way the old locals fear; it wakes to the capital)
  const D = S.dragon
  if (D && !D.dead && D.lair) {
    const tg = D.state !== 'sleeping' && D.target ? D.target : S.capital
    const a = toAtlas(D.lair.x, D.lair.z), b = toAtlas(tg.x, tg.z)
    if (inWin(a) && inWin(b)) {
      const line = []
      for (let k = 0; k <= 8; k++) line.push([r1(a[0] + (b[0] - a[0]) * k / 8), r1(a[1] + (b[1] - a[1]) * k / 8)])
      const asleep = D.state === 'sleeping'
      add({id: ('dragon-flight-' + slug(D.name)).slice(0, 40), kind: 'dragon_flight', voice: 'old_local',
        start_ab: asleep ? cried : abOf(D.phaseStart), end_ab: null, geom: {type: 'LineString', coordinates: line},
        place: 'the lair of ' + D.name,
        text: asleep
          ? D.name + ' sleeps on its hoard in the mountain. The shepherds say that when it wakes it flies straight for ' + tg.name + ', and they graze nothing under that line.'
          : D.name + ' is abroad, flying from the mountain for ' + tg.name + '. Keep off the high pastures and out from under its line.'})
    }
  }

  // the settlements' plague and hunger flags: gates watched or barred
  for (const s of S.settlements) {
    const p = toAtlas(s.x, s.z)
    if (s.plague) add({id: ('plague-gate-' + slug(s.name)).slice(0, 40), kind: 'plague_gate', voice: 'gate_watch',
      start_ab: s.plagueDay != null ? abOf(s.plagueDay) : cried, end_ab: null, geom: {type: 'Point', coordinates: p},
      place: s.name, way: ('the gates of ' + s.name).slice(0, 60), detour: null,
      text: 'Plague in ' + s.name + '. The pyres are lit and the gates are watched; none goes in but the dead-carts, and none comes out without the watch’s leave.'})
    if (s.hunger) add({id: ('hunger-gate-' + slug(s.name)).slice(0, 40), kind: 'hunger_gate', voice: 'gate_watch',
      start_ab: s.hungerDay != null ? abOf(s.hungerDay) : cried, end_ab: null, geom: {type: 'Point', coordinates: p},
      place: s.name, way: ('the gates of ' + s.name).slice(0, 60), detour: null,
      text: s.name + ' is hungry and its gates are barred to mouths that bring no grain. A carter with grain or fish is let in and paid well.'})
  }

  // one order: the kind table, then id
  N.sort((x, y) => KINDS.indexOf(x.kind) - KINDS.indexOf(y.kind) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
  return N.slice(0, MAX_NOTICES)
}
function check(f) {
  const ids = new Set(), coordOk = c => Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[0] >= 0 && c[0] <= 4390 && c[1] >= 0 && c[1] <= 2188
  const geomOk = g => g === null || (g.type === 'Point' && coordOk(g.coordinates)) ||
    (g.type === 'LineString' && g.coordinates.length >= 2 && g.coordinates.length <= 200 && g.coordinates.every(coordOk)) ||
    (g.type === 'Polygon' && g.coordinates.length === 1 && g.coordinates[0].length >= 4 && g.coordinates[0].length <= 200 && g.coordinates[0].every(coordOk) &&
      g.coordinates[0][0].join() === g.coordinates[0][g.coordinates[0].length - 1].join())
  for (const n of f.notices) {
    const bad = !/^[a-z0-9_-]{1,40}$/.test(n.id) || ids.has(n.id) || !KINDS.includes(n.kind) || !VOICES.includes(n.voice) ||
      !Number.isInteger(n.start_ab) || !(n.end_ab === null || (Number.isInteger(n.end_ab) && n.end_ab >= n.start_ab)) || !geomOk(n.geom) ||
      (n.place != null && n.place.length > 60) || (n.text != null && n.text.length > 280) || (n.way != null && n.way.length > 60) ||
      (n.detour != null && !geomOk(n.detour))
    if (bad) throw new Infra('notice ' + n.id + ' fails the load checks')
    ids.add(n.id)
  }
}
function serialise(f) {                               // one notice per line, keys in schema order
  const head = ['schema', 'date', 'made', 'seed', 'sim_days', 'cried_ab'].map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(f[k]))
  const order = ['id', 'kind', 'voice', 'start_ab', 'end_ab', 'geom', 'place', 'way', 'detour', 'text']
  const rows = f.notices.map(n => '    {' + order.filter(k => k in n).map(k => JSON.stringify(k) + ': ' + JSON.stringify(n[k])).join(', ') + '}')
  return '{\n' + head.join(',\n') + ',\n  "notices": [\n' + rows.join(',\n') + '\n  ]\n}\n'
}

// ------------------------------------------------------------------ main
async function main() {
  const o = parseArgs(process.argv.slice(2))
  const srv = await startServer(), pw = loadPlaywright(), browser = await launch(pw), errors = []
  try {
    const base = 'http://127.0.0.1:' + srv.port
    // the sim
    const sim = await newPage(browser, errors)
    await sim.page.addInitScript(`(${simFreeze.toString()})()`)
    await sim.page.goto(base + '/?v=1#s=' + encodeURIComponent(o.seed), {waitUntil: 'load'})
    await until(sim.page, () => window.ANNALS && window.ANNALS.ready, 'the sim never became ready')
    const S = await sim.page.evaluate(simRead, o.days)
    await sim.ctx.close()
    if (S.realm !== 'Epēshu') throw new Infra('seed epeshu did not load the Epēshu realm')
    if (Math.floor(S.day) !== o.days || S.ticked !== o.days) throw new Infra('the sim stands on day ' + S.day + ', not ' + o.days)
    if (!S.pebros) throw new Infra('the Pebros camp line is missing from the chronicle')
    log('sim day ' + o.days + ': ' + S.camps.length + ' camps, dragon ' + (S.dragon ? S.dragon.state : 'none') + ', ' +
      S.settlements.filter(s => s.plague).length + ' plague, ' + S.settlements.filter(s => s.hunger).length + ' hunger')
    // the atlas: the town plans that roll The Muster Ground
    const at = await newPage(browser, errors)
    await at.page.goto(base + '/maps-site/?v=1', {waitUntil: 'load'})
    await until(at.page, () => window.ATLAS && window.ATLAS.ready && window.ATLAS.cityAnchors && Object.keys(window.ATLAS.cityAnchors).length > 2, 'the atlas never became ready')
    await idle(at)
    const towns = await at.page.evaluate(atlasTowns, WIN)
    // never ATLAS.descend: its deep-link plan is drawn without the sampled mask and rolls differently; a plain view at
    // z 7 over the town draws only the melded plan, the one the atlas shows
    for (const t of towns) {
      await at.page.evaluate(([x, y]) => { const M = window.ATLAS.map; M.setView(M.unproject([x, y], 4), 7, {animate: false}) }, [t.x, t.y])
      await until(at.page, k => !!(window.ATLAS.cityReg[k] || {}).pois, 'no plan was drawn for ' + t.key, 600, t.key)
      await idle(at)
      const plan = await at.page.evaluate(atlasPlan, t.key)
      if (!plan || plan.prov !== 'invented') throw new Infra('no invented plan for ' + t.key)
      t.muster = plan.pois.includes('The Muster Ground')
    }
    await at.ctx.close()
    log('towns in the window: ' + towns.map(t => t.key + (t.muster ? ' (muster)' : '')).join(', '))
    const file = {schema: SCHEMA, date: DATE, made: 'snapshot', seed: o.seed, sim_days: o.days, cried_ab: AB0 + o.days,
      notices: buildNotices(S, towns, o.days)}
    check(file)
    const text = serialise(file)
    if (Buffer.byteLength(text) > MAX_BYTES) throw new Infra('the file passes 256 KB')
    if (errors.length) log('page errors (not fatal): ' + errors.slice(0, 5).join(' | '))
    fs.mkdirSync(path.dirname(o.out), {recursive: true})
    fs.writeFileSync(o.out, text)
    log('wrote ' + path.relative(process.cwd(), o.out) + ': ' + file.notices.length + ' notices, cried ' + abStr(file.cried_ab))
  } finally {
    await browser.close().catch(() => {})
    srv.ch.kill()
  }
}
main().catch(e => { log((e instanceof Infra ? 'infra: ' : '') + (e && e.stack || e)); process.exit(2) })
