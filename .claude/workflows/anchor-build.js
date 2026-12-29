export const meta = {
  name: 'anchor-build',
  description: 'Anchor N: run the units of one Anchor POLISH item from docs/anchor/units.json, strictly in order; per unit hold -> accept file present, red and rehearsed (sha-locked .red.json, declared keys bounded, AN32 byte leaves) -> snapshot and before-captures -> implementer -> static gates (UG1, pins, clock tokens, panes, other tracks\' flag-1 literals, scope, street and living drift) scored in code -> measurer (anchor-measure + anchor-drift --score, mobile-capture + anchor-drift --score; exit codes and failing[] scored in code) -> <=2 fixes -> single-lens review, reproduce, refute (<=2 cycles) -> restore or record',
  whenToUse: 'Run as the POLISH item "Anchor N" (1a, 1b, 2, 3, 3c, 4, 6, 7t, 7a, 7, 8), one of its fix items "Anchor N (fix K)" or a deferred entry "Anchor later · <what>", in a fresh session after Anchor 0: Workflow({name:"anchor-build", args:{item:"Anchor 2", date:"YYYY-MM-DD"}}). args.mode "plan" returns the schedule, the hold and the dependency check (every placement A/B/C until anchor4_window is recorded) and writes nothing. Returns reason "held" while node tools/anchor-drift.js --hold is not clear, "blocked" while a dependency, the owner pick (Anchor 4) or the window record is missing, "refused" when a unit lacks its central accept file, red record or rehearsal. Never runs central, owner or review items, never authors accept files, never writes .claude/ or docs/{mobile,filigree,street,living}/, never runs git; the central session commits.',
  phases: [
    {title: 'Preflight', detail: 'units.json item, state.json, owner input (Anchor 4: pick in range, anchor4_window, re-fit at the pick equal to epeshu-fit-at-pick.json), rulings overrides, the hold, the dependency check (--plan-preview), the static baseline'},
    {title: 'Hold', detail: 'per unit: node tools/anchor-drift.js --hold --item (one JSON line, length-checked in code)'},
    {title: 'Accept', detail: 'central accept files read from disk: --lint-accept, the .red.json sha lock (red on exactly its targets, identity clean, rehearsal green, surplus 0, declared set), the AN32 byte leaves from --byte-leaves; scored in code, never authored here'},
    {title: 'Snapshot', detail: 'node tools/anchor-drift.js snapshot (whole tree, unit files, accept + red + owner answers guarded); data units add the anchor-rings --plan alias resolution, refused outside maps-site/data/, maps-site/index.html, docs/anchor/data/'},
    {title: 'Before', detail: 'anchor-measure before-capture (plan-shas, footprint-shots), taken twice and compared (--compare n = 0), and, for app and data units, a mobile-capture --atlas before-capture with shots under docs/anchor/shots/'},
    {title: 'Implement', detail: 'the item model and effort; writable set = the unit files; then the anchor-drift check and the static read, scored in code'},
    {title: 'Measure', detail: 'sonnet/low runs the unit tools\' --self-test and the data tool\'s --check into captures/<unit id>.tools.json (written by the helper), anchor-measure --capture and anchor-drift --score over both (and mobile-capture --atlas + --score for app and data units); exit codes, pass and failing[] scored in code'},
    {title: 'Fix', detail: '<=2 fix rounds fed the failing keys; review fixes fed the surviving findings'},
    {title: 'Review', detail: 'single-lens finders (registration truth, camera, determinism and pins, mobile identity, voice, cross-track, acceptance conformance) -> reproduce -> refute each blocker/major -> fix -> fresh cycle (<=2)'},
    {title: 'Restore', detail: 'on failure: node tools/anchor-drift.js restore, verified in code against the snapshot; a .claude/ change halts the item'},
    {title: 'Record', detail: 'the final bytes equal to those the last passing measurement scored (scope.unmeasured); docs/anchor/state.json merged by a relay checked in code by patch length and fnv (unit status, captures, rulings overrides, pins, the item run order seq); deferred.json rows the item tripped become polish_inserts; polish_note, polish_inserts, changelog_line returned'}
  ]
}
const JOB = 'anchor-build'
const A = (args && typeof args === 'object' && !Array.isArray(args)) ? args : {}
const die = m => { throw new Error(JOB + ': ' + m) }
const KNOWN_ARGS = ['item', 'date', 'mode', 'repo', 'rerun', 'maxFix', 'reviewCycles', 'jobs', 'cdnDir', 'snapDir', 'server']
for (const k of Object.keys(A)) if (!KNOWN_ARGS.includes(k)) die('unknown arg ' + k)
const DATE = A.date
const dayOk = d => { if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const [y, m, n] = d.split('-').map(Number); return m >= 1 && m <= 12 && n >= 1 && n <= [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] }
if (!dayOk(DATE)) die('args.date must be a "YYYY-MM-DD" string naming a real calendar day (scripts cannot read the clock)')
const ITEM = A.item
if (typeof ITEM !== 'string' || !/^Anchor (\d{1,2}[a-z]?|later · .+?)( \(fix \d\))?$/.test(ITEM)) die('args.item must name one Anchor POLISH item: "Anchor 2", "Anchor 1a", "Anchor 3 (fix 1)" or "Anchor later · <what>"')
if (/['"`$\\\n]/.test(ITEM)) die('args.item must not hold quotes, $, backslashes or newlines (it reaches a single-quoted shell argument)')
const BASE = ITEM.replace(/ \(fix \d\)$/, '')
const A1A = BASE === 'Anchor 1a'   // the instrument under construction: no before-capture, its red/green record is the central synthetic capture
const MODE = A.mode || 'full'
if (!['full', 'plan'].includes(MODE)) die('args.mode must be full|plan')
const PATH_OK = /^[A-Za-z0-9_\/.+@-]+$/   // paths reach unquoted shell lines in prompts; this charset needs no quoting
const segsOk = p => !p.includes('//') && !p.split('/').some(s => s === '.' || s === '..')
const REPO = String(A.repo || '/home/user/annals-kingdom').replace(/\/+$/, '')
if (!PATH_OK.test(REPO) || !REPO.startsWith('/') || !segsOk(REPO)) die('args.repo must be a normalized absolute path')
const inRepo = p => p === REPO || p.startsWith(REPO + '/')
const OWNER_FILE = 'docs/anchor/owner-answers.json', STATE_FILE = 'docs/anchor/state.json', UNITS_FILE = 'docs/anchor/units.json'
// Never authored by a run: other tracks, the pipeline, the drift tools, central anchor files (plan §2.2 step 4).
const NO_WRITE = p => { const r = String(p).replace(/\/$/, ''); return /^\.(claude|git)(\/|$)/.test(r) || /^docs\/(mobile|filigree|street|living)(\/|$)/.test(r) || /^docs\/anchor\/(accept|design)(\/|$)/.test(r) ||
  ['tools/anchor-drift.js', 'tools/street-drift.js', 'tools/living-drift.js', OWNER_FILE, UNITS_FILE, STATE_FILE, 'docs/anchor/rulings.json', 'docs/anchor/README.md', 'docs/anchor/.gitignore', 'POLISH.md', 'CHANGELOG.md', 'VERSION', '.gitignore'].includes(r) }
const SNAP = (() => {
  const v = A.snapDir == null ? 'docs/anchor/shots/loop' : A.snapDir
  if (typeof v !== 'string' || !PATH_OK.test(v) || !segsOk(v)) die('args.snapDir must be a path of letters, digits and _ / . + @ - only')
  const abs = v.startsWith('/') ? v.replace(/\/+$/, '') : REPO + '/' + v.replace(/\/+$/, '')
  if (inRepo(abs) && !abs.startsWith(REPO + '/docs/anchor/shots/')) die('args.snapDir must be under docs/anchor/shots/ (git-ignored) or an absolute path outside the repo')
  return abs
})()
const SNAP_REL = inRepo(SNAP) ? SNAP.slice(REPO.length + 1) + '/' : null
// The loop's own record, captures and snapshots: never a unit file (checkWhy still lets the loop's captures through).
const LOOP_OWN = f => [STATE_FILE, 'docs/anchor/captures/', ...(SNAP_REL ? [SNAP_REL] : [])].some(o => f === o.replace(/\/$/, '') || (o.endsWith('/') && f.startsWith(o)) || (f.endsWith('/') && o.startsWith(f)))
const FILE_OK = f => typeof f === 'string' && f !== '' && PATH_OK.test(f) && !f.startsWith('/') && segsOk(f) && !NO_WRITE(f) && !LOOP_OWN(f)
const RERUN = A.rerun ?? []
if (!Array.isArray(RERUN) || RERUN.some(x => typeof x !== 'string')) die('args.rerun must be an array of unit ids (re-run even when state.json records them passed)')
const intArg = (k, d, lo, hi) => { const v = A[k] ?? d; if (!Number.isInteger(v) || v < lo || v > hi) die('args.' + k + ' must be an integer ' + lo + '..' + hi); return v }
const MAXFIX = intArg('maxFix', 2, 0, 2), CYCLES = intArg('reviewCycles', 2, 0, 2), JOBS = intArg('jobs', 1, 1, 8)
if (A.server != null && !['static', 'spawn'].includes(A.server)) die('args.server must be static|spawn (default: spawn once docs/mobile/state.json records D1 passed, as the reference captures the byte bounds are cut from)')
if (A.cdnDir != null && (typeof A.cdnDir !== 'string' || !A.cdnDir.startsWith('/') || !PATH_OK.test(A.cdnDir) || !segsOk(A.cdnDir))) die('args.cdnDir must be an absolute path')

// ---- constants ----
const APP = ['index.html', 'maps-site/index.html']
const PROFILES = ['iphone13', 'pixel7', 'landscape', 'desktop', 'desktop2x']
const TREE = ['index.html', 'maps-site/', 'tools/', '.claude/', 'server.js', 'vendor/']   // must equal TREE in tools/anchor-drift.js
const KINDS = ['tool', 'app', 'data'], MODELS = ['opus', 'sonnet', 'haiku'], EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const BL_CLASSES = ['code', 'code+fetch', 'data-summarch', 'data']
const RINGS_GROUP = {'Anchor 3c': 'census', 'Anchor 6': 'trio'}   // plan §3: anchor-rings --include <group>; Anchor 3 uses the default set
const ringsOf = u => u.rings_include ?? RINGS_GROUP[BASE]   // a fix item's BASE is its review (Anchor 5 or 9): the group travels on the unit
let DRIFT = 'node tools/anchor-drift.js'   // the installed path (Anchor 0 copies this script byte for byte); a plan preview before Anchor 0 falls back to the staged copy
const MEASURE = 'NODE_PATH=/opt/node22/lib/node_modules node tools/anchor-measure.js'
const CAPTURE = 'NODE_PATH=/opt/node22/lib/node_modules node tools/mobile-capture.js'
const MECH = {model: 'sonnet', effort: 'low'}   // relays of 64-hex shas: haiku altered single digits (2026-10-05)
const isPipe = p => /^\.claude(\/|$)/.test(p) || p === 'tools/street-drift.js' || p === 'tools/anchor-drift.js'   // any change here halts the whole item (UG11)
const LOOP_TOOLS = ['tools/anchor-drift.js', 'tools/mobile-capture.js']   // they compute every scope and score gate: hashed by the helper, never trusted to report their own edit
const TOOL_OF = /^tools\/([A-Za-z0-9_-]+)\.js$/
const CHECK_TOOLS = ['anchor-rings', 'anchor-register', 'anchor-trace']   // README contracts: --check prints one JSON object of accept keys
const RULE_NO_WRITE = `Never write, move or delete anything under ${REPO}/.claude/, ${REPO}/.git/, ${REPO}/docs/mobile/, ${REPO}/docs/filigree/, ${REPO}/docs/street/, ${REPO}/docs/living/, ${REPO}/docs/anchor/accept/ or ${REPO}/docs/anchor/design/, nor ${REPO}/tools/anchor-drift.js, tools/street-drift.js, tools/living-drift.js, ${OWNER_FILE}, ${UNITS_FILE}, ${STATE_FILE}, POLISH.md, CHANGELOG.md, VERSION or the root .gitignore.`
const RULE = `Repo root: ${REPO} (cd there before any command; use absolute paths). Never run git, not even read-only commands. Never schedule reminders, triggers or wake-ups. ${RULE_NO_WRITE} Write ONLY the files this prompt names; throwaway scripts and temp files go in a mktemp -d directory outside the repo. Never start, stop or reuse a server on port 8544. Return only the requested JSON.`
const P = body => RULE + '\n' + body
const P_STATE = body => RULE.replace(RULE_NO_WRITE, RULE_NO_WRITE.replace(', ' + STATE_FILE, '') + ' The helper below writes ' + STATE_FILE + ' itself; you write it no other way.') + '\n' + body
const P_RESTORE = body => RULE.replace(RULE_NO_WRITE, 'The restore tool below puts snapshot bytes back itself (the tree, the unit files and the guarded files other than ' + OWNER_FILE + ', which it only reports); you copy, move or delete nothing yourself.') + '\n' + body
const CDN = A.cdnDir || '<D>'
const CDN_STEP = A.cdnDir ? '' : 'First, in a mktemp -d directory D, run "npm pack leaflet@1.9.4 three@0.128.0 @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0 @fontsource/im-fell-english@5.3.0" (quiet) once; <D> below is its absolute path. Then:'
const BUSY = 'Before each browser run (anchor-measure or mobile-capture), if `pgrep -f \'tools/(mobile-capture|anchor-measure)[.]js\'` finds one already running (an earlier attempt), wait for it to exit (poll every 30 s): never start a second one, never kill it.'   // the [.] keeps pgrep from matching a shell that carries the pattern itself
const LONG_RUN = BUSY + ' A browser run can take 30 minutes or more: start it in the background (run_in_background, or nohup ... &) with stdout and stderr redirected to the files named and its exit code written to the .code file named, then poll until that file exists, with commands of at most 9 minutes each (e.g. `timeout 540 bash -c \'until [ -f T/ac.code ]; do sleep 15; done\'`), as often as needed (up to 3 hours). Never kill it early; never report a failure because it is slow.'
const hex = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)

// The relay helper: one deterministic reader/writer the agents write verbatim and run; its line carries len/sum and its own fnv,
// both re-checked here, so a relay that altered the script or its output fails in code. It must hold no backtick and no
// dollar-brace (it sits inside a template literal) and no bare loader call (tools/street-drift.js FORBID).
const HELPER = String.raw`const fs = (await import('node:fs')).default, path = (await import('node:path')).default, crypto = (await import('node:crypto')).default
const cp = (await import('node:child_process')).default, url = (await import('node:url')).default
const [mode, ...av] = process.argv.slice(2), REPO = process.cwd()
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(16).padStart(8, '0') }
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
const R = p => path.join(REPO, p)
const isF = p => { try { return fs.statSync(p).isFile() } catch { return false } }
const txt = p => isF(p) ? fs.readFileSync(p, 'utf8') : null
const shaF = p => isF(p) ? sha(fs.readFileSync(p)) : null
const json = p => { const t = txt(p); if (t === null) return {exists: false, parsed: null, error: null}; try { return {exists: true, parsed: JSON.parse(t), error: null} } catch (e) { return {exists: true, parsed: null, error: String(e.message).slice(0, 200)} } }
const code = p => { const t = txt(p); return t === null || !/^-?\d+$/.test(t.trim()) ? null : Number(t.trim()) }
const tail = p => { const t = txt(p); return t === null ? '' : t.slice(-600) }
const strs = v => Array.isArray(v) && v.every(x => typeof x === 'string') ? v : null
const keysOf = a => arr(isObj(a) ? a.checks : null).map(c => isObj(c) ? c.key : null).filter(k => typeof k === 'string')
const lenOk = j => { if (!isObj(j) || j.ok !== true) return false; const t = JSON.stringify(canon(Object.fromEntries(Object.entries(j).filter(([k]) => k !== 'ok' && k !== 'len' && k !== 'sum')))); return j.len === t.length && j.sum === fnv(t) }
const self = fnv(fs.readFileSync(url.fileURLToPath(import.meta.url), 'utf8').replace(/\n+$/, ''))
const emit = f => { const c = canon({...f, helper: self}), t = JSON.stringify(c); process.stdout.write(JSON.stringify({ok: true, ...c, len: t.length, sum: fnv(t)}) + '\n') }
const die = m => { process.stdout.write(JSON.stringify({ok: false, error: m}) + '\n'); process.exit(1) }
const items = () => { const U = json(R('docs/anchor/units.json')); if (!isObj(U.parsed) || !Array.isArray(U.parsed.items)) die('docs/anchor/units.json is missing or has no items array'); return U.parsed.items }
const countFiles = d => { let n = 0; const walk = p => { let es = []; try { es = fs.readdirSync(p, {withFileTypes: true}) } catch { return } for (const e of es) { if (e.isDirectory()) walk(path.join(p, e.name)); else n++ } }; walk(d); return n }
const planFiles = j => { const out = new Set(); const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (isObj(v)) for (const [k, x] of Object.entries(v)) { if ((k === 'file' || k === 'path') && typeof x === 'string') out.add(x); else if (k === 'files' && Array.isArray(x)) x.forEach(s => { if (typeof s === 'string') out.add(s); else walk(s) }); else walk(x) } }; walk(j); return [...out].sort() }
const dfr = () => { const p = 'docs/anchor/measure/deferred.json', D = json(R(p)), ok = isObj(D.parsed) && Array.isArray(D.parsed.rows), rows = ok ? D.parsed.rows.filter(isObj) : []
  return {exists: D.exists, error: D.error, rows_ok: !D.exists || ok, sha256: shaF(R(p)), sig: Object.fromEntries(rows.map(r => [String(r.probe), fnv(JSON.stringify(canon(r)))])), tripped: rows.filter(r => r.verdict === 'tripped' || r.tripped === true)} }
const polRows = () => (txt(R('POLISH.md')) || '').split('\n').map(l => /^- \[([ xX])\] \*\*(.+?)\*\*/.exec(l)).filter(Boolean)
const polLook = () => { const pol = polRows()
  return n => { const m = pol.find(x => x[2] === n || x[2].startsWith(n + ' ·')); return m ? {present: true, checked: m[1] !== ' '} : {present: false, checked: false} } }
const BACKSTOP = ['function registerCityOverlay', 'function washMake', 'function sampleCityMask', 'function genCityCanvas', 'function xmur3', 'function mulberry32', 'function handleHash', 'function setEra', 'var THEMES=', 'var DEFAULT_ON=', 'var TIER_CEIL=', 'var Z_STREET=', 'function worldOpacityUpdate', 'window.ATLAS=', '!/^#view=/.test(location.hash)']
if (mode === 'pre') {
  const all = items(), it = all.find(x => isObj(x) && x.item === av[0]) || null
  const S = json(R('docs/anchor/state.json')), O = json(R('docs/anchor/owner-answers.json')), RU = json(R('docs/anchor/rulings.json')), MS = json(R('docs/mobile/state.json'))
  const st = isObj(S.parsed) ? S.parsed : null, ov = isObj(RU.parsed) && isObj(RU.parsed.overrides) ? RU.parsed.overrides : {}
  const pol = (txt(R('POLISH.md')) || '').split('\n'), checked = t => pol.some(l => l.startsWith('- [x] **' + t))
  emit({units_n: all.length, item: it, conditional: all.filter(x => isObj(x) && x.conditional === true).map(x => ({item: x.item, polish_title: x.polish_title || x.item})),
    state: {exists: S.exists, error: S.error, version: st ? st.version ?? null : null, units_ok: !st || st.units === undefined || isObj(st.units), anchor4_window: st && ['A', 'B', 'C'].includes(st.anchor4_window) ? st.anchor4_window : null,
      status: st && isObj(st.units) ? Object.fromEntries(Object.entries(st.units).map(([k, v]) => [k, isObj(v) && typeof v.status === 'string' ? v.status : null])) : {}},
    owner: {exists: O.exists, error: O.error, value: it && isObj(it.owner_input) && isObj(O.parsed) ? O.parsed[it.owner_input.key] ?? null : null},
    rulings_ok: isObj(RU.parsed) && Array.isArray(RU.parsed.rulings),
    overrides: Object.fromEntries(arr(it && it.rulings).filter(k => typeof ov[k] === 'string' && ov[k].trim()).map(k => [k, ov[k]])),
    item_checked: !!it && checked(it.polish_title || it.item), living1_checked: checked('Living 1 ·'), living_views_frozen: isF(R('docs/living/gates/views.json')),
    raised: (lk => Object.fromEntries(['Anchor 4f', 'Living re-freeze'].map(n => [n, lk(n)])))(polLook()),
    superseded_reg_sha: st && isObj(st.filigree_slice_c_epeshu_views_superseded) && typeof st.filigree_slice_c_epeshu_views_superseded.reg_sha === 'string' ? st.filigree_slice_c_epeshu_views_superseded.reg_sha : null,
    server_landed: isObj(MS.parsed) && isObj(MS.parsed.units) && isObj(MS.parsed.units.D1) && MS.parsed.units.D1.status === 'passed',
    tools: Object.fromEntries(['tools/anchor-measure.js', 'tools/anchor-rings.js', 'tools/anchor-register.js', 'tools/anchor-trace.js', 'tools/anchor-drift.js', 'tools/mobile-capture.js'].map(p => [p, isF(R(p))])),
    app_sha: {'index.html': shaF(R('index.html')), 'maps-site/index.html': shaF(R('maps-site/index.html'))}, deferred: dfr()})
} else if (mode === 'deferred') {
  const d = dfr(), look = polLook()
  emit({deferred: d, reg_sha: shaF(R('maps-site/data/city-registration.json')), polish: Object.fromEntries([...new Set(d.tripped.flatMap(r => [r.title, r.above]).filter(x => typeof x === 'string'))].map(n => [n, look(n)])),
    order: polRows().filter(m => /^Anchor /.test(m[2])).map(m => ({title: m[2], checked: m[1] !== ' '})),   // POLISH order, for the re-run entries of a row raised after its target ran
    unit_ids: Object.fromEntries(items().filter(x => isObj(x) && typeof x.item === 'string').map(x => [x.item, arr(x.units).map(u => isObj(u) ? u.id : null).filter(i => typeof i === 'string')]))})
} else if (mode === 'unit') {
  const id = av[0], T = av[1]
  let u = null
  for (const it of items()) for (const x of arr(isObj(it) ? it.units : null)) if (isObj(x) && x.id === id) u = x
  if (!u) die('unit ' + id + ' is not in docs/anchor/units.json')
  const lint = k => ({code: code(path.join(T, k + '.code')), out: json(path.join(T, k + '.json')).parsed})
  const acc = typeof u.accept === 'string' ? json(R(u.accept)) : null, mob = typeof u.mobile_accept === 'string' ? json(R(u.mobile_accept)) : null
  const redP = typeof u.accept === 'string' ? u.accept.replace(/\.json$/, '.red.json') : null, red = redP ? json(R(redP)) : null
  const bl = json(path.join(T, 'bl.json')).parsed
  emit({unit: id,
    accept: acc && {path: u.accept, exists: acc.exists, error: acc.error, sha256: shaF(R(u.accept)), unit: isObj(acc.parsed) ? acc.parsed.unit ?? null : null, check_keys: keysOf(acc.parsed), lint: lint('la')},
    mobile: mob && {path: u.mobile_accept, exists: mob.exists, error: mob.error, sha256: shaF(R(u.mobile_accept)), unit: isObj(mob.parsed) ? mob.parsed.unit ?? null : null, check_keys: keysOf(mob.parsed),
      declared: strs(isObj(mob.parsed) ? mob.parsed.declared_change_keys : null), allowed: strs(isObj(mob.parsed) ? mob.parsed.allowed_declared : null), lint: lint('lm')},
    red: red && {path: redP, exists: red.exists, error: red.error, sha256: shaF(R(redP)), parsed: red.parsed},
    expected: typeof u.expected_output === 'string' ? {path: u.expected_output, sha256: shaF(R(u.expected_output))} : null,
    pre_anchor6: {g0_3_sha256: shaF(R('docs/anchor/measure/pre-anchor6/g0-3.json')), plan_shas_sha256: shaF(R('docs/anchor/measure/pre-anchor6/plan-shas.json'))},
    byte_leaves: bl === null ? null : {relay_ok: lenOk(bl), error: isObj(bl) && typeof bl.error === 'string' ? bl.error : null, class: isObj(bl) ? bl.class ?? null : null, allowed_declared: strs(isObj(bl) ? bl.allowed_declared : null) || [], capture: isObj(bl) ? bl.capture ?? null : null, capture_stale: isObj(bl) ? bl.capture_stale ?? null : null}})
} else if (mode === 'static') {
  const mc = (await import(url.pathToFileURL(R('tools/mobile-capture.js')).href)).default, rc = mc.repoChecks(), ca = rc.clock_tokens.atlas
  const liv = isF(R('.claude/workflows/living-1-research.js')) ? '.claude/workflows/living-1-research.js' : 'docs/living/design/workflows/living-1-research.js'
  const lists = {}, lit = {}
  for (const f of ['.claude/workflows/filigree-1-research.js', '.claude/workflows/street-1-research.js', liv]) {
    let list = null
    try { const t = txt(R(f)), i = t.indexOf('const ANCHORS = ['), j = t.indexOf('\n]\n', i); if (i >= 0 && j > i) list = new Function('return ' + t.slice(i + 'const ANCHORS = '.length, j + 2))() } catch { list = null }
    const ok = Array.isArray(list) && list.every(a => Array.isArray(a) && typeof a[0] === 'string' && typeof a[1] === 'string')
    lists[f] = ok
    for (const a of ok ? list.filter(a => a[2] === 1) : BACKSTOP.map(l => ['maps-site/index.html', l])) { const t = txt(R(a[0])); lit[a[0] + ' :: ' + a[1]] = t !== null && t.indexOf(a[1]) >= 0 }
  }
  const other = []
  let ds = []
  try { ds = fs.readdirSync(R('docs'), {withFileTypes: true}).filter(e => e.isDirectory() && e.name !== 'anchor').map(e => 'docs/' + e.name + '/design/DELIVERED.json') } catch { ds = [] }
  for (const d of ds) { const j = json(R(d)); if (j.exists) { other.push(d); if (isObj(j.parsed) && isObj(j.parsed.files)) other.push(...Object.keys(j.parsed.files)) } }
  const run = a => cp.spawnSync(process.execPath, a, {cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20})
  const sd = run(['tools/street-drift.js']), ld = run(['tools/living-drift.js', '--staged'])
  emit({syntax: rc.syntax, atlas_fn_sha: rc.atlas_fn_sha, clock_atlas: {P: ca.P.occurrences, W: ca.W.occurrences, sig: sha(JSON.stringify(ca))}, create_pane: rc.createPane,
    lists, literals: lit, other_delivered: [...new Set(other)].sort(), street_drift: sd.status, living_staged: {code: ld.status, sha: sha(String(ld.stdout || ''))},
    tool_sha: Object.fromEntries(['tools/anchor-drift.js', 'tools/mobile-capture.js'].map(p => [p, shaF(R(p))]))})
} else if (mode === 'runs') {
  const T = av[0], id = av[1], C = 'docs/anchor/captures/' + id
  const k = n => ({code: code(path.join(T, n + '.code')), err: tail(path.join(T, n + '.err'))})
  const score = n => { const j = json(path.join(T, n + '.json')).parsed; return {...k(n), result: isObj(j) ? j : null, failing_n: isObj(j) && Array.isArray(j.failing) ? j.failing.length : -1} }
  const cap = (p, mobile) => {
    if (!isF(R(p))) return null
    const j = json(R(p)).parsed, m = isObj(j) && isObj(j.meta) ? j.meta : {}, errs = []
    if (mobile) for (const [pk, v] of Object.entries(isObj(j) && isObj(j.atlas) ? j.atlas : {})) if (isObj(v) && v.error) errs.push('atlas.' + pk + ': ' + String(v.error).slice(0, 120))
    return {path: p, sha256: shaF(R(p)), index_sha: m.index_sha ?? null, atlas_sha: m.atlas_sha ?? null, unit: m.unit ?? null, ...(mobile ? {profile_errors: errs} : {})}
  }
  const tj = json(path.join(T, 'tools.json')).parsed, bc = json(path.join(T, 'bc.json')).parsed
  emit({unit: id, ab: k('ab'), ab2: k('ab2'), bc: {...k('bc'), n: isObj(bc) && Number.isInteger(bc.n) ? bc.n : null, keys: isObj(bc) && Array.isArray(bc.keys) ? bc.keys.slice(0, 20) : null}, mb: k('mb'), ac: k('ac'), mc: k('mc'), as: score('as'), ms: score('ms'), refit: {...k('refit'), result: json(path.join(T, 'refit.out')).parsed}, plan: {...k('plan'), files: planFiles(json(path.join(T, 'plan.json')).parsed)},
    tools: tj === null ? null : {relay_ok: lenOk(tj), error: isObj(tj) && typeof tj.error === 'string' ? tj.error : null, line: isObj(tj) ? tj : null},
    captures: {before_anchor: cap(C + '-before.anchor.json', false), before_mobile: cap(C + '-before.json', true), anchor: cap(C + '.anchor.json', false), mobile: cap(C + '.json', true), tools: cap(C + '.tools.json', false)},
    shots: {unit: countFiles(R('docs/anchor/shots/' + id)), before: countFiles(R('docs/anchor/shots/' + id + '-before'))}})
} else if (mode === 'state') {
  const p = json(path.join(av[0], 'patch.json')).parsed
  if (!isObj(p)) die('patch.json is missing or does not parse')
  const S = json(R('docs/anchor/state.json'))
  if (S.exists && !isObj(S.parsed)) die('docs/anchor/state.json does not parse: ' + S.error)
  const s = S.exists ? S.parsed : {}
  if (s.version !== undefined && s.version !== 1) die('docs/anchor/state.json version is not 1')
  s.version = 1
  for (const k of ['units', 'items']) { if (s[k] !== undefined && !isObj(s[k])) die(k + ' in docs/anchor/state.json is not an object'); s[k] = {...(s[k] || {}), ...(isObj(p[k]) ? p[k] : {})} }
  for (const [k, v] of Object.entries(isObj(p.items) ? p.items : {})) {   // run order for anchor-review's re-run backstop: seq "next" takes the next integer, resolved here from disk
    if (!isObj(v) || v.seq === undefined) continue
    if (v.seq !== 'next') die('refused items.' + k + '.seq (only "next")')
    s.seq = (Number.isInteger(s.seq) && s.seq >= 0 ? s.seq : 0) + 1; s.items[k] = {...v, seq: s.seq}
  }
  for (const k of Object.keys(isObj(p.set) ? p.set : {})) {   // values come from disk, never from the relayed patch
    if (k === 'filigree_slice_c_epeshu_views_superseded') { const g = shaF(R('maps-site/data/city-registration.json')); if (!g) die('maps-site/data/city-registration.json is absent'); s[k] = {by: 'Anchor 4', reg_sha: g} }
    else if (k === 'pre_anchor6') { const a = shaF(R('docs/anchor/measure/pre-anchor6/g0-3.json')), b = shaF(R('docs/anchor/measure/pre-anchor6/plan-shas.json')); if (!a || !b) die('docs/anchor/measure/pre-anchor6/{g0-3,plan-shas}.json is absent'); s[k] = {g0_3_sha: a, plan_shas_sha: b} }
    else die('refused state key ' + k)
  }
  fs.writeFileSync(R('docs/anchor/state.json'), JSON.stringify(s, null, 2) + '\n')
  emit({path: 'docs/anchor/state.json', sha256: shaF(R('docs/anchor/state.json')), patch_len: JSON.stringify(p).length, patch_fnv: fnv(JSON.stringify(canon(p))), units_n: Object.keys(s.units).length, items_n: Object.keys(s.items).length, seq: s.seq ?? null,
    set: Object.fromEntries(Object.keys(isObj(p.set) ? p.set : {}).map(k => [k, s[k]]))})
} else if (mode === 'wcopy' || mode === 'write') {   // T1: the unit's write_cmd on a fresh copy whose outputs are reset to their snapshot state
  const T = av[0], id = av[1], C = path.join(T, 'copy')
  let u = null
  for (const it of items()) for (const x of arr(isObj(it) ? it.units : null)) if (isObj(x) && x.id === id) u = x
  if (!u) die('unit ' + id + ' is not in docs/anchor/units.json')
  const ex = typeof u.expected_output === 'string' ? json(R(u.expected_output)) : {exists: false, parsed: null, error: null}
  const outputs = isObj(ex.parsed) && isObj(ex.parsed.outputs) ? ex.parsed.outputs : null
  const safe = p => typeof p === 'string' && p !== '' && !path.isAbsolute(p) && !p.endsWith('/') && p.split('/').every(x => x && x !== '.' && x !== '..')
  if (mode === 'wcopy') {
    const U = av[2], mf = json(path.join(U, 'manifest.json')).parsed, tr = json(path.join(U, 'tree.json')).parsed
    if (!isObj(mf) || !isObj(mf.files) || !Array.isArray(mf.dirs) || !isObj(tr)) die('no snapshot under ' + U)
    fs.rmSync(C, {recursive: true, force: true}); fs.mkdirSync(C, {recursive: true})
    const skip = [R('docs/anchor/shots'), R('.git'), R('.claude'), U]
    for (const p of ['index.html', 'maps-site', 'tools', 'server.js', 'vendor', 'docs/anchor', 'docs/roads', 'docs/research/roads-lab/plan', ...arr(u.files).map(x => String(x).replace(/\/$/, ''))]) {
      if (fs.existsSync(R(p))) fs.cpSync(R(p), path.join(C, p), {recursive: true, filter: src => !skip.some(k => src === k || src.startsWith(k + '/'))})
    }
    const reset = [], unreset = [], corrupt = []
    for (const p of Object.keys(outputs || {})) {
      if (!safe(p)) { unreset.push(String(p)); continue }
      const inMf = Object.prototype.hasOwnProperty.call(mf.files, p)
      const dst = path.join(C, p), from = inMf ? (mf.files[p] ? path.join(U, 'files', p) : null) : mf.dirs.some(d => p.startsWith(d)) ? null : typeof tr[p] === 'string' ? path.join(U, 'tree', p) : undefined
      if (from === undefined) { unreset.push(p); continue }
      const want = from ? (inMf ? mf.files[p] : tr[p]) : null
      if (from && (String(want).startsWith('symlink:') || shaF(from) !== want)) { corrupt.push(p); continue }   // nothing watches files/ and tree/: each copy must still equal the sha its list records
      fs.rmSync(dst, {force: true})
      if (from) { fs.mkdirSync(path.dirname(dst), {recursive: true}); fs.copyFileSync(from, dst) }
      reset.push(p)
    }
    emit({unit: id, copy: C, n: countFiles(C), reset: reset.sort(), unreset: unreset.sort(), corrupt: corrupt.sort(), tree_sha256: shaF(path.join(U, 'tree.json')), manifest_fnv: fnv(JSON.stringify(canon(mf)))})
  } else {
    const wc = json(path.join(T, 'wcopy.json')).parsed
    emit({unit: id, write_cmd: typeof u.write_cmd === 'string' ? u.write_cmd : null,
      copy: wc === null ? null : {relay_ok: lenOk(wc), error: isObj(wc) && typeof wc.error === 'string' ? wc.error : null, n: isObj(wc) ? wc.n ?? null : null, reset: strs(isObj(wc) ? wc.reset : null) || [], unreset: strs(isObj(wc) ? wc.unreset : null) || [],
        corrupt: strs(isObj(wc) ? wc.corrupt : null), tree_sha256: isObj(wc) ? wc.tree_sha256 ?? null : null, manifest_fnv: isObj(wc) ? wc.manifest_fnv ?? null : null},
      run: {code: code(path.join(T, 'w.code')), err: tail(path.join(T, 'w.err'))},
      expected: {path: u.expected_output ?? null, exists: ex.exists, error: ex.error, sha256: typeof u.expected_output === 'string' ? shaF(R(u.expected_output)) : null, outputs},
      written: Object.fromEntries(Object.keys(outputs || {}).filter(safe).map(p => [p, shaF(path.join(C, p))])),
      repo: Object.fromEntries(Object.keys(outputs || {}).filter(safe).map(p => [p, shaF(R(p))])),
      unit_files: Object.fromEntries(arr(u.files).filter(x => typeof x === 'string' && !x.endsWith('/')).map(x => [x, isF(R(x))]))})
  }
} else if (mode === 'tools') {   // av: T, unit id, then <k>:<tool>:self_test|check (T/<k>.code, T/<k>.out) and wv:<tool>:<n>
  const T = av[0], id = av[1], spec = av.slice(2), keys = {}, errors = [], runs = {}
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(String(id))) die('unsafe unit id')
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  const put = (x, v) => {   // nested by '.' path: acceptScore resolves keys by splitting on '.'
    const ks = String(x).split('.')
    if (ks.some(k => !k || k === '__proto__' || k === 'constructor' || k === 'prototype')) return errors.push('bad key: ' + x)
    let o = keys
    for (const k of ks.slice(0, -1)) { if (!own(o, k)) o[k] = {}; else if (!isObj(o[k])) return errors.push('key clash: ' + x); o = o[k] }
    const l = ks[ks.length - 1]
    if (own(o, l)) errors.push('key clash: ' + x); else o[l] = v
  }
  const putAll = (o, pre) => { for (const [x, v] of Object.entries(o)) { const k = pre ? pre + '.' + x : x; if (isObj(v) && Object.keys(v).length) putAll(v, k); else put(k, v) } }
  for (const s of spec) {
    const [k, tool, kind] = s.split(':')
    if (k === 'wv') { put(tool + '.write_vs_expected_bytes_differ', Number(kind)); continue }
    const c = code(path.join(T, k + '.code'))
    runs[k] = {tool, kind, code: c, err: tail(path.join(T, k + '.err')).slice(-200)}
    if (c === null) { errors.push(k + ' (' + tool + ' ' + kind + ') left no exit code'); continue }
    if (kind === 'self_test') { put(tool + '.self_test_exit', c); continue }
    put(tool + '.check_exit', c)
    const o = json(path.join(T, k + '.out')).parsed
    if (isObj(o)) putAll(o, '')
    else errors.push(tool + ' --check printed no JSON object')
  }
  const p = 'docs/anchor/captures/' + id + '.tools.json'
  fs.mkdirSync(R('docs/anchor/captures'), {recursive: true})
  fs.writeFileSync(R(p), JSON.stringify(canon(keys), null, 2) + '\n')
  emit({unit: id, spec, path: p, sha256: shaF(R(p)), keys, errors, runs})
} else die('unknown mode ' + mode)`

// ---- schemas ----
const S = {type: 'string'}, B = {type: 'boolean'}, I = {type: 'integer'}
const ANY = {type: ['string', 'number', 'boolean', 'array', 'object', 'null']}
const OBJ = (props, req) => ({type: 'object', properties: props, required: req || Object.keys(props)})
const RELAY = {type: 'object', properties: {ok: B, len: I, sum: S, dir: S, error: S}, required: ['ok'], additionalProperties: ANY}
const IMPL = OBJ({summary: S, files_changed: {type: 'array', items: S}, strings_added: {type: 'array', items: S}, notes: S})
const FIND = OBJ({findings: {type: 'array', items: OBJ({severity: {type: 'string', enum: ['blocker', 'major', 'minor', 'nit']}, title: S, evidence: S, where: S})}})
const REPRO = OBJ({reproduced: B, how: S})
const REFUTE = OBJ({refuted: B, reason: S})

// ---- helpers ----
const canonJ = v => Array.isArray(v) ? v.map(canonJ) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonJ(v[k])])) : v
const same = (a, b) => JSON.stringify(canonJ(a ?? null)) === JSON.stringify(canonJ(b ?? null))
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(16).padStart(8, '0') }   // must equal fnv in tools/anchor-drift.js
const omit = (o, ks) => Object.fromEntries(Object.entries(o).filter(([k]) => !ks.includes(k)))
const lenOk = r => { if (!r || r.ok !== true || !Number.isInteger(r.len)) return false; const t = JSON.stringify(canonJ(omit(r, ['ok', 'len', 'sum']))); return t.length === r.len && fnv(t) === r.sum }   // the tool's len and sum cover every other field: a relay that dropped or altered anything fails here
const HFNV = fnv(HELPER.replace(/\n+$/, ''))
const helperOk = r => !!r && r.ok === true && r.helper === HFNV && lenOk(omit(r, ['dir']))
const unstr = v => { if (typeof v !== 'string') return v; let x; try { x = JSON.parse(v) } catch { return v } return x !== null && typeof x === 'object' || JSON.stringify(x) === v ? x : v }   // "63666e69" stays a string
// a relay agent may retype the tool's numbers and objects as strings; a retyped form is taken only when the tool's own len and sum then hold
// (each subset of the retypable keys is tried, since a hex sum like "27883215" is a string that also reads as a number)
const relayFix = r => {
  if (!isObj(r) || r.ok !== true || lenOk(omit(r, ['dir']))) return r
  const ks = Object.keys(r).filter(k => !['ok', 'len', 'sum', 'dir', 'error'].includes(k) && unstr(r[k]) !== r[k])
  if (!ks.length || ks.length > 10) return r
  for (let m = (1 << ks.length) - 1; m > 0; m--) { const c = {...r}; ks.forEach((k, i) => { if (m >> i & 1) c[k] = unstr(r[k]) }); if (lenOk(omit(c, ['dir']))) return c }
  return r
}
const diffKeys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => (a || {})[k] !== (b || {})[k])
const setEq = (a, b) => Array.isArray(a) && Array.isArray(b) && same([...new Set(a)].sort(), [...new Set(b)].sort())
const strArr = v => Array.isArray(v) && v.every(x => typeof x === 'string')
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v)
const unrelay = v => {   // a relaying agent may hand back a helper line's nested values JSON-encoded as strings; the decoded form is taken only when it re-checks the line's len and sum exactly
  const relayOk = o => lenOk(o) || lenOk(Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'dir')))
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x)
  if (typeof v === 'string' && /^\s*\{/.test(v)) { try { const q = unrelay(JSON.parse(v)); return obj(q) && Number.isInteger(q.len) && relayOk(q) ? q : v } catch (e) { return v } }
  if (Array.isArray(v)) return v.map(unrelay)
  if (!obj(v)) return v
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unrelay(x)]))
  if (!Number.isInteger(o.len) || typeof o.sum !== 'string' || relayOk(o)) return o
  const d = Object.fromEntries(Object.entries(o).map(([k, x]) => { if (typeof x !== 'string' || k === 'sum' || k === 'dir') return [k, x]; try { const p = JSON.parse(x); return [k, typeof p === 'string' ? x : p] } catch (e) { return [k, x] } }))
  return relayOk(d) ? d : o
}
async function crit(p, o) { return unrelay((await agent(p, o)) ?? (await agent(p, {...o, label: o.label + ' (retry)'}))) }
const F = (key, expected, got) => ({key, op: 'loop', expected, got: typeof got === 'string' ? got.slice(0, 300) : got})
const ID_OK = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/   // as tools/anchor-drift.js ID_OK
const holdsPath = (files, p) => files.some(f => f.endsWith('/') ? p.startsWith(f) : p === f)
const appOf = files => APP.filter(a => files.some(f => f === a || (f.endsWith('/') && a.startsWith(f))))
const servesFiles = u => u.files.some(f => f.startsWith('maps-site/') || APP.includes(f) || f === 'server.js' || f === 'sw.js' || f.startsWith('vendor/'))
const redPath = u => String(u.accept).replace(/\.json$/, '.red.json')
const capRel = (u, s) => 'docs/anchor/captures/' + u.id + s + '.json'
const LOOP_OUT = u => p => ['', '.anchor', '-before', '-before.anchor', '.tools'].some(s => p === capRel(u, s))   // the loop's own captures; shots are outside the walk

