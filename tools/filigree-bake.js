#!/usr/bin/env node
// filigree-bake.js - the Filigree relief and wash bake (U02, 2026-12-29; sheet-spec /relief, /paint/mask, S-s06-*, S-s11-03).
// Usage: node tools/filigree-bake.js            bake the fourteen files below (byte-identical between runs)
//        node tools/filigree-bake.js --check    read-only: {ok, outside_window, height_mismatch, principal, ridges, promoted, ...}
// Ground: the RAW EPESHU_HF decode through tools/filigree-dem.js (load/at/bbox), cells by the 800/768 transform; the sim's
// carved W.H is never read. Nothing is derived outside the window 1060,1240 - 1860,2040; a hex whose centre lies outside it
// is owed nothing. No clock, no chance. Writes:
//   filigree-relief.png      768x768 RGB, a pixel per cell: red shadow weight, green light weight (Imhof 315/45, x0.25)
//   filigree-contours.json   runs {level, kind, g, pts}: 5 m hair, 25 m index, 2.5 m form lines (hex relief < 40 m),
//                            one mid-height form line per land hex no level crosses; g = steepest gradient, m per atlas px
//   filigree-heights.json    tops {x, y, h, label, prom, rank, hex, range}: principal | ridge | promoted | knoll
//   filigree-mask.png (2 samples per atlas px, 1600x1600) and filigree-mask-1x.png (800x800): red flat sea-wash weight
//     (fading over the last 32 atlas px before the window edge), green clear-land flag, blue pooled-shore weight (1-d/5)^2;
//     every channel 0 on print ink (luminance < 110). Classifier = the atlas's buildCityMask, lifted by its text.
//   filigree-cover.png / filigree-cover-1x.png: red = 40 x cover class (1 wood, 2 tilth, 3 meadow, 4 marsh, 5 sand, 6 rock),
//     green = weight (class indicator box-blurred by one grid cell, cut to clear land); from the sim's seeded biome grid W.B
//     (seed epeshu), read in a headless Chromium on our own server.js port (S-s12-18).
// Ink (U09, 2026-12-31; S-s10-02/03, S-s01-09, S-s11-06, S-s10-08/09): refuses to run until POLISH "Traced road network"
// and "Census second pass" are both checked. Writes:
//   filigree-road.json       {coast_road: [[x, y] ...]}: routes coast_road of traced-roads.json (the print's road dots,
//                            tools/trace-roads.py); never the Sun Road trace, the old chains or the sea lanes
//   filigree-reserves.json   {reserves: [{id, cells, centroid, ring, ...}]}: every 4-connected forest+pine cluster of W.B of
//                            >= 1024 cells, softened (box blur of half a grid cell, cut at one half), cut to the print's land
//                            and off every settlement footprint (disc of its FOOT_R radius round its anchor, or round its
//                            marker or gazetteer point when it has no anchor; a painted city adds its cityBox box). Places,
//                            radii and chart sizes are read from the data files and maps-site/index.html at bake time.
//   filigree-reserves.png (2 samples per atlas px) and filigree-reserves-1x.png: red = reserve wash weight, green =
//     pooled-edge weight (1-d/3)^2, d atlas px inward from the reserve edge; both 0 off clear land (the mask's green
//     flag) and within 0.95 atlas px of the coast road (its casing); blue 0.
// Over group (U29, 2026-12-31; B-50, B-17, B-18, B-23, S-s01-09, S-s10-08, S-s12-18): from the same frozen sim snapshot
// (seed epeshu at ANNALS.ready, no sim day run) and the data files as they stand at bake time. Writes:
//   sim-roads.json           {roads: [{id, i, from, to, major, retraces, bridged, pts: [[x, y] ...]}], crossings, ...}: W.roads in
//                            array order through the B-50 transform, unrounded, with the vertex sha256 and the crossed cells
//   filigree-halts.json      {halts: [{id, x, y, hex, kind, name, sources}], held}: fords, sea-lane ends, party stops on land and
//                            sim caravan route ends; a node inside a settlement footprint is held (the town is the waystation)
//   filigree-structures.json {structures: [{id, kind, prov, ref, x, y, hex, ...}], held}: the sim's bridges, cairns and lone
//                            towers, and minted open-country folds, wells, shrines, granaries and ruined towers, never inside
//                            a settlement footprint; unnamed
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process'), net = require('net'), http = require('http');
const DEM = require('./filigree-dem.js');

const DATE = '2026-12-29', DATE_INK = '2026-12-31';
const REPO = path.join(__dirname, '..'), DATA = path.join(REPO, 'maps-site', 'data');
const OUT = {
  relief: 'filigree-relief.png', contours: 'filigree-contours.json', heights: 'filigree-heights.json',
  mask: 'filigree-mask.png', mask1: 'filigree-mask-1x.png', cover: 'filigree-cover.png', cover1: 'filigree-cover-1x.png',
  road: 'filigree-road.json', reserves: 'filigree-reserves.json', res: 'filigree-reserves.png', res1: 'filigree-reserves-1x.png',
  simroads: 'sim-roads.json', halts: 'filigree-halts.json', structs: 'filigree-structures.json'
};
const SHEET_ONE = [1216, 1377, 1760, 1664], RES_MIN = 1024, POOL = 3, CASING = 1.9;
const X0 = 1060, Y0 = 1240, X1 = 1860, Y1 = 2040, N = 768, SPAN = 800, K = SPAN / N, HEX = 32;
const RANGES = [['Aura-Hōth', 'Aura-Hōth Hanath'], ['Rhoshkhon', 'Rhoshkhon'], ['Sūs Gimīlīn', 'Sūs Gimīlīn']];
const COVER = ['', 'wood', 'tilth', 'meadow', 'marsh', 'sand', 'rock'];
const BIOME_TO_COVER = [3, 2, 1, 1, 6, 4, 5, 0];          // sim B: 0 meadow 1 farm 2 forest 3 pine 4 rock 5 marsh 6 sand 7 water
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const inWin = (x, y) => x >= X0 && x < X1 && y >= Y0 && y < Y1;
const hexOwed = (cx, cy) => inWin(cx * HEX + HEX / 2, cy * HEX + HEX / 2);
const OWED = [Math.ceil((X0 - HEX / 2) / HEX) * HEX, Math.ceil((Y0 - HEX / 2) / HEX) * HEX, Math.ceil((X1 - HEX / 2) / HEX) * HEX, Math.ceil((Y1 - HEX / 2) / HEX) * HEX];
const cellX = g => X0 + (g + 0.5) * K;
const fail = m => { console.error('filigree-bake: ' + m); process.exit(1); };

// ------------------------------------------------------------------ PNG writer (RGB 8-bit, adaptive filter, zlib 9, tEXt)
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc(b) { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (~c) >>> 0; }
function chunk(type, d) {
  const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(type, 4, 'latin1'); d.copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o;
}
function png(w, h, rgb, comment) {
  const st = w * 3, raw = Buffer.alloc(h * (st + 1)), cand = [0, 1, 2, 3, 4].map(() => Buffer.alloc(st));
  for (let y = 0; y < h; y++) {
    const o = y * st; let best = 0, bestS = Infinity;
    for (let f = 0; f < 5; f++) {
      const c = cand[f]; let s = 0;
      for (let i = 0; i < st; i++) {
        const v = rgb[o + i], a = i >= 3 ? rgb[o + i - 3] : 0, b = y ? rgb[o - st + i] : 0, cc = (y && i >= 3) ? rgb[o - st + i - 3] : 0;
        let p = 0;
        if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
        else if (f === 4) { const q = a + b - cc, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - cc); p = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : cc); }
        const d = (v - p) & 255; c[i] = d; s += d < 128 ? d : 256 - d;
      }
      if (s < bestS) { bestS = s; best = f; }
    }
    raw[y * (st + 1)] = best; cand[best].copy(raw, y * (st + 1) + 1);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr),
    chunk('tEXt', Buffer.from('Comment\0' + comment, 'latin1')), chunk('IDAT', zlib.deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}

// ------------------------------------------------------------------ ground: clamp to 0 m, 1-2-1 across then down, twice
function smoothed(H) {
  let a = Float64Array.from(H, v => v < 0 ? 0 : v); const t = new Float64Array(N * N);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const o = y * N; t[o + x] = (a[o + (x ? x - 1 : 0)] + 2 * a[o + x] + a[o + (x < N - 1 ? x + 1 : N - 1)]) / 4;
    }
    const u = new Float64Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      u[y * N + x] = (t[(y ? y - 1 : 0) * N + x] + 2 * t[y * N + x] + t[(y < N - 1 ? y + 1 : N - 1) * N + x]) / 4;
    a = u;
  }
  return a;
}

// ------------------------------------------------------------------ shade (S-s06-04): azimuth 315, altitude 45, exaggeration 0.25
function relief(H, S) {
  const at = (x, y) => S[(y < 0 ? 0 : y >= N ? N - 1 : y) * N + (x < 0 ? 0 : x >= N ? N - 1 : x)];
  const sat = new Float64Array((N + 1) * (N + 1));              // summed-area table for the 25x25 valley mean
  for (let y = 0; y < N; y++) { let row = 0; for (let x = 0; x < N; x++) { row += S[y * N + x]; sat[(y + 1) * (N + 1) + x + 1] = sat[y * (N + 1) + x + 1] + row; } }
  const rgb = Buffer.alloc(N * N * 3), L = 0.7071;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; if (H[i] < 0) continue;
    const nw = at(x - 1, y - 1), n = at(x, y - 1), ne = at(x + 1, y - 1), w = at(x - 1, y), e = at(x + 1, y), sw = at(x - 1, y + 1), s = at(x, y + 1), se = at(x + 1, y + 1);
    const gx = ((ne + 2 * e + se) - (nw + 2 * w + sw)) / (8 * K), gy = ((sw + 2 * s + se) - (nw + 2 * n + ne)) / (8 * K);
    const nx = -0.25 * gx, ny = -0.25 * gy, len = Math.sqrt(nx * nx + ny * ny + 1);
    const I = Math.max(0, (-0.5 * nx - 0.5 * ny + L) / len);
    const sh = Math.max(0, L - I) / L, li = Math.max(0, I - L) / 0.2929;
    const xa = Math.max(0, x - 12), xb = Math.min(N - 1, x + 12), ya = Math.max(0, y - 12), yb = Math.min(N - 1, y + 12);
    const sum = sat[(yb + 1) * (N + 1) + xb + 1] - sat[ya * (N + 1) + xb + 1] - sat[(yb + 1) * (N + 1) + xa] + sat[ya * (N + 1) + xa];
    const mean = sum / ((xb - xa + 1) * (yb - ya + 1)), v = Math.min(1, Math.max(0, mean - S[i]) / 10);
    rgb[i * 3] = Math.round(255 * Math.min(1, sh + 0.2 * v)); rgb[i * 3 + 1] = Math.round(255 * Math.min(1, li));
  }
  return rgb;
}

