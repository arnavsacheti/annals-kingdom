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
pattern "Settled by default"). Overrides are append-only.
Each override is a non-empty string (`"overrides": {"AN5": "<the new decision>"}`). A top-level `accepted_risks` entry
(§8) is optional and no script reads it. `anchor-build` applies it only to
items whose `rulings` list in `units.json` names that id, so an appended fix or "Anchor later" item must list the
rulings it applies; an override of any other shape (an object, a number) is ignored without a message.

Each ruling's `status` is *locked by owner answer N*, *fixed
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

`design/DELIVERED.json` covers all seven files: the three staged ones (both workflows and the drift tool) and
`README.md`, `rulings.json`, `units.json` and `.gitignore`. After any central edit to any of them, re-stamp that entry,
or `--staged` fails.

**Anchor 0** (central session only, never `anchor-build`), once Mobile 9 and Mobile 14 are checked with no
`Mobile 9 (fix K)` or `Mobile 14 (fix K)` open:

```
node docs/anchor/design/tools/anchor-drift.js --staged            # exits 0
node docs/anchor/design/tools/anchor-drift.js --install-window    # "open":true
node tools/living-drift.js --install-window                       # "edit_ok":true (its "open" stays false for good once Living 0 has installed)
```

`plan/plan.md` §3 "Anchor 0" still says both are printed open. On the living check POLISH.md, this guide and
`units.json` are authoritative; the plan text stays unedited.

Then copy the three files byte for byte, remove the staged copies, and check: installed sha = the `DELIVERED.json` sha
for all three; every `.claude/workflows/{filigree,street,mobile}-*.js` sha unchanged; `node tools/street-drift.js`
exits 0; `node tools/anchor-drift.js --self-test` exits 0; and both previews below pass. It is its own commit,
`anchor: install the anchor workflows (Anchor 0)`, never the same commit as Living 0. `--install-window` closes while a
mobile or street tool runs; `--idle-confirmed` opens it early only after you have checked every open session for a
running mobile-build or mobile-review run and while no unit of either lane has passed. The next mobile run re-takes its
reference, because `pipeline_sha` gains two keys.

The two previews (`date` is today):

| call | must return |
|---|---|
| `Workflow({name:'anchor-build', args:{item:'Anchor 1a', date:'<today>', mode:'plan'}})` | `reason:'plan'`, with `dependency.placements.A.chain_ok`, `.B.chain_ok` and `.C.chain_ok` all true |
| `Workflow({name:'anchor-review', args:{lane:'registration', date:'<today>', mode:'plan'}})` | `reason:'plan'`, with `chain_ok:true` (and `placements.{A,B,C}.chain_ok`) |

A central, owner or review item previewed with `anchor-build` returns `reason:'not-a-build-item'`, which is not a
failure of the chain but is not this check either. `dependency.ok` may be false (1a waits for Anchor 0 to be checked).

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

**How the preview reads AN31.** The window edges of placements A and B are soft, because those placements assume the
pick is recorded: an open 4o does not travel along them. Only placement C is evaluated with 4o open.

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
| a fix item (after its units, accept files and red records exist) | `args:{item:'Anchor 5 (fix 1)', date}` |
| registration review (Anchor 5) | `Workflow({name:'anchor-review', args:{lane:'registration', date:'<today>'}})` |
| drawn-city review (Anchor 9) | `Workflow({name:'anchor-review', args:{lane:'drawn', date:'<today>'}})` |
| preview, writes nothing | add `mode:'plan'` to the args |
| a name that does not resolve, or before Anchor 0 (previews only) | `Workflow({scriptPath:'/home/user/annals-kingdom/docs/anchor/design/workflows/anchor-build.js', args:{item, date, mode:'plan'}})`; after Anchor 0 use the `.claude/workflows/` path |

`date` is today's date as `YYYY-MM-DD` from the session environment. `item` matches
`^Anchor (\d{1,2}[a-z]?|later · .+?)( \(fix \d\))?$`.

The other args are optional; an unknown one is refused.

