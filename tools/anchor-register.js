#!/usr/bin/env node
// anchor-register.js — the two DM charts' placement record (Anchor 4): maps-site/data/city-registration.json.
//   --write | --check | --self-test   [--root DIR]
// Derives no geometry: every number is in docs/anchor/measure/anchor-4-rows.json (central, docs/anchor/data/register-rows.js).
// The record is copied as JSON.stringify(rows.record, null, 1) + '\n' after the rows are cross-checked against the owner's
// pick and Summarch placement, the held re-fit, the city anchors and the sha256 of every input they were derived from; any
// mismatch refuses (exit 2).
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto')
const {execFileSync} = require('child_process')

const REPO = path.resolve(__dirname, '..')
const F = {
  rows: 'docs/anchor/measure/anchor-4-rows.json', owner: 'docs/anchor/owner-answers.json',
  fit: 'docs/anchor/measure/epeshu-fit-at-pick.json', anchors: 'maps-site/data/city-anchors.json',
  html: 'maps-site/index.html', out: 'maps-site/data/city-registration.json'
}
const EPESHU = 'Epēshu', SUMMARCH = 'Summarch', S_RANGE = [0.6, 1.0], EPS = 1e-6
const NS = 'anchor-register'

const sha = buf => crypto.createHash('sha256').update(buf).digest('hex')
const readB = (root, rel) => { try { return fs.readFileSync(path.join(root, rel)) } catch (e) { return null } }
const readJ = (root, rel) => { const b = readB(root, rel); if (b === null) return null; try { return JSON.parse(b.toString('utf8')) } catch (e) { return null } }
const num = v => typeof v === 'number' && isFinite(v)
const near = (a, b) => num(a) && num(b) && Math.abs(a - b) <= EPS
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)

