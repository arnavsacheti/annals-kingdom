#!/usr/bin/env node
'use strict';
// Hand-test question computer: node tools/filigree-handq.js --out <path>
// Pure function of the baked data, views.json and the spec's fixtures. A named height counts only when its number is
// whole and at least NAME_SHARE of its name stands clear of every mask disc and inside the map, so it can be read off
// the masked capture. Disc rule, footprints and label anchoring mirror tools/filigree-capture.js and the atlas's
// filAnchorOff. rivers.json and the anchor/marker files are read too: the river and the mask discs live there, and
// gates/hand-chrome.json: the atlas controls over the map, which hide what lies under them as a disc does.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DATE = '2026-12-31', VIEWS = ['V2', 'V3', 'V4'], NZ = 4, PER_VIEW = 10, NAME_SHARE = 0.8, CLEAR = 8;
// the atlas masthead and foot take this much of the reference viewport's height; the map is the rest
const CHROME_H = 80, LINE_H = 14.4, DIGIT_W = 6;
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const FOOT = {capital: 26, town: 14, village: 9, ruin: 8}, DISC_MIN = 96, DISC_OTHER = 48;

const out = (() => { const i = process.argv.indexOf('--out'); return i > 0 ? process.argv[i + 1] : null; })();
if (!out) { console.error('usage: node tools/filigree-handq.js --out <path>'); process.exit(2); }

const spec = read('docs/filigree/sheet-spec.json').fixtures;
const handFx = spec.hand_test || {};   // the spec carries the hand-test fixtures as /fixtures/{masks,reference_viewport}
const VP = handFx.reference_viewport || spec.reference_viewport;
const MAP = {w: VP.w, h: VP.h - CHROME_H};
const gate = read('docs/filigree/gates/views.json').views;
const heights = read('maps-site/data/filigree-heights.json').tops;
const names = read('maps-site/data/filigree-names.json').names;
const bake = read('maps-site/data/filigree-labels.json').labels;
const road = read('maps-site/data/filigree-road.json').coast_road;
const rivers = read('maps-site/data/rivers.json').reaches;
const anchors = read('maps-site/data/city-anchors.json');
const markers = read('maps-site/data/maps_markers.json');
const chrome = read('docs/filigree/gates/hand-chrome.json').views;   // the atlas controls over the map hide what lies under them

const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angle = (a, b) => (Math.atan2(b.x - a.x, a.y - b.y) * 180 / Math.PI + 360) % 360;   // top-origin px, north up
const dir8 = deg => DIRS[Math.round(deg / 45) % 8];
const offAxis = deg => Math.abs(((deg + 22.5) % 45) - 22.5);

const baked = {};
bake.forEach(r => { baked[r.class + '|' + r.id] = r; });
const nameAt = {};
names.forEach(r => { if (r.class === 'landform_name') nameAt[r.x + ',' + r.y] = r; });

// radii capped at 0.4 (settlement) and 0.2 (others) of the map's shorter side in atlas px at zoom z, as the capture caps them
function discsFor(maskName, z) {
  const own = fold(maskName), a = anchors[maskName];
  if (!a) throw new Error('no anchor for the masked town of a hand-test view');
  const f = FOOT[a.kind] != null ? FOOT[a.kind] : 9, S = Math.min(MAP.w, MAP.h) / Math.pow(2, z - NZ);
  const main = {x: a.atlasX, y: a.atlasY, r: Math.min(Math.max(DISC_MIN, 1.5 * 2 * f), 0.4 * S)}, rO = Math.min(DISC_OTHER, 0.2 * S);
  const others = markers.map(m => ({name: m.name, x: m.x, y: m.y}))
    .concat(Object.keys(anchors).map(k => ({name: k, x: anchors[k].atlasX, y: anchors[k].atlasY})))
    .filter(p => isFinite(p.x) && isFinite(p.y) && fold(p.name) !== own)
    .map(p => ({x: p.x, y: p.y, r: rO}));
  return {main, all: [main].concat(others)};
}
const inDisc = (p, ds) => ds.some(d => dist(p, d) <= d.r);

