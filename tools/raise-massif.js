#!/usr/bin/env node
// raise-massif.js - bakes Sūs Gimīlīn (1,200 m) into index.html's EPESHU_HF_URI heightfield.
// Spec: docs/research/sus-gimilin-brief.json brief.design §2 (massif) and §4 (this tool);
// port of docs/research/sus-gimilin-lab/proto.js + mk.js. Plain Node: fs, zlib, crypto;
// no clock, no random. Massif arithmetic uses only + - * /, Math.sqrt/floor/round/imul, so the
// pixels are bit-exact on any engine; PNG bytes depend on the zlib build, so only pixel shas are pinned.
// Usage: node tools/raise-massif.js              write (pristine -> massif; 'already applied' if done)
//        node tools/raise-massif.js --check      read-only verification, exit 1 on any miss
//        node tools/raise-massif.js --self-test  in-memory invariants from the pristine field
'use strict';
const fs = require('fs'), zlib = require('zlib'), crypto = require('crypto');

const FILE = __dirname + '/../index.html';
const N = 768, STRIDE = N * 3, SEA = 300 * 32;          // U = R*256+G, h = U/32 - 300; land is U >= SEA
const PRISTINE_RGB_SHA = 'ecf9e7e6d3a122e425dcbce373f4f6b4da73f875b1b3eda4f8847f42adb21bb1';
const OUT_RGB_SHA = '8a56028c3b4c4e2f6b093f6c2e7cefc87039a60abcb32bc4c425594e4564d1ed';
// cx,cz: summit cell; ne/sw: semi-axes along u=(119,-74)/L (s>0 / s<0); nw/se: along v=(-74,-119)/L
// (t>0 / t<0); top: summit U; base: the pristine summit U (A = top - base), needed to undo the bake.
const MASSIF = {name: 'Sūs Gimīlīn', cx: 518, cz: 475, ne: 91, sw: 69, nw: 77, se: 91, top: 48000, base: 13754, rough: 0.04};
const LAIR = {gridX: 565, gridZ: 349};
const PROTECT = [['Aura-Hōth', 565, 349], ['Perōna', 564, 376], ['Kardunash', 446, 557]];
const F01_HMIN = [1632.40, 1631.15];                    // atlas px; cell = floor((p - origin) * 768/800)
const CELL_M = 9000 / 767;

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function fail(msg) { console.error('raise-massif: ' + msg); process.exit(1); }

// ---- PNG ----
function locate(src) {
  const re = /const EPESHU_HF_URI\s*=\s*'data:image\/png;base64,([A-Za-z0-9+\/=]+)'/g;
  const all = [...src.matchAll(re)];
  if (all.length !== 1) fail('expected exactly one EPESHU_HF_URI literal, found ' + all.length);
  const m = all[0], start = m.index + m[0].indexOf(m[1]);
  return {b64: m[1], start, end: start + m[1].length};
}
function decode(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) fail('not a PNG');
  let p = 8, ihdr = null; const idat = [], types = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    types.push(type);
    if (type === 'IHDR') ihdr = buf.subarray(p, p + 12 + len);
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
    if (type === 'IEND') break;
  }
  if (!ihdr || types[0] !== 'IHDR' || types[types.length - 1] !== 'IEND') fail('bad chunk order ' + types.join(','));
  const w = ihdr.readUInt32BE(8), h = ihdr.readUInt32BE(12), depth = ihdr[16], ct = ihdr[17], il = ihdr[20];
  if (w !== N || h !== N || depth !== 8 || ct !== 2 || il !== 0) fail('unexpected PNG format ' + [w, h, depth, ct, il]);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  if (raw.length !== N * (STRIDE + 1)) fail('bad IDAT length ' + raw.length);
  const px = Buffer.alloc(N * STRIDE);
  for (let y = 0; y < N; y++) {
    const f = raw[y * (STRIDE + 1)], s = y * (STRIDE + 1) + 1, o = y * STRIDE;
    if (f > 4) fail('bad filter ' + f);
    for (let i = 0; i < STRIDE; i++) {
      const a = i >= 3 ? px[o + i - 3] : 0, b = y ? px[o - STRIDE + i] : 0, c = (y && i >= 3) ? px[o - STRIDE + i - 3] : 0;
      let v = raw[s + i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      px[o + i] = v & 255;
    }
  }
  return {px, ihdr: Buffer.from(ihdr)};
}
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); t[n] = c; } return t; })();
function crc(b) { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (~c) >>> 0; }
function chunk(type, d) {
  const o = Buffer.alloc(12 + d.length);
  o.writeUInt32BE(d.length, 0); o.write(type, 4, 'latin1'); d.copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length);
  return o;
}
function encode(px, ihdr) {
  const raw = Buffer.alloc(N * (STRIDE + 1));
  for (let y = 0; y < N; y++) {
    const o = y * STRIDE, r = y * (STRIDE + 1);
    raw[r] = 4;                                          // Paeth on every row
    for (let i = 0; i < STRIDE; i++) {
      const a = i >= 3 ? px[o + i - 3] : 0, b = y ? px[o - STRIDE + i] : 0, c = (y && i >= 3) ? px[o - STRIDE + i - 3] : 0;
      const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
      raw[r + 1 + i] = (px[o + i] - ((pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c))) & 255;
    }
  }
  const z = zlib.deflateSync(raw, {level: 9}), parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr];
  for (let p = 0; p < z.length; p += 65536) parts.push(chunk('IDAT', z.subarray(p, Math.min(z.length, p + 65536))));
  parts.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
