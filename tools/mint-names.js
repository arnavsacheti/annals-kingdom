#!/usr/bin/env node
// mint-names.js - the Filigree name mint (U10, 2026-12-31; sheet-spec /names, section 13, S-s07-01..10, S-s10-04, S-s01-09)
// and the Elder Chart's ink data (U25, 2026-12-31; S-s04-08, S-s12-18); halts and paths (U29, 2026-12-31; B-17, B-18, S-s01-09).
// Usage: node tools/mint-names.js        then: node tools/build-gazetteer.js
// Canon first: only an unnamed instance gets a name, drawn offline from the DM's Patrinaic roots. Writes
//   maps-site/data/filigree-names.json   {version:1, date, names:[{key, class, cell, x, y, name, gloss, prov:"invented", attempt, ...}]}
//   docs/filigree/names-for-owner.md     every record of the JSON, one table per class, with how to veto
//   maps-site/data/filigree-elder.json   the Elder Chart's old names, dead roads and regrown wood, canon first, minted names filled in
// Byte-identical between runs: no clock, no chance. The roots, affixes, PAT_HIATUS, PAT_LONG, patJoin, the NAME.peak heads
// and the sim's repeat and tautology rules are lifted by their text from index.html; xmur3 and mulberry32 from
// maps-site/index.html. The sim's own naming (NAME, NAME.used) is never touched.
// Instances (when their data exists; a class with no source file is owed nothing yet):
//   landform_name  every top of filigree-heights.json but the three principals (they bear their range's name), unless a
//                  canon "Mountains and Hills" point stands in its hex; key landform_name|cx,cy for the hex's highest cell,
//                  |p2, |p3 for further tops in that hex in the file's order
//   homestead      one per owed hex whose ground class (density-bible ground tests) is islets, coast, hill or open_ground,
//                  placed on a DEM land cell of the hex clear of print ink (filigree-mask green) and outside every painted
//                  footprint (filigree-reserves.json footprints with a cityBox), preferring a cell clear of every footprint;
//                  where no DEM land cell lies on print land, a clear print-land pixel of the hex; a hex with no print land
//                  outside a painted footprint is listed in unplaced_homesteads and gets no dot
//   blazed_path    (U29) every road of maps-site/data/sim-roads.json that retraces none, once, keyed at the hex of its
//                  half-length point (branch sim); and on each owed hex whose ground class is coast, hill, settlement or
//                  open_ground and that sim-roads.json does not mark crossed, a minted path placed by the mint (branch mint,
//                  coords edge -> waypoint -> edge on clear print land off painted footprints)
//   caravan_halt   maps-site/data/filigree-halts.json (tools/filigree-bake.js) {halts:[{id, x, y, kind: ford|stair|landing|
//                  beacon, name?}]}; a node inside a settlement footprint is held there, and skipped here too
//   (a homestead whose drawn cell lies within MARK_GAP of a structure of filigree-structures.json takes the next candidate in
//   list order clear of every structure, so no other dot moves; structures themselves are unnamed, section 13)
//   reserve_wash   every reserve of filigree-reserves.json with no name, at its wash centroid
//   old_survey, dead_road, regrown_wood  every owed name of the Elder Chart's ink, which this tool derives (elderData, U25) and
//                  writes, names filled in, to maps-site/data/filigree-elder.json {date, names:[{text,x,y,prov,etym,..}],
//                  dead_roads:[{name,prov,coords,..}], regrown_wood:[{name,prov,ring,..}]}
// Key class|cx,cy[|pN]; stream mulberry32(xmur3(key)()); place draws first on it, attempt 0 carries on; attempt k>0 draws the
// name only on key|ak. Pass 1 mints in order (cx, cy, class, peak) under the sayability rules and one used set; pass 2 re-mints
// only the records struck by VETO or the canon blocklist. Attempt 1000 fails the run and nothing is written.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DEM = require('./filigree-dem.js');

const DATE = '2026-12-31';
const REPO = path.join(__dirname, '..'), DATA = path.join(REPO, 'maps-site', 'data');
const OUT_JSON = path.join(DATA, 'filigree-names.json'), OUT_MD = path.join(REPO, 'docs', 'filigree', 'names-for-owner.md');
const OUT_ELDER = path.join(DATA, 'filigree-elder.json');

// The owner's veto list (R9, S-s07-07). Add {name: 'Full Name'} to strike one name, or {root: 'Drāg'} to strike every name
// built on that root, each with a comment saying who struck it and when; then run this tool and tools/build-gazetteer.js.
// Never edit filigree-names.json, names-for-owner.md or gazetteer.json by hand. No cap on invented names.
const VETO = [
];

// Never minted, compared folded: the nine Kembar, the world, the realm and its regions and ranges (S-s07-06).
const FIXED_BLOCK = ['Thobrauk', 'Arbezmara', 'Hesphek', 'Doremil', 'Kurūgan', 'Bēlkar', 'Mālgal', 'Laegos', 'The Mad One', 'Mad One',
  'Nīmlad', 'Leponnia', 'Lamor', 'Pēshunor', 'Aura-Hōth', 'Rhoshkhon', 'Sūs Gimīlīn'];
// The vocabulary ruling (R10): no name or gloss may hold one of these words.
const BARRED = /\b(saint|abbey|priest|baron|artillery|musket|rifle|pistol|cannon|gunpowder|gunfire|coach(es)?|tithes?|church|chapel|cathedral|monk|bishop|knight|castle|manor|feudal|vassal|pilgrim|parish|cavalry|crusade|sermon|cleric)\b/i;

const CLASSES = ['landform_name', 'homestead', 'blazed_path', 'caravan_halt', 'reserve_wash', 'old_survey', 'dead_road', 'regrown_wood'];
const TAILS = {
  blazed_path: {drove: ' Drove', cairn: ' Cairn-way', shrine: ' Shrine-path'},
  caravan_halt: {ford: ' Ford', stair: ' Stair', landing: ' Landing', beacon: ' Beacon'},
  reserve_wash: {grove: ' Grove', chase: ' Chase', commons: ' Commons'},
  dead_road: {way: ' Way', track: ' Track'},
  regrown_wood: {wood: ' Wood', holt: ' Holt'}
};
const MAX_ATTEMPT = 1000, HOME_COMPOUND_FROM = 8, HEX = 32;
const X0 = 1060, Y0 = 1240, X1 = 1860, Y1 = 2040, N = 768, K = 800 / N;
const COMMONS_PX = 40, CHASE_CELLS = 4096;      // reserve kind: by a settlement -> Commons; else large -> Chase; else Grove
const PATH_GROUNDS = ['coast', 'hill', 'settlement', 'open_ground'], PATH_JITTER = 12, MARK_GAP = 4;   // B-17 path grounds; B-21/B-23

const fail = m => { console.error('mint-names: ' + m); process.exit(1); };
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const r2 = v => Math.round(v * 100) / 100;
const rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const opt = f => fs.existsSync(path.join(DATA, f)) ? rd(f) : null;