// the label block's box in atlas px at zoom z
function labelBox(rec, z, mr) {
  const k = Math.floor(z * 20 + 1e-6), st = rec.steps.fine;
  let a = st[0][1];
  for (let i = 1; i < st.length && st[i][0] <= k; i++) a = st[i][1];
  const parts = String(a).split('+'), e = parts[1] ? +parts[1] : 0, d = mr + 2 + e, q = d * Math.SQRT1_2;
  const w = rec.box[0], h = rec.box[1], s = Math.pow(2, z - NZ), side = parts[0];
  const o = {NE: [q, -q - h], E: [d, -h / 2], SE: [q, q], NW: [-q - w, -q - h], W: [-d - w, -h / 2], SW: [-q - w, q], N: [-w / 2, -d - h], S: [-w / 2, d]}[parts[0]] || [-w / 2, -h / 2];
  return {s, side, x0: rec.x + (o[0] + 1) / s, x1: rec.x + (o[0] + w - 1) / s, y0: rec.y + (o[1] + 1) / s};
}
// share of one text line of a block (row 0 the name, row 1 the height) that shows, sampled along its middle
function lineShare(sc, b, row, width) {
  const w = width == null ? b.x1 - b.x0 : width / b.s;
  const x = /W$/.test(b.side) ? b.x1 - w : /^(N|S)$/.test(b.side) ? (b.x0 + b.x1 - w) / 2 : b.x0;
  let seen = 0;
  for (let i = 0; i < 40; i++) {
    const p = {x: x + w * (i + 0.5) / 40, y: b.y0 + (row + 0.5) * LINE_H / b.s};
    if (sc.inFrame(p) && !inDisc(p, sc.all)) seen++;
  }
  return seen / 40;
}

// frameZoom sets the map extent asked about and the zoom its labels are anchored at
function scene(v, frameZoom) {
  const k = Math.pow(2, frameZoom - NZ), hw = MAP.w / 2 / k, hh = MAP.h / 2 / k;
  const frame = [v.x - hw, v.y - hh, v.x + hw, v.y + hh];
  const {main, all} = discsFor(v.mask, v.zoom);
  const ch = chrome[v.id] || [];
  // padded by CLEAR px: the label-box model here can sit a few px off the drawn text
  const covered = p => { const sx = MAP.w / 2 + (p.x - v.x) * k, sy = MAP.h / 2 + (p.y - v.y) * k; return ch.some(q => sx >= q[0] - CLEAR && sx < q[2] + CLEAR && sy >= q[1] - CLEAR && sy < q[3] + CLEAR); };
  const inFrame = p => p.x >= frame[0] && p.x <= frame[2] && p.y >= frame[1] && p.y <= frame[3] && !covered(p);
  const sc = {v, main, all, inFrame};
  const lettered = rec => rec && rec.z.fine != null && rec.z.fine <= frameZoom;
  const peaks = [];
  heights.forEach(t => {
    if (!t.label) return;   // knolls count where they are lettered (the valley sheet); lettered() below drops them elsewhere
    const principal = t.rank === 'principal', n = principal ? null : nameAt[t.x + ',' + t.y];
    const id = principal ? t.range : n && n.key, name = principal ? t.range : n && n.name;
    const rec = id && baked[(principal ? 'principal_peak' : 'landform_name') + '|' + id];
    if (!lettered(rec)) return;
    const b = labelBox(rec, frameZoom, principal ? 4.5 : 1.5);
    if (lineShare(sc, b, 0) < NAME_SHARE || lineShare(sc, b, 1, DIGIT_W * String(t.label).length) < 1) return;
    const at = {x: t.x, y: t.y}, dot = inFrame(at) && !inDisc(at, all);
    // a name whose dot is under the central disc reads as standing on its rim
    peaks.push({name, x: t.x, y: t.y, h: +t.label, dot, off: !dot && dist(at, main) <= main.r ? main.r : dist(at, main)});
  });
  sc.homes = names.filter(r => {
    const rec = r.class === 'homestead' && baked['homestead|' + r.key];
    return lettered(rec) && lineShare(sc, labelBox(rec, frameZoom, 2), 0) >= NAME_SHARE;
  }).map(r => ({name: r.name, x: r.x, y: r.y}));
  const count = {};
  peaks.forEach(p => { count[p.name] = (count[p.name] || 0) + 1; });
  sc.peaks = peaks.filter(p => count[p.name] === 1).sort((a, b) => b.h - a.h || cmp(a.name, b.name));
  return sc;
}

