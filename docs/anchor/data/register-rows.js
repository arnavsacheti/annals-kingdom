#!/usr/bin/env node
// Central generator for Anchor 4 (docs/anchor/plan/plan.md "Anchor 4"; README §7: "Anchor 4's expected record comes from the
// recorded pick plus epeshu-fit-at-pick.json"; precedent docs/anchor/measure/anchor-3-rows.json). Derives the two DM charts'
// placement records and writes docs/anchor/measure/anchor-4-rows.json = {date, generator, inputs, decisions, record}. The unit's
// tools/anchor-register.js copies `record` into maps-site/data/city-registration.json and never re-derives it.
//   --write [--root DIR] [--out DIR]   write the rows (under DIR with --out)
//   --check [--root DIR]               re-derive in-process and into a mktemp -d directory; exit 0 iff both equal the rows on disk
//   --self-test                        decoder and geometry fixtures, in mktemp -d only
// Plain Node, deterministic (no clock, no randomness): the same tree gives the same bytes.
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), cp = require('child_process')

const REPO = path.resolve(__dirname, '../../..')
const ROWS = 'docs/anchor/measure/anchor-4-rows.json', GEN = 'docs/anchor/data/register-rows.js', DATE = '2026-12-30'
const ANSWERS = 'docs/anchor/owner-answers.json', FIT = 'docs/anchor/measure/epeshu-fit-at-pick.json', MODEL = 'docs/anchor/measure/print-model.json'
const ANCHORS = 'maps-site/data/city-anchors.json', ATLAS = 'maps-site/index.html', FINDINGS = 'docs/anchor/findings.json'
const DP = 0.25            // clip and sea simplification, atlas px (P14's dp025, anchor-measure CLIP_DP)
const LAT = 8              // lattice nodes per atlas px, global (node i at x = i/8), shared by the clip and the sea
const ISO = 0.5 + 1 / 64   // contour level: off the 1/16 steps the print field takes, so no contour runs through a node
const RAMP = 1.5           // box ramp slope per atlas px: linear across the nearest lattice step and under lifted land (0.75) at the
                           // first node inside, so a box edge the box itself limits is crossed exactly
const LIFT = 0.25          // print land is contoured at 0.75 + 1/64 of the bilinear field: the lowest level whose contour stays out of
                           // every print water pixel's nearest quarter of each cell, so a diagonal cut never lays chart land on print sea
const IN_TOL = 0.05        // one-sided DP: a chord may cut land off (up to DP) but leave the guarded side by no more than this
const CHAIKIN = 2          // corner-cutting passes before DP
const WASH_F = 1.7         // washMake's box factor: the sea fill covers the wash
const RING_HOLD_R = 5      // owner answers epeshu_placement and summarch_placement: the chart centre stays inside the printed double ring
const README = 'Anchor 4 placement records, derived centrally by ' + GEN + ' into ' + ROWS + ' and copied here by tools/anchor-register.js --write: ' +
  'never edit by hand. Atlas px, y down. Per chart: dx, dy = the chart centre east and south of its city anchor; s = share of the FOOT_R footprint; ' +
  'clip = clip-path of the chart image, percent of its registered box (print land ∩ chart land, marching squares, Chaikin ×' + CHAIKIN + ', Douglas-Peucker ' +
  DP + ' atlas px, holes filled); seaFill = the print sea around the chart, drawn in pCityWash: box in atlas px, d an even-odd SVG path in atlas px from ' +
  'the box\'s top-left corner (its coast is the clip\'s own where the print limits the chart), rgb the print\'s measured sea. One record for every era.'

const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const fail = m => { throw new Error(m) }
const read = f => fs.readFileSync(f, 'utf8')
const readJson = f => { try { return JSON.parse(read(f)) } catch (e) { return fail('cannot read ' + f + ': ' + e.message) } }
const r4 = v => Math.round(v * 1e4) / 1e4 + 0
const text = v => JSON.stringify(v, null, 1) + '\n'
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