// ------------------------------------------------------------------ hexes of the window (centre inside: owed; land: a cell >= 0 m)
const cells = (a, o) => [Math.max(0, Math.ceil((a - o) / K - 0.5)), Math.min(N - 1, Math.ceil((a + HEX - o) / K - 0.5) - 1)];
function hexes(H, S) {
  const list = [];
  for (let cy = Math.floor(Y0 / HEX); cy * HEX < Y1; cy++) for (let cx = Math.floor(X0 / HEX); cx * HEX < X1; cx++) {
    if (!hexOwed(cx, cy)) continue;
    const b = DEM.bbox(H, cx * HEX, cy * HEX, cx * HEX + HEX, cy * HEX + HEX, 1);
    if (b.hmax === null) continue;
    let smin = Infinity, smax = -Infinity;            // smoothed range over the cells whose centre lies in the hex
    const [gx0, gx1] = cells(cx * HEX, X0), [gy0, gy1] = cells(cy * HEX, Y0);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { const v = S[gy * N + gx]; if (v < smin) smin = v; if (v > smax) smax = v; }
    list.push({cx, cy, key: cx + ',' + cy, land: b.hmax >= 0, relief: b.hmax - Math.max(0, b.hmin), b, smin, smax});
  }
  return list;
}

// ------------------------------------------------------------------ contour hair (S-s06-09): marching squares on the smoothed field
function contours(S, hx) {
  const sqHex = new Int32Array((N - 1) * (N - 1)).fill(-1);     // square -> owed hex index
  const hxIndex = new Map(hx.map((h, i) => [h.key, i]));
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const xc = X0 + (i + 1) * K, yc = Y0 + (j + 1) * K, key = Math.floor(xc / HEX) + ',' + Math.floor(yc / HEX);
    if (hxIndex.has(key)) sqHex[j * (N - 1) + i] = hxIndex.get(key);
  }
  const form = hx.map(h => h.land && h.relief < 40);
  const levels = new Map();                         // level -> segments [e0, e1, steep]
  const crossed = new Uint8Array(hx.length);
  function march(i, j, L, out) {
    const a = S[j * N + i], b = S[j * N + i + 1], c = S[(j + 1) * N + i], d = S[(j + 1) * N + i + 1];
    const code = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (d > L ? 2 : 0) | (c > L ? 1 : 0);
    if (code === 0 || code === 15) return false;
    const top = 2 * (j * N + i), bottom = 2 * ((j + 1) * N + i), left = 2 * (j * N + i) + 1, right = 2 * (j * N + i + 1) + 1;
    const gx = ((b - a) + (d - c)) / (2 * K), gy = ((c - a) + (d - b)) / (2 * K);
    let g = Math.sqrt(gx * gx + gy * gy); if (!(g > 0)) g = Math.max(Math.abs(b - a), Math.abs(d - c), Math.abs(c - a), Math.abs(d - b)) / K;
    const seg = (p, q) => out.push(p, q, g);
    switch (code) {
      case 1: case 14: seg(left, bottom); break;
      case 2: case 13: seg(bottom, right); break;
      case 3: case 12: seg(left, right); break;
      case 4: case 11: seg(top, right); break;
      case 6: case 9: seg(top, bottom); break;
      case 7: case 8: seg(left, top); break;
      case 5: case 10: {
        const m = (a + b + c + d) / 4 > L;
        if ((code === 5) === m) { seg(left, top); seg(bottom, right); } else { seg(left, bottom); seg(top, right); }
        break;
      }
    }
    return true;
  }
  const add = (L, i, j) => { let s = levels.get(L); if (!s) levels.set(L, s = []); return march(i, j, L, s); };
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const h = sqHex[j * (N - 1) + i]; if (h < 0) continue;
    const a = S[j * N + i], b = S[j * N + i + 1], c = S[(j + 1) * N + i], d = S[(j + 1) * N + i + 1];
    const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
    for (let k = Math.max(1, Math.floor(lo / 2.5)); k * 2.5 < hi; k++) {
      if (k % 2 && !form[h]) continue;
      if (add(k * 2.5, i, j)) crossed[h] = 1;
    }
  }
  const mids = [];
  hx.forEach((h, n) => {                            // a land hex no level crosses gets one form line at mid-height
    if (!h.land || crossed[n] || !(h.smax > h.smin)) return;
    const L = r2((h.smin + h.smax) / 2);
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) if (sqHex[j * (N - 1) + i] === n && add(L, i, j)) crossed[n] = 1;
    mids.push({hex: h.key, level: L, crossed: !!crossed[n]});
  });
  const runs = [];
  const point = (e, L) => {
    const v = e >> 1, j = Math.floor(v / N), i = v - j * N, a = S[v];
    const b = (e & 1) ? S[v + N] : S[v + 1], t = (L - a) / (b - a);
    return (e & 1) ? [cellX(i), Y0 + (j + 0.5 + t) * K] : [X0 + (i + 0.5 + t) * K, Y0 + (j + 0.5) * K];
  };
  const midSet = new Set(mids.map(m => m.level));
  for (const L of [...levels.keys()].sort((p, q) => p - q)) {
    const s = levels.get(L), n = s.length / 3, adj = new Map();
    for (let q = 0; q < n; q++) for (const e of [s[3 * q], s[3 * q + 1]]) { const l = adj.get(e); if (l) l.push(q); else adj.set(e, [q]); }
    const used = new Uint8Array(n);
    const kind = midSet.has(L) ? 'mid' : Math.round(L * 10) % 250 === 0 ? 'index' : Math.round(L * 10) % 50 === 0 ? 'contour' : 'form';
    for (let q0 = 0; q0 < n; q0++) {
      if (used[q0]) continue; used[q0] = 1;
      const chain = [s[3 * q0], s[3 * q0 + 1]], steep = [s[3 * q0 + 2]];
      for (const dir of [1, 0]) {                  // extend from the tail, then from the head
        for (;;) {
          const e = dir ? chain[chain.length - 1] : chain[0], l = adj.get(e); let nx = -1;
          for (const q of l) if (!used[q]) { nx = q; break; }
          if (nx < 0) break;
          used[nx] = 1; const o = s[3 * nx] === e ? s[3 * nx + 1] : s[3 * nx];
          if (dir) { chain.push(o); steep.push(s[3 * nx + 2]); } else { chain.unshift(o); steep.unshift(s[3 * nx + 2]); }
        }
      }
      for (let p = 0; p < steep.length; p += 64) {   // pieces of <= 64 squares share their end points, so g stays local
        const ids = chain.slice(p, Math.min(chain.length, p + 65)), g = Math.max(...steep.slice(p, p + 64));
        const pts = simplify(chaikin(ids.map(e => point(e, L))), 0.25).map(([x, y]) => [r1(x), r1(y)]);
        const dd = pts.filter((v, k) => !k || v[0] !== pts[k - 1][0] || v[1] !== pts[k - 1][1]);
        // a form or mid line's smoothed segment can cross into a hex of relief >= 40 m (S-s06-10): cut it there
        const parts = []; let cur = [dd[0]];
        for (let k = 1; k < dd.length; k++) {
          const h = kind === 'form' || kind === 'mid' ? hxIndex.get(Math.floor((dd[k - 1][0] + dd[k][0]) / 2 / HEX) + ',' + Math.floor((dd[k - 1][1] + dd[k][1]) / 2 / HEX)) : undefined;
          if (h !== undefined && hx[h].relief >= 40) { if (cur.length > 1) parts.push(cur); cur = [dd[k]]; } else cur.push(dd[k]);
        }
        if (cur.length > 1) parts.push(cur);
        for (const pp of parts) runs.push({level: L, kind, g: Math.max(0.001, Math.round(g * 1000) / 1000), pts: pp});
      }
    }
  }
  const hairless = hx.filter((h, n) => h.land && !crossed[n]).map(h => h.key);
  return {runs, mids, hairless};
}
function chaikin(p) {
  if (p.length < 3) return p;
  const o = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1];
    if (i > 0) o.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by]);
    if (i < p.length - 2) o.push([0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
  }
  o.push(p[p.length - 1]); return o;
}
function simplify(p, tol) {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let far = -1, fd = tol;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = p[i]; let d;
      if (l2 === 0) d = Math.hypot(px - ax, py - ay);
      else { const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); d = Math.hypot(ax + t * dx - px, ay + t * dy - py); }
      if (d > fd) { fd = d; far = i; }
    }
    if (far >= 0) { keep[far] = 1; st.push([a, far], [far, b]); }
  }
  return p.filter((_, i) => keep[i]);
}