function densify(pts) {
  const r = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let j = 0; j < n; j++) r.push({x: a[0] + (b[0] - a[0]) * j / n, y: a[1] + (b[1] - a[1]) * j / n});
  }
  const l = pts[pts.length - 1];
  r.push({x: l[0], y: l[1]});
  return r;
}

// named heights on the walker's right along one road leg that ends at the central disc, no farther off than its radius
function passedRight(sc, pts) {
  const first = pts.findIndex(p => dist(p, sc.main) <= sc.main.r);
  if (first < 1) return [];
  let i = first - 1;
  while (i > 0 && sc.inFrame(pts[i - 1])) i--;
  const leg = pts.slice(i, first + 1);
  return sc.peaks.filter(p => p.dot).filter(p => {
    let best = 0;
    leg.forEach((q, j) => { if (dist(p, q) < dist(p, leg[best])) best = j; });
    if (best === 0 || best === leg.length - 1 || dist(p, leg[best]) > sc.main.r) return false;
    const a = leg[Math.max(0, best - 8)], b = leg[Math.min(leg.length - 1, best + 8)];
    return (b.x - a.x) * (p.y - leg[best].y) - (b.y - a.y) * (p.x - leg[best].x) > 0;
  }).map(p => p.name);
}

// pairs for T3: dots well apart and well inside one 8-point sector, the higher and farther first, peaks reused sparingly
function bearingPairs(peaks, n) {
  const pairs = [];
  for (let i = 0; i < peaks.length; i++) for (let j = 0; j < peaks.length; j++) {
    const a = peaks[i], b = peaks[j];
    if (i === j || dist(a, b) < 24) continue;   // 24 atlas px is 50 CSS px at the region middle
    const deg = angle(a, b);
    if (offAxis(deg) <= 14) pairs.push({a, b, deg, w: a.h + b.h + dist(a, b)});
  }
  pairs.sort((p, q) => q.w - p.w || offAxis(p.deg) - offAxis(q.deg) || cmp(p.a.name, q.a.name) || cmp(p.b.name, q.b.name));
  const picked = [], uses = {}, perDir = {}, seen = new Set();
  for (const [most, cap] of [[2, 1], [2, 2], [3, 3], [4, 8]]) for (const p of pairs) {
    const key = [p.a.name, p.b.name].sort(cmp).join('|'), d = dir8(p.deg);
    if (picked.length >= n) return picked;
    if (seen.has(key) || (uses[p.a.name] || 0) >= most || (uses[p.b.name] || 0) >= most || (perDir[d] || 0) >= cap) continue;
    seen.add(key); picked.push(p);
    uses[p.a.name] = (uses[p.a.name] || 0) + 1; uses[p.b.name] = (uses[p.b.name] || 0) + 1;
    perDir[d] = (perDir[d] || 0) + 1;
  }
  return picked;
}

