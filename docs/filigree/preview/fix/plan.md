# Filigree 4 review c1: fix plan (punch list P1-01..P1-22, gates G4.3 and G4.11)

Planned read-only against `/home/user/annals-kingdom` on 2026-12-31. Nothing in the repo was edited. Scratch scripts and
measurements are under `/tmp/claude-0/s/848456082722/scratchpad/f4fix/work/` and `.../f4fix/meas/`.

Inputs read: `docs/filigree/README.md` (process, R1-R22, §4 preview, the G3.D10 re-score and errata paragraph),
`sheet-spec.md`/`.json` (frozen), `gates/3-build.json`, `gates/3-build-D.json`, `state/3-build/fix-D13.json`,
`tools/filigree-check.js`, `preview/punch-list.{md,json}`, `preview/gates/4-review-c1.json`, `preview/findings/*`,
`preview/review-c1/{metrics.json,land/metrics.json,probes/metrics.json}`, `.claude/workflows/filigree-4-review.js` (G4.x code),
`tools/{mint-names,filigree-bake,filigree-labels,filigree-capture,build-offline-manifest}.js`, `maps-site/data/*` used below.

## 0. Verdicts at a glance

| verdict | items |
|---|---|
| fix as proposed (15) | P1-03, P1-05, P1-07, P1-09, P1-10, P1-11, P1-12, P1-13, P1-14, P1-17, P1-18, P1-19, P1-20, P1-21, P1-22 |
| fix differently (3) | P1-01, P1-02, P1-16 |
| needs the owner (4) | P1-04 + P1-06 (one question, Q1), P1-08 (Q2), P1-15 (Q4) |
| spec errata only (0) | none alone; errata are owed alongside P1-02, P1-05, P1-09, P1-11, P1-04/06, P1-08, P1-15 (§6) |
| gate G4.3 | needs the owner (Q3): the shortfall is the counting/target rule on the frozen frames, not the data |
| gate G4.11 | fix differently: the label bake itself admits sub-gap pairs (gap-0 fallback); fix the bake's search order, report `tight` pairs, gate them; conditional owner question Q5 if pairs remain |
| gate G4.12 | already handled: `max_asset_path` is now `/maps-site/data/filigree-relief.png` at 268,249 B (overlay-Epeshu.jpg exempt), under 512,000. Keep green. |
| gate G4.8 | already handled (judge crop folder allowlisted). No action. |

Riskiest item: **P1-07** (gesture frame cost). Cropping the wash canvases is the main cost, but the finding measured 17-33 ms
of excess still left with every wash canvas hidden, and the binding headless rule is "toggle-on frame p95 within 4 ms of
toggle-off". It also has the largest code change (the `filWash` engine used by five layers) and P1-12 and P1-08 build on it.
The largest scope risk is P1-08 (owner-gated: only chunked data can meet 150 KB a sheet entry).

## 1. Measurements taken for this plan

**P1-07 / P1-08 / G4.12 (bytes).** From a toggle on/off net run (`f4h2`, 2026-12-31): the toggle adds V1 +477,272 B,
V2/V4 +849,074 B, V3/V5 +1,446,554 B, V6 +949,104 B, V7 +863,049 B. The largest non-exempt asset is `filigree-relief.png`, 268,249 B.
That clears G4.12. The page fetches **both** the 1x and 2x copies of mask, cover and reserves on a desktop dpr1 page:
`filWash({src:{1:…-1x.png,2:….png}, z2:…})` switches source above a zoom. The file sizes are below; JSON is gzipped by server.js.

| file | bytes on the wire | recompressed (PIL, live channels only, 4-bit) | 4-bit at half resolution |
|---|---|---|---|
| relief.png 768² RGB (B unused) | 267,982 | 80,983 | 31,706 |
| mask-1x.png 800² | 133,689 | 87,921 | 44,316 |
| mask.png 1600² | 227,446 | 161,365 | 113,403 |
| cover-1x.png 800² (B unused) | 102,967 | 94,680 | 48,156 |
| cover.png 1600² | 223,670 | 194,349 | 125,911 |
| reserves-1x / reserves.png | 53,105 / 88,477 | 36,276 / 65,745 | 19,008 / 44,573 |
| contours.json | 929,079 raw / 238,751 gz | (delta-encode: est. about half) | |

Cheap cuts alone bring a phone valley entry to roughly 0.4-0.5 MB. Only per-window chunks meet 153,600 B. The README
lists "a new tile pyramid" as out of scope, which is why P1-08 goes to the owner (Q2).

**P1-09 (halts vs anchors).** All four landings are sea-lane end points (`sea-lanes.json`, prov invented). Each is off its
town: H1 (1660,1320) is in print water, 26.1 px from Leshes (r 9). H4 (1658,1532) is in water, 24.0 px from Tamaron (r 14).
H5 (1691,1568) is in water, 15.1 px from Mago (r 9). H6 (1098,1686) is on land, 23 px from water and 26.3 px from Hordon (r 14).
`halts()` resolves a footprint by node position, or by name only for `route_end`. Halt names are keyed by cell
(`caravan_halt|38,45` and so on), so the ford names are stable. The ids `H1..` are renumbered over the drawn list only.

**P1-10.** Of 293 minted paths, 20 run 1 atlas px or more over print water and 11 run more than 3 px. The worst are
Mholgimīl Cairn-way (17.5 px) and Iralek Shrine-path (13.5 px).

**P1-11.** `traced-roads.json` route `coast_road` has 84 pts, from (1216.1,1452.8) to (1759.4,1660). On the west, edge
`epeshu~lepon` vertex 11 (1215.3,1452.7) meets it 0.81 px away. Vertices 0..11 run from Lepon (1146.1,1427.1) to that
vertex. On the east, edge `mago~nhagi` vertex 17 (1760.5,1660.7) meets it 1.3 px away. Vertices 17..36 run on to
(1868.9,1651.2), past the window edge at x 1860.

**P1-15.** `FIL_PAST_OPEN`/`filPast` and the `on()` cap at `Z_OPEN_MAX` were added centrally on 2026-12-31 as **fix-D13**
(`state/3-build/fix-D13.json`). They were added to pass G3.D10's whole-view forbidden count at V6. Deleting them, as P1-15
asks, puts cover_wash, reserve_wash and homestead in V6's slivers and Pontorban, Khor Shrine-path, H2 Laego Ford and cover in
PC1's frame. G4.10 scores forbidden classes on whole-view counts (`.claude/workflows/filigree-4-review.js`, the probes
loop over `q.counts`), so G4.10 turns red unless it reads footprint-restricted counts. Hence Q4.

**G4.3 (V3, V5).** I classified every hex of each frame with mint-names' ten ground tests (`work/hexclass.js`, `work/g43.js`).
Path hex points are in `work/paths.js` and the coast water boxes come from `mask-1x.png`.
- The frozen gate page's map is 1280×720 CSS px. At z 7 that is 160×90 atlas px, or 14.06 hex areas. The bible's valley
  numbers are "the six per land hex counted on the 4×4 view round the river town" (128×128, 16 hexes).