// ------------------------------------------------------------------ heights (S-s06-13): principal, ridges, promoted tops, knolls
function inPoly(x, y, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
const hexOf = p => Math.floor(p.x / HEX) + ',' + Math.floor(p.y / HEX);
const blockOf = p => { const cx = Math.floor(p.x / HEX), cy = Math.floor(p.y / HEX); return [cx - (cx & 1), cy - (cy & 1)]; };
function heights(H, hx) {
  const geo = JSON.parse(fs.readFileSync(path.join(DATA, 'minor-regions.geojson'), 'utf8'));
  const run = DEM.bbox(H, X0, Y0, X1, Y1, 15).peaks, all1 = DEM.bbox(H, X0, Y0, X1, Y1, 1).peaks;
  const rec = (p, rank, range) => ({x: p.x, y: p.y, h: p.h, label: String(Math.floor(p.h + 0.5)), prom: p.prom, rank, hex: hexOf(p), range: range || null});
  const principal = [];
  for (const [name, poly] of RANGES) {
    const f = geo.features.find(q => q.properties && q.properties.name === poly);
    if (!f) fail('range outline not found: ' + poly);
    const ring = f.geometry.coordinates[0], inside = p => inPoly(p.x, p.y, ring);
    const pick = run.filter(p => p.prom >= 100 && inside(p))[0] || run.filter(inside)[0] || all1.filter(inside)[0];
    if (!pick) fail('no summit inside ' + poly);
    principal.push(rec(pick, 'principal', name));
  }
  const isP = p => principal.some(q => q.x === p.x && q.y === p.y);
  const ridges = run.filter(p => !isP(p)).map(p => rec(p, 'ridge'));
  const peakBlocks = new Set(run.map(p => blockOf(p).join(','))), pBlocks = principal.map(blockOf);
  const promoted = [], dropped = [];
  for (let by = Math.floor(Y0 / HEX) & ~1; by * HEX < Y1; by += 2) for (let bx = Math.floor(X0 / HEX) & ~1; bx * HEX < X1; bx += 2) {
    if (peakBlocks.has(bx + ',' + by)) continue;
    const ox0 = Math.max(bx * HEX, OWED[0]), oy0 = Math.max(by * HEX, OWED[1]), ox1 = Math.min(bx * HEX + 2 * HEX, OWED[2]), oy1 = Math.min(by * HEX + 2 * HEX, OWED[3]);
    if (ox1 <= ox0 || oy1 <= oy0) continue;          // the block's owed hexes only
    const b = DEM.bbox(H, ox0, oy0, ox1, oy1, 1), p = b.peaks[0];
    if (!p || p.h < 0) continue;
    const r = rec(p, 'promoted'); r.block = bx + ',' + by;
    if (pBlocks.some(([px, py]) => Math.abs(bx - px) <= 2 && Math.abs(by - py) <= 2)) dropped.push(r); else promoted.push(r);
  }
  const marks = [...principal, ...ridges, ...promoted], at = new Set(marks.map(p => p.x + ',' + p.y)), knolls = [];
  for (const h of hx) {
    if (!h.land) continue;
    let p = h.b.peaks[0];
    if (!p) {                                       // dead flat: the first cell of the greatest height
      const g = DEM.bbox(H, h.cx * HEX, h.cy * HEX, h.cx * HEX + HEX, h.cy * HEX + HEX, -Infinity).peaks[0];
      p = {x: g.x, y: g.y, h: g.h, prom: 0};
    }
    if (p.h < 0 || at.has(p.x + ',' + p.y)) continue;
    knolls.push(rec(p, 'knoll'));
  }
  return {principal, ridges, promoted, dropped, knolls, window_peaks: run.length};
}

// ------------------------------------------------------------------ shore mask (S-s11-03): buildCityMask over the window on the z5 tiles
function liftBuildCityMask() {
  const src = fs.readFileSync(path.join(REPO, 'maps-site', 'index.html'), 'utf8');
  const s = src.indexOf('function buildCityMask('); if (s < 0) fail('buildCityMask not found in maps-site/index.html');
  let d = 0, e = src.indexOf('{', s);
  for (; e < src.length; e++) { if (src[e] === '{') d++; else if (src[e] === '}' && !--d) break; }
  const lt = /var LAND_TAN=\[(\d+),(\d+),(\d+)\]/.exec(src); if (!lt) fail('LAND_TAN not found');
  const tan = [+lt[1], +lt[2], +lt[3]];
  return {fn: new Function('LAND_TAN', src.slice(s, e + 1) + '\nreturn buildCityMask;')(tan), tan};
}
function stitch(n, ox, oy, tan) {
  const rgba = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) { rgba[4 * i] = tan[0]; rgba[4 * i + 1] = tan[1]; rgba[4 * i + 2] = tan[2]; rgba[4 * i + 3] = 255; }
  for (let ty = Math.floor(oy / 256); ty <= Math.floor((oy + n - 1) / 256); ty++) for (let tx = Math.floor(ox / 256); tx <= Math.floor((ox + n - 1) / 256); tx++) {
    const f = path.join(REPO, 'maps-site', 'tiles', '5', String(tx), ty + '.jpg');
    if (!fs.existsSync(f)) continue;                // absent tiles read as land, as sampleCityMask fills them
    const raw = cp.execFileSync('convert', [f, '-colorspace', 'sRGB', '-depth', '8', 'rgb:-'], {maxBuffer: 1 << 24});
    if (raw.length !== 256 * 256 * 3) fail('unexpected tile size ' + f);
    for (let y = 0; y < 256; y++) { const py = ty * 256 + y - oy; if (py < 0 || py >= n) continue;
      for (let x = 0; x < 256; x++) { const px = tx * 256 + x - ox; if (px < 0 || px >= n) continue;
        const s = (y * 256 + x) * 3, o = (py * n + px) * 4; rgba[o] = raw[s]; rgba[o + 1] = raw[s + 1]; rgba[o + 2] = raw[s + 2]; } }
  }
  return rgba;
}
function edt(seed, w, h) {                          // exact Euclidean distance (px) to the nearest seed (Felzenszwalb)
  const INF = 1e20, f = new Float64Array(Math.max(w, h)), d = new Float64Array(Math.max(w, h)), v = new Int32Array(Math.max(w, h)), z = new Float64Array(Math.max(w, h) + 1);
  const g = new Float64Array(w * h); for (let i = 0; i < w * h; i++) g[i] = seed[i] ? 0 : INF;
  function pass(len) {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; pass(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; pass(w); for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]); }
  return g;
}
function shoreMask() {
  const n = (X1 - X0) * 2, ox = X0 * 2, oy = Y0 * 2, {fn, tan} = liftBuildCityMask(), rgba = stitch(n, ox, oy, tan);
  const m = fn({getImageData: () => ({data: rgba})}, n, ox, oy), NN = n * n;
  const luma = i => rgba[4 * i] * 0.299 + rgba[4 * i + 1] * 0.587 + rgba[4 * i + 2] * 0.114;
  const ink = new Uint8Array(NN), water = Uint8Array.from(m.m), clear = new Uint8Array(NN);
  for (let i = 0; i < NN; i++) ink[i] = luma(i) < 110 ? 1 : 0;
  for (let i = 0; i < NN; i++) {
    if (water[i] || ink[i] || rgba[4 * i] - rgba[4 * i + 2] < 60) continue;
    const x = i % n, y = (i - x) / n; let ok = 1;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      if (ink[Y * n + X]) { ok = 0; break; }
    }
    clear[i] = ok;
  }
  const seen = new Uint8Array(NN), st = [], piece = [];  // 1. a land piece holding no clear land pixel is sea
  let filled = 0;
  for (let i0 = 0; i0 < NN; i0++) {
    if (water[i0] || seen[i0]) continue;
    seen[i0] = 1; st.push(i0); piece.length = 0; let has = 0;
    while (st.length) {
      const p = st.pop(); piece.push(p); if (clear[p]) has = 1;
      const x = p % n;
      for (const q of [x > 0 ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p >= n ? p - n : -1, p < NN - n ? p + n : -1])
        if (q >= 0 && !water[q] && !seen[q]) { seen[q] = 1; st.push(q); }
    }
    if (!has) { for (const p of piece) water[p] = 2; filled += piece.length; }
  }
  const dClear = edt(clear, n, n), shore = new Uint8Array(NN);   // 2. the band starts at ink-free water by land within 5 z5 px of clear land
  for (let i = 0; i < NN; i++) {
    if (!water[i] || ink[i] || dClear[i] > 5) continue;
    const x = i % n, y = (i - x) / n; let t = 0;
    for (let dy = -1; dy <= 1 && !t; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n || (!dx && !dy)) continue;
      const q = Y * n + X; if (!water[q] || ink[q]) { t = 1; break; }
    }
    shore[i] = t;
  }
  const dShore = edt(shore, n, n), rgb = Buffer.alloc(NN * 3), land = new Uint8Array(NN);
  for (let i = 0; i < NN; i++) {
    if (ink[i]) continue;                           // 3. ink is held out: no channel on print ink
    const x = i % n, y = (i - x) / n, ax = X0 + (x + 0.5) / 2, ay = Y0 + (y + 0.5) / 2;
    if (!water[i]) { rgb[3 * i + 1] = 255; land[i] = 1; continue; }
    const edge = Math.min(ax - X0, X1 - ax, ay - Y0, Y1 - ay), d = dShore[i] / 2;
    rgb[3 * i] = Math.round(255 * Math.min(1, edge / 32));
    if (d < 5) rgb[3 * i + 2] = Math.round(255 * (1 - d / 5) * (1 - d / 5));
  }
  return {n, rgb, rgb1: half(rgb, n), water, ink, filled, water_frac: Math.round(water.reduce((a, v) => a + (v ? 1 : 0), 0) / NN * 10000) / 10000};
}
function half(rgb, n) {                             // one sample per atlas px: the mean of each 2x2
  const h = n / 2, o = Buffer.alloc(h * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 3; c++) {
    const a = ((2 * y) * n + 2 * x) * 3 + c;
    o[(y * h + x) * 3 + c] = (rgb[a] + rgb[a + 3] + rgb[a + n * 3] + rgb[a + n * 3 + 3] + 2) >> 2;
  }
  return o;
}

