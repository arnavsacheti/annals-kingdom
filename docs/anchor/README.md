# Anchoring and drawn cities: operator's guide

This is the guide to the Anchor track: the work that stops the atlas (`maps-site/index.html`) from seeming to slide
when it zooms, registers the two DM city charts to the printed coast, and then adds crisp, clickable drawn cities past
the zoom where the painted chart or a town's plan stops being sharp. Read it before you run, review or edit any Anchor
item. The queue lives in [POLISH.md](../../POLISH.md). The sister guides are [docs/mobile/README.md](../mobile/README.md),
[docs/filigree/README.md](../filigree/README.md), [docs/street/README.md](../street/README.md) and
[docs/living/README.md](../living/README.md).

**Source of truth.** [`plan/plan.md`](plan/plan.md) (revision 5) is the plan; its targets and gates are also in
[`plan/items.json`](plan/items.json). [`units.json`](units.json) is the machine-readable queue that the drift tool and
both workflows read. The research behind the plan is [`research-dossier.md`](research-dossier.md),
[`findings.json`](findings.json) and the companion JSONs beside them; the terse digest is
[`../research/zoom-anchoring.md`](../research/zoom-anchoring.md). Where a script and the plan disagree once a script has
run, check the script's own comments and raise the disagreement; do not edit the plan to match silently.

## 1. What the track is

When the map zooms, things seem to slide. There are three separate causes, and Leaflet itself is not one of them (its
image rounding stays within about 1 px).

1. **Fixed placement errors that zoom magnifies.** Many town anchors sit on the first letter of the printed name, not on
   the ring. Summarch uses a hard-coded coordinate about 20 px off its ring; Hordon was copied onto Maeges' dot. The two
   DM charts are set into a fixed-size box instead of being fitted to the printed coast.
2. **The camera moving on its own.** After a pan the zoom cap drops and the map eases out by up to three levels. A
   pending arrival timer can also move you after you have taken over.
3. **Timing.** Overlays pop and swap mid-flight.

A drawn (vector) city does not fix any of this by itself: drawn shapes placed the same way land in the same wrong place.
So the order is:

1. a measuring tool for the camera (Anchor 1a), then the camera stays where the reader leaves it (Anchor 2);
2. a measuring tool for placement and the Epēshu scale sheet (Anchor 1b), then the owner picks the scale (Anchor 4o);
3. towns move onto their printed rings (Anchor 3, then 3c after the census), Epēshu and Summarch are registered by one
   placement record that every part of the city reads (Anchor 4), and the registration lane is reviewed (Anchor 5);
4. after the table map is built, Tamaron, Sokundo and Kanae move onto their rings and the phone fingerprint
   `cityCanvasSha` is re-cut once (Anchor 6, then one central mobile step);
5. last, the drawn cities: the chart tracer (7t), the drawn-band census (7a), every generated town drawn from its own
   seeded plan (7), Epēshu and Summarch traced from the DM charts (8), and the review (9).

Even the best fit of the Epēshu chart leaves a coast misfit of about 3.6 atlas px at 0.6x, and more toward 1.0x. The
seam clip, the sea-toned fill and a short crossfade hide it; registration does not remove it.

The track never edits `index.html` (the sim) and never edits the five pinned atlas functions (`xmur3`, `mulberry32`,
`genCityCanvas`, `washMake`, `sampleCityMask`). It records `genCityCanvas` by calling it.

## 2. Owner answers and where they live

All answers are in [`owner-answers.json`](owner-answers.json). Rulings locked by an owner answer are never reopened.

| key | answer, in brief |
|---|---|
| `answered`, `answered_2` | the dates of the two rounds of answers |
| `mfcg_sources` | the owner holds no generator permalinks, seeds or exports for Epēshu or Summarch |
| `vector_city` | keep the DM's painted chart as the city view; a crisp vector city takes over only past the chart's sharp limit, and it is the clickable layer |
| `auto_zoom_out` | stop it: the zoom cap never drops below the current zoom; the reader zooms out |
| `epeshu_scale` | somewhere between the coast fit (about 0.6x) and the sim fit (about 1.0x); the owner picks inside 0.6-1.0x once the sheet shows both |
| `trio_recut` | yes, after the table map: Tamaron, Sokundo and Kanae move onto their rings and `cityCanvasSha` is re-cut once |
| `vector_city_scope` | every town too: the two DM cities are traced from their charts, every generated town is drawn from its own seeded plan |
| `epeshu_scale_pick` | **not yet recorded.** Written at Anchor 4o (§8) |

