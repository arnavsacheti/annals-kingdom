# Roads and census: the dotted network and the orphan rings

Measured 2026-12-27 for the two POLISH items **"Traced road network (USER FLAG)"** and **"Census second pass — orphan ○
dots & unmarkered towns"**. Every number below was measured on `atlas.png`, the z4 tiles stitched and cropped to
4390×2188. It was not estimated. Three road tracers were built independently. Each was judged by eye on four 600×600
crops (12 crops in all). The census used a calibrated ring detector with an independent recall check, and every orphan
ring's label was read by eye.

- `$R` below stands for `/tmp/claude-0/s/848456082722/scratchpad/roads`. It is a session scratchpad and is not
  reachable from a fresh session, so the items must commit what they rely on (finding 13).
- Corrected 2026-12-27 after the research verifier refuted findings 10, 11, 12 and 23 and listed ten gaps. The
  re-measurements are under `$R/plan/` (scripts in `$R/plan/scripts/`, run with the lab venv
  `/tmp/claude-0/s/848456082722/scratchpad/venv-cv/bin/python -I`). The owner's answers of the same day are quoted in
  "Owner answers (2026-12-27)" at the end and are applied throughout.
- Frame: continuous atlas px (pixel index + 0.5), x right, y down. This is the frame `maps-site/data` and
  `map.unproject([x,y],4)` use.
- Canon (CLAUDE.md): DOTTED lines are roads, SOLID black lines are rivers, ○ is a settlement and ◉ a major city.

## The frame (high)

1. **`atlas.png` is registered to the data files.** The z4 grid is top-left anchored: `tileBounds` runs px(0,0) to
   px(4608,2304), and columns from 4390 and rows from 2188 are flat padding.
   - Over 267 points (131 markers, 136 anchors), 251 have a ring within 40 px. Of those, 212 are within 3 px, with a
     median of 1.25 px, p90 15.41 and max 39.75.
   - Markers alone: median 1.02, p90 1.93, 122 of 127 within 3 px. All 15 `mag` markers land on a double ring.
   - An affine fit over the 122 close marker pairs moves the corners by at most 0.94 px. After a 20 px shift in any of
     four directions, no point is within 3 px of a ring.
   - The long tail is data placement (anchors on label text), not frame error.
   - **Systematic data-to-print offset.** For the pairs within 3 px, the ring centre lies a median **+0.98 px in x**
     from the data point. In y it is −0.01 px for markers (122 pairs) and +0.99 px for anchors (90 pairs). 198 of the
     212 data points are whole numbers. So markers sit about ring −(1,0) and anchors about ring −(1,1), which is the
     "ring −(1,1)" column of Anchor 1b's per-glyph convention table. This bears on the open ring-centre ruling
     (`zoom-anchoring.md`, "The point convention must be ruled"). A marker added or moved by copying a census ring's
     x,y sits about 1 px right of where every existing marker sits on its ring. That passes the 3 px criteria below, so
     only an explicit rule catches it: new and moved rows use the convention point Anchor 1b measures (AN4), never raw
     census x,y. Evidence: `$R/register.log` (method note), `$R/plan/scripts/offset_recall.py` →
     `$R/plan/offset_recall.json`.
   - Evidence: `$R/scripts/register.py`, `$R/raster.json`, `$R/register_bad.png`.
2. **z5 adds no detail, so tracing at z4 is right.** On 5 crops, PSNR of z5 against upsampled z4 is 26.39 dB with
   Lanczos and 32.03 dB with Lanczos plus unsharp. A linear z4→z5 predictor reaches 31.24 dB, against 25.77 dB for the
   z3→z4 control, where detail really is added. Evidence: `$R/scripts/z5detail.py`, `$R/scripts/z5linear.py`,
   `$R/z5detail.json`.
3. **The two ring detectors agree.** The road tracers read `$R/rings.json` (`rings.py`) and the census reads
   `$R/census/census.json` (`census_detect.py`). Both find 162 rings (146 plain, 16 double). Every ring pairs within
   0.42 px (median 0.135), and all 162 kinds agree. Evidence: `$R/scripts/digest_ringsets.py` →
   `$R/digest/ringsets.json`.

## Road method (high unless marked)

4. **None of the three methods put a chain on a river, on lettering or on hatching (medium: an unrecorded vision
   judgement).** Across all 12 crops the vision judge counted 0 chains on rivers, 0 on text, 0 on hatching and 0
   missed road runs for every method. The methods differ in fragmentation. The same 18 settlement-to-settlement runs in
   Leponnia are covered by 16 morph chains, 6 matched chains and 3 spacing chains. Evidence: the vision judgement over
   `$R/m-{matched,morph,spacing}/crop-*.png`, listed with `$R/scripts/eyejudge_list.py`, zooms in `$R/eyejudge/`.
   - **Limits.** The per-method, per-crop outcomes and the 18-run tally were never written to a file, so this claim
     cannot be audited. The four crops were also different boxes for each method (top-left corners, 600×600): matched
     1100,1250 / 2400,1450 / 650,450 / 850,250; morph 1150,1250 / 1150,550 / 450,150 / 650,330; spacing 1120,1240 /
     1180,520 / 480,120 / 650,320.
   - So no acceptance rests on it. The scriptable checks that stand in for it are the solid-line probe (precision on
     rivers), the cross-method agreement of finding 5 and the recall counters of finding 7, all in criterion 31.
5. **Measured comparison.** `$R/scripts/digest_score.py` → `$R/digest/score.json`.
   - The U09 probes are the filigree coast-road check (`docs/filigree/sheet-spec.json` U09). The §6.5 vertices are the
     72 hand-given points of the rust coast road (`docs/filigree/sheet-spec.md` §6.5).
   - "Rings ≤6 px" counts census rings within 6 px of any chain.
   - "Solid-line contact" is each method's own measure, so these figures are not directly comparable.

| | matched | morph | spacing |
|---|---|---|---|
| chains / total length px | 19 / 10275.2 | 70 / 9344.5 | **7 / 10755.9** |
| dots in chains | 2321 | 2302 | **2381** |
| U09 probes (Epēshu approach, ford H1, Kanae, Rhup), px to nearest chain | 1.10, 0.92, **6.25**, 4.31 | 0.98, 0.68, **6.15**, 4.41 | **0.93, 0.74, 0.46, 0.45** |
| §6.5 vertices within 6 px of ONE chain | 69/72 (chain 1), max 7.40 | 43/72 (m002) | **72/72 (sp001), median 0.54, p90 1.46, max 4.95** |
| census rings ≤6 px of a chain | 55 | 29 | **79** |
| own length within 3 px of the other two | 93.9% / 97.8% | 99.1% / 99.8% | 94.0% / 91.1% |
| interpolated (bridged) share of length | 12.8% | 44 bridges | 15.6% (9077 of 10756 px are dot steps) |
| solid-line contact (own probe) | 2/2217 pitch pairs dark midpoint | 0 dots within 1 px of long ink | 101 px (0.9%) over long ink, longest run 7.1 px |
| runtime | 26.1 s | 8.2 s | 11.9 s |

