#!/usr/bin/env node
// mint-names.js - the Filigree name mint (U10, 2026-12-31; sheet-spec /names, section 13, S-s07-01..10, S-s10-04, S-s01-09).
// Usage: node tools/mint-names.js        then: node tools/build-gazetteer.js
// Canon first: only an unnamed instance gets a name, drawn offline from the DM's Patrinaic roots. Writes
//   maps-site/data/filigree-names.json   {version:1, date, names:[{key, class, cell, x, y, name, gloss, prov:"invented", attempt, ...}]}
//   docs/filigree/names-for-owner.md     every record of the JSON, one table per class, with how to veto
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
//   blazed_path    maps-site/data/filigree-paths.json {paths:[{coords:[[x,y]..], kind?, name?}]}: hex of the half-length point
//   caravan_halt   maps-site/data/filigree-halts.json {halts:[{x, y, kind: ford|stair|landing|beacon, name?}]}; a node inside a
//                  settlement footprint is not drawn and is not named
//   reserve_wash   every reserve of filigree-reserves.json with no name, at its wash centroid
//   old_survey, dead_road, regrown_wood  every prov "invented" (or empty) name of maps-site/data/filigree-elder.json
// Key class|cx,cy[|pN]; stream mulberry32(xmur3(key)()); place draws first on it, attempt 0 carries on; attempt k>0 draws the
// name only on key|ak. Pass 1 mints in order (cx, cy, class, peak) under the sayability rules and one used set; pass 2 re-mints
// only the records struck by VETO or the canon blocklist. Attempt 1000 fails the run and nothing is written.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DEM = require('./filigree-dem.js');