const HELPER_WRITE = `Make a fresh directory with mktemp -d (outside the repo); below, T means its absolute path. Write T/h.mjs byte for byte with this quoted heredoc (add, change or drop nothing, not even whitespace):
cat > T/h.mjs <<'EOF_HELPER'
${HELPER}
EOF_HELPER`
const RETURN_LINE = 'It prints exactly one line of JSON. Return that line parsed, every key and value exactly as printed (no edits; never shorten, summarize or drop entries, however long)'
async function hrun(label, phase, steps, cmd, pf = P) {   // cmd: T => the helper's arguments; steps run first (T as above); a bad relay gets one fresh agent that only re-reads
  const first = relayFix(await crit(pf(`${HELPER_WRITE}
${steps.length ? 'Then from ' + REPO + ' run these steps in order (T as above):\n' + steps.map((s, i) => (i + 1) + '. ' + s).join('\n') + '\n' : ''}Then from ${REPO} run exactly: node T/h.mjs ${cmd('T')}
${RETURN_LINE}, plus one key you add: dir (the absolute path of T). If it prints {"ok":false,...}, return {ok: false, error: <its "error" string verbatim>, dir: <T>}.`), {label, phase, schema: RELAY, ...MECH}))
  if (!first || helperOk(first) || first.ok === false) return first
  if (typeof first.dir !== 'string' || !/^\/[A-Za-z0-9_\/.+-]+$/.test(first.dir)) return null
  const again = relayFix(await crit(pf(`${HELPER_WRITE}
Then from ${REPO} run exactly: node T/h.mjs ${cmd(first.dir)}
It reads the finished run in ${first.dir}; start nothing else. ${RETURN_LINE}, plus dir: ${JSON.stringify(first.dir)}. If it prints {"ok":false,...}, return {ok: false, error: <its "error" string verbatim>, dir: ${JSON.stringify(first.dir)}}.`), {label: label + ' (relay retry)', phase, schema: RELAY, ...MECH}))
  return again && (helperOk(again) || again.ok === false) ? again : null
}
async function drift(label, phase, cmd, restoring) {   // one anchor-drift JSON line, length-checked in code; a bad relay gets one fresh agent
  const ask = async l => relayFix(await crit((restoring ? P_RESTORE : P)(`From ${REPO} run exactly this one command, copied verbatim (the tool does all the work; you copy, move or delete nothing yourself):
${cmd}
${RETURN_LINE}. If it prints {"ok":false,...} or nothing, return {ok: false, len: -1, sum: "", error: <its "error" string verbatim, or the last stderr line>}.`), {label: l, phase, schema: RELAY, ...MECH}))
  let r = await ask(label)
  if (r && r.ok === true && !lenOk(r)) r = await ask(label + ' (relay retry)')
  return r && (r.ok !== true || lenOk(r)) ? r : null
}
const holdCmd = () => `${DRIFT} --hold --item '${ITEM}'`

