#!/usr/bin/env node
// Anchor 7t chart tracer (docs/anchor/plan/plan.md "Anchor 7t"): the two DM city charts into chunked delta-int polygons.
//   --write [--out DIR]  regenerate docs/anchor/trace/** and docs/anchor/geom/dm.json (under DIR instead of the repo)
//   --check              one JSON object of scored keys; writes nothing in the repo; exit 0 iff all hold
//   --self-test          synthetic charts in a temp dir; exit 0 iff it passes
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process')
const die = e => { process.stderr.write('anchor-trace: ' + (e && e.stack || e) + '\n'); process.exit(2) }
if (require.main === module) for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, die)
const M = require('./mobile-capture.js')

const REPO = path.resolve(__dirname, '..')
const MASKS = 'docs/anchor/data/trace-masks.json', BUDGET = 'docs/anchor/dm-chart-vector-budget.json'
const DM = 'docs/anchor/geom/dm.json', TRACE = 'docs/anchor/trace'
const CHUNK_PX = 512, Q = 0.5, CHUNK_Q = CHUNK_PX / Q   // ring coordinates are integers in units of Q chart px
const LODS = [{lod: 'dp2', dp: 2}, {lod: 'dp1', dp: 1}, {lod: 'dp0_5', dp: 0.5}]
const ORDER = ['ground', 'hinterland', 'field', 'water', 'tree', 'wall', 'building']   // paint order
const WHOLE = ['building']   // never clipped: one building is one feature in one chunk at every LOD
const CITIES = [
  {key: 'epeshu', name: 'Epēshu', roof: 'roof', water: 'sea', plain: ['ground', 'field'], olive: true},
  {key: 'summarch', name: 'Summarch', roof: 'roof', water: 'river', plain: ['ground', 'field'], wall: true}
]
const MIN_AREA = {building: 6, water: 5000, field: 50, hinterland: 50000, tree: 20, wall: 150, ground: 20}
const WATER_HOLE = 500, HINTERLAND_PX = 50000
const WALL_HALF = 4, WALL_SPECK = 150
const NEAR_DISC = 3   // chart px: a building this close to a badge disc keeps its unsimplified rings, so no chord cuts into the disc
const RIM_SAMPLES = 360, RIM_OUT = 2, RIM_MIN = 45   // RIM_OUT < NEAR_DISC: a building that holds a rim point keeps its unsimplified rings
const SITE_SIDES = 32
const GATES = [
  ['trace_check_two_runs_differ', '==', 0], ['decode.mosaic_sha_mismatch', '==', 0], ['decode.building_count_rel_delta', '<=', 2], ['decode.class_fraction_delta', '<=', 1],
  ['epeshu.building_iouVsTracedMask_dp0_5', '>=', 0.95], ['epeshu.building_iouVsTracedMask_dp1', '>=', 0.88], ['summarch.building_iouVsTracedMask_dp1', '>=', 0.95],
  ['water_coast_iouVsTracedMask', '>=', 0.98], ['summarch.wall_iouVsTracedMask', '>=', 0.96], ['epeshu.building_iouVsRawClassMask_dp0_5', '>=', 0.95], ['epeshu.water_iouVsRawClassMask', '>=', 0.9],
  ['zero_area_polygons', '==', 0], ['building_px_in_badge_discs', '==', 0], ['pois_with_footprint', '==', 28], ['chunk_px', '==', CHUNK_PX]
]