// ------------------------------------------------------------------ cover (B-25): the sim's seeded biome grid, seed epeshu
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
const freePort = () => new Promise((r, j) => { const s = net.createServer(); s.once('error', j); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const answers = port => new Promise(r => {
  const q = http.get({host: '127.0.0.1', port, path: '/index.html'}, res => { res.resume(); r(res.statusCode === 200); });
  q.on('error', () => r(false)); q.setTimeout(2000, () => { q.destroy(); r(false); });
});
function loadPlaywright() {
  for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { return require(m); } catch (e) { /* next */ } }
  fail('playwright not found: set NODE_PATH=/opt/node22/lib/node_modules');
}
async function launch(pw) {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/opt/pw-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH = '/opt/pw-browsers';
  const args = ['--enable-unsafe-swiftshader'];
  try { return await pw.chromium.launch({args}); } catch (e) {
    const dirs = fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers').filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : [];
    for (const d of dirs) for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const p = path.join('/opt/pw-browsers', d, sub);
      if (fs.existsSync(p)) return pw.chromium.launch({args, executablePath: p});
    }
    throw e;
  }
}
// the sim's page runs before any page script with no frames, no timers and a still performance clock (as
// tools/filigree-notices.js opens it), so the snapshot is the world at ANNALS.ready and no sim day passes while it is read
function simFreeze() {
  window.__fastForge = true;
  window.requestAnimationFrame = () => 0; window.cancelAnimationFrame = () => {};
  performance.now = () => 1000;
}
function simRead() {
  const W = window.ANNALS.world, B = W.B, js = v => JSON.stringify(v); let s = '';
  for (let i = 0; i < B.length; i += 8192) s += String.fromCharCode.apply(null, B.subarray(i, i + 8192));
  const ends = new Set(); for (const k of W.routes.keys()) for (const i of k.split('>')) ends.add(+i);
  return {seed: String(W.seed), b64: btoa(s), day: W.dayTicked,
    roads: js(W.roads.map(r => r.pts.map(p => [p.x, p.z]))),
    meta: W.roads.map(r => ({from: r.from && r.from.name || null, to: r.to && r.to.name || null, major: !!r.major,
      bridged: r.pts.reduce((a, p, k) => (p.bridge && a.push(k), a), [])})),
    bridges: js(W.bridges.map(b => [b.a.x, b.a.z, b.b.x, b.b.z])),
    cairns: js((W.cairns || []).map(c => [c.x, c.z, c.name || null, c.day])),
    towers: js((W.towers || []).map(t => [t.x, t.z])),
    route_ends: js([...ends].sort((a, b) => a - b).map(i => [W.settlements[i].name, W.settlements[i].x, W.settlements[i].z])),
    routes: W.routes.size};
}
async function simSnapshot() {
  const pw = loadPlaywright(), port = await freePort();
  const ch = cp.spawn(process.execPath, ['server.js'], {cwd: REPO, env: {...process.env, PORT: String(port)}, stdio: 'ignore'});
  let browser = null;
  try {
    let up = false;
    for (let k = 0; k < 100 && !up; k++) { up = await answers(port); if (!up) await sleep(150); }
    if (!up) throw new Error('server.js did not answer on port ' + port);
    browser = await launch(pw);
    const ctx = await browser.newContext({serviceWorkers: 'block'});
    await ctx.addInitScript(simFreeze);
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:' + port + '/?v=1#s=epeshu');
    await page.waitForFunction(() => window.ANNALS && window.ANNALS.ready && window.ANNALS.world && window.ANNALS.world.B, null, {timeout: 240000});
    const r = await page.evaluate(simRead);
    if (r.seed !== 'epeshu') throw new Error('sim seed is ' + r.seed);
    const B = Buffer.from(r.b64, 'base64');
    if (B.length !== N * N) throw new Error('biome grid is ' + B.length + ' cells');
    delete r.b64;
    return {B, sim: r};
  } finally {
    if (browser) await browser.close().catch(() => {});
    ch.kill();
  }
}
function cover(B, clearOf, s) {
  const w = (X1 - X0) * s, NN = w * w, cls = new Uint8Array(NN);
  for (let y = 0; y < w; y++) { const gy = Math.floor((y + 0.5) / s * N / SPAN);
    for (let x = 0; x < w; x++) cls[y * w + x] = BIOME_TO_COVER[B[gy * N + Math.floor((x + 0.5) / s * N / SPAN)]] || 0; }
  const own = new Float64Array(NN), t = new Float64Array(NN), a = new Float64Array(NN), r = s, span = 2 * r + 1;
  for (let k = 1; k < COVER.length; k++) {         // box blur (one grid cell) of the class indicator, read at its own pixels
    for (let i = 0; i < NN; i++) a[i] = cls[i] === k ? 1 : 0;
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let q = 0;
      for (let d = -r; d <= r; d++) { const X = x + d; q += a[y * w + (X < 0 ? 0 : X >= w ? w - 1 : X)]; } t[y * w + x] = q / span; }
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { if (cls[y * w + x] !== k) continue; let q = 0;
      for (let d = -r; d <= r; d++) { const Y = y + d; q += t[(Y < 0 ? 0 : Y >= w ? w - 1 : Y) * w + x]; } own[y * w + x] = q / span; }
  }
  const rgb = Buffer.alloc(NN * 3), tally = {};
  for (let i = 0; i < NN; i++) {
    const g = Math.round(255 * own[i] * clearOf(i));
    if (!cls[i] || !g) continue;
    rgb[3 * i] = 40 * cls[i]; rgb[3 * i + 1] = g; tally[COVER[cls[i]]] = (tally[COVER[cls[i]]] || 0) + 1;
  }
  return {rgb, w, tally};
}

// ------------------------------------------------------------------ ink prerequisites (S-s10-02): roads and census both checked
function prereqs() {
  const p = fs.readFileSync(path.join(REPO, 'POLISH.md'), 'utf8');
  for (const t of ['Traced road network', 'Census second pass'])
    if (!new RegExp('^- \\[x\\] \\*\\*' + t, 'm').test(p)) fail('POLISH "' + t + '" is not checked: the ink bake waits for it (S-s10-02)');
}
const sha256 = b => require('crypto').createHash('sha256').update(b).digest('hex');

// ------------------------------------------------------------------ coast road (S-s10-03): the traced network's coast route
function coastRoad() {
  const raw = fs.readFileSync(path.join(DATA, 'traced-roads.json')), t = JSON.parse(raw);
  const r = (t.routes || []).find(q => q && q.id === 'coast_road');
  if (!r || !Array.isArray(r.pts) || r.pts.length < 10) fail('traced-roads.json has no coast_road route of >= 10 points');
  const pts = r.pts.map(([x, y]) => [r1(x), r1(y)]);
  for (const [x, y] of pts) if (!inWin(x, y)) fail('coast_road point outside the window: ' + x + ',' + y);
  return {pts, sha: sha256(raw), tool: t._meta && t._meta.tool || null};
}