6. **Pick spacing (`sp_*`) as the delivered geometry, with matched and morph kept as independent cross-checks.**
   - **Spacing is the only method that passes the U09 acceptance as written** (all four probes ≤6 px). It is also the
     only one that holds the whole coast road in one chain: sp001 runs Lepon, Epēshu, Sokundo, Kanae, Rhup, Tamaron,
     Mago.
   - Matched misses the Kanae probe at 6.25 px, because it does not route through the ring centre.
   - Morph breaks the road under the AURA-HŌTH lettering (a 21.4 px unbridged gap between m002 and m068) and needs 5
     chains to cover the §6.5 vertices.
   - Spacing touches the most rings (79 of 162), which a road graph needs.
   - Morph has the cleanest solid-line guard and is almost a subset of the others: 99.8% of its length lies within 3 px
     of spacing. That makes it the right precision check.
   - Matched agrees with spacing on 97.8% of its length.
   - Evidence: `$R/digest/score.json`, the method notes in `$R/m-*/chains.json` and the vision crops.
7. **What spacing still gets wrong.** Each item below is measured or seen in `$R/m-spacing/` (overlay, crops,
   `work/gaps0.png` from `sp_gapm.py`).
   - **Straight chords under lettering are inferred, not printed dots:**
     - 53 px under "Malau" (2817,1646)-(2871,1643);
     - 40 px and 32 px under the large E and P;
     - 21.5 px under AURA-HŌTH (1634,1581)-(1654,1574), where the coast road joins the Tamaron stub;
     - 25.0 px at Rhup.
     The Zor Iket chord (about 27 px, near 1260,947) skips a few visible dots. The TASH chord (17 px, near 3617,1383)
     cuts the arc of the road.
   - **Junctions and towns.** Four junctions hidden under labels are inferred: (1654,1573)-(1634,1581),
     (3609,1382)-(3626,1385), (1338,1712)-(1343,1732) and (1435,1776)-(1456,1769). Two chain ends were pulled into a
     town under its label (Abila (1212,884) and Kardunash (1524,1820)). sp001 passes 9.0 px from the Bōlkhar ◉ without
     entering it (`$R/scripts/digest_via.py`).
   - **Chains are topological paths, not named roads.** sp001 runs from Drāmūz round Leponnia to Nub-Nefer through 44
     rings. At a three-way junction the third arm ends on the other chain's dot.
   - **Recall has two scriptable counters, and both read 0.** 775 gated dot candidates stay unchained (sampled ones
     are i-dots, periods and islets). `sp_eval.py` already writes the counters to `$R/m-spacing/work/eval.json`:
     - `unchained_runs_ge4` (runs of 4 or more unchained candidates at road pitch, 3.4-4.5 px apart): 0;
     - `reversals_over_130deg` (spikes in chain order): 0.
     Recomputed without touching the lab file: 0 and 0. The largest unchained run is 3 dots (one such run), and there
     are 30 two-dot runs. A run of 1-3 dots between labels would still be missed silently, so the counters bound recall
     only for runs of 4 or more. Evidence: `$R/plan/scripts/offset_recall.py` → `$R/plan/offset_recall.json`.
   - **Tuning and convention.** Thresholds were tuned on this one print. Chains pass through ring centres, so
     settlement vertices follow the ring-centre convention, which is still an open anchor ruling
     (`zoom-anchoring.md`, "The point convention must be ruled").
8. **All three tracers are deterministic on one machine.** Two consecutive runs of each pipeline wrote byte-identical
   `chains.json` files, equal to the files the vision judge reviewed. The spacing sha256 is `4491e9c3…e5d535`.
   - The test used the same venv (opencv 5.1.0, numpy 2.5.5, scipy 1.18.1). Determinism across decoder or library
     versions was not tested.
   - Evidence: `$R/digest/determinism.txt`, backups in `$R/digest/bak/`.
9. **The old data is not a usable reference.**
   - `traced-roads.json` has 46 bare polylines and 172 vertices, and is never fetched. Its vertices sit a median 83.2 px
     from the network (p90 600; 8% within 8 px). Traces 42-45 lie in the legend box (x 30-915, y 1730-2160), which holds
     0 vertices of any new chain set (`$R/digest/legend.txt`).
   - The Sun Road (`named-ways.json`, 28 vertices) lies a median 40.9 px from the spacing network when resampled every
     2 px (p90 157.1). Only 9.0% of it is within 6 px. Its eastern leg runs inland through Rubea, while the printed dots
     follow the coast.
   - Evidence: `$R/scripts/sp_eval.py`, `$R/scripts/digest_ways.py` → `$R/digest/ways.json`.

## The delivered road file (proposal)

10. **Path: overwrite `maps-site/data/traced-roads.json`.** This answers the filigree spec's open question 5
    (`docs/filigree/sheet-spec.md`, §16 open item 5).
    - That literal path is already named by "Living later · trace the rivers" (POLISH.md:1775, 1782) and the living
      reuse map (`docs/living/README.md`:468), so neither text goes stale.
    - The old file is never fetched (`maps-site/index.html`:4339-4356 boot list), so replacing it breaks no reader.
    - It stays under `maps-site/data/`, where keepPack precaches it.
    - **Size, re-measured on the proposed graph format** (finding 11, built in full). 81 nodes and 75 edges split at
      the via rings, with folded-name edge ids (0 duplicates), per-edge `conf`, 165 bridges listed (every step over
      6 px), `coast_road` pts, the `sun_road` and `east_west_road` edge lists and a full `_meta`:
      - Douglas-Peucker 0.5 px: 1164 edge vertices plus 84 coast pts, **37,473 B, or 11,575 B gzip**;
      - Douglas-Peucker 1.0 px: 844 edge vertices plus 58 coast pts, **32,058 B, or 9,767 B gzip**.
      The verifier's leaner approximation (no bridges, routes or `_meta`) gave 33,379 B and 8,736 B gzip. The earlier
      figure (1102 vertices, 17,621 B, 6,423 B gzip) measured a flat `{chains:[{id,cls,prov,conf,pts}]}` list of the 7
      chains, not this format, and is withdrawn as the file's size. Today's file is 3,054 B. The file is about 2.1
      times the flat list, because of node and edge objects, bridge lists and the coast pts carried twice.
    - Evidence: `$R/plan/scripts/graph_size.py` → `$R/plan/graph_size.json` (it reads `$R/plan/coast_cut.json`, so run
      `coast_cut.py` first); the flat list in `$R/scripts/digest_fmt.py` → `$R/digest/fmt.json`; the verifier's
      `$R/scripts/verify_fmtsize.py`.