// ------------------------------------------------------------------ prerequisite (S-s10-04): homestead dots wait for the census
function prereqs() {
  const p = fs.readFileSync(path.join(REPO, 'POLISH.md'), 'utf8');
  if (!/^- \[x\] \*\*Census second pass/m.test(p)) fail('POLISH "Census second pass" is not checked: minted steadings wait for it (S-s10-04)');
}

// ------------------------------------------------------------------ lift the source by its text (S-s07-02)
function balanced(src, from, what) {
  let e = from; while (e < src.length && src[e] !== '{' && src[e] !== '[') e++;
  const open = src[e], close = open === '{' ? '}' : ']'; let d = 0;
  for (; e < src.length; e++) { if (src[e] === open) d++; else if (src[e] === close && !--d) return src.slice(from, e + 1); }
  fail('unbalanced ' + what);
}
function grab(src, needle, what) { const s = src.indexOf(needle); if (s < 0) fail(what + ' not found'); return balanced(src, s, what); }
function lift() {
  const sim = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8'), atlas = fs.readFileSync(path.join(REPO, 'maps-site', 'index.html'), 'utf8');
  const long = /const PAT_LONG\s*=\s*'([^']*)';/.exec(sim); if (!long) fail('PAT_LONG not found in index.html');
  const code = [grab(sim, 'const PATRINAIC_ROOTS', 'PATRINAIC_ROOTS') + ';', grab(sim, 'const PATRINAIC_SUFS', 'PATRINAIC_SUFS') + ';',
    grab(sim, 'const PAT_HIATUS', 'PAT_HIATUS') + ';', long[0], grab(sim, 'function patJoin(', 'patJoin'),
    grab(atlas, 'function xmur3(', 'xmur3'), grab(atlas, 'function mulberry32(', 'mulberry32')].join('\n');
  const L = new Function(code + '\nreturn {PATRINAIC_ROOTS, PATRINAIC_SUFS, patJoin, xmur3, mulberry32};')();
  const heads = /peak\(r\)\{\s*return pick\(r,\s*(\[[^\]]*\])\)/.exec(sim); if (!heads) fail('NAME.peak heads not found in index.html');
  const echo = /NAME\.used\.has\(n\) \|\| \/(.+?)\/\.test\(n\.toLowerCase\(\)\)/.exec(sim); if (!echo) fail('the NAME.used.has(n) repeat rule not found');
  const taut = /bad \|\| \/(.+?)\/\.test\(et\)/.exec(sim); if (!taut) fail('the gloss tautology rule not found');
  const pickSrc = /const pick = \(r,arr\)=> arr\[Math\.floor\(r\(\)\*arr\.length\)\];/.test(sim); if (!pickSrc) fail('pick not found in index.html');
  const sufs = L.PATRINAIC_SUFS.common.filter(s => s[0] === 'ban' || s[0] === 'ila');
  if (sufs.length !== 2) fail('-ban and -ila not both in PATRINAIC_SUFS.common');
  return {...L, heads: new Function('return ' + heads[1])(), echo: new RegExp(echo[1]), taut: new RegExp(taut[1]), sufs};
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

// ------------------------------------------------------------------ older forms for the Elder Chart (lexicon etymology links)
function olderForms(roots) {
  const lx = JSON.parse(fs.readFileSync(path.join(REPO, 'lexicon', 'patrinaic.json'), 'utf8')), by = new Map();
  for (const w of lx.words) if (!by.has(w.con)) by.set(w.con, w);
  const ids = new Map(lx.words.map(w => [w.id, w])), out = new Map();
  const ok = s => typeof s === 'string' && /^[A-Za-zĀāĒēĪīŌōŪū]+$/.test(s);
  for (const [root] of roots) {
    const w = by.get(root); if (!w) continue;
    const ext = lx.ext.filter(e => e[0] === w.id).map(e => e[1]).find(f => ok(f) && fold(f) !== fold(root));
    const par = lx.ety.filter(e => e[1] === w.id).map(e => ids.get(e[0])).map(p => p && p.con).find(f => ok(f) && fold(f) !== fold(root));
    if (ext || par) out.set(root, ext || par);
  }
  return out;
}

// ------------------------------------------------------------------ the mask: a small RGB PNG reader (filigree-mask-1x.png)
function readPng(f) {
  const buf = fs.readFileSync(f); let p = 8, w = 0, h = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 2 || d[12]) fail('unexpected PNG ' + f); }
    else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break;
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * 3, out = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (st + 1)], s = y * (st + 1) + 1, o = y * st;
    for (let i = 0; i < st; i++) {
      const a = i >= 3 ? out[o + i - 3] : 0, b = y ? out[o - st + i] : 0, c = (y && i >= 3) ? out[o - st + i - 3] : 0;
      let v = raw[s + i];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      out[o + i] = v & 255;
    }
  }
  return {w, h, rgb: out};
}

