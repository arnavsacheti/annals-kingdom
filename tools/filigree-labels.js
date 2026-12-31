#!/usr/bin/env node
// filigree-labels.js - the Filigree label bake (U16, 2026-12-31; sheet-spec §8.4-§8.5, S-s02-06..12, S-s02-15, S-s12-18;
// U21, 2026-12-31: the city names of §9.3, S-s03-11..15).
// Usage: node tools/filigree-labels.js      writes maps-site/data/filigree-labels.json (byte-identical between runs)
//
// One ranked, weighted greedy collision pass in CSS px, run twice over the same lettered instances: once for the fine
// pointer (gap 6 CSS px, the desktop reference) and once for the coarse pointer (gap 8). The page runs no pass: it shows
// each name from its z for its profile at the anchor of the last step at or below the settled zoom.
//
// The tool starts its own server.js on a free port and its own Chromium (Playwright, as tools/filigree-capture.js does),
// opens the atlas at the desktop reference 1366 x 768 with the table map on, waits for ATLAS.ready and the faces, and
// there: measures every text box in the live fonts, reads the shipped labels a Contents plate can show in the window,
// builds the print-ink mask (modern z5 tiles over the DEM window, one bit per atlas px, grey < 90; kept in memory, never
// written) and runs the pass. Instances are those the page letters (filBlocks): principal peaks, minted landform tops
// with their heights, the window's towns, reserve and steading names; the type table, anchors and zoom constants are read
// from maps-site/index.html, the gaps and bounds from docs/filigree/sheet-spec.json /spacing. No clock, no chance.
//
// Steps: z = k / 20 (integer k from 0, so no float drift) up to the deepest zoom any place in the window allows. Every
// pair of boxes placed at a step is separated along the same axis at both ends of [z_k, z_k+1). A step is recorded only
// when a name's anchor changes; z.<profile> is the zoom of its first placement. Marks on a name's own point (a knoll's
// dot under a steading's) are its own. A name that must stand (kept, or at its bound) and finds the eight anchors 2 CSS
// px off its mark shut stands them further out, ring by ring ('NE+12' is NE 12 CSS px further; the page reads the same),
// up to PLACE_RING on its own. Where the greedy order still breaks a step, the step is solved over the names that can
// meet the breaking one (a search for one anchor each, nearest ring first, the profile gap before gap 0) and the answer
// is held as each name's room; past that, the breaking name takes the first anchor clear of marks, shipped labels and
// other room on any ring of EXT, and the names standing there move. So no name is held past its bound, none stands on
// a mark, a shipped label or chart ground under 4.5:1, and no two names meet. Every breach that still occurs is written
// to `failures`, never hidden; only an empty `failures` meets S-s02-23.
//
// City names (U21, §9.3): each painted city's names in maps-site/data/filigree-city.json, rank 8 from z 8.5 (fine by 9.0,
// coarse by 9.0), in the same pass: quarter names (class built_grain) and B-61's extra landform labels (Bangeph Rock,
// class landform_name) at their chart point through cityBox, set off a 13 CSS px disc round the printed badge; the
// arterial's name (class arterial) beside its traced line, upright, once per screen length of road at the city's deepest
// zoom, its anchors ordered by the line's slope so the box lies alongside it. Chart point hex_top (Mount Mastery) names
// the top of the anchor's hex in place of its minted name. No street name is minted. The 24-name, 8-rank-8 cap of
// S-s03-14 is checked on the fine placement over every 1280 x 800 view of a painted city; a breach is a failure.
'use strict'
const fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net'), http = require('http'), crypto = require('crypto')

const REPO = path.resolve(__dirname, '..'), SITE = path.join(REPO, 'maps-site'), OUT = path.join(SITE, 'data/filigree-labels.json')
const DATE = '2026-12-31', TOOL = 'filigree-labels/1 U21 2026-12-31'
const NZ = 4, PER = 20                       // one atlas px = 2^(z-4) CSS px; z = k / PER
const log = (...a) => process.stderr.write('[filigree-labels] ' + a.join(' ') + '\n')
const sleep = ms => new Promise(r => setTimeout(r, ms))
const r2 = v => Math.round(v * 100) / 100
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
class Infra extends Error {}

// ------------------------------------------------------------------ what the page letters, read from its own source
const SRC = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8')
function lit(re, what) { const m = re.exec(SRC); if (!m) throw new Infra('maps-site/index.html lost ' + what); return m }
const obj = s => Function('"use strict";return (' + s + ')')()   // an object literal of our own page, never outside text
const ZB = lit(/var Z_TIER_B=([\d.]+), Z_TIER_C=([\d.]+);/, 'Z_TIER_B, Z_TIER_C')
const ZD = lit(/var Z_STREET=([\d.]+), Z_OPEN_MAX=([\d.]+), Z_TIER_D=([\d.]+);/, 'Z_TIER_D')
const ZV = lit(/var Z_FIL_VALLEY=([\d.]+), FIL_WIN=\[([\d,]+)\]/, 'Z_FIL_VALLEY, FIL_WIN')
const Z = {B: +ZB[1], C: +ZB[2], D: +ZD[3], OPEN: +ZD[2], STREET: +ZD[1], V: +ZV[1]}
const WIN = ZV[2].split(',').map(Number)
const TYPE = obj(lit(/FIL_TYPE=(\{[^}]*\})/, 'FIL_TYPE')[1])
const HEX = +lit(/FIL_HEX=(\d+)/, 'FIL_HEX')[1]
const FONT = lit(/var FIL_FONT="([^"]+)", FIL_PRINTED_Z=([\d.]+)/, 'FIL_FONT')
const FAMILY = FONT[1], PRINTED_Z = +FONT[2]
const RING0 = +lit(/FIL_RING=([\d.]+)/, 'FIL_RING')[1]
const FOOT_R = obj(lit(/var FOOT_R=(\{[^}]*\})/, 'FOOT_R')[1])
const SPEC = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/filigree/sheet-spec.json'), 'utf8'))
const SP = SPEC.spacing
const GAP = {fine: SP.default.fine, coarse: SP.default.coarse}, CLEAR = SP.mark_clearance_px
// rank thresholds (S-s02-01): 1 at 0, 2 Z_TIER_B, 3 Z_TIER_C, 4 +0.5, 5 the valley entry, 6 +0.5, 7 Z_TIER_D, 8 +1
const RANK_Z = [null, 0, Z.B, Z.C, Z.C + 0.5, Z.V, Z.V + 0.5, Z.D, Z.D + 1]
const BAND_END = {1: Z.C, 2: Z.C, 3: Z.V, 4: Z.V, 5: Z.OPEN, 6: Z.OPEN}   // country, region, valley (open country ends at Z_OPEN_MAX)
const K = z => Math.round(z * PER)
// marks (S-s02-05), CSS px round their point; the page draws them so (FIL_MARK, the homestead circleMarker, the shield)
const MARK = {tri: [-4.5, -6, 4.5, 3], dot: [-1.5, -1.5, 1.5, 1.5], home: [-2, -2, 2, 2]}
const EXT = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 128, 160, 192, 256]   // the further rings of a name that must stand, CSS px past the first
const PLACE_RING = 12   // the furthest ring a name tries on its own before the step is solved
const SOLVE_RINGS = [0, 2, 4, 8, 12, 16, 24, 32, 40, 48, 64], SOLVE_NODES = 3000, SOLVE_MAX = 24   // the step solver's rings, its search budget and its largest set
const CLASS_ORDER = {principal_peak: 0, town_name: 1, landform_name: 2, caravan_halt: 3, reserve_wash: 4, homestead: 5, old_survey: 6, arterial: 7, built_grain: 8}
// city names (§9.3): the printed badge's disc round a quarter's chart point, the arterial bar's half width (CSS px); the
// cap of S-s03-14 and its view
const BADGE_R = 13, BAR_R = 2, CAP = {names: SPEC.city_rule.label_cap, rank8: SPEC.city_rule.rank8_cap, w: SPEC.city_rule.label_cap_view.w, h: SPEC.city_rule.label_cap_view.h}
const TOP_ORDER = {principal: 0, ridge: 1, promoted: 2, knoll: 3}, TOWN_ORDER = {capital: 0, town: 1, village: 2, ruin: 3}
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const inWin = (x, y) => x >= WIN[0] && x < WIN[2] && y >= WIN[1] && y < WIN[3]
const readJson = p => JSON.parse(fs.readFileSync(path.join(SITE, p), 'utf8'))