const questions = {}, answers = {};
const roadPts = densify(road), riverPts = [].concat(...rivers.map(r => densify(r.pts)));
for (const id of VIEWS) {
  const v = gate.find(g => g.id === id);
  if (!v || !v.mask) throw new Error('view ' + id + ' is missing or unmasked');
  const frameZoom = v.zoom;
  const {main} = discsFor(v.mask, v.zoom), s0 = Math.pow(2, v.zoom - NZ);
  if (Math.hypot(MAP.w / 2, MAP.h / 2) / s0 <= main.r) throw new Error(id + ': the mask disc covers the whole map at zoom ' + v.zoom);
  const sc = scene(v, frameZoom), list = [], k = {};
  const add = (t, kind, q, value) => {
    k[t] = (k[t] || 0) + 1;
    const qid = id + '-T' + t + '-' + k[t];
    list.push({id: qid, q, kind});
    answers[qid] = value;
  };
  const cover = 'the large covered disc at the centre of the map';
  if (sc.peaks.length < 2) throw new Error(id + ': fewer than two named heights outside the mask');
  add(1, 'names', 'Outside the covered discs, which are the two highest named heights? Count only names you can read whole or with a single letter lost, each with its height showing. Give the names only, not the heights.',
    sc.peaks.slice(0, 2).map(p => p.name));
  const near = sc.peaks.slice().sort((a, b) => a.off - b.off || cmp(a.name, b.name));
  // T2 and T5 are asked only when the print leaves one answer: a clear runner-up margin, a bearing inside its sector
  if (near[1].off - near[0].off >= CLEAR)
    add(2, 'name', 'Which named ridge or peak (a name with a height) stands nearest the rim of ' + cover + '?', near[0].name);
  const west = passedRight(sc, roadPts), east = passedRight(sc, roadPts.slice().reverse());
  [['western', west], ['eastern', east]].forEach(([end, got]) => {
    if (got.length) add(4, 'names', 'Walk the rust road from its ' + end + ' end on this map toward ' + cover +
      '. Which named heights do you pass on your right hand before you reach the disc, counting only those no farther from the road than the radius of that disc?', got);
  });
  const water = riverPts.filter(p => sc.inFrame(p) && !inDisc(p, sc.all)).sort((a, b) => dist(a, sc.main) - dist(b, sc.main) || a.x - b.x || a.y - b.y);
  if (water.length) {
    const side = dir8(angle(sc.main, water[0])), rival = water.find(p => dir8(angle(sc.main, p)) !== side);
    if (offAxis(angle(sc.main, water[0])) <= 14 && (!rival || dist(rival, sc.main) - dist(water[0], sc.main) >= CLEAR))
      add(5, 'side8', 'On which side of ' + cover + ' does the nearest visible stretch of river run?', side);
  }
  if (v.sheet === 'valley') {
    const h = sc.homes.slice().sort((a, b) => dist(a, sc.main) - dist(b, sc.main) || cmp(a.name, b.name));
    if (h.length) add(6, 'name', 'Which named homestead, no more than one ridge away, lies nearest ' + cover + '?', h[0].name);
  }
  for (const p of bearingPairs(sc.peaks.filter(q => q.dot), PER_VIEW - list.length))
    add(3, 'bearing8', 'What is the 8-point compass bearing from the dot of ' + p.a.name + ' to the dot of ' + p.b.name + '?', dir8(p.deg));
  list.sort((a, b) => cmp(+a.id.split('-')[1].slice(1), +b.id.split('-')[1].slice(1)) || cmp(+a.id.split('-')[2], +b.id.split('-')[2]));
  if (list.length < 8) throw new Error(id + ': only ' + list.length + ' answerable questions');
  questions[id] = list;
  if (process.argv.includes('--explain')) console.error(id, JSON.stringify({
    near: near.slice(0, 3).map(p => [p.name, Math.round(p.off), Math.round(dist(p, sc.main))]),
    water: water.length ? [dir8(angle(sc.main, water[0])), Math.round(angle(sc.main, water[0])), Math.round(dist(water[0], sc.main))] : null,
    waterSides: [...new Set(water.map(p => dir8(angle(sc.main, p)) + ':' + Math.round(dist(p, sc.main) / 20) * 20))].slice(0, 12),
    peaks: sc.peaks.map(p => [p.name, p.h, Math.round(p.x - v.x), Math.round(p.y - v.y)]), west, east,
    homes: sc.homes.slice().sort((a, b) => dist(a, sc.main) - dist(b, sc.main)).slice(0, 4).map(h => [h.name, Math.round(dist(h, sc.main))])}));
}
const ordered = {};
VIEWS.forEach(v => questions[v].forEach(q => { ordered[q.id] = answers[q.id]; }));
fs.writeFileSync(out, JSON.stringify({date: DATE, frozen: true, views: VIEWS, questions, answers: ordered}, null, 1) + '\n');
