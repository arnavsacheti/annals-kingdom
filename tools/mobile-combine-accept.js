#!/usr/bin/env node
// Builds a lane review's combined acceptance from its units' accept files (docs/mobile/README.md, "Lane reviews").
// Each unit's checks were written against its own baseline, so on the lane's final tree:
//  - a later unit's check on an overlapping key (the same key, or one under the other), or a later declared change key
//    covering it, replaces an earlier check;
//  - a check whose reference was captured on another browser is re-pointed at --baseline, --bridge or an --equiv
//    reference when that holds the same app file (same sha) on the review's browser; otherwise, or when its screenshots are gone, it cannot be scored
//    and is dropped (listed under combined.dropped with the reason, never silently);
//  - a value pinned by a unit measured on another browser is kept only if it still holds on --bridge, the same tree
//    recaptured on the review's browser (failing there is a measurement shift, not a lane change);
//  - desktop identity is scored once for the whole lane: every desktop/desktop2x shot <= 0.005 against --baseline, which
//    must be a capture on the review capture's browser (a lane whose first unit changed the desktop on purpose starts
//    its baseline after that unit).
// usage: node tools/mobile-combine-accept.js --unit review-<slug> --baseline <ref> [--bridge <ref>] [--equiv <ref>]... --capture <capture.json> --out <file> <accept files in lane order>
//        node tools/mobile-combine-accept.js --self-test
'use strict'
const fs = require('fs'), path = require('path'), os = require('os')
const GATES = ['UG1', 'UG2', 'UG3', 'UG4', 'UG5', 'UG6', 'UG7', 'UG8', 'UG9', 'UG10', 'UG11']
const DESK = ['desktop', 'desktop2x']
const globMatch = (pat, p) => { const a = pat.split('.'), b = p.split('.'); if (b.length < a.length) return false; return a.every((s, i) => s === '*' || s === b[i]) }
const isObj = v => v && typeof v === 'object' && !Array.isArray(v)
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'))