// ------------------------------------------------------------------ server and browser (S-s12-18: our own, on a free port)
const freePort = () => new Promise((ok, no) => { const s = net.createServer(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)) }) })
const answers = port => new Promise(ok => {
  const q = http.get({host: '127.0.0.1', port, path: '/maps-site/index.html'}, res => { res.resume(); ok(res.statusCode === 200) })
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
// quiet: the atlas ready, no tile or own request pending, no zoom moving, the faces loaded, for 400 ms
async function settle(page, P, ms = 400) {
  let quiet = 0
  for (let t = 0; t < 400; t++) {
    let s = null
    try {
      s = await page.evaluate(() => {
        const A = window.ATLAS, M = A && A.map; let tiles = 0
        if (M) M.eachLayer(l => { if (typeof l.isLoading === 'function' && l.isLoading()) tiles++ })
        return {ready: !!(A && A.ready && A.filigree), tiles, anim: !!(M && (M._animatingZoom || M._flyToFrame)), fonts: document.fonts.status}
      })
    } catch (e) { /* navigating */ }
    quiet = s && s.ready && !s.tiles && !s.anim && s.fonts === 'loaded' && P.pending === 0 ? quiet + 100 : 0
    if (quiet >= ms) return
    await sleep(100)
  }
  throw new Infra('the atlas never settled')
}

// ------------------------------------------------------------------ page side: what only the live page can say
// the plate layers on, then every shipped label of a marker in or near the window: its box round the marker's point (CSS
// px, the same at every zoom) and whether it still shows on the city tier; the town labels the table map letters are
// hidden by it (S-s02-16) and so are not read
function pageLabels(names) {
  const A = window.ATLAS, M = A.map, out = []
  const op = el => { let o = 1; for (; el && el.nodeType === 1; el = el.parentElement) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity } return o }
  M.eachLayer(l => {
    if (!(l instanceof window.L.Marker) || !l.getElement()) return
    const el = l.getElement(), p = M.project(l.getLatLng(), 4)
    if (/^pFil/.test(l.options.pane || '')) return
    if (p.x < names.win[0] - 100 || p.x > names.win[2] + 100 || p.y < names.win[1] - 100 || p.y > names.win[3] + 100) return
    const c = M.latLngToContainerPoint(l.getLatLng()), mr = M.getContainer().getBoundingClientRect()
    for (const e of el.querySelectorAll('.lbl, .way-label')) {
      const t = e.textContent.replace(/\s+/g, ' ').trim(); if (!t || op(e) <= 0) continue
      const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue
      out.push({text: t, pane: l.options.pane || '', x: p.x, y: p.y, r: [r.left - mr.left - c.x, r.top - mr.top - c.y, r.right - mr.left - c.x, r.bottom - mr.top - c.y]})
    }
  })
  return out
}
function pageShown(list) {   // which of the labels still show (display, visibility, opacity of every ancestor)
  const M = window.ATLAS.map, seen = new Set()
  const op = el => { let o = 1; for (; el && el.nodeType === 1; el = el.parentElement) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity } return o }
  M.eachLayer(l => {
    if (!(l instanceof window.L.Marker) || !l.getElement()) return
    const p = M.project(l.getLatLng(), 4)
    for (const e of l.getElement().querySelectorAll('.lbl, .way-label')) {
      const t = e.textContent.replace(/\s+/g, ' ').trim()
      if (t && op(e) > 0) seen.add(t + '|' + p.x + '|' + p.y)
    }
  })
  return list.map(o => seen.has(o.text + '|' + o.x + '|' + o.y))
}
// the print-ink mask over the window (one bit per atlas px, the mean grey of its 2 x 2 modern z5 pixels under 90), the
// shore mask's clear land and water, and each painted city's chart ground on which day label_ink falls under 4.5:1
async function pageMasks(I) {
  const W = I.win, w = W[2] - W[0], h = W[3] - W[1], F = window.__fl = {}
  const img = u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('no ' + u)); im.src = u })
  const cv = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c.getContext('2d', {willReadFrequently: true}) }
  const sat = (val, cw, ch) => { const S = new Int32Array((cw + 1) * (ch + 1)); for (let y = 0; y < ch; y++) { let row = 0; for (let x = 0; x < cw; x++) { row += val(x, y); S[(y + 1) * (cw + 1) + x + 1] = S[y * (cw + 1) + x + 1] + row } } return S }
  // ink: z5 tiles of 256 px, 2 px per atlas px
  const tx0 = Math.floor(2 * W[0] / 256), ty0 = Math.floor(2 * W[1] / 256), tx1 = Math.floor((2 * W[2] - 1) / 256), ty1 = Math.floor((2 * W[3] - 1) / 256)
  const g = cv((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256)
  for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) g.drawImage(await img('tiles/5/' + tx + '/' + ty + '.jpg'), (tx - tx0) * 256, (ty - ty0) * 256)
  const ox = 2 * W[0] - tx0 * 256, oy = 2 * W[1] - ty0 * 256, D = g.getImageData(ox, oy, 2 * w, 2 * h).data, ink = new Uint8Array(w * h)
  const grey = i => 0.299 * D[i] + 0.587 * D[i + 1] + 0.114 * D[i + 2]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (2 * y * 2 * w + 2 * x) * 4, j = i + 2 * w * 4
    ink[y * w + x] = (grey(i) + grey(i + 4) + grey(j) + grey(j + 4)) / 4 < 90 ? 1 : 0
  }
  F.ink = ink; F.inkS = sat((x, y) => ink[y * w + x], w, h)
  // the shore mask: red the sea wash, green clear land (opaque PNG, read without colour conversion)
  const m = await createImageBitmap(await (await fetch('data/filigree-mask-1x.png')).blob(), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'})
  const mg = cv(m.width, m.height); mg.drawImage(m, 0, 0)
  const MD = mg.getImageData(0, 0, m.width, m.height).data, kx = m.width / w, ky = m.height / h
  const at = (x, y) => (Math.min(m.height - 1, Math.floor((y + 0.5) * ky)) * m.width + Math.min(m.width - 1, Math.floor((x + 0.5) * kx))) * 4
  F.landS = sat((x, y) => MD[at(x, y) + 1] > 0 ? 1 : 0, w, h); F.seaS = sat((x, y) => MD[at(x, y)] > 0 || MD[at(x, y) + 2] > 0 ? 1 : 0, w, h)
  // chart ground (S-s02-06): a chart pixel lighter than label_ink with a contrast under 4.5:1, inside the chart's clip
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
  const Y = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b)
  const ink0 = I.labelInk, Yi = Y(parseInt(ink0.slice(1, 3), 16), parseInt(ink0.slice(3, 5), 16), parseInt(ink0.slice(5, 7), 16))
  F.charts = []
  for (const c of I.charts) {
    const im = await img(c.url), n = 512, cw = Math.round(n * Math.min(1, im.naturalWidth / im.naturalHeight)), ch = Math.round(n * Math.min(1, im.naturalHeight / im.naturalWidth))
    const cg = cv(cw, ch); cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high'; cg.drawImage(im, 0, 0, cw, ch)
    const CD = cg.getImageData(0, 0, cw, ch).data
    const kg = cv(cw, ch); kg.fillStyle = '#fff'
    const pts = /polygon\(([^)]*)\)/.exec(c.clip || '')
    if (pts) { kg.beginPath(); pts[1].split(',').forEach((q, i) => { const v = q.trim().split(/\s+/).map(parseFloat); const X = v[0] / 100 * cw, YY = v[1] / 100 * ch; i ? kg.lineTo(X, YY) : kg.moveTo(X, YY) }); kg.closePath(); kg.fill() } else kg.fillRect(0, 0, cw, ch)
    const KD = kg.getImageData(0, 0, cw, ch).data
    F.charts.push({box: c.box, cw, ch, S: sat((x, y) => { const i = (y * cw + x) * 4; if (KD[i] < 128) return 0; const L = Y(CD[i], CD[i + 1], CD[i + 2]); return L > Yi && (L + 0.05) / (Yi + 0.05) < 4.5 ? 1 : 0 }, cw, ch)})
  }
  return Array.from(ink).join('')
}
// every box in the live faces, as the page measures it (filMeasure): the canvas advance + letter spacing per character
async function pageMeasure(I) {
  const fonts = {}, out = {}
  for (const [cls, t] of I.texts) (fonts[cls] = fonts[cls] || new Set()).add(t)
  const c = document.createElement('canvas').getContext('2d')
  for (const cls of Object.keys(fonts).sort()) {
    const T = I.type[cls], f = (T[1] ? 'italic ' : '') + T[2] + ' ' + T[0] + 'px ' + I.family
    await document.fonts.load(f, [...fonts[cls]].join(' '))
    if (!document.fonts.check(f, [...fonts[cls]].join(' '))) throw new Error('face not loaded: ' + f)
    c.font = f
    for (const t of [...fonts[cls]].sort()) out[cls + '|' + t] = c.measureText(t).width + T[3] * T[0] * Array.from(t).length
  }
  return out
}