// ---------------------------------------------------------------- baseline JPEG, decoded as libjpeg-turbo does by default
// (islow IDCT, fancy upsampling, its integer YCbCr tables): byte-identical to Chromium's createImageBitmap with colorSpaceConversion
// 'none', which is how tools/anchor-measure.js reads the chart, so both see one chart mask
const ZZ = Int32Array.from([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63])
const RL = Uint8Array.from({length: 1024}, (_, i) => i < 128 ? i + 128 : i < 512 ? 255 : i < 896 ? 0 : i - 896)   // IDCT_range_limit & RANGE_MASK
const F = {a: 2446, b: 3196, c: 4433, d: 6270, e: 7373, f: 9633, g: 12299, h: 15137, i: 16069, j: 16819, k: 20995, l: 25172}   // FIX(x), CONST_BITS 13
function huffTable(counts, syms) {   // a 16-bit lookup: (code length << 8) | symbol; 0 = no such code
  const t = new Uint32Array(65536)
  let code = 0, k = 0
  for (let len = 1; len <= 16; len++, code <<= 1) for (let i = 0; i < counts[len - 1]; i++, code++, k++) t.fill(len << 8 | syms[k], code << 16 - len, code + 1 << 16 - len)
  return t
}
function idct(c, q, ws, out, o, stride) {   // jidctint.c jpeg_idct_islow; doubles hold every product exactly, floor = RIGHT_SHIFT
  const odd = (t0, t1, t2, t3) => {
    const z1 = t0 + t3, z2 = t1 + t2, z3 = t0 + t2, z4 = t1 + t3, z5 = (z3 + z4) * F.f
    const a = -z1 * F.e, b = -z2 * F.k, e = -z3 * F.i + z5, f = -z4 * F.b + z5
    return [t0 * F.a + a + e, t1 * F.j + b + f, t2 * F.l + b + e, t3 * F.g + a + f]
  }
  for (let x = 0; x < 8; x++) {
    const d = i => c[i * 8 + x] * q[i * 8 + x]
    const z1 = (d(2) + d(6)) * F.c, t2 = z1 - d(6) * F.h, t3 = z1 + d(2) * F.d, t0 = (d(0) + d(4)) * 8192, t1 = (d(0) - d(4)) * 8192
    const e = [t0 + t3, t1 + t2, t1 - t2, t0 - t3], [o0, o1, o2, o3] = odd(d(7), d(5), d(3), d(1)), s = v => Math.floor((v + 1024) / 2048)
    ws[x] = s(e[0] + o3); ws[56 + x] = s(e[0] - o3); ws[8 + x] = s(e[1] + o2); ws[48 + x] = s(e[1] - o2)
    ws[16 + x] = s(e[2] + o1); ws[40 + x] = s(e[2] - o1); ws[24 + x] = s(e[3] + o0); ws[32 + x] = s(e[3] - o0)
  }
  for (let y = 0; y < 8; y++) {
    const w = i => ws[y * 8 + i], p = o + y * stride
    const z1 = (w(2) + w(6)) * F.c, t2 = z1 - w(6) * F.h, t3 = z1 + w(2) * F.d, t0 = (w(0) + w(4)) * 8192, t1 = (w(0) - w(4)) * 8192
    const e = [t0 + t3, t1 + t2, t1 - t2, t0 - t3], [o0, o1, o2, o3] = odd(w(7), w(5), w(3), w(1)), s = v => RL[Math.floor((v + 131072) / 262144) & 1023]
    out[p] = s(e[0] + o3); out[p + 7] = s(e[0] - o3); out[p + 1] = s(e[1] + o2); out[p + 6] = s(e[1] - o2)
    out[p + 2] = s(e[2] + o1); out[p + 5] = s(e[2] - o1); out[p + 3] = s(e[3] + o0); out[p + 4] = s(e[3] - o0)
  }
}
function decodeJpeg(buf) {
  if (buf[0] !== 0xFF || buf[1] !== 0xD8) fail('not a JPEG')
  const qt = [], dc = [], ac = []
  let pos = 2, fr = null, ri = 0
  for (;;) {
    while (buf[pos] === 0xFF && buf[pos + 1] === 0xFF) pos++
    if (pos + 1 >= buf.length || buf[pos] !== 0xFF) fail('JPEG: no marker at byte ' + pos)
    const m = buf[pos + 1]
    pos += 2
    if (m === 0xD9) break
    if (m >= 0xD0 && m <= 0xD7) continue
    const end = pos + buf.readUInt16BE(pos)
    if (m === 0xDB) for (let p = pos + 2; p < end;) {
      const wide = buf[p] >> 4, t = new Int32Array(64)
      qt[buf[p++] & 15] = t
      for (let i = 0; i < 64; i++, p += wide ? 2 : 1) t[ZZ[i]] = wide ? buf.readUInt16BE(p) : buf[p]
    } else if (m === 0xC4) for (let p = pos + 2; p < end;) {
      const counts = buf.subarray(p + 1, p + 17), n = counts.reduce((s, v) => s + v, 0)
      ;(buf[p] >> 4 ? ac : dc)[buf[p] & 15] = huffTable(counts, buf.subarray(p + 17, p + 17 + n))
      p += 17 + n
    } else if (m === 0xC0 || m === 0xC1) {
      if (buf[pos + 2] !== 8) fail('JPEG: only 8-bit samples are read')
      const comps = []
      for (let i = 0, p = pos + 8; i < buf[pos + 7]; i++, p += 3) comps.push({id: buf[p], h: buf[p + 1] >> 4, v: buf[p + 1] & 15, tq: buf[p + 2]})
      fr = {h: buf.readUInt16BE(pos + 3), w: buf.readUInt16BE(pos + 5), comps}
      fr.hmax = Math.max(...comps.map(c => c.h)); fr.vmax = Math.max(...comps.map(c => c.v))
      fr.mx = Math.ceil(fr.w / (8 * fr.hmax)); fr.my = Math.ceil(fr.h / (8 * fr.vmax))
      for (const c of comps) { c.bw = fr.mx * c.h; c.bh = fr.my * c.v; c.stride = c.bw * 8; c.plane = new Uint8Array(c.stride * c.bh * 8); c.dw = Math.ceil(fr.w * c.h / fr.hmax); c.dh = Math.ceil(fr.h * c.v / fr.vmax) }
    } else if (m >= 0xC2 && m <= 0xCF && m !== 0xC8 && m !== 0xCC) fail('JPEG: only baseline sequential Huffman files are read (SOF ' + m.toString(16) + ')')
    else if (m === 0xDD) ri = buf.readUInt16BE(pos + 2)
    else if (m === 0xDA) {
      if (!fr) fail('JPEG: scan before frame')
      const n = buf[pos + 2], sc = []
      for (let i = 0, p = pos + 3; i < n; i++, p += 2) { const c = fr.comps.find(c => c.id === buf[p]); if (!c) fail('JPEG: unknown scan component'); sc.push({c, dc: dc[buf[p + 1] >> 4], ac: ac[buf[p + 1] & 15], q: qt[c.tq], pred: 0}) }
      if (buf[end - 3] !== 0 || buf[end - 2] !== 63 || buf[end - 1] !== 0) fail('JPEG: not a baseline scan')
      pos = scan(buf, end, fr, sc, ri)
      continue
    }
    pos = end
  }
  if (!fr) fail('JPEG: no frame')
  return toRgb(fr)
}
function scan(buf, start, fr, sc, ri) {
  let p = start, acc = 0, nb = 0, marker = false
  const fill = () => {
    while (nb <= 24) {
      let b = 0
      if (!marker) { b = buf[p]; if (b === 0xFF) { if (buf[p + 1] === 0) p += 2; else { marker = true; b = 0 } } else p++ }
      acc = (acc << 8 | b) >>> 0; nb += 8
    }
  }
  const sym = t => { fill(); const e = t[acc >>> nb - 16 & 0xFFFF]; if (!e) fail('JPEG: bad Huffman code'); nb -= e >> 8; return e & 255 }
  const recv = s => { if (!s) return 0; fill(); const v = acc >>> nb - s & (1 << s) - 1; nb -= s; return v < 1 << s - 1 ? v - (1 << s) + 1 : v }
  const coef = new Int32Array(64), ws = new Int32Array(64)
  const block = (s, bx, by) => {
    coef.fill(0)
    s.pred += recv(sym(s.dc)); coef[0] = s.pred
    for (let k = 1; k < 64;) {
      const rs = sym(s.ac), r = rs >> 4, z = rs & 15
      if (z) { k += r; coef[ZZ[k++]] = recv(z) } else if (r === 15) k += 16; else break
    }
    idct(coef, s.q, ws, s.c.plane, by * 8 * s.c.stride + bx * 8, s.c.stride)
  }
  const one = sc.length === 1, c0 = sc[0].c
  const cols = one ? Math.ceil(c0.dw / 8) : fr.mx, rows = one ? Math.ceil(c0.dh / 8) : fr.my, total = cols * rows
  for (let n = 0; n < total; n++) {
    if (ri && n && n % ri === 0) {   // restart: realign on the marker, predictions back to 0
      while (p < buf.length && !(buf[p] === 0xFF && buf[p + 1] >= 0xD0 && buf[p + 1] <= 0xD7)) p++
      p += 2; acc = 0; nb = 0; marker = false
      for (const s of sc) s.pred = 0
    }
    const mx = n % cols, my = (n - mx) / cols
    if (one) block(sc[0], mx, my)
    else for (const s of sc) for (let v = 0; v < s.c.v; v++) for (let h = 0; h < s.c.h; h++) block(s, mx * s.c.h + h, my * s.c.v + v)
  }
  while (p < buf.length && !(buf[p] === 0xFF && buf[p + 1] !== 0 && !(buf[p + 1] >= 0xD0 && buf[p + 1] <= 0xD7))) p++
  return p
}
function upRow(c, i, v, fr, out) {   // one output row of a component at full width (jdsample.c: fancy h2v2 / h2v1, or plain replication)
  const a = c.plane, s = c.stride, row = Math.min(i, c.dh - 1) * s, n = c.dw, hf = fr.hmax / c.h, vf = fr.vmax / c.v
  if (hf === 1 && vf === 1) { for (let x = 0; x < n; x++) out[x] = a[row + x]; return }
  if (hf === 2 && vf === 2 && n > 2) {
    const nb = (v ? Math.min(i + 1, c.dh - 1) : Math.max(i - 1, 0)) * s, col = x => a[row + x] * 3 + a[nb + x]
    let last, cur = col(0), next = col(1)
    out[0] = cur * 4 + 8 >> 4; out[1] = cur * 3 + next + 7 >> 4
    for (let x = 1; x < n - 1; x++) { last = cur; cur = next; next = col(x + 1); out[2 * x] = cur * 3 + last + 8 >> 4; out[2 * x + 1] = cur * 3 + next + 7 >> 4 }
    out[2 * n - 2] = next * 3 + cur + 8 >> 4; out[2 * n - 1] = next * 4 + 7 >> 4
    return
  }
  if (hf === 2 && vf === 1 && n > 2) {
    out[0] = a[row]; out[1] = a[row] * 3 + a[row + 1] + 2 >> 2
    for (let x = 1; x < n - 1; x++) { const t = a[row + x] * 3; out[2 * x] = t + a[row + x - 1] + 1 >> 2; out[2 * x + 1] = t + a[row + x + 1] + 2 >> 2 }
    out[2 * n - 2] = a[row + n - 1] * 3 + a[row + n - 2] + 1 >> 2; out[2 * n - 1] = a[row + n - 1]
    return
  }
  if ((hf === 2 || hf === 1) && (vf === 2 || vf === 1)) { for (let x = 0; x < n * hf; x++) out[x] = a[row + Math.floor(x / hf)]; return }
  fail('JPEG: unsupported sampling ' + c.h + 'x' + c.v)
}
function toRgb(fr) {
  const {w, h, comps} = fr, d = new Uint8Array(w * h * 3), rows = comps.map(c => new Int32Array(c.dw * fr.hmax / c.h + 2))
  const tab = (f, half) => Int32Array.from({length: 256}, (_, i) => half === null ? (f * (i - 128) + 32768) >> 16 : f * (i - 128) + half)
  const crR = tab(91881, null), cbB = tab(116130, null), crG = tab(-46802, 0), cbG = tab(-22554, 32768), clamp = v => v < 0 ? 0 : v > 255 ? 255 : v
  for (let y = 0; y < h; y++) {
    comps.forEach((c, k) => { const vf = fr.vmax / c.v; upRow(c, Math.floor(y / vf), y % vf, fr, rows[k]) })
    for (let x = 0, o = y * w * 3; x < w; x++, o += 3) {
      const Y = rows[0][x]
      if (comps.length === 1) { d[o] = d[o + 1] = d[o + 2] = Y; continue }
      const cb = rows[1][x], cr = rows[2][x]
      d[o] = clamp(Y + crR[cr]); d[o + 1] = clamp(Y + (cbG[cb] + crG[cr] >> 16)); d[o + 2] = clamp(Y + cbB[cb])
    }
  }
  return {w, h, d}
}