const toU = px => { const U = new Int32Array(N * N); for (let i = 0; i < N * N; i++) U[i] = px[i * 3] * 256 + px[i * 3 + 1]; return U; };
function fromU(px, U) {
  const q = Buffer.from(px);
  for (let i = 0; i < N * N; i++) { if (U[i] < 0 || U[i] > 65535) fail('U out of range at ' + i); q[i * 3] = U[i] >> 8; q[i * 3 + 1] = U[i] & 255; }
  return q;
}

// ---- the massif (proto.js) ----
function hash(ix, iz, seed) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ seed;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 * 2 - 1;
}
function vnoise(x, z, wl, seed) {
  const fx = x / wl, fz = z / wl, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
// D[i] = Math.round(A*w) inside the footprint, -1 outside; a land cell (U >= SEA) gets U += D
function deltaField(A, P) {
  const {cx, cz, ne, sw, nw, se, rough} = P, L = Math.sqrt(119 * 119 + 74 * 74), D = new Int32Array(N * N).fill(-1);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const dx = ix - cx, dz = iz - cz, s = (119 * dx - 74 * dz) / L, t = (-74 * dx - 119 * dz) / L;
    const a = s > 0 ? ne : sw, b = t > 0 ? nw : se, q2 = (s / a) * (s / a) + (t / b) * (t / b);
    if (q2 >= 1) continue;
    const q = Math.sqrt(q2); let w = (1 - q) * (1 - q2);
    if (rough) { const n = 0.65 * vnoise(ix, iz, 32, 0x5a5) + 0.35 * vnoise(ix, iz, 13, 0x6b6); w += rough * n * 4 * q * (1 - q) * (1 - q) * 2; }
    D[iz * N + ix] = Math.round(A * w);
  }
  return D;
}
function raise(U, P) {
  const A = P.top - U[P.cz * N + P.cx];
  if (A !== P.top - P.base) fail('pristine summit U ' + U[P.cz * N + P.cx] + ' != ' + P.base);
  const D = deltaField(A, P), V = Int32Array.from(U);
  for (let i = 0; i < N * N; i++) if (D[i] >= 0 && U[i] >= SEA) V[i] = U[i] + D[i];
  return V;
}
function lower(V, P) {                                   // land is preserved by the bake (delta >= 0)
  const D = deltaField(P.top - P.base, P), U = Int32Array.from(V);
  for (let i = 0; i < N * N; i++) if (D[i] >= 0 && V[i] >= SEA) U[i] = V[i] - D[i];
  return U;
}
const footprintRadius = P => { const D = deltaField(1, P); let r = 0; for (let i = 0; i < N * N; i++) if (D[i] >= 0) { const dx = i % N - P.cx, dz = Math.floor(i / N) - P.cz; r = Math.max(r, Math.sqrt(dx * dx + dz * dz)); } return r; };

