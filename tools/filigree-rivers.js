#!/usr/bin/env node
// filigree-rivers.js - the Filigree river trace (U03, 2026-12-29; sheet-spec /rivers, S-s06-16, S-s06-18, S-s10-05, S-s12-11).
// Usage: node tools/filigree-rivers.js            write maps-site/data/rivers.json (byte-identical between runs)
//        node tools/filigree-rivers.js --check    read-only coverage check of the written file:
//                                                 {ok, excluded_frac, length_px, systems, forks, sheet_one_forks,
//                                                  sheet_one_east_points, outside_window}
//        node tools/filigree-rivers.js --overlap  read-only: {overlap, samples, bridged} of the written file against river ink
// The print is the geometry: river ink = z5 tile pixels (2 per atlas px) darker than luminance 145 on land, less lettering
// and road dots (what survives an erosion of 2 image px, grown back by 5, on marks shorter than 50 atlas px: the print
// thickens its rivers toward the mouth, and a long line is never lettering), less the hand-listed graticule, less a band
// 4.5 atlas px either side of the shore. Each reach is the cheapest (darkest) path between hand-held waypoints, simplified
// to about 1 atlas px; spans under lettering (bridge) and from the last ink to the shore (mouth) are carried by hand and
// marked. The RAW EPESHU_HF decode (tools/filigree-dem.js) gives only each point's height, the flow direction where the
// print does not settle it, and dem_supported. Nothing outside the window 1060,1240 - 1860,2040. No names, no sim, no
// clock, no chance; tiles are decoded with ImageMagick `convert`, the only outside program.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const DEM = require('./filigree-dem.js');

const DATE = '2026-12-29';
const REPO = path.join(__dirname, '..'), OUTF = path.join(REPO, 'maps-site', 'data', 'rivers.json');
const TILES = path.join(REPO, 'maps-site', 'tiles', '5');
const X0 = 1060, Y0 = 1240, X1 = 1860, Y1 = 2040, N = 768, K = 800 / N;
const SHEET1 = [1216, 1376, 1760, 1664], EAST_X = 1580;
const TX0 = 8, TX1 = 14, TY0 = 9, TY1 = 15, TS = 256;            // z5 tiles covering the window, 128 atlas px each
const MX = TX0 * 128, MY = TY0 * 128, S = 2, MW = (TX1 - TX0 + 1) * TS, MH = (TY1 - TY0 + 1) * TS;
const INK_LUM = 145, ERODE = 2, DILATE = 5, LINE_MIN = 50, SHORE_BAND = 4.5, GRAT_R = 2;
const SNAP_R = 3, PAD = 12, SIMPLIFY = 0.5, FLOW_ACC = 50, FLOW_R = 3, OVERLAP_R = 3;

// Graticule ink, read off the print (atlas px): the meridian crossing the west of the window and the parallel arcing
// over the northern sea. Both are drawn at river-line weight and must never count as river ink.
const GRATICULE = [
  [[1171.6, 1235], [1168.2, 1250], [1161.8, 1280], [1155.3, 1310], [1149, 1340], [1142.7, 1370], [1136.8, 1400],
    [1130.7, 1430], [1101.8, 1580], [1096.5, 1610], [1091, 1640], [1085.7, 1670], [1080.5, 1700], [1075.5, 1730],
    [1070.5, 1760], [1065.5, 1790], [1060.6, 1820], [1056.5, 1845]],
  [[1055, 1248], [1060, 1249.2], [1110, 1263.7], [1160, 1277.7], [1210, 1290.8], [1260, 1303.5], [1310, 1315.5],
    [1360, 1327], [1410, 1338], [1460, 1348.3], [1510, 1358], [1560, 1367.3], [1610, 1376], [1660, 1384.2],
    [1710, 1391.8], [1760, 1399], [1810, 1405.8], [1860, 1412], [1865, 1412.6]]
];

