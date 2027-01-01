# Polish backlog — the meshed world and both sites

Worked by scheduled polish runs: each run takes the TOP unchecked item only, implements
it per `.claude/CLAUDE.md` process (delegate substantive edits to an opus agent, verify
in-browser or via the CDP fallback, zero console errors), checks it off with a one-line
result note, adds any newly discovered gaps to the bottom, cuts a patch release
(`vX.Y.Z-alpha.N+1`), and pushes (auto-deploys the Pages demo). One item per run —
resist scope creep. If another workflow holds the target file, take the next
non-conflicting item instead.

## Queue

- [x] **Traced road network (USER FLAG)** — extract the atlas's dotted lines (canon:
  dotted = major roadways, solid black = rivers) into splines: render as the true
  road layer, snap the named ways to them, and feed approach bearings. Lab groundwork
  banked in scratchpad: road_dots.npy (856 solid-dot candidates), traced-roads-v3.json
  (41 partial chains), roads-overlay-v3.png. LEARNINGS: text i-dots/periods chain like
  roads (mask text components first — implemented, works); dots on hatched realm
  tints merge with the stripes and vanish (needs local contrast normalization or
  matched filtering per-direction before component detection); chain radius 26/42 with
  direction coherence ≥0.55 works where dots survive. ALSO per the same canon: the
  "District borders" layer traced dotted lines as boundaries — they are ROADS
  (relabel/retire the layer when the network ships), and any way-trace that followed a
  SOLID line was following a river (audit the East-West Road trace).
  - Research 2026-12-27: docs/research/roads-and-census.md (spacing-first chain finder picked; road graph
    format in maps-site/data/traced-roads.json; acceptance proposals), lab evidence docs/research/roads-lab/,
    owner answers docs/research/roads-and-census.owner.json (print spellings win, Ūmak-nūs-Ion deleted, the Sun
    Road as one way with two stretches, Python tracer pinned, approach bearings move into Anchor 6's re-cut).
  - Plan 2026-12-27/28: `docs/roads/plan.md` and `docs/roads/units.json` (units R1-R10). Scope of this item: the
    tracer (`tools/trace-roads.py`, pinned by `tools/trace-roads.requirements.txt`), the data (`docs/roads/rings.json`,
    `docs/roads/census.json`, `maps-site/data/traced-roads.json`), the scoring (`tools/roads-check.js`), the lazy
    road layer ' ⋯ Roads of the chart' (fetched on its first showing; the Roads card turns it on, owner answer
    `roads_card`) and the retirement of "District borders" (its boot fetch of `minor-regions.geojson` dropped; the file
    and '◆ Minor Regions' kept). The named-ways rewrite (`tools/roads-to-ways.js`, dormant here) and the approach
    bearings move into Anchor 6's one re-cut (owner answers `approach_bearings`, `trio_recut`). Answer to sheet-spec
    §16 open item 5: the coast road is `maps-site/data/traced-roads.json`, `routes.find(r=>r.id==='coast_road').pts`.
    Checked (R10) only after the sim and closeout lines below Anchor 5 are checked.
  - R8 + R9 landed 2026-12-31: the lazy road layer ' ⋯ Roads of the chart' (75 traced roads, fetched only on its
    first showing; the Roads card turns it on) replaces 'District borders', whose boot fetch of
    `minor-regions.geojson` is gone (one request and 918 B on the wire fewer per first load; the plan's "4,312 B" is
    the file's raw size, the capture counts the gzip transfer). Accept `docs/roads/accept/R9-mobile.json` (red on
    `R9-before`, green on a rehearsal and on the landed tree, five profiles, 0 page errors); lazy probe, plan shas
    and manifest checks in `docs/roads/evidence/R9-acceptance.json`. R10 next.
  - Done 2026-12-31 (R10, central; `docs/roads/evidence/R10-checkoff.json`): R1-R9 passed, Anchor 1b, the sim line
    and the closeout are checked. `trace-roads.py all --check` and `eval` → `roads-check --roads` exit 0 (162 rings,
    81 nodes, 75 roads). The coast road for sheet-spec §16 item 5 is `maps-site/data/traced-roads.json`,
    `routes.find(r=>r.id==='coast_road').pts`. The approach bearings and the named-ways rewrite move to Anchor 6:
    `docs/roads/a6-reference.patch` (context refreshed onto this tree, +/− lines unchanged) feeds the traced roads
    into `buildApprPolys`, and `docs/roads/a6-layer.patch` fills the road layer from that boot copy instead of its
    lazy fetch; with both applied, `roads-check --lazy-probe --phase a6` passes on five profiles (one fetch at boot,
    75 roads, 0 page errors). Old links to the five former spellings open the plain chart (no alias, plan §1).
    Freeze: the road-data sha is sha256(traced-roads.json) + sha256(`roads-to-ways.js --plan` output), so any later
    change to `traced-roads.json`, `tools/trace-roads.py`, `docs/roads/census.json` or `tools/roads-to-ways.js` after
    Anchor 6m sets prediction_stale and re-runs 6m; freeze the tracer once 6m has run. `docs/mobile/state.json`
    keeps the `ref_stale` R5's landing set. No Filigree 3 ledger is on the branch, so slices B-D may now run.

### Filigree for the Table (USER REQUEST): the table map in four jobs, strictly in order

Owner's brief `docs/research/filigree-for-the-table.pdf`; operator's guide (invocation, args,
outputs, model/effort pairings, smoke recipe, owner rulings) `docs/filigree/README.md`. Each job is
ONE saved workflow, run as its own polish run in a fresh session; every output and gate record lands
in `docs/filigree/` (never the scratchpad). A job's preflight refuses to start unless the previous
job's gate file says `"pass": true` ("do not let planning start before the density bible exists");
every gate is scored by the script from fixed fixtures, never by taste ("do not let review become a
vibe check"). Use the returned `polish_note` as the result note, `polish_inserts` as new items,
`changelog_line` in the release. Queue rules for these items (reason codes, where inserted items go,
releases, the on-return table): `docs/filigree/README.md` §1.

- [x] **Filigree 1 · Research → density bible (USER REQUEST)** — inventory what plate one bothers to
  name (peak, height, homestead, reserve, river fork, coast road) against what plates two and three
  delete; walk the Pēshunor north coast once (three fixed bands of the sheet-one box) and one fixed
  Epēshu quarter in Azlen's grain (block, park void, arterial, fog wash, contour hill); carry the
  Swiss stack into fiction (old survey, every structure, caravan halts, blazed paths, muster days,
  shut ways); map each class to what the atlas and sim already hold (the `EPESHU_HF` relief window,
  era sheets, Contents plates, POI pool, city generator) or to a named build need. A density bible,
  not a map.
  - Input: brief plates 1–3 (PDF pp.2–4), the Swiss layer list (pp.4–5), Leponnia
    (`docs/filigree/research-dossier.md`, `docs/filigree/todo-inputs.json`), `maps-site` tiles and
    data, the sim heightfield `EPESHU_HF`.
  - Output: `docs/filigree/density-bible.{md,json}`; per-question evidence
    `docs/filigree/research/`; fixture crops `docs/filigree/gates/hex/F01–F12.jpg` +
    `gates/hexes.json`; the read-only probe `tools/filigree-dem.js`; gate record
    `docs/filigree/gates/1-research.json`; also `gates/1-hex-answers.json`,
    `state/1-research.json` (full list: docs/filigree/README.md §4).
  - Done when (blank-hex gate): two blind appliers on different models (sonnet/high, opus/high),
    holding only the bible and the crops of the 12 fixed z7 hexes F01–F12, each classify every hex
    and name six bible classes as instances on it whose source refs resolve (DEM, data file, print
    pixel, mint key or sim anchor: each inside the hex and where the instance sits): class
    agreement ≥5/6 on ≥10 of 12 hexes and ≥4/6 on all 12; ≥5 of 6 instances resolve per applier per
    hex (only F08 open sea and F12 no-DEM may be exempt); zero "bible silent"; the brief + v2
    checklist 27/27; zero banned vocabulary; at most 2 follow-up rounds, else leave unchecked with
    the gap list (the returned `polish_inserts`: one stable item per failing criterion plus one
    pointer to the gaps, placed directly above Filigree 2; skip any already queued). The polish run
    checks the box only when the returned `pass` is `true`.
  - Run, in a fresh session: `Workflow({name:'filigree-1-research', args:{date:'<today, YYYY-MM-DD,
    from the session environment>'}})`; if the name does not resolve, use
    `scriptPath:'/home/user/annals-kingdom/.claude/workflows/filigree-1-research.js'` (absolute
    path) instead of `name`. Optional first step: the same call with `mode:'plan'` returns the
    agent schedule (expect `pass:false, reason:'plan'`); a plan run is not a polish result (no
    note, no release, no box). Compare its `agents_bound` with README §11 (about 224 with `crit()`
    retries; a typical run is about 97): if you raised an arg or the script grew past that, stop
    and note it rather than running. For Job 1 a plan-mode preflight failure is the same failure as
    in a full run (Jobs 2 to 4 previews are meaningful once the previous job has run). Any thrown
    Error (bad args, `missing inputs`, `anchor lost`) is a run fault: no release, note the Error
    text, take the next item. On a rerun after a partial failure, keep the default `resume:true`:
    the frozen `gates/hexes.json` and `gates/hex/*.jpg` are skipped, never regenerated (a rerun with
    changed fixtures dies with `fixtures changed; delete gates/hex* to re-crop`), and questions
    listed in `state/1-research.json` whose evidence still re-hashes are skipped. That ledger is
    written only at the end of a run, so after an abort a new session re-researches all 18.
  - Blocked by: nothing (so `reason:'blocked'` never fires here).
  - Prerequisites: the delivery commit (scripts, README, dossier, todo-inputs, rulings, design docs)
    is already in the checkout. Docs + a read-only probe tool; never edits `index.html` or
    `maps-site/index.html`. If the dotted "Traced road network" data file is missing or unloaded,
    that is a q17 finding, not a preflight failure.
  - Default-rulings result (2026-10-04, superseded by the mobile re-integration):
    density bible: 59 rules, 12/12 hexes agree ≥5/6 (min 6/6), 100%
    instances resolve, checklist 27/27, round 1; gaps for Job 2 recorded in
    `docs/filigree/gates/1-research.json`.
  - Mobile re-integration (Mobile 0): docs/filigree/rulings.json now overrides R2 R7 R12 R14 R18 and
    todo-inputs.json carries a "mobile" block, so the bible is re-integrated. Path B: delete
    gates/1-research.json (the deletion the script's own message names) and run fresh with
    resume:true. The ledger skips research; the hex crops stay. Path C, a full re-run, needs the
    owner's go. Check this box again only on the re-integrated pass, when all of these hold:
    rulings_used names the overrides; density-bible.md has "## Phone (mobile block)" with FM1-FM12;
    the bible's class ids are a superset of 72175a5's. Then add the new Result line here.
  - Result (2026-10-05, mobile re-integration): density bible: 59 rules, 12/12 hexes agree ≥5/6
    (min 6/6), 100% instances resolve, checklist 27/27, round 0; rulings_used R2 R7 R12 R14 R18 from
    rulings.json; "## Phone (mobile block)" carries FM1-FM12; 27/27 classes kept (none dropped).

### Mobile at the table (USER REQUEST): keep the quality, fit the phone

The owner's ask: keep the atlas and the sim at their present quality on phones at the table, and
make them work
there: one hand, poor wifi, three hours of battery, glare and night, the right tap first time, the
plates kept
offline. Rule: delay, never drop. Every class the desktop shows stays reachable on a phone; a phone
budget never
thins, delays or shrinks the desktop; nothing touches the seed, W.rng, the sim, canon or the
chronicle voice.
Research `docs/research/mobile-at-the-table.md`; guide, gates and records `docs/mobile/README.md`;
instrument
`tools/mobile-capture.js` against `docs/mobile/baseline.json`; loop
`.claude/workflows/mobile-build.js` and
`mobile-review.js`.

How the items run:
- Each item is one polish run with one patch release. Its units run one at a time through the build
  workflow, then the item's review workflow runs.
- The atlas items (Mobile 4-9, maps-site/index.html) and the sim items (Mobile 10-14, index.html)
  may run in parallel sessions, each strictly in order. Release cuts are serialized by the
  orchestrator.

Every unit passes the universal gates, plus its own measured acceptance at 390x664 (iPhone 13) and
412x839
(Pixel 7). The universal gates are:
- the CLAUDE.md syntax check;
- zero console errors;
- simDays(400) fingerprints identical for epeshu and tamar1374;
- every workflow anchor, ANNALS.stats() keys, the keydown handler and the Leaflet panes unchanged;
- the desktop unchanged at 1366x768@1 and 1440x900@2;
- voice.

A failing unit is restored from its snapshot; the item stays unchecked with the failing numbers.
Agents never run git.

- [x] **Mobile 0 · Rulings, phone criteria, research copy (USER REQUEST)** — write
  docs/street/rulings.json (ST8), docs/filigree/rulings.json (R2 R7 R12 R14 R18) and both "mobile"
  blocks, text-level with every existing byte kept; uncheck Filigree 1 for its re-integration. Copy
  the verified brief to docs/research/mobile-at-the-table.md (+ index line) and its inputs to
  docs/mobile/inputs.json; write docs/mobile/README.md; apply these POLISH edits. R6, ST7, ST9 and
  ST19 keep their defaults (an override would drop Street 2's baked checks).
  - Done when: all four files parse and match the plan's files byte for byte; earlier todo-inputs
    keys deep-equal before and after; no override hits VOCAB or VOCAB_ST; each override starts with
    its default text; player-visible strings (labels, titles, aria-labels, hint, tidings) are
    enumerated in docs/mobile/README.md as a list, and only that list is voice-read (wiki canon
    names such as The Lektān Priesthood are exempt from the VOCAB grep);
    docs/mobile/owner-answers.json exists with null answers.
  - Prerequisites: no Filigree 1 agent running when the filigree files are written. Hold Street 1
    and Filigree 2 (full runs) until this item, the re-integration, Mobile 2 and both lane reviews
    are done. Docs only.
- [x] **Mobile 1 · The measuring stick, the baseline, the loop (USER REQUEST)** —
  tools/mobile-capture.js (iPhone 13, Pixel 7, desktop 1366x768@1, desktop2x 1440x900@2, landscape;
  virtual and real clocks; bytes, rects, taps, fingerprints, anchors); baseline B0 captured twice
  before any app edit; the saved loop .claude/workflows/mobile-build.js and mobile-review.js
  (written by the central session only, never a workflow agent; checked by
  tools/mobile-loop-check.js and reviewed). The units start from the verified harness shipped beside
  units.json (inputs/) and score against accept files authored before each implementer runs.
  - Done when: two runs agree on every non-timing key; the capture reproduces the brief within 5%
    (first load 729,636 B, doc 974 vs 664, chrome cover 29%, Contents kicker −26 px, the Epēshu tap
    at z4.55 opening the Lektān card, 11 of 13 sim controls under 44 px, degradeStep 0 after 60 s);
    the loop's plan mode and a no-op dry run pass; reviews leave no blocker or major.
  - Prerequisites: Mobile 0. Reads the app files only, so it may run while Filigree 1 runs.
- [x] **Mobile 2 · Workflow routes for phones (script)** — filigree-2-plan.js: the capture contract
  gains the 390x664 phone page, the net block, throttles and serviceWorkers:'block'; every slice's
  /checks must hold a phone check (G2.1). street-2-plan.js: S0.U01 asks the probe for --phone on
  every view, --class and --cpu; /device_classes joins the spec shape with a code-scored SG2.17
  (desktop = /stream, phone ≤ 3 jobs and ≤ half the triangle cap). Job bodies only; never a prelude,
  filigree-1-research.js or street-1-research.js.
  - Done when: each script parses; node tools/street-drift.js exits 0; prelude shas unchanged; the
    masked diffs show nothing else moved; the synthetic checksFailures and SG2.17 fixtures pass; the
    adversarial review leaves no blocker or major (≤2 cycles). The live plan-mode previews run at
    the top of Filigree 2 and Street 2.
  - Prerequisites: Mobile 0. Never while Filigree 2 or Street 2 runs.
- [x] **Mobile 3 · Delivery: compression, cache, staging, manifests (USER REQUEST)** — server.js
  (gzip, MIME, ETag/304, Cache-Control, HEAD, PORT env); DEPLOY.md (nginx and Caddy blocks, the sim
  root as an allowlist so .git, docs and tools are never served, HTTPS, the worker kill switch, the
  TILES_V rule); pages.yml stages vendor/ and the workers when present;
  tools/build-offline-manifest.js. Resolves "Data fetch cache-busting" by revalidation.
  - Done when: atlas index.html ≤ 70 KB transferred (211,860 raw); sim index.html ≤ 760 KB
    (1,203,659 raw); iPhone first load without fonts ≤ 450 KB (was 729,636 B); repeat visit ≤ 10% of
    the first (was 100%); header lint 0 mismatches; a staged Pages copy loads clean; the manifest
    tool is byte-identical on rerun.
  - Prerequisites: Mobile 1 baseline captured; Filigree 1 not running.
  - Result (2026-10-05): D1, D2, D6 passed the loop (first attempt each). iPhone atlas page
    67,676 B, data 68,427 B, first load 427,384 B; repeat visit 4,843 B, 37/37 cached; sim page
    746,236 B. Header lint 0 mismatches; manifest byte-identical on rerun. The capture tool now
    takes the repeat visit in a cache-on probe (page.route turns the HTTP cache off).
- [x] **Mobile 4 · Atlas: vendored, versioned, framed (USER REQUEST)** — vendored Leaflet 1.9.4 and
  the OFL fonts (A9); raster URLs carry ?t=TILES_V (A8); the closed sheet clipped, the Contents
  heading safe, safe areas and dvh (A1, A11, A14). Resolves "Notch safe-areas".
  - Done when: 0 foreign origins (was 3), and the vendored Leaflet bytes equal its SRI; every raster
    request carries ?t=1; with the sheet closed the page height equals the viewport (664/839, was
    974/1,265); the Contents kicker's top ≥ 0 (was −26); the desktop reference is re-taken once
    (fonts now render).
  - Added 2026-10-06: unit A-U0 runs before D3. It sizes the map the same before and after the
    web fonts swap in (metric-matched fallback faces; a fonts.ready refit only where a line still
    wraps differently). Applied centrally: UG8 cannot pass a unit that moves the desktop map, so R1
    is re-taken after it.
  - Prerequisites: Mobile 3.
  - Result (2026-10-07): A-U0 (central), D3, D5 and A-U1 landed. 0 foreign origins; every raster
    carries ?t=1; iPhone first load 762,552 B / 54 requests, repeat visit 4,843 B with 54/54 cached.
    Sheet closed: page height 664/839 (was 964/1,279); Contents kicker top 32 on iPhone and landscape
    (was −61/−73); viewport-fit=cover with all four insets handled, 0 controls in any inset band
    (portrait 47/34, turned 47/47/21); desktop and desktop2x shots identical. Tool fixes on the way:
    safe-area rules counted under CSS nesting, the turned phone's side insets emulated.
- [x] **Mobile 5 · Atlas: absolute bands and the right tap (USER REQUEST)** — reveal tiers pinned to
  absolute zooms at the earlier of the two desktops (A19); one glyph-centre tap resolver with a
  "which mark?" chooser, so faded glyphs never take a tap (A2); 44 px controls and invisible marker
  pads (A3). Resolves "Tier-hidden markers intercept clicks".
  - Done when: ATLAS.tiers() is identical on all five profiles and no desktop reveals later; 0
    wrong-card taps in the five tap views (was: Epēshu at z4.55 opened the Lektān card); ≤ 5% of
    targets under 44 px (was ~98%); glyphs unmoved.
  - Prerequisites: Mobile 4. The tier pin needs the owner's answer (plan owner question 1) whenever
    a desktop moves more than 0.35 zoom (computed: the 1x desktop's tier C moves 0.58 earlier).
    Without the answer, A19 and A5 move to a "Mobile 5b · absolute bands (OWNER-GATED)" item
    directly above Filigree 2, and the lane continues.
  - Result (2026-12-25): A-U2, A-U3 and A-U4 passed the loop (owner: same zoom everywhere, so "no
    desktop later" holds on the two gated desktops only). Tiers B/C/D 3.40/4.20/7.50 on all five
    profiles; A stays each screen's whole-chart fit. 0 wrong-card taps in 31/35/35 fixture taps; the
    Epēshu tap at z4.55 offers "Epēshu — settlement / The Lektān Priesthood — faction" and opens
    Epēshu. Targets under 44 px: 1/29 on both phones, 1/37 landscape (was ~98%); every marker has a
    44 px pad that never decides a tap. iPhone first load 766,800 B / 54 requests (was 762,552);
    desktop shots identical. A-U4 took three runs and two byte rulings (1,024 → 1,792 → 2,304 B);
    the last run started from the second run's reviewed fixes and its own reviews fixed four more
    majors (the Company strip over Follow the journey, Zoom in and Layers on 568-667 px landscape;
    the chips over the open era list; the journey bar cut to a sliver on short screens; the
    attribution link's invisible hit box over the chart). Its minors are carried to Mobile 9.
- [x] **Mobile 6 · Atlas: the table drawer, the whole chart, light overlays (USER REQUEST)** —
  one-row header, a thumb-zone cluster, and era, layers, Groups, the Company and journeys in one
  bottom sheet (a side sheet in landscape) (A4, A6, A16, A21); The Whole Chart letterboxed to the
  phone's width (A5); 720 px overlay previews before the full plate (A7).
  - Done when: chrome cover ≤ 12% at the whole chart (was 29%/21%) and ≤ 35% at peek; every desktop
    control reachable in ≤ 2 taps; ≥ 95% of the chart visible at The Whole Chart on both phones (was
    36%/30%); ≤ 250 KB before the Epēshu overlay swaps in (was 2,171,881 B); desktop identical.
    Every new aria-label and title uses table vocabulary (sheet handle "Draw the sheet up or down",
    layers "Layers of the chart", close "Close the card"); never menu, drawer, modal, dismiss or
    toggle in visible or accessible text.
  - Prerequisites: Mobile 5.
  - First run (2026-12-25): A-U8 met every check of its own and failed only on keys its intended
    layout moves. The taller phone chart raises fillZoom (tier a: iphone13 1.9 → 2.1, pixel7 2.4 →
    2.45, landscape 0.7 → 1.05) and draws fewer, larger first-load tiles; tiers b, c and d stayed
    pinned. Central ruling: A-U8 declares those keys on the phones. One font face
    (eb-garamond-latin-ext-400-italic.woff2) loaded on pixel7's first load in some captures and on
    iphone13's repeat visit in others; the rerun checks whether that timing holds still. A-U10 and
    A-U11 were skipped behind it.
  - Second run (2026-12-25): A-U8 passed every check except six that named the sheet handle by its
    full label. The capture tool cuts control names to 24 characters, so it records the handle as
    `button:Draw the sheet up or dow`; the handle itself is 48×48 px in the bottom quarter on both
    phones. Central fix: those six checks are re-keyed, `--lint-accept` now rejects an id past the
    cut, and docs/mobile/metrics.md says the cut applies to every name. The run's finished page,
    rebuilt byte-for-byte from its edit log, passes every check against the re-keyed file, so the
    rerun starts from it. Font question settled: the extra phone first-load request is the italic
    Garamond latin-ext face for "Nīmlad" in the Contents foot, the same in all five captures. A-U10
    and A-U11 were skipped behind it again.
  - Third run (2026-12-25): A-U8 passed. Its reviewers found two real defects, both fixed in the
    run: the table sheet reopened at the layers list's old scroll (hiding the era, journey, Groups,
    Company and links), and a desktop window narrowed past 640 px and widened again put the layers
    control above the era control. A-U10 met its own checks and failed only on effects it causes:
    304 B of new CSS and script on the iphone13 first load, and the scale bar, whose round distance
    widens or narrows at the lower Whole Chart zoom (chrome cover 0.033 → 0.0355 on iphone13, 0.027 →
    0.0255 on pixel7). Central ruling: A-U10 declares 1,024 B of growth and both cover keys, held at
    ≤ 0.12. Its finished page, rebuilt byte-for-byte from its edit log, passes every check against
    the ruled file, so the rerun starts from it. A-U11 was skipped behind it.
  - Fourth run (2026-12-25): A-U10 passed: on a portrait touch screen The Whole Chart fits the
    chart's width, letterboxed on the tiles' own margin colour, by day and by night; the opening view,
    fly targets and the desktop are unchanged, and the floor is refitted when a phone turns inside a
    city chart. A-U11 met every bullet (720 px previews of the Epēshu and Summarch plates, 105 KB and
    81 KB, swapped for the full plate once it loads, touch screens only) and failed UG10 by 268 B of
    new code. One of its four measurements also flipped desktop2x's last reach step (the tool's tap on
    Epēshu found The Orondēs and Pebros's Army) with no file changed; a fine pointer runs the same
    code as before, so that is a flake of the tool. Central ruling: A-U11 declares 1,024 B of growth;
    its files, rebuilt byte-for-byte from its edit log, start the rerun.
  - Result (2026-12-25): A-U8, A-U10 and A-U11 passed the loop (A-U11 on its fifth run, from its
    rebuilt files, with no review fix). Chrome cover at The Whole Chart 3.6% iphone13, 2.6% pixel7,
    2.7% landscape (was 29%/21%); the card at peek 27%/21%/27%; the whole chart is 100% visible on
    both phones (was 38%/28%); every control within one tap of a reachable one (reach_max 1 on all
    five profiles); 0 targets under 44 px on the phones. The Epēshu plate unrolls a 105 KB preview
    before its 2,171,881 B file (Summarch 81 KB). iPhone first load 760,597 B / 50 requests (was
    766,800 / 54); pixel7 691,692 / 45 (the taller chart's larger first-load tiles, declared). Desktop
    shots identical in every unit. Minors carried to Mobile 9.
- [x] **Mobile 7 · Atlas: kept for the table and kept lit (USER REQUEST)** — the atlas service
  worker (registers only on a secure, non-localhost host and never under automation, unless ?sw=1;
  kill switch); "Keep this chart for the table — <size>", with the exact size from the manifest
  shown first; "Keep the chart lit" (A10, A20).
  - Done when: offline reload shows the kept era z0-4 with 0 failed tiles; the shown size is within
    5% of the bytes fetched; nothing downloads before the tap; 0 registrations under Playwright
    without ?sw=1; the kill switch clears everything.
  - Prerequisites: Mobile 6.
  - Result (2026-12-25): both units passed (D7 on its first attempt, D9 on its third). 0 worker
    registrations under the capture tool without ?sw=1; with ?sw=1 an offline reload brought back
    all 35 tiles seen with 0 failed requests, and serving sw-kill.js as sw.js left 0 registrations
    and no caches. Before the press only the manifest and one font were fetched (10 s watch); the
    press fetched 9,493,909 B in 854 files, and offline the modern and war eras panned zoom 0-4 with
    no failed tile. The unit's label rounded to whole megabytes ("about 9 MB", 5.2% short of what it
    fetched); a central fix quotes two significant figures ("about 9.5 MB", always within 5%) and
    regenerates the offline manifest. iPhone first load 763,333 B / 50 requests (+2,736 B over
    Mobile 6), repeat visit 4,843 B with every request from cache; desktop draws nothing new.
- [x] **Mobile 8 · Atlas: card sheet, touch parity, search, zoom steps, night measured (USER
  REQUEST)** — the place card as a peek/half/full sheet (A13); :hover gated, halo ring, realm tap,
  long-press name peek, census pads (A15, A12 part a); search at 16 px with 44 px rows (A17);
  half-step zoom buttons, Save-Data idle tiles, keepBuffer kept at 4 (A18); a night-pinch capture
  and a recorded verdict (A22).
  - Done when: card peek 100-140 px with a 48 px handle and swipe-down; 0 ungated :hover rules (was
    29); a long-press names without opening; focusing search never zooms the page; the A22 verdict
    is recorded (it inserts "Mobile later · night tiles" only if night fails; the LoAF numbers are
    advisory in the sandbox). Same table-vocabulary rule for every new aria-label and title (the
    card handle, close and sheet controls).
  - Prerequisites: Mobile 7.
  - First run (2026-12-26): A-U9, A-U5, A-U6, A-U7 passed (desktop shots identical in each). Card
    peek 121-138 px (was 178), half 50% (was 64%); 0 ungated :hover (was 32 with Leaflet's 3); a
    500 ms long press names a mark without opening it; search is 16 px with 44 px rows above the
    keyboard; zoom buttons step 0.5 on touch; Save-Data loads tiles when idle. A-U12 (measurement
    only) failed on the capture tool's surface choice, as S-U4 did in lane B; the tool fix is in,
    and A-U12 re-runs.
  - A22 verdict (2026-12-26, third A-U12 run, after the tool counted only frames after the pinch
    began): keep filter:invert. Pinch at --cpu 4 (SwiftShader, advisory): iPhone 13 day 0 / night 0
    slow frames; Pixel 7 day 1 (51.4 ms) / night 0; rAF p95 16.8 ms in every case; the night tile
    filter confirmed live (invert(1) brightness(0.92) saturate(0.6)). Night is not slower than
    day, so "Mobile later · night tiles" is not inserted; Mobile 15 still pinches night on a real
    phone.
- [x] **Mobile 9 fix 1 · The city-mask tiles read as before D5, and the kept chart holds them offline (USER REQUEST)** —
  Mobile 9's first review (2026-12-26, docs/mobile/reviews/mobile-9.json) kept four majors. Two are
  real and share one cause, the mask tile's URL: D5 made sampleCityMask read `tv('tiles/5/...')`,
  breaking UG3's "the diff touches none of sampleCityMask" (every city plan still came out
  identical), and "Keep this chart" keeps tiles/5 only on a retina screen in the base era, so
  offline an invented town's plan could change (L1.r0.1, L1.r0.2). Unit M9-F1 restores the line,
  lets the atlas worker hold the unversioned mask reads, and always keeps them in the pack.
  - Done when: M9-F1 passes (docs/mobile/units.json), then a re-run of Mobile 9 leaves no blocker
    or major.
  - The other two majors (C1, C4; with C2, C3, C5, one per profile) are faults in the review's
    combined acceptance, not in the atlas: its start reference rebase-9 was captured on Chromium
    141 and its screenshots were lost in the container reset (every city canvas hash matches
    across all units on one browser and differs only between 141 and 159), and it strings all
    17 units' checks together, so early pins (header 116 px, hover 32) fail after later units
    changed them on purpose. Fixed centrally before the re-run: a Chromium 159 capture of the
    lane's starting tree, and later units' pins replace earlier ones for the same key.
  - Carry (Mobile 9 review, four minors and a nit, for the re-run and Mobile 15): the worker can
    raise "A newer chart has been drawn" on a page already served the new page (L3.r0.1); a card at
    peek covers the thumb bar (L3.r0.3); the one-row phone header cuts the atlas title and nothing
    shows it whole (L5.r0.1); on touch screens a failed full-plate fetch blanks a loaded preview
    (L5.r0.2); the coarse-pointer pad observer never unobserves removed icons (L5.r0.3).
- [x] **Mobile 9 fix 2 · Save-Data's idle-only tile loading applies to touch screens only (USER REQUEST)** — the 2026-12-26 re-review of the atlas lane (docs/mobile/reviews/mobile-9.json, run on rebase-901 with bridge rebase-20 and M9-F1 included) left one real major, L2.r0.1: A-U7's `updateWhenIdle` under Save-Data is not gated on a coarse pointer, so a desktop with Save-Data on loads base tiles only when a pan ends. Unit M9-F2 adds `matchMedia('(pointer:coarse)').matches` to that one condition (mobile-build item "Mobile 9 (fix 2)"). Its other two majors, code.C1 and code.C2, were the combined acceptance pinning meta.atlas_sha and meta.index_sha to A-U12's own tree; tools/mobile-combine-accept.js now drops such per-unit tree pins (the review checks the tree against state.json app_sha), and with that the re-review's capture scores 0 failing keys. Minors carried to the next atlas pass, none blocking: L5.r0.1 the phone header cuts the title to 'Agrakh Nīmilkad Utheg — the …' on every phone profile, and the phone has no other place that shows it; L2.r1.1 (nit) vendoring Lora (D3) dropped its math subset, so the ≈ on the Contents 'Ways & Waters' card falls back to Georgia; L4.r0.1 (nit) the three UG9 jargon lists disagree (README bans 'save', the rubric and scorer ban click/app/settings); L4.r0.2 the UG9 scorer reads only VOCAB, not VOCAB_ST, although gates.md asks for both; from M9-F1's own review (nit) Keep fetches the unversioned mask tiles with the default HTTP cache mode, so an uncontrolled page could store a month-old tile after a TILES_V bump.
- [x] **Mobile 9 · Atlas lane review (USER REQUEST)** — five blind finder lenses on the lane's whole
  diff and its captures (delay-not-drop, desktop identity, tap correctness, bytes, voice). Each
  finding is reproduced and refuted; an opus/high judge rules. Surviving majors become fix items
  directly above this one.
  - Done when: no surviving blocker or major; the staged Pages copy and both desktops re-captured
    clean; docs/mobile/final.json written for the atlas (the FM8 reference).
  - Prerequisites: Mobile 4-8. Must pass before Filigree 2.
  - Carry (A-U1 review, minor): `safe center` on older WebKit; the transport bar's side insets on
    721-774 px landscape phones. Rule on both with the lane diff.
  - Carry (Mobile 8 reviews, three minors and seven nits): on 320-360 px phones the card's peek cuts
    the chart-point card's primary action (A-U9); after a long press with no trailing click, the next
    keyboard activation of a control inside the map is swallowed, and a long press on two coincident
    marks names the one underneath, not the one under the finger (A-U5). Nits: the sea-lane peek
    shows bare port names and drops an uncharted end; the journey bar never reads --card-half; a
    long name is cut with an ellipsis at peek; 12 px row padding shows fewer search hits; coarse
    zoomDelta also doubles the double-tap and +/- key steps; the Save-Data branch is not scoped to
    touch.
  - Carry (A-U4 review, minor; Mobile 6 rebuilds most of this chrome, so rule on what survives it):
    the attribution link's 44 px tab paints a blank parchment square above "Leaflet" in every coarse
    view, and at 568x320 it overlaps Follow the journey (that corner's tap leaves for leafletjs.com);
    with the era menu open over a card on portrait phones the raised top-right stack covers the
    card's close button; with the era list open in landscape the Layers button drops under the
    footer; 641-720 px landscape with a journey and a card open puts Speed and Reduced motion under
    the card; at 667x331 the two-row Company strip covers Follow/Stop the journey beside a card;
    "The Company" label overprints Groups & Powers beside a card on short screens; search
    suggestion rows stay 33 px (older than A-U4, outside the capture inventory); at 320 px the
    header clips Sim 6 px more and the journey timestamp runs under its close button; nits: chips
    past a one-row strip on narrow short screens scroll sideways with no cue.
  - Carry (A-U8 review, minors and nits): an open place card covers the whole thumb bar on portrait
    phones, so search, zoom, the layers mark and the sheet handle need the card closed first (two
    finders); in landscape the primary controls sit in the top row, not the bottom quarter (the
    accept file scores bottom25 on the portrait phones only); in the landscape side sheet 4 of 16
    layer rows need a scroll (12 reachable, up from 2); a second press of "Layers of the chart" does
    not fold the list; the one-row phone header cuts the title's gloss at "— the …" (iphone13) to
    "— the Wide W…" (landscape) and nothing else shows it in full; nit: the thumb-bar handle is drawn
    as three bars (reads as a menu), the card's as a grabber pill.
  - Carry (A-U10 review, minors): on pixel7 a thin bright tile seam runs into the letterbox below the
    chart (the floor zoom puts the tiles' padding past contentBounds on screen); on upright touch
    screens the night ground stays lighter at deep zoom too, not only around the letterboxed Whole
    Chart (two finders).
  - Carry (tool, A-U11's run) — fixed 2026-12-25, central: the capture's last desktop2x reach step
    (tapAtZoom on Epēshu after the reach walk) once found The Orondēs and Pebros's Army instead of
    Epēshu's marker and card with no file changed. The step now waits for a still chart and retries
    the tap once when Epēshu's card is not open; re-measuring A-U11's page matched its recorded
    reference exactly.
  - Carry (A-U11 review, one minor and a nit): on touch screens a failed full-plate fetch still swaps
    the loaded preview for the broken full image (im.onerror calls ov.setUrl(url)), leaving the chart
    blank (two finders); bullet 3's 250 KB holds as chart-art bytes only, counted from navigation the
    page has about 780 KB before the full plate starts (642 KB before the unit, already over 250 KB).
  - Carry (D7 review, nit): on landscape phones the "newer chart" notice (z 1600, 62-106 px) sits
    over the first rows of an open layers list.
  - Carry (D9 review, minors and nits): the keep row unhides only once the manifest, the caches and
    storage.persisted() resolve, after the layers mark has already scrolled, so on first open the
    layers list sits about 50 px lower; once every file is kept but storage is not persisted, the row
    still quotes the whole pack size though a press would fetch nothing; a war or imperial pack omits
    the modern tiles/5 that opening a city samples (sampleCityMask), so descending into a city
    offline in those eras logs failed requests; nits: the two new rows are outside the TDMOVE
    home/away handling, and a narrow (<= 640 px) desktop window that pressed "Keep the chart lit"
    keeps the wake lock, with no visible control, after it is widened.
  - Carry (tool, D9's run): the desktop2x repeat visit sometimes fetches eb-garamond latin-ext 400
    italic (165 requests instead of 164) with no file changed. Make the repeat-visit step wait for
    the fonts to settle, so a lane review never fails on it.
  - Done 2026-12-26 (third run, on rebase-901 with bridge rebase-20, M9-F1 and M9-F2 included): no surviving blocker or major, 5 minor/nit (docs/mobile/reviews/mobile-9.json). Staged Pages replay clean; docs/mobile/final.json holds the atlas reference (tiers B/C 3.40/4.20 on every profile; whole-chart chrome cover 2.6-3.6% on the phones).
- [ ] **Mobile 9 follow-ups · five minor atlas findings (not blocking; Filigree 2 does not wait on it)** — from the passing atlas lane review (docs/mobile/reviews/mobile-9.json): (1) minor: the phone header ellipsizes the title, so '— the Wide World' is shown nowhere on any phone profile (maps-site/index.html A-U8 phone header block); (2) minor: a failed full-plate download drops the 720 px city preview a phone already shows, leaving no plate (cityPlate's im.onerror); (3) nit: 'Keep this chart for the table' can read 'about 0.0021 MB' when little of the pack is missing (round to a sensible floor); (4) nit: vendored Lora keeps only latin and latin-ext, so the Contents ≈ falls back to the system serif; (5) nit: the UG9 scorer reads only VOCAB, not VOCAB_ST, and the three jargon lists (README, rubric, scorer) disagree on 'save'. Also open from M9-F1's review (nit): Keep fetches the unversioned mask tiles in the default HTTP cache mode. Run as one small atlas unit after Mobile 14, or fold into Anchor work on the same lines.
- [x] **Mobile 10 · Sim: vendored, reach and escape (USER REQUEST)** — three r128 and IM Fell
  English vendored (S6); 44 px controls, 13 px HUD text, page zoom unlocked, manipulation on HUD
  buttons (S5, S13); a "Return the court" tab and a close button on the full chart (S4, S11).
  - Done when: 0 foreign origins; 0 of 13 controls under 44 px (was 11); one tap restores the court
    and one closes the chart; the keydown handler unchanged; the desktop reference re-taken once.
  - Prerequisites: Mobile 3. Before Street 1.
  - Parallel lane (central, 2026-12-25, the owner asked for speed): the sim lane (Mobile 10-14) runs
    beside the atlas lane (Mobile 6-9) from a second checkout of this branch with its own loop
    state, mobile-build args {repo: <that checkout>, state: "docs/mobile/state-sim.json"} (forked
    from state.json after Mobile 5). The lanes touch disjoint files; their captures take turns on
    the capture tool's machine-wide lock. The central session merges each lane onto the branch
    through a third checkout, never into a checkout whose loop is running, so neither lane re-bases
    on the other's work. state-sim.json folds into the sim checkout's state.json before Mobile 14
    (the review reads state.json), and into the branch's when the lanes are joined.
  - First run (2026-12-25): D4 failed on the measuring setup, not the change (its own before/after
    capture diffed 0 px; three r128 and both IM Fell faces loaded; 0 foreign origins). The
    reference after-A-U4 carried the atlas only, R1's shot files were lost with the container
    reset, and the capture tool hooked the renderer only on the CDN route. Central fix: the tool
    hooks a same-origin three.min.js from its load event (SIM_LOCAL_HOOK, self-tested and checked
    in a browser), the sim lane re-takes a both-surface reference before D4 (ref_stale), and D4's
    acceptance scores desktop identity against that reference instead of R1.
  - Second run (2026-12-25): D4 passed (three r128 and IM Fell English served from vendor/, no
    foreign origins). S-U1 met its own bullets and failed only on keys its accept file never
    declared: a turned phone is a coarse pointer too, so landscape text rose to 13 px (was 10.5) and
    18 controls that could not be reached on a turned phone became reachable in ≤ 2 taps; the
    coarse-pointer CSS and the masthead script add 1,166 B to the first view; and the landscape
    close view drew 28 calls instead of 29 because the reach probe walks more ledger states on the
    virtual clock before the views are taken (canvas size unchanged, portrait views unchanged).
    Central ruling: those keys are declared, first-view growth ≤ 2,048 B and 0 requests, and the
    run's final page (rebuilt byte-for-byte from its edit log) passes every check against the
    ruled file, so the rerun starts from it. S-U2 was skipped behind it.
  - Third run (2026-12-25): S-U1 started from the rebuilt page and passed every measured check in
    all three of its measurements, but each review round found real small-screen layout defects
    from the taller 44 px rows. Fixed in the run: the open ledger covered the person card; Charts
    crushed the chronicle filter strip on a turned phone; the realm charts could not be scrolled by
    touch; the bottom of the Prosperity chart was cut off in portrait; the Overlays list ran off the
    top above an unfolded chronicle. Still standing after the second fix round: on a turned phone
    (844×340) the chronicle body shrinks from 193 px to 86 px (38 px during a war), and on a short
    coarse screen (667×375) the taller person card runs off the top, so its close cannot be reached.
    Central plan: sweep every small coarse layout against the pre-unit page at once, fix what it
    finds in one design, verify with the capture tool, and start the rerun from that page. S-U2 was
    skipped behind it.
  - Sweep (2026-12-26): three find rounds logged 46 defects (13 from the run, 28 new, 5 merged);
    three independent fix plans were judged and the best grafted; two fix rounds and an adversarial
    review left no blocker or major, and the page passed S-U1's accept file with desktop shots
    identical. It was 3-way merged onto lane B's S-U3-S-U5 page (no conflicts; desktop and touch
    smoke clean) and starts the fourth run. Its eight minors are carried to Mobile 14.
  - Landed (2026-12-26, fourth run): S-U1 passed first time on the sweep's page; S-U2 took five
    attempts. Its two review rounds moved the "Return the court" tab clear of the inspector and the
    herald's card on phones, and the chart's close button off the chart (fixed to the viewport
    corner, the panel capped to leave a band), so no painted name sits under it. Carried to Mobile
    14: the desktop full chart is up to ~20% smaller in windows 760-820 px wide (minor); the two new
    buttons show no hover tint on fine pointers, and the shortened Hide-the-court title is not in
    README section 3 (nits).
- [x] **Mobile 11 · Sim: device classes and honest frames (USER REQUEST)** — a device class chosen
  once at load (?dc=, pointer, short side, memory, cores), with creation-time levers only and no
  instance trimming (S2); the ladder on real frame time with upward recovery and a 30 fps phone cap,
  plus ANNALS.device() and ANNALS.deviceReport() (S1, S16); WebGL context loss survived without
  regenerating, and a pause while hidden (S3, S8).
  - Done when: the ladder's node unit test passes; the ladder fires within 10 s on a throttled phone
    profile and never at a virtual 60 fps; desktop calls and tris identical; fingerprints identical
    under both classes; a context loss restores the same world; ANNALS.stats() keys unchanged.
  - Prerequisites: Mobile 3 (D4). Runs in the second sim lane beside Mobile 10. Before Street 1.
  - Lane plan (2026-12-25, to land sooner): the sim lane splits in two. The second sim lane
    (worktree wt-sim2, branch mobile-sim2-lane, state docs/mobile/state-sim2.json) runs Mobile 11,
    then Mobile 12, which also takes S-U6 (resize and graphs canvas: it needs S-U4's pixelRatioFor,
    not the layout units). The first sim lane runs Mobile 10, then Mobile 13's S-U7, S-U8 and S-U9
    (S-U3 now depends on D4 and S-U7 on S-U2: neither used the unit before it). The lanes join when
    both are done: the second lane's commits merge into the first, its unit records fold into
    state-sim.json, and the next run re-captures the joined page. S-U10 (Night ink, and the last
    manifest regeneration) depends on S-U6 as well as S-U9, so it runs after the join; then Mobile 14.
  - First run (2026-12-25, second sim lane): S-U3 failed on its reference, not its code. after-D4
    (and rebase-22, taken the same way) recorded no sim controls on iphone13 and pixel7 and desktop
    targets_under_44 0/0, where B0 and every later capture of the same page record 53/56 controls
    and 20/20; the new worktree also lacked after-D4's shot files. Both fixers proved it and changed
    nothing. The lane's state now marks the reference stale (the loop re-captures it before S-U3),
    the shot files are copied in, and S-U3's page, rebuilt byte-for-byte, starts the rerun.
  - Second run (2026-12-25): S-U3 failed again on the tool, not its code: the capture tool took
    control inventories while the sim's loading veil still covered the page (a real 1300 ms timer the
    virtual clock does not drive), which also explains the empty phone lists in after-D4 and
    rebase-24; a usage limit then stopped the run before it could restore. The tool now waits for
    the veil (two captures of the same page agree on every field), the page was restored by hand,
    and the loop re-captures the reference before S-U3, starting from the second run's page.
  - Third run (2026-12-26): S-U3 passed (rebase-25 re-captured with the veil fix: 53/56/25/63/66
    controls, every profile's small-target count real). S-U4 failed only on the tool: its repo
    checks made --accept capture the atlas, which the sim-only reference after-S-U3 does not hold,
    so 8 atlas keys read "missing" with maps-site/index.html unchanged. The tool now leaves out a
    surface the reference lacks while that surface's file is the reference's; S-U4's final page
    (with the first fixer's 30 fps cap pacing fix) was rebuilt byte-for-byte and starts the rerun.
  - Fourth run (2026-12-26): S-U4 passed. S-U5's code met every check but the epeshu overview
    triangle count (21,420 lower everywhere): the capture's hidden-tab probe used to tick the opening
    camera flight inside Epēshu's LOD switch before the views; with the required pause it no longer
    does. Those five keys are now declared in S-U5's accept file, and S-U5's page, rebuilt
    byte-for-byte, starts the rerun.
  - Landed (2026-12-26, fifth run): S-U3, S-U4, S-U5 all passed. Phones (iPhone, Pixel, landscape)
    choose the phone class once at load (pixel ratio 1.6, no antialias, a 30 fps cap, floor 28 fps);
    desktops keep the desktop class (their own pixel ratio, antialias, no cap, floor 42 fps). The
    ladder reads real frame time and recovers; ANNALS.device() / deviceReport() report it. A hidden
    tab advances 0 sim days and draws nothing on every profile; a lost WebGL context parks the loop
    and resumes without regenerating. Reviews: no blocker or major; one minor and two nits carried
    to Mobile 14.
- [x] **Mobile 12 · Sim: kept for the table and kept lit (USER REQUEST)** — the sim service worker
  (same guard; returns early for maps-site/ on Pages; kill switch); "Keep the realm for the table —
  <size>" and "Keep the chronicle lit" (S6, S17).
  - Done when: offline reload reaches ANNALS.ready with 0 failed requests and the same fingerprint;
    the sim worker never answers a maps-site/ request; the size is within 5%; no clock token added.
  - Also S-U6 (debounced resize with the class pixel ratio; a capped graphs canvas), moved here from
    Mobile 13 by the lane plan under Mobile 11.
  - Prerequisites: Mobile 11. Before Street 1.
- [x] **Mobile 13 · Sim: resize, phone layout, ledger sheet, first touch, night ink (USER REQUEST)**
  — debounced resize with the class pixel ratio, and a capped graphs canvas (S9, S14); speed
  controls in a bottom bar and a compact landscape HUD (S10); the ledger as a three-stop sheet
  (S12); a first-touch hint card (S7); Night ink for the HUD, ledger and sheets (S18).
  - Done when: top chrome ≤ 10% of the height on iPhone (was 15-22%); ledger ≤ 35% at peek and ≤ 50%
    at half (was 60%); the hint shows once and never on desktop; HUD contrast ≥ 4.5:1 in both
    themes; the 3D scene untouched. The hint reads "One finger turns the sky · two fingers walk the
    land · spread two fingers to come near · touch to look · touch twice to journey"; Night
    ink reads "Night ink: lit by Tamar's dark hour" / "Day ink"; new aria-labels use table
    vocabulary (never menu, drawer, modal, dismiss, toggle, "Dark mode" or "Theme").
  - Prerequisites: Mobile 10 for S-U7, S-U8 and S-U9; S-U10 also waits for Mobile 12 (the lanes
    join first). S-U6 moved to Mobile 12 (lane plan under Mobile 11). Before Street 1.
  - Done 2026-12-26: S-U7, S-U8, S-U9 and S-U10 passed (S-U10 on its second attempt, after the
    lanes joined; its review-fix made the Chart/Annals toggle readable in Night ink).
- [x] **Mobile 14 fix 0 · UG3 on the live loop (central tool change)** — review mobile-14 L1.r0.1 (major):
  no capture checked determinism while frames run. tools/mobile-capture.js now records
  `sim.<profile>.seeds.<seed>.live` (as loaded, `?dc=phone`, every ladder rung, a hidden/resume) and UG3 scores
  each segment against a simDays chain stopped on the same days (docs/mobile/metrics.md section 4).
  - Done 2026-12-26: self-test 176 checks; a desktop + iphone13 capture of the lane's tree is equal on every
    segment for both seeds (the world and the gen/hist cursors match simDays day for day; 0 days pass while
    hidden); the combined acceptance of the lane passes with the record added and fails only
    `UG3.sim.desktop.epeshu.live.ladder` when that segment is broken.
- [x] **Mobile 14 fix 1 · Desktop resizes and the full chart as before; the core-count hint only sets the
  ladder's starting rung (USER REQUEST)** — review mobile-14 L2.r0.1, L5.r0.1, L5.r0.3 (majors), one unit
  `M14-F1` (docs/mobile/units.json): the 150 ms resize debounce for phones and coarse pointers only; DEVICE.rung
  seeds the ladder instead of flooring the pixel ratio for the session (iPhones report 4 cores or fewer); the
  close-button band in #mapPanel under (pointer:coarse) only, #mapClose clear of the chart on fine pointers.
  - Done when: M14-F1 passes its unit loop (mobile-build item "Mobile 14 (fix 1)"), then a re-run of the
    Mobile 14 review (extra unit M14-F1) leaves no blocker or major.
  - Prerequisites: Mobile 14 fix 0.
  - Run 1 (2026-12-26): failed only UG10.sim.iphone13.bytes (1027743 against 1027303, +440 transferred bytes);
    every other gate and check passed on all five profiles. The accept file declared no first-view growth and both
    fixers rightly kept the required code; restored. Central ruling: the unit declares up to 768 bytes and 0
    requests of growth (units.json).
  - Done 2026-12-27 (run 2): M14-F1 passed on all five profiles with 0 failing keys, desktop shots identical,
    first view +354 bytes (1027657, under the 768-byte allowance). On a fine pointer the resize refits at once
    (the 150 ms trailing call stays for every class); the core-count hint seeds the ladder (an iphone13 with 4
    cores starts at step 1 and climbs back to ratio 1.6); the close-button band is touch-only and the desktop
    chart is back to 658 px at 700x700. The review lenses caught the moved #mapClose covering the chart on
    fine-pointer windows 760 px or narrower; the fix round lowers the panel just enough to keep it clear and a
    fresh five-lens re-review found nothing.
- [ ] **Mobile 14 follow-ups · seven minor sim findings (not blocking)** — from review mobile-14 run 1
  (docs/mobile/reviews/mobile-14.json): the full chart opens only with the M key, so no phone can open it
  (L3.r0.1, L5.r1.1); after Hide the court, a watch-mode round trip brings the court back without the minimap
  and the Return-the-court tab (L3.r0.2); key and mouse hints stay on touch screens ("click to travel · Esc to
  close", "✦ M") (L3.r0.3); the phone ladder's rung 4 (20 fps) sits on the 0.05 s dt clamp, so a slow phone
  loses up to 37.5% of sim time (L1.r1.1); a 2x desktop window narrowed to 760 px or less now gets the phone's
  1.6 ratio (L2.r1.1); "Hide the court" is no longer within two taps on iphone13 or pixel7 (L3.r1.1).
  - Run 2 of the review (2026-12-27) confirms the chart's touch opener, the key hints on touch, the watch-mode
    round trip after Hide the court and the README title nit, and adds: on a landscape phone the herald's card
    sits over the open ledger sheet and its 22 s idle timer keeps bringing it back; the sim's chrome_cover probe
    is always 1 because #app counts as chrome, so the peek/half checks pass vacuously (tool); the live record's
    phone_cap segment is not capped when a capture runs with --query (tool); UG3's ?dc= and host-property
    matrix fingerprints are in no capture (tool).
- [x] **Mobile 14 · Sim lane review (USER REQUEST)** — five blind lenses (determinism, desktop
  identity, phone parity, lifecycle, voice), each finding reproduced and refuted, then an opus/high
  judge; majors become fix items directly above this one.
  - Done when: no surviving blocker or major; docs/mobile/final.json completed for the sim; the
    "sim_after_mobile_pass" features grep-confirmed in index.html (else the street block's sentence
    is edited).
  - Prerequisites: Mobile 10-13. Must pass before Street 1.
  - Run 1 (2026-12-26, start reference rebase-1401 = the pre-lane tree recaptured with the fixed tool): the
    mechanical gates passed (combined acceptance 0 failing over 13 units, UG2 0, drift 0, manifest ok, the
    feature grep complete); four majors survived (fix 0 and fix 1 above) and seven minors (follow-ups above).
  - Done 2026-12-27 (run 2, M14-F1 included, start reference rebase-1401): no surviving blocker or major, 8
    minor/nit (docs/mobile/reviews/mobile-14.json). Combined acceptance over 14 units 0 failing, UG2 0, drift 0,
    sim manifest ok, the live-loop record equal on every segment for both seeds, the sim_after_mobile_pass
    features grep-confirmed (street1_ready). docs/mobile/final.json holds the sim reference (device class,
    frame cap, pixel ratio, first view, reach and fingerprints per profile). Street 1 and Anchor 0 are unblocked.
  - Carry (D4 review, one minor and two nits): opened from disk (file://), index.html logs two
    console errors (the crossorigin script refused, then the fallback) before three.js loads; the
    load-failure message still says three.js "failed to load from CDN"; README still says three.js
    r128 comes from a CDN.
  - Carry (S-U5 review, one minor and two nits): the first frame after a hidden tab or a context
    restore sets rafMs = 0, so ladderNext returns early and skips its documented stall path (clear
    the sample window, restart the 4 s grace, zero the recovery accumulator); pre-hide samples and
    L.g carry over the hide, so desktop degrade timing after a tab switch differs (index.html
    ~7305/7403). The same resume frame sets prevMs = nowMs - 1000/60, feeding fpsAvg a made-up
    60 fps sample on every wake, against the comment that the stall reaches neither the ladder nor
    fpsAvg (~7381, ~7439).
  - Carry (S-U1 sweep review, eight minors, all coarse layouts only): on landscape during a war with
    two or more rebel houses the 61 px war strip covers the top 15 px of the chronicle chips and its
    title (a tap there flies to the battle); lineage rows are 44 px apart, so a phone shows 3-4
    generations where it showed 8-11; the person card shows 2-3 rows between its sticky header and
    Lineage bar on landscape; the portrait masthead grows 103 -> 163 px and the landscape chronicle
    covers most of the map; at 320x568 with the chronicle open the quick-icons row hides the war
    score; the turned phone's minimap shrinks 178 -> ~122 px; popovers cover more of an open
    chronicle or the masthead (each keeps its close). Full evidence: the sweep's result
    (workflow wf_9e4ad735-168, `minors`).
  - Carried from Mobile 12's unit reviews (2026-12-26; minors and nits, none blocking): (S-U6) the trailing 150 ms resize debounce also applies on desktop, so the 3D canvas no longer follows a window drag live (parity: a phone need must not delay the desktop; debounce only coarse pointers or add a leading call); (S-U6) a resize while the court is hidden (H or watch mode) redraws the open Charts canvas at the hidden fallback size (300x472), leaving its buffer up to ~4x its CSS height until the next 15-day refresh, never while paused (redraw only when #chron is shown, and on leaving watch/H); (S-U6, nit) a class-ratio change makes two setSize calls (setPixelRatio calls setSize); (D10) after the first visit the sim worker has already warmed the page, so 'Keep the realm for the table — about 1.9 MB' fetches 0 B and shows no change unless persist() is granted (the atlas D9 row behaves the same); (D10, nit) 'Keep the chronicle lit' stays pressed when the system releases the wake lock while visible (the atlas row shares the code); (D10, nit) the keep and lit rows are coarse-pointer only, a deliberate reading of 'present iff supported and secure'; (D10, nit) on 761-800 px touch tablets the open ledger (z-index 21, per the 2026-12-26 ruling) covers Pause and the slow-pace buttons until folded.
  - Carried from S-U10's review (2026-12-26; one minor, one nit): Day ink on touch falls below
    4.5:1 on hovered (tapped) chronicle entries and house rows; Night ink cannot be chosen on a fine
    pointer (only the automatic rule was meant to be limited to coarse pointers).
- [ ] **Mobile 15 · Real-device pass (OWNER-RUN)** — on a real iPhone (Safari) and an Android phone
  (Chrome), at the table. Check: the five tap views; drawer and card gestures; whether the layers
  rows stay open; 100dvh and safe areas; Keep for the table and storage.persist(); wake lock; night
  mode under a pinch; the sim's ladder; ANNALS.deviceReport(). Record real viewports in
  docs/mobile/devices.json; findings go directly above this item.
  - Blocked by: Mobile 9 and Mobile 14. Owner-run only (leave unchecked; take the next item). Before
    any default flip (R18, ST7).
  - Result (2026-10-05): R2 R7 R12 R14 R18 and ST8 overridden append-only and owner-confirmed;
    R6 ST7 ST9 ST19 kept; "mobile" blocks in both todo-inputs; Filigree 1 re-integrated (FM1-FM12).
  - Result (2026-10-05): tools/mobile-capture.js (123 self-tests), B0 captured twice with zero
    differing keys, mobile-build/mobile-review loop with whole-tree rollback; all review findings
    closed.
  - Result (2026-10-05): SE1a, SE2a, SE2b landed in job bodies; preludes byte-identical,
    street-drift green; Street 2 plan preview reads the overrides with no baked check loosened.
  - Also check (A-U0, untestable here): the atlas header and footer wrap and the map fit before
    the fonts land on Android (no Times New Roman/Liberation/Tinos: Noto Serif fallback) and
    Safari 16 or older (no size-adjust), and with a large minimum font size; IPA glyphs in the
    fallback range now render through the matched faces (none in today's place cards).
  - Also check (A-U1): the Contents heading on iOS Safari 17.5 or older (`align-items: safe center`
    is newer; an auto-margin centre would not need it); the transport bar against a side cutout on
    a 721-774 px wide landscape phone with the sheet closed (the inset rules stop at 720 px, and
    only from 775 px does the bar's 680 px cap leave 47 px each side).
- [ ] **Atlas reduced motion for its own animations (dashmove, copulse)** — the atlas's two CSS
  animations ignore reduced motion: `.route-line.playing` loops `dashmove` for as long as a journey
  is on, and `.glyph.copulse` pulses a new origin. Add one `@media (prefers-reduced-motion:
  reduce)` block to `maps-site/index.html` beside the existing rules that sets `animation: none` on
  both (the `@keyframes dashmove` and `@keyframes copulse` lines stay untouched), and let the
  playing route line follow the atlas's one motion state: `setRoutePlaying` adds the `playing`
  class only while `jReduced()` is false, and the `#jbar-reduce` change handler re-applies it
  (WCAG 2.2.2 and 2.3.3). Re-anchor by pattern, never by line number; if the Mobile atlas lane
  moved the journey bar (A-U8 puts journeys in the table drawer), apply the handler change where
  `getElementById('jbar-reduce')` now is. No second `matchMedia` and no new state: the living
  chart's still-chart control later writes the same `jrn.forceReduced` (LC2). A plain polish
  item, delegated per `.claude/CLAUDE.md` (sonnet/medium: CSS plus two class lines); not a living
  job.
  - Done when (scored by commands; T is a CDN dir built per `docs/living/README.md` §8.6):
    before the edit `node tools/mobile-capture.js --atlas --profiles
    iphone13,pixel7,landscape,desktop,desktop2x --unit LRM-before --server spawn --cdn-dir T
    --out docs/living/captures/LRM-before.json --shots-dir docs/living/shots/LRM-before`, after
    it the same with `--unit LRM` into `captures/LRM.json` and `shots/LRM`; the accept file
    `docs/living/accept/LRM.json` is the template of `docs/living/README.md` §5.9 copied
    verbatim (UG4 handled as that section says), `node tools/mobile-capture.js --lint-accept
    docs/living/accept/LRM.json` exits 0, and `node tools/mobile-capture.js --accept
    docs/living/accept/LRM.json --capture docs/living/captures/LRM.json --ref
    LRM-before=docs/living/captures/LRM-before.json` exits 0 with `"baseline": "LRM-before"`
    (UG1-UG3, UG6-UG8, UG10 with declared growth ≤ 160 B and +0 requests, UG11; UG5 and UG9
    waived with the template's reasons; only the page-byte keys the template declares may move,
    and shots within the mobile 0.005 diff tolerance: they are taken under reduced motion with
    animations off); a throwaway node
    script (in `mktemp -d`, never committed) that requires `tools/mobile-capture.js`'s exported
    `startServer`, `launch`, `resolveCdn` and `openPage` opens the atlas at 1366x768 with the
    hash `#journey=t0.5000` (the journey resumes paused at its midpoint), clicks `#jbar-play`,
    adds `copulse` to one `.mk.t-origin .glyph`, and reads `getComputedStyle(…).animationName`:
    `none` for `.route-line.playing` and for that glyph under emulated `reduce`; `dashmove`
    without it; `none` again with `#jbar-reduce` checked; `grep -c matchMedia
    maps-site/index.html` and the atlas clock tokens unchanged; each of
    `getElementById('jbar-reduce')`, `forceReduced`, `jReduceMq`, `function jReduced(`,
    `@keyframes dashmove` and `@keyframes copulse` still occurs in `maps-site/index.html` (the
    living `ANCHORS`); when `maps-site/data/offline-manifest.json` exists it is regenerated with
    `node tools/build-offline-manifest.js --atlas` and `--atlas --check` exits 0; zero console
    errors. Re-baselines: none edited here. `docs/mobile/final.json` (if already taken) is
    re-measured only by the mobile track's own re-run; Filigree 3 and Street 3 take their
    references at the start of their own runs (Street 3's GS.8 start digest; Street 1's
    `baseline.json` keys on the `index.html` sha, which this item never changes), so they pick
    up the post-edit atlas with no action.
  - Blocked by: Mobile 9 and Mobile 14 checked (an atlas edit inside an open lane breaks that lane
    review's reference, and a live sim-lane snapshot flags any `maps-site/` write).
  - Prerequisites: no mobile-build or mobile-review run live; never beside a Filigree 3 run (if
    Filigree 3 has started, this waits until "Filigree 4 · Review → punch list" is checked);
    never while a Street 3, Street 4 or Street punch run is live (Street 3 digests `maps-site/**`
    per run, GS.8: run it before Street 3 starts or between Street 3 runs, never beside one).
    Writes only `maps-site/index.html`, the manifest when present, and `docs/living/{accept,
    captures}/LRM*`.
  - Held patch (2026-12-31): built and scored in an isolated worktree (accept LRM passes against LRM-before:
    +39 B, +0 requests, desktop shots diff 0, computed styles `none` under reduce and with `#jbar-reduce`,
    `dashmove` without). Not landed: Filigree 3 has started, so this waits for "Filigree 4 · Review → punch
    list"; then apply the three-line patch (one `@media (prefers-reduced-motion:reduce)` rule, `on&&!jReduced()`
    in `setRoutePlaying`, `setRoutePlaying(jrn.on)` in the `#jbar-reduce` handler) and re-take both captures on
    that tree.
- [x] **Anchor 0r · Stage the track and the Filigree 2 reuse rows (docs-only, central, now)** — one
  docs-only central commit between mobile runs: stage `anchor-build`/`anchor-review` and
  `tools/anchor-drift.js` (hold, staged check, install window, snapshot/check/restore with an anchor
  GUARD, and the scorer `--lint-accept`/`--score` wrapping mobile-capture's
  `lintAccept`/`acceptScore`) under `docs/anchor/design/` with `DELIVERED.json`; write
  `docs/anchor/{README.md,rulings.json (AN1-AN33),units.json,.gitignore (shots/)}`; add four rows to
  `docs/filigree/README.md` § "7. Reuse map" that cite only literals present at HEAD (placement
  through `cityBox`/`ensureCityOverlay` with `placedAnchor` and the per-city record as a future
  contract; presentation timing; R21's Hordon/Maeges and Drāmūz rows → the exact Anchor 3 title; P15
  river crossings → slice C, never this track); insert this Anchor block. Checked by its own commit.
  **Done when** the commit touches only `docs/` and `POLISH.md`; every §7 pattern resolves with
  `grep -nF`; density bible and root `.gitignore` sha-unchanged; `node tools/street-drift.js` exits
  0; `node tools/living-drift.js --staged` unchanged; staged `.js` pass `node --check`;
  `DELIVERED.json` hashes match; no `Filigree data —` title. **Prerequisites** none; never during a
  mobile-build or mobile-review run; before Filigree 2.
  - Result (2026-12-25): staged and reviewed in seven review rounds (two runs) — 102 then 97
    confirmed findings fixed; blockers per round 11→3→1→0 in the second run. Gates G1–G15 pass
    (drift self-test 106/106, `--staged` 7/7, placements A/B/C chain_ok). Round 4's 15 fixes
    (7 major, 8 minor) re-checked by a final verify pass: all 15 hold; a contract audit found one
    more major (geom-live's `mismatch` key had no `contract:` bullet; fixed) and an end-to-end dry run
    of the helper commands found none. Gates G1–G15 pass again.
- [x] **Anchor 0 · Install the anchor workflows (central)** — central: once
  `node docs/anchor/design/tools/anchor-drift.js --install-window` prints `"open":true` AND
  `node tools/living-drift.js --install-window` prints `"edit_ok":true` (not its `open`, which
  stays false for good once Living 0 has installed), copy the staged anchor workflows to
  `.claude/workflows/` and `anchor-drift.js` to `tools/`, byte for byte; own commit, never with
  Living 0. **Done when** installed = staged = DELIVERED shas; other tracks' workflow shas
  unchanged; `anchor-drift --self-test` exits 0 (its op list equals `const OPS = [` in
  `tools/mobile-capture.js`); `mode:'plan'` previews return `chain_ok:true` in each Anchor 4
  placement (A, B and C, AN31) with no cycle; with 4o unanswered only Anchors 4, 4f, 4r, 8, 9, 9r
  show it in `blocked_by`, and in placement C Anchor 6, the Mobile rebase line, 7t, 7a, 7d, 7 and
  Living 1 are unblocked. **Prerequisites** Mobile 9 and Mobile 14 checked with no fix item open;
  Anchor 0r.
  - Done 2026-12-27: both install windows open (anchor "open":true, living "edit_ok":true); the three files copied
    byte for byte and the staged copies removed; other tracks' workflow shas unchanged; street-drift, living-drift,
    `anchor-drift --staged` and `--self-test` (106/106) exit 0. Previews: anchor-build Anchor 1a reason plan with
    chain_ok in A, B and C (dependency.ok false only on Anchor 0); anchor-review registration chain_ok in A, B and
    C; 4o shows only in Anchors 4, 4r, 8, 9, 9r (and 4f in B and C); in C, Anchor 6, 7t, 7a, 7d, 7, the Mobile
    rebase line and Living 1 do not wait on it. Central fix before the previews passed: relay agents handed back
    the helper's nested values as JSON strings, so the len/sum relay check failed twice on every build preflight;
    both workflows' crit() now decodes such a relay and keeps the decoded form only when it re-checks len and sum
    exactly (DELIVERED.json re-stamped for both). Next: Anchor 1a's accept files (central), then Anchor 1a.
- [x] **Anchor 1a · The harness, the camera baseline and the plan hashes (tool)** —
  `tools/anchor-measure.js`: the harness (`--capture`, `--ref`, `--compare`, `--declare`,
  `--compare-city-canvas`, `--root`, `--jobs`; all five `PROFILES` read from mobile-capture's
  export; shared lock; never port 8544; mobile-capture only as a subprocess with
  `--shots-dir docs/anchor/shots/<unit>`); camera probes (P1, P2, P5-P9, P12, pan sweep, bisector
  oscillation, every fly entry, a pinch descent); the generated-town set derived from the tree
  (`town-set@1a.json`: N and the kind split, 136 = 17/116/3 at HEAD; AN33) and `plan-shas.json` for
  all N towns generated by name (`ATLAS.descend` in a fresh page, url stable over two reads), per
  DPR class; camera baseline and remeasure rows with per-unit floors. No app file edited. **Done
  when** `--self-test` exits 0; two camera runs equal outside timing; known positives hold at HEAD
  (P1 dz ≥ 1.0 at Kanae; 0 base tiles at z10.5 on DPR > 1; `#chart=Maeges` gets Hordon's plan);
  static and live town sets equal; plan-shas N rows, 0 ungenerated, 0 twin duplicates, equal per DPR
  class and across runs; app tree and `docs/mobile/**` sha-unchanged. **Prerequisites** Anchor 0.
  Done 2026-12-28 (anchor-build run wf_b1023b08-b08: A1a-U1, A1a-U2, A1a-U3 passed): `--self-test` exits 0;
  baseline-camera.json, remeasure.json (12 confirmed, 2 revised: cam.poi_dest_drift 168.62 screen px against the
  dossier's 287 bound, and shift:ensurearrival-hijack 5.30 against 4.7, whose key also has a confirmed row),
  deferred.json (R3 handed to Living 3z), town-set@1a.json and plan-shas.json for every generated town;
  probes.json regenerated centrally from the tool's registry (adds plan-shas). Plan hashes depend on the
  browser's fonts: compare them only within one environment. Captures run 616 plan generations, so later
  anchor-build runs pass jobs 4. Central ruling (README, AN2): a key whose only remeasure row is "revised" takes
  its target from the measured value, never the dossier figure.
- [x] **Anchor 2 · The camera stays where the reader leaves it** — `maps-site/index.html` lifecycle
  code: the zoom cap never drops below the current zoom (owner answer 3); catchment hysteresis; a
  per-descent arrival token; exitChart and `#view` fixes (cap from the request; the writer's
  precision scales with zoom, so every view at z ≤ 4 writes today's exact string, AN8); every fly
  clamped to `min(request, capAt(dest))` at fly entry points only, with plan generation by pans,
  pinches and prewarm unchanged; overlay swaps wait for `moveend` only mid-fly; the base tile cap
  `Math.ceil(Z_STREET)+(RETINA?1:0)` so the print stays under every allowed zoom; a pass-through
  `placedAnchor(key)`. **Done when** anchor-measure scores 0.001 max ease-down after pans, 0
  cap-below-zoom events, 0 unrequested zoom changes, 0 timer jumps after input, exitChart and
  `#view` within tolerance, 0 fly overshoot, setView/pinch descents still generate (N minus twins
  equal to before), base tiles > 0 at z10.5-11.5 on four profiles in three eras; pins, clock tokens,
  panes, `city_canvas` and every live flag-1 literal unchanged; `#view` round-trip ≤ 0.5 screen px
  up to z11.5 and every reference `#view=` string unchanged; mobile identity with only the AN32
  code-unit byte leaves declared (each within [ref, ref + bound] on all five profiles, request
  counts unchanged). **Prerequisites** Anchor 1a.
  Done 2026-12-29 (anchor-build run wf_fcf4e4ea-8dd: A2-U1 passed, 3 attempts): anchor score pass with
  ease-down 0, cap-below-zoom 0, unrequested zoom changes 0, jumps after input 0, exitChart centre 0.1 px
  and zoom 0; mobile score pass with only the declared byte leaves (index.html gzip +1519 of 1601). Every fly
  goes through `flyCam`; exitChart restores the saved clamps without an animated `setZoom`. Released in
  v0.12.0-alpha.9.
- [x] **Roads 0 · anchor contracts and queue text (central)** — central, docs only: checked as soon as
  RC0-U2b and RC0-U3 of `docs/roads/units.json` have landed in their one commit (`docs/roads/plan.md` §6.0), in
  the normal case and in the §6.0 fallback alike. Holds Anchor 1b and Anchor 3 in code (`depends_on`). **Done
  when** that commit is on the tree.
  Done 2026-12-28: RC0-U2b and RC0-U3 landed in one commit (normal case: no A1b accept or expected file
  existed). An adversarial review of U2b found 1 blocker (T1 copy lacked the road inputs), 3 majors (the boot
  hunk broke once Anchor 4 appends its fetch, A3-U1 lacked the census write, keys no capture produces) and 9
  minors; all fixed and re-checked (patch dry-runs on both fetch-list shapes, anchor-drift, living-drift).
- [x] **Anchor 1b · The registration instrument and the Epēshu sheet (tool)** — extends
  `tools/anchor-measure.js`: print and art models; registration probes (P4, the road chamfer metric
  and the Sun Road offset written to `docs/anchor/measure/roads.json` for "Traced road network",
  P13, P14/P16 seam renders, P15 report-only, P18, P19, R1, R2); the 138-anchor ring table with a
  per-glyph (○/◉) convention block; G0-3 as a report only (fresh pages, `page.route`); baseline M0,
  remeasure, `deferred.json`; the **Epēshu scale sheet** (s 0.60-1.00 by 0.05, adaptive centre grid
  with `edge_hit`, coast fit and sim fit side by side, no preference) and its composite JPEG. **Done
  when** known positives reproduce (88 of 98 within 3 px and the 10-name over-3 px set; 39 > 5 px;
  Penthelon 112.8 ± 0.5; Summarch literal ± 0.5); tc-4 within ±0.25 rms and G0-12 within ±10 %; the
  sheet has 9 columns, 0 missing measures, both fits highlighted, 0 edge hits, 0 preference words,
  jpg ≤ 300 KB; `roads.json` has every road measure; two runs equal; app tree unchanged.
  **Prerequisites** Anchor 1a (Anchor 2 lands first by queue).
  Done 2026-12-29 (anchor-build run wf_de48a0f7-84c: A1b-U1, U2, U3 passed; U3 on its second attempt): the ring
  table covers 138 anchors (46 move, 91 keep, 1 remove); ○ convention ring + (−1, −1) chosen over 86 on-ring
  anchors, ◉ ring centre over the 2 on-ring ◉ anchors (thin evidence, AN4 default); `remeasure.json` holds 40 rows
  including both Summarch rows Anchor 3 cites; the Epēshu sheet has 9 columns, no edge hits, coast fit 0.60
  (E −3, S +12, coast rms 1.04 atlas px) and sim fit 1.00 (E +2, S +19, rms 1.79); jpg 284 KB; self-tests and
  `--write` against the expected bytes exit 0. Tool and offline data only; no app file changed.
- [x] **Anchor 4o · Epēshu's scale (OWNER CHECKPOINT)** — OWNER: pick Epēshu's scale s in [0.60,
  1.00] from `docs/anchor/measure/epeshu-scale-options.md` and its composite (coast fit about 0.6x /
  3.58 atlas px rms; sim fit about 1.0x). Recorded once in `docs/anchor/owner-answers.json` as
  `epeshu_scale_pick` (`from` = the sheet's sha, provenance only) with the sheet frozen under
  `docs/anchor/evidence/`; never asked again. In the same docs-only commit the central session runs
  `node tools/anchor-measure.js --probe epeshu-fit --s <pick> --out docs/anchor/measure/epeshu-fit-at-pick.json --cdn-dir <D>`
  (before Anchor 4's expected record, accept file and red record are authored; a later moved fit is
  re-fitted centrally, never re-asked) and records `anchor4_window`. **Done when** the pick exists,
  parses and 0.60 ≤ s ≤ 1.00. A polish run leaves this unchecked and takes the next item; it blocks
  Anchor 4 only (and through it 4f, 4r, 8, 9, 9r), never Anchor 6, 7a, 7t, 7 or Living 1 (AN31).
  **Prerequisites** Anchor 1b with its sheet gates green. Answer before Filigree 3 starts (Window
  A); else before Anchor 6 reaches the head (Window B: Anchor 4 above Anchor 6); else Anchor 4 and
  4f park above Anchor 8 (Window C).
  Done 2026-12-29: owner picked s = 0.60 (`epeshu_scale_pick`, from the sheet sha f54fcf50…, frozen as
  `docs/anchor/evidence/epeshu-scale-options@<sha>.{json,md,jpg}`) and, on a second question, placement "On its printed
  ring" (`epeshu_placement`; rulings.json overrides.AN9): the free coast fit moved the chart 12 px south, off its ring.
  `tools/anchor-measure.js` gains `heldFitAt` (the best coast fit with the anchor point inside the printed double ring,
  radius 5 atlas px); `epeshu-fit-at-pick.json` reads centre E −1, S +4, coast rms 2.46 atlas px, edge_hit false
  (free fit E −3, S +12, rms 1.04; Epēshīn Forum 7.85 px from the ring); `--check` against it exits 0.
  `anchor4_window` = A.
- [x] **Roads 1 · road data for Anchor 3 (central check)** — central: checked in the commit that lands the
  last of R3, R5 and R6 (`docs/roads/plan.md` §3 R6, §6.0), or, when all three are already on the tree when
  this line lands (as at 900b141: R3, R5 and R6 landed before RC0-U2a, the reverse of plan §7's order), by
  the central session in the first commit after the one that adds this line (at the latest the RC0-U2b/U3
  commit, and always before any Anchor 1b launch), once `node tools/roads-check.js --census-table`,
  trace-roads `all --check` and roads-to-ways `--self-test` exit 0 on that tree. Holds Anchor 1b (A1b-U2
  writes `road_data_sha256` into `g0-3.json`) and Anchor 3 in code (`depends_on`). **Done when** those three
  exit 0 on the checking tree.
  Done 2026-12-28 on the tree after e1eb72d (R3, R5 and R6 already on it): `node tools/roads-check.js
  --census-table`, `tools/trace-roads.py all --check` and `node tools/roads-to-ways.js --self-test` exit 0.
- [x] **Anchor 3 · Rings, not labels (anchor data; closes filigree R21: Hordon/Maeges anchor, Drāmūz marker)**
  — `tools/anchor-rings.js` moves the verdict-"move" anchors onto their printed rings at the
  measured per-glyph convention point: Summarch with every exact twin (factions seat, party rows,
  route waypoint; its literal in `maps-site/index.html`), Hordon onto its own ◉ off Maeges' dot,
  Paga, Drāmūz's marker; holds the trio (Anchor 6) and the census rows incl. Paril (Anchor 3c);
  keeps Penthelon, Kolens, Sjefenhold with reasons (Ūmak-nūs-Ion is deleted in Anchor 3c, AN5 override); regenerates
  gazetteer and manifest. Central: drop Filigree 2 inserts naming Hordon/Maeges or Drāmūz, check off
  any already written. **Done when** every moved row ≤ 0.5 atlas px from its convention point; every
  unmoved row byte-identical (incl. the 87 on-ring rows of the 98-anchor scope); 523/58 appears 0
  times; `--check` exits 0 twice and `--write` equals the expected output; `#chart=Maeges` gets
  Maeges' plan; trio plan-shas and `cityCanvasSha` unchanged; mobile identity with only the
  gazetteer/search rows and the AN32 data-unit byte leaves declared. **Prerequisites** Anchor 1b;
  AN4, AN5, AN7 overrides read first; before "Living · the sheet-wide sea mask (tool)";
  docs/roads/census.json, maps-site/data/traced-roads.json and tools/roads-to-ways.js landed (Traced road network R3, R5, R6)
  (held in code by the Roads 0 and Roads 1 lines).
  Done 2026-12-29 (anchor-build wf_18ad5bd6-856, A3-U1 passed on attempt 5): 37 anchors moved to their ring
  convention points, Summarch and its twins on (542,50.01), Hordon on its own ◉, Drāmūz marker (1335,1735);
  523/58 count 0; mobile identity green. The aliases/exceptions record bytes were copied from the reference
  patch (T1 for those two files is copied, not verified). Central notes for later items: Anchor 6's gate must
  also show each trio row left its baseline (an unmoved trio passes `--check --include trio`, units.json
  bullets 16-17); `tools/build-gazetteer.js` keys Mīth's etymology on 'mith mirdanak', so the 3c rename needs it
  re-keyed in the same unit.
- [x] **Anchor 4 · The two DM charts registered: one record, every reader** — one per-city placement
  record (`maps-site/data/city-registration.json`, by `tools/anchor-register.js` from the pick and
  the centrally written `epeshu-fit-at-pick.json`; fetched at boot in the existing data
  `Promise.all` and applied beside `CITY_ANCHORS` before the first `worldCityUpdate`, never inlined)
  read through `placedAnchor` by overlay, wash, POI halos, deep links, cap and fly target: Epēshu at
  the owner's scale and the interior coast best fit, with a print-land `clip-path` and a sea-toned
  fill in `pCityWash`; Summarch translation only. The best fit still leaves about 3.6 atlas px rms
  of coast misfit (more toward 1.0x); the clip, fill and crossfade hide it. **Done when** coast rms
  ≤ the sheet at s + 0.10 (replacing dossier P4's unreachable ≤ 2 screen px); 0.00 atlas px consumer
  spread; seam bands within the sheet's after-clip value × 1.10 + 0.5 px²; clip follows the image in
  every frame; fill ΔE ≤ 5; `--check` exits 0; atlas outside the footprints and `cityCanvasSha`
  unchanged; mobile identity with the AN32 leaves declared (bytes within bound; first-view, data and
  repeat-visit request counts exactly +1) on all five profiles. **Prerequisites** Anchor 4o
  recorded; Anchors 2 and 3; Mobile 6. Before "Mobile · Filigree 3 phone slice pass"; otherwise
  directly above Anchor 6 (Window B) or, if 4o is still open when Anchor 6 reaches the head,
  directly above Anchor 8 (Window C); Anchor 4f is raised below it in B and C.
- [ ] **Anchor 4r · Registration on real phones (OWNER-RUN, optional)** — OWNER-RUN, optional: on an
  iPhone and an Android phone check Epēshu and Summarch at z7.3 and the cap, the clip edge during a
  pinch, the fill tone, no ease-out after a pan, and the print under z11.5; notes in
  `docs/anchor/devices.json`; once "Anchor later · DM chart frames blend into the atlas" is checked, also pinch
  z7.3 → z9 over both feathered frames, table map on and off, noting stutter or a hard frame edge (frame-cost is
  advisory only). **Done when** notes recorded; findings above Anchor 5. Gates nothing;
  a polish run leaves it unchecked. **Prerequisites** Anchor 4. May share Mobile 15's session.

- [x] **Atlas: re-measure the map after the web fonts swap in** — the atlas sizes its Leaflet map
  once at startup (`fillZoom()` reads `map.getSize()`) and re-measures only on a window resize. The
  header reflows when the web fonts land (iPhone 13: 111 px on the fallback serif, 116 px with EB
  Garamond and Lora), so the `#map` box ends up smaller than Leaflet's cached size on every
  profile (iPhone 13 509 vs 518 px, pixel7 698 vs 693, landscape 215 vs 218, desktop 688 vs 691,
  desktop2x 820 vs 823) and fitZoom, minZoom and the view centre come from the pre-swap layout;
  on a slow phone the first view can differ by a tile row. Found while making the capture tool's
  first load deterministic (it now answers routed font files after the startup layout, so
  references pin the fallback-startup state). Fix in `maps-site/index.html`: one `ResizeObserver`
  on `#map` (or `document.fonts.ready`) that calls `map.invalidateSize()` and re-runs the existing
  fit (`fillZoom()`), with no second timer and no clock token. A plain polish item (sonnet/medium).
  - Done when: an iPhone 13, pixel7 and desktop capture (`tools/mobile-capture.js --atlas` with
    the fontsource `--cdn-dir`, under `docs/living/` or a temp dir, never `docs/mobile/`) shows
    Leaflet's `getSize()` equal to the `#map` box after the swap on all five profiles; the moved
    keys (zoom.min, share_visible, first-load tiles, the layers list height, the tap fixture) are
    declared in its accept file against the latest reference and every other key is unchanged;
    desktop shots move only by the refit (declared); zero console errors; the atlas clock tokens
    and `grep -c matchMedia maps-site/index.html` unchanged.
  - Blocked by: Mobile 9 and Mobile 14 checked (an atlas edit mid-lane breaks the lane review's
    reference). Prerequisites: as "Atlas reduced motion for its own animations" above (no
    mobile-build or mobile-review run live; never beside Filigree 3 or a Street 3/4 run).
  - Result (2026-10-06): moved into Mobile 4 as unit A-U0, ahead of D3. Once the fonts are
    vendored the race decides the first view on every load, so every later atlas unit would
    flake on it; see docs/mobile/units.json A-U0.

### Filigree for the Table (cont.) and the street research: the sheet spec, then the street bible

- [x] **Filigree 2 · Planning → sheet spec (USER REQUEST)** — from the bible alone: one coast, one
  river town, one painted city (default Pēshunor north coast / Aldorūs / Epēshu unless a challenger
  refutes them); label ranks per sheet (country / region / valley / city) on the existing reveal
  tiers (peaks and heights always, homesteads as dots, reserves as a green wash, only the river town
  gets a shield); the city rule (texture over type, fog as weather not as art); the overlay order
  locked (old survey under the live sheet, shut ways and muster days on top, swappable between
  sessions); the palette (bone paper, rust coast road, ocher arterials, rose-brown blocks, wet-blue
  water); the test contracts (hook, capture harness, gate views); build units in slices A ground /
  B ink / C city / D stack.
  - Input: `docs/filigree/density-bible.{md,json}` and the region.
  - Output: `docs/filigree/sheet-spec.{md,json}` (+ section drafts `spec/`, base crops
    `spec/assets/`); probes `gates/2-probes.json` (frozen before the spec exists, stamped with the
    bible sha and rulings; regenerated only by `resume:false`); gate views `gates/views.json`; gate
    record `gates/2-plan.json`; also `cold/`, `state/2-plan.json` (full list:
    docs/filigree/README.md §4).
  - Done when (cold-cartographer gate): two drafters on different models that may read ONLY
    `sheet-spec.{md,json}` + the base crops answer the probes frozen before the spec existed at
    ≥90% each, and draw sheet one (the region sheet over the north coast) as SVG whose layers
    follow the spec's paint order exactly, with every must class, no forbidden class (the region
    sheet's `/forbidden` plus the homestead classes), palette hexes only (`/palette/*/day` plus
    `/paint/wash_hex/*`) and exactly one shield at the river town; zero spec-silent decisions; zero
    blocking divergences between the two drafts; `sheet-spec.md` names no source post outside
    `## Provenance`; every bible must-rule traces to a spec rule and every spec rule to a build
    unit with machine-checkable acceptance; each slice A-D has a non-empty `/checks` list (every
    check with an id, cmd and expect); no homestead class in `/sheet_one/layers` or the region
    `must`; the gate views are the V1–V7 seeds at each band's midpoint. At most 2 fix rounds.
  - Run: `Workflow({name:'filigree-2-plan', args:{date:'YYYY-MM-DD'}})`.
  - Run 1 (2026-12-26): gate fail on G2.7,G2.9,G2.10,G2.11 (docs/filigree/gates/2-plan.json). Sheet spec: 204
    rules, 33 units (A 9 · B 8 · C 7 · D 9); the cold drafters answered 100%/100% of the probes with 0 blocking
    divergences in round 2 (G2.8 pass). Left: 9 gap guesses the spec does not answer (G2.7: river caps, lining
    figures, letter-spacing units, layer order, relief cells); 22 red-team contradictions, most of them bible
    amendments with the fix stated (G2.9; two are spec bugs: the atlas and sim share one localStorage keep key,
    and the fog seed has no snapshot day when no tidings layer is on); two legend lines in a modern voice
    ("forest reserve", "shaded relief", G2.10); and G2.11 counted a drafter's read of the harness's saved
    overflow of its own allowed read of sheet-spec.json. The outputs are committed as the resume cache.
  - Bible amended 2026-12-26 (central, Filigree 1 amendment run): the 14 bible-side contradictions of run 1
    (italic floor 12 px, FM4 exact 44 px pads, B-06 highest summit per canon range, class ranks, B-27 rank 8,
    B-46 region entry = Z_TIER_C 4.2, B-28 settled zoom, B-57 city tone pane, fog default day, B-32 slices B-D,
    one slice lettering, B-47 Elder Chart exemption, no hover-only halos, the Elder Chart label) applied to the
    committed bible; the blank-hex gate passed again (61 rules, 12/12 hexes >= 5/6, 100% instances,
    checklist 27/27). Job 2 re-runs from fresh probes and a fresh spec.
  - Run 2 (2026-12-27, fresh spec on the amended bible): gate fail on G2.9 alone. 217 rules, 33 units; cold
    drafters 100%/100%, 0 blocking divergences; G2.7, G2.10, G2.11 now pass. The red-team found 17 new places
    where the fresh spec goes beyond the bible, so the strict loop does not converge. Owner answers 2026-12-27
    (docs/filigree/owner-answers.json): spec leads, bible follows (G2.9 counts only spec-side and owner-side
    contradictions; owed items are applied to the bible afterwards and re-tested by the blank-hex gate); one name
    ink per ground; the week plate keeps its orientation paint; the committed sample is the tidings default.
  - Run 3 (2026-12-27, resumed from the red-team under the spec-leads rule): gate fail on G2.9 alone. The red-team
    labels each item spec, owed or owner; the first pass found 17 spec-side, 6 owed, 1 owner; after one patch the
    last pass found 7 spec-side and 14 owed (each owed item quotes its §20 line). Units, checks and both cold
    drafters re-ran clean (217 rules, 33 units). Next: the patch/red-team pair repeats while spec-side items remain.
  - Run 4 (2026-12-27, the patch/red-team pair repeated up to four times): does not converge. Spec-side items per
    pass 7, 13, 8, 13; owed 14 to 21; two owner items (region town names doubling the print's lettering; the
    long-press 600 ms vs today's 500 ms). Cold drafters still 100%/100%, 0 blocking divergences.
  - Blocked by: Filigree 1 (preflight refuses by throwing an Error naming the gate, which the run
    treats as blocked; needs `gates/1-research.json` passed and the bible unchanged since).
  - Prerequisites: owner glance at rulings R1, R5, R6, R7, R9, R18 (defaults apply otherwise; R7 and
    R18 now carry the mobile overrides). Mobile 2 checked (phone capture contract, per-slice phone
    check); Mobile 4-9 checked (absolute bands, the tap resolver, the table drawer, the card sheet
    and ?t= rasters the spec plans against); no edit to index.html or maps-site/index.html in
    flight. First run its `mode:'plan'` preview (the live gate of Mobile 2's filigree edit).
    Docs-only.

  - Done 2026-12-27 (run 5, graded G2.9 per the owner's answer): cold-cartographer gate pass. 217 rules, 33 units
    (A 9 · B 8 · C 7 · D 9); both cold drafters 100%, 0 blocking divergences. G2.9: 15 spec/owner items graded by
    independent skeptics (4 refuted, 5 minor, 4 major, 2 blocking: the region town names and the long-press, both
    settled by the owner); all 6 blocking and major items confirmed fixed; the 5 minor ones are listed in
    gates/2-plan.json for Jobs 3 and 4; 21 items are owed to the bible (each quotes its sheet-spec §20 line).
    Next: "Filigree bible — apply the owed items" above Filigree 3.
- [x] **Street 1 · Research → street bible (USER REQUEST)** — measure and read what the street view
  must stand on: write the probe (`tools/street-probe.js`: its own read-only server, a virtual clock
  that makes calls, triangles, object counts and sim fingerprints exact); freeze nine camera views
  SV1–SV9 of Epēshu and the procedural seed `tamar1374` (the Forum, the gate at the dark hour, a
  ward, a bridge where caravans queue, the far band, a door at R 9, a procedural town, Wood Quay in
  weather, the far sky) and the street-off baseline at each; answer fourteen targeted questions,
  q02–q15 (q01 is the probe itself; topics in order q02–q15: the clocks and the dark hour, caravans
  and a stateless queue, every determinism debt, street data, facades and instancing, LOD and the
  near plane, keys, hash and the seed writers, weather and the R13 fog source, the R12 notices,
  Epēshu canon, Patrinaic words, shadows and the degrade ladder, r128 facts, the class map; the
  id-to-topic table is design/workflow-1-research.md §3.1, the QUESTIONS list in
  street-1-research.js); then a street bible mapping each of the 17 pieces and 10 bronze-age
  analogues to classes with their driving state (seeded gen, sim read-only, keyed render, notice),
  reusing the filigree density bible's class ids. A bible, not a renderer.
  - Input: `docs/street/research-dossier.md`, `docs/street/todo-inputs.json`,
    `docs/research/streamed-streets.md`, `index.html`, `docs/filigree/density-bible.json` and
    `maps-site/data/` (read-only), `lexicon/patrinaic.json`.
  - Output: `docs/street/street-bible.{md,json}`; evidence `docs/street/research/q01–q15.json`; the
    probe `tools/street-probe.js`; frozen fixtures `docs/street/gates/views.json` +
    `gates/view/SV1–SV9.jpg` and the baseline `gates/baseline.json`; gate record
    `docs/street/gates/1-research.json`; also `gates/1-view-answers.json`, `state/1-research.json`
    (full list: `docs/street/README.md` §4).
  - Done when (blank-street gate): two blind appliers on different models (sonnet/high, opus/high),
    holding only the bible, the frozen views and their stills, the baseline and greps of
    `index.html` (and, for filigree class ids, the filigree density bible and `maps-site/data/`),
    each name for every gate view SV1–SV8 (SV9, the far sky, is measured and frozen
    but not scored) the tier the bible's rule gives and six bible classes that must be present
    there, each with the bible's driving state and a source ref that resolves (sim literal,
    keyed-stream key, notice class, probe metric or filigree class id): tier exact 8/8; class
    agreement ≥5/6 on ≥7 of 8 views and ≥4/6 on all; ≥5 of 6 refs resolve per applier per view and
    ≥90% overall; zero "bible silent"; checklist 27/27; the bible declares no new sim state and
    lists every determinism debt the grep finds; caps ceilings numeric for SV1–SV9 and at or above
    the baseline; the probe is deterministic on a double run and its fingerprint changes when one
    caravan's departure day moves; zero banned vocabulary; at most 2 follow-up rounds, else leave
    unchecked with the returned `polish_inserts` (`Street gap — …`, directly above Street 2; skip
    any already queued).
  - Run, in a fresh session: `Workflow({name:'street-1-research', args:{date:'<today, YYYY-MM-DD,
    from the session environment>'}})` (today = the date the session environment reports, e.g. `date
    +%F`); if the name does not resolve, use
    `scriptPath:'/home/user/annals-kingdom/.claude/workflows/street-1-research.js'`. Optional first
    step: the same call with `mode:'plan'` (not a polish result); compare `agents_bound` with README
    §11 (180; plan mode needs Filigree 1 passed too) and stop if it grew. A thrown `prelude drift:
    …`, `anchor lost: …` or `missing inputs: …` is a run fault: no release, note it, fix per README
    §12 (never by editing a filigree script). Match thrown strings after the `<job>: ` prefix. On a
    rerun keep `resume:true`: frozen views are never re-frozen (`fixtures changed (moved: SV1, ...);
    delete docs/street/gates/views.json and docs/street/gates/view/ to re-freeze`).
  - Blocked by: Filigree 1 (`docs/filigree/gates/1-research.json` pass, full, unforced, bible
    unchanged; otherwise the preflight throws `street research waits for the density bible …`,
    treated as blocked; this holds for `mode:'plan'` too, so the plan-mode check cannot be done
    before Filigree 1 passes). Thrown-string classes (blocked, run fault, infra):
    `docs/street/README.md` §1.6. Runs after the mobile sim lane (Mobile 10-14) so the frozen views,
    the baseline and STATS_KEYS are measured on the phone-ready sim; if Filigree 3 later moves the
    sim, Street 3 re-baselines (the `rebaselined` note; it does not re-resolve view focuses; README
    §12). After a later Filigree 1 re-run, re-run Street 1 with `resume:true` (README §12).
  - Plan preview 2026-12-27: agents_bound 182, not the README's 180. The script is unchanged since delivery
    (street-drift ok); README section 11 counts Verify as 30 where lensMax gives 32. Full run started 2026-12-27.
  - Prerequisites: the street delivery commit (scripts, `tools/street-drift.js`, README, dossier,
    todo-inputs, rulings, design docs) is in the checkout; verify with `ls
    .claude/workflows/street-1-research.js docs/street/README.md tools/street-drift.js && node
    tools/street-drift.js` (the first release cut after it absorbs the delivery commit; there is no
    delivery tag). Docs + the read-only probe; never edits `index.html`, `maps-site/**` or
    `docs/filigree/**`. Mobile 0 checked (ST8 override and the street "mobile" block written);
    Filigree 1 checked on the re-integrated bible; Mobile 14 checked. After it passes, grep
    docs/street/street-bible.md for "## Phone (mobile block)" and SM1-SM11 (if absent, insert
    "Mobile · phone criteria into Street 2 (contingency, script)" directly above Street 2).

  - Done 2026-12-27 (full run, 1 follow-up round): blank-street gate pass. Street bible with 28 classes; both
    appliers name the tier exactly on 8/8 views; class agreement at least 5/6 on 7 of 8 views (minimum 4/6); 100% of
    refs resolve; bible silence 0; checklist 27/27; probe deterministic. Gate record docs/street/gates/1-research.json.
    One gap queued above Street 2 (the sim fingerprint is view-dependent).
- [ ] **Street gap — the sim fingerprint is view-dependent (baseline.json); Street 3 compares walked-on vs walked-off only**
  - From Street 1 (2026-12-27): the probe's sim fingerprint differs between frozen views, so a view's baseline cannot
    be compared across views; Street 3's determinism check compares the same view walked on and walked off.
- [x] **Street 2 · Planning → street spec (USER REQUEST)** — from the street bible alone: the tiers
  and the refine rule (screen-space error off `CAM.radius`, hand-rolled in/out hysteresis pairs
  inside the settlement band), the streaming queue (quads a pure function of seed and quad id, ≤6
  jobs and a triangle cap per frame, an LRU with dispose that stays coarse when full, own culling),
  the ≤250 ms ease (R6), near facades and the street surface (Epēshu marble per ST12, ruts, kerbs,
  thresholds, ground on the grid per R22), instanced stalls, carts and crowds, render-only caravan
  queues (spacing at donkey pace, fords and one-lane bridges crossed in turn, toll halts as a dwell,
  gate leaves shut while the drawn dark hour lasts), the sky (cloud deck and shadows row, the
  weather dial, the R13 fog copy), the layers rows and `street=1` (default off, R18), the
  seed-parser fix (ST18) before `notices=` (R12) is read, the herald's tidings, per-view caps, the
  determinism contract, the STREET block and its declared hook lines, and build units in slices S0
  instrument / S1 streaming / S2 near detail / S3 life / S4 sky and layers.
  - Input: `docs/street/street-bible.{md,json}`, `gates/views.json`, `gates/baseline.json`; the
    filigree notices contract (read-only).
  - Output: `docs/street/street-spec.{md,json}` (+ section drafts `spec/`); probes
    `gates/2-probes.json` (frozen before the spec exists); the tidings fixture
    `fixtures/tidings.json` (frozen); gate record `gates/2-plan.json`; also `cold/`,
    `state/2-plan.json`.
  - Done when (cold-engineer gate): two blind readers on different models (sonnet/high, opus/high)
    that may read ONLY `street-spec.{md,json}` answer the probes frozen before the spec existed at
    ≥90% each, with zero schema-path guesses; no spec-probe pointer is null; every bible must-rule
    traces to a spec rule and every spec rule to a unit with machine-checkable acceptance; the unit
    DAG is acyclic with ≤9 units per slice and unit files only `index.html`, `tools/street-probe.js`
    and `docs/street/{fixtures,shots,device}/**`; every slice has a `/checks` list with the
    mandatory checks; caps for SV1–SV9 within the bible ceiling, the far views equal to the
    baseline; the determinism contract allows only keyed streams and read-only sim state; every
    hook line is declared, marked, replaces one whole `index.html` line and holds no filigree
    anchor literal; the block placement literal sits on exactly one `index.html` line; the spec's
    fade.ms (≤250, R6), max_jobs_frame (≤6, ST9), tri_cap_frame, resident_tris and traffic s0/T/v0
    are numbers, there are ≥3 caravan tiers, and every hysteresis pair sits inside 2200 (SG2.16);
    fixed probe answers have no unfilled placeholders; new hash params never end in `s` and
    `notices=` is read only after the S0 parser unit; no source-post name outside `## Provenance`;
    zero banned vocabulary. At most 2 fix rounds.
  - Run: `Workflow({name:'street-2-plan', args:{date:'YYYY-MM-DD'}})`. A re-run on an unchanged
    bible, rulings and spec files returns `already passed` and leaves `street-spec.json` alone; to
    redo, delete `gates/2-plan.json` or pass `resume:false`.
  - Blocked by: Street 1 (`docs/street/gates/1-research.json` pass, bible unchanged; the filigree
    density bible and the cited filigree rulings unchanged since Street 1; a thrown Error otherwise,
    treated as blocked).
  - Prerequisites: owner glance at ST1, ST2, ST5, ST8, ST10, ST12 (defaults apply otherwise).
    Docs-only. Data items it finds go directly above Street 3 as `Street data (S3) — …`. Mobile 2
    checked; first re-run its `mode:'plan'` preview (the live gate of Mobile 2's street edits);
    SG2.17 (/device_classes) joins its gate.

  - Done 2026-12-27 (full run, 1 fix round): cold-engineer gate pass. Street spec with 33 units (S0 4 / S1 9 /
    S2 6 / S3 7 / S4 7), 35 probes; blind readers 94.3% and 91.4%; all 18 SG2 criteria pass. The plan preview
    first failed its chain on a relay that shortened three long ruling texts; a fresh preview held. Four data
    items queued above Street 3. Gate record docs/street/gates/2-plan.json.
- [ ] **Notch safe-areas** — add viewport-fit=cover + env(safe-area-inset-*) padding
  on the header/dock so notched phones in landscape don't clip controls.
- [ ] **Trackpad gesture feel** — after real-finger feedback: tune the sim's pan gain
  and the atlas handler's pinch sensitivity so both apps feel identical.
- [ ] **Region-chart zoom-through** — evaluate footprint-anchoring the REGION MapArt
  (Rhusagos, Relkor…) at mid zooms the way cities anchor at street zooms; keep modal
  where the geometry doesn't fit.
- [ ] **Uncharted-band softening** — the parchment grain pops in abruptly near z6.8 in
  open country; ease it with the same opacity ramp the base uses.
- [ ] **Data fetch cache-busting** — append the app VERSION to data/*.json fetch URLs
  so local demos never show stale cards after a data edit (Pages ETags already handle
  the deployed site).
- [ ] **Tier-hidden markers intercept clicks** — invisible (tier-faded) route waypoints
  still capture pointer events and can steal clicks from markers beneath them
  (pre-existing Leaflet pane quirk): set pointer-events none on faded panes.
- [ ] **Ghost hovers on faded lines and fills (desktop)** — at tiers where the realm, district,
  way, lane, route and trail panes are faded to nothing, their invisible paths still answer
  desktop hover and click (Leaflet's `path.leaflet-interactive` overrides the pane's
  pointer-events): at the world view a realm name tooltips and opens from an invisible fill, and
  over a city an invisible road or packet lane does. Mobile 5 (A-U3) stops this on touch only and
  keeps desktop identical. Owner call: keep the hidden hover as a discovery aid, or make faded
  lines and fills inert on desktop too (one CSS rule; declare the desktop change).
- [ ] **Sim ↔ atlas continuity** — matching deep-link vocabulary both ways
  (sim `#goto=` ↔ atlas `#chart=`), so cross-links can land on the same place.

- [x] **Census second pass — orphan ○ dots & unmarkered towns** — the snapping lab
  exposed ~28 strong unclaimed ring-dots incl. printed towns with no marker at all
  (Parli, Mūmakon, Ilongazoro, Ūgdon, Kroton, Tōron; Tasta and Nhandar visible bare
  by Gizalīs) and one marker whose label is unfindable at its coords (Pish — likely a
  mis-transcription in that dense cluster). Transcribe the orphans' labels, add
  markers, resolve Pish. The ◉ major-city sweep is DONE (15 found, 10 added
  v0.9.12); only ○ towns remain. Artifacts: lab_orphans.json, lab_assign.json,
  lab_ncc_r1.npy in the session scratchpad. Consider whether ◉ majors should reveal
  a tier earlier than lesser towns.
  - Research 2026-12-27: 162 rings (16 double), 18 printed towns to add, Pish/Paril/Ītor Hāspira/Pomos/Ishin
    moved, Drāmūz made a major city; see docs/research/roads-and-census.md and its owner answers.
  - Plan 2026-12-27/28 (`docs/roads/plan.md` §4; owner answers in `docs/research/roads-and-census.owner.json`): the
    printed names are Paril (not "Parli"), Krot (not "Kroton"), Ilongazor, Phumkhar, Neth and Bēgrokh Amar. This
    item adds markers only (`tools/census-rows.js`: the 18 printed towns, 16 markers for anchors that had none, and
    Drāmūz made a major city); "Anchor 3c · The census rows" moves the trace records, applies the five renames
    and deletes Ūmak-nūs-Ion (a duplicate on Iimak-nūs-Ion's lettering). By owner answer `census_towns` the 18 added
    towns are full towns, and their anchors land in Anchor 3c: Ernbury, Ūgdon, Herītor, Mūmakon, Tōron, Hauk, Tolēmi, Therel, Nīs, Rhelbe, Guzhub, Tasta, Nhandar, Hemer, Krot, Auloron, Mānūs, Rābamīth.
  - Central note 2026-12-29 (rulings.json overrides.AN4, clause 2): Settlements marker points are per glyph (○ ring + (−1, 0),
    ◉ ring + (0, +2)). C1 amended the same day (`docs/roads/units.json` text and the held `docs/roads/C1-census-rows.patch`):
    `convention_vs_a3_markers` compares each Anchor 3 marker against its own glyph's point (new stderr field
    `convention_offset_double`, [0,2] over the matched ◉ rows). On the Anchor 3 reference tree it reads Paga (−0.04, −0.03)
    and Drāmūz (−0.45, +0.26), so C2 no longer stops on them; the ○ point stays (−1, 0), equal to roads-check's.
    The ◉ question above is not census data work: it is deferred to "Census later · ◉ majors reveal a tier
    before lesser towns" (directly below Anchor 9r, owner-gated).
  - Done 2026-12-30 (C1+C2, c2fde33; C3 central): `tools/census-rows.js --write` added the 18 printed towns (minor) and
    16 markers for anchors that had none, and made Drāmūz a major city: 165 Settlements markers, gazetteer 176 → 194,
    16 ◉ each claimed. convention_source: per-axis median of (marker − ring) over 106 matched single-ring rows of
    `docs/roads/census.json` with a marker within 3 px; convention_offset (−1, 0), equal to roads-check's
    convention_point; ◉ point (0, +2); Anchor 3's own markers read Paga (−0.04, −0.03) and Drāmūz (−0.45, +0.26)
    from their glyph points. AN4 note: the five a3c-owned rows (Ītor Hāspira, Ishin, Pomos, Paril, Pish) keep their
    markers until "Anchor 3c · The census rows" moves them, and the five renames and the Ūmak-nūs-Ion deletion wait
    for it too. Checked by `roads-check --census --phase census` (pass), `--census-resolve` (16/16, 0 page errors),
    plan-shas (unexpected_changed 0), the census-set (unchanged) and `docs/roads/accept/C2-mobile.json` on all five
    profiles. The ◉ reveal-tier question stays with "Census later · ◉ majors reveal a tier before lesser towns".
- [x] **Anchor 3c · The census rows (anchor data)** — `tools/anchor-rings.js --include census`
  (files += `maps-site/data/city-traits.json`): Shengo, the five trace records (Pomos, Ishin, Pish, Ītor Hāspira,
  Paril; Ūmak-nūs-Ion is deleted, not moved) and any anchor whose marker the census added or moved, onto their
  rings with their twins; the five renames of `docs/roads/census.json` `renames`, each named old → new and applied
  to marker, anchor and gazetteer together (for Mīth also the `city-traits.json` key and every string value naming it):
  Mīth Mirdānak → Mīth Mīrdak, Ilongazoro → Ilongazor, Phumkha → Phumkhar, Netho → Neth, Bēgroth Amar → Bēgrokh Amar;
  the deletion of both Ūmak-nūs-Ion records (a duplicate on Iimak-nūs-Ion's lettering, which keeps r010; AN5
  override, owner 2026-12-27); the 18 added anchors of the census towns (owner answer `census_towns`; each
  `{atlasX, atlasY}` at the ○ convention point, `kind:'village'`, `harbor:false`, `sea` by Anchor 3's rule,
  `prov:'trace'`, keyed by the printed name):
  Ernbury, Ūgdon, Herītor, Mūmakon, Tōron, Hauk, Tolēmi, Therel, Nīs, Rhelbe, Guzhub, Tasta, Nhandar, Hemer, Krot, Auloron, Mānūs, Rābamīth;
  gazetteer and manifest regenerated; the town set re-derived (`town-set@3c.json`: N = 136 − 1 + 18 = 153,
  `added` 23 = the 18 + the five renamed, `removed` 1, `renamed` the five pairs), every added name listed with
  its plan sha taken by name (the five renamed towns re-seed by name; none is in the trio), and the profile and
  tap samples frozen once in `samples.json` over the 153 names (AN33). Then the central session marks the mobile
  reference stale (data-only change) under the mobile rules and re-takes `docs/mobile/controls.json` (the
  renamed and deleted buttons). **Done when** as Anchor 3 for these rows (≤ 0.5 atlas px; unmoved rows
  byte-identical; trio plan-shas and `cityCanvasSha` unchanged); plan-shas N rows with 0 added names missing;
  samples frozen; `node tools/roads-check.js --census --phase 3c` and `--census-resolve --names 3c` exit 0;
  `grep -o 'Mirdānak\|Ilongazoro\|Ūmak-nūs-Ion\|Phumkha\b\|Netho\|Bēgroth' maps-site/data/*.json | wc -l` = 0;
  mobile identity with only the gazetteer rows and the AN32 data-unit byte leaves declared (the 18
  `city-anchors.json` rows and the five spellings among them); `ref_stale` step recorded. **Prerequisites**
  "Census second pass — orphan ○ dots & unmarkered towns" and Anchor 3.
  Done 2026-12-30 (anchor-build wf_61a551d0-411, A3c-U1 passed on attempt 1): census rows and twins on their
  rings, the five renames applied to marker, anchor and gazetteer, both Ūmak-nūs-Ion records deleted, the 18
  census towns added as anchors; town set N 153, plan-shas 153 rows, samples frozen; roads-check `--census --phase
  3c` and `--census-resolve --names 3c` exit 0; old-name grep 0; mobile identity green with the 64 declared keys.
  Central: `docs/mobile/controls.json` keeps its B0 inventory with the census applied (Ilongazor, Neth, Bēgrokh Amar
  re-keyed, Ūmak-nūs-Ion dropped; a full desktop re-take lists only the 64 controls today's tiered atlas shows at
  its opening zoom and would drop 135 town buttons from the phone reach checks); `mobile_ref_stale` noted after
  Anchor 3c (mobile `ref_stale` already true since C2). Review: no blocker or major; one minor (Shengo's stored sea side) and two
  nits (old `#place=` links, plan-shas setView rows) raised as "Census follow-up · Shengo's sea and old place links (central)".
- [x] **Anchor later · Summarch scale** — raised by anchor-build 2026-12-29: deferred.json probe summarch-coast tripped
  (rms > 5 atlas px after the Anchor 3 translation: 9.34 art→print, 9.25 print→art); Summarch scale: a uniform-scale
  term in its registration record. Owner answer 2026-12-30 (`summarch_placement` in `docs/anchor/owner-answers.json`,
  asked with `docs/anchor/evidence/summarch-scale/summarch-scales.jpg`): **"Nudge 5 px north, same size"**. No scale
  fixes the probe on the ring: Summarch's print window has no sea, so the probe compares the painted river (across the
  city's south half) with the printed solid black line north and west of the ring; held on its ring, the best any s in
  0.50–1.50 reaches is 5.77 atlas px (sweep in `docs/anchor/evidence/summarch-scale/`). Summarch stays at s 1 with no
  clip and no sea fill; its record moves from the ring-tie residual (dx +0.875, dy −0.133) to the ring-held fit at s 1
  (dx 0, dy −5 from the anchor (542, 50.01): chart centre 4.99 atlas px from the ring, inside the ring-hold radius 5),
  where summarch-coast reads 5.87 art→print and 5.59 print→art (from 9.57 and 9.55). Central, 2026-12-30:
  `rulings.json` overrides.AN7; `docs/anchor/data/register-rows.js` reads the answer (ring-hold guard, the tie kept as
  provenance) and `docs/anchor/measure/anchor-4-rows.json` is re-derived; `tools/anchor-register.js` checks the record
  against the answer; the `units.json` item with unit `ALS-U1`, its accept files, red record and expected output. Unit
  `ALS-U1` (runner anchor-build item "Anchor later · Summarch scale"): `node tools/anchor-register.js --write`
  (city-registration.json from the rows; offline manifest regenerated). **Done when** `anchor-register --check` and
  `--self-test` exit 0; write-vs-expected 0; `reg.consumer_spread` 0 and `reg.halo_to_badge` ≤ 0.5 (the 9 Summarch
  POIs move with the record); summarch-coast ≤ 5.92 art→print and ≤ 5.64 print→art; the Summarch deep link and POI
  destination through the record (`deeplink.poi_err_summarch` ≤ 0.5); Epēshu keys unchanged; mobile identity with
  only the Summarch footprint and the AN32 data-unit byte leaves declared. The summarch-coast row stays tripped above
  5 by the river-side mismatch the AN7 override accepts: that is not a failure, this entry is checked under the owner
  answer, and the row is not raised again. **Prerequisites** Anchors 3c and 4; the central 2026-12-30 commit above.
  Done 2026-12-31 (anchor-build wf_2202c3b7-e94, ALS-U1 passed on attempt 1): the record moves Summarch to dx 0,
  dy −5, s 1; `anchor-register --check` and `--self-test` exit 0, write-vs-expected 0; summarch-coast 5.87 art→print
  and 5.59 print→art, the chart centre 4.99 atlas px from the ring; `reg.consumer_spread` 0, `reg.halo_to_badge` 0,
  `deeplink.poi_err_summarch` 0; Epēshu unchanged; mobile identity green with the 10 declared data byte leaves. Red
  failed exactly its six targets; the rehearsal on the patched copy passed both accept files. Review: six lenses, no
  findings. Central with it: A3-U1's `summarch.ringdot_to_plan_centre` bound becomes the ring-hold radius (≤ 5) under
  overrides.AN7 so the registration review's re-score holds the owner placement; the rows regeneration also cleared
  the `anchor-register --check` drift Anchor 3c's city-anchors.json left at the tip.
- [x] **Anchor 5 (fix 1) · A2-U1's setView count re-derived for the census (central)** — The registration review
  (anchor-review wf_dead3496-2ab, 2026-12-31; review docs/anchor/review/registration.json code.C1, major) failed one
  key on the fresh re-score: A2-U1's `gen.setview_probe_complete == 135` (town-set@1a 136 minus the Maeges twin) met
  153 on M1. The app is right: M1 holds `gen.setview_probe_complete` = `gen.setview_probe_expected` = `town_set.N` = 153,
  twins [], differing []; Anchor 3c's census (owner: full towns) raised the set after A2-U1 landed. Not restored to 135.
  **Done when** the lane's fresh re-score of A2-U1 holds the AN33 re-derivation (N(town-set@3c) 153 minus the live twins
  [] = 153) and passes, while A2-U1's history score on its own capture still holds 135; a re-run of Anchor 5's review
  leaves no blocker or major. Done 2026-12-31, central (no app change, so no unit A5-F1): anchor-review applies the
  lane rows of the new `docs/anchor/review/rebase.json` to fresh re-scores only (from 135 to 153, derivation recorded;
  a stale `from` or an unmatched row fails the job); A2-U1 fresh with the row passes (0 failing, references rebound to
  ALS-U1.anchor.json) and its history score passes (0 failing).
- [x] **Anchor 5 · Registration review** — `anchor-review` lane `registration` over Anchors 2, 3, 3c
  (and 4 in Window A): every accept file re-scored on a fresh capture (M1), five blind lenses, an
  opus judge. **Done when** mechanical gates green (accept files, compare drift 0, page errors 0 on
  five profiles, data-tool `--check`); 0 surviving blocker/major (majors become `Anchor 5 (fix K)`
  above it). **Prerequisites** Anchors 2, 3, 3c; Anchor 4 only if it ran in Window A.
  Done 2026-12-31 (anchor-review wf_dead3496-2ab, Window A; members Anchors 2, 3, 4, 3c and Summarch scale): passed,
  0 blocker/major, 4 minor; every accept file green on its own capture and on M1 (A2-U1's setView count through the
  fix 1 rebase row), compare drift 0 against ALS-U1 (anchor and atlas), pins unchanged, page errors 0 on five
  profiles, `anchor-rings --check` (default and census) and `anchor-register --check`/`--self-test` exit 0. Record
  `docs/anchor/review/registration.json`; output `docs/anchor/measure/final-registration.json`. The first pass failed
  on fix 1; the second only because the writer agent misreported the output's length by one (the file was exact), so
  the output and record steps now take that length from node. The minors are queued below as "Registration
  follow-up · fly-in landing minors"; gaps: the living staged check (the living track owns it), the finder loop
  stopped at its cap with L2 survivors.
- [x] **Census · the sim says Mīth Mīrdak (sim surface)** — unit S1 of `docs/roads/units.json`: `index.html`:8194
  `name:'Mīth Mirdānak'` becomes `name:'Mīth Mīrdak'`, its `etym` kept as 'the town of the artisans' (owner answer
  `mith_gloss`), then `build-offline-manifest.js --sim`. Central S2 in the same session re-pins B0's epeshu
  fingerprint in the live pins only (`docs/mobile/baseline.json`, `docs/mobile/final.json`; capture history is never
  rewritten) with the name-only substitution proof as its written reason, and sets `docs/mobile/state.json`
  `ref_stale:true` (`docs/roads/plan.md` §5). The other four renames have no sim surface. **Done when** the syntax
  check prints OK; `grep -c 'Mirdānak' index.html` = 0; `node tools/roads-check.js --name-proof` exits 0 (the after
  record with the old name put back equals the before sha on all five profiles; tamar1374 and `rng_next`
  byte-identical); `street-drift.js` and the `--check --sim` manifest check exit 0; `maps-site/**` unchanged; S2's
  UG3-only accept `docs/roads/accept/S2-sim.json` green. **Prerequisites** Anchor 3c and "Anchor 5 · Registration
  review" checked (S1's preflight refuses otherwise); never during a Street 3/4 or Filigree 3 run.
  Done 2026-12-31 (central): `index.html` names the village 'Mīth Mīrdak' (etym 'the town of the artisans' kept);
  `build-offline-manifest.js --sim`, its `--check --sim`, the syntax check (OK 3) and `street-drift` pass; 'Mirdānak' 0,
  'Mīth Mīrdak' and 'Aldorūs' once each; `maps-site/**` untouched. Sim captures S1-before and S1 (five profiles, 0
  errors): epeshu 3ceec42f… → 406a48b4… on every profile, tamar1374 432a933b… and both seeds' `rng_next` identical.
  `roads-check --name-proof` passed (`docs/roads/evidence/S1-name-proof.json`): the after record with the old name put
  back equals the before sha on all five profiles. S2 resolved centrally, without re-pinning: B0 and `final.json` hold
  the pre-massif epeshu record (fingerprint 250ed457, older `rng_next` and stats) by the Sūs Gimīlīn U7 rule
  (`docs/mobile/README.md` §2: history; mobile-build re-takes its reference when the index sha drifts), so a
  fingerprint-only re-pin would leave a record matching no tree and a UG3 score against B0 fails on the older
  `rng_next` and stats whatever S2 writes; the pre-S1 sha is in 0 live pins and 0 mobile accept files; `ref_stale`
  stays true; the README note now names this rename too. `docs/anchor/measure/baseline.json` keeps the pre-S1 sha as
  Anchor 1b's measurement record (no scorer reads it as a pin; never rewritten). Street 3 re-measures its baseline
  at preflight (`index_sha`).
- [x] **Roads and census · closeout (central)** — unit Z1 of `docs/roads/units.json`: the dead `'mith mirdanak'` ETYM
  key leaves `tools/build-gazetteer.js` (the gazetteer stays byte-identical), and the census is scored after Anchor
  3c. The result note tells the owner that old links naming Mīth Mirdānak, Ilongazoro, Phumkha, Netho or Bēgroth
  Amar now open the plain chart (no served alias; `docs/roads/plan.md` §1). **Done when**
  `node tools/roads-check.js --census --phase 3c` exits 0 (164 Settlements markers, 153 anchors, 193 gazetteer rows, each new name once,
  Mīth Mīrdak's gazetteer `etym` 'the town of the artisans'); `--census-resolve --names 3c` exits 0 (34 rows); the
  five old deep links land on the plain chart with 0 page errors. **Prerequisites** Anchor 3c and the sim line
  above checked. Lands before Filigree 3, whose U10 edits the same tool ("Traced road network" is checked only
  after this line, and Filigree 3 refuses slices B-D until then).
  Done 2026-12-31 (central): the dead `'mith mirdanak'` key left `tools/build-gazetteer.js` (`'mith mirdak'` stays);
  the rebuilt gazetteer is byte-identical (193 places); `roads-check --census --phase 3c` exits 0
  (`docs/roads/evidence/Z1-census-3c.json`); `--census-resolve --names 3c` exits 0 with 34 names, none unresolved, 0
  page errors (`Z1-census-resolve-3c.json`); `build-offline-manifest --check --atlas` exits 0. Old links naming
  Mīth Mirdānak, Ilongazoro, Phumkha, Netho or Bēgroth Amar now open the plain chart: each lands on the same view as a
  plain boot with 0 page errors (`Z1-old-links.json`); no alias is served (`docs/roads/plan.md` §1).
- [ ] **Registration follow-up · fly-in landing minors (from Anchor 5)** — the registration review's four surviving
  minors (record `docs/anchor/review/registration.json`), none breaking a cap, landing or placement ruling:
  (1) L2.r0.1: in a cold POI descent `FLY.on` rises before the still-mask wait, so a melded plan landing at rest skips
  the hot-swap and the plan art and POI badges jump (up to ~617 screen px) on arrival; (2) L2.r0.2: in the 3-4 footR
  hysteresis band the drawn plan comes from `catchCity` but the cap from `capAt`'s nearest city, so the cap can ratchet
  under a plan still drawn; (3) L3.r0.1: when tiles take over 1.2 s, `go()` aims at the synthetic plan's POI and never
  re-aims after the melded plan lands (15 of 152 towns' POIs move 412-874 px of 2048); (4) L2.r1.1: a trackpad pan
  (`panBy` without `map.stop()`) during a fly lets the fly override the pan and `worldCityUpdate` swap plans mid-flight
  (the override predates the lane). Fixes as the judge proposed them, after the drawn lane (Anchor 9) so its
  references hold; gates nothing.
- [ ] **Census follow-up · Shengo's sea and old place links (central)** — raised by the Anchor 3c review 2026-12-30;
  not an anchor deferred row, so it gates no anchor review.
  (1) minor: Shengo moved ~56 atlas px onto r157 but `city-anchors.json` and its shadowing `city-traits.json` row keep
  `sea {side:'E',distPx:2}`; the print's sea lies south (first sea pixel 6.5 px S, 38.5 px E), so the generated quay
  and 'The Waterside' sit in an inland inlet. Central ruling owed under AN4 before any edit. (2) nit, by design: `#place=`
  links to the five old spellings and Ūmak-nūs-Ion land on the plain chart (`docs/roads/plan.md` §1 rules out a served
  alias table; Z1 scores it and tells the owner). (3) nit: `plan-shas@3c.json` `gen.setview.differing`
  lists the 29 added, renamed or moved towns only because the before-capture has no or a pre-move plan for them.
  Gates nothing.
  Ruling 2026-12-31 (central, AN4): (1) AN4 already says a moved row's `sea` is re-measured in the same edit; Shengo's
  was missed in Anchor 3c. Its fix changes Shengo's generated plan, so it lands inside Anchor 6's one cityCanvasSha
  re-cut (re-measure `sea` on the print for `city-anchors.json` and the shadowing `city-traits.json` row, expected
  side 'S'; Shengo declared as a changed plan beside the trio) instead of a second re-cut now. (2) closed by Z1
  (`docs/roads/evidence/Z1-old-links.json`). (3) closed as by design. Check this line off with Anchor 6.

### Filigree for the Table (cont.): build and review

- [x] **Mobile · Filigree 3 phone slice pass (script)** — filigree-3-build.js job body: REQ_CHECKS
  requires the per-slice "phone" check as a backstop (Job 2 already enforces it). The slice-gate
  capture also runs the 390x664 DPR 3 phone page and the net block, and each slice gate records its
  viewports. A slice fails on phone overlaps, horizontal scroll, names under 12 px on a coarse
  pointer, wrong-card taps, or any filigree request with the toggle off.
  - Done when: parse; node tools/street-drift.js exits 0; prelude shas unchanged; the Filigree 3
    `mode:'plan'` preview passes; an adversarial review leaves no blocker or major (≤2 cycles).
  - Blocked by: Filigree 2. Must be checked before the first Filigree 3 run.
  - Done 2026-12-29 (central edit, two opus/high review cycles, no blocker or major left): REQ_CHECKS needs
    `phone` in every slice; each slice gate makes a second capture of the slice's own phone-check views
    (`--only` parsed from its `phone` cmd) at 390x664@3 with `--modes dense,sparse --metrics labels,phone,net`
    into `<gate dir>-phone/`; G3.A8, B9, C10 and D12 fail on overlaps, hscroll, a name under 12 px (owner
    answer italic_floor; an absent size fails, and B-D fail when no name is measured), wrong taps,
    toggle-off requests, or a phone viewport other than 390/664/3; infra and console errors come from both
    runs, and the phone metrics file is passed to the diagnoser and recorded in the gate's artifacts. The
    plan-mode preview also exposed a preflight relay that returned 2 of 33 units and no checks: the spec's
    units (two relays per slice), checks and generators are now read by ten small relays, each taken only
    if it reproduces the tool's own length and FNV sum; the re-run preview read all units with no spec gap.
    Left as noted: Job 2's JOB3_REQ_CHECKS lacks `phone` (latent; the spec uses the exact id), and the
    criteria tables in docs/filigree/design/workflow-3-build.md and README still stop at A7, B8, C9, D11.

- [x] **Filigree data — Aldorūs sea note** — the city trait says Aldorūs stands "out of sight of the sea",
  but its anchor record puts the sea 77 atlas px to the north-east. Settle which is right (trait or anchor) in
  the data files; no filigree unit edits city-traits.json, city-anchors.json or maps_markers.json, and none
  prints the note on a sheet (sheet spec S-s10-09, S-s10-10). Blocks Filigree 3 slice B.
  Done 2026-12-28 (no data change): both are true. The sea lies 77 atlas px NE (about 64-70 mi; nearest below-sea
  cell 73.8 px N), and from 139 m on a flat shelf the shelf edge hides it at map and sim scale; the town chart draws
  no water at distPx > 25. Evidence in docs/research/sus-gimilin.owner.json (aldorus_sea_note). The sheet spec's §16
  'Known faults' and bible B-32 still call it a contradiction: fold that wording into the next spec/bible amendment.
- [x] **Filigree data — Drāmūz marker 35 px off its anchor** — the Drāmūz marker sits 35 atlas px from its
  anchor. Closed when "Anchor 3 · Rings, not labels" is checked (sheet spec S-s10-10). Blocks Filigree 3 slice B.
- [x] **Filigree data — Hordon/Maeges anchor** — Hordon was given Maeges' dot. Closed when "Anchor 3 · Rings,
  not labels" is checked (sheet spec S-s10-10). Blocks Filigree 3 slice B.
- [x] **Filigree data — Sūs Gimīlīn summit** — B-06 gives Sūs Gimīlīn a triangle on a 143 m summit of
  prominence 1.4 m, while the wiki calls these Leponnia's greatest mountains, and minor-regions.geojson spells
  the name differently (sheet-spec §16 and §20 s06 item 5). Data item per R21; blocks slice B's print checks.
  Owner answers 2026-12-28 (docs/research/sus-gimilin.owner.json): canon spelling Sūs Gimīlīn (fix
  minor-regions.geojson's 'Sūs Gimilīn'); RAISE A REAL MOUNTAIN in the sim heightfield, about 1,200 m and snow-capped,
  summit near atlas px (1600,1735) at the south-west end of the lettering; its own item, soon. Closed when "Sūs Gimīlīn ·
  raise the mountain" is checked and the bible/spec name its real summit. Anchor data: none (the work is the sim
  heightfield and index.html, minor-regions.geojson, the offline manifests and the filigree bible/spec; central note
  2026-12-28).
  Done 2026-12-30: "Sūs Gimīlīn · raise the mountain" is checked; the bible's B-06 names the real summit (1,200 m,
  prominence 1246.03, U4) and the sheet spec's principal[2] carries it (U5); minor-regions.geojson spells Sūs Gimīlīn.
- [x] **Filigree bible — apply the owed items (central)** — the 25 items (22 bible, 3 workflow text; the POLISH count of 21 predates Job 2's later fix rounds) sheet-spec §20 records as owed to the
  density bible and to Job 2's fixed /hook and /capture text (owner answer "spec leads, bible follows"): one
  Filigree 1 amendment run (scratch copy with `amend`) that re-runs the blank-hex gate, then the /hook and
  /capture edits. Run after Street 2 finishes, since the street jobs pin the bible; then re-run Street 1 with
  `resume:true` and Street 2 before Street 3.
  Done 2026-12-28: a scratch amend mode of Job 1 applied 29 items (22 owed, 5 mirrors so the bible never
  contradicts itself, 2 bookkeeping; 116 exact-text ops) and re-ran the blank-hex gate: pass, 12/12 hexes agree,
  100% instances resolve, checklist 27/27, G1.12 (ids, ground classes, sixes and sheets unchanged); the previous
  gate is in gates/history/. W1-W3 plus W4 (owner answer italic_floor: 12 px for every phone name) edit
  filigree-2-plan.js text only (README §8 (a)-(d) and street-drift pass). Next: Street 1 resume and Street 2
  re-check, then Street 3 waits only for its own filigree hold.
- [x] **Sūs Gimīlīn · raise the mountain (sim heightfield, USER REQUEST)** — owner answers 2026-12-28
  (docs/research/sus-gimilin.owner.json): add Leponnia's greatest mountain where the atlas letters SŪS GIMĪLĪN, about
  1,200 m and snow-capped (the sim's snowcap starts at 820 m), summit near atlas px (1600,1735), in the heightfield
  every reader shares, deterministically; fix the geojson spelling; then re-record what it moves (sim fingerprints,
  mobile sim references, street baseline before the street re-pin, filigree DEM readings and the B-06 summit). Runs as
  research → plan → build → review workflows before Filigree 3 and the street re-pin take terrain readings.
  Built 2026-12-28 (M1-M3 passed, 42b0fce): tools/raise-massif.js bakes the massif (summit 1,200 m at grid 518,475;
  1,735 cells above the 820 m snow line); rivers, roads and towns unchanged; the dragon keeps Aura-Hōth (W.lairSite);
  geojson spelling fixed; epeshu simDays(400) now pop 10319, treasury 20851; tamar1374 unchanged. Open: U4-U7 in
  docs/research/sus-gimilin-units.json (bible and spec name the real summit, street re-pin, mobile references).
  U4 done 2026-12-28 (497ff75): a scratch Job 1 amend run applied 8 items (B-06 principal Sūs Gimīlīn 1200 m prom 1246.03;
  34 window-run peaks, 88 promoted tops; blank-hex gate pass). U5 done 2026-12-28: sheet-spec principal[2], counts 88,
  the anchor pattern, P26 and the Job 2 side files re-recorded by exact-text edits; gates/2-plan.json artifacts re-stamped
  (restamps[] records the previous shas). U6 done 2026-12-30 (the street re-pin above: views re-frozen, baseline
  index_sha = index.html, SV7 unchanged, caps re-derived, Street 2 SG2.8 pass). U7 done 2026-12-30:
  docs/mobile/README.md notes that the epeshu B0/R1 values predate the massif; the live Pages index.html is
  byte-identical to the branch's and passes `node tools/raise-massif.js --check` (summit 1,200 m, massif and lair records).
- [x] **Filigree data — the massif's flank tops and relief draft (central, before slice A's relief checks)** — from the
  U5 spec edits (2026-12-28): (1) eight promoted tops now sit on 64 px block edges cut through the Sūs Gimīlīn flank
  (block 48,54 would print 1182 one cell west of the 1200 summit; 48,52 and 50,52 print ~1078/1080 side by side); B-07
  has no rule against a flank cell on a block edge (the bible gap f11 already notes the same at Aura-Hōth). Decide in the
  spec (spec leads, bible follows) whether a promoted top within one block of a principal summit is dropped. (2) The
  frozen sheet-one draft relief alphas for hexes x 1536-1632 in row y 1632 predate the massif (up to 45 m of flank
  change there); slice A's bake (U02) must re-derive them from the live heightfield, not the draft. (3) 1,200 m at 5 m
  contours on slopes to 61° is ~240 rings: form_line_max_hex_relief_m 40 and the 3 px thinning rule must hold there.
  Anchor data: none.
  Done 2026-12-29 (spec leads, bible owed): a block within one block (Chebyshev ≤ 1 on the 2x2 promotion grid)
  of a principal summit's block promotes nothing; the principal's own height stands for it
  (`/relief/promotion/near_principal`; the 19 dropped tops in `/relief/promotion/dropped`, all eight named
  above among them). Promoted tops 88 → 69 and sheet-one heights 39 → 32, with every expect that printed 88
  re-recorded. U02 never reads the frozen sheet-one draft (a grep), and it pins the line file's run record
  `{level, pts, g}`. U07 gains a massif check: no form line in a hex whose relief is over 40 m within 96 px of
  the 1,200 m summit, every 5 m run carries g, and the B-11 thinning test fires there at the valley zoom. The B-07
  rule (which also closes gap f11 at Aura-Hōth) is owed to the bible: sheet-spec.md §20 item 23 and
  `docs/filigree/amendments/2026-12-29-flank-tops-items.json`. gates/2-plan.json re-stamped (restamps[1]), verdicts
  unchanged. Left open: under B-07 every land hex top still reaches the valley sheet at rank 5, so a knoll beside a
  principal can still print there (widen the rule only if the valley sheet reads crowded).
- [x] **Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN)** — build
  `sheet-spec.json`'s units in paint order (relief first, contours tight enough to read as
  fingerprints, water, the rust coast road, green reserves, homestead dots, names and heights, then
  the city grain and fog washes last) with the overlays as separate sheets (old survey, structures,
  caravan halts, blazed paths, muster days, shut ways); never generalize a ridge to save ink; mint a
  Patrinaic name for any unnamed knoll (deterministic, `prov:'invented'`, listed for the owner).
  Each run builds up to 8 ready units of the current slice (A ground → B ink → C city → D stack)
  under per-file locks and runs that slice's gate when the slice is complete; everything ships
  behind the default-off table-map toggle. Leave unchecked between runs with the returned note
  (`slice X: n/m units …`); check off only when the workflow returns `check_off: true`.
  - Input: `docs/filigree/sheet-spec.json` (units, checks, contracts) + `gates/views.json`,
    `gates/hexes.json`.
  - Output: the table map in `maps-site/` (FILIGREE block in `maps-site/index.html`, baked relief,
    `filigree-*.json`, `rivers.json`, notices sample), tools `tools/filigree-*.js` +
    `tools/mint-names.js`, regenerated gazetteer, `docs/filigree/names-for-owner.md`, per-unit
    ledger `docs/filigree/state/3-build/`, slice gates `gates/3-build-{A,B,C,D}.json`, final
    `gates/3-build.json`; also `gates/3-handtest-questions.json`, `state/3-build.json`,
    `tools/filigree-handq.js` (full list: docs/filigree/README.md §4).
  - Done when (hand test, inside the slice B gate and again in the final slice D gate): with the
    settlement covered by an opaque disc (and every other town in view disc'd) on 3 fixed views, two
    navigators on different models that see only the screenshot answer ≥80% of frozen,
    data-computed route questions by ridge names (a names answer scores by Jaccard ≥ 0.5, precision
    and recall together), read ≥70% of the visible landform labels, see ≥6 named heights outside
    the mask, and cannot name the covered town; plus ≥10/12 fixture hexes show their six and none
    below 4, overlay toggles refetch zero base tiles, the toggle off leaves no filigree pane, the
    pane z-order follows the spec's paint order, generators are byte-identical on rerun, and the
    smoke is clean (sim `#s=epeshu` + a procedural seed with `simDays(400)`, atlas, zero console
    errors).
  - Run: `Workflow({name:'filigree-3-build', args:{date:'YYYY-MM-DD'}})`. A unit stuck after 3
    failed runs is queued once above this item; fix it by hand, then re-run with
    `args.unstick ["<id>"]` (or `args.discard ["fix-<S><n>"]` for an obsolete fix unit).
  - Blocked by: Filigree 2 (`gates/2-plan.json` pass, spec unchanged; a missing or changed Job 2
    gate, a refused slice and a spec with no `/checks` are thrown Errors, which the run treats as
    blocked); "Traced road network" and "Census second pass" checked (R11; only these come back as a
    returned `reason:'blocked'`). The owner may pass `overridePrereqs:true` to build slice A only.
  - overridePrereqs must not be used before "Anchor 5 · Registration review" is checked: once slice A writes its ledger, anchor-drift --hold holds Anchors 3, 3c and 5, and the road and census check-offs slices B-D need depend on them (`docs/roads/plan.md` §1).
  - Prerequisites: holds `maps-site/index.html` while running. Data gaps it finds go directly above
    this item. "Mobile · Filigree 3 phone slice pass (script)" checked; Mobile 4-14 checked (this
    job holds both maps-site/index.html and index.html).
  - Progress (2026-12-31): slice A (ground) passed its gate on 2026-12-29 under the owner override.
    Slice B (ink) passed `gates/3-build-B.json` on 2026-12-31 with 10/10 units (U09-U16, fix-B11,
    fix-B12). Its earlier gate runs failed only on the instrument, now fixed (see "Instrument note" in
    `docs/filigree/README.md`): hand-test disc caps, controls treated as cover, and names counted by
    clear text; the capture `panes` metric; no reuse of a busy port; names ranked last in the pane
    check. The S-s12-03 cap is owed to the spec as an erratum. Slice C (city) passed
    `gates/3-build-C.json` on 2026-12-31 with 8/8 units (U17-U23, fix-C11), after a re-run: the first gate ran
    before fix-C11 landed. Its spec sha was recorded empty and corrected centrally, and the run now re-reads it.
    Slice D (stack) passed `gates/3-build-D.json` on 2026-12-31 with 12/12 units (U24-U32, fix-D11..D13), and
    `gates/3-build.json` is the final gate (hand test 10/10 on V2-V4, fixtures 12/12, phone clean). Two checks were
    settled centrally with evidence: U30's acceptance asked for a caravan halt in V3, where the spec's own rules
    hold every node (`state/3-build/U30.json` `central_acceptance`); and G3.D10 read 'every must class drawn' on
    frozen frames holding no instance of the missed classes, so it was re-scored over the sheet's views plus five
    probes centred on real instances, all drawn (`central_rescore` in the gate). The epeshu simDays(400)
    fingerprint is unchanged by slice D (f863e227). Errata owed to the next spec cut: S-s12-03's cap, U30's V3
    halt element, and the must-class reading of S-s02-23 (G3.D10/G4.10).
- [x] **Roads · week card round trip with the road row (central check)** — central: the S-s08-06 re-check that owner answer
  `roads_card` asks for. The "week" question card runs `THEMES.roads`, which now also turns ' ⋯ Roads of the chart'
  on and makes the layer's one lazy fetch, while Filigree's wrapping restores only the six filigree rows. Runs when
  Filigree 3's slice D has passed, before "Mobile · Filigree 4 phone gate and bytes (script)":
  `node tools/roads-check.js --week-roundtrip` on the five profiles, recorded in `docs/roads/week-roundtrip.json`
  (`docs/roads/plan.md` §3 R2, §5 W1). Held in code: Anchor 6's `depends_on` names this title. A fail goes as a
  punch line directly above Filigree 4 naming U31's wrapping (directly above Anchor 6 once a
  `docs/filigree/gates/4-review-c*.json` exists); `docs/filigree/**` is never edited here. **Done when** with the
  filigree toggle on, the six filigree rows return to their prior states after `theme('week')` then
  `theme('whole')`; the road row is on during the question and off after "whole", sea lanes and named ways on
  during the question; at most 1 cumulative `traced-roads.json` request; 0 page errors on the five profiles.
  **Prerequisites** Filigree 3's slice D gate passed.
  - Result (2026-12-31): pass on all five profiles (`docs/roads/week-roundtrip.json`): no filigree row changed, the road
    row on during the question and off after, sea lanes and named ways on during it, 1 `traced-roads.json` request,
    0 page errors. The tool now finds the week card by its title: U31's question cards carry no `data-theme`.

- [x] **Mobile · Filigree 4 phone gate and bytes (script)** — filigree-4-review.js job body: G4.10 also
  takes the must-class reading Filigree 3's final gate used (`docs/filigree/README.md`, slice D note): a must class
  passes if a gate view of its sheet draws it, else a probe on a real instance; exempt only where no instance can
  share a frame with the sheet. F08
  moves from 390x844 to 390x664 (plus 844x340). MET_KEYS and the metrics digest gain net and the new
  phone keys. A code-scored phone criterion (overlaps 0, no horizontal scroll, gap ≥ the spec
  minimum, names ≥ 12 px, 0 wrong taps, chrome cover ≤ 12%) makes a phone failure fail the gate;
  byte criteria cover 0 requests with the toggle off and ≤ 500 KB per asset without a low-res step.
  R18's coarse-pointer flip waits on it.
  - Done when: parse; drift ok; a Job 4 `preview:true` run after Filigree 3 passes; the phone
    criterion is scored on synthetic pass and fail metrics; review clean.
  - Blocked by: Filigree 3.
  - Done (2026-12-31): G4.10 per sheet with probes (`docs/filigree/gates/probes.json`) and data exemptions, G4.11
    on 390x664@3 and 844x340@3, G4.12 bytes, MET_KEYS and the digest extended. A `preview:true` run after Filigree 3
    (`docs/filigree/preview/`) scored every criterion; synthetic pass and fail metrics give the expected verdict
    for each rule. Two reviews: the first found the toggle-off count 0 by construction, the Epēshu chart failing
    the byte cap although it ships a -720 first step, and phone views that failed to load passing; all fixed in
    `tools/filigree-capture.js` (the toggle-off list is the atlas's own `filKeep` list plus the Elder Chart tiles
    and the notices; an image with a -720 sibling is exempt and listed; a failed phone view makes the block
    unknown) and re-reviewed clean. Real capture: 0 toggle-off fetches over 7 loads; largest asset 268,249 B
    (`filigree-relief.png`). Each sparse judge may enlarge its own two images in its own crop folder (G4.8).

- [ ] **Filigree 4 · Review → punch list (USER REQUEST)** — review the finished sheets against
  plate one (not a normal VTT map), the city against Azlen (painted, or a UI?), the stack (pull the
  old survey, the shut ways and the muster notice without a redraw), every name read aloud
  (unsayable → cut or rewritten at the generator), the holes where the build flinched and
  generalized, plus the v2 lenses (navigator, data truth, appear effect, real colour, cramped on
  phones). Thirteen single-lens finders; every finding must carry reproducible evidence and survive
  reproduce + refute + severity.
  - Input: the finished sheets (`gates/3-build.json` pass), plates 1–3, the Swiss layer list, the
    density bible, the sheet spec.
  - Output: `docs/filigree/punch-list.{md,json}` (with "Why the sparse map is worse" and "Where we
    flinched"), verified findings `docs/filigree/findings/`, capture
    `docs/filigree/review-c<k>/`, gate record `gates/4-review-c<k>.json`; also
    `state/4-review.json`, `review-c<k>/cited/` (full list: docs/filigree/README.md §4).
  - Done when (angry-sparse gate): on every open-country view at least 2 of 3 blind judges
    (opus/sonnet/opus, fixed A/B order) prefer the dense sheet and each lists ≥3 omissions the DOM
    confirms (named dense, absent with the toggle off); dense counts meet the bible's per-view
    targets and the sparse view carries ≤ a third of the dense names; ≥10/12 fixtures show their six
    and none below 4; zero unsayable names (and the read-aloud finder ran); overlay pulls refetch
    zero base tiles; zero appear-effect pop-ins; zero surviving blocker or major; no lens died in
    round 0; on V1-V6 (dense) no `/sheets/<sheet>/forbidden` class is drawn and every must class
    is; V1 has exactly one shield, at the river town, and zero homestead-class features.
  - Run: `Workflow({name:'filigree-4-review', args:{date:'YYYY-MM-DD'}})`. Optional:
    `args.preview:true` reviews a partial build (findings only, written under
    `docs/filigree/preview/`, never a polish result).
  - Blocked by: Filigree 3 (`gates/3-build.json` pass; a premature run throws "review must wait
    for the finished sheet", an Error treated as blocked).
  - Prerequisites: none. Docs-only. On fail the returned punch items go DIRECTLY ABOVE this entry
    and this item stays unchecked for a re-review (at most 2 cycles, then the owner decides; R16).
    On pass the owner may flip the table map on by default (R18).
  - Known, deferred: the default-on ' ⌖ Named ways' Sun Road sits about 31 px off the printed road until Anchor 6 rewrites it (owner answers `approach_bearings` and `trio_recut`), so it is not a Filigree 4 finding; a punch line raising it is closed by pointing to Anchor 6.
  - Known, deferred: the week question turns on ' ⋯ Roads of the chart' by owner answer `roads_card` (docs/research/roads-and-census.owner.json, 2026-12-27); W1 re-checks it; it is not a Filigree 4 finding.
- [x] **Anchor later · Frame seam probe (tool, for the DM chart frames)** — central plan 2026-12-31. The DM chart
  frame entry below needs a measurement no probe makes: the longest straight frame seam over print land, z7.3 to
  z_native, desktop and 390x664@3, table map on and off, and at night. `probe_registry.rule` ("a probe exists before
  the accept file that cites it is made red") puts it in a measuring unit of its own. Unit `AFP-U1` (runner
  anchor-build, kind tool): `tools/anchor-measure.js --probe frame-seam` (states off, flat and flatbare in black and
  white, on and bare, with labels and markers hidden; the chart layers' coverage per frame sample, free of texture;
  two control masks; keys `frame.*`), `--probe frame-cost` (advisory phone frame timing, AN25) and the `__am`
  filBusy, filData and frameBusy hooks. **Done when** the self-test (frameRuns cases 1-12) exits 0; write-vs-expected
  0; with every mask removed the probe sees today's seam (`frame.<c>.bare_max_straight_run_px` ≥ 100 for both
  cities); its control ramp reads soft and its control inset hard through every chart layer; coverage, chart
  presence, the table layers, the keep, band and interior counts and Summarch's land rule read clean; two runs equal.
  **Prerequisites** Anchor 4 and "Anchor later · Summarch scale" (both checked). It may run while Filigree 4 is open
  when `anchor-drift --hold` is clear: it holds while a `Filigree 4 punch c` line is open and the newest Filigree 4
  gate has not passed, and while a mobile or street tool runs.
  Done 2027-01-01 (anchor-build wf_cc3bfc0d-962, AFP-U1 passed on attempt 1 of its third run): self-test exit 0
  (frameRuns 1-12), write-vs-expected 0; bare seam 306 px Epēshu and 442 px Summarch; control inset 295 and 434,
  control ramp 0; coverage_missing, keep_changed, interior_changed and sea 0 for both cities. Red failed exactly its
  23 targets; the rehearsal on a tar copy passed. Central ruling with it: the keep rule also tests the clip at the
  CSS pixel centres shallower than 0.05 atlas px (units.json bullet 31, 2027-01-01), since the coverage profile reads
  from d = 1 CSS px. The first run failed review on that clash; the second failed scope on a central edit made during
  the build. Review: six lenses, one minor (frame-cost flies to the raw CITY_ANCHORS point, advisory timing only) and
  one nit (walk zoom recorded once per walk), both left for AF-U1's author.
- [ ] **Anchor later · DM chart frames blend into the atlas (USER FLAG, central plan then anchor-build)** —
  found 2026-12-31 while checking Filigree 3 slice C. At city zoom both painted DM charts still read as pasted
  rectangles on the faded atlas, the shift the owner flagged in the anchoring request. Summarch (no clip; `s` 1,
  `dy` -5) shows its whole cream square, legend box and compass on the blurred print. At `#view=542,45,8.3` the
  frame is screen [365,156]-[916,668]. Epēshu's Anchor 4 clip (`city-registration.json` `clip`) follows the
  printed coast on the west and south only. It keeps the image's top and right edges at 100%, where the chart's
  dark-green countryside meets the atlas's land in a straight seam. At V6 `#view=1236.1,1415,8.69` the frame is
  screen [239,112]-[989,918], and the seam shows with the table map on and off. Generated plans already end in a
  seeded irregular vignette (v0.8.2-alpha.1), but the DM charts do not. The sea fill (AN11) covers only sea seams.
  - Do: give each DM chart a deterministic, irregular feathered edge wherever its frame lies over land, fading
    into the atlas over a band sized in atlas px. Keep the coast clip and the sea fill as they are. Tint the
    faded band toward the sampled atlas hue, as the generated plans' surround tint does. Never repaint or move the
    DM's art. Leave registration (`dx`, `dy`, `s`, the coast clip) untouched. The legend box and compass stay; if
    the owner later wants them hidden, that is a separate answer.
  - Done when: at the frozen chart views of both cities, no straight frame segment longer than 24 screen px
    remains over print land at z7.3 through z_native (desktop and 390x664@3). The Anchor 4 registration probes
    (coast rms, seam bands, P4/P13) are unchanged within their recorded tolerances. Zero console errors.
    `anchor-drift --staged` exits 0, and the mobile keys it moves are declared before the build.
  - Prerequisites: Filigree 3 checked (it holds `maps-site/index.html`, and anchor-drift --hold holds the anchor
    track while it is started and unchecked). Plan it as one anchor unit with an accept file, written centrally.
    Central plan 2026-12-31 (`units.json` item "Anchor later · DM chart frames blend into the atlas", unit `AF-U1`;
    title shortened so `anchor-build` can take it): also Filigree 4 checked with no `Filigree 4 punch c` line open (the
    unit edits the four table-map chart layers that review judges) and "Anchor later · Frame seam probe" checked (a
    probe exists before the accept file that cites it is made red). The feather is a seeded PNG alpha mask worn as
    inline CSS `mask-image` by the chart img and those four layers, held at the legend box, compass and badges, plus
    one band tint img in `pCityWash` (rulings.json overrides.AN11, 2026-12-31).
- [x] **Atlas · Tile seams at fractional zoom (central, after the table map)** — found 2026-12-31. On the
  default overview (desktop 1280x800 at dpr 1, zoom 2.4, tile container scaled 1.3195), a 1-px light line runs
  where tile columns 2/2/* and 2/3/* meet. Screen column x=1013 averages 224 luminance against 162 on either side
  (y 400-720). The tiles' own edge columns are not bright (about 179), so this is Leaflet's sub-pixel gap at
  fractional zoom, not baked into the tiles. The pixel7 letterbox seam in the A-U10 carry may share the cause.
  - Do: overlap each tile by 1 CSS px (the standard `_initTile` size + 1 fix, or equivalent CSS on the atlas tile
    layer only), with no change to tile URLs, bounds or `contentBounds`.
  - Done when: at the default view and at z2.4, z3.4 and z4.2 on desktop dpr 1 and 2 and on 390x664@3, no
    screen column or row at a tile boundary differs from both neighbours by more than 12 luminance. Zero console
    errors. The mobile keys it moves are declared and re-pinned by the mobile track's own rule.
  - Prerequisites: Filigree 3 checked (it holds `maps-site/index.html`); no mobile or anchor build live.
  - **Done 2026-12-31.** `makeBase`'s tiles are drawn 1 CSS px larger with `mix-blend-mode: normal`. Leaflet 1.9's
    `plus-lighter` tile blend is what drew the line bright: an overlap under it doubles, so normal blending is part of
    the fix. URLs, bounds, the grid and the chart-mode layer are unchanged. `tools/atlas-seams.js` (new) measures the
    done-when. Before: every profile and view fails (worst 28–67). After: 0 seams, worst 3.9 desktop, 8 desktop2x,
    3.4 phone, 0 console errors (`docs/mobile/captures/TS-seams-before.json`, `TS-seams.json`). Two cheaper variants
    were tried and rejected. Normal blending at native size left 12.5–13.1 at dpr 3. A centred one-device-pixel
    overlap exposed the tiler's lighter edge columns (11.9 at dpr 2). Mobile accept `docs/mobile/accept/TS.json`
    passes against TS-before: only the page-code bytes move (+248 B). UG8 is waived with its reason: the whole
    chart resamples by 1/256 on desktop, and masks cap at 35%. It also needed `docs/mobile/repins.json`: Filigree
    3's deliberate `genCityCanvas`, region-marker and `#view`-guard changes failed UG3/UG4 identically on the
    before-capture, so they are now re-pinned there by reason (tool self-test 181/181).
- [ ] **Anchor 6 · The trio on their rings, and the one cityCanvasSha re-cut (after the table map)**
  — after the table map (owner answer 5): Tamaron, Sokundo and Kanae onto their printed rings at the
  measured convention, with deferred twins, gazetteer and manifest; in the same one re-cut, the traced roads
  (owner answers `approach_bearings`, `trio_recut`; `docs/roads/plan.md` §6.1, §6.4): `anchor-rings.js --write
  --include trio` writes `maps-site/data/named-ways.json` from `tools/roads-to-ways.js` (the named-ways rewrite:
  the Sun Road and the East-West Road on the traced chains) and applies `docs/roads/a6-reference.patch` (the boot
  fetch of `traced-roads.json`, bound as `TRACED`, feeding the approach bearings through `buildApprPolys`) then
  `docs/roads/a6-layer.patch` (the road layer switched to `TRACED`); the plan hashes predicted by Anchor 6m on a
  copy with both patches and the planned ways, in fresh pages (`page.route`), and sha-locked; the single
  `cityCanvasSha` re-cut declared by concrete leaf keys (UG3 waived with a written reason, replaced by static
  gates) and handed to the mobile track in `docs/anchor/handoff/cityCanvasSha.json`. **Done when** exactly the
  three trio `city_canvas` values differ, equal to the prediction per DPR class and stable over two captures;
  among plan-shas only the predicted set changes (`measure/pre-anchor6/plan-shas.json`, about 71 of 150 non-ruin
  anchors), and no mobile key changes beyond the AN32 `code+fetch` byte leaves; `atlas_fn_sha` unchanged;
  `node tools/roads-to-ways.js --check` exits 0; a live `--probe roads` Sun Road offset median ≤ 3 px (baseline
  31.3); `roads-check.js --lazy-probe --phase a6` passes (one boot request of `traced-roads.json`, 75 road paths
  drawn from `TRACED`); both patches reverse-apply; the "Mobile rebase · trio cityCanvasSha re-cut (central)" line
  sits directly below. **Prerequisites** "Filigree 4 · Review → punch list" checked with no open punch c;
  "Traced road network" checked; the week line ("Roads · week card round trip with the road row
  (central check)", W1) checked, held in code by its `depends_on`; Anchor 5 (and Anchor 4f only when Anchor 4 ran
  in Window B; in Window C Anchor 6 does not wait for Anchor 4); no Street 3/4, Living 3 or sea-mask run live.
  - Known, deferred to this item: until it runs, the default-on ' ⌖ Named ways' Sun Road sits about 31 px off the
    printed road (owner answers `approach_bearings`, `trio_recut`); Filigree 4 does not raise it, and this item
    rewrites it. It waits for the week line (W1) because it changes the same road layer.
- [ ] **Mobile rebase · trio cityCanvasSha re-cut (central)** — central, mobile-owned (never an
  anchor agent): re-take the mobile reference with the mobile track's capture tooling (both
  surfaces, under the mobile rules; shots outside `docs/mobile`), with `--server spawn` and a
  `--cdn-dir` that holds the fonts, as Anchor 6's pre-unit capture was taken. Then, from the repo
  root, list the changed keys of the atlas surface:
  `node -e 'const {compareCaptures}=require("./tools/mobile-capture.js");const r=f=>JSON.parse(require("fs").readFileSync(f));console.log(JSON.stringify(compareCaptures(r("docs/anchor/captures/A6-U1-before.json"),r(process.argv[1])).filter(d=>d.key.startsWith("atlas.")).map(d=>d.key)))' <re-taken capture>`.
  The base of this gate is Anchor 6's pre-unit capture, which is atlas-only: a `sim` key, any
  `sim.*` key and every other key outside `atlas.*` are outside this gate. Do not score it from
  `--compare`, which lists only the first 40 keys. Record the re-cut in `docs/mobile/state.json`
  `rebase[]` (or set `ref_stale:true`) and update `docs/mobile/final.json`. Differences between
  `docs/mobile/final.json` (or the last `state.json` rebase) and `A6-U1-before.json` (such as added
  `pipeline_sha` keys, earlier anchor items and Filigree 3) are not part of this gate: record them
  as an ordinary mobile rebase under the mobile rules (a `rebase[]` entry or `ref_stale:true`).
  **Done when** in that list every trio `city_canvas` and `cityCanvasSha` leaf named in
  `docs/anchor/handoff/cityCanvasSha.json` appears, the file's after values equal the re-taken
  capture's, and the only other keys are AN32 byte leaves that
  `docs/anchor/accept/A6-U1-mobile.json` declares, each inside its bound; recorded once (owner
  answer 5). Non-trio plan shas move by design at Anchor 6 (the traced-road bearings, the predicted set);
  the capture's `city_canvas` descends only into the trio, so they add no key to this gate.
  **Prerequisites** Anchor 6. Must be checked before "Mobile later · census pin names on
  phones" or any later Mobile item.

- [ ] **Mobile later · census pin names on phones (A12 part b)** — a ranked, delay-not-drop label
  budget for the atlas's own census pins at the whole chart on phones. It reuses the filigree
  collision pass (R2 bounds: desktop threshold + 0.5 zoom); never a second label engine.
  - Blocked by: Filigree 4 passed and the Filigree 3 hold clear.
- [ ] **Mobile later · WebP rasters (OWNER-GATED)** — a WebP q80 cut of the z0-4 pyramids (about 0.55x the bytes) behind a TILES_V bump and a regenerated offline manifest, after the owner eyeballs ink-dense tiles (cities, coasts); no AVIF without a perceptual check. The z4 JPEG pyramid (`maps-site/tiles/4/*.jpg`) stays as the road tracer's input (tools/trace-roads.py and tools/trace-roads.requirements.txt are never edited by another item); a change to the z4 JPEGs themselves re-runs `tools/trace-roads.py`, and Anchor 6m after it ran. Leave unchecked until the owner says go. **Done when** (besides the owner's go) sha256 of tools/trace-roads.py and maps-site/data/traced-roads.json unchanged.

### Street view (USER REQUEST): the streamed street view in four jobs, after the table map

The owner's request: a streamed city whose detail emerges as the camera nears (blocks, then houses,
facades and doors), with caravans, crowds, a cloud deck, weather and session overlays as toggled
layers, never cluttering the far zooms, carried into the sim at street level. Research digest
`docs/research/streamed-streets.md`; operator's guide (protocol, invocation, args, outputs, gates,
model/effort pairings, smoke recipe, owner rulings ST1–ST19, what is copied from the filigree
package and how drift is caught) `docs/street/README.md`. Each job is ONE saved workflow, run as its
own polish run in a fresh session; every output and gate record lands in `docs/street/`. A job's
preflight refuses to start unless the previous street gate says `"pass": true`; every gate is scored
by the script from fixed fixtures (frozen camera views, a virtual-clock probe, sim fingerprints),
never by taste. Determinism is a gate: caravan queues, crowds, clouds and shut ways are render-only
keyed streams, and the `simDays(400)` fingerprint must be identical with the street view on, off and
never loaded. This track never edits `maps-site/`, `docs/filigree/` or a filigree script; Street 3
builds only while filigree does not hold the sim and otherwise returns `held`. Use the returned
`polish_note`, `polish_inserts` (placed directly above `polish_inserts_above`) and `changelog_line`
as for the filigree items; queue rules and reason codes (`held`, `blocked`, `prelude drift`):
`docs/street/README.md` §1.
Street 1 and Street 2 sit higher in the queue (below Filigree 2) by the mobile plan of 2026-10-04:
they run
after the mobile sim lane and before Filigree 3; Street 3 and Street 4 stay here.

- [ ] **Mobile · Street 3 device classes gate and phone device record (script)** — street-3-build.js
  job body: read /device_classes. Slice gates at ?dc=phone check quad jobs and triangles per frame
  and resident bytes against the phone class (GS.P7c). The newest docs/street/device-phone/*.json is
  recorded, never gated (GS.Rp: absent = gap). The desktop device reader is unchanged.
  - Done when: parse; node tools/street-drift.js exits 0; the Street 3 `mode:'plan'` preview after
    Street 2 passes; synthetic GS.P7c and GS.Rp cases; review clean.
  - Blocked by: Street 2.

- [ ] **Street data (S3) — Marble-pale palette value for ST12**
  - From Street 2 (2026-12-27): see the open notes in docs/street/gates/2-plan.json and street-spec.md.
- [ ] **Street data (S3) — Blue Temple site at the northern edge of Wood Quay**
  - From Street 2 (2026-12-27): see the open notes in docs/street/gates/2-plan.json and street-spec.md.
- [ ] **Street data (S3) — Caravan queue presentation constants s0, T, v0 and nominal v**
  - From Street 2 (2026-12-27): see the open notes in docs/street/gates/2-plan.json and street-spec.md.
- [ ] **Street data (S3) — SV2 dark tod against the drawn dark hour**
  - From Street 2 (2026-12-27): see the open notes in docs/street/gates/2-plan.json and street-spec.md.
- [x] **Street re-pin — Street 1 and Street 2 on the amended filigree bible (central; before Street 3)** — the
  filigree bible amendment (2026-12-28) changed density-bible.json, so Street 2 refuses until Street 1 re-runs
  (street-2-plan: "the filigree density bible changed since Street 1"). First attempt 2026-12-28 (`resume:true`,
  all 18 questions resumed, re-synthesis + 2 follow-up rounds, ~105 agents) failed SG1.4 class agreement at 4/8
  views >= 5/6, min 3/6 (the kept bible passed 7/8, min 4/6). Its gate and 35 gaps, mostly naming-card ambiguity
  (strict head-of-row order in step 3(c), the focus label at d = 0, canonical-first literals, only W and the R
  prefix outside rows 1-7), are in docs/street/attempts/; the passing street bible was kept. Before the next run,
  settle those naming-card rules in the synthesis inputs, then re-run Street 1 (`resume:true`) and Street 2. Not
  on the critical path: Street 3 also waits for the filigree hold.
  Naming rules settled 2026-12-30 (central): rules NR-1 to NR-11 in the `naming` block of `docs/street/todo-inputs.json`
  (the Street 1 integrator carries them verbatim as "## Naming rules (settled input)"); they follow the kept bible and
  drop the tested-word map. The filigree density bible has moved again, so the next Street 1 re-synthesises in full;
  run `street-1-research` with `{date}` only, then `street-2-plan`, outside any anchor build.
  Done 2026-12-30. Street 1 (full re-synthesis on the settled naming rules, views re-frozen after the massif moved
  SV3 and SV8): blank-street gate pass, both appliers name the tier on 8/8 views, class agreement >= 5/6 on 8/8 views
  (min 6/6), 100% refs, checklist 27/27. Street 2: cold-engineer gate pass, 31 units (S0 5 / S1 8 / S2 5 / S3 8 /
  S4 5), blind readers 100% and 97.1%, 35 probes, all 17 SG2 criteria. Its first launch died in preflight on a
  relayed copy of R10/R18 that did not match the stamped text (the files matched); a fresh launch held. The 18 minor
  contradictions and 52 per-section open notes it lists are in docs/street/gates/2-plan.json gaps for Street 3.
  baseline.json index_sha equals index.html; SV7 unchanged (Sūs Gimīlīn U6 accepted).
- [ ] **Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN)** — build
  `street-spec.json`'s units slice by slice (S0 instrument: the STREET block, the `ANNALS.street`
  hook, the default-off row and `street=1`, the probe extension, the seed-parser fix; S1 streaming:
  quads, tiers, queue, LRU, culling, ease; S2 near detail: facades, surface, props; S3 life: caravan
  tiers, render-only queues, crowds, gate leaves; S4 sky and layers: clouds, shadows row, weather
  dial, the R13 fog copy, the herald's tidings). Each run builds up to 6 ready units of the current
  slice, strictly one at a time (every unit holds the `index.html` lock), and runs that slice's
  gate when the slice is complete; everything ships behind the default-off street toggle. Leave
  unchecked between runs with the returned note (`Street 3 slice Sx: n/m units …`); check off only
  when the workflow returns `check_off: true`.
  - Input: `docs/street/street-spec.json` (units, checks, caps, hook lines, contracts) +
    `gates/views.json`, `gates/baseline.json`, `fixtures/tidings.json`.
  - Output: the `/* STREET */` block and the declared hook lines in `index.html`; probe extensions
    in `tools/street-probe.js` (never breaking Street 1's literals); per-unit ledger
    `docs/street/state/3-build/`; slice gates `gates/3-build-S{0..4}.json`, final
    `gates/3-build.json`; also `state/3-build.json`.
  - Done when (walk test, in every slice gate and again in the final S4 gate): the `simDays(400)`
    fingerprint is identical with the street view never loaded, off and on, and with the camera
    walking the views street on and off, for `#s=epeshu` and `#s=tamar1374`; with the toggle off
    every view's draw calls, triangles, geometries, textures and objects equal the reference
    exactly; with it on every view keeps its caps and the far views draw nothing extra; no street
    object pops in one frame or eases longer than 250 ms (R6); each tier swaps once each way;
    oscillating and flying away and back build no extra and leak nothing; zero clock, `W.rng` or
    `nowMs` reads and zero banned vocabulary in the STREET block's strings, every InstancedMesh
    there carries instanceColor, only declared hook lines changed outside it and no declared insert
    hook is duplicated; `ANNALS.stats()` keys, the keys handler and the near plane unchanged; the
    hash table parses (`notices=` never read as the seed); queue positions equal at 30 and 60
    virtual fps; the filigree anchors still resolve and `maps-site/` + `docs/filigree/` are
    byte-unchanged; the slice's spec checks pass; the console stays clean.
  - Run: `Workflow({name:'street-3-build', args:{date:'YYYY-MM-DD'}})`. A unit stuck after 3 failed
    runs is queued once directly above this item (one line); fix it by hand, then re-run with
    `args.unstick ["<id>"]` (or `args.discard ["fix-S<n><k>"]` for an obsolete fix unit, one whose
    dependency can never be met, or a done fix unit queued as `Street 3 stuck criterion <S> <id>`
    because it did not cure its criterion).
  - Blocked by: Street 2 (`gates/2-plan.json` pass, spec unchanged; the filigree density bible and
    the cited filigree rulings unchanged since Street 1; a thrown Error otherwise); open
    `Street data (S3) — …` items (a returned `reason:'blocked'`). **Held** — a returned
    `reason:'held'`: no release, note it, take the next item — while filigree holds the sim:
    `docs/filigree/gates/3-build.json` not a full unforced pass or not fresh against the current
    `sheet-spec.json`, or "Filigree 3" not checked, or any
    unchecked `Filigree 3 stuck unit` / `Filigree 4 punch c` / `Filigree data —` item (with ST15
    strict also until the latest Filigree 4 gate passes).
  - Prerequisites: holds `index.html` while running; never touches `maps-site/`, `docs/filigree/` or
    port 8544.
    "Mobile · Street 3 device classes gate and phone device record (script)" checked.

- [ ] **Mobile · Street 4 phone views and phone device gate (script)** — street-4-review.js job
  body: phone shots and metrics for every frozen view (SV1-SV9) at 390x664 with --class phone, where
  today there are two at 390x844. A phone device gate reads docs/street/device-phone/: median fps ≥
  27 at the 30 fps cap, degradeStep within the phone floor, the current index sha. It is reported
  beside the desktop gate; absent never fails the review; the phone default flip needs pass (ST7,
  ST8).
  - Done when: parse; drift ok; a Street 4 preview after Street 3 passes; synthetic device-phone
    cases (absent, stale, median 26, median 28 within floor); review clean.
  - Blocked by: Street 3.

- [ ] **Street 4 · Review → punch list (USER REQUEST)** — review the finished street view against
  the bible and the spec through eleven single-lens finders (determinism, performance and caps, pop
  and fade, caravan sense, canon and voice, the Marble City, weather and sky, layers and hash,
  phone, where the build flinched, and owner-input fidelity: the clouds, shadows and roads-and-folk
  rows, the weather dial, the herald's tidings, detail emerging on the descent, and the VTT export
  stated out of scope rather than dropped); every finding must carry reproducible evidence and
  survive reproduce + refute + severity.
  - Input: the finished street view (`gates/3-build.json` pass), the bible, the spec, the frozen
    views and caps.
  - Output: `docs/street/punch-list-c<k>.{md,json}` ("Why the bare street is worse", "Where we
    flinched", "Device gate"; the plain `punch-list.{md,json}` is a copy of the latest), findings
    `docs/street/findings/`, capture `docs/street/review-c<k>/` (metrics and cited shots tracked),
    gate `gates/4-review-c<k>.json`; also `state/4-review.json`.
  - Done when (bare-street gate): on SV1, SV2, SV4 and SV7 at least 2 of 3 blind judges
    (opus/sonnet/opus, fixed A/B order) prefer the layered view to the bare one, and each lists ≥3
    omissions that the probe's class counts confirm (present layered, absent bare); fingerprints
    re-measured identical; caps met on all nine views; zero fade violations; zero banned vocabulary
    in new player-facing strings; coexistence with the table map clean; zero surviving blocker or
    major; no lens died in round 0.
  - Run: `Workflow({name:'street-4-review', args:{date:'YYYY-MM-DD'}})`; optional
    `args.preview:true` (findings only, under `docs/street/preview/`, never a polish result).
  - Blocked by: Street 3 (`gates/3-build.json` a full unforced pass with the spec unchanged since
    its final gate, and the cited filigree rulings unchanged; else `review must wait for the
    finished street view`, treated as blocked). A cycle-2 run returns `reason:'blocked'` while a
    cycle-1 punch item is still open.
  - Prerequisites: none (a cycle-2 run is blocked while cycle-1 punch items are open). Docs-only.
    On fail the returned punch items go DIRECTLY ABOVE this entry and this item stays unchecked
    for a re-review (at most 2 cycles, then the owner decides; ST13). Punch items edit `index.html`
    only inside the STREET block or its declared hooks, and may also edit `tools/street-probe.js`;
    they obey the same hold as Street 3 and never edit anything under `docs/street/` (spec,
    `gates/views.json`, `gates/baseline.json`, `fixtures/`). A defect in the spec becomes a re-run
    of street-2-plan, and one in the frozen views, baseline or fixtures a re-run of
    street-1-research; the item's fix then starts with "re-run street-2-plan:" or "re-run
    street-1-research:". The minor-items line cites `docs/street/punch-list-c<k>.md`. On pass the
    owner may flip the street view on by default only after an owner-hardware
    `tools/street-probe.js --device` run records smoothed fps ≥42 and degrade step 0 over a 60 s
    descent on the current `index.html` (ST8; the return names it `device_gate`: pass, fail, absent
    or stale).

- [ ] **Mobile later · the camera clears the sheets (S15)** — set the camera view offset to the
  unobscured rectangle while a sheet is open, counting the bottom speed bar; presentation only.
  - Blocked by: Street 4 passed and the street hold clear (it changes the projection the frozen
    views measure).
- [ ] **Mobile later · far-instance thinning the street spec did not absorb (S2 rest)** — any
  phone-class instance fraction or static-shadow freeze still wanted after Street 4. It must never
  reorder or rewrite instances that W.treeIndex addresses, and never move a per-tree draw out of its
  generation order (SM2).
  - Blocked by: Street 4 passed.
- [ ] **Mobile later · one-finger pan at altitude (OWNER-GATED)** — a map-like one-finger pan high
  above the land, with orbit kept near the ground (brief open question 3); only after the owner's
  real-finger verdict in Mobile 15. Leave unchecked until the owner says go.
- [ ] **Living later · the sim dragon is not Lugal (OWNER-GATED, LC17)** — in `#s=epeshu` the sim
  wakes a seeded dragon (`W.dragon.name` drawn from six names, its lair `W.peak`, Myth on by
  default, so `tickDragon` runs), while canon has one dragon, Lugal, gone into the Fell Mountains
  after the Last War, his neutrality brokered by the party (`maps-site/data/party-route.json`,
  `reviews.json`). The owner rules one of: (a) Myth off by default in the canon realm; (b) the
  canon realm shows no dragon (Myth off or the dragon dead) and the chronicle names Lugal as gone
  north to the Fell Mountains (atlas 782, 8; outside the sim's window, so he cannot lair there);
  (c) leave it, with a chronicle line that this wyrm is not Lugal. The atlas never names the
  sim's dragon Lugal (LC4). Keep the `W.dragon = { name: pick(dR, …)` statement and its
  `pick(dR, …)` draw, so the `W.rng.hist` cursor and every later history draw are unchanged;
  apply the ruling after it (a name or Myth default set afterwards). A plain polish item,
  delegated per `.claude/CLAUDE.md`.
  - Done when (scored by commands): the ruling is quoted as an LC17 override in
    `docs/living/rulings.json`; the CLAUDE.md syntax one-liner passes; `simDays(400)` on
    `#s=tamar1374` is unchanged; `#s=epeshu` changes exactly as ruled and is identical on a double
    run; the literal `W.dragon = ` still sits on one line of `index.html` and every flag-1 anchor
    of the eight filigree and street scripts resolves (`repo.anchors_missing` is `[]` in a `node
    tools/mobile-capture.js --sim --profiles desktop` capture written under `docs/living/`); the
    new epeshu fingerprint is written into the item's result note with the re-baseline it causes
    for each consumer (`docs/mobile/baseline.json` (B0), `docs/mobile/captures/R1.json`,
    `docs/mobile/final.json`, `docs/street/gates/baseline.json`,
    `maps-site/living/traffic.json`): those files are re-measured only by their own tracks'
    sanctioned re-runs, never edited here; `node tools/street-drift.js` exits 0; zero console
    errors on both seeds; zero banned vocabulary in new chronicle text.
  - Blocked by: an LC17 override naming (a), (b) or (c) (absent = blocked: leave unchecked, note
    "owner ruling LC17", take the next item); Street 4 passed and the street hold clear
    (`docs/street/README.md` §1.3); no mobile-build run live.

- [ ] **Street battle sheet (OWNER-GATED, ST10)** — a top-down orthographic export of the current
  street view with a square grid at the scale the owner sets in ST10 (for example 5 ft squares at 70
  px), for the table. A plain polish item, not a workflow job: built inside the STREET block behind
  the street toggle, delegated per `.claude/CLAUDE.md`.
  - Blocked by: an ST10 override in `docs/street/rulings.json` that names the scale (absent =
    blocked: leave unchecked, note "owner ruling ST10", take the next item); Street 4 passed; the
    street hold clear (`docs/street/README.md` §1.3, the same conditions Street 3 checks).
  - Done when (scored by commands; this item adds the `--battle-sheet` flag to the probe without
    changing its other outputs): `node tools/street-probe.js --battle-sheet SV1 --out <tmp>/a.png`
    run twice gives byte-identical PNGs; width and height equal the view's squares times px per
    square; a grid line sits at every px-per-square column and row (each grid column and row is
    darker than both neighbours); the SV1 focus lands on its expected pixel ±1; the `simDays(400)`
    fingerprint is unchanged with and without an export; the STREET-block greps stay clean and only
    declared hook lines change; zero console errors on `#s=epeshu` and `#s=tamar1374`.
- [x] **Anchor 7t · The chart tracer (tool, offline data)** — `tools/anchor-trace.js`: trace the DM
  charts of Epēshu and Summarch (no generator sources exist) into class polygons at three LODs,
  badges masked by the central, hand-reviewed `docs/anchor/data/trace-masks.json` (read only; its sha
  in the expected output), chunked on a 512 chart-px grid, POI footprints under the badges; offline data under `docs/anchor/trace/` and `docs/anchor/geom/dm.json`. Floating: any
  time after Anchor 1a when the hold is clear. **Done when** two runs byte-identical; decode matches
  the budget's mosaic sha (or a recorded per-decoder value), building counts within ±2 %, class
  fractions within ±1 pt; `iouVsTracedMask` targets met with raw-mask floors for building and water;
  28/28 POI footprints; no app file written. **Prerequisites** Anchor 1a. Must land before Anchor 8.
  Done 2026-12-29 (anchor-build run wf_cc9bfc0e-9b9: A7t-U1 passed, 4 attempts, resumed once on the central
  POI ruling in README §7): tracer check and self-test exit 0, two check runs identical, no stale outputs;
  decode mosaic sha matches, building count delta 0, class fractions within 0.04 pt; building IoU vs traced
  mask 0.974 (Epēshu dp0.5), 0.886 (Epēshu dp1), 0.963 (Summarch dp1); coast water 0.987; Summarch walls
  0.963; zero building pixels inside badge discs; 28/28 POI footprints, of which 2 are buildings (Summarch 2
  Regimens Magor, rim 73/360; 5 The Seat, rim 200/360) and 26 badge-disc sites. Offline data only
  (`docs/anchor/trace/`, 434 chunk files, 8.9 MB; not served).
- [ ] **Anchor 7a · Measure the drawn band on the final generator (tool)** — on the final generator:
  `geom-canon.json` with golden vectors; recorder parity; the geometry census for all N towns
  (`town-set@7a.json`; N = 153 from `town-set@3c`, 459 rows) at three LODs with POI footprints; `budget.json` per-town rows; an
  independent ceiling fixed before the census (`V_ceiling_phone` 8,500 vertices per view from
  gap-vecbudget:C1 [S], desktop scaled by CSS area) and the regression constants min(census × 1.25,
  ceiling) (sandbox timing advisory; AN25); a DM rows block from the 7t trace (per city and per s:
  the DP-to-zoom ladder and worst-view vertices per LOD on iphone13 and desktop2x); `bands.json`
  draft (LOD thresholds; street-poster crossfade source = the drawn Epēshu, AN26);
  `plan-shas@7a.json`. **Done when** golden vectors reproduce; recorder parity is reported per DPR
  class (any difference raises "Anchor later · geometry sibling fork" above Anchor 7); N × 3 rows
  equal across runs; 0 POIs without a footprint; N budget rows with the two ceilings and two
  constants; 0 towns over `V_ceiling_phone` at their coarsest LOD (else "Anchor later ·
  generated-town budget" is raised); the DM block complete, a DM step over the ceiling at the
  recorded s raising "Anchor later · DM chart budget" above Anchor 8; app tree unchanged. Re-run in
  full if `genCityCanvas` changes before Anchor 7's accept file. **Prerequisites** Anchor 6; Anchor
  7t; Filigree 4 checked; after Street 4 or between Street 3 runs, never beside a Street run.
- [ ] **Anchor 7d · Drawn-city frame feel on real phones (OWNER-RUN, optional)** — OWNER-RUN,
  optional: on an iPhone and an Android phone, pinch and fly past the hand-off on a throwaway build
  of the drawn Kanae, Tamaron and the Epēshu trace at the provisional phone constant; notes in
  `docs/anchor/devices.json`, which confirm or lower the constant. **Done when** notes recorded, or
  (if declined or not run when Anchor 7 queues) AN25's risk acceptance recorded centrally and Anchor
  9r becomes the confirmation. Gates nothing. **Prerequisites** Anchor 7a.
- [ ] **Anchor 7 · Detail past the plan: the drawn-city layer and every generated town** — every
  generated town gets a drawn city from its own seeded plan (owner answers 2 and 6): `genCityGeom`
  records the one existing `genCityCanvas` call (never an edit), keyed with the raster it came from;
  one `cityDraw` canvas layer that redraws per frame in flights and pinches and rides the zoom
  transition otherwise; three LODs by zoom with culling; it paints its own ground and fades in above
  the unchanged plan past the plan's native zoom; it is the clickable layer (POI footprints open
  their card, plain buildings take no tap, nothing at rest). **Done when** live geometry hashes
  equal the census for N towns (N = 153 from `town-set@3c`) × 3 LODs; raster pairing 0 mismatches; plan-shas and `cityCanvasSha`
  unchanged; every swept view within the vertex constants and ≤ 30 paths; plan and wash opacity
  untouched and 0 plan pixels through the drawn ground; 0.00 atlas px offset at rest and in flight;
  taps: 12-town frozen sample (5 towns, 4 villages, all 3 ruins, ≥ 36 POIs) 100 % with 0 wrong
  cards, and all N towns by the deterministic probe; first view +0 requests; mobile identity with
  only the AN32 code-unit byte leaves declared, their iphone13 bound equal to the first-view growth
  target. **Prerequisites** Anchor 7a (re-run if the generator changed since), Anchor 6,
  "Mobile rebase · trio cityCanvasSha re-cut (central)", Anchor 5; any "Anchor later" entry present
  above it.
- [ ] **Anchor 8 · Detail past the chart: Epēshu and Summarch drawn from the DM charts** — Epēshu
  and Summarch drawn from the traced DM charts (owner answer 1) past the chart's native zoom:
  `capAt` and `cityRecord` extended for both (hasDrawn, top 11.5, catchment 3·footR·s around the
  registered record), the DM LOD ladder from `bands.json` at the recorded s; chunks installed under
  `maps-site/drawn/` with `?t=VEC_V`, view-centre loading with derived chunk caps, placed only
  through the Anchor 4 record and clipped by its print-land polygon; the 28 canon POIs open their
  cards. **Done when** `capAt` = 11.5 inside each DM catchment and `Z_OPEN_MAX` outside; flies still
  land at z_native − 0.5; a pinch reaches full drawn opacity at z_native + 0.25; Anchor 2's accept
  file re-scores green; 0.00 atlas px offset to the overlay's POIs; water edge within the served
  LOD's tolerance; seam bands ≤ Anchor 4's accepted value; per-view vertices within the constants;
  chunk requests ≤ the derived cap, ≤ 4 in flight; 28/28 taps; 0 bytes below z_native − 0.25;
  overlay below z_native unchanged against the pre-unit capture; mobile identity with only the AN32
  code-unit byte leaves declared. **Prerequisites** Anchors 7t, 7 and 4 (and 4f in Window C); any
  "Anchor later · DM chart budget" entry present above it; "Anchor later · DM chart frames blend into the atlas"
  checked (the drawn DM layer keeps its frame feather: `frame.*` holds in A8-U1 and A8-U2, plan 2026-12-31).
- [ ] **Anchor 9 · Drawn-city review** — `anchor-review` lane `drawn` over Anchors 6, 7a, 7t, 7, 8
  (and 4 if it ran in Window B or C, or in Window A after Anchor 5 ran); freezes `docs/anchor/measure/bands.json` for Living 2 (with
  the AN26 crossfade-source default). **Done when** geometry reproduces live; every budget sweep
  green; the Anchor 6 re-cut is the only `cityCanvasSha` change and the mobile rebase line is
  checked; Anchor 4 targets green on a fresh capture; 0 page errors; 0 surviving blocker/major
  (majors become `Anchor 9 (fix K)`). **Prerequisites** Anchor 8; before Living 1, except that
  Living 1 does not wait when Anchor 4 is parked by an open 4o (Window C; AN31: one recorded LV5/LV6
  re-freeze).
- [ ] **Anchor 9r · Drawn cities on real phones (OWNER-RUN, optional)** — OWNER-RUN, optional: on an
  iPhone and an Android phone, pinch past Epēshu's and a town's hand-off, fly in and leave, pan to
  sea at z9, tap a footprint and a plain building, judge frame feel; notes in
  `docs/anchor/devices.json`. **Done when** notes recorded; if Anchor 7d did not run, this confirms
  AN25 or raises "Anchor later · lower V_max_phone". Gates nothing. **Prerequisites** Anchor 9.
- [ ] **Census later · ◉ majors reveal a tier before lesser towns** — OWNER-GATED: the census item's open question, deferred here
  (`docs/roads/plan.md` §1): should the ◉ major cities reveal at a zoom tier before the lesser ○ towns? An atlas
  served change (`maps-site/index.html` reveal tiers) with its own mobile accept file under the mobile rules. The
  owner decides the tier when this item reaches the head; until then a polish run leaves it unchecked and takes
  the next item. **Done when** the owner's tier is recorded and built, and its mobile accept scores green on the
  five profiles with 0 page errors. **Prerequisites** Anchor 9r (checked or declined); the owner's tier choice.

### The living chart (USER REQUEST): motion and life on the atlas, four jobs, after the street view

The owner's ask (spoken, 2026-10-05): footprints along the travel routes, traffic on the ways and
the seas, moving creatures and water "rather than just a flat map", landmark exhibits, and a
"transitive" layer that adds detail when you zoom in. Research digest
`docs/research/living-chart.md`; operator's guide (protocol, invocation, args, outputs, gates,
model/effort pairings, smoke recipe, owner rulings LC1–LC17, what is copied from the filigree,
street and mobile packages and how drift is caught) `docs/living/README.md`. Each job is ONE saved
workflow, run as its own polish run in a fresh session; every output and gate record lands in
`docs/living/`. A job's preflight refuses to start unless the previous living gate says `"pass":
true`; every gate is scored by the script from fixed fixtures (frozen atlas views LV1–LV9 at fixed
presentation instants, the capture's virtual clock, `tools/mobile-capture.js` accept files), never
by taste. Motion is presentation only: one presentation clock from the rAF timestamp, keyed seeded
streams, zero added clock tokens, frozen under the capture's virtual clock; one reduced-motion
state and one visible "still chart" control stop all of it (WCAG 2.2.2). Everything ships
default-off behind `living=1`; with it absent the atlas is the table map byte for byte apart from
the declared hook lines (no row, no canvas, no listener). The 3D detail layer is the sim's street
view, reached by a zoom-through (H2z) into its frozen poster; WebGL in the atlas (H1) is an
owner-gated spike. This track never edits `index.html`, `docs/filigree/`, `docs/street/`,
`docs/mobile/` or any filigree, street or mobile script, tool, gate or ruling. No living job runs
while a Mobile item other than Mobile 15 is open or a mobile or street tool is running, and Living
3 also holds while the table map, a filigree fix or (for the zoom scope) the street view could be
touched; a held job returns `held`. Use the returned `polish_note`, `polish_inserts` (placed
directly above `polish_inserts_above`) and `changelog_line` as for the street items; queue rules
and reason codes: `docs/living/README.md` §1. While the owner's feature-branch note stands
(`docs/mobile/owner-answers.json` `notes.releases`), the central session commits each run's
paths without tagging or pushing; the returned `changelog_line` accumulates in `CHANGELOG.md`
and the cut happens at merge.

- [x] **Living 0 · Install the living workflows (central)** — move the four staged scripts
  `docs/living/design/workflows/living-{1-research,2-plan,3-build,4-review}.js` byte for byte to
  `.claude/workflows/`. Executor: the central (owner) session, never a workflow agent (UG11); a
  polish run that reaches it in queue order hands it to the central session. From the repo root:
  `node tools/living-drift.js --staged` (exit 0); `node tools/living-drift.js --install-window`
  (`"open":true`); `cp docs/living/design/workflows/living-*.js .claude/workflows/`; `sha256sum`
  of each staged/installed pair equal; `rm docs/living/design/workflows/living-*.js`; `node
  tools/living-drift.js` (exit 0). Its own commit, `living: install the four living workflows
  (Living 0)`, absorbed by the next release cut; the result note names the four new
  `pipeline_sha` keys.
  - Done when (scored by commands): the window printed `"open":true` just before the copy; each
    installed sha256 equals its staged copy's and its entry in `docs/living/design/DELIVERED.json`;
    `node tools/living-drift.js` exits 0 on the installed location (L9: none left staged); `node
    tools/street-drift.js` exits 0; every `.claude/workflows/{filigree,street,mobile}-*.js` sha is
    unchanged; each living job's `mode:'plan'` preview returns `reason:'plan'` (an unmet chain or
    missing inputs show as `chain_ok:false`, never a throw).
  - Blocked by: Mobile 9 and Mobile 14 checked and no `Mobile 9 fix K` / `Mobile 14 fix K` item
    open (no mobile-build or mobile-review run can then follow, so no UG11 or `START_REF`
    exposure; Living 1 waits for Filigree 4 anyway). Earlier only through `--install-window
    --idle-confirmed`, passed by the central session after it has checked every open session for
    a running mobile-build or mobile-review Workflow (pgrep cannot see a run in its agent phases),
    and only while neither lane is closed. A lane unit is a `docs/mobile/units.json` unit whose
    `run` is Mobile 4-8, 5b or `Mobile 9 (fix K)` (atlas) or Mobile 10-13 or `Mobile 14 (fix K)`
    (sim); D1, D2, D6 and the other shared units are not lane units. Window closed: note its
    `why`, take the next item.
  - Prerequisites: the delivery commit is in the checkout: `docs/living/design/DELIVERED.json`
    exists and every path it lists hashes to its entry (`node tools/living-drift.js --staged`
    exits 0). After the install `docs/street/gates/baseline.json` and `docs/mobile/baseline.json`
    record an older `pipeline_sha`; their own tracks re-measure them, never edited here.
  Done 2026-12-29 (central, commit "living: install the four living workflows (Living 0)"): window `"open":true`; each
  installed sha equal to its staged copy and DELIVERED.json; living-drift and street-drift exit 0; the ten filigree, street
  and mobile workflow shas unchanged; all four `mode:'plan'` previews returned `reason:'plan'` (chain_ok false, as expected).
  New `pipeline_sha` keys: `.claude/workflows/living-{1-research,2-plan,3-build,4-review}.js`. The previews showed every
  hold read "mis-relayed" (4 of 4: the relay agent retyped the `--hold` line's arrays and objects as JSON strings, while
  the tool's own line passes lenOk), so a follow-up commit routes every tool-line relay through `critL`/`relayDeep` in the
  living config region (a retyped form is taken only when the tool's own len and sum then hold); the four recorded failures
  replay as passes, a one-digit tamper still fails, and a fresh Living 2 preview returned `held_by: []`.
- [ ] **Living · the sheet-wide sea mask (tool)** — an offline, deterministic low-resolution
  land/water mask of the whole sheet, `tools/living-sea-mask.js` → `maps-site/living/sea-mask.png`
  (1 mask px per 8 atlas px, 549x274, top-origin), loaded only by the living chart under
  `living=1`. Filigree 3's land/water mask and `rivers.json` stop at the DEM window
  (density-bible B-03: "The sheets cover the window only"), so the sea shimmer outside the window
  has no other source; `washMake` and `sampleCityMask` are per-city and are never called or
  changed. Inside the window the mask must agree with the DEM, never replace Filigree's.
  - Done when (scored by `node tools/living-sea-mask.js --check`): two runs byte-identical;
    ≤ 32 KB; every `maps_markers.json` entry whose name ends in "Sea" reads water; every
    `city-anchors.json` settlement without `harbor:true` reads land within 1 mask px and every
    `harbor:true` anchor has water within ceil(`sea.distPx`/8)+1 mask px; inside the window
    [1060,1240]..[1860,2040] every z7 hex with `node tools/filigree-dem.js --bbox` land_frac 0 is
    ≥ 90% water and every hex with land_frac 1 is ≥ 90% land; filigree fixture F08 is ≥ 95% water;
    `maps-site/index.html` sha unchanged; when `maps-site/data/offline-manifest.json` exists it is
    regenerated (`node tools/build-offline-manifest.js --atlas`) and `--atlas --check` exits 0.
  - Blocked by: Filigree 4 passed (Filigree 3 no longer writes `maps-site/`); Mobile 9 and Mobile
    14 checked.
  - Prerequisites: never while a mobile-build, mobile-review, Filigree 3, Street 3, Street punch or
    Living 3 run is live (Street 3 digests `maps-site/**` per run, GS.8). Writes only the tool, the
    mask and the manifest. Delegated per `.claude/CLAUDE.md` (sonnet/high tool).
- [ ] **Living 1 · Research → living bible (USER REQUEST)** — measure and read what the motion
  must stand on: write the instrument (`tools/living-measure.js`, a thin extension that requires
  `tools/mobile-capture.js`'s exported server, browser, page and virtual-clock functions and never
  edits it); freeze nine atlas views LV1–LV9 on the finished table map (the whole chart, the
  Pēshunor north coast, Sepos to the White Sea, the far north, Epēshu at the city band and at the
  zoom-through threshold, the Fell Mountains, the White Sea in storm season, and open sea as the
  control) with the living-off reference `L0`; answer thirteen targeted questions q02–q14 (motion
  owners today, the one reduced-motion state, the host pane, route geometry, the sea mask, rivers,
  the sim traffic snapshot, the dark hour, canon per device, words, the street hand-off, bytes,
  the class map); then a living bible mapping the 21 devices and the owner's six asks to classes
  with their driving state (presentation clock, seeded function, snapshot, static), canon tier,
  band, zones, still frame and owner gate, reusing the filigree density bible's class ids. A bible,
  not an animation.
  - Input: `docs/living/research-dossier.md`, `docs/living/todo-inputs.json`,
    `docs/living/rulings.json`, `maps-site/` and `index.html` (read-only), the filigree density
    bible, sheet spec and gate views, `docs/street/gates/views.json` when present (read-only; when
    Street 1 has not run, q12 records "street frozen views absent", an allowed answer, and slice
    Z re-checks them).
  - Output: `docs/living/living-bible.{md,json}`; evidence `docs/living/research/q02–q14.json`; the
    instrument `tools/living-measure.js` and its toy fixtures `docs/living/fixtures/toy/`; frozen
    fixtures `docs/living/gates/views.json` + `gates/view/LV1–LV9.png`, `gates/view-data.json`,
    `gates/measure-keys.json` and the off reference `docs/living/captures/L0.json`; gate record
    `docs/living/gates/1-research.json`; also `gates/1-view-answers.json`, `state/1-research.json`
    (full list: `docs/living/README.md` §4).
  - Done when (still-frame gate): two blind appliers on different models (sonnet/high, opus/high),
    holding only the bible, the frozen views and stills, `L0`, `view-data.json` and the data files
    the bible cites, each name for every gate view LV1–LV8 the classes that move there and at
    least two that stay still, each with its driving state, canon tier, still frame and a source
    ref that resolves: each applier's moving set equals the set the script computes from the
    bible's own bands and zones on ≥7 of 8 views (Jaccard ≥0.75 on all); ≥95% of named classes
    carry the bible's state and tier; ≥90% of refs resolve per applier and no view below 75%;
    every moving class has a source feature in that view; canon tiers equal the research's table
    and every invented device is owner-gated and off; on LV9 nothing moves beyond the bible's
    sheet-wide classes; zero "bible silent"; checklist 27/27 (21 devices + 6 asks); no rule adds
    sim state, a pane, a clock token or WebGL; the instrument passes its self-test (a toy layer
    that breaks each rule fails), is byte-identical on a double run and its glyph hash moves when
    one keyed seed moves; zero banned vocabulary; at most 2 follow-up rounds, else leave unchecked
    with the returned `polish_inserts` (`Living gap — …`, directly above Living 2).
  - Run, in a fresh session: `Workflow({name:'living-1-research', args:{date:'<today, YYYY-MM-DD,
    from the session environment>', cdnDir:'<T>'}})`; if the name does not resolve, use
    `scriptPath:'/home/user/annals-kingdom/.claude/workflows/living-1-research.js'`. T: one
    `mktemp -d` dir per session holding `npm pack leaflet@1.9.4 three@0.128.0
    @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0
    @fontsource/im-fell-english@5.3.0` (npm works while the CDNs are blocked); without `cdnDir`
    each capture relay builds its own, and a resume never assumes T survived. Optional first
    step: the same call with `mode:'plan'` (not a polish result; an unmet chain shows as
    `chain_ok:false`); stop if `agents_bound` > 138, the value recorded in
    `docs/living/README.md` §11 (150 is the hard cap). A thrown `prelude drift: L…`, `anchor
    lost: …` or `missing inputs: …` is a run fault: no release, note it, fix per README §12 (never
    by editing a filigree, street or mobile file). On a rerun keep `resume:true`: frozen views are
    never re-frozen (`fixtures changed (moved: LVn, …); delete docs/living/gates/views.json and
    docs/living/gates/view/ to re-freeze`).
  - Blocked by: Filigree 4 (the latest `docs/filigree/gates/4-review-c<k>.json` a full unforced
    pass; otherwise the preflight throws `living research waits for the finished table map …`,
    treated as blocked); Living 0 checked; "Atlas reduced motion for its own animations" checked;
    "Traced road network" and "Sim ↔ atlas continuity" checked (both rewrite atlas data or the hash
    vocabulary the frozen views and `L0` stand on). No other unchecked atlas item gates it (the
    owner-gated "Mobile later · WebP rasters" and the older atlas backlog never block Living 1;
    its only waits are the chain above and the held conditions below, as README §10 states).
    **Held** (a returned `reason:'held'`: no release, take the next item) while a Mobile item other
    than Mobile 15 is open, "Mobile later · census pin names on phones (A12 part b)" or a filigree
    fix item is open, or a mobile or street tool is running. An owner-gated Mobile 5b holds every
    living job until the owner rules it; when it is the only hold left, the central session asks
    the owner once and notes the date.
  - Prerequisites: the sea mask item checked or not (q06 measures it or records its absence).
    Docs + the instrument; never edits `index.html`, `maps-site/**` or any `docs/` tree but
    `docs/living/`.
- [ ] **Living 2 · Planning → living spec (USER REQUEST)** — from the living bible alone: the
  presentation clock and determinism contract (rAF timestamp, dt clamp, keyed streams
  `lc:<class>:<id>:<k>`, zero clock tokens, frozen under the virtual clock); the still chart and
  the one motion state (LC2, LC3); the host (an existing pane, LC13), the lazy loader, the
  declared hook lines (the `setHash` keep of `living=1` among them) and their restore rule; the
  devices by slice (L0 instrument and hooks; L1 the still-chart control, the clock and the
  dark-hour dim; L2 footprints, a route drawing itself, caravans, ships, traffic weight, the
  living traffic snapshot and selection; L3 sea shimmer, storm tracks, birds, whales where placed,
  Lugal's still mark; Z the zoom-through and exhibits); budgets per device class; the layers row
  and every player-visible string; the accept template; per-slice checks; build units;
  prerequisites with their POLISH titles.
  - Input: `docs/living/living-bible.{md,json}`, `gates/views.json`, `gates/view-data.json`,
    `captures/L0.json`.
  - Output: `docs/living/living-spec.{md,json}` (+ section drafts `spec/`); probes
    `gates/2-probes.json` (frozen before the spec exists); gate record `gates/2-plan.json`; also
    `cold/`, `state/2-plan.json`.
  - Done when (cold-animator gate): two blind readers on different models (sonnet/high,
    opus/high) that may read ONLY `living-spec.{md,json}` answer the frozen probes at ≥90% each
    with zero schema-path guesses; every bible must-rule traces to a spec rule and every spec rule
    to a unit with machine-checkable acceptance; the unit DAG is acyclic with ≤8 units per slice
    and unit files only `maps-site/living.js`, `maps-site/living/**`, declared hook lines of
    `maps-site/index.html`, `tools/living-*.js` and `docs/living/{fixtures,accept}/**` (the
    first unit extends the instrument); every slice has a `/checks` list holding the mandatory
    off-identity, UG4 re-score, still-frame, moves, still-chart, stop, tokens, zoom-sync, appear,
    lazy-failure, bytes, voice, coexistence and phone-parity checks; every hook line is declared,
    marked `/*LC-HOOK*/`, replaces one whole line and holds no filigree or street anchor literal,
    and their raw growth is ≤ the LC14 cap; the accept template waives UG4 with the fixed reason;
    the hash param is `living` (ST18 grammar); caps within LC8, LC9 and LC14; no rise (LC10);
    invented devices absent unless overridden (LC4); zero banned vocabulary. At most 2 fix
    rounds.
  - Run: `Workflow({name:'living-2-plan', args:{date:'YYYY-MM-DD'}})`.
  - Blocked by: Living 1 (`docs/living/gates/1-research.json` pass, bible unchanged; the filigree
    density bible, sheet spec and the cited filigree and street rulings unchanged since Living 1;
    a thrown Error otherwise, treated as blocked). Held as Living 1 when a mobile item is open or
    a mobile or street tool runs.
  - Prerequisites: owner glance at LC1, LC4, LC5, LC6, LC7, LC11, LC14 (defaults apply
    otherwise). Docs-only. Data items it finds go directly above Living 3 as `Living data — …`.
- [ ] **Living 3 · Implementation → the living chart (USER REQUEST, MULTI-RUN)** — build
  `living-spec.json`'s units slice by slice (L0 instrument and hooks: the lazy
  `maps-site/living.js` loader, the declared hook lines, the `living=1` row and its hash keep, the
  canvas in its pane; L1 the still-chart control, the presentation clock and the dark-hour dim;
  L2 footprints, a route drawing itself, caravans, ships, traffic weight, the living traffic
  snapshot and selection; L3 sea shimmer, storm tracks, birds, whales where placed, Lugal's still
  mark). Each run builds up to 6 ready units of the current slice, strictly one at a time
  (every unit holds the `maps-site/index.html` lock), each through accept file → snapshot
  (`tools/mobile-tree.js`) → implementer → syntax, scope and static check → off-state
  `tools/mobile-capture.js --accept` against `L0` and on-state `tools/living-measure.js` (both
  scored in code) → ≤2 fixes → restore on failure, and runs that slice's gate when the slice is
  complete; everything ships behind the default-off `living=1`. Leave unchecked between runs with
  the returned note (`Living 3 slice Lx: n/m units …`); check off only on `check_off: true`.
  - Input: `docs/living/living-spec.json` (units, checks, hook lines, contracts) +
    `gates/views.json`, `captures/L0.json`.
  - Output: `maps-site/living.js`, `maps-site/living/**`, the declared hook lines in
    `maps-site/index.html`, the regenerated offline manifest when present, extensions to
    `tools/living-measure.js` (never breaking Living 1's keys); accept files
    `docs/living/accept/`; captures `docs/living/captures/`; per-unit ledger
    `docs/living/state/3-build/`; slice gates `gates/3-build-L{0..3}.json`, final
    `gates/3-build.json`; also `state/3-build.json`.
  - Done when (still-chart test, in every slice gate and again in the final L3 gate): with
    `living` absent, `node tools/mobile-capture.js --accept` against `L0` passes on all five
    profiles (UG1-UG3, UG6-UG8 desktop identity with no declared region, UG10 first-view growth
    only the declared hook bytes and +0 requests, UG11; UG4, UG5 and UG9 waived with fixed reasons
    and re-scored: anchors, drift, tithe lines, living strings); with `living=1` under the frozen
    virtual clock two runs give byte-identical stills and glyph lists and positions agree on both
    profiles; every view's moving classes move between two presentation instants and its still
    classes do not; with the still-chart control on, or `prefers-reduced-motion`, glyphs freeze,
    every class stays (counts equal the moving frame's) and living's rAF count is 0; hidden,
    off-screen, below its band, layer off or under a card also give 0; draws per second within
    LC8; glyphs within 1 px of their place after `zoomend` and transformed during `zoomanim`; no
    glyph eases in over more than 250 ms (R6); a blocked lazy chunk logs no error and leaves the
    still chart; `maps-site/living.js` and `maps-site/living/**` hold 0 clock tokens and no
    `createPane`, `matchMedia`, `W.rng` or WebGL; first-view raw growth ≤ 200 B (LC14); the
    offline manifest `--check` exits 0 when present; zero console errors with `filigree=1` and
    `living=1` together; glyph boxes clear of every label box; `index.html`, `docs/filigree/**`,
    `docs/street/**` and `docs/mobile/**` byte-unchanged; zero banned vocabulary in the living
    strings; the slice's spec checks pass.
  - Run: `Workflow({name:'living-3-build', args:{date:'YYYY-MM-DD'}})`. A unit stuck after 3
    failed runs is queued once directly above this item (`Living 3 stuck unit <id>`); fix it by
    hand, then re-run with `args.unstick ["<id>"]` (or `args.discard ["fix-L<n><k>"]`).
  - Blocked by: Living 2 (`gates/2-plan.json` pass, spec unchanged; a thrown Error otherwise);
    open `Living data — …` items (a returned `reason:'blocked'`; the sea mask item unchecked
    blocks only the L3 water units). **Held** — a returned `reason:'held'`: no release, note it,
    take the next item — while: the latest `docs/filigree/gates/4-review-c<k>.json` is not an
    unforced pass or any `Filigree 3 stuck unit` / `Filigree 4 punch c` / `Filigree data —` item
    is open; a Mobile item other than Mobile 15 is open, or "Mobile later · census pin names on
    phones (A12 part b)" is unchecked; a mobile or street tool is running.
  - Prerequisites: holds `maps-site/index.html` and `maps-site/living*` while running; never in a
    parallel session with Filigree 3, Street 3, Street 4 or a Street punch run (Street 3 fails GS.8
    on any `maps-site/` change during its run); never touches `index.html` or port 8544.
- [ ] **Living 4 · Review → punch list (USER REQUEST)** — review the living chart (slices L0-L3)
  against the bible and the spec through eleven single-lens finders (determinism and the clock,
  the still chart and WCAG 2.2.2, desktop identity and bytes, phone parity and battery, canon,
  voice, route truth, coexistence with the table map, ambient craft, where the build flinched, and
  owner-input fidelity: footprints, traffic, creatures, water, exhibits and the "transitive" layer
  each delivered, deferred to a named POLISH item, or ruled out by a ruling id); every finding
  must carry reproducible evidence and survive reproduce + refute + severity.
  - Input: the finished living chart (`gates/3-build.json` pass), the bible, the spec, the frozen
    views and `L0`.
  - Output: `docs/living/punch-list-c<k>.{md,json}` ("Why the flat chart is worse", "Where we
    flinched"; the plain `punch-list.{md,json}` is a copy of the latest), findings
    `docs/living/findings/`, capture `docs/living/review-c<k>/`, gate `gates/4-review-c<k>.json`;
    also `state/4-review.json`.
  - Done when (flat-chart gate): on LV2, LV3, LV5 and LV8, desktop and phone, at least 2 of 3
    blind judges (opus/sonnet/opus, fixed A/B order) prefer the living frame pair to the flat
    still, and each lists ≥3 omissions that the instrument's class counts confirm (present living,
    absent flat); the still frame keeps every class; the still-chart test re-measured clean; all
    six owner asks delivered or homed; zero banned vocabulary; zero surviving blocker or major; no
    lens died in round 0.
  - Run: `Workflow({name:'living-4-review', args:{date:'YYYY-MM-DD'}})`; optional
    `args.preview:true` (findings only, under `docs/living/preview/`, never a polish result).
  - Blocked by: Living 3 (`gates/3-build.json` a full unforced pass with the spec unchanged; else
    `review must wait for the finished living chart`, treated as blocked). A cycle-2 run returns
    `reason:'blocked'` while a cycle-1 punch item is open. Held as Living 2.
  - Prerequisites: docs-only. On fail the returned punch items go DIRECTLY ABOVE this entry and
    this item stays unchecked for a re-review (at most 2 cycles, then the owner decides; R16
    cited). Punch items edit only Living 3's files and obey Living 3's hold. On pass the owner may
    flip `living` on by default (LC1) only after an owner-run real-device pass (the Mobile 15
    checklist plus the still-chart control and battery at the table).
- [ ] **Living 3z · The zoom-through into the street view (USER REQUEST, MULTI-RUN)** — the same
  workflow with `scope:'zoom'`, slice Z: inside the Epēshu window, zooming from `Z_OPEN_MAX`
  toward `Z_STREET` crossfades the city overlay into a Street frozen-view poster (by the R6
  threshold rule; an instant swap under the still chart), then offers "Go down into the street"
  (a link built from the atlas's `#simLink` href plus `#s=epeshu&goto=<place>&street=1`, in the
  vocabulary of "Sim ↔ atlas continuity"; never a relative `index.html`, which resolves to the
  atlas on Pages and in production, and never forwarding `living=1`); landmark exhibits (the
  Epēshīn Forum first unless LC7 is overridden) open the same poster in the card with the same
  step. The sim stays the only 3D (LC7).
  - Done when: the still-chart test of Living 3 still passes on every slice; each poster is shot
    with `street=1` on, by the Street probe or `tools/living-posters.js` driving the sim, at the
    camera pose recorded in `docs/street/gates/views.json` for that view (never the pixels of
    `docs/street/gates/view/SV*.jpg`, which are street-off fixtures), records the sha256 of
    `views.json` and of its pose entry, and is ≤ 150 KB; every step link loads the sim with
    `ANNALS.street` present and zero console errors; the crossfade is present at its threshold
    only inside the window and eases ≤ 250 ms; with the still chart it is an instant swap;
    `index.html` and `docs/street/**` byte-unchanged.
  - Run: `Workflow({name:'living-3-build', args:{date:'YYYY-MM-DD', scope:'zoom'}})`.
  - Blocked by: Living 4 passed; Street 4 passed (the latest `docs/street/gates/4-review-c<k>.json`
    an unforced pass, no open `Street 4 punch c` item); "Sim ↔ atlas continuity" checked. Held as
    Living 3.
- [ ] **Living 4z · Review the zoom-through (USER REQUEST)** — `living-4-review` with
  `scope:'zoom'`: the same lenses on slice Z plus the hand-off itself (does the page change read
  as the "transitive layer"? LC7); the flat-chart gate on LV5 and LV6.
  - Run: `Workflow({name:'living-4-review', args:{date:'YYYY-MM-DD', scope:'zoom'}})`.
  - Blocked by: Living 3z (`gates/3-build-Z.json` a full unforced pass). Punch items go directly
    above this entry (`Living 4z punch c<k> …`); at most 2 cycles.
- [ ] **Living later · invented creatures (OWNER-GATED, LC4)** — the owner's "moving dragons"
  wish (a film mood, not a source): dragon flocks, hoarwyrm and Witch-Bird behaviours, and any
  other creature canon does not give. Built as Living 3 units (a Living 2 re-run adds them) only
  after an LC4 override names each creature, its place and its behaviour; every one carries the
  rumour mark (`prov:'invented'`). Absent the override: blocked, leave unchecked, take the next
  item.
- [ ] **Living later · trace the rivers (data, tool)** — the sibling of "Traced road network": trace the print's SOLID black lines (canon: rivers) sheet-wide with `tools/living-rivers.js` into `maps-site/living/rivers.json`. It reads the road graph's `edges[].pts` (`maps-site/data/traced-roads.json`) and reuses that item's committed tracer (`tools/trace-roads.py`: text-component mask first, chain radius and direction coherence) either by copy into the rivers item's own tool or by `importlib.util.spec_from_file_location('trace_roads', 'tools/trace-roads.py')` (the hyphen rules out a plain `import`); tools/trace-roads.py and tools/trace-roads.requirements.txt are never edited by another item, so its Done when holds sha256 of tools/trace-roads.py and maps-site/data/traced-roads.json unchanged. Never writes Filigree 3's in-window `rivers.json` (B-13); where both exist the window stretch is cross-checked, never overwritten. It feeds only "Living later · river flow and barges".
  - Done when (scored by commands): two runs byte-identical; every polyline has ≥ 8 vertices in
    top-origin atlas px; inside the window each polyline lies within 3 px of Filigree's
    `rivers.json` over ≥ 90% of its length; each canon river named in `wiki-places.json` labels a
    polyline within 40 px or is listed as not found; no polyline runs within 6 px of a
    `traced-roads.json` edge (`edges[].pts`) for more than 20% of its length; no vertex inside filigree fixture
    F08 (open sea); the way-traces that follow a solid line are listed in `_meta` (the East-West
    Road audit); `maps-site/index.html` sha unchanged; the manifest regenerated when present and
    `--atlas --check` exits 0; sha256 of tools/trace-roads.py and maps-site/data/traced-roads.json unchanged.
  - Blocked by: "Traced road network" checked; Filigree 4 passed; Mobile 9 and Mobile 14 checked.
  - Prerequisites: holds as the sea mask item. Delegated per `.claude/CLAUDE.md` (sonnet/high).
- [ ] **Living later · river flow and barges** — the river devices the research found blocked:
  barges at direction-dependent pace (slow upstream, fast down) and a flow shimmer along
  `maps-site/living/rivers.json`, as Living 3 units after a Living 2 re-run adds them, reviewed by
  a Living 4 cycle. Blocked by: "Living later · trace the rivers (data, tool)" checked and Living
  4 passed.
- [ ] **Living later · the three.js detail spike (H1) (OWNER-GATED, LC7)** — only if the step into
  the street feels too abrupt at the table: a throwaway fixture page under `docs/living/spike/`
  (never served, never in `maps-site/`) that measures a lazily loaded vendored three r128 overlay
  over the Epēshu window past `Z_OPEN_MAX` (gzipped bytes, GL contexts on the phone profile, drift
  in px after `zoomend`, canvas cost) into `docs/living/spike/verdict.json`; findings only, no
  default change. Blocked by: an LC7 override asking for it; Living 4z passed; Mobile 15 recorded
  real devices.

## Done

- [x] **Pins as the cartographer's own idiom (USER FLAG)** — census pins visible
  again: tan disc with black ink border for towns, larger disc with inner black dot
  for ◉ major cities; they grow reactively as the hand nears (rAF proximity, 140px
  falloff) and the border turns gold under the cursor. A ◉ template sweep (from
  Hordon's hand-measured glyph) found all 15 double-ring majors: ten had NO marker
  and were added (Alensis City, Sepos, Līm Haub, Tamaron, Bōlkhar, Gizalīs, Ākat,
  Kurūgnon, Nub-Nefer, Men-Nehet — names read from the print), five known capitals
  snapped exactly to their printed ◉ (Epēshu, Summarch, Penthelon, Hordon, Cyrikon).
  (v0.9.12-alpha.1)

- [x] **Pins on the printed ○'s (USER FLAG)** — matched-glyph NCC detection over the
  whole atlas; all 121 settlement markers audited one-to-one against detected dots:
  110 snapped exact (35 were off by 5–69px — census transcription drift), Hordon's
  double-ring ◉ measured by hand, 5 bad auto-matches (letter-'o'/neighbour thefts)
  caught and rejected in the crop audit. Census pins are now print-riding halos
  (Epēshu-badge idiom): the print carries the town, hover reveals a bronze ring;
  edge-clamped pins stay visible; majors untouched. (v0.9.11-alpha.1)

(check items off above and move them here with a one-line result + version)

- [x] **Layers panel intrusiveness (USER FLAG) + era control** — the 16-row layers
  panel now collapses to the standard icon on all sizes (expands on hover/tap), and
  the era panel is a compact current-age chip that expands on tap and re-folds after
  a pick. (v0.9.9-alpha.1)

- [x] **Generated POI variety** — oddity pool widened to eight (springs, wash-stones,
  tithe-yards, beacon posts, plague-stones…) and towns gain one civic institution
  (gallows hill, horse fair, tithe-barn, muster ground, counting-house); all ✶,
  ruin branch untouched. (v0.9.8-alpha.1)

- [x] **Lake biome** — Penthelon's footprint anchor was floating IN the Five Fingers
  (wiki marker position; 14% land); snapped to the charted shore, biome 'lake' set
  (canon), and lake styling added: fishing-stake rows in the shallows joining the
  Lakemen stilt-piers. The mask supplies the true lakeshore. (v0.9.7-alpha.1)

- [x] **Riverside cities** — seeded winding rivers rasterized into the shared water
  field (lanes, buildings, fields, and rubble all stop at the banks automatically);
  bridges where primaries cross; market/gates/temple nudged to dry ground; the
  Kolens Connection placed on its riverbank; Ion Ephel's Tungril hugs the ruin
  toward the sea. Controls byte-identical. (v0.9.6-alpha.1)

- [x] **Crossfade palette match** — verified already delivered by the terrain-melding
  run (§c surround tint toward the sampled atlas hue, in code at the vignette block);
  no further change needed. (closed in run 9)
- [x] **Overlay pre-warm** — approaching within six footprints below the descend
  threshold now pre-bakes the city plan via requestIdleCallback; verified Kanae
  pre-registered at z6.0 with distant cities untouched and instant overlay on
  descent. (v0.9.5-alpha.1)

- [x] **Addressable alleys** — lane graphs with T-junctions and two widths replace the
  jittered infill; every building fronts a walkable lane (gate → street → alley →
  door); ruins byte-identical, determinism proven at both async stages. (v0.9.4-alpha.1)
- [x] **Line tap targets + chart labels (USER FLAG)** — 16px invisible hit-lines over
  ways and lanes (click verified opening the Sun Road card); chart cartouches read
  their typed label (the Seat says BUILDING PLAN, not CITY CHART). Shipped alongside
  the Sun Road canon re-trace and the chart curation. (v0.9.4-alpha.1)

- [x] **Census follow-ups** — wide-crop re-read of the 13 quarantined names recovered
  4 towns (Netho, Nīs Garnata, Ūmak-nūs-Ion, Nhandar Khezīn; Ītor Hāspira was already
  in) and 7 confirmed non-towns; Clickerhall snapped 40px to its true printed dot;
  full-atlas template match proved the three known double-ring glyphs are the only
  ones — an honest negative. (v0.9.2-alpha.1)

- [x] **All named cities anchored (USER FLAG)** — 306 detected dots transcribed by a
  7-agent fan-out (167 towns high-confidence, 126 false positives skipped, 13 low-
  confidence quarantined); all integrated with trace provenance, four approximate
  anchors snapped to their true printed dots, "Lesser settlements" tier-C sub-toggle
  keeps the continental view clean; Hemdok Laego descends onto a mask-true plan.
  (v0.9.0-alpha.1)

- [x] **Epēshu roundel doubling** — all 19 POI coords corrected to the true printed
  badge centers (blob detection for 9, contact-sheet measurement for 10 after an
  int16 luminance overflow and tree-blob false matches were run down); live markers
  are now invisible interactive halos over the print, revealed on hover. Deep-link
  click targets land exactly. (v0.8.5-alpha.1)

- [x] **Cultural & historical texture (USER QUESTION → PASS)** — 28 cities now carry
  biome/condition/hinterland with per-claim provenance (Hordon arid per canon's
  "semi-arid island"; Ion Ephel ruin at the Tungril's mouth; 14 lesser Leponnian
  towns faded under the post-Sack decline, ✶-flagged); generator renders frost/arid/
  wooded grounds, gap-toothed faded towns with wall breaches, Lakemen stilt-piers,
  Goblin-Dwarf burrow-holds, Hord longhouse ruins, port-leaning hinterland roads;
  three new canon anchors (Hordon, Clickerhall, Ion Ephel); default-trait cities
  byte-identical. (v0.8.4-alpha.1)

- [x] **Route continuity (USER FLAG)** — per-city approach bearings from every
  world polyline: gates open exactly where roads arrive (Tamaron's Sun-Road gate
  points at Epēshu within 3.6°), quays bias toward their sea lanes on the true
  waterline, street-tier stubs carry the arrival into the plan; control cities
  bit-identical to baseline; Drāmūz honestly sea-only (no land route in data).
  (v0.8.3-alpha.1)

- [x] **Terrain continuity (USER FLAG)** — generated plans now derive land/water from
  the atlas pixels beneath them (border-connected flood drops label ink; Kardunash's
  coast continues on the true west; Sokundo follows the drawn strait over its authored
  bearing); parchment wash under every plan kills the giant-label fight; seeded
  irregular vignette ends the hard square edge. Deterministic, zero errors.
  (v0.8.2-alpha.1)

- [x] **Off-frame points visible (USER FLAG)** — clampToFrame at every render site;
  4 off-chart markers now edge-pinned with direction chevrons + "beyond the charted …"
  cards; journey lands wps 3–5 fully in-frame; BONUS: fixed a pre-existing crSpline
  Barry–Goldman denominator bug that sprayed leg tails ±40k px. (v0.8.1-alpha.1)
