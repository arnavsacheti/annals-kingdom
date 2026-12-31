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

Two answers in [`../mobile/owner-answers.json`](../mobile/owner-answers.json) also bind this track: `notes.q1_2026_10_07`
(the same zoom everywhere, so drawn-city zoom thresholds do not differ by device) and `notes.releases` (keep work on the
feature branch; versioned cuts happen at merge).

**Rulings.** [`rulings.json`](rulings.json) holds AN1-AN33, with one override, `AN5` (Ūmak-nūs-Ion deleted, not kept
off-dot: the owner's census answer of 2026-12-27), and `confirmed: []`. Its `rulings`
array equals [`plan/rulings.json`](plan/rulings.json) except AN15's evidence, which cites the mobile answer at its real
path, `notes.q1_2026_10_07`; never copy `plan/rulings.json` over it. To rule, add an entry under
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
for all three; every other track's `.claude/workflows/*.js` sha unchanged (filigree-*, street-*, mobile-*, and living-*
once Living 0 has installed them); `node tools/street-drift.js`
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
| Anchor 7 | the drawn-city layer and every generated town | anchor-build | opus / high | 7a, 6, Mobile rebase, 5 |
| Living re-freeze · LV5/LV6 after Anchor 4 | conditional: Window C only, living-owned | central | opus / medium | 4, Living 1 |
| Anchor 8 | Epēshu and Summarch drawn from the DM charts | anchor-build | opus / high | 7t, 7, 4; 4f in Window C |
| Anchor 9 | drawn-city review | anchor-review | opus / high | 8 |
| Anchor 9r | drawn cities on real phones (owner-run, optional) | owner | none | 9 |

The central session checks the Mobile rebase line in the same session as Anchor 6's commit, before any other atlas
change lands (Anchor 7, an "Anchor later" insert, or the mobile census pin pass): its gate base is
`captures/A6-U1-before.json`, so any later atlas change makes it impossible to pass.

Exact titles, units, file lists, accept paths and acceptance bullets are in [`units.json`](units.json).

**Windows (ruling AN31).** The window decides where Anchor 4 sits. It is recorded as `anchor4_window` in
`docs/anchor/state.json`.

| window | when | what moves |
|---|---|---|
| **A** | the pick is recorded before "Mobile · Filigree 3 phone slice pass" reaches the head of POLISH | Anchor 4 runs before the slice pass; Anchor 5 reviews it too. If the pick is recorded after Anchor 5 ran, so `docs/anchor/review/registration.json` does not list Anchor 4 among its members, Anchor 9 reviews Anchor 4 instead |
| **B** | recorded after that, but before Anchor 6 reaches the head | Anchor 4 moves directly above Anchor 6 with Anchor 4f below it; Anchor 6 waits for 4f; Anchor 9 reviews Anchor 4 |
| **C** | 4o is still open when Anchor 6 reaches the head | Anchor 4 and 4f park directly above Anchor 8; Anchor 6, the Mobile rebase line, 7t, 7a, 7d and 7 proceed; Anchor 9 reviews Anchor 4; Anchor 4 keeps the `cityRecord` fields Anchor 7 added, and its accept file carries Anchor 7's checks (`A4-U1`'s Window C regression bullet), so Anchor 7's accept files stay green; if Living 1 froze first, the Living re-freeze line follows Anchor 4 |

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
| review | `diff` | path (repo-relative or absolute) of a unified diff of the lane: the concatenation of one `git diff <parent> <commit>` per WIP commit of the lane's member units (the members the review resolves: the fixed items, Anchor 4 when the review counts it a member (registration: Window A; drawn: Window B or C, or Window A when `docs/anchor/review/registration.json` does not list it), the checked "Anchor later" and fix items), written by the central session, since agents never run git. Never include a central, owner or other-track commit (Mobile rebase, Anchor 4f, Living re-freeze, Filigree, Street, Living): a path from those in the diff fails the lane as out-of-track. Without it the review records a gap |
| review | `maxRounds` | 0-2 extra find rounds, default 1 |
| review | `placement` | `A`, `B` or `C`, with `mode:'plan'` only |
| both | `cdnDir` | absolute directory of the npm-packed CDN files |
| both | `repo` | absolute repo root; default `/home/user/annals-kingdom` |

**What `anchor-build` does per unit** (strictly in order; plan §2.2):

1. **Preflight.** The hold is clear (§6); the owner input is present (Anchor 4); the rulings overrides are read.
2. **Accept file present, red and rehearsed** (§7). A unit without them is refused.
3. **Snapshot and before-captures.** `anchor-drift.js snapshot <unit>`, then an `anchor-measure` capture (plan hashes of
   every generated town, footprint shots), taken twice: the two runs must be equal on deterministic keys
   (`anchor-measure --compare` n = 0), and, for app and data units, a `mobile-capture.js --atlas` before-capture
   with `--shots-dir` under `docs/anchor/shots/`.
4. **Implement**, then static gates scored in code: syntax on both app files; the five pinned function shas; atlas clock
   tokens (narrow 1, wide 2); the `.leaflet-pane` list; every live flag-1 literal of Filigree, Street and Living still
   resolves (add, never rename); no `.claude/` path and no write under `docs/{mobile,filigree,street,living}/`;
   `node tools/street-drift.js` exits 0; the living staged check unchanged.
5. **Measure.** The script scores exit codes and `failing[]`; no model judges a number. A capture holds only what
   `anchor-measure` sees, so the build collects the tool keys itself: T1's `write_vs_expected_bytes_differ`, the data
   tool's `--check` (with its `--include` group) and the unit tool's `--self-test` go into
   `docs/anchor/captures/<unit id>.tools.json`, nested by path (§7 step 2), which `--score` takes as a second
   `--capture` beside the anchor capture (§12). Any non-zero `--self-test` or `--check` exit of a tool the build runs
   fails the unit in code (key `<tool>.self_test_exit` or `<tool>.check_exit`), whatever the accept file holds; accept
   files may also name those keys. A grep is never a tools key: a lens or the central session checks it.
6. **Fix and review.** At most 2 fix rounds, then single-lens review (registration truth, camera, determinism and pins,
   mobile identity, voice: bronze-age Nīmlad, the Kembar, never Christian-medieval words, cross-track, and acceptance
   conformance, which judges every `contract:` and `gate:` bullet no accept-file key scores), each finding reproduced
   and refuted; at most 2 cycles.
