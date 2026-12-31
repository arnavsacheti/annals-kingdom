#!/usr/bin/env node
// roads-check.js: the independent checker for the traced road network and the census second pass.
// Written from docs/roads/plan.md sections 3-5 and the digest (docs/research/roads-and-census.md, C31/C32),
// never from the tracer's or the census writer's code. Node built-ins only; the browser modes borrow
// tools/mobile-capture.js for the server, the browser and the sim/atlas pages. Writes nothing in the repo.
//
//   node tools/roads-check.js --roads [--eval-file F]
//   node tools/roads-check.js --sunroad --ways FILE
//   node tools/roads-check.js --census-table
//   node tools/roads-check.js --census --phase census|3c [--before-root DIR]
//   node tools/roads-check.js --lazy-probe --phase pre-a6|a6 --cdn-dir D [--profiles a,b]
//   node tools/roads-check.js --census-resolve --names census|3c --cdn-dir D [--profiles a]
//   node tools/roads-check.js --week-roundtrip --cdn-dir D [--profiles a,b]
//   node tools/roads-check.js --name-proof --before-root DIR --after-root DIR --from S --to S --cdn-dir D [--captures B,A] [--profiles a,b]
//   node tools/roads-check.js --self-test
// One JSON object on stdout. Exit 0: every key holds; 1: a key fails; 2: usage or infrastructure error (and "no week card").
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto')

const REPO = path.resolve(__dirname, '..')
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const at = (rel, root) => path.resolve(root || REPO, rel)
const readText = (rel, root) => fs.readFileSync(at(rel, root), 'utf8')
const readJson = (rel, root) => JSON.parse(readText(rel, root))
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()   // the atlas's own name fold
const r2 = v => Math.round(v * 100) / 100
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const sorted = a => [...a].sort()
const sameSet = (a, b) => same(sorted(a), sorted(b))
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---------------------------------------------------------------- facts typed from the digest, never from a tool
const FRAME = [4390, 2188], LEGEND = [30, 1730, 915, 2160]   // F9: x0, y0, x1, y1
const U09_PROBES = [[1239.75, 1438.5], [1440.5, 1460.5], [1523, 1489.5], [1566.9, 1540.6]]   // sheet-spec U09
const F19_ADDS = {r009: 'Ernbury', r029: 'Herītor', r028: 'Ūgdon', r040: 'Mūmakon', r046: 'Tōron', r073: 'Hauk', r077: 'Tolēmi', r079: 'Therel', r100: 'Nīs', r102: 'Rhelbe', r106: 'Guzhub', r125: 'Tasta', r128: 'Nhandar', r136: 'Hemer', r145: 'Krot', r153: 'Auloron', r154: 'Mānūs', r161: 'Rābamīth'}
const F20_MARKERS = ['r110', 'r111', 'r113', 'r114', 'r116', 'r118', 'r120', 'r122', 'r127', 'r130', 'r135', 'r141', 'r146', 'r148', 'r159', 'r157']
const F21_MOVES = ['r042', 'r039', 'r026', 'r038', 'r030']
const RENAMES = {'Mīth Mirdānak': 'Mīth Mīrdak', 'Ilongazoro': 'Ilongazor', 'Phumkha': 'Phumkhar', 'Netho': 'Neth', 'Bēgroth Amar': 'Bēgrokh Amar'}, REMOVALS = ['Ūmak-nūs-Ion'], KEEPS = ['Sjefenhold', 'Kolens']
const SUN_NAME = 'Road that Walks with the Sun'
const ROAD_ROW = ' ⋯ Roads of the chart'

// ---------------------------------------------------------------- a report is a list of keys, each with a value and a verdict
function report() {
  const vals = {}, failing = []
  return {
    add(key, value, ok) { vals[key] = value; if (!ok) failing.push(key) },
    run(key, fn) { try { const [v, ok] = fn(); this.add(key, v, ok) } catch (e) { this.add(key, 'error: ' + String(e.message).slice(0, 160), false) } },
    failed: k => failing.includes(k),
    out(mode, extra) { return {mode, pass: failing.length === 0, failing, ...extra, ...vals} }
  }
}

// ---------------------------------------------------------------- geometry
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1])
}
const segsOf = lines => lines.flatMap(l => l.length === 1 ? [[l[0], l[0]]] : l.slice(1).map((b, i) => [l[i], b]))
const nearestSeg = (p, segs) => segs.reduce((m, s) => Math.min(m, segDist(p, s[0], s[1])), Infinity)
const nearestPt = (p, pts) => pts.reduce((m, q) => Math.min(m, dist(p, q)), Infinity)
function dense(line, h) {
  const out = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(dist(a, b) / h))
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
  }
  return out
}
const lineLen = l => l.slice(1).reduce((s, b, i) => s + dist(l[i], b), 0)
function quantile(vals, q) {   // linear interpolation between order statistics
  const s = [...vals].sort((a, b) => a - b), x = (s.length - 1) * q, i = Math.floor(x)
  return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (x - i)
}
const isPt = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])
const isLine = l => Array.isArray(l) && l.length > 0 && l.every(isPt)

// the last top-level "key" member of a JSON object's text (the one JSON.parse keeps): the member, its value, its comma
function memberText(text, key) {
  let depth = 0, tok = -1, str = '', from = -1, val = -1, comma = -1, found = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') {
      for (tok = i++; i < text.length && text[i] !== '"'; i++) if (text[i] === '\\') i++
      str = text.slice(tok, i + 1)
    } else if (ch === ':' && depth === 1 && JSON.parse(str) === key) { from = tok; val = i + 1 }
    else if (ch === '{' || ch === '[') depth++
    else if (val >= 0 && depth === 1 && (ch === ',' || ch === '}')) {
      const value = text.slice(val, i).trim()
      found = {member: text.slice(from, text.indexOf(value, val) + value.length), value, comma: ch === ',' || comma >= 0 ? 1 : 0}
      val = -1
    }
    if (ch === '}' || ch === ']') depth--
    else if (ch === ',' && depth === 1) comma = i
  }
  return found
}