// ---------------------------------------------------------------- masks (ports of tools/anchor-measure.js, same numbers)
function unrle(s, len) {
  const m = new Uint8Array(len)
  let i = 0, v = 0
  for (const t of s.split(',')) { const n = parseInt(t, 36); if (v) m.fill(1, i, i + n); i += n; v ^= 1 }
  if (i !== len) fail('a run-length mask of ' + i + ' pixels, not ' + len)
  return m
}
const l1 = (d, i, c) => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2])
function neighbours(p, w, h) {
  const x = p % w, y = (p - x) / w
  return [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]
}
function fromFrame(open, w, h) {   // the open pixels 4-connected to the frame
  const out = new Uint8Array(w * h), st = []
  const push = i => { if (i >= 0 && open[i] && !out[i]) { out[i] = 1; st.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  while (st.length) neighbours(st.pop(), w, h).forEach(push)
  return out
}
function label(m, w, h) {   // 8-connected components of the set pixels
  const lab = new Int32Array(m.length), comps = [], st = new Int32Array(m.length)
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || lab[i]) continue
    const c = {id: comps.length + 1, n: 0}
    let top = 0
    st[top++] = i; lab[i] = c.id
    while (top) {
      const p = st[--top], x = p % w, y = (p - x) / w
      c.n++
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, q = ny * w + nx
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[q] && !lab[q]) { lab[q] = c.id; st[top++] = q }
      }
    }
    comps.push(c)
  }
  return {lab, comps}
}
// docs/anchor/three-coasts-epeshu.json art rule: the flat sea fill, opened twice, the large components, holes filled (1 = chart water)
function artWater(img, keepShare) {
  const {w, h, d} = img, N = w * h
  let m = new Uint8Array(N)
  for (let i = 0; i < N; i++) { const a = l1(d, 3 * i, [119, 153, 136]); m[i] = a < 36 && a < l1(d, 3 * i, [102, 119, 85]) ? 1 : 0 }
  for (const want of [0, 0, 1, 1]) {
    const t = Uint8Array.from(m)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i] !== want && ((x > 0 && m[i - 1] === want) || (x < w - 1 && m[i + 1] === want) || (y > 0 && m[i - w] === want) || (y < h - 1 && m[i + w] === want))) t[i] = want }
    m = t
  }
  const {lab, comps} = label(m, w, h), big = comps.reduce((n, c) => Math.max(n, c.n), 0), keep = new Set(comps.filter(c => c.n >= big * keepShare).map(c => c.id))
  const out = fromFrame(Uint8Array.from(lab, v => keep.has(v) ? 0 : 1), w, h)
  return {w, h, mask: Uint8Array.from(out, v => v ? 0 : 1)}
}
const winAt = (W, x, y) => { const i = Math.floor(x * 2) - W.x0, j = Math.floor(y * 2) - W.y0; return i >= 0 && j >= 0 && i < W.w && j < W.h ? W.waterMask[j * W.w + i] : 0 }
const artAt = (art, u, v) => art.mask[Math.min(art.h - 1, Math.floor(v * art.h)) * art.w + Math.min(art.w - 1, Math.floor(u * art.w))]
const boxAt = (x, y, r, w, h) => { const hw = r * w / Math.max(w, h), hh = r * h / Math.max(w, h); return [x - hw, y - hh, x + hw, y + hh] }   // cityBox's aspect fit
const placeUV = (uv, b) => uv.map(([u, v]) => [b[0] + u * (b[2] - b[0]), b[1] + v * (b[3] - b[1])])
const ringNear = (rings, x, y, r) => {   // anchor-measure ringNear: the nearest double ring inside r, else the nearest ring
  const near = rings.filter(q => Math.hypot(q[0] - x, q[1] - y) <= r).sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))
  return near.find(q => q[2] === 'double') || near[0] || null
}

// ---------------------------------------------------------------- polylines
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
// Douglas-Peucker, both ends kept. With side (+1 land on the right, -1 left) a dropped point may lie on that side of its chord by at
// most IN_TOL: the chord never moves the line off the guarded side by more than that
function dpOpen(line, tol, side) {
  const keep = new Uint8Array(line.length), st = [[0, line.length - 1]]
  keep[0] = keep[line.length - 1] = 1
  while (st.length) {
    const [a, b] = st.pop(), A = line[a], B = line[b]
    let worst = 0, at = -1
    for (let i = a + 1; i < b; i++) {
      const P = line[i], d = segDist(P, A, B), x = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0])
      const over = d - (side && side * x > 0 ? IN_TOL : tol)
      if (over > worst) { worst = over; at = i }
    }
    if (at >= 0) { keep[at] = 1; st.push([a, at], [at, b]) }
  }
  return line.filter((_, i) => keep[i])
}
function simplifyRing(pts, tol, side) {   // Douglas-Peucker on a closed ring, split at the point farthest from the first (anchor-measure)
  const far = pts.reduce((b, p, i) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > Math.hypot(pts[b][0] - pts[0][0], pts[b][1] - pts[0][1]) ? i : b, 0)
  return dpOpen(pts.slice(0, far + 1), tol, side).slice(0, -1).concat(dpOpen(pts.slice(far).concat([pts[0]]), tol, side).slice(0, -1))
}
const cut = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
function chaikinOpen(line, n) {   // corner cutting with both ends kept
  for (let k = 0; k < n && line.length > 2; k++) {
    const out = [line[0]]
    for (let i = 0; i < line.length - 1; i++) out.push(cut(line[i], line[i + 1], 0.25), cut(line[i], line[i + 1], 0.75))
    out.push(line[line.length - 1])
    line = out
  }
  return line
}
function chaikinClosed(ring, n) {
  for (let k = 0; k < n; k++) ring = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return [cut(p, q, 0.25), cut(p, q, 0.75)] })
  return ring
}
const canonStart = ring => { const k = ring.reduce((b, p, i) => p[1] < ring[b][1] || (p[1] === ring[b][1] && p[0] < ring[b][0]) ? i : b, 0); return ring.slice(k).concat(ring.slice(0, k)) }
const area = ring => ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2
function densify(pts, step) {
  const out = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
  }
  return out
}
function hausdorff(a, b) {   // exact nearest point, a bucket grid of 1 atlas px
  const grid = pts => {
    const g = new Map(), key = (x, y) => x * 100003 + y
    for (const p of pts) { const k = key(Math.floor(p[0]), Math.floor(p[1])); if (!g.has(k)) g.set(k, []); g.get(k).push(p) }
    return p => {
      const cx = Math.floor(p[0]), cy = Math.floor(p[1])
      let best = Infinity
      for (let r = 0; r < 64; r++) {
        for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) {
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== r) continue
          for (const q of g.get(key(x, y)) || []) best = Math.min(best, Math.hypot(q[0] - p[0], q[1] - p[1]))
        }
        if (best <= r) break
      }
      return best
    }
  }
  const A = grid(a), B = grid(b)
  return r4(Math.max(a.reduce((n, p) => Math.max(n, B(p)), 0), b.reduce((n, p) => Math.max(n, A(p)), 0)))
}
function inPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside
  }
  return inside
}