Two answers in [`../mobile/owner-answers.json`](../mobile/owner-answers.json) also bind this track: `q1_2026_10_07`
(the same zoom everywhere, so drawn-city zoom thresholds do not differ by device) and `notes.releases` (keep work on the
feature branch; versioned cuts happen at merge).

**Rulings.** [`rulings.json`](rulings.json) holds AN1-AN33, byte-equal in content to
[`plan/rulings.json`](plan/rulings.json), with `overrides: {}` and `confirmed: []`. To rule, add an entry under
`overrides` keyed by the ruling id with the new decision, before the first item that reads it (the list is in plan §1,
pattern "Settled by default"). Overrides are append-only. Each ruling's `status` is *locked by owner answer N*, *fixed
by method* (scoring and pin rules) or *overridable*; some are mixed (a locked clause with overridable numbers). A unit
reads the overrides for every ruling it applies and records them in its `state.json` row. List the ids the owner has
signed off under `confirmed`; no script reads that list.

## 3. Staged layout and Anchor 0

The repo is frozen for this track until Mobile 14 is checked: a new `.claude/workflows/*.js` changes the mobile
`pipeline_sha`, and `tools/`, `maps-site/` and `.claude/` are inside the mobile loop's tree snapshot. So the scripts are
staged under [`design/`](design/) by Anchor 0r and copied into place by Anchor 0.

| staged | installed by Anchor 0 to | what it is |
|---|---|---|
| `docs/anchor/design/workflows/anchor-build.js` | `.claude/workflows/anchor-build.js` | one Anchor item, unit by unit |
| `docs/anchor/design/workflows/anchor-review.js` | `.claude/workflows/anchor-review.js` | a lane review |
| `docs/anchor/design/tools/anchor-drift.js` | `tools/anchor-drift.js` | the drift tool (hold, staged check, install window, tree snapshot, scorer, preview, byte leaves) |
| [`design/DELIVERED.json`](design/DELIVERED.json) | stays | sha256 of every staged file and of `README.md`, `rulings.json`, `units.json` and `.gitignore` |

The other files live in `docs/anchor/` from the start: this guide, `rulings.json`, `units.json`, `owner-answers.json`,
`.gitignore` (one line, `shots/`), `accept/`, `measure/`, and later `captures/`, `state.json`, `evidence/`, `handoff/`,
`review/`. The root `.gitignore` is not touched, because another track's `DELIVERED.json` lists it.

`design/DELIVERED.json` hashes this guide and the three files beside it. After any central edit to one of them, re-stamp
its entry, or `--staged` fails.

**Anchor 0** (central session only, never `anchor-build`), once Mobile 9 and Mobile 14 are checked with no
`Mobile 9 (fix K)` or `Mobile 14 (fix K)` open:

```
node docs/anchor/design/tools/anchor-drift.js --staged            # exits 0
node docs/anchor/design/tools/anchor-drift.js --install-window    # "open":true
node tools/living-drift.js --install-window                       # "open":true
```

Then copy the three files byte for byte, remove the staged copies, and check: installed sha = the `DELIVERED.json` sha
for all three; every `.claude/workflows/{filigree,street,mobile}-*.js` sha unchanged; `node tools/street-drift.js`
exits 0; `node tools/anchor-drift.js --self-test` exits 0; the `mode:'plan'` previews of both workflows return
`reason:'plan'` with `chain_ok:true` in placements A, B and C. It is its own commit,
`anchor: install the anchor workflows (Anchor 0)`, never the same commit as Living 0. `--install-window` closes while a
mobile or street tool runs; `--idle-confirmed` opens it early only after you have checked every open session for a
running mobile-build or mobile-review run and while no unit of either lane has passed. The next mobile run re-takes its
reference, because `pipeline_sha` gains two keys.

## 4. The queue and the windows

Items run in the order of POLISH.md. `runner` says who does the work: `anchor-build`, `anchor-review`, `central` or
`owner`. Conditional items are not in the queue until the central session raises them.