// ------------------------------------------------------------------ the pass (S-s02-06, S-s02-07, S-s02-12), run in the page
function pagePass(I) {
  const F = window.__fl, W = I.win, w = W[2] - W[0], h = W[3] - W[1], PER = I.per, NZ = I.nz, SQ = Math.SQRT1_2
  const sum = (S, cw, ch, x0, y0, x1, y1) => {   // integer cells [x0,x1) x [y0,y1), clipped
    x0 = Math.max(0, Math.min(cw, x0)); x1 = Math.max(0, Math.min(cw, x1)); y0 = Math.max(0, Math.min(ch, y0)); y1 = Math.max(0, Math.min(ch, y1))
    if (x1 <= x0 || y1 <= y0) return 0
    const R = cw + 1; return S[y1 * R + x1] - S[y0 * R + x1] - S[y1 * R + x0] + S[y0 * R + x0]
  }
  // the lines a name pays to cross: the rust road, each river reach; indexed by 16 atlas px cells
  const LG = new Map(), LC = 16
  I.lines.forEach((p, li) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]
    for (let cx = Math.floor(Math.min(a[0], b[0]) / LC); cx <= Math.floor(Math.max(a[0], b[0]) / LC); cx++)
      for (let cy = Math.floor(Math.min(a[1], b[1]) / LC); cy <= Math.floor(Math.max(a[1], b[1]) / LC); cy++) {
        const key = cx * 4096 + cy; if (!LG.has(key)) LG.set(key, []); LG.get(key).push([li, a, b]) } } })
  function segBox(a, b, r) {   // Liang-Barsky: does segment a-b meet box r
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - r[0], r[2] - a[0], a[1] - r[1], r[3] - a[1]]
    for (let i = 0; i < 4; i++) { if (P[i] === 0) { if (Q[i] < 0) return false; continue } const t = Q[i] / P[i]; if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t } else { if (t < t0) return false; if (t < t1) t1 = t } }
    return t1 >= t0
  }
  function cost(A, s) {   // A in CSS px at scale s: printed ink share of its atlas pixels + 0.05 per line it crosses
    const r = [A[0] / s, A[1] / s, A[2] / s, A[3] / s]
    const x0 = Math.ceil(r[0] - W[0] - 0.5), x1 = Math.ceil(r[2] - W[0] - 0.5), y0 = Math.ceil(r[1] - W[1] - 0.5), y1 = Math.ceil(r[3] - W[1] - 0.5)
    let share
    if (x1 > x0 && y1 > y0) share = sum(F.inkS, w, h, x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0))
    else { const cx = Math.floor((r[0] + r[2]) / 2 - W[0]), cy = Math.floor((r[1] + r[3]) / 2 - W[1]); share = cx >= 0 && cy >= 0 && cx < w && cy < h ? F.ink[cy * w + cx] : 0 }
    const hit = new Set()
    for (let cx = Math.floor(r[0] / LC); cx <= Math.floor(r[2] / LC); cx++) for (let cy = Math.floor(r[1] / LC); cy <= Math.floor(r[3] / LC); cy++)
      for (const sg of LG.get(cx * 4096 + cy) || []) if (!hit.has(sg[0]) && segBox(sg[1], sg[2], r)) hit.add(sg[0])
    const X0 = Math.floor(r[0] - W[0]), X1 = Math.ceil(r[2] - W[0]), Y0 = Math.floor(r[1] - W[1]), Y1 = Math.ceil(r[3] - W[1])
    const coast = sum(F.landS, w, h, X0, Y0, X1, Y1) > 0 && sum(F.seaS, w, h, X0, Y0, X1, Y1) > 0 ? 1 : 0
    return share + 0.05 * (hit.size + coast)
  }
  function dim(A, s, c) {   // on the city sheet: the share of the box's chart ground under 4.5:1 with day label_ink
    const C = F.charts[c], b = C.box, kx = C.cw / (b[2] - b[0]), ky = C.ch / (b[3] - b[1])
    const x0 = Math.floor((A[0] / s - b[0]) * kx), x1 = Math.ceil((A[2] / s - b[0]) * kx), y0 = Math.floor((A[1] / s - b[1]) * ky), y1 = Math.ceil((A[3] / s - b[1]) * ky)
    const n = (x1 - x0) * (y1 - y0); if (!(n > 0)) return 0
    return sum(C.S, C.cw, C.ch, x0, y0, x1, y1) / n
  }
  // the box's top-left from the point (filAnchorOff): nearest corner or edge 2 CSS px off the mark; 'NE+4' is the same
  // anchor stood 4 CSS px further out (a reserve's 'CN+4' 4 px further from its centroid)
  function off(b, a0, s) {
    const i = a0.indexOf('+'), a = i < 0 ? a0 : a0.slice(0, i), e = i < 0 ? 0 : +a0.slice(i + 1)
    const d = (b.ring ? b.ring * s : b.mr) + 2 + e, q = d * SQ, bw = b.w, bh = b.h
    switch (a) {
      case 'NE': return [q, -q - bh]; case 'E': return [d, -bh / 2]; case 'SE': return [q, q]; case 'NW': return [-q - bw, -q - bh]
      case 'W': return [-d - bw, -bh / 2]; case 'SW': return [-q - bw, q]; case 'N': return [-bw / 2, -d - bh]; case 'S': return [-bw / 2, d]
      case 'CN': return [-bw / 2, -bh - e]; case 'CS': return [-bw / 2, e]; case 'CE': return [e, -bh / 2]; case 'CW': return [-bw - e, -bh / 2]
    }
    return [-bw / 2, -bh / 2]
  }
  const box = (b, a, s) => { const o = off(b, a, s), x = b.lx * s + o[0], y = b.ly * s + o[1]; return [x, y, x + b.w, y + b.h] }
  const obox = (o, s) => o.shield ? [o.x * s - (I.ring0 * s + 8) - 6 - I.clear, o.y * s - 7 - I.clear, o.x * s - (I.ring0 * s + 8) + 6 + I.clear, o.y * s + 7 + I.clear]
    : [o.x * s + o.r[0], o.y * s + o.r[1], o.x * s + o.r[2], o.y * s + o.r[3]]
  // clear at both ends of the step, along the same axis (each gap is linear in the scale, so then for the whole step)
  const apart = (A0, A1, B0, B1, g) => (A0[2] + g <= B0[0] && A1[2] + g <= B1[0]) || (B0[2] + g <= A0[0] && B1[2] + g <= A1[0]) ||
    (A0[3] + g <= B0[1] && A1[3] + g <= B1[1]) || (B0[3] + g <= A0[1] && B1[3] + g <= A1[1])
  // One run of the pass for profile P. bar: id -> the first step a name may arrive at (set by an earlier run in which
  // that name, once placed, later had no anchor at gap 0; S-s02-12 forbids an overlap and a drop, so its arrival moves
  // past that step and the run starts again). Returns {bar: [[id, k]...]} to restart, or the placement.
  function run(P, bar) {
    const L = I.blocks.map(b => ({b, placed: false, pro: false, prev: null, k: null, steps: [], why: null, wk: null, pk0: null, pk: null, pw: null})), marks = []
    const KEEP = ['placed', 'prev', 'k', 'why', 'wk', 'pk0', 'pk', 'pw']
    let grid, stamp = 0, s0, s1, k, pin, room
    const G = 64, keyOf = (x, y) => x * 1048576 + y
    // buckets hold the union of a box at s0 and its s1 end scaled back to s0 (the point drifts, the offset hardly does),
    // inflated by the widest gap: two such unions apart along an axis are apart along it at both ends
    const span = (A0, A1) => { const f = s0 / s1; return [Math.min(A0[0], A1[0] * f) - 8, Math.min(A0[1], A1[1] * f) - 8, Math.max(A0[2], A1[2] * f) + 8, Math.max(A0[3], A1[3] * f) + 8] }
    function add(e) {
      const u = span(e.b0, e.b1)
      for (let x = Math.floor(u[0] / G); x <= Math.floor(u[2] / G); x++) for (let y = Math.floor(u[1] / G); y <= Math.floor(u[3] / G); y++) {
        const q = keyOf(x, y); let c = grid.get(q); if (!c) grid.set(q, c = []); c.push(e) }
    }
    function meets(A0, A1, g, test) {   // any grid entry the box (at both ends) is not clear of
      const u = span(A0, A1)
      stamp++
      for (let x = Math.floor(u[0] / G); x <= Math.floor(u[2] / G); x++) for (let y = Math.floor(u[1] / G); y <= Math.floor(u[3] / G); y++) {
        const c = grid.get(keyOf(x, y)); if (!c) continue
        for (const e of c) { if (e.st === stamp) continue; e.st = stamp; if (test(e) && !apart(A0, A1, e.b0, e.b1, e.name ? g : 0)) return true }
      }
      return false
    }
    // 1: meets a name (inflated by g), a mark or a shipped label; 2: free of those, but on low-contrast chart ground
    // only: against marks, shipped labels and the room held for other names, not against placed names
    const blocked = (l, a, g, only) => {
      const A0 = box(l.b, a, s0), A1 = box(l.b, a, s1)
      if (meets(A0, A1, g, e => e.own ? e.own !== l : only ? !e.name && e.at !== l.b.at : e.name || e.at !== l.b.at)) return 1   // a mark on the name's own point is its own
      return l.b.city != null && k >= I.kD && dim(A0, s0, l.b.city) > 0.5 ? 2 : 0
    }
    const MK = I.mark
    const markUnder = l => {   // a mark that arrives with its name may not sit under a placed name (nor within its clearance)
      if (!l.b.markWith) return false
      const r = MK[l.b.mark].map((v, i) => v + (i < 2 ? -I.clear : I.clear)), M0 = [l.b.x * s0 + r[0], l.b.y * s0 + r[1], l.b.x * s0 + r[2], l.b.y * s0 + r[3]], M1 = [l.b.x * s1 + r[0], l.b.y * s1 + r[1], l.b.x * s1 + r[2], l.b.y * s1 + r[3]]
      return meets(M0, M1, 0, e => e.name && e.own !== l)
    }
    const note = (l, why) => { if (!l.why) { l.why = why; l.wk = k } }
    const pick = (l, tries, g) => {   // the first anchor with cost <= 0.02, else the free one of lowest cost (earlier on a tie)
      let best = null, bc = Infinity
      for (const a of tries) {
        if (blocked(l, a, g)) continue
        const c = cost(box(l.b, a, s0), s0)
        if (c <= 0.02) return a
        if (c < bc) { best = a; bc = c }
      }
      return best
    }
    function place(l, fresh) {   // put l at this step; else why not ('held' while it may still wait)
      const R = room.get(l), first = R || l.prev, tries = first ? [first].concat(l.b.anch.filter(a => a !== first)) : l.b.anch
      const must = l.placed || k >= l.b.bound[P.name], free = l.placed || !markUnder(l)
      let best = free ? pick(l, tries, P.gap) : null
      if (best == null && must && free) {
        best = tries.find(a => !blocked(l, a, 0)) || null
        // a name that must stand (kept, or at its bound) and finds all eight anchors shut by marks, shipped labels or
        // names stands its anchors further out, ring by ring, at the profile gap and then at gap 0, so it is never
        // held past its bound, never over a mark and never over a name (§8.3's 2 CSS px is the first ring)
        for (let i = 0; best == null && i < I.ext.length && I.ext[i] <= I.placeRing; i++) { const t = l.b.anch.filter(a => a !== 'C').map(a => a + '+' + I.ext[i]); best = pick(l, t, P.gap) || t.find(a => !blocked(l, a, 0)) || null }
      }
      if (must && !free) return 'under'
      if (best == null && must) {
        // a kept name that breaks with no other name before it meets only marks, shipped labels or chart ground: it
        // keeps its anchor there (an error noted; never over another name, never dropped)
        if (best == null && pin.has(l)) { best = l.prev; if (l.pk0 == null) { l.pk0 = k; l.pw = blocked(l, l.prev, 0) === 2 ? 'kept over chart ground under 4.5:1' : 'kept over a mark or shipped label' } l.pk = k }
        if (best == null) return l.placed ? 'kept' : 'bound'
      }
      if (best == null) return 'held'
      if (!l.placed) {
        l.placed = true; l.k = k; fresh.push(l)
        if (l.b.markWith) { const m = {x: l.b.x, y: l.b.y, r: MK[l.b.mark].map((v, i) => v + (i < 2 ? -I.clear : I.clear)), at: l.b.at}; marks.push(m); add({b0: obox(m, s0), b1: obox(m, s1), at: m.at, name: false}) }
      }
      if (l.prev !== best) l.steps.push([k, best])
      l.prev = best
      add({b0: box(l.b, best, s0), b1: box(l.b, best, s1), name: true, l})
      return null
    }
    // A step the greedy order breaks is solved over the names that can meet the breaking one (placed or due, linked by
    // the reach of their anchors): a depth-first search, fewest choices first, for one anchor each, nearest ring first
    // and the profile gap before gap 0; marks, shipped labels, chart ground and the room of other names stay fixed, and
    // the dot of a ridge due now counts as present. The answer becomes each name's room. null when no answer is found.
    function solve(bad, seq) {
      const pool = seq.filter(l => l.placed || k >= l.b.bound[P.name]); if (!pool.includes(bad)) pool.push(bad)
      const RM = I.solveRings[I.solveRings.length - 1]
      const reach = l => { const p = (l.b.ring ? l.b.ring * s1 : l.b.mr) + 2 + RM + Math.max(l.b.w, l.b.h) + 8, x = l.b.lx * s1, y = l.b.ly * s1; return [x - p, y - p, x + p, y + p] }
      const meet = (r, q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3], rb = reach(bad)
      const dist = l => Math.hypot(l.b.lx - bad.b.lx, l.b.ly - bad.b.ly)
      const near = pool.filter(l => l !== bad && meet(rb, reach(l))).map((l, i) => [l, dist(l), i]).sort((p, q) => p[1] - q[1] || p[2] - q[2]).slice(0, I.solveMax - 1).map(p => p[0])
      const comp = new Set([bad].concat(near)), V = pool.filter(l => comp.has(l))
      const dots = V.filter(l => l.b.markWith && !l.placed).map(l => { const r = MK[l.b.mark].map((v, i) => v + (i < 2 ? -I.clear : I.clear)); return {l, b0: [l.b.x * s0 + r[0], l.b.y * s0 + r[1], l.b.x * s0 + r[2], l.b.y * s0 + r[3]], b1: [l.b.x * s1 + r[0], l.b.y * s1 + r[1], l.b.x * s1 + r[2], l.b.y * s1 + r[3]]} })
      for (const RR of I.solveRings) for (const G of [P.gap, 0]) {
        const D = new Map()
        for (const l of V) {
          const first = room.get(l) || l.prev, all = l.b.anch.concat(...I.solveRings.filter(e => e > 0 && e <= RR).map(e => l.b.anch.filter(a => a !== 'C').map(a => a + '+' + e)))
          const opts = []
          for (const a of first && all.includes(first) ? [first].concat(all.filter(a => a !== first)) : all) {
            const A0 = box(l.b, a, s0), A1 = box(l.b, a, s1)
            if (meets(A0, A1, G, e => e.own ? !comp.has(e.own) : e.name ? !comp.has(e.l) : e.at !== l.b.at)) continue
            if (dots.some(d => d.l !== l && !apart(A0, A1, d.b0, d.b1, 0))) continue
            if (l.b.city != null && k >= I.kD && dim(A0, s0, l.b.city) > 0.5) continue
            opts.push({a, b0: A0, b1: A1})
          }
          if (!opts.length) break
          D.set(l, opts)
        }
        if (D.size < V.length) continue
        const asg = new Map(); let nodes = 0
        const bt = () => {
          if (++nodes > I.solveNodes) return false
          let x = null, c = null
          for (const l of V) {
            if (asg.has(l)) continue
            const o = D.get(l).filter(q => { for (const y of asg.values()) if (!apart(q.b0, q.b1, y.b0, y.b1, G)) return false; return true })
            if (!o.length) return false
            if (!c || o.length < c.length) { x = l; c = o }
          }
          if (!x) return true
          for (const q of c) { asg.set(x, q); if (bt()) return true; asg.delete(x) }
          return false
        }
        if (bt()) return V.map(l => [l, asg.get(l).a])
      }
      return null
    }
    // A step that breaks (a kept name no anchor holds, a name at its bound with none free at gap 0, or one whose own
    // mark a kept name covers) runs again: the covered mark's point is held clear, then the step is solved (solve), then
    // the breaking name gets room on the outer rings, then it moves to the head of its part of the order (kept names,
    // then new ones), up to REPAIR times. A name at its bound that still breaks at the head waits for the next step
    // (late: an error noted); a kept name that breaks at the head keeps its anchor (pin, an error noted); one that still
    // breaks after REPAIR runs is barred and the run restarts.
    let order = [], head = []
    const REPAIR = 200, from = l => Math.max(l.b.th, bar[l.b.id] || 0, (l.b.hold && l.b.hold[P.name]) || 0)
    for (k = 0; k <= I.kTop; k++) {
      s0 = Math.pow(2, k / PER - NZ); s1 = Math.pow(2, (k + 1) / PER - NZ)
      const skip = new Set(), rsv = new Set(), roomed = new Set(), solved = new Set(); pin = new Set(); room = new Map()
      for (let t = 0; ; t++) {
        const snap = L.map(l => KEEP.map(f => l[f]).concat(l.steps.length)), o0 = order.slice(), h0 = head.slice(), m0 = marks.length
        const back = () => { L.forEach((l, i) => { KEEP.forEach((f, j) => { l[f] = snap[i][j] }); l.steps.length = snap[i][KEEP.length] }); order = o0; head = h0; marks.length = m0 }
        grid = new Map()
        for (const o of I.obstacles) if (o.k0 <= k && k < o.k1) add({b0: obox(o, s0), b1: obox(o, s1), at: o.at, name: false})
        for (const m of marks) add({b0: obox(m, s0), b1: obox(m, s1), at: m.at, name: false})
        // the point of a name due now whose mark a kept name would cover: the kept name gives it room (§8.4's mark rule)
        for (const [l, a] of room) add({b0: box(l.b, a, s0), b1: box(l.b, a, s1), name: true, own: l})
        for (const l of rsv) { const m = {x: l.b.x, y: l.b.y, r: MK[l.b.mark].map((v, i) => v + (i < 2 ? -I.clear : I.clear))}; add({b0: obox(m, s0), b1: obox(m, s1), at: l.b.at, name: false}) }
        const seq = order.concat(head.filter(l => from(l) <= k && !skip.has(l)), L.filter(l => !l.placed && !l.pro && from(l) <= k && !skip.has(l))), lead = [], late = []
        let bad = null
        for (const l of seq) {
          const was = l.placed, why = place(l, l.pro ? lead : late)
          if (why === 'kept' || why === 'bound' || why === 'under') { bad = l; if (why === 'under') bad.under = true; break }
          if (!was && l.placed && l.pro) head = head.filter(x => x !== l)
        }
        if (!bad) { order = order.concat(lead, late); break }
        if (bad.under && !rsv.has(bad)) { bad.under = false; back(); rsv.add(bad); continue }
        bad.under = false
        const atHead = seq[0] === bad || (!bad.placed && seq[order.length] === bad)
        // a name due now that no anchor holds gets room: the first anchor clear of marks, shipped labels and other room
        // is held for it, and the names already standing there move along their own anchors; a kept name that the
        // room alone shuts out takes that room back
        if (!solved.has(bad)) {
          solved.add(bad)
          const sol = solve(bad, seq)
          if (sol) { back(); for (const [l, a] of sol) { room.set(l, a); roomed.add(l); if (l.b.markWith && !l.placed) rsv.add(l) } continue }
        }
        if (!roomed.has(bad)) {
          const base = bad.prev ? [bad.prev].concat(bad.b.anch.filter(a => a !== bad.prev)) : bad.b.anch
          const all = base.concat(...I.ext.map(e => bad.b.anch.filter(a => a !== 'C').map(a => a + '+' + e)).map(t => t.filter(a => a !== bad.prev)))
          const a = all.find(a => !blocked(bad, a, P.gap, true)) || all.find(a => !blocked(bad, a, 0, true))
          roomed.add(bad)
          if (a) { back(); room.set(bad, a); if (bad.b.markWith && !bad.placed) rsv.add(bad); continue }
        }
        if (bad.placed && atHead && room.size) {
          const A0 = box(bad.b, bad.prev, s0), A1 = box(bad.b, bad.prev, s1), drop = [...room].filter(([l, a]) => !apart(A0, A1, box(l.b, a, s0), box(l.b, a, s1), 0)).map(r => r[0])
          if (drop.length) { back(); drop.forEach(l => room.delete(l)); continue }
        }
        back()
        if (bad.placed && atHead) pin.add(bad)
        else if (t >= REPAIR && bad.placed) return {bar: [bad.b.id, k + 1]}
        else if (atHead || t >= REPAIR) { skip.add(bad); note(bad, 'no free anchor at its bound') }
        else if (bad.placed) order = [bad].concat(order.filter(x => x !== bad))
        else { bad.pro = true; head = [bad].concat(head.filter(x => x !== bad)) }
      }
    }
    return {L}
  }
  const res = {}
  for (const P of I.profiles) {
    const bar = {}
    let r, runs = 0
    for (;;) {
      r = run(P, bar); runs++
      if (!r.bar) break
      if (runs > 500) throw new Error('the pass did not settle for ' + P.name)
      bar[r.bar[0]] = r.bar[1]
    }
    const fails = []
    r.L.forEach(l => {
      const f = {id: l.b.id, class: l.b.cls, profile: P.name, bound: l.b.bound[P.name] / PER, z: l.k == null ? null : l.k / PER}
      if (l.k == null) fails.push(Object.assign(f, {why: 'never placed'}))
      else if (l.k > l.b.bound[P.name]) fails.push(Object.assign(f, {why: bar[l.b.id] ? 'held past its bound: once placed it found no anchor at gap 0' : 'held past its bound: no free anchor at gap 0'}))
      const pinned = l.pk != null ? {why: l.pw, from: l.pk0 / PER, to: (l.pk + 1) / PER} : null
      if (l.k != null && l.k <= l.b.bound[P.name] && pinned) fails.push(Object.assign(f, pinned))
      else if (l.k != null && pinned) fails.push(Object.assign({}, f, pinned))
    })
    res[P.name] = {z: r.L.map(l => l.k), steps: r.L.map(l => l.steps), fails, runs, barred: Object.keys(bar).length}
  }
  return res
}