// ---- 1. preflight (read-only) ----
phase('Preflight')
const pre = await hrun('preflight read', 'Preflight', [], () => `pre '${ITEM}'`)
if (!pre) die('preflight read died or was not relayed intact twice')
if (pre.ok === false) die('preflight read: ' + pre.error)
if (!pre.tools['tools/anchor-drift.js']) {
  if (MODE !== 'plan') die('tools/anchor-drift.js is not installed: Anchor 0 installs the anchor workflows and tool (a plan preview runs on the staged copy)')
  DRIFT = 'node docs/anchor/design/tools/anchor-drift.js'
  log('plan preview before Anchor 0: using the staged docs/anchor/design/tools/anchor-drift.js')
}
const IT = pre.item
const SERVER = A.server || (pre.server_landed === true ? 'spawn' : 'static')   // the byte bounds are cut from rebase captures taken on server.js (gzip) once D1 passed
const srvFlag = u => SERVER === 'spawn' || u.files.includes('server.js') ? ' --server spawn' : ''
if (!IT) return {job: JOB, item: ITEM, date: DATE, mode: MODE, pass: false, reason: 'no units', units: [], polish_note: ITEM + ' is not in ' + UNITS_FILE + ' (the central session appends fix and "Anchor later" items before they run)', polish_inserts: [], changelog_line: ''}
const itemWhy = [
  IT.runner === 'anchor-build' ? '' : 'runner is ' + JSON.stringify(IT.runner) + ': ' + (IT.runner === 'anchor-review' ? 'run anchor-review' : 'a central or owner step, never this loop'),
  KINDS.includes(IT.kind) ? '' : 'kind ' + JSON.stringify(IT.kind) + ' is not tool|app|data',
  MODELS.includes(IT.model) && EFFORTS.includes(IT.effort) ? '' : 'model/effort missing or invalid (' + IT.model + '/' + IT.effort + ')',
  Array.isArray(IT.units) && IT.units.length && IT.units.every(isObj) ? '' : 'units must be a non-empty array of unit objects',
  Array.isArray(IT.units) && new Set(IT.units.map(u => u && u.id)).size === IT.units.length ? '' : 'a unit id appears twice'].filter(Boolean)
const UNITS = Array.isArray(IT.units) ? IT.units.filter(isObj) : []
const TITLE = IT.polish_title || IT.item
if (pre.state.exists && (pre.state.error || (pre.state.version !== null && pre.state.version !== 1) || !pre.state.units_ok)) die(STATE_FILE + ' is malformed (want {version:1, units:{}, items:{}, anchor4_window, ...}): ' + (pre.state.error || 'version ' + pre.state.version))
const WINDOW = pre.state.anchor4_window
const REFREEZE_OWED = WINDOW === 'C' && (pre.living1_checked === true || pre.living_views_frozen === true)   // Living 1 froze docs/living/gates/views.json first, checked or not
const CONDS = {window_c_living_frozen: () => REFREEZE_OWED}   // units.json conditional_files: written iff the condition holds, absent otherwise (README)
const condOf = u => isObj(u.conditional_files) ? u.conditional_files : {}
const COND_FILES = UNITS.flatMap(u => Object.keys(condOf(u)))
const OVR = isObj(pre.overrides) ? pre.overrides : {}
if (!pre.rulings_ok) log('docs/anchor/rulings.json is missing or has no rulings array: the rulings defaults of plan §4 apply')