| item | what | runner | model / effort | depends on |
|---|---|---|---|---|
| Anchor 0r | stage the track and the Filigree 2 reuse rows (docs only) | central | opus / high | none |
| Anchor 0 | install the workflows and the drift tool | central | opus / medium | 0r, Mobile 9, Mobile 14 |
| Anchor 1a | the harness, camera baseline, plan hashes (tool) | anchor-build | sonnet / high | 0 |
| Anchor 2 | the camera stays where the reader leaves it | anchor-build | opus / high | 1a |
| Anchor 1b | registration instrument and the Epēshu sheet (tool) | anchor-build | sonnet / high | 1a |
| Anchor 4o | Epēshu's scale (owner checkpoint) | owner | none | 1b |
| Anchor 3 | rings, not labels (anchor data) | anchor-build | sonnet / medium | 1b |
| Anchor 4 | the two DM charts registered | anchor-build | opus / high | 4o, 2, 3; window edges below |
| Anchor 4f | re-shoot Filigree slice C's Epēshu pictures (conditional: Window B or C) | central | opus / medium | 4 |
| Anchor 4r | registration on real phones (owner-run, optional) | owner | none | 4 |
| Anchor 3c | the census rows | anchor-build | sonnet / medium | Census second pass, 3 |
| Anchor 5 | registration review | anchor-review | opus / high | 2, 3, 3c; 4 in Window A only |
| Anchor 6 | the trio on their rings, the one re-cut | anchor-build | sonnet / medium | Filigree 4, Traced road network, 5; 4f in Window B only |
| Mobile rebase · trio cityCanvasSha re-cut (central) | record the re-cut under mobile's rules | central | opus / medium | 6 |
| Anchor 7t | the chart tracer (tool) | anchor-build | sonnet / high | 1a (floating; before 7a) |
| Anchor 7a | measure the drawn band on the final generator (tool) | anchor-build | sonnet / high | 6, 7t, Filigree 4 |
| Anchor 7d | drawn-city frame feel on real phones (owner-run, optional) | owner | none | 7a |
| Anchor 7 | the drawn-city layer and every generated town | anchor-build | opus / high | 7a, 6, 5 |
| Living re-freeze · LV5/LV6 after Anchor 4 | conditional: Window C only, living-owned | central | opus / medium | 4, Living 1 |
| Anchor 8 | Epēshu and Summarch drawn from the DM charts | anchor-build | opus / high | 7t, 7, 4; 4f in Window C |
| Anchor 9 | drawn-city review | anchor-review | opus / high | 8 |
| Anchor 9r | drawn cities on real phones (owner-run, optional) | owner | none | 9 |

Exact titles, units, file lists, accept paths and acceptance bullets are in [`units.json`](units.json).

**Windows (ruling AN31).** The window decides where Anchor 4 sits. It is recorded as `anchor4_window` in
`docs/anchor/state.json`.

| window | when | what moves |
|---|---|---|
| **A** | the pick is recorded before "Mobile · Filigree 3 phone slice pass" reaches the head of POLISH | Anchor 4 runs before the slice pass; Anchor 5 reviews it too |
| **B** | recorded after that, but before Anchor 6 reaches the head | Anchor 4 moves directly above Anchor 6 with Anchor 4f below it; Anchor 6 waits for 4f; Anchor 9 reviews Anchor 4 |
| **C** | 4o is still open when Anchor 6 reaches the head | Anchor 4 and 4f park directly above Anchor 8; Anchor 6, the Mobile rebase line, 7t, 7a, 7d and 7 proceed; Anchor 9 reviews Anchor 4; if Living 1 froze first, the Living re-freeze line follows Anchor 4 |

The central 4o commit records A or B; the central session records C when Anchor 6 reaches the head with 4o open. In
Windows B and C, Filigree slice C runs without the seam clip and sea fill, and Anchor 4f records its Epēshu pictures as
re-shot or superseded. In every window, with 4o unanswered, only Anchors 4, 4f, 4r, 8, 9 and 9r may be blocked by it;
Living 1 never is. The preview checks this:

```
node tools/anchor-drift.js --plan-preview                  # all three placements until one is recorded
node tools/anchor-drift.js --plan-preview --placement B    # one placement
```

`chain_ok:false` means a cycle, an unresolved dependency, a duplicate item id, or an item that an open 4o should not
hold. Read `cycles`, `unresolved` and `violations`.

