#!/usr/bin/env node
// census-rows.js: writes the census second pass's marker rows (docs/roads/plan.md §1, §4 C1).
// Input docs/roads/{census,rings}.json; the only file it changes is maps-site/data/maps_markers.json.
//
//   node tools/census-rows.js --plan       the would-be maps_markers.json on stdout, the convention line on stderr
//   node tools/census-rows.js --write      apply it
//   node tools/census-rows.js --self-test
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), cp = require('child_process')

const REPO = path.resolve(__dirname, '..')
const MARKERS = 'maps-site/data/maps_markers.json', ANCHORS = 'maps-site/data/city-anchors.json'
const CENSUS = 'docs/roads/census.json', RINGS = 'docs/roads/rings.json'
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const r2 = v => Math.round(v * 100) / 100
const format = v => JSON.stringify(v, null, 1) + '\n'
const save = (file, text) => fs.writeFileSync(file, text)
const need = (ok, msg) => { if (!ok) throw new Error(msg) }
const median = vals => {
  const s = [...vals].sort((a, b) => a - b), h = (s.length - 1) / 2
  return (s[Math.floor(h)] + s[Math.ceil(h)]) / 2
}

// pure: (census, rings, markers text, anchors) -> the new markers text and the convention fields
function plan(census, rings, markersText, anchors) {
  need(census.rings_sha256 === sha(JSON.stringify(rings)), 'census.json rings_sha256 does not match rings.json')
  const markers = JSON.parse(markersText)
  need(format(markers) === markersText, 'maps_markers.json is not in the 1-space format; rewriting it would move unrelated bytes')
  const S = markers.filter(m => m.type === 'Settlements')
  const ringById = new Map(rings.map(g => [g.id, g]))
  const ringOf = r => { const g = ringById.get(r.ring); need(g, r.ring + ': no such ring'); return g }
  const inverse = Object.fromEntries(Object.entries(census.renames).map(([a, b]) => [b, a]))
  const names = r => [...new Set([inverse[r.name] || r.name, r.name])]   // today's data key first
  const named = r => { for (const n of names(r)) { const m = S.find(q => fold(q.name) === fold(n)); if (m) return m } }
  const off = (m, g) => Math.hypot(m.x - g.x, m.y - g.y)
  const rowMarker = r => {
    const g = ringOf(r)
    return S.filter(m => off(m, g) <= 3).sort((a, b) => off(a, g) - off(b, g))[0] || named(r)
  }

  // marker points are per glyph (rulings.json overrides.AN4 clause 2): ○ rows set the census point, ◉ rows their own
  const pointOf = kind => {
    const dx = [], dy = []
    for (const r of census.rings) {
      if (r.marker_act !== 'matched' || r.kind !== kind) continue
      const g = ringOf(r), m = rowMarker(r)
      if (m && off(m, g) <= 3) { dx.push(m.x - g.x); dy.push(m.y - g.y) }
    }
    return {n: dx.length, offset: dx.length ? [r2(median(dx)), r2(median(dy))] : null}
  }
  const single = pointOf('ring'), double = pointOf('double')
  need(single.n, 'no matched ring row has a marker within 3 px: no convention point')
  const offset = single.offset

  const vsA3 = {}
  for (const r of census.rings.filter(r => r.marker_owner === 'a3')) {
    const g = ringOf(r), m = named(r), o = r.kind === 'double' ? double.offset : offset
    need(o, r.ring + ': no matched double-ring row has a marker within 3 px: no ◉ point for ' + r.name)
    vsA3[r.name] = m ? [r2(m.x - g.x - o[0]), r2(m.y - g.y - o[1])] : null
  }

  const added = []
  for (const r of census.rings) {
    if (r.marker_owner === 'census' && (r.marker_act === 'add' || r.marker_act === 'marker-for-anchor')) {
      const g = ringOf(r), have = named(r)
      if (have) { need(off(have, g) <= 3, r.ring + ': a marker named ' + have.name + ' already sits off its ring'); continue }
      let name = r.name
      if (r.marker_act === 'marker-for-anchor') {
        name = names(r).find(n => Object.prototype.hasOwnProperty.call(anchors, n))
        need(name, r.ring + ': no anchor for ' + r.name)
      }
      const row = {type: 'Settlements', x: Math.round(g.x + offset[0]), y: Math.round(g.y + offset[1]), name}
      if (r.marker_act === 'add' || r.minor) row.minor = true
      added.push(row)
    }
    if (r.set_mag) {
      const m = named(r)
      need(m, r.ring + ': no marker to set mag on: ' + r.name)
      m.mag = true
    }
  }
  return {
    text: format(markers.concat(added)),
    convention: {
      convention_source: 'per-axis median of (marker - ring) over ' + single.n + ' matched single-ring rows of ' + CENSUS + ' with a marker within 3 px',
      convention_offset: offset,
      convention_vs_a3_markers: vsA3,
      convention_offset_double: double.offset
    }
  }
}

