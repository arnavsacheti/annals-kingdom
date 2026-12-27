# Roads and census: the dotted network and the orphan rings

Measured 2026-12-27 for the two POLISH items **"Traced road network (USER FLAG)"** and **"Census second pass — orphan ○
dots & unmarkered towns"**. Every number below was measured on `atlas.png`, the z4 tiles stitched and cropped to
4390×2188. It was not estimated. Three road tracers were built independently. Each was judged by eye on four 600×600
crops (12 crops in all). The census used a calibrated ring detector with an independent recall check, and every orphan
ring's label was read by eye.

- `$R` below stands for `/tmp/claude-0/s/848456082722/scratchpad/roads`. It is a session scratchpad and is not
  reachable from a fresh session, so the items must commit what they rely on (finding 13).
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

4. **None of the three methods put a chain on a river, on lettering or on hatching.** Across all 12 crops the vision
   judge counted 0 chains on rivers, 0 on text, 0 on hatching and 0 missed road runs for every method. The methods
   differ in fragmentation. The same 18 settlement-to-settlement runs in Leponnia are covered by 16 morph chains, 6
   matched chains and 3 spacing chains. Evidence: the vision judgement over
   `$R/m-{matched,morph,spacing}/crop-*.png`, listed with `$R/scripts/eyejudge_list.py`, zooms in `$R/eyejudge/`.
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
   - **Recall is judged by eye only.** 775 dot-like candidates stay unchained (sampled ones are i-dots, periods and
     islets). An isolated run of 1-3 dots between labels would be missed silently.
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
    - It stays under `maps-site/data/`, where keepPack precaches it. Size, measured: 2465 raw vertices. After
      Douglas-Peucker at 0.5 px it is 1102 vertices, 17,621 B, or 6,423 B gzip. At 1.0 px it is 759 vertices, 12,264 B.
      Today's file is 3,054 B. Evidence: `$R/scripts/digest_fmt.py` → `$R/digest/fmt.json`.
