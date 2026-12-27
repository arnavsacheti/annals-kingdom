# Roads and census: the implementation plan

Planned 2026-12-27 for the POLISH items **"Traced road network (USER FLAG)"** and **"Census second pass — orphan ○
dots & unmarkered towns"**. Built units, file lists and acceptance are in [`units.json`](units.json).

Sources: the corrected digest `docs/research/roads-and-census.md` (findings F1-F32; criteria C31, C32), its lab
`docs/research/roads-lab/`, the owner answers `docs/research/roads-and-census.owner.json` (final), the research
verifier's list (`$R/verify-open.json`, committed by RC0-U1 as
`docs/research/roads-lab/plan/verify-open.json`), the anchor, mobile, filigree, street and living guides,
and the code as it reads today. `$R` = `/tmp/claude-0/s/848456082722/scratchpad/roads`. Planning only: no app file
was edited.

The plan judged three drafts. The base is the "gates" draft (cross-track safety first). It adds the format contract
and the independent checker from the "consumers" draft, and the record split and early commit of the lab scripts
from the "unblock" draft (§9).

## 0. Facts read today that shape the plan

1. **Anchor 2, 3 and 3c are held today by Filigree data lines.** `node tools/anchor-drift.js --hold --item 'Anchor 3c'`
   prints `held:true`. The two lines are "Filigree data — Aldorūs sea note", which names `city-anchors.json` and
   `maps_markers.json`, and "Filigree data — Sūs Gimīlīn summit", which names no file and so counts as writing all
   three. Both run before Anchor 3, so the Aldorūs decision lands before the census writes an Aldorūs marker (r114).
   `--hold --item 'Anchor 2'` also prints `held:true`, because the Sūs Gimīlīn line "counts as writing
   maps-site/index.html". So Anchor 1b may run before Anchor 2; the windows below never assume A2 runs first.
2. **Plans are seeded by the anchor name and read no marker.**
   - `genCityCanvas(name,…)` seeds `xmur3(name)` (`maps-site/index.html`:2857-2858) and is called with the anchor key.
   - Traits are looked up by the same folded key (`cityAnchorKey`, 2481).
   - `cityApproaches` reads only `APPR_POLYS`, which `buildApprPolys(route,res[13],res[12])` (2816, 4371) builds once
     at boot from the party route, the named ways and the sea lanes.
   - So marker-only census rows change no plan sha and no town set. The renames re-seed two plans, the deletion removes
     a town, and a rename that skips `city-traits.json` loses the traits.
3. **The sim rename is RNG-neutral.**
   - `genSettlements` takes a given `s.name` and draws a name only when one is missing (`index.html`:1534).
   - Every seeded stream is keyed by seed strings (`makeStream`: 818, 3773, 3915, 4435, 7613). No code sorts by name.
   - The epeshu fingerprint record keys settlements and routes by name (`tools/mobile-capture.js`:209-216), so the
     rename changes its strings, not its numbers.
   - UG3 compares the fingerprint with B0 (`docs/mobile/README.md`:24), so B0 must be re-pinned with a proof that the
     difference is the name alone. tamar1374 is procedural and does not move.
4. **The rename reverses an older DM ruling.** `lexicon/research/dm-rulings.md`:15 (2026-07-16) reads "Mīth Mīrdak was
   a mistake — canon is now Mīth Mirdānak '(town) of the artisans'".
   - `tools/build-gazetteer.js`:21 keys the etymology `'mith mirdanak'`.
   - `lexicon/research/canon-etym.json` glosses "Mīth Mīrdak" as "town of toil's end", with medium confidence.
   - The 2026-12-27 answer settles the spelling. It does not settle the gloss (owner question 1).
5. **The mobile `city_canvas` set is what the capture visits.** The loop descends only into Tamaron, Sokundo and Kanae
   (`tools/mobile-capture.js`:874), so Anchor 6's `city_canvas.differing = 3` stays true when about 60 plan shas move.
   Re-verify this against the newest `docs/mobile/captures/rebase-*.json` keys when A6's accept files are written.
6. **Pinned literals the layer unit must keep.** The filigree jobs anchor `var THEMES=`, `var DEFAULT_ON=` and
   `getJSON('data/gazetteer.json')` at count 1 each (all three hold today). No track pins `buildDistricts`,
   `openDistrict`, `District borders` or `_wwDistrictWasOn`.
7. **The prereq finders match titles by text.**
   - Filigree 3 matches "contains" (`filigree-3-build.js`:320, 341).
   - Living matches the prefix `'- [x] **' + title` (`tools/living-drift.js`:292).
   - Anchor matches the full title (`tools/anchor-drift.js`:1212).
   - So neither item title changes, and no new title may contain "Traced road network", "Census second pass" or
     "river".
8. **`anchor-build` accepts one write command.** `WRITE_CMD_OK` (`.claude/workflows/anchor-build.js`:430) allows a
   single `node tools/<tool>.js [args]`. Anchor 6 therefore cannot chain the named-ways rewrite onto
   `anchor-rings.js --write --include trio`, so `anchor-rings.js --write --include trio` writes `named-ways.json`
   itself, with the bytes of `require('./roads-to-ways.js').plan(root)`. Its `--plan` still writes nothing (RC0-U2).
9. **The anchor snapshot walks `tools/`, `maps-site/`, `index.html`, `.claude/` and `vendor/`.** So:
   - no roads or census file lands while an anchor-build or anchor-review run is live;
   - the Python venv lives outside the repo;
   - Python runs with `-B`, so no `__pycache__` appears under `tools/`.
10. **The lab grey path.** `rings.py` and `census_common.py` read `atlas.png` with `cv2.imread(…, GRAYSCALE)`, and
    `sp_detect.py` reads it in colour. `stitch.py` wrote that PNG from tiles decoded by PIL. A byte-faithful port
    re-encodes the stitched RGB as PNG in memory and decodes it with `cv2.imdecode`, which keeps OpenCV's own grey
    conversion. Pillow decodes the JPEGs, so Pillow is pinned too.
11. `docs/anchor/state.json` does not exist yet. `docs/anchor/measure/` holds only `expected/`. Anchor 1a, running now
    in another checkout, measures today's 136 names (17/116/3).

## 1. Decisions taken from the evidence and the recorded answers (not owner questions)