**Hard limits on order.** Anchor 0r lands only between mobile runs. Filigree 2 reads the four reuse-map rows live, so
0r is before it. Anchors 2, 3, 3c and 5 are before Filigree 3, which holds `maps-site/index.html` while it runs.
The trio moves only after Filigree 4 and "Traced road network". Anchors 7a-9 run after Street 4, or between Street 3
runs (never beside a Street 3, Street 4 or Street punch run), and before Living 1 unless only an open 4o holds them.

## 5. Running the workflows

Both are invoked by the polish run from the central session, one item per run. Agents never run git, never touch port
8544 and never write `.claude/`.

| situation | call |
|---|---|
| one Anchor item (installed) | `Workflow({name:'anchor-build', args:{item:'Anchor 2', date:'<today>'}})` |
| a deferred entry | `Workflow({name:'anchor-build', args:{item:'Anchor later · <what>', date:'<today>'}})` |
| a fix item | `args:{item:'Anchor 5 (fix 1)', date}` (the same pattern as any item) |
| registration review (Anchor 5) | `Workflow({name:'anchor-review', args:{lane:'registration', date:'<today>'}})` |
| drawn-city review (Anchor 9) | `Workflow({name:'anchor-review', args:{lane:'drawn', date:'<today>'}})` |
| preview, writes nothing | add `mode:'plan'` to the args |
| a name that does not resolve, or before Anchor 0 (previews only) | `Workflow({scriptPath:'/home/user/annals-kingdom/docs/anchor/design/workflows/anchor-build.js', args:{item, date, mode:'plan'}})`; after Anchor 0 use the `.claude/workflows/` path |

`date` is today's date as `YYYY-MM-DD` from the session environment. `item` matches
`^Anchor (\d{1,2}[a-z]?|later · .+?)( \(fix \d\))?$`.

**What `anchor-build` does per unit** (strictly in order; plan §2.2):

1. **Preflight.** The hold is clear (§6); the owner input is present (Anchor 4); the rulings overrides are read.
2. **Accept file present, red and rehearsed** (§7). A unit without them is refused.
3. **Snapshot and before-captures.** `anchor-drift.js snapshot <unit>`, then an `anchor-measure` capture (plan hashes of
   every generated town, footprint shots) and, for app and data units, a `mobile-capture.js --atlas` before-capture
   with `--shots-dir` under `docs/anchor/shots/`.
4. **Implement**, then static gates scored in code: syntax on both app files; the five pinned function shas; atlas clock
   tokens (narrow 1, wide 2); the `.leaflet-pane` list; every live flag-1 literal of Filigree, Street and Living still
   resolves (add, never rename); no `.claude/` path and no write under `docs/{mobile,filigree,street,living}/`;
   `node tools/street-drift.js` exits 0; the living staged check unchanged.
5. **Measure.** The script scores exit codes and `failing[]`; no model judges a number.
6. **Fix and review.** At most 2 fix rounds, then single-lens review (registration truth, camera, determinism and pins,
   mobile identity, voice: bronze-age Nīmlad, the Kembar, never Christian-medieval words, cross-track), each finding
   reproduced and refuted; at most 2 cycles.
7. **Restore or record.** On failure, `anchor-drift.js restore`. On success, `docs/anchor/state.json`, and the returned
   `polish_note`, `polish_inserts` and `changelog_line` for the central session.

**What `anchor-review` does** (plan §2.3). Mechanical gates fail the lane in code whatever the votes: every accept file
re-scores green on a fresh capture the review takes; `anchor-measure --compare` shows 0 drift on deterministic keys;
pins unchanged; zero page errors on all five profiles; every data tool's `--check` exits 0. Then five blind single-lens
finders, reproduce, refute, and an opus/high judge. Surviving majors become `Anchor N (fix K)` items directly above the
review. The `registration` lane covers Anchors 2, 3, 3c (and 4 in Window A); the `drawn` lane covers Anchors 6, 7a, 7t,
7, 8 (and 4 in Window B or C).

**Commits and releases.** The central session commits each unit as a WIP commit, never mid-edit, and follows
`.claude/CLAUDE.md` "Versioning & release workflow". While `notes.releases` stands, work stays on the feature branch and
`changelog_line` accumulates in `CHANGELOG.md`; the cut happens at merge.

## 6. The hold