11. **Format: a small road graph in atlas px, with per-edge provenance and confidence.**

    ```
    { "_meta": { "frame": "top-origin atlas px, continuous (index+0.5), 0..4390 x 0..2188",
                 "source": { "tiles": "maps-site/tiles/4", "tiles_sha256": "…" },
                 "tool": "tools/trace-roads.py", "tool_sha256": "…", "params": { … }, "counts": { … },
                 "crosscheck": { "matched_within3": 0.978, "morph_within3": 0.998 } },
      "nodes":  [ { "id": "r116", "name": "Rhup", "x": 1567.0, "y": 1540.02, "kind": "ring|double|junction|edge" } ],
      "edges":  [ { "id": "rhup~tamaron", "a": "r116", "b": "r119", "cls": "road", "prov": "trace",
                    "conf": 0.84, "pts": [[x,y], …],
                    "bridges": [[vertexIndex, lengthPx, "label|ring|gap"], …] } ],
      "routes": [ { "id": "coast_road", "edges": ["…"], "pts": [[x,y], …] },
                  { "id": "sun_road", "name": "Road that Walks with the Sun", "edges": ["…"] },
                  { "id": "east_west_road", "name": "The East-West Road", "edges": ["…"] } ] }
    ```

    - **Edges.** Split the spacing chains at ring nodes, giving settlement-to-settlement runs (the unit the vision judge
      counted).
    - **Edge ids.** An edge id is made of the folded names of its two end nodes, sorted and joined with `~`. Junction and
      map-edge nodes are named by coordinates rounded to 5 px. These ids survive re-runs, which `sp001`-style ids do not.
    - **Node ids** are census ring ids. That ties the network to the census rows.
    - **`conf`** is the observed dot-step share of the edge's length. Per chain today it runs from 0.758 (sp007) to
      0.922 (sp006). Every bridge longer than 6 px is listed with its length and cause. Its `vertexIndex` counts in
      the edge's written (simplified) `pts`, not in the raw chain.
    - **`routes.coast_road`: cut sp001 between the two §6.5 endpoints, never clip it by x.** Project (1216, 1453.5) and
      (1760, 1659) onto sp001 and keep the run between them, with the projected points as its first and last vertex.
      Measured: the cut falls in segment 124 (t 0.203, at 1216.07,1452.75, 0.75 px from the endpoint) and segment 296
      (t 0.671, at 1759.36,1660.04, 1.22 px). The run has 174 points and is 778.1 px long. It fits the 72 §6.5
      vertices with all 72 ≤6 px, median 0.43, p90 1.46, max 4.94, and no route point lies more than 5.27 px from the
      §6.5 line. The U09 probes read 0.88, 0.71, 0.46 and 0.35 px.
      - **Why not the x clip.** sp001 inside x 1216-1760 is two pieces: indices 0-67, from Drāmūz (1343.29,1731.95) to
        Āglaz's west edge (1216.06,1529.8), 316.1 px; and indices 125-296, from Epēshu's west edge to (1757.06,1658.62).
        §6.5 inks only the second ("the south road and Āglaz's approach … are left as printed"). A literal clip, or a
        join of the pieces, inks the forbidden western leg and adds a 76.8 px chord. U09's probes and the §6.5
        vertex fit both still pass on it (72/72 ≤6 px), so only the reverse check catches it: its points reach
        273.8 px from the §6.5 line (808 half-pixel samples over 6 px).
      - **Why not the ring nodes.** Cutting at the Epēshu ring (r101, index 137) and the Mago ring (r122, index 266)
        drops the west-edge stretch and the run south-east of Mago: only 56 of 72 vertices are ≤6 px, max 103.3.
      - Evidence: `$R/plan/scripts/coast_cut.py` → `$R/plan/coast_cut.json`.
12. **How each consumer reads it.**
    - **Atlas road layer.** Draw `edges` in the existing **pWay** pane. Never add a new pane: mobile UG7 and filigree
      `/hook/pre_filigree_panes` freeze the pane set. Use plain polylines, because the dots are dense and `crSpline` is
      not needed.
      - Load the file lazily when the layer is first toggled, not in the boot `Promise.all`. A boot fetch adds a request
        and data bytes on all five profiles, and makes every anchor unit whose before-capture predates it
        `capture_stale` (AN32; `docs/anchor/README.md`:574-591).
      - Use `bridges` to draw inferred stretches fainter, if wanted.
    - **The road layer's toggle.** The lazy load holds only if nothing turns the layer on at boot.
      - Register it as an indented sub-toggle of '≈ Ways & Waters', with an empty `L.layerGroup` filled by the first
        fetch on its own `overlayadd`. Give it the slot ' ◌ District borders' leaves in `WW_LABELS`
        (`maps-site/index.html`:1802).
      - Keep it **off by default** and out of `DEFAULT_ON` (1804-1807). `THEMES.whole` runs `DEFAULT_ON.forEach(layerOn)`
        (1809), so a default-on layer would be fetched on every fresh load and on every "whole chart" tap, and the lazy
        rule would fail. `THEMES.whole` turns it off, as it turns off District borders today.
      - `THEMES.roads` (1814-1817) may turn it on: that fetch is reader-initiated, not boot.
      - The master's round trip `coordWW` (4452-4472) restores it only if the reader had it on, as `_wwDistrictWasOn`
        does for District borders today.
      - The label is a new player-facing string (mobile UG9 lists it and runs the voice read). Use a plain one such as
        ' ⋯ Roads of the chart', never "traced" or "network".
      - Declare to mobile both the addition to the layers list and the District-borders removal (finding 14). The
        layers control is A-U8's "Layers of the chart", so its row keys change.
    - **Filigree U09** reads `routes.find(r=>r.id==='coast_road').pts` and writes `filigree-road.json {coast_road}`.
      The probes and two-run byte check in U09 apply unchanged.
    - **Anchor 1b does not read this file.** Its `--probe roads` chamfer metric scores printed dotted-road centroids
      (its own z5 detector) against the shipped polylines of `named-ways.json`, both ways, per footprint window and
      network-wide, "never the unloaded fragments of `traced-roads.json`". It writes `docs/anchor/measure/roads.json`
      keyed to the `named-ways.json` sha (`docs/anchor/plan/items.json`:508; `plan.md`:736-741, 805-806). Its hand-off
      (`plan.md`:1547) is that "Traced road network" re-scores its own trace with the same metric. Because the road
      item no longer rewrites `named-ways.json` itself (finding 15), it does this on a scratch copy of the tree whose
      `named-ways.json` carries the candidate Sun Road and East-West Road. Criterion 31 makes that an acceptance check.
      The earlier line "1b reads `edges[].pts`" was wrong.
    - **Anchor 6m.** The "road-data sha" is sha256 of `traced-roads.json` plus `named-ways.json`.
    - **Approach bearings** (`buildApprPolys`) take `edges` as `{pts, cls:'land'}`, never routes. By owner answer they
      move into Anchor 6's single re-cut (finding 30).
      - **Boot order.** `buildApprPolys` runs once at boot, from the `Promise.all` results, "before any gen"
        (`maps-site/index.html`:4371), and `cityApproaches` caches per anchor. A file loaded only when a layer is
        toggled cannot feed it. Feeding edges therefore needs `traced-roads.json` in the boot `Promise.all` (or another
        pre-gen fetch).
      - That puts the unit that feeds them in AN32's `code+fetch` byte-leaves class (request counts exactly +1 on all
        five profiles; data bytes about +37 KB raw, +11.6 KB gzip at DP 0.5). It makes every before-capture taken
        earlier `capture_stale`.
      - The lazy-load rule then holds for the road layer only until Anchor 6. From then on the layer reuses the
        boot-fetched data and needs no second fetch.
    - **Living** reads nodes and edges as route geometry. The river item tests its "≤20% within 6 px" rule against
      `edges[].pts`, and its reader must change from bare arrays to `edges`.
    - **Offline.** Regenerate with `node tools/build-offline-manifest.js --atlas`; `--check --atlas` must then exit 0.
