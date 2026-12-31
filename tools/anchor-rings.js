#!/usr/bin/env node
// anchor-rings.js — move town anchors and markers onto their printed rings (Anchor 3, 3c, 6).
//   --write | --plan | --check [--include census|trio]   --self-test   [--root DIR]
// Offline and deterministic. The pre-Anchor-3 baseline of every row is FROZEN below.
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto')
const {execFileSync} = require('child_process')

const REPO = path.resolve(__dirname, '..')
const D = 'maps-site/data/'
const F = {
  html: 'maps-site/index.html', sim: 'index.html',
  anchors: D + 'city-anchors.json', markers: D + 'maps_markers.json', traits: D + 'city-traits.json',
  factions: D + 'factions.json', party: D + 'party.json', route: D + 'party-route.json',
  gaz: D + 'gazetteer.json', manifest: D + 'offline-manifest.json', ways: D + 'named-ways.json',
  aliases: 'docs/anchor/data/aliases.json', exceptions: 'docs/anchor/data/exceptions.json',
  townSet: 'docs/anchor/measure/town-set@3c.json',
  census: 'docs/roads/census.json', rings: 'docs/roads/rings.json', rulings: 'docs/anchor/rulings.json'
}
const PATCHES = ['docs/roads/a6-reference.patch', 'docs/roads/a6-layer.patch']
const TWIN_FILES = [F.html, F.factions, F.party, F.route]
const ROAD_GEOMETRY = /(traced-roads|named-ways|sea-lanes)\.json$|\.geojson$/
// AN4: where a Settlements marker sits against its ring, whole px (anchors use ANCHOR_CONV)
const MARKER_CONV = {'○': [-1, 0], '◉': [0, 2]}
const ON_RING_PX = 3, TOL_PX = 0.5
const EPESHU = 'Epēshu'

// reviewed exception rows, and why a copy of an old coordinate stays put
const EXCEPTIONS = [
  {kind: 'keep_off_dot', name: 'Kolens', ruling: 'AN5', reason: 'no printed ring of its own: kept off-dot, an uncharted place (census.json keeps)'},
  {kind: 'keep_off_dot', name: 'Penthelon', ruling: 'AN5', reason: 'kept off-dot (AN5): on its ring the pinned sampleCityMask colour test drowns the plan (gap-anchor:C3)'},
  {kind: 'keep_off_dot', name: 'Sjefenhold', ruling: 'AN5', reason: 'no printed ring of its own: kept off-dot, an uncharted place (census.json keeps)'},
  {kind: 'accepted_mismatch', name: 'Summarch', ruling: 'AN7', reason: 'Translated onto its printed ◉ r002 (542,50.01); the DM chart\'s river runs north of the ring while the atlas print\'s river runs on its other side (canon: the Stony River girdles the southern flank; canon:C13 [D], OQ7). Accepted as drawn: neither the river redrawn nor the ring moved. The coast fit after the translation is reported by --probe summarch-coast in deferred.json\'s summarch-coast row'}
]
const KEEP_REASONS = {
  Hordon: 'Maeges\' own anchor, at the ○ convention point of its own ring r151: a distinct town that shared Hordon\'s old coordinate; Hordon moves to its own ◉ r143 (filigree R21, shift:hordon-maeges-duplicate)'
}

