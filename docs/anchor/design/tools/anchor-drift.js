#!/usr/bin/env node
// tools/anchor-drift.js — the anchor track's drift tool (docs/anchor/plan/plan.md §2.1, §2.2, §2.4, §2.5).
// Staged at docs/anchor/design/tools/ until Anchor 0 copies it byte for byte to tools/; --repo defaults to the nearest
// ancestor of this file that holds POLISH.md and maps-site/, so the same bytes work staged and installed.
// JSON-line commands print {"ok":true,...fields,"len":N,"sum":H} (N and H = length and FNV-1a 32 of the key-sorted JSON
// of the fields, as tools/mobile-tree.js prints them) or {"ok":false,"error":"..."} with exit 1. Usage errors exit 2.
// --hold, --install-window and --plan-preview exit 0 whenever they could read (the verdict is a field); --staged and
// --score exit 1 on a failing verdict; --lint-accept and --score print what tools/mobile-capture.js prints.
// Only restore writes the repo; snapshot writes only under --snap; --self-test works in temp dirs only.
'use strict'
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), cp = require('child_process'), zlib = require('zlib')

const USAGE = [
  'usage: node tools/anchor-drift.js --hold [--item ID] [--repo DIR]',
  '       node tools/anchor-drift.js --staged [--repo DIR]',
  '       node tools/anchor-drift.js --install-window [--idle-confirmed] [--repo DIR]',
  "       node tools/anchor-drift.js snapshot <unit> [--files '<JSON array>'] [--snap DIR] [--prune id1,id2] [--repo DIR]",
  '       node tools/anchor-drift.js check <unit> [--snap DIR] [--repo DIR]',
  '       node tools/anchor-drift.js restore <unit> [--snap DIR] [--repo DIR]',
  '       node tools/anchor-drift.js --lint-accept FILE [--repo DIR]',
  '       node tools/anchor-drift.js --score FILE --capture JSON [--ref NAME=FILE]... [--allow-stale] [--repo DIR]',
  '       node tools/anchor-drift.js --plan-preview [--placement A|B|C] [--repo DIR]',
  '       node tools/anchor-drift.js --byte-leaves <unit> [--capture JSON] [--rehearsal JSON] [--repo DIR]',
  '       node tools/anchor-drift.js --self-test'
].join('\n')
const usage = m => { process.stderr.write('anchor-drift: ' + m + '\n' + USAGE + '\n'); process.exit(2) }

// ---------------------------------------------------------------- arguments
const VAL = ['--repo', '--item', '--files', '--snap', '--prune', '--unit', '--lint-accept', '--score', '--capture', '--ref', '--placement', '--byte-leaves', '--rehearsal']
const BOOL = ['--hold', '--staged', '--install-window', '--idle-confirmed', '--self-test', '--allow-stale', '--plan-preview']
const MODES = ['hold', 'staged', 'install-window', 'lint-accept', 'score', 'plan-preview', 'byte-leaves', 'self-test']
const CMDS = ['snapshot', 'check', 'restore']
const OWN = {hold: ['item'], staged: [], 'install-window': ['idle-confirmed'], 'lint-accept': [], score: ['capture', 'ref', 'allow-stale'], 'plan-preview': ['placement'],
  'byte-leaves': ['capture', 'rehearsal'], 'self-test': [], snapshot: ['files', 'snap', 'prune', 'unit'], check: ['snap', 'unit'], restore: ['snap', 'unit']}
function parseArgs(argv) {
  const o = {_: [], ref: []}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (VAL.includes(a)) {
      const v = argv[i + 1]
      if (v === undefined || v.startsWith('--')) usage(a + ' needs a value')
      i++
      if (a === '--ref') o.ref.push(v); else { if (a.slice(2) in o) usage(a + ' given twice'); o[a.slice(2)] = v }
    } else if (BOOL.includes(a)) o[a.slice(2)] = true
    else if (a.startsWith('-')) usage('unknown argument ' + JSON.stringify(a))
    else o._.push(a)
  }
  const cmd = o._.length ? o._[0] : null
  if (cmd !== null && !CMDS.includes(cmd)) usage('unknown command ' + JSON.stringify(cmd))
  const modes = MODES.filter(k => o[k] !== undefined)
  if (modes.length + (cmd ? 1 : 0) !== 1) usage('choose exactly one of ' + MODES.map(m => '--' + m).join(', ') + ', ' + CMDS.join(', '))
  o.mode = cmd || modes[0]
  for (const k of [...VAL, ...BOOL].map(x => x.slice(2))) if (k !== 'repo' && k !== o.mode && (k === 'ref' ? o.ref.length : o[k] !== undefined) && !OWN[o.mode].includes(k)) usage('--' + k + ' does not belong to ' + o.mode)
  if (cmd) {
    if (o._.length > 2 || (o._.length === 2 && o.unit !== undefined)) usage(cmd + ' takes one unit')
    o.unit = o._.length === 2 ? o._[1] : o.unit
    if (o.unit === undefined) usage(cmd + ' needs a unit')
  } else if (o._.length) usage('unexpected ' + JSON.stringify(o._[0]))
  if (o.placement !== undefined && !['A', 'B', 'C'].includes(o.placement)) usage('--placement is A, B or C')
  if (o.mode === 'score' && o.capture === undefined) usage('--score needs --capture')
  for (const r of o.ref) if (!/^[A-Za-z0-9._@-]+=./.test(r)) usage('--ref is NAME=FILE')
  if (o.repo !== undefined && !isDir(path.resolve(o.repo))) usage('--repo is not a directory: ' + path.resolve(o.repo))
  return o
}

// ---------------------------------------------------------------- shared
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(16).padStart(8, '0') }   // must equal fnv in .claude/workflows/mobile-build.js
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v
const sortObj = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]))
const lst = p => { try { return fs.lstatSync(p) } catch { return null } }
const isFile = p => { const s = lst(p); return !!s && s.isFile() }
const isDir = p => { const s = lst(p); return !!s && s.isDirectory() }
const shaOf = p => isFile(p) ? sha(fs.readFileSync(p)) : null
const read = f => fs.readFileSync(f, 'utf8')
const unique = a => [...new Set(a)]
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
const fail = m => { const e = new Error(m); e.tool = true; throw e }
const jsonAt = f => { let t; try { t = read(f) } catch { fail(path.basename(f) + ' not found') } try { return JSON.parse(t) } catch (e) { fail(path.basename(f) + ' did not parse: ' + e.message) } }
const emit = fields => { const f = canon(fields), t = JSON.stringify(f); return JSON.stringify({ok: true, ...f, len: t.length, sum: fnv(t)}) }
const lenOk = j => { if (!j || j.ok !== true) return false; const t = JSON.stringify(canon(Object.fromEntries(Object.entries(j).filter(([k]) => k !== 'ok' && k !== 'len' && k !== 'sum')))); return j.len === t.length && j.sum === fnv(t) }
function findRepo(d) {
  for (let q = path.resolve(d); ; q = path.dirname(q)) {
    if (isFile(path.join(q, 'POLISH.md')) && isDir(path.join(q, 'maps-site'))) return q
    if (q === path.dirname(q)) return null
  }
}
const MC = repo => require(path.join(repo, 'tools', 'mobile-capture.js'))   // read-only: lintAccept, acceptScore, PROFILES
// tools/mobile-capture.js keeps OPS module-local (`const OPS = [`); the self-test proves this copy equals it
const OPS = ['==', '!=', '<', '<=', '>', '>=', 'between', 'within', 'deep-equals', 'absent']
const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')   // must equal LOCK_FILE in tools/mobile-capture.js
const BOOT_ID = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim() } catch { return '' } })()
const pidAlive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }

const UNITS = 'docs/anchor/units.json', STATE = 'docs/anchor/state.json', ANSWERS = 'docs/anchor/owner-answers.json', DELIVERED = 'docs/anchor/design/DELIVERED.json'
const STAGED = {'docs/anchor/design/workflows/anchor-build.js': '.claude/workflows/anchor-build.js', 'docs/anchor/design/workflows/anchor-review.js': '.claude/workflows/anchor-review.js', 'docs/anchor/design/tools/anchor-drift.js': 'tools/anchor-drift.js'}
const DOCS_LISTED = ['docs/anchor/README.md', 'docs/anchor/rulings.json', 'docs/anchor/units.json', 'docs/anchor/.gitignore']
const LIVING1 = 'Living 1 · Research → living bible (USER REQUEST)'
const OWNER_4O = 'Anchor 4o', ALLOWED_4O = ['Anchor 4', 'Anchor 4f', 'Anchor 4r', 'Anchor 8', 'Anchor 9', 'Anchor 9r']   // AN31
const ANCHOR_DATA = ['maps-site/data/city-anchors.json', 'maps-site/data/maps_markers.json', 'maps-site/index.html']   // plan §2.5: the files a Filigree data line can share with an anchor item
const R21_RE = /Hordon|Maeges|Drāmūz/

const normFile = f => String(f).replace(/\s+\(.*\)\s*$/, '').trim()
function loadUnits(repo) {
  const U = jsonAt(path.join(repo, UNITS))
  if (!isObj(U) || !Array.isArray(U.items)) fail('units.json has no items array')
  return U
}
function findUnit(U, id) {
  for (const it of U.items) for (const u of arr(it && it.units)) if (u && u.id === id) return {item: it, unit: u}
  return null
}
const findItem = (U, id) => U.items.find(it => it && (it.item === id || it.polish_title === id)) || (findUnit(U, id) || {}).item || null
const itemFiles = it => unique(arr(it && it.units).flatMap(u => arr(u && u.files)).map(normFile))