- V3 holds only 8 whole hexes; the rest are cut. contour_hair reaches 15 (16 asked) because the frame holds about 14 hexes.
  blazed_path is 13 (15 asked): the path points of hexes 43,46 and 46,46 lie at y 1478.3 and 1481.8, just north of the
  frame top at 1482.5. coast_edge is 1 (3 asked): the water boxes of coast hexes 46,46 (y 1472-1475) and 47,47 (x 1531-1536)
  lie 3-9 px outside the frame, and only 47,46 meets it.
- V5 is the inland plateau: its 15 centred hexes are all open_ground. coast_edge 3, town_shield 1 and town_name 1 cannot
  exist in any V5 drawing. spot_height and landform_name reach 13 of 15: Mārosh Līskās's top is at y 1631.15, below the
  frame's 1629, and High Ēzberi at x 1312.6 is lettered west, off the left edge. blazed_path is 12: two hexes have their
  path point just off the frame.
- Scaling the targets by the land-hex area inside the frame (floor) passes V3 today. V5 is still short by 1-2 on
  spot_height, landform_name and blazed_path, all from names and points on hex edges just outside the frame.
  **Verdict:** the shortfall comes from the framing and the target rule. The data and the counting per hex are not at
  fault.
- **Measured** (`meas/win/metrics.json`). The capture ran `count(bbox)` on a 1792×1280 map at z 7 centred on each window,
  so every window lies whole inside the page:

  | window | contour | spot | landform | homestead | path | cover | coast | shield | town | river | against | result |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | W3c (V3's 15 centred hexes, 1376,1472..1536,1568) | 15 | 15 | 15 | 28 | 15 | 15 | 3 | 1 | 2 | 4 | six per land hex (15/15/15/14/14/10/3/1/1/1) | **ok** |
  | W5c (V5's 15 centred hexes, 1312,1536..1472,1632) | 15 | 15 | 15 | 30 | 15 | 15 | 0 | 0 | 0 | 1 | six per land hex (15 of each of its 6) | **ok** |
  | WB (bible window 1408,1472..1536,1600) | 16 | 16 | 16 | 30 | 16 | 16 | 3 | 1 | 2 | 4 | the bible's literal valley numbers | **ok** |
  | V3f (frozen frame, same page) | 15 | 17 | 17 | 26 | 13 | 24 | 1 | 1 | 2 | 4 | literal | short path, coast |
  | V5f (frozen frame, same page) | 15 | 14 | 14 | 28 | 12 | 15 | 0 | 0 | 0 | 1 | literal | short |

  So the drawing meets the bible wherever the count covers whole hexes. Even the bible's own literal numbers pass on the
  bible's own window.

**G4.11 (label gap).** `tools/filigree-labels.js` places "must stand" names, those kept or at their R2 bound, at **gap 0**
when no anchor is 8 px clear. `place()` reads `best = tries.find(a => !blocked(l, a, 0))` *before* the outer rings are tried
at the profile gap. Inside the ring loop it runs `pick(l, t, P.gap) || t.find(a => !blocked(l, a, 0))` per ring, and
`solve()` iterates `for (const RR of I.solveRings) for (const G of [P.gap, 0])`. It records only overlaps as failures, so
`failures: []`. Recomputing the bake's own coarse boxes offline (`work/gaps.js`) finds:
- z 5.1 (k 102): 11 coarse pairs under 8 px, the worst 0.10 (High Rāpor / Mount Laego, at 1295.9,1397.8), 0.34 (High
  Māgorodon / Mārosh Ephil, 1341.8,1427), 0.93 (Old Ghazdauk / Mārosh Tulus, 1348,1418.7) and 2.7 (Mārosh Tulus / High Phaes).
- z 7 (k 140): 20 pairs, the worst 1.9 and 2.59. Several landform/homestead pairs share a knoll's point at 5.3 px.
- Other steps: z 4.8 has 16 pairs, 5.0 has 13, 5.2 has 19, 6.5 has 37 and 8.65 has 9.
- The page's DOM rect is the bake box inset by its 1 px pad, so a DOM gap is the bake gap + about 2 before `Math.round`
  positioning. Portrait V2's phone frame [1357.6,1398.2..1539.5,1656.6] holds the 0.93 pair, which reads as 2.9 px or "3".
  Landscape V4 and V7 frames hold the 0.10 and 0.34 pairs, which read as about 1 px after rounding.
- **Cause:** the bake's gap-0 fallback lets these pairs through, not phone-only text. No glyph, shield or tidings marker
  carries text, so the capture's `labelEls` sees only `.fil-lb` names.
- **Confirmed in the browser** with the patched capture `cap/tools/fc.js`, which records pairs under 8 px per view
  (`meas/phone-p`, `meas/phone-l`):
  - Portrait 390×664: the 3 px is V2 **Old Ghazdauk / Mārosh Tulus** (bake 0.93). V2 also has 5.2 (Mārosh Tulus / High
    Phaes) and 6.2 (High Māgorodon / Old Ghazdauk).
  - Landscape 844×340: the 1 px is V2 and V4 **High Māgorodon / Mārosh Ephil** (bake 0.34). Also 2 px High Rāpor / Mount
    Laego (bake 0.10), 3 px Old Ghazdauk / Mārosh Tulus, and 5.2 Mount Ioph / Mārosh Termīkar.
  - Every close pair is a bake pair at z 5.1: landform names in the dense cluster north-west of Aldorūs (about
    1290-1370, 1395-1445). No other view has a pair under 8 px.
  - P1-01's re-heading renames several of these names and changes their box widths, so D3's placement must run on D1's
    names (D4 order).

**P1-02.** `filigree-city.json` is hand-curated. Whitestreet's chart point is (516.4,1882.7) of 2863×3072, at 18% of the
chart's width. The Epēshu clip in `city-registration.json` drops x < about 37.7% at that y, so the name is lettered over
clipped-away ground (the sea). Of the three voids (n8 Māmban, n1 Necropolis grove, n5 temple lawn), Māmban keeps only
16%. V6 counts park_void 2 today, so a "≥ half kept" rule still leaves at least 1, and the must class holds.

**Keep-green tools today:** `node tools/street-drift.js` and `node tools/living-drift.js` exit 0. The `--hold` reads
of living-drift and anchor-drift answer `ok:true` but are held by a running mobile capture. `build-offline-manifest.js --check` is ok.
The offline manifest lists every `data/filigree-*` file **with its byte size**, so any regeneration must re-run
`node tools/build-offline-manifest.js --atlas` (data/ PNGs are not in RASTER_DIRS, so no TILES_V bump).

## 2. Per-item table

Size: S < half a day, M about a day, L more (split). "Mobile" means whether the mobile baseline (`tools/mobile-capture.js`,
`docs/mobile/accept/*.json`, `docs/mobile/repins.json`) moves. Mobile captures run with the table map **off**, so code that
runs only with `FIL.on` does not move them.

| id | sev | verdict | change (file :: anchor) | unit | size | model/effort | mobile |
|---|---|---|---|---|---|---|---|
| P1-01 | blocker | fix differently | `tools/mint-names.js` :: `case 'landform_name'`, `function blocklist()` | D1 | S | sonnet high | no |
| P1-02 | major | fix differently | `tools/filigree-labels.js` :: city pass (`BADGE_R`, `blocks.push({id: n.class + '|' + c.key`); `maps-site/index.html` :: `function filVoids(g,c,data)` | D3 + W1 | S+S | opus high / sonnet med | no |
| P1-03 | major | as proposed | `maps-site/index.html` :: `function filFog(g,c)`, `cc=over&&ib?cd:cn` | W5 | M | opus high | no |
| P1-04 | major | owner Q1 | `maps-site/index.html` :: `function filGrain(g,c)` / `city names (U21, S-s03-11..15)`; `tools/filigree-labels.js` :: `function dim(A, s, c)` | W7 (+D3 if Q1c) | M | opus high | no |
| P1-05 | major | as proposed | `maps-site/index.html` :: `function filHills(g,c,j)`, `function filHair(g)` | W6 | M | opus high | no |
| P1-06 | major | owner Q1 (merged with P1-04) | as P1-04 | W7 | (in P1-04) | opus high | no |
| P1-07 | major | as proposed | `maps-site/index.html` :: `function filWash(o){` | W3 | L | opus high | no |
| P1-08 | major | owner Q2 | `tools/filigree-bake.js` (raster/contour writers), `maps-site/index.html` :: `var FIL_DATA='data/filigree-', FIL_HEX=32,`, `filWash({src:` | D5 + W8 | M+M (b) / L+L (a, split) | opus high | **yes** (manifest bytes; keep-row size text may move) |
| P1-09 | major | as proposed (+stable ids) | `tools/filigree-bake.js` :: `e.forEach((p, k) => add(p[0], p[1], {type: 'sea_lane_end'` , `function halts(` | D2 | S | sonnet high | no |
| P1-10 | major | as proposed | `tools/mint-names.js` :: `const m = nearest(tx, ty) \|\| [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];` | D1 | M | sonnet high | no |
| P1-11 | major | as proposed (at the bake) | `tools/filigree-bake.js` :: `const r = (t.routes \|\| []).find(q => q && q.id === 'coast_road');` | D2 | S | sonnet high | no |
| P1-12 | major | as proposed | `maps-site/index.html` :: `function filArrive(g){`, `function filAttach(g){`, `function filWash(o){` | W4 | M | opus high | no |
| P1-13 | minor | as proposed | `tools/filigree-capture.js` :: `tiles + stack: one page loaded with the switch off` | T1a | S | sonnet high | no |
| P1-14 | minor | as proposed | `maps-site/index.html` :: `function filElderClip(){` | W1 | S | sonnet medium | no |
| P1-15 | minor | owner Q4 (then as proposed) | `maps-site/index.html` :: `var FIL_PAST_OPEN=`, `function filPast(`, `['structures','caravan_halts','blazed_paths'].forEach(function(id){` + `g.on=function(){return on()&&` | W2 | S | sonnet high | no |
| P1-16 | minor | fix differently | `tools/mint-names.js` :: `function passes(` (new homograph rule); `const VETO = [` untouched | D1 | S | sonnet high | no |
| P1-17 | minor | as proposed | `maps-site/index.html` :: `.fil-rows .fil-eld input[type=range]{` | W1 | S | sonnet medium | no |
| P1-18 | minor | as proposed | `maps-site/index.html` :: `function filOvMark(g,id,r,kind,nm,open){`, `function filTideSign(G,n,c){` | W1 | S | sonnet medium | no |
| P1-19 | minor | as proposed | `maps-site/index.html` :: `map.on('zoomend moveend',filSettle)`, `map.on('zoomend moveend',filCityRest)`, `map[f]('zoomend moveend',filElderSync)` | W1 | S | sonnet medium | no |
| P1-20 | minor | as proposed | `tools/filigree-capture.js` :: `async function loafRun(P, v, runs) {` | T1b | M | sonnet high | no |
| P1-21 | minor | as proposed | `maps-site/index.html` :: `function filElderSync(){`, `function filLiveOp(z){`, `function filElderOn(){` | W4 | S | opus high | no |
| P1-22 | minor | as proposed | `tools/filigree-capture.js` :: `async function appearRead(P, v, spec) {`, `!M.appear` | T1c | M | opus high | no |
| G4.3 | gate | owner Q3 | capture metric `windows` (T1a); central scorer `const g43 = VIEWS_OPEN.map` in `.claude/workflows/filigree-4-review.js` (central only); bible amendment record | T1a + central | S | sonnet high | no |
| G4.11 | gate | fix differently | `tools/filigree-labels.js` :: `function place(l, fresh)`, `function solve(bad, seq)`; `tools/filigree-check.js` new `label_gap` | D3 + T0 | M | opus high | no |

## 3. Item detail

Each "accept" names the item's own reproduce check, which is the punch list's `done_when` re-run from the repo root,
plus checks named here. The "keep green" sets KG-* are listed in §5.

### P1-01 (blocker): Mārosh Aegus and 105 "Mārosh" knolls. Fix differently.
- Keep the four-head `pick(r, L.heads)` exactly as it is, so the stem draw and every other record stay byte-identical.
  When it returns `'Mārosh '`, re-pick the head from the other three on a keyed sub-stream, `stream(key + '|head')`. Only
  the about 105 Mārosh records change, and their stems stay. Filtering the heads list instead would also move about 1/12
  of the High and Old names.
- In `blocklist()`, parse each wiki page's aliases from `content`: the line after `Other Names`. Split it on `,` and `and`,
  strip parenthetical tags such as ` (P)`, and for a sentence ("… as Azru Rabesh.") take the text after the last ` as `.
  Add every alias as a blocked name.
- For each alias that starts with a landform head (`Mārosh`, `Mount`, `High`, `Old`), also block the tail under every head
  (`Mount Aegus`, `High Aegus`, `Old Aegus`), so the knoll at 33,45 cannot become "High Aegus".
- A blocked name already fails `passes()`/`struck()` and re-draws on `key|ak`.
- Regenerate (D4): mint-names, then build-gazetteer, then filigree-labels, then the offline manifest.
- Accept:
  - the punch check (`grep -n 'Mārosh Aegus' docs/filigree/names-for-owner.md` gives no line; the python count gives `0`);
  - `node tools/filigree-check.js names_canon` gives `{"ok":true,"canon_equal":0,"alias_tail":0,"marosh_heads":0}` (new in T0);
  - the mint run twice is byte-identical.
- Keep green: KG-DATA. Note: 13 answers in the frozen `gates/3-handtest-questions.json` name a Mārosh knoll. They go stale,
  but only a Job 3 re-run (G3.D5) reads them; Job 4 does not.

### P1-16 (minor): Path / Bash / Pith / Undo read as English. Fix differently.
- Add a generator-level rule, not owner VETO entries (VETO stays the owner's list).
- `ENGLISH_HOMOGRAPH = new Set(['path','bash','pith','undo', …])` holds roots that are plain English words. Check the
  lexicon's 4-10-letter roots against a short fixed list of common English words kept in the tool (no network, deterministic).
- `passes()` rejects a name in which such a root stands alone as a whole word: a one-root stem beside a head or generic,
  as in "Old Path", "Path Drove" or "Pith Landing". A compound such as "Pithzōr" or "Pithnūr" stays.
- Then it re-draws on `key|ak`.
- Accept:
  - the punch check prints `[]` and `[]`;
  - `node tools/filigree-check.js homographs` gives `{"ok":true,"standalone":0}`.
- Keep green: KG-DATA.

### P1-10 (major): paths over the sea. As proposed.
- In the `blazed_path` `place`, sample both segments (end to waypoint, waypoint to end) every 0.5 atlas px against
  `filigree-mask.png` at 2x: wet means red > 0 and green == 0, and printed ink may be crossed.
- Sample exactly as the punch check does: `k/n`, `n=max(1,int(2*dist))`.
- On a wet sample, try the next edge pair or waypoint in the same seeded order. If none is dry, record the hex in
  `unplaced_paths`.
- Accept:
  - the punch check gives `0` paths ≥ 1 px wet;
  - `node tools/filigree-check.js paths_dry` gives `{"ok":true,"wet_paths":0}`.
- Keep green: KG-DATA, and the probe PV1-PV4 blazed_path counts stay > 0 (KG-PAGE probes).

### P1-09 (major): landings off their harbours, "bound for" itself. As proposed, plus stable ids.
- In `halts()`, resolve a `sea_lane_end` node's footprint by its end name, as `route_end` already does by `of`:
  `fp.find(z => fold(z.name) === fold(l.ends[k]))`. So a lane end at a named town is held ("the town is the waystation").
- Set `toward: (l.ends||[])[1-k]`.
- Draw a `landing` only where `byWater` finds both land and water within SHORE_PX, on the land side and the water side.
- Number ids over drawn and held nodes together, in the same y,x order, so the drawn fords keep H2, H3 and H7. The probe
  text "H3, the Rāpornuth ford" in the frozen `gates/probes.json` then stays true.
- Effect: all four landings are held, and 3 fords are drawn. V2 and V4 caravan_halt go from 4 and 5 to 2 (the region
  target is 0). The probe PV2 still draws its ford.
- Data item (R21, not this fix): move the four `sea-lanes.json` end points onto each town's harbour shore. That file is
  also drawn by the atlas and read by `tools/anchor-rings.js` and `tools/anchor-measure.js`, so it belongs to the
  data/anchor queue.
- Erratum E3 (§6).
- Regenerate (D4): bake, then mint (the 4 landing names drop: Pith Landing, Ghazdauk, Mārognūs and Pudgeth Landing), then
  gazetteer, then labels, then manifest.
- Accept:
  - the punch check: no halt in print water;
  - `node tools/filigree-check.js halts_shore` gives `{"ok":true,"lane_ends_drawn":0,"toward_self":0,"landings_off_shore":0}`;
  - `python3 -I -c "import json;h=json.load(open('maps-site/data/filigree-halts.json'));print([x['id'] for x in h['halts']])"` gives `['H2','H3','H7']`.
- Keep green: KG-DATA; `node tools/filigree-bake.js --check`.

### P1-11 (major): the rust road stops at the sheet-one box. As proposed, in the bake.
- Change the bake, not `tools/trace-roads.py`: `traced-roads.json` is shared atlas data with its own checks (`tools/roads-check.js`).
- Where the bake reads `coast_road`, splice the pieces in this order:
  - `epeshu~lepon` pts[0..11] (Lepon to 1215.3,1452.7);
  - then the route;
  - then `mago~nhagi` pts[17..], clipped at the window edge x 1860 (Liang-Barsky against FIL_WIN).
- Drop duplicate vertices within 1.5 px.
- Write `filigree-road.json` `coast_road`. The reserve cut, halts (new fords where rivers cross the extension) and labels follow.
- Erratum E4.
- Accept:
  - the punch check gives rust x min ≤ 1146.2 and max ≥ 1859, and the F11 vertices are covered;
  - `node tools/filigree-check.js coast_road_span` gives `{"ok":true,"west":1146.1,"east_edge":true,"off_line_vertices":0}`;
  - V1 dense road_rust > 0 in hex F11 (capture `--only V1 --metrics counts`).
- Keep green: KG-DATA; `node tools/filigree-check.js rivers_overlap`.

### P1-02 (major): Whitestreet lettered in the sea; Māmban void. Fix differently.
- Do not add an invented letter point: that would put a quarter where the chart does not draw one.
- In the label bake's city pass (D3), test every city name's chart point against `city-registration.json`
  `charts[city].clip`, using the same transform as the page. A point outside the clip is **held**: no block, plus a
  `held: [{id, why:'chart point outside the registered clip'}]` entry in `filigree-labels.json`.
- In the page (W1), `filVoids` counts a park_void only when at least half of its kept sample points lie inside the clip.
  Today it counts on any one point (`if(bx)g.feat({cls:'park_void'`).
- Note for the Anchor track (R21): the Epēshu clip may cut the real Whitestreet quarter. Do not change the clip here.
- Erratum E1.
- Accept:
  - `node tools/filigree-check.js city_clip` gives `{"ok":true,"lettered_outside_clip":0}`;
  - `python3 -I -c "import json;print([l['text'] for l in json.load(open('maps-site/data/filigree-labels.json'))['labels'] if l['text']=='Whitestreet'])"` gives `[]`;
  - the capture `--only V6 --metrics counts` gives park_void ≥ 1;
  - C.city_rest_V6 stays green (label_count ≤ 24, street_names_above > 0).

### P1-03 (major): fog as raster geometry. As proposed.
- In `filFog`, pick the day or night fill per pixel from the chart's real coverage (clip ∧ chart alpha), sampled beside
  `filFogInk`, instead of `inBox`.
- Blend the two fills over a soft edge of several atlas px: smoothstep over the distance to the coverage edge.
- Soften the knockout: blur the grown ink to a graded alpha that is still 0 on the ink.
- Accept:
  - C.fog_V6 (opacity > 0, same day equal, different day differs) and C.pooled_edge_V6 stay green;
  - a script over the new `V6-dense-night-dpr1.jpg` crop `190,80,240,440` finds no column-wise red step above 6 along the
    old box edge (was 162 → 181);
  - the next review's reproduce verifier.
- Keep green: KG-PAGE.

### P1-04 + P1-06 (major): city names sink into the grain (desktop and phone). Needs the owner (Q1).
- One problem with one fix. The chart painting alone leaves about 40% of each name box under 4.5:1, so lowering only the
  filigree `built_grain` (P1-06's proposal) cannot reach FM11's 4.5:1.
- The spec rules out a halo (`/spacing/masking/halo null`) and never masks `built_grain`.
- After Q1, unit W7 implements the chosen option. Capture metric `city.name_contrast` (T1b) gives the share of name-box
  ground under 4.5:1, per name, at V6 day/night and at 390×664.
- Accept: `name_contrast.max_under_share ≤ 0.10` for every city name at V6 day, night and phone, and C.city_rest_V6 stays green.
- If W7 needs the chart's open-ground cream, it must read it through the existing samplers (`sampleCityMask`/`washMake`),
  never by editing `genCityCanvas`. That function's sha is pinned in `docs/mobile/repins.json`, and a change there would
  need a central re-pin.
- Erratum E5.

### P1-05 (major): city hills as a line graph. As proposed.
- Add one shared path helper for `filHills` and `filHair`, a quadratic through segment midpoints. Never use lineTo chords
  in either function.
- Inside a painted footprint on the city sheet, use stroke alpha 0.45 (hair) and 0.6 (index).
- Do not touch `filigree-contours.json`.
- Erratum E2.
- Accept:
  - `grep -c 'lineTo' ` inside both functions gives 0 (only the helper draws);
  - the capture `--only V3,V6 --metrics counts`: contour_hair counts are unchanged (V3 15, V6 ≥ 1);
  - A.imhof_F01 stays green;
  - the next review's reproduce verifier on the V6 crop.

### P1-07 (major): gesture frame cost. As proposed.
- In `filWash`, stop keeping one canvas over the whole window (1600² source stretched to 6400² CSS px at z 7).
- At each settle, draw only the view plus its quarter-screen margin (`filMargin(filInView())` ∩ FIL_WIN), at
  `min(source density, device px)`, into one canvas, and reset the overlay bounds to that box.
- No work in a zoom frame: Leaflet's zoom animation transforms the overlay.
- Keep the decoded source ImageData cached. The hex scans (`filHexFeats`) are unchanged.
- Then re-time. If the excess over toggle-off remains (the finding saw 17-33 ms with the canvases hidden), profile it and
  report the next cost (label DOM, path SVG, contour canvas) in the unit's report. Do not fix those in this unit.
- Accept (T1b's split loaf), with
  `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V3 --modes dense,sparse --metrics loaf --port 47953 --cdn-dir $CDN --out /tmp/fil4fix/W3-loaf`:
  - gesture `frame_p95_ms(on) ≤ frame_p95_ms(off) + 4`;
  - settle LoAF p95 ≤ 100 and max ≤ 200;
  - gesture filigree-named LoAFs = 0.
- Keep green: A.coast_edge_V4, C.pooled_edge_V6 (the washes' pooled edge) and KG-PAGE.
- **Split flag**: if the residual excess is not from the washes, raise a follow-up unit. Do not grow this one.

### P1-12 (major): ink eases in empty, names before ink. As proposed (after P1-07).
- Each canvas-painted layer reports ready when its first paint of the settle is on the canvas: filWash after W3's draw,
  the contour canvas, the fog canvas, the reserve and cover washes.
- `filArrive` for such a group waits for that ready signal, then eases. The paired name group starts 50 ms after it.
- Under reduced motion, everything shows at once on ready.
- `filLive`'s hide-at-once is unchanged.
- Accept:
  - T1c's per-frame appear metric on V1, V2, V3 and V6 reports `appear.violations` empty and
    `appear.by_view.*.ink_before_name === true`;
  - no frame has pane opacity > 0 with 0 inked px;
  - the punch's p.js check (`f12.vLFe/p.js`) no longer shows reserve opacity 1 with 0 px;
  - D.appear_V2 stays green.

### P1-21 (minor): Elder Chart washes the print out before its tiles load. As proposed (in W4 with P1-12).
- Keep an Elder "ready" flag, set on the Elder layer's `load` event (or the first full tileload set for the view).
- `filElderOn()` and `filLiveOp()` read ready instead of `map.hasLayer`.
- When ready, ease the base from b to b×(1−m) over ≤ 250 ms (instant under reduced motion).
- On an era swap, remove the old Elder layer only after the new one has loaded.
- Accept:
  - a playwright probe with the Elder tiles delayed 1.5 s (as `f12r2.Ni2w/e.js`): at +5 ms after zoom 3.2 → 3.45 the live
    base opacity equals b, and after load it reaches b×(1−m) within 250 ms;
  - D.elder_not_kept and D.stack_pull stay green.

### P1-13 (minor): stack metrics at V1. As proposed.
- Run the tiles/stack pass at the first view with `zoom ≥ 3.4` and sheet region (V2). Do not use `views[0]`.
- Before the round-trip, set `compare` and a non-default era.
- Switch each row off again after switching it on.
- Accept:
  - `--only V1,V2 --metrics stack,tiles` reports `stack.view === 'V2'`, `stack.elder_tiles > 0` and the G4.6 fields true;
  - `base_requests = 0` under every key.

### P1-14 (minor): side by side blanks the base below z 3.4. As proposed.
- In `filElderClip`, change the condition to `on=FIL.on&&c!=null&&map.getZoom()>=FIL_RANK_Z[2]-1e-9&&filElderOn()&&!CHART.on`.
  The guard goes before `filElderOn()` so the reviewer's anchor string no longer occurs as a substring.
- Accept:
  - the anchor check (the old line is gone);
  - a playwright probe on `#view=1448.6,1527.5,5.10&filigree=1&layers=old_survey,t&compare=0.5`: set `map._zoom=3.2`
    and fire `zoom` (a pinch frame), and curBase's container `style.clipPath` reads `''`.

### P1-15 (minor): the city sheet's refusals reach past the footprint. Needs the owner (Q4), then as proposed.
- Delete `FIL_PAST_OPEN`/`filPast` and both of their uses in `filSettle`.
- Delete the wrapper that caps the `on()` of structures, caravan halts and blazed paths at `Z_OPEN_MAX`. Each item's own
  `out()` (`filSheetAt(x,y,z)==='city'`) and placement already keep them off the footprint (S-s01-09, S-s01-14).
- **Do not start before:** the owner answers Q4; T1a's `counts_footprint` exists; and the central session has edited G4.10
  to judge city-sheet forbidden classes on `counts_footprint` (gate views and probes). Otherwise G4.10 goes red at V6 and PC1.
- This reverts central fix-D13; record that in its state file (central).
- Accept:
  - the punch check (PC1 keeps Pontorban, and its homestead, blazed_path, caravan_halt and cover_wash are > 0);
  - V6 and PC1 `counts_footprint` of every city-forbidden class = 0;
  - Aldorūs at 8.25 keeps its valley sheet.

### P1-17 / P1-18 / P1-19 (minor): mechanical page fixes. As proposed (W1).
- **P1-17:** add `@media (pointer:coarse){.fil-rows .fil-eld input[type=range]{height:44px}}`.
  Accept: in a touch context with the drawer open and the Elder Chart checked, the range input measures 44 CSS px tall at
  390×664 and at 844×340.
- **P1-18:** add `m.on('keydown',function(e){var k=e.originalEvent.key;if((k==='Enter'||k===' ')&&FIL.ov[id].op>0.5){e.originalEvent.preventDefault();open();}})`
  in `filOvMark`. Add the same in `filTideSign`, calling `filTideCard(n)` with its own fade test. This follows the existing
  `mk.on('keydown'` at the shipped markers.
  Accept: at `#view=1440,1520,7&filigree=1`, focusing a `.fil-ov` glyph and pressing Enter makes
  `#panel[aria-hidden=false]`, and so does Space.
- **P1-19:** bind `moveend` only for `filSettle`, `filCityRest` and `filElderSync`, and change the matching `off`.
  `filElderClip`'s `move zoom viewreset resize` stays.
  Accept: `grep -c "zoomend moveend',filSettle\|zoomend moveend',filCityRest\|'zoomend moveend',filElderSync" maps-site/index.html`
  gives 0. In a playwright probe, one `setZoom` with the animation produces exactly one change of `ATLAS.filigree`'s
  settled zoom (count `.fil-g` attach events through a MutationObserver: one batch per zoom).

### P1-20 (minor): perf caps not checkable from the capture. As proposed (T1b).
- `loafRun` keeps each entry's `scripts[].sourceURL/sourceFunctionName`. It splits entries into gesture (overlapping a
  zoom or pan under way) and settle (after zoomend/moveend).
- Report `loaf.settle.{p95_ms,max_ms}` and `loaf.gesture.{frame_p95_ms, loafs:{filigree,all}}` for on and off.
- Run loaf on the phone profile too.
- Keep the old keys (`p95_ms`, `frame_p95_ms`, `gesture_loafs`, `by_mode`) for the workflow's `loaf_p95_ms` read.
- Accept: `--only V2 --metrics loaf --phone 390x664@3` reports a non-null `loaf.settle`, `loaf.gesture.filigree`, and
  `phone.loaf`.

### P1-22 (minor): the appear gate is near-vacuous. As proposed (T1c).
- Run appearRead on one view per sheet (V1, V2, V3, V6). Drop the `!M.appear` latch.
- Step 0.05 across each class threshold ±0.5.
- Sample each group's computed opacity and its inked px per animation frame from the settle.
- Report the ease duration, name opacity against its ink, and any opacity above 0 below the threshold.
- Time lateness from the first painted frame after zoomend.
- Keep the top-level `appear.violations`/`below_minzoom_visible` (merged) for the workflow, and add `appear.by_view`.
- Risk: the stricter instrument may turn G4.7 and D.appear_V2 red until W4 (P1-12) lands. That is expected; the final
  review runs after W4.
- Accept: `--only V1,V2,V3,V6 --metrics appear` reports `appear.by_view` with 4 keys, `step 0.05`, and per-frame samples.

### G4.3: dense counts short on V3/V5. Needs the owner (Q3).
- See §1. No page or data change can put a coast, a town or a shield into V5, and V3's shortfall is frame edges.
- T1a adds the `windows` metric: per valley view, `count(bbox)` over the hexes whose centres lie in the frozen frame
  (V3: 1376,1472..1536,1568; V5: 1312,1536..1472,1632), on a page whose map holds that window plus one hex of margin
  (1792×1360 viewport at z 7). It also reports each hex's ground class (computed from `tools/filigree-dem.js` with the
  mint's ten tests, as `work/hexclass.js` does) and the six-per-land-hex targets of that window.
- After Q3 the central session edits `g43` in `.claude/workflows/filigree-4-review.js` (agents never edit `.claude/`) and
  writes a bible amendment record under `docs/filigree/amendments/` (E8).
- Accept: `--views docs/filigree/gates/views.json --only V3,V5 --modes dense --metrics counts,windows --port 47952` reports
  `windows.V3` and `windows.V5` meeting their six-per-land-hex targets (today: W3c and W5c ok, §1). The central re-score
  of G4.3 under the chosen rule is ok on V2-V5.

### G4.11: phone label gap 3 px / 1 px. Fix differently, in the bake (D3 + T0).
- In `place()`, a must-stand name tries the profile gap on its base anchors and then on **every** ring
  (`I.ext[i] ≤ I.placeRing`) before any gap-0 try. The gap-0 tries then go base first, then rings.
- In `solve()`, swap the loops to `for (const G of [P.gap, 0]) for (const RR of I.solveRings)`.
- The last-resort "first anchor clear … on any ring of EXT" tries the profile gap first too.
- After each profile run, write every placed pair under the profile gap, per step, into a new `tight: {fine:[…], coarse:[…]}`
  in `filigree-labels.json`. These are not failures, so the bake still exits 0.
- T0 adds `node tools/filigree-check.js label_gap`. It recomputes the bake's boxes from `filigree-labels.json` exactly as
  `work/gaps.js` does and fails on any coarse pair under 8 px.
- Accept:
  - `label_gap` gives `{"ok":true,"coarse_under":0}`;
  - the phone pages (portrait and landscape, every view) report `min_label_gap_px ≥ 8`;
  - D phone and D.phone_parity stay green (overlaps 0, names ≥ 12).
- If pairs remain after the reorder, ask Q5. Do not force them apart by dropping names (R1, R2 and S-s02-12 forbid it).

## 4. Owner questions (verbatim)

**Q1 (P1-04 + P1-06).** "At the city sheet the quarter names sit on the dense built grain: about 40% of each name box's
ground is under 4.5:1 against the label ink, and 2.8:1 on #95594f on a phone. The spec allows no halo and never masks
built_grain (§8.6). Which treatment do you want? (a) a feathered patch of the chart's own open-ground cream under each
arrived city name: the name box plus 4 CSS px, a soft edge, alpha about 0.65, below the fog and the names, badges kept
clear (recommended); (b) erase only the table map's own built_grain under the name boxes and leave the chart painting
as it is (measured: the painting alone still leaves about 40% under 4.5:1, so this alone may not reach 4.5:1); (c) no
ground change: the label bake moves each city name to its least-ink anchor and holds a name that finds no anchor at
4.5:1."

**Q2 (P1-08).** "With the table map on, entering the region sheet fetches 0.85 MB and entering the valley sheet 1.45 MB
(the 1x and 2x copies of mask, cover and reserves both load), against the spec's proposed 150 KB a sheet entry on a phone.
Cheap cuts (relief at 4 bits: 268 to 81 KB; one copy per device pixel ratio; unused PNG channels dropped; contour points
delta-encoded; contours fetched only from the valley sheet) bring a valley entry to about 0.4-0.5 MB. Only cutting the
paint rasters and the contour hair into per-window chunks meets 150 KB, and the README counts a new tile pyramid as out of
scope. Which do you want? (a) per-window chunks, a new tiled data format (large; built as bake, page and capture units)
to meet 150 KB; (b) the cheap cuts now, and the cap re-set to the measured figure as a spec erratum: the spec marks
/perf as 'proposed ceilings, not measured' (recommended); (c) no byte work, the cap re-set by erratum only." (For (b) or
(c), the central session must also give the F09 finder the new figure. It reads only the frozen /perf, so without that
the re-run raises the same major.)

**Q3 (G4.3).** "G4.3 applies the bible's valley numbers to every open valley view. Those numbers were set on the 4×4 hex
window round Aldorūs: 16 contour, height and landform, 15 steading and path, 3 shore, 1 shield and town name. The frozen
V3 frame (a 1280×720 map at z 7) is 160×90 atlas px, about 14 hexes, and the water of two of its three coast hexes lies 3
to 9 px outside it. V5 is the inland plateau, with no coast, town or shield within reach, so no drawing can pass V5 as
written. How should G4.3 score a valley view? (a) each valley view counted on the hexes whose centres lie in its frozen
frame, on a page that shows those hexes whole, against the six per land hex of their ground classes: V3 needs 15
contour, height and landform, 14 steading and path, 10 cover, 3 shore and 1 shield, town and river; V5 needs 15 of each
of its six. Both pass today as measured (recommended); (b) every valley view against the six per land hex scaled by the
land area in its frame: V3 passes today, but V5 stays 1-2 short on heights, landforms and paths whose points sit on hex
edges just outside the frame; (c) keep the literal numbers and re-freeze V3 and V5 (a Job 1 re-run, R17). For
reference, V3 counted on the bible's own 4×4 window already meets the literal numbers: 16, 16, 16, 30, 16, 16, 3, 1, 2,
4."

**Q4 (P1-15).** "Past z 8 near Epēshu, the city sheet's refusals (steadings, paths, halts, cover) now apply to the whole
view, so the valley ground outside the footprint loses them. That was a central fix (fix-D13) to pass the whole-view
forbidden count of G3.D10. Spec rules S-s01-02 and S-s01-14 say the valley sheet holds outside a painted footprint at
every zoom from 6. Which reading do you want? (a) the city sheet's forbidden classes are judged inside the painted
footprint only: fix-D13 is reverted, the valley ground round Epēshu keeps its steadings, paths, halt and cover, and G4.10
counts forbidden classes inside the footprint (recommended); (b) keep fix-D13 (nothing from the valley sheet past z 8 in a
view that meets a painted city) and record S-s01-14's exception as an erratum."

**Q5 (G4.11, ask only if pairs remain after D3).** "Some names on a phone still stand closer than the 8 px coarse gap,
because R2 makes every held-back name appear by its desktop threshold plus 0.5 zoom and no anchor 8 px clear exists then.
Which rule gives way? (a) the bound: a coarse-pointer name may wait one more step band for an anchor 8 px clear, never
past its sheet's band (recommended); (b) the gap: allow down to 4 px for a name at its bound, as an erratum to /spacing;
(c) neither: hold the lower-ranked neighbour back instead (it was already arrived, so this breaks R1's 'never dropped
once arrived')."

## 5. Keep-green sets

`$CDN=/tmp/claude-0/s/848456082722/scratchpad/cdn`. Every capture command gets its own `--port 479NN` and `--cdn-dir $CDN`,
because `filigree-capture.js` defaults to 8544. Before any browser run, wait until
`pgrep -f "tools/filigree-capture.js|tools/mobile-capture.js --atlas|anchor-measure"` is empty and
`/tmp/annals-mobile-capture.lock` is absent. Run one capture at a time.

- **KG-SYN**:
  `node -e 'const fs=require("fs");const s=fs.readFileSync("maps-site/index.html","utf8");const re=/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g;let m,n=0;while(m=re.exec(s)){n++;try{new Function(m[1])}catch(e){console.error("block "+n+": "+e.message);process.exit(1)}}console.log("OK "+n)'`
  gives `OK 1`.
- **KG-DATA** (after any regeneration):
  - `node tools/filigree-bake.js --check` (principal 3, ridges 31, promoted 69, outside_window 0, height_mismatch 0);
  - `node tools/filigree-rivers.js --check`;
  - `node tools/filigree-check.js rivers_overlap`;
  - `node tools/filigree-check.js imhof_F01`;
  - the B.names_for_owner and B.gazetteer_prov one-liners verbatim from `sheet-spec.json /checks/B`;
  - `node tools/build-offline-manifest.js --check`;
  - determinism: each generator run twice gives byte-identical outputs (sha256), and
    `grep -n "Math.random\|Date.now" tools/mint-names.js tools/filigree-bake.js tools/filigree-labels.js` shows no use in a generation path;
  - every new filigree-check subcommand from T0 (names_canon, homographs, paths_dry, halts_shore, coast_road_span,
    city_clip, label_gap).
- **KG-PAGE** (after any page unit): KG-SYN, then the spec /checks capture commands with `--port 479NN --cdn-dir $CDN`
  appended: A.coast_edge_V4, A.toggle_off, B.one_shield, C.city_rest_V6, C.fog_V6, C.pooled_edge_V6, D.stack_pull,
  D.appear_V2 (may be red between T1c and W4, see P1-22), D.toggle_off_requests, D phone, D.phone_parity. Then
  `node tools/filigree-check.js elder_keep` and `node tools/filigree-check.js keep_off`.
- **KG-TRACKS** (every unit): `node tools/street-drift.js` exits 0; `node tools/living-drift.js` exits 0;
  `node tools/living-drift.js --hold` and `node tools/anchor-drift.js --hold` print `"ok":true` (preflight: `busy` empty,
  lock not held).
- **Mobile**: no unit except P1-08 (D5/W8) changes what the mobile capture sees, because the table map is off there.
  For D4 (regeneration), only `maps-site/data/offline-manifest.json` byte totals move. The atlas keep row prints
  `Number((bytes/1e6).toPrecision(2))+' MB'` = "about 42 MB" from 41,629,945 B, and P1-01/09/10/11/16 change it by kilobytes.
  P1-08 can move it by about 1 MB ("41 MB"), so D5/W8 need a mobile accept file (pattern `docs/mobile/accept/*.json`, with
  `declared_change_keys` for the atlas keep-size and manifest bytes) and a central before/after
  `tools/mobile-capture.js --atlas` run. No unit may touch `genCityCanvas` (pinned in `docs/mobile/repins.json`) or call
  `createPane` outside the FILIGREE block's existing `filPaneMake` (UG7).

## 6. Errata owed (central records, README form; sheet-spec.json is unchanged)

Record each item as the README does for U30 and G3.D10, in a central record such as `state/4-fix/<unit>.json`
`central_acceptance:{date, by:'central (not a Job 4 agent)', failed_element, why, erratum_owed:'… ; owed to the next spec
cut with S-s12-03 and the G3.D10/G4.10 must reading. sheet-spec.json is unchanged.'}`.

| id | with | erratum owed |
|---|---|---|
| E1 | P1-02 | §9.3 / S-s03-11..15: "a city name whose chart point the registration clip removes is held, not lettered"; §8.6/§9: "a park_void counts only when at least half its ring survives the clip; Māmban is clipped to 16%". |
| E2 | P1-05 | §12 `/relief`: "on the city sheet, inside a painted footprint, the city hills draw as curves through segment midpoints at alpha 0.45 (hair) and 0.6 (index)". |
| E3 | P1-09 | §6.7 halt table: "H2 and H3 (landings at Tamaron and Mago) are held: a sea-lane end is resolved by its end name, the town is the waystation; sheet one draws one halt (H1, the ford)"; and "a lane end's card names the other end". |
| E4 | P1-11 | §6.5: "the rust road runs the printed coast road's whole length inside the window, from Lepon (1146.1,1427.1) to the window edge at x 1860 (traced edges epeshu~lepon and mago~nhagi); the sheet-one vertex list is its first drawing only". |
| E5 | P1-04/06 (Q1) | §8.6 `/spacing/masking`: per the answer, a new "ground patch under city names" entry (a), `built_grain` moved from `never` to erase-under-city-names (b), or the chart-ground bar in §9.3 lowered (c). |
| E6 | P1-15 (Q4) | G3.D10/G4.10 reading and S-s01-14: "a city sheet's forbidden classes are judged inside the painted footprint" (a), or "past Z_OPEN_MAX a view meeting a painted footprint holds the city sheet's refusals over the whole view" (b). |
| E7 | P1-08 (Q2) | `/perf/bytes/sheet_entry_phone_max` re-set from the measured figure (b or c). |
| E8 | G4.3 (Q3) | Bible amendment (`docs/filigree/amendments/<date>-g43-items.json`, an ops record as in the 2026-12-28 files): "a valley view's numbers are the six per land hex of the hexes centred in its frame, counted on a page that shows them whole" (a). |
| E9 | G4.11 (Q5, if asked) | `/spacing` or R2 per the answer. |

**Central edits owed (not agents; `.claude/` is central-only):**
- C1: `g43` per Q3, reading T1a's `windows`.
- C2: G4.10's forbidden test reads `counts_footprint` for city-sheet views and probes per Q4. This needs
  `MET_KEYS`/extraction to carry it.
- C3: per Q2 (b)/(c), the F09 lens `reads` line names the owner answer.
- C4: `docs/filigree/owner-answers.json` records Q1-Q5.
- C5: POLISH entries for these units directly above the Filigree 4 entry (R16). This fix cycle is review cycle 2 of at most 2.
- C6: state records for the fix-D13 revert (Q4a) and E1-E9.

## 7. Measurement runs (done 2026-12-31, after the capture lock cleared)

1. G4.11 pairs: `node /tmp/claude-0/s/848456082722/scratchpad/f4fix/cap/tools/fc.js --views docs/filigree/gates/views.json --modes dense --phone 390x664@3 --metrics labels,phone --port 47950 --cdn-dir $CDN --out …/f4fix/meas/phone-p`
   and the same with `--phone 844x340@3 --out …/meas/phone-l`. `fc.js` is a scratch copy of the capture that adds
   `phone.close` per view. The results are in §1 and reproduce the review's 3 px and 1 px.
2. G4.3 windows: `node tools/filigree-capture.js --views …/f4fix/meas/v3only.json --cells …/f4fix/meas/windows.json --modes dense --metrics counts --viewport 1792x1360 --port 47951 --cdn-dir $CDN --out …/f4fix/meas/win`.
   The results are in §1. The windows file is also the template for T1a's `windows` metric.

## 8. Units, stages and lanes

maps-site/index.html is one file, so lane P runs strictly in order. D1, D2 and D3 only change tool code and run no
generator, because the generators write repo data that the page captures read. D4 regenerates everything once, in the
/generators order, and carries the data acceptance of D1-D3. The other lanes each own one file, and different lanes
may run at the same time. Data regeneration (D4, and D5 for P1-08) never overlaps a page unit's acceptance captures.

| stage | lane P (maps-site/index.html) | lane T (tools/filigree-capture.js) | lane C (tools/filigree-check.js) | lane M (tools/mint-names.js) | lane B (tools/filigree-bake.js) | lane L (tools/filigree-labels.js) | lane G (generated data) |
|---|---|---|---|---|---|---|---|
| 0 (central) | owner Q1-Q4 asked; C1-C6 prepared | | | | | | |
| 1 | **W1** P1-14/17/18/19 + P1-02 voids | **T1a** P1-13 + metrics (phone.close, counts_footprint, windows) | **T0** check subcommands | **D1** P1-01/16/10 | **D2** P1-09/11 | **D3** P1-02 hold + G4.11 (+Q1c) | |
| 2 | (no page capture while D4 runs) | (no capture while D4 runs) | | | | | **D4** regen chain + all D1-D3 data acceptance (after D1, D2, D3, T0) |
| 3 | **W2** P1-15 (only once Q4, T1a, D4 and C2 are done; else W2 slots in after W7) | **T1b** P1-20 + name_contrast + sheet_entry (after T1a, D4) | | | | | |
| 4 | **W3** P1-07 (after W1, D4, T1b) | **T1c** P1-22 (after T1b) | | | | | |
| 5 | **W4** P1-12 + P1-21 (after W3, T1c) | | | | | | |
| 6 | **W5** P1-03 | | | | | | |
| 7 | **W6** P1-05 | | | | | | |
| 8 | **W7** P1-04/06 (after Q1, T1b) | | | | | | |
| 9 | **W8** P1-08 page (after Q2, W3) | | | | **D5** P1-08 bake (after Q2) | | D5's regeneration is committed with W8 |
| 10 (central) | full checks: KG-*, the 25 spec /checks, the 7 new filigree-check subcommands, then the Job 4 review re-run (`filigree-4-review`, cycle 2) | | | | | | |

Split flags:
- P1-07 splits if the residual excess is not from the washes.
- P1-08 under Q2 (a) becomes D5a (chunk writer), D5b (contours), W8a (chunk loader) and T1d (per-entry phone bytes).
- P1-22 is its own unit (T1c), apart from the other capture work.
- P1-04/06 are one unit.
- P1-12 is sequenced after P1-07 because it hooks the wash's first paint.

Determinism: D1-D3 and D5 stay keyed-stream (xmur3 → mulberry32) or pure. No `Math.random` or `Date.now`, and two runs
are byte-identical.

Voice and canon: new minted names come only from lexicon roots with the existing generics. A homograph or a canon alias
(`wiki-places.json` "Other Names") is re-drawn. Every name goes to `names-for-owner.md`. No new player-facing strings are
added, apart from the card's corrected "bound for" target (an existing string with a new value).