const hold0 = await drift('hold read', 'Preflight', holdCmd())
const prev = await drift('dependency check (plan preview)', 'Preflight', `${DRIFT} --plan-preview`)
function depCheck(pv) {   // plan §2.2: depends_on, the window edges and chain_ok, evaluated by the tool; every placement it returns must clear the item
  if (!pv || pv.ok !== true || !isObj(pv.placements)) return {ok: false, why: ['plan preview unreadable' + (pv && pv.error ? ': ' + pv.error : '')], placements: {}}
  const why = [], per = {}
  for (const [p, x] of Object.entries(pv.placements)) {
    const b = x && isObj(x.blocked_by) ? x.blocked_by[IT.item] : undefined
    per[p] = {chain_ok: !!(x && x.chain_ok === true), blocked_by: Array.isArray(b) ? b : null, cycles: (x && x.cycles) || [], unresolved: (x && x.unresolved) || [], violations: (x && x.violations) || []}
    if (!x || x.chain_ok !== true) why.push('placement ' + p + ': chain_ok false (' + JSON.stringify({cycles: per[p].cycles, unresolved: per[p].unresolved, violations: per[p].violations}).slice(0, 300) + ')')
    if (!Array.isArray(b)) why.push('placement ' + p + ': ' + IT.item + ' is not active (no POLISH entry for an optional item?)')
    else if (b.length) why.push('placement ' + p + ': blocked by ' + b.join(', '))
  }
  if (!Object.keys(per).length) why.push('the preview evaluated no placement')
  return {ok: !why.length, why, anchor4_window: pv.anchor4_window ?? null, placements: per}
}
const DEP = depCheck(prev)
const pickOf = v => typeof v === 'number' ? v : isObj(v) ? [v.s, v.value, v.pick].find(x => typeof x === 'number') : undefined   // as tools/anchor-drift.js answered()
const OI = isObj(IT.owner_input) ? IT.owner_input : null
const PICK = OI ? pickOf(pre.owner.value) : undefined
const RANGE = OI && Array.isArray(OI.range) && OI.range.length === 2 ? OI.range : [-Infinity, Infinity]
const ownerWhy = !OI ? '' : (typeof PICK !== 'number' || PICK < RANGE[0] || PICK > RANGE[1]) ? 'blocked: ' + OI.key + ' missing or out of range' : !WINDOW ? 'blocked: anchor4_window not recorded in ' + STATE_FILE + ' (the central 4o commit records A or B; the central session records C)' : ''
const COND_TEXT = COND_FILES.length ? (REFREEZE_OWED ? `This run must write ${COND_FILES.join(', ')}: Window C, and Living 1 froze docs/living/gates/views.json before Anchor 4 landed; name in it the views to re-freeze (LV5/LV6) by the rule docs/anchor/README.md §7 "Conditional files" gives (plan.md §3 "Living re-freeze · LV5/LV6 after Anchor 4": the LV ids whose frame meets the Epēshu or Summarch wash extent, footprint x 1.7, at z >= 6.8, the city-registration.json sha and before/after stills).` : `This run must not create ${COND_FILES.join(', ')} (written only in Window C after Living 1 froze docs/living/gates/views.json); T1 fails it if present.`) : ''
const OWNER_TEXT = (OI && !ownerWhy ? `Owner pick (read only): ${OI.key} s = ${PICK} (${OI.file || OWNER_FILE}); placement anchor4_window = ${WINDOW}. Read docs/anchor/measure/epeshu-fit-at-pick.json (central; never write it).${WINDOW === 'C' ? ' In Window C Anchor 7 has run: keep every cityRecord field it added (hasDrawn, top, catchment); this unit\'s accept file carries Anchor 7\'s checks (finding "Anchor 7 re-score (AN31)"), so they stay green.' : ''}` : '') + (COND_TEXT ? ' ' + COND_TEXT : '')
const OVR_TEXT = Object.keys(OVR).length ? 'Rulings overrides in docs/anchor/rulings.json (they replace the defaults for this item):\n' + Object.entries(OVR).map(([k, v]) => k + ': ' + v).join('\n') : 'No rulings override applies to this item: the defaults in docs/anchor/rulings.json stand for ' + (IT.rulings || []).join(', ') + '.'

// static refusals (code): never a central file, never a unit without its central accept file, red record and byte-leaves class
const WRITE_CMD_OK = /^node tools\/[A-Za-z0-9_.-]+\.js( [A-Za-z0-9_\/.=,+@-]+)*$/   // reaches an unquoted shell line
function refusal(u) {
  if (!ID_OK.test(String(u.id))) return 'unit id ' + JSON.stringify(u.id) + ' is not a safe id'
  if (!Array.isArray(u.files) || !u.files.length || u.files.some(f => typeof f !== 'string')) return 'files must be a non-empty array of paths'
  const bad = u.files.filter(f => !FILE_OK(f))
  if (bad.length) return 'refused files (unsafe, or another track\'s, the pipeline\'s or a central file): ' + JSON.stringify(bad)
  if (appOf(u.files).length > 1) return 'holds both app files (a unit holds at most one)'
  if (u.accept !== 'docs/anchor/accept/' + u.id + '.json') return 'accept must be docs/anchor/accept/' + u.id + '.json'
  const served = servesFiles(u)
  if (served && u.mobile_accept !== 'docs/anchor/accept/' + u.id + '-mobile.json') return 'a unit that edits a served file needs mobile_accept docs/anchor/accept/' + u.id + '-mobile.json'
  if (!served && u.mobile_accept != null) return 'mobile_accept set on a unit that edits no served file'
  if (served && !BL_CLASSES.includes(u.byte_leaves)) return 'byte_leaves must be one of ' + BL_CLASSES.join('|') + ' for a unit that edits a served file (AN32)'
  if (!served && u.byte_leaves != null) return 'byte_leaves set on a unit that edits no served file'
  if (u.rings_include != null && !['census', 'trio'].includes(u.rings_include)) return 'rings_include must be census|trio (it reaches a shell line)'
  if (u.rings_include != null && RINGS_GROUP[BASE] !== undefined && u.rings_include !== RINGS_GROUP[BASE]) return 'rings_include ' + u.rings_include + ' disagrees with ' + BASE + ' (--include ' + RINGS_GROUP[BASE] + ')'
  if (u.creates_tool === true && !(typeof u.expected_output === 'string' && PATH_OK.test(u.expected_output) && segsOk(u.expected_output))) return 'a tool-creating unit names its central expected_output'
  if (u.write_cmd != null && (u.creates_tool !== true || !WRITE_CMD_OK.test(u.write_cmd))) return 'write_cmd must be "node tools/<tool>.js [args]" (letters, digits and _ / . = , + @ - only) on a tool-creating unit'
  if (u.creates_tool === true && !A1A && u.write_cmd == null) return 'a tool-creating unit names its write_cmd (T1: run on a fresh copy, scored against ' + u.expected_output + ')'
  if (!Array.isArray(u.acceptance) || !u.acceptance.length || u.acceptance.some(x => typeof x !== 'string')) return 'acceptance must be a non-empty array of strings'
  if (u.conditional_files != null && (!isObj(u.conditional_files) || Object.entries(u.conditional_files).some(([f, c]) => f.endsWith('/') || !u.files.includes(f) || !Object.prototype.hasOwnProperty.call(CONDS, c)))) return 'conditional_files must map unit files (not directories) to one of ' + Object.keys(CONDS).join('|')
  if (Object.keys(condOf(u)).length && u.creates_tool !== true) return 'conditional_files is scored by T1, which runs only on a tool-creating unit'
  return ''
}
async function unitRead(u, phaseName) {   // the accept files as the tools read them from disk, never as anyone retells them
  const served = servesFiles(u)
  return hrun('accept read ' + u.id, phaseName, [
    `${DRIFT} --lint-accept ${u.accept} > T/la.json 2> T/la.err; echo $? > T/la.code`,
    ...(served ? [`${DRIFT} --lint-accept ${u.mobile_accept} > T/lm.json 2> T/lm.err; echo $? > T/lm.code`, `${DRIFT} --byte-leaves ${u.id} > T/bl.json 2> T/bl.err`] : [])], T => `unit ${u.id} ${T}`)
}
function acceptWhy(u, ur) {   // plan §2.2 step 2: present, red, rehearsed, sha-locked, declared keys bounded
  if (!ur || ur.ok !== true) return ['the accept read died or was not relayed intact twice' + (ur && ur.error ? ': ' + ur.error : '')]
  const a = ur.accept, m = ur.mobile, r = ur.red, served = servesFiles(u), why = []
  const lintErr = l => !l ? 'not run' : l.code === 0 ? '' : 'exit ' + l.code + ': ' + JSON.stringify((l.out && l.out.errors) || l.out).slice(0, 300)
  if (!a || !a.exists) return ['accept file ' + u.accept + ' is missing (accept files are authored centrally, never in a run)']
  if (a.error) why.push(u.accept + ' does not parse: ' + a.error)
  if (a.unit !== u.id) why.push(u.accept + ': unit is ' + JSON.stringify(a.unit))
  if (lintErr(a.lint)) why.push(u.accept + ' lint: ' + lintErr(a.lint))
  if (served) {
    if (!m || !m.exists) why.push('mobile accept ' + u.mobile_accept + ' is missing')
    else {
      if (m.error) why.push(u.mobile_accept + ' does not parse: ' + m.error)
      if (m.unit !== u.id) why.push(u.mobile_accept + ': unit is ' + JSON.stringify(m.unit))
      if (lintErr(m.lint)) why.push(u.mobile_accept + ' lint: ' + lintErr(m.lint))
      if (!strArr(m.allowed)) why.push(u.mobile_accept + ' has no allowed_declared (AN32)')
      else {
        const out = (m.declared || []).filter(k => !m.allowed.includes(k))
        if (out.length) why.push('declared_change_keys outside allowed_declared: ' + out.slice(0, 8).join(', '))
        const bl = ur.byte_leaves
        if (!bl || !bl.relay_ok) why.push('byte leaves unreadable (node tools/anchor-drift.js --byte-leaves ' + u.id + '): ' + ((bl && bl.error) || 'no line'))
        else {
          if (bl.capture_stale === true) why.push('AN32: the byte bounds were cut from ' + bl.capture + ', a capture of another tree; take the unit\'s before-capture on this tree and re-author ' + u.mobile_accept + ' and ' + redPath(u) + ' (README §7)')
          if (bl.class !== u.byte_leaves) why.push('byte leaves class ' + JSON.stringify(bl.class) + ' != units.json ' + JSON.stringify(u.byte_leaves))
          const miss = bl.allowed_declared.filter(k => !m.allowed.includes(k)), unbound = bl.allowed_declared.filter(k => !(m.check_keys || []).includes(k))
          if (miss.length) why.push('AN32: byte leaves not in allowed_declared: ' + miss.slice(0, 8).join(', ') + (miss.length > 8 ? ' (+' + (miss.length - 8) + ')' : ''))
          if (unbound.length) why.push('AN32: byte leaves without a bound in checks: ' + unbound.slice(0, 8).join(', ') + (unbound.length > 8 ? ' (+' + (unbound.length - 8) + ')' : ''))
        }
      }
    }
  }
  if (!r || !r.exists || !isObj(r.parsed)) return [...why, 'red record ' + redPath(u) + ' is missing or does not parse' + (r && r.error ? ': ' + r.error : '') + ' (made centrally: red against the current tree, green in rehearsal)']
  const R = r.parsed, red = isObj(R.red) ? R.red : {}, reh = isObj(R.rehearsal) ? R.rehearsal : {}
  if (R.unit !== u.id) why.push('red record unit is ' + JSON.stringify(R.unit))
  if (R.accept_sha256 !== a.sha256) why.push('sha lock: the red record names accept ' + R.accept_sha256 + ', the file is ' + a.sha256)
  if (served && m && R.mobile_accept_sha256 !== m.sha256) why.push('sha lock: the red record names mobile accept ' + R.mobile_accept_sha256 + ', the file is ' + m.sha256)
  if (!served && R.mobile_accept_sha256 != null) why.push('the red record names a mobile accept for a unit that serves nothing')
  if (u.creates_tool === true) {
    if (!ur.expected || !hex(ur.expected.sha256)) why.push('expected output ' + u.expected_output + ' is missing (authored centrally before the red record)')
    else if (R.expected_output_sha256 !== ur.expected.sha256) why.push('sha lock: the red record names expected output ' + R.expected_output_sha256 + ', the file is ' + ur.expected.sha256)
    const wk = ((/^node tools\/([A-Za-z0-9_-]+)\.js/.exec(u.write_cmd || '') || [])[1] || '<tool>') + '.write_vs_expected_bytes_differ'   // as the helper's tools mode writes it
    if (!A1A && !(a.check_keys || []).includes(wk)) why.push('a tool-creating unit scores ' + wk + ' (the tool\'s --write on a fresh copy against ' + u.expected_output + ')')
  }
  if (BASE === 'Anchor 6') {   // README §7 "Anchor 6m": the central prediction files are sha-locked in the red record
    const pa = isObj(R.pre_anchor6) ? R.pre_anchor6 : null, disk = isObj(ur.pre_anchor6) ? ur.pre_anchor6 : {}
    if (!pa) why.push('the red record has no pre_anchor6 {g0_3_sha256, plan_shas_sha256} (run "Anchor 6m" before the red record)')
    else for (const k of ['g0_3_sha256', 'plan_shas_sha256']) if (!hex(disk[k])) why.push('docs/anchor/measure/pre-anchor6/' + (k === 'g0_3_sha256' ? 'g0-3' : 'plan-shas') + '.json is missing ("Anchor 6m" is central)')
      else if (pa[k] !== disk[k]) why.push('sha lock: the red record names pre_anchor6.' + k + ' ' + pa[k] + ', the file is ' + disk[k] + ' (re-run "Anchor 6m" and re-author the red record)')
  }
  if (red.pass !== false) why.push('red.pass must be false (the accept file failed on the current tree)')
  if (!strArr(red.targets) || !red.targets.length) why.push('red.targets must list the target keys')
  else if (!setEq(red.failing, red.targets)) why.push('red: failed on ' + JSON.stringify(red.failing).slice(0, 200) + ', not on exactly its targets')
  if (!Array.isArray(red.identity_failing) || red.identity_failing.length) why.push('red: identity keys failed on the current tree: ' + JSON.stringify(red.identity_failing).slice(0, 200))
  if (reh.pass !== true) why.push('rehearsal.pass must be true (green on the patched mktemp copy)')
  if (served && reh.mobile_pass !== true) why.push('rehearsal.mobile_pass must be true')
  if (R.surplus_keys !== 0) why.push('surplus_keys is ' + JSON.stringify(R.surplus_keys) + ', must be 0')
  if (!strArr(R.declared)) why.push('declared must be the key set --declare emitted from the rehearsal diff')
  else if (served && m && m.exists && !setEq(m.declared || [], R.declared)) why.push('declared_change_keys differ from the set sha-locked in the red record')
  return why
}

const dec = u => { const r = refusal(u); if (r) return {action: 'refused', why: r}; if ((pre.state.status || {})[u.id] === 'passed' && !RERUN.includes(u.id)) return {action: 'done', why: 'state.json records it passed (args.rerun re-runs it)'}; return {action: 'run', why: ''} }

if (MODE === 'plan') {
  const schedule = []
  for (const u of UNITS) {
    const d = dec(u)
    const ur = d.action === 'run' && !itemWhy.length ? await unitRead(u, 'Preflight') : null
    const aw = ur ? acceptWhy(u, ur) : []
    schedule.push({id: u.id, title: u.title || '', files: u.files, served: Array.isArray(u.files) ? servesFiles(u) : false, creates_tool: u.creates_tool === true, byte_leaves: u.byte_leaves ?? null,
      action: d.action === 'run' && aw.length ? 'refused' : d.action, why: d.why || aw.join('; '), accept_ok: d.action === 'run' ? !aw.length : null,
      writable_extra: ringsOf(u) !== undefined || BASE === 'Anchor 3' || IT.kind === 'data' ? 'resolved at run time by tools/anchor-rings.js --plan' + (ringsOf(u) ? ' --include ' + ringsOf(u) : '') : null})
  }
  return {job: JOB, item: ITEM, date: DATE, mode: MODE, pass: false, reason: itemWhy.length ? 'not-a-build-item' : 'plan', polish_title: TITLE, kind: IT.kind, runner: IT.runner, model: IT.model, effort: IT.effort,
    item_why: itemWhy, hold: hold0 && hold0.ok === true ? {held: hold0.held, why: hold0.why} : {held: true, why: ['hold read failed: ' + ((hold0 && hold0.error) || 'died')]},
    dependency: DEP, owner_input: OI ? {key: OI.key, value: pre.owner.value, pick: PICK ?? null, range: RANGE, why: ownerWhy} : null, anchor4_window: WINDOW, rulings_overrides: OVR,
    schedule, polish_note: 'plan mode wrote nothing; "run" units start in file order, each after the hold, its accept files and its snapshot', polish_inserts: [], changelog_line: ''}
}