// ------------------------------------------------------------------ settlement footprints (S-s01-09, S-s10-08): read at bake time
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function footprints() {
  const rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  const src = fs.readFileSync(path.join(REPO, 'maps-site', 'index.html'), 'utf8');
  const fr = /var FOOT_R=\{([^}]*)\}/.exec(src), fd = /function footR\(kind\)\{return FOOT_R\[kind\]!=null\?FOOT_R\[kind\]:(\d+(?:\.\d+)?)/.exec(src);
  if (!fr || !fd) fail('FOOT_R or footR not found in maps-site/index.html');
  const FOOT = {}; for (const m of fr[1].matchAll(/(\w+):(\d+(?:\.\d+)?)/g)) FOOT[m[1]] = +m[2];
  const footR = k => FOOT[k] != null ? FOOT[k] : +fd[1];
  const places = new Map(), put = (name, x, y, kind, from) => { const k = fold(name); if (!places.has(k) && isFinite(x) && isFinite(y)) places.set(k, {name, x, y, kind, from}); };
  for (const [n, a] of Object.entries(rd('city-anchors.json'))) if (a && typeof a === 'object') put(n, a.atlasX, a.atlasY, a.kind, 'anchor');
  for (const m of src.matchAll(/CITY_ANCHORS\['([^']+)'\]=\{atlasX:([-\d.]+),atlasY:([-\d.]+),kind:'(\w+)'/g)) put(m[1], +m[2], +m[3], m[4], 'anchor');
  for (const m of rd('maps_markers.json')) if (m.type === 'Settlements') put(m.name, m.x, m.y, null, 'marker');
  for (const g of rd('gazetteer.json')) if (g.kind === 'Settlements' || g.kind === 'ruin') put(g.name, g.x, g.y, g.kind === 'ruin' ? 'ruin' : null, 'gazetteer');
  const reg = rd('city-registration.json').charts || {}, charts = new Map();
  for (const m of src.matchAll(/registerCityOverlay\('([^']+)','[^']*',\{prov:'canon',w:(\d+),h:(\d+)/g)) charts.set(fold(m[1]), {w: +m[2], h: +m[3]});
  const out = [];
  for (const [k, p] of places) {
    const f = {name: p.name, from: p.from, x: p.x, y: p.y, r: footR(p.kind), box: null};
    const c = charts.get(k), rec = Object.entries(reg).find(([n]) => fold(n) === k);
    if (c) {                                        // a painted city: cityBox of its placed anchor (shifted by dx,dy, scaled by s)
      const q = rec ? rec[1] : {}, ax = p.x + (q.dx || 0), ay = p.y + (q.dy || 0), r = f.r * (q.s || 1), mx = Math.max(c.w, c.h);
      const hw = r * c.w / mx, hh = r * c.h / mx; f.box = [ax - hw, ay - hh, ax + hw, ay + hh];
    }
    const b = f.box || [f.x, f.y, f.x, f.y];
    if (Math.max(b[2], f.x + f.r) < X0 || Math.min(b[0], f.x - f.r) >= X1 || Math.max(b[3], f.y + f.r) < Y0 || Math.min(b[1], f.y - f.r) >= Y1) continue;
    out.push(f);
  }
  return out;
}

// ------------------------------------------------------------------ reserves (S-s11-06): forest and pine clusters, cut and pooled
function outerRing(P, n, x0, y0, x1, y1) {        // pixel-edge boundary of a piece, interior on the right; the longest loop
  const W = n + 1, out = new Map(), add = (a, b) => { const l = out.get(a); if (l) l.push(b); else out.set(a, [b]); };
  const on = (x, y) => x >= 0 && y >= 0 && x < n && y < n && P[y * n + x];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!P[y * n + x]) continue;
    if (!on(x, y - 1)) add(y * W + x, y * W + x + 1);
    if (!on(x + 1, y)) add(y * W + x + 1, (y + 1) * W + x + 1);
    if (!on(x, y + 1)) add((y + 1) * W + x + 1, (y + 1) * W + x);
    if (!on(x - 1, y)) add((y + 1) * W + x, y * W + x);
  }
  const xy = v => [v % W, Math.floor(v / W)];
  let best = null, bestA = -1;
  for (const v0 of [...out.keys()].sort((a, b) => a - b)) {
    while (out.get(v0).length) {
      const loop = [v0]; let prev = v0, cur = out.get(v0).shift();
      while (cur !== v0) {
        loop.push(cur);
        const l = out.get(cur); let k = 0;
        if (l.length > 1) {                         // a diagonal touch: turn right, keeping the touching pixels apart
          const [px, py] = xy(prev), [cx, cy] = xy(cur), dx = cx - px, dy = cy - py;
          k = l.findIndex(nv => { const [nx, ny] = xy(nv); return nx - cx === -dy && ny - cy === dx; });
          if (k < 0) k = 0;
        }
        prev = cur; cur = l.splice(k, 1)[0];
      }
      let a = 0; for (let i = 0; i < loop.length; i++) { const [ax, ay] = xy(loop[i]), [bx, by] = xy(loop[(i + 1) % loop.length]); a += ax * by - bx * ay; }
      if (Math.abs(a) > bestA) { bestA = Math.abs(a); best = loop; }
    }
  }
  return best.map(xy);
}
function reserves(B, mask, road) {
  const s = 2, n = mask.n, NN = n * n, KS = s * K;
  const cl = new Int32Array(N * N).fill(-1), clusters = [];
  for (let i0 = 0; i0 < N * N; i0++) {             // 4-connected forest (2) and pine (3) clusters of the biome grid
    if (cl[i0] !== -1 || (B[i0] !== 2 && B[i0] !== 3)) continue;
    const id = clusters.length, st = [i0], mem = []; cl[i0] = id;
    while (st.length) {
      const p = st.pop(), x = p % N; mem.push(p);
      for (const q of [x > 0 ? p - 1 : -1, x < N - 1 ? p + 1 : -1, p >= N ? p - N : -1, p < N * N - N ? p + N : -1])
        if (q >= 0 && cl[q] === -1 && (B[q] === 2 || B[q] === 3)) { cl[q] = id; st.push(q); }
    }
    let sx = 0, sy = 0; for (const p of mem) { sx += p % N; sy += Math.floor(p / N); }
    clusters.push({cells: mem.length, cx: X0 + (sx / mem.length + 0.5) * K, cy: Y0 + (sy / mem.length + 0.5) * K});
  }
  const big = clusters.map(c => c.cells >= RES_MIN);
  const cellAt = i => { const x = i % n, y = (i - x) / n; return Math.floor((y + 0.5) / s * N / SPAN) * N + Math.floor((x + 0.5) / s * N / SPAN); };
  const ind = new Float64Array(NN), lab = new Int32Array(NN).fill(-1);
  for (let i = 0; i < NN; i++) { const c = cl[cellAt(i)]; if (c >= 0 && big[c]) { ind[i] = 1; lab[i] = c; } }
  const r = Math.max(1, Math.round(KS / 2)), span = 2 * r + 1, t = new Float64Array(NN), soft = new Uint8Array(NN);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0;     // box blur of half a grid cell, cut at one half
    for (let d = -r; d <= r; d++) { const X = x + d; q += ind[y * n + (X < 0 ? 0 : X >= n ? n - 1 : X)]; } t[y * n + x] = q / span; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0;
    for (let d = -r; d <= r; d++) { const Y = y + d; q += t[(Y < 0 ? 0 : Y >= n ? n - 1 : Y) * n + x]; } soft[y * n + x] = q / span >= 0.5 ? 1 : 0; }
  const fp = footprints(), inFoot = new Uint8Array(NN);
  for (const f of fp) {
    const bx = f.box || [f.x, f.y, f.x, f.y];
    const ax0 = Math.min(bx[0], f.x - f.r), ay0 = Math.min(bx[1], f.y - f.r), ax1 = Math.max(bx[2], f.x + f.r), ay1 = Math.max(bx[3], f.y + f.r);
    for (let y = Math.max(0, Math.floor((ay0 - Y0) * s)); y < Math.min(n, Math.ceil((ay1 - Y0) * s)); y++)
      for (let x = Math.max(0, Math.floor((ax0 - X0) * s)); x < Math.min(n, Math.ceil((ax1 - X0) * s)); x++) {
        const px = X0 + (x + 0.5) / s, py = Y0 + (y + 0.5) / s;
        if (Math.hypot(px - f.x, py - f.y) <= f.r || (f.box && px >= f.box[0] && px <= f.box[2] && py >= f.box[1] && py <= f.box[3])) inFoot[y * n + x] = 1;
      }
  }
  const R = new Int32Array(NN).fill(-1);            // the reserve: softened cluster on the print's land, off every footprint
  for (let i = 0; i < NN; i++) {
    if (!soft[i] || mask.water[i] || inFoot[i]) continue;
    let c = lab[i];
    if (c < 0) { const x = i % n, y = (i - x) / n;  // a sample the blur switched on takes a neighbouring cluster's label
      for (let dy = -r; dy <= r && c < 0; dy++) for (let dx = -r; dx <= r; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        if (lab[Y * n + X] >= 0) { c = lab[Y * n + X]; break; }
      } }
    if (c >= 0) R[i] = c;
  }
  const road1 = new Uint8Array(NN), hw = CASING / 2;   // the road and its casing hold the wash out
  for (let k = 1; k < road.length; k++) {
    const [ax, ay] = road[k - 1], [bx, by] = road[k], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor((Math.min(ay, by) - hw - Y0) * s) - 1); y <= Math.min(n - 1, Math.ceil((Math.max(ay, by) + hw - Y0) * s) + 1); y++)
      for (let x = Math.max(0, Math.floor((Math.min(ax, bx) - hw - X0) * s) - 1); x <= Math.min(n - 1, Math.ceil((Math.max(ax, bx) + hw - X0) * s) + 1); x++) {
        const px = X0 + (x + 0.5) / s, py = Y0 + (y + 0.5) / s, u = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
        if (Math.hypot(ax + u * dx - px, ay + u * dy - py) <= hw) road1[y * n + x] = 1;
      }
  }
  const out = new Uint8Array(NN); for (let i = 0; i < NN; i++) out[i] = R[i] < 0 ? 1 : 0;
  const dIn = edt(out, n, n), rgb = Buffer.alloc(NN * 3);
  const per = new Map();
  for (let i = 0; i < NN; i++) {
    const c = R[i]; if (c < 0) continue;
    const x = i % n, y = (i - x) / n;
    let e = per.get(c); if (!e) per.set(c, e = {n: 0, sx: 0, sy: 0, x0: x, y0: y, x1: x, y1: y, s1: 0, held: 0});
    e.n++; e.sx += x; e.sy += y; if (x < e.x0) e.x0 = x; if (x > e.x1) e.x1 = x; if (y < e.y0) e.y0 = y; if (y > e.y1) e.y1 = y;
    if (X0 + (x + 0.5) / s >= SHEET_ONE[0] && X0 + (x + 0.5) / s < SHEET_ONE[2] && Y0 + (y + 0.5) / s >= SHEET_ONE[1] && Y0 + (y + 0.5) / s < SHEET_ONE[3]) e.s1++;
    if (!mask.rgb[3 * i + 1] || road1[i]) { e.held++; continue; }
    const d = dIn[i] / s - 0.5 / s;                 // atlas px from the reserve's edge to this sample's centre
    rgb[3 * i] = 255;
    if (d < POOL) rgb[3 * i + 1] = Math.round(255 * (1 - d / POOL) * (1 - d / POOL));
  }
  const dropped = clusters.map((c, k) => ({k, c})).filter(({k, c}) => big[k] && !per.has(k))
    .map(({c}) => ({cells: c.cells, centroid: [r1(c.cx), r1(c.cy)], why: 'no sample on the print land off every footprint'}));
  const order = [...per.keys()].sort((a, b) => ((per.get(b).s1 > 0) - (per.get(a).s1 > 0)) || (clusters[b].cells - clusters[a].cells) || (a - b));
  const list = order.map((c, j) => {
    const e = per.get(c), P = new Uint8Array(NN), seen = new Uint8Array(NN);
    let bestN = 0, bestSeed = -1;                   // the largest 4-connected piece carries the ring
    for (let y = e.y0; y <= e.y1; y++) for (let x = e.x0; x <= e.x1; x++) {
      const i0 = y * n + x; if (R[i0] !== c || seen[i0]) continue;
      const st = [i0]; seen[i0] = 1; let m = 0;
      while (st.length) { const p = st.pop(), px = p % n; m++;
        for (const q of [px > 0 ? p - 1 : -1, px < n - 1 ? p + 1 : -1, p >= n ? p - n : -1, p < NN - n ? p + n : -1])
          if (q >= 0 && !seen[q] && R[q] === c) { seen[q] = 1; st.push(q); } }
      if (m > bestN) { bestN = m; bestSeed = i0; }
    }
    const pieces = (() => { let k = 0; seen.fill(0);
      for (let y = e.y0; y <= e.y1; y++) for (let x = e.x0; x <= e.x1; x++) { const i0 = y * n + x; if (R[i0] !== c || seen[i0]) continue; k++;
        const st = [i0]; seen[i0] = 1;
        while (st.length) { const p = st.pop(), px = p % n;
          for (const q of [px > 0 ? p - 1 : -1, px < n - 1 ? p + 1 : -1, p >= n ? p - n : -1, p < NN - n ? p + n : -1])
            if (q >= 0 && !seen[q] && R[q] === c) { seen[q] = 1; st.push(q); } } }
      return k; })();
    { const st = [bestSeed]; P[bestSeed] = 1;
      while (st.length) { const p = st.pop(), px = p % n;
        for (const q of [px > 0 ? p - 1 : -1, px < n - 1 ? p + 1 : -1, p >= n ? p - n : -1, p < NN - n ? p + n : -1])
          if (q >= 0 && !P[q] && R[q] === c) { P[q] = 1; st.push(q); } } }
    const loop = outerRing(P, n, e.x0, e.y0, e.x1, e.y1).map(([x, y]) => [X0 + x / s, Y0 + y / s]);
    const ring = simplify([...loop, loop[0]], 1).map(([x, y]) => [Math.round(x * 2) / 2, Math.round(y * 2) / 2]);
    const cc = clusters[c];
    return {id: 'W' + (j + 1), cells: cc.cells, centroid: [r1(cc.cx), r1(cc.cy)],
      wash_centroid: [r1(X0 + (e.sx / e.n + 0.5) / s), r1(Y0 + (e.sy / e.n + 0.5) / s)],
      bbox: [X0 + e.x0 / s, Y0 + e.y0 / s, X0 + (e.x1 + 1) / s, Y0 + (e.y1 + 1) / s],
      area: e.n / (s * s), washed: (e.n - e.held) / (s * s), pieces, sheet_one: e.s1 > 0, ring};
  });
  return {list, dropped, footprints: fp, rgb, rgb1: half(rgb, n), n};
}