// ---------------------------------------------------------------- the staircase clip anchor-measure measures against
// (its clipRing: 8 cells per atlas px, nearest chart pixel, the cell-edge outer ring of the largest 4-connected land part)
function outerRing(m, w, h) {
  const seen = new Uint8Array(w * h)
  let best = []
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || seen[i]) continue
    const part = [i]
    seen[i] = 1
    for (let k = 0; k < part.length; k++) for (const q of neighbours(part[k], w, h)) if (q >= 0 && m[q] && !seen[q]) { seen[q] = 1; part.push(q) }
    if (part.length > best.length) best = part
  }
  if (!best.length) return []
  const on = new Uint8Array(w * h)
  for (const p of best) on[p] = 1
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x]
  const sx = best[0] % w, sy = (best[0] - sx) / w, DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], AHEAD = [[[0, -1], [0, 0]], [[0, 0], [-1, 0]], [[-1, 0], [-1, -1]], [[-1, -1], [0, -1]]]
  const ring = []
  let x = sx, y = sy, d = 0
  do {
    ring.push([x, y])
    x += DIR[d][0]; y += DIR[d][1]
    const [[lx, ly], [rx, ry]] = AHEAD[d]
    if (!at(x + rx, y + ry)) d = (d + 1) % 4; else if (at(x + lx, y + ly)) d = (d + 3) % 4
  } while (x !== sx || y !== sy || d !== 0)
  return ring
}
function stairClip(W, art, box, dp) {
  const [x0, y0, x1, y1] = box, nx = Math.round((x1 - x0) * 8), ny = Math.round((y1 - y0) * 8), m = new Uint8Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) m[j * nx + i] = !artAt(art, (i + 0.5) / nx, (j + 0.5) / ny) && !winAt(W, x0 + (i + 0.5) / nx * (x1 - x0), y0 + (j + 0.5) / ny * (y1 - y0)) ? 1 : 0
  const raw = outerRing(m, nx, ny).map(([i, j]) => [x0 + i / nx * (x1 - x0), y0 + j / ny * (y1 - y0)])
  if (raw.length < 3) fail('no land ring for the clip')
  return {raw, ring: simplifyRing(raw, dp)}
}
// the seam bands left visible through a clip: band 1 chart land over print sea, band 2 chart sea over print land (atlas px², 1/8 cells)
function seamAreas(W, art, box, ring) {
  const [x0, y0, x1, y1] = box, nx = Math.round((x1 - x0) * 8), ny = Math.round((y1 - y0) * 8)
  let n = 0, band1 = 0, band2 = 0
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx, v = (j + 0.5) / ny, x = x0 + u * (x1 - x0), y = y0 + v * (y1 - y0), a = artAt(art, u, v), p = winAt(W, x, y)
    n++
    if (ring && !inPoly(x, y, ring)) continue
    if (!a && p) band1++
    if (a && !p) band2++
  }
  const cell = (x1 - x0) * (y1 - y0) / n
  return {band1: r4(band1 * cell), band2: r4(band2 * cell)}
}

// ---------------------------------------------------------------- the smooth clip and sea: one global lattice, two fields
// Print land is bilinear between print pixel centres (so its contour cuts each z5 step on the diagonal, through the midpoints),
// chart land is the chart's land share over each lattice step, a box is a linear ramp. The clip field is min(print, chart, box);
// the sea field is print land alone (land outside the sea box). Where the two fields agree on a whole lattice cell their contours
// are the same segment, and such stretches are smoothed and simplified once for both, so the clip and the fill meet exactly.
function satOf(mask, w, h) {   // summed-area table of a 0/1 mask
  const S = new Int32Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += mask[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row } }
  return S
}
function fieldsFor(W, art, box, seaBox) {
  const S = satOf(art.mask, art.w, art.h), fw = box[2] - box[0], fh = box[3] - box[1], half = 1 / (2 * LAT) / fw * art.w
  const land = (c, r) => { const i = c - W.x0, j = r - W.y0; return i >= 0 && j >= 0 && i < W.w && j < W.h ? 1 - W.waterMask[j * W.w + i] : 1 }
  const print = (i, j) => {
    const gx = i * 2 / LAT - 0.5, gy = j * 2 / LAT - 0.5, c = Math.floor(gx), r = Math.floor(gy), tx = gx - c, ty = gy - r
    return (land(c, r) * (1 - tx) + land(c + 1, r) * tx) * (1 - ty) + (land(c, r + 1) * (1 - tx) + land(c + 1, r + 1) * tx) * ty
  }
  const chart = (i, j) => {
    const u = (i / LAT - box[0]) / fw * art.w, v = (j / LAT - box[1]) / fh * art.h, cl = (a, n) => Math.max(0, Math.min(n, a))
    const span = (c, n) => { let a = Math.round(c - half), b = Math.round(c + half); if (b === a) { a = Math.floor(c); b = a + 1 } a = cl(a, n - 1); return [a, Math.max(a + 1, cl(b, n))] }   // ≥ 1 pixel; the edge row repeats outside
    const [k0, k1] = span(u, art.w), [l0, l1] = span(v, art.h)
    const W1 = art.w + 1, wet = S[l1 * W1 + k1] - S[l0 * W1 + k1] - S[l1 * W1 + k0] + S[l0 * W1 + k0]
    return 1 - wet / ((k1 - k0) * (l1 - l0))
  }
  const inside = (i, j, b) => Math.min(i / LAT - b[0], b[2] - i / LAT, j / LAT - b[1], b[3] - j / LAT)
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v
  const lifted = (i, j) => print(i, j) - LIFT * clamp(1 + inside(i, j, box))   // full lift in the box, none 1 px beyond: the fill's own coast keeps the print's
  return {
    clip: (i, j) => Math.min(lifted(i, j), chart(i, j), clamp(ISO + RAMP * inside(i, j, box))),
    sea: (i, j) => Math.max(lifted(i, j), clamp(ISO - RAMP * inside(i, j, seaBox)))
  }
}
// marching squares over nodes i0..i1 × j0..j1; contours with land (f >= ISO) on the right in y-down coordinates, saddles by the
// cell mean. Each contour: pts[k] lies on a lattice edge, segment k (pts[k] -> pts[k+1]) crosses cell cells[k] (global key)
const cellKey = (i, j) => j * 65536 + i
function contours(f, i0, j0, i1, j1) {
  const NX = i1 - i0 + 1, NY = j1 - j0 + 1, V = new Float64Array(NX * NY)
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) V[j * NX + i] = f(i0 + i, j0 + j)
  const at = (i, j) => V[(j - j0) * NX + i - i0], wet = v => v < ISO
  const point = (ia, ja, ib, jb) => { const va = at(ia, ja), t = (ISO - va) / (at(ib, jb) - va); return [(ia + t * (ib - ia)) / LAT, (ja + t * (jb - ja)) / LAT] }
  const edge = new Map(), seg = new Map()   // edge id -> point; start edge id -> {end, cell}
  const eid = (i, j, vert) => ((j - j0) * NX + i - i0) * 2 + (vert ? 1 : 0)
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([x, y]) => at(x, y))
    const sides = [[0, 1, eid(i, j, 0)], [1, 2, eid(i + 1, j, 1)], [2, 3, eid(i, j + 1, 0)], [3, 0, eid(i, j, 1)]], cross = []
    for (const [a, b, id] of sides) if (wet(v[a]) !== wet(v[b])) {
      if (!edge.has(id)) { const [p, q] = c[a][0] + c[a][1] * 1e6 < c[b][0] + c[b][1] * 1e6 ? [c[a], c[b]] : [c[b], c[a]]; edge.set(id, point(p[0], p[1], q[0], q[1])) }
      cross.push({id, start: !wet(v[a])})
    }
    if (!cross.length) continue
    const mid = !wet((v[0] + v[1] + v[2] + v[3]) / 4), n = cross.length
    cross.forEach((x, k) => {
      if (!x.start) return
      let m = k
      do m = (m + (mid || n === 2 ? 1 : n - 1)) % n; while (cross[m].start)
      seg.set(x.id, {end: cross[m].id, cell: cellKey(i, j)})
    })
  }
  const out = [], used = new Set()
  for (const [start] of seg) {
    if (used.has(start)) continue
    const pts = [], cells = []
    let id = start
    while (!used.has(id)) { used.add(id); const s = seg.get(id); pts.push(edge.get(id)); cells.push(s.cell); id = s.end }
    out.push({pts, cells})
  }
  return out
}
// one contour -> its final ring: fixed vertices where it passes between shared and own cells, onto or off the box edge, and at box
// corners (inserted where the contour chamfers one); each stretch between fixed vertices is Chaikin-cut and DP-simplified on its own
function finish(c, box, isShared, own) {   // own: the side its own stretches guard (clip +1: keep out of water; fill -1: keep off land)
  const n0 = c.pts.length, sh = c.cells.map(isShared)
  let P = c.pts.map((p, k) => ({p: p.slice(), s: sh[k], fixed: sh[(k + n0 - 1) % n0] !== sh[k]}))
  const near = (a, b) => Math.abs(a - b) < 1e-7, edges = p => [near(p[0], box[0]), near(p[1], box[1]), near(p[0], box[2]), near(p[1], box[3])]
  for (let k = 0; k < P.length; k++) {
    const q = P[k], prev = P[(k + P.length - 1) % P.length]
    if (q.s && prev.s) continue
    q.p = [Math.min(box[2], Math.max(box[0], q.p[0])), Math.min(box[3], Math.max(box[1], q.p[1]))]
    const e = edges(q.p)
    if (e[0]) q.p[0] = box[0]; if (e[2]) q.p[0] = box[2]; if (e[1]) q.p[1] = box[1]; if (e[3]) q.p[1] = box[3]
    q.edge = e
  }
  P = P.filter((q, k) => { const r = P[(k + 1) % P.length]; if (P.length > 1 && q.p[0] === r.p[0] && q.p[1] === r.p[1]) { r.fixed = r.fixed || q.fixed; return false } return true })
  // a box corner the contour chamfers (linear interpolation of a min of two ramps cuts it within a lattice step) gets its corner back
  const onBox = q => q.edge && q.edge.some(Boolean), side = q => q.edge && q.edge.filter(Boolean).length === 1 ? q.edge.indexOf(true) : -1
  const corners = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], nearCorner = q => corners.some(c => Math.hypot(q.p[0] - c[0], q.p[1] - c[1]) <= 2 / LAT)
  const z = P.findIndex(q => !onBox(q) && !nearCorner(q))
  if (z > 0) P = P.slice(z).concat(P.slice(0, z))
  for (let k = 0; k < P.length; k++) {
    const ea = side(P[k])
    if (ea < 0) continue
    for (let m = 1; m <= 4 && k + m < P.length; m++) {
      const b = P[k + m], eb = side(b)
      if (eb < 0 && !onBox(b)) continue
      if (eb < 0 || eb === ea || (ea + 2) % 4 === eb) break
      const x = ea % 2 === 0 ? P[k].p[0] : b.p[0], y = ea % 2 === 1 ? P[k].p[1] : b.p[1]
      if (P.slice(k + 1, k + m).some(q => Math.hypot(q.p[0] - x, q.p[1] - y) > 2 / LAT)) break
      P.splice(k + 1, m - 1, {p: [x, y], s: false, fixed: true, edge: edges([x, y])})
      break
    }
  }
  P.forEach((q, k) => {
    const a = P[(k + P.length - 1) % P.length], b = P[(k + 1) % P.length]
    if (onBox(q) && (q.edge.filter(Boolean).length > 1 || !onBox(a) || !onBox(b))) q.fixed = true
  })
  const first = P.findIndex(q => q.fixed), shared = []
  if (first < 0) { const all = P.every(q => q.s), ring = simplifyRing(canonStart(chaikinClosed(P.map(q => q.p), CHAIKIN)), DP, all ? 1 : own); if (all) shared.push(ring.concat([ring[0]])); return {ring, shared} }
  const R = P.slice(first).concat(P.slice(0, first)), out = []
  for (let a = 0; a < R.length;) {
    let b = a + 1
    while (b < R.length && !R[b].fixed) b++
    const run = R.slice(a, b + 1 > R.length ? R.length : b + 1).map(q => q.p)
    if (b >= R.length) run.push(R[0].p)
    const sh = R.slice(a, b).every(q => q.s), line = dpOpen(chaikinOpen(run, CHAIKIN), DP, sh ? 1 : own)
    if (sh) shared.push(line)
    out.push(...line.slice(0, -1))
    a = b
  }
  return {ring: out, shared}
}
function smoothGeometry(W, art, box, seaBox) {
  const f = fieldsFor(W, art, box, seaBox), L = v => Math.floor(v * LAT), U = v => Math.ceil(v * LAT)
  const ci = [L(box[0]) - 2, L(box[1]) - 2, U(box[2]) + 2, U(box[3]) + 2], si = [L(seaBox[0]) - 2, L(seaBox[1]) - 2, U(seaBox[2]) + 2, U(seaBox[3]) + 2]
  const same = new Set()
  for (let j = ci[1]; j < ci[3]; j++) for (let i = ci[0]; i < ci[2]; i++) if ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].every(([x, y]) => f.clip(x, y) === f.sea(x, y))) same.add(cellKey(i, j))
  const shared = k => same.has(k)
  const land = contours(f.clip, ...ci).map(c => ({c, a: area(c.pts)})).filter(x => x.a > 0).sort((x, y) => y.a - x.a)
  if (!land.length) fail('no land ring for the clip')
  const clip = finish(land[0].c, box, shared, 1)
  const sea = contours(f.sea, ...si).map(c => finish(c, seaBox, shared, -1).ring).filter(r => r.length >= 3 && Math.abs(area(r)) > 1e-6)
  return {ring: clip.ring, shared: clip.shared, sea, raw: land[0].c.pts}
}
// the clip's stretches computed with the fill (where the print limits the chart): their worst distance to the fill's outline, and length
function clipSeaGap(shared, sea) {
  const segs = sea.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]))
  let worst = 0, len = 0
  for (const line of shared) for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05))
    len += Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let k = 0; k <= n; k++) { const p = cut(a, b, k / n); worst = Math.max(worst, segs.reduce((m, [c, d]) => Math.min(m, segDist(p, c, d)), Infinity)) }
  }
  return {max: worst, length: r4(len)}
}
const pct = (v, a, b) => r4((v - a) / (b - a) * 100)
const polygonCss = (ring, box) => 'polygon(' + ring.map(([x, y]) => pct(x, box[0], box[2]) + '% ' + pct(y, box[1], box[3]) + '%').join(', ') + ')'
const clipRingOf = (css, box) => /^polygon\((.*)\)$/.exec(css)[1].split(',').map(p => p.trim().split(/\s+/).map(v => parseFloat(v) / 100)).map(([u, v]) => [box[0] + u * (box[2] - box[0]), box[1] + v * (box[3] - box[1])])
const seaPath = (rings, b) => rings.map(r => 'M' + r.map(([x, y]) => r4(x - b[0]) + ' ' + r4(y - b[1])).join('L') + 'Z').join('')