// ------------------------------------------------------------------ the Elder Chart's ink (U25, 2026-12-31; S-s04-08, B-40)
// Derived from canon data alone, never from an earlier filigree-elder.json, so a re-run writes the same bytes. Owed names
// are null here and minted below as old_survey, dead_road and regrown_wood records.
//   old names   each ruin anchor in the window: the canon name of the ringed place it stands on (a marker within RUIN_PX that has
//               a wiki page), else minted; the three Imperial provinces of the wiki's Leponnia page ("Leponnia <X>, being ..."),
//               canon, at the centroid of the DEM land nearer their own named towns than any other province's (within PROV_PX);
//               one deserted station every STATION_PX (a day's march) along each dead road, unless a live town lies within
//               STATION_CLEAR_PX of it (it lived on as that town) or the road's end is that near, minted
//   dead roads  (a) each pair of Imperial province seats (the first town of each province's line) that the printed dotted network
//               (traced-roads.json) joins only by a detour longer than SEAT_DETOUR x the crow line: the old straight road; (b) a town
//               named in its province's line that neither a printed road nor a dead road reaches, joined to its seat. Both minted,
//               both on the cheapest path over the DEM mainland (slope costs, sea and islets refused), thinned to DEAD_DP_PX.
//   regrown wood  the ruin's hinterland (land WOOD_RUIN_IN..WOOD_RUIN_OUT px from it) and each deserted station's fields: a ring
//               seeded by xmur3('elder_ring|cx,cy') -> mulberry32, pulled in to DEM land and off every footprint, warded wood and ruin
const RUIN_PX = 6, PROV_PX = 160, STATION_PX = 40, STATION_CLEAR_PX = 20, SEAT_DETOUR = 1.5, NODE_JOIN_PX = 12, DEAD_DP_PX = 0.75;
const WOOD_RUIN_IN = 12, WOOD_RUIN_OUT = 40, WOOD_RUIN_R = 18, WOOD_STATION_R = 10, WOOD_VERTS = 20, WOOD_MIN_AREA = 30;
const inWin = (x, y) => x >= X0 && x < X1 && y >= Y0 && y < Y1;
const cellAt = (x, y) => inWin(x, y) ? Math.floor((y - Y0) / K) * N + Math.floor((x - X0) / K) : -1;
const cellXY = c => [X0 + (c % N + 0.5) * K, Y0 + (Math.floor(c / N) + 0.5) * K];
function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0;
  const qx = a[0] + t * dx, qy = a[1] + t * dy; return [Math.hypot(px - qx, py - qy), qx, qy];
}
function nearestOn(lines, x, y) {
  let best = [Infinity, x, y];
  for (const l of lines) for (let i = 1; i < l.length; i++) { const d = segDist(x, y, l[i - 1], l[i]); if (d[0] < best[0]) best = d; }
  return best;
}
const lenOf = c => { let s = 0; for (let i = 1; i < c.length; i++) s += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return s; };
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = segDist(pts[i][0], pts[i][1], pts[a], pts[b])[0]; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((p, i) => keep[i]);
}
function inRing(ring, x, y) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
// the DEM's mainland: the largest 8-connected land component (islets and the islands of the Paerāndas are left out)
let MAIN = null;
function mainland(H) {
  if (MAIN) return MAIN;
  const lab = new Int32Array(N * N).fill(-1), size = []; let best = -1;
  for (let c0 = 0; c0 < N * N; c0++) {
    if (H[c0] < 0 || lab[c0] >= 0) continue; const id = size.length, st = [c0]; lab[c0] = id; let n = 0;
    while (st.length) {
      const c = st.pop(); n++; const cx = c % N, cy = Math.floor(c / N);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const k = ny * N + nx;
        if (H[k] >= 0 && lab[k] < 0) { lab[k] = id; st.push(k); }
      }
    }
    size.push(n); if (best < 0 || n > size[best]) best = id;
  }
  MAIN = new Uint8Array(N * N); for (let c = 0; c < N * N; c++) MAIN[c] = lab[c] === best ? 1 : 0;
  return MAIN;
}
// the cheapest land path between two points over the DEM: 8-neighbour Dijkstra, step cost = length x (1 + |dh| / 20 m)
function landPath(H, a, b) {
  const M = mainland(H), snap = (x, y) => {
    let c = cellAt(x, y); if (c >= 0 && M[c]) return c;
    let best = -1, bd = Infinity;
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      const i = gy * N + gx; if (!M[i]) continue; const [cx, cy] = cellXY(i), d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  const s = snap(a[0], a[1]), t = snap(b[0], b[1]); if (s < 0 || t < 0) fail('no DEM land for a dead road');
  const m = 120, gx0 = Math.max(0, Math.min(s % N, t % N) - m), gx1 = Math.min(N - 1, Math.max(s % N, t % N) + m);
  const gy0 = Math.max(0, Math.min(Math.floor(s / N), Math.floor(t / N)) - m), gy1 = Math.min(N - 1, Math.max(Math.floor(s / N), Math.floor(t / N)) + m);
  const dist = new Map([[s, 0]]), prev = new Map(), heap = [[0, s]];
  const up = () => { let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] < heap[i][0] || (heap[p][0] === heap[i][0] && heap[p][1] <= heap[i][1])) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const down = () => { let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m2 = i;
    for (const k of [l, r]) if (k < heap.length && (heap[k][0] < heap[m2][0] || (heap[k][0] === heap[m2][0] && heap[k][1] < heap[m2][1]))) m2 = k;
    if (m2 === i) break; [heap[m2], heap[i]] = [heap[i], heap[m2]]; i = m2; } };
  while (heap.length) {
    const [d, c] = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; down(); }
    if (d > dist.get(c)) continue; if (c === t) break;
    const cx = c % N, cy = Math.floor(c / N);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy;
      if (nx < gx0 || nx > gx1 || ny < gy0 || ny > gy1) continue; const n = ny * N + nx; if (!M[n]) continue;
      const nd = d + (dx && dy ? Math.SQRT2 : 1) * (1 + Math.abs(H[n] - H[c]) / 20);
      if (!dist.has(n) || nd < dist.get(n)) { dist.set(n, nd); prev.set(n, c); heap.push([nd, n]); up(); }
    }
  }
  if (!dist.has(t)) fail('a dead road found no land path from ' + cellXY(s).map(r2) + ' to ' + cellXY(t).map(r2));
  const cells = [t]; while (cells[cells.length - 1] !== s) cells.push(prev.get(cells[cells.length - 1]));
  return cells.reverse().map(cellXY);
}
function routeThrough(H, way) {
  let out = [];
  for (let i = 1; i < way.length; i++) { const leg = landPath(H, way[i - 1], way[i]); out = out.concat(out.length ? leg.slice(1) : leg); }
  out[0] = way[0]; out[out.length - 1] = way[way.length - 1];
  return simplify(out, DEAD_DP_PX).map(p => [r2(p[0]), r2(p[1])]);
}
function pointAlong(coords, at) {
  let acc = 0;
  for (let i = 1; i < coords.length; i++) {
    const [ax, ay] = coords[i - 1], [bx, by] = coords[i], d = Math.hypot(bx - ax, by - ay);
    if (acc + d >= at && d > 0) { const t = (at - acc) / d; return [ax + t * (bx - ax), ay + t * (by - ay)]; }
    acc += d;
  }
  return coords[coords.length - 1];
}
function elderData(L, H) {
  const markers = rd('maps_markers.json'), anchors = rd('city-anchors.json'), wiki = rd('wiki-places.json'), traced = rd('traced-roads.json');
  const res = rd('filigree-reserves.json'), feet = res.footprints;
  const wikiT = new Set(wiki.map(w => fold(w.title)));
  const towns = markers.filter(m => m.type === 'Settlements' && inWin(m.x, m.y));
  const net = traced.edges.map(e => e.pts), netNames = new Set(traced.nodes.map(n => fold(n.name)));
  const names = [], dead = [], woods = [];

  // ruins: the ringed place the ruin stands on, by its wiki page
  const ruins = Object.entries(anchors).filter(([, a]) => a && a.kind === 'ruin' && inWin(a.atlasX, a.atlasY)).sort((p, q) => p[1].atlasY - q[1].atlasY || p[1].atlasX - q[1].atlasX);
  for (const [an, a] of ruins) {
    const m = markers.filter(k => k.type === 'Settlements' && Math.hypot(k.x - a.atlasX, k.y - a.atlasY) <= RUIN_PX && wikiT.has(fold(k.name)))[0];
    names.push(m ? {text: m.name, x: r2(a.atlasX), y: r2(a.atlasY), prov: 'canon', etym: 'the Māgosh ' + m.name + ', deserted after its sack in 745 A.B. (wiki: ' + m.name + ')', kind: 'ruin', ruin: an}
      : {text: null, x: r2(a.atlasX), y: r2(a.atlasY), prov: 'invented', kind: 'ruin', ruin: an});
  }

  // the Imperial provinces of the Leponnia page
  const lp = wiki.find(w => fold(w.title) === 'leponnia'), provs = [];
  if (!lp) fail('wiki-places.json has no Leponnia page');
  const re = /^Leponnia (\S+), being (.+)$/gm; let mm;
  while ((mm = re.exec(lp.content))) {
    const line = mm[2], mem = towns.filter(t => new RegExp('(^|[^\\p{L}])' + t.name + '($|[^\\p{L}])', 'u').test(line)).sort((p, q) => line.indexOf(p.name) - line.indexOf(q.name));
    if (mem.length) provs.push({name: 'Leponnia ' + mm[1], line, mem});
  }
  if (provs.length !== 3) fail('expected the three Imperial provinces on the Leponnia page, found ' + provs.length);
  const acc = provs.map(() => [0, 0, 0]);
  for (let c = 0; c < N * N; c++) {
    if (H[c] < 0) continue; const [x, y] = cellXY(c); let bi = -1, bd = PROV_PX;
    provs.forEach((p, i) => { for (const t of p.mem) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; bi = i; } } });
    if (bi >= 0) { acc[bi][0] += x; acc[bi][1] += y; acc[bi][2]++; }
  }
  provs.forEach((p, i) => {
    let [x, y] = [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]], c = cellAt(x, y);
    if (c < 0 || H[c] < 0) { let bd = Infinity; for (let k = 0; k < N * N; k++) if (H[k] >= 0) { const q = cellXY(k), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; c = k; } } [x, y] = cellXY(c); }
    names.push({text: p.name, x: r2(x), y: r2(y), prov: 'canon', etym: 'an Imperial province: ' + p.line + ' (wiki: Leponnia, Imperial Provinces)', kind: 'province'});
  });

  // dead roads (a): two Imperial province seats the printed roads join only by a detour of more than SEAT_DETOUR x the crow line
  const nodeBy = new Map(traced.nodes.map(n => [n.id, n])), adj = new Map();
  const link = (u, v, l) => { for (const [a, b] of [[u, v], [v, u]]) { if (!adj.has(a)) adj.set(a, []); adj.get(a).push([b, l]); } };
  for (const e of traced.edges) link(e.a, e.b, lenOf(e.pts));
  for (const m of traced.nodes) for (const n of traced.nodes) {                                   // a ring and the junction beside it are one place
    const d = Math.hypot(m.x - n.x, m.y - n.y); if (m.id < n.id && d <= NODE_JOIN_PX) link(m.id, n.id, d);
  }
  const netDist = (s, t) => {
    const d = new Map([[s, 0]]), done = new Set();
    for (;;) {
      let u = null; for (const [k, v] of d) if (!done.has(k) && (u === null || v < d.get(u) || (v === d.get(u) && k < u))) u = k;
      if (u === null) return Infinity; if (u === t) return d.get(u); done.add(u);
      for (const [v, l] of adj.get(u) || []) if (!d.has(v) || d.get(u) + l < d.get(v)) d.set(v, d.get(u) + l);
    }
  };
  const seats = provs.map(p => ({p, node: traced.nodes.find(n => fold(n.name) === fold(p.mem[0].name))})).filter(q => q.node);
  for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
    const A = seats[i].node, B = seats[j].node, crow = Math.hypot(A.x - B.x, A.y - B.y), via = netDist(A.id, B.id);
    if (via <= SEAT_DETOUR * crow) continue;
    if (!isFinite(via)) fail('the printed roads do not join ' + A.name + ' and ' + B.name + ' at all; check traced-roads.json');
    dead.push({name: null, prov: 'invented', coords: routeThrough(H, [[A.x, A.y], [B.x, B.y]]), geom: 'derived', kind: 'way',
      source: 'the Imperial road between the province seats ' + A.name + ' (' + seats[i].p.name + ') and ' + B.name + ' (' + seats[j].p.name + '): the printed roads join them only by ' +
        Math.round(via) + ' px against ' + Math.round(crow) + ' px as the crow flies'});
  }
  // dead roads (b): a town named in its province's line that no printed road and no dead road reaches, to the province's seat
  for (const p of provs) for (const t of p.mem.slice(1)) {
    if (netNames.has(fold(t.name)) || dead.some(d => nearestOn([d.coords], t.x, t.y)[0] < STATION_CLEAR_PX)) continue;
    const seat = p.mem[0], e0 = nearestOn(net, seat.x, seat.y);
    dead.push({name: null, prov: 'invented', coords: routeThrough(H, [[e0[1], e0[2]], [t.x, t.y]]), geom: 'derived', kind: 'track',
      source: p.name + ' runs "' + p.line + '"; no printed road reaches ' + t.name + ', so the province road from ' + seat.name + ' is dead'});
  }

  // deserted stations, a day's march apart
  const live = towns.concat(ruins.map(([n, a]) => ({name: n, x: a.atlasX, y: a.atlasY})));
  const stations = [];
  for (const d of dead) {
    const len = lenOf(d.coords);
    for (let s = STATION_PX; s <= len - STATION_CLEAR_PX; s += STATION_PX) {
      const [x, y] = pointAlong(d.coords, s);
      if (live.some(t => Math.hypot(t.x - x, t.y - y) < STATION_CLEAR_PX)) continue;
      const st = {text: null, x: r2(x), y: r2(y), prov: 'invented', kind: 'station', on: d.name ? d.name : null, road: dead.indexOf(d)};
      stations.push(st); names.push(st);
    }
  }

  // regrown wood: the ruin's hinterland and each station's fields
  const blocked = (x, y) => { const c = cellAt(x, y); return c < 0 || H[c] < 0 || feet.some(f => inFoot(f, x, y)) || res.reserves.some(w => inRing(w.ring, x, y)) ||
    ruins.some(([, a]) => Math.hypot(a.atlasX - x, a.atlasY - y) < WOOD_RUIN_IN); };
  const ring = (cx, cy, R) => {
    if (blocked(cx, cy)) return null;
    const [hx, hy] = hexOf(cx, cy), r = L.mulberry32(L.xmur3('elder_ring|' + hx + ',' + hy)()), out = [];
    for (let v = 0; v < WOOD_VERTS; v++) {
      const th = 2 * Math.PI * v / WOOD_VERTS, rad = R * (0.7 + 0.6 * r()); let ok = 0;
      for (let s = 0.5; s <= rad; s += 0.5) { if (blocked(cx + s * Math.cos(th), cy + s * Math.sin(th))) break; ok = s; }
      out.push([r2(cx + ok * Math.cos(th)), r2(cy + ok * Math.sin(th))]);
    }
    let a = 0; for (let i = 0, j = out.length - 1; i < out.length; j = i++) a += out[j][0] * out[i][1] - out[i][0] * out[j][1];
    return Math.abs(a / 2) >= WOOD_MIN_AREA ? out : null;
  };
  for (const [an, a] of ruins) {
    let sx = 0, sy = 0, n = 0;
    for (let c = 0; c < N * N; c++) {
      if (H[c] < 0) continue; const [x, y] = cellXY(c), d = Math.hypot(x - a.atlasX, y - a.atlasY);
      if (d >= WOOD_RUIN_IN && d <= WOOD_RUIN_OUT && !blocked(x, y)) { sx += x; sy += y; n++; }
    }
    if (!n) continue;
    const g = ring(sx / n, sy / n, WOOD_RUIN_R);
    if (g) woods.push({name: null, prov: 'invented', ring: g, geom: 'derived', kind: 'hinterland', source: 'the fields of ' + an + ', deserted after 745 A.B.'});
  }
  for (const st of stations) {
    const g = ring(st.x, st.y, WOOD_STATION_R);
    if (g) woods.push({name: null, prov: 'invented', ring: g, geom: 'derived', kind: 'station_fields', source: 'the fields of a deserted station on a dead road'});
  }
  return {names, dead_roads: dead, regrown_wood: woods, provinces: provs.length};
}