// ---------------------------------------------------------------- POLISH.md
function polishEntries(text) {
  const lines = text.split('\n'), out = []
  lines.forEach((l, i) => {
    const m = l.match(/^- \[( |x)\] \*\*/)
    if (!m) return
    let t = l.slice(m[0].length), k = t.indexOf('**')
    for (let j = i + 1; k < 0 && j < Math.min(lines.length, i + 4) && lines[j].trim(); j++) { t += ' ' + lines[j].trim(); k = t.indexOf('**') }
    let body = l
    for (let j = i + 1; j < lines.length && !/^- \[/.test(lines[j]) && !/^#/.test(lines[j]); j++) body += '\n' + lines[j]
    out.push({line: i + 1, raw: l, checked: m[1] === 'x', title: (k < 0 ? t : t.slice(0, k)).replace(/\s+/g, ' ').trim(), body})
  })
  return out
}
const entryOf = (E, name) => E.find(e => e.title === name) || E.find(e => e.title.startsWith(name + ' ·')) || E.find(e => e.title.startsWith(name + ' (')) || null
const MOBILE_RE = /^- \[ \] \*\*Mobile (\d{1,2})(b?)( fix \d{1,2}| \(fix \d{1,2}\))? ·/   // as tools/living-drift.js polishRead
const mobileOpen = E => E.filter(e => { const m = e.raw.match(MOBILE_RE); return m && Number(m[1]) !== 15 }).map(e => e.title)
const checkedPrefix = (E, s) => E.some(e => e.raw.startsWith('- [x] **' + s))

// ---------------------------------------------------------------- --hold (plan §2.5)
const BUSY_RE = 'tools/(mobile-capture|mobile-tree|street-probe)[.]js'   // its own pattern holds ( and [.], so pgrep never matches itself
function busyList() {
  let rows = []
  const r = cp.spawnSync('pgrep', ['-af', BUSY_RE], {encoding: 'utf8'})
  if (r.error) {
    const re = new RegExp(BUSY_RE)
    for (const p of fs.existsSync('/proc') ? fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)) : []) { try { const c = fs.readFileSync('/proc/' + p + '/cmdline', 'utf8').split('\0').join(' ').trim(); if (re.test(c)) rows.push(p + ' ' + c) } catch {} }
  } else rows = r.stdout.split('\n').filter(Boolean)
  return rows.filter(l => { const p = Number(l.split(' ')[0]); return p !== process.pid && p !== process.ppid }).map(l => l.slice(0, l.indexOf(' ') + 121))
}
function lockRead(file) {
  let raw
  try { raw = read(file) } catch { return {file, held: false, pid: null} }
  let cur = null
  try { cur = JSON.parse(raw) } catch {}
  const pid = cur && Number.isInteger(cur.pid) ? cur.pid : null
  return {file, held: pid !== null && pidAlive(pid) && !(cur.boot && BOOT_ID && cur.boot !== BOOT_ID), pid, started: cur && cur.started || null}
}
function gateAt(repo, dir, re) {   // the highest-k gate file matching re: {k, pass, forced} or null
  const d = path.join(repo, dir), ks = (isDir(d) ? fs.readdirSync(d) : []).flatMap(f => { const m = f.match(re); return m ? [[Number(m[1]), f]] : [] }).sort((a, b) => b[0] - a[0])
  if (!ks.length) return null
  const g = jsonAt(path.join(d, ks[0][1]))
  return {k: ks[0][0], pass: g.pass === true, forced: !!(g.forced_by || g.forced)}
}
function holdRead(repo, busy, o) {
  const pf = path.join(repo, 'POLISH.md')
  if (!isFile(pf)) fail('POLISH.md not found in ' + repo)
  const E = polishEntries(read(pf)), open = E.filter(e => !e.checked)
  const f3 = entryOf(E, 'Filigree 3'), f4 = entryOf(E, 'Filigree 4'), l3 = entryOf(E, 'Living 3')
  const f4gate = gateAt(repo, 'docs/filigree/gates', /^4-review-c(\d+)\.json$/)
  const f3_started = isFile(path.join(repo, 'docs/filigree/state/3-build.json')) && !(f3 && f3.checked)
  const l3_started = isFile(path.join(repo, 'docs/living/state/3-build.json')) && !(l3 && l3.checked)
  const fil_open = open.filter(e => /^(Filigree 3 stuck unit|Filigree 4 punch c)/.test(e.title)).map(e => e.title)
  const data_open = open.filter(e => e.title.startsWith('Filigree data —')).map(e => ({title: e.title, files: ANCHOR_DATA.filter(f => e.body.includes(f.endsWith('index.html') ? f : path.basename(f))), r21: R21_RE.test(e.body)}))
  let item = null
  if (o.item !== undefined) {
    const it = findItem(loadUnits(repo), o.item)
    if (!it) fail('item ' + JSON.stringify(o.item) + ' is not in ' + UNITS)
    const e = entryOf(E, it.polish_title || it.item), files = itemFiles(it)
    item = {id: it.item, line: e ? e.line : null, anchor_data: ANCHOR_DATA.filter(f => files.includes(f)), below_filigree4: !!(e && f4 && e.line > f4.line && f4gate && f4gate.pass)}
  }
  const lock = lockRead(o.lockFile || LOCK_FILE), below = !!(item && item.below_filigree4), why = []
  const mob = mobileOpen(E)
  if (mob.length) why.push('open Mobile item(s) besides 15: ' + mob.join('; '))
  if (busy.length) why.push('a mobile or street tool is running: ' + busy.slice(0, 2).join(' | '))
  if (lock.held) why.push('the mobile capture lock is held by pid ' + lock.pid)
  if (f3_started && !below) why.push('Filigree 3 is started and unchecked (docs/filigree/state/3-build.json)')
  if (fil_open.length && !below) why.push('open Filigree stuck/punch item(s): ' + fil_open.join('; '))
  for (const d of data_open) {
    if (d.r21 || below) continue
    const clash = item ? d.files.filter(f => item.anchor_data.includes(f)) : d.files
    if (clash.length) why.push('"' + d.title + '" writes ' + clash.join(', '))
  }
  if (l3_started) why.push('a Living 3 run is started and unchecked (docs/living/state/3-build.json)')
  return {held: why.length > 0, why, item, busy, lock, mobile_open: mob, filigree: {f3_started, f3_checked: !!(f3 && f3.checked), f4_checked: !!(f4 && f4.checked), f4_gate: f4gate, open: fil_open, data_open},
    living: {l3_started}}
}

// ---------------------------------------------------------------- --staged
function stagedRead(repo) {
  const d = jsonAt(path.join(repo, DELIVERED))
  if (!isObj(d) || !isObj(d.files)) fail('DELIVERED.json has no files object')
  const rows = Object.keys(d.files).sort().map(rel => {
    const want = d.files[rel], safe = safeRel(rel), st = safe ? shaOf(path.join(repo, rel)) : null, inst = safe && STAGED[rel] ? shaOf(path.join(repo, STAGED[rel])) : null
    const where = st === want ? 'staged' : st === null && inst === want ? 'installed' : st === null && inst === null ? 'missing' : 'differs'
    return {path: rel, want, got: st, installed: STAGED[rel] ? inst : undefined, ok: where === 'staged' || where === 'installed', where}
  })
  const unlisted = [...Object.keys(STAGED), ...DOCS_LISTED].filter(r => !(r in d.files))
  const bad = rows.filter(r => !r.ok).map(r => r.path)
  return {pass: !bad.length && !unlisted.length, checked: rows.length, bad, unlisted, rows}
}

// ---------------------------------------------------------------- --install-window (UG11, ported from tools/living-drift.js windowRead)
function anchorPlacement(repo) {
  const st = Object.keys(STAGED), n = l => l.filter(f => isFile(path.join(repo, f))).length
  return {staged: n(st), installed: n(st.map(f => STAGED[f]))}
}
function windowRead(repo, idle, busy) {
  const pf = path.join(repo, 'POLISH.md')
  if (!isFile(pf)) fail('POLISH.md not found in ' + repo)
  const units = jsonAt(path.join(repo, 'docs/mobile/units.json')), state = jsonAt(path.join(repo, 'docs/mobile/state.json'))
  if (!Array.isArray(units)) fail('units.json is not an array')
  const E = polishEntries(read(pf)), su = (state && state.units) || {}
  const P = {mobile_open: mobileOpen(E), m9_checked: checkedPrefix(E, 'Mobile 9 ·'), m14_checked: checkedPrefix(E, 'Mobile 14 ·')}
  const laneRuns = {atlas: r => /^Mobile (4|5|5b|6|7|8)$/.test(r) || /^Mobile 9 ?\(?fix \d+\)?$/.test(r), sim: r => /^Mobile (10|11|12|13)$/.test(r) || /^Mobile 14 ?\(?fix \d+\)?$/.test(r)}
  const laneItems = {atlas: /^Mobile (4|5|5b|6|7|8) ·/, sim: /^Mobile (10|11|12|13) ·/}
  const lane = (name, n, checked) => {
    const us = units.filter(u => u && typeof u.run === 'string' && laneRuns[name](u.run)).map(u => u.id)
    const passed = us.filter(id => su[id] && su[id].status === 'passed'), fix_open = P.mobile_open.filter(t => new RegExp('^Mobile ' + n + ' (fix \\d+|\\(fix \\d+\\)) ·').test(t))
    const item_open = P.mobile_open.filter(t => laneItems[name].test(t))
    return {units: us, passed, review_checked: checked, fix_open, item_open, closed: (passed.length > 0 && (!checked || item_open.length > 0)) || fix_open.length > 0}
  }
  const lanes = {atlas: lane('atlas', 9, P.m9_checked), sim: lane('sim', 14, P.m14_checked)}, pl = anchorPlacement(repo), nS = Object.keys(STAGED).length
  const quiet = !busy.length && P.m9_checked && P.m14_checked && !P.mobile_open.length
  const early = !busy.length && !lanes.atlas.closed && !lanes.sim.closed && !!idle
  const open = (quiet || early) && pl.staged === nS && pl.installed === 0, why = []
  if (busy.length) why.push('a mobile or street tool is running: ' + busy.slice(0, 2).join(' | '))
  for (const [name, l] of Object.entries(lanes)) if (l.closed) why.push(name + ' lane closed' + (l.passed.length && !l.review_checked ? ': passed ' + l.passed.join(', ') + ' with its review line unchecked' : '') + (l.passed.length && l.review_checked && l.item_open.length ? ': passed ' + l.passed.join(', ') + ' with open item(s) ' + l.item_open.join('; ') : '') + (l.fix_open.length ? ': open fix line(s) ' + l.fix_open.join('; ') : ''))
  if (!P.m9_checked) why.push('"Mobile 9 ·" review line is unchecked')
  if (!P.m14_checked) why.push('"Mobile 14 ·" review line is unchecked')
  const other = P.mobile_open.filter(t => !/^Mobile (9|14) ·/.test(t))
  if (!quiet && other.length) why.push('open Mobile item(s) besides 15: ' + other.join('; '))
  if (!quiet && !idle) why.push('no --idle-confirmed: pgrep cannot see a mobile-build run in its agent phases')
  if (pl.staged !== nS || pl.installed !== 0) why.push('anchor staged ' + pl.staged + ', installed ' + pl.installed + ' (need ' + nS + ' staged, 0 installed)')
  return {open, path: !open ? null : quiet ? 'reviews-checked' : 'idle-confirmed', idle_unverifiable: !quiet, edit_ok: quiet || early, busy, lanes, staged: pl.staged, installed: pl.installed, why: open ? [] : unique(why)}
}