// ---------------------------------------------------------------- inputs
function sites(root) {   // the anchors (data rows and index.html literals), FOOT_R and each canon chart's file and size
  const html = read(path.join(root, ATLAS)), anchors = {}
  for (const [k, a] of Object.entries(readJson(path.join(root, ANCHORS)))) if (k[0] !== '_') anchors[k] = a
  for (const m of html.matchAll(/CITY_ANCHORS\['([^']+)'\]\s*=\s*\{([^}]*)\}/g)) {
    const f = re => { const x = re.exec(m[2]); return x && x[1] }
    anchors[m[1]] = {atlasX: +f(/atlasX:\s*(-?[\d.]+)/), atlasY: +f(/atlasY:\s*(-?[\d.]+)/), kind: f(/kind:\s*'([^']+)'/)}
  }
  const fr = /var FOOT_R=\{([^}]*)\}/.exec(html)
  if (!fr) fail(ATLAS + ' lost the literal var FOOT_R')
  const footR = Object.fromEntries(fr[1].split(',').map(s => s.split(':').map(t => t.trim())).map(([k, v]) => [k, +v]))
  const charts = {}
  for (const m of html.matchAll(/registerCityOverlay\('([^']+)','(art\/[^']+)',\{prov:'canon',w:(\d+),h:(\d+)/g)) charts[m[1]] = {file: 'maps-site/' + m[2], w: +m[3], h: +m[4]}
  return {anchors, footR, charts}
}
function summarchTie(root) {   // findings ties:Summarch, the ring tie: atlas ring centre <-> art building-mass centroid
  const all = readJson(path.join(root, FINDINGS)), list = Array.isArray(all) ? all : Object.values(all).find(Array.isArray) || []
  const t = list.find(r => r && r.id === 'ties:Summarch'), pr = t && t.prior_record, tie = pr && (pr.ties || []).find(x => /ring/i.test(x.feature) && /centroid/i.test(x.feature))
  if (!tie || !Array.isArray(tie.image_px) || !Array.isArray(pr.image_size)) fail(FINDINGS + ' has no ties:Summarch ring tie')
  return {image_px: tie.image_px, image_size: pr.image_size, atlas_px: tie.atlas_px, feature: tie.feature}
}

// ---------------------------------------------------------------- the rows
function build(root) {
  const S = sites(root), Mj = readJson(path.join(root, MODEL)), fit = readJson(path.join(root, FIT)), answers = readJson(path.join(root, ANSWERS)), pick = (answers.epeshu_scale_pick || {}).s
  const W0 = Mj.windows && Mj.windows['Epēshu']
  if (!W0 || !Array.isArray(Mj.rings)) fail(MODEL + ' has no Epēshu window or no rings')
  const W = {...W0, waterMask: unrle(W0.water, W0.w * W0.h)}
  const E = S.anchors['Epēshu'], C = S.charts['Epēshu'], Sm = S.anchors.Summarch, Cs = S.charts.Summarch
  if (!E || !C || !Sm || !Cs) fail('the tree has no Epēshu or Summarch anchor or canon chart')
  if (pick !== fit.s) fail('the owner pick s ' + pick + ' is not the fit s ' + fit.s)
  if (fit.edge_hit !== false || !Array.isArray(fit.centre) || !fit.centre.every(Number.isInteger)) fail(FIT + ' is not a held fit (whole-pixel centre, no edge hit)')
  const s = fit.s, [dx, dy] = fit.centre, fr = S.footR[E.kind], at = [E.atlasX + dx, E.atlasY + dy]
  const ring = ringNear(Mj.rings, E.atlasX, E.atlasY, 3 * fr)
  if (!ring || !fit.ring_hold || fit.ring_hold.ring[0] !== ring[0] || fit.ring_hold.ring[1] !== ring[1]) fail('the fit\'s ring is not the print model\'s ring near the Epēshu anchor')
  const hold = Math.hypot(at[0] - ring[0], at[1] - ring[1])
  if (hold > RING_HOLD_R) fail('the fit centre leaves the printed ring')
  const jpg = fs.readFileSync(path.join(root, C.file)), img = decodeJpeg(jpg)
  if (img.w !== C.w || img.h !== C.h) fail(C.file + ' is ' + img.w + 'x' + img.h + ', registered as ' + C.w + 'x' + C.h)
  const art = artWater(img, 1), box = boxAt(at[0], at[1], s * fr, C.w, C.h)
  const c = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], hw = (box[2] - box[0]) / 2 * WASH_F, hh = (box[3] - box[1]) / 2 * WASH_F
  const seaBox = [Math.floor((c[0] - hw) * LAT) / LAT, Math.floor((c[1] - hh) * LAT) / LAT, Math.ceil((c[0] + hw) * LAT) / LAT, Math.ceil((c[1] + hh) * LAT) / LAT]
  const g = smoothGeometry(W, art, box, seaBox), css = polygonCss(g.ring, box), stored = clipRingOf(css, box), stair = stairClip(W, art, box, DP)
  const bands = seamAreas(W, art, box, stored), stairBands = seamAreas(W, art, box, stair.ring), bare = seamAreas(W, art, box, null)
  const haus = hausdorff(densify(stored, 0.1), stair.raw), stairHaus = hausdorff(densify(stair.ring, 0.1), stair.raw)
  const sea = {box: seaBox, rgb: W.sea_rgb.slice(), d: seaPath(g.sea, seaBox)}
  const gap = clipSeaGap(g.shared, g.sea)
  // Summarch: north-up at s 1 since Anchor 3; the record holds the owner's ring-held placement (owner answer summarch_placement,
  // rulings.json overrides.AN7: a whole-pixel move whose chart centre and ring tie point stay inside the printed double ring)
  const tie = summarchTie(root), sr = ringNear(Mj.rings, Sm.atlasX, Sm.atlasY, 3 * S.footR[Sm.kind]), sp = answers.summarch_placement
  if (!sr) fail('no printed ring near the Summarch anchor')
  if (tie.image_size[0] !== Cs.w || tie.image_size[1] !== Cs.h) fail('the Summarch tie is in a ' + tie.image_size.join('x') + ' frame, the chart is ' + Cs.w + 'x' + Cs.h)
  if (!sp || sp.s !== 1 || !Number.isInteger(sp.dx) || !Number.isInteger(sp.dy)) fail(ANSWERS + ' summarch_placement must hold s 1 and whole-pixel dx, dy')
  const sb = boxAt(Sm.atlasX, Sm.atlasY, S.footR[Sm.kind], Cs.w, Cs.h), tp = placeUV([[tie.image_px[0] / Cs.w, tie.image_px[1] / Cs.h]], sb)[0]
  const res = [r4(sr[0] - tp[0]), r4(sr[1] - tp[1])], centre = [Sm.atlasX + sp.dx, Sm.atlasY + sp.dy], tieAt = [tp[0] + sp.dx, tp[1] + sp.dy]
  const toDot = r4(Math.hypot(centre[0] - sr[0], centre[1] - sr[1])), tieToDot = r4(Math.hypot(tieAt[0] - sr[0], tieAt[1] - sr[1]))
  if (toDot > RING_HOLD_R || tieToDot > RING_HOLD_R) fail('the Summarch placement leaves its printed ring (chart centre ' + toDot + ', tie point ' + tieToDot + ' atlas px from it; hold radius ' + RING_HOLD_R + ')')
  const record = {_readme: README, charts: {'Epēshu': {dx, dy, s, clip: css, seaFill: sea}, Summarch: {dx: sp.dx + 0, dy: sp.dy + 0, s: 1}}}
  const inputs = Object.fromEntries([ANSWERS, FIT, MODEL, FINDINGS, ANCHORS, C.file].sort().map(f => [f, sha(fs.readFileSync(path.join(root, f)))]))
  const decisions = {
    'Epēshu.s': 'owner-answers.json epeshu_scale_pick.s = epeshu-fit-at-pick.json s = ' + s,
    'Epēshu.dx,dy': {how: 'epeshu-fit-at-pick.json centre, an offset from the raw anchor, not from the ring (anchor-measure heldFitAt and placedWant add it to the anchor)',
      anchor: [E.atlasX, E.atlasY], chart_centre: at.map(r4), printed_ring: ring.slice(0, 2), to_ring: r4(hold), hold_radius: RING_HOLD_R},
    'Epēshu.clip': {how: 'print land ∩ chart land ∩ registered box as fields on a global 1/' + LAT + ' atlas px lattice (print bilinear between z5 pixel centres, lowered by ' + LIFT + ' inside the box so its contour sits at ' + (0.5 + LIFT) + ' + 1/64 and never enters a print water pixel; chart = land share of each lattice step; box = linear ramp); marching squares at level ' + ISO + ' (saddles by cell mean); outer ring of the largest land part (holes filled); Chaikin ×' + CHAIKIN + ' then one-sided Douglas-Peucker ' + DP + ' (a chord may cut land off by up to ' + DP + ' but lay it on water by at most ' + IN_TOL + ') per stretch between fixed vertices (box corners and edges, and the ends of each stretch shared with the sea fill); percent of the box, 4 decimals; seams and Hausdorff measured as anchor-measure P13/P14 do, on the stored percent ring at this placement',
      box: box.map(r4), vertices: g.ring.length, ring_hausdorff_to_print_land: haus, seam_band1_after_clip: bands.band1, seam_band2_after_clip: bands.band2,
      seam_band1_box: bare.band1, seam_band2_box: bare.band2,
      staircase_for_comparison: {vertices: stair.ring.length, ring_hausdorff_to_print_land: stairHaus, seam_band1_after_clip: stairBands.band1, seam_band2_after_clip: stairBands.band2}},
    'Epēshu.seaFill': {how: 'print water as a field on the same lattice inside the wash box (' + WASH_F + ' × the registered box, widened to the lattice; the print lift fades to none 1 px outside the registered box, so the fill\'s own coast keeps the print\'s), the same contour and Chaikin; every stretch where the clip field equals the sea field on whole lattice cells is computed once with the clip\'s DP, so the clip and the fill share that coast vertex for vertex; the fill\'s own stretches take the one-sided DP the other way (a chord may leave print water off the fill, never lay the fill on land by more than ' + IN_TOL + '); d in atlas px from the box\'s top left, drawn even-odd; rgb = the print model window\'s sea_rgb',
      rings: g.sea.length, d_bytes: Buffer.byteLength(sea.d), shared_coast_length: gap.length, shared_coast_gap_max: gap.max < 1e-9 ? 0 : r4(gap.max)},
    Summarch: {how: 'owner-answers.json summarch_placement (' + JSON.stringify(sp.answer) + ', ' + sp.answered + '; rulings.json overrides.AN7): dx ' + sp.dx + ', dy ' + sp.dy + ', s 1, north-up, no clip or fill; held: the chart centre and the findings ties:Summarch ring tie point (' + tie.feature + ': art point ' + JSON.stringify(tie.image_px) + ' of ' + JSON.stringify(tie.image_size) + ', which the s 1 box on the anchor (box fraction, as placeUV) puts at ' + JSON.stringify(tp.map(r4)) + '), both moved by dx, dy, lie within ' + RING_HOLD_R + ' atlas px of print-model ring ' + JSON.stringify(sr.slice(0, 2)) + '; ring_tie_residual = that ring minus the unmoved tie point (the translation Anchor 4 held), kept as provenance',
      anchor: [Sm.atlasX, Sm.atlasY], plan_centre: centre.map(r4), plan_centre_to_ring_dot: toDot, tie_point: tieAt.map(r4), tie_point_to_ring_dot: tieToDot, hold_radius: RING_HOLD_R,
      ring_tie_residual: res, tie_atlas_px_in_finding: tie.atlas_px},
    serialization: 'maps-site/data/city-registration.json = JSON.stringify(record, null, 1) + "\\n"'
  }
  return {rows: {date: DATE, generator: GEN, inputs, decisions, record}, art, W, box}
}