// ------------------------------------------------------------------ instances (S-s07-01, S-s07-03)
const hexOf = (x, y) => [Math.floor(x / HEX), Math.floor(y / HEX)];
const inFoot = (f, x, y) => Math.hypot(x - f.x, y - f.y) < f.r || (!!f.box && x >= f.box[0] && x <= f.box[2] && y >= f.box[1] && y <= f.box[3]);
function halfway(coords) {
  let tot = 0; for (let i = 1; i < coords.length; i++) tot += Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]);
  let acc = 0;
  for (let i = 1; i < coords.length; i++) {
    const [ax, ay] = coords[i - 1], [bx, by] = coords[i], d = Math.hypot(bx - ax, by - ay);
    if (acc + d >= tot / 2 && d > 0) { const t = (tot / 2 - acc) / d; return [ax + t * (bx - ax), ay + t * (by - ay)]; }
    acc += d;
  }
  return coords[0];
}
function areaCentroid(ring) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const c = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]; a += c; cx += (ring[j][0] + ring[i][0]) * c; cy += (ring[j][1] + ring[i][1]) * c;
  }
  return a ? [cx / (3 * a), cy / (3 * a)] : ring[0];
}
function instances(el, H, LIFT) {
  const list = [], push = (cls, x, y, extra) => { const [cx, cy] = hexOf(x, y); list.push({cls, cx, cy, p: 1, x: r2(x), y: r2(y), ...extra}); };
  const markers = rd('maps_markers.json'), anchors = rd('city-anchors.json'), charts = rd('detail-charts.json');
  const res = rd('filigree-reserves.json'), feet = res.footprints;
  if (!Array.isArray(feet) || !feet.length) fail('filigree-reserves.json carries no footprints (run tools/filigree-bake.js)');
  const painted = feet.filter(f => f.box);

  // landform_name: every non-principal top; a canon hill or mountain point in the hex names it
  const tops = rd('filigree-heights.json').tops, canonHill = new Set(markers.filter(m => m.type === 'Mountains and Hills').map(m => hexOf(m.x, m.y).join(',')));
  const byHex = new Map(); tops.forEach((t, i) => { const l = byHex.get(t.hex); if (l) l.push(i); else byHex.set(t.hex, [i]); });
  for (const [hex, ids] of byHex) {
    const hi = ids.reduce((b, i) => tops[i].h > tops[b].h ? i : b, ids[0]); let n = 1;
    for (const i of ids) {
      const t = tops[i], p = i === hi ? 1 : ++n;
      if (t.rank === 'principal' || canonHill.has(hex)) continue;
      const [cx, cy] = hex.split(',').map(Number);
      list.push({cls: 'landform_name', cx, cy, p, x: t.x, y: t.y, rank: t.rank});
    }
  }

  // homestead: ground tests of the density bible; islets, coast, hill and open_ground hexes take one
  const mask = readPng(path.join(DATA, 'filigree-mask-1x.png'));
  if (mask.w !== X1 - X0 || mask.h !== Y1 - Y0) fail('filigree-mask-1x.png is not ' + (X1 - X0) + ' px square');
  const clear = (x, y) => { const px = Math.floor(x - X0), py = Math.floor(y - Y0); return px >= 0 && py >= 0 && px < mask.w && py < mask.h ? mask.rgb[(py * mask.w + px) * 3 + 1] : 0; };
  const clearAround = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (clear(x + dx, y + dy) !== 255) return false; return true; };
  const cityChart = new Set(Object.entries(charts).filter(([, c]) => c && c.label === 'CITY CHART').map(([n]) => fold(n)));
  const anch = Object.entries(anchors).filter(([, a]) => a && isFinite(a.atlasX) && isFinite(a.atlasY));
  const ground = {}, unplaced = [], pathHexes = [];
  const marks = ((opt('filigree-structures.json') || {}).structures || []).map(q => [q.x, q.y]);
  const byMark = (x, y) => marks.some(([mx, my]) => Math.hypot(mx - x, my - y) < MARK_GAP);
  for (let cy = Math.floor(Y0 / HEX); cy * HEX < Y1; cy++) for (let cx = Math.floor(X0 / HEX); cx * HEX < X1; cx++) {
    const hx = cx * HEX + HEX / 2, hy = cy * HEX + HEX / 2;
    if (!(hx >= X0 && hx < X1 && hy >= Y0 && hy < Y1)) continue;                               // test 1: no_dem
    const b = DEM.bbox(H, cx * HEX, cy * HEX, cx * HEX + HEX, cy * HEX + HEX, 1);
    if (b.land_frac === null || b.land_frac === 0) continue;                                    // test 2: open_sea
    const here = anch.filter(([, a]) => a.atlasX >= cx * HEX && a.atlasX < cx * HEX + HEX && a.atlasY >= cy * HEX && a.atlasY < cy * HEX + HEX);
    let g;
    if (here.some(([n]) => cityChart.has(fold(n)))) g = 'painted_city';
    else if (here.some(([n]) => fold(n) === fold('Aldorūs'))) g = 'river_town';
    else if (here.some(([, a]) => a.kind === 'ruin')) g = 'ruin';
    else if (b.land_frac < 0.5 && b.hmax < 30) g = 'islets';
    else if (b.land_frac < 1) g = 'coast';
    else if (b.hmax - b.hmin >= 40) g = 'hill';
    else if (here.length) g = 'settlement';
    else g = 'open_ground';
    ground[g] = (ground[g] || 0) + 1;
    if (PATH_GROUNDS.includes(g)) pathHexes.push([cx, cy]);
    if (!['islets', 'coast', 'hill', 'open_ground'].includes(g)) continue;
    // a DEM land cell clear of ink, best clear all round and off every footprint; where the print's land and the DEM's
    // disagree, the centre of a clear print-land pixel of the hex instead; never inside a painted footprint
    const tiers = [[], [], [], [], [], []], grade = (x, y, t) => {
      if (painted.some(f => inFoot(f, x, y))) return;
      const c = clear(x, y);
      if (c === 255 && clearAround(x, y) && !feet.some(f => inFoot(f, x, y))) tiers[t].push([x, y]);
      else if (c === 255) tiers[t + 1].push([x, y]);
      else if (c > 0) tiers[t + 2].push([x, y]);
    };
    const gx0 = Math.max(0, Math.ceil((cx * HEX - X0) / K - 0.5)), gx1 = Math.min(N - 1, Math.ceil((cx * HEX + HEX - X0) / K - 0.5) - 1);
    const gy0 = Math.max(0, Math.ceil((cy * HEX - Y0) / K - 0.5)), gy1 = Math.min(N - 1, Math.ceil((cy * HEX + HEX - Y0) / K - 0.5) - 1);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) if (H[gy * N + gx] >= 0) grade(X0 + (gx + 0.5) * K, Y0 + (gy + 0.5) * K, 0);
    if (!tiers[0].length && !tiers[1].length && !tiers[2].length)
      for (let y = Math.max(Y0, cy * HEX); y < Math.min(Y1, cy * HEX + HEX); y++) for (let x = Math.max(X0, cx * HEX); x < Math.min(X1, cx * HEX + HEX); x++) grade(x + 0.5, y + 0.5, 3);
    const cands = tiers.find(t => t.length);
    if (!cands) { unplaced.push(cx + ',' + cy); continue; }                                    // no print land in the hex at all
    list.push({cls: 'homestead', cx, cy, p: 1, x: null, y: null, ground: g, place: (it, r) => {
      const n = cands.length, i0 = Math.floor(r() * n);                                         // the drawn cell, or the next one in
      let k = 0; while (k < n && byMark(...cands[(i0 + k) % n])) k++;                           // list order clear of every structure
      const [x, y] = cands[(i0 + (k < n ? k : 0)) % n]; it.x = r2(x); it.y = r2(y);
    }});
  }

  // blazed_path (B-17, U29): a hex whose ground class names a path takes the sim branch when sim-roads.json marks it crossed
  // (the road is drawn there and named once, at the hex of its half-length point; a road that retraces another is not
  // named), else a minted path: entry and exit on shared hex edges (each edge's crossing point drawn once, on its own
  // stream, clear print land on both sides, off painted footprints), edges toward a neighbouring path hex first, a waypoint
  // on clear land off painted footprints; place draws first on the instance's stream, then its name
  const sr = opt('sim-roads.json'), crossed = new Set(sr ? sr.crossings.map(c => c.cell) : []);
  for (const q of (sr && sr.roads) || []) {
    if (q.retraces || !Array.isArray(q.pts) || q.pts.length < 2) continue;
    const [x, y] = halfway(q.pts); push('blazed_path', x, y, {kind: null, ref: 'sim:' + q.id, branch: 'sim'});
  }
  const offPaint = (x, y) => !painted.some(f => inFoot(f, x, y));
  const ok = (x, y) => clear(x, y) === 255 && offPaint(x, y);
  const pathSet = new Set(pathHexes.map(h => h.join(','))), edgeMemo = new Map(), stream = key => LIFT.mulberry32(LIFT.xmur3(key)());
  const edgePoint = id => {
    if (edgeMemo.has(id)) return edgeMemo.get(id);
    const [d, c] = id.split(':'), [ex, ey] = c.split(',').map(Number), cands = [];
    for (let t = 2; t < HEX - 2; t++) {
      if (d === 'h') { const x = ex * HEX + t + 0.5, y = ey * HEX; if (ok(x, y - 0.5) && ok(x, y + 0.5)) cands.push([x, y]); }
      else { const x = ex * HEX, y = ey * HEX + t + 0.5; if (ok(x - 0.5, y) && ok(x + 0.5, y)) cands.push([x, y]); }
    }
    const p = cands.length ? cands[Math.floor(stream('blazed_path|edge|' + id)() * cands.length)] : null;
    edgeMemo.set(id, p); return p;
  };
  const unplacedPaths = [];
  for (const [cx, cy] of pathHexes) {
    if (crossed.has(cx + ',' + cy)) continue;
    const inner = [];
    for (let y = Math.max(Y0, cy * HEX); y < Math.min(Y1, cy * HEX + HEX); y++) for (let x = Math.max(X0, cx * HEX); x < Math.min(X1, cx * HEX + HEX); x++)
      if (ok(x + 0.5, y + 0.5)) inner.push([x + 0.5, y + 0.5]);
    const edges = [['h:' + cx + ',' + cy, [cx, cy - 1]], ['v:' + (cx + 1) + ',' + cy, [cx + 1, cy]], ['h:' + cx + ',' + (cy + 1), [cx, cy + 1]], ['v:' + cx + ',' + cy, [cx - 1, cy]]]
      .map(([id, nb]) => ({p: edgePoint(id), toward: pathSet.has(nb.join(','))}));
    if (!inner.length && edges.filter(e => e.p).length < 2) { unplacedPaths.push(cx + ',' + cy); continue; }
    const hx = cx * HEX + HEX / 2, hy = cy * HEX + HEX / 2, nearest = (tx, ty) => inner.reduce((b, q) => !b || Math.hypot(q[0] - tx, q[1] - ty) < Math.hypot(b[0] - tx, b[1] - ty) ? q : b, null);
    const place = (it, r) => {
      const sc = edges.map(e => ({p: e.p, s: (e.toward ? 2 : 0) + r()})), kind = pick(r, Object.keys(TAILS.blazed_path)), jit = r() - 0.5;
      const use = sc.filter(e => e.p).sort((a, b) => b.s - a.s).map(e => e.p);
      let a = use[0], b = use[1];
      if (!a) { a = nearest(hx, hy); b = inner.reduce((m, q) => Math.hypot(q[0] - a[0], q[1] - a[1]) > Math.hypot(m[0] - a[0], m[1] - a[1]) ? q : m, a); }
      else if (!b) b = nearest(hx, hy);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, tx = (a[0] + b[0]) / 2 - dy / l * jit * PATH_JITTER, ty = (a[1] + b[1]) / 2 + dx / l * jit * PATH_JITTER;
      const m = nearest(tx, ty) || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      it.kind = kind; it.x = r2(m[0]); it.y = r2(m[1]); it.coords = [a, m, b].map(([x, y]) => [r2(x), r2(y)]);
    };
    list.push({cls: 'blazed_path', cx, cy, p: 1, x: hx, y: hy, kind: null, ref: 'mint:blazed_path:' + cx + ',' + cy, branch: 'mint', place});
  }
  const halts = opt('filigree-halts.json');
  for (const q of (halts && halts.halts) || []) {
    if (q.name || feet.some(f => inFoot(f, q.x, q.y))) continue;                                // in a town the town is the waystation
    if (!TAILS.caravan_halt[q.kind]) fail('caravan halt of unknown kind ' + JSON.stringify(q.kind));
    push('caravan_halt', q.x, q.y, {kind: q.kind, ref: q.id || null});
  }

  // reserve_wash: every unnamed reserve, at its wash centroid
  for (const w of res.reserves) {
    if (w.name) continue;
    const [x, y] = w.wash_centroid || w.centroid;
    const near = Math.min(...feet.map(f => Math.hypot(x - f.x, y - f.y) - f.r));
    push('reserve_wash', x, y, {kind: near <= COMMONS_PX ? 'commons' : w.cells >= CHASE_CELLS ? 'chase' : 'grove', ref: w.id});
  }

  // the Elder Chart's owed names (U25: computed by elderData, never read back from filigree-elder.json)
  const owed = q => q && (q.prov === 'invented' || !(q.text || q.name));
  for (const q of el.names) if (owed(q)) push('old_survey', q.x, q.y, {elder: q});
  for (const q of el.dead_roads) if (owed(q) && q.coords.length > 1) { const [x, y] = halfway(q.coords); push('dead_road', x, y, {elder: q, kind: q.kind}); }
  for (const q of el.regrown_wood) if (owed(q) && q.ring.length > 2) { const [x, y] = areaCentroid(q.ring); push('regrown_wood', x, y, {elder: q}); }

  // two instances of one class in one hex (paths, halts, reserves, elder ink): |p2, |p3 by position
  const seen = new Map();
  for (const it of list.filter(i => i.cls !== 'landform_name').sort((a, b) => a.y - b.y || a.x - b.x)) {
    const k = it.cls + '|' + it.cx + ',' + it.cy, n = (seen.get(k) || 0) + 1; seen.set(k, n); it.p = n;
  }
  for (const it of list) it.key = it.cls + '|' + it.cx + ',' + it.cy + (it.p > 1 ? '|p' + it.p : '');
  list.sort((a, b) => a.cx - b.cx || a.cy - b.cy || CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls) || a.p - b.p);
  if (new Set(list.map(i => i.key)).size !== list.length) fail('duplicate instance key');
  return {list, ground, unplaced, unplacedPaths};
}