const log = (...a) => process.stderr.write(a.join(' ') + '\n')
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const text = v => JSON.stringify(v, null, 1) + '\n'
const r4 = v => Math.round(v * 1e4) / 1e4
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---------------------------------------------------------------- the capture lock (tools/mobile-capture.js holds the same file; it exports no helper)
const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')
const BOOT_ID = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim() } catch (e) { return '' } })()
let held = false
const pidAlive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
function unlock() {
  if (!held) return
  held = false
  try { if (JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')).pid === process.pid) fs.unlinkSync(LOCK_FILE) } catch (e) { /* already gone */ }
}
async function lock() {
  const t0 = Date.now(); let told = false
  for (;;) {
    try {
      fs.writeFileSync(LOCK_FILE, JSON.stringify({pid: process.pid, boot: BOOT_ID, started: new Date().toISOString(), argv: process.argv.slice(2)}), {flag: 'wx'})
      held = true
      if (!lock.hooked) { lock.hooked = true; process.on('exit', unlock); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(2)) }
      return
    } catch (e) { if (e.code !== 'EEXIST') throw e }
    let raw = null, cur = null; try { raw = fs.readFileSync(LOCK_FILE, 'utf8'); cur = JSON.parse(raw) } catch (e) { /* being written, or gone */ }
    if (raw !== null && !cur && Date.now() - t0 < 1000) { await sleep(50); continue }
    if (!cur || !Number.isInteger(cur.pid) || cur.pid === process.pid || !pidAlive(cur.pid) || (cur.boot && BOOT_ID && cur.boot !== BOOT_ID)) {
      try { if (fs.readFileSync(LOCK_FILE, 'utf8') === raw) fs.unlinkSync(LOCK_FILE) } catch (e) { /* lost the race: look again */ }
      continue
    }
    if (Date.now() - t0 > 3 * 3600e3) throw new Error('another capture still holds the lock (pid ' + cur.pid + ')')
    if (!told) { log('waiting for the capture lock (pid ' + cur.pid + ', since ' + cur.started + ')'); told = true }
    await sleep(5000)
  }
}

// ---------------------------------------------------------------- decode (Chromium canvas, no colour conversion)
async function decodePage(list) {
  const out = []
  for (const b64 of list) {
    const s = atob(b64), u = new Uint8Array(s.length)
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i)
    const bmp = await createImageBitmap(new Blob([u]), {colorSpaceConversion: 'none', premultiplyAlpha: 'none'})
    const g = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', {willReadFrequently: true})
    g.drawImage(bmp, 0, 0)
    const a = g.getImageData(0, 0, bmp.width, bmp.height).data, rgb = new Uint8Array(bmp.width * bmp.height * 3)
    for (let i = 0, j = 0; i < a.length; i += 4) { rgb[j++] = a[i]; rgb[j++] = a[i + 1]; rgb[j++] = a[i + 2] }
    let t = ''
    for (let i = 0; i < rgb.length; i += 32768) t += String.fromCharCode.apply(null, rgb.subarray(i, i + 32768))
    out.push([bmp.width, bmp.height, btoa(t)])
  }
  return out
}
async function decode(root) {
  const masks = readJson(path.join(root, MASKS)), out = {}
  await lock()
  let browser = null
  try {
    browser = await M.launch(M.loadPlaywright())
    const page = await browser.newPage()
    for (const c of CITIES) {
      const [W, H] = masks[c.key].size, rgb = Buffer.alloc(W * H * 3)
      for (let i = 0; i < rgb.length; i += 3) { rgb[i] = 255; rgb[i + 2] = 255 }
      const dir = path.join(root, 'maps-site/charts', c.key, '3')
      for (const x of fs.readdirSync(dir).sort((a, b) => a - b)) {
        const files = fs.readdirSync(path.join(dir, x)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        const tiles = await page.evaluate(decodePage, files.map(f => fs.readFileSync(path.join(dir, x, f)).toString('base64')))
        tiles.forEach(([w, h, b64], i) => {
          const data = Buffer.from(b64, 'base64'), ox = x * 256, oy = parseInt(files[i], 10) * 256, n = Math.min(w, W - ox)
          if (n > 0) for (let y = 0; y < h && oy + y < H; y++) data.copy(rgb, ((oy + y) * W + ox) * 3, y * w * 3, (y * w + n) * 3)
        })
      }
      out[c.key] = rgb
    }
  } finally { if (browser) await browser.close(); unlock() }
  return out
}

// ---------------------------------------------------------------- raster masks
function labOf(r, g, b) {
  const lin = v => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92 }
  const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116
  const R = lin(r), G = lin(g), B = lin(b)
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
function classify(rgb, centroids) {   // nearest palette centroid by dE76
  const C = centroids.map(c => labOf(...c)), memo = new Uint8Array(1 << 24).fill(255), n = rgb.length / 3, out = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const key = (rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2]
    let v = memo[key]
    if (v === 255) {
      const l = labOf(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]); let best = Infinity
      C.forEach((c, k) => { const d = (l[0] - c[0]) ** 2 + (l[1] - c[1]) ** 2 + (l[2] - c[2]) ** 2; if (d < best) { best = d; v = k } })
      memo[key] = v
    }
    out[i] = v
  }
  return out
}
// exact Euclidean distance transform (Felzenszwalb): squared distance from every pixel centre to the nearest site, and that site
function edt(site, W, H) {
  const INF = 0x7fffffff, g = new Int32Array(W * H), row = new Int32Array(W * H), d2 = new Int32Array(W * H), near = new Int32Array(W * H)
  for (let x = 0; x < W; x++) {
    let last = -1
    for (let y = 0; y < H; y++) { const i = y * W + x; if (site[i]) last = y; row[i] = last; g[i] = last < 0 ? INF : (y - last) ** 2 }
    last = -1
    for (let y = H - 1; y >= 0; y--) { const i = y * W + x; if (site[i]) last = y; if (last >= 0 && (last - y) ** 2 < g[i]) { row[i] = last; g[i] = (last - y) ** 2 } }
  }
  const v = new Int32Array(W), z = new Float64Array(W + 1)
  for (let y = 0; y < H; y++) {
    const o = y * W
    let k = -1
    for (let q = 0; q < W; q++) {
      if (g[o + q] === INF) continue
      let s = -Infinity
      while (k >= 0) { const p = v[k]; s = ((g[o + q] + q * q) - (g[o + p] + p * p)) / (2 * q - 2 * p); if (s > z[k]) break; k-- }
      if (k < 0) s = -Infinity
      v[++k] = q; z[k] = s; z[k + 1] = Infinity
    }
    for (let x = 0, j = 0; x < W; x++) {
      if (k < 0) { d2[o + x] = INF; near[o + x] = -1; continue }
      while (z[j + 1] < x) j++
      const p = v[j]
      d2[o + x] = (x - p) ** 2 + g[o + p]; near[o + x] = row[o + p] * W + p
    }
  }
  return {d2, near}
}
function label(mask, W, H, eight) {   // connected components, numbered in scan order of their first pixel
  const L = new Int32Array(W * H), stack = new Int32Array(W * H), area = [0]
  const D = eight ? [-1, 0, 1, 0, 0, -1, 0, 1, -1, -1, 1, -1, -1, 1, 1, 1] : [-1, 0, 1, 0, 0, -1, 0, 1]
  let n = 0
  for (let i = 0; i < L.length; i++) {
    if (!mask[i] || L[i]) continue
    let top = 0, a = 0
    stack[top++] = i; L[i] = ++n
    while (top) {
      const p = stack[--top], x = p % W, y = (p - x) / W; a++
      for (let k = 0; k < D.length; k += 2) {
        const u = x + D[k], w = y + D[k + 1]
        if (u < 0 || w < 0 || u >= W || w >= H) continue
        const q = w * W + u
        if (mask[q] && !L[q]) { L[q] = n; stack[top++] = q }
      }
    }
    area.push(a)
  }
  return {L, n, area}
}
function keepLarge(mask, W, H, minA) {
  const c = label(mask, W, H), map = new Int32Array(c.n + 1), area = [0]
  let n = 0
  for (let l = 1; l <= c.n; l++) if (c.area[l] >= minA) { map[l] = ++n; area.push(c.area[l]) }
  for (let i = 0; i < c.L.length; i++) if (c.L[i]) c.L[i] = map[c.L[i]]
  return {L: c.L, n, area}
}
function fillSmallHoles(mask, W, H, maxA) {
  const inv = new Uint8Array(mask.length)
  for (let i = 0; i < mask.length; i++) inv[i] = mask[i] ? 0 : 1
  const c = label(inv, W, H), small = c.area.map((a, l) => l > 0 && a < maxA)
  for (let x = 0; x < W; x++) small[c.L[x]] = small[c.L[(H - 1) * W + x]] = false
  for (let y = 0; y < H; y++) small[c.L[y * W]] = small[c.L[y * W + W - 1]] = false
  const out = new Uint8Array(mask.length)
  for (let i = 0; i < mask.length; i++) out[i] = mask[i] || small[c.L[i]] ? 1 : 0
  return out
}
function discMask(badges, W, H, grow) {   // pixels whose centre lies within r + grow of a badge centre
  const m = new Uint8Array(W * H)
  for (const b of badges) {
    const r = b.r + grow
    for (let y = Math.max(0, Math.floor(b.cy - r - 1)); y < Math.min(H, b.cy + r + 1); y++)
      for (let x = Math.max(0, Math.floor(b.cx - r - 1)); x < Math.min(W, b.cx + r + 1); x++) if ((x + 0.5 - b.cx) ** 2 + (y + 0.5 - b.cy) ** 2 <= r * r) m[y * W + x] = 1
  }
  return m
}
function inBox(c, b) { return c.x0 >= b.x0 && c.y0 >= b.y0 && c.x1 <= b.x1 && c.y1 <= b.y1 }
// Summarch's wall is the ink that survives an opening of radius WALL_HALF; the compass shares the ink and goes by place (title and discs are masked before)
function wallMask(ink, W, H, mask) {
  const n = W * H, paper = new Uint8Array(n), core = new Uint8Array(n)
  for (let i = 0; i < n; i++) paper[i] = ink[i] ? 0 : 1
  const e = edt(paper, W, H).d2
  for (let i = 0; i < n; i++) core[i] = ink[i] && e[i] >= WALL_HALF * WALL_HALF ? 1 : 0
  const d = edt(core, W, H).d2, open = new Uint8Array(n)
  for (let i = 0; i < n; i++) open[i] = ink[i] && d[i] <= WALL_HALF * WALL_HALF ? 1 : 0
  const c = label(open, W, H, true), box = c.area.map(a => ({area: a, x0: W, y0: H, x1: 0, y1: 0}))
  for (let i = 0; i < n; i++) {
    const l = c.L[i]
    if (!l) continue
    const b = box[l], x = i % W, y = (i - x) / W
    b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x + 1); b.y1 = Math.max(b.y1, y + 1)
  }
  const wall = box.map((b, l) => l > 0 && b.area >= WALL_SPECK && !(mask.compass && inBox(b, mask.compass)))
  const out = new Uint8Array(n)
  for (let i = 0; i < n; i++) out[i] = wall[c.L[i]] ? 1 : 0
  return out
}