// ---------------------------------------------------------------- commands
function args(argv) {
  const o = {cmd: null, root: REPO, out: null}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--write' || a === '--check' || a === '--self-test') { if (o.cmd) fail('one command at a time'); o.cmd = a.slice(2) }
    else if (a === '--root' || a === '--out') { if (!argv[i + 1]) fail(a + ' needs a directory'); o[a.slice(2)] = path.resolve(argv[++i]) }
    else fail('unknown argument ' + a)
  }
  if (!o.cmd) fail('usage: node ' + GEN + ' --write | --check | --self-test [--root DIR] [--out DIR]')
  return o
}
function write(root, outDir) {
  const f = path.join(outDir || root, ROWS)
  fs.mkdirSync(path.dirname(f), {recursive: true})
  fs.writeFileSync(f, text(build(root).rows))
  log('wrote ' + ROWS + (outDir ? ' under ' + outDir : ''))
  return 0
}
function check(root) {
  const file = path.join(root, ROWS), disk = fs.existsSync(file) ? read(file) : null, mine = text(build(root).rows)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'register-rows-'))
  let second = null
  try {
    const r = cp.spawnSync(process.execPath, [__filename, '--write', '--root', root, '--out', tmp], {encoding: 'utf8'})
    if (r.status === 0) second = read(path.join(tmp, ROWS))
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  const out = {rows: {stale: disk === mine ? 0 : 1, two_runs_differ: second === mine ? 0 : 1, sha256: sha(mine)}}
  out.rows.pass = out.rows.stale === 0 && out.rows.two_runs_differ === 0
  process.stdout.write(JSON.stringify(out, null, 1) + '\n')
  return out.rows.pass ? 0 : 1
}