// ------------------------------------------------------------------ the canon blocklist (S-s07-06)
function blocklist() {
  const s = new Set(FIXED_BLOCK.map(fold)), add = n => { if (n) s.add(fold(n)); };
  for (const g of rd('gazetteer.json')) if (g.prov !== 'invented') add(g.name);
  for (const m of rd('maps_markers.json')) add(m.name);
  for (const n of Object.keys(rd('city-anchors.json'))) add(n);
  const pois = rd('chart-pois.json'); for (const k in pois) for (const p of pois[k] || []) add(p && p.name);
  for (const w of rd('wiki-places.json')) add(w.title);
  return s;
}

// ------------------------------------------------------------------ sayability (S-s07-05)
function sayable(stem) {
  const letters = [...stem.normalize('NFC')].length;
  if (letters < 4 || letters > 10) return false;
  const toks = stem.toLowerCase().match(/ph|th|kh|sh|zh|gh|./g);
  let cons = 0, vow = 0;
  for (const t of toks) {
    if (/^[aeiouāēīōū]$/.test(t)) { vow++; cons = 0; if (vow >= 3) return false; }
    else if (/^[a-z]+$/.test(t) || t.length > 1) { cons++; vow = 0; if (cons >= 4) return false; }
    else return false;                                                                         // a letter outside the Patrinaic alphabet
  }
  return true;
}