| workflow | arg | meaning |
|---|---|---|
| build | `rerun` | array of unit ids to run again although `state.json` records them passed (the only way) |
| build | `maxFix`, `reviewCycles` | 0-2, default 2 each |
| build | `jobs` | 1-8 capture jobs, default 1 |
| build | `server` | `static` or `spawn` for the mobile captures; default `spawn` once `docs/mobile/state.json` records D1 passed (a unit that writes `server.js` always spawns) |
| build | `snapDir` | snapshot directory: under `docs/anchor/shots/`, or absolute and outside the repo; default `docs/anchor/shots/loop` |
| review | `diff` | path (repo-relative or absolute) of a unified diff of the lane. The central session writes the file, since agents never run git; without it the review records a gap |
| review | `maxRounds` | 0-2 extra find rounds, default 1 |
| review | `placement` | `A`, `B` or `C`, with `mode:'plan'` only |
| both | `cdnDir` | absolute directory of the npm-packed CDN files |
| both | `repo` | absolute repo root; default `/home/user/annals-kingdom` |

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
5. **Measure.** The script scores exit codes and `failing[]`; no model judges a number. A capture holds only what
   `anchor-measure` sees, so the build collects the other accept keys itself: T1's `write_vs_expected_bytes_differ`, the
   data tool's `--check` (with its `--include` group), the unit tool's `--self-test` and the cited greps go, as the tools
   print them, into `docs/anchor/captures/<unit id>.tools.json`, which is scored with the anchor capture (§12).
6. **Fix and review.** At most 2 fix rounds, then single-lens review (registration truth, camera, determinism and pins,
   mobile identity, voice: bronze-age Nīmlad, the Kembar, never Christian-medieval words, cross-track), each finding
   reproduced and refuted; at most 2 cycles.
7. **Restore or record.** On failure, `anchor-drift.js restore`. On success, `docs/anchor/state.json`, and the returned
   `polish_note`, `polish_inserts` and `changelog_line` for the central session.

