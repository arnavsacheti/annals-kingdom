# Anchoring: integration-first plan (draft)

Planner angle: **integration first** (how the track threads through Mobile, Filigree, Street and Living without
collisions; who owns each artifact; the cleanest sequencing). Date 2026-12-24. Read only from the HEAD export
`/tmp/claude-0/s/848456082722/scratchpad/anchor/head`. Repo facts are cited as `path` + a unique pattern.

Inputs used: `docs/anchor/research-dossier.md` (executive summary, sections 5-8), `docs/anchor/findings.json`
(354 items: 112 survived, 184 disputed, 58 refuted), the companion JSONs (chiefly
`generated-plan-vector-budget.json`, `dm-chart-vector-budget.json`, `anchor-correction-table.json`,
`anchors-off-print.json`), `docs/anchor/owner-answers.json` (all six answers), `docs/research/zoom-anchoring.md`,
`POLISH.md`, `docs/mobile/{README.md,units.json,state.json,owner-answers.json}`, the filigree, street and living READMEs
and rulings, `maps-site/index.html`, `tools/mobile-capture.js`, `.claude/workflows/mobile-build.js`,
`.claude/workflows/filigree-2-plan.js`, `docs/living/design/` and `tools/living-drift.js`.

Finding ids are `findings.json` `items[].id`; status is given as **S** (survived 2/2) or **D** (disputed 1/2). Every
target that rests on a D item is marked *to re-measure*: Anchor 1 re-measures it and the accept file takes the
re-measured value, never the dossier's.

---

## 1. Summary for the owner

**What is wrong.** Nothing in Leaflet drifts. Three things make the map look like it moves when you zoom:

1. **Things are drawn in the wrong place, and zoom magnifies the error.** Many towns are pinned to the first letter of
   their printed name instead of their ring-dot. Summarch is about 20 atlas px off. Hordon sits on Maeges' dot. The two
   charts the DM drew (Epēshu, Summarch) are dropped into a fixed-size box around the town instead of being fitted to
   the printed coast; Epēshu's coast is about 8.5 atlas px off the printed one, which is about 84 screen px at the zoom
   where the chart fades in.
2. **The camera moves by itself.** After you pan, the map lowers its zoom limit and eases you back out by up to three
   levels; a descent that you interrupt teleports you anyway; "Back to the Wide World" can land far to the east.
3. **Timing:** fades and classes that switch a beat late.

**What this plan does, in order.**

- **First, a measuring tool** (Anchor 1). Nothing in today's tools looks at the city zooms. It measures every shift in
  numbers (atlas px, screen px, zoom levels), and re-measures the research's uncertain numbers before any fix is
  scored against them. It also lays the Epēshu options side by side for you.
- **Your one decision: Epēshu's scale.** You said "somewhere in between". After the measuring step you get a table and
  pictures: the coast fit (about 0.6x) and the sim fit (about 1.0x), plus the steps between. You write one number
  between 0.6 and 1.0 into `docs/anchor/owner-answers.json`. Nothing else needs you.
- **Then the cheap fixes:** the camera stays where you leave it (your answer: the zoom limit never drops below where you
  are); towns move onto their rings; Summarch and Hordon move; Epēshu and Summarch are placed by one stored record that
  every part of the map reads, with the overhanging chart edge clipped to the printed coast.
- **After the table map is built** (your answer): Tamaron, Sokundo and Kanae move onto their rings and the phone
  track's city fingerprint is re-cut once.
- **Last, the drawn cities** (your answers): the painted chart and each town's plan stay as the city view; past the
  zoom where they go soft, a crisp drawn city takes over and becomes the layer you click. Epēshu and Summarch are traced
  from the DM's charts; every generated town (136) is drawn from its own seeded plan, the same plan the picture shows,
  so it does not change shape when it takes over. Each drawn city has its own zoom band, fingerprint and phone budget,
  and is placed by the same record as the picture.

**How it stays out of the other work's way.** Everything is staged under `docs/anchor/` until the phone track's two lanes
are closed (Mobile 14). One docs-only line goes to the table-map planner now, so its plan knows about placement. The
fixes land before the table map is planned and built; the fingerprint re-cut and the drawn cities wait for the table
map. The street view never sees any of it, and the living chart is planned against the final city zooms.

---

## 2. The build mechanism

### 2.1 Why two new saved workflows, and not an existing loop

- `mobile-build.js` cannot take these items: its item check refuses any name but a Mobile item
  (`.claude/workflows/mobile-build.js`: `if (typeof ITEM !== 'string' || !/^(Mobile \d{1,2}b?( \(fix \d{1,2}\))?|Fixture`),
  its units file must sit under `docs/mobile/` (`'must be a .json file under docs/mobile/`), and editing it changes the
  mobile `pipeline_sha` (`tools/mobile-capture.js`: `R.pipeline_sha[wf + '/' + f] = sha(rd(wf + '/' + f))`).