- **The named-ways rewrite moves into Anchor 6.**
  - Owner answers `approach_bearings` ("re-cuts town plans and the trio's cityCanvasSha, so it moves into Anchor 6's
    one re-cut") and `trio_recut` (the re-cut only after the table map) decide it.
  - F15 measured the effect: the Sun Road rewrite alone moves 32 of 133 non-ruin anchors' bearings, the trio among
    them, and the East-West Road moves 3 more.
  - So the road item ships the ways as `routes`, scores them on a scratch copy, and gives Anchor 6 an emitter.
- **The road layer is part of the road item.** The item text says "render as the true road layer". The two answers
  moved only the bearings and the ways. The layer is lazy until Anchor 6 (F12).
- **The `minor-regions.geojson` boot fetch is dropped with District borders.**
  - F14: once the layer is gone, `res[14]` has no reader. The slot becomes `Promise.resolve(null)`, so the gazetteer
    stays `res[15]`.
  - The change is declared to mobile: −1 request and −4,312 data bytes on all five profiles.
  - The file itself stays, because Filigree reads it at bake time (sheet-spec.md:1722).
- **The census writes no anchor and moves no existing marker.**
  - The census adds marker rows and sets Drāmūz's `mag`.
  - Anchor 3c (amended) handles every row tied to an anchor change: the five trace records with their twin markers, the
    Shengo anchor, both renames and the deletion. The new Mīth marker is added under the anchor's current key, and
    Anchor 3c renames it with the anchor.
  - This keeps each marker and its anchor in step at every commit. It matches A3c's "with their twins". It also removes
    the digest's circular criterion: the census would be "scored after 3c" while 3c depends on the census.
- **The sim follows the print.** The `spellings` answer names "the sim's town list". Re-pinning the epeshu fingerprint
  in B0 is the mechanical consequence. The pin is gated by the name-only proof (S1), so no owner question.
- **Labels come from the digest** (F19-F22: Nīs, Paril, Krot, Ilongazor, Mīth Mīrdak), never from the lab's
  `label_reads_by_eye` alone.
- **New and moved rows sit at the marker convention point.**
  - Anchor 1b's per-glyph block is used when it has a marker column.
  - Otherwise the point is the measured marker offset: ring − (0.98, −0.01), rounded to whole px as 198 of 212 existing
    rows are (F1).
  - Raw ring x,y is never written. The census tool prints which source it used.

## 2. Items and units (summary; full acceptance in `units.json`)

Conventions:
- **Python.** `V=$(mktemp -d)/v; python3.13 -m venv $V && $V/bin/pip install -q -r tools/trace-roads.requirements.txt`,
  then `PY="$V/bin/python -I -B"`. `T` is a fresh `mktemp -d`.
- **CDN dir.** `D` is a `mktemp -d` holding the npm packs `anchor-build` uses (docs/anchor/README.md §7 step 2).
- **Browser runs.** They use `--server spawn` or port 0, wait for `/tmp/annals-mobile-capture.lock` and never kill its
  holder. Nothing touches port 8544.
- **Exit codes for `tools/trace-roads.py`.** 0 pass; 1 a check differs or fails; 2 usage or error; 3 the installed
  versions differ from the pins (no traceback).
- **Implementers.** Every implementer works in a scratch copy of the tree made centrally. The central session lands
  each unit and makes every commit. No agent runs git.

| item | units | what lands | blocked by |
|---|---|---|---|
| **RC0** Roads 0 · contracts, records and queue text (central) | U1 lab plan scripts into `docs/research/roads-lab/plan/`; U2 anchor contract amendments; U3 POLISH and dm-rulings text | docs only | U1: none; U2: Anchor 1a checked and R3 landed, before Anchor 1b's accept files; U3: Anchor 1a checked |
| **ROADS** Traced road network (USER FLAG) | R1 ring detector and pins; R2 independent checker; R3 census table; R4 chain finder, byte-faithful; R5 the road graph `traced-roads.json`; R6 `roads-to-ways.js` (dormant); R7 Anchor 1b's metric on a copy; R8 central accept file and before-capture; R9 road layer and District retirement; R10 check-off | tools, `docs/roads/*`, `maps-site/data/traced-roads.json`, manifest, `maps-site/index.html` | RC0; R7 waits for Anchor 1b |
| **CENSUS** Census second pass | C1 `census-rows.js`; C2 the census write; C3 check-off | `maps_markers.json`, gazetteer, manifest, ETYM key | RC0-U2, R3, Anchor 1b (C1's convention source), Anchor 3 (and Anchor 4 in Window A), Filigree data — Aldorūs sea note |
| **SIM** "Census · the sim says Mīth Mīrdak (sim surface)" (new line directly below Anchor 5) | S1 the line edit; S2 central B0 and pin re-take | `index.html`:8194, sim manifest, mobile pins | Anchor 3c, Anchor 5 |
| **Z** "Roads and census · closeout (central)" (new line below SIM) | Z1 old ETYM key removed, phase-3c score | `tools/build-gazetteer.js` | Anchor 3c, SIM |

Also amended (anchor-owned; RC0-U2 changes their contracts, anchor-build runs them):
- **Anchor 1b** (`A1b-U2`: `road_data_sha256` in `g0-3.json` and in `--probe pins`; the census group of
  `anchor-3-rows.json`);
- **Anchor 3** (`A3-U1`, the tool contract);
- **Anchor 3c** (`A3c-U1`: files, renames, deletion, phase-3c score);
- **Anchor 6** (`A6-U1`: the named-ways write, `docs/roads/a6-reference.patch` (the boot fetch and the feed), the
  `code+fetch` class, plan shas scored against the 6m prediction, masks along the rewritten ways) and the 6m step in
  `docs/anchor/README.md` §7.

## 3. The road item

**R1 · The ring detector, pinned (tool).**
- One file, `tools/trace-roads.py`, with subcommands `rings | chains | graph | eval | all`, plus `--write`, `--check`,
  `--out FILE`, `--root DIR`, `--lab-out DIR`, `--versions` and `--self-test`.
- R1 ports `stitch.py` (in memory, tiles under `maps-site/tiles/4` only), `census_common.py` and `census_detect.py`, and
  from `census_match.py` only lines 6-9 and 27-28: the ring filter (`ink_std<0.06`, `ink_frac≥0.9`, `gap_frac≥0.7`), the
  (y,x) sort, the `r001…` id format and the row mapping (`kind` 'double'|'ring', `score = ncc`, `fit`, `ink_std`). Its
  marker and anchor matching (lines 11-25) is never ported.
  The calibrated radii and blur from `roads-lab/census/calibration.json` are frozen as literals. The tool never
  re-calibrates and never reads markers or anchors (F13). No scratch `sys.path` line is kept.
- Pins (`tools/trace-roads.requirements.txt`): numpy 2.5.5, opencv-python-headless 5.1.0.95, scipy 1.18.1,
  pillow 13.0.0, under Python 3.13.
- Writes `docs/roads/rings.json`, whose `_meta` holds:
  - `tiles_sha256`, computed over the sorted `path\0sha256\n` lines of the 162 z4 JPEGs;
  - `raster_sha256`, over the decoded RGB, which separates decoder drift from tile drift;
  - the requirements sha, the versions and the calibration. No tool sha: tool provenance lives only in
    `traced-roads.json`, so R4/R5's tool edits never stale the ring record or the census's `rings_sha256`.
- Acceptance:
  - 162 rings, 16 double;
  - id, x, y and kind equal the lab `census.json` rings;
  - two runs byte-identical;
  - `--check` exits 0. It compares `tiles_sha256` first: on a mktemp root holding only `maps-site/tiles/4`, with one
    byte appended after the EOI of one tile, it exits 1 with key `tiles_sha256`;
  - `--versions` under the system python (no cv2) exits 3.

**R2 · The independent checker (tool).** `tools/roads-check.js`, Node with built-ins only. It is written from this
plan, never from the tracer's code, by a different implementer. Modes:
- `--roads` scores C31's geometry from committed files. The 72 §6.5 vertices are read from
  `docs/filigree/sheet-spec.json` `/sheet_one/draft/road/points`, read only.
- `--roads` also reads `unlisted_raw_steps_over6` from the eval file and checks every bridge `[i, len, cause]`:
  0 ≤ i < pts.length−1, len ≤ 60, cause ∈ label|ring|gap.
- `--sunroad --ways FILE` is the stand-in check: the candidate Sun Road against the committed matched and morph lab
  chains. It ports `sunroad_indep.py`.
- `--census-table` and `--census --phase census|3c` score C32 over `rings[]` and `points[]`; keys include `orphans`
  and `mag`.
- `--lazy-probe` is the browser count of `traced-roads.json` and `minor-regions.geojson` requests. It uses
  mobile-capture's exported server and browser. Its key `traced_roads_requests_cumulative` holds the cumulative count
  after each step (fresh load, whole chart, first toggle, off/on), so the pass value is `[0,0,1,1]`.
- `--name-proof --before-root DIR --after-root DIR --from S --to S --cdn-dir D [--captures B,A]` boots the sim itself
  (mobile-capture's exported `startServer`, `launch`, `openPage`, `simStart`; `ANNALS.simDays(400)`; then
  `window.__mc.fingerprint()` and `__mc.rngNext()`) for epeshu and tamar1374 on the five profiles, on both trees. A
  capture stores only the record's sha (`tools/mobile-capture.js`:1095-1096), so the records are taken here, written to
  a temp dir, substituted and compared; the captures' `fingerprint` fields are a cross-check.
- `--self-test` runs 8 mutants, each of which must fail its named key:
  1. coast_road x-clipped (sp001 indices 0-67 + 125-296);
  2. the two pieces joined;
  3. a vertex in the legend box;
  4. a vertex out of frame;
  5. a duplicate edge id;
  6. a 70 px bridge;
  7. a bridge dropped from its list;
  8. a marker renamed without its anchor.

The checker writes nothing in the repo. Before R5 and R9 land, `--roads` and `--lazy-probe` exit 1 on HEAD, which is
the red record. The `--census` red record runs on HEAD plus the R1 and R3 files (in a scratch copy).

**R3 · The census table (data).** `docs/roads/census.json` holds two record lists, because one ring can carry a
marker act and an anchor owner at once (Shengo), and the F23 split counts data points, some with no ring.
- `rings[]`, one row per ring: `{ring, printed, name, source, marker_act, marker_owner, anchor_owner, set_mag, minor}`.
  - `marker_act` ∈ add | marker-for-anchor | matched | alias | none; `marker_owner` ∈ census | a3 | a3c;
    `anchor_owner` ∈ none | a3 | a3c.
  - `add`: 18 rows (F19), `marker_owner` census, `minor` true.
  - `marker-for-anchor`: 16 rows (F20, with Mīth's marker under its current key), `marker_owner` census. Shengo r157
    is one of them, with `anchor_owner` a3c. `minor` is false iff the anchor has a `city-traits.json` row or a
    `wiki-places.json` page, the rule 130 of 131 Settlements markers follow today; all 16 have traits rows, so all 16
    are non-minor (a minor marker would show the lesser glyph and "traced from the atlas, no chronicle claim",
    `maps-site/index.html`:1698, 1728, 1884).
  - the five trace moves Pish r042, Paril r039, Ītor Hāspira r026, Pomos r038, Ishin r030: `marker_act` none,
    `marker_owner` and `anchor_owner` a3c.
  - Drāmūz r152: `marker_owner` a3, `set_mag` true. Paga r049: `marker_owner` a3.
  - `alias`: r104; `matched`: the rest.
- `points[]`: the 46 unfound data points `{src: marker|anchor, name, owner: a3|a3c|keep|removal, ring|null}`.
- Top-level fields:
  - `renames` {"Mīth Mirdānak": "Mīth Mīrdak", "Ilongazoro": "Ilongazor"};
  - `removals` ["Ūmak-nūs-Ion"];
  - `keeps` [Sjefenhold, Kolens];
  - `badges_excluded: 0` with its method;
  - the recall note (146/146 plain, 15/16 double; Men-Nehet missed where a river crosses it).
- Acceptance (`node tools/roads-check.js --census-table` exits 0):
  - the `points[]` owner split is 31 a3 / 9 a3c / 2 removal / 4 keep (F23's 31/11/4, Ūmak-nūs-Ion's two points
    deleted, not moved);
  - the `rings[]` act and owner counts above hold;
  - `rings_sha256` = sha256 of `JSON.stringify(rings.json .rings)`, the canonical array, not the file;
  - names are fold-unique, and Nhandar is distinct from Nhandar Khezīn;
  - no `name` equals an old name.

**R4 · The chain finder, byte-faithful (tool).**
- Ports `rings.py`, `sp_detect.py`, `sp_chain.py`, `sp_link.py`, `sp_solid.py` and the two `sp_eval.py` counters (never
  its `traced_roads` and `named_ways` comparison blocks, which read files that later units rewrite). The
  `handdots.json` block (`sp_detect.py`:56-62, which only prints) is dropped.
- `chains --lab-out $T` must write `chains.json` with sha256 `4491e9c3…e5d535` (7 chains, 2381 dots, 10755.9 px) and
  `rings.json` with `4033d935…6ff2c0`, both equal to the committed lab files.
- `eval` prints `unchained_runs_ge4 = 0`, `reversals_over_130deg = 0`, and a solid share ≤ 2.0 % with no run over
  10 px (measured: 0.9 %, 7.1 px).
- Runtime ≤ 120 s (11.9 s measured).
- If the byte match fails while R5's bounds still hold, the unit stops and the central session records the delta
  before R5. It never relaxes the check silently.

**R5 · The road graph (data).** `maps-site/data/traced-roads.json`, in the F11 format with the `_meta` of R1 plus
`tool_sha256`, `params`, `counts`, `eval`, `crosscheck` (the shas of the lab matched and morph chains),
`east_west_audit` and `supersedes`.
- **Frozen inputs.** The tracer never reads a file it or a later unit rewrites:
  - `supersedes` is a literal in the tool, the sha of today's 46-polyline file (`7c2d9474…f330ba766`);
  - `east_west_audit` reads the East-West pts of `docs/research/roads-lab/plan/named-ways-pre-a6.json` (RC0-U1's copy
    of today's file), never the live `named-ways.json`, which Anchor 6 rewrites;
  - so `all --write` twice gives equal bytes, and `all --check` still reproduces after A6.
- **Rules.** It ports `graph_size.py` and `coast_cut.py` (committed by RC0-U1):
  - edges split at via rings (≤ 6 px), with node ids = census ring ids (nearest ≤ 0.5 px);
  - node names from `census.json` `name`, so Anchor 3c's renames never rewrite this file;
  - junction and map-edge nodes named by their coordinates rounded to 5 px;
  - edge ids from the sorted folded end names joined with `~`;
  - Douglas-Peucker at 0.5 px (fixed: the digest's raw reverse bound is 5.27 px, and 1.0 px could breach 6);
  - edge and route `pts` at 1 decimal, exactly as `graph_size.py` rounds them; node x,y at 2 decimals;
  - `bridges` as `[i, length_px, cause]`, where `i` is the index of the written segment `[pts[i], pts[i+1]]` that
    contains the raw bridge (DP may drop the raw endpoints) and cause ∈ label | ring | gap;
  - `eval` scores every raw-chain step over 6 px on the raw chain and exports `unlisted_raw_steps_over6`;
  - `routes`:
    - `coast_road`: sp001 cut between the projections of (1216,1453.5) and (1760,1659), never an x clip;
    - `sun_road`: all 44 sp001 edges, with `stretches` original (Drāmūz → Cyrikon) and imperial
      (Cyrikon → Nub-Nefer);
    - `east_west_road`: the sp005 edges.
- **Measured bounds** (`node tools/roads-check.js --roads --eval-file $T/eval.json` exits 0):
  - counts: 81 nodes, 75 edges, 44 sun_road edges, 0 duplicate ids;
  - frame: 0 vertices outside 0..4390 × 0..2188, 0 in the legend box;
  - coast_road:
    - U09 probes ≤ 6 px (0.88, 0.71, 0.46, 0.35);
    - ≥ 70 of the 72 §6.5 vertices ≤ 6 px (72; max 4.94);
    - endpoints ≤ 2 px (0.75, 1.22);
    - every route point ≤ 6 px from the §6.5 line (5.27);
    - no route bridge over 30 px (25.0);
  - observed share ≥ 80 % (84.4 %); no bridge over 60 px (53); `unlisted_raw_steps_over6` = 0 (a written step over
    6 px is usually a straightened run, so the listing is scored on the raw chain, not from the file);
  - coverage: ≥ 2300 dots (2381); ≥ 75 ring nodes (79);
  - crosscheck: matched ≥ 0.95 (0.978), morph ≥ 0.98 (0.998);
  - size, at `graph_size.py`'s 1-decimal rule: the file without its `_meta` ≤ 38,500 B (37,473 less the lab
    `_meta`'s 805 B, +5 %); `_meta` ≤ 2,560 B; the whole file ≤ 13,000 B gzip at level 9 (11,575, +5 %, plus 850 B for
    the larger R5 `_meta` and its shas). At 2 decimals the lab rule measures 39,656 / 13,062 B, so 2-decimal pts are
    never written.
- **Scope.** `named-ways.json`, `minor-regions.geojson`, `maps-site/index.html` and `index.html` keep their sha. The
  boot `Promise.all` does not name the file.
- **Central step in the landing commit.** `docs/mobile/state.json` `ref_stale:true` and, when it exists,
  `docs/anchor/state.json` `mobile_ref_stale`. A data-only commit fires no app_sha rebase, so the flag cannot wait for
  R10.

**R6 · `tools/roads-to-ways.js`, dormant until Anchor 6 (tool).**
- It exports a pure `plan(root)` that returns the exact bytes `--plan` prints; `anchor-rings.js` calls it in Anchor 6,
  so no second implementation exists. `--self-test` asserts the equality.
- `--plan` reads only `traced-roads.json` and the committed `docs/research/roads-lab/plan/named-ways-pre-a6.json` (names,
  wikiSlugs, note texts), never the live `named-ways.json`, so its output is the same before and after Anchor 6.
- `--plan` prints the full `named-ways.json` Anchor 6 will install:
  - the Sun Road's `pts` are the oriented concatenation of `routes.sun_road` (about 632 vertices);
  - the East-West Road's `pts` are `routes.east_west_road`;
  - names and wikiSlugs are kept;
  - the Sun Road note names Cyrikon as the end of the original course and the imperial extension to Nub-Nefer;
  - "Trace approximate" is dropped.
- `--check` exits 1 while `named-ways.json` differs from the plan. It exits 1 today, which proves the check detects the
  difference.
- No write mode: `anchor-rings.js` writes the file in Anchor 6 (fact 8).
- Acceptance:
  - stand-in median ≤ 2.0 px (1.45 / 1.44), p95 ≤ 8.0 px (7.30 / 7.02), and ≥ 80 % within 3 px (86.7 / 86.3);
  - 72 of 72 §6.5 vertices ≤ 6 px (today's way: 17);
  - Lepon, Epēshu, Tamaron and Cyrikon ≤ 3 px (0.16-0.29), Drāmūz ≤ 10 px (7.8);
  - size ≤ 12,010 B and ≤ 4,590 B gzip at level 9 (11,435 / 4,368 with both ways rewritten at 1 decimal, measured by
    the reviewer's `gs_cat1.py`, committed by RC0-U1 under `plan/review-build/`, +5 %);
  - the notes have 0 VOCAB hits (`filigree-1-research.js`:97) and 0 hits for `traced|network`.

**R7 · Anchor 1b's metric, on a copy (record; waits for Anchor 1b).** This is the plan.md:1547 hand-off, which the
verifier listed as missing.
- In `C=$(mktemp -d)`, copy the repo without `.git` and replace `$C/maps-site/data/named-ways.json` with the output of
  `roads-to-ways.js --plan`.
- Run the copy's own `node tools/anchor-measure.js --probe roads --cdn-dir $D` inside `$C`.
- The baseline is the committed `docs/anchor/measure/roads.json`, read but never re-run in the repo.
- Writes `docs/roads/roads-rescore.json`.
- Pass:
  - Sun Road offset median ≤ 3 px (baseline 31.3);
  - art→print p95 ≤ 10 px;
  - no worse than the baseline either way, per footprint window and network-wide;
  - the repo's `roads.json` and `named-ways.json` keep their sha.
- If the tool cannot run from a copy, the unit stops `blocked` with 1b's usage line. It never edits
  `anchor-measure.js`.

**R8 · Central: the layer's mobile accept file and before-captures.** R8 runs in the same session as R9, immediately
before it, on the tree R9 lands on. A G1 cut would be stale by G4 (A2, A3, C2, A3c and other atlas writers land between).
- `docs/roads/accept/R9-mobile.json` uses the anchor envelope (docs/anchor/README.md §7 step 1). It declares:
  - the A-U8 "Layers of the chart" rows (+' ⋯ Roads of the chart', −' ◌ District borders');
  - `first_load.requests` and `by_cat.data.requests` −1, and `by_cat.data.bytes` = −(the size of the
    `data/minor-regions.geojson` request read from `R9-before.json`; 4,312 B today, never typed, because a Filigree
    data line may edit that file first);
  - `first_load.bytes`, `by_cat.html_other.bytes`, `max_asset.bytes` and `repeat_visit.bytes` each within
    [ref + Δreh − max(512 B, 0.10·|Δreh|), ref + Δreh + max(512 B, 0.10·|Δreh|)], Δreh being that leaf's rehearsal
    delta (R9 drops a fetch and deletes code, so the leaves may fall below ref);
  - all of these on the five profiles.
- `docs/roads/captures/R9-before.json` is taken with `--server spawn`, and `docs/roads/captures/R9-before.anchor.json`
  with `node tools/anchor-measure.js --capture … --cdn-dir $D` for R9's pins and plan-shas probes. The central session
  records the `maps-site/data/**` shas beside them.
- Red on the pre-unit tree (fails exactly its target keys) and green on a rehearsal copy.
- The label is added to `docs/mobile/README.md` §3 "Player-visible strings" (mobile-owned, edited centrally).

**R9 · The road layer, and District borders retired (atlas, opus).**
- **The layer.**
  - A lazy `L.layerGroup`, filled on its own first `overlayadd` by one `getJSON('data/traced-roads.json')`.
  - Drawn in the existing `pWay` pane with plain `L.polyline`, `interactive:false` and no `crSpline`. Bridged stretches
    may be drawn fainter. No `createPane`.
  - It takes the District slot in `WW_LABELS` (1802) as ' ⋯ Roads of the chart' and stays out of `DEFAULT_ON`.
  - `THEMES.whole` turns it off in place of the District `layerOff` (1809). `THEMES.roads` stays byte-identical (owner
    question 3).
  - `coordWW` keeps a `_wwRoadsWasOn` flag in place of `_wwDistrictWasOn` (4452-4466).
- **The retirement.**
  - Removed: `openDistrict` and `buildDistricts` (2111-2142), `buildDistricts(res[14])` (4405), the registration
    (4414), the district branches, and the `DEFAULT_ON` comment that names District borders.
  - `getJSON('data/minor-regions.geojson')` (4354) becomes `Promise.resolve(null)`.
  - Kept: the `pDistrict` pane, its CSS, '◆ Minor Regions', the file itself and its manifest row.
- **Acceptance:**
  - the syntax check prints OK;
  - 0 hits for each removed name; the three filigree literals still at count 1; the `createPane` count unchanged;
  - `buildApprPolys(route,res[13],res[12]);` once, and `static.atlas_fn_sha_changed = 0` and
    `static.clock_tokens_multiset_changed = 0` from `anchor-measure --probe pins --ref
    docs/roads/captures/R9-before.anchor.json`;
  - `roads-check.js --lazy-probe` gives `traced_roads_requests_cumulative = [0,0,1,1]` for fresh load, "whole chart",
    first toggle and off/on, with 75 polylines;
  - the R9-mobile score exits 0 with 0 page errors;
  - `--probe plan-shas --ref docs/roads/captures/R9-before.anchor.json` gives `plan_shas.unexpected_changed = 0`. Never
    1a's `plan-shas.json`: after Anchor 3 every moved town's plan sha differs from it;
  - `street-drift.js` exits 0; the manifest check exits 0;
  - the two data files keep their sha.
- **Preflight.** `R9-before.json` `meta.atlas_sha` equals the sha256 of the current `maps-site/index.html`, and
  `maps-site/data/**` matches the shas R8 recorded; otherwise R8 is re-taken.
- **Landing.** Never while another track's served unit (the living "Atlas reduced motion for its own animations" LRM
  unit, a mobile atlas unit such as "Mobile 9 follow-ups") holds an authored before-capture of an older tree.
  Otherwise that capture is re-taken under its own track's rule and listed in §8.

**R10 · Central check-off.**
- Check the item. The result note answers sheet-spec §16 open item 5 (`maps-site/data/traced-roads.json`,
  `routes.find(r=>r.id==='coast_road').pts`).
- `node tools/living-drift.js --hold` reports `.polish.traced_roads_checked === true` (only `--hold` prints it).
- It confirms the `ref_stale` that R5's own landing commit set; it writes no state file.
- The road-data sha is sha256(`traced-roads.json`) + sha256(`roads-to-ways.js --plan` output) (§6). From here on, any
  change to `traced-roads.json`, `tools/trace-roads.py` (tool sha in `_meta`), `docs/roads/census.json` (names sha in
  `_meta`) or `tools/roads-to-ways.js` changes it. Before Anchor 6m that is free. After 6m it sets `prediction_stale`,
  and 6m is re-run. Freeze the tool once 6m has run.

## 4. The census item

**C1 · `tools/census-rows.js` (tool).**
- `--plan` prints the `maps_markers.json` the census write would produce. It writes nothing, and two runs are
  byte-identical.
- `--write` applies only the `rings[]` rows whose `marker_owner` is census (18 adds with `minor:true`, 16
  marker-for-anchor rows with no `minor` key, as each row's `minor` says) and the `set_mag` row (Drāmūz `mag:true`), at
  the convention point (§1), from `docs/roads/rings.json`. It prints `convention_source`.
- It never touches a row whose `marker_owner` is `a3` or `a3c` beyond `set_mag`, never writes `city-anchors.json`, and
  never applies `renames` or `removals`.
- `--self-test` exits 0.

**C2 · The census write (data).**
- Before the write, on the pre-unit tree: `node tools/anchor-measure.js --capture $T/C2-before.anchor.json --only
  plan-shas --cdn-dir $D`.
- `node tools/census-rows.js --write`, then `node tools/build-gazetteer.js`, then
  `node tools/build-offline-manifest.js --atlas`.
- Central step in the landing commit: `docs/mobile/state.json` `ref_stale:true` and `docs/anchor/state.json`
  `mobile_ref_stale` (C2 adds 10 markers inside the Epēshu tap-fixture views; a mobile run in between must not score
  against a reference that lacks them).
- The ETYM key `'mith mirdak'` is added beside the old one. Its value follows owner question 1 and defaults to the
  current gloss. The gazetteer output stays byte-identical, because no "Mīth Mīrdak" name exists until 3c.
- `node tools/roads-check.js --census --phase census` exits 0. It checks:
  - Settlements markers 131 → 165;
  - 16 `mag`, every double ring claimed;
  - the 18 adds `minor:true` and ≤ 3 px from their rings; the 16 marker-for-anchor rows non-minor (16/0);
  - every written row ≤ 0.5 px per axis from its convention point;
  - every ring claimed exactly once within 3 px, with exceptions derived from `owner` (never typed):
    - r104 (the alias);
    - the A3c move rings r042, r039, r026, r038 and r030, unclaimed until 3c;
    - r040 claimed twice (Mūmakon and Paril's old marker) until 3c;
  - markers with no ring ≤ 3 px = {Sjefenhold, Kolens} ∪ {Pish, Ītor Hāspira, Pomos, Ishin, Ūmak-nūs-Ion}, derived as
    the `points[]` markers owned a3c, removal or keep whose nearest ring is over 3 px (Paril's marker is 1.03 px from
    r040, so it is not in the set);
  - Paga ≤ 3 px from r049 and Drāmūz ≤ 3 px from r152 (Anchor 3 has landed);
  - every unwritten row byte-identical;
  - gazetteer 176 → 194;
  - town set unchanged, and `--probe plan-shas --ref $T/C2-before.anchor.json` gives `plan_shas.unexpected_changed = 0`
    (never 1a's `plan-shas.json`, which Anchor 3's moves have outdated).
- On HEAD today the same command exits 1, reporting 24 orphans and mag 15.

**C3 · Central check-off.**
- Check the item.
- Change the CLAUDE.md count "15 on the map" to 16.
- Confirm the `ref_stale` that C2's landing commit set (no state file is written here).
- Note the marker convention used, as an AN4 note in the result.

## 5. The sim line and the closeout

**S1 · `index.html`:8194** changes `name:'Mīth Mirdānak'` to `name:'Mīth Mīrdak'`. The `etym` follows owner question
1 and defaults to unchanged. Then run `build-offline-manifest.js --sim`. Acceptance:
- the syntax check prints OK;
- `grep -c 'Mirdānak' index.html` = 0, and `name:'Mīth Mīrdak'` and `name:'Aldorūs'` once each (the filigree
  literal);
- `roads-check.js --name-proof --before-root $B --after-root .` exits 0 ($B a scratch copy of the pre-S1 tree; the tool
  boots both trees itself, R2):
  - in the after record, substituting the old name back gives the before sha, on all five profiles;
  - the tamar1374 record and `rng_next` are byte-identical for both seeds;
  - the record shas equal the `fingerprint` fields of the before/after `mobile-capture.js --sim` captures;
- `street-drift.js` exits 0; the `--check --sim` manifest check exits 0; `maps-site/**` keeps its sha.
- Landing: never while another track's served unit (a mobile sim unit, a street unit) holds an authored
  before-capture of an older `index.html`; otherwise that capture is re-taken under its own track's rule and listed in
  §8.

**S2 · Central (mobile rules).** In the same session as S1's commit:
- re-pin B0's epeshu fingerprint in the live pins only, `docs/mobile/baseline.json` and `docs/mobile/final.json`. The
  old sha also sits in 58 history captures under `docs/mobile/captures/**`; they are records and are never rewritten;
- record the substitution proof as the written reason;
- let the app_sha rebase re-take both surfaces' references;
- record the Street 3 re-baseline (Street's `gates/baseline.json` is re-measured at Street 3's preflight, per
  `index_sha`).
- Pass when `mobile-capture.js --sim --accept` scores UG3 green on the five profiles, and:
  - `.sim.<profile>.seeds.epeshu.fingerprint` in both pins equals the new sha on all five profiles, tamar1374
    unchanged;
  - the old sha is in 0 of: the two pins, the capture `docs/mobile/state.json` names as the current reference, any
    `docs/mobile/accept/*.json`, any `docs/anchor/**` file (`captures/**` and `shots/**` excluded);
  - no file under `docs/anchor/**`, `docs/street/**` or `docs/filigree/**` is edited. If one later carries the old sha,
    it is re-taken under its own track's rule, never by string replacement.

**Z1 · Closeout.**
- Remove the dead `'mith mirdanak'` ETYM key; the gazetteer output stays byte-identical.
- `node tools/roads-check.js --census --phase 3c` exits 0:
  - 164 Settlements markers;
  - every ring claimed exactly once except r104;
  - `grep -o 'Mirdānak\|Ilongazoro\|Ūmak-nūs-Ion' maps-site/data/*.json | wc -l` = 0 (11 today; three in
    `city-traits.json`, one of them the prose note "not stated for Mīth Mirdānak itself", which A3c's rename covers);
  - each new name exactly once;
  - Iimak-nūs-Ion ≤ 3 px from r010;
  - the five moved records ≤ 3 px from their rings;
  - Mīth Mīrdak's gazetteer row carries an `etym`.
- Lands before Filigree 3, whose U10 edits the same tool.

## 6. Anchor amendments (RC0-U2, central, docs only; before Anchor 1b's accept files and expected outputs)

RC0-U2 lands after Anchor 1a commits and after R3 has landed, and before anything of Anchor 1b's is authored. A1b-U2
decides the `anchor-3-rows.json` groups from which `expected/A3-U1.json` is derived, so the census split must exist
before A1b runs, not merely before Anchor 3 (fact 1: A1b may run before A2).

- **AN5 override** in `docs/anchor/rulings.json` `overrides`: Ūmak-nūs-Ion is deleted, not kept (owner 2026-12-27).
  No `exceptions.json` keep row is written. Iimak-nūs-Ion keeps r010.
- **The road-data sha** (used by 6m, `g0-3.json` and `prediction_stale`) is
  sha256(`maps-site/data/traced-roads.json`) + ':' + sha256(stdout of `node tools/roads-to-ways.js --plan`). Both are
  Anchor 6's inputs and read the same before and after the unit (R6 never reads the live `named-ways.json`). The live
  `named-ways.json` is never hashed: A6 rewrites it, so a sha over it would go stale at A6's write or read stale at
  preflight. A part is null while its file is absent.
- **A1b-U2 contract**:
  - the G0-3 contract writes `road_data_sha256` into `g0-3.json` under that rule;
  - a new bullet: `--probe pins` recomputes `road_data_sha256` the same way and scores `prediction_stale` on it;
  - a census bullet: `anchor-3-rows.json` group `census` = the `census.json` a3c set (`points[]` owner a3c, `rings[]`
    with `marker_owner` or `anchor_owner` a3c) plus its `removals`, with no exceptions row for a removal.
  - Central gate when `expected/A3-U1.json` is derived: the census-group set in `anchor-3-rows.json` equals the
    `census.json` a3c set plus removals.
- **A3-U1 contract** (`tools/anchor-rings.js` is created by Anchor 3, so its contract changes before Anchor 3's red
  record):
  - Preflight gate: `census.json` `rings_sha256` equals sha256 of `JSON.stringify(docs/roads/rings.json .rings)`.
  - The census group reads `docs/roads/census.json`: the a3c set, `renames` and `removals`.
  - Every `--check` set maps the frozen pre-Anchor-3 baseline through `renames` and `removals`. A renamed key is the same
    row, and a listed removal is a removed row. Neither counts in `anchor.unmoved_changed` or
    `anchor.offring_unlisted`.
  - Markers the census item added (`marker_owner` census) are census-group rows with baseline absent. They are never
    scored as unmoved or unlisted.
  - A ring pair where one side is a census-owned row (`marker_owner` census, or an a3c-owned row whose move is not yet
    applied) is exempt from `anchor.shared_ring` until `--include census` has moved it. Between C2 and A3c, r040 is
    claimed by both the added Mūmakon marker and Paril's old marker.
  - `--write --include trio` writes `maps-site/data/named-ways.json` with the bytes of
    `require('./roads-to-ways.js').plan(root)`. `--plan --include trio` writes nothing, as every `--plan` (anchor-build's
    alias resolution and the 6m step rely on it): it lists the file under `files` and prints its content under
    `named_ways`. The bare set and `--include census` never touch the file.
  - `--self-test` adds a tree with the census applied and the renames and removal applied, and asserts that a bare
    `--check` exits 0 on a C2-applied, 3c-unapplied tree.
- **A3c-U1**: files += `maps-site/data/city-traits.json`.
  - It writes:
    - the five trace records with their twin markers;
    - Shengo's anchor;
    - the two renames, applied to marker, anchor, trait key, `name`, every string value in `city-traits.json` (its
      note "not stated for Mīth Mirdānak itself") and gazetteer together (`cityAnchorKey` folds names, so a half-rename
      loses the plan and the card);
    - the deletion of both Ūmak-nūs-Ion records.
  - Acceptance += `node tools/roads-check.js --census --phase 3c` exits 0, and
    `grep -o 'Mirdānak\|Ilongazoro\|Ūmak-nūs-Ion' maps-site/data/*.json | wc -l` = 0.
  - `town-set@3c.json` lists `added`, `removed` and `renamed {from,to}` beside N.
  - `town_set.added_without_plan_sha = 0` counts renamed names as added. Renamed towns change their plan sha by seed,
    as listed rows, never unexpected ones.
  - Samples are frozen after the renames.
  - Anchors for the 18 new towns follow owner question 2. The default adds none.
  - The central `ref_stale` step after A3c also re-takes `docs/mobile/controls.json` (`mobile-capture --controls`)
    under the mobile rules: it lists `button:Ilongazoro — lesser sett` and `button:Ūmak-nūs-Ion — lesser se`, which A-U8
    would otherwise report missing.
- **A6-U1**: files += `maps-site/data/named-ways.json`.
  - Scope of `maps-site/index.html` widens from "literal twins only" to exactly `docs/roads/a6-reference.patch` plus the
    road layer reading the bound result with no second fetch. The patch, committed by RC0-U2:
    - appends `getJSON('data/traced-roads.json')` last in the boot `Promise.all` and binds it once by name at the top of
      the `then` (`var TRACED=res[res.length-1]`). No res index is named for it: Anchor 4 adds
      `getJSON('data/city-registration.json')` to the same `Promise.all` (AN32) before A6, so `res[16]` would name
      another file;
    - gives `buildApprPolys` a fourth parameter whose `edges[].pts` are pushed as `{pts, cls:'land'}` after the named
      ways and before the sea lanes (`mergeAngles` clusters in input order, so the order is part of the prediction);
    - changes the call site to `buildApprPolys(route,res[13],res[12],TRACED)`.
    - 6m refreshes the patch's context lines onto the tree it runs on (its +/− lines never change) and commits it.
  - `byte_leaves` `data` → `code+fetch`: the four counts are exactly ref + 1. Data bytes grow by about 37.5 KB for the
    road file and by about 9.9 KB for the named-ways growth (1,555 → about 11,435 B).
  - `plan_shas.unexpected_changed` is scored against `measure/pre-anchor6/plan-shas.json`, the prediction of every
    changed plan sha (about 60 of 133 non-ruin anchors at today's positions, F30). It is no longer scored against the
    trio alone. `city_canvas.differing = 3` stays (fact 5).
  - The default-on ' ⌖ Named ways' layer is redrawn (the Sun Road moves about 31 px median onto about 632 traced
    vertices). The accept file declares masks or regions over the bbox of old ∪ new Sun Road and East-West Road pts,
    buffered by the hit-line width, for every atlas view and profile whose shot shows them. They are derived in code
    from `named-ways.json` and the `roads-to-ways --plan` output when the accept file is authored, under the
    35 %-of-viewport lint. The read-only Filigree re-score covers every fixture the rewritten ways cross, not only the
    trio's.
  - Acceptance adds:
    - `node tools/roads-to-ways.js --check` exits 0;
    - a live `--probe roads` Sun Road offset median ≤ 3 px (baseline 31.3);
    - `patch --dry-run -R -p1 < docs/roads/a6-reference.patch` exits 0 on the result, and the sha of the
      `buildApprPolys` source and of its call-site line equal the patch's.
  - After the unit, the central session re-writes `docs/anchor/measure/roads.json` with 1b's command and notes
    `expected/A1b-U1.json` as superseded.
- **Inputs.** `expected/A3-U1.json`, `expected/A3c-U1.json` and `expected/A6-U1.json` record the sha256 of
  `docs/roads/census.json`, `maps-site/data/traced-roads.json` and `tools/roads-to-ways.js` as `inputs`, the way A7t
  records `trace-masks.json`. The staleness rule is in §7.
- **Anchor 6m** (README §7). The prediction runs on a copy with `docs/roads/a6-reference.patch` applied and the
  `roads-to-ways --plan` ways installed. It records the road-data sha under the rule above. The byte-leaves table lists
  A6 under `code+fetch`.
- **POLISH**:
  - Anchor 3 drops "(and Ūmak-nūs-Ion by default)" and gains the Prerequisites line "docs/roads/census.json,
    maps-site/data/traced-roads.json and tools/roads-to-ways.js landed (Traced road network R3, R5, R6)" (RC0-U3):
    `anchor-rings.js` reads the first and calls the third, which reads the second.
  - Anchor 3c gains the renames and the deletion.
  - Anchor 6 gains the bearings, the boot fetch and the named-ways rewrite. "No other plan-shas change" becomes "only
    the predicted set changes".
  - The Mobile rebase line notes that non-trio plan shas move by design.
- **Re-stamp** `docs/anchor/design/DELIVERED.json` for `rulings.json`, `units.json` and `README.md`. Then
  `node tools/anchor-drift.js --staged`, `--self-test` and `--plan-preview` (`chain_ok:true` in A, B and C) all exit 0.

## 7. Sequencing against the other tracks

```
G0  now, beside Anchor 1a   RC0-U1 lands (docs/research only). R1-R6 are BUILT in a central scratch copy; nothing in
                            tools/, maps-site/, .claude/ or index.html lands while an anchor run is live.
A1a ✓
G1  before the first of     R1-R3 land; then RC0-U2 (before anything of A1b's is authored), RC0-U3; R4-R6 land
    A1b's, A2's and A3's    (tools, docs/roads, traced-roads.json, manifest); then R8 → R9 in one session if R9 is
    accept files            ready. Zero capture_stale: no served anchor unit has a before-capture yet. If R9 is not
                            ready here, it never holds Anchor 2: it moves to G4, and R8 moves with it.
A2, A1b (either order: the Sūs Gimīlīn line holds A2 today, fact 1)
G2  after A1b ✓, whichever  R7 (scratch copy; record only). If R9 landed in G1: R10, "Traced road network" checked.
    of A2 and A1b ran first
(Filigree data — Aldorūs sea note, Sūs Gimīlīn summit: they hold A2, A3 and A3c today)
A3 (→ A4 in Window A)
G3  census gap, before      C1 (built any time after R3), C2, C3: "Census second pass" checked.
    A3c's accept files
A3c (amended) → A5
G4  after A5 ✓, before      R8 → R9 (one session), R10 if they missed G1; S1 → S2; Z1. Outside any Street 3/4 run.
    Filigree 3's first run
Mobile · Filigree 3 phone slice pass → Filigree 3 (slices B-D see both items checked) → Mobile · Filigree 4 → Filigree 4
Anchor 6m (patched copy) → A6 (amended) → Mobile rebase · trio → … → Living 0 → Living 1 → Living later · trace the rivers
```

Rule by rule:
- **Anchor.**
  - Nothing lands during an anchor-build or anchor-review run (snapshot scope, fact 9).
  - No roads or census commit (R1-R6, R9, C1, C2, C3, S1, Z1) lands while a mobile-build, mobile-review, Street 3/4/punch,
    Filigree 2/3 or Living 3 run is live: they snapshot the whole tree, `tools/` and `.claude/` included
    (docs/living/README.md:41). The central session checks its open sessions first, as anchor README §6 requires for
    anchor items.
  - A served change (R5, R9, C2, S1) lands only where no served anchor unit holds an authored before-capture of an
    older tree. Otherwise the central session re-takes that capture and re-authors its mobile accept and red record
    (README §7, AN32).
  - R9 sits before the first of A2's and A3's before-captures or after A5, never between them. A5 re-scores the lane's
    accept files on one atlas code base.
  - C2 is the one served change inside the lane: a data change of the same kind as A3c's own, declared the same way.
  - RC0-U2 follows Anchor 1a's commit, because 1a reads `units.json` live, and R3's, because A1b's census bullet reads
    `census.json`. It precedes Anchor 1b's accept files and expected outputs (§6).
  - Anchor 3 is held by its Prerequisites line until R3, R5 and R6 have landed (RC0-U3), and A3-U1's preflight checks
    `census.json` `rings_sha256` against `rings.json`.
  - **Staleness rule for road and census inputs.** `expected/A3-U1.json`, `A3c-U1.json` and `A6-U1.json` record the
    shas of `docs/roads/census.json`, `maps-site/data/traced-roads.json` and `tools/roads-to-ways.js` as `inputs`. Any
    later edit to one of them (an owner answer changing owner or act rows, a census fix, a tracer change) re-runs
    `trace-roads.py all --write` (the census sha is in `_meta.names`, so the road file is re-served), re-authors the
    expected outputs and red records of every unbuilt anchor data unit, and, after 6m, re-runs 6m.
  - Renames happen only inside A3c, the one point after 1a where the town set may change (AN33).
- **Mobile.**
  - Data-only changes (R5, C2, A3c) do not fire the app_sha trigger. The central session sets `ref_stale:true` or
    re-takes the reference (README:756).
  - R9 and S1 fire the automatic rebase of their surface (`mobile-build.js`:596-598).
  - Nothing lands while a mobile atlas unit holds `maps-site/index.html` (mobile README:102). No pane is added (UG7).
  - R5 and C2 set `ref_stale:true` in their own landing commits (central steps); R10 and C3 only confirm it.
  - R9 and S1 never land while another track's served unit (the living LRM unit, a mobile atlas or sim unit such as
    "Mobile 9 follow-ups") holds an authored before-capture of an older tree. Otherwise that capture is re-taken under
    its own track's rule and listed in §8.
- **Filigree.**
  - Both items are checked before slice B (R11, S-s10-02).
  - C2 lands before slice B bakes `filigree-labels.json` and `filigree-names.json`; a later census fix re-bakes them
    (S-s10-08).
  - Z1 lands before U10 edits `build-gazetteer.js`.
  - `docs/filigree/**` is never edited.
  - The answer to open item 5 travels in POLISH text.
- **Street.**
  - S1 never lands during a Street 3, Street 4 or Street punch run.
  - Street 3's preflight re-measures `gates/baseline.json` when `index_sha` differs.
  - No road or census change touches `index.html`, apart from S1.
- **Living.**
  - Living 1 needs "Traced road network" checked (`traced_roads_checked`) and "Sim ↔ atlas continuity".
  - L0 is not frozen yet, so nothing is re-taken.
  - The rivers item reads `edges[].pts` and reuses the tracer by import or by copy into its own tool;
    `tools/trace-roads.py` and its requirements are never edited by another item (RC0-U3 text, with a sha-unchanged
    Done-when line). The same line goes on "Mobile later · WebP rasters", which keeps the z4 JPEGs as the tracer's
    input.
- **Sim.** Only S1, after A5. The atlas shows "Mīth Mīrdak" from A3c, and the sim follows in the next gap.
- **Releases.** Each landed feature is squash-merged to master:
  - R1-R6 with RC0;
  - R9 with the road check-off;
  - C2 with the census check-off;
  - S1 + S2 + Z1.

## 8. What each change makes stale

| change | lands | mobile | anchor | filigree | street | living | sim fingerprint |
|---|---|---|---|---|---|---|---|
| RC0-U1 lab plan scripts | G0 | none | none | none | none | none | none |
| RC0-U2/U3 contracts, POLISH text | G1, before A1b's accept files | none | DELIVERED re-stamp; `--staged`, `--plan-preview` re-run; A1b/A3/A3c/A6 accept files authored on the amended contracts; `a6-reference.patch` committed | none (titles unchanged) | none | rivers text; `living-drift --self-test` | none |
| R1-R4, R6 tools, `docs/roads/*` | G1 | none | snapshot scope only (never during a run) | none | none | none | none |
| R5 `traced-roads.json` + manifest | G1 | `ref_stale:true` in R5's own landing commit (central) | no capture leaf (not boot-fetched); capture_stale for an older served before-capture (none in G1); road-data sha (with `roads-to-ways --plan`) now counts for 6m; A3 Prerequisites met with R3, R6 | U09's input exists; R11 still open | none | literal path kept (README:468) | none |
| R7 record | G2 | none | repo `roads.json`, `named-ways.json` unchanged (gated) | none | none | none | none |
| R9 layer, District retired | G1 or G4 | app_sha rebase; declared: layers rows ±1, requests −1, data −(minor-regions request size, 4,312 B today), html Δ ± band; UG9 string; any other track's authored before-capture of an older tree (living LRM, a mobile atlas unit) re-taken under its own rule | before A2's and A3's captures or after A5: no capture_stale; plan shas, `atlas_fn_sha`, clock tokens unchanged (gated) | literals at count 1; no pane; before Filigree 3 | drift exit 0 | none | none |
| R10 check-off | G1/G2 or G4 | none | A6 eligible once Filigree 4 and A5 are checked | R11 roads half met | none | `traced_roads_checked` | none |
| C2 markers, gazetteer | G3 | `ref_stale` in C2's own landing commit; new marker controls rows; 10 markers inside the Epēshu tap-fixture views | A3c accept files authored after; Window A: after A4 | before slice B; S-s10-08 re-bake if later | none | census-pin hold unchanged | none |
| A3c amended | anchor | `ref_stale` (planned); `docs/mobile/controls.json` re-taken (renamed and deleted buttons) | town-set@3c, plan-shas@3c list renamed and removed; samples frozen after renames | before Filigree 3 | none | none | none |
| S1 + S2 | G4 | sim app_sha rebase; B0 epeshu re-pin in the live pins only (captures history untouched); any other track's authored sim before-capture of an older tree re-taken under its own rule | A6's later before-capture covers it | before Filigree 3 | baseline re-measured at Street 3 preflight | none | epeshu strings change, numbers equal; tamar1374 identical |
| Z1 | G4 | none (gazetteer identical) | none | before U10 | none | none | none |
| A6 amended | after Filigree 4 | Mobile rebase line; `code+fetch` leaves | 6m on a patched copy; about 60 plan shas; `roads.json` re-written | after Filigree 4 | none | before Living 1 | none |
| later: tile change ("Mobile later · WebP rasters") | owner-gated | its own; z4 JPEGs kept as the tracer's input, tracer and road file sha-unchanged | only if the z4 JPEGs change: `trace-roads --check` fails; after 6m, `prediction_stale` | none | none | rivers item | none |
| later: census.json, traced-roads.json or roads-to-ways.js edit | central | `ref_stale` | §7 staleness rule: `all --write`, unbuilt anchor data units' expected outputs and red records re-authored, 6m re-run after it ran | none | none | none | none |

## 9. Judgement of the drafts

- **gates (base).** It has the most facts read in the code:
  - the hold by the Filigree data lines;
  - the trio-only `city_canvas`;
  - names kept independent of anchors;
  - the Pillow pin;
  - the sim rename after A5;
  - the named-ways emitter.
- **consumers (grafted).**
  - the per-consumer format contract;
  - `raster_sha256` and the environment exit;
  - the venv outside the repo with `-B`;
  - one independent Node checker with mutants;
  - labels from the digest, not the lab's eye reads;
  - the name-only substitution proof;
  - `city-traits.json` and the ETYM key in the rename;
  - title text matching;
  - `res[14]` kept as `Promise.resolve(null)`;
  - the 1b re-score run in a copy, which stops blocked rather than edit the tool.
- **unblock (grafted).**
  - commit the corrected plan scripts at once (RC0-U1);
  - the PNG round trip for the grey image;
  - the record split (census adds; A3c moves, renames and deletes);
  - exceptions derived from `owner`;
  - R9 never holding Anchor 2.
- **Rejected.**
  - Checking "Traced road network" without the visible layer (unblock): it narrows a USER FLAG item.
  - Moving the boot fetch into the layer before Anchor 6: it costs 37 KB at boot for a layer that is off by default.
  - Asking the owner what the recorded answers already decide (named ways in A6, the fetch drop, the fingerprint
    re-pin).

## 10. Risks

- **Determinism is proven on one venv only.** The pins, the exit-3 guard, `raster_sha256` and R4's lab sha match are
  the canaries. A tile change re-runs the tracer, and also Anchor 6m once it has run.
- **The marker convention is an open ruling.** A 1 px slip passes every 3 px bound, so C2 scores ≤ 0.5 px per axis
  explicitly.
- **Anchor 6 grows to about 60 plan shas and `code+fetch`.** Its prediction must run on the patched copy, or it cannot
  match.
- **Dense ways.** `buildNamedWays` runs `crSpline(pts,16)` over about 632 Sun Road vertices. Anchor 6 may want a
  no-spline path for dense ways (report only).
- **Old links.** The renames break old `#chart=` links for Mīth and Ilongazoro. `aliases.json` is not served.
- **Census before Anchor 3.** The phase-census claims assume Anchor 3 has moved Paga and Drāmūz, so the census never
  runs before it.
- **Unauditable vision claim.** F4 is unauditable; no acceptance rests on it. The recall counters bound only runs of 4
  dots or more.

## 11. Owner questions (the evidence and the recorded answers cannot decide)

1. **The gloss for "Mīth Mīrdak".** The spelling is final (2026-12-27). The gloss is not:
   - the old ruling (dm-rulings.md:15) glossed "Mīth Mirdānak" as "the town of the artisans", from *mirdān*;
   - `canon-etym.json` reads "Mīrdak" as "town of toil's end" (medium confidence).

   Keep "the town of the artisans", take "town of toil's end", or ship no gloss? The default until answered keeps the
   current gloss, in both the sim's `etym` and the gazetteer. RC0-U3 adds a line to dm-rulings.md recording the
   reversal.
2. **The 18 new census towns: markers only, or anchors too?** With anchors they become fly-in towns with seeded plans
   in Anchor 3c. The town set grows from 136 to 153 after the deletion, and Anchor 7a/7 workloads grow by 17 towns.
   The default is markers only.
3. **Should the Roads contents card turn the new road layer on?** That fetch is reader-initiated, so the lazy rule
   holds. The default is no: `THEMES.roads` stays byte-identical, so Filigree's question-card wrapping (S-s08-06) sees
   no new row. A yes is a one-line follow-up.