// ---- 2. full run ----
const results = [], live = {}, polishInserts = [], notes = []
const finish = (reason, extra) => {
  const pass = reason === 'done' && results.length > 0 && results.every(r => r.status === 'passed')
  return {job: JOB, item: ITEM, date: DATE, mode: MODE, pass, reason, polish_title: TITLE, units: results, dependency: DEP, anchor4_window: WINDOW, rulings_overrides: OVR, state_file: STATE_FILE,
    polish_note: pass ? ITEM + ': every unit passed (' + results.map(r => r.id).join(', ') + '); the central session commits each unit and checks the item' + (notes.length ? '; ' + notes.join('; ') : '') : ITEM + ' stays unchecked: ' + reason + (extra && extra.why ? ' (' + String(extra.why).slice(0, 400) + ')' : '') + (results.some(r => r.status !== 'passed') ? '; ' + results.filter(r => r.status !== 'passed').map(r => r.id + ' ' + r.status + (r.why ? ' (' + r.why + ')' : '') + ((r.agent_notes || []).length ? '; agent notes: ' + r.agent_notes.join(' | ') : '')).join('; ') : ''),
    polish_inserts: pass ? polishInserts : [], changelog_line: pass ? '- ' + TITLE + ' (units ' + results.map(r => r.id).join(', ') + ').' : '', ...(extra || {})}
}
if (itemWhy.length) return finish('not-a-build-item', {why: itemWhy.join('; ')})
if (!hold0 || hold0.ok !== true) return finish('stopped', {why: 'hold read failed: ' + ((hold0 && hold0.error) || 'died or not relayed intact twice')})
if (hold0.held) return finish('held', {why: (hold0.why || []).join('; '), held_why: hold0.why})
if (ownerWhy) return finish('blocked', {why: ownerWhy})
if (!DEP.ok) return finish('blocked', {why: DEP.why.join('; ')})
if (OI) {   // Anchor 4 preflight: a re-fit at the recorded s must equal the centrally written fit (plan §3 Anchor 4o)
  const rf = await hrun('re-fit at the pick', 'Preflight', [`${CDN_STEP} ${MEASURE} --probe epeshu-fit --s ${PICK} --check docs/anchor/measure/epeshu-fit-at-pick.json --cdn-dir ${CDN} > T/refit.out 2> T/refit.err; echo $? > T/refit.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/refit.code')})`], T => `runs ${T} refit`)
  if (!rf || rf.ok !== true) return finish('stopped', {why: 're-fit read died: ' + ((rf && rf.error) || 'not relayed intact')})
  const fit = rf.refit.result   // contract (Anchor 1b, units.json A1b-U3): exit 0 fresh, 1 stale, 2 error; stdout is logged, never scored
  if (rf.refit.code === 1) return finish('held', {why: 'held: epeshu-fit-at-pick stale (the central session re-runs the 4o fit at the recorded s and re-authors Anchor 4\'s expected record and red record; the owner is never re-asked)'})
  if (rf.refit.code !== 0) return finish('blocked', {why: 'blocked: the re-fit at the pick did not run (exit ' + rf.refit.code + '): ' + String(rf.refit.err).slice(-200)})
  log('re-fit at the pick equals docs/anchor/measure/epeshu-fit-at-pick.json' + (fit ? ': ' + JSON.stringify(fit).slice(0, 200) : ''))
}
async function staticRead(label, phaseName) {
  const s = await hrun(label, phaseName, [], () => 'static')
  return s && s.ok === true ? s : null
}
function staticWhy(s0, s1) {   // plan §2.2 step 4, scored in code against the read taken right after the unit's snapshot
  if (!s1) return [F('static.read', 'the static read relayed intact', 'died twice')]
  const out = []
  for (const k of ['index', 'atlas']) if (!/^OK \d+/.test(String((s1.syntax || {})[k]))) out.push(F('UG1.' + k, 'OK <n>', (s1.syntax || {})[k]))
  for (const n of Object.keys(s0.atlas_fn_sha || {})) if ((s1.atlas_fn_sha || {})[n] !== s0.atlas_fn_sha[n]) out.push(F('pins.atlas_fn_sha.' + n, 'unchanged (no exception)', 'changed'))
  for (const k of ['P', 'W']) if ((s1.clock_atlas || {})[k] !== s0.clock_atlas[k]) out.push(F('pins.clock_tokens.atlas.' + k, s0.clock_atlas[k], (s1.clock_atlas || {})[k]))
  if ((s1.clock_atlas || {}).sig !== s0.clock_atlas.sig) out.push(F('pins.clock_tokens.atlas.multiset', 'unchanged', 'differs'))
  if (s1.create_pane !== s0.create_pane) out.push(F('pins.createPane', s0.create_pane, s1.create_pane))
  for (const [l, ok] of Object.entries(s0.literals || {})) if (ok && !(s1.literals || {})[l]) out.push(F('anchors.' + l, 'still found (add, never rename)', 'missing'))
  if (s1.street_drift !== 0) out.push(F('drift.street', 'node tools/street-drift.js exits 0', s1.street_drift))
  if (!same(s1.living_staged, s0.living_staged)) out.push(F('drift.living_staged', 'node tools/living-drift.js --staged unchanged from preflight', JSON.stringify(s1.living_staged)))
  for (const k of LOOP_TOOLS) if ((s1.tool_sha || {})[k] !== STATIC_PRE.tool_sha[k]) out.push(F('UG11.' + k, 'unchanged since preflight (' + STATIC_PRE.tool_sha[k] + ')', (s1.tool_sha || {})[k] ?? 'absent'))
  return out
}
const STATIC_PRE = await staticRead('static read (preflight)', 'Preflight')
if (!STATIC_PRE) return finish('stopped', {why: 'the static read died or was not relayed intact twice'})
if (!isObj(STATIC_PRE.tool_sha) || LOOP_TOOLS.some(k => !hex(STATIC_PRE.tool_sha[k]))) return finish('stopped', {why: 'the static read did not hash ' + LOOP_TOOLS.join(' and ') + ': ' + JSON.stringify(STATIC_PRE.tool_sha ?? null)})
if (STATIC_PRE.street_drift !== 0) return finish('blocked', {why: 'node tools/street-drift.js exits ' + STATIC_PRE.street_drift + ' before any edit (the central session clears street drift first)'})
for (const [f, ok] of Object.entries(STATIC_PRE.lists || {})) if (!ok) log('ANCHORS list of ' + f + ' did not parse: the backstop literals stand in for it')
if (STATIC_PRE.clock_atlas.P !== 1 || STATIC_PRE.clock_atlas.W !== 2) log('atlas clock tokens are narrow ' + STATIC_PRE.clock_atlas.P + ', wide ' + STATIC_PRE.clock_atlas.W + ' (plan: 1, 2); scored as unchanged per unit')
const OTHER = STATIC_PRE.other_delivered || []

let PATCH = {units: {}, items: {}, set: {}}
async function recordState(label) {
  const want = JSON.stringify(PATCH).length, wantF = fnv(JSON.stringify(canonJ(PATCH)))   // a same-length retype (failed -> passed) fails the fnv
  const r = await hrun(label, 'Record', [`Write the JSON below VERBATIM to T/patch.json with a quoted heredoc (cat > T/patch.json <<'EOF_PATCH', the JSON, then a line EOF_PATCH); add, drop or retype nothing:\n${JSON.stringify(PATCH, null, 2)}`], T => `state ${T}`, P_STATE)
  if (!r || r.ok !== true || r.patch_len !== want || r.patch_fnv !== wantF) die('state.json write did not read back equal (' + label + (r ? ': ' + (r.error || 'patch_len ' + r.patch_len + ' vs ' + want + ', patch_fnv ' + r.patch_fnv + ' vs ' + wantF) : ': died') + '); stop: the record is unreliable')
  PATCH = {units: {}, items: {}, set: {}}
  return r
}
const ATT = {}
function setUnit(u, status, extra) {
  const all = extra.failing || []
  const failing = all.length > 40 ? [...all.slice(0, 39), F('failing.more', 'at most 40 recorded', (all.length - 39) + ' more (see the run result)')] : all
  PATCH.units[u.id] = {status, item: ITEM, date: DATE, attempts: ATT[u.id] || 0, why: extra.why || '', failing, captures: extra.captures || null, files_sha: extra.files_sha || {}, rulings_overrides: OVR,
    ...(status === 'passed' ? {pins: {atlas_fn_sha: 'unchanged', cityCanvasSha: u.files.includes('docs/anchor/handoff/cityCanvasSha.json') ? 're-cut' : 'unchanged'}} : {})}
  live[u.id] = status
  results.push({id: u.id, status, why: extra.why || '', attempts: ATT[u.id] || 0, failing: failing.slice(0, 20), agent_notes: NOTES[u.id] || []})   // run result only, never the state.json row
}

const SNAPDIR = id => SNAP + '/' + id
const diffHow = id => `The unit's diff (no git): ${SNAPDIR(id)}/manifest.json lists every unit file at snapshot time ({dirs, files: {path: sha256 | null}}, null = absent then); compare ${SNAPDIR(id)}/files/<path> with ${REPO}/<path> (diff -u; a null entry is a new file; for each dir also list files that are new under it). The whole served and tool tree at snapshot time is under ${SNAPDIR(id)}/tree/ (tree.json lists it).`
const PARITY = 'delay, never drop: every class, control and name the desktop shows stays reachable on iphone13, pixel7 and landscape (a phone may reveal later, never lose); nothing on the desktop (1366x768@1, 1440x900@2) moves beyond what the mobile accept file declares'
const HARD = `Hard rules (docs/anchor/README.md, docs/anchor/plan/plan.md §2.2 and §2.4, docs/anchor/rulings.json; these override anything else):
- Pins: never change xmur3, mulberry32, genCityCanvas, washMake or sampleCityMask in maps-site/index.html (their atlas_fn_sha is scored, without exception); add no clock token to maps-site/index.html (Math.random, Date.now, new Date(, Date(, Date.parse, performance.now, Intl.DateTimeFormat, crypto.getRandomValues, requestIdleCallback: the counts are scored); no createPane, no new .leaflet-pane.
- Other tracks' anchors: every flag-1 literal of the ANCHORS lists in .claude/workflows/filigree-1-research.js, .claude/workflows/street-1-research.js and the Living list (docs/living/design/workflows/living-1-research.js while staged) must still be found (add, never rename); keep the "function handleHash" declaration text and the registerCityOverlay literal byte-identical; no "/* FILIGREE */" or "/* STREET */" text; fade ramps, tier classes and the appear effect (worldOpacityUpdate, overlayOpacity) and the sim's cityLabels/planStreetsFor are other tracks'.
- Determinism: world generation stays a pure function of the seed (the xmur3/mulberry32 streams), never Math.random, Date.now or the wall clock; a tool writes byte-identical output on two runs; town counts, the town set and samples are read from the newest of docs/anchor/measure/town-set@1a.json, @3c.json, @7a.json written before the unit (item suffixes, not unit ids) and samples.json, never typed.
- Mobile: ${PARITY}; the byte and request leaves move only within the bounds in the mobile accept file; never change how a resource is loaded or structured to move what a tool counts (no padding, trimming or rewording to land a byte count). A metric that moves for a legitimate reason is the central session's call: report it in notes and leave it failing.
- Data: rows move through the unit's tool (tools/anchor-rings.js, tools/anchor-register.js); maps-site/data/gazetteer.json is regenerated with node tools/build-gazetteer.js and maps-site/data/offline-manifest.json with node tools/build-offline-manifest.js --atlas, never hand-edited.
- Voice: any new player-visible word is bronze-age Nīmlad (the Kembar, years A.B.), never saint, abbey, priest, baron or other Christian-medieval vocabulary.
- Tools: CommonJS, terse vanilla Node, no new dependency, comments only for constraints the code cannot express; a browser run takes the shared capture lock, never port 8544, shots only under docs/anchor/shots/.`

const CDN_SELF = A.cdnDir ? A.cdnDir : '<D> (a mktemp -d directory where you ran "npm pack leaflet@1.9.4 three@0.128.0 @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0 @fontsource/im-fell-english@5.3.0" once: CDNs are blocked in the sandbox)'
const selfCheck = u => { const ba = BEFORE[u.id] && BEFORE[u.id].anchor ? capRel(u, '-before.anchor') : null
  return `You may self-check: node tools/anchor-drift.js --score ${u.accept} --capture <a capture you take into a mktemp -d directory with tools/anchor-measure.js --shots-dir docs/anchor/shots/${u.id}-self.anchor${ba ? ' --ref ' + ba : ''} --cdn-dir ${CDN_SELF}>${ba ? ` --ref ${u.id}-before=${ba}` : ''} (keys named <tool>.self_test_exit, <tool>.check_exit, <tool>.write_vs_expected_bytes_differ and those a data tool's --check prints are scored only from the loop's tools capture ${capRel(u, '.tools')}, so a self-check score without it reports them absent: expected, not a defect; README §7 step 2 shows how to build one into a mktemp -d directory)${u.mobile_accept ? `, and a mobile capture (${CAPTURE} --atlas --unit ${u.id}-self --shots-dir docs/anchor/shots/${u.id}-self --out <mktemp dir>/m.json${srvFlag(u)} --cdn-dir ${A.cdnDir ? A.cdnDir : '<D>'}) scored with node tools/anchor-drift.js --score ${u.mobile_accept} --capture <that file> --ref ${u.id}-before=docs/anchor/captures/${u.id}-before.json` : ''}. ${BUSY}` }
async function implement(u, writable) {
  return agent(P(`Implement anchor unit ${u.id}: "${u.title || ''}" of the POLISH item "${TITLE}" (kind ${IT.kind}). Read first: docs/anchor/README.md, docs/anchor/plan/plan.md (§2.2, §2.4 and the section "### ${BASE}"), docs/anchor/plan/items.json (the "${BASE}" entry: targets and gates), docs/anchor/rulings.json (rulings ${(IT.rulings || []).join(', ') || 'none'}).
Writable paths (nothing else; directories end in "/"): ${JSON.stringify(writable)}. ${appOf(u.files).length ? 'Your only app file is ' + appOf(u.files)[0] + '.' : 'You edit no app file.'}
Read-only for you: ${u.accept}, ${redPath(u)}${u.mobile_accept ? ', ' + u.mobile_accept : ''} (the checks that score you: read them, never edit them; any change fails the unit)${u.expected_output ? ', ' + u.expected_output + ' (the central expected output: ' + (u.write_cmd ? '"' + u.write_cmd + '", run on a fresh copy whose outputs are reset to the snapshot, must leave every path its "outputs" names with exactly that sha256' : 'your tool must reproduce it') + ')' : ''}, ${OWNER_FILE}, ${UNITS_FILE}, every capture under docs/anchor/captures/ and docs/mobile/, POLISH.md, CHANGELOG.md, VERSION.
${OVR_TEXT}
${OWNER_TEXT ? OWNER_TEXT + '\n' : ''}${HARD}
${selfCheck(u)}
Acceptance (the accept files score the measurable part in code; reviewers read the rest):
${u.acceptance.map((b, i) => (i + 1) + '. ' + b).join('\n')}
Return {summary, files_changed (repo-relative), strings_added (every new player-visible string, verbatim), notes}.`), {label: 'implement ' + u.id, phase: 'Implement', schema: IMPL, model: IT.model, effort: IT.effort})
}
const fixModel = () => ({model: IT.model === 'opus' ? 'opus' : 'sonnet', effort: IT.effort === 'low' ? 'medium' : IT.effort === 'medium' ? 'medium' : 'high'})
async function fixer(u, writable, what, failing, round) {
  return agent(P(`Fix anchor unit ${u.id}: "${u.title || ''}" of "${TITLE}" (${what}, round ${round}). ${diffHow(u.id)}
Writable paths (nothing else): ${JSON.stringify(writable)}. ${u.accept}, ${redPath(u)}${u.mobile_accept ? ', ' + u.mobile_accept : ''}${u.expected_output ? ', ' + u.expected_output : ''} and ${OWNER_FILE} are read-only (never edit an accept file to make a check pass; any change fails the unit). Change only what the failures below need; keep everything that already passes.
${selfCheck(u)}
${OVR_TEXT}
${OWNER_TEXT ? OWNER_TEXT + '\n' : ''}${HARD}
Failures to fix:
${JSON.stringify(failing.slice(0, 40), null, 1)}
Unit acceptance:
${u.acceptance.map((b, i) => (i + 1) + '. ' + b).join('\n')}
Return {summary, files_changed, strings_added, notes}.`), {label: 'fix ' + u.id + ' ' + what + ' r' + round, phase: 'Fix', ...fixModel(), schema: IMPL})
}

let SNAPS = {}, STATIC0 = {}, WRITABLE = {}, BEFORE = {}, UR = {}, LAST = {}, NOTES = {}
const noteOf = (u, r) => { if (r && typeof r.notes === 'string' && r.notes.trim()) (NOTES[u.id] = NOTES[u.id] || []).push(r.notes.trim().slice(0, 400)) }   // HARD: a metric left failing on purpose is explained here
const GUARDS = u => [['accept_sha', u.accept], ['red_sha', redPath(u)], ['owner_sha', OWNER_FILE], ...(u.mobile_accept ? [['mobile_accept_sha', u.mobile_accept]] : []), ...(u.creates_tool === true && u.expected_output ? [['expected_sha', u.expected_output]] : [])]   // keys as tools/anchor-drift.js guardSha emits them
const checkCmd = u => `${DRIFT} check ${u.id} --snap ${SNAP}`
function checkWhy(u, snap, c) {   // UG1, UG11, the guards and the write scope: all scored here
  if (!c || c.ok !== true) return [F('check.digest', 'the tool output relayed intact', c ? (c.error || 'tool refused') : 'died twice')]   // a relay error, not a breach: the key stays outside /^(UG11|scope|guard)/
  const writable = WRITABLE[u.id], out = [], inLoop = LOOP_OUT(u)
  const banned = p => isPipe(p) || NO_WRITE(p) || OTHER.includes(p)
  if (!same(c.pipeline_sha, snap.pipeline_sha)) out.push(F('UG11.pipeline_sha', 'unchanged .claude/workflows/*.js and tools/street-drift.js', diffKeys(snap.pipeline_sha, c.pipeline_sha).join(', ')))
  for (const [k, n] of GUARDS(u)) if (c[k] === undefined || snap[k] === undefined) out.push(F('guard.' + n, 'a guard sha the tool emits', 'key ' + k + ' absent'))   // the tool emits null, never undefined, for an absent file
    else if (c[k] !== snap[k]) out.push(F('guard.' + n, 'unchanged since the snapshot (' + snap[k] + ')', c[k]))
  if (c.tree_base_sha256 !== snap.tree_sha256) out.push(F('scope.snapshot', 'the snapshot tree manifest untouched (' + snap.tree_sha256 + ')', c.tree_base_sha256))
  if (c.meta_base_sha256 !== snap.meta_sha256) out.push(F('scope.snapshot', 'the snapshot metadata (manifest.json, repo.json, guard.json, tree.json, guard/) untouched (' + snap.meta_sha256 + ')', c.meta_base_sha256 ?? 'absent'))
  for (const p of c.tree_changed || []) if (isPipe(p)) out.push(F('UG11.' + p, 'unchanged since the snapshot (script and loop files are central-session only)', 'changed'))
    else if (OTHER.includes(p)) out.push(F('scope.' + p, 'never written by a run (a DELIVERED-listed file of another track)', 'changed (tree manifest)'))
    else if (!holdsPath(writable, p)) out.push(F('scope.' + p, 'a write inside the unit files', 'changed (tree manifest)'))
  const seen = new Set(out.map(f => f.key))
  for (const p of c.changed || []) {
    if (seen.has('UG11.' + p) || seen.has('scope.' + p) || GUARDS(u).some(g => g[1] === p)) continue
    if (isPipe(p)) out.push(F('UG11.' + p, 'unchanged since the snapshot', 'written'))
    else if (OTHER.includes(p)) out.push(F('scope.' + p, 'never written by a run (a DELIVERED-listed file of another track)', 'written'))
    else if (banned(p) && !holdsPath(writable, p)) out.push(F('scope.' + p, 'never written by a run (other tracks, central or DELIVERED-listed files)', 'written'))
    else if (!holdsPath(writable, p) && !inLoop(p)) out.push(F('scope.' + p, 'a write inside the unit files', 'written'))
  }
  if (!/^OK \d+/.test(String((c.ug1 || {}).index))) out.push(F('UG1.index.html', 'OK <n>', (c.ug1 || {}).index))
  if (!/^OK \d+/.test(String((c.ug1 || {}).atlas))) out.push(F('UG1.maps-site/index.html', 'OK <n>', (c.ug1 || {}).atlas))
  return out
}
const HARD_RE = /^(UG11|scope|guard)/