function combine({root, unit, baseline, capture, files, bridge, equiv, staleEval}) {
  const overlap = (x, y) => x === y || x.startsWith(y + '.') || y.startsWith(x + '.')
  const refFile = r => r === 'B0' ? path.join(root, 'docs/mobile/baseline.json') : path.join(root, 'docs/mobile/captures', r + '.json')
  const refCache = {}
  const ref = r => { if (!(r in refCache)) { try { refCache[r] = readJSON(refFile(r)) } catch (e) { refCache[r] = null } } return refCache[r] }
  const cap = readJSON(path.isAbsolute(capture) ? capture : path.join(root, capture))
  const browser = (cap.meta || {}).browser || null
  const base = ref(baseline)
  if (!base) throw new Error('the starting reference ' + baseline + ' is missing (' + refFile(baseline) + ')')
  if ((base.meta || {}).browser !== browser) throw new Error('the starting reference ' + baseline + ' was captured on ' + (base.meta || {}).browser + ', the review capture on ' + browser)
  const accs = files.map(f => ({f, a: readJSON(path.isAbsolute(f) ? f : path.join(root, f))}))
  const uniq = xs => xs.filter((x, i) => xs.indexOf(x) === i)
  const out = {unit, baseline, profiles: [], gates: [], declared_change_keys: [], declared_first_view_growth: {bytes: 0, requests: 0},
    declared_clock_lines: [], mask: [], strings: [], files_touched: [], checks: [], waive: {}, clock: 'virtual'}
  for (const {a} of accs) {
    out.profiles.push(...(a.profiles || [])); out.gates.push(...(a.gates || [])); out.declared_change_keys.push(...(a.declared_change_keys || []))
    out.declared_clock_lines.push(...(a.declared_clock_lines || [])); out.mask.push(...(a.mask || [])); out.strings.push(...(a.strings || []))
    out.files_touched.push(...(a.files_touched || []))
    const g = a.declared_first_view_growth || {}; out.declared_first_view_growth.bytes += g.bytes || 0; out.declared_first_view_growth.requests += g.requests || 0
  }
  out.profiles = uniq(out.profiles); out.gates = GATES.filter(g => out.gates.includes(g)); out.declared_change_keys = uniq(out.declared_change_keys); out.files_touched = uniq(out.files_touched)
  for (const {a} of accs) for (const [g, why] of Object.entries(isObj(a.waive) ? a.waive : {})) if (!out.gates.includes(g) && !(g in out.waive)) out.waive[g] = why
  const dropped = []
  const unitBrowser = a => { const u = ref(a.unit), b = a.baseline && ref(a.baseline); return ((u || b || {}).meta || {}).browser || null }
  const stale = []   // value pins from units measured on another browser, checked on the bridge below
  const shotsGone = (r, key) => {   // a shot_diff check needs the reference's screenshot files
    const m = key.match(/^(atlas|sim)\.([A-Za-z0-9_]+)\.shot_diff(?:\.(.+))?$/); if (!m) return false
    const sh = ((((ref(r) || {})[m[1]] || {})[m[2]] || {}).shots) || {}
    const names = m[3] ? [m[3]] : Object.keys(sh)
    return !names.length || names.some(n => !sh[n] || !sh[n].path || !fs.existsSync(path.join(root, sh[n].path)))
  }
  accs.forEach(({f, a}, i) => {
    for (const c of a.checks || []) {
      if (/^meta\.[a-z_]+_sha$/.test(c.key)) { dropped.push({from: f, key: c.key, why: 'a pin of that unit\'s own tree (the review checks the tree against state.json app_sha instead)'}); continue }
      const later = accs.slice(i + 1).find(({a: b}) => (b.checks || []).some(d => overlap(d.key, c.key)) || (b.declared_change_keys || []).some(d => globMatch(d, c.key)))
      if (later) { dropped.push({from: f, key: c.key, why: 'replaced by ' + later.f}); continue }
      const r = c.ref || (/\.(shot_diff|metrics)(\.|$)/.test(c.key) ? 'B0' : null)   // the capture tool's own default
      let k = c
      if (r) {
        const R = ref(r)
        if (!R) { dropped.push({from: f, key: c.key, why: 'reference ' + r + ' missing'}); continue }
        if ((R.meta || {}).browser !== browser) {
          const sk = c.key.startsWith('sim.') ? 'index_sha' : 'atlas_sha', same = [baseline, bridge, ...(equiv || [])].filter(Boolean).find(n => { const C = ref(n); return C && (C.meta || {}).browser === browser && (C.meta || {})[sk] && (C.meta || {})[sk] === (R.meta || {})[sk] && !shotsGone(n, c.key) })
          if (!same) { dropped.push({from: f, key: c.key, why: 'reference ' + r + ' captured on ' + (R.meta || {}).browser + ', the review on ' + browser + ', and no same-browser reference holds that tree'}); continue }
          k = {...c, ref: same, note: 'reference ' + r + ' re-pointed at ' + same + ' (the same ' + (sk === 'atlas_sha' ? 'maps-site/index.html' : 'index.html') + ' on ' + browser + ')'}
        } else if (shotsGone(r, c.key)) { dropped.push({from: f, key: c.key, why: 'reference ' + r + ' screenshots missing'}); continue }
      }
      if (!r && unitBrowser(a) !== browser) stale.push({f, c: k})
      out.checks.push(k)
    }
  })
  if (stale.length) {
    const B = bridge && ref(bridge)
    if (!B || (B.meta || {}).browser !== browser) throw new Error(stale.length + ' value check(s) come from units measured on another browser: give --bridge, a capture on ' + browser + ' of a tree those units had finished')
    const bad = staleEval(stale.map(x => x.c), bridge)
    for (const {f, c} of stale) if (bad.has(c.key)) { out.checks = out.checks.filter(x => x !== c); dropped.push({from: f, key: c.key, why: 'fails on ' + bridge + ', the same tree recaptured on ' + browser + ' (a measurement shift, not a lane change)'}) }
  }
  let inv = 0
  const invRef = baseline
  for (const s of ['atlas', 'sim']) for (const p of DESK) {
    if (!out.profiles.includes(p) || !cap[s] || !cap[s][p]) continue
    for (const n of Object.keys(cap[s][p].shots || {})) {
      const key = s + '.' + p + '.shot_diff.' + n
      out.checks = out.checks.filter(c => { if (c.key !== key || (c.ref || 'B0') !== invRef || !(c.value <= 0.005)) return true; dropped.push({from: '(kept check)', key, why: 'the same as the lane invariant against ' + invRef}); return false })
      out.checks.push({key, op: '<=', value: 0.005, ref: invRef, note: 'lane invariant: desktop identity since ' + invRef}); inv++
    }
  }
  out.combined = {from: files, browser, bridge: bridge || null, equiv: equiv || [], desktop_identity_since: invRef, stale_checked: stale.length, dropped, invariants: inv}
  return out
}