// ---------------------------------------------------------------- snapshot / check / restore (ported from tools/mobile-tree.js)
const TREE = ['index.html', 'maps-site/', 'tools/', '.claude/', 'server.js', 'vendor/']   // must equal tools/mobile-tree.js
const APP = ['index.html', 'maps-site/index.html']
const GUARD = id => ['docs/anchor/accept/' + id + '.json', 'docs/anchor/accept/' + id + '.red.json', ANSWERS]
const ID_OK = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/
const SHOTS = 'docs/anchor/shots/'
const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).sort()
const holds = (list, p) => list.some(f => f.endsWith('/') ? p.startsWith(f) : p === f)
const realish = p => {
  p = path.resolve(p)
  const rest = []
  for (let q = p; ; q = path.dirname(q)) {
    try { return path.join(fs.realpathSync(q), ...rest.reverse()) } catch { if (q === path.dirname(q)) return p; rest.push(path.basename(q)) }
  }
}
const under = (p, root) => p === root || p.startsWith(root + '/')
function ctxOf(repo, a) {
  const snap = a.snap !== undefined ? a.snap : path.join(repo, SHOTS, 'loop')
  if (!path.isAbsolute(snap)) fail('--snap must be an absolute path')
  const rRepo = realish(repo), rSnap = realish(snap)
  if (under(rRepo, rSnap)) fail('--snap must not be the repo root or an ancestor of it')
  if (under(rSnap, path.join(rRepo, '.git')) || under(rSnap, path.join(rRepo, '.claude'))) fail('--snap must not be under .git or .claude')
  const snapRel = under(rSnap, rRepo) ? path.relative(rRepo, rSnap).split(path.sep).join('/') + '/' : null
  if (!ID_OK.test(a.unit || '')) fail('bad unit ' + JSON.stringify(a.unit))
  return {repo, snap: path.resolve(snap), snapRel, unit: a.unit, U: path.join(path.resolve(snap), a.unit), R: rel => path.join(repo, rel)}
}
function walk(c, rel, out, skip) {
  let ents
  try { ents = fs.readdirSync(path.join(c.repo, rel), {withFileTypes: true}) } catch { return out }
  for (const e of ents.sort((x, y) => x.name < y.name ? -1 : x.name > y.name ? 1 : 0)) {
    const r = rel + e.name
    if (e.isDirectory()) { if (e.name !== 'node_modules' && !skip(r + '/')) walk(c, r + '/', out, skip) }
    else if (e.isFile() && !skip(r)) out[r] = sha(fs.readFileSync(c.R(r)))
  }
  return out
}
const skipSnap = c => r => !!c.snapRel && r.startsWith(c.snapRel)
const dirWalk = (c, d) => isDir(c.R(d)) ? walk(c, d, {}, skipSnap(c)) : {}
function treeWalk(c) {
  const out = {}
  for (const e of TREE) {
    if (e.endsWith('/')) Object.assign(out, dirWalk(c, e))
    else if (isFile(c.R(e))) out[e] = sha(fs.readFileSync(c.R(e)))
  }
  return sortObj(out)
}
const repoWalk = c => sortObj(walk(c, '', {}, r => r === '.git/' || r === SHOTS || skipSnap(c)(r)))
function pipeSha(c) {   // as tools/mobile-tree.js pipeSha
  const out = {}, wf = '.claude/workflows/'
  let ents = []
  try { ents = fs.readdirSync(c.R(wf), {withFileTypes: true}) } catch {}
  for (const e of ents) if (e.isFile() && e.name.endsWith('.js')) out[wf + e.name] = sha(fs.readFileSync(c.R(wf + e.name)))
  if (isFile(c.R('tools/street-drift.js'))) out['tools/street-drift.js'] = shaOf(c.R('tools/street-drift.js'))
  return sortObj(out)
}
const appSha = c => sortObj(Object.fromEntries(APP.filter(a => isFile(c.R(a))).map(a => [a, shaOf(c.R(a))])))
const ug1 = p => {   // CLAUDE.md "Verification" one-liner, in-process, same output text
  let s
  try { s = read(p) } catch { return 'missing' }
  const re = /<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g
  let m, n = 0
  while ((m = re.exec(s))) { n++; try { new Function(m[1]) } catch (e) { return 'block ' + n + ': ' + e.message } }
  return 'OK ' + n
}
const mkp = f => fs.mkdirSync(path.dirname(f), {recursive: true})
function cpKeep(src, dst, want) {
  mkp(dst)
  fs.copyFileSync(src, dst)
  const st = fs.statSync(src)
  fs.chmodSync(dst, st.mode & 0o7777)
  fs.utimesSync(dst, st.atime, st.mtime)
  if (want && shaOf(dst) !== want) fail('copy did not reproduce ' + src + ' (changed while copying?)')
}
function safeRel(r) {
  if (typeof r !== 'string' || !r || path.isAbsolute(r) || r.includes('\\') || r.includes('\0')) return false
  const segs = (r.endsWith('/') ? r.slice(0, -1) : r).split('/')
  return segs.every(s => s && s !== '.' && s !== '..')
}
function fileEntryOk(e) {   // a unit never writes .claude/, the drift tools, central anchor files or another track's docs (plan §2.2 step 4)
  return typeof e === 'string' && safeRel(e) && !e.includes('//') && /^[A-Za-z0-9_/.+@-]+$/.test(e) && !/^\.(claude|git)(\/|$)/.test(e) &&
    !['tools/street-drift.js', 'tools/living-drift.js', 'tools/anchor-drift.js', ANSWERS].includes(e) && !/^docs\/(mobile|filigree|street|living)(\/|$)/.test(e) && !/^docs\/anchor\/(accept|design)(\/|$)/.test(e)
}
function snapshot(repo, a) {
  const c = ctxOf(repo, a), U = c.U
  let files
  if (a.files !== undefined) { try { files = JSON.parse(a.files) } catch { fail('--files must be a JSON array') } }
  else { const f = findUnit(loadUnits(repo), a.unit); if (!f) fail('unit ' + a.unit + ' is not in ' + UNITS + ': pass --files'); files = arr(f.unit.files).map(normFile) }
  if (!Array.isArray(files)) fail('--files must be a JSON array')
  for (const e of files) if (!fileEntryOk(e)) fail('bad files entry ' + JSON.stringify(e))
  for (const e of files) if (!e.endsWith('/') && isDir(c.R(e))) fail('files entry ' + e + ' is a directory (end it with /)')
  const prune = a.prune ? a.prune.split(',') : []
  for (const id of prune) if (!ID_OK.test(id) || id === c.unit) fail('bad --prune id ' + JSON.stringify(id))
  fs.rmSync(U, {recursive: true, force: true})
  for (const d of ['files', 'guard', 'tree']) fs.mkdirSync(path.join(U, d), {recursive: true})
  for (const id of prune) fs.rmSync(path.join(c.snap, id, 'tree'), {recursive: true, force: true})
  const dirs = [], mf = {}
  for (const e of files) {
    if (e.endsWith('/')) {
      if (!dirs.includes(e)) dirs.push(e)
      for (const [rel, s] of Object.entries(dirWalk(c, e))) { cpKeep(c.R(rel), path.join(U, 'files', rel), s); mf[rel] = s }
    } else if (isFile(c.R(e))) { const s = shaOf(c.R(e)); cpKeep(c.R(e), path.join(U, 'files', e), s); mf[e] = s }
    else if (!(e in mf)) mf[e] = null
  }
  const manifest = {dirs, files: sortObj(mf)}
  fs.writeFileSync(path.join(U, 'manifest.json'), JSON.stringify(manifest))
  const g = guardSha(c)
  for (const r of GUARD(c.unit)) { const s = shaOf(c.R(r)); if (s) cpKeep(c.R(r), path.join(U, 'guard', r), s) }
  const tree = treeWalk(c)
  for (const [rel, s] of Object.entries(tree)) cpKeep(c.R(rel), path.join(U, 'tree', rel), s)
  fs.writeFileSync(path.join(U, 'tree.json'), JSON.stringify(tree))
  const rw = repoWalk(c)
  fs.writeFileSync(path.join(U, 'repo.json'), JSON.stringify(rw))
  fs.writeFileSync(path.join(U, 'marker'), '')
  return {manifest, pipeline_sha: pipeSha(c), ...g, app_sha: appSha(c), tree_n: Object.keys(tree).length,
    tree_sha256: sha(fs.readFileSync(path.join(U, 'tree.json'))), repo_n: Object.keys(rw).length}
}
function loadSnap(c) {
  for (const f of ['marker', 'manifest.json', 'tree.json', 'repo.json']) if (!isFile(path.join(c.U, f))) fail('no snapshot for unit ' + c.unit + ' (' + f + ' missing under ' + c.U + ')')
  const rd = f => JSON.parse(read(path.join(c.U, f)))
  const manifest = rd('manifest.json'), tree = rd('tree.json'), repo = rd('repo.json')
  if (!manifest || !Array.isArray(manifest.dirs) || !isObj(manifest.files)) fail('bad manifest.json')
  for (const r of [...manifest.dirs, ...Object.keys(manifest.files), ...Object.keys(tree)]) if (!safeRel(r)) fail('unsafe path in snapshot: ' + JSON.stringify(r))
  for (const d of manifest.dirs) if (!d.endsWith('/')) fail('bad manifest dir ' + d)
  return {manifest, tree, repo}
}
function filesSha(c, manifest) {
  const out = {}
  for (const k of Object.keys(manifest.files)) out[k] = shaOf(c.R(k))
  for (const d of manifest.dirs) Object.assign(out, dirWalk(c, d))
  return sortObj(out)
}
const guardSha = c => { const [acc, red, own] = GUARD(c.unit); return {accept_sha: shaOf(c.R(acc)), red_sha: shaOf(c.R(red)), owner_sha: shaOf(c.R(own))} }
function check(repo, a) {
  const c = ctxOf(repo, a), s = loadSnap(c)
  return {pipeline_sha: pipeSha(c), ...guardSha(c), changed: diff(s.repo, repoWalk(c)), tree_changed: diff(s.tree, treeWalk(c)),
    tree_base_sha256: sha(fs.readFileSync(path.join(c.U, 'tree.json'))), ug1: {index: ug1(c.R('index.html')), atlas: ug1(c.R('maps-site/index.html'))},
    files_sha: filesSha(c, s.manifest), app_sha: appSha(c)}
}
function restore(repo, a) {
  const c = ctxOf(repo, a), s = loadSnap(c), U = c.U, {manifest} = s, G = GUARD(c.unit)
  const allowed = rel => safeRel(rel) && !rel.endsWith('/') && !under(rel, '.git') && !(c.snapRel && rel.startsWith(c.snapRel)) &&
    (holds(TREE, rel) || rel in manifest.files || manifest.dirs.some(d => rel.startsWith(d)) || G.includes(rel))
  const target = rel => {
    if (!allowed(rel)) fail('refusing to touch ' + JSON.stringify(rel))
    const segs = rel.split('/')
    for (let i = 1; i < segs.length; i++) { const st = lst(c.R(segs.slice(0, i).join('/'))); if (st && !st.isDirectory()) fail('refusing to write through ' + segs.slice(0, i).join('/')) }
    const st = lst(c.R(rel))
    if (st && st.isDirectory()) fail('refusing to replace directory ' + rel)
    return c.R(rel)
  }
  const reverted = new Set()
  const put = (src, rel, want) => {
    if (shaOf(src) !== want) fail('snapshot copy corrupt: ' + src)
    const p = target(rel), st = lst(p)
    if (st && (!st.isFile() || st.nlink > 1)) fs.unlinkSync(p)   // copyFileSync/chmod/utimes would write through a symlink or hard link
    cpKeep(src, p, want); reverted.add(rel)
  }
  const del = rel => { const p = target(rel); if (lst(p)) { fs.unlinkSync(p); reverted.add(rel) } }
  const plan = []   // validate every source before the first write
  const srcOk = (src, want) => shaOf(src) === want || fail('snapshot copy corrupt: ' + src)
  for (const [k, want] of Object.entries(manifest.files)) {
    if (want) { if (shaOf(c.R(k)) !== want && srcOk(path.join(U, 'files', k), want)) plan.push(() => put(path.join(U, 'files', k), k, want)) }
    else if (lst(c.R(k))) plan.push(() => del(k))
  }
  for (const d of manifest.dirs) for (const rel of Object.keys(dirWalk(c, d))) if (!(rel in manifest.files)) plan.push(() => del(rel))
  for (const g of G) {
    const src = path.join(U, 'guard', g), want = shaOf(src)
    if (want) { if (shaOf(c.R(g)) !== want) plan.push(() => put(src, g, want)) }
    else if (lst(c.R(g))) plan.push(() => del(g))
  }
  const now0 = treeWalk(c)
  for (const rel of Object.keys(s.tree)) if (now0[rel] !== s.tree[rel]) srcOk(path.join(U, 'tree', rel), s.tree[rel])
  for (const rel of [...Object.keys(manifest.files), ...Object.keys(now0), ...Object.keys(s.tree), ...G]) allowed(rel) || fail('refusing to touch ' + JSON.stringify(rel))
  for (const op of plan) op()
  const now = treeWalk(c)
  for (const [rel, want] of Object.entries(s.tree)) if (now[rel] !== want) put(path.join(U, 'tree', rel), rel, want)
  for (const rel of Object.keys(now)) if (!(rel in s.tree)) del(rel)
  return {dirs: manifest.dirs, files: filesSha(c, manifest), ...guardSha(c), tree_changed: diff(s.tree, treeWalk(c)),
    tree_base_sha256: sha(fs.readFileSync(path.join(U, 'tree.json'))), reverted: [...reverted].sort()}
}

// ---------------------------------------------------------------- the scorer (plan §2.4)
function lintAnchor(mc, a) {   // mobile-capture's lint, plus AN32's allowed_declared when present (absent on mobile's own files)
  const e = mc.lintAccept(a)
  if (isObj(a) && a.allowed_declared !== undefined) {
    if (!Array.isArray(a.allowed_declared) || a.allowed_declared.some(k => typeof k !== 'string')) e.push('allowed_declared: array of strings')
    else {
      for (const k of a.allowed_declared) { const sg = k.split('.'); if (sg.length < 3 || sg.some(x => !x || x.includes('*'))) e.push('allowed_declared: ' + JSON.stringify(k) + ' is not a concrete leaf (surface.profile.metric at least, no *; AN32)') }
      for (const k of arr(a.declared_change_keys)) if (typeof k === 'string' && !a.allowed_declared.includes(k)) e.push('declared_change_keys: ' + JSON.stringify(k) + ' is outside allowed_declared')
    }
  }
  return e
}
const atRepo = (repo, p) => path.resolve(repo, p)
function lintCmd(repo, file) {
  let acc
  try { acc = JSON.parse(read(atRepo(repo, file))) } catch (e) { return {code: 1, out: {ok: false, errors: ['unreadable: ' + e.message]}} }
  const e = lintAnchor(MC(repo), acc)
  return {code: e.length ? 1 : 0, out: {ok: e.length === 0, errors: e}}
}
function refResolver(repo, refs) {   // tools/mobile-capture.js resolveRefs, with anchor captures looked up first
  const map = {B0: 'docs/mobile/baseline.json', R1: 'docs/mobile/captures/R1.json', final: 'docs/mobile/captures/final.json'}
  for (const r of refs) { const i = r.indexOf('='); map[r.slice(0, i)] = r.slice(i + 1) }
  return n => {
    for (const p of n in map ? [map[n]] : ['docs/anchor/captures/' + n + '.json', 'docs/mobile/captures/' + n + '.json']) { const f = atRepo(repo, p); if (isFile(f)) return JSON.parse(read(f)) }
    return null
  }
}
function scoreCmd(repo, o) {
  let acc = null
  try {
    acc = JSON.parse(read(atRepo(repo, o.score)))
    const cap = JSON.parse(read(atRepo(repo, o.capture))), mc = MC(repo)
    const extra = lintAnchor(mc, acc).filter(x => !mc.lintAccept(acc).includes(x))
    const res = mc.acceptScore(acc, cap, refResolver(repo, o.ref), {allowStale: !!o['allow-stale']})
    if (extra.length) { res.pass = false; res.failing = extra.map(e => ({key: 'lint', op: 'lint', expected: 'valid accept file', got: e})).concat(res.failing) }
    return {code: res.pass ? 0 : 1, out: res}
  } catch (e) {
    return {code: 1, out: {unit: acc && acc.unit || null, pass: false, failing: [{key: 'score.error', op: 'gate', expected: 'a readable accept file, capture and references', got: String(e.message || e).slice(0, 300)}]}}
  }
}

