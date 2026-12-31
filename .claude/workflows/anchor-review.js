export const meta = {
  name: 'anchor-review',
  description: 'Anchor track lane review (docs/anchor/plan/plan.md 2.3): lane registration = Anchor 5 over Anchors 2, 3, 3c (plus Anchor 4 in Window A), lane drawn = Anchor 9 over Anchors 6, 7t, 7a, 7, 8 (plus Anchor 4 in Window B or C, or in Window A when the registration review record does not list it), member units read from docs/anchor/units.json; tripped deferred.json rows come back as "Anchor later" inserts above the review before it runs; one fresh anchor-measure capture and one five-profile atlas capture; the mechanical gates (every lane accept file re-scored green, 0 compare drift on deterministic keys, pins, zero page errors, every data tool --check) fail it in code whatever the votes; five blind single-lens finders; each finding reproduced (sonnet/medium), refuted (opus/high) and rated (sonnet/low), surviving on 2 of 3 votes; an opus/high judge; surviving blockers and majors come back as "Anchor N (fix K)" items for directly above the review',
  whenToUse: 'As the POLISH item "Anchor 5 · Registration review" or "Anchor 9 · Drawn-city review" once every member unit has status passed in docs/anchor/state.json: Workflow({name:"anchor-review", args:{lane:"registration", date:"YYYY-MM-DD"}}) or lane "drawn". Optional: diff (the member units\' WIP commits only, one git diff per commit concatenated, made by the central session; never a central, owner or other-track commit; agents never run git), cdnDir, maxRounds, repo. mode:"plan" returns the schedule and the tools/anchor-drift.js --plan-preview verdict for placements A, B and C (placement narrows it to one). Read-only on the tree: it writes docs/anchor/review/<lane>.json and <lane>.evidence.json, its two captures under docs/anchor/captures/, shots under docs/anchor/shots/review-<lane>/ (atlas) and docs/anchor/shots/review-<lane>.anchor/ (anchor-measure; finder and verifier probes under docs/anchor/shots/review-<lane>-<label>/), and on a pass docs/anchor/measure/final-registration.json (registration) or docs/anchor/final.json plus the bands.json freeze (drawn).',
  phases: [
    {title: 'Preflight', detail: 'the hold (tools/anchor-drift.js --hold, relayed and len/sum-checked in code), units.json members, anchor4_window, unit statuses, POLISH entries, deferred.json rows (tripped and absent rows return as inserts and stop the run), accept files, captures (each unit\'s <unit>.anchor.json, <unit>.json and <unit>.tools.json with its sha256, equal to the shas state.json units.<id>.captures records as scored), tools'},
    {title: 'Capture', detail: 'one fresh anchor-measure capture (M1 or M2) and one five-profile atlas capture; then every lane accept file scored twice (on its own unit capture plus its <unit>.tools.json, and on the fresh capture with its identity reference rebound to the capture of the member item with the highest state.json items.<item>.seq, less its AN32 byte bounds, write-vs-expected checks and every key its <unit>.tools.json holds, sha-checked) and the static checks (the lane byte gate, compare drift, pins, other tracks\' anchors, data tool --check and the --self-test of every tool a lane unit creates, which re-prove the dropped tool keys live, street-drift, drawn: geom-live and bands.json at the pick for both DM cities)'},
    {title: 'Find', detail: 'five blind single-lens finders per lane (<=3 findings each in round 0, <=1 in extra rounds); code-sourced findings survive without a vote'},
    {title: 'Verify', detail: 'dedup, then reproduce (sonnet/medium), refute (opus/high) and severity (sonnet/low) in parallel per finder finding; survive on >=2 of 3 votes'},
    {title: 'Judge', detail: 'opus/high rules final severity and merges duplicates among survivors (never more than one step lighter than the severity vote, never lighter for a code finding)'},
    {title: 'Record', detail: 'on a pass the lane output (final-registration.json, or final.json and the bands.json freeze); docs/anchor/review/<lane>.json, read back and length-checked; fix-item POLISH text and fix-unit stubs returned for the central session'}
  ]
}
const JOB = 'anchor-review'
const A = (args && typeof args === 'object' && !Array.isArray(args)) ? args : {}
const die = m => { throw new Error(JOB + ': ' + m) }
const ARG_KEYS = ['lane', 'date', 'mode', 'repo', 'diff', 'cdnDir', 'maxRounds', 'placement']
for (const k of Object.keys(A)) if (!ARG_KEYS.includes(k)) die('unknown arg ' + k + ' (accepted: ' + ARG_KEYS.join(', ') + ')')
const DATE = A.date
const dayOk = d => { if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const [y, m, n] = d.split('-').map(Number); return m >= 1 && m <= 12 && n >= 1 && n <= [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] }
if (!dayOk(DATE)) die('args.date must be a "YYYY-MM-DD" string naming a real calendar day (scripts cannot read the clock)')
const MODE = A.mode || 'full'
if (!['full', 'plan'].includes(MODE)) die('args.mode must be full|plan')
const PATH_OK = /^[A-Za-z0-9_\/.+-]+$/   // paths reach unquoted shell lines in prompts; this charset needs no quoting
for (const k of ['repo', 'diff', 'cdnDir']) if (A[k] != null && (typeof A[k] !== 'string' || !PATH_OK.test(A[k]) || A[k].split('/').includes('..'))) die('args.' + k + ' must be a path of letters, digits and _ / . + - only, with no .. segment')
const REPO = String(A.repo || '/home/user/annals-kingdom').replace(/\/+$/, '')
if (!REPO.startsWith('/') || REPO.includes('//')) die('args.repo must be a normalized absolute path')
const ROUNDS = A.maxRounds ?? 1
if (!Number.isInteger(ROUNDS) || ROUNDS < 0 || ROUNDS > 2) die('args.maxRounds must be an integer 0..2 (extra find rounds for lenses that produced survivors)')
if (A.cdnDir != null && !A.cdnDir.startsWith('/')) die('args.cdnDir must be absolute')
if (A.placement != null && (MODE !== 'plan' || !['A', 'B', 'C'].includes(A.placement))) die('args.placement is A|B|C and only with mode:"plan"')

// ---- the two lanes (plan.md 2.3, the Anchor 5 and Anchor 9 sections; AN31 places Anchor 4) ----
const LANES = {
  registration: {item: 'Anchor 5', title: 'Anchor 5 · Registration review', prefix: 'A5', members: ['Anchor 2', 'Anchor 3', 'Anchor 3c'], a4: ['A'], start: null, M: 'M1',
    tools: ['anchor-rings'], toolsA4: ['anchor-register'], rings_include: ['census'], later_above: ['Anchor 5'], output: 'docs/anchor/measure/final-registration.json'},
  drawn: {item: 'Anchor 9', title: 'Anchor 9 · Drawn-city review', prefix: 'A9', members: ['Anchor 6', 'Anchor 7t', 'Anchor 7a', 'Anchor 7', 'Anchor 8'], a4: ['B', 'C'], start: 'Anchor 5', M: 'M2',
    tools: ['anchor-rings', 'anchor-register', 'anchor-trace'], toolsA4: [], rings_include: ['census', 'trio'], later_above: ['Anchor 7a', 'Anchor 7', 'Anchor 8', 'Anchor 9'], output: 'docs/anchor/final.json'}
}
const LANE = A.lane
if (!Object.prototype.hasOwnProperty.call(LANES, LANE)) die('args.lane must be registration (Anchor 5) or drawn (Anchor 9)')
const L = LANES[LANE]
const DIFF = A.diff == null ? null : (A.diff.startsWith('/') ? A.diff : REPO + '/' + A.diff.replace(/^(\.\/)+/, ''))
const CDN = A.cdnDir || null

// ---- paths ----
const REV_REL = 'docs/anchor/review/' + LANE + '.json'
const EVID_REL = 'docs/anchor/review/' + LANE + '.evidence.json'
const CAPA_REL = 'docs/anchor/captures/review-' + LANE + '.anchor.json'
const CAPM_REL = 'docs/anchor/captures/review-' + LANE + '.json'
const SHOTS_REL = 'docs/anchor/shots/review-' + LANE
const SHOTS_A_REL = SHOTS_REL + '.anchor'   // anchor-measure's own dir, as the build's <unit>.anchor: its default (the capture basename) is SHOTS_REL
const probeShots = label => SHOTS_REL + '-' + label   // anchor-measure exits 2 on a --shots-dir outside docs/anchor/shots/ (A1a-U1 contract)
const toolsRel = id => 'docs/anchor/captures/' + id + '.tools.json'
const BANDS_REL = 'docs/anchor/measure/bands.json'
const PROFILES = ['iphone13', 'pixel7', 'landscape', 'desktop', 'desktop2x']   // Object.keys(PROFILES) of tools/mobile-capture.js (plan.md 2.4)
const PINNED = ['xmur3', 'mulberry32', 'genCityCanvas', 'washMake', 'sampleCityMask']
const TOOLS = ['anchor-drift', 'anchor-measure', 'anchor-rings', 'anchor-register', 'anchor-trace', 'mobile-capture', 'street-drift', 'living-drift', 'build-offline-manifest', 'build-gazetteer']
const FORBIDDEN = ['.claude/', 'docs/mobile/', 'docs/filigree/', 'docs/street/', 'docs/living/', 'index.html', 'sw.js', 'sw-kill.js', 'offline-manifest.json', 'vendor/', '.gitignore', 'tools/street-drift.js', 'tools/living-drift.js', 'tools/mobile-capture.js', 'tools/mobile-tree.js', 'docs/anchor/design/']   // never in an anchor lane diff (plan.md 2.2 step 4, AN14, AN22)
const offLane = p => FORBIDDEN.some(x => x.endsWith('/') ? p.startsWith(x) : p === x)
const FIX_RE = /^Anchor (\d{1,2}[a-z]?) \(fix (\d)\)$/   // anchor-build's item regex, plan.md 2.2
const H2Z_MIN = 11.25   // Z_STREET 11.5 - 0.25 (AN26)
const DM_CITIES = ['Epēshu', 'Summarch']   // sorted, NFC as units.json spells them: the top-level bands.json "dm" covers both at the pick (A7a-U2, A8-U1 contracts)

// ---- models (finders follow the plan's rule: opus/high when the lane holds an opus unit, and both lanes do) ----
const PAIR = {mech: ['sonnet', 'low'], triage: ['sonnet', 'low'], audit: ['sonnet', 'medium'], deep: ['sonnet', 'high'], judge: ['opus', 'high']}   // mech is sonnet: relays of 64-hex shas (haiku altered single digits, 2026-10-05)
const M = role => ({model: PAIR[role][0], effort: PAIR[role][1]})
const FINDER_ROLE = 'judge'
const FIND_CAP0 = 3, FIND_CAP = 1, CODE_CAP = 8, VERIFY_CONC = 6, VERIFY_BOUND = 150, ROUND_TOKENS = 1200000, FIX_MAX = 9
const SEV = ['blocker', 'major', 'minor', 'nit']
const SEV_RUBRIC = 'blocker = breaks determinism or a pin (atlas_fn_sha of the five pinned functions, plan-shas or cityCanvasSha outside the declared moves, a geom sha that does not reproduce, a new clock or random source, compare drift on deterministic keys), breaks coexistence (another track\'s flag-1 literal stops resolving, tools/street-drift.js fails, a write under .claude/ or docs/{mobile,filigree,street,living}/, an index.html edit), lowers the zoom cap below the reader\'s zoom or zooms the camera out unasked (owner answer 3), moves Epēshu\'s anchor, or DROPS a name, a card or a control on a desktop or a phone; major = fails a lane accept target or a mechanical gate (page errors, a data tool --check, an undeclared or out-of-bound byte or request leaf, a mobile identity key), a placement off its measured target, a wrong card on a tap, a band, cap or landing off its ruling, a player-visible string outside the chronicle voice; minor = a visible defect inside the rules; nit = taste.'

// ---- prompt rules (the build loop\'s agent rules) ----
const J = v => JSON.stringify(v)
const RULE = `Repo root: ${REPO} (cd there first; use absolute paths). Never run git, not even a read-only git command. Never schedule reminders, triggers or wake-ups. This review is read-only on the tree: never edit index.html, maps-site/**, server.js, sw.js, vendor/**, tools/**, .claude/**, POLISH.md, CHANGELOG.md, VERSION, docs/mobile/**, docs/filigree/**, docs/street/**, docs/living/**, docs/anchor/{units.json,rulings.json,owner-answers.json,README.md,state.json}, docs/anchor/accept/**, docs/anchor/design/**, docs/anchor/measure/**, docs/anchor/geom/**, docs/anchor/trace/** or docs/anchor/handoff/** (the exceptions, each only when this prompt names it: the bands.json freeze and the lane output docs/anchor/measure/final-registration.json). Never run tools/anchor-measure.js --write, --probe S13, --probe S22 or --probe P10: by the A1b-U3 contract they write docs/anchor/measure/** (S13, S22 and P10 each write their deferred.json row) and no review step needs them. Write ONLY the files this prompt names; scratch files go in a mktemp -d directory. Never start, stop or reuse a server on port 8544. Never run tools/mobile-tree.js, tools/street-probe.js, anchor-drift.js snapshot/restore, or a build or review workflow. Return only the requested JSON.`
const P = body => RULE + '\n' + body
const SANDBOX = `Browser runs go only through node ${REPO}/tools/anchor-measure.js and node ${REPO}/tools/mobile-capture.js, with NODE_PATH=/opt/node22/lib/node_modules (Playwright, Chromium only; never run playwright install). The tools serve the repo themselves on a free port. CDNs are blocked in the sandbox: ${CDN ? 'pass --cdn-dir ' + CDN : 'in a mktemp -d directory run npm pack leaflet@1.9.4 three@0.128.0 @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0 @fontsource/im-fell-english@5.3.0 and pass --cdn-dir <that directory>'} to every browser run of either tool (both always take it: the A1a-U1 contract for anchor-measure.js); <dir> below means that directory. Every mobile-capture.js capture other than the review's own Capture step passes --out <your temp dir>/<name>.json and --shots-dir <your temp dir>/shots (or --no-shots). Every anchor-measure.js run other than the Capture step writes its outputs into your temp dir, and one that takes shots passes the --shots-dir under docs/anchor/shots/ this prompt names (anchor-measure exits 2 on a temp --shots-dir and has no --no-shots; temp-dir shots and --no-shots are for mobile-capture.js only); never a unit's shots directory. --unit without --out writes docs/mobile/captures/<unit>.json, so never omit --out. Never run mobile-capture.js --accept without --capture <file>: without it, the tool writes docs/mobile/captures/<unit>.json. Score accept files only through node tools/anchor-drift.js --score. One capture at a time: if "pgrep -f 'tools/(mobile-capture|anchor-measure)[.]js'" finds one running, or the lock file named by LOCK_FILE in tools/mobile-capture.js is held by a live pid, wait for it to end (poll every 30 s); never start a second one, never kill one. A full capture can take 30 minutes or more: run it in the background with its exit code written to a file, then poll with commands of at most 9 minutes each (e.g. "timeout 540 bash -c 'until [ -f <dir>/code ]; do sleep 15; done'") as many times as needed, up to 2 hours. A setup failure (port, browser, CDN) is an infra_error, never a defect; a capture that is merely still running is neither.`
const READBACK = 'Then re-read the file, JSON.parse it, and return {path, sha256 (sha256sum of the file), chars: (JSON.stringify(parsed, null, 2)).length, parsed: true}.'
const READBACK_NODE = 'Then re-read the file with one node script that JSON.parses it and prints JSON.stringify(parsed, null, 2).length, and return {path, sha256 (sha256sum of the file), chars: exactly the number that script printed (never count by hand), parsed: true}.'   // an agent once reported chars off by one on a correct file
const BLIND = `You are blind on purpose: do not open docs/anchor/review/ (except ${REPO}/${EVID_REL}), any earlier review record, the build loop's review notes in docs/anchor/state.json (read it only for unit statuses and capture paths) or any transcript.`
const NOT_DEFECTS_ALL = 'Not defects: values an accept file declares (allowed_declared, declared_change_keys, mask, its checks) unless the change itself breaks a rule; the rulings in docs/anchor/rulings.json (AN1-AN33 defaults and any overrides) and the owner answers in docs/anchor/owner-answers.json (never second-guess them; the Epēshu scale pick is the owner\'s); the coast misfit left after registration (about 3.6 atlas px at s 0.6 and more toward 1.0), hidden by the clip, the sea fill and the crossfade, which registration does not remove; towns kept off-dot with written reasons (Penthelon, Kolens, Sjefenhold); the owner\'s census answers of 2026-12-27 and 2026-12-28 (docs/research/roads-and-census.owner.json; the AN5 override): Ūmak-nūs-Ion deleted as a duplicate of Iimak-nūs-Ion (its marker, anchor, card and plan gone), Mīth Mirdānak renamed Mīth Mīrdak, Ilongazoro renamed Ilongazor, Phumkha renamed Phumkhar, Netho renamed Neth and Bēgroth Amar renamed Bēgrokh Amar to follow the printed atlas (their plans re-seeded by name), and the 18 census towns added as anchored towns and Summarch\'s river-side mismatch with its chart (AN7); P15 river crossings hidden in generated plans (reported to the genCityCanvas owner, never fixed by this track, AN23); the sim\'s cityLabels and planStreetsFor (AN22); sandbox timings (SwiftShader frame times, long tasks: counts gate, times advise); cityCanvasSha differing on the 1x desktop from the dpr>1 class (a 1x desktop is its own class); a deferred piece with its "Anchor later" or other named POLISH home.'