const DATE = '2026-12-31';
const REPO = path.join(__dirname, '..'), DATA = path.join(REPO, 'maps-site', 'data');
const OUT_JSON = path.join(DATA, 'filigree-names.json'), OUT_MD = path.join(REPO, 'docs', 'filigree', 'names-for-owner.md');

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
function instances() {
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
  const H = DEM.load(), mask = readPng(path.join(DATA, 'filigree-mask-1x.png'));
  if (mask.w !== X1 - X0 || mask.h !== Y1 - Y0) fail('filigree-mask-1x.png is not ' + (X1 - X0) + ' px square');
  const clear = (x, y) => { const px = Math.floor(x - X0), py = Math.floor(y - Y0); return px >= 0 && py >= 0 && px < mask.w && py < mask.h ? mask.rgb[(py * mask.w + px) * 3 + 1] : 0; };
  const clearAround = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (clear(x + dx, y + dy) !== 255) return false; return true; };
  const cityChart = new Set(Object.entries(charts).filter(([, c]) => c && c.label === 'CITY CHART').map(([n]) => fold(n)));
  const anch = Object.entries(anchors).filter(([, a]) => a && isFinite(a.atlasX) && isFinite(a.atlasY));
  const ground = {}, unplaced = [];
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
    list.push({cls: 'homestead', cx, cy, p: 1, x: null, y: null, cands, ground: g});
  }

  // blazed_path and caravan_halt: from their data files once a unit writes them
  const paths = opt('filigree-paths.json');
  for (const q of (paths && paths.paths) || []) {
    if (q.name || !Array.isArray(q.coords) || q.coords.length < 2) continue;
    const [x, y] = halfway(q.coords); push('blazed_path', x, y, {kind: TAILS.blazed_path[q.kind] ? q.kind : null, ref: q.id || null});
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

  // the Elder Chart's invented names, once filigree-elder.json exists
  const el = opt('filigree-elder.json'), owed = q => q && (q.prov === 'invented' || !(q.text || q.name));
  if (el) {
    for (const q of el.names || []) if (owed(q)) push('old_survey', q.x, q.y, {});
    for (const q of el.dead_roads || []) if (owed(q) && Array.isArray(q.coords) && q.coords.length > 1) { const [x, y] = halfway(q.coords); push('dead_road', x, y, {}); }
    for (const q of el.regrown_wood || []) if (owed(q) && Array.isArray(q.ring) && q.ring.length > 2) { const [x, y] = areaCentroid(q.ring); push('regrown_wood', x, y, {}); }
  }

  // two instances of one class in one hex (paths, halts, reserves, elder ink): |p2, |p3 by position
  const seen = new Map();
  for (const it of list.filter(i => i.cls !== 'landform_name').sort((a, b) => a.y - b.y || a.x - b.x)) {
    const k = it.cls + '|' + it.cx + ',' + it.cy, n = (seen.get(k) || 0) + 1; seen.set(k, n); it.p = n;
  }
  for (const it of list) it.key = it.cls + '|' + it.cx + ',' + it.cy + (it.p > 1 ? '|p' + it.p : '');
  list.sort((a, b) => a.cx - b.cx || a.cy - b.cy || CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls) || a.p - b.p);
  if (new Set(list.map(i => i.key)).size !== list.length) fail('duplicate instance key');
  return {list, ground, unplaced};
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
  const L = lift(), ROOTS = L.PATRINAIC_ROOTS, OLD = olderForms(ROOTS), BLOCK = blocklist();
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
      case 'dead_road': case 'regrown_wood': s = elder(r); name = s.stem + tail(it.cls, null, r); break;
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
        if (it.cands) { const [x, y] = it.cands[Math.floor(r() * it.cands.length)]; it.x = r2(x); it.y = r2(y); }   // place draws first
      } else r = stream(it.key + '|a' + a);
      const c = draw(it, r, a); c.echo = L.echo.test(c.stem.toLowerCase());
      if (passes(c, used) && (!strict || !struck(c))) return {...c, attempt: a};
    }
    fail('instance ' + it.key + ' reached attempt ' + MAX_ATTEMPT + ' with no name; nothing written (S-s07-04)');
  }

  const {list, ground, unplaced} = instances(), used = new Set(), got = new Map();
  for (const it of list) { const c = mint(it, 0, used, false); used.add(fold(c.name)); got.set(it, c); }   // pass 1
  let restruck = 0;
  for (const it of list) {                                                                      // pass 2: struck records only
    if (!struck(got.get(it))) continue;
    const c = mint(it, got.get(it).attempt + 1, used, true); used.add(fold(c.name)); got.set(it, c); restruck++;
  }
  const names = list.map(it => {
    const c = got.get(it), rec = {key: it.key, class: it.cls, cell: it.cx + ',' + it.cy, x: it.x, y: it.y, name: c.name, gloss: c.gloss, prov: 'invented', attempt: c.attempt};
    if (it.rank) rec.rank = it.rank;
    if (it.kind) rec.kind = it.kind;
    if (it.ref) rec.ref = it.ref;
    return rec;
  });
  const folded = new Set(names.map(n => fold(n.name)));
  if (folded.size !== names.length) fail('two records share a folded name');
  for (const n of names) if (!n.name || BLOCK.has(fold(n.name)) || vName.has(fold(n.name))) fail('record ' + n.key + ' failed the final check');

  const counts = Object.fromEntries(CLASSES.map(c => [c, names.filter(n => n.class === c).length]));
  const json = JSON.stringify({version: 1, date: DATE, prov: 'invented', tool: 'tools/mint-names.js',
    note: 'minted from the Patrinaic roots of index.html (R9); canon names are not in this file; veto in tools/mint-names.js VETO, never by hand',
    counts, unplaced_homesteads: unplaced, unplaced_note: 'owed hexes of a homestead class with no print land outside a painted footprint: no dot, no name', names}, null, 1) + '\n';
  const md = ownerList(names, counts);
  fs.writeFileSync(OUT_JSON, json); fs.writeFileSync(OUT_MD, md);
  process.stdout.write(JSON.stringify({date: DATE, wrote: ['maps-site/data/filigree-names.json', 'docs/filigree/names-for-owner.md'], counts,
    restruck, veto: VETO.length, ground_classes: ground,
    unplaced_homesteads: unplaced, older_forms: OLD.size}) + '\n');
}

// ------------------------------------------------------------------ the owner's list (S-s07-09): exactly the records of the JSON
const TITLES = {landform_name: 'Heights, ridges and knolls', homestead: 'Steadings', blazed_path: 'Blazed paths', caravan_halt: 'Caravan halts',
  reserve_wash: 'Warded woods', old_survey: 'Old names (Elder Chart)', dead_road: 'Dead roads (Elder Chart)', regrown_wood: 'Regrown woods (Elder Chart)'};
function ownerList(names, counts) {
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
  return o.join('\n');
}

main();
