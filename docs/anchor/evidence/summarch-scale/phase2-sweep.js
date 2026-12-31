// Phase 2: Summarch scale sweep, s = 0.70..1.30 of today's footprint box, ring-held and free (adaptiveFit) translation fits.
// Generalizes heldFitAt / fitAt (tools/anchor-measure.js) to Summarch; the score and the reported chamfer are the tool's own.
// The score's nearest-point lookup is the tool's grid.nearest restricted to a per-cell candidate superset: the same min of the
// same Math.hypot values, so every score (and so every argmin and tie-break) is bit-identical, only faster.
'use strict'
const fs = require('fs'), path = require('path')
const {loadTool, OUT} = require('./load-tool.js')
const X = loadTool()
const I = JSON.parse(fs.readFileSync(path.join(OUT, 'inputs.json')))
const art = {w: I.app_site.w, h: I.app_site.h, coast: I.dump.coast}   // the app's cityReg w, h (the overlay's own size), as sheetBox uses art.w, art.h
const a = {x: I.static.anchor[0], y: I.static.anchor[1]}, footR = I.static.footR, rec = I.static.rec, ring = I.ring
const printPts = I.dump.print, G = X.grid(printPts, 4)
const SS = process.env.SWEEP_S ? process.env.SWEEP_S.split(',').map(Number) : Array.from({length: 13}, (_, i) => (70 + 5 * i) / 100)   // SWEEP_S: extra scales, outside the asked range
const box = (s, dx, dy) => X.boxAt(a.x + dx, a.y + dy, s * footR * (rec.s || 1), art.w, art.h)
const todayBox = box(1, rec.dx, rec.dy)

// exact nearest via candidate cells (c = 0.25 atlas px): any nearest of a point in the cell lies within D(m) + 2h of its centre m
const C = 0.25, H = C * Math.SQRT2 / 2, cells = new Map()
function nearest(p) {
  const i = Math.floor(p[0] / C), j = Math.floor(p[1] / C), k = i * 100003 + j
  let cand = cells.get(k)
  if (!cand) { const m = [(i + 0.5) * C, (j + 0.5) * C]; cand = G.within(m, G.nearest(m) + 2 * H + 1e-9); cells.set(k, cand) }
  let best = Infinity
  for (const q of cand) best = Math.min(best, Math.hypot(q[0] - p[0], q[1] - p[1]))
  return best
}
const scorer = s => { const base = X.placeUV(art.coast, box(s, 0, 0)); return (dx, dy) => base.reduce((sum, p) => { const d = nearest([p[0] + dx, p[1] + dy]); return sum + d * d }, 0) }
const cham = b => X.chamfer(X.placeUV(art.coast, b), printPts, b)
const flat = c => ({a2p: {rms: c.art_to_print.rms, p95: c.art_to_print.p95, max: c.art_to_print.max, n: c.art_to_print.n}, p2a: {rms: c.print_to_art.rms, p95: c.print_to_art.p95, max: c.print_to_art.max, n: c.print_to_art.n}})
const edgesMove = b => { const d = b.map((v, i) => X.r4(v - todayBox[i])); return {dx0: d[0], dy0: d[1], dx1: d[2], dy1: d[3], max_abs: Math.max(...d.map(Math.abs))} }
// the art's building-mass centroid (the record's ring tie point, city-registration "how") and the box centre, from the ring
const TIE = [1440 / 3072, 1443 / 2859]
const fromRing = b => { const t = X.placeUV([TIE], b)[0], c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return {centre: X.r4(Math.hypot(c[0] - ring[0], c[1] - ring[1])), tie: X.r4(Math.hypot(t[0] - ring[0], t[1] - ring[1]))} }

function held(s, score) {   // heldFitAt for Summarch: the anchor point (chart centre) inside the printed ◉ disc, r 5 about the ring
  const inside = (dx, dy) => Math.hypot(a.x + dx - ring[0], a.y + dy - ring[1]) <= X.RING_HOLD_R
  const R = Math.ceil(X.RING_HOLD_R) + 1
  let best = null, n = 0
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
    if (!inside(dx, dy)) continue
    n++
    const v = score(dx, dy), near = Math.abs(dx) + Math.abs(dy)
    if (!best || v < best.v || (v === best.v && near < best.near)) best = {v, dx, dy, near}
  }
  const on_limit = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => !inside(best.dx + x, best.dy + y) && score(best.dx + x, best.dy + y) < best.v)
  return {dx: best.dx, dy: best.dy, edge_hit: false, on_limit, moves_scored: n}
}
const rows = []
for (const s of SS) {
  const score = scorer(s)
  const h = held(s, score), hb = box(s, h.dx, h.dy)
  const f = X.adaptiveFit(score), fb = box(s, f.dx, f.dy)
  const tb = box(s, rec.dx, rec.dy)
  rows.push({s,
    held: {dx: h.dx, dy: h.dy, edge_hit: h.edge_hit, on_limit: h.on_limit, moves_scored: h.moves_scored, box: hb.map(X.r4), ...flat(cham(hb)), edges_vs_today: edgesMove(hb), from_ring: fromRing(hb)},
    free: {dx: f.dx, dy: f.dy, edge_hit: f.edge_hit, edge_sides: f.edge_sides, grid: f.grid, box: fb.map(X.r4), ...flat(cham(fb)), edges_vs_today: edgesMove(fb), from_ring: fromRing(fb)},
    today_centre: {dx: rec.dx, dy: rec.dy, box: tb.map(X.r4), ...flat(cham(tb))}})
  process.stderr.write('s ' + s.toFixed(2) + ' held ' + h.dx + ',' + h.dy + ' ' + rows[rows.length - 1].held.a2p.rms + ' | free ' + f.dx + ',' + f.dy + ' ' + rows[rows.length - 1].free.a2p.rms + (f.edge_hit ? ' EDGE ' + f.edge_sides.join('') : '') + '\n')
}
const lowest = k => rows.reduce((b, r) => r[k].a2p.rms < b[k].a2p.rms ? r : b)
const doc = {frame: 'atlas px, y down; dx east, dy south of the raw anchor ' + a.x + ', ' + a.y + ' (the chart centre); s = share of today\'s footprint box (footR 14 x record s 1)',
  anchor: [a.x, a.y], ring: ring, ring_hold_r: X.RING_HOLD_R, print_shore: I.print.shore, print_points: printPts.length, art_coast_points: art.coast.length,
  art_size: [art.w, art.h], today: {dx: rec.dx, dy: rec.dy, box: todayBox.map(X.r4), ...flat(cham(todayBox))},
  a3_placement: (b => ({dx: 0, dy: 0, box: b.map(X.r4), ...flat(cham(b))}))(box(1, 0, 0)),
  deferred_row: {a2p_rms: 9.34, p2a_rms: 9.25},
  best: {held: lowest('held').s, free: lowest('free').s}, rows}
fs.writeFileSync(path.join(OUT, process.env.SWEEP_S ? 'sweep-extra.json' : 'sweep.json'), JSON.stringify(doc, null, 1) + '\n')
console.log(JSON.stringify({best: doc.best, today: doc.today, a3: doc.a3_placement}, null, 1))