// the rows, cross-checked; problems[] empty iff the record may be written
function render(root) {
  const problems = [], bad = m => problems.push(m)
  const rows = readJ(root, F.rows), owner = readJ(root, F.owner), fit = readJ(root, F.fit), anchors = readJ(root, F.anchors)
  const res = {inputs_stale: 0, cross_mismatch: 0, record_invalid: 0}
  const cross = m => { res.cross_mismatch++; bad(m) }, invalid = m => { res.record_invalid++; bad(m) }
  if (!rows || !isObj(rows.record) || !isObj(rows.inputs)) { bad(F.rows + ' missing or without record/inputs'); res.record_invalid++; return {problems, res, text: null} }
  if (!owner) cross(F.owner + ' missing or unreadable')
  if (!fit) cross(F.fit + ' missing or unreadable')
  if (!anchors) cross(F.anchors + ' missing or unreadable')

  // every file the rows were derived from, unchanged since (a stale input means the rows must be re-derived centrally)
  for (const rel of [F.owner, F.fit, F.anchors]) if (!Object.prototype.hasOwnProperty.call(rows.inputs, rel)) cross('rows.inputs does not list ' + rel)
  for (const [rel, want] of Object.entries(rows.inputs).sort()) {
    const b = rel.split(/[\\/]/).includes('..') || path.isAbsolute(rel) ? null : readB(root, rel)
    if (b === null || sha(b) !== want) { res.inputs_stale++; bad('stale input ' + rel + (b === null ? ' (missing)' : ' (sha256 ' + sha(b).slice(0, 12) + ', rows ' + String(want).slice(0, 12) + ')')) }
  }

  const charts = rows.record.charts
  if (!isObj(charts)) { invalid('record.charts missing'); return {problems, res, text: null} }
  for (const [k, c] of Object.entries(charts)) {
    if (!isObj(c) || !num(c.dx) || !num(c.dy) || !num(c.s) || c.s <= 0) invalid(k + ': dx, dy, s must be finite numbers, s > 0')
  }
  const e = charts[EPESHU], m = charts[SUMMARCH]
  if (!isObj(e)) invalid('record.charts has no ' + EPESHU)
  if (!isObj(m)) invalid('record.charts has no ' + SUMMARCH)

  // Epēshu: s = the owner's pick = the held re-fit's s; (dx, dy) = the re-fit centre; the centre held on the printed ring (AN9)
  const pick = owner && owner.epeshu_scale_pick && owner.epeshu_scale_pick.s
  if (owner && !(num(pick) && pick >= S_RANGE[0] - EPS && pick <= S_RANGE[1] + EPS)) cross('owner-answers epeshu_scale_pick.s missing or out of range')
  if (fit && !(near(fit.s, pick))) cross('epeshu-fit-at-pick s ' + (fit && fit.s) + ' != the owner pick ' + pick)
  if (fit && fit.edge_hit !== false) cross('epeshu-fit-at-pick edge_hit is not false')
  if (isObj(e) && owner && !near(e.s, pick)) cross(EPESHU + ' s ' + e.s + ' != the owner pick ' + pick)
  const ctr = fit && Array.isArray(fit.centre) ? fit.centre : null
  if (fit && !(ctr && ctr.length === 2 && num(ctr[0]) && num(ctr[1]))) cross('epeshu-fit-at-pick centre missing')
  if (isObj(e) && ctr && !(near(e.dx, ctr[0]) && near(e.dy, ctr[1]))) cross(EPESHU + ' dx, dy ' + [e.dx, e.dy] + ' != the re-fit centre ' + ctr)
  const a = anchors && anchors[EPESHU]
  if (anchors && !(isObj(a) && num(a.atlasX) && num(a.atlasY))) cross(F.anchors + ' has no ' + EPESHU + ' anchor')
  const dec = isObj(rows.decisions) ? rows.decisions : {}, de = dec[EPESHU + '.dx,dy']
  if (isObj(de) && isObj(a) && Array.isArray(de.anchor) && !(near(de.anchor[0], a.atlasX) && near(de.anchor[1], a.atlasY))) cross('rows were derived at anchor ' + de.anchor + ', ' + F.anchors + ' holds ' + [a.atlasX, a.atlasY])
  const hold = fit && fit.ring_hold
  if (isObj(e) && isObj(a) && isObj(hold) && Array.isArray(hold.ring) && num(hold.r)) {
    const d = Math.hypot(a.atlasX + e.dx - hold.ring[0], a.atlasY + e.dy - hold.ring[1])
    if (d > hold.r + EPS) cross(EPESHU + ' placed ' + d.toFixed(4) + ' atlas px from its printed ring (hold radius ' + hold.r + ')')
  }
  if (isObj(e)) {
    const pc = typeof e.clip === 'string' && /^polygon\((.*)\)$/.exec(e.clip)
    const pts = pc ? pc[1].split(',').map(p => p.trim().split(/\s+/)) : []
    if (!pc || pts.length < 3 || !pts.every(p => p.length === 2 && p.every(v => /%$/.test(v) && +v.slice(0, -1) >= 0 && +v.slice(0, -1) <= 100))) invalid(EPESHU + ' clip is not a percent polygon() inside its box')
    const f = e.seaFill
    if (!isObj(f) || !Array.isArray(f.box) || f.box.length !== 4 || !f.box.every(num) || !(f.box[2] > f.box[0] && f.box[3] > f.box[1]) ||
      !Array.isArray(f.rgb) || f.rgb.length !== 3 || !f.rgb.every(v => Number.isInteger(v) && v >= 0 && v <= 255) ||
      typeof f.d !== 'string' || !/^M[-\d.eLZM ]+$/.test(f.d)) invalid(EPESHU + ' seaFill must be {box: [x0,y0,x1,y1], rgb: [r,g,b], d: an SVG path}')
  }

  // Summarch: on its ring since Anchor 3; the owner's placement only (owner answer summarch_placement, rulings.json overrides.AN7):
  // a whole-pixel translation at s 1, no clip or fill
  if (isObj(m) && (m.s !== 1 || m.clip !== undefined || m.seaFill !== undefined)) invalid(SUMMARCH + ' holds the owner placement only (s 1, no clip, no seaFill)')
  const sp = owner && owner.summarch_placement
  if (owner && !(isObj(sp) && sp.s === 1 && Number.isInteger(sp.dx) && Number.isInteger(sp.dy))) cross('owner-answers summarch_placement missing, or not s 1 with whole-pixel dx, dy')
  else if (isObj(m) && isObj(sp) && !(near(m.dx, sp.dx) && near(m.dy, sp.dy))) cross(SUMMARCH + ' dx, dy ' + [m.dx, m.dy] + ' != the owner placement ' + [sp.dx, sp.dy])
  const ds = dec[SUMMARCH], html = readB(root, F.html)
  if (isObj(ds) && Array.isArray(ds.anchor) && html !== null) {
    const lit = /CITY_ANCHORS\['Summarch'\]=\{atlasX:([-\d.]+),atlasY:([-\d.]+)/.exec(html.toString('utf8'))
    if (!lit || !(near(+lit[1], ds.anchor[0]) && near(+lit[2], ds.anchor[1]))) cross('rows were derived at Summarch ' + ds.anchor + ', ' + F.html + ' holds ' + (lit ? [lit[1], lit[2]] : 'no literal'))
  }
  return {problems, res, text: JSON.stringify(rows.record, null, 1) + '\n'}
}

function write(root, opt) {
  const r = render(root)
  if (r.problems.length) { if (!opt || !opt.quiet) r.problems.forEach(p => console.error('refused: ' + p)); return 2 }
  fs.writeFileSync(path.join(root, F.out), r.text)
  if (!opt || opt.manifest !== false) execFileSync(process.execPath, [path.join(REPO, 'tools/build-offline-manifest.js'), '--atlas', '--root', root], {cwd: root, stdio: ['ignore', 2, 2]})
  return 0
}

// the second run renders a copy of every input in a mktemp -d directory, so the repo is never written
function check(root, opt) {
  const r = render(root), res = Object.assign({}, r.res), detail = r.problems.slice()
  const cur = readB(root, F.out)
  res.record_current = r.text !== null && cur !== null && cur.toString('utf8') === r.text ? 1 : 0
  if (!res.record_current) detail.push(F.out + (cur === null ? ' missing' : ' is not the current record; run --write'))
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-register-check-'))
  try {
    const rows = readJ(root, F.rows), rels = new Set([F.rows, F.owner, F.fit, F.anchors, F.html].concat(rows && isObj(rows.inputs) ? Object.keys(rows.inputs) : []))
    for (const rel of rels) { const b = readB(root, rel); if (b === null || rel.split(/[\\/]/).includes('..') || path.isAbsolute(rel)) continue; fs.mkdirSync(path.dirname(path.join(tmp, rel)), {recursive: true}); fs.writeFileSync(path.join(tmp, rel), b) }
    const w = r.problems.length ? 2 : write(tmp, {manifest: false, quiet: true}), again = readB(tmp, F.out)
    res.two_runs_differ = w === 0 && again !== null && again.toString('utf8') === r.text ? 0 : 1
    if (res.two_runs_differ) detail.push('two runs differ')
  } finally { fs.rmSync(tmp, {recursive: true, force: true}) }
  if (!opt || opt.manifest !== false) {
    let mc = 1
    try { execFileSync(process.execPath, [path.join(REPO, 'tools/build-offline-manifest.js'), '--atlas', '--check', '--root', root], {stdio: 'ignore'}) } catch (e) { mc = 0 }
    res.manifest_current = mc   // reported, not gated: the manifest lists every served file, not only this record
  }
  const ok = !detail.length && res.record_current === 1 && res.two_runs_differ === 0
  return {ok, result: {[NS]: res}, detail}
}

// ---------------------------------------------------------------- self-test
function selfTest(root) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-register-'))
  const failed = [], ok = (name, v) => { if (!v) failed.push(name) }, Q = {manifest: false, quiet: true}
  const put = (rel, b) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), {recursive: true}); fs.writeFileSync(path.join(tmp, rel), b) }
  try {
    const rows = readJ(root, F.rows)
    if (!rows || !isObj(rows.inputs)) throw new Error(F.rows + ' unreadable')
    const rels = [...new Set([F.rows, F.owner, F.fit, F.anchors, F.html].concat(Object.keys(rows.inputs)))]
    rels.forEach(rel => { const b = readB(root, rel); if (b !== null) put(rel, b) })
    const snap = rel => readB(tmp, rel), restore = (rel, b) => put(rel, b)
    const want = JSON.stringify(rows.record, null, 1) + '\n'

    ok('--write on a clean copy exits 0', write(tmp, Q) === 0)
    ok('the record is JSON.stringify(rows.record, null, 1) + newline', (snap(F.out) || '').toString('utf8') === want)
    const first = snap(F.out)
    ok('a second --write changes nothing', write(tmp, Q) === 0 && Buffer.compare(first, snap(F.out)) === 0)
    let c = check(tmp, {manifest: false})
    ok('--check passes after --write: ' + c.detail.join('; '), c.ok && c.result[NS].record_current === 1 && c.result[NS].two_runs_differ === 0)

    const refuses = (tag, rel, edit) => {
      const keep = snap(rel), out = snap(F.out)
      put(rel, edit(keep))
      put(F.out, 'stale\n')
      ok(tag + ': --write refuses (exit 2) and writes nothing', write(tmp, Q) === 2 && snap(F.out).toString('utf8') === 'stale\n')
      ok(tag + ': --check fails', !check(tmp, {manifest: false}).ok)
      restore(rel, keep); restore(F.out, out)
    }
    const editJ = (fn, rel) => b => { const o = JSON.parse(b.toString('utf8')); fn(o); return JSON.stringify(o, null, 1) + '\n' }
    refuses('a changed owner pick', F.owner, editJ(o => { o.epeshu_scale_pick.s = 0.75 }))
    refuses('a changed re-fit centre', F.fit, editJ(o => { o.centre = [-3, 12] }))
    refuses('a moved Epēshu anchor', F.anchors, editJ(o => { o[EPESHU].atlasX += 2 }))
    refuses('a record whose s is not the pick', F.rows, editJ(o => { o.record.charts[EPESHU].s = 0.7 }))
    refuses('a record off the re-fit centre', F.rows, editJ(o => { o.record.charts[EPESHU].dx = 3 }))
    refuses('a record without a sea fill', F.rows, editJ(o => { delete o.record.charts[EPESHU].seaFill }))
    refuses('a Summarch record with a scale', F.rows, editJ(o => { o.record.charts[SUMMARCH].s = 0.9 }))
    refuses('a Summarch record with a clip', F.rows, editJ(o => { o.record.charts[SUMMARCH].clip = 'polygon(0% 0%, 100% 0%, 0% 100%)' }))
    refuses('a Summarch record off the owner placement', F.rows, editJ(o => { o.record.charts[SUMMARCH].dy += 1 }))
    refuses('a Summarch owner answer with a scale', F.owner, editJ(o => { o.summarch_placement.s = 0.9 }))
    refuses('a changed Summarch owner answer', F.owner, editJ(o => { o.summarch_placement.dy -= 1 }))
    refuses('a stale input sha', F.rows, editJ(o => { o.inputs[F.fit] = '0'.repeat(64) }))
    const lit = Object.keys(rows.inputs).find(rel => /\.jpg$/.test(rel))
    if (lit) refuses('a changed chart image', lit, b => Buffer.concat([b, Buffer.from([0])]))
    refuses('a moved Summarch literal', F.html, b => Buffer.from(b.toString('utf8').replace("CITY_ANCHORS['Summarch']={atlasX:542", "CITY_ANCHORS['Summarch']={atlasX:543")))

    put(F.out, first.toString('utf8').replace('"dx": -1', '"dx": -2'))
    c = check(tmp, {manifest: false})
    ok('a hand-edited record fails --check', !c.ok && c.result[NS].record_current === 0)
    fs.rmSync(path.join(tmp, F.out))
    ok('a missing record fails --check', !check(tmp, {manifest: false}).ok)
    ok('--write restores it', write(tmp, Q) === 0 && Buffer.compare(first, snap(F.out)) === 0)
  } catch (e) {
    failed.push('crashed: ' + e.message)
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true})
  }
  failed.forEach(f => console.error('FAIL ' + f))
  console.log(failed.length ? 'self-test failed' : 'self-test passed')
  return failed.length ? 1 : 0
}

// ---------------------------------------------------------------- command line
function main(argv) {
  let mode = null, root = REPO
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (['--write', '--check', '--self-test'].includes(a) && !mode) mode = a.slice(2)
    else if (a === '--root' && argv[i + 1]) root = path.resolve(argv[++i])
    else mode = 'usage', i = argv.length
  }
  if (mode === 'write') return write(root)
  if (mode === 'check') {
    const c = check(root)
    process.stdout.write(JSON.stringify(c.result) + '\n')
    c.detail.forEach(d => console.error(d))
    return c.ok ? 0 : 1
  }
  if (mode === 'self-test') return selfTest(root)
  console.error('usage: node tools/anchor-register.js --write | --check | --self-test  [--root DIR]')
  return 2
}

try { process.exitCode = main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 2 }