// ---------------------------------------------------------------- rings: marching squares, Douglas-Peucker, clipping
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]
function collinearFree(p) {
  const out = [], n = p.length
  for (let i = 0; i < n; i += 2) {
    const h = (i + n - 2) % n, j = (i + 2) % n
    if ((p[i] - p[h]) * (p[j + 1] - p[i + 1]) - (p[i + 1] - p[h + 1]) * (p[j] - p[i])) out.push(p[i], p[i + 1])
  }
  return out
}
// iso-0.5 contours of a 4-connected label image, in half chart px; the feature lies on the right hand, so outer rings have positive area
function trace(L, W, H) {
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : L[y * W + x]
  const seen = new Uint8Array(W * H), rings = []
  for (let i = 0; i < L.length; i++) {
    const l = L[i]
    if (!l) continue
    const x = i % W, y = (i - x) / W
    for (let side = 0; side < 4; side++) {
      if (seen[i] & (1 << side) || at(x + DY[side], y - DX[side]) === l) continue
      let px = x, py = y, d = side, vx = x + (side === 1 || side === 2 ? 1 : 0), vy = y + (side >= 2 ? 1 : 0)
      const pts = []
      while (!(seen[py * W + px] & (1 << d))) {
        seen[py * W + px] |= 1 << d
        pts.push(2 * vx + DX[d], 2 * vy + DY[d])
        vx += DX[d]; vy += DY[d]
        const rx = d === 0 || d === 3 ? vx : vx - 1, ry = d < 2 ? vy : vy - 1   // pixel ahead on the right
        const lx = d < 2 ? vx : vx - 1, ly = d === 1 || d === 2 ? vy : vy - 1   // and on the left
        if (at(rx, ry) !== l) d = (d + 1) % 4   // turning on the same pixel keeps diagonal neighbours apart
        else if (at(lx, ly) === l) { d = (d + 3) % 4; px = lx; py = ly } else { px = rx; py = ry }
      }
      rings.push({l, p: collinearFree(pts)})
    }
  }
  return rings
}
function area2(p) {   // twice the signed area
  let s = 0
  for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1] }
  return s
}
function dpLine(p, idx, tol, keep) {
  const st = [[0, idx.length - 1]]
  keep[idx[0]] = keep[idx[idx.length - 1]] = 1
  while (st.length) {
    const [a, b] = st.pop()
    const ax = p[2 * idx[a]], ay = p[2 * idx[a] + 1], vx = p[2 * idx[b]] - ax, vy = p[2 * idx[b] + 1] - ay, len2 = vx * vx + vy * vy
    let best = -1, far = 0
    for (let k = a + 1; k < b; k++) {
      const x = p[2 * idx[k]] - ax, y = p[2 * idx[k] + 1] - ay, m = len2 ? (vx * y - vy * x) ** 2 : x * x + y * y
      if (m > best) { best = m; far = k }
    }
    if (best > tol * tol * (len2 || 1)) { keep[idx[far]] = 1; st.push([a, far], [far, b]) }
  }
}
function simplify(p, tol) {   // closed ring, split at vertex 0 and the vertex farthest from it
  const n = p.length / 2
  if (tol <= 0 || n < 4) return p
  let j = 0, best = -1
  for (let i = 0; i < n; i++) { const d = (p[2 * i] - p[0]) ** 2 + (p[2 * i + 1] - p[1]) ** 2; if (d > best) { best = d; j = i } }
  const keep = new Uint8Array(n), a = [], b = []
  for (let i = 0; i <= j; i++) a.push(i)
  for (let i = j; i < n; i++) b.push(i)
  b.push(0)
  dpLine(p, a, tol, keep); dpLine(p, b, tol, keep)
  const out = []
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[2 * i], p[2 * i + 1])
  return out
}
function bboxOf(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (let i = 0; i < p.length; i += 2) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1] }
  return [x0, y0, x1, y1]
}
function clipHalf(p, axis, lim, sign) {   // keep sign * (coord - lim) >= 0
  const out = [], n = p.length
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, a = sign * (p[i + axis] - lim), b = sign * (p[j + axis] - lim)
    if (a >= 0) out.push(p[i], p[i + 1])
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) {
      const o = 1 - axis, v = Math.round(p[i + o] + (p[j + o] - p[i + o]) * (lim - p[i + axis]) / (p[j + axis] - p[i + axis]))
      if (axis) out.push(v, lim); else out.push(lim, v)
    }
  }
  return out
}
function tidy(p) {   // the clip leaves repeats and spikes along the chunk edge
  for (;;) {
    const q = []
    for (let i = 0; i < p.length; i += 2) if (p[i] !== p[(i + 2) % p.length] || p[i + 1] !== p[(i + 3) % p.length]) q.push(p[i], p[i + 1])
    const out = q.length >= 6 ? collinearFree(q) : []
    if (out.length === p.length) return out
    p = out
  }
}
// one polygon (outer then holes) cut on the chunk grid: [[cx, cy, rings]]
function clipPolygon(rings, nx, ny) {
  const [x0, y0, x1, y1] = bboxOf(rings[0])
  const cell = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v / CHUNK_Q)))
  const ax = cell(x0, nx), bx = cell(x1 - 1, nx), ay = cell(y0, ny), by = cell(y1 - 1, ny)
  if (ax === bx && ay === by) return [[ax, ay, rings]]
  const boxes = rings.map(bboxOf), out = []
  for (let cx = ax; cx <= bx; cx++) {
    const L = cx * CHUNK_Q, R = L + CHUNK_Q
    const strip = rings.map((p, k) => boxes[k][2] <= L || boxes[k][0] >= R ? [] : boxes[k][0] >= L && boxes[k][2] <= R ? p : clipHalf(clipHalf(p, 0, L, 1), 0, R, -1))
    for (let cy = ay; cy <= by; cy++) {
      const T = cy * CHUNK_Q, B = T + CHUNK_Q
      const cut = k => !strip[k].length || boxes[k][3] <= T || boxes[k][1] >= B ? [] : tidy(boxes[k][1] >= T && boxes[k][3] <= B ? strip[k] : clipHalf(clipHalf(strip[k], 1, T, 1), 1, B, -1))
      const outer = cut(0)
      if (!outer.length || area2(outer) <= 0) continue
      const got = [outer]
      let net = area2(outer)
      for (let k = 1; k < strip.length; k++) { const h = cut(k); if (h.length && area2(h) < 0) { got.push(h); net += area2(h) } }
      if (net > 0) out.push([cx, cy, got])
    }
  }
  return out
}
const encodeRing = (p, ox, oy) => { const o = [p[0] - ox, p[1] - oy]; for (let i = 2; i < p.length; i += 2) o.push(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return o }
const decodeRing = (e, ox, oy) => { const o = [e[0] + ox, e[1] + oy]; for (let i = 2; i < e.length; i += 2) o.push(o[i - 2] + e[i], o[i - 1] + e[i + 1]); return o }

// ---------------------------------------------------------------- re-rasterise: even-odd, 4x4 supersampled, a pixel is in at 8 of 16
function fillPolygon(rings, out, W, H) {
  let [x0, y0, x1, y1] = bboxOf(rings[0])
  x0 = Math.max(0, Math.floor(x0 / 2)); y0 = Math.max(0, Math.floor(y0 / 2)); x1 = Math.min(W, Math.ceil(x1 / 2)); y1 = Math.min(H, Math.ceil(y1 / 2))
  if (x1 <= x0 || y1 <= y0) return
  const w = x1 - x0, rows = (y1 - y0) * 4, start = Array.from({length: rows}, () => [])
  for (const p of rings) for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length
    let ax = p[i], ay = p[i + 1], bx = p[j], by = p[j + 1]
    if (ay === by) continue
    if (ay > by) { ax = p[j]; ay = p[j + 1]; bx = p[i]; by = p[i + 1] }
    // sub-row s sits at y0 + (s + 0.5) / 4 chart px, that is 2 * y0 + (s + 0.5) / 2 in ring units
    const s0 = Math.max(0, Math.ceil(2 * (ay - 2 * y0) - 0.5)), s1 = Math.min(rows, Math.ceil(2 * (by - 2 * y0) - 0.5))
    if (s1 > s0) start[s0].push([s1, ax, ay, (bx - ax) / (by - ay)])
  }
  const cnt = new Int32Array(w), run = new Int32Array(w + 1)
  let act = []
  for (let s = 0; s < rows; s++) {
    if (start[s].length) act = act.concat(start[s])
    act = act.filter(e => e[0] > s)
    const y = 2 * y0 + (s + 0.5) / 2, xs = act.map(e => e[1] + (y - e[2]) * e[3]).sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(2 * xs[k] - 0.5) - 4 * x0), b = Math.min(4 * w, Math.ceil(2 * xs[k + 1] - 0.5) - 4 * x0)
      if (b <= a) continue
      const p = a >> 2, q = (b - 1) >> 2
      if (p === q) cnt[p] += b - a
      else { cnt[p] += 4 * (p + 1) - a; cnt[q] += b - 4 * q; run[p + 1] += 4; run[q] -= 4 }
    }
    if ((s & 3) === 3) {
      const o = (y0 + (s >> 2)) * W + x0
      for (let x = 0, r = 0; x < w; x++) { r += run[x]; if (cnt[x] + r >= 8) out[o + x] = 1 }
      cnt.fill(0); run.fill(0)
    }
  }
}
function iou(a, b) {
  let i = 0, u = 0
  for (let k = 0; k < a.length; k++) { if (a[k] || b[k]) u++; if (a[k] && b[k]) i++ }
  return u ? i / u : 1
}