// ---- schemas ----
const S = {type: 'string'}, SA = {type: 'array', items: S}, B = {type: 'boolean'}, I = {type: 'integer'}
const NI = {type: ['integer', 'null']}, NN = {type: ['number', 'null']}
const OBJ = (props, req) => ({type: 'object', properties: props, required: req || Object.keys(props)})
const MAPS = {type: 'object', additionalProperties: S}
const LOOSE = {type: 'object'}
const ENTRY = OBJ({title: S, line: I, checked: B})
const DROW = OBJ({probe: S, tripped: B, title: S, above: S, cls: S, verdict: S, action: S, trips_when: S})
const PRE = OBJ({hold: LOOSE, units_ok: B, units_sha256: S, items: {type: 'array', items: LOOSE}, items_len: I, state_exists: B, anchor4_window: S, statuses: MAPS, pick: NN,
  entries: {type: 'array', items: ENTRY}, entries_len: I, deferred: OBJ({exists: B, parsed: B, rows: {type: 'array', items: DROW}}),
  captures: {type: 'object', additionalProperties: OBJ({anchor: B, anchor_before: B, mobile: B, mobile_before: B, tools: B, tools_sha256: S, anchor_sha256: S, mobile_sha256: S})},
  scored: {type: 'object', additionalProperties: OBJ({anchor_sha256: S, mobile_sha256: S, tools_sha256: S})},
  accepts: {type: 'object', additionalProperties: OBJ({accept: B, mobile_accept: B, red: B})},
  tools: {type: 'object', additionalProperties: OBJ({exists: B, has_check: B})},
  diff: OBJ({given: B, exists: B, bytes: I, sha256: S, files: SA}), seqs: {type: 'object', additionalProperties: I}, seqs_len: I, server_landed: B, rulings_overrides: SA, registration_review_members: SA, registration_review_members_len: I})
const CAPT = OBJ({anchor: OBJ({path: S, sha256: S, exit: I}), mobile: OBJ({path: S, sha256: S, exit: I, profiles: S, errors: I}), probe_errors: OBJ({exit: I, count: I}), infra_error: S})
const FAILK = OBJ({key: S, op: S, expected: S, got: S})
const JOBR = OBJ({id: S, exit: I, pass: B, failing_n: I, failing: {type: 'array', items: FAILK}, rebound: SA, filter: {type: ['object', 'null']}})
const SCOREA = OBJ({jobs: {type: 'array', items: JOBR}, infra_error: S})
const SCOREB = OBJ({compare_anchor: OBJ({ref: S, exit: I, n: I}), compare_mobile: OBJ({ref: S, exit: I, n: I}),
  pins: OBJ({fn_changed: SA, fn_missing: SA, clock_P: I, clock_W: I, panes_changed: SA, create_pane_ref: S, create_pane_now: S, city_changed: SA, city_missing: SA}),
  anchors: OBJ({lists: I, literals: I, unresolved: SA}), tool_checks: {type: 'array', items: OBJ({cmd: S, exit: I})}, manifest_exit: NI, street_drift_exit: I, living_staged_exit: I,
  geom: OBJ({exit: I, mismatch: I}), bands: OBJ({exists: B, h2z_source: S, h2z_min_z: NN, frozen: B, dm_cities_at_pick: SA}), lane_bytes: LOOSE, infra_error: S})
const FIND = OBJ({lens: S, findings: {type: 'array', items: OBJ({id: S, title: S, where: S,
  evidence: OBJ({kind: {type: 'string', enum: ['metric', 'cmd', 'diff', 'shot']}, ref: S}), repro_cmd: S, fix: S, unit_hint: S,
  severity_guess: {type: 'string', enum: SEV}})}})
const DEDUP = OBJ({dupes: {type: 'array', items: OBJ({id: S, of: S})}})
const REPRO = OBJ({id: S, reproduced: B, out: S, infra_error: S})
const REFUTE = OBJ({id: S, refuted: B, why: S, infra_error: S})
const SEVR = OBJ({id: S, real: B, severity: {type: 'string', enum: SEV}, why: S})
const JUDGE = OBJ({rulings: {type: 'array', items: OBJ({uid: S, severity: {type: 'string', enum: SEV}, same_as: S, why: S, fix: S, done_when: S})}})
const FILEREC = OBJ({path: S, sha256: S, chars: I, parsed: B})
const FREEZE = OBJ({path: S, sha256: S, parsed: B, keys_changed: SA, h2z_source: S, h2z_min_z: NN, frozen: B, backup: S, pre_sha256: S, pre_frozen: B})
const REVERT = OBJ({path: S, sha256: S})

// ---- helpers ----
const arr = v => Array.isArray(v) ? v : []
const oneLine = s => String(s ?? '').replace(/\s+/g, ' ').trim()
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9#.-]+/g, ' ').trim()
const isHex = s => /^[0-9a-f]{64}$/.test(String(s ?? ''))
const infraOf = x => oneLine(x && x.infra_error)
const lowBudget = () => !!(budget && budget.total && budget.remaining() < ROUND_TOKENS)
async function crit(p, o) { return unrelay((await agent(p, o)) ?? (await agent(p, {...o, label: o.label + ' (retry)'}))) }
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(16).padStart(8, '0') }   // must equal fnv in tools/anchor-drift.js
const canonJ = v => Array.isArray(v) ? v.map(canonJ) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonJ(v[k])])) : v
const lenOk = r => { if (!r || r.ok !== true || !Number.isInteger(r.len)) return false; const t = JSON.stringify(canonJ(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'ok' && k !== 'len' && k !== 'sum')))); return t.length === r.len && fnv(t) === r.sum }   // anchor-drift prints len and sum over every other field: a relay that dropped or altered anything fails here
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
// node one-liners the script hands over verbatim: each prints one line in anchor-drift's {ok, ..., len, sum} form, checked by lenOk (single-quoted in the shell, so no ' and no ${ inside)
const EMIT_JS = 'const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v,fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,"0")},emit=o=>{const f=canon(o),t=JSON.stringify(f);console.log(JSON.stringify({ok:true,...f,len:t.length,sum:fnv(t)}))};'
const WVE = 'write_vs_expected_bytes_differ'
const DROPPABLE = k => typeof k === 'string' && (k.endsWith(WVE) || /^atlas\.[^.]+\.(first_load|repeat_visit)\./.test(k))   // the only keys an AN32 or write-vs-expected check carries
const filterCmd = (src, dst, tp) => `node -e '${EMIT_JS}const fs=require("fs"),[,src,dst,tp]=process.argv,a=JSON.parse(fs.readFileSync(src,"utf8")),cs=Array.isArray(a.checks)?a.checks:[],tb=tp?fs.readFileSync(tp):null,tk=[],walk=(o,p)=>{if(o&&typeof o==="object"&&!Array.isArray(o))for(const k of Object.keys(o)){const q=p?p+"."+k:k;tk.push(q);walk(o[k],q)}};if(tb)walk(JSON.parse(String(tb)),"");const drop=c=>!!c&&(c.finding==="AN32"||String(c.key).endsWith("${WVE}")||tk.includes(String(c.key))),keep=cs.filter(c=>!drop(c)),gone=cs.filter(drop),rbf="docs/anchor/review/rebase.json",rbb=fs.existsSync(rbf)?fs.readFileSync(rbf):null,rbr=(rbb?JSON.parse(String(rbb)).rows||[]:[]).filter(r=>r&&r.lane==="${LANE}"&&r.file===src),rebased=[],rk=keep.map(c=>{const r=rbr.find(r=>r.key===String(c.key)&&r.op===c.op);if(!r)return c;if(JSON.stringify(c.value)!==JSON.stringify(r.from))throw new Error("rebase row "+r.key+" expects "+JSON.stringify(r.from)+", the accept holds "+JSON.stringify(c.value));rebased.push({key:r.key,op:r.op,from:r.from,to:r.value,derived:r.derived});return {...c,value:r.value}}),unused=rbr.filter(r=>!rebased.some(x=>x.key===r.key));if(unused.length)throw new Error("rebase rows match no kept check: "+unused.map(r=>r.key).join(", "));fs.writeFileSync(dst,JSON.stringify(Array.isArray(a.checks)?{...a,checks:rk}:a,null,2)+"\\n");emit({file:src,tools:tp||"",rebase_sha256:rbb?require("crypto").createHash("sha256").update(rbb).digest("hex"):"",rebased,tools_sha256:tb?require("crypto").createHash("sha256").update(tb).digest("hex"):"",tools_keys:[...new Set(tk)].sort(),total:cs.length,removed:gone.length,kept:keep.length,removed_keys:gone.map(c=>String(c.key))})' ${src} ${dst}${tp ? ' ' + tp : ''}`   // tp: the unit's <unit>.tools.json; its keys (every path, flat or nested) are re-proved live by static check e
// the AN32 leaves of tools/anchor-drift.js BL on every profile: the lane byte gate holds them at the latest member capture (bytes <=, counts ==)
const LANE_LEAVES = ['first_load.bytes', 'first_load.max_asset.bytes', 'first_load.by_cat.html_other.bytes', 'first_load.by_cat.data.bytes', 'first_load.requests', 'first_load.by_cat.data.requests', 'repeat_visit.bytes', 'repeat_visit.requests', 'repeat_visit.cache_hits']
const LANE_KEYS = PROFILES.flatMap(p => LANE_LEAVES.map(l => 'atlas.' + p + '.' + l))
const leavesCmd = (ref, now) => `node -e '${EMIT_JS}const fs=require("fs"),[,r,n]=process.argv,R=JSON.parse(fs.readFileSync(r,"utf8")),N=JSON.parse(fs.readFileSync(n,"utf8")),g=(o,p)=>p.split(".").reduce((c,k)=>c==null?undefined:c[k],o),num=v=>typeof v==="number"?v:null,leaves={};for(const k of ${JSON.stringify(LANE_KEYS)})leaves[k]=[num(g(R,k)),num(g(N,k))];emit({ref:r,now:n,leaves})' ${ref} ${now}`
const result = o => ({job: JOB, date: DATE, mode: MODE, lane: LANE, item: L.item, status: 'fail', pass: false, reason: '', window: null, members: [], blockers_majors: [], minors: 0, unverified: 0,
  review_path: null, review_sha256: null, captures: null, evidence_path: null, outputs: [], gaps: [], polish_inserts: [], fix_units: [], ...o})