11. **Format: a small road graph in atlas px, with per-edge provenance and confidence.**

    ```
    { "_meta": { "frame": "top-origin atlas px, continuous (index+0.5), 0..4390 x 0..2188",
                 "source": { "tiles": "maps-site/tiles/4", "tiles_sha256": "…" },
                 "tool": "tools/trace-roads.*", "tool_sha256": "…", "params": { … }, "counts": { … },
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
      0.922 (sp006). Every bridge longer than 6 px is listed with its length and cause.
    - **`routes`.** `coast_road` holds explicit `pts`: sp001 clipped to x 1216-1760. Its measured fit to the §6.5
      vertices is median 0.54 px and max 4.95.
12. **How each consumer reads it.**
    - **Atlas road layer.** Draw `edges` in the existing **pWay** pane. Never add a new pane: mobile UG7 and filigree
      `/hook/pre_filigree_panes` freeze the pane set. Use plain polylines, because the dots are dense and `crSpline` is
      not needed.
      - Load the file lazily when the layer is first toggled, not in the boot `Promise.all`. A boot fetch adds a request
        and data bytes on all five profiles, and makes every anchor unit whose before-capture predates it
        `capture_stale` (AN32; `docs/anchor/README.md`:574-591).
      - Use `bridges` to draw inferred stretches fainter, if wanted.
    - **Filigree U09** reads `routes.find(r=>r.id==='coast_road').pts` and writes `filigree-road.json {coast_road}`.
      The probes and two-run byte check in U09 apply unchanged.
    - **Anchor 1b** (`--probe roads`) reads the `edges[].pts` polylines.
    - **Anchor 6m.** The "road-data sha" is sha256 of `traced-roads.json` plus `named-ways.json`.
    - **Approach bearings** (`buildApprPolys`) take `edges` as `{pts, cls:'land'}`, never routes. Timing is owner
      question 1.
    - **Living** reads nodes and edges as route geometry. The river item tests its "≤20% within 6 px" rule against
      `edges[].pts`, and its reader must change from bare arrays to `edges`.
    - **Offline.** Regenerate with `node tools/build-offline-manifest.js --atlas`; `--check --atlas` must then exit 0.
13. **Commit the tracer and the census record.** The river item rebuilds from a committed road tracer
    (POLISH.md:1770-1786), and the inputs here live only in the scratchpad.
    - Port `sp_detect.py`, `sp_chain.py` and `sp_link.py` (367 lines) and `rings.py` as `tools/trace-roads.*`. Write the
      census ring table (id, x, y, kind, score, label read, source) to a committed JSON.
    - The repo's tools are dependency-free Node, and the tracer needs a JPEG decode and OpenCV-class morphology. The
      language is a project call (owner question 6).

## District borders and the Sun Road (high unless marked)

14. **Retire the "District borders" layer. Keep its file and its pane.**
    - The layer draws 7 polygons with 60 vertices from `minor-regions.geojson`. Each feature's note says "Approximate
      trace of the atlas' dotted border", and canon says dotted lines are roads.
    - Measured against the network, the polygons do not follow the roads either. The median distance per polygon runs
      from 15.1 px (Lamor) to 103.2 px (Azrāken), and Sūs Gimilīn and Azrāken have 0% of their outline within 6 px. So a
      relabel as "roads" would draw wrong roads.
    - Remove the toggle (WW_LABELS ' ◌ District borders', `maps-site/index.html`:1802, 4405, 4414). Keep
      `minor-regions.geojson`, which filigree reads for the Sūs Gimīlīn outline (sheet-spec.md:1722, 2099), and keep the
      pDistrict pane (UG7, pre_filigree_panes).
    - The '◆ Minor Regions' markers are a separate layer and stay.
    - Declare the layers-list change to mobile.
    - Evidence: `$R/scripts/digest_ways.py` → `$R/digest/ways.json`.
15. **Redraw the Sun Road from the network. Never snap it to anchors (AN21).**
    - The printed dotted road is one continuous chain, sp001. Its ring order runs Thalbaen, Tarap, Āglaz, Mīth, Lepon,
      Epēshu, Sokundo, Kanae, Rhup, Tamaron, Mago … Cyrikon … Nīs, Pontoron … Nub-Nefer. It starts 7.9 px from the Drāmūz
      ◉ and passes 9.0 px from Bōlkhar.
    - That matches the way's own note: Drāmūz to Cyrikon by Lepon, Epēshu, Tamaron and Bōlkhar, then the imperial
      extension to Nub-Nefer.
    - The tool writes `named-ways.json` pts from `routes.sun_road`, so `openWay` and its card stay unchanged. The
      name, note and wikiSlug are kept, and "Trace approximate" is dropped from the note.
    - Evidence: `$R/scripts/digest_via.py` → `$R/digest/via.json`.
16. **East-West Road audit: it does not follow a river.** Only 0.9% of its 2 px samples lie within 3 px of long solid
    ink (components over 45 px at gray < 110). It sits a median 17.5 px from the dotted network, and the nearest printed
    road is sp005 (Summarch > Stony Ford > Harney > Zor Barāndo). Redraw it as route `east_west_road` over sp005 edges.
    Record the audit in the road item's `_meta`. Evidence: `$R/scripts/digest_ways.py`.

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
    the anchor and the sim (`index.html`:8194) say "Mīth Mirdānak" (owner question 2). Evidence:
    `$R/scripts/digest_sheet.py` → `$R/digest/anchor_only_sheet.png`, `$R/digest/mith2.png`.
21. **Existing records that move to their own ring.** These are Anchor 3c's census rows (POLISH.md:1058), with
    coordinates now measured.
    - **Pish is settled.** Its marker and anchor (864,750) sit on the "Mūmakon" lettering. The only printed "Pish" label
      belongs to ring r042 (1073.02,752.01), 209 px east, separate from Atauk above it. Move both records there, keeping
      the name. Evidence: `$R/digest/mumakon.png`, `$R/census/crops/r042.png`.
    - **Paril.** The marker and anchor (889,736) sit 1.0 px from Mūmakon's ring r040, which is the wrong town. Paril's
      own ring is r039 (846.08,732.00). The label reading on a de-rotated zoom finds no macron, so the spelling is
      "Paril", not POLISH's "Parli" (`$R/m-labels/paril_rot.png`).
    - **Ītor Hāspira** → r026 (659.97,633.97). **Pomos** → r038 (514.11,717.90). **Ishin** → r030 (947.08,676.97). Ishin's
      nearest ring, r046, is Tōron.
    - **Shengo.** The anchor moves to r157 (1418.94,1779.03), 55.7 px away, and a marker is added (finding 20).
    - **Paga.** The marker → r049 (2074.04,809.03), 15.3 px from it. "Paga" is printed directly below that ring. The anchor
      (2014,767) is an Anchor 3 owner call; the census now supplies the ring that call asked for
      (`docs/anchor/anchor-correction-table.json`, Paga verdict basis).
22. **Doubtful names. No label was unreadable: 24 of 24 orphan labels are legible.**
    - "Ilongazoro" (r037, matched): the print shows "Ilongazor" followed directly by its ring, so the marker name may
      have absorbed the ring as a letter (`$R/digest/mumakon.png`; owner question 3).
    - "Mīth Mirdānak" against the printed "Mīth Mīrdak" (finding 20).
    - "Ūmak-nūs-Ion" (1126,323) sits on the lettering of Iimak-nūs-Ion, whose marker already holds r010
      (1165.93,335.96). It is most likely a duplicate (owner question 4; already an owner call in the anchor table).
    - "Paril" against "Parīl": the census note wrote a macron, and the later reading step on a de-rotated zoom found none.
23. **The 46 unfound points (9 markers, 37 anchors).** Evidence: `$R/census/census.json` unfound;
    `docs/anchor/anchor-correction-table.json`; `docs/anchor/anchors-off-print.json`.
    - **28 anchors already owned by Anchor 3** ("move" verdicts): the anchor sits on its label and the same-name marker
      is on the ring.
      - Clickerhall-by-Goblin-Hole, Ion Ephel, Stony Ford, Harney, Bash Phaug, Damoklir, Lendānak.
      - Zhomphek, Permūr, Dargan, Aldrakhar, Līrider Hana, Hemdok Laego, Iet Ford.
      - Bash Dargis, Ghōdar, Lek Zagrok, Hordon Mopher, Leprekhōr, Philider, Zōr Iket.
      - Bēgroth Amar, Gehon Iepīr, Gehon Or, Pontoron, Gakapē, Sūl, Līrider.
    - **Also Anchor 3's:** the Paga anchor (owner call) and the Drāmūz marker (keep the anchor, fix the marker).
      Hordon's anchor on Maeges' ring r151 is likewise an Anchor 3 move: Hordon's ◉ is r143 (1124.06,1688.02).
    - **12 points are Anchor 3c census rows:** Pomos, Ishin, Pish and Ītor Hāspira (marker and anchor each), Ūmak-nūs-Ion
      (both), the Shengo anchor and the Paga marker.
    - **4 points are not census work:** Sjefenhold and Kolens, marker and anchor each, on blank paper at the top edge.
      The nearest rings are 490 and 385 px away. Sjefenhold is off-dot on purpose; Kolens is an owner call
      (`zoom-anchoring.md`).
24. **Census towns stay out of the sim.** The DEM window holds 13 settlement markers and 29 anchors. Ten window names
    are absent from the sim's 19 hard-coded settlements. Adding any of them to `buildEpeshuMapData` would change the
    pinned epeshu fingerprint and break ST1. Map them through "Sim ↔ atlas continuity" instead. Under B-50, the sim's
    Shengo sits 54.3 px from its anchor and Rhup 17.5 px. Evidence: `$R/scripts/consumers_window.py`.

## What each track must re-take (from the consumer inventory)

25. **Mobile.**
    - Road JSON, census rows, gazetteer and manifest are data-only. They do not fire the app_sha trigger
      (`.claude/workflows/mobile-build.js`:89), so the central session sets `ref_stale:true` in `docs/mobile/state.json`
      or re-takes the reference, and notes it (`docs/anchor/README.md`:756).
    - The layer code and the District-borders toggle removal are edits to `maps-site/index.html`, so the reference
      rebases automatically (mobile-build.js:596-598).
    - "Traced road network" may run only while no mobile atlas unit holds `maps-site/index.html`
      (`docs/mobile/README.md`:102). No pane is added (UG7).
26. **Anchor.**
    - Rewriting the Sun Road pts changes the `named-ways.json` sha recorded in `docs/anchor/measure/roads.json`. That
      makes Anchor 1b's output and `measure/expected/A1b-U1.json` stale (write_vs_expected): re-run `--probe roads`. Land
      roads after Anchor 1b, so 1b records the old baseline (31.3 px median, `zoom-anchoring.md`).
    - A road-data change after `measure/pre-anchor6/g0-3.json` sets prediction_stale: re-run Anchor 6m
      (`docs/anchor/README.md`:366-378).
    - Census rows feed Anchor 3c (`tools/anchor-rings.js --include census`). AN33 derives the town counts, and 3c lists
      every added name with its plan sha and freezes `samples.json` once.
    - A boot-fetched road file would make before-captures `capture_stale` (AN32). A lazy load avoids that.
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
29. **Street and sim.** Nothing goes stale. The atlas never writes `index.html` (ST1), the sim reads no atlas roads
    (`index.html`:1668-1706 genRoads is its own A*), and the epeshu and tamar1374 `simDays(400)` fingerprints stay
    pinned, because census towns stay out of `buildEpeshuMapData` (finding 24).
30. **Approach bearings are the expensive part.**
    - Today 13 of 138 anchors get land approaches. Fed from the spacing network at today's anchor positions, 60 of 133
      non-ruin anchors would. The figure is 57 for matched and for morph.
    - All three trio towns have network crossings: Sokundo 2, Kanae 2, Tamaron 2 (raw circle crossings, before the
      0.25 rad merge).
    - So every crossed town's plan sha changes, and the trio's `cityCanvasSha` changes before Anchor 6. That is against
      owner answer `trio_recut` and Anchor 9's "the Anchor 6 re-cut is the only cityCanvasSha change"
      (POLISH.md:1462-1463).
    - Evidence: `$R/scripts/digest_appr.py` → `$R/digest/appr.json`, `$R/scripts/trio_coast_hits.py`.

## Acceptance criteria (scriptable)

31. **"Traced road network".** Each check reads committed files only. The measured value for the spacing method is in
    brackets.
    - **Determinism.** The tracer run twice gives byte-identical `traced-roads.json` [2/2 identical]. `--check` exits 0
      when the committed file equals a fresh run, and `_meta` records the tiles sha256 and the tool sha256.
    - **Frame.** Every vertex is within 0..4390 × 0..2188 [0 out of frame]. No vertex lies in the legend box x 30-915,
      y 1730-2160 [0]. None of the old traces 42-45 survive.
    - **`coast_road`.** At least 10 vertices. The U09 probes are each ≤6 px [0.93, 0.74, 0.46, 0.45]. At least 70 of
      the 72 §6.5 vertices are ≤6 px [72, max 4.95]. No listed bridge on the route exceeds 30 px [longest 25.0, at
      Rhup]. The bound is on bridges, not on vertex steps, because simplification legitimately lengthens straight
      steps.
    - **Observed share.** At least 80% of edge length is dot-to-dot steps [84.4%]. Every bridge over 6 px is listed in
      `bridges`, and none exceeds 60 px [max 53].
    - **Solid lines.** At most 2.0% of edge length lies over ink components longer than 45 px, with no single run over
      10 px [0.9%, 7.1 px] (the `sp_solid.py` probe, committed).
    - **Coverage floors.** At least 2300 dots [2381]; at least 75 census rings are nodes [79 within 6 px]; every edge id
      is unique and stable across two runs.
    - **Named ways.** The Sun Road resampled every 2 px lies a median ≤2 px from `routes.sun_road`, against 40.9 px
      today. The East-West Road audit is in `_meta`.
    - **Mechanics.** `pre_filigree_panes` and UG7 are unchanged (no `createPane`). `build-offline-manifest.js --check
      --atlas` exits 0. The District-borders toggle is gone and `minor-regions.geojson` is byte-identical.
32. **"Census second pass".**
    - **Ring claims.** Every one of the 162 census rings is claimed by exactly one Settlements marker within 3 px of the
      ring centre (`census.json` x,y), except the ruled r104 Lepon/Lepon the Old alias. Today 138 rings match within
      12 px and 24 are orphans.
    - **New towns.** The 18 names in finding 19 exist with `minor:true`, each spelled as printed (fold-unique) and on its
      ring ≤3 px.
    - **Majors.** There are 16 `mag` markers, each ≤3 px from a double ring, and every double ring is claimed by one.
      Today there are 15.
    - **Moved records.** Pish ≤3 px from r042, Paril from r039, Ītor Hāspira from r026, Pomos from r038, Ishin from r030
      and the Paga marker from r049. No marker lies within 3 px of a ring other than its own.
    - **Every Settlements marker** has a ring within 3 px, except Sjefenhold and Kolens, plus Ūmak-nūs-Ion until the
      owner rules.
    - **Records.** The census table is committed and lists each ring's id, x, y, kind, printed label and source. Badges
      excluded = 0 is recorded. `build-gazetteer.js` has been re-run, and a second run gives no diff. The manifest
      `--check` passes.
    - **Determinism.** The ring detector run twice gives byte-identical output.
    - **Scope.** No change to `city-anchors.json`: Anchor 3c writes the anchors.

## Owner questions (evidence cannot decide)

1. **Approach bearings.** Feed them now, which re-cuts about 60 town plans and the trio's `cityCanvasSha` before
   Anchor 6 (finding 30). Or move "feed approach bearings" out of the road item into Anchor 6's single re-cut, which
   fits `trio_recut`.
2. **Mīth's name.** "Mīth Mīrdak" (print) or "Mīth Mirdānak" (anchor and sim)? The marker is fold-keyed and wiki
   matching is exact-title, so one spelling must win or an alias row is needed.
3. **"Ilongazoro".** Keep it, or change it to the printed "Ilongazor"?
4. **Ūmak-nūs-Ion.** Delete it as a duplicate of Iimak-nūs-Ion?
5. **Sun Road.** Should the redrawn way run the full printed chain to Nub-Nefer, as one way or as two (original course
   to Cyrikon, imperial extension beyond)? The print shows one unbroken dotted road.
6. **Tracer language.** Commit the tracer as Python with OpenCV under `tools/` (pinned versions; determinism tested only
   in one environment), or port it to dependency-free Node? The Node port needs a JPEG decoder whose output must match.