function selfTest() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mca-')), w = (f, o) => { fs.mkdirSync(path.dirname(path.join(t, f)), {recursive: true}); fs.writeFileSync(path.join(t, f), typeof o === 'string' ? o : JSON.stringify(o)) }
  const shots = d => ({'1-contents': {path: 'docs/mobile/shots/' + d + '/a.png'}})
  w('docs/mobile/shots/S/a.png', 'x'); w('docs/mobile/shots/C/a.png', 'x')
  w('docs/mobile/baseline.json', {meta: {browser: 'old'}, atlas: {desktop: {shots: shots('gone')}}})
  w('docs/mobile/captures/S.json', {meta: {browser: 'new', atlas_sha: 'start'}, atlas: {desktop: {shots: shots('S')}, iphone13: {shots: shots('S')}}})
  w('docs/mobile/captures/OLD0.json', {meta: {browser: 'old', atlas_sha: 'start'}})
  w('docs/mobile/captures/OLD.json', {meta: {browser: 'old'}, atlas: {desktop: {shots: shots('gone')}}})
  w('docs/mobile/captures/U1.json', {meta: {browser: 'old'}}); w('docs/mobile/captures/U2.json', {meta: {browser: 'new'}}); w('docs/mobile/captures/BR.json', {meta: {browser: 'new'}})
  w('docs/mobile/captures/C.json', {meta: {browser: 'new'}, atlas: {desktop: {shots: shots('C')}, iphone13: {shots: {}}}})
  w('u1.json', {unit: 'U1', profiles: ['iphone13', 'desktop'], gates: ['UG1', 'UG3'], waive: {UG2: 'not this unit at all'}, declared_first_view_growth: {bytes: 100, requests: 1},
    checks: [{key: 'atlas.iphone13.header_h', op: '==', value: 116}, {key: 'atlas.iphone13.hover', op: '==', value: 32}, {key: 'atlas.desktop.shot_diff.1-contents', op: '<=', value: 0.005, ref: 'OLD'},
      {key: 'atlas.iphone13.x', op: '==', ref: 'OLD'}, {key: 'atlas.iphone13.z', op: '==', ref: 'OLD0'}, {key: 'atlas.iphone13.shot_diff.2-view', op: '<=', value: 0.2}, {key: 'atlas.iphone13.keep', op: '>=', value: 3}, {key: 'atlas.iphone13.hold', op: '==', value: 1}, {key: 'meta.atlas_sha', op: '==', value: 'u1tree'}]})
  w('u2.json', {unit: 'U2', profiles: ['iphone13', 'pixel7'], gates: ['UG2', 'UG3'], declared_change_keys: ['atlas.*.hover'], declared_first_view_growth: {bytes: 50},
    checks: [{key: 'atlas.iphone13.header_h', op: '==', value: 50}, {key: 'atlas.iphone13.y', op: '==', ref: 'S'}, {key: 'atlas.iphone13.shot_diff', op: '<=', value: 0.005, ref: 'S'}]})
  const ev = (cs, b) => b === 'BR' && cs.length === 2 ? new Set(['atlas.iphone13.keep']) : new Set(cs.map(c => c.key))
  const o = combine({root: t, unit: 'review-x', baseline: 'S', bridge: 'BR', staleEval: ev, capture: 'docs/mobile/captures/C.json', files: ['u1.json', 'u2.json']})
  const keys = o.checks.map(c => c.key + '=' + (c.value === undefined ? c.ref : c.value)), want = ['atlas.iphone13.z=S', 'atlas.iphone13.hold=1', 'atlas.iphone13.header_h=50', 'atlas.iphone13.y=S', 'atlas.iphone13.shot_diff=0.005', 'atlas.desktop.shot_diff.1-contents=0.005']
  const ok = [
    ['checks', JSON.stringify(keys) === JSON.stringify(want)],
    ['profiles', JSON.stringify(o.profiles) === '["iphone13","desktop","pixel7"]'],
    ['gates', JSON.stringify(o.gates) === '["UG1","UG2","UG3"]'], ['waive', Object.keys(o.waive).length === 0],
    ['growth', o.declared_first_view_growth.bytes === 150 && o.declared_first_view_growth.requests === 1],
    ['dropped', o.combined.dropped.length === 7 && o.combined.dropped.some(d => d.key === 'meta.atlas_sha' && /own tree/.test(d.why)) && o.combined.dropped.some(d => d.key === 'atlas.iphone13.keep' && /measurement shift/.test(d.why)) && o.combined.dropped.some(d => /captured on old/.test(d.why)) && o.combined.dropped.some(d => /replaced by u2/.test(d.why))],
    ['re-pointed', o.checks[0].ref === 'S' && /re-pointed at S/.test(o.checks[0].note)],
    ['identity since baseline', o.checks[o.checks.length - 1].ref === 'S' && o.combined.desktop_identity_since === 'S'],
    ['overlap', !o.checks.some(c => c.key === 'atlas.iphone13.shot_diff.2-view') && o.checks.some(c => c.key === 'atlas.iphone13.shot_diff')],
    ['bridge required', (() => { try { combine({root: t, unit: 'r', baseline: 'S', staleEval: ev, capture: 'docs/mobile/captures/C.json', files: ['u1.json']}); return false } catch (e) { return /--bridge/.test(e.message) } })()],
    ['stale base refused', (() => { try { combine({root: t, unit: 'r', baseline: 'OLD', capture: 'docs/mobile/captures/C.json', files: ['u1.json']}); return false } catch (e) { return /captured on old/.test(e.message) } })()]]
  fs.rmSync(t, {recursive: true, force: true})
  const bad = ok.filter(x => !x[1]).map(x => x[0])
  console.log(JSON.stringify({self_test: bad.length ? 'fail' : 'pass', failed: bad}))
  process.exit(bad.length ? 1 : 0)
}