// ---------------------------------------------------------------- one city
function classMasks(city, rgb, W, H, mask, budget) {
  const pal = budget.semanticClasses[city.name].centroidsRGB, names = Object.keys(pal), ci = n => names.indexOf(n), n = W * H
  const cls = classify(rgb, names.map(k => pal[k]))
  const is = (a, name) => { const m = new Uint8Array(n), v = ci(name); for (let i = 0; i < n; i++) m[i] = a[i] === v ? 1 : 0; return m }
  // the decode anchors are read on the unmasked mosaic, the state the budget measured
  const count = new Array(names.length).fill(0)
  for (let i = 0; i < n; i++) count[cls[i]]++
  const ref = budget.semanticClasses[city.name].pixelFractionPct, fraction = {}
  names.forEach((k, v) => { fraction[k] = r4(count[v] / n * 100) })
  const roofs = label(is(cls, city.roof), W, H).area.filter((a, l) => l > 0 && a >= MIN_AREA.building).length
  const want = budget.buildingCount[city.name].conn4['6']
  const decoded = {
    mosaicPixelSha256: sha(rgb), mosaicMatches: sha(rgb) === budget.inputs[city.name].mosaicPixelSha256, buildings: roofs,
    buildingCountRelDeltaPct: r4(Math.abs(roofs - want) / want * 100), fractionPct: fraction,
    classFractionDeltaPt: r4(Math.max(...names.map((k, v) => Math.abs(count[v] / n * 100 - ref[k]))))
  }
  // badges and legend hide the print: a masked pixel takes the class of the nearest unmasked ground, water or olive, so no roof, wall or field line is invented there
  const disc = discMask(mask.badges, W, H, 0), hidden = disc.slice(), L = mask.legend
  for (let y = L.y0; y < L.y1; y++) hidden.fill(1, y * W + L.x0, y * W + L.x1)
  // only pixels inside their own class seed the fill: a JPEG blend beside a line can read as sea or olive and would smear across the mask
  const areas = [city.water, 'olive', 'ground'].map(ci), around = [-W - 1, -W, 1 - W, -1, 1, W - 1, W, W + 1], seed = new Uint8Array(n)
  for (let y = 1; y < H - 1; y++) for (let i = y * W + 1; i < y * W + W - 1; i++) if (!hidden[i] && areas.includes(cls[i]) && around.every(d => cls[i + d] === cls[i])) seed[i] = 1
  const near = edt(seed, W, H).near, fill = new Uint8Array(n)
  for (let i = 0; i < n; i++) fill[i] = cls[hidden[i] ? near[i] : i]
  const raw = {building: is(fill, city.roof), water: is(fill, city.water)}
  for (const k of city.plain) raw[k] = is(fill, k)
  if (city.olive) {
    const olive = is(fill, 'olive'), c = label(olive, W, H)
    raw.hinterland = new Uint8Array(n); raw.tree = new Uint8Array(n)
    for (let i = 0; i < n; i++) if (olive[i]) raw[c.area[c.L[i]] >= HINTERLAND_PX ? 'hinterland' : 'tree'][i] = 1
  }
  if (city.wall) raw.wall = wallMask(is(fill, 'ink'), W, H, mask)
  return {raw, disc, decoded}
}
const rimOf = b => Array.from({length: RIM_SAMPLES}, (_, i) => { const a = 2 * Math.PI * i / RIM_SAMPLES; return [b.cx + (b.r + RIM_OUT) * Math.cos(a), b.cy + (b.r + RIM_OUT) * Math.sin(a)] })
// the footprint is the building the badge sits on, decided at the badge's rim: the badge paints over what stands under it, so no centroid can tell.
// Per badge [id, rim points held] of the building touching the disc that holds the most (a tie: the larger, then the lower id), [0, 0] if none touches
function footprints(badges, B, ids, W) {
  const touch = badges.map(() => new Set())
  for (let i = 0; i < B.L.length; i++) {
    const l = B.L[i]
    if (!l || !ids.has(l)) continue
    const x = i % W + 0.5, y = Math.floor(i / W) + 0.5
    badges.forEach((b, k) => { if ((x - b.cx) ** 2 + (y - b.cy) ** 2 <= (b.r + NEAR_DISC) ** 2) touch[k].add(l) })
  }
  return badges.map((b, k) => {
    const arc = new Map([...touch[k]].map(l => [l, 0]))
    for (const [x, y] of rimOf(b)) { const l = x >= 0 && x < W ? B.L[Math.floor(y) * W + Math.floor(x)] : 0; if (arc.has(l)) arc.set(l, arc.get(l) + 1) }
    return [...arc].sort((f, g) => g[1] - f[1] || B.area[g[0]] - B.area[f[0]] || f[0] - g[0])[0] || [0, 0]
  })
}
// where the badge hides its building, the badge's own disc stands as the site, so no landmark is pinned on an unrelated house
function discRing(b) {
  const p = []
  for (let i = 0; i < SITE_SIDES; i++) { const a = 2 * Math.PI * i / SITE_SIDES; p.push(Math.round((b.cx + b.r * Math.cos(a)) / Q), Math.round((b.cy + b.r * Math.sin(a)) / Q)) }
  return p
}
function distTo(rings, x, y) {   // distance from a point to an even-odd polygon, 0 inside
  let inside = false, best = Infinity
  for (const p of rings) for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, ax = p[i], ay = p[i + 1], vx = p[j] - ax, vy = p[j + 1] - ay
    if ((ay > y) !== (p[j + 1] > y) && x < ax + (y - ay) * vx / vy) inside = !inside
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)))
    best = Math.min(best, Math.hypot(x - ax - t * vx, y - ay - t * vy))
  }
  return inside ? 0 : best
}
// a POI counts only if its written geometry stands at the badge: its building on the rim and touching the disc in its chunk at every LOD, or its site ring on the disc
function poiStands(t, p) {
  const [cx, cy] = String(p.chunk).split('_').map(Number), ox = cx * CHUNK_Q, oy = cy * CHUNK_Q
  if (p.kind === 'site') {
    const ring = decodeRing(p.ring, ox, oy)
    for (let i = 0; i < ring.length; i += 2) if (Math.abs(Math.hypot(ring[i] * Q - p.cx, ring[i + 1] * Q - p.cy) - p.r) > Q) return false
    return area2(ring) > 0
  }
  return LODS.every(l => {
    const buf = t.files.get(TRACE + '/' + t.manifest.key + '/' + l.lod + '/' + p.chunk + '.json')
    if (!buf) return false
    const c = JSON.parse(buf), i = (c.buildingIds || []).indexOf(p.footprint)
    if (i < 0) return false
    const rings = c.classes.building[i].map(e => decodeRing(e, ox, oy))
    return rimOf(p).filter(([x, y]) => !distTo(rings, x / Q, y / Q)).length >= RIM_MIN && distTo(rings, p.cx / Q, p.cy / Q) * Q <= p.r + NEAR_DISC
  })
}
function traceCity(city, rgb, W, H, mask, budget) {
  const {raw, disc, decoded} = classMasks(city, rgb, W, H, mask, budget)
  const nx = Math.ceil(W / CHUNK_PX), ny = Math.ceil(H / CHUNK_PX), classes = ORDER.filter(c => raw[c])
  const nearDisc = discMask(mask.badges, W, H, NEAR_DISC)
  const chunks = LODS.map(() => new Map()), fidelity = {}, files = new Map(), written = LODS.map(() => new Set())
  const chunkAt = (k, cx, cy) => { const key = cx + '_' + cy; if (!chunks[k].has(key)) chunks[k].set(key, {cx, cy, classes: {}, ids: []}); return chunks[k].get(key) }
  const home = new Map(), clean = {}
  let buildings = null, overhang = 0
  for (const name of classes) {
    const lab = keepLarge(name === 'water' ? fillSmallHoles(raw[name], W, H, WATER_HOLE) : raw[name], W, H, MIN_AREA[name])
    clean[name] = new Uint8Array(W * H)
    for (let i = 0; i < W * H; i++) clean[name][i] = lab.L[i] ? 1 : 0
    const whole = WHOLE.includes(name), pinned = new Set()
    if (name === 'building') { buildings = lab; for (let i = 0; i < W * H; i++) if (nearDisc[i] && lab.L[i]) pinned.add(lab.L[i]) }
    const rings = trace(lab.L, W, H)
    if (whole) for (const r of rings) if (area2(r.p) > 0) {
      const [x0, y0, x1, y1] = bboxOf(r.p)
      const cx = Math.min(nx - 1, Math.floor((x0 + x1) / 2 / CHUNK_Q)), cy = Math.min(ny - 1, Math.floor((y0 + y1) / 2 / CHUNK_Q))
      home.set(r.l, [cx, cy])
      overhang = Math.max(overhang, Q * Math.max(cx * CHUNK_Q - x0, cy * CHUNK_Q - y0, x1 - (cx + 1) * CHUNK_Q, y1 - (cy + 1) * CHUNK_Q))
    }
    fidelity[name] = {}
    LODS.forEach((lod, k) => {
      const polys = Array.from({length: lab.n + 1}, () => null), holes = []
      let dropped = 0
      for (const r of rings) {
        const s = pinned.has(r.l) ? r.p : simplify(r.p, lod.dp / Q), a = s.length >= 6 ? area2(s) : 0
        if (!a || (a > 0) !== (area2(r.p) > 0)) { dropped++; continue }
        if (a > 0) polys[r.l] = [s]; else holes.push([r.l, s])
      }
      for (const [l, s] of holes) if (polys[l]) polys[l].push(s)
      for (let l = 1; l <= lab.n; l++) {
        if (!polys[l]) continue
        const parts = whole ? [[...home.get(l), polys[l]]] : clipPolygon(polys[l], nx, ny)
        for (const [cx, cy, got] of parts) {
          const c = chunkAt(k, cx, cy);
          (c.classes[name] = c.classes[name] || []).push(got)
          if (whole) { c.ids.push(l); written[k].add(l) }
        }
      }
      fidelity[name][lod.lod] = {dropped}
    })
    log(city.key, name, 'traced', lab.n)
  }
  // serialise, then measure what was written: the chunk files are read back for every raster and count
  const manifestLods = {}
  let zero = 0, discPx = 0
  LODS.forEach((lod, k) => {
    const list = [...chunks[k].values()].sort((a, b) => a.cy - b.cy || a.cx - b.cx)
    const ras = {}, tot = {chunks: list.length, polygons: 0, rings: 0, vertices: 0, bytes: 0, gzip: 0}, per = {}
    for (const n of classes) { ras[n] = new Uint8Array(W * H); per[n] = {polygons: 0, vertices: 0} }
    const rows = list.map(c => {
      const ox = c.cx * CHUNK_Q, oy = c.cy * CHUNK_Q
      const body = {city: city.key, lod: lod.lod, cx: c.cx, cy: c.cy, q: Q, ox: c.cx * CHUNK_PX, oy: c.cy * CHUNK_PX, classes: {}}
      for (const n of classes) if (c.classes[n]) body.classes[n] = c.classes[n].map(poly => poly.map(p => encodeRing(p, ox, oy)))
      if (c.ids.length) body.buildingIds = c.ids
      const file = lod.lod + '/' + c.cx + '_' + c.cy + '.json', buf = Buffer.from(JSON.stringify(body) + '\n')
      files.set(TRACE + '/' + city.key + '/' + file, buf)
      const row = {cx: c.cx, cy: c.cy, file, sha256: sha(buf), bytes: buf.length, gzip: zlib.gzipSync(buf, {level: 9}).length, polygons: 0, rings: 0, vertices: 0, bbox: null}
      const back = JSON.parse(buf)
      for (const [n, polys] of Object.entries(back.classes)) for (const poly of polys) {
        const rings = poly.map(e => decodeRing(e, ox, oy))
        let net = 0
        rings.forEach((p, i) => {
          const a = area2(p)
          if (p.length < 6 || !a) zero++
          net += i ? -Math.abs(a) : Math.abs(a)
          row.vertices += p.length / 2; per[n].vertices += p.length / 2
        })
        if (!net) zero++
        const [x0, y0, x1, y1] = bboxOf(rings[0]), b = row.bbox
        row.bbox = b ? [Math.min(b[0], x0 * Q), Math.min(b[1], y0 * Q), Math.max(b[2], x1 * Q), Math.max(b[3], y1 * Q)] : [x0 * Q, y0 * Q, x1 * Q, y1 * Q]
        row.polygons++; row.rings += rings.length; per[n].polygons++
        fillPolygon(rings, ras[n], W, H)
      }
      for (const f of ['polygons', 'rings', 'vertices', 'bytes', 'gzip']) tot[f] += row[f]
      return row
    })
    for (const n of classes) Object.assign(fidelity[n][lod.lod], per[n], {iouVsTracedMask: r4(iou(ras[n], clean[n])), iouVsRawClassMask: r4(iou(ras[n], raw[n]))})
    if (ras.building) for (let i = 0; i < W * H; i++) if (disc[i] && ras.building[i]) discPx++
    manifestLods[lod.lod] = {dp: lod.dp, totals: tot, chunks: rows}
    log(city.key, lod.lod, 'written', tot.chunks, 'chunks', tot.vertices, 'vertices')
  })
  const everywhere = new Set([...written[0]].filter(l => written.every(s => s.has(l))))
  const pois = footprints(mask.badges, buildings, everywhere, W).map(([l, rimArc], k) => {
    const b = mask.badges[k], at = {n: b.n, poi: b.poi, cx: b.cx, cy: b.cy, r: b.r}
    if (rimArc >= RIM_MIN) return {...at, kind: 'building', footprint: l, rimArc, chunk: home.get(l).join('_')}
    const cx = Math.floor(b.cx / CHUNK_PX), cy = Math.floor(b.cy / CHUNK_PX)   // site ids follow the building ids
    return {...at, kind: 'site', footprint: buildings.n + 1 + k, rimArc, chunk: cx + '_' + cy, ring: encodeRing(discRing(b), cx * CHUNK_Q, cy * CHUNK_Q)}
  })
  const manifest = {
    city: city.name, key: city.key, size: [W, H], chunk_px: CHUNK_PX, grid: [nx, ny], q: Q,
    encoding: 'classes[name] = polygons, a polygon = outer ring then holes (even-odd), a ring = [x, y, dx, dy, ...] in units of q chart px, x y from the chunk origin ox oy; chart px origin top-left, y down; a poi of kind site carries its own ring, in the same codec from its chunk origin',
    classes, wholeClasses: WHOLE, buildingOverhangPx: overhang, buildings: buildings.n, lods: manifestLods, classStats: fidelity, pois
  }
  return {files, manifest, decoded, zero, discPx}
}

