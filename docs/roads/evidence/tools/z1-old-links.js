// Z1: the five old spellings' deep links land on the plain chart with 0 page errors.
const path = require('path'), REPO = process.argv[2], CDN = process.argv[3]
const mc = require(path.join(REPO, 'tools/mobile-capture.js'))
const sleep = ms => new Promise(r => setTimeout(r, ms))
const LINKS = ['#chart=M%C4%ABth%20Mird%C4%81nak', '#place=Ilongazoro', '#chart=Phumkha', '#place=Netho', '#chart=B%C4%93groth%20Amar']
;(async () => {
  const env = {pw: mc.loadPlaywright(), cdn: mc.resolveCdn(CDN), fontHosts: {routed: 0, aborted: 0}}
  env.browser = await mc.launch(env.pw)
  env.server = await mc.startServer(REPO, 0)
  const o = mc.planOptions({flags: new Set(), 'cdn-dir': CDN}), key = 'desktop'
  const out = {rows: [], pass: true}
  const visit = async hash => {
    const P = await mc.openPage(env, key, 'atlas', {...o, profile: o.profiles[key]})
    try {
      await P.page.goto(env.server.origin + '/maps-site/?v=z1' + hash, {waitUntil: 'load'})
      await P.page.waitForFunction(() => window.ATLAS && window.ATLAS.ready, null, {timeout: 120000})
      await sleep(4000)
      const st = await P.page.evaluate(() => {
        const m = window.ATLAS.map, c = m.getCenter(), pn = document.getElementById('panel')
        return {z: +m.getZoom().toFixed(3), lat: +c.lat.toFixed(2), lng: +c.lng.toFixed(2), hash: location.hash,
          panel_open: !!(pn && (pn.classList.contains('open') || pn.classList.contains('show') || getComputedStyle(pn).display !== 'none' && pn.getBoundingClientRect().width > 40 && pn.textContent.trim().length > 0)),
          panel_text: pn ? pn.textContent.trim().slice(0, 60) : null, chart_on: document.body.classList.contains('chart-on') || !!document.querySelector('.leaflet-pane .city-plan, .chart-on')}
      })
      const errs = P.rec.page.length + P.rec.console.filter((m, i) => !(/Failed to load resource/.test(m) && P.rec.consoleUrl[i] && !P.rec.consoleUrl[i].startsWith(env.server.origin))).length
      return {hash, ...st, page_errors: errs, errors: P.rec.page.concat(P.rec.console).slice(0, 3)}
    } finally { await P.close() }
  }
  try {
    const plain = await visit('')
    out.plain = plain
    for (const h of LINKS) {
      const r = await visit(h)
      r.plain = r.z === plain.z && r.lat === plain.lat && r.lng === plain.lng && r.panel_open === plain.panel_open && r.chart_on === plain.chart_on
      r.ok = r.plain && r.page_errors === 0
      if (!r.ok) out.pass = false
      out.rows.push(r)
    }
    if (plain.page_errors) out.pass = false
  } finally { await env.server.close(); await env.browser.close() }
  console.log(JSON.stringify(out, null, 1)); process.exit(out.pass ? 0 : 1)
})().catch(e => { console.error(e); process.exit(2) })