// frozen from anchor-rings-table.json before Anchor 3 moved anything; the table is rebuilt from the current tree, so it is never read
// name: [pre-move anchor, move target or null, ring id, held group]; the anchor convention is ring + offset
const ANCHOR_CONV = {'○': [-1,-1], '◉': [0,0]}
const FROZEN = {
  'Abila':[[1211,883]], 'Aegban':[[2606,1343]], 'Aenid':[[3312,1340]], 'Aldorūs':[[1448.6,1527.5]], 'Aldrakhar':[[1492,631],[1478,632],'r025'],
  'Arbezmara':[[2288,1609]], 'Atauk':[[1084,697]], 'Authīr':[[3554,1394]], 'Azrīnet':[[3357,1241]], 'Azrūmil':[[2415,1629]],
  'Bard\'s Hollow':[[784,200]], 'Bash Dargis':[[2154,727],[2172,741],'r041'], 'Bash Nena':[[1950,1011]], 'Bash Phaug':[[1378,485],[1410,497],'r013'],
  'Bēgil':[[1170,1635]], 'Bēgroth Amar':[[4066,996],[4082.01,1008.99],'r067'], 'Clickerhall-by-Goblin-Hole':[[2577,255],[2608.02,265.03],'r007'],
  'Cyrikon':[[2573,1671],[2567.99,1660.99],'r140'], 'Daeskhon':[[2962,1536]], 'Damoklir':[[348,513],[416.97,514.96],'r015'],
  'Dargan':[[785,611],[750,634],'r027'], 'Darā':[[3819,1329],[3807.98,1329.06],'r094'], 'Drāmūz':[[1335,1733.8]], 'Eldae':[[550,605]],
  'Epēshu':[[1236.1,1415]], 'Feldspar':[[1103,113]], 'Gakapē':[[2209,1606],[2197,1618.01],'r126'],
  'Gehon Iepīr':[[1466,1186],[1483.01,1216.01],'r078'], 'Gehon Or':[[1512,1247],[1539.97,1259.98],'r083'], 'Gel':[[376,999],[364,999],'r066'],
  'Ghirīs':[[2086,1723]], 'Ghōdar':[[892,773],[915.99,782.99],'r047'], 'Graes':[[3617,1264]], 'Gārmīt':[[3366,1285]], 'Gīr':[[2398,1745]],
  'Haedi':[[3038,1444]], 'Harney':[[522,195],[508,206],'r006'], 'Hazad':[[1406,1082]], 'Hemdok Laego':[[1855,688],[1872,699],'r034'],
  'Heron\'s House':[[2456,301]], 'Hordon':[[1139,1730],[1124.06,1688.02],'r143'], 'Hordon Mopher':[[549,840],[534.92,868.06],'r055'],
  'Ierem':[[3458,1279]], 'Iet Ford':[[1419,725],[1398,706.02],'r036'], 'Iimak-nūs-Ion':[[1165,335]], 'Ilongazoro':[[839,707]],
  'Ion Ephel':[[1339,2116],[1311.04,2129.08],'r162'], 'Ion Nenīn':[[3084,1547]], 'Ion Semthen':[[757,901]], 'Iorundo':[[1178,504]],
  'Ishin':[[1015,746],[946.08,675.97],'r030','census'], 'Istīron':[[1071,1632]], 'Kamīdo':[[974,516]],
  'Kanae':[[1521.5,1482.7],[1521.98,1489.02],'r111','trio'], 'Karaphon':[[1875,876]], 'Kardunash':[[1524.6,1820.2]], 'Karkōgael':[[1117,365]],
  'Kash Ītor':[[3022,691]], 'Kezren':[[2212,1226]], 'Kolens':[[2162,54]], 'Laem':[[2722,1653]], 'Lek Zagrok':[[1366,835],[1402,846.98],'r052'],
  'Lendānak':[[837,594],[821.96,592.92],'r020'], 'Lepon the Old':[[1146.5,1420.2],[1145,1426.03],'r104'],
  'Leprekhōr':[[362,871],[364.01,882.01],'r057'], 'Leshes':[[1687,1321]], 'Lokri':[[3834,1272]], 'Ludo':[[3552,1287]],
  'Līrider':[[943,1722],[984,1709.05],'r147'], 'Līrider Hana':[[663,688],[668.07,700.02],'r035'], 'Lōt':[[1967,861]], 'Maeges':[[1139,1730]],
  'Mago':[[1691.3,1581.7]], 'Malagnon':[[1631,1287]], 'Malau':[[2843,1631]], 'Medem':[[1396.5,1711.9]], 'Mhikel Or':[[2227,1834]],
  'Mhēlzi':[[3442,1439]], 'Mishimbril':[[1659,904]], 'Molider':[[1209,1769]], 'Mākor':[[984,487]], 'Māmīth Māgrīn (Kingly Mickleburg)':[[734,17]],
  'Mīth Mirdānak':[[1164.2,1509.8]], 'Mīthrabash':[[1288,595]], 'Nagash':[[2769,1816]], 'Nembros':[[931,847]], 'Netho':[[2896,987]],
  'Nhagi':[[1868,1650]], 'Nhandar Khezīn':[[2516,1631]], 'Nhin':[[2632,1729]], 'Nāron':[[3367,1427]], 'Nīs Garnata':[[3333,1146]],
  'Nūmeron':[[2555,1424]], 'Paga':[[2014,767],[2073.04,808.03],'r049'], 'Palagnon':[[1528,764]], 'Pandikaba':[[2936,979],[2926,980],'r064'],
  'Paril':[[889,735],[845.08,731],'r039','census'], 'Pel':[[3306,1298],[3295.01,1299.01],'r091'], 'Penthelon':[[1962,644]],
  'Permūr':[[311,602],[364,602.99],'r022'], 'Perōna':[[1647.5,1631.7]], 'Pharzeban':[[1306.9,1621.3]], 'Philider':[[188,916],[245.92,917.08],'r061'],
  'Phumkha':[[836,570]], 'Pish':[[864,750],[1072.02,751.01],'r042','census'], 'Pomos':[[481,725],[513.11,716.9],'r038','census'],
  'Pontoron':[[3668,1351],[3735.02,1358.01],'r098'], 'Rhup':[[1566,1539]], 'Rohodakos':[[3157,1257]], 'Rēketis':[[1279.8,1551.5]],
  'Rūbril':[[704,793]], 'Sardil':[[1484,1636.9]], 'Sau Taran':[[191,812]], 'Sember':[[3428,1114]],
  'Shengo':[[1453,1735],[1417.94,1778.03],'r157','census'], 'Sjefenhold':[[2050,30]], 'Sokundo':[[1477.7,1444.2],[1477,1449.01],'r110','trio'],
  'Stony Ford':[[591,183],[610.98,170.99],'r004'], 'Summarch':[[523,58],[542,50.01],'r002'], 'Sārūmeron':[[3257,1442]], 'Sāzhram':[[2105,1612]],
  'Sūl':[[1986,1691],[1960.03,1693],'r144'], 'Taemon':[[2828,929]], 'Tamaron':[[1657.9,1548.3],[1659.01,1554.03],'r119','trio'],
  'Tamaron Mopher':[[1774,1306]], 'Tarap':[[1251.7,1671.3]], 'Thalbaen':[[1275.6,1702.5]], 'Thārban':[[2175,1674]], 'Thūkhon':[[1310,1011]],
  'Tobit':[[3211,756]], 'Urip':[[3005,1504]], 'Zhomphek':[[982,602],[1045.96,609.02],'r024'], 'Zor Barāndo':[[819,519]],
  'Zōr Iket':[[1282,945],[1268.98,957],'r063'], 'Āglaz':[[1234,1554.6]], 'Īngomes':[[1792,1164]],
  'Ītor Hāspira':[[579,634],[658.97,632.97],'r026','census'], 'Ūmak-nūs-Ion':[[1126,323],null,null,'census']
}

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
const r2 = v => Math.round(v * 100) / 100
const sha = s => crypto.createHash('sha256').update(s).digest('hex')
const same = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9
const near = (a, b, t) => !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1]) <= t
const nearAxis = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) <= TOL_PX && Math.abs(a[1] - b[1]) <= TOL_PX
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const json = (root, rel) => JSON.parse(read(root, rel))
const pairRe = ([x, y]) => {
  const n = v => String(v).replace('.', '\\.')
  return new RegExp('(?<![\\d.])' + n(x) + '(?![\\d.])(\\s*,\\s*(?:"?(?:atlasY|y)"?\\s*:\\s*)?)' + n(y) + '(?![\\d.])', 'g')
}
const count = (text, at) => (text.match(pairRe(at)) || []).length