7. **Restore or record.** A unit records passed only if its final bytes (unit files and both app files) are the bytes
   its last passing measurement scored; a write after it (a review lens, a reproduce or refute agent) fails the unit as
   `scope.unmeasured` and restores it; so does a rewrite of a scored capture (`<unit id>.anchor.json`, `<unit id>.json`,
   `<unit id>.tools.json`) after that measurement (`guard.capture.<kind>`; the shas go into the state row). On failure, `anchor-drift.js restore`; a path its line lists in `blocked` is
   reported as unrestorable. On success, `docs/anchor/state.json` (the item's row with its run order `seq`), and the
   returned `polish_note`, `polish_inserts` and `changelog_line` for the central session.

**What `anchor-review` does** (plan §2.3). Mechanical gates fail the lane in code whatever the votes: every accept file
re-scores green twice, on its unit's own captures (the anchor file with `captures/<unit id>.tools.json` as the second
`--capture`) and on a fresh capture the review takes (less its AN32 bounds, its write-vs-expected checks and every key
of the unit's `.tools.json`, which a fresh capture cannot hold; the review re-proves those live: each data tool's
`--check` and the `--self-test` of every tool a lane unit creates must exit 0). On the fresh capture only, the rows of
`docs/anchor/review/rebase.json` for the lane replace a member target that a later member legitimately moved (central
AN33 re-derivations, e.g. a town count the census raised: each row names the accept file, key, op, `from`, the new value
and its derivation; a row whose `from` is not the accept's value, or that matches no kept check, fails the job); the
history score keeps the accept as written. Each member capture must still have the
sha its `state.json` row records (`units.<id>.captures.*_sha256`), else the review is not ready; `anchor-measure --compare`
against the capture of the member item that ran last (highest `items.<item>.seq`) shows 0 drift on deterministic keys; pins unchanged; zero page errors on all five profiles (`--probe errors` exits 0 with count 0). Then five blind single-lens
finders, reproduce, refute, and an opus/high judge. Surviving blockers and majors become `Anchor N (fix K)` items directly
above the review, at most 9 per item: K is one digit (the build's pattern is `\(fix \d\)`), and a tenth is recorded as a
gap. The review returns the POLISH text (`polish_inserts`) and unit stubs (`fix_units`, ids `A5-FK` or `A9-FK`). Before a
fix item runs, the central session appends its unit to `units.json`, fills the unit's item `rulings` list if an override
applies to it (§2), and writes its accept files and red record (§7). The `registration` lane covers Anchors 2, 3, 3c
(and 4 in Window A); the `drawn` lane covers Anchors 6, 7a, 7t, 7, 8 (and 4 in Window B or C, or in Window A when
`docs/anchor/review/registration.json` does not list it).

**Commits and releases.** The central session commits each unit as a WIP commit, never mid-edit, and follows
`.claude/CLAUDE.md` "Versioning & release workflow". While `notes.releases` stands, work stays on the feature branch and
`changelog_line` accumulates in `CHANGELOG.md`; the cut happens at merge.

### state.json

`docs/anchor/state.json` has one shape. `anchor-build` writes `units`, `items`, `seq`, the superseded key and `pre_anchor6`;
the central session writes `anchor4_window` and the two central notes (and creates the file as `{"version":1,...}` if it
has to write first). `anchor-build` and `anchor-review` read `anchor4_window` and `units.<id>.status`; `anchor-review` also reads
`items.<item>.seq`; `anchor-drift` reads `anchor4_window` only. `seq` is the run order: each passed item record (an
`args.rerun` run included, which overwrites its item's row) takes the next integer, resolved by the build's relayed
Record step from the file itself.

```
{
  "version": 1,
  "anchor4_window": "A" | "B" | "C",                      // central (§4); absent until recorded
  "seq": <n>,                                             // the last item seq handed out (0 or absent before any)
  "units": {"<unit id>": {
    "status": "passed" | "failed", "item": "<item>", "date": "YYYY-MM-DD", "attempts": <n>, "why": "<text>",
    "failing": [{"key", "op", "expected", "got"}],        // at most 40
    "captures": {"anchor", "anchor_before", "mobile", "mobile_before",          // repo paths or null
                 "anchor_sha256", "mobile_sha256", "tools_sha256"} | null,   // the bytes the last passing measurement scored, or null;
                                                          // anchor-review refuses a member whose capture no longer has them
    "files_sha": {"<path>": <sha256 or null>},
                                                          // a unit directory under docs/anchor/trace/ or maps-site/drawn/ is one key,
                                                          // "bulk:<n>:<sha256 of its sorted path<TAB>leaf lines>" (central ruling 2026-12-28,
                                                          // Anchor 7t: check, restore and every relayed path list name it once)
    "rulings_overrides": {"ANn": "<text>"},
    "pins": {"atlas_fn_sha": "unchanged", "cityCanvasSha": "unchanged" | "re-cut"}  // passed units only
  }},
  "items": {"<item>": {"status": "passed", "date", "units": [<unit ids>], "rulings_overrides": {}, "seq": <n>,
                        "anchor4_window": "A" | "B" | "C"}},   // the last key on Anchor 4 only
  "filigree_slice_c_epeshu_views_superseded": {"by": "Anchor 4", "reg_sha": "<sha256 of city-registration.json>"},
                                                          // set when Anchor 4 landed in Window B or C
  "pre_anchor6": {"g0_3_sha", "plan_shas_sha"},           // set by Anchor 6, the shas of the two measure/pre-anchor6/ files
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
- Filigree 3 is started (`docs/filigree/state/3-build.json` exists, or `docs/filigree/state/3-build/` holds a unit
  ledger `*.json` at its top level) and unchecked, or a `Filigree 3 stuck unit` / `Filigree 4 punch c` item is open (items queued
  below Filigree 4 are exempt once its latest gate passed, except an item whose `depends_on` names "Filigree 4 · Review
  → punch list" (Anchor 6): it holds while any `Filigree 4 punch c` line is open, minor/nit lines included, and
  `--plan-preview` lists those lines in its `blocked_by`);
- an open `Filigree data —` item writes a file this item also writes (`city-anchors.json`, `maps_markers.json` or
  `maps-site/index.html`), with the same exemption below Filigree 4. A line naming an R21 row that Anchor 3 owns
  (Hordon/Maeges, Drāmūz) never holds;
- a Living 3 run is started (`docs/living/state/3-build.json` exists, or `docs/living/state/3-build/` holds a unit ledger
  or `atlas-ref.json` at its top level) and unchecked;
- a Living 3z run is started and unchecked (Living 3 checked, and `docs/living/state/3-build.json` has scope `zoom` or
  `docs/living/gates/3-build-Z.json` exists, or a top-level ledger under `docs/living/state/3-build/` has slice `Z`);
- the `--item` has no POLISH.md entry (an optional or appended item that is not queued yet);
- POLISH.md holds no checklist entries (empty or truncated).

A `Filigree data —` line that names none of the three files (and no R21 row) counts as writing all three.

**The hold cannot see everything.** A Filigree 2, Street 3/4/punch or mobile-build run in another session is invisible
to `pgrep` in its agent phases, and so is a Filigree 3 or Living 3 run still in its Preflight (before its first ledger
file) and a Living 3z run only until its first unit ledger (slice `Z`) is recorded (nothing durable marks a 3z run before
then). So the central
session checks its open sessions for all of these before starting an Anchor run. No Anchor app or data edit lands while
a Filigree 2 run is live, during a Street 3/4/punch run, or during any of those Filigree 3, Living 3 or Living 3z runs.

## 7. Accept files, red records and rehearsal

Accept files are written **centrally**, never by an in-loop agent. Each unit has `docs/anchor/accept/<unit id>.json`
(anchor-measure and tool targets), for app and data units `docs/anchor/accept/<unit id>-mobile.json` (mobile identity), and
`docs/anchor/accept/<unit id>.red.json`, the sha-locked record that the accept files (a) **failed on exactly their target
keys** and passed every identity key against a real capture of the current tree, and (b) **passed in rehearsal** on a
throwaway patched copy.

**Names.** The plan writes item-level names (`anchor-4.json`, `anchor-3-before.anchor.json`); accept files, red records,
captures and shots use the unit id from `units.json` instead (`A4-U1.json`, `A3-U1-before.anchor.json`,
`captures/<unit id>{,-before}{,.anchor}.json`, `captures/<unit id>.tools.json`, `shots/<unit id>/`), so an item-level name
means the item's units. Town sets are the exception (below, "Town counts").
Expected outputs keep the path each unit's `expected_output` names.

**Anchor 6 only: the "Anchor 6m" prediction** (central, plan §3; `docs/roads/plan.md` §6.1-§6.2). Once Filigree 4 is
checked with no `Filigree 4 punch c` open and "Traced road network" is checked, and before `A6-U1`'s accept files and red
record, first refresh the context lines of both `docs/roads/a6-reference.patch` and `docs/roads/a6-layer.patch` onto the
pre-unit tree (below), then run, under `set -e`, on a copy of that tree with both A6 patches applied and the
`roads-to-ways --plan` ways installed (`<tmp>` is a `mktemp -d` directory, `<copy>` a copy of `<repo>` in it, taken
after the refresh):

```
set -e
cd <copy>
patch -p1 --forward --fuzz=0 --no-backup-if-mismatch -i docs/roads/a6-reference.patch
patch -p1 --forward --fuzz=0 --no-backup-if-mismatch -i docs/roads/a6-layer.patch
node tools/roads-to-ways.js --plan > maps-site/data/named-ways.json
node tools/anchor-rings.js --plan --include trio > <tmp>/trio.json
node tools/anchor-measure.js --probe G0-3 --coords <tmp>/trio.json --out-dir <repo>/docs/anchor/measure/pre-anchor6 --cdn-dir <D>
```

`--plan` prints the whole `maps-site/data/city-anchors.json` the write would produce under its `city_anchors` key, and
`--coords` serves that object whole as the page's `data/city-anchors.json`.

The probe writes `g0-3.json` and `plan-shas.json` there, and the red record locks both in its `pre_anchor6` field (step 4);
`anchor-build` refuses `A6-U1` when either sha differs from the file on disk. `g0-3.json` records the **road-data sha**,
`road_data_sha256` = sha256(`maps-site/data/traced-roads.json`) + ':' + sha256(stdout of
`node tools/roads-to-ways.js --plan`); the first part is null when `maps-site/data/traced-roads.json` is absent, the
second null when `node tools/roads-to-ways.js --plan` exits non-zero. Both parts are Anchor 6's inputs and read the
same before and after the unit; the live `maps-site/data/named-ways.json` is never hashed (A6 rewrites it). `--probe pins`
recomputes it by the same rule and scores `prediction_stale` (contract in `A1b-U2`; `probe_registry.extensions.pins`). If
`atlas_fn_sha` or the road-data sha changes afterwards, the prediction is stale: run it again, then re-author the accept
files and the red record.

The refresh rewrites only the context lines of both patches onto the tree the step runs on (their +/− lines never
change: Filigree 3 rewrites `maps-site/index.html` after R10 authored `a6-layer.patch`), and the step commits both.
`a6-reference.patch` adds the road fetch as a pure insertion, the one line `    ,getJSON('data/traced-roads.json')`
directly above `  ]).then(function(res){` with no − line and no leading context (the refresh keeps it so): it applies
whether the gazetteer fetch or Anchor 4's `getJSON('data/city-registration.json')` (Windows A and B) ends the boot
`Promise.all`, and `var TRACED=res[res.length-1]` binds it. A6's preflight, under `set -e`, applies
`a6-reference.patch` with `patch -p1 --forward --fuzz=0 --no-backup-if-mismatch -i` in a `mktemp -d` copy of HEAD, then
dry-runs `a6-layer.patch` on that copy with `patch --dry-run -p1 --forward --fuzz=0 -i`; both exit 0. The patches are
applied by `A6-U1`'s write command, `node tools/anchor-rings.js --write --include trio`, with
`patch -p1 --forward --fuzz=0 --no-backup-if-mismatch -i <file>` through `execFileSync` (which throws on a non-zero exit,
as `set -e` would; a patch that already reverse-applies is skipped), never by the implementer, so
`measure/expected/A6-U1.json` lists the patched `maps-site/index.html` and `maps-site/data/named-ways.json` among its
`outputs`.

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

   A key that a tool run prints is named as the tools capture nests it (step 2), whatever short name the unit's bullet
   uses: `<tool>.self_test_exit`, `<tool>.check_exit`, `<tool>.write_vs_expected_bytes_differ` (`<tool>` is the file
   name under `tools/` without `.js`), and the keys `--check` prints at their own dotted paths.

   Targets are absolute; "equal to the reference" is only for identity, against the unit's own before-capture and outside
   the tool-derived footprint regions. A tool-creating unit other than 1a carries a check whose key ends
   `write_vs_expected_bytes_differ`. No figure marked disputed in the dossier is cited until
   `docs/anchor/measure/remeasure.json` holds it (AN2): a unit's `remeasure_first` list in `units.json` names those
   keys, and each one's target is authored only from the `remeasure.json` row whose `keys` names it with verdict
   `"confirmed"` (row schema in the `A1a-U2` contract), or, when no confirmed row names it, from a `"revised"` row's
   `measured` value, never its `dossier_value` (central ruling 2026-12-28, Anchor 1a: the instrument has re-measured
   the figure; first case `cam.poi_dest_drift`, 168.62 screen px against the dossier's 287 bound). Central ruling 2026-12-28, Anchor 7t: the trace figures (`dm-chart-vector-budget.json`) are re-measured by a central trial tracer on the budget's own scripts with the `trace-masks.json` in-fill (scripts and results in `docs/anchor/evidence/a7t-trial/`), not by `anchor-measure.js`; their rows use the floor units `iou` (0.005) and `pct_pt` (0.1); the decode bullets are read before the in-fill, both water bullets at DP 1 and the raw-class bullet against the in-filled chart. Central ruling 2026-12-29, Anchor 1b: P16's target is the print's own sea, measured, never typed: `--probe P16` scores the fill against the print model's `sea_rgb` for the chart's window (Epēshu about [176,168,129] at z5) and reports it as `target_rgb`; the plan's earlier [159,152,117] is not reproduced by the z5 tiles and is superseded (Anchor 4's bullet re-worded). Central ruling 2026-12-29, Anchor 7t: a POI footprint is the traced building the badge sits on, decided by the badge's rim, never by centroids (the printed badge paints over what stands under it, so no building lies under a disc): of the buildings touching the disc, the one holding the most of 360 samples at r + 2 chart px is the footprint (kind `building`, its traced polygon as written, the disc's bite not filled in) if it holds at least 45; otherwise the POI is a site whose ring is the badge disc (kind `site`). On the current charts Summarch 5 The Seat (building 1822, 200/360) and Summarch 2 Regimens Magor (building 1805, 73/360) are buildings and every other badge is a site (at most 28/360 elsewhere); each poi records `rimArc`, `--check` adds `pois_building`, and Anchor 8 places a POI at its badge centre and uses the footprint united with the disc only as the tap and outline shape. No script checks this; the acceptance lens does. Lint each file:
   `node tools/anchor-drift.js --lint-accept docs/anchor/accept/<unit id>.json`.
2. Take the two identity before-captures of the current tree, as the build takes them (the anchor one twice, which must
   compare equal on deterministic keys; `<tmp>` is a `mktemp -d` directory):

   ```
   node tools/anchor-measure.js --capture docs/anchor/captures/<unit id>-before.anchor.json --shots-dir docs/anchor/shots/<unit id>-before.anchor --only plan-shas,footprint-shots --cdn-dir <D>
   node tools/anchor-measure.js --capture <tmp>/before2.anchor.json --shots-dir docs/anchor/shots/<unit id>-before2.anchor --only plan-shas,footprint-shots --cdn-dir <D>
   node tools/anchor-measure.js --compare docs/anchor/captures/<unit id>-before.anchor.json <tmp>/before2.anchor.json   # "n" must be 0
   node tools/mobile-capture.js --atlas --unit <unit id>-before --shots-dir docs/anchor/shots/<unit id>-before --out docs/anchor/captures/<unit id>-before.json --cdn-dir <D>
   ```

   The mobile one is for served units only; add `--server spawn` to it under the same condition as the run (step 3). `<D>`,
   here and below, is the absolute path of a `mktemp -d` directory in which
   `npm pack leaflet@1.9.4 three@0.128.0 @fontsource/eb-garamond@5.3.0 @fontsource/lora@5.3.0 @fontsource/ibm-plex-mono@5.3.0 @fontsource/im-fell-english@5.3.0`
   was run once, as `anchor-build` does; every `anchor-measure.js` browser command (`--write` included) takes
   `--cdn-dir <D>` too (`A1a-U1` contract). The build takes both before-captures again at run time and overwrites these
   two paths.

   Then score each file against the current tree: it must fail on its target keys only. The anchor file is scored against
   a separate FULL capture (no `--only`, which would drop the target keys), in a `mktemp -d` directory `<tmp>`, and,
   when it has tool keys, against the tools capture (below):

   ```
   node tools/anchor-measure.js --capture <tmp>/<unit id>-red.anchor.json --shots-dir docs/anchor/shots/<unit id>-red.anchor --ref docs/anchor/captures/<unit id>-before.anchor.json --cdn-dir <D>
   node tools/anchor-drift.js --score <accept> --capture <tmp>/<unit id>-red.anchor.json --capture <tmp>/<unit id>-red.tools.json --ref <unit id>-before=docs/anchor/captures/<unit id>-before.anchor.json
   ```

   **Tools capture.** A unit whose files hold a `tools/*.js`, and every data unit, has keys that no anchor capture
   holds. Build them as the build does, into `<tmp>/<unit id>-red.tools.json` on the current tree (`<root>` = `<repo>`,
   the real repo) and `<copy>/<unit id>-rehearsal.tools.json` in step 3 (`<root>` = `<copy>`). A unit with no tool keys
   leaves out the second `--capture`.

   ```
   cd <root>
   # each tools/*.js in the unit's files
   node tools/<tool>.js --self-test; echo $?
   # data tool: the write_cmd's tool if anchor-rings, anchor-register or anchor-trace, else anchor-rings for a data unit
   node tools/<tool>.js --check [--include census|trio] > <tmp>/check.json; echo $?
   # units with a write_cmd: the count of expected outputs that differ under <dir>
   node -e 'const fs=require("fs"),c=require("crypto"),[exp,dir]=process.argv.slice(1);console.log(Object.entries(JSON.parse(fs.readFileSync(exp)).outputs).filter(([p,h])=>!fs.existsSync(dir+"/"+p)||c.createHash("sha256").update(fs.readFileSync(dir+"/"+p)).digest("hex")!==h).length)' <repo>/docs/anchor/measure/expected/<unit id>.json <dir>
   # nest by path; give - for <check> when there is no --check output
   node -e 'const fs=require("fs"),[out,check,...kv]=process.argv.slice(1),t={}
   const put=(k,v)=>{const s=k.split("."),l=s.pop();let c=t;for(const x of s)c=c[x]??={};c[l]=v}
   if(check!=="-")for(const [k,v] of Object.entries(JSON.parse(fs.readFileSync(check))))put(k,v)
   for(const a of kv){const [k,v]=a.split("=");put(k,Number(v))}
   fs.writeFileSync(out,JSON.stringify(t,null,2)+"\n")' <out> <check> <tool>.self_test_exit=<code> <tool>.check_exit=<code> <tool>.write_vs_expected_bytes_differ=<count>
   ```

   Pass only the `<key>=<value>` pairs the unit has. On the current tree `<dir>` is `<repo>`, and a tool that does not
   exist yet exits 1 and prints no keys, which is a valid red. In the rehearsal:
   - A tool the unit creates or edits (its files hold it) is never run (T1): write its `self_test_exit` and `check_exit`
     as 0 and its `--check` keys, in `<check>`, at their targets by hand; `<dir>` is `<copy>` with the expected output
     applied. The build scores the real values.
   - A tool the unit only runs (`anchor-rings.js` in 3c and 6) is run for real: `--check` in `<copy>`, and the
     `write_cmd` in a further fresh copy of the unpatched tree, which is then `<dir>`.

   The mobile file is scored the same way against the mobile before-capture itself (`--allow-stale` only for a deliberate
   re-score of an old capture).
3. Rehearse: capture first, then score. Copy the whole repo (without `.git`) to a `mktemp -d` directory `<copy>`, apply
   the central reference patch there, and run the copy's own tools **from inside `<copy>`**: `mobile-capture.js` hashes
   and checks the tree it lives in, even under `--root`, so the real repo's tool would record the unpatched tree.
   `<repo>` is the real repo's absolute path.
   The before-capture's shots (`docs/anchor/shots/<unit id>-before.anchor/`) are git-ignored: copy them into `<copy>`
   too, or `--ref` fails with "missing shot".
   - Mobile (app and data units):
     `node tools/mobile-capture.js --atlas --unit <unit id>-rehearsal --shots-dir <copy>/shots --out <copy>/<unit id>-rehearsal.json --cdn-dir <D>`,
     adding `--server spawn` when the build will (`docs/mobile/state.json` records `units.D1.status` `"passed"`, or the
     unit writes `server.js`): before-capture, rehearsal and run use the same server. Then write the byte-leaf
     bounds into the mobile file (below; `--byte-leaves` runs in `<repo>`, not in `<copy>`) and score:
     `node tools/anchor-drift.js --score <repo>/docs/anchor/accept/<unit id>-mobile.json --capture <copy>/<unit id>-rehearsal.json --ref <unit id>-before=<repo>/docs/anchor/captures/<unit id>-before.json`.
   - Anchor: `node tools/anchor-measure.js --capture <copy>/<unit id>-rehearsal.anchor.json --shots-dir docs/anchor/shots/<unit id>-rehearsal.anchor --ref <repo>/docs/anchor/captures/<unit id>-before.anchor.json --cdn-dir <D>`,
     build the tools capture (step 2), then
     `node tools/anchor-drift.js --score <repo>/docs/anchor/accept/<unit id>.json --capture <copy>/<unit id>-rehearsal.anchor.json --capture <copy>/<unit id>-rehearsal.tools.json --ref <unit id>-before=<repo>/docs/anchor/captures/<unit id>-before.anchor.json`.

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
    "pre_anchor6": {"g0_3_sha256": "<sha256 of measure/pre-anchor6/g0-3.json>",
                    "plan_shas_sha256": "<sha256 of measure/pre-anchor6/plan-shas.json>"},   // A6-U1 only
    "red": {"pass": false, "targets": ["<key>"], "failing": ["<the same set>"], "identity_failing": []},
    "rehearsal": {"pass": true, "mobile_pass": true},              // mobile_pass for served units
    "declared": ["<the --declare set, equal to declared_change_keys>"],   // [] when the unit serves nothing
    "surplus_keys": 0}
   ```

   `surplus_keys` is the count of emitted keys outside `allowed_declared` (the plan calls it `declare.surplus_keys`; it
   is a top-level field here) and must be 0. The real run's declaration must equal `declared`. The plan also has
   `rehearsal` keep the patched tree's index and atlas sha; no script reads them. Any later edit of an accept file,
   the expected output or (for `A6-U1`) either `pre-anchor6` file breaks the sha lock.

**Anchor 1a** (`A1a-U1` to `A1a-U3`) creates `anchor-measure.js`, serves nothing and has no before-capture, so none of
the commands of steps 2-4 apply. Its record uses a central synthetic capture, which is the unit's `expected_output`
(`docs/anchor/measure/expected/<unit id>.json`, sha-locked and guarded): one JSON holding every check key of the accept
file at a passing value, tool keys nested as in the tools capture.

```
node tools/anchor-drift.js --score docs/anchor/accept/<unit id>.json --capture <tmp>/empty.json
node tools/anchor-drift.js --score docs/anchor/accept/<unit id>.json --capture docs/anchor/measure/expected/<unit id>.json
```

The first is red, with `empty.json` holding `{}`: every check fails (an `absent` one aside), so `red.targets` and
`red.failing` list those keys and `identity_failing` is `[]`. The second is the rehearsal and must pass
(`rehearsal.pass:true`). The record has `mobile_accept_sha256` null, `declared: []`, `surplus_keys: 0` and, as
`expected_output_sha256`, the synthetic capture's sha.

**Units that extend `anchor-measure.js`** (`A1b-U1` to `A1b-U3`, `A7a-U1`, `A7a-U2`). The copy still holds the tool from
before the unit (the reference patch is the expected output, not tool code), so its captures lack every key that only
the unit's version emits. The central session writes `<copy>/<unit id>-rehearsal.probes.json`, holding those
accept-file check keys at passing values, nested by dotted path: the keys of each probe or flag the unit adds
(`probe_registry` in `units.json`; `--lint-sheet` for `A1b-U3`), the keys it adds to an earlier probe, and any other key
that only its version of the tool can emit. Never synthesize an identity key, a key the copy's tool already emits or a
tools-capture key. Add `--capture <copy>/<unit id>-rehearsal.probes.json` to step 3's anchor score command, after the
tools capture, so the rehearsal scores three captures; they must be disjoint (`score.capture_clash`).

**The data tool's group.** A data unit that runs `anchor-rings.js` on one group carries `"rings_include": "census"` or
`"trio"` in `units.json` (`A3c-U1`, `A6-U1`); the build passes it as `--include` to `--plan` and `--check`, and refuses
any other value. A fix item's unit stub copies it from the unit its finding names, since a fix item's own name (Anchor 5
or 9 (fix K)) says nothing of the group. Without the field, Anchor 3c and Anchor 6 still use `census` and `trio`.

**Conditional files.** A unit may carry `"conditional_files": {"<unit file>": "<condition>"}` in `units.json`; the path
stays in `files` (so snapshot, scope and restore cover it), and T1 scores it by the condition instead of "every unit
file exists": present when the condition holds (`T1.exists.<path>`), absent when it does not (`T1.absent.<path>`).
There is one condition, `window_c_living_frozen`: `anchor4_window` is `C` and Living 1 has frozen
`docs/living/gates/views.json` (its POLISH entry checked, or the file present). `A4-U1` carries it for
`docs/anchor/handoff/living-refreeze.json`, so Anchor 4 writes that file iff the condition holds and never creates it
otherwise; the build tells the implementer which. The file is `{"views": [<LV ids>], "reg_sha": "<sha256 of
maps-site/data/city-registration.json>", "stills": {"before": "<path>", "after": "<path>"}}`; `views` lists every LV id
whose frame in `docs/living/gates/views.json` meets the Epēshu or Summarch wash extent (registered footprint × 1.7) at
z ≥ 6.8 (plan §3, normally LV5 and LV6). The central "Living re-freeze · LV5/LV6 after Anchor 4" line reads it (the
`A4-U1` contract).

**Units that create their own tool** (1a, 1b, 3, 3c, 4, 6, 7t, 7a) are rehearsed against a central **expected output**
applied to the copy, never against the unit's own tool. Anchors 1b and 7a also need the synthetic probe capture (above).
Except for 1a (above), the expected output is
`{"outputs": {"<repo-relative path>": "<sha256>"}, ...}`, every path inside the unit's files. Every tool-creating unit but
1a carries a `write_cmd` in `units.json` (`node tools/<tool>.js [args]`), fixed when its accept files are authored;
`anchor-build` refuses such a unit without one. The command is run on a fresh copy with those outputs reset to the
snapshot, and must write each of them in place at its sha (§12). A record under `docs/anchor/` whose bytes no central sha can
predict (a measurement record, as in 1b and 7a) is listed as `"reproduce"` instead of a sha (central ruling 2026-12-28):
T1 then requires the fresh-copy write to reproduce the record the unit committed, byte for byte, and the rehearsal
applies nothing for it (the unit's `write_vs_expected_bytes_differ` is written as 0 by hand, as for every tool the unit
creates). App bytes (`maps-site/**`, `index.html`) and every data unit's outputs always carry a central sha. Anchor 1b writes
`docs/anchor/measure/anchor-3-rows.json` (the plan's `expected/anchor-3.json`; contract in `A1b-U2`); the central session
derives `A3-U1`'s expected output `docs/anchor/measure/expected/A3-U1.json` from it before `A3-U1`'s red record.
Anchor 4's expected record comes from the recorded pick plus `epeshu-fit-at-pick.json`. For Anchor 7t the central session
first authors and hand-reviews `docs/anchor/data/trace-masks.json` (the 28 badge discs and the legend box, chart px per
city) and records its sha256 as `inputs["docs/anchor/data/trace-masks.json"]` in `measure/expected/A7t-U1.json`, before
that expected output and the red record; the file is not in `A7t-U1`'s files, so the tool reads it and never writes it,
and a mask change re-opens the review and re-authors both.

**Road and census inputs** (`docs/roads/plan.md` §6.2, §7). `measure/expected/A1b-U2.json` (`anchor-3-rows.json` is derived
from `docs/roads/census.json`), `A3-U1.json`, `A3c-U1.json` and `A6-U1.json` record the sha256 of
`docs/roads/census.json`, `maps-site/data/traced-roads.json` and `tools/roads-to-ways.js` as `inputs`, the same way. Any
later edit of one of them (an owner answer changing owner or act rows, a census fix, a tracer change) re-runs
`trace-roads.py all --write`, re-authors the expected outputs and red records of every unbuilt anchor data unit, and after
6m re-runs 6m. If Anchor 1b has already passed and Anchor 3 or Anchor 3c is unbuilt, the central session also inserts an
A1b-U2 re-run entry (`anchor-build`'s `rerunEntry`, title `rerunTitle('Anchor 1b', <the changing line's title>)`) and
adds that title to the `depends_on` of the next unbuilt one of Anchor 3 and Anchor 3c, in one commit. T1 copies
`docs/roads` and `docs/research/roads-lab/plan` as read-only inputs (the write commands of `A1b-U2`, `A3-U1`, `A3c-U1`
and `A6-U1` read them, and `tools/roads-to-ways.js` `plan()` reads `named-ways-pre-a6.json` there).

**Byte leaves (AN32).** Any edit to `maps-site/index.html` or a boot-fetched data file moves first-load and repeat-visit
byte counts on every profile, and mobile's scorer fails every undeclared leaf. So each unit that edits a served file
declares them as bounds. The reference is the unit's own `docs/anchor/captures/<unit id>-before.json`; the newest
`docs/mobile/captures/rebase-*.json` is only the fallback while that file is absent. Run it in `<repo>`, the tree the
before-capture was taken of, never in the patched copy, and give the rehearsal capture by its absolute path:

```
cd <repo>
node tools/anchor-drift.js --byte-leaves A2-U1                                                    # the leaves and reference values
node tools/anchor-drift.js --byte-leaves A2-U1 --rehearsal <copy>/A2-U1-rehearsal.json            # concrete checks for the accept file
```

The bounds hold only on the tree they were cut from. When an earlier unit, a raised row or a re-run changed the served
files after a served unit's accept files were authored, the central session re-takes that unit's before-capture on the
current tree and re-authors its mobile accept and red record before the unit runs; `anchor-build` reads
`capture_stale` from `--byte-leaves` and refuses a unit whose bounds were cut from a capture of another tree.

| `byte_leaves` class | units | leaves per profile (all five) | bound |
|---|---|---|---|
| `code` | 2, 7, 8 | `first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}`, `repeat_visit.bytes` | `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`; request counts unchanged |
| `code+fetch` | 4, 6 | the code leaves plus `first_load.by_cat.data.bytes`; `first_load.requests`, `first_load.by_cat.data.requests`, `repeat_visit.requests`, `repeat_visit.cache_hits` | bytes as `code`; the four counts exactly `ref + 1` (Anchor 6: the boot fetch of `data/traced-roads.json`; data bytes also grow by the named-ways rewrite) |
| `data-summarch` | 3 | `first_load.{bytes, by_cat.data.bytes, by_cat.html_other.bytes, max_asset.bytes}`, `repeat_visit.bytes`; its gazetteer search rows are declared beside them | `<= ref + max(256 B, 1.10 × rehearsal delta)`; request counts unchanged |
| `data` | 3c | `first_load.{bytes, by_cat.data.bytes}`, `repeat_visit.bytes` (html_other and max_asset if the unit may write `maps-site/index.html`) | as `data-summarch` |
| none | 0, 1a, 1b, 7t, 7a and docs-only steps | nothing | |

`max_asset.bytes` is listed only when the unit writes the file it names or a written file could exceed it; the tool says
why in `notes`. Anchor 6 also declares the trio's `cityCanvasSha` and `city_canvas` leaves and waives UG3 with a written
reason.

**Town counts are derived, never typed** (AN33): accept files read the town set from the newest of
`docs/anchor/measure/town-set@{1a,3c,7a}.json` written before the unit (named by item suffix, not unit id) and the
frozen samples from `docs/anchor/measure/samples.json`.

**Restore.** `node tools/anchor-drift.js snapshot <unit>` saves the whole tree (`index.html`, `maps-site/`, `tools/`,
`.claude/`, `server.js`, `vendor/`), the unit's files and the guarded files (`accept/<unit id>.json`, its red record,
`accept/<unit id>-mobile.json`, `owner-answers.json` and the unit's expected output), under `docs/anchor/shots/loop/`
unless `--snap ABSOLUTE_DIR` is given; its resolved path (symlinks resolved) must lie under `docs/anchor/shots/` or
outside the repo, else the command exits 2 and writes nothing. `check <unit>` lists what changed;
`restore <unit>` reverts it. `--files '<JSON array>'` overrides the unit's files. `--prune id1,id2` deletes only the `tree/` copy of those earlier
snapshots, to save space (marker, manifest, `tree.json`, `files/` and `guard/` stay): `check` still works on them, but a
`restore` that would have to put back a changed or deleted tree file fails with "snapshot copy corrupt" and writes
nothing. `anchor-build` prunes every passed unit's snapshot this way when it snapshots the next unit.

`snapshot` returns `meta_sha256`, a sha over the snapshot's own `manifest.json`, `repo.json`, `guard.json`, `tree.json`
and `guard/` copies (`tree.json` in turn binds every `tree/` copy); `check` and `restore` return `meta_base_sha256`, recomputed from disk. `restore <unit> --meta-sha <meta_sha256>`
refuses before any write when they differ (the build always passes it; without it the line carries a `warning`).
Restore never writes or deletes `owner-answers.json`: when it differs from the snapshot's copy it is left as it is and
reported as `owner_changed: {snapshot_sha, now_sha}` (null when unchanged), and `owner_sha` is the live sha. The build
then ends `restore-failed`: the central session confirms the change is a recorded owner answer, or puts back
`<snap>/<unit>/guard/docs/anchor/owner-answers.json`. A file standing where only snapshot-absent paths would sit is
left alone and listed in `blocked` (the snapshot state of those paths is "absent" already); the build reports it as
unrestorable.

`node_modules` is walked like any other directory, so a planted package (under `tools/` or anywhere in the repo) shows
in `changed` and fails scope; `restore` removes one under a tree root, with the directories it emptied. `.git/` objects
are not walked, but `.git/hooks/` and `.git/config` (or a `.git` worktree pointer file) are: a change there fails scope
and is never restored by the tool, so the central session cleans it up before the next commit.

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
     `node tools/anchor-measure.js --probe epeshu-fit --s <pick> --out docs/anchor/measure/epeshu-fit-at-pick.json --cdn-dir <D>`
     (contract in `A1b-U3`: the file is `{s, centre: [dx, dy], rms, sheet_sha, edge_hit}`; without `--out` nothing is
     written); `edge_hit` must be false;
   - when Anchor 7a has already run (Window C, or a pick revised later), runs
     `node tools/anchor-measure.js --probe dm-budget --s <pick> --merge-bands --cdn-dir <D>` (contract in `A7a-U2`): it
     adds or replaces the two `"<city>|<pick>"` entries of `bands.json`'s `dm` and re-evaluates the `dm-budget` row of
     `deferred.json` at the pick, before any Anchor 8 accept file is written (again whenever the owner revises the
     pick);
   - records `anchor4_window` in `state.json` (§4, §5 "state.json").
4. Only then write Anchor 4's expected record, accept files and red record.

The pick is never asked again (the owner may choose to revise it). If Anchor 1b is re-run and the best fit moves,
Anchor 4 returns `held: epeshu-fit-at-pick stale` (`--check` compares `s`, `centre`, `rms` and `edge_hit`; `sheet_sha`
is provenance only): re-run step 3's fit at the recorded s, note both sheet shas in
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
           "class": "registration" | "drawn", "reason": "<text>",
           "verdict": "pending" | "clear" | "tripped" | "handed_off",
           "action": "<text>", "trips_when": "<text>", "to": "<destination>"}]}
```

One row per probe (`probe` is a probe id of `units.json` `probe_registry`, or `R3`, the one fixed row no probe runs);
rows are added or updated, never dropped. `tripped` is true exactly when `verdict` is `"tripped"`, and a tripped row
carries `title`, `above` and `class`. A `handed_off` row (P10, P15, S13, S22, R3) has `tripped` false, no `title`, `above`
or `class`, and names its destination in `to`: it is a report and never becomes a POLISH entry. P10 (generation long
tasks, advisory, AN25) goes to Anchor 9's per-frame lens (L3 frame), which reads it as evidence beside the per-frame
counts; P10, S13 and S22 write their rows when run, so no review step runs them; `A1b-U3`'s write_cmd writes the P15 row
(`--probe P15` itself only prints).

`anchor-review` inserts each tripped row of its lane that is not in POLISH yet above the entry `above` names when that is
one of the lane's entries above the review, else directly above the review; if the named item has already run, "re-run"
entries for it and the later ones follow (`<item> re-run · after <row title>`, runner anchor-build with `args.rerun` =
that item's unit ids; before one runs, the central session re-authors each served unit's before-capture, mobile accept
and red record on the changed tree, §7 "Byte leaves"). `anchor-build` raises the re-run entries itself for a row it places below its own item because
the row's target has already run, for that target and every later lane member already checked; `anchor-review` adds
any that are missing for rows already in POLISH and stops until they run. "Already ran" is read from `state.json`, never
from POLISH line order: a member already ran before a row's change when its `items.<item>.seq` is less than the row's
(a missing `seq` on either side counts as ran before, so the re-run entry is required). Anchor 7a's two budget checks (generated
town, DM chart), its opaque-ground check (probe `ground`) and its recorder parity (probe `recorder-parity`: tripped as
the drawn-class entry "Anchor later · geometry sibling fork" above Anchor 7 when any DPR class differs, AN18) are
report-only: a trip writes a row and does not fail the unit; Anchor 7's `geom_parity.mismatched` stays the binding
gate. The DM-budget row is re-evaluated at the pick by the central `dm-budget --s <pick> --merge-bands` step (§8); if
its any-column verdict was already raised as a POLISH entry and the pick clears it, the central session closes that
entry. A `ground` trip is the
drawn-class entry "Anchor later · overlay ceiling hook" (above Anchor 7, or Anchor 8 when only the DM cities trip): an
`overlayCeil(key,z)` factor at the single overlay/wash call site in `worldOpacityUpdate`, agreed with Filigree through a
`docs/filigree/README.md` §7 row (AN28). A row written inside a failing unit is restored away, and `anchor-build` raises
rows only on a passed item, so a ground failure inside Anchor 7 or 8 is escalated centrally (§13).

A tripped verdict becomes one POLISH entry `Anchor later · <what>`: registration-class entries directly above Anchor 5; generator changes above Anchor 7a; the drawn
layer, its band or budget above Anchor 7; the DM drawn cities above Anchor 8; phone-check findings ("Anchor later · lower V_max_phone", raised centrally, not a deferred.json row) above Anchor 9. The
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
| `measure/town-set@{1a,3c,7a}.json`, `measure/samples.json` | Anchors 1a, 3c (samples frozen), 7a | every accept file |
| `measure/anchor-3-rows.json` | Anchor 1b | central, to author `measure/expected/A3-U1.json` |
| `measure/expected/*.json` | central only | `anchor-build`, the unit's accept file |
| `data/trace-masks.json` | central, hand-reviewed before `A7t-U1`'s red record (§7) | Anchor 7t (read only), Anchor 8 (`A8-U2`) |
| `measure/roads.json` | Anchor 1b | "Traced road network"; Anchor 6's prediction |
| `measure/pre-anchor6/{g0-3,plan-shas}.json` | central, "Anchor 6m" (§7) | `A6-U1` (read only), `state.json` `pre_anchor6` |
| `handoff/living-refreeze.json` | Anchor 4, iff `anchor4_window` is C and Living 1 froze `docs/living/gates/views.json` first (checked or not); absent otherwise (`conditional_files`, §7) | the living re-freeze line |
| `city-anchors.json` rows, the Summarch literal and twins, the Drāmūz and Paga markers | Anchors 3, 3c, 6 (`tools/anchor-rings.js`) | everything |
| `maps-site/data/gazetteer.json` | `tools/build-gazetteer.js`, run by 3, 3c, 6 | maps-site, lexicon |
| `maps-site/data/named-ways.json` | Anchor 6 (`tools/anchor-rings.js --write --include trio`: the bytes of `require('./roads-to-ways.js').plan(root)`) | maps-site (' ⌖ Named ways', `buildApprPolys`), `roads-to-ways --check` |
| `docs/roads/a6-*.patch` | `a6-reference.patch`: RC0-U2b; `a6-layer.patch`: R10; central "Anchor 6m" refreshes the context lines of both (+/− lines never change, §7) | Anchor 6 (applied by `anchor-rings.js --write --include trio`, never by the implementer), A6's preflight |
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
       node tools/anchor-drift.js restore <unit> [--meta-sha HEX] [--snap ABSOLUTE_DIR] [--repo DIR]
       node tools/anchor-drift.js --lint-accept FILE [--repo DIR]
       node tools/anchor-drift.js --score FILE --capture JSON [--capture JSON]... [--ref NAME=FILE]... [--allow-stale] [--repo DIR]
       node tools/anchor-drift.js --plan-preview [--placement A|B|C] [--repo DIR]
       node tools/anchor-drift.js --byte-leaves <unit> [--capture JSON] [--rehearsal JSON [--allow-stale]] [--repo DIR]
       node tools/anchor-drift.js --self-test
```

JSON-line commands print `{"ok":true, …, "len":N, "sum":H}` (length and FNV-1a 32 of the key-sorted fields, so a
relayed line can be checked) or `{"ok":false,"error":"…"}` with exit 1. Usage errors exit 2. `--staged`,
`--lint-accept` and `--score` exit 1 on a failing verdict. `--lint-accept` and `--score` wrap `lintAccept` and
`acceptScore` of `tools/mobile-capture.js` and print what it prints. A further `--capture` (the tools capture) is merged
into the first; a leaf present in two captures fails the score (`score.capture_clash`). Like `mobile-capture.js --accept`,
`--score` then adds `reach_vs_controls` to every atlas and sim profile that has `reach`, from `docs/mobile/controls.json`
(skipped when that file is absent), so both score a capture alike. Only `restore` writes tracked files; `snapshot`
writes only under `--snap` (default `docs/anchor/shots/loop`, git-ignored).

### Contracts for tools later units create

The workflows rely on these interfaces of tools that do not exist yet, and on nothing else of them. Each is written in
the acceptance bullets of the creating unit in `units.json`, marked `contract:`; `probe_registry` there names the unit
that adds each `anchor-measure.js` probe and flag.

| made by | interface |
|---|---|
| 1a, `anchor-measure.js` | `--capture FILE [--ref FILE] [--only plan-shas,footprint-shots] [--jobs N] [--shots-dir DIR]`: exit 0 when written, 2 on a setup or infrastructure error; writes FILE and the shots and nothing else (no probe that writes `measure/**` runs inside a capture); shots land under DIR (default `docs/anchor/shots/<unit>`), and a DIR outside `docs/anchor/shots/` (or the `--root` tree) exits 2; the capture carries `meta.index_sha`, `meta.atlas_sha` (of the served tree) and `meta.unit`, and no top-level `atlas` or `sim` key; with `--ref` it records the ref path as `meta.ref` and the sorted dotted paths of every key derived from `--ref` as `meta.ref_keys` (those keys stay at their own paths, where accept files score them; `[]` without `--ref`) |
| 1a, `anchor-measure.js` | `--write <unit id> [--root DIR] [--cdn-dir D]`: regenerates exactly that unit's output files (the `outputs` paths of its `expected_output`) under DIR (default: the tree the tool runs from) and writes nothing else; exit 0 or 2 (the `write_cmd` of the 1b and 7a units); `--cdn-dir` is required when the unit's outputs need a page, and `anchor-build` always appends it to an `anchor-measure.js` write_cmd |
| every tool a unit creates or extends | `--self-test`: works in `mktemp -d` directories only and writes nothing in the repo (the build runs it in the tree it measures, the read-only review runs it live); exit 0 iff it passes; the build records the exit code as `<tool>.self_test_exit` (stdout is not read) and fails the unit in code on a non-zero exit; the review runs it live |
| 1a, `anchor-measure.js` | `--compare A B`: one JSON with `n`, the count of differing deterministic keys (timing, shots, `meta` and every key in the union of the two captures' `meta.ref_keys` excluded, so two captures of one tree taken against different `--ref` compare equal), and `keys` |
| 1a, `anchor-measure.js` | `--probe <id> [--s <num>] [--ref FILE] [--out FILE] [--cdn-dir D]`: one JSON object; exit 0 when it ran, 2 on any error or an unknown id |
| 1a, `anchor-measure.js` | `--probe errors`: `count`, the page and console errors over the five profiles |
| 1a, `anchor-measure.js` | `--check FILE` (with `--probe`): exit 0 equal, 1 only when the result differs, 2 on any error or crash |
| 1a, `anchor-measure.js` | `--cdn-dir D` on every browser command (`--capture`, `--probe`, `--declare`, `--compare-city-canvas`, `--write`), mobile-capture's `resolveCdn` semantics; required by a probe that boots the sim. Both workflows always pass it, and `--out FILE` for a probe whose output they keep; `--help` lists every flag |
| 1b, `anchor-measure.js` | `--probe epeshu-fit --s S [--out FILE]` prints (and with `--out` writes) `{s, centre: [dx, dy], rms, sheet_sha, edge_hit}`; with `--check FILE`: exit 0 when `s`, `centre`, `rms` and `edge_hit` equal the file's, 1 stale (the Anchor 4 preflight returns `held: epeshu-fit-at-pick stale`), anything else `blocked`; only the exit code is read |
| 7a, `anchor-measure.js` | `--probe geom-live`: exit 0 and `geom_reproduction_mismatch`, the count of towns × LODs and DM chunks whose live geometry differs from `measure/geom-shas.json` and `docs/anchor/geom/dm.json` |
| AFP-U1, `anchor-measure.js` | `--probe frame-seam`: one JSON object holding `frame.views_without_chart`, `frame.epeshu.table_chart_layers`, `frame.epeshu.table_clip_layers_unpicked` and, per city `epeshu` and `summarch`, `frame.<c>.{max_straight_run_px, bare_max_straight_run_px, table_max_straight_run_px, night_max_straight_run_px, hard_share_pct, coverage_missing_px, unmasked_layers, keep_changed_px, keep_px_measured, feather_changed_px, band_px_measured, interior_changed_px, interior_px_measured, sea_px, control_ramp_run_px, control_inset_run_px}` (views, states, kept samples and the run rule of the `AFP-U1` contract bullets); exit 0 when it ran, 2 on any error; scored by `AFP-U1`, `AF-U1`, `A8-U1` and `A8-U2` |
| AFP-U1, `anchor-measure.js` | `--probe frame-cost`: advisory (AN25) phone frame timing under `timing["frame-cost"]`, never compared or gated; exit 0 when it ran, 2 on any error |
| 1a, 1b, `deferred.json` | the schema of §9 |
| 3, `anchor-rings.js` | `--plan [--include census\|trio]`: exit 0, writes nothing, one JSON whose written paths sit under keys named `file`, `path` or `files`; it also holds, under `city_anchors`, the complete `maps-site/data/city-anchors.json` object the matching `--write` would produce (keyed by town name in the file's row shape: moved rows, their deferred twins and every unmoved row), with no `file`, `path` or `files` key inside it |
| 3, `anchor-rings.js` | `--write [--include census\|trio]`: regenerates the unit's output files in place (the `write_cmd` of Anchors 3, 3c and 6); `--include trio` also writes `maps-site/data/named-ways.json` with the bytes of `require('./roads-to-ways.js').plan(root)` and applies `docs/roads/a6-reference.patch` then `docs/roads/a6-layer.patch` (`patch -p1 --forward --fuzz=0 --no-backup-if-mismatch -i <file>`, under `set -e`, skipped when it already reverse-applies); `--plan --include trio` writes nothing, lists both files under `files` and prints the ways under `named_ways` (contract in `A3-U1`) |
| 3, `anchor-rings.js` | `--check [--include census\|trio]`: writes nothing in the repo (as `--self-test`); one JSON object whose keys are exactly the accept keys the bullets that cite it use (`anchor.*`, `alias.*`, `summarch.old_literal_pair_count`), dotted or nested; exit 0 iff they hold, which includes two byte-identical runs and every moved row at its convention point; the build records the exit code as `anchor-rings.check_exit` and fails the unit in code on a non-zero exit; `--include` comes from the unit's `rings_include` (§7). In every set (bare, `--include census`, `--include trio`) the baseline of each row is its value before Anchor 3 (the tool's frozen pre-move copy, from `measure/anchor-rings-table.json`); a row of a held group counts as unmoved only while it holds that value, and once it sits at its glyph's convention point it is scored as moved, never in `anchor.unmoved_changed` or `anchor.offring_unlisted`; so the bare check stays exit 0 after 3c and 6, `--include census` after 6, and `--include trio` after 3c |
| 4, `anchor-register.js` | `--write`: regenerates the unit's output files in place; `--check`: writes nothing in the repo; one JSON object of the accept keys that cite it, exit 0 iff they hold and the record is current (a non-zero exit fails the unit, as for every `--check` the build runs) |
| 7t, `anchor-trace.js` | `--write`: regenerates `docs/anchor/trace/**` and `docs/anchor/geom/dm.json`; `--check`: writes nothing in the repo; one JSON object of the accept keys that cite it (`decode.*` and the rest), exit 0 iff they hold and two runs are byte-identical |
| 7a, `bands.json` | top-level `h2z_source` (`"cityDraw"`), `h2z_min_z` (11.25), `frozen` (false until the drawn review), and `dm`, an object keyed `"<city>\|<s>"` (e.g. `"Epēshu\|0.75"`) whose every value is `{city, s, ladder}` with `s` a number, for both DM cities at every `s` column (and at the recorded `s`) |

Authoring only, so not in the table (no workflow calls it): 1a's
`anchor-measure.js --declare <unit id> --before FILE --after FILE --accept FILE` (§7 step 4; contract in `A1a-U1`) prints
one JSON object `{keys, surplus_keys}`, writes nothing and exits 0 when it ran, 2 on any error. `keys` are the sorted
concrete `atlas.<profile>.<metric>` leaves that differ between the two mobile captures, after dropping what `acceptScore`
drops (timing, shots, meta, `reach_vs_controls`, `extra_errors`); `surplus_keys` counts those not in `allowed_declared`
of the `--accept` file. Also authoring only is 1b's `--probe G0-3 --coords FILE --out-dir DIR` (§7 "Anchor 6m"; contract in
`A1b-U2`): it serves FILE's `city_anchors` object (the `anchor-rings.js --plan --include trio` output, row above) whole as
the page's `data/city-anchors.json`, exits 2 if that key is missing or is not an object, writes `DIR/g0-3.json` and
`DIR/plan-shas.json` and nothing else.

A key that compares two captures (Anchor 6's `city_canvas.unstable`) cannot come from one capture: it needs a second
mobile capture taken by the build, or it is a `report:` bullet and no accept key.

## 13. Troubleshooting

| symptom | cause and action |
|---|---|
| `held` with "open Mobile item(s)" | expected until Mobile 14 is checked. Take the next item. |
| `held` with "capture lock is held by pid N" | a mobile capture is running. Wait for it; a lock left by a dead process or an earlier boot does not count. |
| `held` with a `Filigree data —` line | that line writes a file this item writes, or names no file. Run it first. |
| `held` with "Filigree 3 is started and unchecked (…)" | the parenthesis names the signal (the state file or a unit ledger under `docs/filigree/state/3-build/`). Wait for Filigree 3 to be checked; items below a passed Filigree 4 are exempt. |
| `held` with "a Living 3 run is started and unchecked (…)" | the parenthesis names the signal (the state file, a unit ledger or `atlas-ref.json` under `docs/living/state/3-build/`). Wait for Living 3 to be checked. |
| `held` with "a Living 3z run is started and unchecked (…)" | the parenthesis names the signal (`docs/living/state/3-build.json` scope zoom, `docs/living/gates/3-build-Z.json`, or a slice Z unit ledger under `docs/living/state/3-build/`). Wait for that run to finish and its item to be checked. |
| `held` with "has no POLISH.md entry" | the item is optional or appended and not queued; the central session adds its entry first. |
| `held` with "holds no checklist entries" | POLISH.md is empty or truncated; the central session restores it. |
| `blocked: epeshu_scale_pick missing or out of range` | Anchor 4o is open or malformed (§8). |
| `held: epeshu-fit-at-pick stale` | re-fit centrally at the recorded s (§8). Never ask the owner again. |
| `chain_ok:false` | read `cycles`, `unresolved`, `violations`. A dependency names an item id or an exact POLISH title of another track; check the title still matches. |
| a unit is refused before building | its accept file or red record is missing, the red record's sha does not match, or the surplus of declared keys is not 0 (§7). Re-author centrally; never edit an accept file inside a run. |
| mobile accept fails on a byte leaf | declare it from `--byte-leaves`; do not widen a bound after seeing the result without a new rehearsal and red record. |
| Anchor 6: the prediction is stale | `atlas_fn_sha` or the road-data sha (`road_data_sha256`, §7) changed since `measure/pre-anchor6/g0-3.json` was made. Run "Anchor 6m" again, then re-author the accept files and red record (§7). |
| `--staged` exits 1 | `bad` lists files that differ from `DELIVERED.json`; `unlisted` lists files it does not name. Before Anchor 0, fix the file or re-stamp centrally. |
| `--install-window` stays closed | read `why`: a tool is running, a mobile lane is closed, or the staged files are not all present. |
| the next mobile run rebases after Anchor 0 | expected: `pipeline_sha` gained two keys. |
| a unit failed | the run restores from its snapshot. Check with `anchor-drift.js check <unit>`; the item stays unchecked with the failing keys. |
| an interrupted run left edits | `node tools/anchor-drift.js restore <unit> --meta-sha <meta_sha256 of the snapshot line>` (the same `--snap` as the snapshot). Without `--meta-sha` it restores but prints a `warning`: the snapshot's own lists were not verified. |
| `restore-failed` with "owner-answers.json changed during the unit" | restore never reverts an owner answer (it reports `owner_changed`). If the change is an answer recorded centrally, keep it; otherwise put back `<snap>/<unit>/guard/docs/anchor/owner-answers.json`. The unit stays failed (its `guard.docs/anchor/owner-answers.json` breach). |
| restore refused: "the snapshot metadata moved" | `manifest.json`, `repo.json`, `guard.json`, `tree.json` or `guard/` under the snapshot changed since `snapshot`: nothing was written. The snapshot is untrusted (`tree.json` binds the `tree/` copies): restore from git, never from the snapshot. |
| T1 fails with `scope.snapshot.copy`, or restore refused: "snapshot copy corrupt" | a `files/` or `tree/` copy in the snapshot no longer has the sha `manifest.json` or `tree.json` records (or a pruned `tree/` copy was needed): the build restores nothing from it. Restore from git, never from that snapshot. |
| restore reports `blocked` | a file sits where the parent of snapshot-absent unit paths would be; it is reported, never touched, and listed as unrestorable. Remove it centrally. |
| `plan_px_through_drawn_footprint_at_z_native_plus_0_25` still fails after Anchor 7's or 8's fix rounds | never relax it: escalate centrally as "Anchor later · overlay ceiling hook" above Anchor 7 (or Anchor 8 for the DM cities), AN28 (§9). |

**A known hazard outside this track** (plan §6): `docs/research/README.md` does not hash to its entry in
`docs/living/design/DELIVERED.json`, so Living 0's prerequisite fails as written until the living owner re-stamps or
waives it. This track does not edit either file.