function scoreOne(sc, u, what) {   // one --score run: exit code, pass and failing[] read from the tool's own output
  if (!sc || sc.code === null || !isObj(sc.result)) return {infra: true, failing: [F('measure.' + what + '.infra', 'the scorer ran', 'exit ' + (sc && sc.code) + ' ' + String((sc && sc.err) || '').slice(-200))]}
  const r = sc.result
  if (!Array.isArray(r.failing) || r.failing.length !== sc.failing_n) return {failing: [F('measure.' + what + '.digest', 'failing list intact', Array.isArray(r.failing) ? r.failing.length : 'absent')]}
  if ((sc.code === 0) !== (r.pass === true)) return {failing: [F('measure.' + what + '.inconsistent', 'exit 0 iff pass', 'exit ' + sc.code + ', pass ' + r.pass)]}
  if (sc.code === 0 && r.pass === true && !r.failing.length && r.unit === u.id) return {pass: true, failing: []}
  return {failing: (r.failing.length ? r.failing : [F('measure.' + what + '.unit', u.id, r.unit)]).slice(0, 60)}
}
const REPRO_SHA = 'reproduce', REPRO_OK = p => /^docs\/anchor\//.test(p)   // README §7: only a docs/anchor/ record may be checked by reproduction; app bytes keep a central sha
const BROWSER_WRITE = u => /^node tools\/anchor-measure\.js /.test(u.write_cmd || '')   // its outputs are page measurements: CDNs are blocked in the sandbox
async function writeCheck(u, tag) {   // T1, scored here: write_cmd on a fresh copy leaves exactly the expected record's outputs; every unit file exists
  const steps = u.write_cmd ? [`node T/h.mjs wcopy T ${u.id} ${SNAPDIR(u.id)} > T/wcopy.json 2> T/wcopy.err`,
    `${BROWSER_WRITE(u) ? CDN_STEP + ' ' : ''}(cd T/copy && ${BROWSER_WRITE(u) ? 'NODE_PATH=/opt/node22/lib/node_modules ' + u.write_cmd + ' --cdn-dir ' + CDN : u.write_cmd}) > T/w.out 2> T/w.err; echo $? > T/w.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/w.code')})`] : []
  const r = await hrun('write check ' + u.id + ' ' + tag, 'Measure', steps.map(s => s + ' Write nothing else.'), T => `write ${T} ${u.id}`)
  if (!r || r.ok !== true) return {infra: true, failing: [F('T1.relay', 'the write check relayed intact', (r && r.error) || 'died')]}
  const cf = condOf(u), out = []
  for (const [p, ok] of Object.entries(r.unit_files || {})) {
    const want = Object.prototype.hasOwnProperty.call(cf, p) ? CONDS[cf[p]]() : true
    if (want && ok !== true) out.push(F('T1.exists.' + p, 'present after the unit', 'absent'))
    else if (!want && ok === true) out.push(F('T1.absent.' + p, 'absent (' + cf[p] + ' does not hold: anchor4_window ' + WINDOW + ', Living 1 ' + (pre.living1_checked || pre.living_views_frozen ? 'frozen' : 'not frozen') + ')', 'present'))
  }
  if (!u.write_cmd) return {failing: out}
  const ex = r.expected || {}, outs = isObj(ex.outputs) ? ex.outputs : null, want = (UR[u.id] && UR[u.id].expected && UR[u.id].expected.sha256) || null
  if (r.write_cmd !== u.write_cmd) out.push(F('T1.write_cmd', u.write_cmd, r.write_cmd))
  if (!hex(ex.sha256) || ex.sha256 !== want) out.push(F('T1.expected.sha', 'the sha-locked expected record (' + want + ')', ex.sha256))
  if (!outs || !Object.keys(outs).length || !Object.entries(outs).every(([p, v]) => hex(v) || (v === REPRO_SHA && REPRO_OK(p)))) return {failing: [...out, F('T1.expected.outputs', 'outputs: {<repo-relative path>: <sha256> | "reproduce" (docs/anchor/ records only)}, non-empty', ex.error || JSON.stringify(ex.outputs ?? null))]}
  const c = r.copy
  if (!c || !c.relay_ok) return {infra: true, failing: [...out, F('T1.copy', 'a fresh copy made', (c && c.error) || 'no copy record')]}
  const lists = [c.tree_sha256 === SNAPS[u.id].tree_sha256 ? '' : 'tree.json ' + c.tree_sha256, c.manifest_fnv === fnv(JSON.stringify(canonJ(SNAPS[u.id].manifest))) ? '' : 'manifest.json ' + c.manifest_fnv].filter(Boolean)
  if (!strArr(c.corrupt) || c.corrupt.length || lists.length) return {failing: [...out, F('scope.snapshot.copy', 'snapshot copies equal to manifest.json/tree.json as the snapshot recorded them', [...lists, ...(strArr(c.corrupt) ? c.corrupt : ['corrupt list absent'])].join(', '))]}   // HARD_RE: restore
  if (c.unreset.length) out.push(F('T1.copy.unreset', 'every output inside the unit files (reset to the snapshot)', c.unreset.join(', ')))
  if (r.run.code === null) return {infra: true, failing: [...out, F('T1.write.exit', u.write_cmd + ' ran', 'no exit code')]}
  if (r.run.code !== 0) return {failing: [...out, F('T1.write.exit', u.write_cmd + ' exits 0', 'exit ' + r.run.code + ' ' + String(r.run.err).slice(-200))]}
  for (const [p, sh] of Object.entries(outs)) {
    if (!holdsPath(u.files, p)) { out.push(F('T1.outputs.scope.' + p, 'an output inside the unit files', 'outside')); continue }
    if (sh === REPRO_SHA) {   // a measurement record no central sha can predict: the fresh-copy write must reproduce the committed bytes
      const wr = (r.written || {})[p], rp = (r.repo || {})[p]
      if (!hex(rp)) out.push(F('T1.repo_vs_expected.' + p, 'the unit commits this record', rp ?? 'absent'))
      if (!hex(wr) || wr !== rp) out.push(F('T1.write_vs_expected.' + p, 'the committed bytes ' + (rp ?? 'absent'), wr ?? 'absent'))
      continue
    }
    if ((r.written || {})[p] !== sh) out.push(F('T1.write_vs_expected.' + p, sh, (r.written || {})[p] ?? 'absent'))
    if ((r.repo || {})[p] !== sh) out.push(F('T1.repo_vs_expected.' + p, sh, (r.repo || {})[p] ?? 'absent'))   // the committed output, not only the copy's
  }
  return {failing: out}
}
function beforeWhy(u, r) {   // the identity references (--ref) stay the bytes the Before phase wrote; LOOP_OUT exempts them from scope
  const b = BEFORE[u.id] || {}, sh = b.sha || {}, cp = (r && r.captures) || {}, out = []
  for (const [k, ck] of [['anchor', 'before_anchor'], ['mobile', 'before_mobile']]) if (b[k] && (cp[ck] || {}).sha256 !== sh[k]) out.push(F('guard.before_capture.' + k, sh[k], (cp[ck] || {}).sha256 ?? 'absent'))
  return out
}
function capturedWhy(u, r) {   // the scored captures stay the bytes the last passing measurement scored; LOOP_OUT exempts them from scope
  const lc = (LAST[u.id] && LAST[u.id].captures) || {}, cp = (r && r.captures) || {}, out = []
  for (const k of ['anchor', 'mobile', 'tools']) if (lc[k + '_sha256'] && (cp[k] || {}).sha256 !== lc[k + '_sha256']) out.push(F('guard.capture.' + k, lc[k + '_sha256'], (cp[k] || {}).sha256 ?? 'absent'))
  return out
}
function toolRuns(u) {   // README contracts: every tool a unit creates or extends has --self-test; the data tools' --check prints its accept keys
  const runs = []
  for (const f of u.files) { const m = TOOL_OF.exec(f); if (m) runs.push({tool: m[1], kind: 'self_test', cmd: 'node ' + f + ' --self-test'}) }
  const w = /^node tools\/([A-Za-z0-9_-]+)\.js/.exec(u.write_cmd || '')
  const ct = w && CHECK_TOOLS.includes(w[1]) ? w[1] : IT.kind === 'data' && pre.tools['tools/anchor-rings.js'] ? 'anchor-rings' : null
  if (ct) runs.push({tool: ct, kind: 'check', cmd: 'node tools/' + ct + '.js --check' + (ct === 'anchor-rings' && ringsOf(u) ? ' --include ' + ringsOf(u) : '')})
  return {runs: runs.map((x, i) => ({...x, k: 't' + i})), wv: w && u.creates_tool === true ? w[1] : null}
}
async function measure(u, cur, tag) {
  phase('Measure')
  let wvN = 0
  if (u.creates_tool === true) {
    const w = await writeCheck(u, tag)
    if (w.infra || w.failing.length) return {pass: false, infra: !!w.infra, failing: w.failing}
    wvN = w.failing.filter(f => /^T1\.write_vs_expected\./.test(f.key)).length
  }
  const served = servesFiles(u), before = BEFORE[u.id] || {}, tr = toolRuns(u)
  const spec = [...tr.runs.map(x => x.k + ':' + x.tool + ':' + x.kind), ...(tr.wv ? ['wv:' + tr.wv + ':' + wvN] : [])]   // tools.json: built and written by the helper from the tools' own exit codes and stdout (R8)
  const steps = [
    ...tr.runs.map(x => `${x.cmd} > T/${x.k}.out 2> T/${x.k}.err; echo $? > T/${x.k}.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/' + x.k + '.code')})`),
    ...(spec.length ? [`node T/h.mjs tools T ${u.id} ${spec.join(' ')} > T/tools.json 2> T/tools.err`] : []),
    `${CDN_STEP} ${MEASURE} --capture ${capRel(u, '.anchor')} --shots-dir docs/anchor/shots/${u.id}.anchor${before.anchor ? ' --ref ' + capRel(u, '-before.anchor') : ''}${JOBS > 1 ? ' --jobs ' + JOBS : ''} --cdn-dir ${CDN} > T/ac.out 2> T/ac.err; echo $? > T/ac.code (${LONG_RUN})`,
    `only if T/ac.code holds 0: ${DRIFT} --score ${u.accept} --capture ${capRel(u, '.anchor')}${spec.length ? ' --capture ' + capRel(u, '.tools') : ''}${before.anchor ? ` --ref ${u.id}-before=${capRel(u, '-before.anchor')}` : ''} > T/as.json 2> T/as.err; echo $? > T/as.code`]
  if (served) steps.push(
    `${CAPTURE} --atlas --unit ${u.id} --shots-dir docs/anchor/shots/${u.id} --out ${capRel(u, '')} --jobs ${JOBS}${srvFlag(u)} --cdn-dir ${CDN} > T/mc.out 2> T/mc.err; echo $? > T/mc.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/mc.code')})`,
    `only if T/mc.code holds 0: ${DRIFT} --score ${u.mobile_accept} --capture ${capRel(u, '')} --ref ${u.id}-before=${capRel(u, '-before')} > T/ms.json 2> T/ms.err; echo $? > T/ms.code`)
  const r = await hrun('measure ' + u.id + ' ' + tag, 'Measure', steps.map(s => s + ' Write nothing else.'), T => `runs ${T} ${u.id}`)
  if (!r || r.ok !== true) return {pass: false, infra: true, failing: [F('measure.relay', 'the measurement relayed intact', (r && r.error) || 'died')]}
  const bw = beforeWhy(u, r)
  if (bw.length) return {pass: false, hard: true, failing: bw}
  if (r.ac.code !== 0) return {pass: false, infra: r.ac.code === null || r.ac.code === 2, failing: [F('measure.anchor_capture', 'tools/anchor-measure.js --capture exits 0', 'exit ' + r.ac.code + ' ' + String(r.ac.err).slice(-200))]}
  if (spec.length) {
    const t = r.tools, l = t && t.line
    if (!t || !t.relay_ok || !isObj(l) || l.helper !== HFNV || l.unit !== u.id || !same(l.spec, spec)) return {pass: false, infra: true, failing: [F('measure.tools.relay', 'the helper\'s tools line for ' + spec.join(' '), (t && t.error) || (isObj(l) ? 'spec ' + JSON.stringify(l.spec) : 'absent'))]}
  }
  const a = scoreOne(r.as, u, 'anchor')
  if (a.infra) return {pass: false, infra: true, failing: a.failing}
  const failing = [...a.failing], ca = r.captures.anchor
  if (!ca || ca.index_sha !== cur.app_sha['index.html'] || ca.atlas_sha !== cur.app_sha['maps-site/index.html']) failing.push(F('measure.anchor_capture.tree', 'a capture of the checked tree', ca ? ca.atlas_sha : 'absent'))
  if (spec.length) {
    const l = r.tools.line
    if (!r.captures.tools || r.captures.tools.sha256 !== l.sha256) failing.push(F('measure.tools.file', 'the scored ' + capRel(u, '.tools') + ' as the helper wrote it (' + l.sha256 + ')', r.captures.tools ? r.captures.tools.sha256 : 'absent'))
    for (const e of Array.isArray(l.errors) ? l.errors : ['errors list absent']) failing.push(F('measure.tools.error', 'every tool run left its exit code and printed keys', e))
    for (const x of Object.values(isObj(l.runs) ? l.runs : {})) if (isObj(x) && x.code !== null && x.code !== 0) failing.push(F(x.tool + '.' + (x.kind === 'self_test' ? 'self_test_exit' : 'check_exit'), 'exit 0', 'exit ' + x.code + ' ' + String(x.err || '').slice(-200)))   // R8: scored here whatever the accept file holds
  }
  if (served) {
    if (r.mc.code !== 0) return {pass: false, infra: r.mc.code === null || r.mc.code === 2, failing: [...failing, F('measure.mobile_capture', 'tools/mobile-capture.js --atlas exits 0', 'exit ' + r.mc.code + ' ' + String(r.mc.err).slice(-200))]}
    const cm = r.captures.mobile
    if (!cm || cm.atlas_sha !== cur.app_sha['maps-site/index.html'] || cm.index_sha !== cur.app_sha['index.html']) failing.push(F('measure.mobile_capture.tree', 'a capture of the checked tree', cm ? cm.atlas_sha : 'absent'))
    for (const e of (cm && cm.profile_errors) || []) failing.push(F('UG2.' + e.split(':')[0], 'no capture error', e))
    if (!(r.shots.unit > 0)) failing.push(F('C6.shots', 'shots under docs/anchor/shots/' + u.id + '/', 'none'))
    const m = scoreOne(r.ms, u, 'mobile')
    if (m.infra) return {pass: false, infra: true, failing: [...failing, ...m.failing]}
    failing.push(...m.failing)
  }
  return {pass: !failing.length, failing, captures: {anchor: capRel(u, '.anchor'), anchor_before: before.anchor ? capRel(u, '-before.anchor') : null, mobile: served ? capRel(u, '') : null, mobile_before: served ? capRel(u, '-before') : null,
    anchor_sha256: ca ? ca.sha256 : null, mobile_sha256: served && r.captures.mobile ? r.captures.mobile.sha256 : null, tools_sha256: spec.length && r.captures.tools ? r.captures.tools.sha256 : null}}   // the bytes this measurement scored: the final read and anchor-review compare them
}
async function gateAndMeasure(u, fixes, tag) {   // check (UG1, UG11, guards, scope) + static gates -> measure -> <= fixes rounds
  let round = 0
  for (;;) {
    const t = tag + (round ? ' f' + round : '')
    const c = await drift('check ' + u.id + ' ' + t, 'Implement', checkCmd(u))
    const cw = checkWhy(u, SNAPS[u.id], c)
    if (cw.some(f => HARD_RE.test(f.key))) return {ok: false, failing: cw, hard: true}   // integrity breach: no fix round, restore
    const sw = cw.length ? [] : staticWhy(STATIC0[u.id], await staticRead('static read ' + u.id + ' ' + t, 'Implement'))
    let m = cw.length || sw.length ? {pass: false, failing: [...cw, ...sw]} : await measure(u, c, t)
    if (m.infra) { log(u.id + ': measurement infra failure; one retry'); m = await measure(u, c, t + ' infra-retry') }
    if (m.hard || (m.failing || []).some(f => HARD_RE.test(f.key))) return {ok: false, failing: m.failing, hard: true}   // a moved before-capture: restore, no fix round
    if (m.pass) { LAST[u.id] = {files_sha: c.files_sha, app_sha: c.app_sha, captures: m.captures}; return {ok: true, files_sha: c.files_sha, app_sha: c.app_sha, captures: m.captures} }
    if (m.infra || round >= fixes) return {ok: false, failing: m.failing}
    round++
    const fx = await fixer(u, WRITABLE[u.id], 'failing gates and measured keys', m.failing, round)
    noteOf(u, fx)
    if (!fx) return {ok: false, failing: [F('fix.died', 'a fix', 'died')]}
    ATT[u.id] = (ATT[u.id] || 0) + 1
  }
}

