// Phase 1: the summarch-coast probe as the tool runs it, a static reproduction, and the fit inputs dumped to inputs.json.
'use strict'
const fs = require('fs'), path = require('path')
const {loadTool, REPO, OUT, CDN} = require('./load-tool.js')
const X = loadTool()
;(async () => {
  const ctx = {root: REPO, jobs: 1, s: null, unit: null, cdnDir: CDN, refPath: null, ref: null, path: null, resume: null, onlyAdded: false, towns: null, probeMode: true, shotsDir: path.join(OUT, 'shots')}
  const res = await X.withBrowser(ctx, async () => {
    const probe = await X.probeSummarchCoast(ctx)
    const site = await X.withAtlas(ctx, 'desktop', P => X.siteOf(P, 'Summarch'))
    const model = await X.printModel(ctx), W = model.windows.Summarch, pr = X.shore(W), art = await X.artModel(ctx, 'Summarch')
    const wet = W.waterMask.reduce((s, v) => s + v, 0) / W.waterMask.length, riv = W.riverMask.reduce((s, v) => s + v, 0)
    const S = X.staticSites(REPO), a = S.anchors.Summarch, footR = S.footR[a.kind]
    const reg = X.readJson(path.join(REPO, 'maps-site/data/detail-charts.json')).Summarch
    const rec = X.readJson(path.join(REPO, 'maps-site/data/city-registration.json')).charts.Summarch
    const ring = X.ringNear(model, a.atlasX, a.atlasY, 3 * footR)
    const box = X.boxAt(a.atlasX + rec.dx, a.atlasY + rec.dy, footR * (rec.s || 1), reg.w, reg.h)
    const c = X.chamfer(X.placeUV(art.coast, box), pr.pts, box)
    // the art's sea share, and where its coast lies (uv)
    const artWet = art.mask.reduce((s, v) => s + v, 0) / art.mask.length
    return {probe: probe.out, app_site: site, static: {anchor: [a.atlasX, a.atlasY], kind: a.kind, footR, reg: {w: reg.w, h: reg.h}, rec, box, chamfer: c},
      print: {shore: pr.ref, window: {x0: W.x0, y0: W.y0, w: W.w, h: W.h, sea_rgb: W.sea_rgb}, water_share: wet, river_px: riv, n: pr.pts.length},
      art: {w: art.w, h: art.h, n_coast: art.coast.length, n_roads: art.roads.length, water_share: artWet},
      ring, dump: {coast: art.coast, print: pr.pts}}
  })
  fs.writeFileSync(path.join(OUT, 'inputs.json'), JSON.stringify(res))
  const show = {...res, dump: undefined}
  console.log(JSON.stringify(show, null, 1))
})().catch(e => { console.error(e && e.stack || e); process.exit(2) })