// ---- index.html records ----
function epeshuBody(src) {
  const i = src.indexOf('function buildEpeshuMapData(){');
  if (i < 0) fail('buildEpeshuMapData not found');
  const j = src.indexOf('\n}\n', i);
  return src.slice(i, j < 0 ? src.length : j);
}
function record(body, key) {
  const m = new RegExp('\\b' + key + ':\\s*\\{([^}]*)\\}').exec(body);
  if (!m) return null;
  const o = {};
  for (const kv of m[1].matchAll(/(\w+)\s*:\s*('([^']*)'|-?\d+(?:\.\d+)?)/g)) o[kv[1]] = kv[3] !== undefined ? kv[3] : Number(kv[2]);
  return o;
}
function settlements(body) {
  return [...body.matchAll(/\{name:'([^']+)',\s*kind:'[^']+',\s*gridX:(\d+),\s*gridZ:(\d+)/g)].map(m => [m[1], +m[2], +m[3]]);
}

// ---- modes ----
function load() {
  const src = fs.readFileSync(FILE, 'utf8'), loc = locate(src), png = Buffer.from(loc.b64, 'base64'), dec = decode(png);
  return {src, loc, png, px: dec.px, ihdr: dec.ihdr, pixSha: sha(dec.px)};
}

function write() {
  const S = load();
  if (S.pixSha === OUT_RGB_SHA) { console.log('already applied (pixel sha ' + OUT_RGB_SHA + ')'); return; }
  if (S.pixSha !== PRISTINE_RGB_SHA) fail('heightfield is neither pristine nor raised: pixel sha ' + S.pixSha);
  const V = raise(toU(S.px), MASSIF), out = fromU(S.px, V), outSha = sha(out);
  if (outSha !== OUT_RGB_SHA) fail('raised pixel sha ' + outSha + ' != pinned ' + OUT_RGB_SHA);
  const png = encode(out, S.ihdr), back = decode(png).px;
  if (!back.equals(out)) fail('re-decode differs from the intended pixels');
  const b64 = png.toString('base64');
  const next = S.src.slice(0, S.loc.start) + b64 + S.src.slice(S.loc.end);
  const nl = locate(next);
  if (next.slice(0, nl.start) !== S.src.slice(0, S.loc.start) || next.slice(nl.end) !== S.src.slice(S.loc.end)) fail('splice touched bytes outside the literal');
  fs.writeFileSync(FILE, next);
  console.log('pixel sha ' + outSha);
  console.log('PNG sha ' + sha(png) + ' (' + png.length + ' B)');
  console.log('URI delta ' + (b64.length - S.loc.b64.length >= 0 ? '+' : '') + (b64.length - S.loc.b64.length) + ' base64 chars');
  console.log('index.html ' + Buffer.byteLength(next, 'utf8') + ' bytes');
}

function check() {
  const S = load(); let bad = 0;
  const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) bad++; };
  ok(S.pixSha === OUT_RGB_SHA, 'pixel sha ' + S.pixSha + (S.pixSha === OUT_RGB_SHA ? ' = OUT' : ' != OUT ' + OUT_RGB_SHA));
  const L = lower(toU(S.px), MASSIF), inRange = L.every(u => u >= 0 && u < 65536);
  const bs = inRange ? sha(fromU(S.px, L)) : 'out of range';
  ok(bs === PRISTINE_RGB_SHA, 'minus recomputed delta ' + bs + (bs === PRISTINE_RGB_SHA ? ' = PRISTINE' : ' != PRISTINE ' + PRISTINE_RGB_SHA));
  const body = epeshuBody(S.src), m = record(body, 'massif'), l = record(body, 'lair');
  if (!m && !l) console.log('records: pending (buildEpeshuMapData has no massif/lair record yet)');
  else {
    const fr = footprintRadius(MASSIF);
    ok(!!m && m.gridX === MASSIF.cx && m.gridZ === MASSIF.cz && m.name === MASSIF.name && m.r >= fr + 2,
      'massif record ' + JSON.stringify(m) + ' (need ' + MASSIF.cx + ',' + MASSIF.cz + " '" + MASSIF.name + "' r >= " + (fr + 2).toFixed(2) + ')');
    ok(!!l && l.gridX === LAIR.gridX && l.gridZ === LAIR.gridZ, 'lair record ' + JSON.stringify(l) + ' (need ' + LAIR.gridX + ',' + LAIR.gridZ + ')');
  }
  if (bad) fail(bad + ' check(s) failed');
  console.log('check passed');
}