13. **Commit the tracer and the census record.** The river item rebuilds from a committed road tracer
    (POLISH.md:1770-1786), and the inputs here live only in the scratchpad.
    - Port `sp_detect.py`, `sp_chain.py` and `sp_link.py` (367 lines) and `rings.py` as `tools/trace-roads.py`. Write
      the census ring table (id, x, y, kind, score, label read, source) to a committed JSON.
    - By owner answer the tracer is Python with a pinned requirements file (the venv here: opencv 5.1.0, numpy 2.5.5,
      scipy 1.18.1), and `--check` compares a fresh run with the committed data.
    - **The complete list of what a fresh run needs:**
      - the raster builder `stitch.py` (z4 tiles → the 4390×2188 `atlas.png`; every detector reads that file);
      - `sp_detect.py`, `sp_chain.py`, `sp_link.py` and `rings.py`;
      - `sp_detect.py`:56-62 loads `m-spacing/work/handdots.json` (5 groups, 88 hand-picked dots) unconditionally, only
        to print feature percentiles. Either commit that file beside the tool (it is in `docs/research/roads-lab/`) or
        drop the block. Dropping it is better: the block writes nothing;
      - `sp_solid.py` and the two counters of `sp_eval.py` (criterion 31 cites both);
      - the census detector chain that criterion 32's "ring detector run twice" depends on: `census_common.py` (the
        glyph model, with its calibrated radii and blur as literals), `census_detect.py`, and as provenance
        `census_cal.py` with its output `census/calibration.json`.
      - `census_cal.py` fits the glyphs to today's Settlements markers (`maps_markers.json`), which the census item
        then changes. So the committed tool keeps the calibrated constants frozen and never re-calibrates on a run.
      - `census_detect.py` also hard-codes the scratch path in `sys.path`, which the port must remove.

## District borders and the Sun Road (high unless marked)

14. **Retire the "District borders" layer. Keep its file and its pane.**
    - The layer draws 7 polygons with 60 vertices from `minor-regions.geojson`. Each feature's note says "Approximate
      trace of the atlas' dotted border", and canon says dotted lines are roads.
    - Measured against the network, the polygons do not follow the roads either. The median distance per polygon runs
      from 15.1 px (Lamor) to 103.2 px (Azrāken), and Sūs Gimilīn and Azrāken have 0% of their outline within 6 px. So a
      relabel as "roads" would draw wrong roads.
    - Remove the toggle and everything that only serves it, all in `maps-site/index.html`:
      - the `WW_LABELS` entry ' ◌ District borders' (1802) and the `DEFAULT_ON` comment that names it (1803);
      - `THEMES.whole`'s `layerOff(' ◌ District borders')` (1809). The road layer's `layerOff` replaces it
        (finding 12);
      - `openDistrict` and `buildDistricts` (2110-2142), which have no other caller;
      - the call `buildDistricts(res[14])` (4405), the comment and registration `overlays[' ◌ District borders']`
        (4412-4414), and the `districtBorders` branches and `_wwDistrictWasOn` in `coordWW` (4452-4464). The road
        layer's own opt-in flag takes the place of `_wwDistrictWasOn`.
    - **The boot fetch of `minor-regions.geojson` (4354, `res[14]`).** Once the layer is gone, `res[14]` has no reader
      in the app, so the item drops it.
      - To keep every index after it stable, put `Promise.resolve(null)` in the slot rather than deleting it. Otherwise
        the gazetteer moves from `res[15]` to `res[14]`.
      - Dropping the fetch moves request counts by −1 and data bytes by −4,312 B on all five profiles. Declare these
        as mobile leaves (AN32), since `code+fetch` expects +1.
      - Keeping the fetch is the alternative: it saves the declaration but costs a request with no reader.
    - Keep `minor-regions.geojson` itself and its offline-manifest row. Filigree reads it at bake time for the Sūs
      Gimīlīn outline (sheet-spec.md:1722, 2099). Keep the pDistrict pane and its CSS (UG7, pre_filigree_panes).
    - The '◆ Minor Regions' markers are a separate layer and stay.
    - Declare the layers-list change to mobile.
    - Evidence: `$R/scripts/digest_ways.py` → `$R/digest/ways.json`.
15. **Redraw the Sun Road from the network. Never snap it to anchors (AN21).**
    - The printed dotted road is one continuous chain, sp001. Its ring order runs Thalbaen, Tarap, Āglaz, Mīth, Lepon,
      Epēshu, Sokundo, Kanae, Rhup, Tamaron, Mago … Cyrikon … Nīs, Pontoron … Nub-Nefer. It starts 7.9 px from the Drāmūz
      ◉ and passes 9.0 px from Bōlkhar.
    - That matches the way's own note: Drāmūz to Cyrikon by Lepon, Epēshu, Tamaron and Bōlkhar, then the imperial
      extension to Nub-Nefer.
    - By owner answer the Sun Road is **one named way over the whole printed chain, Drāmūz to Nub-Nefer** (all 44 sp001
      edges). Its card notes where the original course ends (Cyrikon) and the imperial extension begins. The tool
      writes `named-ways.json` pts from `routes.sun_road`, so `openWay` and its card stay unchanged. The name and
      wikiSlug are kept, the note gains the two stretches, and "Trace approximate" is dropped from it.
    - **The rewrite of `named-ways.json` is itself an approach-bearing feed, so it moves into Anchor 6 with the
      bearings.** `named-ways.json` is boot-fetched (`res[13]`), and `buildApprPolys` takes every way as a `land`
      polyline (`maps-site/index.html`:2816-2826, 4371).
      - Replacing the Sun Road's 28 vertices with sp001 (DP 0.5 px, 632 vertices) changes the land bearings of 32 of
        133 non-ruin anchors. They include all three trio towns (Sokundo, Kanae and Tamaron), Epēshu and Drāmūz.
        Non-ruin anchors with any land approach go from 11 to 35. DP 1.0 gives the same 32.
      - The East-West Road redrawn over sp005 changes 3 more: Harney, Stony Ford and Zor Barāndo.
      - So writing either way before Anchor 6 re-cuts those town plans and the trio's `cityCanvasSha`. That is the
        same conflict with `trio_recut` that moved the bearings (finding 30).
      - The road item therefore ships the redrawn ways only as `routes.sun_road` and `routes.east_west_road` in
        `traced-roads.json`, and scores them on a scratch copy (finding 12, criterion 31). Anchor 6's re-cut writes
        them into `named-ways.json`.
      - `named-ways.json` then grows from 1,555 B to about 10.7 KB (4.0 KB gzip) at DP 0.5, or 7.4 KB (3.0 KB gzip)
        at DP 1.0. That is a boot data-bytes leaf of Anchor 6.
      - Evidence: `$R/plan/scripts/appr_sunroad.py` → `$R/plan/appr_sunroad.json`,
        `$R/plan/scripts/appr_eastwest.py` → `$R/plan/appr_eastwest.json` (both replicate `segCircleHits`,
        `mergeAngles` and `cityApproaches`), and `$R/plan/graph_size.json` `named_ways`.
    - Evidence: `$R/scripts/digest_via.py` → `$R/digest/via.json`.