// ---------------------------------------------------------------- the whole run
function build(root, mosaics) {
  const masks = readJson(path.join(root, MASKS)), budget = readJson(path.join(root, BUDGET))
  const files = new Map(), cities = {}, res = {}
  for (const city of CITIES) {
    const [W, H] = masks[city.key].size
    const t = traceCity(city, mosaics[city.key], W, H, masks[city.key], budget)
    res[city.key] = t
    for (const [f, b] of t.files) files.set(f, b)
    const file = TRACE + '/' + city.key + '/manifest.json', buf = Buffer.from(text(t.manifest))
    files.set(file, buf)
    const chunks = {}
    for (const l of Object.values(t.manifest.lods)) for (const c of l.chunks) chunks[c.file] = c.sha256
    cities[city.key] = {city: city.name, size: [W, H], manifest: {file, sha256: sha(buf)}, decode: t.decoded, chunks}
  }
  const inputs = {}
  for (const f of [MASKS, BUDGET]) inputs[f] = sha(fs.readFileSync(path.join(root, f)))
  files.set(DM, Buffer.from(text({tool: 'tools/anchor-trace.js', chunk_px: CHUNK_PX, q: Q, lods: LODS, inputs, cities})))
  return {files, res}
}
function metrics(res) {
  const all = Object.values(res), of = (key, cls, lod, what) => res[key].manifest.classStats[cls][lod]['iouVs' + what]
  const stood = all.flatMap(t => t.manifest.pois.filter(p => poiStands(t, p)))
  return {
    decode: {
      mosaic_sha_mismatch: all.filter(t => !t.decoded.mosaicMatches).length,
      building_count_rel_delta: Math.max(...all.map(t => t.decoded.buildingCountRelDeltaPct)),
      class_fraction_delta: Math.max(...all.map(t => t.decoded.classFractionDeltaPt))
    },
    epeshu: {
      building_iouVsTracedMask_dp0_5: of('epeshu', 'building', 'dp0_5', 'TracedMask'), building_iouVsTracedMask_dp1: of('epeshu', 'building', 'dp1', 'TracedMask'),
      building_iouVsRawClassMask_dp0_5: of('epeshu', 'building', 'dp0_5', 'RawClassMask'), water_iouVsRawClassMask: of('epeshu', 'water', 'dp1', 'RawClassMask')
    },
    summarch: {building_iouVsTracedMask_dp1: of('summarch', 'building', 'dp1', 'TracedMask'), wall_iouVsTracedMask: of('summarch', 'wall', 'dp1', 'TracedMask')},
    water_coast_iouVsTracedMask: Math.min(...CITIES.map(c => of(c.key, 'water', 'dp1', 'TracedMask'))),
    zero_area_polygons: all.reduce((s, t) => s + t.zero, 0),
    building_px_in_badge_discs: all.reduce((s, t) => s + t.discPx, 0),
    pois_with_footprint: stood.length,
    pois_building: stood.filter(p => p.kind === 'building').length
  }
}
function chunkFiles(root) {   // the chunk files on disk, repo-relative
  const out = []
  for (const c of CITIES) for (const l of LODS) {
    const d = TRACE + '/' + c.key + '/' + l.lod
    if (fs.existsSync(path.join(root, d))) for (const f of fs.readdirSync(path.join(root, d))) if (/^\d+_\d+\.json$/.test(f)) out.push(d + '/' + f)
  }
  return out
}
function writeAll(root, files) {
  for (const f of chunkFiles(root)) if (!files.has(f)) fs.unlinkSync(path.join(root, f))
  for (const [f, b] of files) { const p = path.join(root, f); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, b) }
}
// paths where the tree under root differs from a run's files (a missing, changed or unlisted file)
function differing(root, files) {
  const out = []
  for (const [f, b] of files) { const p = path.join(root, f); if (!fs.existsSync(p) || !fs.readFileSync(p).equals(b)) out.push(f) }
  for (const f of chunkFiles(root)) if (!files.has(f)) out.push(f)
  return out
}
function recorded(root) {   // chunk_px as dm.json records it, and the chunk files that lack the sha it records
  try {
    const dm = readJson(path.join(root, DM)), bad = []
    for (const [key, c] of Object.entries(dm.cities)) for (const [f, s] of [['manifest.json', c.manifest.sha256], ...Object.entries(c.chunks)]) {
      const p = path.join(root, TRACE, key, f)
      if (!fs.existsSync(p) || sha(fs.readFileSync(p)) !== s) bad.push(TRACE + '/' + key + '/' + f)
    }
    return {chunk_px: dm.chunk_px, bad}
  } catch (e) { return {chunk_px: null, bad: [DM]} }
}