// ---------------------------------------------------------------- --byte-leaves (AN32)
const FL = 'first_load.', RV = 'repeat_visit.'
const BL = {
  code: {leaves: [FL + 'bytes', FL + 'max_asset.bytes', FL + 'by_cat.html_other.bytes', RV + 'bytes'], op: 'between', floor: 512, counts: [], requests: 0},
  'code+fetch': {leaves: [FL + 'bytes', FL + 'max_asset.bytes', FL + 'by_cat.html_other.bytes', FL + 'by_cat.data.bytes', RV + 'bytes'], op: 'between', floor: 512,
    counts: [FL + 'requests', FL + 'by_cat.data.requests', RV + 'requests', RV + 'cache_hits'], requests: 1},
  'data-summarch': {leaves: [FL + 'bytes', FL + 'by_cat.data.bytes', FL + 'by_cat.html_other.bytes', FL + 'max_asset.bytes', RV + 'bytes'], op: '<=', floor: 256, counts: [], requests: 0},
  data: {leaves: [FL + 'bytes', FL + 'by_cat.data.bytes', RV + 'bytes'], twin: [FL + 'by_cat.html_other.bytes', FL + 'max_asset.bytes'], op: '<=', floor: 256, counts: [], requests: 0}
}
const getPath = (o, p) => p.split('.').reduce((c, k) => c == null ? undefined : c[k], o)
const assetFile = p => { const q = String(p || '').split('?')[0].replace(/^\//, ''); return !q ? null : q.endsWith('/') ? q + 'index.html' : q }
function newestRebase(repo) {
  const d = path.join(repo, 'docs/mobile/captures'), ns = (isDir(d) ? fs.readdirSync(d) : []).flatMap(f => { const m = f.match(/^rebase-(\d+)\.json$/); return m ? [+m[1]] : [] }).sort((a, b) => b - a)
  return ns.length ? 'docs/mobile/captures/rebase-' + ns[0] + '.json' : null
}
function servedFiles(repo, files) {
  const out = []
  for (const f of files) {
    if (!f.startsWith('maps-site/')) continue
    const p = path.join(repo, f)
    if (f.endsWith('/')) { const c = {repo, R: r => path.join(repo, r)}; out.push(...Object.keys(walk(c, f, {}, () => false))) } else if (isFile(p)) out.push(f)
  }
  return out
}
function byteLeaves(repo, o) {
  const U = loadUnits(repo), hit = findUnit(U, o['byte-leaves']), it = hit ? hit.item : findItem(U, o['byte-leaves'])
  if (!it) fail('unit ' + JSON.stringify(o['byte-leaves']) + ' is not in ' + UNITS)
  const us = hit ? [hit.unit] : arr(it.units), classes = unique(us.map(u => u && u.byte_leaves).filter(Boolean))
  if (classes.length > 1) fail('units of ' + it.item + ' carry different byte_leaves classes: ' + classes.join(', ') + ' (ask by unit id)')
  const cls = classes[0] || null, files = unique(us.flatMap(u => arr(u && u.files)).map(normFile)), mc = MC(repo), profiles = Object.keys(mc.PROFILES)
  const capRel = o.capture !== undefined ? o.capture : newestRebase(repo)
  const base = {unit: hit ? hit.unit.id : null, item: it.item, class: cls, profiles, files}
  if (!cls) return {...base, capture: capRel, leaves: [], counts: [], allowed_declared: [], declared_first_view_growth: null, notes: ['byte_leaves null: the unit edits no served file and declares nothing']}
  if (!BL[cls]) fail('unknown byte_leaves class ' + JSON.stringify(cls))
  if (!capRel) fail('no docs/mobile/captures/rebase-*.json to read: pass --capture')
  const cap = jsonAt(atRepo(repo, capRel)), reh = o.rehearsal !== undefined ? jsonAt(atRepo(repo, o.rehearsal)) : null, C = BL[cls]
  const served = servedFiles(repo, files), gz = f => zlib.gzipSync(fs.readFileSync(path.join(repo, f)), {level: 9}).length   // server.js serves gzip level 9
  const twin = files.includes('maps-site/index.html'), leaves = [], counts = [], checks = [], notes = []
  const boundText = C.op === 'between' ? 'between [ref, ref + max(' + C.floor + ' B, 1.10 × rehearsal delta)]' : '<= ref + max(' + C.floor + ' B, 1.10 × rehearsal delta)'
  let growth = null
  for (const p of profiles) {
    const P = getPath(cap, 'atlas.' + p)
    if (!isObj(P) || !isObj(P.first_load) || !isObj(P.repeat_visit)) fail('reference capture has no atlas.' + p + '.first_load/repeat_visit')
    const maxF = assetFile(getPath(P, 'first_load.max_asset.path')), maxB = getPath(P, 'first_load.max_asset.bytes')
    const exceed = served.filter(f => typeof maxB === 'number' && gz(f) * 1.1 >= maxB)
    const keepMax = files.includes(maxF) || exceed.length > 0
    const listed = C.leaves.concat(C.twin && twin ? C.twin : []), MAX = FL + 'max_asset.bytes'
    const want = listed.filter(l => l !== MAX || keepMax).concat(keepMax && !listed.includes(MAX) ? [MAX] : [])
    if (listed.includes(MAX) && !keepMax) notes.push(p + ': max_asset.bytes not listed (the unit writes neither ' + maxF + ' nor a file that could exceed ' + maxB + ' B)')
    if (exceed.length && !files.includes(maxF)) notes.push(p + ': max_asset.bytes listed: ' + exceed.join(', ') + ' could exceed ' + maxB + ' B')
    for (const l of want) {
      const key = 'atlas.' + p + '.' + l, ref = getPath(cap, key)
      if (typeof ref !== 'number') fail('reference capture has no number at ' + key)
      leaves.push({key, ref, bound: boundText})
      if (reh) {
        const got = getPath(reh, key)
        if (typeof got !== 'number') fail('rehearsal capture has no number at ' + key)
        const room = Math.max(C.floor, Math.ceil(1.1 * Math.max(0, got - ref)))
        checks.push(C.op === 'between' ? {key, op: 'between', value: [ref, ref + room], unit: 'B', finding: 'AN32'} : {key, op: '<=', value: ref + room, unit: 'B', finding: 'AN32'})
        if (p === 'iphone13' && l === FL + 'bytes') growth = room
      }
    }
    for (const l of C.counts) {
      const key = 'atlas.' + p + '.' + l, ref = getPath(cap, key)
      if (typeof ref !== 'number') fail('reference capture has no number at ' + key)
      counts.push({key, ref, op: '==', value: ref + 1})
      checks.push({key, op: '==', value: ref + 1, unit: 'count', finding: 'AN32'})
    }
  }
  return {...base, capture: capRel, capture_sha: shaOf(atRepo(repo, capRel)), rehearsal: o.rehearsal !== undefined ? o.rehearsal : null, leaves, counts,
    allowed_declared: unique(leaves.concat(counts).map(x => x.key)), declared_first_view_growth: {bytes: reh ? growth : 'bound', requests: C.requests}, checks: reh ? checks : null, notes}
}

// ---------------------------------------------------------------- --plan-preview (plan §2.2 dependency check, AN31)
function answered(repo, oi) {
  if (!isObj(oi) || typeof oi.key !== 'string') return false
  let A = null
  try { A = JSON.parse(read(path.join(repo, oi.file || ANSWERS))) } catch { return false }
  const v = A && A[oi.key], n = typeof v === 'number' ? v : isObj(v) ? [v.s, v.value, v.pick].find(x => typeof x === 'number') : undefined
  const r = Array.isArray(oi.range) && oi.range.length === 2 ? oi.range : [-Infinity, Infinity]
  return typeof n === 'number' && n >= r[0] && n <= r[1]
}
function previewOne(repo, items, E, P) {
  const byId = new Map(), dup = []
  for (const it of items) if (isObj(it) && typeof it.item === 'string') { if (byId.has(it.item)) dup.push(it.item); else byId.set(it.item, it) }
  const entryItem = it => entryOf(E, typeof it.polish_title === 'string' ? it.polish_title : it.item) || (it.polish_title ? entryOf(E, it.item) : null)
  const edges = it => {
    const w = isObj(it.depends_on_by_window) ? arr(it.depends_on_by_window[P]) : []
    return arr(it.depends_on).map(d => ({dep: d, soft: false})).concat(P === 'A' ? arr(it.depends_on_window_a).map(d => ({dep: d, soft: true})) : [], w.map(d => ({dep: d, soft: P !== 'C'})))
  }
  const resolveItem = d => byId.has(d) ? d : ([...byId.values()].find(it => it.polish_title === d) || {}).item || null
  const optional = it => it.conditional === true || /^Anchor later ·/.test(it.item)
  const active = new Set([...byId.values()].filter(it => !optional(it) || entryItem(it)).map(it => it.item))
  for (let grew = true; grew;) {
    grew = false
    for (const id of [...active]) for (const {dep} of edges(byId.get(id))) { const r = resolveItem(dep); if (r && !active.has(r)) { active.add(r); grew = true } }
  }
  const nodes = new Map(), unresolved = []
  const ext = title => { if (!nodes.has(title)) { const e = entryOf(E, title); nodes.set(title, {ext: true, deps: [], done: !!(e && e.checked), line: e ? e.line : null}) } return title }
  for (const id of active) {
    const it = byId.get(id), e = entryItem(it), deps = []
    for (const {dep, soft} of edges(it)) {
      const r = resolveItem(dep)
      if (r) deps.push({to: r, soft})
      else { const e2 = typeof dep === 'string' ? entryOf(E, dep) : null; if (e2) deps.push({to: ext(e2.title), soft}); else unresolved.push({item: id, dep}) }
    }
    nodes.set(id, {deps, done: !!(e && e.checked), line: e ? e.line : null, origin: isObj(it.owner_input) && !(e && e.checked) && !answered(repo, it.owner_input)})
  }
  if (active.has('Anchor 9') && ![...active].some(id => id === LIVING1 || byId.get(id).polish_title === LIVING1)) {   // AN31: Living 1 waits for the drawn lane, never for an open 4o
    const t = ext(LIVING1); nodes.get(t).deps.push({to: 'Anchor 9', soft: true}); nodes.get(t).living1 = true
  }
  const st = new Map(), blocked = new Map(), taint = new Map(), cycles = []
  const visit = (n, stack) => {
    if (st.get(n) === 2) return
    if (st.get(n) === 1) { cycles.push(stack.slice(stack.indexOf(n)).concat(n)); return }
    st.set(n, 1); stack.push(n)
    const N = nodes.get(n), b = new Set()
    let t = !!N.origin
    for (const {to, soft} of N.deps) {
      visit(to, stack)
      if (nodes.get(to).done) continue
      const tb = blocked.get(to) || new Set(), tt = taint.get(to) || !!nodes.get(to).origin
      if (soft) { for (const x of [to, ...tb]) if (!(taint.get(x) || nodes.get(x).origin)) b.add(x) }   // an open owner checkpoint moves the placement on, it never holds through a window edge
      else { b.add(to); tb.forEach(x => b.add(x)); if (tt) t = true }
    }
    stack.pop(); st.set(n, 2); blocked.set(n, b); taint.set(n, t)
  }
  for (const n of nodes.keys()) visit(n, [])
  const shown = [...nodes.keys()].filter(n => !nodes.get(n).ext || nodes.get(n).living1)
  const blocked_by = Object.fromEntries(shown.map(n => [n, nodes.get(n).done ? [] : [...(blocked.get(n) || [])].sort()]))
  const open4o = nodes.has(OWNER_4O) && !!nodes.get(OWNER_4O).origin
  const shows_4o = shown.filter(n => blocked_by[n].includes(OWNER_4O))
  const violations = open4o ? shows_4o.filter(n => !ALLOWED_4O.includes(n)).map(n => ({item: n, why: 'Anchor 4o (unanswered) in its transitive blocked_by (AN31)'})) : []
  for (const d of dup) violations.push({item: d, why: 'duplicate item id in units.json'})
  const key = new Map(), keyOf = (n, seen) => {
    if (key.has(n)) return key.get(n)
    const N = nodes.get(n)
    let k = N.line
    if (k == null) { const ks = seen.has(n) ? [] : N.deps.map(d => keyOf(d.to, new Set([...seen, n]))).filter(x => x < 1e9); k = ks.length ? Math.max(...ks) + 0.5 : 1e9 + items.findIndex(it => it && it.item === n) }
    key.set(n, k); return k
  }
  const indeg = new Map([...nodes.keys()].map(n => [n, unique(nodes.get(n).deps.map(d => d.to)).length])), users = new Map()
  for (const [n, N] of nodes) for (const to of unique(N.deps.map(d => d.to))) users.set(to, (users.get(to) || []).concat(n))
  const ready = [...nodes.keys()].filter(n => !indeg.get(n)), order = [], lines = []
  while (ready.length) {
    ready.sort((a, b) => keyOf(a, new Set()) - keyOf(b, new Set()) || (a < b ? -1 : 1))
    const n = ready.shift()
    if (byId.has(n)) order.push(n)
    if (nodes.get(n).line != null || byId.has(n)) lines.push(n)
    for (const u of users.get(n) || []) { indeg.set(u, indeg.get(u) - 1); if (!indeg.get(u)) ready.push(u) }
  }
  return {chain_ok: !cycles.length && !unresolved.length && !violations.length, order, order_with_external: lines, blocked_by, cycles, unresolved, violations, owner_open: open4o, shows_4o,
    conditional_active: [...active].filter(id => optional(byId.get(id)))}
}
function planPreview(repo, only) {
  const U = loadUnits(repo), pf = path.join(repo, 'POLISH.md')
  if (!isFile(pf)) fail('POLISH.md not found in ' + repo)
  const E = polishEntries(read(pf))
  let win = null
  if (isFile(path.join(repo, STATE))) { const s = jsonAt(path.join(repo, STATE)); if (isObj(s) && ['A', 'B', 'C'].includes(s.anchor4_window)) win = s.anchor4_window }
  const ps = only ? [only] : win ? [win] : ['A', 'B', 'C']
  const owner = Object.fromEntries(U.items.filter(it => isObj(it) && isObj(it.owner_input)).map(it => [it.item, {key: it.owner_input.key, answered: answered(repo, it.owner_input)}]))
  return {reason: 'plan', anchor4_window: win, owner_inputs: owner, placements: Object.fromEntries(ps.map(p => [p, previewOne(repo, U.items, E, p)]))}
}

// ---------------------------------------------------------------- self-test
function selfTest(REPO) {
  const cases = [], tmps = []
  const add = (name, ok, detail) => cases.push({name, ok: !!ok, detail: detail === undefined ? '' : String(detail)})
  const tryc = (name, fn) => { try { fn() } catch (e) { add(name, false, e.message) } }
  const mk = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'anchor-drift-')); tmps.push(d); return d }
  const put = (d, rel, text) => { mkp(path.join(d, rel)); fs.writeFileSync(path.join(d, rel), text) }
  const run = (args, json = true) => { const r = cp.spawnSync(process.execPath, [__filename, ...args], {encoding: 'utf8'}); let j = null; if (json) try { j = JSON.parse(r.stdout) } catch {} return {code: r.status, j, out: r.stdout, err: r.stderr, one: r.stdout.split('\n').length === 2 && r.stdout.endsWith('\n')} }
  const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b))
  try {
    if (!REPO) throw new Error('no repo (POLISH.md and maps-site/) above ' + __dirname)
    const mcFile = path.join(REPO, 'tools/mobile-capture.js'), mcText = read(mcFile), mc = MC(REPO)
    // the op literal, the lock path, the profiles
    tryc('OPS equals the array after "const OPS = [" in tools/mobile-capture.js', () => {
      const l = mcText.split('\n').find(x => x.startsWith('const OPS = ['))
      const theirs = l && new Function('return ' + l.slice('const OPS = '.length).replace(/\s*\/\/.*$/, ''))()
      add('OPS equals the array after "const OPS = [" in tools/mobile-capture.js', same(theirs, OPS), JSON.stringify(theirs))
    })
    tryc('lintAccept takes every OPS op and refuses another', () => {
      const lint = op => mc.lintAccept({unit: 'T', profiles: ['desktop'], gates: [], waive: Object.fromEntries(['UG1', 'UG2', 'UG3', 'UG4', 'UG5', 'UG6', 'UG7', 'UG8', 'UG9', 'UG10', 'UG11'].map(g => [g, 'self-test waiver'])),
        checks: [{key: 'a.b.c', op, value: op === 'between' ? [0, 1] : op === 'absent' ? undefined : 1, tol: 0.1}]})
      const bad = OPS.filter(op => lint(op).length)
      add('lintAccept takes every OPS op and refuses another', !bad.length && lint('~=').some(e => /unknown op/.test(e)), bad.join(',') || 'all ' + OPS.length)
    })
    add('LOCK_FILE equals the tools/mobile-capture.js literal', mcText.includes("const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')") && LOCK_FILE === path.join(os.tmpdir(), 'annals-mobile-capture.lock'), LOCK_FILE)
    add('PROFILES export has the five keys', same(Object.keys(mc.PROFILES), ['iphone13', 'pixel7', 'landscape', 'desktop', 'desktop2x']), Object.keys(mc.PROFILES).join(','))
    tryc('BUSY_RE equals tools/living-drift.js', () => { const t = read(path.join(REPO, 'tools/living-drift.js')); add('BUSY_RE equals tools/living-drift.js', t.includes("const BUSY_RE = '" + BUSY_RE + "'"), BUSY_RE) })
    tryc('TREE equals tools/mobile-tree.js', () => { const t = read(path.join(REPO, 'tools/mobile-tree.js')); add('TREE equals tools/mobile-tree.js', t.includes('const TREE = ' + JSON.stringify(TREE).replace(/","/g, "', '").replace(/^\["/, "['").replace(/"\]$/, "']")), TREE.join(' ')) })
    add('FNV-1a 32 vectors', fnv('') === '811c9dc5' && fnv('a') === 'e40c292c' && fnv('foobar') === 'bf9cf968')

    // --lint-accept and --score agree with mobile-capture on mobile's own fixtures
    tryc('--lint-accept agrees with lintAccept on docs/mobile/accept/*.json', () => {
      const dir = path.join(REPO, 'docs/mobile/accept'), fsx = isDir(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [], bad = []
      for (const f of fsx) { const r = run(['--lint-accept', path.join(dir, f), '--repo', REPO]), want = mc.lintAccept(JSON.parse(read(path.join(dir, f)))); if (!r.j || !same(r.j.errors, want) || r.code !== (want.length ? 1 : 0)) bad.push(f) }
      add('--lint-accept agrees with lintAccept on docs/mobile/accept/*.json', fsx.length > 0 && !bad.length, fsx.length + ' files' + (bad.length ? ', disagree: ' + bad.join(',') : ''))
    })
    const T = mk()
    tryc('--lint-accept: AN32 allowed_declared', () => {
      const base = JSON.parse(read(path.join(REPO, 'docs/mobile/accept', fs.readdirSync(path.join(REPO, 'docs/mobile/accept')).find(f => f.endsWith('.json')))))
      const good = {...base, declared_change_keys: ['atlas.iphone13.first_load.bytes'], allowed_declared: ['atlas.iphone13.first_load.bytes', 'atlas.desktop.first_load.bytes']}
      put(T, 'acc-good.json', JSON.stringify(good)); put(T, 'acc-wild.json', JSON.stringify({...good, allowed_declared: ['atlas.*.cityCanvasSha']})); put(T, 'acc-out.json', JSON.stringify({...good, declared_change_keys: ['atlas.pixel7.first_load.bytes']}))
      const g = run(['--lint-accept', path.join(T, 'acc-good.json'), '--repo', REPO]), w = run(['--lint-accept', path.join(T, 'acc-wild.json'), '--repo', REPO]), o2 = run(['--lint-accept', path.join(T, 'acc-out.json'), '--repo', REPO])
      add('--lint-accept: AN32 allowed_declared', g.code === 0 && w.code === 1 && w.j.errors.some(e => /allowed_declared/.test(e)) && o2.code === 1 && o2.j.errors.some(e => /outside allowed_declared/.test(e)), 'good ' + g.code + ', wildcard ' + w.code + ', surplus ' + o2.code)
      const u = run(['--lint-accept', path.join(T, 'nope.json'), '--repo', REPO])
      add('--lint-accept: unreadable file exits 1', u.code === 1 && u.j && u.j.ok === false, 'exit ' + u.code)
    })
    tryc('--score agrees with acceptScore on a mobile fixture', () => {
      const pairs = ['A-U1', 'A-U3', 'D3'].filter(n => isFile(path.join(REPO, 'docs/mobile/accept', n + '.json')) && isFile(path.join(REPO, 'docs/mobile/captures', n + '.json')))
      const rr = refResolver(REPO, []), bad = []
      for (const n of pairs) {
        const acc = JSON.parse(read(path.join(REPO, 'docs/mobile/accept', n + '.json'))), cap = JSON.parse(read(path.join(REPO, 'docs/mobile/captures', n + '.json')))
        const want = mc.acceptScore(acc, cap, rr, {allowStale: true}), r = run(['--score', 'docs/mobile/accept/' + n + '.json', '--capture', 'docs/mobile/captures/' + n + '.json', '--allow-stale', '--repo', REPO])
        if (!r.j || !same(r.j, JSON.parse(JSON.stringify(want))) || r.code !== (want.pass ? 0 : 1) || !r.one) bad.push(n)
      }
      add('--score agrees with acceptScore on mobile fixtures', pairs.length > 0 && !bad.length, pairs.join(',') + (bad.length ? ' disagree: ' + bad.join(',') : ''))
    })
    tryc('--score on a synthetic accept: pass, fail, refs, AN32 surplus', () => {
      const W = Object.fromEntries(['UG1', 'UG2', 'UG3', 'UG4', 'UG5', 'UG6', 'UG7', 'UG8', 'UG9', 'UG10', 'UG11'].map(g => [g, 'anchor self-test waiver']))
      const acc = {unit: 'ST1', profiles: ['desktop'], gates: [], waive: W, baseline: 'BEFORE', checks: [{key: 'cam.ease_down.dz_max', op: '<=', value: 0.001, unit: 'zoom', finding: 'shift:maxzoom-ease-down'}, {key: 'reg.rms', op: 'between', value: [0, 4]}]}
      put(T, 'st1.json', JSON.stringify(acc)); put(T, 'before.json', JSON.stringify({x: 1})); put(T, 'cap-ok.json', JSON.stringify({cam: {ease_down: {dz_max: 0}}, reg: {rms: 3.5}})); put(T, 'cap-bad.json', JSON.stringify({cam: {ease_down: {dz_max: 3}}, reg: {rms: 3.5}}))
      const ref = 'BEFORE=' + path.join(T, 'before.json'), ok = run(['--score', path.join(T, 'st1.json'), '--capture', path.join(T, 'cap-ok.json'), '--ref', ref, '--repo', REPO]), bad = run(['--score', path.join(T, 'st1.json'), '--capture', path.join(T, 'cap-bad.json'), '--ref', ref, '--repo', REPO])
      const want = mc.acceptScore(acc, JSON.parse(read(path.join(T, 'cap-bad.json'))), refResolver(REPO, [ref]), {})
      const nob = run(['--score', path.join(T, 'st1.json'), '--capture', path.join(T, 'cap-ok.json'), '--repo', REPO])
      put(T, 'st2.json', JSON.stringify({...acc, declared_change_keys: ['atlas.desktop.first_load.bytes'], allowed_declared: []}))
      const sur = run(['--score', path.join(T, 'st2.json'), '--capture', path.join(T, 'cap-ok.json'), '--ref', ref, '--repo', REPO])
      add('--score on a synthetic accept: pass, fail, refs, AN32 surplus', ok.code === 0 && ok.j.pass === true && bad.code === 1 && same(bad.j, JSON.parse(JSON.stringify(want))) && bad.j.failing.length === 1 && bad.j.failing[0].key === 'cam.ease_down.dz_max' &&
        nob.code === 1 && nob.j.failing.some(f => f.key === 'baseline.BEFORE') && sur.code === 1 && sur.j.failing[0].key === 'lint', 'ok ' + ok.code + ', bad ' + bad.code + ', no ref ' + nob.code + ', surplus ' + sur.code)
      const bc = run(['--score', path.join(T, 'st1.json'), '--capture', path.join(T, 'nope.json'), '--repo', REPO])
      add('--score: unreadable capture exits 1 with one failing entry', bc.code === 1 && bc.j && bc.j.pass === false && bc.j.failing[0].key === 'score.error', 'exit ' + bc.code)
    })

    // --staged
    tryc('--staged', () => {
      const d = mk(), files = {}
      for (const r of [...Object.keys(STAGED), ...DOCS_LISTED]) { put(d, r, 'x ' + r + '\n'); files[r] = sha('x ' + r + '\n') }
      put(d, DELIVERED, JSON.stringify({date: '2026-12-24', files}))
      const r0 = run(['--staged', '--repo', d])
      put(d, 'docs/anchor/README.md', 'changed\n'); const r1 = run(['--staged', '--repo', d]); put(d, 'docs/anchor/README.md', 'x docs/anchor/README.md\n')
      for (const r of Object.keys(STAGED)) { put(d, STAGED[r], read(path.join(d, r))); fs.unlinkSync(path.join(d, r)) }
      const r2 = run(['--staged', '--repo', d])
      put(d, STAGED['docs/anchor/design/tools/anchor-drift.js'], 'other\n'); const r3 = run(['--staged', '--repo', d])
      const f2 = {...files}; delete f2['docs/anchor/units.json']; put(d, DELIVERED, JSON.stringify({files: f2})); const r4 = run(['--staged', '--repo', d])
      fs.unlinkSync(path.join(d, DELIVERED)); const r5 = run(['--staged', '--repo', d])
      add('--staged: match, one changed byte, installed copies, missing listing, no DELIVERED', r0.code === 0 && lenOk(r0.j) && r0.j.pass && r0.j.checked === 7 && r1.code === 1 && same(r1.j.bad, ['docs/anchor/README.md']) &&
        r2.code === 0 && r2.j.rows.filter(x => x.where === 'installed').length === 3 && r3.code === 1 && same(r3.j.bad, ['docs/anchor/design/tools/anchor-drift.js']) && r4.code === 1 && same(r4.j.unlisted, ['docs/anchor/units.json']) && r5.code === 1 && r5.j.ok === false,
        [r0, r1, r2, r3, r4, r5].map(r => r.code).join(','))
    })

    // --hold
    tryc('--hold', () => {
      const d = mk()
      const P = ['# POLISH', '', '- [ ] **Mobile 15 · Real-device pass (OWNER-RUN)** — excluded', '- [ ] **Mobile rebase · trio cityCanvasSha re-cut (central)** — not a Mobile N line', '- [ ] **Mobile · Filigree 3 phone slice pass (script)** — x',
        '- [ ] **Anchor 3 · Rings (anchor data)** — x', '- [ ] **Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN)** — x', '- [ ] **Filigree 4 · Review → punch list (USER REQUEST)** — x',
        '- [ ] **Anchor 7 · Detail past the plan** — x', '- [ ] **Living 3 · Implementation → the living chart (USER REQUEST, MULTI-RUN)** — x', ''].join('\n')
      put(d, 'POLISH.md', P); fs.mkdirSync(path.join(d, 'maps-site'))
      put(d, UNITS, JSON.stringify({version: 1, items: [{item: 'Anchor 3', polish_title: 'Anchor 3 · Rings (anchor data)', units: [{id: 'A3-U1', files: ['maps-site/data/city-anchors.json', 'maps-site/index.html (Summarch literal)']}]},
        {item: 'Anchor 7', polish_title: 'Anchor 7 · Detail past the plan', units: [{id: 'A7-U1', files: ['maps-site/index.html']}]}, {item: 'Anchor 7t', units: [{id: 'A7t-U1', files: ['tools/anchor-trace.js']}]}]}))
      const lf = path.join(d, 'lock'), H = (item, busy) => holdRead(d, busy || [], {item, lockFile: lf})
      let h = H()
      add('--hold: quiet tree is clear', !h.held && same(h.why, []) && same(h.mobile_open, []), JSON.stringify(h.why))
      put(d, 'POLISH.md', P + '- [ ] **Mobile 9 (fix 1) · Atlas lane fix (USER REQUEST)** — x\n'); h = H(); put(d, 'POLISH.md', P)
      add('--hold: an open Mobile fix line holds', h.held && same(h.mobile_open, ['Mobile 9 (fix 1) · Atlas lane fix (USER REQUEST)']), JSON.stringify(h.why))
      h = H(undefined, ['123 node tools/mobile-capture.js --atlas']); add('--hold: a running capture holds', h.held && /mobile or street tool/.test(h.why[0]), h.why[0])
      fs.writeFileSync(lf, JSON.stringify({pid: process.pid, boot: BOOT_ID, started: 'x'})); h = H()
      const live = h.held && h.lock.held && h.lock.pid === process.pid
      const dead = cp.spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))'], {encoding: 'utf8'}).stdout
      fs.writeFileSync(lf, JSON.stringify({pid: Number(dead), boot: BOOT_ID})); const hd = H()
      fs.writeFileSync(lf, JSON.stringify({pid: process.pid, boot: 'another-boot'})); const hb = H(); fs.unlinkSync(lf)
      add('--hold: the capture lock (live pid holds; dead pid or another boot does not)', live && !hd.held && !hb.held, [live, hd.held, hb.held].join(','))
      put(d, 'docs/filigree/state/3-build.json', '{}'); h = H('Anchor 3')
      put(d, 'docs/filigree/gates/4-review-c1.json', '{"pass":true}'); const h7 = H('Anchor 7'), h3 = H('Anchor 3'); fs.rmSync(path.join(d, 'docs/filigree'), {recursive: true})
      add('--hold: Filigree 3 started holds, except items below Filigree 4 once its gate passed', h.held && /Filigree 3 is started/.test(h.why[0]) && !h7.held && h7.item.below_filigree4 && h3.held, [h.held, h7.held, h3.held].join(','))
      const PD = P + '- [ ] **Filigree data — Kanae anchor nudge** — writes maps-site/data/city-anchors.json\n- [ ] **Filigree data — Hordon/Maeges anchor** — city-anchors.json\n'
      put(d, 'POLISH.md', PD); const n0 = H(), n3 = H('Anchor 3'), n7 = H('Anchor 7'), n7t = H('Anchor 7t'); put(d, 'POLISH.md', P)
      add('--hold: a Filigree data line holds only the items writing its file; R21 rows never hold', n0.held && n0.why.length === 1 && n3.held && n3.why.length === 1 && !n7.held && !n7t.held && n0.filigree.data_open[1].r21, [n0.held, n3.held, n7.held, n7t.held].join(','))
      put(d, 'docs/living/state/3-build.json', '{}'); h = H(); fs.rmSync(path.join(d, 'docs/living'), {recursive: true})
      add('--hold: a started Living 3 holds', h.held && /Living 3/.test(h.why[0]), h.why.join('; '))
      const cli = run(['--hold', '--item', 'Anchor 7', '--repo', d]), bad = run(['--hold', '--item', 'Anchor 99', '--repo', d])
      add('--hold CLI: exit 0, one line, len digest; unknown item exits 1', cli.code === 0 && cli.one && lenOk(cli.j) && cli.j.item.id === 'Anchor 7' && bad.code === 1 && bad.j.ok === false, 'exit ' + cli.code + '/' + bad.code)
      const nested = path.join(d, 'docs/anchor/design/tools'), inst = path.join(d, 'tools')
      fs.mkdirSync(nested, {recursive: true}); fs.mkdirSync(inst, {recursive: true}); fs.copyFileSync(__filename, path.join(nested, 'anchor-drift.js')); fs.copyFileSync(__filename, path.join(inst, 'anchor-drift.js'))
      const rs = cp.spawnSync(process.execPath, [path.join(nested, 'anchor-drift.js'), '--hold', '--item', 'Anchor 7'], {encoding: 'utf8', cwd: os.tmpdir()}), ri = cp.spawnSync(process.execPath, [path.join(inst, 'anchor-drift.js'), '--hold', '--item', 'Anchor 7'], {encoding: 'utf8', cwd: os.tmpdir()})
      add('default --repo walks up from the staged and the installed location', rs.status === 0 && ri.status === 0 && JSON.parse(rs.stdout).item.id === 'Anchor 7' && JSON.parse(ri.stdout).item.id === 'Anchor 7', rs.status + '/' + ri.status)
    })

    // --install-window, against tools/living-drift.js on the same trees
    tryc('--install-window', () => {
      const U = [{id: 'D3', run: 'Mobile 4'}, {id: 'A-U1', run: 'Mobile 4'}, {id: 'D1', run: 'Mobile 3'}, {id: 'S-U1', run: 'Mobile 10'}, {id: 'G9', run: 'Mobile 9'}, {id: 'F9', run: 'Mobile 9 (fix 1)'}]
      const open9 = '- [ ] **Mobile 9 · Atlas lane review (USER REQUEST)** — x\n- [ ] **Mobile 14 · Sim lane review (USER REQUEST)** — x\n', done9 = '- [x] **Mobile 9 · Atlas lane review (USER REQUEST)** — x\n- [x] **Mobile 14 · Sim lane review (USER REQUEST)** — x\n'
      const tree = (st, polish, anchorStaged) => {
        const d = mk()
        put(d, 'docs/mobile/units.json', JSON.stringify(U)); put(d, 'docs/mobile/state.json', JSON.stringify({units: st})); put(d, 'POLISH.md', polish); fs.mkdirSync(path.join(d, 'maps-site'))
        for (const n of ['living-1-research', 'living-2-plan', 'living-3-build', 'living-4-review']) put(d, 'docs/living/design/workflows/' + n + '.js', '')
        if (anchorStaged) for (const r of Object.keys(STAGED)) put(d, r, '')
        return d
      }
      const T6 = [
        ['no lane unit passed, no flag', {D1: {status: 'passed'}}, open9, false, {open: false, path: null, edit_ok: false}],
        ['no lane unit passed, --idle-confirmed', {D1: {status: 'passed'}}, open9, true, {open: true, path: 'idle-confirmed', edit_ok: true}],
        ['D3 passed, Mobile 9 open, --idle-confirmed', {D3: {status: 'passed'}}, open9, true, {open: false, edit_ok: false}],
        ['reviews checked', {D3: {status: 'passed'}}, done9, false, {open: true, path: 'reviews-checked', idle_unverifiable: false}],
        ['reviews checked, Mobile 9 fix 1 open', {D3: {status: 'passed'}}, done9 + '- [ ] **Mobile 9 fix 1 · Atlas lane fix (USER REQUEST)** — x\n', false, {open: false, edit_ok: false}],
        ['reviews checked, Mobile 5b open', {D3: {status: 'passed'}}, done9 + '- [ ] **Mobile 5b · absolute bands (OWNER-GATED)** — x\n', false, {open: false}]
      ]
      const pick = j => j && {open: j.open, path: j.path, edit_ok: j.edit_ok, idle_unverifiable: j.idle_unverifiable, lanes: j.lanes}
      const LD = path.join(REPO, 'tools/living-drift.js')
      for (const [name, st, polish, idle, want] of T6) {
        const d = tree(st, polish, true), w = windowRead(d, idle, [])
        add('--install-window logic: ' + name, Object.entries(want).every(([k, v]) => same(w[k], v)), JSON.stringify({open: w.open, path: w.path, why: w.why}).slice(0, 200))
        let agree = false, det = ''
        for (let i = 0; i < 3 && !agree; i++) {
          const fl = ['--install-window', '--repo', d].concat(idle ? ['--idle-confirmed'] : []), a = run(fl), l = cp.spawnSync(process.execPath, [LD, ...fl], {encoding: 'utf8'})
          let lj = null; try { lj = JSON.parse(l.stdout) } catch {}
          agree = a.code === 0 && a.one && lenOk(a.j) && l.status === 0 && same(pick(a.j), pick(lj)); det = 'anchor ' + (a.j && a.j.open) + ', living ' + (lj && lj.open) + (a.j && a.j.busy.length ? ' (a capture is running: both closed)' : '')
        }
        add('--install-window agrees with tools/living-drift.js: ' + name, agree, det)
      }
      const d = tree({D3: {status: 'passed'}}, done9, false), w = windowRead(d, false, [])
      add('--install-window: closed while the anchor files are not staged', !w.open && w.edit_ok && w.why.some(x => /anchor staged 0/.test(x)), w.why.join('; '))
      const b = windowRead(tree({}, done9, true), true, ['123 node tools/mobile-capture.js --atlas'])
      add('--install-window: a running capture closes it', !b.open && !b.edit_ok, b.why[0])
    })

    // snapshot / check / restore
    tryc('snapshot/check/restore', () => {
      const R = mk(), SNAP = path.join(R, 'docs/anchor/shots/loop'), W = (rel, s) => put(R, rel, s), RD = rel => read(path.join(R, rel)), S = rel => sha(fs.readFileSync(path.join(R, rel)))
      const go = (args, name) => { const r = run([...args, '--repo', R]); if (!(r.code === 0 && r.one && lenOk(r.j))) throw new Error(name + ': ' + r.out + r.err); return r.j }
      const no = (args, name) => { const r = run([...args, '--repo', R]); if (!(r.code === 1 && r.one && r.j && r.j.ok === false)) throw new Error(name + ' was not refused: ' + r.out); return r.j }
      W('POLISH.md', '# p\n'); W('index.html', '<html><script>var a = 1</script></html>\n'); W('maps-site/index.html', '<html><script>let b = 2</script></html>\n'); W('maps-site/data/city-anchors.json', '{}\n')
      W('tools/x.js', '// x\n'); W('tools/street-drift.js', '// d\n'); W('.claude/workflows/w.js', '// w\n'); W('server.js', '// s\n'); W('docs/other.md', 'o\n')
      W('docs/anchor/accept/A3-U1.json', '{"a":1}\n'); W('docs/anchor/accept/A3-U1.red.json', '{"r":1}\n'); W(ANSWERS, '{"o":1}\n'); W('.git/HEAD', 'ref\n')
      W(UNITS, JSON.stringify({version: 1, items: [{item: 'Anchor 3', units: [{id: 'A3-U1', files: ['maps-site/data/city-anchors.json', 'maps-site/index.html (Summarch literal)', 'docs/anchor/data/']}]}]}))
      const s1 = go(['snapshot', 'A3-U1', '--snap', SNAP], 'snapshot')
      add('snapshot: files from units.json, three guard shas, trees', same(s1.manifest, {dirs: ['docs/anchor/data/'], files: {'maps-site/data/city-anchors.json': S('maps-site/data/city-anchors.json'), 'maps-site/index.html': S('maps-site/index.html')}}) &&
        s1.accept_sha === S('docs/anchor/accept/A3-U1.json') && s1.red_sha === S('docs/anchor/accept/A3-U1.red.json') && s1.owner_sha === S(ANSWERS) && s1.tree_n === 7 && same(Object.keys(s1.pipeline_sha), ['.claude/workflows/w.js', 'tools/street-drift.js']), JSON.stringify(s1.manifest))
      let c = go(['check', 'A3-U1', '--snap', SNAP], 'check')
      add('check after snapshot: nothing changed, ug1 OK', same(c.changed, []) && same(c.tree_changed, []) && c.ug1.index === 'OK 1' && c.ug1.atlas === 'OK 1', JSON.stringify(c.changed))
      W('maps-site/data/city-anchors.json', '{"x":1}\n'); W('docs/anchor/data/aliases.json', '{}\n'); W('tools/new.js', '//\n'); W('docs/anchor/accept/A3-U1.red.json', '{"r":2}\n'); W(ANSWERS, '{"o":2}\n'); W('docs/other.md', 'o2\n'); W('docs/anchor/shots/A3-U1/x.png', 'png')
      c = go(['check', '--unit', 'A3-U1', '--snap', SNAP], 'check 2')
      add('check: changed lists the edits (not shots), the red and owner guards moved', same(c.changed, ['docs/anchor/accept/A3-U1.red.json', 'docs/anchor/data/aliases.json', ANSWERS, 'docs/other.md', 'maps-site/data/city-anchors.json', 'tools/new.js']) &&
        same(c.tree_changed, ['maps-site/data/city-anchors.json', 'tools/new.js']) && c.red_sha !== s1.red_sha && c.owner_sha !== s1.owner_sha && c.accept_sha === s1.accept_sha, JSON.stringify(c.changed))
      const r1 = go(['restore', 'A3-U1', '--snap', SNAP], 'restore')
      add('restore: reverts unit files, guards and tree; leaves docs/other.md and shots', same(r1.reverted, ['docs/anchor/accept/A3-U1.red.json', 'docs/anchor/data/aliases.json', ANSWERS, 'maps-site/data/city-anchors.json', 'tools/new.js']) &&
        same(r1.tree_changed, []) && r1.red_sha === s1.red_sha && r1.owner_sha === s1.owner_sha && RD('docs/other.md') === 'o2\n' && isFile(path.join(R, 'docs/anchor/shots/A3-U1/x.png')), JSON.stringify(r1.reverted))
      add('second restore reverts nothing', same(go(['restore', 'A3-U1', '--snap', SNAP], 'restore 2').reverted, []))
      W('docs/victim.txt', 'SECRET\n'); fs.unlinkSync(path.join(R, 'tools/x.js')); fs.symlinkSync(path.join(R, 'docs/victim.txt'), path.join(R, 'tools/x.js'))
      const r3 = go(['restore', 'A3-U1', '--snap', SNAP], 'restore over a link')
      add('restore replaces a symlinked target and never writes through it', same(r3.reverted, ['tools/x.js']) && RD('docs/victim.txt') === 'SECRET\n' && fs.lstatSync(path.join(R, 'tools/x.js')).isFile())
      const t = go(['snapshot', 'T2', '--snap', SNAP, '--files', '["maps-site/data/"]', '--prune', 'A3-U1'], 'snapshot T2')
      add('--files and --prune; absent guards are null', t.accept_sha === null && t.red_sha === null && !fs.existsSync(path.join(SNAP, 'A3-U1/tree')) && isFile(path.join(SNAP, 'A3-U1/manifest.json')))
      for (const e of ['.claude/x', 'tools/anchor-drift.js', 'docs/mobile/x.json', 'docs/anchor/accept/x.json', ANSWERS, 'docs/anchor/design/x.js', '../x', 'a//b']) no(['snapshot', 'T3', '--snap', SNAP, '--files', JSON.stringify([e])], 'files entry ' + e)
      no(['snapshot', 'T3', '--snap', R, '--files', '[]'], '--snap = repo root'); no(['snapshot', 'T3', '--snap', 'rel/dir', '--files', '[]'], 'relative --snap'); no(['check', 'T9', '--snap', SNAP], 'check without a snapshot'); no(['snapshot', 'NOPE', '--snap', SNAP], 'unit not in units.json')
      add('snapshot refusals (other tracks, central files, .claude, unsafe paths, bad --snap) write nothing', !fs.existsSync(path.join(SNAP, 'T3')))
      const dflt = go(['snapshot', 'T4', '--files', '[]'], 'default --snap')
      add('default --snap is docs/anchor/shots/loop', isFile(path.join(R, 'docs/anchor/shots/loop/T4/marker')) && dflt.tree_n === 7)
      const tam = {...c, sum: c.sum.replace(/^./, ch => ch === 'a' ? 'b' : 'a')}
      add('relay: one altered sum digit fails the len/sum check', lenOk(c) && !lenOk(tam))
    })

    // --plan-preview on a fixture units.json
    tryc('--plan-preview', () => {
      const F4 = 'Filigree 4 · Review → punch list', CENSUS = 'Census second pass — orphan ○ dots & unmarkered towns', TRACED = 'Traced road network (USER FLAG)', MRB = 'Mobile rebase · trio cityCanvasSha re-cut (central)', LRF = 'Living re-freeze · LV5/LV6 after Anchor 4'
      const FIX = [['Anchor 0r', []], ['Anchor 0', ['Anchor 0r', 'Mobile 9', 'Mobile 14']], ['Anchor 1a', ['Anchor 0']], ['Anchor 2', ['Anchor 1a']], ['Anchor 1b', ['Anchor 1a']],
        ['Anchor 4o', ['Anchor 1b'], {kind: 'owner', owner_input: {file: ANSWERS, key: 'epeshu_scale_pick', range: [0.6, 1.0]}}], ['Anchor 3', ['Anchor 1b']],
        ['Anchor 4', ['Anchor 4o', 'Anchor 2', 'Anchor 3'], {depends_on_by_window: {A: [], B: [F4], C: [F4, 'Anchor 6', 'Anchor 7']}}], ['Anchor 4f', ['Anchor 4'], {conditional: true}], ['Anchor 4r', ['Anchor 4']],
        ['Anchor 3c', [CENSUS, 'Anchor 3']], ['Anchor 5', ['Anchor 2', 'Anchor 3', 'Anchor 3c'], {depends_on_window_a: ['Anchor 4']}], ['Anchor 6', [F4, TRACED, 'Anchor 5'], {depends_on_by_window: {B: ['Anchor 4f']}}],
        [MRB, ['Anchor 6']], ['Anchor 7t', ['Anchor 1a']], ['Anchor 7a', ['Anchor 6', 'Anchor 7t', F4]], ['Anchor 7d', ['Anchor 7a']], ['Anchor 7', ['Anchor 7a', 'Anchor 6', 'Anchor 5']],
        [LRF, ['Anchor 4', LIVING1], {conditional: true}], ['Anchor 8', ['Anchor 7t', 'Anchor 7', 'Anchor 4'], {depends_on_by_window: {C: ['Anchor 4f']}}], ['Anchor 9', ['Anchor 8']], ['Anchor 9r', ['Anchor 9']]]
      const title = id => /^Anchor /.test(id) ? id + ' · fixture' : id
      const units = (mut) => ({version: 1, items: FIX.map(([id, deps, x]) => mut({item: id, polish_title: title(id), depends_on: deps, depends_on_window_a: [], depends_on_by_window: {A: [], B: [], C: []}, conditional: false, owner_input: null, units: [], ...(x || {})}))})
      const polish = done => ['# P', '', ...FIX.filter(([id, , x]) => !(x && x.conditional)).map(([id]) => '- [' + (done(id) ? 'x' : ' ') + '] **' + title(id) + '** — x'),
        ...['Mobile 9 · Atlas lane review (USER REQUEST)', 'Mobile 14 · Sim lane review (USER REQUEST)', TRACED, CENSUS, F4 + ' (USER REQUEST)', LIVING1].map(t => '- [' + (done(t) ? 'x' : ' ') + '] **' + t + '** — x'), ''].join('\n')
      const tree = (mut, done, extra) => { const d = mk(); fs.mkdirSync(path.join(d, 'maps-site')); put(d, 'POLISH.md', polish(done || (id => id === 'Anchor 0r'))); put(d, UNITS, JSON.stringify(units(mut || (x => x)))); put(d, ANSWERS, JSON.stringify(extra && extra.answers || {})); if (extra && extra.state) put(d, STATE, JSON.stringify(extra.state)); return d }
      const pv = (d, p) => { const r = run(['--plan-preview', '--repo', d].concat(p ? ['--placement', p] : [])); if (r.code !== 0 || !r.one || !lenOk(r.j) || r.j.reason !== 'plan') throw new Error('preview: ' + r.out + r.err); return r.j }
      const d0 = tree(), j = pv(d0), A = j.placements.A, B = j.placements.B, C = j.placements.C
      add('preview: all three placements, chain_ok, no cycle', same(Object.keys(j.placements), ['A', 'B', 'C']) && A.chain_ok && B.chain_ok && C.chain_ok && !A.cycles.length && !B.cycles.length && !C.cycles.length && j.owner_inputs['Anchor 4o'].answered === false,
        JSON.stringify([A.violations, B.violations, C.violations, A.unresolved]).slice(0, 300))
      add('preview: with 4o open only 4, 4f, 4r, 8, 9, 9r show it', same(A.shows_4o.sort(), ['Anchor 4', 'Anchor 4r', 'Anchor 8', 'Anchor 9', 'Anchor 9r']) && same(B.shows_4o.sort(), ALLOWED_4O) && same(C.shows_4o.sort(), ALLOWED_4O),
        A.shows_4o.join(',') + ' | ' + C.shows_4o.join(','))
      add('preview C: Anchor 6, the Mobile rebase line, 7t, 7a, 7d, 7 and Living 1 are not held by 4o', ['Anchor 6', MRB, 'Anchor 7t', 'Anchor 7a', 'Anchor 7d', 'Anchor 7', LIVING1].every(n => Array.isArray(C.blocked_by[n]) && !C.blocked_by[n].includes(OWNER_4O)) &&
        C.blocked_by['Anchor 4'].includes('Anchor 7') && C.blocked_by[LIVING1].includes('Anchor 7') && !C.blocked_by[LIVING1].includes('Anchor 8'), JSON.stringify(C.blocked_by[LIVING1]))
      const at = (o, n) => o.order.indexOf(n)
      add('preview order: A puts 4 before 5; B puts 4 and 4f above 6; C parks 4 and 4f between 7 and 8', at(A, 'Anchor 4') < at(A, 'Anchor 5') && at(A, 'Anchor 4f') < 0 && at(B, 'Anchor 7') > at(B, 'Anchor 6') && at(B, 'Anchor 4') < at(B, 'Anchor 4f') && at(B, 'Anchor 4f') < at(B, 'Anchor 6') &&
        at(C, 'Anchor 7') < at(C, 'Anchor 4') && at(C, 'Anchor 4') < at(C, 'Anchor 4f') && at(C, 'Anchor 4f') < at(C, 'Anchor 8') && C.order.length === 21 && at(C, LRF) < 0, C.order.join(' > '))
      add('preview A: an open 4o never holds Anchor 5 through its window edge', !A.blocked_by['Anchor 5'].includes('Anchor 4') && !A.blocked_by['Anchor 5'].includes(OWNER_4O) && A.blocked_by['Anchor 4'].includes(OWNER_4O), JSON.stringify(A.blocked_by['Anchor 5']))
      const ja = pv(tree(null, null, {answers: {epeshu_scale_pick: {s: 0.8, from: 'x'}}}), 'A')
      add('preview with 4o answered: one placement asked, Anchor 5 waits for Anchor 4 in A', same(Object.keys(ja.placements), ['A']) && ja.placements.A.chain_ok && ja.placements.A.blocked_by['Anchor 5'].includes('Anchor 4') && ja.owner_inputs['Anchor 4o'].answered, JSON.stringify(ja.placements.A.blocked_by['Anchor 5']))
      const jw = pv(tree(null, null, {state: {anchor4_window: 'C'}})), jo = pv(tree(null, null, {state: {anchor4_window: 'C'}}), 'B')
      add('preview reads anchor4_window; --placement overrides it', jw.anchor4_window === 'C' && same(Object.keys(jw.placements), ['C']) && same(Object.keys(jo.placements), ['B']))
      const hard = pv(tree(it => it.item === 'Anchor 5' ? {...it, depends_on: it.depends_on.concat('Anchor 4')} : it), 'A').placements.A
      add('preview: a hard 4o path to Anchor 5 is chain_ok:false', !hard.chain_ok && hard.violations.some(v => v.item === 'Anchor 5') && hard.violations.some(v => v.item === LIVING1) === false, JSON.stringify(hard.violations).slice(0, 200))
      const cyc = pv(tree(it => it.item === 'Anchor 1a' ? {...it, depends_on: ['Anchor 0', 'Anchor 2']} : it), 'C').placements.C
      add('preview: a cycle is chain_ok:false, never a throw', !cyc.chain_ok && cyc.cycles.length > 0 && cyc.cycles[0].includes('Anchor 2'), JSON.stringify(cyc.cycles[0]))
      const un = pv(tree(it => it.item === 'Anchor 7t' ? {...it, depends_on: ['Anchor 1a', 'Nope 1'], depends_on_by_window: 'junk', units: 'junk'} : it), 'B').placements.B
      add('preview: an unresolved dependency or a malformed field is chain_ok:false or ignored, never a throw', !un.chain_ok && same(un.unresolved, [{item: 'Anchor 7t', dep: 'Nope 1'}]))
      const late = pv(tree(null, id => !['Anchor 4o', 'Anchor 4', 'Anchor 4f', 'Anchor 4r', 'Anchor 8', 'Anchor 9', 'Anchor 9r', LIVING1].includes(id)), 'C').placements.C
      add('preview C: with only 4o open, Living 1 is held by nothing', same(late.blocked_by[LIVING1], []) && late.chain_ok, JSON.stringify(late.blocked_by[LIVING1]))
      const raised = tree(null, null), pr = read(path.join(raised, 'POLISH.md')) + '- [ ] **' + LRF + '** — raised too early\n'; put(raised, 'POLISH.md', pr)
      const rz = pv(raised, 'C').placements.C
      add('preview: a raised re-freeze line while 4o is open is chain_ok:false', !rz.chain_ok && rz.violations.some(v => v.item === LRF) && rz.conditional_active.includes(LRF))
      const bad = mk(); fs.mkdirSync(path.join(bad, 'maps-site')); put(bad, 'POLISH.md', '# p\n'); put(bad, UNITS, '{"items": 3}'); const rb = run(['--plan-preview', '--repo', bad])
      add('preview: an unreadable units.json exits 1 with ok:false', rb.code === 1 && rb.j && rb.j.ok === false, rb.out.trim())
    })

    // --byte-leaves
    tryc('--byte-leaves', () => {
      const d = mk(), PR = Object.keys(mc.PROFILES)
      fs.mkdirSync(path.join(d, 'maps-site/data'), {recursive: true}); put(d, 'POLISH.md', '# p\n'); put(d, 'maps-site/index.html', 'x'.repeat(1000)); put(d, 'maps-site/data/city-anchors.json', '{}')
      put(d, 'maps-site/data/big.json', crypto.randomBytes(3000).toString('hex'))
      put(d, 'tools/mobile-capture.js', mcText)
      const prof = (k) => ({first_load: {bytes: 1000 + k, requests: 54, cache_hits: 0, max_asset: {path: '/maps-site/', bytes: 600}, by_cat: {html_other: {requests: 13, bytes: 500}, data: {requests: 16, bytes: 300}}}, repeat_visit: {bytes: 50, requests: 54, cache_hits: 54}})
      const capOf = (k) => ({atlas: Object.fromEntries(PR.map(p => [p, prof(k)]))})
      put(d, 'docs/mobile/captures/rebase-2.json', JSON.stringify(capOf(0))); put(d, 'docs/mobile/captures/rebase-10.json', JSON.stringify(capOf(7))); put(d, 'reh.json', JSON.stringify(capOf(1007)))
      put(d, UNITS, JSON.stringify({version: 1, items: [
        {item: 'Anchor 2', units: [{id: 'A2-U1', byte_leaves: 'code', files: ['maps-site/index.html']}]}, {item: 'Anchor 4', units: [{id: 'A4-U1', byte_leaves: 'code+fetch', files: ['maps-site/index.html', 'maps-site/data/city-registration.json']}]},
        {item: 'Anchor 3', units: [{id: 'A3-U1', byte_leaves: 'data-summarch', files: ['maps-site/data/city-anchors.json', 'maps-site/index.html (Summarch literal)']}]},
        {item: 'Anchor 3c', units: [{id: 'A3c-U1', byte_leaves: 'data', files: ['maps-site/data/city-anchors.json']}]}, {item: 'Anchor 6', units: [{id: 'A6-U1', byte_leaves: 'data', files: ['maps-site/data/big.json', 'maps-site/index.html (literal twins only)']}]},
        {item: 'Anchor 1a', units: [{id: 'A1a-U1', byte_leaves: null, files: ['tools/anchor-measure.js']}]}]}))
      const bl = (u, x) => { const r = run(['--byte-leaves', u, '--repo', d].concat(x || [])); if (r.code !== 0 || !r.one || !lenOk(r.j)) throw new Error(u + ': ' + r.out + r.err); return r.j }
      const keysOf = j => unique(j.leaves.map(l => l.key.split('.').slice(2).join('.')))
      const c2 = bl('A2-U1'), c4 = bl('A4-U1'), c3 = bl('A3-U1'), c3c = bl('A3c-U1'), c6 = bl('Anchor 6'), c1 = bl('A1a-U1')
      add('--byte-leaves: newest rebase capture, all five PROFILES keys', c2.capture === 'docs/mobile/captures/rebase-10.json' && same(c2.profiles, PR) && same(unique(c2.leaves.map(l => l.key.split('.')[1])), PR) && c2.leaves[0].ref === 1007, c2.capture)
      add('--byte-leaves: code leaves, between bound, no counts', same(keysOf(c2), ['first_load.bytes', 'first_load.max_asset.bytes', 'first_load.by_cat.html_other.bytes', 'repeat_visit.bytes']) && c2.counts.length === 0 && /^between/.test(c2.leaves[0].bound) && c2.declared_first_view_growth.requests === 0)
      add('--byte-leaves: code+fetch adds data bytes and four counts at ref + 1', keysOf(c4).includes('first_load.by_cat.data.bytes') && c4.counts.length === 4 * PR.length && c4.counts.every(x => x.value === x.ref + 1) && c4.declared_first_view_growth.requests === 1 && c4.allowed_declared.length === 9 * PR.length)
      add('--byte-leaves: data-summarch, data, data with a written big file, null', same(keysOf(c3), ['first_load.bytes', 'first_load.by_cat.data.bytes', 'first_load.by_cat.html_other.bytes', 'first_load.max_asset.bytes', 'repeat_visit.bytes']) && /^<=/.test(c3.leaves[0].bound) &&
        same(keysOf(c3c), ['first_load.bytes', 'first_load.by_cat.data.bytes', 'repeat_visit.bytes']) && c3c.notes.length === 0 && keysOf(c6).includes('first_load.max_asset.bytes') && keysOf(c6).includes('first_load.by_cat.html_other.bytes') && c1.class === null && c1.leaves.length === 0,
        keysOf(c6).join(','))
      const r = bl('A4-U1', ['--rehearsal', 'reh.json', '--capture', 'docs/mobile/captures/rebase-2.json']), ck = k => r.checks.find(x => x.key === 'atlas.iphone13.' + k)
      add('--byte-leaves --rehearsal: concrete bounds max(512 B, 1.10 × delta), counts ref + 1, lint-clean checks', same(ck('first_load.bytes').value, [1000, 1000 + 1108]) && same(ck('repeat_visit.bytes').value, [50, 562]) && ck('first_load.requests').value === 55 &&
        r.declared_first_view_growth.bytes === 1108 && mc.lintAccept({unit: 'A4-U1', profiles: PR, gates: ['UG10'], waive: Object.fromEntries(['UG1', 'UG2', 'UG3', 'UG4', 'UG5', 'UG6', 'UG7', 'UG8', 'UG9', 'UG11'].map(g => [g, 'self-test waiver'])), checks: r.checks, declared_change_keys: r.allowed_declared}).length === 0, JSON.stringify(ck('first_load.bytes')))
      const r3 = bl('A3-U1', ['--rehearsal', 'reh.json']), k3 = r3.checks.find(x => x.key === 'atlas.desktop.repeat_visit.bytes')
      add('--byte-leaves --rehearsal: data bound <= ref + max(256 B, 1.10 × delta)', k3.op === '<=' && k3.value === 50 + 256, JSON.stringify(k3))
      const nu = run(['--byte-leaves', 'NOPE', '--repo', d])
      add('--byte-leaves: an unknown unit exits 1', nu.code === 1 && nu.j.ok === false)
    })

    // usage
    tryc('usage errors exit 2', () => {
      const bad = [['--bogus'], ['--repo'], ['--hold', '--staged'], ['--score', 'x.json'], ['--plan-preview', '--placement', 'D'], ['snapshot'], ['check', 'a', 'b'], ['--hold', '--capture', 'x'], ['frob'], ['--repo', path.join(T, 'nope'), '--hold'], ['--score', 'a', '--capture', 'b', '--ref', 'noequals'], []]
      const codes = bad.map(a => cp.spawnSync(process.execPath, [__filename, ...a], {encoding: 'utf8'}).status)
      add('usage errors exit 2', codes.every(c => c === 2), codes.join(','))
    })
  } catch (e) { add('self-test', false, e.stack || e.message) } finally { for (const d of tmps) fs.rmSync(d, {recursive: true, force: true}) }
  return cases
}

// ---------------------------------------------------------------- main
function main() {
  const o = parseArgs(process.argv.slice(2))
  const REPO = o.repo !== undefined ? path.resolve(o.repo) : findRepo(__dirname)
  if (o.mode === 'self-test') {
    const cases = selfTest(REPO), ok = cases.every(c => c.ok)
    for (const c of cases) process.stdout.write((c.ok ? 'ok   ' : 'FAIL ') + c.name + (c.detail ? ' — ' + c.detail.split('\n')[0].slice(0, 160) : '') + '\n')
    process.stdout.write('anchor-drift self-test: ' + (ok ? 'ok' : 'FAIL') + ' (' + cases.filter(c => c.ok).length + '/' + cases.length + ' cases)\n')
    process.exitCode = ok ? 0 : 1; return
  }
  if (!REPO) usage('no repo (a directory holding POLISH.md and maps-site/) above ' + __dirname + ': pass --repo')
  if (o.mode === 'lint-accept' || o.mode === 'score') {
    const r = o.mode === 'lint-accept' ? lintCmd(REPO, o['lint-accept']) : scoreCmd(REPO, o)
    process.stdout.write(JSON.stringify(r.out) + '\n'); process.exitCode = r.code; return
  }
  try {
    const f = {
      hold: () => holdRead(REPO, busyList(), {item: o.item}), staged: () => stagedRead(REPO), 'install-window': () => windowRead(REPO, !!o['idle-confirmed'], busyList()),
      snapshot: () => snapshot(REPO, o), check: () => check(REPO, o), restore: () => restore(REPO, o), 'plan-preview': () => planPreview(REPO, o.placement), 'byte-leaves': () => byteLeaves(REPO, o)
    }[o.mode]()
    process.stdout.write(emit(f) + '\n')
    if (o.mode === 'staged' && !f.pass) process.exitCode = 1
  } catch (e) {
    if (!e.tool) process.stderr.write((e.stack || String(e)) + '\n')
    process.stdout.write(JSON.stringify({ok: false, error: String(e.message || e)}) + '\n')
    process.exitCode = 1
  }
}
main()