```
node tools/anchor-drift.js --hold --item 'Anchor 3'
```

One JSON line: `held`, `why`, and the details. Both workflows return `held` while it is not clear: leave the item
unchecked, note it, take the next one. It exits 0 whenever it could read; the verdict is the `held` field. Pass `--item`
so the file-clash and below-Filigree-4 rules apply to that item. It holds while:

- any `Mobile N`, `Mobile Nb` or `Mobile N (fix K)` item other than Mobile 15 is unchecked;
- `tools/(mobile-capture|mobile-tree|street-probe).js` is running, or the shared capture lock is held;
- Filigree 3 is started and unchecked, or a `Filigree 3 stuck unit` / `Filigree 4 punch c` item is open (items queued
  below Filigree 4 are exempt once its latest gate passed);
- an open `Filigree data —` item writes a file this item also writes (`city-anchors.json`, `maps_markers.json` or
  `maps-site/index.html`), with the same exemption below Filigree 4. A line naming an R21 row that Anchor 3 owns
  (Hordon/Maeges, Drāmūz) never holds;
- a Living 3 run is started and unchecked.

**The hold cannot see everything.** A Filigree 2, Street 3/4/punch or mobile-build run in another session is invisible
to `pgrep` in its agent phases, so the central session checks its open sessions before starting an Anchor run. No Anchor
app or data edit lands while a Filigree 2 run is live or during a Street 3/4/punch run.

## 7. Accept files, red records and rehearsal

Accept files are written **centrally**, never by an in-loop agent. Each unit has `docs/anchor/accept/<unit>.json`
(anchor-measure targets), for app and data units `docs/anchor/accept/<unit>-mobile.json` (mobile identity), and
`docs/anchor/accept/<unit>.red.json`, the sha-locked record that the accept file (a) **failed on exactly its target
keys** and passed every identity key against a real capture of the current tree, and (b) **passed in rehearsal** on a
throwaway patched copy.

1. Write the accept file. Targets are absolute (`{key, op, value, unit, finding}`); "equal to the reference" is only for
   identity, against the unit's own before-capture and outside the tool-derived footprint regions. No figure marked
   disputed in the dossier is cited until `docs/anchor/measure/remeasure.json` holds it (AN2). Lint it:
   `node tools/anchor-drift.js --lint-accept docs/anchor/accept/<unit>.json`.
2. Score it against a capture of the current tree: it must fail on its target keys only.
   `node tools/anchor-drift.js --score <accept> --capture <json> --ref <NAME>=<file>` (`--allow-stale` only for a
   deliberate re-score of an old capture).
3. Copy the tree to a `mktemp -d` directory, apply the central reference patch there, and score the copy:
   `node tools/anchor-measure.js --root <copy> --accept <accept>` and
   `node tools/mobile-capture.js --atlas --root <copy> --unit <unit>-rehearsal --accept <mobile accept> --shots-dir <copy>/shots --out <copy>/<unit>-rehearsal.json`.
   Never use `--mutate-html` (it is the service-worker fixture). Rehearsal captures stay in the temp tree, never under
   `docs/mobile/` or `docs/anchor/captures/`.
4. Write the byte leaves and their bounds into the mobile accept (below), then make the red record, including the set of
   keys that `--declare` emits from the rehearsal diff. Keys outside `allowed_declared` (`declare.surplus_keys`) must be
   0, and the real run's declaration must equal the recorded set.

**Units that create their own tool** (1a, 1b, 3, 3c, 4, 6, 7t, 7a) are rehearsed against a central **expected output**
applied to the copy, never against the unit's own tool; the tool's `--write` on a fresh copy must byte-equal it. Anchor
1a's record is a central synthetic capture JSON scored by `--score`. Anchor 1b emits
`docs/anchor/measure/expected/anchor-3.json`. Anchor 4's expected record comes from the recorded pick plus
`epeshu-fit-at-pick.json`.

**Byte leaves (AN32).** Any edit to `maps-site/index.html` or a boot-fetched data file moves first-load and repeat-visit
byte counts on every profile, and mobile's scorer fails every undeclared leaf. So each unit that edits a served file
declares them as bounds. List them from the newest mobile reference (`docs/mobile/captures/rebase-*.json`):