// ------------------------------------------------------------------ the print rings (S-s02-15, §8.7): Node side
// A town is print-lettered when the ink mask holds a printed ring within its footprint radius of its anchor: a circle of
// radius r (2.5..6.5) at least 85 percent on ink, one 2 px outside it at most 35 percent and one 2 px inside at most half.
// The ring nearest the anchor wins; its centre is the town name's mark and r + 0.5 its radius.
function ringOf(ink, ax, ay, R) {
  const w = WIN[2] - WIN[0], h = WIN[3] - WIN[1], N = 32
  const on = (x, y) => { const i = Math.floor(x - WIN[0]), j = Math.floor(y - WIN[1]); return i >= 0 && j >= 0 && i < w && j < h ? ink[j * w + i] : 0 }
  const circ = (cx, cy, r) => { let n = 0; for (let i = 0; i < N; i++) { const t = 2 * Math.PI * i / N; n += on(cx + r * Math.cos(t), cy + r * Math.sin(t)) } return n / N }
  let best = null
  for (let dy = -R; dy <= R; dy += 0.5) for (let dx = -R; dx <= R; dx += 0.5) {
    const d = Math.hypot(dx, dy); if (d > R || (best && d > best.d)) continue
    const cx = Math.round((ax + dx) * 2) / 2, cy = Math.round((ay + dy) * 2) / 2
    let rr = null
    for (let r = 2.5; r <= 6.5; r += 0.5) if (circ(cx, cy, r) >= 0.85 && circ(cx, cy, r + 2) <= 0.35 && circ(cx, cy, Math.max(0.5, r - 2)) <= 0.5) rr = r
    if (rr != null && (!best || d < best.d || (d === best.d && (cy < best.y || (cy === best.y && cx < best.x))))) best = {x: cx, y: cy, r: rr + 0.5, d}
  }
  return best
}