// The four printed systems in eleven reaches. Waypoints run end to end along the ink; a waypoint written [x, y, 'b']
// is reached from the one before by a hand-carried bridge under lettering, [x, y, 'm'] by a hand-carried mouth span to
// the shore (that end point is the shore itself and is not snapped to ink). `shore` lists the ends (0 first, 1 last)
// that meet the print's shore: with one, it is the mouth; with two, the heightfield decides (the lower end). A branch or
// tributary is written ending at the waypoint where it meets reach `into` (that end is its mouth); the same waypoint is
// written identically in `into`, so both snap to one point. `split` cuts one river into two reaches at a waypoint (the
// head part takes the new id); a split is a continuation, never a fork.
const REACHES = [
  { id: 'R1', system: 'R1', shore: [0, 1], split: { at: [1267.25, 1503.25], id: 'R1h' },
    way: [[1219, 1437.5], [1221, 1446, 'm'], [1220.5, 1456], [1216, 1463], [1212.5, 1469.5], [1222, 1471], [1232, 1473.5],
      [1239, 1474.5], [1244.5, 1486], [1250, 1488], [1257, 1483.5], [1263.5, 1484.5], [1268.5, 1492], [1265.5, 1498],
      [1267.25, 1503.25], [1288.5, 1529.5, 'b'], [1291, 1533.25], [1284.75, 1538.25], [1274.75, 1535.75],
      [1271.6, 1539.5], [1273.5, 1544.5], [1272.25, 1549.5], [1272.25, 1554.5], [1274, 1559.5], [1271, 1560.75],
      [1266, 1557], [1262.25, 1554.5]] },
  { id: 'R2', system: 'R2', shore: [0],
    way: [[1439, 1450.5], [1439, 1465, 'm'], [1441, 1471], [1450, 1472.5], [1458, 1477], [1464, 1486], [1460, 1493],
      [1458, 1499], [1452, 1505], [1446, 1507], [1444, 1511], [1445, 1517], [1446, 1521], [1442, 1524], [1438, 1522],
      [1430, 1515.5], [1425, 1519], [1421, 1527], [1418, 1534], [1413, 1541], [1411, 1549]] },
  { id: 'R3', system: 'R3', shore: [1],
    way: [[1507.5, 1692], [1500, 1694.5], [1491, 1685], [1480, 1691], [1470, 1699.5], [1460, 1703], [1450, 1696],
      [1440, 1693], [1430, 1696], [1420, 1700.5], [1410, 1707.5], [1400, 1706], [1390, 1705], [1380, 1700.5],
      [1372, 1700.5], [1367.5, 1710], [1366, 1720.5], [1360, 1729], [1355.5, 1734], [1354.5, 1739.5, 'm']] },
  { id: 'R3n', system: 'R3', shore: [], into: 'R3',
    way: [[1544.5, 1662.5], [1546, 1671], [1540, 1675], [1529.5, 1669.5], [1520, 1673], [1510, 1680], [1510, 1687.5],
      [1507.5, 1692]] },
  { id: 'R3e', system: 'R3', shore: [], into: 'R3',
    way: [[1588, 1681], [1580, 1686], [1570, 1684], [1555, 1689], [1554, 1692.5], [1550, 1699.5], [1540, 1696],
      [1527.5, 1701], [1515, 1697], [1510, 1694], [1507.5, 1692]] },
  { id: 'R3t', system: 'R3', shore: [], into: 'R3',
    way: [[1392.5, 1680], [1389.5, 1685], [1390, 1691], [1380, 1694.5], [1372, 1700.5]] },
  { id: 'R4', system: 'R4', shore: [1],
    way: [[1669, 1769.5], [1660, 1775], [1654, 1781], [1656, 1789], [1650, 1794.5], [1640, 1796], [1631, 1801],
      [1630, 1806], [1629, 1814], [1620, 1819.5], [1610, 1822.5], [1600, 1825], [1592, 1827.5], [1580, 1829],
      [1570, 1831], [1555, 1832], [1545, 1832.5], [1540, 1825], [1530, 1824.5], [1520, 1823], [1514, 1823, 'm']] },
  { id: 'R4n', system: 'R4', shore: [], into: 'R4',
    way: [[1675, 1722.5], [1681.5, 1734], [1679, 1742], [1682, 1752.5], [1687, 1760], [1680, 1766], [1669, 1769.5]] },
  { id: 'R4e', system: 'R4', shore: [], into: 'R4',
    way: [[1724, 1779.5], [1712.5, 1769], [1704, 1761], [1695, 1770], [1690, 1779], [1677.5, 1776], [1669, 1769.5]] },
  { id: 'R4t', system: 'R4', shore: [], into: 'R4',
    way: [[1669, 1845], [1660, 1849], [1650, 1846], [1640, 1847.5], [1636, 1840], [1635, 1832.5], [1625, 1834.5],
      [1610, 1834.5], [1600, 1830], [1592, 1827.5]] }
];