// ---------------------------------------------------------------- the model
function load(root) {
  const census = json(root, F.census), rings = json(root, F.rings).rings
  if (census.rings_sha256 !== sha(JSON.stringify(rings))) throw new Error(F.census + ' rings_sha256 is not the sha of ' + F.rings + ' .rings: re-cut the census')
  const overrides = json(root, F.rulings).overrides || {}
  const glyphOf = r => r.kind === 'double' ? '◉' : '○'
  const conv = g => ANCHOR_CONV[g]
  const renames = census.renames || {}, removals = census.removals || []
  const base = {}, moves = {}, groups = {}
  const ringId = {}
  for (const [name, [at, to, ring, group]] of Object.entries(FROZEN)) {
    base[name] = at
    if (group) groups[name] = group
    if (to) moves[name] = to
    if (ring) ringId[name] = ring
  }
  const added = census.rings.filter(r => r.marker_act === 'add' && r.anchor_owner === 'a3c')
  for (const r of added) {
    groups[r.name] = 'census'
    moves[r.name] = [r2(r.x + conv('○')[0]), r2(r.y + conv('○')[1])]
  }
  const ringByName = new Map(census.rings.map(r => [r.name, r]))
  const markerRow = (name, group) => {
    const r = ringByName.get(name) || census.rings.find(q => census.points.some(p => p.name === name && p.ring === q.ring))
    if (!r) throw new Error('census has no ring for marker ' + name)
    const c = MARKER_CONV[glyphOf(r)]
    return {name, group, to: [Math.round(r.x + c[0]), Math.round(r.y + c[1])]}
  }
  const owned = o => [...new Set(census.points.filter(p => p.src === 'marker' && p.owner === o).map(p => p.name)
    .concat(census.rings.filter(r => r.marker_owner === o).map(r => r.name)))]
  const markerMoves = owned('a3').map(n => markerRow(n, null)).concat(owned('a3c').map(n => markerRow(n, 'census')))
  // markers the census item adds (baseline absent); one added before 3c still carries the old spelling
  const censusAdded = census.rings.filter(r => r.marker_owner === 'census' && ['add', 'marker-for-anchor'].includes(r.marker_act))
  const oldName = Object.fromEntries(Object.entries(renames).map(([a, b]) => [b, a]))
  const censusOwned = new Set(censusAdded.flatMap(r => [r.name, oldName[r.name] || r.name]))
  return {census, rings, ringId, overrides, renames, removals, base, moves, groups, added, markerMoves, censusAdded, censusOwned}
}
// which rows the set writes: the bare rows always, a held group only when included
const inSet = (group, include) => !group || group === include

