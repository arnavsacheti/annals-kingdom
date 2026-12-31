#!/usr/bin/env node
// Atlas tile seams at fractional zoom (POLISH "Atlas · Tile seams at fractional zoom"): at the default view and z2.4, z3.4
// and z4.2 on desktop dpr 1 and 2 and on 390x664@3, every screen column or row at a base-tile boundary (±2 device px) is
// compared with its two neighbours by mean luminance over the rows or columns the adjoining tiles cover; a seam is one
// that differs from both by more than 12. Spawns its own server.js on a free port; outside hosts are aborted.
//   node tools/atlas-seams.js [--out FILE]      exit 0 = no seam and no console error
'use strict'
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http'), net = require('net')
const REPO = path.resolve(__dirname, '..'), LIMIT = 12
const PROFILES = [{id: 'desktop', w: 1280, h: 800, dpr: 1}, {id: 'desktop2x', w: 1280, h: 800, dpr: 2}, {id: 'phone', w: 390, h: 664, dpr: 3, touch: true}]
const VIEWS = [{id: 'default', hash: ''}, {id: 'z2.4', hash: '#view=1222,1404,2.4'}, {id: 'z3.4', hash: '#view=1222,1404,3.4'}, {id: 'z4.2', hash: '#view=1222,1404,4.2'}]
const wait = ms => new Promise(r => setTimeout(r, ms))
const freePort = () => new Promise((r, j) => { const s = net.createServer(); s.once('error', j); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)) }) })
const up = port => new Promise(r => http.get('http://127.0.0.1:' + port + '/', x => { x.resume(); r(true) }).on('error', () => r(false)))
// luminance at every boundary: runs in the page on the screenshot it is handed (no image module in node)
function scan(arg) {
  return new Promise(res => { const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0)
    const W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data, s = arg.dpr, lum = i => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    const colL = (x, y0, y1) => { if (x < 0 || x >= W) return null; let t = 0, n = 0; for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) { t += lum((y * W + x) * 4); n++ } return n ? t / n : null }
    const rowL = (y, x0, x1) => { if (y < 0 || y >= H) return null; let t = 0, n = 0; for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { t += lum((y * W + x) * 4); n++ } return n ? t / n : null }
    const xs = new Map(), ys = new Map(), [ml, mt, mr, mb] = arg.map
    for (const [l, t, r, b] of arg.tiles) {
      for (const x of [l, r]) if (x > ml + 1 && x < mr - 1) { const k = Math.round(x * s), e = xs.get(k) || [1e9, -1e9]; xs.set(k, [Math.min(e[0], t), Math.max(e[1], b)]) }
      for (const y of [t, b]) if (y > mt + 1 && y < mb - 1) { const k = Math.round(y * s), e = ys.get(k) || [1e9, -1e9]; ys.set(k, [Math.min(e[0], l), Math.max(e[1], r)]) }
    }
    let worst = {d: 0}; const seams = []
    const test = (f, k, a, b, axis) => { for (let c = k - 2; c <= k + 2; c++) {
      const v = f(c, a, b), p = f(c - 1, a, b), n = f(c + 1, a, b); if (v == null || p == null || n == null) continue
      const dd = Math.min(Math.abs(v - p), Math.abs(v - n)); if (dd > worst.d) worst = {d: +dd.toFixed(1), axis, at: +(c / s).toFixed(2)}
      if (dd > arg.limit) seams.push({axis, at: +(c / s).toFixed(2), d: +dd.toFixed(1)}) } }
    for (const [k, [t, b]] of xs) test((c, a, bb) => colL(c, a, bb), k, Math.round(Math.max(t, mt) * s), Math.round(Math.min(b, mb) * s), 'col')
    for (const [k, [l, r]] of ys) test((c, a, bb) => rowL(c, a, bb), k, Math.round(Math.max(l, ml) * s), Math.round(Math.min(r, mr) * s), 'row')
    res({boundaries: xs.size + ys.size, worst, seams})
  }; im.src = arg.src })
}
;(async () => {
  const a = process.argv.slice(2), out = a.includes('--out') ? a[a.indexOf('--out') + 1] : null
  const {chromium} = require('playwright'), port = await freePort()
  const srv = cp.spawn(process.execPath, ['server.js'], {cwd: REPO, env: {...process.env, PORT: String(port)}, stdio: 'ignore'})
  try {
    for (let i = 0; i < 100 && !(await up(port)); i++) await wait(100)
    const b = await chromium.launch(), rows = [], errors = [], origin = 'http://127.0.0.1:' + port
    for (const P of PROFILES) for (const V of VIEWS) {
      const ctx = await b.newContext({viewport: {width: P.w, height: P.h}, deviceScaleFactor: P.dpr, isMobile: !!P.touch, hasTouch: !!P.touch, serviceWorkers: 'block'})
      const page = await ctx.newPage(), tag = P.id + ' ' + V.id
      page.on('pageerror', e => errors.push(tag + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(tag + ': ' + m.text().slice(0, 200)) })
      await page.route(() => true, r => r.request().url().startsWith(origin + '/') || !/^https?:/.test(r.request().url()) ? r.continue() : r.abort())
      await page.addInitScript(() => { try { localStorage.setItem('atlas-seen-contents', '1') } catch (e) { /* storage off */ } })
      await page.goto(origin + '/maps-site/' + V.hash, {waitUntil: 'load'})
      await page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, {timeout: 60000})
      await page.waitForFunction(() => { const im = [...document.querySelectorAll('.leaflet-tile-pane img.leaflet-tile')]; return im.length && im.every(i => i.complete) }, null, {timeout: 60000}).catch(() => {})
      await wait(1500)
      const info = await page.evaluate(() => { const M = window.ATLAS.map, c = M.getContainer().getBoundingClientRect()
        const tiles = [...document.querySelectorAll('.leaflet-tile-pane img.leaflet-tile-loaded')].filter(i => +getComputedStyle(i.closest('.leaflet-layer')).opacity > 0.01).map(i => { const r = i.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })
        return {zoom: M.getZoom(), tiles, map: [c.left, c.top, c.right, c.bottom]} })
      const src = 'data:image/png;base64,' + (await page.screenshot({type: 'png'})).toString('base64')
      const r = await page.evaluate(scan, {src, dpr: P.dpr, limit: LIMIT, tiles: info.tiles, map: info.map})
      rows.push({profile: P.id, view: V.id, zoom: +info.zoom.toFixed(3), tiles: info.tiles.length, ...r})
      await ctx.close()
    }
    await b.close()
    const o = {limit: LIMIT, pass: rows.every(r => !r.seams.length) && !errors.length, errors, rows}
    if (out) fs.writeFileSync(out, JSON.stringify(o, null, 1) + '\n')
    for (const r of rows) console.log(r.profile.padEnd(10), r.view.padEnd(8), 'z' + r.zoom, 'boundaries', r.boundaries, 'worst', r.worst.d, 'seams', r.seams.length)
    console.log(o.pass ? 'pass' : 'FAIL', 'errors', errors.length)
    process.exitCode = o.pass ? 0 : 1
  } finally { srv.kill() }
})().catch(e => { console.error(e); process.exit(2) })