**What `anchor-review` does** (plan §2.3). Mechanical gates fail the lane in code whatever the votes: every accept file
re-scores green on a fresh capture the review takes; `anchor-measure --compare` shows 0 drift on deterministic keys;
pins unchanged; zero page errors on all five profiles; every data tool's `--check` exits 0. Then five blind single-lens
finders, reproduce, refute, and an opus/high judge. Surviving blockers and majors become `Anchor N (fix K)` items directly
above the review, at most 9 per item: K is one digit (the build's pattern is `\(fix \d\)`), and a tenth is recorded as a
gap. The review returns the POLISH text (`polish_inserts`) and unit stubs (`fix_units`, ids `A5-FK` or `A9-FK`). Before a
fix item runs, the central session appends its unit to `units.json`, fills the unit's item `rulings` list if an override
applies to it (§2), and writes its accept files and red record (§7). The `registration` lane covers Anchors 2, 3, 3c
(and 4 in Window A); the `drawn` lane covers Anchors 6, 7a, 7t, 7, 8 (and 4 in Window B or C).

**Commits and releases.** The central session commits each unit as a WIP commit, never mid-edit, and follows
`.claude/CLAUDE.md` "Versioning & release workflow". While `notes.releases` stands, work stays on the feature branch and
`changelog_line` accumulates in `CHANGELOG.md`; the cut happens at merge.

### state.json

`docs/anchor/state.json` has one shape. `anchor-build` writes `units`, `items`, the superseded key and `pre_anchor6`;
the central session writes `anchor4_window` and the two central notes (and creates the file as `{"version":1,...}` if it
has to write first). `anchor-build` and `anchor-review` read `anchor4_window` and `units.<id>.status`; `anchor-drift`
reads `anchor4_window` only.

```
{
  "version": 1,
  "anchor4_window": "A" | "B" | "C",                      // central (§4); absent until recorded
  "units": {"<unit id>": {
    "status": "passed" | "failed", "item": "<item>", "date": "YYYY-MM-DD", "attempts": <n>, "why": "<text>",
    "failing": [{"key", "op", "expected", "got"}],        // at most 40
    "captures": {"anchor", "anchor_before", "mobile", "mobile_before"} | null,   // repo paths or null
    "files_sha": {"<path>": <sha256 or null>},
    "rulings_overrides": {"ANn": "<text>"},
    "pins": {"atlas_fn_sha": "unchanged", "cityCanvasSha": "unchanged" | "re-cut"}  // passed units only
  }},
  "items": {"<item>": {"status": "passed", "date", "units": [<unit ids>], "rulings_overrides": {},
                        "anchor4_window": "A" | "B" | "C"}},   // the last key on Anchor 4 only
  "filigree_slice_c_epeshu_views_superseded": {"by": "Anchor 4", "reg_sha": "<sha256 of city-registration.json>"},
                                                          // set when Anchor 4 landed in Window B or C
  "pre_anchor6": {"g0_3_sha", "plan_shas_sha"},           // set by Anchor 6, from measure/pre-anchor6/
  "epeshu_refit": {"date", "s", "sheet_sha_was", "sheet_sha_now"},   // central note (§8); no script reads it
  "mobile_ref_stale": {"after": "<item>", "date"}         // central note (§10); no script reads it
}
```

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
- a Living 3 run is started and unchecked;
- a Living 3z run is started and unchecked (Living 3 checked, and `docs/living/state/3-build.json` has scope `zoom` or
  `docs/living/gates/3-build-Z.json` exists);
- the `--item` has no POLISH.md entry (an optional or appended item that is not queued yet);
- POLISH.md holds no checklist entries (empty or truncated).

A `Filigree data —` line that names none of the three files (and no R21 row) counts as writing all three.

**The hold cannot see everything.** A Filigree 2, Street 3/4/punch or mobile-build run in another session is invisible
to `pgrep` in its agent phases, so the central session checks its open sessions before starting an Anchor run. No Anchor
app or data edit lands while a Filigree 2 run is live or during a Street 3/4/punch run.

## 7. Accept files, red records and rehearsal

Accept files are written **centrally**, never by an in-loop agent. Each unit has `docs/anchor/accept/<unit id>.json`
(anchor-measure targets), for app and data units `docs/anchor/accept/<unit id>-mobile.json` (mobile identity), and
`docs/anchor/accept/<unit id>.red.json`, the sha-locked record that the accept files (a) **failed on exactly their target
keys** and passed every identity key against a real capture of the current tree, and (b) **passed in rehearsal** on a
throwaway patched copy.

**Names.** The plan writes item-level names (`anchor-4.json`, `anchor-3-before.anchor.json`); accept files, red records,
captures and shots use the unit id from `units.json` instead (`A4-U1.json`, `A3-U1-before.anchor.json`,
`captures/<unit id>{,-before}{,.anchor}.json`, `captures/<unit id>.tools.json`, `shots/<unit id>/`), so an item-level name
means the item's units.
Expected outputs keep the path each unit's `expected_output` names.

1. Write the accept files. The linter is mobile-capture's, so each needs the full envelope, not only its checks:

   ```
   {"unit": "<unit id>",
    "profiles": ["iphone13", "pixel7", "landscape", "desktop", "desktop2x"],
    "gates": [],
    "waive": {"UG1": "<reason, 8 characters or more>", ...},       // every UG1-UG11 not listed in gates
    "checks": [{"key": "cam.ease_down.dz_max", "op": "<=", "value": 0.001, "unit": "zoom levels", "finding": "AN8"}]}
   ```

   - `unit` is the unit id. `op` is one of `==`, `!=`, `<`, `<=`, `>`, `>=`, `between`, `within` (needs `tol`),
     `deep-equals` (a `value` or a `ref`), `absent`. A listed UG2 needs iphone13, pixel7, desktop and desktop2x in
     `profiles`; a listed UG3 needs all five.
   - In the anchor file, waive every mobile gate. In both files the reference name of the unit's own before-capture is
     `<unit id>-before`; the workflows bind it with `--ref` to `captures/<unit id>-before.anchor.json` for the anchor
     file and `captures/<unit id>-before.json` for the mobile file. Without `--ref` the name resolves to the mobile one,
     so always pass `--ref` when you score an anchor file by hand.
   - The mobile file lists the gates that apply and also carries `"baseline": "<unit id>-before"` (without it the identity
     compare runs against R1, else B0); `allowed_declared` (concrete `surface.profile.metric` leaves, no `*`; the build
     refuses a mobile file without it); `declared_change_keys` (a subset of `allowed_declared`); a bound in `checks` for
     every byte leaf; and `declared_first_view_growth` from `--byte-leaves` (UG10 reads it; absent means 0).

   Targets are absolute; "equal to the reference" is only for identity, against the unit's own before-capture and outside
   the tool-derived footprint regions. A tool-creating unit other than 1a carries a check whose key ends
   `write_vs_expected_bytes_differ`. No figure marked disputed in the dossier is cited until
   `docs/anchor/measure/remeasure.json` holds it (AN2). Lint each file:
   `node tools/anchor-drift.js --lint-accept docs/anchor/accept/<unit id>.json`.
2. Take the two identity before-captures of the current tree, as the build takes them:

   ```
   node tools/anchor-measure.js --capture docs/anchor/captures/<unit id>-before.anchor.json --only plan-shas,footprint-shots
   node tools/mobile-capture.js --atlas --unit <unit id>-before --shots-dir docs/anchor/shots/<unit id>-before --out docs/anchor/captures/<unit id>-before.json --cdn-dir <D>
   ```

   The second is for served units only; add `--server spawn` to it under the same condition as the run (step 3). `<D>`,
   here and below, is the absolute path of a `mktemp -d` directory in which
   `npm pack leaflet@1.9.4 three@0.128.0 @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0 @fontsource/im-fell-english@5.3.0`
   was run once, as `anchor-build` does. The build takes both before-captures again at run time and overwrites these
   two paths.

   Then score each file against the current tree: it must fail on its target keys only. The anchor file is scored against
   a separate FULL capture (no `--only`, which would drop the target keys), in a `mktemp -d` directory `<tmp>`:

   ```
   node tools/anchor-measure.js --capture <tmp>/<unit id>-red.anchor.json --ref docs/anchor/captures/<unit id>-before.anchor.json
   node tools/anchor-drift.js --score <accept> --capture <tmp>/<unit id>-red.anchor.json --ref <unit id>-before=docs/anchor/captures/<unit id>-before.anchor.json
   ```

   The mobile file is scored the same way against the mobile before-capture itself (`--allow-stale` only for a deliberate
   re-score of an old capture).
3. Rehearse: capture first, then score. Copy the whole repo (without `.git`) to a `mktemp -d` directory `<copy>`, apply
   the central reference patch there, and run the copy's own tools **from inside `<copy>`**: `mobile-capture.js` hashes
   and checks the tree it lives in, even under `--root`, so the real repo's tool would record the unpatched tree.
   `<repo>` is the real repo's absolute path.
   - Mobile (app and data units):
     `node tools/mobile-capture.js --atlas --unit <unit id>-rehearsal --shots-dir <copy>/shots --out <copy>/<unit id>-rehearsal.json --cdn-dir <D>`,
     adding `--server spawn` when the build will (`docs/mobile/state.json` records `units.D1.status` `"passed"`, or the
     unit writes `server.js`): before-capture, rehearsal and run use the same server. Then write the byte-leaf
     bounds into the mobile file (below) and score:
     `node tools/anchor-drift.js --score <repo>/docs/anchor/accept/<unit id>-mobile.json --capture <copy>/<unit id>-rehearsal.json --ref <unit id>-before=<repo>/docs/anchor/captures/<unit id>-before.json`.
   - Anchor: `node tools/anchor-measure.js --capture <copy>/<unit id>-rehearsal.anchor.json --ref <repo>/docs/anchor/captures/<unit id>-before.anchor.json`,
     then `node tools/anchor-drift.js --score <repo>/docs/anchor/accept/<unit id>.json --capture <copy>/<unit id>-rehearsal.anchor.json --ref <unit id>-before=<repo>/docs/anchor/captures/<unit id>-before.anchor.json`.

   Never give `mobile-capture.js` `--accept` here: without `--capture` it ignores `--out` and writes
   `docs/mobile/captures/<unit id>.json`. Never use `--mutate-html` (it is the service-worker fixture). Rehearsal captures
   stay in the temp tree, never under `docs/mobile/` or `docs/anchor/captures/`.
4. Make the red record, `docs/anchor/accept/<unit id>.red.json`. For a served unit, first list the mobile keys the
   rehearsal changed, the before-capture against the mobile rehearsal capture (not the anchor captures):

   ```
   node <copy>/tools/anchor-measure.js --declare <unit id> --before <repo>/docs/anchor/captures/<unit id>-before.json --after <copy>/<unit id>-rehearsal.json --accept <repo>/docs/anchor/accept/<unit id>-mobile.json
   ```

   Copy the printed `keys` into the record's `declared` and into the mobile file's `declared_change_keys`, and
   `surplus_keys` into the record. Then run step 3's mobile score again on the same rehearsal capture, since the mobile
   file has changed, and take the shas last. A unit that serves nothing skips the command and records `declared: []` and
   `surplus_keys: 0`. `anchor-build` reads exactly these fields, all at the levels shown:

   ```
   {"unit": "<unit id>",
    "accept_sha256": "<sha256 of <unit id>.json>",
    "mobile_accept_sha256": "<sha256 of <unit id>-mobile.json>",   // null or absent when the unit serves nothing
    "expected_output_sha256": "<sha256 of the expected output>",   // creates_tool units only
    "red": {"pass": false, "targets": ["<key>"], "failing": ["<the same set>"], "identity_failing": []},
    "rehearsal": {"pass": true, "mobile_pass": true},              // mobile_pass for served units
    "declared": ["<the --declare set, equal to declared_change_keys>"],   // [] when the unit serves nothing
    "surplus_keys": 0}
   ```

   `surplus_keys` is the count of emitted keys outside `allowed_declared` (the plan calls it `declare.surplus_keys`; it
   is a top-level field here) and must be 0. The real run's declaration must equal `declared`. The plan also has
   `rehearsal` keep the patched tree's index and atlas sha; no script reads them. Any later edit of an accept file or
   the expected output breaks the sha lock.

**Units that create their own tool** (1a, 1b, 3, 3c, 4, 6, 7t, 7a) are rehearsed against a central **expected output**
applied to the copy, never against the unit's own tool. The expected output is
`{"outputs": {"<repo-relative path>": "<sha256>"}, ...}`, every path inside the unit's files. Every tool-creating unit but
1a carries a `write_cmd` in `units.json` (`node tools/<tool>.js [args]`), fixed when its accept files are authored;
`anchor-build` refuses such a unit without one. The command is run on a fresh copy with those outputs reset to the
snapshot, and must write each of them in place at its sha (§12). Anchor 1a's record is a central synthetic capture
JSON scored by `--score`. Anchor 1b emits `docs/anchor/measure/expected/anchor-3.json`. Anchor 4's expected record comes
from the recorded pick plus `epeshu-fit-at-pick.json`.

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
`.claude/`, `server.js`, `vendor/`), the unit's files and the guarded files (`accept/<unit id>.json`, its red record,
`accept/<unit id>-mobile.json`, `owner-answers.json` and the unit's expected output), under `docs/anchor/shots/loop/`
unless `--snap ABSOLUTE_DIR` is given. `check <unit>` lists what changed;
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
   - runs
     `node tools/anchor-measure.js --probe epeshu-fit --s <pick> --out docs/anchor/measure/epeshu-fit-at-pick.json`
     (the file is `{s, centre, rms, sheet_sha, edge_hit}`; without `--out` nothing is written); `edge_hit` must be false;
   - records `anchor4_window` in `state.json` (§4, §5 "state.json").
