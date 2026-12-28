// Decode the z3 chart tiles in Playwright Chromium (canvas drawImage + getImageData) and hash the RGB mosaic as the budget does.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), pw = require('playwright')
const [repo, key] = process.argv.slice(2)
const MK = JSON.parse(fs.readFileSync(path.join(repo, 'docs/anchor/data/trace-masks.json'), 'utf8'))[key]
const [W, H] = MK.size, dir = path.join(repo, 'maps-site/charts', key, '3')
const tiles = []
for (const x of fs.readdirSync(dir).sort((a, b) => a - b)) for (const f of fs.readdirSync(path.join(dir, x)).sort((a, b) => parseInt(a) - parseInt(b)))
  tiles.push({x: +x, y: parseInt(f), d: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, x, f)).toString('base64')})
;(async () => {
  let b
  try { b = await pw.chromium.launch() } catch (e) { b = await pw.chromium.launch({executablePath: ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium/chrome-linux/chrome'].find(p => fs.existsSync(p))}) }
  const p = await b.newPage()
  const rgb = Buffer.alloc(W * H * 3)
  const BAND = 512
  for (let y0 = 0; y0 < H; y0 += BAND) {
    const h = Math.min(BAND, H - y0)
    const sub = tiles.filter(t => t.y * 256 < y0 + h && t.y * 256 + 256 > y0)
    const data = await p.evaluate(async ({sub, W, y0, h}) => {
      const c = document.createElement('canvas'); c.width = W; c.height = h
      const g = c.getContext('2d', {willReadFrequently: true})
      for (const t of sub) { const im = new Image(); im.src = t.d; await im.decode(); g.drawImage(im, t.x * 256, t.y * 256 - y0) }
      const a = g.getImageData(0, 0, W, h).data, out = new Array(W * h * 3)
      for (let i = 0, j = 0; i < a.length; i += 4) { out[j++] = a[i]; out[j++] = a[i + 1]; out[j++] = a[i + 2] }
      return out
    }, {sub, W, y0, h})
    Buffer.from(data).copy(rgb, y0 * W * 3)
  }
  await b.close()
  fs.writeFileSync(path.join(process.argv[4], key + '_chromium.rgb'), rgb)
  console.log(JSON.stringify({key, sha: crypto.createHash('sha256').update(rgb).digest('hex'), want: MK.mosaicPixelSha256}))
})().catch(e => { console.error(e); process.exit(2) })