// ------------------------------------------------------------------ over group (U29, 2026-12-31; B-50, B-17, B-18, B-23, S-s01-09)
// Sim to atlas (B-50): g = clamp((x/W_SIZE + 0.5) * (N_SIM - 1), 0, N_SIM - 1) per axis (z gives y), atlas = window origin
// + (g + 0.5) * 800/768; unrounded. W_SIZE and the sim grid are read from index.html by their text.
function simTransform() {
  const src = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
  const ws = /const W_SIZE = (\d+);/.exec(src), ns = /const N = (\d+);/.exec(src);
  if (!ws || !ns) fail('W_SIZE or N not found in index.html');
  if (+ns[1] !== N) fail('the sim grid is ' + ns[1] + ', not ' + N);
  const WS = +ws[1], M = N - 1, g = v => Math.min(M, Math.max(0, (v / WS + 0.5) * M));
  return {WS, f: (x, z) => [X0 + (g(x) + 0.5) * K, Y0 + (g(z) + 0.5) * K]};
}
function liftSeeded() {
  const src = fs.readFileSync(path.join(REPO, 'maps-site', 'index.html'), 'utf8'), fn = name => {
    const s = src.indexOf('function ' + name + '('); if (s < 0) fail(name + ' not found in maps-site/index.html');
    let d = 0, e = src.indexOf('{', s);
    for (; e < src.length; e++) { if (src[e] === '{') d++; else if (src[e] === '}' && !--d) break; }
    return src.slice(s, e + 1);
  };
  const sim = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8'), kb = /const KEMBAR = (\[[^\]]*\]);/.exec(sim);
  if (!kb) fail('KEMBAR not found in index.html');
  const L = new Function(fn('xmur3') + '\n' + fn('mulberry32') + '\nreturn {xmur3, mulberry32};')();
  return {stream: key => L.mulberry32(L.xmur3(key)()), KEMBAR: new Function('return ' + kb[1])()};
}
const hexKey = (x, y) => Math.floor(x / HEX) + ',' + Math.floor(y / HEX);
const footOf = (fp, x, y) => fp.find(f => Math.hypot(x - f.x, y - f.y) <= f.r || (!!f.box && x >= f.box[0] && x <= f.box[2] && y >= f.box[1] && y <= f.box[3]));
function segX(a, b, c, d) {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t < 0 || t > 1 || u < 0 || u > 1 ? null : [a[0] + rx * t, a[1] + ry * t];
}
function distTo(line, x, y) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
    if (d < best) best = d;
  }
  return best;
}
// sim-roads.json (B-50, B-17): every road of W.roads at ANNALS.ready in array order, pts in atlas px; crossings = the owed
// hexes holding a vertex (half-open bbox, no margin), each with the first vertex of the first crossing road; a road whose
// vertices all but RETRACE_SHARE lie within RETRACE_PX of one earlier road retraces it and is drawn once
const RETRACE_PX = 1.5, RETRACE_SHARE = 0.9;
function simRoads(sim, T) {
  const raw = JSON.parse(sim.roads), roads = raw.map((pts, i) => ({id: 'S' + (i + 1), i, ...sim.meta[i], pts: pts.map(([x, z]) => T.f(x, z))}));
  for (const r of roads) for (const [x, y] of r.pts) if (!inWin(x, y)) fail('sim road ' + r.id + ' leaves the window at ' + x + ',' + y);
  for (const r of roads) {
    r.retraces = null;
    for (const q of roads) {
      if (q.i >= r.i) break;
      if (r.pts.filter(([x, y]) => distTo(q.pts, x, y) <= RETRACE_PX).length >= RETRACE_SHARE * r.pts.length) { r.retraces = q.id; break; }
    }
  }
  const cross = new Map();
  for (const r of roads) r.pts.forEach(([x, y], k) => {
    const [cx, cy] = [Math.floor(x / HEX), Math.floor(y / HEX)]; if (!hexOwed(cx, cy)) return;
    const key = cx + ',' + cy; let c = cross.get(key);
    if (!c) cross.set(key, c = {cell: key, cx, cy, road: r.id, vertex: k, at: [x, y], roads: []});
    if (!c.roads.includes(r.id)) c.roads.push(r.id);
  });
  const crossings = [...cross.values()].sort((a, b) => a.cx - b.cx || a.cy - b.cy).map(({cx, cy, ...c}) => c);
  return {roads, crossings, sha: sha256(sim.roads), vertices: roads.reduce((a, r) => a + r.pts.length, 0)};
}
// caravan halts (B-18, S-s01-09): network nodes, never per hex. A ford where a traced river reach meets a printed way (the
// traced network's edges and the coast road), a sea-lanes.json end, a party-route stop on land, a sim caravan route end
// (W.routes). Nodes within MERGE_PX are one halt. A node inside a settlement footprint (FOOT_R disc, plus cityBox when
// painted) is held, never drawn: the town is the waystation there; a route end is its settlement, so it is held whenever
// that settlement (by name) has a footprint. A party stop off DEM land is held. Kinds: ford (a ford with DEM sea within
// SHORE_PX is a ferry stair), landing (a sea-lane end, or a stop with sea within SHORE_PX), beacon (inland).
const MERGE_PX = 3, SHORE_PX = 4;
function halts(H, T, sim, fp, road) {
  const rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  const byWater = (x, y) => { const b = DEM.bbox(H, x - SHORE_PX, y - SHORE_PX, x + SHORE_PX, y + SHORE_PX, 1); return b.land_frac !== null && b.land_frac < 1; };
  const onLand = (x, y) => DEM.at(H, x, y).h >= 0;
  const nodes = [], add = (x, y, src) => { if (inWin(x, y)) nodes.push({x, y, src}); };
  const rv = rd('rivers.json'), tr = rd('traced-roads.json');
  const ways = [...(tr.edges || []).filter(e => Array.isArray(e.pts) && e.pts.some(([x, y]) => inWin(x, y))).map(e => ({id: e.id, pts: e.pts})), {id: 'coast_road', pts: road}];
  for (const r of rv.reaches) for (const w of ways) for (let i = 1; i < r.pts.length; i++) for (let j = 1; j < w.pts.length; j++) {
    const h = segX(r.pts[i - 1], r.pts[i], w.pts[j - 1], w.pts[j]);
    if (h) add(h[0], h[1], {type: 'ford', river: r.id, way: w.id});
  }
  for (const l of rd('sea-lanes.json')) {
    const e = [l.pts[0], l.pts[l.pts.length - 1]];
    e.forEach((p, k) => add(p[0], p[1], {type: 'sea_lane_end', lane: l.name, toward: (l.ends || [])[k] || null}));
  }
  for (const s of rd('party-route.json')) add(s.x, s.y, {type: 'party_stop', stop: s.name});
  for (const [name, x, z] of JSON.parse(sim.route_ends)) { const [ax, ay] = T.f(x, z); add(ax, ay, {type: 'route_end', of: name}); }
  const groups = [];
  for (const q of nodes) {
    const g = groups.find(g => Math.hypot(g.x - q.x, g.y - q.y) <= MERGE_PX);
    if (g) g.src.push(q.src); else groups.push({x: q.x, y: q.y, src: [q.src]});
  }
  const out = [], held = [];
  for (const g of groups) {
    const types = g.src.map(s => s.type), shore = byWater(g.x, g.y);
    const f = footOf(fp, g.x, g.y) || g.src.filter(q => q.type === 'route_end').map(q => fp.find(z => fold(z.name) === fold(q.of))).find(z => z);
    let kind = types.includes('ford') ? (shore ? 'stair' : 'ford') : types.includes('sea_lane_end') ? 'landing' : shore ? 'landing' : 'beacon';
    const rec = {x: r2(g.x), y: r2(g.y), hex: hexKey(g.x, g.y), kind, name: null, sources: g.src};
    if (f) { held.push({...rec, why: 'inside the footprint of ' + f.name + ': the town is the waystation'}); continue; }
    if (types.every(t => t === 'party_stop') && !onLand(g.x, g.y)) { held.push({...rec, why: 'a stop at sea, no waystation'}); continue; }
    out.push(rec);
  }
  const ord = (a, b) => a.y - b.y || a.x - b.x;
  out.sort(ord); held.sort(ord);
  return {halts: out.map((h, i) => ({id: 'H' + (i + 1), ...h})), held};
}
// structures (B-23, S-s01-09): the sim's bridges, cairns and lone towers through the transform; then the open-country
// structures, minted under xmur3('structure|cx,cy') -> mulberry32 on every owed hex with DEM land: presence (one draw in
// STRUCT_SHARE), kind by the hex's ground (hill: relief >= 40 m; coast: some sea; else open), a land cell clear of print ink
// all round and off every settlement footprint (never inside a painted one), and for a shrine its Kembar. Unnamed (s13).
const STRUCT_SHARE = 0.5, STRUCT_GAP = 4;
const STRUCT_KINDS = {hill: ['fold', 'shrine', 'ruined_tower'], coast: ['well', 'fold', 'shrine'], open: ['well', 'granary', 'fold', 'shrine']};
function structures(H, T, sim, fp, mask) {
  const {stream, KEMBAR} = liftSeeded(), w = X1 - X0, list = [], held = [];
  const clear = (x, y) => { const px = Math.floor(x - X0), py = Math.floor(y - Y0); return px >= 0 && py >= 0 && px < w && py < w && mask.rgb1[(py * w + px) * 3 + 1] === 255; };
  const clearAround = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!clear(x + dx, y + dy)) return false; return true; };
  const put = (rec) => { const f = footOf(fp, rec.x, rec.y); if (f && f.box) held.push({...rec, why: 'inside the painted footprint of ' + f.name}); else list.push(rec); };
  JSON.parse(sim.bridges).forEach(([ax, az, bx, bz], i) => {
    const a = T.f(ax, az), b = T.f(bx, bz);
    put({kind: 'bridge', prov: 'sim', ref: 'sim:W.bridges[' + i + ']', x: r2((a[0] + b[0]) / 2), y: r2((a[1] + b[1]) / 2), span: [a.map(r2), b.map(r2)]});
  });
  JSON.parse(sim.cairns).forEach(([x, z, name, day], i) => {
    const [ax, ay] = T.f(x, z); put({kind: 'cairn', prov: 'sim', ref: 'sim:W.cairns[' + i + ']', x: r2(ax), y: r2(ay), of: name, day});
  });
  JSON.parse(sim.towers).forEach(([x, z], i) => { const [ax, ay] = T.f(x, z); put({kind: 'watchtower', prov: 'sim', ref: 'sim:W.towers[' + i + ']', x: r2(ax), y: r2(ay)}); });
  const simAt = list.map(s => [s.x, s.y]);
  for (let cx = Math.floor(X0 / HEX); cx * HEX < X1; cx++) for (let cy = Math.floor(Y0 / HEX); cy * HEX < Y1; cy++) {
    if (!hexOwed(cx, cy)) continue;
    const b = DEM.bbox(H, cx * HEX, cy * HEX, cx * HEX + HEX, cy * HEX + HEX, 1);
    if (!b.land_frac) continue;
    const r = stream('structure|' + cx + ',' + cy);
    if (r() >= STRUCT_SHARE) continue;
    const ground = b.hmax - Math.max(0, b.hmin) >= 40 ? 'hill' : b.land_frac < 1 ? 'coast' : 'open', kinds = STRUCT_KINDS[ground];
    const kind = kinds[Math.floor(r() * kinds.length)], cands = [];
    const [gx0, gx1] = cells(cx * HEX, X0), [gy0, gy1] = cells(cy * HEX, Y0);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      if (H[gy * N + gx] < 0) continue;
      const x = X0 + (gx + 0.5) * K, y = Y0 + (gy + 0.5) * K;
      if (clearAround(x, y) && !footOf(fp, x, y) && !simAt.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < STRUCT_GAP)) cands.push([x, y]);
    }
    const pickN = r();
    if (!cands.length) { held.push({kind, prov: 'invented', ref: 'mint:structure:' + cx + ',' + cy, hex: cx + ',' + cy, why: 'no DEM land cell clear of print ink and off every footprint'}); continue; }
    const [x, y] = cands[Math.floor(pickN * cands.length)], rec = {kind, prov: 'invented', ref: 'mint:structure:' + cx + ',' + cy, x: r2(x), y: r2(y), ground};
    if (kind === 'shrine') rec.kembar = KEMBAR[Math.floor(r() * KEMBAR.length)];
    list.push(rec);
  }
  list.forEach(s => { s.hex = hexKey(s.x, s.y); });
  list.sort((a, b) => a.y - b.y || a.x - b.x);
  return {structures: list.map((s, i) => ({id: 'T' + (i + 1), ...s})), held};
}