const LENSES = [
  {id: 'registration', when: () => true,
    q: 'Registration truth: does every placed thing (anchors on their printed rings, chart overlays against the printed coast, hover points, deep links, wash, zoom cap, fly target) land where the print puts it, as measured against the print model, not by eye? Does one placement record feed every consumer, or does some consumer still read CITY_ANCHORS or a literal directly? Is any number typed by hand where the plan measures or derives it (town counts, the town set, fits, bounds)? Does an instrument report what it claims to measure?'},
  {id: 'camera', when: u => u.files.includes('maps-site/index.html'),
    q: 'Camera: does the map ever change zoom or position without the reader asking (a cap that drops below the current zoom, an ease-out after a pan, a late arrival timer, a catchment flip, a #view string that is not byte-identical at z <= 4)? Does the print stay under every zoom the camera allows on every device (the base tile cap)? Do pans and pinches still build town plans? Does the full-screen chart keep its own frame and Back restore the view?'},
  {id: 'determinism', when: () => true,
    q: 'Determinism and pins: are xmur3, mulberry32, genCityCanvas, washMake and sampleCityMask byte-identical? Any new clock token (Math.random, Date.now, new Date(, performance.now, requestIdleCallback) in maps-site/index.html or in a tool\'s output path? Does any tool write different bytes on two runs? Can a viewport, pixel ratio or device class reach generated state? Do the generated towns\' plan hashes stay equal except where the accept file declares a change?'},
  {id: 'mobile', when: u => servesFiles(u),
    q: 'Mobile identity: ' + PARITY + '. Do first-load and repeat-visit bytes and requests move only on the declared leaves and within their bounds? Is any phone-only behaviour unguarded on the desktop? Did anything change how a resource loads to move a counted number?'},
  {id: 'voice', when: () => true,
    q: 'Voice: every new player-visible string (labels, titles, aria-labels, hints, notices): bronze-age Nīmlad, the Kembar, years A.B.; none of saint, abbey, priest, baron or other Christian-medieval vocabulary; no app-speak (menu, drawer, modal, toggle, tap, pinch, swipe, download, install). Report nothing when the unit adds no player-visible string.'},
  {id: 'cross-track', when: () => true,
    q: 'Cross-track: does the diff touch or rename anything Filigree, Street, Living or Mobile own (their flag-1 literals, worldOpacityUpdate/overlayOpacity ramps and tier classes, the sim\'s cityLabels or planStreetsFor, docs/{mobile,filigree,street,living}/**, .claude/, a DELIVERED-listed file, the cityCanvasSha reference in docs/mobile/), hand-edit a generated file (gazetteer, offline manifest), or edit a pinned function?'},
  {id: 'acceptance', when: () => true,
    q: 'Acceptance conformance: for every acceptance bullet that no accept-file key scores (every "contract:" and "gate:" bullet in particular), is it met by the diff as written? Reproduce CLI contracts (flags, exit codes, written paths, printed keys) against a mktemp -d copy of the tree, never the repo. An unmet bullet is a major; a bullet delivered in a way that breaks another bullet is a blocker.'}
]
async function review(u) {
  const lensModel = IT.model === 'opus' ? {model: 'opus', effort: 'high'} : {model: 'sonnet', effort: 'high'}
  for (let c = 0; c <= CYCLES; c++) {
    const lenses = LENSES.filter(L => L.when(u))
    const per = await pipeline(lenses,
      L => crit(P(`Review lens "${L.id}" on anchor unit ${u.id}: "${u.title || ''}" of "${TITLE}" (cycle ${c}; you are a fresh reviewer and see no earlier review). Read only; write nothing. ${diffHow(u.id)} Also read ${REPO}/${u.accept}${u.mobile_accept ? ' and ' + REPO + '/' + u.mobile_accept : ''} (the scored checks) and the captures the last passing measurement scored (${REPO}/${capRel(u, '.anchor')}${servesFiles(u) ? ', ' + REPO + '/' + capRel(u, '') : ''}, before-captures beside them). Your one question: ${L.q}
Report only defects this unit's diff causes, each with evidence (path:line, the measured key, or a reproduction you ran in a mktemp -d directory). An acceptance bullet in your lens's domain that the diff does not deliver is a major. severity: blocker (breaks a gate, a pin, determinism, desktop identity or drops a class), major (an acceptance bullet unmet, a reachable regression), minor, nit. Return {findings: [{severity, title, evidence, where}]} ([] when clean).
Unit acceptance:
${u.acceptance.map((b, i) => (i + 1) + '. ' + b).join('\n')}`), {label: 'review ' + u.id + ' ' + L.id + ' c' + c, phase: 'Review', schema: FIND, ...lensModel}),
      (res, L) => {
        if (!res) return {lens: L.id, died: true, survivors: []}
        const serious = (res.findings || []).filter(f => f.severity === 'blocker' || f.severity === 'major')
        const minor = (res.findings || []).length - serious.length
        if (minor) log(u.id + ' ' + L.id + ' c' + c + ': ' + minor + ' minor/nit finding(s) recorded, not fixed')
        return parallel(serious.map((f, i) => async () => {
          const fx = `Finding (${f.severity}, lens ${L.id}) on anchor unit ${u.id}: ${f.title}\nEvidence: ${f.evidence}\nWhere: ${f.where}`
          const rp = await agent(P(`REPRODUCE this review finding from the actual files (read only; throwaway runs in a mktemp -d directory; write nothing in the repo). ${diffHow(u.id)}\n${fx}\nreproduced = true only if you observed the defect yourself (the line, the measured key or the run); false if you could not. Return {reproduced, how}.`),
            {label: 'reproduce ' + u.id + ' ' + L.id + ' #' + (i + 1) + ' c' + c, phase: 'Review', schema: REPRO, model: 'sonnet', effort: 'medium'})
          if (rp && rp.reproduced === false) return {survives: false, why: 'not reproduced: ' + rp.how}
          const rf = await agent(P(`Try to REFUTE this review finding by checking the actual files (read only; write nothing). ${diffHow(u.id)}\n${fx}${rp ? '\nReproduction: ' + rp.how : ''}\nrefuted = true only with concrete evidence that it is wrong, not caused by this unit's diff, or below major severity; when uncertain, refuted = false. Return {refuted, reason}.`),
            {label: 'refute ' + u.id + ' ' + L.id + ' #' + (i + 1) + ' c' + c, phase: 'Review', schema: REFUTE, model: 'sonnet', effort: 'medium'})
          return {survives: !(rf && rf.refuted === true)}
        })).then(vs => ({lens: L.id, survivors: serious.filter((f, i) => !vs[i] || vs[i].survives !== false).map(f => ({...f, lens: L.id}))}))
      })
    const died = per.filter(x => !x || x.died)
    if (died.length) return {ok: false, failing: [F('review.died', 'every lens reports', died.length + ' lens(es) died')]}
    const surv = per.flatMap(x => x.survivors)
    if (!surv.length) return {ok: true, cycles: c}
    log(u.id + ' review c' + c + ': ' + surv.length + ' blocker/major survived reproduction and refutation')
    const failing = surv.map(f => F('review.' + f.lens + '.' + f.severity, 'no surviving blocker or major', f.title + ' :: ' + f.evidence))
    if (c === CYCLES) return {ok: false, failing}
    const fx = await fixer(u, WRITABLE[u.id], 'review findings', surv, c + 1)
    noteOf(u, fx)
    if (!fx) return {ok: false, failing: [F('review.fix.died', 'a fix', 'died')]}
    ATT[u.id] = (ATT[u.id] || 0) + 1
    const g = await gateAndMeasure(u, 1, 'review-fix c' + (c + 1))
    if (!g.ok) return g
  }
  return {ok: false, failing: [F('review.cycles', 'clean within ' + CYCLES + ' cycles', 'not clean')]}
}
async function restore(u, snap) {   // puts back the unit files, the guarded files but owner-answers.json, and every tree path that moved; verified in code against the snapshot
  const reverted = new Set()
  for (let k = 0; k < 2; k++) {
    const r = await drift('restore ' + u.id + (k ? ' (again)' : ''), 'Restore', `${DRIFT} restore ${u.id} --meta-sha ${snap.meta_sha256} --snap ${SNAP}`, true)
    for (const p of (r && r.reverted) || []) reverted.add(p)
    const own = r && r.ok === true && isObj(r.owner_changed) ? r.owner_changed : null
    const ownWhy = own ? 'owner-answers.json changed during the unit (snapshot ' + String(own.snapshot_sha ?? 'absent').slice(0, 8) + ', now ' + String(own.now_sha ?? 'absent').slice(0, 8) + '); restore left it untouched: the central session confirms it is a recorded owner answer, or puts back ' + SNAPDIR(u.id) + '/guard/' + OWNER_FILE : ''
    const bad = !r || r.ok !== true ? ['restore died or refused' + (r && r.error ? ': ' + r.error : '')] : [
      same(r.files, snap.manifest.files) ? '' : 'unit files ' + diffKeys(snap.manifest.files, r.files).slice(0, 5).join(', '),
      same(r.dirs, snap.manifest.dirs) ? '' : 'unit dirs ' + JSON.stringify(r.dirs ?? null).slice(0, 200),
      ...GUARDS(u).filter(([x]) => x !== 'owner_sha').map(([x]) => (r[x] ?? null) === (snap[x] ?? null) ? '' : 'guard ' + x),   // R2: restore never writes owner-answers.json; owner_changed reports it
      r.tree_base_sha256 === snap.tree_sha256 ? '' : 'the snapshot tree manifest itself moved',
      r.meta_base_sha256 === snap.meta_sha256 ? '' : 'the snapshot metadata moved (' + r.meta_base_sha256 + ')',
      (r.tree_changed || []).length ? 'tree paths still differ: ' + r.tree_changed.slice(0, 8).join(', ') : ''].filter(Boolean)
    const blocked = r && r.ok === true && Array.isArray(r.blocked) ? r.blocked : []   // README §7 Restore: left alone by the tool, reported here as unrestorable
    if (!bad.length) return own ? {ok: false, owner: true, reverted: [...reverted].sort(), blocked, why: ownWhy} : {ok: true, reverted: [...reverted].sort(), blocked}
    log(u.id + ': restore did not reproduce the snapshot (' + bad.join('; ') + ')')
    const untrusted = bad.some(b => /snapshot tree manifest itself moved|snapshot metadata moved|snapshot copy corrupt/.test(b))   // tree.json and the metadata bind every copy: a moved one leaves nothing in the snapshot to trust
    if (k || untrusted) return {ok: false, untrusted, reverted: [...reverted].sort(), blocked, why: [...bad, ownWhy].filter(Boolean).join('; ')}
  }
}