// ------------------------------------------------------------------ the mint
function main() {
  prereqs();
  const L = lift(), ROOTS = L.PATRINAIC_ROOTS, OLD = olderForms(ROOTS), BLOCK = blocklist(), H = DEM.load(), EL = elderData(L, H);
  for (const q of [...EL.names, ...EL.dead_roads, ...EL.regrown_wood]) if (q.prov === 'canon') BLOCK.add(fold(q.text || q.name));
  const stream = key => L.mulberry32(L.xmur3(key)());
  const vName = new Set(VETO.filter(v => v.name).map(v => fold(v.name))), vRoot = new Set(VETO.filter(v => v.root).map(v => fold(v.root)));
  const compound = r => { const a = pick(r, ROOTS), b = pick(r, ROOTS); return {stem: L.patJoin(a[0], b[0].toLowerCase()), gloss: a[1] + '-' + b[1], roots: [a[0], b[0]]}; };
  const plain = r => { const a = pick(r, ROOTS); return {stem: a[0], gloss: a[1], roots: [a[0]]}; };
  const stem = r => pick(r, [0, 0, 1]) ? compound(r) : plain(r);
  const elder = r => { const a = pick(r, ROOTS), o = OLD.get(a[0]); return o ? {stem: o, gloss: 'elder ' + a[1], roots: [a[0]]} : compound(r); };
  const tail = (cls, kind, r) => TAILS[cls][kind] || pick(r, Object.values(TAILS[cls]));
  function draw(it, r, attempt) {
    let s, name;
    switch (it.cls) {
      case 'landform_name': { const head = pick(r, L.heads); s = stem(r); name = head + s.stem; break; }
      case 'homestead':
        if (attempt < HOME_COMPOUND_FROM) {
          const ro = pick(r, ROOTS), sf = pick(r, L.sufs);
          s = {stem: L.patJoin(ro[0] + (/[aeiouāēīōū]$/i.test(ro[0]) ? sf[1] : ''), sf[0]), gloss: sf[2].replace('%', ro[1]), roots: [ro[0]]};
        } else s = compound(r);
        name = s.stem; break;
      case 'old_survey': s = elder(r); name = s.stem; break;
      case 'dead_road': case 'regrown_wood': s = elder(r); name = s.stem + tail(it.cls, it.cls === 'dead_road' ? it.kind : null, r); break;
      default: s = stem(r); name = s.stem + tail(it.cls, it.kind, r);
    }
    return {...s, name};
  }
  const passes = (c, used) => sayable(c.stem) && !c.echo && new Set(c.roots).size === c.roots.length && !L.taut.test(c.gloss) &&
    !BARRED.test(c.name) && !BARRED.test(c.gloss) && !used.has(fold(c.name));
  const struck = c => vName.has(fold(c.name)) || c.roots.some(x => vRoot.has(fold(x))) || BLOCK.has(fold(c.stem)) || BLOCK.has(fold(c.name));
  function mint(it, from, used, strict) {
    for (let a = from; a < MAX_ATTEMPT; a++) {
      let r;
      if (a === 0) {
        r = stream(it.key);
        if (it.place) it.place(it, r);                                                         // place draws first
      } else r = stream(it.key + '|a' + a);
      const c = draw(it, r, a); c.echo = L.echo.test(c.stem.toLowerCase());
      if (passes(c, used) && (!strict || !struck(c))) return {...c, attempt: a};
    }
    fail('instance ' + it.key + ' reached attempt ' + MAX_ATTEMPT + ' with no name; nothing written (S-s07-04)');
  }

  const {list, ground, unplaced, unplacedPaths} = instances(EL, H, L), used = new Set(), got = new Map();
  for (const it of list) { const c = mint(it, 0, used, false); used.add(fold(c.name)); got.set(it, c); }   // pass 1
  let restruck = 0;
  for (const it of list) {                                                                      // pass 2: struck records only
    if (!struck(got.get(it))) continue;
    const c = mint(it, got.get(it).attempt + 1, used, true); used.add(fold(c.name)); got.set(it, c); restruck++;
  }
  const names = list.map(it => {
    const c = got.get(it), rec = {key: it.key, class: it.cls, cell: it.cx + ',' + it.cy, x: it.x, y: it.y, name: c.name, gloss: c.gloss, prov: 'invented', attempt: c.attempt};
    if (it.rank) rec.rank = it.rank;
    const kind = it.kind || (TAILS[it.cls] && Object.keys(TAILS[it.cls]).find(k => c.name.endsWith(TAILS[it.cls][k])));
    if (kind) rec.kind = kind;
    if (it.ref) rec.ref = it.ref;
    if (it.branch) rec.branch = it.branch;
    if (it.coords) rec.coords = it.coords;
    return rec;
  });
  const folded = new Set(names.map(n => fold(n.name)));
  if (folded.size !== names.length) fail('two records share a folded name');
  for (const n of names) if (!n.name || BLOCK.has(fold(n.name)) || vName.has(fold(n.name))) fail('record ' + n.key + ' failed the final check');

  // the Elder Chart's file: each owed name takes its minted record's name, key and gloss
  for (const it of list) if (it.elder) {
    const q = it.elder, c = got.get(it);
    if (it.cls === 'old_survey') { q.text = c.name; q.etym = c.gloss; } else q.name = c.name;
    q.key = it.key;
  }
  for (const q of EL.names) if (q.kind === 'station') q.on = EL.dead_roads[q.road].name;
  const elderJson = JSON.stringify({version: 1, date: DATE, tool: 'tools/mint-names.js',
    note: 'the Elder Chart\'s ink (S-s04-08, B-40): canon old names first, else minted (prov "invented", each a record of filigree-names.json and a line of docs/filigree/names-for-owner.md); geometry derived from canon data; never edit by hand',
    sources: ['maps_markers.json', 'city-anchors.json', 'wiki-places.json (Lepon; Leponnia, Imperial Provinces)', 'traced-roads.json', 'filigree-reserves.json', 'EPESHU_HF (index.html)'],
    counts: {names: EL.names.length, canon_names: EL.names.filter(q => q.prov === 'canon').length, dead_roads: EL.dead_roads.length, regrown_wood: EL.regrown_wood.length},
    names: EL.names.map(q => { const o = {text: q.text, x: q.x, y: q.y, prov: q.prov, etym: q.etym, kind: q.kind, hex: hexOf(q.x, q.y).join(',')};
      if (q.ruin) o.ruin = q.ruin; if (q.on) o.on = q.on; if (q.key) o.key = q.key; return o; }),
    dead_roads: EL.dead_roads.map(q => { const o = {name: q.name, prov: q.prov, kind: q.kind, geom: q.geom, source: q.source}; if (q.key) o.key = q.key; o.coords = q.coords; return o; }),
    regrown_wood: EL.regrown_wood.map(q => { const o = {name: q.name, prov: q.prov, kind: q.kind, geom: q.geom, source: q.source}; if (q.key) o.key = q.key; o.ring = q.ring; return o; })
  }) + '\n';
  for (const q of [...EL.names.map(n => n.text), ...EL.dead_roads.map(n => n.name), ...EL.regrown_wood.map(n => n.name)]) if (!q) fail('an Elder Chart record has no name');

  const counts = Object.fromEntries(CLASSES.map(c => [c, names.filter(n => n.class === c).length]));
  const json = JSON.stringify({version: 1, date: DATE, prov: 'invented', tool: 'tools/mint-names.js',
    note: 'minted from the Patrinaic roots of index.html (R9); canon names are not in this file; veto in tools/mint-names.js VETO, never by hand',
    counts, unplaced_homesteads: unplaced, unplaced_note: 'owed hexes of a homestead class with no print land outside a painted footprint: no dot, no name',
    unplaced_paths: unplacedPaths, unplaced_paths_note: 'hexes of a path class with no sim road vertex, no clear print land off a painted footprint and fewer than two usable edges: no path',
    paths_note: 'blazed_path records: branch "sim" names a sim road of sim-roads.json once (ref sim:<id>, at its half-length point); branch "mint" is a minted path (ref mint:blazed_path:<cx,cy>) whose coords run edge, waypoint, edge; never dotted',
    names}, null, 1) + '\n';
  const md = ownerList(names, counts, EL);
  fs.writeFileSync(OUT_JSON, json); fs.writeFileSync(OUT_MD, md); fs.writeFileSync(OUT_ELDER, elderJson);
  process.stdout.write(JSON.stringify({date: DATE, wrote: ['maps-site/data/filigree-names.json', 'docs/filigree/names-for-owner.md', 'maps-site/data/filigree-elder.json'], counts,
    elder: {names: EL.names.length, dead_roads: EL.dead_roads.length, regrown_wood: EL.regrown_wood.length},
    restruck, veto: VETO.length, ground_classes: ground,
    unplaced_homesteads: unplaced, unplaced_paths: unplacedPaths, older_forms: OLD.size}) + '\n');
}