function literalAnchors(html) {
  const out = {}
  for (const m of html.matchAll(/CITY_ANCHORS\['([^']+)'\]\s*=\s*\{\s*atlasX:\s*([\d.]+),\s*atlasY:\s*([\d.]+)/g)) out[m[1]] = [+m[2], +m[3]]
  return out
}

function nextAnchors(root, M, include) {
  let data = json(root, F.anchors)
  if (include === 'census') {
    data = Object.fromEntries(Object.entries(data).filter(([k]) => !M.removals.includes(k)).map(([k, v]) => [M.renames[k] || k, v]))
  }
  for (const [name, to] of Object.entries(M.moves)) {
    if (!inSet(M.groups[name], include) || M.removals.includes(name)) continue
    const key = data[name] || !data[M.renames[name]] ? name : M.renames[name]
    if (data[key]) { data[key].atlasX = to[0]; data[key].atlasY = to[1] }
  }
  if (include === 'census') for (const r of M.added) {
    if (!data[r.name]) data[r.name] = {atlasX: M.moves[r.name][0], atlasY: M.moves[r.name][1], kind: 'village', harbor: false, sea: null, prov: 'trace'}
  }
  return data
}

// every file the set writes, as text, from the tree as it stands (the gazetteer and manifest come from their own tools)
function outputs(root, M, include) {
  const out = {}
  out[F.anchors] = JSON.stringify(nextAnchors(root, M, include), null, 1)

  let markers = json(root, F.markers)
  if (include === 'census') {
    markers = markers.filter(m => !M.removals.includes(m.name))
    markers.forEach(m => { if (M.renames[m.name]) m.name = M.renames[m.name] })
  }
  for (const mv of M.markerMoves) {
    if (!inSet(mv.group, include)) continue
    const m = markers.find(q => q.type === 'Settlements' && q.name === mv.name)
    if (!m) throw new Error('no marker ' + mv.name)
    m.x = mv.to[0]; m.y = mv.to[1]
  }
  out[F.markers] = JSON.stringify(markers, null, 1) + '\n'

  for (const file of TWIN_FILES) out[file] = read(root, file)
  const rows = []
  for (const [name, to] of Object.entries(M.moves)) {
    const from = M.base[name]
    if (!from || !to || same(from, to) || !inSet(M.groups[name], include)) continue
    for (const file of TWIN_FILES) out[file] = out[file].replace(pairRe(from), (s, sep) => to[0] + sep + to[1])
    const twins = sharers(JSON.parse(out[F.anchors]), name, from)
    for (const file of TWIN_FILES) for (const at of places(file, out[file], to)) twins.push({action: 'move', at, file})
    if (twins.length) rows.push({from, name, ring: M.ringId[name], to, twins})
  }
  rows.sort((a, b) => a.name < b.name ? -1 : 1)
  out[F.aliases] = JSON.stringify({rows}, null, 2) + '\n'
  out[F.exceptions] = JSON.stringify({rows: exceptionRows(JSON.parse(out[F.anchors]), out[F.html])}, null, 2) + '\n'

  if (include === 'census') {
    let traits = read(root, F.traits)
    for (const [a, b] of Object.entries(M.renames)) traits = traits.split(a + '"').join(b + '"').split(a + ' itself').join(b + ' itself')
    out[F.traits] = traits
    out[F.townSet] = townSet(M, JSON.parse(out[F.anchors]), out[F.html])
  }
  if (include === 'trio') out[F.ways] = require('./roads-to-ways.js').plan(root)
  return out
}

// other towns still anchored on a moved town's old coordinate
function sharers(data, name, from) {
  return Object.entries(data).filter(([k, a]) => k[0] !== '_' && k !== name && same([a.atlasX, a.atlasY], from))
    .map(([k]) => ({action: 'keep', at: k, file: F.anchors, reason: KEEP_REASONS[name] || k + '\'s own anchor: a distinct town that shared ' + name + '\'s old coordinate'}))
}

// where a coordinate sits in a twin file: the literal's name in the atlas page, the JSON path elsewhere
function places(file, text, at) {
  if (file === F.html) return text.split('\n').filter(l => count(l, at)).map(l => {
    const m = /CITY_ANCHORS\['([^']+)'\]/.exec(l)
    return m ? "CITY_ANCHORS['" + m[1] + "'] literal" : l.trim()
  })
  const found = []
  const walk = (v, p) => {
    if (!v || typeof v !== 'object') return
    const pt = Array.isArray(v) ? v.length === 2 && v : has(v, 'x') ? [v.x, v.y] : has(v, 'atlasX') && [v.atlasX, v.atlasY]
    if (pt && same(pt, at)) found.push(p)
    for (const [k, c] of Object.entries(v)) walk(c, Array.isArray(v) ? p + '[' + k + ']' : p + '.' + k)
  }
  walk(JSON.parse(text), '')
  return found
}