16. **East-West Road audit: it does not follow a river.** Only 0.9% of its 2 px samples lie within 3 px of long solid
    ink (components over 45 px at gray < 110). It sits a median 17.5 px from the dotted network, and the nearest printed
    road is sp005 (Summarch > Stony Ford > Harney > Zor Barāndo). Redraw it as route `east_west_road` over sp005 edges.
    Record the audit in the road item's `_meta`. Its `named-ways.json` pts are rewritten in Anchor 6 with the Sun
    Road's (finding 15). Evidence: `$R/scripts/digest_ways.py`.

## Census (high unless marked)

17. **162 rings, 16 of them double. No legend badges exist on this print.**
    - Recall: an independent circle test re-finds 146/146 plain and 15/16 double rings. The miss is Men-Nehet, crossed
      by a river. All 87 extra hits and 14 round holes were letters or islets by eye.
    - A morphological search for filled dark discs of 9 px and up found only letters and double rings, so 0 badges were
      excluded.
    - Evidence: `$R/scripts/census_detect.py`, `census_exhaust.py`, `census_holes.py`, `census_discs.py`,
      `$R/census/census.json`.
18. **The print has 16 ◉, not 15.** The 16th is Drāmūz (r152, 1335.45,1732.74). Its anchor sits on it (1.15 px). Its
    marker is 37.25 px south in open water and carries no `mag` flag (`maps_markers.json`: 15 `mag` markers).
    - Fix: set `mag:true` and the CLAUDE.md count to 16.
    - The marker's position is already Anchor 3's ("keep anchor, fix the marker", R21).
    - Evidence: `$R/census/census.json` anchor_only_rings; `$R/scripts/digest_lep.py`; `$R/digest/anchor_only_sheet.png`.
19. **Towns to add.** 18 printed towns have no marker, anchor or gazetteer row (`$R/scripts/digest_names.py` →
    `$R/digest/names.json`).
    - All labels were read by eye as legible single-ring settlements (`$R/labels/`, `$R/m-labels/`,
      `$R/census/crops/`).
    - No town has a wiki page of its own. "Wiki mention" means the name occurs in a page's text
      (`$R/scripts/digest_wiki.py` over `$R/dl/wiki/contentIndex.json`; base https://princexizor.ddns.net/).
    - "Road" names the spacing chain through the ring.

| label (as printed) | ring | x, y | road | wiki mention |
|---|---|---|---|---|
| Ernbury | r009 | 2631.01, 329.01 | sp006 | Locations/Mountains-and-Hills/Mountain-Wall |
| Herītor | r029 | 968.92, 667.05 | — | Locations/Regions/Rhusagos/Sargāzat; …/Governments/Patrin-Empire |
| Ūgdon | r028 | 1064.96, 647.01 | — | — |
| Mūmakon | r040 | 890.03, 736.04 | — | — (held today by the misplaced Paril marker; see 21) |
| Tōron | r046 | 1013.88, 778.04 | — | — |
| Hauk | r073 | 3390.04, 1142.05 | — | — |
| Tolēmi | r077 | 2284.01, 1187.00 | — | — |
| Therel | r079 | 3794.98, 1222.05 | sp001 | — |
| Nīs | r100 | 3664.99, 1409.92 | sp001 | — |
| Rhelbe | r102 | 3103.00, 1418.03 | sp001 | — |
| Guzhub | r106 | 2670.01, 1439.01 | — | — |
| Tasta | r125 | 2790.98, 1614.03 | sp001 | — |
| Nhandar | r128 | 2877.00, 1621.99 | sp001 | — (distinct from Nhandar Khezīn) |
| Hemer | r136 | 2476.03, 1642.00 | sp001 | — |
| Krot | r145 | 2632.99, 1697.09 | sp001 | — (POLISH's "Kroton" is "Krot" plus the ring; `$R/digest/krot.png`) |
| Auloron | r153 | 2675.99, 1742.95 | sp001 | — |
| Mānūs | r154 | 2734.99, 1742.98 | sp001 | …/Wars-and-Battles/War-of-the-Patrons; …/Governments/Patrin-Empire |
| Rābamīth | r161 | 1373.07, 1881.95 | sp007 | — |

20. **Marker rows for the 16 towns that have an anchor but no marker.** The census supplies each ring:
    - Sokundo r110 (1478.00,1450.01), Kanae r111 (1522.98,1490.02), Mīth r113 (1164.01,1510.97), Aldorūs r114
      (1447.00,1527.01);
    - Rhup r116 (1567.00,1540.02), Rēketis r118 (1280.01,1551.01), Āglaz r120 (1234.99,1555.98), Mago r122
      (1689.99,1583.00);
    - Pharzeban r127 (1306.00,1620.99), Perōna r130 (1648.00,1632.00), Sardil r135 (1483.01,1637.00), Tarap r141
      (1249.00,1671.99);
    - Thalbaen r146 (1274.99,1703.99), Medem r148 (1396.01,1712.00), Kardunash r159 (1524.00,1820.00), Shengo r157
      (1418.94,1779.03).

    On the contact sheet, 15 printed labels match the anchor name. **Mīth does not**: the print reads "Mīth Mīrdak", but
    the anchor and the sim (`index.html`:8194) say "Mīth Mirdānak". By owner answer the print wins: the marker row is
    added as "Mīth Mīrdak", and the existing records are renamed (finding 22). Evidence:
    `$R/scripts/digest_sheet.py` → `$R/digest/anchor_only_sheet.png`, `$R/digest/mith2.png`.
21. **Existing records that move to their own ring.** Except Paga, these are Anchor 3c's census rows (POLISH.md:1068:
    Shengo plus the six trace records), with coordinates now measured.
    - **Pish is settled.** Its marker and anchor (864,750) sit on the "Mūmakon" lettering. The only printed "Pish" label
      belongs to ring r042 (1073.02,752.01), 209 px east, separate from Atauk above it. Move both records there, keeping
      the name. Evidence: `$R/digest/mumakon.png`, `$R/census/crops/r042.png`.
    - **Paril.** The marker and anchor (889,736) sit 1.0 px from Mūmakon's ring r040, which is the wrong town. Paril's
      own ring is r039 (846.08,732.00). The label reading on a de-rotated zoom finds no macron, so the spelling is
      "Paril", not POLISH's "Parli" (`$R/m-labels/paril_rot.png`).
    - **Ītor Hāspira** → r026 (659.97,633.97). **Pomos** → r038 (514.11,717.90). **Ishin** → r030 (947.08,676.97). Ishin's
      nearest ring, r046, is Tōron.
    - **Shengo.** The anchor moves to r157 (1418.94,1779.03), 55.7 px away, and a marker is added (finding 20).
    - **Paga is Anchor 3's, not a census row.** Its ring is r049 (2074.04,809.03), 15.3 px from the marker, with
      "Paga" printed directly below. The census confirms the ring the anchor table asked for
      (`docs/anchor/anchor-correction-table.json`, Paga verdict basis). It is no longer an open owner call: AN5
      (`docs/anchor/plan/rulings.json`) and `plan.md`:865 assign "Paga's anchor and marker re-snapped to the printed ○
      near (2074,809)" to Anchor 3, and POLISH's Anchor 3 item lists Paga among its own moves (A3-U1 writes the Drāmūz
      and Paga markers). The census item must not write either Paga row, or two items would write the marker.
    - **Ūmak-nūs-Ion is deleted, not moved** (owner answer). It is a duplicate on Iimak-nūs-Ion's lettering. Its marker
      and its anchor are removed, and Iimak-nūs-Ion (r010) stays.