const r2 = v => Math.round(v * 100) / 100;
const inWin = (x, y) => x >= X0 && x < X1 && y >= Y0 && y < Y1;
const inBox = (x, y, b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
const ax = i => MX + (i + 0.5) / S, ay = j => MY + (j + 0.5) / S;      // image px centre -> atlas px
const ix = x => Math.floor((x - MX) * S), iy = y => Math.floor((y - MY) * S);

// ---------- river ink ----------
function loadLum() {
  const L = new Uint8Array(MW * MH);
  for (let tx = TX0; tx <= TX1; tx++) for (let ty = TY0; ty <= TY1; ty++) {
    const f = path.join(TILES, String(tx), ty + '.jpg');
    const b = cp.execFileSync('convert', [f, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 24 });
    if (b.length !== TS * TS * 3) throw new Error('unexpected tile size ' + f);
    const ox = (tx - TX0) * TS, oy = (ty - TY0) * TS;
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const p = (j * TS + i) * 3;
      L[(oy + j) * MW + ox + i] = Math.floor((299 * b[p] + 587 * b[p + 1] + 114 * b[p + 2] + 500) / 1000);
    }
  }
  return L;
}
// one 4-neighbour (cross) erosion or dilation step; n steps = a diamond of radius n (the Euclidean disc, for n = 2)
function morph(m, erode) {
  const o = new Uint8Array(m.length);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const k = j * MW + i, v = m[k], a = i ? m[k - 1] : v, b = i < MW - 1 ? m[k + 1] : v, c = j ? m[k - MW] : v, d = j < MH - 1 ? m[k + MW] : v;
    o[k] = erode ? (v & a & b & c & d) : (v | a | b | c | d);
  }
  return o;
}
// exact squared Euclidean distance (image px) to the nearest set pixel (Felzenszwalb-Huttenlocher)
function edt(m) {
  const INF = 1e12, D = new Float64Array(MW * MH), n = Math.max(MW, MH), f = new Float64Array(n), d = new Float64Array(n),
    v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = len => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s; for (;;) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k]) k--; else break; }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let i = 0; i < MW; i++) { for (let j = 0; j < MH; j++) f[j] = m[j * MW + i] ? 0 : INF; pass(MH); for (let j = 0; j < MH; j++) D[j * MW + i] = d[j]; }
  for (let j = 0; j < MH; j++) { for (let i = 0; i < MW; i++) f[i] = D[j * MW + i]; pass(MW); for (let i = 0; i < MW; i++) D[j * MW + i] = d[i]; }
  return D;
}
// dark pixels in 8-connected marks whose bounding box spans LINE_MIN atlas px or more (diagonal)
function longMarks(m) {
  const lab = new Int32Array(MW * MH).fill(-1), out = new Uint8Array(MW * MH), st = new Int32Array(MW * MH);
  for (let k0 = 0, id = 0; k0 < MW * MH; k0++) {
    if (!m[k0] || lab[k0] >= 0) continue;
    let sp = 0, i0 = MW, i1 = -1, j0 = MH, j1 = -1; const mem = []; st[sp++] = k0; lab[k0] = id;
    while (sp) {
      const k = st[--sp], i = k % MW, j = (k - i) / MW; mem.push(k);
      if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= MW || b >= MH) continue;
        const q = b * MW + a; if (m[q] && lab[q] < 0) { lab[q] = id; st[sp++] = q; }
      }
    }
    if (Math.hypot(i1 - i0 + 1, j1 - j0 + 1) / S >= LINE_MIN) for (const k of mem) out[k] = 1;
    id++;
  }
  return out;
}
function riverInk(H) {
  H = H || DEM.load();
  const L = loadLum(), n = MW * MH, dark = new Uint8Array(n), land = new Uint8Array(n), sea = new Uint8Array(n), grat = new Uint8Array(n);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const k = j * MW + i, x = ax(i), y = ay(j);
    dark[k] = L[k] < INK_LUM ? 1 : 0;
    if (inWin(x, y)) { const h = H[Math.floor((y - Y0) / K) * N + Math.floor((x - X0) / K)]; if (h >= 0) land[k] = 1; else sea[k] = 1; }
  }
  // lettering and dots: what survives the erosion, grown back. The print thickens its rivers toward the mouth until they
  // survive the erosion too, so a mark is only lettering when its whole dark run is short: a line (river, shore) never is.
  // A letter's heavy stroke (what survives one step more) stays lettering even where the letter touches a line.
  let letter = dark; for (let s = 0; s < ERODE; s++) letter = morph(letter, true);
  const heavy = morph(letter, true), long = longMarks(dark); for (let k = 0; k < n; k++) if (long[k] && !heavy[k]) letter[k] = 0;
  for (let s = 0; s < DILATE; s++) letter = morph(letter, false);
  const dS = edt(sea), dL = edt(land), band2 = (SHORE_BAND * S) * (SHORE_BAND * S);
  const gr = GRAT_R * S;
  for (const line of GRATICULE) for (let s = 1; s < line.length; s++) {
    const [xa, ya] = line[s - 1], [xb, yb] = line[s], len = Math.hypot(xb - xa, yb - ya), st = Math.ceil(len * 4);
    for (let t = 0; t <= st; t++) {
      const ci = (xa + (xb - xa) * t / st - MX) * S, cj = (ya + (yb - ya) * t / st - MY) * S;
      for (let j = Math.floor(cj - gr); j <= Math.ceil(cj + gr); j++) for (let i = Math.floor(ci - gr); i <= Math.ceil(ci + gr); i++)
        if (i >= 0 && j >= 0 && i < MW && j < MH && (i + 0.5 - ci) ** 2 + (j + 0.5 - cj) ** 2 <= gr * gr) grat[j * MW + i] = 1;
    }
  }
  const ink = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const nearShore = land[k] ? dS[k] <= band2 : sea[k] ? dL[k] <= band2 : true;
    ink[k] = dark[k] && land[k] && !nearShore && !letter[k] && !grat[k] ? 1 : 0;
  }
  return { L, ink, dark };
}