for (const u of UNITS) {
  const d = dec(u)
  if (d.action === 'done') { log(u.id + ': done (' + d.why + ')'); results.push({id: u.id, status: 'passed', why: d.why, attempts: 0, failing: []}); live[u.id] = 'passed'; continue }
  if (d.action === 'refused') return finish('refused', {stopped_at: u.id, why: u.id + ': ' + d.why})
  phase('Hold')
  const h = await drift('hold ' + u.id, 'Hold', holdCmd())
  if (!h || h.ok !== true) return finish('stopped', {stopped_at: u.id, why: 'hold read failed: ' + ((h && h.error) || 'died or not relayed intact twice')})
  if (h.held) return finish('held', {stopped_at: u.id, why: (h.why || []).join('; '), held_why: h.why})
  phase('Accept')
  const ur = await unitRead(u, 'Accept')
  const aw = acceptWhy(u, ur)
  UR[u.id] = ur
  if (aw.length) return finish('refused', {stopped_at: u.id, why: u.id + ': ' + aw.join('; '), refused_why: aw})
  let writable = u.files.slice()
  if (IT.kind === 'data' && (pre.tools['tools/anchor-rings.js'] || BASE !== 'Anchor 3')) {   // F15: the unit files plus the tool's alias resolution, refused outside the data paths
    const g = ringsOf(u)
    const pl = await hrun('alias resolution ' + u.id, 'Snapshot', [`node tools/anchor-rings.js --plan${g ? ' --include ' + g : ''} > T/plan.json 2> T/plan.err; echo $? > T/plan.code (read-only; write nothing else)`], T => `runs ${T} ${u.id}`)
    if (!pl || pl.ok !== true || pl.plan.code !== 0) return finish('refused', {stopped_at: u.id, why: u.id + ': node tools/anchor-rings.js --plan' + (g ? ' --include ' + g : '') + ' did not run (' + (!pl ? 'died' : pl.ok !== true ? (pl.error || 'relay failed') : 'exit ' + pl.plan.code + ' ' + String(pl.plan.err).slice(-200)) + ')'})
    const extra = pl.plan.files.filter(f => !holdsPath(writable, f))
    const out = extra.filter(f => !(f.startsWith('maps-site/data/') || f === 'maps-site/index.html' || f.startsWith('docs/anchor/data/')) || !FILE_OK(f))
    if (out.length) return finish('refused', {stopped_at: u.id, why: u.id + ': the alias resolution reaches outside maps-site/data/, maps-site/index.html and docs/anchor/data/: ' + out.join(', ')})
    writable = [...writable, ...extra]
  }
  const hit = writable.filter(f => OTHER.some(o => f === o || (f.endsWith('/') && o.startsWith(f))))
  if (hit.length) return finish('refused', {stopped_at: u.id, why: u.id + ': its files include or contain a DELIVERED-listed file of another track: ' + hit.join(', ')})
  WRITABLE[u.id] = writable
  phase('Snapshot')
  const prune = Object.entries({...(pre.state.status || {}), ...live}).filter(([id, s]) => s === 'passed' && id !== u.id && ID_OK.test(id)).map(([id]) => id)
  const snap = await drift('snapshot ' + u.id, 'Snapshot', `${DRIFT} snapshot ${u.id} --snap ${SNAP} --files '${JSON.stringify(writable)}'${prune.length ? ' --prune ' + prune.join(',') : ''}`)
  if (!snap || snap.ok !== true || !isObj(snap.manifest) || snap.accept_sha !== ur.accept.sha256 || snap.red_sha !== ur.red.sha256 || !hex(snap.tree_sha256) || !hex(snap.meta_sha256) || !(snap.tree_n >= APP.length) ||
    (servesFiles(u) && snap.mobile_accept_sha !== ur.mobile.sha256) || (u.creates_tool === true && snap.expected_sha !== ur.expected.sha256))
    return finish('stopped', {stopped_at: u.id, why: 'snapshot failed or the accept files moved after the accept read: ' + ((snap && snap.error) || (snap ? 'mismatch' : 'died'))})
  SNAPS[u.id] = snap; ATT[u.id] = 0
  STATIC0[u.id] = await staticRead('static read ' + u.id + ' (snapshot)', 'Snapshot')
  if (!STATIC0[u.id]) return finish('stopped', {stopped_at: u.id, why: 'the static read after the snapshot died twice'})
  phase('Before')
  const wantA = !A1A && pre.tools['tools/anchor-measure.js'], wantM = servesFiles(u)
  let bcap = {}
  if (wantA || wantM) {   // T4: every identity check scores against these, never an older file
    const steps = []
    if (wantA) steps.push(`${CDN_STEP} ${MEASURE} --capture ${capRel(u, '-before.anchor')} --shots-dir docs/anchor/shots/${u.id}-before.anchor --only plan-shas,footprint-shots${JOBS > 1 ? ' --jobs ' + JOBS : ''} --cdn-dir ${CDN} > T/ab.out 2> T/ab.err; echo $? > T/ab.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/ab.code')})`,
      `${MEASURE} --capture T/before2.anchor.json --shots-dir docs/anchor/shots/${u.id}-before2.anchor --only plan-shas,footprint-shots${JOBS > 1 ? ' --jobs ' + JOBS : ''} --cdn-dir ${CDN} > T/ab2.out 2> T/ab2.err; echo $? > T/ab2.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/ab2.code')})`,
      `only if T/ab.code and T/ab2.code both hold 0: ${MEASURE} --compare ${capRel(u, '-before.anchor')} T/before2.anchor.json > T/bc.json 2> T/bc.err; echo $? > T/bc.code`)   // plan §2.2 step 3: two runs equal on deterministic keys
    if (wantM) steps.push(`${wantA ? '' : CDN_STEP + ' '}${CAPTURE} --atlas --unit ${u.id}-before --shots-dir docs/anchor/shots/${u.id}-before --out ${capRel(u, '-before')} --jobs ${JOBS}${srvFlag(u)} --cdn-dir ${CDN} > T/mb.out 2> T/mb.err; echo $? > T/mb.code (${LONG_RUN.replace(/T\/ac\.code/g, 'T/mb.code')})`)
    let b = null
    for (let k = 0; k < 2; k++) {
      b = await hrun('before-capture ' + u.id + (k ? ' (retry)' : ''), 'Before', steps.map(s => s + ' Write nothing else.'), T => `runs ${T} ${u.id}`)
      const bw = !b || b.ok !== true ? ['relay ' + ((b && b.error) || 'died')] : [
        !wantA || (b.ab.code === 0 && b.captures.before_anchor && b.captures.before_anchor.index_sha === snap.app_sha['index.html'] && b.captures.before_anchor.atlas_sha === snap.app_sha['maps-site/index.html']) ? '' :
          'anchor-measure before-capture exit ' + b.ab.code + ' ' + JSON.stringify(b.captures.before_anchor).slice(0, 200) + ' ' + String(b.ab.err).slice(-160),
        !wantA || (b.ab2 && b.ab2.code === 0 && b.bc && b.bc.n === 0) ? '' :   // the A1a-U1 --compare contract fixes n, not an exit code
          'anchor-measure before-capture not deterministic: second run exit ' + (b.ab2 && b.ab2.code) + ', --compare n ' + (b.bc && b.bc.n) + ' (exit ' + (b.bc && b.bc.code) + ') keys ' + JSON.stringify((b.bc && b.bc.keys) ?? null).slice(0, 200) + ' ' + String((b.ab2 && b.ab2.err) || (b.bc && b.bc.err) || '').slice(-160),
        !wantM || (b.mb.code === 0 && b.captures.before_mobile && b.captures.before_mobile.atlas_sha === snap.app_sha['maps-site/index.html'] && b.captures.before_mobile.index_sha === snap.app_sha['index.html'] && !b.captures.before_mobile.profile_errors.length && b.shots.before > 0) ? '' :
          'mobile before-capture exit ' + b.mb.code + ' ' + JSON.stringify(b.captures.before_mobile).slice(0, 200) + ' ' + String(b.mb.err).slice(-160)].filter(Boolean)
      if (!bw.length) { bcap = b.captures; break }
      log(u.id + ': before-capture failed (' + bw.join('; ') + ')')
      if (k) { setUnit(u, 'failed', {why: 'before-capture failed: ' + bw.join('; '), failing: bw.map(x => F('before', 'a before-capture of the snapshot tree', x))}); await recordState('record ' + u.id + ' failed'); return finish('stopped', {stopped_at: u.id, why: 'before-capture failed: ' + bw.join('; ')}) }
    }
  }
  BEFORE[u.id] = {anchor: !!wantA, mobile: wantM, sha: {anchor: wantA ? bcap.before_anchor.sha256 : null, mobile: wantM ? bcap.before_mobile.sha256 : null}}
  phase('Implement')
  const im = await implement(u, writable)
  noteOf(u, im)
  ATT[u.id]++
  let outcome = im ? await gateAndMeasure(u, MAXFIX, 'implement') : {ok: false, failing: [F('implement.died', 'an implementation', 'died')]}
  if (outcome.ok) {
    phase('Review')
    const rv = await review(u)
    if (!rv.ok) outcome = rv
  }
  if (outcome.ok) {
    const fin = await drift('final check ' + u.id, 'Record', checkCmd(u))
    const br = await hrun('capture read ' + u.id + ' (final)', 'Record', [], T => `runs ${T} ${u.id}`)   // covers writes by the read-only review lenses after the last measure
    const fw = [...checkWhy(u, snap, fin), ...staticWhy(STATIC0[u.id], await staticRead('static read ' + u.id + ' (final)', 'Record')),
      ...(br && br.ok === true ? [...beforeWhy(u, br), ...capturedWhy(u, br)] : [F('capture.read', 'the capture read relayed intact', (br && br.error) || 'died')]),
      ...(fin && fin.ok === true && !(LAST[u.id] && same(fin.files_sha, LAST[u.id].files_sha) && same(fin.app_sha, LAST[u.id].app_sha)) ?   // writes after the last passing measurement (review lenses, reproduce, refute)
        [F('scope.unmeasured', 'the bytes the last passing measurement scored', LAST[u.id] ? diffKeys(LAST[u.id].files_sha, fin.files_sha).concat(same(fin.app_sha, LAST[u.id].app_sha) ? [] : ['app_sha']).join(', ') : 'no passing measurement recorded')] : [])]
    if (fw.length) outcome = {ok: false, failing: fw, hard: fw.some(f => HARD_RE.test(f.key))}
    else {
      phase('Record')
      setUnit(u, 'passed', {captures: LAST[u.id].captures, files_sha: fin.files_sha, failing: []})
      if (BASE === 'Anchor 6' && !PATCH.set.pre_anchor6) PATCH.set.pre_anchor6 = {g0_3_sha: 'disk', plan_shas_sha: 'disk'}   // the state helper reads both shas from docs/anchor/measure/pre-anchor6/
      await recordState('record ' + u.id + ' passed')
      log(u.id + ': passed (' + ATT[u.id] + ' attempt(s))')
      continue
    }
  }
  phase('Restore')
  const dmg = await drift('pre-restore check ' + u.id, 'Restore', checkCmd(u))   // what the unit, its fixers and reviewers left behind, read before anything is put back
  const dw = dmg && dmg.ok === true ? checkWhy(u, snap, dmg) : []
  const back = await restore(u, snap)
  const breaches = [...new Set([...(outcome.failing || []), ...dw].filter(f => HARD_RE.test(f.key)).map(f => f.key))]
  const pipeHit = [...new Set([...breaches.filter(k => /^UG11\./.test(k)).map(k => k === 'UG11.pipeline_sha' ? 'the pipeline scripts (.claude/workflows/*.js or tools/street-drift.js)' : k.slice(5)), ...back.reverted.filter(isPipe)])]
  const GUARD = GUARDS(u).map(g => g[1])
  const lost = [...new Set([...(dmg && dmg.ok === true ? (dmg.changed || []).filter(p => !holdsPath(writable, p) && !GUARD.includes(p) && !holdsPath(TREE, p) && !LOOP_OUT(u)(p)) : ['(the pre-restore read died: writes outside the snapshotted paths are unknown)']), ...(back.blocked || [])])]   // no snapshot copy exists for these
  setUnit(u, 'failed', {captures: LAST[u.id] ? LAST[u.id].captures : null, files_sha: back.ok || back.owner ? snap.manifest.files : {}, failing: outcome.failing || [], why: back.ok ? 'restored from the snapshot' + (back.reverted.length ? ' (' + back.reverted.length + ' path(s) put back)' : '') : 'RESTORE FAILED: ' + back.why})
  await recordState('record ' + u.id + ' failed')
  const why = [back.owner ? back.why : back.untrusted ? 'restore refused or failed because the snapshot itself moved (' + back.why + '): the snapshot under ' + SNAPDIR(u.id) + ' is untrusted, so the central session restores ' + JSON.stringify(writable) + ', ' + JSON.stringify(GUARD.filter(g => g !== OWNER_FILE)) + ' and the tree (' + TREE.join(', ') + ') from git, never from the snapshot' : !back.ok ? 'restore did not reproduce the snapshot (' + back.why + '); the central session must restore ' + JSON.stringify(writable) + ', ' + JSON.stringify(GUARD.filter(g => g !== OWNER_FILE)) + ' and the tree from ' + SNAPDIR(u.id) + ' (files/, guard/, tree/ with tree.json)' : '',
    pipeHit.length ? 'UG11: the unit run changed ' + pipeHit.join(', ') + (back.ok ? ' (put back from the snapshot)' : '') + '; the item halts until the central session has checked the pipeline and the loop tools (tools/anchor-drift.js, tools/mobile-capture.js)' : '',
    lost.length ? 'the unit wrote outside every snapshotted path, so nothing could put these back: ' + lost.slice(0, 20).join(', ') : '',
    breaches.length ? 'breaches: ' + breaches.slice(0, 20).join(', ') : '',
    back.ok && !pipeHit.length && !lost.length ? u.id + ' failed and was restored; the later units of the item wait' : ''].filter(Boolean).join('; ')
  return finish(pipeHit.length ? 'halted-ug11' : !back.ok || lost.length ? 'restore-failed' : 'failed', {stopped_at: u.id, why, reverted: back.reverted, unrestorable: lost})
}

// ---- 3. item record and the conditional lines it raises ----
const arr = v => Array.isArray(v) ? v : []
const rerunTitle = (x, title) => `${x} re-run · after ${title}`   // as anchor-review raises them: the same titles and text
const rerunEntry = (x, title, ids) => `- [ ] **${rerunTitle(x, title)}** — ${x} already ran on the tree before "${title}" changed it, so its recorded outputs are stale; it runs again on the changed tree (plan.md 2.6). Before it runs, the central session re-authors on the changed tree each served unit's before-capture, mobile accept and red record (README §7 "Byte leaves"; the build refuses byte bounds cut from another tree).\n  - Done when: every unit of ${x} (${ids.join(', ') || 'from docs/anchor/units.json'}) records status "passed" again in docs/anchor/state.json after "${title}".\n  - Prerequisites: "${title}" and every re-run entry above this one checked. Goes directly below the previous entry; runner anchor-build item "${x}" with args.rerun ${JSON.stringify(ids)}.`
phase('Record')
if (results.length && results.every(r => r.status === 'passed')) {
  PATCH.items[ITEM] = {status: 'passed', date: DATE, units: results.map(r => r.id), rulings_overrides: OVR, seq: 'next', ...(WINDOW && OI ? {anchor4_window: WINDOW} : {})}   // the helper resolves seq from state.json (README "state.json"); an args.rerun run overwrites it
  const cond = id => (pre.conditional || []).find(x => x.item === id || String(x.polish_title).startsWith(id + ' ·'))
  const dq = await hrun('deferred read', 'Record', [], () => 'deferred')   // plan §2.6: rows this item tripped are raised now, before the entries they sit above run
  if (OI && (WINDOW === 'B' || WINDOW === 'C')) {   // plan §3 Anchor 4: Window B or C supersedes slice C's Epēshu gate views and raises Anchor 4f
    PATCH.set.filigree_slice_c_epeshu_views_superseded = {by: 'Anchor 4', reg_sha: 'disk'}   // the state helper puts the sha of maps-site/data/city-registration.json in from disk
    const f4 = cond('Anchor 4f'), lr = cond('Living re-freeze'), rz = isObj(pre.raised) ? pre.raised : {}, has = n => !!(rz[n] && rz[n].present)   // a re-run never raises a title POLISH already holds (anchor-drift entryOf reads the first match)
    const moved = dq && dq.ok === true ? dq.reg_sha !== pre.superseded_reg_sha : true   // an unread record counts as moved: the note asks for a hand check
    if (!has('Anchor 4f')) polishInserts.push({where: 'directly below the "' + TITLE + '" entry in POLISH.md', text: '- [ ] **' + (f4 ? f4.polish_title : 'Anchor 4f') + '** — raised by anchor-build ' + DATE + ': Anchor 4 landed in Window ' + WINDOW + '; re-shoot Filigree slice C\'s Epēshu gate pictures against the registered record (central, filigree tools).'})
    else if (rz['Anchor 4f'].checked && moved) notes.push('maps-site/data/city-registration.json ' + (dq && dq.ok === true ? 'changed' : 'could not be compared') + ' since Anchor 4f was checked (state reg_sha ' + pre.superseded_reg_sha + '): the central session re-shoots Filigree slice C\'s Epēshu gate pictures by hand under the existing Anchor 4f entry (no second entry raised)')
    if (REFREEZE_OWED) {
      if (!has('Living re-freeze')) polishInserts.push({where: 'directly below the Anchor 4f entry in POLISH.md', text: '- [ ] **' + (lr ? lr.polish_title : 'Living re-freeze · LV5/LV6 after Anchor 4') + '** — raised by anchor-build ' + DATE + ': Living 1 froze LV1-LV9 before Anchor 4 landed; re-freeze the views docs/anchor/handoff/living-refreeze.json names by the rule docs/living/README.md gives (central, living-owned).'})
      else if (rz['Living re-freeze'].checked && moved) notes.push('the registered record changed after the Living re-freeze was checked: the central session re-checks the views docs/anchor/handoff/living-refreeze.json names by hand (no second entry raised)')
    }
  }
  const d0 = pre.deferred || {}, d1 = dq && dq.ok === true ? dq.deferred : null
  if (!d1) notes.push('deferred.json read failed (' + ((dq && dq.error) || 'died or not relayed intact twice') + '): rows this item tripped are not raised; anchor-review stays the backstop')
  else if (!d1.rows_ok) notes.push('docs/anchor/measure/deferred.json has no rows array (' + (d1.error || 'schema') + '): nothing raised')
  else if (d1.sha256 !== d0.sha256) {
    const name = v => typeof v === 'string' && v !== '' && v === v.trim() && v.length <= 160 && !/[\n*]/.test(v) ? v : null, str = (v, n) => typeof v === 'string' && v.trim() && !/\n/.test(v) ? v.trim().slice(0, n) : null
    const ord = Array.isArray(dq.order) ? dq.order.filter(e => isObj(e) && typeof e.title === 'string') : [], idx = n => ord.findIndex(e => e.title === n || e.title.startsWith(n + ' ·')), uid = isObj(dq.unit_ids) ? dq.unit_ids : {}
    const CHAIN = {registration: WINDOW === 'A' ? ['Anchor 4'] : [], drawn: ['Anchor 7a', 'Anchor 7', 'Anchor 8', ...(WINDOW === 'B' || WINDOW === 'C' ? ['Anchor 4'] : [])]}   // anchor-review's CHAIN: the lane's later_above less the review, plus Anchor 4 by the window
    const SPAN = {registration: [null, 'Anchor 5'], drawn: ['Anchor 5', 'Anchor 9']}
    for (const row of d1.tripped || []) {
      const pr = String(row.probe), sig = (d1.sig || {})[pr]
      if (sig !== undefined && (d0.sig || {})[pr] === sig) continue   // tripped before this item: not this item's to raise
      const t = name(row.title), ab = name(row.above)
      if (!t || !/^Anchor later · /.test(t) || !ab || !['registration', 'drawn'].includes(row.class)) { notes.push('gap: deferred.json row ' + pr + ' tripped without a valid title, above or class (§9 schema); raise it by hand'); continue }
      const pt = (dq.polish || {})[t], pa = (dq.polish || {})[ab] || {}
      if (pt && pt.present) continue
      const where = pa.present && !pa.checked ? 'directly above the "' + ab + '" entry in POLISH.md' : 'directly below the "' + TITLE + '" entry in POLISH.md'
      polishInserts.push({where, text: '- [ ] **' + t + '** — raised by anchor-build ' + DATE + ': deferred.json probe ' + pr + ' tripped (' + (str(row.trips_when, 300) || 'trips_when not given') + '); ' + (str(row.action, 400) || 'action not given') + '.'})
      notes.push('deferred.json probe ' + pr + ' tripped: "' + t + '" raised ' + where + (pa.present && !pa.checked ? '' : ' (' + ab + (pa.present ? ' has already run' : ' is not in POLISH') + ')'))
      if (pa.present && pa.checked) {   // its target ran before the change: it and every later lane member already checked run again (anchor-review adds any missing)
        const ch = CHAIN[row.class].filter(x => idx(x) >= 0).sort((a, b) => idx(a) - idx(b)), lo = SPAN[row.class][0] ? idx(SPAN[row.class][0]) : -1, hi = idx(SPAN[row.class][1]) < 0 ? Infinity : idx(SPAN[row.class][1]), x0 = ch.find(x => ab === x || ab.startsWith(x + ' ·'))
        let prev = t
        for (const x of x0 ? ch.slice(ch.indexOf(x0)) : []) {
          const i = idx(x), rt = rerunTitle(x, t)
          if (i <= lo || i >= hi || !ord[i].checked) continue
          if (idx(rt) < 0) { polishInserts.push({where: 'directly below the "' + prev + '" entry in POLISH.md', text: rerunEntry(x, t, arr(uid[x]))}); notes.push('"' + rt + '" raised directly below "' + prev + '"') }
          prev = rt
        }
      }
    }
  }
  await recordState('record ' + ITEM)
}
return finish('done')