function run(mode) {
  const read = rel => fs.readFileSync(path.join(REPO, rel), 'utf8'), json = rel => JSON.parse(read(rel))
  const before = read(MARKERS)
  const out = plan(json(CENSUS), json(RINGS).rings, before, json(ANCHORS))
  if (mode === '--plan') process.stdout.write(out.text)
  else if (out.text !== before) save(path.join(REPO, MARKERS), out.text)
  process.stderr.write(JSON.stringify(out.convention) + '\n')
}

// ---------------------------------------------------------------- --self-test
function hashTree(root) {
  const out = {}
  const walk = rel => {
    for (const e of fs.readdirSync(path.join(root, rel), {withFileTypes: true})) {
      const p = path.join(rel, e.name)
      if (e.isDirectory()) walk(p)
      else out[p] = sha(fs.readFileSync(path.join(root, p)))
    }
  }
  walk('')
  return out
}
const changedFiles = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).sort()

function fixture() {
  const ring = (id, x, y, kind) => ({id, x, y, kind: kind || 'ring'})
  const rings = [ring('r1', 100.02, 50), ring('r2', 200.01, 60.02), ring('r3', 300, 70.99), ring('r4', 400.97, 80), ring('r5', 500, 90),
    ring('r6', 600, 95, 'double'), ring('r7', 700, 40), ring('r8', 800, 30, 'double')]
  const row = (id, name, marker_act, marker_owner, set_mag, minor) =>
    ({ring: id, name, kind: rings.find(g => g.id === id).kind, marker_act, marker_owner: marker_owner || 'census', set_mag: !!set_mag, minor: !!minor})
  const census = {
    renames: {'Old Town': 'New Town'}, rings_sha256: sha(JSON.stringify(rings)),
    rings: [row('r1', 'Ash', 'matched'), row('r2', 'Bel', 'matched'), row('r3', 'Cor', 'add', 'census', false, true),
      row('r4', 'New Town', 'marker-for-anchor'), row('r5', 'Dun', 'none', 'a3c'), row('r6', 'Elm', 'matched', 'a3', true), row('r7', 'Fen', 'matched', 'a3'), row('r8', 'Gyr', 'matched')]
  }
  const m = (name, x, y, extra) => ({type: 'Settlements', x, y, name, ...extra})
  const markers = [m('Ash', 99, 50), m('Bel', 199, 60), m('Elm', 640, 95), m('Fen', 712, 42, {minor: true}), m('Dun', 560, 90), m('Gyr', 800, 32)]
  return {census, rings, markers, anchors: {'Old Town': {}}}
}