- The filigree, street and living loops are job-shaped (research → plan → build → review over a spec); this track is a
  short list of measured fix units with known scope. The **per-unit loop of `mobile-build.js` is the right shape**, so it
  is ported, not reused, exactly as living ported it (`docs/living/README.md` §0: "the `mobile-build.js` per-unit loop
  (accept file authored blind, whole-tree snapshot, scope, measured acceptance, ≤ 2 fixes, restore)").
- One change from that loop, per the mobile lesson (8 runs lost to blind accept authors missing leaves in "equal except
  declared" scoring): **accept files are authored centrally against a real capture before the run**, and identity is
  scored by region masks computed by the tool, never by hand-listed leaves.

### 2.2 What is staged, and how Anchor 0 installs it

Staged now (docs-only, between mobile runs), outside the mobile tree and the `pipeline_sha` key set, exactly the living
pattern (`docs/living/README.md` §1.10 "the four scripts are staged under `design/workflows/` (outside the mobile tree and
the pipeline key set)"):

| staged path | installed to (Anchor 0) | purpose |
|---|---|---|
| `docs/anchor/design/workflows/anchor-build.js` | `.claude/workflows/anchor-build.js` | per-unit build loop |
| `docs/anchor/design/workflows/anchor-review.js` | `.claude/workflows/anchor-review.js` | blind review of a registration or drawn-city block |
| `docs/anchor/design/tools/anchor-drift.js` | `tools/anchor-drift.js` | `--staged` (sha check against DELIVERED), drift checks of the copied helpers against `mobile-build.js`, `--hold` (one JSON line, the hold read) |
| `docs/anchor/design/DELIVERED.json` | stays | sha256 of every staged file |
| `docs/anchor/design/README.md`, `docs/anchor/rulings.json` (AN rulings, `overrides:{}`, `confirmed:[]`), `docs/anchor/accept/` (empty), `docs/anchor/measure/` (empty) | stay | operator's guide, rulings, accept and measure records |

Script names (`anchor-build`, `anchor-review`) never match `^(filigree|street)-\d-`, so they never enter the mobile UG4
anchor regex (`docs/living/README.md` §10: "Its script names never match `^(filigree|street)-\d-` (the UG4 anchor
regex)").

The install window is **the same one Living 0 uses**: `node tools/living-drift.js --install-window` printing
`"open":true` (run, never edited). Anchor 0 and Living 0 are installed **in the same central session, one after the
other**, so the mobile and street baselines re-measure their `pipeline_sha` once, not twice.

### 2.3 `anchor-build.js` (per unit)

Args `{item:"Anchor N", date, mode:'full'|'plan', units?, rerun?}`; units in `docs/anchor/units.json`, state in
`docs/anchor/state.json`. Per unit:

1. **Preflight (code):** the unit's accept file exists, passes `node tools/anchor-measure.js --lint-accept`, and has a
   **red rehearsal record** `docs/anchor/accept/rehearsal/<unit>.json` whose accept sha and capture sha match (see 2.5);
   `owner-answers.json` holds `epeshu_scale_value` in [0.6,1.0] when the unit reads it (Anchor 4); the hold (2.6) is
   clear. A refusal is `held` or `blocked`, never a release.
2. **Snapshot:** `node tools/mobile-tree.js` (run, never edited), whole tree, as mobile-build does.
3. **Implement:** opus/high for camera and layer code, sonnet/medium for data units; writable set = the unit's files.
4. **Scored in code:** the CLAUDE.md syntax check; scope (no write outside the unit's files); **the five pinned function
   sources unchanged in every unit** (`xmur3`, `mulberry32`, `genCityCanvas`, `washMake`, `sampleCityMask`, hashed as
   `tools/mobile-capture.js` does: `for (const n of ['xmur3', 'mulberry32', 'genCityCanvas', 'washMake', 'sampleCityMask'])`);
   the atlas clock-token counts unchanged (`docs/mobile/README.md`: "`maps-site/index.html` stays at 1 (narrow) and 2
   (wide)"); the flag-1 literals still resolve (`function registerCityOverlay`, `function washMake`,
   `function sampleCityMask`, `function genCityCanvas`, `function xmur3`, `var Z_STREET=`, `function worldOpacityUpdate`,
   `window.ATLAS=`; own-atlas:b8 **S**); `node tools/street-drift.js` exits 0, and `node tools/living-drift.js` exits 0
   (with `--staged` while the living scripts are still staged: plain mode exits 2 when no living script is installed).
5. **Measure:** `node tools/anchor-measure.js --accept docs/anchor/accept/<unit>.json` (absolute targets) and, for app
   units, `node tools/mobile-capture.js --atlas --accept docs/anchor/accept/<unit>.mobile.json --ref final` (the
   UG gates and identity of everything the mobile capture sees, which never reaches the city band).
6. **≤ 2 fix rounds** fed the failing keys; then single-lens review (identity, determinism, pins, voice, acceptance) with
   reproduce and refute; **restore** from the snapshot on failure.
7. **Record:** `docs/anchor/state.json` (unit status, capture paths, pins block `{atlas_fn_sha:'unchanged',
   cityCanvasSha:'unchanged'|'re-cut'}`), returned `polish_note`, `polish_inserts`, `changelog_line`.

Tool units (the instrument, the correction tool, the tracer) run through the same loop with `kind:'tool'`: acceptance is
`--self-test`, two runs byte-identical, and the coverage list of probes or rows.

### 2.4 `anchor-review.js`

Used by Anchor 6, 6b and 7v. Mechanical gates fail it in code whatever the votes: the item block's combined acceptance
re-scored on a fresh capture; identity outside city footprints; pins; determinism (two captures equal on every
deterministic key); `pipeline_sha` of other tracks unchanged. Then five blind single-lens finders (registration truth,
camera, identity and pins, phone parity, voice), each finding reproduced and refuted, an opus/high judge; surviving
majors become fix items directly above the review item (`Anchor 6 fix K`). At most 2 cycles.

### 2.5 How it scores: absolute targets, central accept files

- **The instrument** `tools/anchor-measure.js` (written in Anchor 1) requires `tools/mobile-capture.js`'s exported
  functions (`startServer`, `launch`, `openPage`, `loadPlaywright`, `PROFILES`, `pump`, `lintAccept`, `acceptScore`,
  `pngDecode`, `imageDiff`; `module.exports = {tapOutcome, ...}`) and never edits it, as living's instrument does. It
  takes the same global lock file the capture tool uses (`tools/mobile-capture.js`:
  `const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')`), so it never runs beside a mobile capture,
  and never uses port 8544.
- **Keys are absolute and tool-computed**, two kinds: *deterministic* keys (positions, distances, chamfer rms, band
  areas, zoom traces under the virtual clock, hashes, vertex counts) scored exactly; *timing* keys (frame times, long
  tasks) scored as the median of 5 runs against a threshold, never as identity.
- **Accept files are central.** The central session writes `docs/anchor/accept/<unit>.json` from Anchor 1's measure
  record `docs/anchor/measure/M0.json`, using the shared op vocabulary (`tools/mobile-capture.js`:
  `const OPS = ['==', '!=', '<', '<=', '>', '>=', 'between', 'within', 'deep-equals', 'absent']`).
- **Red before:** `anchor-measure --accept <unit> --capture M0 --rehearse` must fail on exactly the unit's target keys
  and pass every identity key; the result (with both shas) goes to `docs/anchor/accept/rehearsal/<unit>.json`. A unit
  without a matching red record is refused. **Green in rehearsal** for data units: the correction or trace tool writes
  its output into a `mktemp -d` copy of the tree and the accept scores green there before the run. Code units cite the
  probe that shows the target is reachable.
- **Identity by mask:** "identity outside city footprints" is computed, not listed: fixed views are shot with every
  city's 1.7×record box masked (the wash extent: `function washMake` `f=1.7`), and the rest must equal the reference
  with 0 differing pixels. The declared keys of a unit are produced by `anchor-measure --declare <unit>` from the
  rehearsal diff, never hand-written.

### 2.6 The hold (computed in code)

`node tools/anchor-drift.js --hold` returns one JSON line; `anchor-build` and `anchor-review` return `held` (no release,
take the next item) while any of these hold:

- a mobile or street tool runs (`tools/(mobile-capture|mobile-tree|street-probe).js`), or any `Mobile N` /
  `Mobile N fix K` item other than Mobile 15 is unchecked (the living rule, `docs/living/README.md` §1.3);
- Filigree 3 is started and unchecked (`docs/filigree/state/3-build.json` exists), or an open
  `Filigree 3 stuck unit` / `Filigree 4 punch c` / `Filigree data —` item exists, except for items queued below
  Filigree 4 once its latest gate passed;
- a Living 3 run is started and unchecked (`docs/living/state/3-build.json` exists).

A live Street 3/4/punch run or a mobile-build Workflow in another session is invisible to the machine (`pgrep` cannot
see agent phases); the central session checks open sessions before starting an Anchor run, as Living 0 does.

### 2.7 Deferred probes

`docs/anchor/measure/deferred.json` maps each probe Anchor 1 cannot settle yet (or settles with a verdict that needs a
later fix) to a verdict and an action. A tripped verdict becomes one POLISH entry `Anchor later · <what>` directly above
Anchor 6 (registration) or Anchor 7v (drawn cities). Initial rows: P12 (retina base dropout above z10.5) → cap the drawn
band at 10.5 on every device; P15 (river crossings) → `Anchor later · rivers into the generated plans`, after
"Living later · trace the rivers" and before Anchor 7g; P10 (generation jank) → `Anchor later · generation off the
gesture path` (no new clock token); R3 (H2z camera mapping) → handed to Living 3z (needs `street=1`); S13 and S22 →
reported to "Sim ↔ atlas continuity" and Street 1 (sim out of scope, ST1).

### 2.8 Who owns each artifact

| artifact | owner | writes it | reads it |
|---|---|---|---|
| per-city registration record (in `maps-site/index.html`, read by `function cityBox(a,w,h)`), print-land rings, seam fill | **Anchor** | Anchor 4 | every placement consumer; Filigree slice C (via the §7 row); Living 3z |
| `data/city-anchors.json` rows, the Summarch literal and its twins, `maps_markers.json` Drāmūz marker | **Anchor** (data) | Anchor 3, 5, 5b | everything; Filigree 2 seeds read their own constants |
| `maps-site/data/gazetteer.json` | generated by `tools/build-gazetteer.js` | regenerated in Anchor 3/5/5b; Filigree 3 regenerates too | maps-site, lexicon |
| `maps-site/data/offline-manifest.json` | Mobile (D7) | regenerated by `node tools/build-offline-manifest.js --atlas`, never hand-edited | Mobile 7 keep-for-table |
| camera and lifecycle code (`worldCityUpdate`, `flyIntoCity`, `ensureArrival`, `exitChart`, `handleHash`) | **Anchor** (nobody owns it today: own-atlas:a3 **D**) | Anchor 2 | Living 3z |
| `genCityCanvas` and the four other pinned functions | Mobile UG3 pins; Filigree 3 slice C is the planned editor (own-atlas:c2 **S**) | **never this track** | Anchor 7g records it, never edits it |
| `cityCanvasSha` reference (`docs/mobile/captures/…`, `docs/mobile/state.json`) | **Mobile** | the central session, once, in Anchor 5b | mobile-capture `--accept` users (Living, mobile script items) |
| drawn-city geometry (`maps-site/data/city-vec/*.json`, `VEC_V`), the drawn-city layer, `ATLAS.cityBand`, `ATLAS.cityGeomSha` | **Anchor** | Anchor 7t, 7d, 7g | Living 3z (band and H2z source) |
| fade ramps, tier classes, appear effect (`function worldOpacityUpdate`) | Filigree (by plan, own-atlas:a2 **D**) | not this track | — |
| sim `cityLabels`, `planStreetsFor` | Street (ST1) / owner-gated LC17-class | not this track | — |

---

## 3. The ordered POLISH items

### 3.0 Where the block sits in the queue

```
… Mobile 5 (in flight: A-U3 passed, A-U4 failed after 4 attempts) … Mobile 8 → Mobile 9 → Mobile 10 … Mobile 14 → Mobile 15 (owner-run)
→ Atlas reduced motion (already queued, same window)
→ ANCHOR 0 · install            ┐ Window A: after Mobile 9 and 14,
→ ANCHOR 1 · instrument         │ before Filigree 2 freezes its views
→ ANCHOR 1o · Epēshu scale (owner checkpoint, non-blocking for 2 and 3)
→ ANCHOR 2 · camera             │
→ ANCHOR 3 · rings              │
→ ANCHOR 4 · the record         ┘ (held until 1o is answered; must land before Filigree 3)
→ ANCHOR 4r · real device (owner-run, non-blocking)
→ Filigree 2 → Street 1 → Street 2 → … → Sim ↔ atlas continuity → Census second pass
→ ANCHOR 5 · census rows → ANCHOR 6 · registration review
→ Mobile · Filigree 3 phone slice pass → Filigree 3 → Mobile · Filigree 4 phone gate → Filigree 4
→ ANCHOR 5b · the trio and the one re-cut → ANCHOR 6b · delta review
→ Mobile later … → Street 3 → Street 4 → … Street battle sheet
→ ANCHOR 7a · measure the drawn band → 7t · tracer → 7d · DM cities → 7g · every town → 7v · review → 7r (owner-run)
→ ### The living chart: Living 0 (installed earlier with Anchor 0) → sea mask → Living 1 … 4 → 3z → 4z
```

Anchor 0r (the reuse-map row) is not in this chain: it lands **now**, docs-only, between mobile runs.

Why this order (integration evidence):

- **Mobile first.** `tools/`, `maps-site/` and `.claude/` are inside the mobile whole-tree snapshot
  (`.claude/workflows/mobile-build.js`: `the whole tree (index.html, maps-site/, tools/, .claude/, server.js, vendor/)`),
  and a new `.claude/workflows/*.js` is pipeline drift (UG11). Mobile 9 records the atlas sha as Filigree 2's baseline
  (units.json G9: "maps-site/index.html sha recorded in state.json as the Filigree 2 baseline").
- **Before Filigree 2.** Filigree 2 freezes its gate views from seeds that include Epēshu's city sheet
  (`.claude/workflows/filigree-2-plan.js`: `{id: 'V6', sheet: 'city', x: 1236.1, y: 1415`) and base crops; landing
  registration first keeps those frozen fixtures valid (own-atlas:q3 **S**). The §7 row reaches the spec only if it lands
  before Filigree 2 runs (own-atlas:v2 **S**; v5 **S**: no Filigree 2 section owns placement).
- **Never inside Filigree 3**, which holds both app files and builds only sheet-spec units (own-atlas:q4 **S**).
- **The trio after Filigree 4** (owner answer 5). Filigree 2 hard-codes Sokundo's HEAD anchor as a masked view
  (`{id: 'V4', sheet: 'region', x: 1477.7, y: 1444.2, mask: 'Sokundo'`), and Filigree 3's hand test covers towns with
  discs at those views, so moving Sokundo before the table map would walk the town out from under its mask.
- **Drawn cities after the street view and before Living 1.** They are new features; the street view is an earlier
  request and never reads `maps-site/` except to check it is unchanged across each Street 3 run (GS.8,
  `docs/street/README.md`: "`maps-site/**` + `docs/filigree/**` hash to the same tree digest after every build run").
  Living 1 freezes LV1-LV9 on the finished atlas (`docs/living/README.md`: `| LV6 | Epēshu at the zoom-through threshold |`)
  and Living 3z crossfades "the city overlay" into the street poster (`POLISH.md` Living 3z); landing the drawn cities
  first means living is designed against the final city band, with no re-freeze. A parallel session may run 7a-7g
  earlier (after 6b), never beside a Street 3/4/punch run.

---

### Anchor 0r · The reuse-map row for Filigree 2 (docs-only, central, now)

- **Scope:** one row in `docs/filigree/README.md` § "7. Reuse map" (the live-read route: `.claude/workflows/filigree-2-plan.js`
  `const REUSE = DOCS + '/README.md § "7. Reuse map"'`), plus `docs/anchor/` staging (§2.2) in the same docs commit.
  Row text (need → reuse → anchor): "city placement and registration → one per-city record read through `cityBox` by
  overlay bounds, POI halos, deep-link targets, wash, zoom cap and the drawn city; Epēshu translate + uniform scale
  (owner picks 0.6-1.0 after Anchor 1), Summarch translate-only, generated plans on the default box; slice C paints
  through the record and clips relief to the print mask (gap-coasts:tc-6 **S**); `genCityCanvas` edits keep buildings,
  streets and park voids as path/rect draws (Anchor 7g records them as geometry) and texture as image ops; Epēshu's
  anchor (F10, V6) and Sokundo's (V4) do not move before Filigree 4 → `function cityBox`, the Anchor block in POLISH.md".
  A second row hands **presentation timing** (tier classes flipping on zoomend only, shift:tier-classes-zoomend-only
  **S**; opacity steps on animated zoom, shift:opacity-steps-on-animated-zoom **D**) to slice A/D's appear-effect unit.
- **Why:** own-atlas:v2 **S**, own-atlas:v5 **S**, own-atlas:v1 **S** (no bible edit, which would force a Filigree 1
  re-integration), refuted gap-consumers:C1 (POLISH-only items never reach the spec).
- **depends_on:** none. **Gates:** docs-only; `node tools/street-drift.js` and `node tools/living-drift.js --staged` exit 0;
  `docs/filigree/density-bible.json` sha unchanged; no POLISH title starting `Filigree data —` (it would hold Street 3,
  ST15).
- **UG3/cityCanvasSha:** none (no app file). **Owner gate:** none. **Queue:** now, between mobile runs; before Filigree 2.

### Anchor 0 · Install the anchor workflows (central)

- **Scope:** `node tools/living-drift.js --install-window` prints `"open":true`; copy the two staged scripts to
  `.claude/workflows/` and `docs/anchor/design/tools/anchor-drift.js` to `tools/`; sha256 of each pair equals
  `docs/anchor/design/DELIVERED.json`; remove the staged copies; `node tools/anchor-drift.js` exit 0; each workflow's
  `mode:'plan'` preview returns `reason:'plan'`. Own commit `anchor: install the anchor workflows (Anchor 0)`, absorbed by
  the next cut (feature branch: `docs/mobile/owner-answers.json` `"releases": "keep work on the feature branch; versioned cuts happen at merge"`).
- **Why:** the UG11 install window (`docs/living/README.md` §1.10); own-atlas:q1 **S**.
- **depends_on:** Mobile 9 and Mobile 14 checked, no `Mobile 9 fix K` / `Mobile 14 fix K` open; Anchor 0r delivered.
- **Gates/targets:** every `.claude/workflows/{filigree,street,mobile}-*.js` sha unchanged; `node tools/street-drift.js`
  exit 0; run in the same central session as Living 0 (one `pipeline_sha` re-measure for mobile and street).
- **UG3/cityCanvasSha:** none. **Owner gate:** none (central executor). **Queue:** after "Atlas reduced motion", before
  Filigree 2; beside Living 0.

### Anchor 1 · The instrument: measure the city band, re-measure the disputed numbers (USER REQUEST, tool)

- **Scope:** `tools/anchor-measure.js` (new) and its records under `docs/anchor/measure/`; nothing in `maps-site/`.
  Units:
  - **1a camera and lifecycle probes** under the virtual clock, desktop and iphone13 (pixel7 where named): P0 setup,
    P1 ease-down after a pan, P2 synthetic-to-melded swap, P5 Hordon/Maeges cold, P6 exitChart, P7 mid-fly mask
    callback, P8 arrival hijack, P9 `#view` boot cap, R1 Leaflet rounding at rest and per rAF; plus a 12-pan sweep
    (every city kind, open sea, frame edge) for unrequested zoom change and catchment pops; and the fly entry points
    (`flyToMarker`, `goWaypoint`, `flyTo(x,y,t)`, `flyIntoCity`, `handleHash`) for second-stage zoom.
  - **1b registration probes:** P4 crossfade residuals (coast and road chamfer rms/max in screen px, divided by
    2^(z−4) for atlas px) at z7.1/7.3/7.5/7.8 and at each city's cap, for Epēshu, Summarch (ring and literal), Sokundo,
    Damoklir; R2 swipe audit (tools-only); P13 seam bands; P14 percent clip-path on the overlay `<img>` (WebKit, Blink,
    1x desktop) with per-rAF tracking; P16 fill tone; P18 DPR crispness; P19 era invariance; P15 river crossings for the
    18 river cities; P12 retina base dropout; G0-3 `cityCanvasSha` by point convention for the trio (measured in a
    `mktemp -d` copy, the hash of the repo untouched); S13 sim fingerprint under a `cityLabels` shift (copy only); S22
    atlas gates against sim `s.entries` (report only).
  - **1c the correction tool, dry-run only:** `tools/anchor-correct.js` derives every anchor target from the printed
    rings (ring detector on the z5 tiles, by-name exception table, no distance-only snap), re-measures `sea.side` /
    `sea.distPx` per moved row, builds the **twins alias table** (route pips, faction seats, road vertices copied from a
    town's old coordinate), and computes per row whether the move changes a trio approach set. Output
    `docs/anchor/measure/corrections.json`; it writes into a `mktemp -d` tree only (the green rehearsal of Anchor 3).
  - **1d the Epēshu options:** for s ∈ {0.6, 0.7, 0.8, 0.9, 1.0}, the best centre shift (sweep +0 to +8 E, ±4 N/S),
    coast chamfer rms/max (atlas px), both seam band areas (atlas px²), sim label rms-radius ratio, POI displacement
    from today, resulting cap `4+log2(3072/(52·s))` and drawn-band start; side-by-side shots at z7.3 and at the cap.
    Output `docs/anchor/measure/epeshu-options.{json,md}` and `docs/anchor/measure/shots/epeshu-*.png`.
  - **1e the baseline M0:** one capture of every key above on HEAD, twice; deterministic keys equal across the two runs.
- **Why (settles or re-measures):** shift:maxzoom-ease-down **S** (dz 1.885-3.0), refs:C3 **S**; *to re-measure*:
  shift:setminmax-zoom-race **D** (1113 atlas px), shift:ensurearrival-hijack **D** (~4.7 levels),
  shift:hard-arrival-setview **D**, shift:view-hash-lossy **D** (decides O1), shift:midfly-mask-callback **D**,
  shift:synthetic-to-melded-swap **D** (up to 132°), shift:catchment-swap-pop **D**, shift:flyto-unclamped-target **D**,
  shift:pinch-bounce-late-instantiation **D**, shift:canon-art-fit-by-box **D** (8.48 rms Epēshu; 27.8 Summarch ties),
  shift:crossfade-double-image **D**, refs:C1 **D** and vlod:VL10 **S** (rounding ≤ 1 px), gap-G0:G0-2 **D**
  (Sokundo/Kanae rings), gap-G0:G0-18 **D** (soft from z8.3 at DPR 3), gap-G8:G8-1/G8-4/G8-8/G8-9 **D** (clip and fill
  feasibility), gap-anchor:C2 **D**, gap-anchor:C5 **D** (living sea-mask pass set), gap-anchor:C6 **D** and C7 **D**
  (approach sets, twins), gap-print:vop-01 **D** (Sun Road 31.3 px), own-sim:S13 **D**, own-sim:S22 **D**,
  shift:retina-base-dropout **D**; survived inputs it reproduces: gap-coasts:tc-4 **S** (0.6x+3E 3.58 rms),
  gap-G0:G0-12 **S** (91.9 / 74.4 px²), gap-G0:G0-3 **S**, gap-G0:G0-1 **S** (45/2/4), gap-G0:G0-7 **S**.
- **depends_on:** Anchor 0. A-U3's tap resolver has passed (state.json: `A-U3 passed`); the probes need nothing else.
- **Gates and absolute targets (tool, self-scored):** `--self-test` passes; two full runs byte-identical on every
  deterministic key; every probe id in the list above has a record (`missing:[]`); every deferred probe has a row in
  `deferred.json`; `maps-site/index.html`, `index.html` and `data/*` shas unchanged by the run; no write outside
  `tools/anchor-*.js` and `docs/anchor/measure/`; lock held during browser work, port ≠ 8544.
- **UG3/cityCanvasSha:** none in the repo (G0-3 hashes are computed in a throwaway copy and recorded as data).
- **Owner gate:** none. **Queue:** after Anchor 0; before Filigree 2; never beside a mobile capture (lock) or a Street 3
  run.

### Anchor 1o · Epēshu's scale (OWNER CHECKPOINT)

- **Scope:** the owner reads `docs/anchor/measure/epeshu-options.md` (the coast fit near 0.6x and the sim fit near 1.0x
  side by side, with the steps between) and records one number in `docs/anchor/owner-answers.json`:
  `"epeshu_scale_value": <0.6..1.0>, "answered_3": "YYYY-MM-DD"`. Owner-run; a polish run that reaches it leaves it
  unchecked and takes the next item.
- **Why:** owner answer `epeshu_scale` ("the owner picks a scale inside 0.6-1.0x then"); gap-G0:G0-15 **D**;
  gap-coasts:tc-4 **S**; ties:Epēshu **S** (0 strict ties, so a policy choice).
- **depends_on:** Anchor 1 (unit 1d). **Gates:** Anchor 4's preflight refuses a value outside [0.6,1.0] or a missing one
  (`held`). The centre shift is then the measured best for that scale (AN8), not a second question.
- **Owner gate:** **yes, the only one.** It blocks Anchor 4 only, never Anchor 2, 3 or 5. **Queue:** right after Anchor 1.

### Anchor 2 · The camera stays where the reader leaves it (USER REQUEST)

- **Scope (`maps-site/index.html` only):**
  - one helper `capAt(x,y)` (the ceiling at an atlas point, from the record and the catchment) used by
    `worldCityUpdate` and every fly; the cap **never drops below the current zoom**: the line
    `if(Math.abs(map.getMaxZoom()-allowed)>0.001)map.setMaxZoom(allowed); // Leaflet eases down` becomes
    `allowed=max(allowed, getZoom())` before the compare (owner answer `auto_zoom_out`);
  - catchment hysteresis: enter at 3 footprint radii (today's `bd<=3*footR(ba.kind)`), leave at a wider radius chosen
    from the 1a sweep (default 3.5);
  - a per-descent arrival token: `ensureArrival` does nothing once a user gesture (drag, wheel, touch, key) has moved
    the map after the descent started;
  - the synthetic-to-melded hot-swap and the mid-fly mask callback defer to `moveend` (no swap mid-fly);
  - `exitChart`: restore the saved centre and zoom after the queued min/max-zoom animation, landing exactly;
  - `#view`: `handleHash` runs before the first cap pass, and the writer keeps one decimal
    (today `setHash('#view='+c.x.toFixed(0)+','+c.y.toFixed(0)+','+map.getZoom().toFixed(2))`);
  - every fly entry point requests `min(request, capAt(dest))`.
  The prewarm line `(window.requestIdleCallback||function(f){setTimeout(f,180);})` stays byte-identical (it is the
  atlas's second wide clock token).
- **Why:** shift:maxzoom-ease-down **S**, refs:C3 **S**, own-atlas:a3 **D**; shift:catchment-swap-pop **D**;
  shift:ensurearrival-hijack **D**; shift:hard-arrival-setview **D**; shift:synthetic-to-melded-swap **D**;
  shift:midfly-mask-callback **D**; shift:setminmax-zoom-race **D**; shift:view-hash-lossy **D**;
  shift:flyto-unclamped-target **D**; shift:ceiling-by-centre-not-cursor **D**; shift:eager-overlay-swap-on-fly **D**;
  OQ13 settled by the owner.
- **depends_on:** Anchor 1 (targets). Independent of 1o.
- **Absolute targets (anchor-measure, desktop + iphone13, virtual clock):**
  - after each of the 12 sweep pans and the P1 Kanae pan (+1800 px) and Epēshu drag into sea: |Δzoom| ≤ 0.001 over 3 s
    with no input (today dz ≈ 2.3 Kanae, 1.885 Epēshu; *to re-measure*), and `getMaxZoom() ≥ getZoom() − 0.001` at
    every zoomend/moveend;
  - P8: 0 programmatic view changes after the synthetic drag at t = 300 ms (today one teleport, *to re-measure*);
  - P6: exitChart centre error ≤ 1 atlas px and zoom error ≤ 0.01 (today ~1113 px, *to re-measure*); a following
    `ATLAS.fly('Kanae')` lands within 0.5 zoom of its target;
  - P9: landed zoom = min(request, capAt) ± 0.01 and centre error ≤ 0.1 atlas px for the three links;
  - P2/P7: the count of `.leaflet-pCity-pane img` never 0 in any rAF frame with z ≥ 6.8 during a descent; POI
    displacement between fly start and landing ≤ 0.5 atlas px;
  - every fly entry point: second-stage zoom change after `moveend` = 0;
  - catchment: in the sweep, no overlay whose box intersects the viewport is removed in one frame (opacity drop ≤ 0.25
    per frame);
  - identity: 0 differing px outside city footprints on the fixed views; the mobile `--accept` (ref final) passes with
    `declared_change_keys` from `anchor-measure --declare` (expected: only `#view` hash text, if the capture records it).
- **UG3/cityCanvasSha:** pinned sources unchanged; `cityCanvasSha` unchanged on all five profiles (descent targets for
  the trio are their anchors, so `capAt` equals today's cap; the deferred swap still ends on the melded plan before the
  capture's settle). Declared in the unit record as `{atlas_fn_sha:'unchanged', cityCanvasSha:'unchanged'}`; clock tokens
  1/2 unchanged.
- **Owner gate:** none (OQ13 answered). **Queue:** after Anchor 1, before Filigree 2.

### Anchor 3 · Rings, not labels: anchors, Summarch, Hordon (USER REQUEST, data)

- **Scope (data, through `tools/anchor-correct.js` run for real):** `maps-site/data/city-anchors.json` rows for every
  `move` verdict that is marker-backed and unambiguous; the meshedWorldInit literal
  `CITY_ANCHORS['Summarch']={atlasX:523,atlasY:58` moved by translation only to its ring (FOOT_R 14, north-up), with its
  twins (the `factions.json` Allhammers seat, `party.json`, the `party-route.json` (523,58) waypoint; the second visit at
  (545,80) kept); Hordon to its own double ring (1124,1690) under the convention; Drāmūz's marker moved onto its ring
  (anchor kept); the twins alias table applied; `sea.side`/`sea.distPx` re-measured for moved rows; gazetteer
  regenerated by `node tools/build-gazetteer.js`; the offline manifest regenerated and checked.
  **Excluded:** Tamaron, Sokundo, Kanae (Anchor 5b); the label-snapped rows that need the census (Ishin, Pish,
  Ītor Hāspira, Paril, Ūmak-nūs-Ion → Anchor 5); any twin whose move changes a trio approach set (→ 5b; e.g. the Sun Road
  vertices near Tamaron, gap-anchor:C7 **D**); the keeps with explicit `offDot` reasons (Sjefenhold, Kolens, Penthelon;
  AN4, AN6).
- **Why:** shift:anchor-on-label **S**; shift:summarch-anchor-literal **S**; ties:Summarch **S** (translation
  (+18.75,−8.25)); shift:hordon-maeges-duplicate **S**; gap-G0:G0-1 **S** (45 move / 2 keep / 4 owner calls);
  gap-anchor:C1/C2 **D**; gap-anchor:C3 **S** (Penthelon drowns); shift:route-faction-coords-off-town **D**;
  gap-consumers:C11 **D** (anchor-only names need the gazetteer regenerated). Filigree R21 lists the Drāmūz marker and the
  Hordon/Maeges anchor as data items queued above the job they block; landing them here removes those items.
- **depends_on:** Anchor 1 (corrections.json, the convention ruling AN2 defaulted).
- **Absolute targets:** every moved row within 0.5 atlas px of its ring point under the convention (ring −(1,1));
  Summarch at its ring point ± 0.5 and every twin moved by the same vector ± 0.01; Hordon within 0.5 atlas px of the convention point of its own
  double ring at (1124,1690); `nearestCity` at Maeges' dot returns Maeges; P5 on Maeges: no zoom change > 0.2 after arrival
  (*to re-measure*: today a 2.33 dz yank); anchors more than 3 px from a ring = exactly the declared list (keeps,
  defaulted owner calls, census rows, trio); `node tools/build-gazetteer.js` output equals the committed file on rerun;
  `node tools/build-offline-manifest.js --atlas --check` exit 0; the living sea-mask rule (approximated by the tool)
  pass count recorded (report only; today 14 of 38 at the anchor, *to re-measure*); identity outside the moved cities'
  footprints; filigree fixture hexes F01-F12 class sets unchanged (`node tools/filigree-dem.js --bbox`, report).
- **UG3/cityCanvasSha:** pinned sources untouched; **`cityCanvasSha` unchanged on all five profiles** by construction
  (trio rows and trio-affecting twins excluded; the tool recomputes trio approach sets before and after and they must
  be identical). Declared `{atlas_fn_sha:'unchanged', cityCanvasSha:'unchanged'}`.
- **Owner gate:** none; OQ1-OQ4 and OQ7 defaulted (AN2-AN7), overridable in `docs/anchor/rulings.json`.
  **Queue:** after Anchor 2, before Filigree 2.

### Anchor 4 · One record: Epēshu and Summarch registered (USER REQUEST)

- **Scope (`maps-site/index.html`, plus a small data block):** a per-city record `{tx, ty, s}` (atlas px translation,
  uniform scale) for the two canon overlays, read **inside `cityBox`** (not pinned; own-atlas:b5 **S**) so overlay bounds,
  `buildWorldPOIs`, `worldPOICoord` (deep links and `flyIntoCity`), `washMake`'s output bounds, `cityMaxZ` (which repeats
  the box maths and must read the record too), `capAt` and later the drawn layer all follow one record; generated plans
  keep the default box (their placement lives inside pinned code). Epēshu: `s = epeshu_scale_value`, translation = the
  measured best for that scale. Summarch: translate-only (its anchor move in Anchor 3), `s = 1`.
  Seam: a stored print-land ring per canon city (generated offline by `tools/anchor-correct.js --rings`), applied as a
  percent `clip-path: polygon(...)` on the overlay `<img>` (no new raster, no `art/` file), and a sea-toned fill as an
  `L.imageOverlay` with `{pane:'pCityWash', zIndex:2}` (no `createPane`). Also the halo offset fix
  (`.poi-mk` 26 px against the divIcon's 22 px box).
- **Why:** shift:canon-art-fit-by-box **D**; refs:C2 **S**; ties:Epēshu **S**; ties:Summarch **S**;
  gap-consumers:C9 **S** (an override on bounds alone splits art from halos); shift:canon-hard-edge-seam **S**;
  gap-G0:G0-11 **S** (no warp: no net gain); gap-G0:G0-12 **S**; gap-G8:G8-5 **S** (fill pane and zIndex);
  gap-G8:G8-1/G8-4/G8-8/G8-9 **D**; gap-G0:G0-17 **S** (the cap follows the registered size);
  shift:poi-halo-2px-offset **S**; refs:C9 **S** (a vector placed through the box misaligns the same).
- **depends_on:** Anchor 1o answered; Anchor 3 (Summarch's ring).
- **Absolute targets (z7.3 and the record's cap; desktop, desktop2x, iphone13):**
  - Epēshu coast chamfer rms (chart coast to print coast) ≤ the 1d value for the chosen scale + 0.1 atlas px (0.6x:
    3.58 rms / 6.66 max is the survived reference; other scales *to re-measure* in 1d);
  - Summarch: ring point within 0.5 atlas px of the record centre; SSE road bearing within 5° of the print (31.5 vs 36°
    today, ties:Summarch **S**);
  - seam: visible chart land over print sea ≤ 1 atlas px² and (AN10) chart sea over print land ≤ 1 atlas px² at both
    zooms (static 91.9 / 74.4 px² today at 0.6x, gap-G0:G0-12 **S**); no hairline at the clip edge (0 px of overlay
    colour outside the clip at device px); the clip edge tracks the print coast within 1 screen px in every rAF frame of
    a button zoom, a pinch and `ATLAS.descend('Epēshu')`;
  - fill tone ΔE76 ≤ 5 against the print sea mean [159,152,117] (wash today 14.1, gap-G8:G8-4 **D**, *to re-measure*),
    also after a forced wash refresh;
  - one record, every reader: overlay bounds, each of the 19 + 9 POI halos, `worldPOICoord`, the wash centre and the cap
    equal the record's values within 0.01 atlas px; `#chart=Epēshu&poi=n` lands within 1 atlas px of the record point;
    halo offset 0 CSS px (today +2,+2);
  - P19: overlay, clip and POIs move 0 px across the three eras;
  - timing: fly p95 frame time with the clip ≤ without + 2 ms (median of 5, pixel7 4x throttle);
  - identity outside the two canon footprints (1.7× record box): 0 differing px; mobile `--accept` (ref final) passes.
- **UG3/cityCanvasSha:** unchanged (canon overlays are not hashed; `washMake` source untouched; the record enters only
  through `cityBox`). `TILES_V` unchanged (no raster bytes). The `registerCityOverlay` literals stay byte-identical
  (Mobile 6's A-U11 acceptance requires it: units.json A-U11 "registerCityOverlay literal kept").
- **Owner gate:** reads the 1o answer; no new choice. **Queue:** after Anchor 3, before Filigree 2 if 1o is answered
  in time; otherwise held and landed before "Mobile · Filigree 3 phone slice pass" (Filigree 2's V6 seed is the anchor,
  which does not move, so its frozen view stays valid; only its base crop content changes and is noted to Filigree).
  If it misses Filigree 3 too, it lands after Filigree 4 (Window B) with one documented re-shoot of slice C's city gate.

### Anchor 4r · Registration on real phones (OWNER-RUN, non-blocking)

- **Scope:** on an iPhone (Safari) and an Android phone: Epēshu and Summarch at z7.3 and at the cap, the clip edge during
  a pinch, the fill tone, the camera never easing out after a pan. Results in `docs/anchor/devices.json`; findings go
  directly above Anchor 6.
- **Why:** P14 and G8-9 (**D**) are emulation-only. **depends_on:** Anchor 4. **Owner gate:** none (a check, not a
  choice); a polish run leaves it unchecked and takes the next item. **Queue:** after Anchor 4.

### Anchor 5 · The census rows (USER REQUEST, data)

- **Scope:** the label-snapped anchor rows that depend on the census (Ishin, Pish, Ītor Hāspira, Paril, and
  Ūmak-nūs-Ion as an alias of Iimak-nūs-Ion, AN6), plus any anchor whose marker the census adds or moves; gazetteer and
  manifest regenerated. Never the trio.
- **Why:** gap-G0:G0-1 **S**; anchors-off-print.json `snap_by_label_not_distance`; OQ1 (c) as the default for these rows.
- **depends_on:** "Census second pass — orphan ○ dots & unmarkered towns" checked; Anchor 3.
- **Absolute targets:** as Anchor 3 for these rows; `cityCanvasSha` unchanged; trio approach sets identical.
- **UG3/cityCanvasSha:** unchanged, declared. **Owner gate:** none. **Queue:** directly below "Census second pass",
  above Anchor 6 and the Filigree 3 block (the census is already Filigree 3's R11 blocker, so this adds no wait).

### Anchor 6 · Registration review (USER REQUEST)

- **Scope:** `anchor-review` over Anchors 2, 3, 4 and 5 (the block's combined acceptance on a fresh capture, identity,
  pins, determinism, five blind lenses). Surviving majors become `Anchor 6 fix K` directly above.
- **depends_on:** Anchors 2-5 (Anchor 4 may be in Window B; then 6 reviews it in a second cycle).
- **Gates:** no surviving blocker or major; `docs/anchor/measure/final-registration.json` written (the reference Filigree
  3's slice C and Living 1 inherit). **UG3/cityCanvasSha:** checked unchanged. **Owner gate:** none.
  **Queue:** above "Mobile · Filigree 3 phone slice pass".

### Anchor 5b · The hashed trio onto their rings, and the one fingerprint re-cut (USER REQUEST, after the table map)

- **Scope:** Tamaron ◉, Sokundo ○ and Kanae ○ moved to their rings under the convention (AN2), with their `sea` fields
  re-measured, and the twins deferred from Anchor 3 (the Sun Road vertices near Tamaron); gazetteer and manifest
  regenerated. Then, **central and mobile-owned**: one new reference capture
  (`node tools/mobile-capture.js --atlas …`), recorded as the mobile track's new reference for `cityCanvasSha`, in its
  own commit `mobile: re-cut cityCanvasSha after Anchor 5b (owner answer 2026-12-24)`.
- **Why:** owner answer `trio_recut`; gap-consumers:C5 **D**; gap-G0:G0-3 **S** (the convention precedes the cut);
  gap-G0:G0-2 **D** (*to re-measure* in 1b: Sokundo (1478,1450) 5.81 px, Kanae (1523,1490) 7.45 px); gap-anchor:C6 **D**.
- **depends_on:** Filigree 4 passed (`docs/filigree/gates/4-review-c<k>.json` an unforced pass, no open
  `Filigree 4 punch c` item); "Traced road network" checked (its gate changes would otherwise force a second re-cut,
  OQ15); Anchor 6.
- **Absolute targets:** each trio anchor within 0.5 atlas px of its ring point; `--compare` of the old and new mobile
  references differs **only** in `atlas.*.city_canvas.*` and `atlas.*.cityCanvasSha` (plus gazetteer-derived keys the
  tool lists in advance); the new `cityCanvasSha` equal within the dpr>1 class and stable on two runs (the 1x desktop is
  its own class: `docs/mobile/README.md` "a 1x desktop is its own class"); the three hashes equal the G0-3 prediction
  for the chosen convention; atlas_fn_sha unchanged.
- **UG3/cityCanvasSha:** **the one deliberate re-cut**, declared in the unit record as `cityCanvasSha:'re-cut'` with the
  owner answer's date; every later `mobile-capture --accept` user (Living, the mobile script items) scores against the
  new reference.
- **Owner gate:** none (answered: yes, after the table map). **Queue:** directly below "Filigree 4 · Review → punch list",
  above "Mobile later · census pin names on phones".

### Anchor 6b · Delta review of the trio move (USER REQUEST)

- **Scope:** `anchor-review` on 5b only: the reference re-cut is the only mobile delta; filigree's V4 view and hand-test
  masks are past use; Living's sea-mask rule re-read. **depends_on:** Anchor 5b. **Gates:** as Anchor 6.
  **Owner gate:** none. **Queue:** directly below Anchor 5b.

### Anchor 7a · Measure the drawn band (USER REQUEST, tool)

- **Scope:** extend `tools/anchor-measure.js` for drawn cities, against the atlas as it then stands (after the table
  map): P11 vector cost on throwaway pages (`mktemp -d`) at N = 300/1,000/3,000 and the measured sizes, SVG merged by
  class against one per-frame canvas, during a `flyIntoCity`-like flight and a scripted pinch, at z7.8 and each city's
  band; P17 chart-conditioned build time on phones; the **recorder parity probe** for generated towns (run the unmodified
  `genCityCanvas` under a forwarding 2D-context recorder in the page: canvas bytes identical with and without the
  recorder, and the recorded geometry rasterised back onto a 2048² canvas matches the plan's building layer); the LOD
  ladder for the traced charts (the in-view vertex count at every zoom on a grid of centres for desktop 1366×768 and
  iphone13); the band contract numbers (§3.1).
- **Why:** vlod:VL17 **S** (no atlas vector cost exists); vlod:VL12 **D**; gap-vecbudget:C1 **S**; gap-vecbudget:C3,
  C4, C8 **D**; gap-vecbudget:C5 **S** (LOD below ~z8); gap-G7:G7-3 **S**, G7-10 **D**; shift:svg-css-scale-bloom **D**;
  shift:gen-jank-frame-drops **D**.
- **depends_on:** Anchor 6b; Filigree 4 (so `genCityCanvas` has its final slice C edits). **Gates:** self-test; two runs
  byte-identical on deterministic keys; recorder parity: canvas sha256 with recorder = without, on all five profiles
  (otherwise AN21's fallback); records in `docs/anchor/measure/drawn-band.json`.
- **UG3/cityCanvasSha:** none in the repo. **Owner gate:** none. **Queue:** after Street 4's block, before Living 0/1;
  earlier in a parallel session after 6b, never beside a Street 3/4/punch run.

### Anchor 7t · The tracer (USER REQUEST, tool)

- **Scope:** `tools/anchor-trace.js`: decodes the chart pyramids (`charts/epeshu` 3914×4200, `charts/summarch`
  4245×3951) in the browser (Chromium build stamped), classifies per the dm-chart budget's semantic classes, masks the 19
  badge discs and the legend frame, traces water, hinterland, Summarch's wall ring and every building (DP ladder from
  7a), cuts view chunks, and writes `maps-site/data/city-vec/{epeshu,summarch}.json` as quantized delta integers, in chart
  px, with a per-city geometry hash; POI footprints = the building polygons under each `chart-pois.json` badge.
- **Why:** owner answers `mfcg_sources` (none: trace) and `vector_city_scope` ("traced from the DM's chart");
  dm-chart-vector-budget.json (`verdict.fullBuilding`: Epēshu 27,763 features / 177k vertices at DP1, IoU 0.883; Summarch
  4,325 / 39.5k, IoU 0.959; `labelContamination`: 162 building components touch badge halos); gap-G0:G0-20 **S** (no
  painted streets; Epēshu's wall not separable); gap-G0:G0-21 **D**.
- **depends_on:** Anchor 7a. **Absolute targets:** two runs byte-identical; building IoU against the classified chart
  ≥ 0.95 at the finest LOD (*to re-measure*: 0.966 at DP0.5 in the budget); 0 building pixels inside badge discs;
  max in-view vertices ≤ 8,500 at every grid view and every zoom of the band on desktop 1366×768 (the largest reference
  viewport, so the same thresholds hold on every device); ≤ 30 merged paths per drawn frame; chunk bytes ≤ 64 KB gzip per
  view; `node tools/build-offline-manifest.js --atlas --check` exit 0 after regeneration.
- **UG3/cityCanvasSha:** none (static asset from canon art, entering no generation code; dm-chart-vector-budget.json
  `verdict.determinismAndPins`). **Owner gate:** none. **Queue:** after 7a.

### Anchor 7d · Detail past the chart: the drawn DM cities, Epēshu then Summarch (USER REQUEST)

- **Scope (`maps-site/index.html`):** one drawn-city layer: a single canvas inside the existing `pCity` pane, redrawn
  on every `zoom` and `move` frame and on `zoomanim`, strokes in screen px (no CSS-scaled bloom), merged by class, LOD by
  zoom, view chunks fetched as `data/city-vec/<key>.json?t=VEC_V` (its own version constant; `TILES_V` untouched);
  placed **only through the Anchor 4 record** (chart px → atlas px); `ATLAS.cityBand(name)` and `ATLAS.cityGeomSha(name)`
  hooks; hit testing by coordinate lookup through the record into a per-city spatial index, registered with the single
  coarse-pointer tap resolver (A-U3) and desktop hover; POI footprints open their POI cards; any other building opens the
  city's own card; hover outline only, nothing drawn at rest beyond the city itself (R7), no labels on blocks (R4). Units:
  Epēshu, then Summarch.
- **Why:** owner answers `vector_city` (d) and `vector_city_scope`; gap-G0:G0-18 **D** (soft from z8.3 at DPR 3);
  refs:C9 **S**; gap-G7:G7-9 **D** (through today's box the prototype lands 7.7 rms off with 1,780 of 5,424 buildings on
  print sea); own-atlas:d1/d2 **D**, d3 **S** (one tap resolver); own-atlas:c6 **D** (pin-safe panes, no createPane, no
  WebGL); shift:svg-css-scale-bloom **D**.
- **depends_on:** Anchor 7t; Anchor 4 (the record).
- **Band and targets (§3.1):** fades in over 0.25 zoom from `zDraw = rasterCap − log2(3)` on every device (Epēshu
  9.037 at 0.6x … 8.300 at 1.0x; Summarch 9.193); the chart stays below; cap raised to `Z_STREET` 11.5 (10.5 if P12
  trips). Absolute: drawn coast within 0.25 atlas px of the registered overlay's coast (same record, so the hand-off
  adds no shift); raster/vector seam at `zDraw`: building-class IoU ≥ 0.95 between the overlay and the drawn layer at
  that zoom; per-frame drift of the canvas against `latLngToContainerPoint` of the record corners ≤ 1 screen px in
  every rAF frame of a fly, a pinch and a button zoom; geometry hash equal across two runs and all five profiles;
  timing on pixel7 at 4x CPU throttle: p95 frame ≤ 16.7 ms, no frame > 33 ms, end-of-gesture task ≤ 50 ms (median of
  5); tap: 0 wrong-card taps on the 28 POI footprints and 20 sampled buildings; clock tokens 1/2 unchanged; identity
  below `zDraw` and outside the two footprints: 0 differing px.
- **UG3/cityCanvasSha:** unchanged; the canon registry entries are untouched; the layer is a sibling of the overlay,
  never a replacement. **Owner gate:** none. **Queue:** after 7t.

### Anchor 7g · Detail past the plan: every generated town drawn from its own seeded plan (USER REQUEST)

- **Scope (`maps-site/index.html`):** `genCityGeom`, the geometry-emitting sibling of `genCityCanvas`: inside
  `ensureCityGen` / `ensureCityGenNow` (not pinned), the **one existing call** to the unmodified `genCityCanvas` runs
  under a forwarding 2D-context recorder that tracks the transform stack and records path, rect, arc and ellipse draws
  with their style class; image ops (mask, river band, stipple, cartouche, watermark) stay raster-only, and the water
  edge comes from the plan's mask field (marching squares). The same xmur3 stream, one run: the drawn town is the same
  town as its picture. Geometry kept in a separate registry (never in `CITYREG`), drawn by the 7d layer, placed by the
  default box (a generated plan's own frame: `var scl=S/(2*footR(a.kind))`, generated-plan-vector-budget.json
  `registrationNote`). All 136 generated towns (17 towns, 116 villages, 3 ruins).
- **Why:** owner answer `vector_city_scope` ("every generated town gets one drawn from its own seeded plan");
  gap-vecbudget:C1 **S** (715-2,065 features, 2.6k-8.5k vertices), C3 **D** (11-30 merged paths), C8 **D** (needs a
  sibling); own-atlas:c2 **S** (Filigree 3 edits `genCityCanvas`: a recorder follows those edits with no second copy of
  the generator to keep in step); gap-vecbudget:C7 **D**.
- **depends_on:** Anchor 7d (the layer); Anchor 7a's recorder parity pass; any `Anchor later · rivers into the generated
  plans` item from P15 checked first (so geometry is made once on the final plans).
- **Band and targets:** `zDraw = 4+log2(2048/(2·FOOT_R)) − log2(3)` (town 8.608, village 9.245, ruin 9.415), the plan
  raster below, cap `Z_STREET`. Absolute: canvas bytes identical with the recorder on and off (so **`cityCanvasSha`
  unchanged on all five profiles**); for every one of the 136 towns a geometry hash (`ATLAS.cityGeomSha`) equal across
  two runs and all five profiles (geometry excludes text, so the 1x-desktop hinting difference cannot leak in), listed in
  `docs/anchor/measure/geom.json`; recorded geometry rasterised back matches the plan's building layer at IoU ≥ 0.98;
  per town ≤ 8,500 vertices and ≤ 30 merged paths; generation time with the recorder ≤ 1.15× without (median of 5); the
  same pixel7 frame budget as 7d; 0 bytes downloaded for town geometry; 0 wrong-card taps on generated POI footprints.
- **UG3/cityCanvasSha:** pinned sources untouched; `cityCanvasSha` unchanged (the recorder forwards every call; the trio
  entries stay raster `data:` URLs, which is what the capture hashes: `if (!e || e.prov !== 'invented' || !/^data:/.test(e.url || '')) continue`).
- **Owner gate:** none. **Queue:** after 7d.

### Anchor 7v · Drawn-city review (USER REQUEST)

- **Scope:** `anchor-review` over 7d and 7g: combined acceptance, identity below the bands, hashes for all 138 drawn
  cities, phone parity, the hand-off seams, voice of any new string. Surviving majors become `Anchor 7v fix K`.
- **depends_on:** 7d, 7g. **Gates:** as Anchor 6. **Owner gate:** none. **Queue:** after 7g.

### Anchor 7r · Drawn cities on real phones (OWNER-RUN, non-blocking)

- **Scope:** on an iPhone and an Android phone: Epēshu, Summarch and three generated towns past the chart's limit: the
  hand-off, pinch smoothness, taps on POI footprints and plain buildings, battery feel. Results in
  `docs/anchor/devices.json`. **depends_on:** 7v. **Owner gate:** none (a check). **Queue:** after 7v.

### 3.1 The band contract (every drawn city)

| city | raster cap today | drawn band starts (`cap − log2 3`) | drawn band top | source |
|---|---|---|---|---|
| Epēshu at 0.6x … 1.0x | 10.622 … 9.885 | 9.037 … 8.300 | 11.5 (10.5 if P12 trips) | `cityMaxZ` with the record; gap-G0:G0-18 **D** |
| Summarch | 10.778 | 9.193 | 11.5 | 3072 px over 2·14 |
| generated town / village / ruin | 10.193 / 10.830 / 11.000 | 8.608 / 9.245 / 9.415 | 11.5 | 2048 px over 2·FOOT_R |

`log2 3` is chosen so no supported phone (DPR 3) ever sees a soft chart, and the same zoom is used on every device
(the owner's ruling, `docs/mobile/owner-answers.json` `q1_2026_10_07`: "same zoom everywhere"). Crossfade 0.25 zoom
(R6's ink-easing bound). `ATLAS.cityBand(name)` returns `{fadeIn:6.8, full:7.8, drawStart, drawFull, top}`.

---

## 4. Rulings this track needs

Stored in `docs/anchor/rulings.json` (`{rulings:[{id,text,default,gated,why}], overrides:{}, confirmed:[]}`; override by
appending to a ruling's text, as living does). Only AN8's value is owner-gated, and it is the 1o checkpoint.

| id | default | owner-gated? | settles | evidence |
|---|---|---|---|---|
| AN1 | Registration bends art to the atlas, never the atlas to art; the medium never counts as a fix | no (given) | — | dossier KEY DISTINCTION; refs:C9 **S**; gap-print:vop-01 **D** |
| AN2 | Point convention: ring −(1,1), today's anchor convention; trio `sea` fields re-measured in 5b, not frozen; Summarch's ring point by the detector | no | OQ5 | anchors-off-print.json (88 of 98 audited anchors within 3 px of a ring; its Tarap note: "the (-1,-1) convention the other on-ring anchors share"); gap-G0:G0-3 **S** |
| AN3 | Anchor table: 45 move / 2 keep / 4 owner calls as defaulted below; marker-backed rows in Anchor 3, label-snapped rows after the census (Anchor 5), trio in 5b; derived by tool with a by-name exception table, never distance-only | no | OQ1 | gap-G0:G0-1 **S**; gap-anchor:C1/C2 **D** |
| AN4 | Penthelon keeps its off-dot anchor with a fresh stated reason (moving it needs a pinned `sampleCityMask` change) | no | OQ2 | gap-anchor:C3 **S** |
| AN5 | Paga: both records re-snapped to the printed ○ near (2074,809); Drāmūz: anchor kept, marker moved onto the ring | no | OQ3 | anchor-correction-table.json; R21 |
| AN6 | Kolens and Sjefenhold kept off-dot with stated reasons; Ūmak-nūs-Ion an alias of Iimak-nūs-Ion (one plan) | no | OQ4 | anchors-off-print.json verdicts |
| AN7 | Summarch: translation only onto its ring, FOOT_R 14, north-up; literal, factions seat, `party.json` and the route waypoint move; second visit (545,80) kept; the DM-river mismatch accepted and recorded | no | OQ7 | ties:Summarch **S**; canon:C13 **D** |
| AN8 | Epēshu record = translate + uniform scale, no rotation, no warp; scale = the owner's number in [0.6,1.0]; centre = the measured best for it; the chart's fabric is a drawn symbolisation with no metric lot size; Epēshu's anchor never moves | **scale value only (Anchor 1o)** | OQ8 (owner), OQ10 | gap-coasts:tc-4 **S**; gap-G0:G0-11 **S**; ties:Epēshu **S**; own-atlas:b3 **D** |
| AN9 | One record, read inside `cityBox` by every placement consumer and by `cityMaxZ`, `capAt` and the drawn layer; generated plans keep the default box | no | — | gap-consumers:C9 **S**; own-atlas:b5 **S** |
| AN10 | Seam: band 1 by the print-land clip-path plus a pCityWash zIndex-2 sea fill; band 2 made transparent by the same clip polygon (print land ∩ chart land), so the land-tone wash shows | no | OQ9 | gap-G0:G0-12 **S**; gap-G8:G8-4 **D**, G8-5 **S** |
| AN11 | The modal chart stays in its own chart-px frame; only its Back is fixed | no | OQ11 | shift:chart-frame-unregistered **D** |
| AN12 | The swipe audit stays in the tool; no debug URL flag in maps-site | no | OQ12 | R7 |
| AN13 | Camera: the cap never drops below the current zoom; catchment hysteresis; a per-descent arrival token; every fly clamped by `capAt(dest)` | no (answered) | OQ13 | owner `auto_zoom_out`; shift:maxzoom-ease-down **S** |
| AN14 | A standalone Anchor track; the reuse-map row now; never a `Filigree data —` title; no bible edit | no | OQ14 | own-atlas:v1, v2, v5 **S** |
| AN15 | No road re-trace here: the Sun Road (31.3 px) and the sea-lane vertex findings go to "Traced road network"; road chamfer is report-only | no | OQ15 | gap-print:vop-01 **D** |
| AN16 | The mile constant is not registration and stays as is | no | OQ16 | — |
| AN17 | The drawn band starts at `rasterCap − log2 3` on every device, 0.25-zoom crossfade, top `Z_STREET` (10.5 if P12 trips) | no | OQ18 (band) | gap-G0:G0-18 **D**; mobile `q1_2026_10_07` |
| AN18 | One drawn-city canvas in `pCity`, redrawn per frame, strokes in screen px, merged by class; no SVG for the city, no new pane, no WebGL | no | OQ20 (2D part) | shift:svg-css-scale-bloom **D**; own-atlas:c6 **D**; LC7, LC13 |
| AN19 | Hit testing by coordinate lookup through the record; POI footprints open POI cards; other buildings open the city card; hover outline only; one tap resolver | no | OQ19 | own-atlas:d1/d2 **D**, d3 **S**; R4, R7 |
| AN20 | DM cities traced from the chart pyramids, badges masked, full buildings with an LOD ladder and view chunks; `VEC_V` delivery | no (no MFCG: answered) | OQ17 | dm-chart-vector-budget.json; gap-G0:G0-20 **S** |
| AN21 | Generated towns: `genCityGeom` records the one unmodified `genCityCanvas` run; fallback (only if 7a's parity probe fails) a ported sibling on the same stream with a raster-parity check | no | drawn-city scope | gap-vecbudget:C8 **D**; own-atlas:c2 **S** |
| AN22 | Twins: a by-name alias table moves records copied from a town's old coordinate; intentional offsets kept (Summarch's second visit; the Sepos waypoint, 410.6 px off and a sea-leg point); a twin that changes a trio approach set waits for 5b | no | — | gap-anchor:C7 **D**; shift:route-faction-coords-off-town **D** |
| AN23 | The sim stays out: no `cityLabels` move, no `planStreetsFor` change; S13/S22 measured and handed over | no | OQ21, OQ22, OQ23 | own-sim:S12 **S**, S13 **D**, S14 **S**; ST1 |
| AN24 | No new atlas hash keys; `#view` writes one decimal | no | OQ24 | shift:view-hash-lossy **D** |

OQ6 (trio re-cut: after the table map), OQ8 (scale: owner checkpoint), OQ13 (stop the auto zoom-out), OQ17 (no MFCG
sources) and OQ18 (detail past the chart, every town too) are settled by the owner's six answers; OQ20's LC7 half
belongs to Living and is untouched.

---

## 5. Questions for the owner

**None.** The only open owner input is the Epēshu scale number, already answered in form ("somewhere in between") and
collected at the Anchor 1o checkpoint with the measured options in front of you. Every other choice above has a
default from the evidence and can be overridden in `docs/anchor/rulings.json`.

---

## 6. Cross-track rows

| to | what this track hands over | when | form |
|---|---|---|---|
| **Filigree 2** | the placement and registration row (§3 Anchor 0r): one record via `cityBox`; slice C paints through it; relief clips to the print mask; `genCityCanvas` edits stay path/rect so 7g can record them; Epēshu (V6, F10) and Sokundo (V4) anchors unchanged until after Filigree 4 | now, before Filigree 2 runs | a `docs/filigree/README.md` §7 row (docs-only, central) |
| **Filigree 2/3 (appear effect)** | tier classes switching on zoomend only and opacity steps on animated zoom (presentation, not registration) | now | a second §7 row |
| **Filigree 3/4** | Anchors 2-6 land before Filigree 3; nothing of this track runs while Filigree 3 is started or a stuck/punch item is open; the trio waits for Filigree 4 | — | the hold (§2.6) |
| **Mobile** | Anchor 0 installs in the same window as Living 0 (one `pipeline_sha` re-measure); `cityCanvasSha` re-cut once, central, in Anchor 5b, after the table map and after "Traced road network"; the instrument uses the capture tool's exports and its lock, never edits it; no unit touches a pinned function, ever | 0 after Mobile 14; 5b after Filigree 4 | central commits on mobile-owned files, `--compare` limited to the city-canvas keys |
| **Living** | the H2z source: where a drawn city exists it is the deepest atlas layer, so H2z should start from it and not below `ATLAS.cityBand(name).drawFull`; LV6 (Z_OPEN_MAX + 0.5 = 8.5) falls inside Epēshu's crossfade at 1.0x (8.30-8.55), so Living 1 should resolve LV6 outside `[drawStart, drawFull]`; LV5/LV6 positions are unchanged (Epēshu's anchor does not move); the sea-mask done-when reads the corrected anchors (re-measured `sea` fields); LC12 holds (only Anchor code records `genCityCanvas`) | before Living 1 (the drawn cities land first) | a row for the living README §7 reuse map, written by the living owner (this track never edits living files) |
| **Street / sim** | nothing now (ST1, GS.8); S13 (sim fingerprint under a labels move) and S22 (atlas gates against sim entries) measured in Anchor 1 and handed to "Sim ↔ atlas continuity" and Street 1's q11 as read-only records in `docs/anchor/measure/`; any sim follow-up is a separate, later, owner-gated item | after Anchor 1 | measure records |
| **Traced road network** | the Sun Road and sea-lane offsets with the chamfer metric; it should land before Anchor 5b so the trio's gates change once | before Filigree 3 (it is R11) | `docs/anchor/measure/roads.json` |
| **Census second pass** | the label-snapped anchor rows wait for it (Anchor 5) | — | queue position |
| **Region-chart zoom-through** | the fit method (tie points, low-order fit, rms as the fit-or-stay-modal test) is reusable from `tools/anchor-measure.js`; scope not shared | — | note only |