// ------------------------------------------------------------------ main
async function main(opt = {}) {   // opt.inspect(page, passInput): a study hook; the bake itself takes no options
  const H = readJson('data/filigree-heights.json'), N = readJson('data/filigree-names.json')
  const REG = readJson('data/city-registration.json'), DET = readJson('data/detail-charts.json')
  const ROAD = readJson('data/filigree-road.json'), RIV = readJson('data/rivers.json')
  const CITY = readJson('data/filigree-city.json'), POIS = readJson('data/chart-pois.json'), HT = SPEC.city_rule.type.landform_points.hex_top
  const srv = await startServer(), pw = loadPlaywright(), browser = await launch(pw)
  let res
  try {
    const ctx = await browser.newContext({viewport: {width: SP.desktop_control.w, height: SP.desktop_control.h}, deviceScaleFactor: SP.desktop_control.dpr, serviceWorkers: 'block'})
    const page = await ctx.newPage(), origin = 'http://127.0.0.1:' + srv.port, P = {pending: 0}, errs = []
    page.on('pageerror', e => errs.push(String(e.message)))
    page.on('request', r => { if (r.url().startsWith(origin + '/')) P.pending++ })
    const done = r => { if (r.url().startsWith(origin + '/')) P.pending = Math.max(0, P.pending - 1) }
    page.on('requestfinished', done); page.on('requestfailed', done)
    await page.route(() => true, r => (r.request().url().startsWith(origin + '/') || !/^https?:/.test(r.request().url())) ? r.continue() : r.abort())
    await page.addInitScript(() => { try { localStorage.setItem('atlas-seen-contents', '1'); localStorage.setItem('atlasTheme', 'day') } catch (e) { /* off */ } })
    const cx = (WIN[0] + WIN[2]) / 2, cy = (WIN[1] + WIN[3]) / 2
    await page.goto(origin + '/maps-site/#view=' + cx + ',' + cy + ',5&filigree=1', {waitUntil: 'load', timeout: 60000})
    await page.waitForFunction(() => window.ATLAS && window.ATLAS.ready && window.ATLAS.filigree, null, {timeout: 60000})
    await page.evaluate(() => document.fonts.ready.then(() => true))
    await settle(page, P)

    // the towns as the page places them (placedAnchor: the anchor shifted by its registration record), each place's deepest
    // zoom (capAt) and the painted cities (a CITY CHART with a canon registration in the window)
    const city = await page.evaluate(() => {
      const A = window.ATLAS, out = {}
      for (const k of Object.keys(A.cityAnchors)) { const a = A.cityAnchors[k], r = A.cityRecord(k), g = A.cityReg[k]
        out[k] = {x: a.atlasX, y: a.atlasY, kind: a.kind, zmax: r ? r.z_native : null, box: r ? r.box : null, reg: g ? {prov: g.prov, url: g.url, w: g.w, h: g.h} : null} }
      return out
    })
    const recs = {}
    for (const [rk, v] of Object.entries(REG.charts || {})) { const k = city[rk] ? rk : Object.keys(city).find(c => fold(c) === fold(rk)); if (k) recs[k] = v }
    const towns = [], painted = []
    for (const k of Object.keys(city).sort()) {
      const a = city[k], r = recs[k], x = r ? a.x + r.dx : a.x, y = r ? a.y + r.dy : a.y
      if (!inWin(x, y)) continue
      towns.push({key: k, x, y, kind: a.kind, zmax: a.zmax})
      const dk = DET[k] ? k : Object.keys(DET).find(d => fold(d) === fold(k))
      if (dk && DET[dk].label === 'CITY CHART' && a.reg && a.reg.prov === 'canon' && a.box) painted.push({key: k, box: a.box, url: a.reg.url, clip: r && r.clip})
    }
    const zTop = Math.max(Z.OPEN, ...towns.map(t => t.zmax || 0)), kTop = Math.ceil(zTop * PER - 1e-9)
    const inPainted = (x, y) => painted.findIndex(c => x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3])

    // the print-ink mask, the shore mask and the chart ground, kept in the page for the pass
    log('masks')
    const inkStr = await page.evaluate(pageMasks, {win: WIN, labelInk: SPEC.palette.label_ink.day, charts: painted.map(c => ({box: c.box, url: c.url, clip: c.clip}))})
    const ink = Uint8Array.from(inkStr, ch => ch === '1' ? 1 : 0)

    // the lettered instances (filBlocks)
    const blocks = [], nm = {}
    // the anchor hex of each painted city whose chart names it (S-s03-12: hex_top, Mount Mastery): hex -> [city, name]
    const hexTop = {}
    for (const c of painted) {
      const pk = POIS[c.key] ? c.key : Object.keys(POIS).find(q => fold(q) === fold(c.key)), t = towns.find(q => q.key === c.key)
      const pt = pk && (POIS[pk] || []).find(q => q.n === HT.n)
      if (pt && t) hexTop[Math.floor(t.x / HEX) + ',' + Math.floor(t.y / HEX)] = [c.key, pt.name]
    }
    for (const r of N.names) if (r.class === 'landform_name') nm[r.x + ',' + r.y] = r
    const MR = {tri: 4.5, dot: 1.5}
    for (const t of H.tops) {
      if (!inWin(t.x, t.y) || !t.label) continue
      if (t.rank === 'principal') {
        if (t.range) blocks.push({id: t.range, cls: 'principal_peak', rank: 1, x: t.x, y: t.y, text: t.range, height: t.label, mark: 'tri', mr: MR.tri,
          lines: [['principal_peak', t.range], ['spot_height', t.label]], w8: [TOP_ORDER.principal, -t.prom, -t.h], th: RANK_Z[1]})
        continue
      }
      const r = nm[t.x + ',' + t.y], rk = t.rank === 'knoll' ? 5 : 3
      if (!r || !r.name) throw new Infra('a rank ' + rk + ' landform with no minted name at ' + t.x + ',' + t.y + ': run tools/mint-names.js first')
      const ht = hexTop[t.hex], text = ht ? ht[1] : r.name
      blocks.push({id: r.key, cls: 'landform_name', rank: rk, x: t.x, y: t.y, text, height: t.label, mark: 'dot', mr: MR.dot, markWith: rk === 3,
        lines: [['landform_name', text], ['spot_height', t.label]], w8: [TOP_ORDER[t.rank], -t.prom, -t.h], th: RANK_Z[rk], hexTop: ht ? ht[0] : null})
    }
    for (const t of towns) {
      const rg = ringOf(ink, t.x, t.y, FOOT_R[t.kind] != null ? FOOT_R[t.kind] : 9)
      blocks.push({id: t.key, cls: 'town_name', rank: 3, x: t.x, y: t.y, text: t.key, height: null, mark: null, lines: [['town_name', t.key]],
        ring: rg ? rg.r : RING0, lx: rg ? rg.x : t.x, ly: rg ? rg.y : t.y, printed: !!rg, w8: [TOWN_ORDER[t.kind] != null ? TOWN_ORDER[t.kind] : 9], th: rg ? PRINTED_Z : RANK_Z[3]})
    }
    for (const r of N.names) {
      if (!r.name || !isFinite(r.x) || !isFinite(r.y) || !inWin(r.x, r.y) || inPainted(r.x, r.y) >= 0) continue
      if (r.class === 'reserve_wash') blocks.push({id: r.key, cls: 'reserve_wash', rank: 4, x: r.x, y: r.y, text: r.name, height: null, mark: null, mr: 0, centred: true, lines: [['reserve_wash', r.name]], w8: [], th: RANK_Z[4]})
      else if (r.class === 'homestead') blocks.push({id: r.key, cls: 'homestead', rank: 5, x: r.x, y: r.y, text: r.name, height: null, mark: 'home', mr: 2, lines: [['homestead', r.name]], w8: [], th: RANK_Z[5]})
    }
    // the city names (§9.3), from data only: filigree-city.json's names and arterial, chart px of its frame through cityBox
    for (const c of painted) {
      const ck = CITY[c.key] ? c.key : Object.keys(CITY).find(q => fold(q) === fold(c.key)), cd = ck && CITY[ck]
      if (!cd || typeof cd !== 'object' || !cd.frame) continue
      const B = c.box, at = p => [B[0] + p[0] / cd.frame.w * (B[2] - B[0]), B[1] + p[1] / cd.frame.h * (B[3] - B[1])]
      for (const n of cd.names || []) {
        if (n.rank !== 8 || !n.name || !Array.isArray(n.at_chart_px) || !/^(built_grain|landform_name|arterial)$/.test(n.class)) continue
        const q = at(n.at_chart_px)
        blocks.push({id: n.class + '|' + c.key + '|' + n.n, cls: n.class, rank: 8, x: q[0], y: q[1], text: n.name, height: null, mark: null, mr: BADGE_R,
          lines: [[n.class === 'landform_name' ? 'city_landform' : 'city_name', n.name]], w8: [n.n], th: RANK_Z[8], cityKey: c.key})
      }
      const A = cd.arterial, P = A && A.polyline_chart_px
      if (A && A.name && P && P.length > 1) {
        const pts = P.map(at), seg = [0]
        for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        const len = seg[seg.length - 1], cmax = c.key in city && city[c.key].zmax ? city[c.key].zmax : zTop
        // once per screen length of road at the city's deepest zoom (the desktop reference width)
        const n = Math.max(1, Math.floor(len * Math.pow(2, cmax - NZ) / SP.desktop_control.w))
        for (let j = 0; j < n; j++) {
          const s = len * (j + 0.5) / n
          let i = 1; while (i < pts.length - 1 && seg[i] < s) i++
          const a = pts[i - 1], b = pts[i], f = (s - seg[i - 1]) / (seg[i] - seg[i - 1] || 1), dx = b[0] - a[0], dy = b[1] - a[1]
          // a line rising to the east lies clear of a box set NW or SE of its point, a falling one of NE or SW
          const rise = dx * dy < 0
          blocks.push({id: 'arterial|' + c.key + '|' + j, cls: 'arterial', rank: 8, x: r2(a[0] + dx * f), y: r2(a[1] + dy * f), text: A.name, height: null, mark: null, mr: BAR_R,
            lines: [['city_name', A.name]], w8: [A.n || 0, j], th: RANK_Z[8], cityKey: c.key,
            anchors: rise ? ['NW', 'SE', 'N', 'S', 'NE', 'SW', 'W', 'E'] : ['NE', 'SW', 'N', 'S', 'NW', 'SE', 'E', 'W']})
        }
      }
    }
    // boxes in the live faces: the widest line + 2, 1.2 x size a line + 2 (filBlockSize)
    log('measure', blocks.length, 'blocks')
    const W8 = await page.evaluate(pageMeasure, {texts: blocks.flatMap(b => b.lines), type: TYPE, family: FAMILY})
    for (const b of blocks) {
      b.w = Math.ceil(Math.max(...b.lines.map(l => W8[l[0] + '|' + l[1]]))) + 2
      b.h = r2(b.lines.reduce((a, l) => a + 1.2 * TYPE[l[0]][0], 0) + 2)
      if (b.lx == null) { b.lx = b.x; b.ly = b.y }
      b.at = b.x + ',' + b.y
      b.anch = b.anchors || (b.centred ? ['C', 'CN', 'CS', 'CE', 'CW'] : ['NE', 'E', 'SE', 'NW', 'W', 'SW', 'N', 'S'])
      b.th = K(b.th)
      // bounds (S-s02-10, S-s02-11): fine = desktop_by of its rank (a print-lettered town by 5.0); coarse = min(class
      // threshold + 0.5, the end of its sheet's band)
      const thz = b.th / PER
      b.bound = {fine: b.rank === 1 ? b.th : K(b.cls === 'town_name' && b.printed ? SP.desktop_by_print_lettered_town : SP.desktop_by[b.rank]),
        coarse: K(Math.min(thz + 0.5, BAND_END[b.rank] != null ? BAND_END[b.rank] : zTop))}
      const c = inPainted(b.lx, b.ly); b.city = c >= 0 ? c : null
    }
    // the pass order: rank, class order, weight (descending), id
    const cmpW = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d } return 0 }
    blocks.sort((a, b) => a.rank - b.rank || CLASS_ORDER[a.cls] - CLASS_ORDER[b.cls] || cmpW(a.w8, b.w8) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

    // obstacles: the marks present from their own threshold (the principal triangles, the shield, knoll and steading
    // dots), inflated by the mark clearance; and every shipped label a Contents plate can show in the window
    const obstacles = []
    const infl = r => [r[0] - CLEAR, r[1] - CLEAR, r[2] + CLEAR, r[3] + CLEAR]
    for (const b of blocks) {
      if (b.mark === 'tri') obstacles.push({x: b.x, y: b.y, r: infl(MARK.tri), at: b.at, k0: b.th, k1: Infinity})
      if (b.cls === 'landform_name' && b.rank === 5) obstacles.push({x: b.x, y: b.y, r: infl(MARK.dot), at: b.at, k0: b.th, k1: Infinity})
      if (b.mark === 'home') obstacles.push({x: b.x, y: b.y, r: infl(MARK.home), at: b.at, k0: b.th, k1: Infinity})
    }
    const ald = towns.find(t => t.key === 'Aldorūs')
    if (ald) obstacles.push({x: ald.x, y: ald.y, shield: true, at: 'shield', k0: 0, k1: K(Z.D)})   // hidden on the city sheet only where a footprint holds; Aldorūs has none painted
    log('shipped labels')
    const plates = new Set()
    const DEF = obj(lit(/var DEFAULT_ON=(\[[^\]]*\])/, 'DEFAULT_ON')[1]), CO = obj(lit(/var CO_LABELS=(\[[^\]]*\])/, 'CO_LABELS')[1])
    DEF.forEach(n => plates.add(n.trim())); CO.forEach(n => plates.add(n.trim()))
    const themes = lit(/var THEMES=\{([\s\S]*?)\n {2}\};/, 'THEMES')[1]
    for (const m of themes.matchAll(/layerOn\('([^']+)'\)/g)) plates.add(m[1].trim())
    await page.evaluate(want => {
      for (const lab of document.querySelectorAll('.leaflet-control-layers-overlays label')) {
        const t = lab.textContent.replace(/\s+/g, ' ').trim(), i = lab.querySelector('input')
        if (i && !i.checked && want.includes(t)) i.click()
      }
    }, [...plates])
    await settle(page, P)
    const shipped = await page.evaluate(pageLabels, {win: WIN})
    await page.evaluate(([x, y, z]) => { const M = window.ATLAS.map; M.setView(M.unproject([x, y], 4), z, {animate: false}) }, [cx, cy, Z.D + 0.1])
    await settle(page, P)
    const deep = await page.evaluate(pageShown, shipped)
    shipped.forEach((o, i) => obstacles.push({x: o.x, y: o.y, r: o.r, at: 'shipped', k0: K(Z.C), k1: deep[i] ? Infinity : K(Z.D)}))

    // the pass, fine then coarse
    log('pass to z', kTop / PER)
    const lines = [ROAD.coast_road].concat(RIV.reaches.map(r => r.pts))
    const passIn = {win: WIN, per: PER, nz: NZ, kTop, ext: EXT, solveRings: SOLVE_RINGS, solveNodes: SOLVE_NODES, solveMax: SOLVE_MAX, placeRing: PLACE_RING, kD: K(Z.D - 0.01), ring0: RING0, clear: CLEAR, mark: Object.fromEntries(Object.entries(MARK).map(([k, v]) => [k, v])),
      lines, obstacles: obstacles.map(o => ({...o, k1: o.k1 === Infinity ? 1e9 : o.k1})),
      blocks: blocks.map(b => ({id: b.id, cls: b.cls, at: b.at, x: b.x, y: b.y, lx: b.lx, ly: b.ly, w: b.w, h: b.h, mr: b.mr, ring: b.ring, mark: b.mark, markWith: !!b.markWith, anch: b.anch, th: b.th, bound: b.bound, city: b.city})),
      profiles: [{name: 'fine', gap: GAP.fine}, {name: 'coarse', gap: GAP.coarse}]}
    if (opt.inspect) return await opt.inspect(page, passIn, blocks)
    // the cap (S-s03-14, S-s03-15), checked on the fine placement: at every step of the city band, the most names on the
    // city sheet (each line of a placed block whose point lies in a painted footprint, as names() counts them) and of
    // them rank 8, in any 1280 x 800 view; and every name at the gate view V6. Where a view holds more than 8 rank-8
    // names, the last of them in the pass order waits (fine profile only, never past its bound) to the first step at
    // which no view holds it with too many, and the pass runs again: the cap is met by placement data, never by removal.
    const GV = SPEC.city_rule.band.gate_view, gv = GV.viewport.split('x').map(Number), kV6 = Math.floor(GV.zoom * PER + 1e-6)
    const order = new Map(blocks.map((b, i) => [b.id, i]))
    function capAt(k, arr) {   // arr: id -> the fine step it arrives at
      const s = Math.pow(2, k / PER - NZ), vw = CAP.w / s, vh = CAP.h / s, out = {n: 0, r8: 0, ids: [], at: null}
      for (const c of painted) {
        const near = blocks.filter(b => { const z = arr(b); return z != null && z <= k && b.x >= c.box[0] && b.x <= c.box[2] && b.y >= c.box[1] && b.y <= c.box[3] })
        for (const L0 of near) for (const T0 of near) {   // a densest view has a point on its left and one on its top edge
          const x0 = L0.x, y0 = T0.y, inV = near.filter(b => b.x >= x0 && b.x <= x0 + vw && b.y >= y0 && b.y <= y0 + vh)
          const n = inV.reduce((a, b) => a + b.lines.length, 0), r8 = inV.filter(b => b.rank === 8)
          if (n > out.n) { out.n = n; out.at = {city: c.key, z: k / PER, x: r2(x0), y: r2(y0)} }
          if (r8.length > out.r8 || (r8.length === out.r8 && !out.ids.length)) { out.r8 = r8.length; out.ids = r8.map(b => b.id) }
        }
      }
      return out
    }
    const hold = {}
    let cap
    for (let run = 0; ; run++) {
      passIn.blocks.forEach(b => { b.hold = hold[b.id] != null ? {fine: hold[b.id]} : null })
      res = await page.evaluate(pagePass, passIn)
      const zf = new Map(blocks.map((b, i) => [b.id, res.fine.z[i]])), arr = b => zf.get(b.id)
      cap = {view: [CAP.w, CAP.h], names: CAP.names, rank8: CAP.rank8, max_names: 0, max_rank8: 0, at: null, held: {}}
      let over = null
      for (let k = K(Z.D); k <= kTop; k++) {
        const c = capAt(k, arr)
        if (c.n > cap.max_names) { cap.max_names = c.n; cap.at = c.at }
        cap.max_rank8 = Math.max(cap.max_rank8, c.r8)
        if (!over && c.r8 > CAP.rank8) over = {k, ids: c.ids}
      }
      if (!over || run >= 20) break
      const victim = over.ids.map(id => blocks[order.get(id)]).filter(b => (hold[b.id] || 0) < b.bound.fine).sort((a, b) => order.get(b.id) - order.get(a.id))[0]
      if (!victim) break
      let k2 = over.k + 1
      for (; k2 < victim.bound.fine; k2++) if (capAt(k2, b => b === victim ? k2 : arr(b)).r8 <= CAP.rank8) break
      hold[victim.id] = k2
      log('cap: rank 8 over', CAP.rank8, 'at z', over.k / PER, '-', victim.id, 'waits to z', k2 / PER)
    }
    Object.keys(hold).sort().forEach(id => { cap.held[id] = hold[id] / PER })
    let v6 = 0
    {
      const s = Math.pow(2, kV6 / PER - NZ), x0 = GV.x - gv[0] / 2 / s, x1 = GV.x + gv[0] / 2 / s, y0 = GV.y - gv[1] / 2 / s, y1 = GV.y + gv[1] / 2 / s
      blocks.forEach((b, i) => { const z = res.fine.z[i]; if (z != null && z <= kV6 && b.x >= x0 && b.x <= x1 && b.y >= y0 && b.y <= y1) v6 += b.lines.length })
    }
    cap.v6_names = v6
    cap.ok = cap.max_names <= CAP.names && cap.max_rank8 <= CAP.rank8 && v6 <= CAP.names
    if (errs.length) log('page errors:', errs.slice(0, 3).join(' | '))
    // the file
    const failures = res.fine.fails.concat(res.coarse.fails)
    if (!cap.ok) failures.push({id: 'cap', class: null, profile: 'fine', why: 'over the S-s03-14 cap: ' + cap.max_names + ' city-sheet names, ' + cap.max_rank8 + ' rank 8 in a 1280 x 800 view, ' + v6 + ' names at V6', at: cap.at})
    const labels = blocks.map((b, i) => {
      const o = {id: b.id, class: b.cls, rank: b.rank, x: r2(b.x), y: r2(b.y), text: b.text, height: b.height, box: [b.w, b.h]}
      if (b.cls === 'town_name') { o.ring = [r2(b.lx), r2(b.ly), r2(b.ring)]; o.print_lettered = b.printed }
      if (b.cityKey) { o.city = b.cityKey; o.type = b.lines[0][0]; o.mr = b.mr }
      if (b.hexTop) { o.hex_top = b.hexTop; o.name_prov = 'canon' }
      o.z = {fine: res.fine.z[i] == null ? null : res.fine.z[i] / PER, coarse: res.coarse.z[i] == null ? null : res.coarse.z[i] / PER}
      o.steps = {fine: res.fine.steps[i], coarse: res.coarse.steps[i]}
      return o
    })
    const fx = Object.fromEntries((SP.fixture.pair || []).map(n => { const l = labels.find(x => x.class === 'town_name' && x.id === n); return [n, l ? l.z : null] }))
    const fxOk = Object.values(fx).every(z => z && z.fine === PRINTED_Z && z.coarse >= PRINTED_Z && z.coarse <= Math.min(PRINTED_Z + 0.5, Z.V))
    const inputs = {}
    for (const p of ['data/filigree-heights.json', 'data/filigree-names.json', 'data/city-anchors.json', 'data/city-registration.json', 'data/detail-charts.json',
      'data/filigree-road.json', 'data/rivers.json', 'data/filigree-mask-1x.png', 'data/maps_markers.json', 'data/named-ways.json',
      'data/filigree-city.json', 'data/chart-pois.json']) inputs[p] = sha(fs.readFileSync(path.join(SITE, p)))
    const tiles = crypto.createHash('sha256')
    for (let tx = Math.floor(2 * WIN[0] / 256); tx <= Math.floor((2 * WIN[2] - 1) / 256); tx++) for (let ty = Math.floor(2 * WIN[1] / 256); ty <= Math.floor((2 * WIN[3] - 1) / 256); ty++) tiles.update(fs.readFileSync(path.join(SITE, 'tiles/5/' + tx + '/' + ty + '.jpg')))
    inputs['tiles/5 (the ink mask, DEM window)'] = tiles.digest('hex')
    for (const f of fs.readdirSync(path.join(SITE, 'vendor/fonts')).filter(f => /^eb-garamond-/.test(f)).sort()) inputs['vendor/fonts/' + f] = sha(fs.readFileSync(path.join(SITE, 'vendor/fonts', f)))
    const count = {}; labels.forEach(l => { count[l.class] = (count[l.class] || 0) + 1 })
    const head = {version: TOOL, date: DATE, tool: 'tools/filigree-labels.js', prov: 'derived',
      note: 'One ranked, weighted greedy pass in CSS px (sheet-spec 8.4-8.5), fine and coarse. z = k / 20 for a step k; steps list [k, anchor] where the anchor changes; ' +
        'an anchor "NE+12" stands 12 CSS px further out than NE, taken only where every nearer anchor is shut for a name that must stand; ' +
        'failures lists every breach of 8.4 (a name held past its bound, a kept name over a mark, shipped label or chart ground from..to); no two names ever meet; ' +
        'the page shows a name from z.<profile> at the anchor of its last step at or below the settled zoom, and runs no pass. box = [w, h] CSS px in the live faces; ' +
        'a town name is set round its printed ring [x, y, radius] (atlas px). The print-ink mask is an input of this bake only and is never written.',
      step: 1 / PER, k_top: kTop, z_top: kTop / PER,
      profiles: {fine: {gap_px: GAP.fine, by: 'every viewport but the coarse ones'}, coarse: {gap_px: GAP.coarse, by: '(pointer: coarse) and narrower or shorter than ' + SP.desktop_control.w + ' x ' + SP.desktop_control.h + ' CSS px'}},
      mark_clearance_px: CLEAR, anchors: {mark: ['NE', 'E', 'SE', 'NW', 'W', 'SW', 'N', 'S'], reserve: ['C', 'CN', 'CS', 'CE', 'CW']},
      counts: count, shipped_obstacles: shipped.length, fixture: {pair: fx, ok: fxOk}, city_cap: cap,
      pass: Object.fromEntries(['fine', 'coarse'].map(p => [p, {runs: res[p].runs, barred: res[p].barred, failures: res[p].fails.length}]))}
    const body = JSON.stringify(head, null, 2).replace(/\n\}$/, '') + ',\n  "labels": [\n' + labels.map(l => '    ' + JSON.stringify(l)).join(',\n') + '\n  ],\n' +
      '  "failures": ' + JSON.stringify(failures) + ',\n  "inputs": ' + JSON.stringify(inputs, null, 2).replace(/\n/g, '\n  ') + '\n}\n'
    JSON.parse(body)
    fs.writeFileSync(OUT, body)
    log('wrote', path.relative(REPO, OUT), labels.length, 'labels,', failures.length, 'failures, fixture', fxOk ? 'ok' : 'FAILS', JSON.stringify(fx))
    if (failures.length) log('failures:', failures.slice(0, 8).map(f => f.profile + ' ' + f.id + ' z' + f.z + ' ' + f.why).join(' | '))
    await ctx.close()
  } finally {
    await browser.close().catch(() => {})
    srv.ch.kill()
  }
  return res
}
module.exports = {main, pagePass, ringOf}
if (require.main === module) main().catch(e => { log(e instanceof Infra ? 'infra: ' + e.message : String(e && e.stack || e)); process.exit(e instanceof Infra ? 2 : 1) })