22. **Doubtful names. No label was unreadable: 24 of 24 orphan labels are legible.** The owner has ruled on the three
    that needed a ruling.
    - "Ilongazoro" (r037, matched): the print shows "Ilongazor" followed directly by its ring, so the marker name had
      absorbed the ring as a letter (`$R/digest/mumakon.png`). **Renamed to "Ilongazor"** (owner).
    - "Mīth Mirdānak" against the printed "Mīth Mīrdak" (finding 20). **Renamed to "Mīth Mīrdak"** (owner).
    - "Ūmak-nūs-Ion" (1126,323) sits on the lettering of Iimak-nūs-Ion, whose marker already holds r010
      (1165.93,335.96). **Deleted as a duplicate** (owner).
    - "Paril" against "Parīl": the census note wrote a macron, and the later reading step on a de-rotated zoom found none.
    - **Where the renames and the deletion land.**
      - Today "Mīth Mirdānak" is in `city-anchors.json`, `city-traits.json`, `gazetteer.json` and `index.html`:8194;
        "Ilongazoro" and "Ūmak-nūs-Ion" are in `maps_markers.json`, `city-anchors.json` and `gazetteer.json`.
      - Markers and anchors are matched by folded name (`cityAnchorKey`), so a rename must change marker, anchor and
        trait key together. A marker renamed without its anchor loses its plan and card enrichment until the anchor
        follows.
      - That is Anchor 3c's unit (A3c-U1 writes `maps_markers.json`, `city-anchors.json`, `aliases.json`, gazetteer
        and manifest), not the census item, which never writes `city-anchors.json`. A3c-U1's file list lacks
        `city-traits.json`, so the plan adds it. The new Mīth marker is added under the new name in the same unit, or
        the census item adds it only once the anchor is renamed.
      - The atlas plan is seeded by name (`genCityCanvas`: `xmur3(name)`, `maps-site/index.html`:2858). So both
        renames change those two towns' plan shas, and the deletion removes a town. Anchor 3c's town-set re-derivation
        (AN33, `town-set@3c.json`) must list renamed and removed names beside the added ones. Anchor 1a, running now,
        measures today's names.
      - **The sim rename** (`index.html`:8194) is an edit to the sim's file. It draws no RNG differently, because the
        name is given and not drawn (`index.html`:1534). But the pinned epeshu fingerprint record keys settlements and
        caravan routes by name (`tools/mobile-capture.js`:209-216: `id: s.id != null ? s.id : s.name`, and sim
        settlements carry no `id`), and its chronicle lines are text. So the record changes in strings, not in numbers.
        The sim rename is its own sim-surface change: the app_sha trigger rebases both mobile surfaces, and every
        fingerprint pin is re-taken on the same commit. No atlas item writes `index.html`.
23. **The 46 unfound points (9 markers, 37 anchors).** Evidence: `$R/census/census.json` unfound;
    `docs/anchor/anchor-correction-table.json`; `docs/anchor/anchors-off-print.json`.
    - **28 anchors already owned by Anchor 3** ("move" verdicts): the anchor sits on its label and the same-name marker
      is on the ring.
      - Clickerhall-by-Goblin-Hole, Ion Ephel, Stony Ford, Harney, Bash Phaug, Damoklir, Lendānak.
      - Zhomphek, Permūr, Dargan, Aldrakhar, Līrider Hana, Hemdok Laego, Iet Ford.
      - Bash Dargis, Ghōdar, Lek Zagrok, Hordon Mopher, Leprekhōr, Philider, Zōr Iket.
      - Bēgroth Amar, Gehon Iepīr, Gehon Or, Pontoron, Gakapē, Sūl, Līrider.
    - **Also Anchor 3's:** the Paga anchor and the Paga marker (AN5, `plan.md`:865; finding 21) and the Drāmūz marker
      (keep the anchor, fix the marker). With the 28 move anchors that makes **31 of the 46 points Anchor 3's**.
      Hordon's anchor on Maeges' ring r151 is likewise an Anchor 3 move: Hordon's ◉ is r143 (1124.06,1688.02). It is
      not among the 46, because it sits on a ring, though the wrong one.
    - **11 points are Anchor 3c census rows:** Pomos, Ishin, Pish and Ītor Hāspira (marker and anchor each, 8), the
      Ūmak-nūs-Ion marker and anchor (2, now deleted by owner answer, not moved) and the Shengo anchor (1).
    - **4 points are not census work:** Sjefenhold and Kolens, marker and anchor each, on blank paper at the top edge.
      The nearest rings are 490 and 385 px away. Sjefenhold is off-dot on purpose; Kolens is an owner call
      (`zoom-anchoring.md`).
    - 31 + 11 + 4 = 46. The earlier split (12 census rows, counting the Paga marker) was wrong. Evidence:
      `$R/scripts/verify23.py` (46 unfound, 37 anchors and 9 markers, 28 move verdicts).
24. **Census towns stay out of the sim.** The DEM window holds 13 settlement markers and 29 anchors. Ten window names
    are absent from the sim's 19 hard-coded settlements. Adding any of them to `buildEpeshuMapData` would change the
    pinned epeshu fingerprint and break ST1. Map them through "Sim ↔ atlas continuity" instead. Under B-50, the sim's
    Shengo sits 54.3 px from its anchor and Rhup 17.5 px. Evidence: `$R/scripts/consumers_window.py`. The one sim edit
    the owner did order, the Mīth rename, is a string change to the pinned record (finding 22).

## What each track must re-take (from the consumer inventory)

25. **Mobile.**
    - Road JSON, census rows, gazetteer and manifest are data-only. They do not fire the app_sha trigger
      (`.claude/workflows/mobile-build.js`:89), so the central session sets `ref_stale:true` in `docs/mobile/state.json`
      or re-takes the reference, and notes it (`docs/anchor/README.md`:756).
    - The layer code and the District-borders toggle removal are edits to `maps-site/index.html`, so the reference
      rebases automatically (mobile-build.js:596-598). The layers-list change is two rows: the road layer is added
      (a new player-facing label, UG9) and District borders is removed. If the `minor-regions.geojson` boot fetch is
      dropped, request counts fall by one (finding 14). Declare all of these.
    - "Traced road network" may run only while no mobile atlas unit holds `maps-site/index.html`
      (`docs/mobile/README.md`:102). No pane is added (UG7).