function selfTest() {
  const fails = [], check = (name, ok) => { if (!ok) fails.push(name) }
  const throws = f => { try { f(); return false } catch (e) { return true } }
  const f = fixture(), text = format(f.markers), out = plan(f.census, f.rings, text, f.anchors), got = JSON.parse(out.text)
  const by = n => got.find(q => q.name === n)
  check('offset', JSON.stringify(out.convention.convention_offset) === '[-1.01,-0.01]')
  check('add row', JSON.stringify(by('Cor')) === '{"type":"Settlements","x":299,"y":71,"name":"Cor","minor":true}')
  check('marker for anchor under the current key', JSON.stringify(by('Old Town')) === '{"type":"Settlements","x":400,"y":80,"name":"Old Town"}' && !by('New Town'))
  check('set_mag adds mag only', JSON.stringify(by('Elm')) === '{"type":"Settlements","x":640,"y":95,"name":"Elm","mag":true}')
  check('other rows untouched', got.length === 8 && f.markers.every((q, i) => q.name === 'Elm' || JSON.stringify(got[i]) === JSON.stringify(q)))
  check('vs a3', JSON.stringify(out.convention.convention_vs_a3_markers) === '{"Elm":[40,-2],"Fen":[13.01,2.01]}' && JSON.stringify(out.convention.convention_offset_double) === '[0,2]')
  check('idempotent', plan(f.census, f.rings, out.text, f.anchors).text === out.text)
  check('refuses a missing anchor', throws(() => plan(f.census, f.rings, text, {})))
  check('refuses stale rings', throws(() => plan(f.census, f.rings.slice(1), text, f.anchors)))
  check('refuses another format', throws(() => plan(f.census, f.rings, JSON.stringify(f.markers), f.anchors)))
  check('refuses a namesake off its ring', throws(() => plan(f.census, f.rings, format(f.markers.concat({type: 'Settlements', x: 1, y: 1, name: 'Cor'})), f.anchors)))

  // the real inputs, in a scratch copy: --write touches the markers file alone and --plan writes nothing
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'census-rows-'))
  try {
    const script = path.join(dir, 'tools', path.basename(__filename))
    fs.mkdirSync(path.join(dir, 'tools'))
    fs.copyFileSync(__filename, script)
    for (const rel of ['docs/roads', 'maps-site/data']) fs.cpSync(path.join(REPO, rel), path.join(dir, rel), {recursive: true})
    const go = mode => cp.spawnSync(process.execPath, [script, mode], {encoding: 'utf8', maxBuffer: 1 << 26})
    const real = () => JSON.stringify([hashTree(path.join(REPO, 'maps-site/data')), hashTree(path.join(REPO, 'docs/roads'))])
    const realBefore = real(), t0 = hashTree(dir)
    const planned = go('--plan')
    check('--plan exits 0', planned.status === 0)
    check('--plan writes no file', changedFiles(t0, hashTree(dir)).length === 0)
    const written = go('--write'), diff = changedFiles(t0, hashTree(dir))
    check('--write exits 0', written.status === 0)
    check('--write changes no file but ' + MARKERS, diff.every(p => p.split(path.sep).join('/') === MARKERS))
    check('--write writes the --plan bytes', fs.readFileSync(path.join(dir, MARKERS), 'utf8') === planned.stdout)
    check('second --plan is a fixed point', go('--plan').stdout === planned.stdout)
    check('the repo is unchanged', real() === realBefore)
  } finally { fs.rmSync(dir, {recursive: true, force: true}) }

  process.stdout.write(JSON.stringify({mode: 'self-test', pass: fails.length === 0, failing: fails}) + '\n')
  if (fails.length) process.exitCode = 1
}

const mode = process.argv[2]
if (process.argv.length !== 3 || !['--plan', '--write', '--self-test'].includes(mode)) {
  process.stderr.write('usage: node tools/census-rows.js --plan | --write | --self-test\n')
  process.exitCode = 2
} else if (mode === '--self-test') selfTest()
else try { run(mode) } catch (e) { process.stderr.write('census-rows: ' + e.message + '\n'); process.exitCode = 1 }