```
node tools/anchor-drift.js --byte-leaves A2-U1                                   # the leaves and reference values
node tools/anchor-drift.js --byte-leaves A2-U1 --rehearsal <rehearsal>.json      # concrete checks for the accept file
```

| `byte_leaves` class | units | leaves per profile (all five) | bound |
|---|---|---|---|
| `code` | 2, 7, 8 | `first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}`, `repeat_visit.bytes` | `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`; request counts unchanged |
| `code+fetch` | 4 | the code leaves plus `first_load.by_cat.data.bytes`; `first_load.requests`, `first_load.by_cat.data.requests`, `repeat_visit.requests`, `repeat_visit.cache_hits` | bytes as `code`; the four counts exactly `ref + 1` |
| `data-summarch` | 3 | `first_load.{bytes, by_cat.data.bytes, by_cat.html_other.bytes, max_asset.bytes}`, `repeat_visit.bytes`; its gazetteer search rows are declared beside them | `<= ref + max(256 B, 1.10 × rehearsal delta)`; request counts unchanged |
| `data` | 3c, 6 | `first_load.{bytes, by_cat.data.bytes}`, `repeat_visit.bytes` (html_other and max_asset if the unit may write `maps-site/index.html`) | as `data-summarch` |
| none | 0, 1a, 1b, 7t, 7a and docs-only steps | nothing | |

`max_asset.bytes` is listed only when the unit writes the file it names or a written file could exceed it; the tool says
why in `notes`. Anchor 6 also declares the trio's `cityCanvasSha` and `city_canvas` leaves and waives UG3 with a written
reason.

**Town counts are derived, never typed** (AN33): accept files read the town set from
`docs/anchor/measure/town-set@<unit>.json` and the frozen samples from `docs/anchor/measure/samples.json`.

**Restore.** `node tools/anchor-drift.js snapshot <unit>` saves the whole tree (`index.html`, `maps-site/`, `tools/`,
`.claude/`, `server.js`, `vendor/`), the unit's files and the guarded files (the accept file, its red record and
`owner-answers.json`), under `docs/anchor/shots/loop/` unless `--snap DIR` is given. `check <unit>` lists what changed;
`restore <unit>` reverts it. `--files '<JSON array>'` overrides the unit's files, `--prune id1,id2` drops old snapshots.

## 8. The Anchor 4o owner checkpoint

Owner-run: a polish run leaves it unchecked and takes the next item. It is asked once, only after the sheet has passed
every Anchor 1b sheet gate (9 columns for s = 0.60 to 1.00, no missing measure, both fits highlighted, no `edge_hit`,
no preference words).

1. Put `docs/anchor/measure/epeshu-scale-options.md` and
   `docs/anchor/evidence/epeshu-scale-options.jpg` before the owner (both written by Anchor 1b): the coast fit and the
   sim fit side by side, every column with the same measures. The sheet states no preference, and neither do you.
2. The owner picks s in [0.60, 1.00]. The centre is not asked: it is the measured best coast fit at that s.
3. In one docs-only commit, the central session:
   - adds to `owner-answers.json`
     `"epeshu_scale_pick": {"s": <number>, "answered": "YYYY-MM-DD", "from": "docs/anchor/measure/epeshu-scale-options.json@<sha256>"}`
     (`from` is provenance only, never a validity test);
   - freezes the sheet the owner saw as `docs/anchor/evidence/epeshu-scale-options@<sha>.{json,md,jpg}`;
   - runs `node tools/anchor-measure.js --probe epeshu-fit --s <pick>`, which writes
     `docs/anchor/measure/epeshu-fit-at-pick.json` (`{s, centre, rms, sheet_sha, edge_hit}`); `edge_hit` must be false;
   - records `anchor4_window` in `state.json` (§4).
4. Only then write Anchor 4's expected record, accept files and red record.

The pick is never asked again (the owner may choose to revise it). If Anchor 1b is re-run and the best fit moves,
Anchor 4 returns `held: epeshu-fit-at-pick stale`: re-run step 3's fit at the recorded s, note both sheet shas in
`state.json`, and re-write Anchor 4's expected record and red record. A missing or out-of-range pick returns
`blocked: epeshu_scale_pick missing or out of range`.

**Optional phone checks** (4r, 7d, 9r) are the owner's, gate nothing and may share a session with Mobile 15. Notes go in
`docs/anchor/devices.json`. If 7d has not run when Anchor 7 queues, record the AN25 risk acceptance in `rulings.json`;
9r then becomes the confirmation.