// ------------------------------------------------------------------ bake and check
async function bake() {
  prereqs();
  const H = DEM.load(), S = smoothed(H), hx = hexes(H, S);
  const SRC = 'index.html EPESHU_HF_URI raw decode via tools/filigree-dem.js (h = (R*256+G)/32 - 300 m; cell (gx,gy) at 1060+(gx+0.5)*800/768, 1240+(gy+0.5)*800/768)';
  const shade = relief(H, S);
  const ct = contours(S, hx), ht = heights(H, hx), mask = shoreMask();
  const {B, sim} = await simSnapshot();
  const c2 = cover(B, i => mask.rgb[3 * i + 1] / 255, 2), c1 = cover(B, i => mask.rgb1[3 * i + 1] / 255, 1);
  const road = coastRoad(), rs = reserves(B, mask, road.pts);
  const files = {};
  files[OUT.relief] = png(N, N, shade, 'filigree-bake ' + DATE + ': relief shade, one pixel per EPESHU_HF cell over atlas 1060,1240-1860,2040; red = shadow weight 255*min(1, s + 0.2*v), green = light weight 255*l, blue 0; light azimuth 315, altitude 45, exaggeration 0.25; derived from the raw decode');
  const nL = new Set(ct.runs.map(r => r.level)).size;
  files[OUT.contours] = Buffer.from(JSON.stringify({date: DATE, prov: 'derived', source: SRC, window: [X0, Y0, X1, Y1],
    smoothing: '0 m clamp, 1-2-1 across then down, twice', interval_m: 5, index_m: 25, form_m: 2.5, form_max_hex_relief_m: 40,
    simplify_atlas_px: 0.25, g: 'steepest gradient of the run, m per atlas px (5 m lines stand 5/g*2^(z-4) screen px apart)',
    mid_lines: ct.mids, levels: nL, runs: ct.runs}) + '\n');
  const tops = [...ht.principal, ...ht.ridges, ...ht.promoted.map(p => { const q = {...p}; delete q.block; return q; }), ...ht.knolls];
  files[OUT.heights] = Buffer.from(JSON.stringify({date: DATE, prov: 'derived', legend: 'height above the sea', unit: '', source: SRC,
    rounding: 'nearest metre, halves up', window: [X0, Y0, X1, Y1],
    counts: {window_peaks: ht.window_peaks, principal: ht.principal.length, ridges: ht.ridges.length, promoted: ht.promoted.length,
      near_principal_dropped: ht.dropped.length, knolls: ht.knolls.length},
    near_principal_dropped: ht.dropped.map(p => ({block: p.block, hex: p.hex, x: p.x, y: p.y, h: p.h})), tops}, null, 0) + '\n');
  const mc = 'filigree-bake ' + DATE + ': shore mask over atlas 1060,1240-1860,2040 from the z5 tiles by buildCityMask; red = flat sea-wash weight (fades over the last 32 atlas px before the window edge), green = clear land (land that is not ink), blue = pooled-shore weight (1-d/5)^2, d atlas px from the shore; 0 on print ink (luminance < 110)';
  files[OUT.mask] = png(mask.n, mask.n, mask.rgb, mc + '; 2 samples per atlas px');
  files[OUT.mask1] = png(mask.n / 2, mask.n / 2, mask.rgb1, mc + '; 1 sample per atlas px (2x2 mean)');
  const cc = 'filigree-bake ' + DATE + ': cover mask over atlas 1060,1240-1860,2040 from the sim biome grid W.B (seed epeshu); red = 40 x class (1 wood, 2 tilth, 3 meadow, 4 marsh, 5 sand, 6 rock), green = weight (indicator box-blurred one grid cell, times clear land), blue 0';
  files[OUT.cover] = png(c2.w, c2.w, c2.rgb, cc + '; 2 samples per atlas px');
  files[OUT.cover1] = png(c1.w, c1.w, c1.rgb, cc + '; 1 sample per atlas px');
  files[OUT.road] = Buffer.from(JSON.stringify({date: DATE_INK, prov: 'traced', of: 'coast_road',
    source: 'maps-site/data/traced-roads.json routes[id=coast_road].pts (' + road.tool + ', the print\'s road dots)', source_sha256: road.sha,
    frame: 'top-origin atlas px', casing_atlas_px: CASING, road_atlas_px: CASING / 2,
    note: 'one continuous line, never dotted; the reserves are cut away within casing_atlas_px/2 of it', coast_road: road.pts}) + '\n');
  files[OUT.reserves] = Buffer.from(JSON.stringify({date: DATE_INK, prov: 'derived',
    source: 'sim biome grid W.B (seed epeshu), forest (2) and pine (3), 4-connected clusters of >= ' + RES_MIN + ' cells',
    window: [X0, Y0, X1, Y1], sheet_one: SHEET_ONE,
    cut: 'box blur of half a grid cell cut at one half; print land (filigree-mask water held out); off every settlement footprint (FOOT_R disc, plus cityBox for a painted city); wash also off ink and within ' + CASING / 2 + ' atlas px of the coast road',
    order: 'reserves reaching sheet one first, then by cells (descending)',
    fields: 'cells, centroid = the cluster\'s cell count and cell centroid; wash_centroid, bbox, area, washed (atlas px, px^2) of the cut reserve; ring = outer boundary of its largest piece (Douglas-Peucker 1 atlas px, closed)',
    footprints: rs.footprints.map(f => ({name: f.name, from: f.from, x: f.x, y: f.y, r: f.r, box: f.box && f.box.map(r2)})),
    dropped: rs.dropped, reserves: rs.list}) + '\n');
  const rc = 'filigree-bake ' + DATE_INK + ': reserve mask over atlas 1060,1240-1860,2040 (filigree-reserves.json); red = wash weight, green = pooled-edge weight (1-d/3)^2, d atlas px inward from the reserve edge; both 0 off clear land and within 0.95 atlas px of the coast road; blue 0';
  files[OUT.res] = png(rs.n, rs.n, rs.rgb, rc + '; 2 samples per atlas px');
  files[OUT.res1] = png(rs.n / 2, rs.n / 2, rs.rgb1, rc + '; 1 sample per atlas px (2x2 mean)');
  const T = simTransform(), sr = simRoads(sim, T), hl = halts(H, T, sim, rs.footprints, road.pts), st = structures(H, T, sim, rs.footprints, mask);
  const xf = 'g = clamp((v/' + T.WS + ' + 0.5) * ' + (N - 1) + ', 0, ' + (N - 1) + ') per axis (z gives y); atlas = (' + X0 + ', ' + Y0 + ') + (g + 0.5) * ' + SPAN + '/' + N;
  files[OUT.simroads] = Buffer.from(JSON.stringify({date: DATE_INK, prov: 'sim', seed: 'epeshu', tool: 'tools/filigree-bake.js',
    source: 'index.html W.roads (seed epeshu) as it stands at ANNALS.ready, in array order (generation, before any tickDay; B-50)',
    transform: xf + '; unrounded', frame: 'top-origin atlas px',
    road_count: sr.roads.length, vertex_count: sr.vertices, vertices_sha256: sr.sha,
    vertices_sha256_of: 'JSON.stringify(W.roads.map(r => r.pts.map(p => [p.x, p.z])))',
    note: 'blazed paths (B-17): drawn as fine brown lines, never dotted, whatever major says; a road with retraces set is drawn once, by the road it retraces',
    crossing_rule: 'an owed hex is crossed when a vertex lies in its half-open bbox (no margin); at = the first such vertex of the first crossing road in array order',
    crossed_cells: sr.crossings.map(c => c.cell), crossings: sr.crossings,
    roads: sr.roads.map(r => ({id: r.id, i: r.i, from: r.from, to: r.to, major: r.major, retraces: r.retraces, bridged: r.bridged, pts: r.pts}))}) + '\n');
  files[OUT.halts] = Buffer.from(JSON.stringify({date: DATE_INK, prov: 'derived', tool: 'tools/filigree-bake.js',
    sources: ['rivers.json reaches x traced-roads.json edges and filigree-road.json coast_road (fords)', 'sea-lanes.json end vertices',
      'party-route.json stops', 'sim W.routes ends (seed epeshu, through the transform)'],
    rule: 'network nodes, never per hex; nodes within ' + MERGE_PX + ' atlas px are one halt; a node inside a settlement footprint (FOOT_R disc, plus cityBox for a painted city) is held, never drawn; a route end is held when its settlement (by name) has a footprint; a party stop off DEM land is held',
    kinds: {ford: 'a traced river meets a printed way', stair: 'a ford with DEM sea within ' + SHORE_PX + ' atlas px (a ferry stair)', landing: 'a sea-lane end, or a stop with DEM sea within ' + SHORE_PX + ' atlas px', beacon: 'a stop or route end inland'},
    names: 'canon first; else minted by tools/mint-names.js (caravan_halt|cx,cy) into filigree-names.json, ref = id',
    halts: hl.halts, held: hl.held}, null, 1) + '\n');
  files[OUT.structs] = Buffer.from(JSON.stringify({date: DATE_INK, tool: 'tools/filigree-bake.js',
    sources: ['sim W.bridges, W.cairns and W.towers at ANNALS.ready (seed epeshu, through the transform; prov sim)',
      'open country: minted under xmur3(\'structure|cx,cy\') -> mulberry32 (prov invented)'],
    rule: 'presence one draw in ' + (1 / STRUCT_SHARE) + ' per owed hex with DEM land; kind by ground (hill: relief >= 40 m, coast: some sea, else open); a DEM land cell clear of print ink all round, off every settlement footprint and ' + STRUCT_GAP + ' atlas px from a sim structure; a shrine names its Kembar; a sim structure inside a painted footprint is held',
    kinds: STRUCT_KINDS, unnamed: 'structures take no minted name (sheet-spec section 13); marks only, rank 6, valley sheet',
    counts: st.structures.reduce((a, q) => (a[q.kind] = (a[q.kind] || 0) + 1, a), {}),
    structures: st.structures, held: st.held}, null, 1) + '\n');
  for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(DATA, f), b);
  return {date: DATE, wrote: Object.keys(files).map(f => 'maps-site/data/' + f), runs: ct.runs.length, levels: nL,
    mid_lines: ct.mids.length, hairless: ct.hairless, counts: JSON.parse(files[OUT.heights]).counts,
    mask: {filled_px: mask.filled, water_frac: mask.water_frac}, cover: c2.tally, road_vertices: road.pts.length,
    reserves: rs.list.map(r => [r.id, r.cells, r.centroid, r.ring.length]), reserves_dropped: rs.dropped.length,
    sim_roads: [sr.roads.length, sr.vertices, sr.sha.slice(0, 16), sr.crossings.length], halts: hl.halts.map(h => [h.id, h.kind, h.x, h.y]),
    halts_held: hl.held.length, structures: JSON.parse(files[OUT.structs]).counts, structures_held: st.held.length,
    bytes: Object.fromEntries(Object.entries(files).map(([f, b]) => [f, b.length]))};
}
function check() {
  const H = DEM.load(), rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  let outside = 0, mismatch = 0, badRun = 0, runs = 0;
  const ct = rd(OUT.contours), ht = rd(OUT.heights);
  for (const r of ct.runs) {
    runs++;
    if (typeof r.level !== 'number' || !(r.g > 0) || !Array.isArray(r.pts) || r.pts.length < 2) badRun++;
    for (const [x, y] of r.pts) if (!(x >= X0 && x <= X1 && y >= Y0 && y <= Y1)) outside++;
  }
  const n = {principal: 0, ridge: 0, promoted: 0, knoll: 0};
  for (const t of ht.tops) {
    n[t.rank]++;
    const [cx, cy] = t.hex.split(',').map(Number);
    if (!inWin(t.x, t.y) || !hexOwed(cx, cy)) outside++;
    if (DEM.at(H, t.x, t.y).h !== t.h || t.label !== String(Math.floor(t.h + 0.5))) mismatch++;
  }
  const missing = Object.values(OUT).filter(f => !fs.existsSync(path.join(DATA, f)));
  let road = [], rsv = [], badRes = 0;
  if (!missing.includes(OUT.road)) road = rd(OUT.road).coast_road || [];
  for (const [x, y] of road) if (!inWin(x, y)) outside++;
  if (!missing.includes(OUT.reserves)) rsv = rd(OUT.reserves).reserves || [];
  for (const r of rsv) {
    if (!(r.cells >= RES_MIN) || !Array.isArray(r.ring) || r.ring.length < 4 || !Array.isArray(r.centroid)) badRes++;
    for (const [x, y] of r.ring || []) if (!(x >= X0 && x <= X1 && y >= Y0 && y <= Y1)) outside++;
  }
  let sim = [], hl = [], stc = [], badOver = 0;           // the over group (U29): sim roads, halts, structures
  if (!missing.includes(OUT.simroads)) sim = rd(OUT.simroads).roads || [];
  for (const r of sim) { if (!Array.isArray(r.pts) || r.pts.length < 2) badOver++; for (const [x, y] of r.pts || []) if (!inWin(x, y)) outside++; }
  if (!missing.includes(OUT.halts)) hl = rd(OUT.halts).halts || [];
  if (!missing.includes(OUT.structs)) stc = rd(OUT.structs).structures || [];
  const fp = missing.includes(OUT.reserves) ? [] : rd(OUT.reserves).footprints || [];
  for (const h of hl) { if (!inWin(h.x, h.y)) outside++; if (footOf(fp, h.x, h.y)) badOver++; }
  for (const t of stc) { if (!inWin(t.x, t.y)) outside++; const f = footOf(fp, t.x, t.y); if (f && (f.box || t.prov === 'invented')) badOver++; }
  const res = {ok: false, outside_window: outside, height_mismatch: mismatch, principal: n.principal, ridges: n.ridge, promoted: n.promoted,
    knolls: n.knoll, runs, bad_runs: badRun, road_vertices: road.length, reserves: rsv.length, bad_reserves: badRes,
    sim_roads: sim.length, halts: hl.length, structures: stc.length, bad_over: badOver, missing};
  res.ok = !outside && !mismatch && !badRun && !missing.length && runs > 0 && n.principal === 3 && n.ridge === 31 && n.promoted === 69 &&
    road.length >= 10 && rsv.length > 0 && !badRes && sim.length > 0 && !badOver;
  return res;
}

if (require.main === module) {
  if (process.argv.includes('--check')) { const r = check(); process.stdout.write(JSON.stringify(r) + '\n'); process.exit(r.ok ? 0 : 1); }
  bake().then(r => process.stdout.write(JSON.stringify(r) + '\n')).catch(e => fail(e && e.stack || String(e)));
}