// ---- plan mode: the schedule and the dependency preview, one read-only agent ----
const expectAgents = 4 + 5 + 1 + 3 * (5 * FIND_CAP0) + 3 + ROUNDS * (1 + 5 * (1 + 3 * FIND_CAP))
if (MODE === 'plan') {
  phase('Preflight')
  const ps = A.placement ? [A.placement] : ['A', 'B', 'C']
  const pv = await crit(P(`Plan preview for the ${L.item} review: read-only, write nothing outside a mktemp -d directory. From ${REPO}, for each placement P in ${J(ps)}, run: node tools/anchor-drift.js --plan-preview --placement P
Each run prints one JSON line. Return {${ps.map(p => `"${p}": <the line printed for placement ${p}, JSON.parse'd, every field exactly as printed, none added, dropped or renamed>`).join(', ')}}. When a run prints {"ok":false,...} return that object; when it prints nothing parseable return {"ok": false, "error": "<the last 300 characters of its stderr>"}.`),
    {label: 'plan preview', phase: 'Preflight', schema: OBJ(Object.fromEntries(ps.map(p => [p, LOOSE]))), ...M('mech')})
  const placements = {}
  for (const p of ps) {
    const line = pv && pv[p], relay = lenOk(line), pl = relay && line.placements && line.placements[p]
    placements[p] = {relay_ok: relay, chain_ok: !!pl && pl.chain_ok === true, review_blocked_by: pl ? arr((pl.blocked_by || {})[L.item]) : null,
      cycles: pl ? arr(pl.cycles) : null, unresolved: pl ? arr(pl.unresolved) : null, violations: pl ? arr(pl.violations) : null, error: line && line.ok === false ? oneLine(line.error) : ''}
  }
  const chainOk = ps.every(p => placements[p].relay_ok && placements[p].chain_ok)
  return result({status: 'plan', reason: 'plan', pass: false, chain_ok: chainOk, placements, schedule: {
    item: L.item, title: L.title, lane: LANE, members_fixed: L.members, anchor4_member_in: L.a4, regression_rescore: LANE === 'drawn' ? 'Anchor 4 accept files re-scored on M2 in every placement (anchor4_targets_red_M2)' : null,
    members_rule: 'the fixed members, Anchor 4 when docs/anchor/state.json anchor4_window is in ' + J(L.a4) + (LANE === 'drawn' ? ' or is "A" while the members of docs/anchor/review/registration.json lack Anchor 4' : '') + ', every checked "Anchor later · …" item between ' + (L.start || 'the top of POLISH') + ' and the review, and every checked "Anchor N (fix K)" item of a member or of the review; units and files from docs/anchor/units.json',
    ready_when: 'tools/anchor-drift.js --hold clear; every member unit status "passed" in docs/anchor/state.json; every member POLISH entry checked; no unchecked "Anchor later", fix or re-run entry between the lane start and the review; every tripped deferred.json row of the lane present in POLISH' + (LANE === 'drawn' ? '; anchor4_window recorded' : ''),
    diff: {arg: 'args.diff (optional)', made_by: 'the central session (agents never run git)', scope: 'member-unit WIP commits only: the concatenation of one git diff <parent> <commit> per WIP commit of the lane\'s member units (the fixed items, Anchor 4 when the review counts it a member (Window A: registration; Window B or C, or Window A not listed in registration.json: drawn), the checked Anchor later and fix items), never a central, owner or other-track commit (Mobile rebase, Anchor 4f, Living re-freeze, Filigree, Street, Living): a path from those fails the lane as out-of-track', forbidden: FORBIDDEN},
    phases: ['Preflight', 'Capture', 'Find', 'Verify', 'Judge', 'Record'],
    captures: {anchor: CAPA_REL + ' (' + L.M + ')', mobile: CAPM_REL, shots: [SHOTS_REL + '/', SHOTS_A_REL + '/'], profiles: PROFILES},
    scoring: {accept_history: 'node tools/anchor-drift.js --score <accept> --capture docs/anchor/captures/<unit>[.anchor].json [--capture docs/anchor/captures/<unit>.tools.json, anchor accepts, when it exists] --ref <unit>-before=docs/anchor/captures/<unit>-before[.anchor].json --allow-stale',
      accept_fresh: 'node tools/anchor-drift.js --score <a copy of the accept without its AN32 byte bounds, write_vs_expected checks and checks on any key of <unit>.tools.json, with this lane\'s rows of docs/anchor/review/rebase.json applied (central AN33 re-derivations of a member target a later member moved: each row names the accept file, key, op, from, to and its derivation; a row whose from differs from the accept, or that matches no kept check, fails the job) (sha-checked against preflight)> --capture <fresh capture> with the baseline, B0, R1 and <unit>-before references rebound to the capture of the member item with the highest state.json items.<item>.seq (those bounds and keys hold on each unit\'s own capture: history replay; the tool keys are re-proved live by the --check and --self-test runs)',
      lane_bytes: 'every AN32 leaf (' + LANE_LEAVES.join(', ') + ') on all five profiles of the fresh atlas capture <= (bytes) or == (counts) the latest member capture\'s',
      static: ['anchor-measure --compare vs the capture of the member item with the highest state.json items.<item>.seq (0 drift)', 'pins: atlas_fn_sha, clock tokens 1/2, panes, createPane, cityCanvasSha', 'other tracks\' flag-1 literals', '--self-test of every tools/*.js a lane unit creates', 'data tool --check: ' + L.tools.map(t => t === 'anchor-rings' ? t + ' (bare, ' + L.rings_include.map(g => '--include ' + g).join(', ') + ')' : t).concat(L.toolsA4.map(t => t + ' (Window A)')).join(', '), 'offline manifest --atlas --check', 'street-drift', LANE === 'drawn' ? 'anchor-measure --probe geom-live; bands.json h2z fields and both DM cities at the pick; Mobile rebase line checked' : ''].filter(Boolean)},
    lenses: lensesFor(false).map(x => ({id: x.id, lens: x.key, ...M(FINDER_ROLE), cap_round0: FIND_CAP0, cap_extra: FIND_CAP})),
    verify: {reproduce: M('audit'), refute: M('judge'), severity: M('triage'), survive: '>= 2 of 3 votes', concurrency: VERIFY_CONC},
    judge: M('judge'), extra_rounds: ROUNDS, agent_bound: VERIFY_BOUND, expected_agents_max: expectAgents,
    outputs: [REV_REL, EVID_REL, CAPA_REL, CAPM_REL, L.output].concat(LANE === 'drawn' ? [BANDS_REL + ' (frozen)'] : []),
    pass_rule: 'scored in code first, whatever the votes: every lane accept file passes on its own capture (with its <unit>.tools.json) and on the fresh one (less its AN32 bounds, write-vs-expected checks and tool keys); the lane byte gate holds; 0 compare drift on deterministic keys; pins unchanged; zero page errors on all five profiles (anchor-measure --probe errors exits 0 with count 0); every data tool --check and every lane tool --self-test exits 0; other tracks\' anchors resolve; street-drift exits 0' + (LANE === 'drawn' ? '; geom-live 0 mismatches; bands.json h2z_source "cityDraw" and h2z_min_z >= ' + H2Z_MIN + '; the Mobile rebase line checked' : '') + '. Then: all five lenses ran; no forbidden path in the diff; no surviving blocker or major; no unverified finding guessed blocker or major. Votes only add findings: a mechanical failure is never dropped or lightened by one',
    fix_items: '"' + L.item + ' (fix K) · <title>" directly above the review, K from the next free number (<= ' + FIX_MAX + '), units ' + L.prefix + '-F<K> for the central session to append to docs/anchor/units.json with their accept and red records'
  }})
}

// ---- Preflight ----
phase('Preflight')
const gaps = []
const askPre = label => crit(P(`Preflight read for the ${L.item} review (${LANE} lane). Write nothing outside a mktemp -d directory; use node scripts for every JSON read.
1. hold: run node tools/anchor-drift.js --hold --item '${L.item}' from ${REPO}. It prints one JSON line: return it JSON.parse'd, every field exactly as printed, none added, dropped or renamed.
2. ${REPO}/docs/anchor/units.json: units_ok (exists and parses with an "items" array); units_sha256 (sha256sum). items = every entry of its "items" array, copied exactly and in file order, whose "item" is one of ${J(L.members.concat(['Anchor 4', L.item]))}, or starts with "Anchor later · ", or matches /^Anchor \\d{1,2}[a-z]? \\(fix \\d\\)$/. items_len = JSON.stringify(items).length computed by node on exactly the array you return.
3. ${REPO}/docs/anchor/state.json: state_exists (present and parses); anchor4_window = its "anchor4_window" when that is "A", "B" or "C", else ""; statuses = for every unit id in the "units" arrays of the items you return, state.units[id].status as stored when it is a string, else "missing". seqs (the run order anchor-build records): for every name in ${J([...new Set(L.later_above.concat(['Anchor 4']).filter(x => x !== L.item))])}, the "item" of every entry of the items array you return, and every entry title of step 5 that starts with "Anchor later · ", seqs[<that name or title>] = state.items[k].seq where k is the name or title itself, or else the key of state.items the title starts with followed by a space; -1 when there is no such key or its seq is not an integer. seqs_len = JSON.stringify(seqs).length computed by node.
4. pick: in ${REPO}/docs/anchor/owner-answers.json the value of "epeshu_scale_pick" when it is a number, or the first number among its s, value and pick fields when it is an object; else null.
5. entries: parse ${REPO}/POLISH.md as tools/anchor-drift.js polishEntries does: an entry is a line starting "- [ ] **" or "- [x] **"; its title is the text after that "**" up to the next "**" (joining up to 3 following non-empty lines when the closing "**" is on a later line), with runs of whitespace collapsed to one space and trimmed; line = its 1-based line number; checked = "[x]". Keep only the entries whose title starts with "Anchor " or "Mobile rebase · " or "Mobile · Filigree 3 phone slice pass", in file order, as {title, line, checked}. entries_len = JSON.stringify(entries).length computed by node.
6. deferred: ${REPO}/docs/anchor/measure/deferred.json. exists; parsed. rows: take the file's value if it is an array, else its "rows" array, else its "entries" array, else the entries of its "probes" object (or of the file object itself) whose value is an object, each as {probe: <key>, ...value}. For each row return {probe: row.probe || row.id || "", tripped: row.tripped === true || /^trip/i.test(String(row.verdict || "")), title: the first of row.entry, row.title, row.polish_title, row.action that is a string starting with "Anchor later · " (else ""), above: row.above || row.insert_above || "" as a string, cls: row.class || row.lane || "" as a string, verdict: String(row.verdict ?? ""), action: String(row.action ?? ""), trips_when: String(row.trips_when ?? row.trips ?? "")}. Missing file: exists false, parsed false, rows [].
7. For every unit id of the returned items: captures[id] = {anchor: docs/anchor/captures/<id>.anchor.json exists, anchor_before: docs/anchor/captures/<id>-before.anchor.json exists, mobile: docs/anchor/captures/<id>.json exists, mobile_before: docs/anchor/captures/<id>-before.json exists, tools: docs/anchor/captures/<id>.tools.json exists, tools_sha256: its sha256sum when it exists, else "", anchor_sha256 and mobile_sha256: the sha256sum of <id>.anchor.json and of <id>.json when each exists, else ""}; scored[id] = {anchor_sha256, mobile_sha256, tools_sha256: each the value of state.units[id].captures.<that key> in docs/anchor/state.json when it is a 64-hex string, else ""} (the bytes anchor-build's last passing measurement scored); accepts[id] = {accept: the unit's "accept" is a non-empty string and that file exists, mobile_accept: the same for "mobile_accept", red: docs/anchor/accept/<id>.red.json exists} (paths relative to ${REPO}).
8. tools: for each name in ${J(TOOLS)}: {exists: ${REPO}/tools/<name>.js exists, has_check: its text contains "--check"}.
9. diff: ${DIFF ? `given true; the file ${DIFF}: exists, bytes, sha256; files = every path named on a line that starts with "+++ b/" or "--- a/" (strip that prefix and any trailing tab and timestamp; skip /dev/null), deduplicated and sorted; when it is missing: exists false, bytes 0, sha256 "", files []` : 'given false, exists false, bytes 0, sha256 "", files []'}.
10. server_landed: ${REPO}/docs/mobile/state.json (read only) records units.D1.status === "passed" (false when absent). rulings_overrides: the keys of the "overrides" object of ${REPO}/docs/anchor/rulings.json ([] when none).
11. registration_review_members: ${LANE === 'drawn' ? `the "item" string of every entry of the "members" array of ${REPO}/docs/anchor/review/registration.json, in file order ([] when the file is missing, does not parse or has no such array)` : '[] (do not read docs/anchor/review/)'}. registration_review_members_len = JSON.stringify(registration_review_members).length computed by node.
Return {hold, units_ok, units_sha256, items, items_len, state_exists, anchor4_window, statuses, pick, entries, entries_len, deferred, captures, scored, accepts, tools, diff, seqs, seqs_len, server_landed, rulings_overrides, registration_review_members, registration_review_members_len}.`), {label, phase: 'Preflight', schema: PRE, ...M('mech')})
const digestOk = p => !!p && JSON.stringify(arr(p.items)).length === p.items_len && JSON.stringify(arr(p.entries)).length === p.entries_len && JSON.stringify(arr(p.registration_review_members)).length === p.registration_review_members_len && !!p.seqs && typeof p.seqs === 'object' && JSON.stringify(p.seqs).length === p.seqs_len
let pre = await askPre('preflight')
if (pre && (!digestOk(pre) || !lenOk(pre.hold))) { log('preflight: a digest or the hold relay did not check; one fresh read'); pre = await askPre('preflight (digest retry)') }
if (!pre) return result({reason: 'preflight agent died twice'})
if (!lenOk(pre.hold)) return result({reason: 'the --hold line failed its len/sum relay check twice; re-run'})
if (!digestOk(pre)) return result({reason: 'preflight digest mismatch twice (units.json items, POLISH entries, the registration review members or the state.json run order altered in transcription); re-run'})
if (pre.hold.held === true) { log('held: ' + arr(pre.hold.why).join('; ')); return result({status: 'held', reason: 'held: ' + arr(pre.hold.why).join('; ')}) }
if (!pre.units_ok) return result({status: 'not_ready', reason: 'docs/anchor/units.json is missing or has no items array'})

const E = arr(pre.entries)
const entryOf = name => E.find(e => e.title === name) || E.find(e => e.title.startsWith(name + ' ·')) || E.find(e => e.title.startsWith(name + ' (')) || null
const byId = new Map(arr(pre.items).filter(it => it && typeof it.item === 'string').map(it => [it.item, it]))
const entryOfItem = it => (typeof it.polish_title === 'string' && entryOf(it.polish_title)) || entryOf(it.item)
const revE = entryOf(L.title) || entryOf(L.item)
const revLine = revE ? revE.line : Infinity
const startLine = L.start ? ((entryOf(L.start) || {}).line || 0) : 0
const WIN = ['A', 'B', 'C'].includes(pre.anchor4_window) ? pre.anchor4_window : null
const REG_MEMBERS = arr(pre.registration_review_members)
const a4in = !!WIN && (L.a4.includes(WIN) || (LANE === 'drawn' && WIN === 'A' && !REG_MEMBERS.includes('Anchor 4')))   // a Window A pick recorded after Anchor 5 started leaves Anchor 4 to this lane
const notReady = []
if (!revE) notReady.push('"' + L.title + '" is not in POLISH.md')
const st = id => (pre.statuses || {})[id] || 'missing'
const a4 = byId.get('Anchor 4')
if (LANE === 'drawn' && !WIN) notReady.push('docs/anchor/state.json records no anchor4_window: Anchor 8 needs Anchor 4, so the drawn review needs the placement (AN31)')
if (LANE === 'registration' && !WIN && a4 && arr(a4.units).some(u => st(u.id) === 'passed')) notReady.push('Anchor 4 has passed but anchor4_window is not recorded (AN31): the central 4o commit records A or B')

// members: the fixed lane items, Anchor 4 by the window, and the checked "Anchor later" and fix items of the lane
const memberIds = L.members.concat(a4in ? ['Anchor 4'] : [])
const fixOf = id => { const m = String(id).match(FIX_RE); return m ? 'Anchor ' + m[1] : null }
const members = []
for (const id of memberIds) { const it = byId.get(id); if (!it) notReady.push(id + ' is not in docs/anchor/units.json'); else members.push(it) }
for (const it of byId.values()) {
  if (memberIds.includes(it.item) || it.item === L.item || it.item === 'Anchor 4') continue
  const e = entryOfItem(it)
  if (!e || !e.checked) continue
  if (/^Anchor later · /.test(it.item) ? e.line > startLine && e.line < revLine : [...memberIds, L.item].includes(fixOf(it.item))) members.push(it)
}
const lineOf = it => { const e = entryOfItem(it); return e ? e.line : -1 }
for (const it of members) { const e = entryOfItem(it); if (!e) notReady.push(it.item + ' has no POLISH entry'); else if (!e.checked) notReady.push('"' + e.title + '" is unchecked') }
members.sort((a, b) => lineOf(a) - lineOf(b))
const regItems = LANE === 'drawn' && !a4in ? (a4 ? [a4] : []) : []
if (LANE === 'drawn' && !a4) notReady.push('Anchor 4 is not in docs/anchor/units.json (its targets are re-scored on M2)')
const unitsOf = (it, role) => arr(it.units).filter(u => u && typeof u.id === 'string').map(u => ({id: u.id, title: oneLine(u.title), files: arr(u.files), accept: u.accept || null, mobile_accept: u.mobile_accept || null, creates_tool: u.creates_tool === true, byte_leaves: u.byte_leaves || null, rings_include: u.rings_include || null, acceptance: arr(u.acceptance), item: it.item, kind: it.kind, model: it.model, role}))
const MU = members.flatMap(it => unitsOf(it, 'member')), RU = regItems.flatMap(it => unitsOf(it, 'regression')), ALLU = MU.concat(RU)
for (const u of ALLU) if (st(u.id) !== 'passed') notReady.push(`${u.id} (${u.item}) is ${st(u.id)}`)
const openAbove = E.filter(e => !e.checked && e.line > startLine && e.line < revLine && /^Anchor (later · |\d{1,2}[a-z]? \(fix \d\)|\d{1,2}[a-z]? re-run · )/.test(e.title))
if (openAbove.length) notReady.push('open item(s) above the review: ' + openAbove.map(e => '"' + e.title + '"').join(', '))
const T = n => (pre.tools || {})[n] || {exists: false, has_check: false}
const REQ_TOOLS = ['anchor-drift', 'anchor-measure', 'mobile-capture', 'street-drift'].concat(L.tools, a4in ? L.toolsA4 : [])
for (const n of REQ_TOOLS) if (!T(n).exists) notReady.push('tools/' + n + '.js missing')
const CAPS = id => (pre.captures || {})[id] || {}
for (const u of MU) for (const k of ['anchor', 'mobile', 'tools']) { const want = ((pre.scored || {})[u.id] || {})[k + '_sha256'], got = CAPS(u.id)[k + '_sha256']; if (isHex(want) && got !== want) notReady.push(`docs/anchor/captures/${u.id}${k === 'anchor' ? '.anchor' : k === 'tools' ? '.tools' : ''}.json is not the capture anchor-build scored (state.json units.${u.id}.captures.${k}_sha256 ${want.slice(0, 8)}, now ${String(got || 'absent').slice(0, 8)})`) }
const seqOf = k => { const v = (pre.seqs || {})[k]; return Number.isInteger(v) && v >= 0 ? v : null }
// references follow run order (state.json items.<item>.seq): a Window A Anchor 4 may run after members that sit below it in POLISH
for (const it of members) if (seqOf(it.item) === null && arr(it.units).some(u => u && Object.entries(CAPS(u.id)).some(([k, v]) => k !== 'tools_sha256' && v === true))) notReady.push(`docs/anchor/state.json lacks items.${it.item}.seq; run order unknown`)
const runOrder = [...members].sort((a, b) => (seqOf(a.item) ?? -1) - (seqOf(b.item) ?? -1))
const MUR = runOrder.flatMap(it => MU.filter(u => u.item === it.item))
const lastWith = k => [...MUR].reverse().find(u => CAPS(u.id)[k]) || null
const LATEST_A = lastWith('anchor'), LATEST_M = lastWith('mobile')
const FIRST_MB = MUR.find(u => lineOf(byId.get(u.item)) > startLine && CAPS(u.id).mobile_before) || null   // a late Window A Anchor 4 sits above the lane start: its before-capture predates Filigree 3's slice C
const A6U = LANE === 'drawn' ? MU.find(u => u.item === 'Anchor 6' && CAPS(u.id).mobile) || null : null
if (!LATEST_A) notReady.push('no member unit has an anchor capture docs/anchor/captures/<unit>.anchor.json (the drift reference)')
if (!FIRST_MB) notReady.push('no member' + (L.start ? ' below "' + L.start + '"' : '') + ' has a mobile before-capture docs/anchor/captures/<unit>-before.json (the pins reference)')
if (LANE === 'drawn' && !A6U) notReady.push('Anchor 6 has no mobile capture docs/anchor/captures/<unit>.json (the cityCanvasSha reference after its re-cut)')

// "Anchor later" rows of this lane that tripped and are not in POLISH yet go in above the review before it runs (plan.md 2.3, 2.6)
const laterTitles = E.filter(e => /^Anchor later · /.test(e.title)).map(e => e.title)
const rowLane = r => LANE === 'drawn' || L.later_above.some(x => r.above === x || r.above.startsWith(x + ' ·')) || r.cls === LANE   // the drawn review is the last: it places every tripped row
const tripped = arr(pre.deferred && pre.deferred.rows).filter(r => r && r.tripped)
for (const r of tripped.filter(r => !r.title)) gaps.push(`deferred.json row ${J(r.probe)} tripped but names no "Anchor later · " title: the central session titles and places it`)
for (const r of tripped.filter(r => r.title && !r.above && !r.cls)) gaps.push(`deferred.json row ${J(r.probe)} ("${r.title}") names neither above nor class: the central session places it`)
const inPolish = r => laterTitles.some(t => t === r.title || t.startsWith(r.title + ' '))
for (const r of tripped.filter(r => r.title && !rowLane(r) && !inPolish(r))) gaps.push(`deferred.json row ${J(r.probe)} ("${r.title}") is not this lane's: anchor-review drawn places it`)
const laterNew = tripped.filter(r => r.title && rowLane(r) && !inPolish(r))
const CHAIN = L.later_above.concat(a4in ? ['Anchor 4'] : []).filter(x => x !== L.item).sort((a, b) => ((entryOf(a) || {}).line ?? Infinity) - ((entryOf(b) || {}).line ?? Infinity))   // lane members a row can sit above, in POLISH order: Anchor 4 sits between 7 and 8 in Window C (plan.md 2.6, AN31)
const inLane = e => !!e && e.line > startLine && e.line < revLine
const laterTarget = r => { const x = CHAIN.find(x => r.above === x || r.above.startsWith(x + ' ·')), e = x ? entryOf(x) : null
  return inLane(e) ? {item: x, title: e.title, ran: e.checked} : {item: L.item, title: L.title, ran: false} }
const unitIdsOf = name => arr((byId.get(name) || {}).units).map(u => u && u.id).filter(id => typeof id === 'string')
const rerunTitle = (x, title) => `${x} re-run · after ${title}`   // anchor-build raises the same titles and text
const rerunEntry = (x, title) => { const ids = unitIdsOf(x); return `- [ ] **${rerunTitle(x, title)}** — ${x} already ran on the tree before "${title}" changed it, so its recorded outputs are stale; it runs again on the changed tree (plan.md 2.6). Before it runs, the central session re-authors on the changed tree each served unit's before-capture, mobile accept and red record (README §7 "Byte leaves"; the build refuses byte bounds cut from another tree).\n  - Done when: every unit of ${x} (${ids.join(', ') || 'from docs/anchor/units.json'}) records status "passed" again in docs/anchor/state.json after "${title}".\n  - Prerequisites: "${title}" and every re-run entry above this one checked. Goes directly below the previous entry; runner anchor-build item "${x}" with args.rerun ${J(ids)}.` }
// rows already in POLISH whose target ran first (anchor-build raises such a row below its own entry): every lane member that ran before the row's change needs its re-run entry; run order is state.json items.<item>.seq, never POLISH line order (a row sits above members that ran before it)
const ins = [], notes = []
for (const r of tripped.filter(r => r.title && rowLane(r) && inPolish(r))) {
  const title = r.title.replace(/\*/g, ''), rowE = E.find(e => e.title === title || e.title.startsWith(title + ' ')), t = laterTarget(r)
  const rowSeq = rowE ? seqOf(title) ?? seqOf(rowE.title) : null
  if (!rowE || !t.ran) continue
  let prev = rowE.title
  for (const x of CHAIN.slice(CHAIN.indexOf(t.item))) {
    const e = entryOf(x)
    const xs = seqOf(x)
    if (!inLane(e) || !e.checked || (rowE.checked && xs !== null && rowSeq !== null && xs > rowSeq)) continue   // ran after a checked row: it measured the changed tree; a missing seq skips nothing
    const have = entryOf(rerunTitle(x, title))
    if (!have) { ins.push(rerunEntry(x, title)); notes.push(`"${rerunTitle(x, title)}" directly below "${prev}"`) }
    prev = have ? have.title : rerunTitle(x, title)
  }
}
const rerunMissing = ins.length
if (laterNew.length || ins.length) {
  for (const r of laterNew) {
    const t = laterTarget(r), title = r.title.replace(/\*/g, '')
    const reruns = t.ran ? CHAIN.slice(CHAIN.indexOf(t.item)).filter(x => { const e = entryOf(x); return inLane(e) && e.checked }) : []   // a member that already ran measured the tree before this entry's change
    ins.push(`- [ ] **${title}** — ${oneLine(r.action) || 'the deferred probe ' + r.probe + ' tripped'} (docs/anchor/measure/deferred.json probe ${r.probe}; verdict ${oneLine(r.verdict) || 'tripped'}${r.above ? '; its row names ' + r.above : ''}).\n  - Done when: the probe no longer trips${r.trips_when ? ' (' + oneLine(r.trips_when) + ')' : ''}; its accept file passes; a re-run of ${L.item}'s review leaves no blocker or major.\n  - Prerequisites: the central session appends its units to docs/anchor/units.json and authors their accept and red records (AN30). Goes directly above "${t.title}"${reruns.length ? ', with its re-run item(s) for ' + reruns.join(', ') + ' directly below it' : ''}; runner anchor-build item "${title}".`)
    for (const x of reruns) ins.push(rerunEntry(x, title))
    notes.push(`"${title}" directly above "${t.title}"` + (reruns.length ? ', then ' + reruns.map(x => `"${rerunTitle(x, title)}"`).join(', then ') + ' directly below it' : ''))
  }
  log('blocked: ' + laterNew.length + ' tripped "Anchor later" row(s) and ' + rerunMissing + ' missing re-run entr' + (rerunMissing === 1 ? 'y' : 'ies') + ' to insert before the review runs')
  return result({status: 'blocked', reason: 'insert ' + [laterNew.length ? 'the tripped "Anchor later" entries where plan.md 2.6 places them (' + laterNew.map(r => r.title).join('; ') + ')' : '', rerunMissing ? 'the missing re-run entries of rows already in POLISH whose target ran first' : ''].filter(Boolean).join(' and ') + ', and run them first', window: WIN, polish_inserts: ins, gaps,
    polish_note: 'Insert, in the given order: ' + notes.join('; ') + '. ' + L.item + ' runs again once they are all checked.'})
}
if (notReady.length) { log('not ready: ' + notReady.join('; ')); return result({status: 'not_ready', reason: 'not ready: ' + notReady.join('; '), window: WIN, gaps}) }
if (!pre.state_exists) gaps.push('docs/anchor/state.json did not parse')
if (DIFF && (!pre.diff || !pre.diff.exists || !(pre.diff.bytes > 0))) return result({status: 'not_ready', reason: 'the diff ' + DIFF + ' is missing or empty', window: WIN, gaps})
if (!DIFF) gaps.push('no args.diff: lane discipline is checked by the static gates and the lenses only, not by a path list')
const offFiles = arr(pre.diff && pre.diff.files).filter(offLane)
if (offFiles.length) log('lane discipline: the diff touches ' + offFiles.join(', '))
const memberView = members.map(it => ({item: it.item, line: lineOf(it), seq: seqOf(it.item), units: arr(it.units).map(u => u.id)}))
const PICK = typeof pre.pick === 'number' ? pre.pick : null
const SRV = pre.server_landed === true ? ' --server spawn' : ''   // the byte bounds are cut from rebase captures taken on server.js (gzip) once D1 passed, as anchor-build's srvFlag
const SBX = SANDBOX + ` Every tools/mobile-capture.js capture passes ${SRV ? '--server spawn' : 'no --server flag'}, the server the reference captures used; a capture on another server measures other first_load and repeat_visit bytes and proves nothing about them.`
log(`${L.item}: window ${WIN || '-'}; members ${members.map(it => it.item).join(', ')}${regItems.length ? '; regression ' + regItems.map(it => it.item).join(', ') : ''}; latest ${LATEST_A.id} (seq ${seqOf(LATEST_A.item) ?? '-'})${LATEST_M ? '; latest atlas ' + LATEST_M.id + ' (seq ' + (seqOf(LATEST_M.item) ?? '-') + ')' : ''}`)

// ---- Capture ----
phase('Capture')
const cap = await crit(P(`Capture the current tree for the ${L.item} review (${LANE} lane). Write ${REPO}/${CAPA_REL}, ${REPO}/${CAPM_REL}, shots under ${REPO}/${SHOTS_REL}/, ${REPO}/${SHOTS_A_REL}/ and ${REPO}/${probeShots('errors')}/ only.
${SBX}
1. ${L.M}, the anchor capture. From ${REPO}: NODE_PATH=/opt/node22/lib/node_modules node tools/anchor-measure.js --capture ${CAPA_REL} --shots-dir ${SHOTS_A_REL} --ref docs/anchor/captures/${LATEST_A.id}.anchor.json --cdn-dir <dir>
   (the full instrument). Keep the exit code; sha256sum the file.
2. The atlas capture. From ${REPO}: NODE_PATH=/opt/node22/lib/node_modules node tools/mobile-capture.js --atlas --profiles ${PROFILES.join(',')} --unit review-${LANE} --shots-dir ${SHOTS_REL} --out ${CAPM_REL} --cdn-dir <dir>${SRV}
   Use that command line exactly as written. Keep the exit code; sha256sum the file. profiles = the comma-separated profile names present under its top-level "atlas" key. errors = computed by node (UG2, as tools/mobile-capture.js gateResults reads it): the sum of the "unexplained" field of every atlas.<profile>.errors object and of each atlas.<profile>.extra_errors.<name>, plus 1 for every atlas.<profile> that carries an "error" string (0 when none).
3. Page errors by the instrument: NODE_PATH=/opt/node22/lib/node_modules node tools/anchor-measure.js --probe errors --out <your temp dir>/errors.json --cdn-dir <dir> (never --out into the repo; add --shots-dir ${probeShots('errors')} if it takes shots). count = the total page and console error count it reports over the five profiles (-1 when its output carries no such count).
Return {anchor: {path: "${CAPA_REL}", sha256, exit}, mobile: {path: "${CAPM_REL}", sha256, exit, profiles, errors}, probe_errors: {exit, count}, infra_error: "" or the setup failure in one line}.`), {label: 'capture', phase: 'Capture', schema: CAPT, ...M('mech')})
const capOk = !!cap && !infraOf(cap) && cap.anchor && cap.anchor.exit === 0 && isHex(cap.anchor.sha256) && cap.mobile && cap.mobile.exit === 0 && isHex(cap.mobile.sha256)
if (!capOk) { const why = cap ? infraOf(cap) || 'anchor exit ' + (cap.anchor || {}).exit + ', atlas exit ' + (cap.mobile || {}).exit : 'agent died twice'; log('capture failed: ' + why); return result({reason: 'capture failed: ' + why, window: WIN, gaps}) }

// the scoring jobs are built here, in code; the agent only runs them
const ACC = id => (pre.accepts || {})[id] || {}
const jobs = []
for (const u of ALLU) for (const [kind, file, capF, befF, lat] of [['anchor', u.accept, '.anchor.json', '-before.anchor.json', LATEST_A], ['mobile', u.mobile_accept, '.json', '-before.json', LATEST_M]]) {
  if (!file || !(kind === 'anchor' ? ACC(u.id).accept : ACC(u.id).mobile_accept)) continue
  if (u.role === 'member' && CAPS(u.id)[kind] && CAPS(u.id)[kind === 'anchor' ? 'anchor_before' : 'mobile_before']) jobs.push({id: `${u.id}.${kind}.history`, unit: u.id, kind, stage: 'history', file,
    cmd: `node tools/anchor-drift.js --score ${file} --capture docs/anchor/captures/${u.id}${capF}${kind === 'anchor' && CAPS(u.id).tools ? ' --capture ' + toolsRel(u.id) : ''} --ref ${u.id}-before=docs/anchor/captures/${u.id}${befF} --allow-stale`, rebind_to: null})
  const tp = kind === 'anchor' && CAPS(u.id).tools ? toolsRel(u.id) : ''   // the build scored these keys with the unit's anchor capture (anchor-build measure); a fresh capture never holds them
  if (lat) jobs.push({id: `${u.id}.${kind}.fresh`, unit: u.id, kind, stage: 'fresh', file, tools: tp, filter_cmd: filterCmd(file, `$T/${u.id}.${kind}.fresh.json`, tp),
    cmd: `node tools/anchor-drift.js --score $T/${u.id}.${kind}.fresh.json --capture ${kind === 'anchor' ? CAPA_REL : CAPM_REL}`, rebind_to: `docs/anchor/captures/${lat.id}${capF}`, rebind_unit: u.id})
}
const SELF_TESTS = [...new Set(ALLU.flatMap(u => u.files).map(f => (/^tools\/([A-Za-z0-9_-]+)\.js$/.exec(f) || [])[1]).filter(Boolean))].sort()   // anchor-build's toolRuns: every tool a unit creates carries --self-test
const checkCmds = REQ_TOOLS.filter(n => /^anchor-(rings|register|trace)$/.test(n)).flatMap(n => [{tool: n, kind: 'check', cmd: `node tools/${n}.js --check`}].concat(n === 'anchor-rings' ? L.rings_include.map(g => ({tool: n, kind: 'check', cmd: `node tools/${n}.js --check --include ${g}`})) : []))   // the default set holds the census and trio rows back (A3-U1 contract)
  .concat(SELF_TESTS.map(n => ({tool: n, kind: 'self_test', cmd: `node tools/${n}.js --self-test`})))   // with the --check runs, these re-prove live the <unit>.tools.json keys the fresh re-scores drop
const [sa, sb] = await parallel([
  () => crit(P(`Score the accept files of the ${L.item} review. Write nothing in the repo; scratch in a mktemp -d directory. Run every command from ${REPO} with NODE_PATH=/opt/node22/lib/node_modules, one at a time, in this order:
${jobs.map(j => `- ${j.id}: ${j.filter_cmd ? 'first ' + j.filter_cmd + ' ; then ' : ''}${j.cmd}${j.rebind_to ? ` + rebinding (below) to ${j.rebind_to}` : ''}`).join('\n')}
$T stands for the absolute path of one mktemp -d directory you make before the first job. A job with a "first" command runs it exactly as written (it writes a copy of the accept file without its AN32 byte bounds, its write-vs-expected checks and the checks on any key of the unit's .tools.json it names, which hold on each unit's own capture and are not re-scored here, and prints one JSON line); its filter = that line JSON.parse'd, every field exactly as printed, none added, dropped or renamed ({"ok": false, "error": "<the last 300 characters of its stderr>"} when it prints nothing parseable); every other job has filter null.
Rebinding, for a job marked so: read the accept file it scores (for a job with a "first" command, the copy it wrote); NAMES = its "baseline" when that is a string (else "R1" and "B0"), plus "B0", "R1" and "<unit>-before" (with the job's unit id), plus every checks[].ref equal to one of those; append --ref NAME=<the rebind file> for each name in NAMES, deduplicated. No other reference is rebound.
For each job keep the exit code and parse its stdout as JSON. Return {jobs: [{id, exit, pass: parsed.pass === true, failing_n: the length of parsed.failing counted by node (-1 when the output does not parse), failing: its first 60 entries, each field (key, op, expected, got) converted to a string with JSON.stringify unless already a string, rebound: the NAMES you rebound ([] when none), filter}] in the given order, infra_error: "" or the setup failure}.`),
    {label: 'score accepts', phase: 'Capture', schema: SCOREA, ...M('mech')}),
  () => crit(P(`Static checks of the ${L.item} review. Write nothing in the repo; scratch in a mktemp -d directory. Run every command from ${REPO} with NODE_PATH=/opt/node22/lib/node_modules; keep each exit code.
a. compare_anchor: node tools/anchor-measure.js --compare docs/anchor/captures/${LATEST_A.id}.anchor.json ${CAPA_REL}. n = the number of differing deterministic keys it reports (its JSON's "n", else "drift", else the length of its list of differing keys; -1 when none of these exists). ref = "docs/anchor/captures/${LATEST_A.id}.anchor.json".
b. compare_mobile: ${LATEST_M ? `node tools/mobile-capture.js --compare docs/anchor/captures/${LATEST_M.id}.json ${CAPM_REL}; n = its JSON's "n" (-1 when absent); ref = "docs/anchor/captures/${LATEST_M.id}.json"` : '{ref: "", exit: -1, n: -1} (no member has a mobile capture)'}.
c. pins, by a node script over the fresh ${CAPM_REL} (F) and the reference docs/anchor/captures/${FIRST_MB.id}-before.json (R)${A6U ? ` and Anchor 6's capture docs/anchor/captures/${A6U.id}.json (C)` : ''}: fn_changed = the names in ${J(PINNED)} whose F.repo.atlas_fn_sha value differs from R's; fn_missing = those whose F value is null or absent; clock_P and clock_W = F.repo.clock_tokens.atlas.P.occurrences and .W.occurrences (-1 when absent); panes_changed = the profiles of ${J(PROFILES)} where JSON.stringify(F.atlas[p].panes) differs from R's; create_pane_ref and create_pane_now = JSON.stringify of R.repo.createPane and F.repo.createPane ("undefined" when absent); city_changed = the profiles where F.atlas[p].cityCanvasSha differs from ${A6U ? 'C' : 'R'}'s; city_missing = the profiles where F's is null or absent.
d. anchors (other tracks' flag-1 literals, read live, never retyped): for each of .claude/workflows/filigree-1-research.js, .claude/workflows/street-1-research.js and (.claude/workflows/living-1-research.js when it exists, else docs/living/design/workflows/living-1-research.js) take the text from the line that starts "const ANCHORS = [" through the next line that is exactly "]", evaluate it as an array literal (new Function("return " + the text without the leading "const ANCHORS = ")), keep the entries [path, literal, flag] whose flag is 1, and find each literal in ${REPO}/<path> with String.indexOf. lists = the number of lists that parsed; literals = the number of flag-1 entries; unresolved = "<path>::<literal>" of every one not found.
e. tool_checks: ${checkCmds.length ? checkCmds.map(c => c.cmd).join('; ') : 'none'}; return [{cmd: the command exactly as written here, exit}] in that order.${SELF_TESTS.length ? ' A --self-test can take long: run it in the background with its exit code written to a file and poll, as the rules below say.' : ''}
f. manifest_exit: when tools/build-offline-manifest.js and maps-site/data/offline-manifest.json both exist, the exit of node tools/build-offline-manifest.js --atlas --check; else null.
g. street_drift_exit: node tools/street-drift.js. living_staged_exit: node tools/living-drift.js --staged (-1 when the tool is missing).
h. ${LANE === 'drawn' ? `geom: node tools/anchor-measure.js --probe geom-live --out <your temp dir>/geom.json --cdn-dir <dir> (one browser run: honour the one-capture-at-a-time rule below; add --shots-dir ${probeShots('static')} if it takes shots): exit, mismatch = the integer at its JSON's top-level geom_reproduction_mismatch (the count of towns x LODs and DM chunks whose live geometry sha differs from docs/anchor/measure/geom-shas.json and docs/anchor/geom/dm.json; -1 when that key is absent or not an integer). bands: read ${BANDS_REL}: exists; h2z_source (string, "" when absent); h2z_min_z (number or null); frozen = its "frozen" === true; dm_cities_at_pick = ${PICK === null ? '[] (no recorded pick)' : `the sorted distinct "city" strings (as stored) of every value of its top-level "dm" object (exactly that key; no other) that is an object with a numeric "s" within 1e-9 of ${PICK}, computed by node ([] when there is none)`}.` : 'geom: {exit: -1, mismatch: -1}; bands: {exists: false, h2z_source: "", h2z_min_z: null, frozen: false, dm_cities_at_pick: []} (registration lane).'}
i. lane_bytes: ${LATEST_M ? `run exactly ${leavesCmd('docs/anchor/captures/' + LATEST_M.id + '.json', CAPM_REL)}
   It prints one JSON line: lane_bytes = that line JSON.parse'd, every field exactly as printed, none added, dropped or renamed ({"ok": false, "error": "<the last 300 characters of its stderr>"} when it prints nothing parseable).` : '{"ok": false, "error": "no member has a mobile capture"}.'}
${LANE === 'drawn' || SELF_TESTS.length ? SBX + '\n' : ''}Return {compare_anchor: {ref, exit, n}, compare_mobile: {ref, exit, n}, pins: {fn_changed, fn_missing, clock_P, clock_W, panes_changed, create_pane_ref, create_pane_now, city_changed, city_missing}, anchors: {lists, literals, unresolved}, tool_checks, manifest_exit, street_drift_exit, living_staged_exit, geom: {exit, mismatch}, bands: {exists, h2z_source, h2z_min_z, frozen, dm_cities_at_pick}, lane_bytes, infra_error: "" or the setup failure}.`),
    {label: 'static checks', phase: 'Capture', schema: SCOREB, ...M('mech')})
])
if (!sa || infraOf(sa) || !sb || infraOf(sb)) { const why = !sa ? 'accept scoring agent died twice' : infraOf(sa) ? 'accept scoring: ' + infraOf(sa) : !sb ? 'static check agent died twice' : 'static checks: ' + infraOf(sb); log('scoring failed: ' + why); return result({reason: 'scoring failed: ' + why, window: WIN, gaps}) }

// ---- mechanical gates: scored here, in code; no vote can waive one (plan.md 2.3) ----
const mech = [], codeCands = []
const cand = (title, where, evidence, repro_cmd, fix, unit_hint, severity_guess) => codeCands.push({id: 'C' + (codeCands.length + 1), title, where, evidence, repro_cmd, fix, unit_hint, severity_guess})
const jr = new Map(arr(sa.jobs).filter(x => x && typeof x.id === 'string').map(x => [x.id, x]))
const PIN_KEY = /UG3|UG11|atlas_fn_sha|cityCanvasSha|plan[_-]?shas|geom|clock_tokens/
{
  const missing = ALLU.flatMap(u => [['accept', u.accept], ['mobile_accept', u.mobile_accept]].filter(([k, f]) => f && !ACC(u.id)[k]).map(([, f]) => f))
  if (!jobs.length) mech.push('no accept file of the lane was scored')
  if (missing.length) { mech.push('accept file(s) missing for passed unit(s): ' + missing.join(', ')); cand(`Accept file(s) missing: ${missing.length}`, missing.join(', '), {kind: 'cmd', ref: 'ls ' + missing.join(' ')}, 'ls ' + missing.join(' '), 'restore the centrally authored accept file and its red record', 'new', 'major') }
  const noHist = MU.flatMap(u => [['anchor', u.accept, '{,-before}.anchor.json'], ['mobile', u.mobile_accept, '{,-before}.json']].filter(([k, f]) => f && !(CAPS(u.id)[k] && CAPS(u.id)[k + '_before'])).map(([k, , s]) => `${u.id} (${k} pair docs/anchor/captures/${u.id}${s})`))
  if (noHist.length) mech.push('unit capture pair(s) missing, so the accept file cannot be replayed: ' + noHist.join(', '))
  for (const j of jobs) {
    const r = jr.get(j.id)
    if (!r) { mech.push(`${j.id}: no result returned`); continue }
    if (j.filter_cmd) {
      const x = r.filter
      const tk = arr(x && x.tools_keys), toolsOk = !!x && x.tools === j.tools && (j.tools ? isHex(x.tools_sha256) && x.tools_sha256 === CAPS(j.unit).tools_sha256 : x.tools_sha256 === '' && !tk.length)   // the keys dropped are those of the file preflight hashed
      const ok = lenOk(x) && x.file === j.file && toolsOk && [x.total, x.removed, x.kept].every(v => Number.isInteger(v) && v >= 0) && x.total === x.removed + x.kept && arr(x.removed_keys).length === x.removed && arr(x.removed_keys).every(k => DROPPABLE(k) || tk.includes(k))
      if (!ok) { mech.push(`${j.id}: the AN32/write-vs-expected/tools-key filter of ${j.file} did not relay intact (${x && x.ok === false ? oneLine(x.error).slice(0, 120) : 'len/sum, counts, removed keys or the ' + (j.tools || 'tools') + ' sha'}), so its fresh re-score is unscored`); continue }
    }
    const fl = arr(r.failing), n = r.failing_n
    const intact = Number.isInteger(n) && n >= 0 && fl.length === Math.min(60, n)
    const green = r.exit === 0 && r.pass === true && n === 0
    if (green) continue
    const what = !intact ? `failing list not intact (failing_n ${n}, listed ${fl.length})` : r.pass === true ? `reports pass with ${n} failing key(s)` : `${n} failing key(s)`
    const tag = j.stage === 'history' ? 'on its own unit capture' + (j.kind === 'anchor' && CAPS(j.unit).tools ? ' and ' + toolsRel(j.unit) : '') : `on ${j.kind === 'anchor' ? L.M : 'the fresh atlas capture'} (references rebound to the capture of the member item that ran last; AN32 bounds, write-vs-expected checks and ${toolsRel(j.unit)} keys left out)`
    mech.push(`${j.file} ${tag}: ${what}`)
    const groups = {}
    for (const f of fl) { const g = String(f.key).split('.').slice(0, 2).join('.'); (groups[g] = groups[g] || []).push(f) }
    const gl = Object.entries(groups)
    const sevOf = g => PIN_KEY.test(g) ? 'blocker' : 'major'
    const regress = (j.filter_cmd ? 'T=$(mktemp -d); ' + j.filter_cmd + ' && ' : '') + j.cmd + (arr(r.rebound).length ? ' --ref <each rebound name>=' + j.rebind_to : '')
    if (!gl.length) cand(`${j.file} ${tag}: ${what}`, j.file, {kind: 'cmd', ref: `${EVID_REL} accepts.${j.id}`}, regress, 'make the accept file score cleanly again', j.unit, 'major')
    for (const [g, fs] of gl.slice(0, 3)) cand(`${j.unit} ${j.kind} accept fails ${tag} at ${g}: ${fs.length} key(s)`, g, {kind: 'metric', ref: `${EVID_REL} accepts.${j.id}: ${J(fs.slice(0, 4))}`}, regress,
      j.stage === 'history' ? 'restore the accept file or the unit capture the build scored (a sha-locked record no longer reproduces)' : 'restore the keys to their accepted values, or route a legitimate later change through a declared unit', j.unit, sevOf(g))
    if (gl.length > 3) cand(`${j.unit} ${j.kind} accept fails ${tag} in ${gl.length - 3} further group(s)`, gl.slice(3).map(x => x[0]).join(', ').slice(0, 300), {kind: 'metric', ref: `${EVID_REL} accepts.${j.id}`}, regress, 'restore the failing keys', j.unit, gl.slice(3).some(x => PIN_KEY.test(x[0])) ? 'blocker' : 'major')
  }
  const ca = sb.compare_anchor || {}
  if (ca.n !== 0) { mech.push(`anchor-measure --compare against ${ca.ref || 'the latest item capture'} shows ${ca.n} drifting deterministic key(s)`); cand(`${ca.n} deterministic key(s) drift since ${LATEST_A.id}`, CAPA_REL, {kind: 'cmd', ref: `${EVID_REL} static.compare_anchor`}, `node tools/anchor-measure.js --compare ${ca.ref} ${CAPA_REL}`, 'find the change made outside the build loop (or the non-deterministic probe) and undo it', LATEST_A.id, 'blocker') }
  if (LATEST_M) {   // fresh re-scores leave out AN32 bounds; this pins "no byte or request growth since the last member capture" (each unit's own bound replays in its history job)
    const lb = sb.lane_bytes, ref = 'docs/anchor/captures/' + LATEST_M.id + '.json'
    if (!lenOk(lb) || lb.ref !== ref || lb.now !== CAPM_REL || !lb.leaves || typeof lb.leaves !== 'object') mech.push(`lane byte gate: the leaf relay against ${ref} did not check (${lb && lb.ok === false ? oneLine(lb.error).slice(0, 120) : 'len/sum or paths'})`)
    else {
      const bad = LANE_KEYS.map(k => [k, lb.leaves[k]]).filter(([k, v]) => !Array.isArray(v) || typeof v[0] !== 'number' || typeof v[1] !== 'number' || (k.endsWith('bytes') ? v[1] > v[0] : v[1] !== v[0]))
      const byLeaf = {}
      for (const [k, v] of bad) { const l = k.split('.').slice(2).join('.'); (byLeaf[l] = byLeaf[l] || []).push(k.split('.')[1] + ' ' + (Array.isArray(v) ? v[0] + ' -> ' + v[1] : 'absent')) }
      for (const [l, ps] of Object.entries(byLeaf)) {
        const want = l.endsWith('bytes') ? '<=' : '=='
        mech.push(`lane byte gate: atlas.<profile>.${l} on the fresh capture is not ${want} ${LATEST_M.id}'s (${ps.join(', ')})`)
        cand(`Lane byte gate: ${l} grew since ${LATEST_M.id} on ${ps.length} profile(s)`, `atlas.<profile>.${l}`, {kind: 'metric', ref: `${EVID_REL} static.lane_bytes.leaves: ${ps.slice(0, 5).join(', ')}`}, leavesCmd(ref, CAPM_REL),
          `find the change after ${LATEST_M.id} that moved ${l} and undo it, or route it through a declared unit with its own AN32 bound`, 'new', 'major')
      }
    }
  } else gaps.push('no member unit has a mobile capture: the lane byte gate did not run')
  const pn = sb.pins || {}
  const pinFails = [
    [arr(pn.fn_changed).length || arr(pn.fn_missing).length, `atlas_fn_sha changed for ${arr(pn.fn_changed).concat(arr(pn.fn_missing).map(n => n + ' (missing)')).join(', ')} against ${FIRST_MB.id}-before`],
    [pn.clock_P !== 1 || pn.clock_W !== 2, `atlas clock tokens are ${pn.clock_P} narrow / ${pn.clock_W} wide (want 1 / 2)`],
    [arr(pn.panes_changed).length, `the .leaflet-pane list changed on ${arr(pn.panes_changed).join(', ')}`],
    [pn.create_pane_ref !== pn.create_pane_now, `repo.createPane changed (${oneLine(pn.create_pane_ref).slice(0, 40)} -> ${oneLine(pn.create_pane_now).slice(0, 40)})`],
    [arr(pn.city_changed).length || arr(pn.city_missing).length, `cityCanvasSha ${LANE === 'drawn' ? 'differs from Anchor 6\'s re-cut' : 'changed across the lane'} on ${arr(pn.city_changed).concat(arr(pn.city_missing).map(p => p + ' (missing)')).join(', ')}`]]
  for (const [bad, msg] of pinFails) if (bad) { mech.push('pin: ' + msg); cand('Pin: ' + msg, CAPM_REL, {kind: 'metric', ref: `${EVID_REL} static.pins`}, `node -p "const F=JSON.parse(fs.readFileSync('${CAPM_REL}','utf8'));JSON.stringify([F.repo.atlas_fn_sha,F.repo.clock_tokens&&F.repo.clock_tokens.atlas,F.repo.createPane])"`, 'restore the pinned value; this track never edits a pinned function, the panes or the clock', 'new', 'blocker') }
  const an = sb.anchors || {}
  if (an.lists !== 3 || arr(an.unresolved).length) { mech.push(`other tracks' flag-1 literals: ${an.lists} of 3 lists parsed, ${arr(an.unresolved).length} unresolved`); cand(`Other tracks' anchors: ${arr(an.unresolved).length} flag-1 literal(s) unresolved${an.lists !== 3 ? ', ' + an.lists + ' of 3 lists parsed' : ''}`, arr(an.unresolved).slice(0, 4).join(' | ') || 'ANCHORS lists', {kind: 'cmd', ref: `${EVID_REL} static.anchors`}, 'grep -nF <literal> <path>', 'restore every literal (add, never rename)', 'new', 'blocker') }
  const tc = new Map(arr(sb.tool_checks).map(x => [x.cmd, x.exit]))
  for (const c of checkCmds) if (tc.get(c.cmd) !== 0) { mech.push(`${c.cmd} exits ${tc.has(c.cmd) ? tc.get(c.cmd) : 'nothing (not run)'}`); cand(`${c.cmd} exits ${tc.get(c.cmd)}`, 'tools/' + c.tool + '.js', {kind: 'cmd', ref: `${EVID_REL} static.tool_checks`}, c.cmd + '; echo $?', c.kind === 'self_test' ? 'make the tool\'s --self-test pass again: a contract the lane\'s accept keys rely on broke' : 'regenerate the data the check names with the tool\'s --write, never by hand', 'new', 'major') }
  for (const n of REQ_TOOLS.filter(n => /^anchor-(rings|register|trace)$/.test(n) && !T(n).has_check)) mech.push(`tools/${n}.js offers no --check`)
  if (sb.manifest_exit != null && sb.manifest_exit !== 0) { mech.push(`offline manifest --atlas --check exits ${sb.manifest_exit}`); cand(`offline manifest --atlas --check exits ${sb.manifest_exit}`, 'maps-site/data/offline-manifest.json', {kind: 'cmd', ref: `${EVID_REL} static.manifest_exit`}, 'node tools/build-offline-manifest.js --atlas --check; echo $?', 'regenerate the manifest with node tools/build-offline-manifest.js --atlas after the last served-file edit', LATEST_M ? LATEST_M.id : 'new', 'major') }
  if (sb.street_drift_exit !== 0) { mech.push(`tools/street-drift.js exits ${sb.street_drift_exit}`); cand(`tools/street-drift.js exits ${sb.street_drift_exit}`, 'tools/street-drift.js', {kind: 'cmd', ref: `${EVID_REL} static.street_drift_exit`}, 'node tools/street-drift.js; echo $?', 'restore the anchors or scripts the drift check names', 'new', 'blocker') }
  const surf = String(cap.mobile.profiles || '').split(',').map(x => x.trim())
  const missingProf = PROFILES.filter(p => !surf.includes(p))
  if (missingProf.length) { mech.push('the fresh atlas capture lacks ' + missingProf.join(', ')); cand(`Fresh atlas capture lacks ${missingProf.length} profile(s)`, missingProf.join(', '), {kind: 'metric', ref: `${CAPM_REL} atlas`}, `node -p "Object.keys(JSON.parse(fs.readFileSync('${CAPM_REL}','utf8')).atlas)"`, 'make the capture complete on every profile', 'new', 'major') }
  if (cap.mobile.errors !== 0) { mech.push(`the fresh atlas capture recorded ${cap.mobile.errors} page/console error(s)`); cand(`${cap.mobile.errors} page/console error(s) in the fresh atlas capture`, CAPM_REL, {kind: 'metric', ref: `${CAPM_REL} atlas.<profile>.errors`}, `node -p "const c=JSON.parse(fs.readFileSync('${CAPM_REL}','utf8'));Object.entries(c.atlas).map(([p,v])=>[p,(v.errors||{}).unexplained,v.error])"`, 'remove the cause of every page or console error', 'new', 'major') }
  if (cap.probe_errors.exit !== 0 || cap.probe_errors.count !== 0) { const pe = `anchor-measure --probe errors: exit ${cap.probe_errors.exit}, count ${cap.probe_errors.count}`; mech.push(pe + ' (want exit 0, count 0)'); cand(pe, 'tools/anchor-measure.js --probe errors', {kind: 'cmd', ref: 'node tools/anchor-measure.js --probe errors'}, 'node tools/anchor-measure.js --probe errors; echo $?', cap.probe_errors.exit !== 0 ? 'make the probe run to the end on all five profiles (exit 2 = it broke), then remove the cause of every page or console error' : 'remove the cause of every page or console error', 'new', 'major') }
  if (offFiles.length) { mech.push('the diff touches paths this track never writes: ' + offFiles.join(', ')); cand(`Diff touches ${offFiles.length} forbidden path(s)`, offFiles.join(', '), {kind: 'diff', ref: DIFF + ': ' + offFiles.join(', ')}, `grep -nE '^(\\+\\+\\+ b|--- a)/' ${DIFF}`, 'revert the edits outside the anchor track\'s files', 'new', 'blocker') }
  if (LANE === 'drawn') {
    const g = sb.geom || {}, bd = sb.bands || {}
    if (g.exit !== 0 || g.mismatch !== 0) { mech.push(`geom-live: exit ${g.exit}, ${g.mismatch} town/LOD/chunk sha mismatch(es)`); cand(`geom-live: ${g.mismatch} geometry sha mismatch(es) (exit ${g.exit})`, 'docs/anchor/measure/geom-shas.json, docs/anchor/geom/dm.json', {kind: 'cmd', ref: `${EVID_REL} static.geom`}, 'node tools/anchor-measure.js --probe geom-live', 'make the live geometry reproduce the recorded shas (never re-record to hide a drift)', 'new', 'blocker') }
    const h2zBad = !bd.exists || bd.h2z_source !== 'cityDraw' || typeof bd.h2z_min_z !== 'number' || bd.h2z_min_z < H2Z_MIN
    if (h2zBad) { mech.push(`bands.json: exists ${bd.exists}, h2z_source ${J(bd.h2z_source)}, h2z_min_z ${bd.h2z_min_z} (want "cityDraw" and >= ${H2Z_MIN}, AN26)`); cand('bands.json lacks the AN26 h2z fields', BANDS_REL, {kind: 'metric', ref: `${BANDS_REL} h2z_source, h2z_min_z`}, `node -p "const b=JSON.parse(fs.readFileSync('${BANDS_REL}','utf8'));[b.h2z_source,b.h2z_min_z]"`, 'write h2z_source "cityDraw" and h2z_min_z >= ' + H2Z_MIN + ' through the 7a tool', 'new', 'major') }
    const dmGot = arr(bd.dm_cities_at_pick), dmMiss = DM_CITIES.filter(c => !dmGot.includes(c))
    if (PICK !== null && J(dmGot) !== J(DM_CITIES)) { mech.push(`bands.json "dm" at the recorded s ${PICK} holds ${J(dmGot)}, want ${J(DM_CITIES)}${dmMiss.length ? ' (missing ' + dmMiss.join(', ') + ')' : ''}`); cand(`bands.json has no DM rows at s ${PICK} for ${dmMiss.join(', ') || 'the expected cities alone'}`, BANDS_REL + ' dm', {kind: 'metric', ref: `${EVID_REL} static.bands.dm_cities_at_pick: ${J(dmGot)}`}, `node -p "Object.values(JSON.parse(fs.readFileSync('${BANDS_REL}','utf8')).dm||{}).filter(v=>v&&Math.abs(v.s-${PICK})<1e-9).map(v=>v.city)"`, 'write the DM ladder rows of both DM cities at the recorded s through the 7a tool', 'new', 'major') }
    if (PICK === null) gaps.push('no recorded epeshu_scale_pick: the DM rows at the pick were not checked')
    const rb = entryOf('Mobile rebase · trio cityCanvasSha re-cut (central)')
    if (!rb || !rb.checked) { mech.push('"Mobile rebase · trio cityCanvasSha re-cut (central)" is ' + (rb ? 'unchecked' : 'missing from POLISH.md')); cand('The Mobile rebase line is not checked', 'POLISH.md', {kind: 'cmd', ref: 'grep -n "Mobile rebase · trio cityCanvasSha" POLISH.md'}, 'grep -n "Mobile rebase · trio cityCanvasSha" POLISH.md', 'run the central, mobile-owned re-cut step and check its line', 'new', 'major') }
    if (bd.frozen) gaps.push('bands.json was already frozen before this review')
  }
  if (sb.living_staged_exit !== 0) gaps.push(`node tools/living-drift.js --staged exits ${sb.living_staged_exit} (reported, not scored: the living track owns it)`)
  if (arr(pre.rulings_overrides).length) gaps.push('rulings overrides in force: ' + arr(pre.rulings_overrides).join(', '))
  if (mech.length) log('mechanical gates fail (scored in code): ' + mech.join('; '))
}

const evidence = {date: DATE, item: L.item, lane: LANE, window: WIN, pick: PICK, members: memberView, regression: regItems.map(it => it.item),
  captures: {anchor: {path: CAPA_REL, sha256: cap.anchor.sha256, name: L.M}, mobile: {path: CAPM_REL, sha256: cap.mobile.sha256, profiles: cap.mobile.profiles, errors: cap.mobile.errors}, probe_errors: cap.probe_errors},
  references: {latest_anchor: 'docs/anchor/captures/' + LATEST_A.id + '.anchor.json', latest_mobile: LATEST_M ? 'docs/anchor/captures/' + LATEST_M.id + '.json' : null, pins: 'docs/anchor/captures/' + FIRST_MB.id + '-before.json', city: A6U ? 'docs/anchor/captures/' + A6U.id + '.json' : 'docs/anchor/captures/' + FIRST_MB.id + '-before.json'},
  accepts: Object.fromEntries(jobs.map(j => [j.id, {file: j.file, tools: j.tools || null, filter_cmd: j.filter_cmd || null, cmd: j.cmd, rebind_to: j.rebind_to, ...(jr.get(j.id) || {missing: true})}])), static: sb, mechanical: mech}
const evText = JSON.stringify(evidence, null, 2)
const ev = await crit(P(`Write the review evidence. Create ${REPO}/docs/anchor/review/ if needed and write ${REPO}/${EVID_REL} (overwrite an older one) so that it holds exactly this JSON value, 2-space indented, with a trailing newline (write it with a node script from a temp file, never by retyping it in a shell string):
${evText}
${READBACK}`), {label: 'evidence', phase: 'Capture', schema: FILEREC, ...M('mech')})
const evOk = !!ev && ev.parsed === true && isHex(ev.sha256) && ev.chars === evText.length
if (!evOk) gaps.push('the evidence file could not be confirmed (' + (ev ? 'chars ' + ev.chars + ' vs ' + evText.length : 'agent died') + '): finders read the captures directly')

// ---- the five blind lenses (per lane; the plan's six lens names merged into five) ----
function lensesFor(live) {
  const w4 = live ? a4in : null
  if (LANE === 'registration') return [
    {id: 'L1', key: 'truth', check: 'registration truth', body: () => `Every anchor the lane moved sits on its printed ring at the glyph's measured convention (AN4: ○ and ◉ measured separately, ◉ at ring centre by default); Summarch translated onto its ring with every exact twin moved and (545,80), the Sepos pip and road geometry kept (AN7, AN21); Hordon on its own ◉; Paga, Paril and Drāmūz's marker per AN5; Epēshu's anchor never moved. The R2 swipe and opacity evidence at z7.0, 7.5 and 8.0 (tools-only, AN13) shows the printed ring under each moved town on every DPR class. ${w4 === false ? 'Anchor 4 is not in this lane (Window B or C): Epēshu and Summarch are not registered yet, and their chart misfit is not a defect of this lane.' : 'Window A: one placement record for Epēshu and Summarch (translate and uniform scale only, s from the recorded pick, AN9) read through placedAnchor by the overlay, the wash, POIs, deep links, the fly target, the catchment and the cap (AN10); the seam clip of print land with chart land and the sea-toned fill in pCityWash (AN11).'} Read the numbers from the captures and the instrument; never eyeball a shot for a number the instrument measures.`},
    {id: 'L2', key: 'camera', check: 'camera feel', body: () => 'Anchor 2 (AN8, AN12, AN29): no unrequested zoom change after a pan, a pinch, a fly or an arrival (cam.ease_down and the zoom log under the virtual clock); the cap never drops below the current zoom (owner answer 3, locked); one capAt for worldCityUpdate and every fly, fly targets min(request, capAt(dest)); catchment hysteresis enter 3 / leave 4·footR and off screen, switch only when at least 1·footR nearer; a pending arrival never moves a reader who took over (per-descent token); every #view string at z <= 4 byte-identical, the round trip within 0.5 screen px to z11.5; the print under every zoom the camera allows on every DPR (the base tile cap); the full-screen chart stays in its own frame and Back restores the view; pans, pinches and prewarm still build town plans; no swap mid-fly, an immediate swap at rest.'},
    {id: 'L3', key: 'pins', check: 'determinism and pins', body: () => `atlas_fn_sha of ${PINNED.join(', ')} unchanged; per-town plan-shas per DPR class (all N towns of the newest of docs/anchor/measure/town-set@1a.json, @3c.json and @7a.json (item suffixes, not unit ids) on desktop and iphone13, the 12-town sample on pixel7, landscape and desktop2x) unchanged outside the declared moves; cityCanvasSha unchanged across the lane; atlas clock tokens 1 narrow and 2 wide, with no wall-clock or random value reaching placement or generation; the .leaflet-pane list unchanged (no createPane); every other track's flag-1 literal still resolves (the ANCHORS lists of filigree-1, street-1 and living-1, read live); no edit of index.html (the sim stays out, AN22), .claude/ or docs/{mobile,filigree,street,living}/; tools/street-drift.js exits 0. Check the capture keys rather than trusting a code reading.`},
    {id: 'L4', key: 'identity', check: 'mobile identity and data twins', body: () => 'Every atlas key outside the declared set equals its reference, with identity only outside the tool-derived regions (registered footprints x1.7 plus the old and new glyph rectangles of every alias move); the AN32 byte and request leaves declared concretely on all five profiles and inside their bounds (no wildcard, no leaf declared by hand); the twins alias table moves exact copies only (AN21); the gazetteer regenerated by tools/build-gazetteer.js and the offline manifest by tools/build-offline-manifest.js --atlas after every data edit; the census rows of Anchor 3c (Paril among them) at their measured points and in samples.json; data rows and the maps-site/index.html literal twins agree; a tap on every moved town opens its own card on all five profiles.'},
    {id: 'L5', key: 'voice', check: 'voice and cross-track', body: () => 'Every player-visible string the lane added or changed (titles, aria-labels, cards, notices) is in the chronicle voice, bronze-age Nīmlad and the nine Kembar, never Christian-medieval or software vocabulary: read VOCAB from the line starting "const VOCAB =" in .claude/workflows/filigree-1-research.js and VOCAB_ST as tools/street-drift.js builds it, never retype them; wiki canon names are exempt. Cross-track: the R21 rows close under the Anchor 3 title and no "Filigree data —" title was written (AN14); the four Filigree README section 7 rows cite only literals that resolve; no density-bible edit; no DELIVERED-listed file of another track changed (the root .gitignore included); this lane wrote nothing under docs/mobile/.'}]
  return [
    {id: 'L1', key: 'handoff', check: 'the same town past the hand-off', body: () => `Each generated town's drawn city reproduces its own seeded plan (genCityGeom records the one genCityCanvas call, never an edit or a fork, AN18) with three LODs by zoom (AN27); the hand-off at the source's native zoom on every device with a crossfade of at most 0.25 zoom (AN15); the drawn city paints its own ground and water and the plan and the wash are never faded (AN28); 0.00 atlas px offset at rest and in flight; Epēshu and Summarch drawn from the traced DM charts, placed only through the Anchor 4 record and clipped by its print-land polygon, with the DM ladder at the recorded s${PICK !== null ? ' (' + PICK + ')' : ''}; flies land at z_native - 0.5; a pinch reaches full drawn opacity at z_native + 0.25; with living on, the drawn Epēshu is the street-poster crossfade source (AN26: bands.json h2z_source "cityDraw", h2z_min_z >= ${H2Z_MIN}).${w4 ? ' Anchor 4 ran in Window ' + WIN + ' and is a member of this lane: its record, seam clip and sea fill are in scope.' : ''}`},
    {id: 'L2', key: 'taps', check: 'R4/R7 and the tap resolver', body: () => 'AN17: every drawn tap target registers with the single A-U3 resolver, candidates collapsed per POI identity; named footprints (the 28 canon POIs and the gen.pois footprints) open their card; plain buildings carry ids and a desktop hover outline but take no tap; nothing at rest; no block labels; the frozen 12-town tap sample 100 % with 0 wrong cards and all N towns by the deterministic probe; Tamaron, Sokundo and Kanae on their rings after Anchor 6 open their own cards on all five profiles.'},
    {id: 'L3', key: 'frame', check: 'per-frame counts and delivery bytes', body: () => 'Every swept view within the vertex constants of docs/anchor/measure/budget.json and under V_ceiling_phone 8,500 (AN25), at most 30 paths per view, a per-class bounding-box cull; one canvas layer cityDraw in pCity, a crisp redraw per zoom/move frame in flights and pinches, the transform on zoomanim for at most 250 ms, no SVG city, no createPane, no WebGL, no global preferCanvas (AN16); DM chunk requests within the derived cap and at most 4 in flight, 0 bytes below z_native - 0.25, ?t=VEC_V; first view +0 requests for the generated towns; the AN32 byte leaves declared concretely and inside their bounds; no listener added per open and never removed, no layout read-write thrash per frame. P10 (generation long tasks) is handed to this lens (plan.md 2.6): read its handed_off row in docs/anchor/measure/deferred.json and the generation long-task timing the captures record, as advisory evidence read with the per-frame counts; never run --probe P10 (it writes that row). Counts gate, times advise: a sandbox frame time or a long-task time is never a defect by itself.'},
    {id: 'L4', key: 'pins', check: 'determinism and pins', body: () => `docs/anchor/measure/geom-shas.json (per LOD) and docs/anchor/geom/dm.json reproduce and equal the live app; plan-shas per DPR class unchanged outside Anchor 6's trio; the one cityCanvasSha change is Anchor 6's (declared, handed over in docs/anchor/handoff/cityCanvasSha.json) and the "Mobile rebase · trio cityCanvasSha re-cut (central)" line is checked; atlas_fn_sha of ${PINNED.join(', ')} unchanged (the drawn layer records genCityCanvas by calling it); clock tokens 1 narrow and 2 wide; the .leaflet-pane list unchanged; other tracks' flag-1 literals resolve; no edit of index.html, .claude/ or docs/{mobile,filigree,street,living}/; worldOpacityUpdate and overlayOpacity untouched (Filigree's). Check the capture keys rather than trusting a code reading.`},
    {id: 'L5', key: 'voice', check: 'voice and cross-track', body: () => 'Every player-visible string the lane added or changed (card titles, aria-labels, POI names, notices) is in the chronicle voice, bronze-age Nīmlad and the nine Kembar, never Christian-medieval or software vocabulary: read VOCAB from the line starting "const VOCAB =" in .claude/workflows/filigree-1-research.js and VOCAB_ST as tools/street-drift.js builds it, never retype them; wiki canon names are exempt. Cross-track: the Living hand-off (ATLAS.cityRecord read-only, bands.json with the generated and DM ladders) is complete and frozen only by this review; Anchor 4\'s targets still green on M2; every tripped "Anchor later" row sits above the item plan.md 2.6 names for its class, with the re-run items for every later member that already ran; P15 river crossings are reported to the genCityCanvas owner, never fixed here; this lane wrote nothing under docs/mobile/ or docs/living/.'}]
}
const LENSES = lensesFor(true)
const LENS_IX = id => LENSES.findIndex(x => x.id === id)
const NOT_DEFECTS = NOT_DEFECTS_ALL + ' ' + (LANE === 'registration' ? 'Also: Tamaron, Sokundo and Kanae off their rings (they move in Anchor 6, after the table map, AN6)' + (a4in ? '.' : '; Epēshu and Summarch not yet registered (Anchor 4 runs in Window ' + (WIN || 'B or C') + ').') : 'Also: the trio\'s cityCanvasSha re-cut declared by Anchor 6 and recorded by the Mobile rebase line.')

// ---- Find / Verify ----
const unitList = ALLU.map(u => `${u.id} (${u.item}${u.role === 'regression' ? ', re-scored only' : ''}: ${u.title.slice(0, 120)})`).join('; ')
const FINDER_READS = `Scope: ${L.title} (${LANE} lane${WIN ? ', Anchor 4 placement ' + WIN : ''}), units ${unitList}. Their accept files are docs/anchor/accept/<id>.json and <id>-mobile.json; their captures docs/anchor/captures/<id>[-before][.anchor].json.
${DIFF ? 'The change: the unified diff ' + DIFF + ' (made by the central session from the member units\' WIP commits only, one git diff per commit, never a central, owner or other-track commit; read it, never run git). The tree as it is now has the change applied.' : 'No diff was given: read the member units\' files as they are now and compare each unit\'s before- and after-captures.'}
Measurements: the fresh ${L.M} ${CAPA_REL}, the fresh five-profile atlas capture ${CAPM_REL}, the capture of the member item that ran last (highest state.json items.<item>.seq) docs/anchor/captures/${LATEST_A.id}.anchor.json, the scored evidence ${EVID_REL} (every accept file on its own capture and on the fresh one, compare drift, pins, tool checks).
Rules: docs/anchor/README.md, docs/anchor/plan/plan.md (sections 2.4, 2.6, 2.7 and the member items' sections), docs/anchor/rulings.json, docs/anchor/owner-answers.json (never second-guess them), docs/anchor/units.json (each unit's acceptance bullets), docs/mobile/metrics.md (the accept format; read only).`
function finderPrompt(Lx, round, mine) {
  const capN = round ? FIND_CAP : FIND_CAP0
  return P(`You are one blind finder of the ${L.item} review. Lens: ${Lx.check}. Look only through this lens; other lenses cover the rest. ${BLIND}
${FINDER_READS}
Lens rules: ${Lx.body()}
${SBX} You may run node tools/anchor-measure.js --probe <id> (never S13, S22 or P10, which write docs/anchor/measure/deferred.json; outputs in your temp dir; a probe that takes shots passes --shots-dir ${probeShots(Lx.id)}, inside the git-ignored shots tree) and node tools/mobile-capture.js with every output in your temp dir (add --no-shots unless you need a shot), node scripts and greps; nothing else that writes in the repo.
${NOT_DEFECTS}
Report at most ${capN} finding(s), most severe first. ${round ? 'This is an extra round: report only a defect you have not reported before. Already reported (do not repeat): ' + J(mine) + '.' : ''} A finding is a concrete defect of this lane's change or of its interaction with earlier anchor or other-track work, with evidence a third party can re-run: evidence.kind "metric" (a key path in a named capture or evidence file), "cmd" (a command and what it prints), "diff" (file and line) or "shot" (a shot path); repro_cmd = one read-only command (no git, nothing written in the repo) that shows it. Zero findings is a valid answer.
Return {lens: "${Lx.id}", findings: [{id: "F1", title, where (file:line or metric key), evidence: {kind, ref}, repro_cmd, fix (one sentence), unit_hint (the unit id it belongs to, or "new"), severity_guess: "blocker"|"major"|"minor"|"nit"}]}.`)
}
const claim = f => `Finding ${f.uid} (${f.lens === 'code' ? 'a mechanical check' : 'lens ' + f.lens}): ${oneLine(f.title)}
Where: ${oneLine(f.where)}
Evidence (${f.evidence.kind}): ${oneLine(f.evidence.ref)}
Repro: ${oneLine(f.repro_cmd)}
Scope: ${L.title} (${LANE} lane), units ${ALLU.map(u => u.id).join(', ')}; ${DIFF ? 'the diff ' + DIFF + '; ' : ''}the fresh captures ${CAPA_REL} and ${CAPM_REL}; the evidence ${EVID_REL}; rules docs/anchor/README.md, docs/anchor/plan/plan.md, docs/anchor/rulings.json, docs/anchor/owner-answers.json.`
const reproducePrompt = f => P(`Reproduce one review finding on the current tree, independently. ${claim(f)}
${SBX}
Run the repro command or an equivalent read-only check (a node script, a grep, a mobile-capture.js capture with every output in your temp dir, or an anchor-measure.js probe other than S13, S22 and P10 (they write docs/anchor/measure/deferred.json) with its outputs in your temp dir and, when it takes shots, --shots-dir ${probeShots(f.uid)}). reproduced = true only when you saw the defect yourself; false when the tree does not show it. Return {id: "${f.uid}", reproduced, out (what you ran and saw, <= 600 characters), infra_error: "" or the setup failure that stopped you}.`)
const refutePrompt = f => P(`Try to refute one review finding: argue that it is NOT a defect of this lane. ${claim(f)}
${NOT_DEFECTS}
Also refuted: a misread metric or key, a value an accept file declares, a defect that predates the anchor track (equal in the earliest member's before-capture) and is not made worse, a claim about a file the lane cannot affect. Check the evidence yourself (read the captures, the accept files${DIFF ? ', the diff' : ''}; you may run read-only commands, an anchor-measure.js probe other than S13, S22 and P10 (they write docs/anchor/measure/deferred.json), one that takes shots passing --shots-dir ${probeShots(f.uid + '.refute')}; ${SBX})
refuted = true only with concrete evidence; when the defect stands, refuted = false. Return {id: "${f.uid}", refuted, why (<= 400 characters), infra_error: "" or the setup failure}.`)
const severityPrompt = f => P(`Rate one review finding. ${claim(f)}
Rubric: ${SEV_RUBRIC}
${NOT_DEFECTS}
real = whether, on the evidence as stated and the rules, this is a defect at all (your vote); severity = its rubric class if it is real (your best class otherwise). Read the cited files if you need to; run nothing heavy. Return {id: "${f.uid}", real, severity, why (one sentence)}.`)

const survivors = [], unverified = [], dropped = [], deadLens = new Set(), lensCounts = {}, seen = new Set()
let spent = 5, rounds = 0   // preflight, capture, two scorers, evidence (retries uncounted)
let lensesNow = LENSES
for (let round = 0; ; round++) {
  const tag = round ? ' r' + round : ''
  phase('Find')
  const raw = await parallel(lensesNow.map(Lx => () => crit(finderPrompt(Lx, round, survivors.concat(dropped).filter(f => f.lens === Lx.id).map(f => oneLine(f.title))), {label: `${Lx.id} · ${Lx.key}${tag}`, phase: 'Find', schema: FIND, ...M(FINDER_ROLE)})))
  spent += raw.length
  const candidates = []
  if (round === 0) for (const c of codeCands) {   // a mechanical failure survives without a vote: votes only add findings, never drop or lighten one
    const g = {...c, lens: 'code', uid: 'code.' + c.id}; seen.add(norm(g.title + ' ' + g.where))
    survivors.push({uid: g.uid, lens: 'code', title: oneLine(g.title), where: oneLine(g.where), severity_guess: g.severity_guess, votes: null, evidence: g.evidence, repro_cmd: oneLine(g.repro_cmd), fix: oneLine(g.fix), unit_hint: oneLine(g.unit_hint), severity: g.severity_guess, severity_source: 'code', reproduce_out: '', refute_why: '', severity_why: ''})
  }
  raw.forEach((res, i) => {
    const Lx = lensesNow[i], lc = lensCounts[Lx.id] || (lensCounts[Lx.id] = {found: 0, capped: 0, no_evidence: 0, dupe: 0, survived: 0, refuted: 0, not_real: 0, unverified: 0, died: 0})
    if (!res) { lc.died++; if (round === 0) deadLens.add(Lx.id); log(`agent died (with its retry): ${Lx.id} finder${tag}` + (round === 0 ? ' (a missing lens, never "no findings")' : '')); return }
    const all = arr(res.findings), capN = round ? FIND_CAP : FIND_CAP0
    if (all.length > capN) { lc.capped += all.length - capN; log(`${Lx.id}${tag}: ${all.length - capN} finding(s) past the cap of ${capN} dropped`) }
    all.slice(0, capN).forEach((f, j) => {
      lc.found++
      if (!f || !f.evidence || !oneLine(f.evidence.ref) || !oneLine(f.repro_cmd)) { lc.no_evidence++; return }
      const g = {...f, lens: Lx.id, round, uid: `${Lx.id}.r${round}.${j + 1}`}
      g.key = norm(g.title + ' ' + g.where)
      if (seen.has(g.key)) { lc.dupe++; dropped.push({uid: g.uid, lens: Lx.id, title: oneLine(g.title), why: 'seen'}); return }
      seen.add(g.key); candidates.push(g)
    })
  })
  if (!candidates.length) { log(`round ${round}: no fresh findings (dry)`); break }

  phase('Verify')
  let fresh = candidates
  if (fresh.length > 1) {   // fuzzy pass: removes only a later candidate naming the same defect as an earlier one
    const dd = await agent(P(`Fuzzy duplicate pass, mechanical; judge nothing else and write nothing. Candidates in order: ${J(fresh.map(f => ({id: f.uid, title: oneLine(f.title), where: oneLine(f.where)})))}. A candidate is a duplicate when it names the same defect at the same place as an EARLIER candidate in the list; "of" is that earlier id, copied exactly. Return {dupes: [{id, of}]} ([] when none).`), {label: 'dedup' + tag, phase: 'Verify', schema: DEDUP, ...M('triage')})
    spent++
    if (dd) {
      const ix = new Map(fresh.map((f, i) => [f.uid, i]))
      const gone = new Set(arr(dd.dupes).filter(x => x && ix.has(x.id) && ix.has(x.of) && ix.get(x.of) < ix.get(x.id)).map(x => x.id))
      for (const f of fresh) if (gone.has(f.uid)) { (lensCounts[f.lens] || {}).dupe++; dropped.push({uid: f.uid, lens: f.lens, title: oneLine(f.title), why: 'fuzzy dupe'}) }
      fresh = fresh.filter(f => !gone.has(f.uid))
    } else log('agent died: dedup' + tag + ' (optional; the code-side key already ran)')
  }
  const fits = Math.max(0, Math.floor((VERIFY_BOUND - spent - 4) / 3))
  const rank = f => SEV.indexOf(f.severity_guess || 'minor')
  const verify = fresh.length <= fits ? fresh : fresh.map((f, j) => [f, j]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).slice(0, fits).map(x => x[0])
  for (const f of fresh.filter(f => !verify.includes(f))) { unverified.push({uid: f.uid, lens: f.lens, title: oneLine(f.title), severity_guess: f.severity_guess, why: 'agent bound'}); if (lensCounts[f.lens]) lensCounts[f.lens].unverified++ }
  if (verify.length < fresh.length) gaps.push(`round ${round}: ${fresh.length - verify.length} finding(s) left unverified by the agent bound`)
  const ver = []
  for (let c = 0; c < verify.length; c += VERIFY_CONC) ver.push(...await parallel(verify.slice(c, c + VERIFY_CONC).map(f => () => parallel([   // three independent votes: none sees another's answer
    () => agent(reproducePrompt(f), {label: `${f.uid} · reproduce`, phase: 'Verify', schema: REPRO, ...M('audit')}),
    () => agent(refutePrompt(f), {label: `${f.uid} · refute`, phase: 'Verify', schema: REFUTE, ...M('judge')}),
    () => agent(severityPrompt(f), {label: `${f.uid} · severity`, phase: 'Verify', schema: SEVR, ...M('triage')})]))))
  spent += 3 * verify.length
  const survLenses = new Set()
  verify.forEach((f, i) => {
    const [rep, ref, sev] = arr(ver[i]), lc = lensCounts[f.lens] || {}
    const vote = (x, ok, bad) => !x || infraOf(x) ? null : ok(x) ? true : bad(x) ? false : null
    const votes = {reproduce: vote(rep, x => x.reproduced === true, x => x.reproduced === false), refute: vote(ref, x => x.refuted === false, x => x.refuted === true), severity: vote(sev, x => x.real === true, x => x.real === false)}
    const yes = Object.values(votes).filter(v => v === true).length, no = Object.values(votes).filter(v => v === false).length
    const base = {uid: f.uid, lens: f.lens, title: oneLine(f.title), where: oneLine(f.where), severity_guess: f.severity_guess, votes}
    if (yes >= 2) {
      const severity = sev && !infraOf(sev) && SEV.includes(sev.severity) ? sev.severity : f.severity_guess
      survivors.push({...base, evidence: f.evidence, repro_cmd: oneLine(f.repro_cmd), fix: oneLine(f.fix), unit_hint: oneLine(f.unit_hint), severity, severity_source: sev && SEV.includes(sev.severity) ? 'vote' : 'finder guess',
        reproduce_out: oneLine(rep && rep.out).slice(0, 400), refute_why: oneLine(ref && ref.why).slice(0, 300), severity_why: oneLine(sev && sev.why).slice(0, 300)})
      lc.survived++; survLenses.add(f.lens)
    } else if (no >= 2) {
      dropped.push({...base, why: votes.refute === false ? 'refuted' : votes.reproduce === false ? 'not reproduced' : 'not real', refute_why: oneLine(ref && ref.why).slice(0, 200)})
      if (votes.refute === false) lc.refuted++; else lc.not_real++
    } else {
      const infra = [rep, ref, sev].map(infraOf).filter(Boolean)
      unverified.push({...base, why: infra.length ? 'infra: ' + infra[0].slice(0, 160) : 'votes undecided (a verifier died)'}); lc.unverified++
      log(`unverified: ${f.uid} ${oneLine(f.title)} ${J(votes)}`)
    }
  })
  if (verify.length < fresh.length) { log(`round ${round}: no extra round (the agent bound was reached)`); break }
  if (!survLenses.size) { log(`round ${round}: no lens produced a survivor`); break }
  if (round >= ROUNDS) { if (ROUNDS) gaps.push(`find loop stopped at its cap with survivors from ${[...survLenses].join(', ')}`); break }
  if (lowBudget()) { log('budget: extra round skipped'); gaps.push(`extra round ${round + 1} skipped by the token budget`); break }
  const next = lensesNow.filter(Lx => survLenses.has(Lx.id))
  if (spent + next.length * (1 + 3 * FIND_CAP) + 4 > VERIFY_BOUND) { gaps.push(`extra round ${round + 1} skipped by the agent bound`); break }
  lensesNow = next
  rounds++
}
for (const id of deadLens) gaps.push(`lens ${id} (${LENSES[LENS_IX(id)].key}) died with its retry: a missing lens, never "no findings"`)

// ---- Judge ----
phase('Judge')
let rulings = null
if (survivors.length) {
  const brief = survivors.map(s => ({uid: s.uid, lens: s.lens, title: s.title, where: s.where, evidence: s.evidence, repro_cmd: s.repro_cmd, fix: s.fix, unit_hint: s.unit_hint, severity_vote: s.severity, votes: s.votes, reproduce_out: s.reproduce_out, refute_why: s.refute_why}))
  const jg = await crit(P(`You are the judge of the ${L.item} review (${LANE} lane). These findings survived verification (at least 2 of 3 independent votes: reproduced, not refuted, real) or are mechanical checks scored in code (lens "code": never lighter than their severity_vote). You may not drop one; you rule each.
${J(brief)}
Rubric: ${SEV_RUBRIC}
${NOT_DEFECTS}
Rules: docs/anchor/README.md, docs/anchor/plan/plan.md, docs/anchor/rulings.json, docs/anchor/owner-answers.json (read them; you may read ${DIFF ? 'the diff ' + DIFF + ' and ' : ''}the evidence ${EVID_REL}; run nothing heavy).
For each uid: severity (final class), same_as (the uid of an EARLIER survivor in the list naming the same defect, else ""), why (one sentence), fix (one sentence a fixer can act on), done_when (one measurable sentence: a capture key with its expected value, or a command with its expected output).
Return {rulings: [{uid, severity, same_as, why, fix, done_when}]} with one entry per uid, in the given order.`), {label: 'judge', phase: 'Judge', schema: JUDGE, ...M('judge')})
  spent++
  if (jg) rulings = new Map(arr(jg.rulings).filter(r => r && survivors.some(s => s.uid === r.uid)).map(r => [r.uid, r]))
  else gaps.push('the judge died twice: severities are the verifiers\' votes')
}
const order = new Map(survivors.map((s, i) => [s.uid, i]))
for (const s of survivors) {
  const r = rulings && rulings.get(s.uid)
  const vi = SEV.indexOf(s.severity), floor = SEV[Math.min(vi + 1, SEV.length - 1)]   // the judge may lighten by at most one step
  s.final = r ? (SEV.indexOf(r.severity) > SEV.indexOf(floor) ? floor : r.severity) : s.severity
  if (s.lens === 'code' && SEV.indexOf(s.final) > SEV.indexOf(s.severity_guess)) s.final = s.severity_guess   // a mechanical failure never lightens: its fix item is still generated
  s.judge = r ? {severity: r.severity, why: oneLine(r.why).slice(0, 300)} : null
  if (r && oneLine(r.fix)) s.fix = oneLine(r.fix)
  s.done_when = r ? oneLine(r.done_when) : ''
  const t = r && survivors.find(x => x.uid === r.same_as)   // a merge target must come earlier and be at least as heavy: a lighter target would hide a blocker/major
  s.same_as = t && order.get(t.uid) < order.get(s.uid) && SEV.indexOf(t.final) <= SEV.indexOf(s.final) ? t.uid : ''
}
if (rulings && survivors.some(s => !rulings.has(s.uid))) gaps.push('the judge left ' + survivors.filter(s => !rulings.has(s.uid)).length + ' survivor(s) unruled: their votes stand')

// ---- Record ----
phase('Record')
const heavy = s => s.final === 'blocker' || s.final === 'major'
const BM = survivors.filter(s => heavy(s) && !s.same_as).sort((a, b) => SEV.indexOf(a.final) - SEV.indexOf(b.final) || order.get(a.uid) - order.get(b.uid))
const unverHeavy = unverified.filter(u => u.severity_guess === 'blocker' || u.severity_guess === 'major')
const why = []
if (deadLens.size) why.push('lens(es) missing: ' + [...deadLens].join(', '))
if (BM.length) why.push(BM.length + ' surviving blocker/major finding(s)')
if (unverHeavy.length) why.push(unverHeavy.length + ' blocker/major-guessed finding(s) unverified')
for (const m of mech) why.push(m + '; scored in code, not by votes')
let PASS = !why.length

// fix items: "Anchor N (fix K)" directly above the review, K after the highest fix number already in POLISH (anchor-build's regex allows one digit)
const usedK = E.map(e => e.title.match(new RegExp('^' + L.item + ' \\(fix (\\d)\\)'))).filter(Boolean).map(m => Number(m[1]))
const K0 = usedK.length ? Math.max(...usedK) : 0
const unitById = new Map(ALLU.map(u => [u.id, u]))
const memberFiles = [...new Set(MU.flatMap(u => u.files))]
function fixFiles(s) {
  const toks = oneLine(s.where).split(/[\s,;|]+/).map(t => t.replace(/[:#(].*$/, '')).filter(Boolean)
  const named = memberFiles.filter(p => toks.some(t => t === p || (t.endsWith('/') && p.startsWith(t))))
  const hinted = (unitById.get(s.unit_hint) || {files: []}).files
  const f = [...new Set([...hinted, ...named])].filter(p => !offLane(p))
  return f.length ? {files: f, guessed: false} : {files: ['maps-site/index.html'], guessed: true}
}
const servesFiles = files => files.some(f => f.startsWith('maps-site/') || f === 'index.html' || f === 'server.js' || f === 'sw.js' || f.startsWith('vendor/'))   // anchor-build's servesFiles
const guessedFix = []
const fixable = BM.slice(0, Math.max(0, FIX_MAX - K0))
if (fixable.length < BM.length) gaps.push(`${BM.length - fixable.length} blocker/major finding(s) got no fix item: anchor-build's item regex allows fix numbers up to ${FIX_MAX}; the central session splits or renumbers`)
const fixTitle = s => oneLine(s.title.replace(/\*/g, '').slice(0, 120))   // trimmed after the cut: anchor-drift --hold matches the POLISH title trimmed
const fixUnits = fixable.map((s, i) => {
  const K = K0 + i + 1, id = `${L.prefix}-F${K}`, hint = unitById.get(s.unit_hint), {files, guessed} = fixFiles(s), served = servesFiles(files)
  const hk = hint && (hint.kind === 'app' || hint.kind === 'data') ? hint.kind : null
  const bl = !served ? null : hk ? (hk === 'data' ? 'data' : 'code') : files.some(f => f.startsWith('maps-site/data/') && f !== 'maps-site/data/offline-manifest.json') ? 'data' : 'code'   // plain code or data: a hint's code+fetch or data-summarch bounds name changes the fix does not make; the generated manifest rides with code units
  const kind = hk || (served ? (bl === 'data' ? 'data' : 'app') : (hint ? hint.kind : 'tool'))
  if (guessed) { guessedFix.push(id); gaps.push(`fix unit ${id}: files guessed, the central session assigns them before appending`) }
  return {item: `${L.item} (fix ${K})`, polish_title: `${L.item} (fix ${K}) · ${fixTitle(s)}`, kind, runner: 'anchor-build', depends_on: [], depends_on_window_a: [], depends_on_by_window: {A: [], B: [], C: []}, conditional: false, owner_input: null, rulings: [],
    model: hint && hint.model === 'opus' ? 'opus' : 'sonnet', effort: 'high',
    units: [{id, title: s.title, files, accept: `docs/anchor/accept/${id}.json`, mobile_accept: served ? `docs/anchor/accept/${id}-mobile.json` : null, creates_tool: false, expected_output: null,
      byte_leaves: bl, ...(hint && hint.rings_include ? {rings_include: hint.rings_include} : {}), acceptance: [s.done_when || ('the review finding ' + s.uid + ' no longer reproduces: ' + s.repro_cmd), 'the lane\'s mechanical gates pass on a fresh capture', 'a re-run of the ' + L.item + ' review leaves no blocker or major'], from_review: REV_REL + '#' + s.uid}]}
})
const inserts = fixable.map((s, i) => { const K = K0 + i + 1; return `- [ ] **${L.item} (fix ${K}) · ${fixTitle(s)}** — ${s.fix} (${s.final}; review ${REV_REL} ${s.uid}; unit hint ${s.unit_hint || 'new'}; lane ${LANE}).\n  - Done when: ${s.done_when || 'the finding no longer reproduces: ' + s.repro_cmd}; the lane's mechanical gates pass; a re-run of ${L.item}'s review leaves no blocker or major.\n  - Prerequisites: the central session appends unit ${L.prefix}-F${K} to docs/anchor/units.json and authors its accept and red records. Goes directly above "${L.title}"; runner anchor-build item "${L.item} (fix ${K})".` })

// the lane output, only on a pass: M1 for Filigree 3 slice C, or M2 with bands.json frozen for Living 2
const outputs = []
let bandsRec = null, fzRan = false, fz = null, bandsNote = ''
// a freeze the run does not end on must not reach Living 2: restore the pre-freeze bytes, scored by sha in code
async function revertBands() {
  if (!fzRan) return
  fzRan = false
  const bk = fz && typeof fz.backup === 'string' ? fz.backup : ''
  const bkOk = !!fz && isHex(fz.pre_sha256) && bk.startsWith('/') && PATH_OK.test(bk) && !bk.split('/').includes('..') && fz.pre_frozen === ((sb.bands || {}).frozen === true)   // a retried freeze can back up its own first write
  let rv = null
  if (bkOk) { rv = await crit(P(`Undo the bands.json freeze of this failed ${L.item} run. Copy ${bk} over ${REPO}/${BANDS_REL} byte for byte with cp (no reformatting, no other edit). Then sha256sum ${REPO}/${BANDS_REL}. Return {path: "${BANDS_REL}", sha256}.`), {label: 'revert bands', phase: 'Record', schema: REVERT, ...M('mech')}); spent++ }
  if (rv && rv.sha256 === fz.pre_sha256) { const i = outputs.indexOf(bandsRec); if (i >= 0) outputs.splice(i, 1); bandsRec = null; return }
  bandsNote = `bands.json left frozen by a failed ${L.item} run: restore frozen:false before Living 2 reads it.`
  gaps.push(bandsNote + (bkOk ? ' (the restore did not reproduce the pre-freeze sha256)' : fz ? ' (no usable pre-freeze backup)' : ' (the freeze agent died; whether it wrote is unknown)'))
}
if (PASS) {
  if (LANE === 'drawn') {
    fzRan = true
    fz = await crit(P(`Freeze ${REPO}/${BANDS_REL} for Living 2 (the only edit this review makes to it). First make a mktemp -d directory and cp the file into it byte for byte as bands.pre.json; keep that directory (never remove it); backup = the absolute path of that copy; pre_sha256 = sha256sum of the copy; pre_frozen = the parsed copy's "frozen" === true. Then, with a node script: read and parse ${REPO}/${BANDS_REL}; set exactly these top-level keys and nothing else: "frozen": true, "frozen_by": "${L.item}", "frozen_date": "${DATE}", "frozen_review": "${REV_REL}"; write it back 2-space indented with a trailing newline. keys_changed = the top-level keys whose JSON.stringify value differs between before and after (computed by node). Re-read and parse it. Return {path: "${BANDS_REL}", sha256 (sha256sum after), parsed: true, keys_changed, h2z_source, h2z_min_z, frozen: parsed.frozen === true, backup, pre_sha256, pre_frozen}.`), {label: 'freeze bands', phase: 'Record', schema: FREEZE, ...M('mech')})
    spent++
    const okKeys = ['frozen', 'frozen_by', 'frozen_date', 'frozen_review']
    if (fz && fz.parsed && fz.frozen && isHex(fz.sha256) && arr(fz.keys_changed).every(k => okKeys.includes(k)) && fz.h2z_source === 'cityDraw') { bandsRec = {path: BANDS_REL, sha256: fz.sha256, h2z_source: fz.h2z_source, h2z_min_z: fz.h2z_min_z}; outputs.push(bandsRec) }
    else { PASS = false; why.push('the bands.json freeze could not be confirmed (' + (fz ? 'keys ' + arr(fz.keys_changed).join(',') : 'agent died') + ')') }
  }
  if (PASS) {
    const out = {date: DATE, item: L.item, lane: LANE, window: WIN, pick: PICK, [L.M]: {anchor: {path: CAPA_REL, sha256: cap.anchor.sha256}, atlas: {path: CAPM_REL, sha256: cap.mobile.sha256, profiles: PROFILES}},
      members: memberView, regression: regItems.map(it => it.item), pins: sb.pins, compare: {anchor: sb.compare_anchor, atlas: sb.compare_mobile}, tool_checks: sb.tool_checks, review: REV_REL,
      ...(LANE === 'drawn' ? {geom: sb.geom, bands: bandsRec} : {}),
      note: LANE === 'registration' ? 'M1 serves only this review and Filigree 3 slice C; later items compare against their own before-captures.' : 'M2 is the drawn lane\'s final capture; bands.json is frozen for Living 2 (h2z_source cityDraw, AN26).'}
    const oText = JSON.stringify(out, null, 2)
    const orc = await crit(P(`Write the ${L.item} output. Create the parent directory if needed and write ${REPO}/${L.output} (overwrite an older one) so that it holds exactly this JSON value, 2-space indented, with a trailing newline (write it with a node script from a temp file, never by retyping it in a shell string):
${oText}
${READBACK_NODE}`), {label: 'output', phase: 'Record', schema: FILEREC, ...M('mech')})
    spent++
    if (orc && orc.parsed === true && isHex(orc.sha256) && orc.chars === oText.length) outputs.push({path: L.output, sha256: orc.sha256})
    else { PASS = false; why.push('the lane output ' + L.output + ' could not be confirmed') }
  }
  if (!PASS) await revertBands()
}
const review = {job: JOB, date: DATE, item: L.item, title: L.title, lane: LANE, window: WIN, anchor4_member: a4in, pick: PICK, members: memberView, regression: regItems.map(it => it.item), units: ALLU.map(u => ({id: u.id, item: u.item, role: u.role})),
  pass: PASS, reason: PASS ? 'no surviving blocker or major; every mechanical gate green' : why.join('; '),
  inputs: {units_sha256: pre.units_sha256, diff: DIFF ? {path: DIFF, sha256: pre.diff.sha256, bytes: pre.diff.bytes, files: pre.diff.files} : null,
    captures: evidence.captures, references: evidence.references, evidence: {path: EVID_REL, sha256: evOk ? ev.sha256 : null}, rulings_overrides: arr(pre.rulings_overrides)},
  scoring: {accept_jobs: jobs.length, accept_red: jobs.filter(j => { const r = jr.get(j.id); return !r || !(r.exit === 0 && r.pass === true && r.failing_n === 0) }).map(j => j.id),
    compare_anchor: sb.compare_anchor, compare_atlas: sb.compare_mobile, pins: sb.pins, anchors: sb.anchors, tool_checks: sb.tool_checks, manifest_exit: sb.manifest_exit, street_drift_exit: sb.street_drift_exit,
    page_errors: {atlas: cap.mobile.errors, probe: cap.probe_errors.count}, ...(LANE === 'drawn' ? {geom: sb.geom, bands: sb.bands} : {}), out_of_lane: offFiles, mechanical: mech},
  lenses: Object.fromEntries(LENSES.map(x => [x.id, {lens: x.key, ...M(FINDER_ROLE), ...(lensCounts[x.id] || {died: 1})}])), code_candidates: codeCands.length,
  verify: {reproduce: M('audit'), refute: M('judge'), severity: M('triage'), rule: 'survive on >= 2 of 3 votes'}, judge: M('judge'), rounds, agents: spent + 1,
  blockers_majors: BM.map(s => ({uid: s.uid, severity: s.final, lens: s.lens, title: s.title, where: s.where, fix: s.fix, done_when: s.done_when, unit_hint: s.unit_hint})),
  survivors, unverified, dropped, gaps, outputs, polish_inserts: inserts, fix_units: fixUnits}
const text = JSON.stringify(review, null, 2)
const rec = await crit(P(`Write the review record. Create ${REPO}/docs/anchor/review/ if needed and write ${REPO}/${REV_REL} (overwrite an older one) so that it holds exactly this JSON value, 2-space indented, with a trailing newline (write it with a node script from a temp file, never by retyping it in a shell string):
${text}
${READBACK_NODE}`), {label: 'record', phase: 'Record', schema: FILEREC, ...M('mech')})
const recOk = !!rec && rec.parsed === true && isHex(rec.sha256) && rec.chars === text.length
if (!recOk) gaps.push('the review record could not be confirmed (' + (rec ? 'chars ' + rec.chars + ' vs ' + text.length : 'agent died') + ')')
if (!recOk) await revertBands()
const a4Note = LANE === 'registration' && !WIN && !(a4 && arr(a4.units).length && arr(a4.units).every(u => st(u.id) === 'passed')) ? (PASS && recOk   // AN31: Window A lasts until the slice pass reaches the head, and a failed Anchor 5 stays above it
  ? 'Anchor 5 passed without Anchor 4: a pick recorded from now on is Window B, or C if Anchor 6 reaches the head first; a pick recorded while this run was in flight is Window A and Anchor 9 reviews Anchor 4.'
  : 'Anchor 5 ran without Anchor 4: a pick recorded before Anchor 5 runs again is Window A; Anchor 4 then runs first and the re-run reviews it.') : ''
const staleNote = !recOk && outputs.some(o => o.path === L.output) ? `${L.output} was written by this run but its review record was not confirmed: it is stale; delete it before anything reads it.` : ''
if (staleNote) gaps.push(staleNote)
log(`${L.item}: ${PASS ? 'PASS' : 'FAIL'} · ${BM.length} blocker/major · ${survivors.length - BM.length} other survivor(s) · ${unverified.length} unverified · ${spent + 1} agents`)
return result({status: PASS && recOk ? 'pass' : 'fail', pass: PASS && recOk, reason: !recOk ? 'record not confirmed; ' + review.reason : review.reason, window: WIN, members: memberView,
  blockers_majors: review.blockers_majors, minors: survivors.filter(s => !heavy(s) && !s.same_as).length, unverified: unverified.length,
  review_path: recOk ? REV_REL : null, review_sha256: recOk ? rec.sha256 : null, captures: {anchor: CAPA_REL, atlas: CAPM_REL, shots: [SHOTS_REL + '/', SHOTS_A_REL + '/']}, evidence_path: evOk ? EVID_REL : null,
  outputs, gaps, polish_inserts: inserts, fix_units: fixUnits,
  polish_note: [PASS && recOk ? `Check "${L.title}".` : inserts.length ? `Insert the fix items directly above "${L.title}" in the given order and append the fix_units to docs/anchor/units.json (with their accept and red records)${guessedFix.length ? '; the files of ' + guessedFix.join(', ') + ' were guessed (nothing named them): assign them before appending' : ''}; ${L.item} runs again after them.` : `${L.item} failed without a fix item: read ${REV_REL} gaps and reason.`, bandsNote, staleNote, a4Note].filter(Boolean).join(' '),
  changelog_line: `${L.item} review (${LANE} lane${WIN ? ', Window ' + WIN : ''}): ${PASS ? 'passed' : 'failed'}; ${BM.length} blocker/major, ${survivors.length - BM.length} minor/nit; record ${REV_REL}.`})