// ---------- tracing ----------
function heapPush(h, c, k) { h.push([c, k]); let i = h.length - 1; while (i) { const p = (i - 1) >> 1; if (less(h[i], h[p])) { [h[i], h[p]] = [h[p], h[i]]; i = p; } else break; } }
function heapPop(h) {
  const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && less(h[l], h[m])) m = l; if (r < h.length && less(h[r], h[m])) m = r; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m; } }
  return top;
}
function less(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
function snap(G, x, y) {
  const ci = ix(x), cj = iy(y), r = SNAP_R * S; let best = -1, bd = Infinity;
  for (const want of [G.ink, G.dark]) {
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= MW || j >= MH || !want[j * MW + i]) continue;
      const d = (ax(i) - x) ** 2 + (ay(j) - y) ** 2;
      if (d <= SNAP_R * SNAP_R && (d < bd || (d === bd && j * MW + i < best))) { bd = d; best = j * MW + i; }
    }
    if (best >= 0) break;
  }
  if (best < 0) throw new Error('no ink near waypoint ' + x + ',' + y);
  return best;
}
function cost(G, k) { return G.ink[k] ? 1 : G.dark[k] ? 2 : 2 + 0.25 * (G.L[k] - INK_LUM); }
function trace(G, a, b) {
  const ai = a % MW, aj = (a - ai) / MW, bi = b % MW, bj = (b - bi) / MW, p = PAD * S;
  const i0 = Math.max(0, Math.min(ai, bi) - p), i1 = Math.min(MW - 1, Math.max(ai, bi) + p);
  const j0 = Math.max(0, Math.min(aj, bj) - p), j1 = Math.min(MH - 1, Math.max(aj, bj) + p);
  const dist = new Map(), prev = new Map(), h = []; dist.set(a, 0); heapPush(h, 0, a);
  while (h.length) {
    const [c, k] = heapPop(h); if (c > dist.get(k)) continue; if (k === b) break;
    const ki = k % MW, kj = (k - ki) / MW;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = ki + di, nj = kj + dj; if (ni < i0 || ni > i1 || nj < j0 || nj > j1) continue;
      const q = nj * MW + ni, nc = c + (di && dj ? Math.SQRT2 : 1) * (cost(G, k) + cost(G, q)) / 2;
      if (!dist.has(q) || nc < dist.get(q)) { dist.set(q, nc); prev.set(q, k); heapPush(h, nc, q); }
    }
  }
  if (!dist.has(b)) throw new Error('no path');
  const out = [b]; while (out[out.length - 1] !== a) out.push(prev.get(out[out.length - 1]));
  return out.reverse().map(k => [ax(k % MW), ay(Math.floor(k / MW))]);
}
function simplify(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = -1, mi = -1; const [xa, ya] = pts[a], [xb, yb] = pts[b], L = Math.hypot(xb - xa, yb - ya);
    for (let i = a + 1; i < b; i++) {
      const d = L ? Math.abs((xb - xa) * (ya - pts[i][1]) - (xa - pts[i][0]) * (yb - ya)) / L : Math.hypot(pts[i][0] - xa, pts[i][1] - ya);
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- heightfield flow (D8 on a priority-flood fill; sea cells and the window's rim drain) ----------
function flowCells(H) {
  const n = N * N, F = new Float64Array(n), done = new Uint8Array(n), h = [], EPS = 1e-4;
  for (let k = 0; k < n; k++) { const x = k % N, y = (k - x) / N; if (H[k] < 0 || !x || !y || x === N - 1 || y === N - 1) { F[k] = H[k]; done[k] = 1; heapPush(h, F[k], k); } }
  while (h.length) {
    const [c, k] = heapPop(h), x = k % N, y = (k - x) / N;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const q = ny * N + nx; if (done[q]) continue; done[q] = 1; F[q] = Math.max(H[q], c + EPS); heapPush(h, F[q], q);
    }
  }
  const rec = new Int32Array(n).fill(-1);
  for (let k = 0; k < n; k++) {
    if (H[k] < 0) continue; const x = k % N, y = (k - x) / N; let best = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const q = ny * N + nx, s = (F[k] - F[q]) / Math.hypot(dx, dy); if (s > best) { best = s; rec[k] = q; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => F[b] - F[a] || a - b), acc = new Float64Array(n);
  for (const k of order) if (H[k] >= 0) { acc[k] += 1; if (rec[k] >= 0) acc[rec[k]] += acc[k]; }
  const path = new Uint8Array(n); for (let k = 0; k < n; k++) if (H[k] >= 0 && acc[k] >= FLOW_ACC) path[k] = 1;
  return path;
}
function demSupported(path, pts) {
  const cells = new Set();
  for (let s = 1; s < pts.length; s++) {
    const [xa, ya] = pts[s - 1], [xb, yb] = pts[s], st = Math.max(1, Math.ceil(Math.hypot(xb - xa, yb - ya) * 4));
    for (let t = 0; t <= st; t++) {
      const x = xa + (xb - xa) * t / st, y = ya + (yb - ya) * t / st; if (!inWin(x, y)) continue;
      cells.add(Math.floor((y - Y0) / K) * N + Math.floor((x - X0) / K));
    }
  }
  const r = Math.ceil(FLOW_R / K); let near = 0;
  for (const c of cells) {
    const gx = c % N, gy = (c - gx) / N; let hit = false;
    for (let dy = -r; dy <= r && !hit; dy++) for (let dx = -r; dx <= r && !hit; dx++) {
      const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (path[ny * N + nx] && Math.hypot(dx, dy) * K <= FLOW_R) hit = true;
    }
    if (hit) near++;
  }
  return near * 2 >= cells.size;
}

// ---------- build ----------
let DEMH = null;
const hAt = (x, y) => DEM.at(DEMH, x, y).h;
function build() {
  DEMH = DEMH || DEM.load();
  const G = riverInk(DEMH), path = flowCells(DEMH), out = [];
  for (const R of REACHES) {
    let pts = [], spans = [], prevK = null, cut = -1;
    R.way.forEach((w, n) => {
      const kind = w[2] === 'b' ? 'bridge' : w[2] === 'm' ? 'mouth' : null;
      const shoreEnd = (n === 0 && R.way[1][2] === 'm') || (kind === 'mouth' && n === R.way.length - 1);
      const k = shoreEnd ? null : snap(G, w[0], w[1]), xy = k === null ? [w[0], w[1]] : [ax(k % MW), ay(Math.floor(k / MW))];
      if (!n) pts.push(xy);
      else if (kind) { pts.push(xy); spans.push({ i0: pts.length - 2, i1: pts.length - 1, kind }); }
      else { const seg = simplify(trace(G, prevK, k), SIMPLIFY); for (let i = 1; i < seg.length; i++) pts.push(seg[i]); }
      if (R.split && w[0] === R.split.at[0] && w[1] === R.split.at[1]) cut = pts.length - 1;
      prevK = k;
    });
    // flow: a branch or tributary ends where it meets its reach; a trunk ends at its one shore end, or at the lower of two
    const endH = e => { const p = e ? pts.slice(-5) : pts.slice(0, 5); return p.reduce((s, q) => s + hAt(q[0], q[1]), 0) / p.length; };
    const mouth = R.into ? 1 : R.shore.length === 1 ? R.shore[0] : (endH(0) < endH(1) ? 0 : 1);
    if (mouth === 0) {
      const n = pts.length - 1; pts = pts.reverse(); spans = spans.map(s => ({ i0: n - s.i1, i1: n - s.i0, kind: s.kind })).reverse();
      if (cut >= 0) cut = n - cut;
    }
    for (const s of spans) if (s.kind === 'mouth' && s.i1 !== pts.length - 1) throw new Error(R.id + ': a mouth span lies off the mouth');
    const parts = cut >= 0 ? [[R.split.id, pts.slice(0, cut + 1), 0], [R.id, pts.slice(cut), cut]] : [[R.id, pts, 0]];
    for (const [id, p, off] of parts) out.push({
      id, system: R.system, pts: p.map(q => [r2(q[0]), r2(q[1]), hAt(q[0], q[1])]),
      spans: spans.filter(s => s.i0 >= off && s.i1 <= off + p.length - 1).map(s => ({ i0: s.i0 - off, i1: s.i1 - off, kind: s.kind })),
      dem_supported: demSupported(path, p)
    });
  }
  // forks: where a branch or tributary's mouth meets the reach it runs into
  const forks = new Map();
  for (const R of REACHES) if (R.into) {
    const r = out.find(q => q.id === R.id), T = out.find(q => q.id === R.into), m = r.pts[r.pts.length - 1];
    if (T.system !== r.system || !T.pts.some(p => p[0] === m[0] && p[1] === m[1])) throw new Error(R.id + ' does not meet ' + R.into);
    const key = m[0] + ',' + m[1]; if (!forks.has(key)) forks.set(key, { x: m[0], y: m[1], reaches: [R.into] }); forks.get(key).reaches.push(R.id);
  }
  const order = REACHES.flatMap(R => R.split ? [R.split.id, R.id] : [R.id]);
  return {
    date: DATE, prov: 'trace', reaches: out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
    forks: [...forks.values()].map(f => ({ x: f.x, y: f.y, reaches: f.reaches.slice().sort() })).sort((a, b) => a.y - b.y || a.x - b.x)
  };
}

function write(doc) {
  const s = '{"date":' + JSON.stringify(doc.date) + ',"prov":"trace","reaches":[\n' + doc.reaches.map(r => JSON.stringify(r)).join(',\n') +
    '\n],"forks":[\n' + doc.forks.map(f => JSON.stringify(f)).join(',\n') + '\n]}\n';
  fs.writeFileSync(OUTF, s);
}

function spanSet(r) { const s = new Uint8Array(r.pts.length); for (const sp of r.spans) for (let i = sp.i0; i < sp.i1; i++) s[i] = 1; return s; }
function check(doc) {
  let len = 0, excl = 0, outside = 0, east = 0;
  for (const r of doc.reaches) {
    const sk = spanSet(r);
    for (let i = 1; i < r.pts.length; i++) { const l = Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); len += l; if (sk[i - 1]) excl += l; }
    for (const p of r.pts) { if (!inWin(p[0], p[1])) outside++; if (inBox(p[0], p[1], SHEET1) && p[0] > EAST_X) east++; }
  }
  for (const f of doc.forks) if (!inWin(f.x, f.y)) outside++;
  const res = {
    ok: false, excluded_frac: Math.round(excl / len * 10000) / 10000, length_px: Math.round(len * 10) / 10,
    systems: new Set(doc.reaches.map(r => r.system)).size, forks: doc.forks.length,
    sheet_one_forks: doc.forks.filter(f => inBox(f.x, f.y, SHEET1)).length, sheet_one_east_points: east, outside_window: outside
  };
  res.ok = doc.prov === 'trace' && res.excluded_frac <= 0.12 && res.length_px >= 1100 && res.systems === 4 && res.forks === 4 &&
    !res.sheet_one_forks && !res.sheet_one_east_points && !res.outside_window;
  return res;
}
// samples every atlas px along each reach, hand-carried spans left out, against river ink within 3 atlas px
function overlap(doc, G) {
  G = G || riverInk(DEMH || DEM.load()); const D = edt(G.ink), r2i = (OVERLAP_R * S) ** 2; let samples = 0, hit = 0, bridged = 0;
  for (const r of doc.reaches) {
    const sk = spanSet(r);
    for (let i = 1; i < r.pts.length; i++) {
      const [xa, ya] = r.pts[i - 1], [xb, yb] = r.pts[i], l = Math.hypot(xb - xa, yb - ya), st = Math.max(1, Math.round(l));
      for (let t = i === 1 ? 0 : 1; t <= st; t++) {
        if (sk[i - 1]) { bridged++; continue; }
        const x = xa + (xb - xa) * t / st, y = ya + (yb - ya) * t / st, k = iy(y) * MW + ix(x); samples++; if (D[k] <= r2i) hit++;
      }
    }
  }
  return { overlap: Math.round(hit / samples * 10000) / 10000, samples, bridged };
}

function main(argv) {
  if (argv[0] === '--check' || argv[0] === '--overlap') {
    const doc = JSON.parse(fs.readFileSync(OUTF, 'utf8')), res = argv[0] === '--check' ? check(doc) : overlap(doc);
    process.stdout.write(JSON.stringify(res) + '\n'); if (res.ok === false) process.exitCode = 1; return;
  }
  if (argv.length) { console.error('usage: filigree-rivers.js [--check | --overlap]'); process.exit(2); }
  const doc = build(), c = check(doc); write(doc);
  process.stderr.write('rivers.json: ' + doc.reaches.length + ' reaches, ' + JSON.stringify(c) + '\n');
}
if (require.main === module) main(process.argv.slice(2)); else module.exports = { riverInk, edt, overlap, check, REACHES, GRATICULE, MX, MY, S, MW, MH };