// FIXTURE: a 37x29 baseline 4:2:0 JPEG (ImageMagick, quality 92) of a green-grey sea west of a diagonal coast on tan land; RST_FIXTURE: the
// same pixels with a restart marker every MCU. *_RGB: sha256 of Chromium's decode of each (createImageBitmap, colorSpaceConversion none)
const FIXTURE = '/9j/4AAQSkZJRgABAQAAAAAAAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAdACUDASIAAhEBAxEB/8QAGQABAQADAQAAAAAAAAAAAAAAAAYCBAcF/8QAKBAAAgECBgEDBQEAAAAAAAAAAQIDAAUEBhEUITETB6HREiJCUZHB/8QAFwEBAQEBAAAAAAAAAAAAAAAABgQAB//EACERAAEEAQMFAAAAAAAAAAAAAAIAAQMEMUFCcQUGIbHh/9oADAMBAAIRAxEAPwCjpStyz22S7XGHBJqA7auw/FB2f576VKZjGLmWGReMClJgHL+FY5FtO1wTXOZNJMTwmo5EY+T7AV5+VvV7LWbs73fIVtwNzjuFl3G4knijELeGZYm+ghyx1ZgRqo4/XVW0cccMawxIFRFCqo6AHQqcsnpvkvLmZbhm+zWbb3e6eXd4jcSv5PJIJH+1mKjV1B4A06HFBp7DWZDlky+F0ipXGpCMI6e9VS0pSpVQuNVe5FtO1wTXOZNJMTwmo5EY+T7AVE4DDri8fhsI7FVmmSMkdgFgP9rrkcccMawxIFRFCqo6AHQpR1yy4RtCO7PDIf29VaSV5y245f4sqUpRdMEpSlZZf//Z'
const RST_FIXTURE = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAdACUDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/90ABAAB/9oADAMBAAIRAxEAPwDo6KKuaPpsmrajDZJkB2y7D+FB1P5friuSc404uctkfMUoSqyUI7vQ/9D2DwLpP2WybU5kxJc8JkciMf4n9AKz/C3xe8NeLvG+r+AtNsdTj1DRftH2iSeKMQt5MyxNsIcscswIyo49OldtHHHDGsMSBURQqqOgA6Cuc0T4b+C/DniXUPF+jaN9n1fVPN+13H2iV/M8yQSP8rMVGXUHgDHQcV+eV8QsRUnUqbvY+gwmHjhaMaUen59T/9H6Iooor8yPqD//0ujrvfAuk/ZbJtTmTElzwmRyIx/if0AribC3W71C3s3YqssyxkjqAWA/rXrkcccMKxRIFRF2qo6AL0FfNZ5iXTpqlH7W/ojn4ewqqVXWl9nb1Z//0/oiiiivzI+oP//U+iKKKK/Mj6g//9k='
const FIXTURE_RGB = '9588d51ad38999365d9cdab185ec107a74c2ee971765112dd7b1c0f819c17e7f'
const RST_FIXTURE_RGB = '7f78fcce567dd3564614b2d7cc82e24460ac847c7b15823081d909aae6be53b2'
function selfTest() {
  const checks = [], ok = (name, pass, got) => { checks.push({name, pass: !!pass, ...(pass ? {} : {got})}); log((pass ? 'ok   ' : 'FAIL ') + name) }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'register-rows-test-'))
  try {
    const img = decodeJpeg(Buffer.from(FIXTURE, 'base64')), rst = decodeJpeg(Buffer.from(RST_FIXTURE, 'base64'))
    ok('decode: 37x29 4:2:0 baseline equals Chromium byte for byte', img.w === 37 && img.h === 29 && sha(img.d) === FIXTURE_RGB, sha(img.d))
    ok('decode: restart markers read', sha(rst.d) === RST_FIXTURE_RGB, sha(rst.d))
    let threw = 0
    for (const bad of [Buffer.from([0xFF, 0xD8, 0xFF, 0xC2, 0, 11, 8, 0, 8, 0, 8, 1, 1, 0x11, 0]), Buffer.from('not a jpeg')]) try { decodeJpeg(bad) } catch (e) { threw++ }
    ok('decode: progressive and non-JPEG input refused', threw === 2, threw)
    ok('rle: run lengths round-trip', unrle('2,3,1', 6).join('') === '001110')
    // print sea west of a 45° z5 staircase (x*2 < 20 + row), chart water in its south 30 %, box 2..18 × 2..18
    const W = {x0: 0, y0: 0, w: 80, h: 80, sea_rgb: [1, 2, 3], waterMask: Uint8Array.from({length: 6400}, (_, i) => i % 80 < 10 + Math.floor(i / 80) / 2 ? 1 : 0)}
    const art = {w: 100, h: 100, mask: Uint8Array.from({length: 10000}, (_, i) => Math.floor(i / 100) >= 70 ? 1 : 0)}
    const box = [2.03, 2.02, 18.01, 17.96], seaBox = [0, 0, 26, 26], g = smoothGeometry(W, art, box, seaBox), stair = stairClip(W, art, box, DP)
    const ys = g.ring.map(p => p[1]), xs = g.ring.map(p => p[0]), coast = 2.02 + 0.7 * 15.94
    ok('clip: inside the box, down to the chart coast', Math.min(...xs) >= 2.03 && Math.max(...xs) === 18.01 && Math.min(...ys) === 2.02 && Math.abs(Math.max(...ys) - coast) < DP, g.ring)
    ok('clip: the box corner it keeps is exact (its first node inside lies 0.105 px in, on lifted land), and it leaves the box edge at the chart coast', g.ring.some(p => p[0] === 18.01 && p[1] === 2.02) && g.ring.some(p => p[0] === 18.01 && Math.abs(p[1] - coast) < 0.1), g.ring)
    const diag = g.ring.filter(p => p[0] > 2.03 && p[0] < 18.01 && p[1] > 2.3 && p[1] < 13)
    ok('clip: the staircase coast becomes a straight diagonal (≤ 3 vertices on it)', diag.length <= 3, diag)
    ok('clip: within DP + 0.5 of the staircase land', hausdorff(densify(g.ring, 0.1), stair.raw) <= DP + 0.5, hausdorff(densify(g.ring, 0.1), stair.raw))
    const gap = clipSeaGap(g.shared, g.sea)
    ok('sea: the fill meets the clip along the print coast with no gap', gap.length > 5 && gap.max < 1e-9, gap)
    ok('sea: one water ring, inside its box', g.sea.length === 1 && g.sea[0].every(p => p[0] >= 0 && p[0] <= 26 && p[1] >= 0 && p[1] <= 26), g.sea)
    const lake = {w: 100, h: 100, mask: Uint8Array.from(art.mask, (v, i) => v || (i % 100 > 60 && i % 100 < 75 && i / 100 > 30 && i / 100 < 45) ? 1 : 0)}
    ok('clip: a lake inside the land is filled (one ring, same outline)', JSON.stringify(smoothGeometry(W, lake, box, seaBox).ring) === JSON.stringify(g.ring))
    const sb = seamAreas(W, art, box, null), sa = seamAreas(W, art, box, g.ring)
    ok('seam: the lifted print and one-sided DP lay no chart land on print sea, and the clip removes all but a sliver of band 2', sb.band1 > 10 && sb.band2 > 10 && sa.band1 === 0 && sa.band2 < 0.05 * sb.band2, [sb, sa])
    const side = dpOpen([[0, 0], [1, 0.2], [2, 0]], DP, 1), other = dpOpen([[0, 0], [1, 0.2], [2, 0]], DP, -1)
    ok('dp: a point 0.2 on the guarded side stays, the same point on the other side goes', side.length === 3 && other.length === 2, [side, other])
    ok('chaikin and dp keep both ends; dp drops a collinear middle', JSON.stringify(dpOpen(chaikinOpen([[0, 0], [1, 0], [2, 0]], 2), DP)) === '[[0,0],[2,0]]')
    // the whole command on a synthetic tree: two runs identical, --check green, then red on a stale rows file
    const T = path.join(tmp, 'tree'), put = (f, s) => { fs.mkdirSync(path.dirname(path.join(T, f)), {recursive: true}); fs.writeFileSync(path.join(T, f), s) }
    const jpg = Buffer.from(FIXTURE, 'base64')
    put('maps-site/art/overlay-Epeshu.jpg', jpg); put('maps-site/art/overlay-Summarch.jpg', jpg)
    put(ATLAS, "var FOOT_R={capital:26,town:14};\nCITY_ANCHORS['Summarch']={atlasX:20.01,atlasY:30,kind:'town'};\n" +
      "registerCityOverlay('Epēshu','art/overlay-Epeshu.jpg',{prov:'canon',w:37,h:29});\nregisterCityOverlay('Summarch','art/overlay-Summarch.jpg',{prov:'canon',w:37,h:29});\n")
    put(ANCHORS, JSON.stringify({_readme: 'x', 'Epēshu': {atlasX: 100, atlasY: 100, kind: 'capital', harbor: true, sea: null}}))
    const answers = {epeshu_scale_pick: {s: 0.6}, summarch_placement: {answered: '2026-12-30', answer: 'x', s: 1, dx: 0, dy: -3}}
    put(ANSWERS, JSON.stringify(answers))
    put(FIT, JSON.stringify({s: 0.6, centre: [-1, 2], edge_hit: false, ring_hold: {r: 5, ring: [99.5, 101]}}))
    put(FINDINGS, JSON.stringify([{id: 'ties:Summarch', prior_record: {image_size: [37, 29], ties: [{feature: 'ring centre <-> art building-mass centroid', atlas_px: [20, 30], image_px: [18, 14]}]}}]))
    const water = Uint8Array.from({length: 160000}, (_, i) => i % 400 < 196 ? 1 : 0), rle = []
    for (let i = 0, v = 0, n = 0; i <= water.length; i++) { if (i < water.length && water[i] === v) n++; else { rle.push(n.toString(36)); v = water[i]; n = 1 } }
    put(MODEL, JSON.stringify({rings: [[99.5, 101, 'double', 1], [20, 30, 'double', 1]], windows: {'Epēshu': {x0: 0, y0: 0, w: 400, h: 400, sea_rgb: [176, 168, 129], water: rle.join(',')}}}))
    const run = (...a) => cp.spawnSync(process.execPath, [__filename, ...a, '--root', T], {encoding: 'utf8'})
    const w1 = run('--write')
    if (w1.status !== 0) fail('--write on the synthetic tree: ' + w1.stderr)
    const b1 = read(path.join(T, ROWS)), w2 = run('--write'), b2 = read(path.join(T, ROWS)), rows = JSON.parse(b1)
    ok('write: exit 0 twice, byte-identical', w1.status === 0 && w2.status === 0 && b1 === b2, [w1.stderr, w2.stderr])
    const e = rows.record.charts['Epēshu'], sm = rows.record.charts.Summarch
    ok('rows: date, generator, inputs, decisions and the record', rows.date === DATE && rows.generator === GEN && Object.keys(rows.inputs).length === 6 && rows.decisions.Summarch && e.dx === -1 && e.dy === 2 && e.s === 0.6 && /^polygon\(/.test(e.clip) && e.seaFill.d.length > 0, rows)
    const ds = rows.decisions.Summarch
    ok('rows: Summarch is the owner placement (dx 0, dy -3, s 1), held inside the ring, the tie residual kept as provenance', Object.keys(sm).join() === 'dx,dy,s' && sm.dx === 0 && sm.dy === -3 && sm.s === 1 &&
      ds.plan_centre_to_ring_dot === 3 && ds.tie_point_to_ring_dot <= 5 && Math.abs(ds.ring_tie_residual[0] - (20 - (20.01 - 14 + 18 / 37 * 28))) < 1e-4, [sm, ds])
    const refused = (name, sp, why) => {
      put(ANSWERS, JSON.stringify({...answers, summarch_placement: {...answers.summarch_placement, ...sp}}))
      const r = run('--write', '--out', path.join(tmp, 'refused'))
      ok(name, r.status === 2 && why.test(r.stderr) && !fs.existsSync(path.join(tmp, 'refused', ROWS)), r.status + ' ' + r.stderr)
    }
    refused('rows: a Summarch placement off its ring (dy -6) is refused', {dy: -6}, /leaves its printed ring \(chart centre 6,/)
    refused('rows: a Summarch placement in part pixels is refused', {dx: 0.5}, /whole-pixel dx, dy/)
    refused('rows: a Summarch placement with a scale is refused', {s: 0.9}, /must hold s 1/)
    put(ANSWERS, JSON.stringify(answers))
    const c1 = run('--check')
    ok('check: exit 0 on current rows', c1.status === 0 && JSON.parse(c1.stdout).rows.stale === 0, c1.stdout + c1.stderr)
    put(ROWS, b1.replace('"dx": -1', '"dx": -2'))
    const c2 = run('--check')
    ok('check: a hand-edited rows file is stale', c2.status === 1 && JSON.parse(c2.stdout).rows.stale === 1, c2.stdout + c2.stderr)
  } catch (e) {
    ok('the self-test ran to its end', false, String(e && e.stack || e).slice(0, 600))
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  const pass = checks.every(c => c.pass)
  process.stdout.write(JSON.stringify({pass, checks: checks.length, failed: checks.filter(c => !c.pass)}, null, 1) + '\n')
  return pass ? 0 : 1
}

function main(argv) {
  const o = args(argv)
  if (o.cmd === 'self-test') return selfTest()
  if (o.cmd === 'write') return write(o.root, o.out)
  if (o.out) fail('--out goes with --write')
  return check(o.root)
}
if (require.main === module) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (e) { process.stderr.write('register-rows: ' + (e && e.message || e) + '\n'); process.exitCode = 2 }
} else module.exports = {decodeJpeg, artWater, build, smoothGeometry, stairClip, seamAreas, hausdorff, densify, clipSeaGap}