// ------------------------------------------------------------------ the owner's list (S-s07-09): exactly the records of the JSON
const TITLES = {landform_name: 'Heights, ridges and knolls', homestead: 'Steadings', blazed_path: 'Blazed paths', caravan_halt: 'Caravan halts',
  reserve_wash: 'Warded woods', old_survey: 'Old names (Elder Chart)', dead_road: 'Dead roads (Elder Chart)', regrown_wood: 'Regrown woods (Elder Chart)'};
function ownerList(names, counts, EL) {
  const esc = s => String(s).replace(/\|/g, '\\|'), o = [];
  o.push('# Invented names for the owner', '', 'Date: ' + DATE + '. Written by `node tools/mint-names.js`; never edit this file by hand.', '',
    'Where the land of Leponnia has no canon name, the table map gives it one drawn from the Patrinaic roots of the DM\'s',
    'dictionary (ruling R9). Every name below is invented (`prov: "invented"`), lives in `maps-site/data/filigree-names.json`',
    'and joins the gazetteer as invented; the atlas search never shows it. Canon names always come first.', '',
    '## How to veto a name', '',
    '1. Open `tools/mint-names.js` and add an entry to the `VETO` list: `{name: \'Mount Drāg\'}` strikes that one name;',
    '   `{root: \'Drāg\'}` strikes every name built on that root. Add a comment saying who struck it and when.',
    '2. Run `node tools/mint-names.js`, then `node tools/build-gazetteer.js`.',
    '3. Only the struck names change (and, on a rare clash, one other re-minted name). The dots and marks never move.', '',
    'There is no cap on invented names. Veto once the list of places is settled: a new canon name in a hex can shift later names.', '',
    'Counts: ' + CLASSES.map(c => c + ' ' + counts[c]).join(', ') + '.', '');
  for (const c of CLASSES) {
    const rows = names.filter(n => n.class === c);
    o.push('## ' + TITLES[c] + ' (`' + c + '`, ' + rows.length + ')', '');
    if (!rows.length) { o.push('None yet: the data this class is minted from has not been baked.', ''); continue; }
    o.push('| name | gloss | cell | attempt | prov |', '|---|---|---|---|---|');
    for (const n of rows) o.push('| ' + esc(n.name) + ' | ' + esc(n.gloss) + ' | ' + n.cell + ' | ' + n.attempt + ' | ' + n.prov + ' |');
    o.push('');
  }
  const canon = [...EL.names.filter(q => q.prov === 'canon').map(q => [q.text, q.kind]), ...EL.dead_roads.filter(q => q.prov === 'canon').map(q => [q.name, 'dead road']),
    ...EL.regrown_wood.filter(q => q.prov === 'canon').map(q => [q.name, 'regrown wood'])];
  o.push('## Canon names on the Elder Chart (' + canon.length + ')', '',
    'Not minted and not yours to veto here: these come from the wiki and the atlas data, and `maps-site/data/filigree-elder.json`',
    'carries them beside the invented names above. The Elder Chart holds ' + EL.names.length + ' old names, ' + EL.dead_roads.length + (EL.dead_roads.length === 1 ? ' dead road and ' : ' dead roads and ') +
    EL.regrown_wood.length + (EL.regrown_wood.length === 1 ? ' regrown wood.' : ' regrown woods.'), '', '| name | kind |', '|---|---|');
  for (const [n, k] of canon) o.push('| ' + esc(n) + ' | ' + k + ' |');
  o.push('');
  return o.join('\n');
}

main();