if (require.main === module) {
  const argv = process.argv.slice(2)
  if (argv.includes('--self-test')) selfTest()
  const o = {files: []}
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--equiv') (o.equiv = o.equiv || []).push(argv[++i]); else if (['--unit', '--baseline', '--bridge', '--capture', '--out', '--root'].includes(a)) o[a.slice(2)] = argv[++i]; else o.files.push(a) }
  if (!o.unit || !o.baseline || !o.capture || !o.out || !o.files.length) { console.error('usage: --unit U --baseline REF --capture CAP --out FILE <accept files in lane order>'); process.exit(2) }
  const root = path.resolve(o.root || process.cwd())
  const staleEval = (checks, bridge) => {   // score the pins on the bridge capture with the capture tool itself
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mca-')), af = path.join(t, 'bridge.accept.json'), cf = path.join(root, 'docs/mobile/captures', bridge + '.json')
    const profiles = [...new Set(checks.map(c => c.key.split('.')[1]))]
    fs.writeFileSync(af, JSON.stringify({unit: 'bridge-' + bridge, baseline: bridge, profiles, gates: [], waive: Object.fromEntries(GATES.map(g => [g, 'bridge scoring of pinned values only'])), checks, clock: 'virtual'}))
    const r = require('child_process').spawnSync(process.execPath, [path.join(root, 'tools/mobile-capture.js'), '--accept', af, '--capture', cf, '--allow-stale'], {cwd: root, encoding: 'utf8', maxBuffer: 1 << 28})
    fs.rmSync(t, {recursive: true, force: true})
    let j; try { j = JSON.parse(r.stdout) } catch (e) { throw new Error('bridge scoring did not parse (exit ' + r.status + '): ' + String(r.stderr || r.stdout).slice(-400)) }
    return new Set((j.failing || []).map(x => x.key))
  }
  let r
  try { r = combine({root, unit: o.unit, baseline: o.baseline, capture: o.capture, files: o.files, bridge: o.bridge, equiv: o.equiv, staleEval}) } catch (e) { console.error(e.message); process.exit(2) }
  fs.writeFileSync(path.isAbsolute(o.out) ? o.out : path.join(root, o.out), JSON.stringify(r, null, 2) + '\n')
  console.log(JSON.stringify({out: o.out, checks: r.checks.length, dropped: r.combined.dropped.length, invariants: r.combined.invariants, gates: r.gates.length, declared: r.declared_change_keys.length}))
}
module.exports = {combine}