4. Only then write Anchor 4's expected record, accept files and red record.

The pick is never asked again (the owner may choose to revise it). If Anchor 1b is re-run and the best fit moves,
Anchor 4 returns `held: epeshu-fit-at-pick stale`: re-run step 3's fit at the recorded s, note both sheet shas in
`state.json` (`epeshu_refit`), and re-write Anchor 4's expected record and red record. A missing or out-of-range pick returns
`blocked: epeshu_scale_pick missing or out of range`.

**Optional phone checks** (4r, 7d, 9r) are the owner's, gate nothing and may share a session with Mobile 15. Notes go in
`docs/anchor/devices.json`. If 7d has not run when Anchor 7 queues, AN25's default already accepts the risk; never
record this under `overrides` (an override replaces AN25's text for every item that applies it). Add a top-level
`accepted_risks` entry to `rulings.json` instead, e.g.
`"accepted_risks": {"AN25": "<date>: 7d not run; provisional V_max constants stand; 9r confirms"}`. No script reads it;
9r is then the confirmation.

## 9. "Anchor later" entries

`docs/anchor/measure/deferred.json` (from Anchor 1a or 1b on, and Anchor 7a) maps each probe that cannot run yet, or
whose verdict needs a later fix, to a verdict and an action (plan §2.6). Its one schema:

```
{"rows": [{"probe": "<id>", "tripped": false, "title": "Anchor later · <what>", "above": "<POLISH title>",
           "class": "registration" | "drawn", "reason": "<text>", "verdict": "pending" | "clear" | "tripped",
           "action": "<text>", "trips_when": "<text>"}]}
```

One row per probe (`probe` is a probe id of `units.json` `probe_registry`); rows are added or updated, never dropped.
`tripped` is true exactly when `verdict` is `"tripped"`, and a tripped row carries `title`, `above` and `class`.

`anchor-review` inserts each tripped row of its lane that is not in POLISH yet above the entry `above` names when that is
one of the lane's entries above the review, else directly above the review; if the named item has already run, "re-run"
entries for it and the later ones follow. Anchor 7a's two budget checks (generated town, DM chart) are report-only: a
trip writes a row and does not fail the unit.

A tripped verdict becomes one POLISH entry `Anchor later · <what>`: registration-class entries directly above Anchor 5; generator changes above Anchor 7a; the drawn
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
only through four rows of `docs/filigree/README.md` § "7. Reuse map" (pattern `## 7. Reuse map`).

While Filigree 2 has not run, the central session adds two literals to the pattern column of the "city placement" row,
each only once `indexOf` of it in `maps-site/index.html` is 0 or more (Filigree 2's G2.2 check does exactly that):
`function placedAnchor` after Anchor 2; and, after Anchor 4 in Window A, the literal Anchor 4's fetch of the record
really uses in the page (e.g. `'data/city-registration.json'`, not the repo path `maps-site/data/...`, which the page
does not contain). Put them under a `maps-site/index.html`: prefix, ahead of the row's `POLISH.md`: pair, because a
prefix carries on to the literals after it.

After the data-only Anchor 3c, the mobile reference is stale but mobile's app trigger does not fire: the central session,
under the mobile rules, sets `ref_stale:true` or re-takes the reference, and notes it in `state.json` (`mobile_ref_stale`).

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
       node tools/anchor-drift.js snapshot <unit> [--files '<JSON array>'] [--snap ABSOLUTE_DIR] [--prune id1,id2] [--repo DIR]
       node tools/anchor-drift.js check <unit> [--snap ABSOLUTE_DIR] [--repo DIR]
       node tools/anchor-drift.js restore <unit> [--snap ABSOLUTE_DIR] [--repo DIR]
       node tools/anchor-drift.js --lint-accept FILE [--repo DIR]
       node tools/anchor-drift.js --score FILE --capture JSON [--ref NAME=FILE]... [--allow-stale] [--repo DIR]
       node tools/anchor-drift.js --plan-preview [--placement A|B|C] [--repo DIR]
       node tools/anchor-drift.js --byte-leaves <unit> [--capture JSON] [--rehearsal JSON] [--repo DIR]
       node tools/anchor-drift.js --self-test
```

JSON-line commands print `{"ok":true, …, "len":N, "sum":H}` (length and FNV-1a 32 of the key-sorted fields, so a
relayed line can be checked) or `{"ok":false,"error":"…"}` with exit 1. Usage errors exit 2. `--staged`,
`--lint-accept` and `--score` exit 1 on a failing verdict. `--lint-accept` and `--score` wrap `lintAccept` and
`acceptScore` of `tools/mobile-capture.js` and print what it prints. Only `restore` writes tracked files; `snapshot`
writes only under `--snap` (default `docs/anchor/shots/loop`, git-ignored).

### Contracts for tools later units create

The workflows rely on these interfaces of tools that do not exist yet, and on nothing else of them. Each is written in
the acceptance bullets of the creating unit in `units.json`, marked `contract:`; `probe_registry` there names the unit
that adds each `anchor-measure.js` probe and flag.

| made by | interface |
|---|---|
| 1a, `anchor-measure.js` | `--capture FILE [--ref FILE] [--only plan-shas,footprint-shots] [--jobs N]`: exit 0 when written, 2 on a setup or infrastructure error; the capture carries `meta.index_sha`, `meta.atlas_sha` (of the served tree) and `meta.unit`, and no top-level `atlas` or `sim` key |
| 1a, `anchor-measure.js` | `--write <unit id> [--root DIR]`: regenerates exactly that unit's output files (the `outputs` paths of its `expected_output`) under DIR (default: the tree the tool runs from) and writes nothing else; exit 0 or 2 (the `write_cmd` of the 1b and 7a units) |
| every tool a unit creates or extends | `--self-test`: one JSON object with `self_test_exit`; exit 0 iff it passes |
| 1a, `anchor-measure.js` | `--compare A B`: one JSON with `n`, the count of differing deterministic keys, and `keys` |
| 1a, `anchor-measure.js` | `--probe <id> [--s <num>] [--ref FILE] [--out FILE]`: one JSON object; exit 0 when it ran, 2 on any error or an unknown id |
| 1a, `anchor-measure.js` | `--probe errors`: `count`, the page and console errors over the five profiles |
| 1a, `anchor-measure.js` | `--check FILE` (with `--probe`): exit 0 equal, 1 only when the result differs, 2 on any error or crash |
| 1a, `anchor-measure.js` | `--help`: every supported flag (`--cdn-dir` and `--out` included when supported); the review passes them only then |
| 1b, `anchor-measure.js` | `--probe epeshu-fit --s S --check FILE`: exit 0 the re-fit equals the file, 1 stale (the Anchor 4 preflight returns `held: epeshu-fit-at-pick stale`), anything else `blocked`; only the exit code is read |
| 7a, `anchor-measure.js` | `--probe geom-live`: exit 0 and `mismatch`, the count of towns × LODs and DM chunks whose live geometry differs from `measure/geom-shas.json` and `docs/anchor/geom/dm.json` |
| 1a, 1b, `deferred.json` | the schema of §9 |
| 3, `anchor-rings.js` | `--plan [--include census\|trio]`: exit 0, writes nothing, one JSON whose written paths sit under keys named `file`, `path` or `files` |
| 3, `anchor-rings.js` | `--write [--include census\|trio]`: regenerates the unit's output files in place (the `write_cmd` of Anchors 3, 3c and 6) |
| 3, `anchor-rings.js` | `--check [--include census\|trio]`: one JSON object whose keys are exactly the accept keys the bullets that cite it use (`anchor.*`, `alias.*`); exit 0 iff they hold, which includes two byte-identical runs and every moved row at its convention point |
| 4, `anchor-register.js` | `--write`: regenerates the unit's output files in place; `--check`: one JSON object of the accept keys that cite it, exit 0 iff they hold and the record is current |
| 7t, `anchor-trace.js` | `--write`: regenerates `docs/anchor/trace/**` and `docs/anchor/geom/dm.json`; `--check`: one JSON object of the accept keys that cite it (`decode.*` and the rest), exit 0 iff they hold and two runs are byte-identical |
| 7a, `bands.json` | top-level `h2z_source` (`"cityDraw"`), `h2z_min_z` (11.25), `frozen` (false until the drawn review), and `dm`, an object keyed `"<city>\|<s>"` (e.g. `"Epēshu\|0.75"`) whose every value is `{city, s, ladder}` with `s` a number, for both DM cities at every `s` column (and at the recorded `s`) |

Authoring only, so not in the table (no workflow calls it): 1a's
`anchor-measure.js --declare <unit id> --before FILE --after FILE --accept FILE` (§7 step 4; contract in `A1a-U1`) prints
one JSON object `{keys, surplus_keys}`, writes nothing and exits 0 when it ran, 2 on any error. `keys` are the sorted
concrete `atlas.<profile>.<metric>` leaves that differ between the two mobile captures, after dropping what `acceptScore`
drops (timing, shots, meta, `reach_vs_controls`, `extra_errors`); `surplus_keys` counts those not in `allowed_declared`
of the `--accept` file.

A key that compares two captures (Anchor 6's `city_canvas.unstable`) cannot come from one capture: it needs a second
mobile capture taken by the build, or it is a `report:` bullet and no accept key.

## 13. Troubleshooting

| symptom | cause and action |
|---|---|
| `held` with "open Mobile item(s)" | expected until Mobile 14 is checked. Take the next item. |
| `held` with "capture lock is held by pid N" | a mobile capture is running. Wait for it; a lock left by a dead process or an earlier boot does not count. |
| `held` with a `Filigree data —` line | that line writes a file this item writes, or names no file. Run it first. |
| `held` with "a Living 3z run is started and unchecked" | wait for that run to finish and its item to be checked. |
| `held` with "has no POLISH.md entry" | the item is optional or appended and not queued; the central session adds its entry first. |
| `held` with "holds no checklist entries" | POLISH.md is empty or truncated; the central session restores it. |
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