26. **Anchor.**
    - Rewriting the Sun Road pts changes the `named-ways.json` sha recorded in `docs/anchor/measure/roads.json`. That
      makes Anchor 1b's output and `measure/expected/A1b-U1.json` stale (write_vs_expected): re-run `--probe roads`. Land
      roads after Anchor 1b, so 1b records the old baseline (31.3 px median, `zoom-anchoring.md`). With the rewrite now
      in Anchor 6 (finding 15), that re-run belongs to Anchor 6, and "Traced road network" leaves `named-ways.json` and
      1b's output untouched. It runs 1b's metric only on a scratch copy (criterion 31).
    - **Anchor 6 grows.** Taking approach bearings and the named-ways rewrite into the single re-cut changes Anchor 6's
      contract:
      - plan shas beyond the trio change: about 60 towns fed from the network (finding 30), against today's "no other
        plan-shas … change" (POLISH Anchor 6 Done-when, `units.json` A6-U1);
      - A6-U1 needs `named-ways.json` in its files;
      - the `traced-roads.json` boot fetch moves A6-U1 from byte-leaves class `data` to `code+fetch` (finding 12).
      The Anchor 6 prediction must predict every changed plan sha, not just the trio's.
    - A road-data change after `measure/pre-anchor6/g0-3.json` sets prediction_stale: re-run Anchor 6m
      (`docs/anchor/README.md`:366-378).
    - Census rows feed Anchor 3c (`tools/anchor-rings.js --include census`). AN33 derives the town counts, and 3c lists
      every added name with its plan sha and freezes `samples.json` once. The owner's two renames and one deletion also
      land there (finding 22), so 3c lists renamed and removed names as well.
    - A boot-fetched road file would make before-captures `capture_stale` (AN32). A lazy load avoids that until
      Anchor 6, which takes the boot fetch with the bearings (finding 12).
27. **Filigree.**
    - R11 and S-s10-02 detect both items by exact title (filigree-3-build.js:320, 341), so neither title may change.
    - U09 reads the road file (finding 12). S-s10-03 forbids the old Sun Road trace and the old chains, and the network
      is neither.
    - S-s10-08 reads places at bake time, so a census edit after slice B has baked makes `filigree-labels.json` and
      `filigree-names.json` stale: re-bake.
    - The road item must not edit `docs/filigree/**` (the spec is sha-pinned). The answer to open question 5 travels
      in the road item's POLISH text.
    - The new file is not in keepPack's toggle-off skip list (S-s04-37), and correctly so, because it is not a filigree
      file.
28. **Living.**
    - Living 1 waits for "Traced road network" and "Sim ↔ atlas continuity" (POLISH.md:1607;
      `tools/living-drift.js`:292). L0 and the views freeze once, afterwards.
    - "Mobile later · census pin names" holds Living 1 and Living 3 while it is open (`docs/living/README.md`:99).
    - Keeping the `traced-roads.json` path keeps the reuse-map literal valid.
29. **Street and sim.** Nothing goes stale from the roads or the census rows. The atlas never writes `index.html`
    (ST1), the sim reads no atlas roads (`index.html`:1668-1706 genRoads is its own A*), and the epeshu and tamar1374
    `simDays(400)` fingerprints stay pinned, because census towns stay out of `buildEpeshuMapData` (finding 24). The
    exception is the owner's Mīth rename in the sim's town list. It changes no number, but it changes the epeshu
    record's name strings, so its pins are re-taken on that commit (finding 22). The tamar1374 seed is procedural and
    unaffected.
30. **Approach bearings are the expensive part.**
    - Today 13 of 138 anchors get land approaches. Fed from the spacing network at today's anchor positions, 60 of 133
      non-ruin anchors would. The figure is 57 for matched and for morph.
    - All three trio towns have network crossings: Sokundo 2, Kanae 2, Tamaron 2 (raw circle crossings, before the
      0.25 rad merge).
    - So every crossed town's plan sha changes, and the trio's `cityCanvasSha` changes before Anchor 6. That is against
      owner answer `trio_recut` and Anchor 9's "the Anchor 6 re-cut is the only cityCanvasSha change"
      (POLISH.md:1462-1463).
    - **Settled by owner answer: approach bearings move into Anchor 6's single re-cut**, so "Traced road network" no
      longer feeds them. Two consequences follow. The boot fetch the feed needs belongs to Anchor 6 (finding 12). The
      `named-ways.json` rewrite moves too, because it feeds the same bearings: 32 anchors including the trio for the
      Sun Road alone (finding 15).
    - Evidence: `$R/scripts/digest_appr.py` → `$R/digest/appr.json`, `$R/scripts/trio_coast_hits.py`.

## Acceptance criteria (scriptable)