// ---------------------------------------------------------------- --roads (C31)
function roadInputs() {
  const chains = m => readJson('docs/research/roads-lab/m-' + m + '/chains.json')
  return {
    s65: readJson('docs/filigree/sheet-spec.json').sheet_one.draft.road.points,
    rings: readJson('docs/roads/rings.json').rings,
    matched: chains('matched').map(c => c.pts), morph: chains('morph').map(c => c.pts), spacing: chains('spacing').map(c => c.pts)
  }
}
function roadKeys(doc, raw, evalObj, inp) {
  const R = report()
  const old = Array.isArray(doc)   // the superseded file is a bare list of polylines
  const edges = old ? [] : doc.edges || [], nodes = old ? [] : doc.nodes || [], routes = old ? [] : doc.routes || []
  const route = id => routes.find(r => r && r.id === id)
  const coast = route('coast_road'), coastPts = coast && coast.pts || []
  const pieces = !coastPts.length ? [] : isLine(coastPts) ? [coastPts] : coastPts.filter(isLine)   // anything but one flat polyline is scored piece by piece and fails the format
  const edgeLines = edges.map(e => e.pts).filter(isLine)
  R.add('format', old ? 'bare polyline list' : 'graph', !old && edges.length > 0 && nodes.length > 0 && !!coast && isLine(coastPts) && edgeLines.length === edges.length)
  R.add('nodes', nodes.length, nodes.length === 81)
  R.add('edges', edges.length, edges.length === 75)
  const ids = edges.map(e => e.id), idSet = new Set(ids)
  R.add('duplicate_edge_ids', ids.length - idSet.size, ids.length > 0 && ids.length === idSet.size)
  const sun = route('sun_road'), sunIds = sun && sun.edges || []
  R.add('sun_road_edges', sunIds.length, sunIds.length === 44 && new Set(sunIds).size === 44 && sunIds.every(i => idSet.has(i)))
  R.run('sun_road_connected', () => {
    const parent = new Map(), find = x => { while (parent.get(x) !== x) x = parent.get(x); return x }
    for (const id of sunIds) { const e = edges.find(q => q.id === id); for (const n of [e.a, e.b]) if (!parent.has(n)) parent.set(n, n); parent.set(find(e.a), find(e.b)) }
    const parts = new Set([...parent.keys()].map(find)).size
    return [parts, parts === 1]
  })
  R.run('east_west_road_edges', () => { const l = route('east_west_road').edges; return [l.length, l.length > 0 && l.every(i => idSet.has(i))] })

  const all = old ? doc.filter(isLine).flat() : [...edgeLines.flat(), ...pieces.flat(), ...routes.filter(r => r.id !== 'coast_road' && isLine(r.pts)).flatMap(r => r.pts), ...nodes.map(n => [n.x, n.y])]
  const outFrame = all.filter(p => !(isPt(p) && p[0] >= 0 && p[0] <= FRAME[0] && p[1] >= 0 && p[1] <= FRAME[1])).length
  const legend = all.filter(p => p[0] >= LEGEND[0] && p[0] <= LEGEND[2] && p[1] >= LEGEND[1] && p[1] <= LEGEND[3]).length
  R.add('vertices_out_of_frame', outFrame, all.length > 0 && outFrame === 0)
  R.add('vertices_in_legend_box', legend, all.length > 0 && legend === 0)
  R.run('pts_over_1_decimal', () => {
    const n = [...edgeLines.flat(), ...pieces.flat()].flat().filter(v => Math.abs(v * 10 - Math.round(v * 10)) > 1e-6).length
    return [n, edgeLines.length > 0 && n === 0]
  })
  R.run('edge_ends_off_node', () => {
    const N = new Map(nodes.map(n => [n.id, [n.x, n.y]]))
    const bad = edges.filter(e => {
      const a = N.get(e.a), b = N.get(e.b), p = e.pts[0], q = e.pts[e.pts.length - 1]
      return !a || !b || !((dist(p, a) <= 1 && dist(q, b) <= 1) || (dist(p, b) <= 1 && dist(q, a) <= 1))
    }).length
    return [bad, edges.length > 0 && bad === 0]
  })

  const V = inp.s65, vSegs = segsOf([V]), cSegs = segsOf(pieces)
  R.add('coast_road_vertices', pieces.flat().length, pieces.flat().length >= 10)
  R.run('coast_u09_probe_max', () => { const d = U09_PROBES.map(p => r2(nearestSeg(p, cSegs))); return [d, cSegs.length > 0 && d.every(v => v <= 6)] })
  R.run('coast_s65_within6', () => { const n = V.filter(p => nearestSeg(p, cSegs) <= 6).length; return [n, V.length === 72 && n >= 70] })
  R.run('coast_endpoint_dist', () => {
    const f = pieces.flat(), d = [r2(dist(f[0], V[0])), r2(dist(f[f.length - 1], V[V.length - 1]))]
    return [d, d.every(v => v <= 2)]
  })
  R.run('coast_reverse_max', () => {
    let max = 0
    for (const l of pieces) for (const p of dense(l, 0.5)) max = Math.max(max, nearestSeg(p, vSegs))
    return [r2(max), pieces.length > 0 && max <= 6]
  })

  // bridges: [i, len, cause] over the written segment [pts[i], pts[i+1]]
  const bridges = edges.flatMap(e => (e.bridges || []).map(b => ({e, b, i: b[0], len: b[1], cause: b[2]})))
  const valid = x => Number.isInteger(x.i) && x.i >= 0 && Array.isArray(x.e.pts) && x.i < x.e.pts.length - 1 && Number.isFinite(x.len) && x.len <= 60 && ['label', 'ring', 'gap'].includes(x.cause)
  const invalid = bridges.filter(x => !valid(x)).length
  R.add('bridges_invalid', invalid, bridges.length > 0 && invalid === 0)
  const bmax = bridges.reduce((m, x) => Math.max(m, x.len), 0)
  R.add('bridge_max', bmax, bridges.length > 0 && bmax <= 60)
  R.run('coast_route_bridge_max', () => {
    let max = (coast.bridges || []).reduce((m, b) => Math.max(m, b[1]), 0)
    for (const x of bridges) {
      const a = x.e.pts[x.i], b = x.e.pts[x.i + 1]
      if (a && b && nearestSeg([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cSegs) <= 2) max = Math.max(max, x.len)
    }
    return [max, cSegs.length > 0 && max <= 30]
  })
  // every raw-chain step over 6 px (the committed lab spacing chains) has a listed bridge of its length on the segment that holds it
  R.run('raw_steps_unlisted', () => {
    const B = bridges.filter(valid)
    let n = 0, steps = 0
    for (const c of inp.spacing) for (let k = 1; k < c.length; k++) {
      const len = dist(c[k - 1], c[k]); if (len <= 6) continue
      steps++
      const mid = [(c[k - 1][0] + c[k][0]) / 2, (c[k - 1][1] + c[k][1]) / 2]
      if (!B.some(x => Math.abs(x.len - len) <= 0.5 && segDist(mid, x.e.pts[x.i], x.e.pts[x.i + 1]) <= 1.5)) n++
    }
    return [n, steps > 0 && n === 0]
  })
  R.run('observed_share', () => {
    const len = edges.map(e => lineLen(e.pts)), L = len.reduce((a, b) => a + b, 0)
    const conf = edges.reduce((s, e, i) => s + e.conf * len[i], 0) / L, listed = 1 - bridges.reduce((s, x) => s + x.len, 0) / L
    const v = Math.min(conf, listed)
    return [+v.toFixed(3), L > 0 && bridges.length > 0 && v >= 0.8]
  })
  const EV = [['unlisted_raw_steps_over6', v => v === 0], ['unchained_runs_ge4', v => v === 0], ['reversals_over_130deg', v => v === 0], ['solid_share', v => v <= 0.02], ['solid_longest_px', v => v <= 10]]
  for (const [k, ok] of EV) { const v = evalObj ? evalObj[k] : undefined; R.add(k, typeof v === 'number' ? v : 'not_scored', typeof v === 'number' && ok(v)) }

  const meta = !old && doc._meta || {}
  const dots = meta.counts && meta.counts.dots
  R.add('dots', dots === undefined ? null : dots, dots >= 2300)
  const rn = nodes.filter(n => /^r\d{3}$/.test(n.id))
  R.add('ring_nodes', rn.length, rn.length >= 75)
  R.run('ring_nodes_off_ring', () => {
    const G = new Map(inp.rings.map(r => [r.id, [r.x, r.y]]))
    const n = rn.filter(q => !G.has(q.id) || dist(G.get(q.id), [q.x, q.y]) > 6).length
    return [n, rn.length > 0 && n === 0]
  })
  for (const [k, floor] of [['matched', 0.95], ['morph', 0.98]]) R.run('crosscheck_' + k, () => {
    const segs = segsOf(edgeLines)
    let inside = 0, tot = 0
    for (const c of inp[k]) for (const p of dense(c, 0.5)) { tot++; if (nearestSeg(p, segs) <= 3) inside++ }
    const v = inside / tot
    return [+v.toFixed(3), segs.length > 0 && v >= floor]
  })
  // sizes are of the bytes on disk, so a file that is not compact pays for its whitespace
  const mt = old ? null : memberText(raw.toString('utf8'), '_meta')
  R.run('bytes_without_meta', () => { const n = raw.length - (mt ? Buffer.byteLength(mt.member) + mt.comma : 0); return [n, !old && n <= 38500] })
  R.run('meta_bytes', () => { const n = mt ? Buffer.byteLength(mt.value) : null; return [n, n !== null && n <= 2560] })
  R.run('gzip_bytes', () => { const n = zlib.gzipSync(raw, {level: 9}).length; return [n, !old && n <= 13000] })
  R.add('east_west_audit', meta.east_west_audit ? 'present' : 'absent', !!meta.east_west_audit)
  return R
}

// ---------------------------------------------------------------- --sunroad (the stand-in check, sunroad_indep)
function sunKeys(ways, inp) {
  const R = report()
  const way = Array.isArray(ways) ? ways.find(w => w && w.name === SUN_NAME) : ways
  if (!way || !isLine(way.pts)) { R.add('sun_road', 'absent', false); return R }
  R.add('sun_road_vertices', way.pts.length, true)
  const every2 = dense(way.pts, 2)
  for (const k of ['matched', 'morph']) {
    const dots = inp[k].flat(), d = every2.map(p => nearestPt(p, dots))
    const med = r2(quantile(d, 0.5)), p95 = r2(quantile(d, 0.95)), w3 = +(d.filter(v => v <= 3).length / d.length).toFixed(3)
    R.add(k + '_median', med, med <= 2)
    R.add(k + '_p95', p95, p95 <= 8)
    R.add(k + '_within3', w3, w3 >= 0.8)
  }
  const segs = segsOf([way.pts])
  const n = inp.s65.filter(p => nearestSeg(p, segs) <= 6).length
  R.add('s65_within6', n, n === 72)
  R.run('towns', () => {
    const G = new Map(inp.lab.map(r => [r.id, [r.x, r.y]]))
    const ringAt = name => { const a = inp.anchors[name]; return [...G].sort((p, q) => dist(p[1], [a.atlasX, a.atlasY]) - dist(q[1], [a.atlasX, a.atlasY]))[0][1] }
    const t = {'Drāmūz': G.get('r152'), Lepon: G.get('r104'), 'Epēshu': G.get('r101'), Tamaron: ringAt('Tamaron'), Cyrikon: ringAt('Cyrikon')}
    const d = Object.fromEntries(Object.entries(t).map(([k, p]) => [k, r2(nearestSeg(p, segs))]))
    return [d, Object.entries(d).every(([k, v]) => v <= (k === 'Drāmūz' ? 10 : 3))]
  })
  return R
}

// ---------------------------------------------------------------- --census-table (C32 records)
const ringsSha = rings => sha(JSON.stringify(rings))
function tableKeys(c, rings, anchors, labUnfound) {
  const R = report()
  const rows = c.rings || [], pts = c.points || [], byId = new Map(rows.map(r => [r.ring, r]))
  const ids = f => rows.filter(f).map(r => r.ring)
  const setKey = (k, got, want) => R.add(k, got.length, sameSet(got, want))
  R.add('rows', rows.length, rows.length === 162 && byId.size === 162)
  const diff = rings.filter(g => { const r = byId.get(g.id); return !r || r.x !== g.x || r.y !== g.y || r.kind !== g.kind }).length
  R.add('rows_differ_from_rings', diff, rings.length === 162 && diff === 0 && rows.every(r => rings.some(g => g.id === r.ring)))
  const empty = rows.filter(r => !String(r.printed || '').trim()).length
  R.add('empty_printed', empty, empty === 0)
  const acts = {}; for (const r of rows) acts[r.marker_act] = (acts[r.marker_act] || 0) + 1
  R.add('marker_act_counts', acts, acts.add === 18 && acts['marker-for-anchor'] === 16 && acts.alias === 1 && acts.none === 5 && acts.matched === 122 && Object.keys(acts).length === 5)
  R.add('marker_owner_invalid', rows.filter(r => !['census', 'a3', 'a3c'].includes(r.marker_owner)).length, rows.every(r => ['census', 'a3', 'a3c'].includes(r.marker_owner)))
  R.add('anchor_owner_invalid', rows.filter(r => !['none', 'a3', 'a3c'].includes(r.anchor_owner)).length, rows.every(r => ['none', 'a3', 'a3c'].includes(r.anchor_owner)))
  setKey('marker_owner_a3c', ids(r => r.marker_owner === 'a3c'), F21_MOVES)
  setKey('marker_act_none', ids(r => r.marker_act === 'none'), F21_MOVES)
  setKey('anchor_owner_a3c', ids(r => r.anchor_owner === 'a3c'), [...F21_MOVES, 'r157', ...Object.keys(F19_ADDS)])
  setKey('set_mag', ids(r => r.set_mag === true), ['r152'])
  setKey('marker_owner_a3', ids(r => r.marker_owner === 'a3'), ['r152', 'r049'])
  setKey('marker_for_anchor_rings', ids(r => r.marker_act === 'marker-for-anchor'), F20_MARKERS)
  setKey('alias_rings', ids(r => r.marker_act === 'alias'), ['r104'])
  const addBad = Object.entries(F19_ADDS).filter(([id, n]) => { const r = byId.get(id); return !r || r.marker_act !== 'add' || r.name !== n || r.marker_owner !== 'census' }).map(x => x[0])
  R.add('add_names_wrong', addBad, addBad.length === 0 && acts.add === 18)
  const addMinor = rows.filter(r => r.marker_act === 'add' && r.minor === true).length
  R.add('adds_minor', addMinor, addMinor === 18)
  const mfaMajor = rows.filter(r => r.marker_act === 'marker-for-anchor' && r.minor === false).length
  R.add('marker_for_anchor_not_minor', mfaMajor, mfaMajor === 16)
  R.add('points', pts.length, pts.length === 46)
  const split = {a3: 0, a3c: 0, removal: 0, keep: 0}; for (const p of pts) split[p.owner] = (split[p.owner] || 0) + 1
  R.add('points_owner_split', split, same(split, {a3: 31, a3c: 9, removal: 2, keep: 4}))
  R.add('points_invalid', pts.filter(p => !['marker', 'anchor'].includes(p.src) || !p.name).length, pts.every(p => ['marker', 'anchor'].includes(p.src) && !!p.name))
  R.run('points_vs_lab_unfound', () => {
    const key = p => p.src + ':' + p.name, want = labUnfound.map(key), got = pts.map(key)
    const d = [...got.filter(k => !want.includes(k)), ...want.filter(k => !got.includes(k))]
    return [d, d.length === 0]
  })
  // points[] keep today's data keys until A3c: the only rename-touched point is r067's anchor, under its old key
  const renamedPts = pts.filter(p => p.name in RENAMES || Object.values(RENAMES).includes(p.name)).map(p => p.src + ':' + p.name + ':' + p.ring)
  R.add('points_rename_keys', renamedPts, same(renamedPts, ['anchor:Bēgroth Amar:r067']))
  const names = rows.map(r => r.name).filter(Boolean), folded = names.map(fold)
  const dups = folded.filter((n, i) => folded.indexOf(n) !== i)
  R.add('names_fold_duplicates', dups, names.length === 162 && dups.length === 0)
  R.add('nhandar_distinct', rows.filter(r => fold(r.name) === 'nhandar').map(r => r.ring), same(rows.filter(r => fold(r.name) === 'nhandar').map(r => r.ring), ['r128']))
  const olds = [...Object.keys(RENAMES), ...REMOVALS]
  const oldRows = rows.filter(r => olds.includes(r.name)).map(r => r.ring)
  R.add('old_names_in_rings', oldRows, oldRows.length === 0)
  R.add('renames', c.renames || null, same(c.renames, RENAMES))
  const missing = Object.keys(c.renames || {}).filter(k => !anchors[k])
  R.add('renames_keys_missing_from_anchors', missing, missing.length === 0 && !!c.renames)
  R.add('removals', c.removals || null, same(c.removals, REMOVALS))
  R.add('keeps', c.keeps || null, same(c.keeps, KEEPS))
  R.add('badges_excluded', c.badges_excluded === undefined ? null : c.badges_excluded, c.badges_excluded === 0)
  R.add('rings_sha256', c.rings_sha256 || null, c.rings_sha256 === ringsSha(rings))
  return R
}

// ---------------------------------------------------------------- --census --phase census|3c (C32)
function rowsOfArray(text) {   // the raw text of each top-level element of a JSON array, for byte comparison
  const out = []
  let depth = 0, str = false, esc = false, start = -1
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (str) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') str = false; continue }
    if (ch === '"') str = true
    else if (ch === '{' || ch === '[') { if (depth === 1) start = i; depth++ }
    else if (ch === '}' || ch === ']') { depth--; if (depth === 1) out.push(text.slice(start, i + 1)) }
  }
  return out
}
function conventionPoint(rows, settle) {   // per-axis median of (marker - ring) over matched single-ring rows whose marker is within 3 px
  const dx = [], dy = []
  for (const r of rows) {
    if (r.marker_act !== 'matched' || r.kind !== 'ring') continue
    const near = settle.map(m => [m, dist([m.x, m.y], [r.x, r.y])]).filter(x => x[1] <= 3).sort((a, b) => a[1] - b[1])[0]
    if (!near) continue
    dx.push(near[0].x - r.x); dy.push(near[0].y - r.y)
  }
  return dx.length ? [r2(quantile(dx, 0.5)), r2(quantile(dy, 0.5))] : null
}
function censusKeys(d) {
  const {phase, census, rings, anchors, traits, gaz} = d, R = report()
  const rows = census.rings, points = census.points, renames = census.renames || {}
  const inverse = Object.fromEntries(Object.entries(renames).map(([a, b]) => [b, a]))
  const lookup = n => phase === 'census' && inverse[n] || n
  const S = d.markers.filter(m => m.type === 'Settlements')
  const off = (m, r) => dist([m.x, m.y], [r.x, r.y])
  const within = (r, t) => S.filter(m => off(m, r) <= t)
  const named = n => S.filter(m => fold(m.name) === fold(n))
  const rowMarker = r => within(r, 3).sort((a, b) => off(a, r) - off(b, r))[0] || named(lookup(r.name))[0]
  const anchorAt = (name, r) => { const a = anchors[name]; return !!a && dist([a.atlasX, a.atlasY], [r.x, r.y]) <= 3 }
  const written = rows.filter(r => r.marker_owner === 'census' && (r.marker_act === 'add' || r.marker_act === 'marker-for-anchor'))
  const moves = rows.filter(r => r.marker_act === 'none' && r.marker_owner === 'a3c')
  const count = phase === 'census' ? 165 : 164

  R.add('settlement_markers', S.length, S.length === count)
  const mags = S.filter(m => m.mag === true)
  R.add('mag', mags.length, mags.length === 16)
  const noMag = rings.filter(g => g.kind === 'double' && !mags.some(m => off(m, g) <= 3)).map(g => g.id)
  R.add('doubles_without_mag', noMag, noMag.length === 0)
  const orphans = rings.filter(g => !S.some(m => off(m, g) <= 12) && !Object.values(anchors).some(a => dist([a.atlasX, a.atlasY], [g.x, g.y]) <= 12)).map(g => g.id)
  R.add('orphans', orphans.length, sameSet(orphans, phase === 'census' ? moves.map(r => r.ring) : []))
  R.add('orphan_rings', orphans, true)
  const conv = conventionPoint(rows, S)
  R.add('convention_point', conv, !!conv)

  const pending = new Map()   // ring a not-yet-moved a3c marker still sits on -> that marker's name
  if (phase === 'census') for (const r of moves) {
    const m = named(lookup(r.name))[0]
    if (!m || off(m, r) <= 3) continue
    const g = rings.find(q => off(m, q) <= 3)
    if (g) pending.set(g.id, m.name)
  }
  const claims = [], wrongName = []
  for (const r of rows) {
    const c = within(r, 3)
    const want = phase === 'census' && moves.includes(r) ? [0] : pending.has(r.ring) ? [2] : r.marker_act === 'alias' ? [1, 2] : [1]
    if (!want.includes(c.length)) claims.push(r.ring + ':' + c.length)
    if (r.marker_act !== 'alias') for (const m of c) if (m.name !== lookup(r.name) && m.name !== pending.get(r.ring)) wrongName.push(r.ring + ':' + m.name)
  }
  R.add('claim_errors', claims, claims.length === 0 && rows.length === rings.length)
  R.add('claim_names', wrongName, wrongName.length === 0)

  const nAdd = written.filter(r => r.marker_act === 'add').length, nFor = written.filter(r => r.marker_act === 'marker-for-anchor').length
  R.add('written_counts', [nAdd, nFor], nAdd === 18 && nFor === 16)
  const bad = []
  for (const r of written) {
    const name = lookup(r.name), hit = S.filter(m => m.name === name), m = hit[0]
    if (hit.length !== 1) bad.push(r.ring + ':' + name + ':' + hit.length + ' markers')
    else if (off(m, r) > 3) bad.push(r.ring + ':' + name + ':off ring')
    else if (r.marker_act === 'add' ? m.minor !== true : !!m.minor) bad.push(r.ring + ':' + name + ':minor')
  }
  R.add('written_rows', bad, written.length > 0 && bad.length === 0)
  const offConv = written.filter(r => {
    const m = S.find(q => q.name === lookup(r.name)) || rowMarker(r)   // the written marker itself: an unmoved neighbour can sit on the same ring
    return !conv || !m || Math.abs(m.x - (r.x + conv[0])) > 0.5 + 1e-6 || Math.abs(m.y - (r.y + conv[1])) > 0.5 + 1e-6
  }).map(r => r.ring)
  R.add('written_off_convention', offConv, written.length > 0 && offConv.length === 0)
  const a3 = rows.filter(r => r.marker_owner === 'a3').filter(r => !named(lookup(r.name)).some(m => off(m, r) <= 3)).map(r => r.ring)
  R.add('a3_rows_off_ring', a3, a3.length === 0)
  const nearAny = m => rings.some(g => off(m, g) <= 3)
  const offRing = S.filter(m => !nearAny(m)).map(m => m.name)
  const owners = phase === 'census' ? ['keep', 'a3c', 'removal'] : ['keep']
  const expectOff = points.filter(p => p.src === 'marker' && owners.includes(p.owner) && named(p.name).some(m => !nearAny(m))).map(p => p.name)
  R.add('markers_off_ring', offRing, sameSet(offRing, expectOff))
  const folded = S.map(m => fold(m.name)), dups = folded.filter((n, i) => folded.indexOf(n) !== i)
  R.add('marker_names_duplicated', dups, dups.length === 0)

  const sources = [S.map(m => m.name), Object.keys(anchors), Object.keys(traits), gaz.map(g => g.name)]
  const has = n => sources.some(s => s.some(x => fold(x) === fold(n)))
  const half = Object.entries(renames).filter(([a, b]) => has(a) && has(b)).map(x => x[0])
  R.add('rename_half', half, half.length === 0)
  R.add('rings_sha256_matches', census.rings_sha256 === ringsSha(rings), census.rings_sha256 === ringsSha(rings))
  R.add('gazetteer_rows', gaz.length, gaz.length === (phase === 'census' ? 194 : 193))

  if (phase === 'census') {
    R.run('unwritten_identical', () => {
      if (!d.before) return ['not_scored', false]
      const writtenNames = new Set(written.map(r => lookup(r.name))), magNames = new Set(rows.filter(r => r.set_mag).map(r => lookup(r.name)))
      const split = text => rowsOfArray(text).map(s => ({s, v: JSON.parse(s)}))
      const before = split(d.before.markersRaw), after = split(d.markersRaw)
      const own = x => x.v.type === 'Settlements' && (writtenNames.has(x.v.name) || magNames.has(x.v.name))
      const pool = after.filter(x => !own(x)).map(x => x.s), changed = []
      for (const x of before.filter(q => !own(q))) { const i = pool.indexOf(x.s); if (i < 0) changed.push(x.v.name); else pool.splice(i, 1) }
      for (const s of pool) changed.push(JSON.parse(s).name)
      const noMagKey = v => { const c = {...v}; delete c.mag; return c }
      for (const n of magNames) {   // the set_mag row may gain mag and nothing else
        const a = before.find(x => x.v.name === n), b = after.find(x => x.v.name === n)
        if (!a || !b || !same(noMagKey(a.v), noMagKey(b.v))) changed.push(n)
      }
      return [changed, changed.length === 0]
    })
    R.run('gazetteer_diff', () => {
      if (!d.before) return ['not_scored', false]
      const map = text => new Map(rowsOfArray(text).map(s => [JSON.parse(s).name, s]))
      const a = map(d.before.gazRaw), b = map(d.gazRaw)
      const added = [...b.keys()].filter(k => !a.has(k)), removed = [...a.keys()].filter(k => !b.has(k)), changed = [...b.keys()].filter(k => a.has(k) && a.get(k) !== b.get(k))
      const keysOk = changed.every(k => {
        const p = JSON.parse(a.get(k)), q = JSON.parse(b.get(k))
        return [...new Set([...Object.keys(p), ...Object.keys(q)])].every(f => ['kind', 'x', 'y'].includes(f) || same(p[f], q[f]))
      })
      const want = act => written.filter(r => r.marker_act === act).map(r => lookup(r.name))
      return [{before: a.size, after: b.size, added: added.length, changed: changed.length, removed}, a.size === 176 && sameSet(added, want('add')) && sameSet(changed, want('marker-for-anchor')) && removed.length === 0 && keysOk]
    })
  } else {
    // the plan's grep over maps-site/data/*.json: the words each rename drops, so prose that drops 'Mīth' is caught too;
    // 'Phumkha' is a prefix of 'Phumkhar', so a new name that holds the old word is cut out before counting
    const olds = [...Object.entries(renames).map(([a, b]) => [a.split(' ').filter(w => !b.split(' ').includes(w)).join(' '), b]), ...census.removals.map(n => [n, ''])]
    const hits = (t, [o, n]) => (n.includes(o) ? t.split(n).join('\n') : t).split(o).length - 1
    const oldHits = d.dataTexts.reduce((s, t) => s + olds.reduce((q, x) => q + hits(t, x), 0), 0)
    R.add('old_names', oldHits, olds.length === 6 && olds.every(x => x[0]) && d.dataTexts.length > 0 && oldHits === 0)
    const once = Object.values(renames).map(n => [n, S.filter(m => m.name === n).length, Object.keys(anchors).filter(k => k === n).length, gaz.filter(g => g.name === n).length])
    R.add('new_names', once, once.length === 5 && once.every(x => x[1] === 1 && x[2] === 1 && x[3] === 1))
    const mithNew = renames['Mīth Mirdānak'], traitKeys = Object.keys(traits).filter(k => k === mithNew).length
    R.add('mith_traits_key', traitKeys, !!mithNew && traitKeys === 1)
    // only Mīth carries a gloss: the other renamed rows gain no etym, lex or wiki, as their old rows had none
    const glossed = gaz.filter(g => g.name !== mithNew && Object.values(renames).includes(g.name) && ['etym', 'lex', 'wiki'].some(k => k in g)).map(g => g.name)
    R.add('renamed_rows_unglossed', glossed, glossed.length === 0)
    const r010 = rings.find(g => g.id === 'r010'), iimak = !!r010 && S.some(m => m.name === 'Iimak-nūs-Ion' && off(m, r010) <= 3)
    R.add('iimak_on_r010', iimak, iimak)
    const moved = moves.filter(r => !(named(r.name).some(m => off(m, r) <= 3) && anchorAt(r.name, r))).map(r => r.ring)
    R.add('moved_records_off_ring', moved, moves.length === 5 && moved.length === 0)
    const anch = rows.filter(r => r.anchor_owner === 'a3c' && !anchorAt(r.name, r)).map(r => r.ring)
    R.add('a3c_anchors_off_ring', anch, anch.length === 0)
    const mith = gaz.find(g => g.name === renames['Mīth Mirdānak'])
    R.add('mith_etym', mith ? [mith.etym || null, mith.lex || null] : null, !!mith && mith.etym === 'the town of the artisans' && mith.lex === 'mīth')
    R.add('anchors', Object.keys(anchors).length, Object.keys(anchors).length === 153)
  }
  return R
}
function censusData(phase, beforeRoot) {
  const dir = at('maps-site/data')
  return {
    phase, census: readJson('docs/roads/census.json'), rings: readJson('docs/roads/rings.json').rings,
    markersRaw: readText('maps-site/data/maps_markers.json'), markers: readJson('maps-site/data/maps_markers.json'),
    anchors: readJson('maps-site/data/city-anchors.json'), traits: readJson('maps-site/data/city-traits.json'),
    gazRaw: readText('maps-site/data/gazetteer.json'), gaz: readJson('maps-site/data/gazetteer.json'),
    dataTexts: fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')),
    before: beforeRoot ? {markersRaw: readText('maps-site/data/maps_markers.json', beforeRoot), gazRaw: readText('maps-site/data/gazetteer.json', beforeRoot)} : null
  }
}