async function check() {
  const mosaics = await decode(REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-trace-'))
  try {
    const second = new Promise(resolve => {
      const ch = cp.spawn(process.execPath, [__filename, '--write', '--out', tmp], {stdio: ['ignore', 'ignore', 'inherit']})
      ch.on('error', () => resolve(-1)); ch.on('exit', resolve)
    })
    const {files, res} = build(REPO, mosaics)
    const code = await second
    if (code !== 0) throw new Error('the second run failed (' + code + ')')
    const rec = recorded(REPO), stale = [...new Set([...differing(REPO, files), ...rec.bad])].sort()
    const out = {trace_check_two_runs_differ: differing(tmp, files).length, ...metrics(res), chunk_px: rec.chunk_px, stale_outputs: stale.length}
    const get = k => k.split('.').reduce((o, p) => o == null ? o : o[p], out)
    out.failing = GATES.filter(([k, op, v]) => { const x = get(k); return !(typeof x === 'number' && (op === '==' ? x === v : op === '<=' ? x <= v : x >= v)) }).map(g => g[0])
    if (stale.length) { out.failing.push('stale_outputs'); log('stale or unlisted:', stale.slice(0, 10).join(' ')) }
    process.stdout.write(text(out))
    return out.failing.length ? 1 : 0
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
}

// ---------------------------------------------------------------- self-test
async function selfTest() {
  const bad = [], ok = (name, cond, got) => { if (!cond) bad.push(name + (got === undefined ? '' : ' got ' + JSON.stringify(got))) }
  const grid = (W, H, rects) => { const m = new Uint8Array(W * H); for (const [x, y, w, h, v] of rects) for (let j = y; j < y + h; j++) m.fill(v === undefined ? 1 : v, j * W + x, j * W + x + w); return m }
  // a block with a hole and an island in it, two diagonal neighbours, a bar: the unsimplified rings re-rasterise exactly
  const m = grid(40, 30, [[2, 2, 16, 16], [5, 5, 10, 10, 0], [7, 7, 5, 5], [20, 2, 4, 4], [24, 6, 4, 4], [30, 10, 8, 2]])
  const lab = label(m, 40, 30), rings = trace(lab.L, 40, 30), back = new Uint8Array(40 * 30)
  ok('components', lab.n === 5, lab.n)
  ok('rings', rings.length === 6 && rings.filter(r => area2(r.p) > 0).length === 5, rings.length)
  for (let l = 1; l <= lab.n; l++) fillPolygon(rings.filter(r => r.l === l).sort((a, b) => area2(b.p) - area2(a.p)).map(r => r.p), back, 40, 30)
  ok('raster round trip', iou(back, m) === 1, iou(back, m))
  const stair = [0, 0, 40, 0, 40, 40, 22, 40, 22, 41, 20, 41, 20, 40, 0, 40]
  ok('simplify drops a notch inside the tolerance', simplify(stair, 2).length === 8, simplify(stair, 2))
  ok('simplify keeps it outside', simplify(stair, 0.5).length > 8)
  const sq = [[1000, 100, 1100, 100, 1100, 200, 1000, 200], [1010, 110, 1010, 190, 1090, 190, 1090, 110]]
  const cut = clipPolygon(sq, 2, 2)
  ok('clip keeps the area', cut.length === 2 && cut.reduce((s, c) => s + c[2].reduce((t, p) => t + area2(p), 0), 0) === area2(sq[0]) + area2(sq[1]), cut)
  ok('clip drops a chunk inside a hole', clipPolygon([[0, 0, 3000, 0, 3000, 3000, 0, 3000], [900, 900, 900, 2100, 2100, 2100, 2100, 900]], 3, 3).length === 8)
  ok('delta codec', JSON.stringify(decodeRing(encodeRing(stair, 1024, 0), 1024, 0)) === JSON.stringify(stair))
  const d = edt(grid(9, 7, [[1, 1, 1, 1]]), 9, 7)
  ok('distance transform', d.d2[5 * 9 + 6] === 41 && d.near[5 * 9 + 6] === 10, [d.d2[51], d.near[51]])

  // two synthetic charts through the whole run, twice, in a temp tree
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-trace-self-'))
  try {
    const real = readJson(path.join(REPO, BUDGET)), W = 700, H = 600
    const budget = {inputs: {}, semanticClasses: {}, buildingCount: {}}, masks = {}, truth = {}
    for (const city of CITIES) {
      const pal = real.semanticClasses[city.name].centroidsRGB, names = Object.keys(pal)
      const img = new Uint8Array(W * H).fill(names.indexOf('ground'))
      const rect = (x, y, w, h, n) => { for (let j = y; j < y + h; j++) img.fill(names.indexOf(n), j * W + x, j * W + x + w) }
      rect(0, 450, 700, 100, city.water)
      // the last roof and the two short ink bars run up against the legend box and the second badge
      rect(455, 336, 100, 48, 'roof')   // a great house wrapping the third badge, its area centroid well off the disc
      // the third and fourth roofs only graze the first badge's rim: together they hold enough of it, neither alone does
      for (const [x, y, w, h] of [[500, 100, 40, 30], [300, 200, 30, 30], [396, 95, 20, 10], [344, 95, 20, 10], [600, 300, 20, 20], [540, 150, 20, 20]]) rect(x, y, w, h, 'roof')
      rect(310, 210, 8, 8, 'ground')
      if (city.olive) { rect(0, 0, 260, 250, 'olive'); rect(640, 40, 20, 20, 'olive'); rect(360, 60, 40, 60, 'badge') }
      if (city.wall) { rect(40, 300, 600, 14, 'ink'); rect(660, 20, 30, 30, 'ink'); rect(520, 130, 80, 12, 'ink'); rect(168, 394, 60, 12, 'ink') }
      const rgba = Buffer.alloc(256 * 256 * 4), rgb = Buffer.alloc(W * H * 3)
      for (let i = 0; i < W * H; i++) rgb.set(pal[names[img[i]]], i * 3)
      for (let tx = 0; tx < 3; tx++) for (let ty = 0; ty < 3; ty++) {
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
          const u = tx * 256 + x, v = ty * 256 + y, o = (y * 256 + x) * 4
          rgba.set(u < W && v < H ? pal[names[img[v * W + u]]] : [0, 0, 0], o); rgba[o + 3] = 255
        }
        const f = path.join(root, 'maps-site/charts', city.key, '3', String(tx), ty + '.jpg')
        fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, M.pngEncode({w: 256, h: 256, data: rgba}))
      }
      truth[city.key] = rgb
      const fraction = {}
      names.forEach((n, v) => { fraction[n] = img.reduce((s, x) => s + (x === v), 0) / (W * H) * 100 })
      budget.inputs[city.name] = {mosaicPixelSha256: sha(rgb)}
      budget.semanticClasses[city.name] = {centroidsRGB: pal, pixelFractionPct: fraction}
      budget.buildingCount[city.name] = {conn4: {6: 7}}
      masks[city.key] = {size: [W, H], legend: {x0: 560, y0: 120, x1: 690, y1: 200}, badges: [{n: 1, poi: 'first', cx: 380, cy: 100, r: 20}, {n: 2, poi: 'second', cx: 150, cy: 400, r: 20}, {n: 3, poi: 'third', cx: 480, cy: 360, r: 20}]}
    }
    for (const [f, v] of [[MASKS, masks], [BUDGET, budget]]) { fs.mkdirSync(path.dirname(path.join(root, f)), {recursive: true}); fs.writeFileSync(path.join(root, f), text(v)) }
    const mosaics = await decode(root)
    for (const c of CITIES) ok('decode ' + c.key, mosaics[c.key].equals(truth[c.key]))
    const a = build(root, mosaics), b = build(root, mosaics)
    ok('two runs equal', a.files.size === b.files.size && [...a.files].every(([f, v]) => b.files.get(f) && b.files.get(f).equals(v)))
    writeAll(root, a.files)
    ok('written tree matches', !differing(root, a.files).length && !recorded(root).bad.length)
    const x = metrics(a.res)
    ok('decode anchors', x.decode.mosaic_sha_mismatch === 0 && x.decode.building_count_rel_delta === 0 && x.decode.class_fraction_delta === 0, x.decode)
    ok('fidelity', x.epeshu.building_iouVsTracedMask_dp0_5 > 0.99 && x.summarch.building_iouVsTracedMask_dp1 > 0.99 && x.water_coast_iouVsTracedMask > 0.99 && x.summarch.wall_iouVsTracedMask > 0.99, x)
    ok('no roof under a disc', x.building_px_in_badge_discs === 0 && x.zero_area_polygons === 0, x)
    const [grazed, far, under] = a.res.epeshu.manifest.pois
    ok('footprints', x.pois_with_footprint === 6 && x.pois_building === 2, [x.pois_with_footprint, x.pois_building])
    ok('rim share decides', grazed.kind === 'site' && grazed.rimArc > 0 && grazed.rimArc < RIM_MIN && far.kind === 'site' && far.rimArc === 0 && under.kind === 'building' && under.rimArc === RIM_SAMPLES, a.res.epeshu.manifest.pois)
    const houses = []
    for (const [f, buf] of a.res.epeshu.files) if (f.includes('/dp1/')) { const c = JSON.parse(buf); for (const id of c.buildingIds || []) houses.push([c.cx + '_' + c.cy, id]) }
    const claim = (p, [chunk, footprint]) => poiStands(a.res.epeshu, {...p, kind: 'building', chunk, footprint})
    ok('no neighbour, grazing or far, stands as a footprint', houses.length === 7 && !houses.some(h => claim(grazed, h) || claim(far, h)), houses)
    const bare = {}
    for (const c of CITIES) {
      const pal = budget.semanticClasses[c.name].centroidsRGB, m = bare[c.key] = Buffer.from(mosaics[c.key])
      for (let i = 0; i < m.length; i += 3) if (pal[c.roof].every((v, k) => m[i + k] === v)) m.set(pal.ground, i)
    }
    const none = metrics(build(root, bare).res)
    ok('a chart with no buildings has only sites', none.pois_building === 0 && none.pois_with_footprint === 6, [none.pois_building, none.pois_with_footprint])
    for (const c of CITIES) for (const l of LODS) for (const cls of ['field', 'wall', 'building']) {
      const ras = new Uint8Array(W * H), m = masks[c.key], hidden = discMask(m.badges, W, H, 0)
      for (let y = m.legend.y0; y < m.legend.y1; y++) hidden.fill(1, y * W + m.legend.x0, y * W + m.legend.x1)
      for (const [f, buf] of a.res[c.key].files) if (f.includes('/' + l.lod + '/')) {
        const body = JSON.parse(buf)
        for (const poly of body.classes[cls] || []) fillPolygon(poly.map(e => decodeRing(e, body.cx * CHUNK_Q, body.cy * CHUNK_Q)), ras, W, H)
      }
      const px = ras.reduce((s, v, i) => s + (v & hidden[i]), 0)
      ok('nothing invented under a mask: ' + c.key + ' ' + l.lod + ' ' + cls, px === 0, px)
    }
    ok('classes', a.res.epeshu.manifest.classes.join() === 'ground,hinterland,field,water,tree,building' && a.res.summarch.manifest.classes.join() === 'ground,field,water,wall,building')
    const wall = a.res.summarch.manifest.classStats.wall.dp1.polygons
    ok('wall: the long bar is cut in two on the grid; the blot and the two short bars are three more', wall === 5, wall)
    const chunk = [...a.files.keys()].find(f => f.endsWith('/dp1/0_0.json'))
    fs.appendFileSync(path.join(root, chunk), ' ')
    fs.writeFileSync(path.join(root, TRACE, 'epeshu/dp1/9_9.json'), '{}\n')
    ok('a changed and an unlisted chunk are seen', differing(root, a.files).length === 2 && recorded(root).bad.length === 1, differing(root, a.files))
    writeAll(root, a.files)
    ok('rewrite removes the unlisted chunk', !differing(root, a.files).length)
  } finally { fs.rmSync(root, {recursive: true, force: true}) }
  process.stdout.write(text({pass: !bad.length, failing: bad}))
  return bad.length ? 1 : 0
}

async function main() {
  const a = process.argv.slice(2)
  if (a.length === 1 && a[0] === '--check') return check()
  if (a.length === 1 && a[0] === '--self-test') return selfTest()
  if (a[0] === '--write' && (a.length === 1 || (a.length === 3 && a[1] === '--out'))) {
    const {files} = build(REPO, await decode(REPO)), out = a[2] ? path.resolve(a[2]) : REPO
    writeAll(out, files)
    log('wrote', files.size, 'files')
    return 0
  }
  log('usage: node tools/anchor-trace.js --write [--out DIR] | --check | --self-test')
  return 2
}
if (require.main === module) main().then(c => { process.exitCode = c })
module.exports = {build, metrics, writeAll}