31. **"Traced road network".** Each check reads committed files only. The measured value for the spacing method is in
    brackets.
    - **Determinism.** The tracer run twice gives byte-identical `traced-roads.json` [2/2 identical]. `--check` exits 0
      when the committed file equals a fresh run, and `_meta` records the tiles sha256 and the tool sha256.
    - **Frame.** Every vertex is within 0..4390 × 0..2188 [0 out of frame]. No vertex lies in the legend box x 30-915,
      y 1730-2160 [0]. None of the old traces 42-45 survive.
    - **`coast_road`.** At least 10 vertices. The U09 probes are each ≤6 px [0.88, 0.71, 0.46, 0.35 on the endpoint
      cut]. At least 70 of the 72 §6.5 vertices are ≤6 px [72, max 4.94]. No listed bridge on the route exceeds 30 px
      [longest 25.0, at Rhup]. The bound is on bridges, not on vertex steps, because simplification legitimately
      lengthens straight steps.
      - **Extraction (catches an x clip or a join).** The first and last vertices are each ≤2 px from (1216, 1453.5)
        and (1760, 1659) [0.75, 1.22]. Every route point, sampled every 0.5 px, is ≤6 px from the §6.5 polyline
        [max 5.27; an x clip reaches 273.8].
    - **Observed share.** At least 80% of edge length is dot-to-dot steps [84.4%]. Every bridge over 6 px is listed in
      `bridges`, and none exceeds 60 px [max 53].
    - **Solid lines.** At most 2.0% of edge length lies over ink components longer than 45 px, with no single run over
      10 px [0.9%, 7.1 px] (the `sp_solid.py` probe, committed).
    - **Coverage floors.** At least 2300 dots [2381]; at least 75 census rings are nodes [79 within 6 px]; every edge id
      is unique and stable across two runs [75 edges, 0 duplicates].
    - **Recall (scriptable).** `unchained_runs_ge4` = 0 and `reversals_over_130deg` = 0, as the committed tool's
      `--eval` writes them [0, 0]. This replaces the unrecorded vision call of finding 4.
    - **Named ways, scored against evidence the tracer did not make.** "The Sun Road lies a median ≤2 px from
      `routes.sun_road`" is dropped: the tool writes one from the other, so it is true by construction. Instead:
      - **Anchor 1b's metric** (`plan.md`:1547 hand-off). On a scratch copy of the tree whose `named-ways.json` carries
        `routes.sun_road` and `routes.east_west_road` as pts, `node tools/anchor-measure.js --probe roads` writes the
        chamfer both ways and the Sun Road offset against 1b's own z5 dot centroids. The road item records both runs:
        1b's baseline on the shipped file and the candidate. Pass: Sun Road offset median ≤3 px, against 31.3 px
        (1b's baseline, gap-print:vop-01). Art→print p95 ≤10 px. The candidate is no worse than the baseline in either
        direction, per footprint window and network-wide.
      - **Stand-in measured now with the two independent tracers' dots** (the matched and morph detectors), art→print
        every 2 px: the candidate gives median 1.45 / 1.44 px, p95 7.30 / 7.02, with 86.7% / 86.3% of samples
        within 3 px. Today's way gives median 40.85 / 41.03 px, with 3.0% / 2.2% within 3 px. The p95 tail is the
        chords under lettering (finding 7).
      - **The hand vertices.** The candidate's coastal stretch holds all 72 §6.5 vertices ≤6 px [72, median 0.45, max
        4.94; today's way 17 of 72, median 18.13].
      - **Towns from the way's note.** Lepon, Epēshu, Tamaron and Cyrikon ring centres are each ≤3 px from the route
        [0.16, 0.17, 0.29, 0.15]. Drāmūz is ≤10 px [7.8: the chain starts at the ring's edge; today's way misses
        Cyrikon by 186.0 px].
      - The route is one way over all 44 sp001 edges (owner answer). Its note names Cyrikon as the end of the original
        course.
      - Evidence: `$R/plan/scripts/sunroad_indep.py` → `$R/plan/sunroad_indep.json`.
    - The East-West Road audit is in `_meta`.
    - **Scope.** `named-ways.json` and `docs/anchor/measure/roads.json` are byte-identical: the ways are rewritten in
      Anchor 6 (finding 15). The boot `Promise.all` does not fetch `traced-roads.json`, and `buildApprPolys` is
      unchanged. Every plan sha and the trio's `cityCanvasSha` are unchanged.
    - **Mechanics.** `pre_filigree_panes` and UG7 are unchanged (no `createPane`). `build-offline-manifest.js --check
      --atlas` exits 0. The District-borders toggle, `buildDistricts` and `openDistrict` are gone (0 hits for
      `District borders` in `maps-site/index.html`), and `minor-regions.geojson` is byte-identical. The road toggle is
      in `WW_LABELS`, absent from `DEFAULT_ON`, and turned off by `THEMES.whole`. A fresh load and a "whole chart" tap
      make 0 requests for `traced-roads.json`; the first toggle makes exactly 1.
32. **"Census second pass".**
    - **Ring claims.** Every one of the 162 census rings is claimed by exactly one Settlements marker within 3 px of the
      ring centre (`census.json` x,y), except the ruled r104 Lepon/Lepon the Old alias. Today 138 rings match within
      12 px and 24 are orphans. r049 (Paga) and r152 (Drāmūz) count once Anchor 3 has moved their markers.
    - **New towns.** The 18 names in finding 19 exist with `minor:true`, each spelled as printed (fold-unique) and on its
      ring ≤3 px.
    - **New and moved rows use Anchor 1b's measured convention point for their glyph** (AN4), never raw census x,y
      (finding 1: data sits about ring −(1,0) for markers and ring −(1,1) for anchors). The 3 px bounds below do not
      catch a 1 px convention slip, so the item checks it directly: each written row is ≤0.5 px from its convention
      point.
    - **Majors.** There are 16 `mag` markers, and every double ring is claimed by one. Today there are 15. "Each ≤3 px
      from a double ring" holds for Drāmūz only after Anchor 3 moves its marker. If the census lands first, Drāmūz is
      listed as excepted until Anchor 3 is checked, and the census item sets only `mag:true`, never its x,y.
    - **Moved records.** Pish ≤3 px from r042, Paril from r039, Ītor Hāspira from r026, Pomos from r038, Ishin from
      r030. The Paga rows are Anchor 3's (finding 21) and are not written by this item: Paga's marker is checked ≤3 px
      from r049 only once Anchor 3 is checked. No marker lies within 3 px of a ring other than its own.
    - **Owner answers applied.** 0 rows named "Mīth Mirdānak", "Ilongazoro" or "Ūmak-nūs-Ion" remain in
      `maps_markers.json`, `city-anchors.json`, `city-traits.json` and `gazetteer.json`. "Mīth Mīrdak" and "Ilongazor"
      exist once each, and Iimak-nūs-Ion still holds r010. The anchor and trait side lands in Anchor 3c (finding 22),
      so these checks are scored after it.
    - **Every Settlements marker** has a ring within 3 px, except Sjefenhold and Kolens, plus Paga and Drāmūz until
      Anchor 3 is checked.
    - **Records.** The census table is committed and lists each ring's id, x, y, kind, printed label and source. Badges
      excluded = 0 is recorded. `build-gazetteer.js` has been re-run, and a second run gives no diff. The manifest
      `--check` passes.
    - **Determinism.** The ring detector run twice gives byte-identical output.
    - **Scope.** No change to `city-anchors.json`: Anchor 3c writes the anchors.

## Owner answers (2026-12-27)

Quoted from `docs/research/roads-and-census.owner.json` ("answered": "2026-12-27"). These are final.

> Owner answers to the roads-and-census digest's open questions. 'approach_bearings' is settled by the earlier anchor
> answer trio_recut = 'Yes, after the table map' (docs/anchor/owner-answers.json), so it was not asked again.

| question | answer | meaning (quoted) | applied in |
|---|---|---|---|
| spellings (old questions 2, 3) | "Follow the print" | "Rename Mīth Mirdānak to Mīth Mīrdak and Ilongazoro to Ilongazor everywhere: atlas markers, city-anchors, the sim's town list, gazetteer." | findings 20, 22, 24; criterion 32 |
| umak_nus_ion (old question 4) | "Delete it" | "Ūmak-nūs-Ion is a duplicate on Iimak-nūs-Ion's lettering; remove its marker and anchor; Iimak-nūs-Ion stays." | findings 21-23; criterion 32 |
| sun_road (old question 5) | "One road, two stretches" | "One named way over the whole printed chain from Drāmūz to Nub-Nefer; its card notes where the original course ends (Cyrikon) and the imperial extension begins." | finding 15; criterion 31 |
| tracer_tool (old question 6) | "Python, pinned" | "Commit the tracer under tools/ as Python with a pinned requirements file; its --check compares a fresh run with the committed data." | finding 13; criterion 31 |
| approach_bearings (old question 1) | "In Anchor 6's single re-cut" | "Feeding approach bearings from the traced roads re-cuts town plans and the trio's cityCanvasSha, so it moves into Anchor 6's one re-cut, after the table map (owner answer trio_recut)." | findings 12, 15, 26, 30 |

What the answers imply, measured or read here:
- **Approach bearings in Anchor 6** brings their boot fetch into Anchor 6 (`code+fetch`, `capture_stale`; finding 12).
  It also brings the `named-ways.json` rewrite, which feeds the same bearings (finding 15).
- **The renames** re-seed two town plans (`xmur3(name)`) and must land with their anchors and traits in Anchor 3c. The
  sim's rename is a sim-surface change to the pinned fingerprint record's strings (finding 22).
- **The deletion** removes one name from the town set. Anchor 3c's AN33 re-derivation lists it.

## Owner questions (evidence cannot decide)

None of the six remain open. One consequence of the answers should be confirmed by the planning step, not decided
silently:

1. **The `named-ways.json` rewrite of the Sun Road and the East-West Road moves into Anchor 6 with the bearings.**
   Evidence: 32 + 3 anchors, the trio among them, change their land bearings (finding 15). The road item still
   delivers the redrawn ways as routes and scores them (criterion 31). The answer `approach_bearings` covers this by
   its own reasoning ("re-cuts town plans and the trio's cityCanvasSha"). It moves POLISH's "snap the named ways to
   them" from the road item to Anchor 6.