// ---------------------------------------------------------------- browser plumbing (server, browser and pages from mobile-capture)
const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')   // must equal LOCK_FILE in tools/mobile-capture.js, and keep its record shape
const BOOT_ID = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim() } catch (e) { return '' } })()
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
let locked = false
function unlock() {
  if (!locked) return
  locked = false
  try { if (JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')).pid === process.pid) fs.unlinkSync(LOCK_FILE) } catch (e) { /* already gone */ }
}
async function lock() {   // waits up to 720 polls of 15 s (3 h); a dead pid's lock, or one from another boot, is taken over
  let told = false, unreadable = 0
  for (let polls = 0; polls < 720;) {
    try {
      fs.writeFileSync(LOCK_FILE, JSON.stringify({pid: process.pid, boot: BOOT_ID, started: 'roads-check', argv: process.argv.slice(2)}), {flag: 'wx'})
      locked = true
      process.on('exit', unlock)
      for (const [s, c] of [['SIGINT', 130], ['SIGTERM', 143]]) process.on(s, () => process.exit(c))
      return
    } catch (e) { if (e.code !== 'EEXIST') throw e }
    let raw = null, cur = null
    try { raw = fs.readFileSync(LOCK_FILE, 'utf8'); cur = JSON.parse(raw) } catch (e) { /* being written, or gone */ }
    if (raw !== null && !cur && unreadable++ < 20) { await sleep(50); continue }
    if (!cur || !Number.isInteger(cur.pid) || cur.pid === process.pid || !alive(cur.pid) || (cur.boot && BOOT_ID && cur.boot !== BOOT_ID)) {
      try { if (fs.readFileSync(LOCK_FILE, 'utf8') === raw) fs.unlinkSync(LOCK_FILE) } catch (e) { /* lost the race */ }
      continue
    }
    if (!told) { process.stderr.write('waiting for the capture lock held by pid ' + cur.pid + '\n'); told = true }
    await sleep(15000); polls++
  }
  throw new Error('the capture lock stayed held')
}
function profilesOf(mc, a, fallback) {
  const o = mc.planOptions({flags: new Set(), ...(a.profiles ? {profiles: a.profiles} : {}), ...(a['cdn-dir'] ? {'cdn-dir': a['cdn-dir']} : {})})
  return {o, keys: a.profiles ? o.want : fallback || o.want}
}
async function withBrowser(a, fn) {
  const mc = require('./mobile-capture.js')
  if (!a['cdn-dir']) throw new Usage('--cdn-dir D is required')
  const env = {pw: mc.loadPlaywright(), cdn: mc.resolveCdn(a['cdn-dir']), fontHosts: {routed: 0, aborted: 0}}
  await lock()
  try {
    env.browser = await mc.launch(env.pw)
    try { return await fn(mc, env) } finally { await env.browser.close() }
  } finally { unlock() }
}
async function withServer(mc, env, root, fn) {
  env.server = await mc.startServer(root, 0)
  try { return await fn() } finally { await env.server.close() }
}
const pageErrors = (P, origin) => P.rec.page.length + P.rec.console.filter((m, i) => !(/Failed to load resource/.test(m) && P.rec.consoleUrl[i] && !P.rec.consoleUrl[i].startsWith(origin))).length
async function openAtlas(mc, env, o, key, hash) {
  const P = await mc.openPage(env, key, 'atlas', {...o, profile: o.profiles[key]})
  const net = {pending: 0, urls: []}
  P.page.on('request', r => { net.pending++; net.urls.push(r.url()) })
  for (const ev of ['requestfinished', 'requestfailed']) P.page.on(ev, () => { net.pending-- })
  P.idle = async () => {   // 800 ms of no open request
    for (let i = 0, quiet = 0; i < 900 && quiet < 8; i++) { await sleep(100); quiet = net.pending <= 0 ? quiet + 1 : 0 }
  }
  P.count = tail => net.urls.filter(u => u.split(/[?#]/)[0].endsWith(tail)).length
  await P.page.goto(env.server.origin + '/maps-site/?v=mc' + (hash || ''), {waitUntil: 'load'})
  await P.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, {timeout: 120000})
  await P.idle()
  return P
}
const theme = async (P, name) => { await P.page.evaluate(n => window.ATLAS.contents.theme(n), name); await P.idle() }
const rowOn = (P, label) => P.page.evaluate(l => window.ATLAS.hasOverlay(l), label)
async function clickRow(P, label) {
  const found = await P.page.evaluate(l => {
    const box = document.querySelector('.leaflet-control-layers'); if (!box) return false
    box.classList.add('leaflet-control-layers-expanded')
    const row = [...box.querySelectorAll('label')].find(x => x.textContent.trim() === l), input = row && row.querySelector('input')
    if (input) input.click()
    return !!input
  }, label.trim())
  await sleep(200)
  return found
}

// ---------------------------------------------------------------- --lazy-probe
async function lazyProbe(a) {
  if (!['pre-a6', 'a6'].includes(a.phase)) throw new Usage('--lazy-probe needs --phase pre-a6|a6')
  const want = {requests: a.phase === 'a6' ? [1, 1, 1, 1, 1] : [0, 0, 1, 1, 1], rows: [false, false, true, true, false]}
  return withBrowser(a, (mc, env) => withServer(mc, env, REPO, async () => {
    const {o, keys} = profilesOf(mc, a), per = {}
    for (const key of keys) {
      const P = await openAtlas(mc, env, o, key)
      try {
        const reqs = [], rows = []
        let toggle = true, lines = null
        const mark = async () => { reqs.push(P.count('/data/traced-roads.json')); rows.push(await rowOn(P, ROAD_ROW)) }
        await mark()
        await theme(P, 'whole'); await mark()
        await theme(P, 'roads'); await mark()
        lines = await P.page.evaluate(() => document.querySelectorAll('.leaflet-pWay-pane path.road-traced').length)
        for (let i = 0; i < 2; i++) {
          const was = await rowOn(P, ROAD_ROW)
          const hit = await clickRow(P, ROAD_ROW)
          if (!hit || await rowOn(P, ROAD_ROW) === was) toggle = false
        }
        await P.idle(); await mark()
        await theme(P, 'whole'); await mark()
        per[key] = {traced_roads_requests_cumulative: reqs, road_row_on: rows, row_toggle: toggle, road_polylines: lines,
          minor_regions_requests: P.count('/data/minor-regions.geojson'), page_errors: pageErrors(P, env.server.origin)}
      } finally { await P.close() }
    }
    const R = report(), V = Object.values(per)
    const agree = k => V.every(v => same(v[k], V[0][k])) ? V[0][k] : Object.fromEntries(Object.entries(per).map(([p, v]) => [p, v[k]]))
    const add = (k, ok) => R.add(k, agree(k), V.length > 0 && V.every(v => ok(v[k])))
    add('traced_roads_requests_cumulative', v => same(v, want.requests))
    add('road_row_on', v => same(v, want.rows))
    add('row_toggle', v => v === true)
    add('road_polylines', v => v === 75)
    add('minor_regions_requests', v => v === 0)
    add('page_errors', v => v === 0)
    return R.out('lazy-probe', {phase: a.phase, profiles: keys})
  }))
}

// ---------------------------------------------------------------- --census-resolve
async function censusResolve(a) {
  if (!['census', '3c'].includes(a.names)) throw new Usage('--census-resolve needs --names census|3c')
  const c = readJson('docs/roads/census.json')
  const inverse = Object.fromEntries(Object.entries(c.renames).map(([x, y]) => [y, x]))
  const acts = a.names === '3c' ? ['marker-for-anchor', 'add'] : ['marker-for-anchor']
  const names = c.rings.filter(r => r.marker_owner === 'census' && acts.includes(r.marker_act)).map(r => a.names === 'census' && inverse[r.name] || r.name)
  return withBrowser(a, (mc, env) => withServer(mc, env, REPO, async () => {
    const {o, keys} = profilesOf(mc, a, ['desktop'])
    const failures = {}
    let errors = 0
    for (const key of keys) {
      const P = await openAtlas(mc, env, o, key)
      try {
        for (const name of names) {
          const res = await P.page.evaluate(n => {
            const f = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), A = window.ATLAS
            const m = A.find(n), k = Object.keys(A.cityAnchors).filter(x => f(x) === f(n))
            if (!m || !m._mk) return {ok: false, why: 'no marker'}
            if (k.length !== 1) return {ok: false, why: k.length + ' anchors'}
            if (A.fly(n) !== true) return {ok: false, why: 'fly refused'}
            const btn = [...document.querySelectorAll('#panel .chart-btn[data-descend]')].some(b => b.getAttribute('data-descend') === k[0])
            return btn ? {ok: true} : {ok: false, why: 'no descend button'}
          }, name)
          if (!res.ok) failures[name] = res.why
          await sleep(100)
        }
        errors += pageErrors(P, env.server.origin)
      } finally { await P.close() }
    }
    const R = report()
    R.add('names', names.length, names.length === (a.names === '3c' ? 34 : 16))
    R.add('unresolved', failures, Object.keys(failures).length === 0)
    R.add('page_errors', errors, errors === 0)
    return R.out('census-resolve', {phase: a.names, profiles: keys})
  }))
}

// ---------------------------------------------------------------- --week-roundtrip (S-s08-06 with the road row)
const NO_WEEK = {mode: 'week-roundtrip', pass: false, error: 'no week card'}
async function weekRoundtrip(a) {
  if (!readText('maps-site/index.html').includes('Where can we go this week?')) return {...NO_WEEK, exit: 2}
  const six = readJson('docs/filigree/sheet-spec.json').overlays.layers.map(l => l.row.trim())
  return withBrowser(a, (mc, env) => withServer(mc, env, REPO, async () => {
    const {o, keys} = profilesOf(mc, a), per = {}
    for (const key of keys) {
      const P = await openAtlas(mc, env, o, key, '#view=1448.6,1527.5,5.1&filigree=1')
      try {
        // U31's question cards carry no data-theme (wireContents wires those once, at load): the week card is found by its title
        if (!await P.page.evaluate(() => [...document.querySelectorAll('.tcard.fil-q .th')].some(e => e.textContent === 'Where can we go this week?'))) return {...NO_WEEK, exit: 2}
        const rows = () => P.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.leaflet-control-layers label')].map(l => [l.textContent.trim(), !!(l.querySelector('input') || {}).checked])))
        const before = await rows()
        await theme(P, 'week'); const during = await rows()
        await theme(P, 'whole'); const after = await rows()
        const road = ROAD_ROW.trim()
        per[key] = {
          filigree_rows_changed: six.filter(l => !(l in before) || before[l] !== after[l]),
          road_row: [during[road] === true, after[road] === false],
          ways_on_during: [during['⛵ Sea lanes'] === true, during['⌖ Named ways'] === true],
          traced_roads_requests: P.count('/data/traced-roads.json'), page_errors: pageErrors(P, env.server.origin), before, during, after
        }
      } finally { await P.close() }
    }
    const R = report(), V = Object.values(per)
    const pick = k => Object.fromEntries(Object.entries(per).map(([p, v]) => [p, v[k]]))
    R.add('filigree_rows_changed', pick('filigree_rows_changed'), V.every(v => v.filigree_rows_changed.length === 0))
    R.add('road_row', pick('road_row'), V.every(v => v.road_row.every(Boolean)))
    R.add('ways_on_during', pick('ways_on_during'), V.every(v => v.ways_on_during.every(Boolean)))
    R.add('traced_roads_requests', pick('traced_roads_requests'), V.every(v => v.traced_roads_requests <= 1))
    R.add('page_errors', pick('page_errors'), V.every(v => v.page_errors === 0))
    R.add('rows', Object.fromEntries(Object.entries(per).map(([p, v]) => [p, {before: v.before, during: v.during, after: v.after}])), true)
    return R.out('week-roundtrip', {profiles: keys})
  }))
}

// ---------------------------------------------------------------- --name-proof (the sim rename changes a name and nothing else)
function renameRecord(v, from, to) {
  if (typeof v === 'string') return v.split(from).join(to)
  if (Array.isArray(v)) return v.map(x => renameRecord(x, from, to))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [renameRecord(k, from, to), renameRecord(x, from, to)]))
  return v
}
function restored(fpText, from, to) {   // the after record with the old name put back; routeVolume is kept sorted by key, as the record is built
  if (from === to) return fpText
  const fp = renameRecord(JSON.parse(fpText), to, from)
  if (fp.routeVolume) fp.routeVolume.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)
  return JSON.stringify(fp)
}
async function nameProof(a) {
  for (const k of ['before-root', 'after-root', 'from', 'to']) if (!a[k]) throw new Usage('--name-proof needs --' + k)
  const roots = {before: path.resolve(a['before-root']), after: path.resolve(a['after-root'])}
  const caps = a.captures ? a.captures.split(',').map(f => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8'))) : null
  if (caps && caps.length !== 2) throw new Usage('--captures B,A')
  return withBrowser(a, async (mc, env) => {
    const {o, keys} = profilesOf(mc, a), seeds = o.seeds, rec = {before: {}, after: {}}
    let errors = 0
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roads-check-'))
    try {
      for (const side of ['before', 'after']) await withServer(mc, env, roots[side], async () => {
        for (const key of keys) for (const seed of seeds) {
          process.stderr.write('name-proof ' + side + ' ' + key + ' ' + seed + '\n')
          const opts = {...o, profile: o.profiles[key]}
          const P = await mc.openPage(env, key, 'sim', {...opts, vclock: 'manual'})
          try {
            P.vc = false
            await mc.simStart(P, env.server.origin, seed, opts)
            await P.page.evaluate(() => window.ANNALS.simDays(400))
            const fp = JSON.stringify(await P.page.evaluate(() => window.__mc.fingerprint()))
            const rng = await P.page.evaluate(() => window.__mc.rngNext())
            errors += pageErrors(P, env.server.origin)
            const file = path.join(tmp, side + '-' + key + '-' + seed + '.json')
            fs.writeFileSync(file, fp)
            ;(rec[side][key] = rec[side][key] || {})[seed] = {file, sha: sha(fp), rng_next: rng}
          } finally { await P.close() }
        }
      })
      const R = report(), {from, to} = a
      const each = seed => keys.map(k => ({k, b: rec.before[k][seed], a: rec.after[k][seed]}))
      const differ = [], tamar = [], rng = [], unseen = []
      for (const x of each('epeshu')) {
        const bt = fs.readFileSync(x.b.file, 'utf8'), at2 = fs.readFileSync(x.a.file, 'utf8')
        if (sha(restored(at2, from, to)) !== x.b.sha) differ.push(x.k)
        if (from !== to && !(bt.includes(from) && at2.includes(to) && !at2.includes(from))) unseen.push(x.k)
      }
      for (const x of each('tamar1374')) if (x.a.sha !== x.b.sha) tamar.push(x.k)
      for (const seed of seeds) for (const x of each(seed)) if (!same(x.a.rng_next, x.b.rng_next)) rng.push(x.k + '/' + seed)
      R.add('epeshu_differs_after_substitution', differ, differ.length === 0)
      R.add('rename_not_seen', unseen, unseen.length === 0)
      R.add('tamar1374_differs', tamar, tamar.length === 0)
      R.add('rng_next_differs', rng, rng.length === 0)
      R.add('page_errors', errors, errors === 0)
      if (caps) {
        const off = []
        ;['before', 'after'].forEach((side, i) => {
          for (const k of keys) for (const seed of seeds) {
            const got = (((caps[i].sim || {})[k] || {}).seeds || {})[seed]
            if (!got || got.fingerprint !== rec[side][k][seed].sha) off.push(side + '/' + k + '/' + seed)
          }
        })
        R.add('captures_differ', off, off.length === 0)
      }
      for (const side of ['before', 'after']) for (const k of keys) for (const seed of seeds) delete rec[side][k][seed].file
      return R.out('name-proof', {from, to, profiles: keys, records: rec})
    } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  })
}

// ---------------------------------------------------------------- --self-test: each mutant must flip its named key from pass to fail, in memory
function selfTest() {
  const inp = roadInputs(), results = [], copy = v => JSON.parse(JSON.stringify(v))
  const mutant = (name, key, score, base, mutate) => {
    const good = score(copy(base)), m = copy(base); mutate(m)
    const bad = score(m)
    results.push({mutant: name, key, holds_before: !good.failed(key), fails_after: bad.failed(key)})
  }

  // a small road graph cut from the committed lab chain sp001
  const sp = inp.spacing[0], tenth = p => p.map(v => Math.round(v * 10) / 10)
  const project = q => {
    let best = null
    for (let j = 0; j + 1 < sp.length; j++) {
      const a = sp[j], b = sp[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
      const x = [a[0] + t * dx, a[1] + t * dy], d = dist(q, x)
      if (!best || d < best.d) best = {d, j, x}
    }
    return best
  }
  const w = project(inp.s65[0]), e = project(inp.s65[inp.s65.length - 1])
  const edgesOf = chains => chains.map((c, n) => ({
    id: 'e' + n, a: 'n' + n, b: 'm' + n, conf: 0.9, pts: c.map(tenth),
    bridges: c.slice(1).map((q, i) => [i, Math.round(dist(c[i], q) * 10) / 10, 'gap']).filter(b => b[1] > 6)
  }))
  const roads = {_meta: {}, nodes: [], edges: edgesOf(inp.spacing), routes: [{id: 'coast_road', pts: [w.x, ...sp.slice(w.j + 1, e.j + 1), e.x].map(tenth)}]}
  const score = d => roadKeys(d, Buffer.from(JSON.stringify(d)), {unlisted_raw_steps_over6: 0}, inp)
  const coast = d => d.routes[0]
  const clip = () => [sp.slice(0, 68).map(tenth), sp.slice(125, 297).map(tenth)]
  mutant('coast_road x-clipped from sp001 0-67+125-296', 'coast_reverse_max', score, roads, d => { coast(d).pts = clip() })
  mutant('the two clipped pieces joined', 'coast_endpoint_dist', score, roads, d => { coast(d).pts = clip().flat() })
  mutant('vertex in the legend box', 'vertices_in_legend_box', score, roads, d => { d.edges[0].pts[0] = [400, 1900] })
  mutant('vertex out of frame', 'vertices_out_of_frame', score, roads, d => { d.edges[0].pts[0] = [4400, 100] })
  mutant('duplicate edge id', 'duplicate_edge_ids', score, roads, d => { d.edges[1].id = d.edges[0].id })
  mutant('70 px bridge', 'bridge_max', score, roads, d => { d.edges[0].bridges[0][1] = 70 })
  mutant('bridge missing from the list', 'raw_steps_unlisted', score, roads, d => { d.edges[0].bridges.shift() })
  const onDisk = f => roadKeys(f.doc, Buffer.from(JSON.stringify(f.doc, null, f.indent)), null, inp)
  mutant('file pretty-printed', 'bytes_without_meta', onDisk, {doc: {...roads, edges: roads.edges.slice(0, 1)}, indent: 0}, f => { f.indent = 1 })   // one edge, to sit under the bound when compact

  // a small census: one matched town, one rename pair, one marker-for-anchor, one add, one double ring
  const ring = (id, x, y, kind) => ({id, x, y, kind})
  const rings = [ring('r001', 100, 100, 'ring'), ring('r002', 200, 100, 'double'), ring('r037', 300, 100, 'ring'), ring('r100', 400, 100, 'ring'), ring('r113', 500, 100, 'ring')]
  const row = (g, name, act, minor) => ({ring: g.id, x: g.x, y: g.y, kind: g.kind, name, marker_act: act, marker_owner: 'census', anchor_owner: 'none', set_mag: false, minor})
  const mark = (name, x, y, more) => ({type: 'Settlements', name, x, y, ...more})
  const before = [mark('Atauk', 99, 100), mark('Summarch', 199, 100, {mag: true}), mark('Ilongazoro', 299, 100)]
  const markers = [...before, mark('Nīs', 399, 100, {minor: true}), mark('Mīth Mirdānak', 499, 100)]
  const anchor = (x, y) => ({atlasX: x, atlasY: y})
  const census = {
    census: {renames: RENAMES, removals: REMOVALS, rings_sha256: ringsSha(rings), points: [],
      rings: [row(rings[0], 'Atauk', 'matched', false), row(rings[1], 'Summarch', 'matched', false), row(rings[2], 'Ilongazor', 'matched', false), row(rings[3], 'Nīs', 'add', true), row(rings[4], 'Mīth Mīrdak', 'marker-for-anchor', false)]},
    phase: 'census', rings, markers, anchors: {'Ilongazoro': anchor(299, 101), 'Mīth Mirdānak': anchor(499, 101)}, traits: {}, gaz: [],
    gazRaw: '[]', dataTexts: [], beforeMarkers: before
  }
  const cscore = d => censusKeys({...d, markersRaw: JSON.stringify(d.markers, null, 1), before: {markersRaw: JSON.stringify(d.beforeMarkers, null, 1), gazRaw: '[]'}})
  mutant('marker renamed without its anchor', 'rename_half', cscore, census, d => { d.markers[2].name = 'Ilongazor' })
  mutant('phase census looks r113 up under its new name Mīth Mīrdak', 'written_rows', cscore, census, d => { d.census.renames = {} })
  mutant('unwritten marker row edited against --before-root', 'unwritten_identical', cscore, census, d => { d.markers[0].x = 98 })
  mutant('written row one pixel off its convention point', 'written_off_convention', cscore, census, d => { d.markers[3].x = 400 })

  // phase 3c names with all five renames landed: text holding only the new names passes, 'Phumkhar' included
  const now = Object.values(RENAMES)
  const named = {...census, phase: '3c', markers: now.map((n, i) => mark(n, 100 * i, 300)), anchors: Object.fromEntries(now.map((n, i) => [n, anchor(100 * i, 300)])), traits: {'Mīth Mīrdak': {}},
    gaz: now.map(name => name === 'Mīth Mīrdak' ? {name, etym: 'the town of the artisans', lex: 'mīth'} : {name}), dataTexts: [JSON.stringify(now)]}
  mutant('old name Phumkha left in prose beside Phumkhar', 'old_names', censusKeys, named, d => { d.dataTexts.push('the road to Phumkha.') })
  mutant('old word Bēgroth left in prose', 'old_names', censusKeys, named, d => { d.dataTexts.push('east of Bēgroth') })
  mutant('gazetteer row still named Netho', 'new_names', censusKeys, named, d => { d.gaz[now.indexOf('Neth')].name = 'Netho' })
  mutant('city-traits key left as Mīth Mirdānak', 'mith_traits_key', censusKeys, named, d => { d.traits = {'Mīth Mirdānak': {}} })
  mutant('Neth gazetteer row given a wiki key', 'renamed_rows_unglossed', censusKeys, named, d => { d.gaz[now.indexOf('Neth')].wiki = 'Neth' })

  // the census table's points[]: r067's anchor keeps today's key until A3c
  const table = c => tableKeys(c, [], {}, [])
  mutant('r067 points[] anchor row inverse-renamed to Bēgrokh Amar', 'points_rename_keys', table, {points: [{src: 'anchor', name: 'Bēgroth Amar', owner: 'a3', ring: 'r067'}]}, c => { c.points[0].name = 'Bēgrokh Amar' })

  const pass = results.length >= 18 && results.every(r => r.holds_before && r.fails_after)
  return {mode: 'self-test', pass, mutants: results.length, failing: results.filter(r => !(r.holds_before && r.fails_after)).map(r => r.mutant), results}
}

// ---------------------------------------------------------------- main
class Usage extends Error {}
function parseArgs(argv) {
  const MODES = ['roads', 'sunroad', 'census-table', 'census', 'lazy-probe', 'census-resolve', 'week-roundtrip', 'name-proof', 'self-test']
  const VALUES = ['eval-file', 'ways', 'phase', 'before-root', 'after-root', 'names', 'cdn-dir', 'profiles', 'from', 'to', 'captures']
  const a = {modes: []}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '')
    if (argv[i].startsWith('--') && MODES.includes(k)) a.modes.push(k)
    else if (argv[i].startsWith('--') && VALUES.includes(k) && argv[i + 1] !== undefined) a[k] = argv[++i]
    else throw new Usage('unknown argument ' + argv[i])
  }
  if (a.modes.length !== 1) throw new Usage('give exactly one mode: --' + MODES.join(' --'))
  return a
}
async function run(a) {
  switch (a.modes[0]) {
    case 'roads': {
      const raw = fs.readFileSync(at('maps-site/data/traced-roads.json'))
      const ev = a['eval-file'] ? JSON.parse(fs.readFileSync(path.resolve(a['eval-file']), 'utf8')) : null
      return roadKeys(JSON.parse(raw), raw, ev, roadInputs()).out('roads')
    }
    case 'sunroad': {
      if (!a.ways) throw new Usage('--sunroad needs --ways FILE')
      const inp = {...roadInputs(), lab: readJson('docs/research/roads-lab/census/census.json').rings, anchors: readJson('maps-site/data/city-anchors.json')}
      return sunKeys(JSON.parse(fs.readFileSync(path.resolve(a.ways), 'utf8')), inp).out('sunroad', {ways: a.ways})
    }
    case 'census-table':
      return tableKeys(readJson('docs/roads/census.json'), readJson('docs/roads/rings.json').rings, readJson('maps-site/data/city-anchors.json'), readJson('docs/research/roads-lab/census/census.json').unfound).out('census-table')
    case 'census': {
      if (!['census', '3c'].includes(a.phase)) throw new Usage('--census needs --phase census|3c')
      const R = censusKeys(censusData(a.phase, a['before-root']))
      return R.out('census', {phase: a.phase})
    }
    case 'lazy-probe': return lazyProbe(a)
    case 'census-resolve': return censusResolve(a)
    case 'week-roundtrip': return weekRoundtrip(a)
    case 'name-proof': return nameProof(a)
    case 'self-test': return selfTest()
  }
}
async function main() {
  let out, code
  try {
    out = await run(parseArgs(process.argv.slice(2)))
    code = out.exit !== undefined ? out.exit : out.pass ? 0 : 1
    delete out.exit
  } catch (e) {
    const missing = e.code === 'ENOENT'   // an input a unit has not landed yet is a failing check, not a usage error
    out = {pass: false, error: String(e.message).slice(0, 300)}
    code = missing ? 1 : 2
    if (!(e instanceof Usage) && !missing) process.stderr.write(String(e.stack) + '\n')
  }
  process.stdout.write(JSON.stringify(out, null, 1) + '\n', () => process.exit(code))
}
main()