function selfTest() {
  const S = load(); let bad = 0;
  const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) bad++; };
  let U;
  if (S.pixSha === PRISTINE_RGB_SHA) U = toU(S.px);
  else if (S.pixSha === OUT_RGB_SHA) U = lower(toU(S.px), MASSIF);
  else fail('heightfield is neither pristine nor raised: pixel sha ' + S.pixSha);
  const pristinePx = fromU(S.px, U);
  ok(sha(pristinePx) === PRISTINE_RGB_SHA, 'pristine field rebuilt (sha ' + sha(pristinePx).slice(0, 16) + ')');
  const V = raise(U, MASSIF), V2 = raise(Int32Array.from(U), MASSIF), D = deltaField(MASSIF.top - MASSIF.base, MASSIF);
  let same = true; for (let i = 0; i < N * N; i++) if (V[i] !== V2[i]) { same = false; break; }
  ok(same, 'two runs identical');
  const c = MASSIF.cz * N + MASSIF.cx; let mx = -1, nmx = 0, maxU = 0;
  for (let i = 0; i < N * N; i++) { if (V[i] > mx) { mx = V[i]; nmx = 1; } else if (V[i] === mx) nmx++; if (V[i] > maxU) maxU = V[i]; }
  ok(V[c] === MASSIF.top && mx === V[c] && nmx === 1, 'summit ' + V[c] + ' units (' + (V[c] / 32 - 300) + ' m) at ' + MASSIF.cx + ',' + MASSIF.cz + ', unique argmax');
  let neg = 0, outside = 0, sea = 0, changed = 0;
  for (let i = 0; i < N * N; i++) {
    const d = V[i] - U[i]; if (d) changed++;
    if (d < 0) neg++; if (d && D[i] < 0) outside++; if (d && U[i] < SEA) sea++;
  }
  ok(neg === 0 && outside === 0 && sea === 0, 'delta >= 0 everywhere, 0 outside the footprint and on sea (' + changed + ' cells changed; neg ' + neg + ', outside ' + outside + ', sea ' + sea + ')');
  const f01 = ['F01 hmin', Math.floor((F01_HMIN[0] - 1060) * N / 800), Math.floor((F01_HMIN[1] - 1240) * N / 800)];
  const sett = settlements(epeshuBody(S.src));
  ok(sett.length >= 19, sett.length + ' settlements parsed from buildEpeshuMapData');
  const prot = PROTECT.concat([f01], sett), moved = prot.filter(([, x, z]) => V[z * N + x] !== U[z * N + x]);
  ok(moved.length === 0, prot.length + ' protected cells unchanged' + (moved.length ? ': moved ' + moved.map(p => p.join(' ')).join('; ') : ''));
  const out = fromU(S.px, V); let B = 0; for (let i = 0; i < N * N; i++) B |= out[i * 3 + 2];
  ok(maxU < 65536 && B === 0, 'max U ' + maxU + ' < 65536, B channel ' + (B ? 'nonzero' : '0'));
  let ms = 0;
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const i = z * N + x; if (V[i] === U[i]) continue;
    const gx = (V[i + 1] - V[i - 1]) / 32, gz = (V[i + N] - V[i - N]) / 32, s = Math.sqrt(gx * gx + gz * gz) / (2 * CELL_M);
    if (s > ms) ms = s;
  }
  ok(ms <= 1.9, 'max slope ' + ms.toFixed(3) + ' <= 1.9');
  let s820 = 0, s1050 = 0; for (let i = 0; i < N * N; i++) { const h = V[i] / 32 - 300; if (h > 820) s820++; if (h > 1050) s1050++; }
  ok(s820 > 1500 && s1050 > 200, s820 + ' cells above 820 m (> 1500), ' + s1050 + ' above 1050 m (> 200)');
  ok(sha(out) === OUT_RGB_SHA, 'raised pixel sha ' + sha(out).slice(0, 16) + (sha(out) === OUT_RGB_SHA ? ' = OUT' : ' != OUT'));
  const back = decode(encode(out, S.ihdr)).px;
  ok(back.equals(out), 'encode -> decode round trip identical');
  if (bad) fail(bad + ' self-test check(s) failed');
  console.log('self-test passed');
}

const arg = process.argv.slice(2);
if (arg.length > 1 || (arg.length && arg[0] !== '--check' && arg[0] !== '--self-test')) fail('usage: node tools/raise-massif.js [--check|--self-test]');
if (arg[0] === '--check') check(); else if (arg[0] === '--self-test') selfTest(); else write();