function exceptionRows(data, html) {
  const literals = literalAnchors(html)
  return EXCEPTIONS.map(({kind, name, ruling, reason}) => {
    const lit = literals[name]
    return {anchor: lit || [data[name].atlasX, data[name].atlasY], kind, name, reason, ruling, source: lit ? F.html : F.anchors}
  })
}

function townSet(M, data, html) {
  const kinds = {}
  for (const [k, a] of Object.entries(data)) if (k[0] !== '_') kinds[k] = a.kind
  for (const m of html.matchAll(/CITY_ANCHORS\['([^']+)'\]\s*=\s*\{([^}]*)\}/g)) kinds[m[1]] = (/kind:\s*'([^']+)'/.exec(m[2]) || [])[1] || null
  const canon = [...html.matchAll(/registerCityOverlay\('([^']+)','art\/[^']*',\{prov:'canon'/g)].map(m => m[1]).sort()
  canon.forEach(k => delete kinds[k])
  const names = Object.keys(kinds).sort(), split = {}
  for (const k of names) split[kinds[k]] = (split[kinds[k]] || 0) + 1
  return JSON.stringify({unit: '3c', town_set: {N: names.length, split, canon, sha: sha(JSON.stringify(names))},
    added: M.added.map(r => r.name).concat(Object.values(M.renames)).sort(),
    removed: M.removals.slice(),
    renamed: Object.entries(M.renames).map(([from, to]) => ({from, to})),
    names, kinds: Object.fromEntries(names.map(k => [k, kinds[k]]))}, null, 1) + '\n'
}

const patched = (root, file) => {
  try { execFileSync('patch', ['--dry-run', '-R', '-p1', '-i', file], {cwd: root, stdio: 'ignore'}); return true } catch (e) { return false }
}

function write(root, include, opt) {
  const M = load(root), out = outputs(root, M, include)
  if (include === 'trio') for (const p of PATCHES) if (!fs.existsSync(path.join(root, p))) throw new Error('missing ' + p)
  for (const [rel, text] of Object.entries(out)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), {recursive: true})
    fs.writeFileSync(path.join(root, rel), text)
  }
  if (include === 'trio') for (const p of PATCHES) {
    if (!patched(root, p)) execFileSync('patch', ['-p1', '--forward', '--fuzz=0', '--no-backup-if-mismatch', '-i', p], {cwd: root, stdio: ['ignore', 2, 2]})
  }
  const tool = name => path.join(root, 'tools', name)
  execFileSync(process.execPath, [tool('build-gazetteer.js')], {cwd: root, stdio: ['ignore', 2, 2]})
  if (!opt || opt.manifest !== false) execFileSync(process.execPath, [tool('build-offline-manifest.js'), '--atlas', '--root', root], {cwd: root, stdio: ['ignore', 2, 2]})
}

function plan(root, include) {
  const M = load(root), out = outputs(root, M, include)
  const files = Object.keys(out).concat(F.gaz, F.manifest, include === 'trio' ? [F.html] : [])
  const res = {include: include || null, rulings: ['AN4', 'AN5', 'AN7'].filter(k => has(M.overrides, k)),
    files: [...new Set(files)].sort(), city_anchors: JSON.parse(out[F.anchors])}
  if (include === 'trio') res.named_ways = JSON.parse(out[F.ways])
  return res
}

// ---------------------------------------------------------------- check
function walk(dir, rel, out) {
  for (const e of fs.readdirSync(path.join(dir, rel), {withFileTypes: true})) {
    const p = rel + '/' + e.name
    if (e.isDirectory()) walk(dir, p, out); else if (/\.(json|geojson)$/.test(e.name)) out.push(p)
  }
  return out
}

function check(root, include) {
  const M = load(root), html = read(root, F.html), bad = []
  const data = json(root, F.anchors), cur = {}
  for (const [k, a] of Object.entries(data)) if (k[0] !== '_') cur[k] = [a.atlasX, a.atlasY]
  Object.assign(cur, literalAnchors(html))

  // the trio is held until any of its rows leaves the baseline; from then on --include trio wants all of them on their rings
  const trioApplied = Object.keys(M.groups).some(n => M.groups[n] === 'trio' && !same(cur[n], M.base[n]))
  let unmoved = 0
  const moved = [], held = new Set([EPESHU]), seen = new Set()
  for (const name of new Set(Object.keys(M.base).concat(M.added.map(r => r.name)))) {
    const key = has(cur, name) ? name : M.renames[name] && has(cur, M.renames[name]) ? M.renames[name] : name
    seen.add(key)
    const was = M.base[name], at = cur[key], to = M.moves[name], group = M.groups[name]
    const required = inSet(group, include) && (group !== 'trio' || trioApplied)
    if (include === 'census' && M.renames[name] && has(cur, name)) bad.push(name + ': not renamed')
    if (M.removals.includes(name)) {
      if (at && include === 'census') bad.push(name + ': not removed')
      else if (at && !same(at, was)) unmoved++
      else if (at) held.add(key)
      continue
    }
    if (!to) { if (!same(at, was)) unmoved++; continue }
    const there = near(at, to, TOL_PX)
    if (there) { if (!same(was, to)) moved.push({name, from: was}) }
    else if (required) bad.push(name + ': not at its convention point')
    else if (was ? !same(at, was) : !!at) unmoved++
    else held.add(key)
    if (group === 'trio') held.add(key)
  }
  for (const k of Object.keys(cur)) if (!seen.has(k)) unmoved++

  const markers = json(root, F.markers).filter(m => m.type === 'Settlements')
  for (const mv of M.markerMoves) {
    if (!inSet(mv.group, include) || M.removals.includes(mv.name)) continue
    const m = markers.find(q => q.name === mv.name || q.name === M.renames[mv.name])
    if (!m || !nearAxis([m.x, m.y], mv.to)) bad.push('marker ' + mv.name + ': not at its convention point')
  }

  const exFile = path.join(root, F.exceptions)
  const rows = fs.existsSync(exFile) ? json(root, F.exceptions).rows || [] : []
  const keeps = new Set(rows.filter(r => r.kind === 'keep_off_dot').map(r => r.name))
  const noReason = rows.filter(r => !(typeof r.reason === 'string' && r.reason.trim())).length

  const offring = Object.keys(cur).filter(k => !held.has(k) && !keeps.has(k) && !M.rings.some(r => near(cur[k], [r.x, r.y], ON_RING_PX)))

  // a ring claimed by two anchors, or by two markers; census-added markers and unapplied census moves are exempt
  const pending = new Set(M.markerMoves.filter(mv => mv.group === 'census' && !markers.some(m => (m.name === mv.name || m.name === M.renames[mv.name]) && nearAxis([m.x, m.y], mv.to))).map(mv => mv.name))
  for (const [n, g] of Object.entries(M.groups)) if (g === 'census' && M.base[n] && near(cur[n], M.base[n], 0)) pending.add(n)
  const exempt = (n, what) => include !== 'census' && (pending.has(n) || what === 'markers' && M.censusOwned.has(n))
  const conflicts = []
  const claim = (list, what) => {
    const by = new Map()
    for (const [name, at] of list) {
      let ring = null, d = ON_RING_PX
      for (const r of M.rings) { const e = Math.hypot(at[0] - r.x, at[1] - r.y); if (e <= d) { d = e; ring = r.id } }
      if (!ring) continue
      if (!by.has(ring)) by.set(ring, [])
      by.get(ring).push(name)
    }
    for (const [ring, names] of by) {
      const n = names.filter(x => !exempt(x, what) && !keeps.has(x))
      if (n.length > 1) conflicts.push(what + ' ' + ring + ': ' + n.join(', '))
    }
  }
  claim(Object.entries(cur), 'anchors')
  claim(markers.map(m => [m.name, [m.x, m.y]]), 'markers')

  const aliasFile = path.join(root, F.aliases)
  const kept = (fs.existsSync(aliasFile) ? json(root, F.aliases).rows || [] : [])
    .flatMap(r => r.twins.filter(t => t.action === 'keep').map(t => ({file: t.file, at: r.from})))
  const scan = [F.html, F.sim].concat(walk(root, 'maps-site/data', [])).filter(f => !ROAD_GEOMETRY.test(f) && fs.existsSync(path.join(root, f)))
  const unresolved = []
  for (const file of scan) {
    const text = read(root, file)
    for (const m of moved) {
      if (!m.from || kept.some(k => k.file === file && same(k.at, m.from))) continue
      const n = count(text, m.from)
      for (let i = 0; i < n; i++) unresolved.push(m.name + ' in ' + file)
    }
  }

  const old = [F.html, F.factions, F.party, F.route].reduce((n, f) => n + count(read(root, f), M.base.Summarch), 0)
  const result = {
    anchor: {unmoved_changed: unmoved, offring_unlisted: offring.length, exception_without_reason: noReason, shared_ring: conflicts.length},
    alias: {unresolved: unresolved.length},
    summarch: {old_literal_pair_count: old}
  }
  const ok = !bad.length && !unmoved && !offring.length && !noReason && !conflicts.length && !unresolved.length && !old
  return {result, ok, detail: bad.concat(offring.map(k => 'off ring: ' + k), conflicts, unresolved.map(u => 'alias: ' + u))}
}

function checkTwice(root, include) {
  const run = () => {
    const c = check(root, include), out = outputs(root, load(root), include)
    return {c, bytes: JSON.stringify([c.result, c.detail, out])}
  }
  const a = run(), b = run()
  if (a.bytes !== b.bytes) { a.c.ok = false; a.c.detail.push('two runs differ') }
  return a.c
}

// ---------------------------------------------------------------- self-test
function selfTest(root) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-rings-'))
  const failed = []
  const ok = (name, v) => { if (!v) failed.push(name) }
  const copy = rel => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), {recursive: true}); fs.cpSync(path.join(root, rel), path.join(tmp, rel), {recursive: true}) }
  const checkAll = (tag, sets) => sets.forEach(s => {
    const c = checkTwice(tmp, s)
    ok(tag + ' --check ' + (s || 'bare') + ': ' + c.detail.join('; '), c.ok)
  })
  try {
    ;[F.html, F.sim, D, F.census, F.rings, F.rulings, 'tools/build-gazetteer.js', 'docs/research/roads-lab/plan/named-ways-pre-a6.json'].forEach(copy)
    write(tmp, null, {manifest: false})
    const first = [F.anchors, F.markers, F.gaz, F.aliases].map(f => read(tmp, f))
    write(tmp, null, {manifest: false})
    ok('a second write changes nothing', [F.anchors, F.markers, F.gaz, F.aliases].every((f, i) => read(tmp, f) === first[i]))
    checkAll('after the bare write', [null])

    const M = load(tmp), snap = f => read(tmp, f)
    const keep = [F.anchors, F.markers, F.traits, F.gaz].map(f => [f, snap(f)])
    const trio = () => {
      const a = json(tmp, F.anchors)
      for (const [n, g] of Object.entries(M.groups)) if (g === 'trio') { a[n].atlasX = M.moves[n][0]; a[n].atlasY = M.moves[n][1] }
      fs.writeFileSync(path.join(tmp, F.anchors), JSON.stringify(a, null, 1))
      execFileSync(process.execPath, [path.join(tmp, 'tools/build-gazetteer.js')], {cwd: tmp, stdio: 'ignore'})
    }
    trio()
    checkAll('trio applied, census held', [null, 'trio'])
    const restore = () => keep.forEach(([f, t]) => fs.writeFileSync(path.join(tmp, f), t))
    restore()

    // the census item's markers (C2) on their rings, 3c unapplied: r040 is claimed by Mūmakon and Paril's old marker
    const addC2 = () => {
      const markers = json(tmp, F.markers), anchors = json(tmp, F.anchors)
      for (const r of M.censusAdded) {
        const old = Object.keys(M.renames).find(n => M.renames[n] === r.name && has(anchors, n)), name = old || r.name
        const c = MARKER_CONV[r.kind === 'double' ? '◉' : '○']
        if (!markers.some(m => m.type === 'Settlements' && m.name === name)) markers.push({type: 'Settlements', name, x: Math.round(r.x + c[0]), y: Math.round(r.y + c[1])})
      }
      fs.writeFileSync(path.join(tmp, F.markers), JSON.stringify(markers, null, 1) + '\n')
      execFileSync(process.execPath, [path.join(tmp, 'tools/build-gazetteer.js')], {cwd: tmp, stdio: 'ignore'})
    }
    addC2()
    checkAll('C2 applied, 3c unapplied', [null])

    // two towns on one ring must fail, the census item's markers present or not
    const c2 = [F.anchors, F.markers].map(f => [f, snap(f)])
    const da = json(tmp, F.anchors), dm = json(tmp, F.markers)
    const at = n => dm.find(m => m.type === 'Settlements' && m.name === n)
    da.Abila.atlasX = da.Maeges.atlasX; da.Abila.atlasY = da.Maeges.atlasY
    at('Abila').x = at('Maeges').x; at('Abila').y = at('Maeges').y
    fs.writeFileSync(path.join(tmp, F.anchors), JSON.stringify(da, null, 1))
    fs.writeFileSync(path.join(tmp, F.markers), JSON.stringify(dm, null, 1) + '\n')
    ok('a ring claimed twice fails', check(tmp, null).result.anchor.shared_ring === 2)
    c2.forEach(([f, t]) => fs.writeFileSync(path.join(tmp, f), t))

    write(tmp, 'census', {manifest: false})
    checkAll('census applied on C2, trio held', [null, 'census', 'trio'])
    restore()

    write(tmp, 'census', {manifest: false})
    checkAll('census applied, trio held', [null, 'census', 'trio'])
    const set = json(tmp, F.townSet)
    ok('town-set@3c lists the census', set.added.length === M.added.length + Object.keys(M.renames).length && set.removed.length === M.removals.length && set.renamed.length === Object.keys(M.renames).length)
    ok('renames reach the traits', Object.keys(M.renames).every(n => !read(tmp, F.traits).includes(n + '"')))
    const half = json(tmp, F.anchors), one = Object.keys(M.groups).find(n => M.groups[n] === 'trio')
    half[one].atlasX = M.moves[one][0]; half[one].atlasY = M.moves[one][1]
    const whole = snap(F.anchors)
    fs.writeFileSync(path.join(tmp, F.anchors), JSON.stringify(half, null, 1))
    ok('a half-applied trio fails --include trio', !check(tmp, 'trio').ok)
    fs.writeFileSync(path.join(tmp, F.anchors), whole)
    trio()
    checkAll('census and trio applied', [null, 'census', 'trio'])

    const a = json(tmp, F.anchors)
    a.Abila.atlasX += 40
    fs.writeFileSync(path.join(tmp, F.anchors), JSON.stringify(a, null, 1))
    const c = check(tmp, null)
    ok('a moved unmoved row fails', !c.ok && c.result.anchor.unmoved_changed === 1 && c.result.anchor.offring_unlisted === 1)
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true})
  }
  failed.forEach(f => console.error('FAIL ' + f))
  console.log(failed.length ? 'self-test failed' : 'self-test passed')
  return failed.length ? 1 : 0
}

// ---------------------------------------------------------------- command line
function main(argv) {
  let mode = null, include = null, root = REPO
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (['--write', '--plan', '--check', '--self-test'].includes(a) && !mode) mode = a.slice(2)
    else if (a === '--include' && ['census', 'trio'].includes(argv[i + 1])) include = argv[++i]
    else if (a === '--root' && argv[i + 1]) root = path.resolve(argv[++i])
    else mode = 'usage', i = argv.length
  }
  if (mode === 'write') { write(root, include); return 0 }
  if (mode === 'plan') { process.stdout.write(JSON.stringify(plan(root, include), null, 1) + '\n'); return 0 }
  if (mode === 'check') {
    const c = checkTwice(root, include)
    process.stdout.write(JSON.stringify(c.result) + '\n')
    c.detail.forEach(d => console.error(d))
    return c.ok ? 0 : 1
  }
  if (mode === 'self-test') return selfTest(root)
  console.error('usage: node tools/anchor-rings.js --write | --plan | --check [--include census|trio] | --self-test  [--root DIR]')
  return 2
}

try { process.exitCode = main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 2 }