## 9. "Anchor later" entries

`docs/anchor/measure/deferred.json` (from Anchor 1a or 1b on) maps each probe that cannot run yet, or whose verdict
needs a later fix, to a verdict and an action (plan §2.6). A tripped verdict becomes one POLISH entry
`Anchor later · <what>`: registration-class entries directly above Anchor 5; generator changes above Anchor 7a; the drawn
layer, its band or budget above Anchor 7; the DM drawn cities above Anchor 8; phone-check findings above Anchor 9. The
central session appends its units to `units.json`, writes its accept file and red record, and only then runs it. No item
waits on an entry that is not in POLISH. Printed rivers hidden in generated plans are reported, never fixed here: the
generator's owner (Filigree 3 slice C, or "Living later · trace the rivers") decides.

If any `genCityCanvas` edit lands after Anchor 7a and before Anchor 7's accept file is written, re-run 7a first.

## 10. Who owns each artifact

| artifact | writer | readers |
|---|---|---|
| `placedAnchor(key)` | Anchor 2 (pass-through), Anchor 4 (filled from the record) | every placement consumer, the drawn layer, Filigree slice C |
| `maps-site/data/city-registration.json` | Anchor 4 (`tools/anchor-register.js`) | `placedAnchor`; Living via `ATLAS.cityRecord` |
| `measure/epeshu-fit-at-pick.json` | central, at Anchor 4o | Anchor 4 (read only) and its accept file |
| `measure/town-set@<unit>.json`, `measure/samples.json` | Anchors 1a, 3c (samples frozen), 7a | every accept file |
| `measure/roads.json` | Anchor 1b | "Traced road network"; Anchor 6's prediction |
| `handoff/living-refreeze.json` | Anchor 4 in Window C, if Living 1 froze first | the living re-freeze line |
| `city-anchors.json` rows, the Summarch literal and twins, the Drāmūz and Paga markers | Anchors 3, 3c, 6 (`tools/anchor-rings.js`) | everything |
| `maps-site/data/gazetteer.json` | `tools/build-gazetteer.js`, run by 3, 3c, 6 | maps-site, lexicon |
| `maps-site/data/offline-manifest.json` | `node tools/build-offline-manifest.js --atlas`, by every item that adds or changes a served file | Mobile |
| camera code (`worldCityUpdate`, `flyIntoCity`, `exitChart`, `capAt`, the base tile cap and the rest of plan §2.7's list) | Anchor 2 (Anchor 7 extends `capAt`); the `function handleHash` declaration text stays byte-identical | Living 3z |
| the five pinned functions | never this track | Anchor 7 calls `genCityCanvas` |
| `cityCanvasSha` reference (`docs/mobile/final.json`, `state.json`) | **Mobile**: the central "Mobile rebase · trio cityCanvasSha re-cut (central)" step, reading `handoff/cityCanvasSha.json` | mobile captures |
| drawn geometry (`maps-site/drawn/**`, `VEC_V`), `cityDraw`, `CITYVEC`, `ATLAS.cityGeomSha`, `ATLAS.drawnStats`, `ATLAS.cityRecord` | Anchors 7t, 7, 8 | Living 2 and 3z |
| overlay opacity ramps (`worldOpacityUpdate`, `overlayOpacity`) | Filigree | not this track |

Paths without a directory prefix in this table are under `docs/anchor/` (`city-anchors.json` is
`maps-site/data/city-anchors.json`). This track's agents never write `docs/mobile/**`, never edit a file another track's
`DELIVERED.json` lists, never raise a `Filigree data —` title and never edit the density bible. It reaches Filigree 2
only through four rows of `docs/filigree/README.md` § "7. Reuse map" (pattern `## 7. Reuse map`). While Filigree 2 has
not run, the central session adds `function placedAnchor` to the placement row after Anchor 2, and the record file
after Anchor 4 in Window A.

After the data-only Anchor 3c, the mobile reference is stale but mobile's app trigger does not fire: the central session,
under the mobile rules, sets `ref_stale:true` or re-takes the reference.

## 11. Models and effort

| work | model / effort |
|---|---|
| camera and layer code (2, 4, 7, 8), reviews and their judge (5, 9), this staging item | opus / high |
| the other central steps (0, 4f, the two cross-track lines) | opus / medium |
| tools (1a, 1b, 7t, 7a) | sonnet / high |
| data units (3, 3c, 6) | sonnet / medium |
| measurement relays (run a tool, return its line) | sonnet / low; the script scores, no model judges a number |

`units.json` carries the pair for each item; it is the value the workflow uses.

## 12. Tool reference

Before Anchor 0, run the staged copy (`node docs/anchor/design/tools/anchor-drift.js …`); it finds the repo above
itself. After Anchor 0, `node tools/anchor-drift.js …`.

```
usage: node tools/anchor-drift.js --hold [--item ID] [--repo DIR]
       node tools/anchor-drift.js --staged [--repo DIR]
       node tools/anchor-drift.js --install-window [--idle-confirmed] [--repo DIR]
       node tools/anchor-drift.js snapshot <unit> [--files '<JSON array>'] [--snap DIR] [--prune id1,id2] [--repo DIR]
       node tools/anchor-drift.js check <unit> [--snap DIR] [--repo DIR]
       node tools/anchor-drift.js restore <unit> [--snap DIR] [--repo DIR]
       node tools/anchor-drift.js --lint-accept FILE [--repo DIR]
       node tools/anchor-drift.js --score FILE --capture JSON [--ref NAME=FILE]... [--allow-stale] [--repo DIR]
       node tools/anchor-drift.js --plan-preview [--placement A|B|C] [--repo DIR]
       node tools/anchor-drift.js --byte-leaves <unit> [--capture JSON] [--rehearsal JSON] [--repo DIR]
       node tools/anchor-drift.js --self-test
```

JSON-line commands print `{"ok":true, …, "len":N, "sum":H}` (length and FNV-1a 32 of the key-sorted fields, so a
relayed line can be checked) or `{"ok":false,"error":"…"}` with exit 1. Usage errors exit 2. `--staged` and `--score`
exit 1 on a failing verdict. `--lint-accept` and `--score` wrap `lintAccept` and `acceptScore` of
`tools/mobile-capture.js` and print what it prints. Only `restore` writes the repo.

## 13. Troubleshooting

| symptom | cause and action |
|---|---|
| `held` with "open Mobile item(s)" | expected until Mobile 14 is checked. Take the next item. |
| `held` with "capture lock is held by pid N" | a mobile capture is running. Wait for it; a lock left by a dead process or an earlier boot does not count. |
| `held` with a `Filigree data —` line | that line writes a file this item writes. Run it first. |
| `blocked: epeshu_scale_pick missing or out of range` | Anchor 4o is open or malformed (§8). |
| `held: epeshu-fit-at-pick stale` | re-fit centrally at the recorded s (§8). Never ask the owner again. |
| `chain_ok:false` | read `cycles`, `unresolved`, `violations`. A dependency names an item id or an exact POLISH title of another track; check the title still matches. |
| a unit is refused before building | its accept file or red record is missing, the red record's sha does not match, or the surplus of declared keys is not 0 (§7). Re-author centrally; never edit an accept file inside a run. |
| mobile accept fails on a byte leaf | declare it from `--byte-leaves`; do not widen a bound after seeing the result without a new rehearsal and red record. |
| Anchor 6: the prediction is stale | `atlas_fn_sha` or the road data changed since `measure/pre-anchor6/g0-3.json` was made. Re-author the accept file (plan §3 "Anchor 6"). |
| `--staged` exits 1 | `bad` lists files that differ from `DELIVERED.json`; `unlisted` lists files it does not name. Before Anchor 0, fix the file or re-stamp centrally. |
| `--install-window` stays closed | read `why`: a tool is running, a mobile lane is closed, or the staged files are not all present. |
| the next mobile run rebases after Anchor 0 | expected: `pipeline_sha` gained two keys. |
| a unit failed | the run restores from its snapshot. Check with `anchor-drift.js check <unit>`; the item stays unchecked with the failing keys. |
| an interrupted run left edits | `node tools/anchor-drift.js restore <unit>` (the same `--snap` as the snapshot). |

**A known hazard outside this track** (plan §6): `docs/research/README.md` does not hash to its entry in
`docs/living/design/DELIVERED.json`, so Living 0's prerequisite fails as written until the living owner re-stamps or
waives it. This track does not edit either file.
