# The table map: sheet spec

Date: 2026-12-26. Job: Filigree 2 (planning). Machine copy: `docs/filigree/sheet-spec.json` (same date, same decisions). Each decision names the JSON pointer that holds it; where text and JSON ever disagree that is a defect to report, and the JSON value is the one the build reads.

## 1. What this is and how to read it

The table map is an optional layer of ink and wash (the "filigree") laid over the atlas's painted print of Leponnia, so that a table of players can read the ground: the shore, the river, the one coast road, the heights, the named places and, closer in, every knoll, steading and track. It is switched on and off as one thing (section 10). With it off the atlas is exactly what ships today, except for these changes, which hold whether the switch is on or off: on a coarse-pointer screen the layers list sits in the table drawer, where R18 puts the switch's row (section 10.5); the moveend writer, `setHash` and the two hash clears keep the hash's tail (with the switch off, the dormant state keys and unknown keys exactly as the hash held them) instead of dropping everything after `#view` (section 10.6); the shipped Tribute-Yard and Tribute-Barn names and the harvest-tribute description stand (R10, "Renames"); in the sim (`index.html`) the tidings line under the chronicle head with its own keep, and the two seed readers anchored to `(^#|&)s=` (S-s04-31, section 10.7); and the shared tap resolver's long-press hold is 600 ms, not today's 500 ms (owner-answers.json `long_press`, S-s03-17).

Units and words used throughout:

- **Atlas px**: the print is 4390 x 2188 px; x runs right, y runs down, origin top left. All geometry here is in atlas px.
- **Zoom (z)**: the atlas's map zoom. At z 4 one atlas px is one CSS px; each whole zoom step doubles it. Screen scale = 2^(z - 4) CSS px per atlas px, so at z 5.1 one atlas px is 2.144 CSS px.
- **Heights**: metres above the sea, read from the heightfield embedded in the sim (`EPESHU_HF_URI` in `index.html`, decoded by `tools/filigree-dem.js`). It covers only the **window** x 1060 to 1860, y 1240 to 2040, in 768 x 768 cells of about 1.04 atlas px. Outside the window nothing is derived or invented.
- **Hex**: one 32 x 32 atlas px cell; cell (cx, cy) is the box [32 cx, 32 cy, 32 cx + 32, 32 cy + 32].
- **Class**: every feature belongs to one snake_case class id (`road_rust`, `town_name`, `spot_height` ...). Counts, labels, checks and the drawing's `data-class` attributes all use these ids.
- **Rank**: the zoom at which a name or mark arrives (section 8). Rank decides when, never how it is inked.
- **Rule ids**: `S-sNN-MM`, listed in full in section 21 and in `/rules`, each with the density-bible rule ids (`B-xx`) it serves.
- **Time**: years After the Binding (A.B.); the campaign present is 1374 A.B. The nine Kembar are the gods; the gas giant Tamar's daily dark hour is canon.

Fixed values the build reads (each is stated again in its own section; the JSON pointer holds the same value):

| value | answer | JSON pointer |
|---|---|---|
| region sheet (sheet one) begins at | z **4.2** | `/sheets/region/band/0` |
| city sheet begins at | z **7.5** | `/sheets/city/band/0` |
| river town (the one shield) | **Aldorūs** | `/picks/river_town/name` |
| painted city | **Epēshu** | `/picks/painted_city/name` |
| rust coast road, day colour | **#7e2f1c** | `/palette/rust_road/day` |
| ocher arterial, day colour | **#a46a14** | `/palette/ocher_arterial/day` |
| rose-brown built grain, day colour | **#95594f** | `/palette/rose_brown_block/day` |
| contour hair line, day colour | **#7a6248** | `/palette/contour_hair/day` |
| minimum label gap, desktop reference (1366 x 768, fine pointer) | **6** CSS px | `/spacing/desktop_control/min_gap_px` |
| minimum label gap, phone portrait 390 x 664 at DPR 3 | **8** CSS px | `/spacing/phone_portrait/min_gap_px` |
| rank-3 names (ridges and promoted tops, with their heights) arrive at | z **4.2** | `/label_ranks/3/threshold` |
| desktop size of a ridge or knoll name | **12** CSS px | `/label_ranks/type/landform_name/size_px` |
| desktop size of a rank-3 landform name (ridge or promoted top) | **12** CSS px | `/label_ranks/3/size_px` |
| opacity of the baked hillshade over the print (shadow ceiling) | **0.6** | `/relief/hillshade/opacity` |
| relief light azimuth (degrees clockwise from north) | **315** | `/relief/light_azimuth_deg` |
| table-map toggle row height on a coarse pointer, at least | **44** CSS px | `/toggle/coarse_row_min_height_px` |
| arterial and street names arrive at | z **8.5** | `/city_rule/type/street_names_min_zoom` |
| an arrived layer eases over at most | **0.25** zoom | `/appear/arrive/max_zoom` |
| ... and at most | **250** ms | `/appear/arrive/max_ms` |
| sim days of the committed tidings sample | **400** days | `/notices/sample/sim_days` |
| overlay ids, fixed write order (hash `layers` grammar) | **old_survey, structures, caravan_halts, blazed_paths, muster_days, shut_ways** | `/overlays/order` |
| overlay stack, bottom to top | **old_survey, blazed_paths, structures, caravan_halts, muster_days, shut_ways** | `/overlays/stack` |

## 2. Ground picks (`/picks`)

| pick | choice | atlas px |
|---|---|---|
| coast | C1 (Pēshunor north coast, Epēshu-Sokundo-Kanae-Rhup-Tamaron) | sheet one covers it |
| river town | **Aldorūs** (a village on its river, inland of Sokundo) | 1448.6, 1527.5 |
| painted city | **Epēshu**, the Marble City (`/picks/painted_city`, also `/picks/city`) | 1236.1, 1415 |

Places come from `maps-site/data/city-anchors.json` as it stands at bake time.

## 3. The four sheets and their zoom bands (`/sheets/*/band`)

A sheet is a zoom band over the same ground. Each answers one question.

| sheet | band (z) | middle | question | edges |
|---|---|---|---|---|
| country | 2.55 to 4.2 | 3.375 | where is the coast, the river, the one town? | no lower edge: it holds at every zoom under 4.2, the map floor included; 2.55 is the whole-chart zoom of a 1280 x 800 window and serves only to give the band a middle; 4.2 = `Z_TIER_C` |
| region | 4.2 to 6 | 5.1 | which valley do we commit to? | 4.2 up to but not including 6; 6 is the one new filigree constant |
| valley | 6 to 8 | 7 | what is around us? | 6 to 8 (`Z_OPEN_MAX`); outside a painted city the valley sheet also holds above 8 |
| city | 7.5 to 9.88 | 8.69 | where are the park, the arterial and the fog? | 7.5 = `Z_TIER_D`, inside a painted city's footprint only, up to the city's own `cityMaxZ`: for Epēshu as registered (chart 2863 x 3072 px over a footprint 52 atlas px tall) 4 + log2(3072 / 52) = **9.88**; never past `Z_STREET` 11.5 |

- The sheet is decided per ground point: city if z >= 7.5 and the point is inside a painted city's footprint (`cityBox`); else valley if z >= 6; else region if z >= 4.2; else country. A painted city is an anchor whose detail chart is labelled CITY CHART; inside the window that is Epēshu alone. A seeded (generated) town plan is not a painted city and never makes a city sheet.
- Every edge is an absolute zoom. None is read from `fitZoom`, `TIER_CEIL`, the tier classes, the window size or the pixel ratio.
- The middle of each band is the zoom of the frozen test views and of a held sheet opening on its place: country 3.375, region 5.1, valley 7, city 8.69. (`gates/views.json` writes the country middle rounded, 3.38; it is the same view.)
- The DM may hold a sheet with `sheet=<country|region|valley|city>&at=<place>` in the address (section 7 and 10). A held sheet keeps the zoom inside its band.

## 4. Paint order (`/paint_order`) and panes (`/paint/panes`)

The table map paints in this order, from the bottom (painted first) to the top (painted last):

1. `relief`: shaded slopes (and the cover wash beneath them: valley sheet only; outside a painted footprint once the city sheet holds)
2. `contours`: 5 m contour hair, index lines, form lines
3. `water`: pooled shore, flat sea wash, traced rivers, river forks
4. `rust_road`: the one continuous rust coast road over its pale casing
5. `reserves`: the washes of the named reserves
6. `homesteads`: homestead dots
7. `names_heights`: every name and height, with its point mark (peak triangle, spot dot, the one shield; halt marks ride `pFilHalt` 474 in the over group)
8. `city_grain`: inside a painted city: city tone, built grain, park voids, ocher arterials, contour hills
9. `fog`: the fog wash over a city's built grain

So `rust_road` is painted 4th and `fog` 9th. Names are painted before city grain and fog yet never lie under either: names and heights ride their own pane above the fog (`pFilName`), fog is cut away under every name box, and over a city the fog lies over paint only (grain, voids and water), never over a name. The panes make this so, because the opaque city chart would otherwise hide names on the city sheet. `/paint_order` keeps the id sequence the Job 2 gate reads (the density bible's B-44 list, names_heights 7th); the drawn stack is the pane table below, in which names and heights ride `pFilName` above city grain and fog, and inside the city_grain step the contour hills are multiplied over the grain (section 9.2). The bible's B-44 keeps this id sequence and is owed only a pane note (section 20, "Owed to the bible").

Pane plan (z-index). Every paint pane sits between 402 and 469; the point marks and names of step 7 sit just above the overlay group:

| content | pane | z |
|---|---|---|
| the Elder Chart tiles | `tilePane` | layer zIndex 0 |
| the live base raster | `tilePane` | layer zIndex 1 |
| the Elder Chart's dead roads and regrown wood (its old names ride `pFilName` 476) | `pFilElderInk` | 401 |
| cover wash (valley sheet only; outside a painted footprint once the city sheet holds) | `pFilCover` | 402 |
| relief shadow wash | `pFilShade` | 403 |
| relief light wash | `pFilLight` | 404 |
| contours (hair, index, form lines) | `pFilContour` | 405 |
| water (pooled shore, sea wash, rivers, forks) | `pFilWater` | 406 |
| rust road and casing | `pFilRoad` | 407 |
| reserves | `pFilReserve` | 408 |
| homestead dots | `pFilHome` | 409 |
| shipped realm, district, trail, lane, way and route lines | `pRealm..pJTrail` | 410-416 |
| filigree city tone (valley and city sheets, the painted city only) | `pFilCityTone` | 448 |
| the shipped city tone / the painted city | `pCityWash / pCity` | 449 / 450 |
| park and chart-shore pools on the canon chart | `pFilCityPool` | 451 |
| built grain, park voids, ocher arterials and contour hills inside a painted footprint (/city_rule/panes/pFilCity) | `pFilCity` | 452 |
| fog | `pFilFog` | 460 |
| blazed paths | `pFilPath` | 470 |
| wells, folds and shrines (every structure) | `pFilStruct` | 472 |
| caravan halts | `pFilHalt` | 474 |
| peak triangles, spot dots, the one shield | `pFilMark` | 475 |
| every overlay name and height numeral | `pFilName` | 476 |
| muster days | `pFilMuster` | 648 |
| shut ways | `pFilShut` | 649 |

A filigree pane exists only while its layer is on, the switch is on and the view is inside one of its sheets' bands; otherwise its element is removed, never left at opacity 0. Shipped marker panes (618-645) stay above every filigree pane except the tidings panes `pFilMuster` 648 and `pFilShut` 649; `pCityPOI` (650), tooltips and popups stay above every filigree pane.

## 5. What each sheet must draw, and must not (`/sheets/*/must`, `/sheets/*/must_when`, `/sheets/*/forbidden`)

| sheet | must draw (class, bible rule) | only while (must_when) | must not draw |
|---|---|---|---|
| country | `principal_peak` (B-06), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `road_rust` (B-16), `town_shield` (B-20) | `old_survey` (B-40, when elder_chart_on: its tiles only), `muster_day` (B-41, when tidings_on: the bandit-held hatch only) | `spot_height`, `landform_name`, `contour_hair`, `river_fork`, `blazed_path`, `caravan_halt`, `town_name`, `homestead`, `structure`, `cover_wash`, `reserve_wash`, `city_tone`, `built_grain`, `park_void`, `arterial`, `fog_wash`, `block_label`, `rest_pin`, `shut_way` |
| region | `principal_peak` (B-06), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `road_rust` (B-16), `town_shield` (B-20), `spot_height` (B-08), `landform_name` (B-07), `caravan_halt` (B-18), `town_name` (B-19), `reserve_wash` (B-24) | `old_survey` (B-40, when elder_chart_on), `muster_day` (B-41, when tidings_on), `shut_way` (B-42, when tidings_on) | `contour_hair`, `river_fork`, `blazed_path`, `homestead`, `structure`, `cover_wash`, `city_tone`, `built_grain`, `park_void`, `arterial`, `fog_wash`, `block_label`, `rest_pin` |
| valley | `principal_peak` (B-06), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `road_rust` (B-16), `town_shield` (B-20), `spot_height` (B-08), `landform_name` (B-07), `caravan_halt` (B-18), `town_name` (B-19), `reserve_wash` (B-24), `contour_hair` (B-11), `river_fork` (B-14), `blazed_path` (B-17), `homestead` (B-21), `structure` (B-23), `cover_wash` (B-25), `city_tone` (B-57), `fog_wash` (B-37) | `old_survey` (B-40, when ruin_hex_or_elder_chart_on), `muster_day` (B-41, when tidings_on), `shut_way` (B-42, when tidings_on) | `built_grain`, `park_void`, `arterial`, `block_label`, `rest_pin` |
| city | `principal_peak` (B-06), `spot_height` (B-08), `landform_name` (B-07), `contour_hair` (B-11), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `river_fork` (B-14), `road_rust` (B-16), `town_name` (B-19), `city_tone` (B-57), `built_grain` (B-33), `park_void` (B-35), `arterial` (B-36), `fog_wash` (B-37) | `old_survey` (B-40, when elder_chart_on), `muster_day` (B-41, when tidings_on), `shut_way` (B-42, when tidings_on) | `blazed_path`, `caravan_halt`, `town_shield`, `homestead`, `structure`, `cover_wash`, `reserve_wash`, `block_label`, `rest_pin` |

In words: the country sheet draws the principal peaks, the shaded slopes, the river, the pooled shore, the rust coast road and the one shield, and nothing smaller than the one town (no height numeral, no ridge name, no settlement name of its own: the print letters the towns). The region sheet (sheet one) adds heights, ridge and top names, caravan halts, town names and the reserves as named washes; contour hair, river forks, blazed paths, homesteads, structures, cover, city tone and fog wait for the valley sheet. The valley sheet adds those, so every land hex carries its six. The city sheet adds built grain, park voids, ocher arterials and fog over the paint (grain, voids and water); no homestead, structure, halt or reserve name lies inside a painted footprint, so crossing into the city sheet removes nothing.

The Elder Chart's old names (`old_survey`) and the herald's tidings (`muster_day`, `shut_way`) are drawn only while the reader has their row on, and are listed under `must_when`; the one exception is a ruin hex's old name, which the valley sheet always carries. Below the region entry (on the country sheet) the Elder Chart shows only its tiles and the tidings only the hatch of bandit-held country; old names, the Elder Chart's ink and every tidings sign or stretch arrive at 4.2 (rank 3), so the country sheet holds nothing smaller than the one town (B-47) and refuses shut ways, whose marks are all signs and stretches.

What arrives on a sheet stays on every closer sheet: the shaded slopes, the pooled shore, the river, the rust coast road and the principal peaks from the country sheet; the one shield at Aldorūs on the country, region and valley sheets.

**The blank-hex six.** From the valley entry (z 6.0) on, no land hex inside the window may be empty: each carries the six classes its ground class names, each instance sourced inside the hex. Every member of every six arrives by z 6.0 on the desktop: its point marks (a knoll's spot dot, a homestead dot) and its unlettered classes are present from 6.0 on every pointer, and the desktop places every rank-5 name at 6.0 (`/spacing/desktop_by/5`); on a coarse pointer a crowded rank-5 name may be held back to 6.5 at the latest (section 8.5). Every `--cells` read of a fixture hex is taken at z 7, the valley middle (`/fixtures/cells_read`).

| ground class | its six, in order |
|---|---|
| no_dem | (none: nothing is owed) |
| open_sea | (none: nothing is owed) |
| painted_city | city_tone, fog_wash, contour_hair, spot_height, landform_name, town_name |
| river_town | town_shield, town_name, river_line, contour_hair, spot_height, landform_name |
| ruin | old_survey, town_name, contour_hair, spot_height, landform_name, cover_wash |
| islets | coast_edge, contour_hair, spot_height, landform_name, homestead, cover_wash |
| coast | coast_edge, contour_hair, spot_height, landform_name, homestead, blazed_path |
| hill | contour_hair, spot_height, landform_name, relief_shade, homestead, blazed_path |
| settlement | town_name, contour_hair, spot_height, landform_name, cover_wash, blazed_path |
| open_ground | contour_hair, spot_height, landform_name, cover_wash, homestead, blazed_path |

Fixture hexes (frozen in `docs/filigree/gates/hexes.json`; one hex = 32 atlas px):

| id | cell | bbox | ground class |
|---|---|---|---|
| F01 | 51,50 | 1632,1600,1664,1632 | hill |
| F02 | 43,49 | 1376,1568,1408,1600 | open_ground |
| F03 | 41,47 | 1312,1504,1344,1536 | open_ground |
| F04 | 43,51 | 1376,1632,1408,1664 | open_ground |
| F05 | 42,45 | 1344,1440,1376,1472 | hill |
| F06 | 48,47 | 1536,1504,1568,1536 | coast |
| F07 | 40,43 | 1280,1376,1312,1408 | islets |
| F08 | 50,43 | 1600,1376,1632,1408 | open_sea |
| F09 | 45,47 | 1440,1504,1472,1536 | river_town |
| F10 | 38,44 | 1216,1408,1248,1440 | painted_city |
| F11 | 35,44 | 1120,1408,1152,1440 | ruin |
| F12 | 83,6 | 2656,192,2688,224 | no_dem |

So fixture F02 (cell 43,49) is `open_ground`, and its six are, in order: contour_hair, spot_height, landform_name, cover_wash, homestead, blazed_path.

## 6. Sheet one, drawn (`/sheet_one`)

Sheet one is the region sheet over the Pēshunor north coast: bbox x 1216 to 1760, y 1376 to 1664 (544 x 288 atlas px). In a 1280 x 800 window the whole box is on screen at `#view=1488,1520,5.10`. Draw it as it stands at **z 5.1**, the region band's middle. Everything below is the full recipe; a drafter needs nothing else. Its machine copy is `/sheet_one/draft`.

### 6.1 Frame and base

- Canvas: the root element is `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1216 1376 544 288" width="1088" height="576">` (`/sheet_one/draft/viewbox`): the viewBox is the sheet box and every coordinate inside it is in atlas px; the root width and height are always 1088 x 576, 2 px per atlas px, the base image's own pixel size, with no `preserveAspectRatio` attribute (the default; the ratios match exactly). A renderer may scale the whole drawing (for example to 1600 px wide); nothing inside it changes.
- Land and water: the print's coast is given as one outline, `/paint/mask/sheet_one/land_d` (an SVG path in atlas px, 19 rings, fill-rule evenodd), derived from the base image. It is the only coast the drawing uses. Land = that path; water = the sheet box drawn counter-clockwise, `M1216 1376 V1664 H1760 V1376 Z`, followed by the same path (`water_d`, written out in full at `/paint/mask/sheet_one/water_d`). Every one of the 19 land rings runs clockwise on screen (y down) and no ring lies inside another, so the box wound against them makes `water_d` the water under `clip-rule` evenodd and nonzero alike, and `land_d` the land under either rule. Never write the box clockwise (`M1216 1376 H1760 V1664 H1216 Z`) in `water_d`: wound like the rings, it gives every land point winding 2, and a renderer that falls back to nonzero then washes all the land. Water is the open sea north of the coast (the NW corner west of Epēshu and the water between the islets included), Āglaz's water at the west edge (about x 1216-1265, y 1546-1608) and the water beyond the south-west shore (about x 1216-1239, y 1628-1664). Every print islet north of Epēshu is land, with its own ring. Put the five `defs` of `/paint/mask/sheet_one/svg/defs` (clip paths `#land` and `#water`, filter `#ink-off`, masks `#no-ink` and `#off-road`) in a `<defs>` before the base, with `<land_d>` and `<water_d>` replaced by those two paths and `<road_d>` by the road path of 6.5 (`/sheet_one/draft/road/d`). Nothing inside `clipPath`, `mask` or `filter` carries a fill or stroke attribute, except the content of mask `#off-road` (6.6), and the outline is never stroked as a line of its own (the shore band of 6.4 is the one exception, and it is clipped to water).
- Base: `docs/filigree/spec/assets/sheet-one-base.jpg` is the print over exactly this box at 2 px per atlas px (1088 x 576 px; origin 1216, 1376; see `sheet-one-base.json`). Embed it as `<image href="<base_href>" x="1216" y="1376" width="544" height="288"/>` before the first layer group, and give the `<image>` inside mask `#no-ink` (`/paint/mask/sheet_one/svg/defs`) the same `<base_href>`. `<base_href>` must resolve from the directory the drawing is written to (`/sheet_one/draft/base/href`): it is the path of `docs/filigree/spec/assets/sheet-one-base.jpg` relative to the SVG file's own directory (`assets/sheet-one-base.jpg` for a drawing in `docs/filigree/spec/`, `../../spec/assets/sheet-one-base.jpg` for one in `docs/filigree/cold/<X>/`), or a `data:image/jpeg;base64,` URI of that same file's unchanged bytes. Both forms are conformant and render identically; never an absolute path, a `file:` or web URL, or a href that does not resolve from where the SVG lies. The drawing is the only file written: the base is never copied, re-encoded or resized beside it. The print is the paper: never a flat fill. The print's own lettering, rings, dotted roads, coast stroke and dashed sea-lanes stay exactly as printed and at full dark ink: nothing moves them and no wash lies over them. Every wash element (relief rects, sea wash, shore band, reserve washes) sits in a group with `mask="url(#no-ink)"`, the mask built from this same base image: black (wash alpha 0) wherever the print is darker than luma 110, white (wash kept) where it is lighter than about luma 123. Only drawn line work (the rust road and its casing, the rivers) and the overlay marks and type may cross printed ink.
- On the print: dark rings are settlements (a double ring is a major city); dotted lines are major roads; solid black lines are rivers; the large spaced capitals (L E P O N ..., P Ē S H U N O R, D R A N I M O S, A U R A - H O T H - H A N A T H) are region lettering.

### 6.2 Layers, colours and the order of elements

Sheet one paints exactly five layers, in this order, one `<g id="layer-<id>">` each: **relief, water, rust_road, reserves, names_heights**. It paints no contours, no homesteads, no city grain and no fog.

| layer | what | colours (day) |
|---|---|---|
| `layer-relief` | shadow and light washes per hex (6.3) | relief_shadow `#a8966c`, relief_light `#dac38a` |
| `layer-water` | flat sea wash, pooled shore band, the two rivers | water `#a3aa8b` (alpha 0.45), water_pool `#90916c` (alpha 0.6 on the drawing), river line wet_blue_water `#2f5668` |
| `layer-rust_road` | casing, then the road | casing road_casing `#efe6cf`, road rust_road `#7e2f1c` |
| `layer-reserves` | the reserve washes | reserve `#b1ab72` (alpha 0.55), reserve_pool `#a39762` (edge) |
| `layer-names_heights` | the shield, peak triangle, spot dots, halt diamonds, height numerals, every name and the key | label_ink `#2c2418` (all type), mark_ink `#3d2f1c` (marks and outlines), shield fill road_casing `#efe6cf` |

Use only these hex values (or `none`): `#a8966c`, `#dac38a`, `#a3aa8b`, `#90916c`, `#2f5668`, `#efe6cf`, `#7e2f1c`, `#b1ab72`, `#a39762`, `#2c2418`, `#3d2f1c`. Washes are translucent: set `fill-opacity` or `stroke-opacity`, never a new colour. No stroke outlines a wash. No name carries a halo.

Order of elements inside each layer (`/sheet_one/draft/element_order`):

- `layer-relief`: one rect per listed hex, hexes in table order (rows top to bottom, each row left to right); in each hex its shadow rect, then its light rect; a zero alpha (written "-") gives no rect.
- `layer-water`: the sea wash rect, the shore band path, the R1 path, the R2 path.
- `layer-rust_road`: the casing path, then the road path.
- `layer-reserves`: W1 to W9 in that order.
- `layer-names_heights`: the shield; the principal triangle (h1); the spot dots h2 to h39 in table order; the halt diamonds H1, H2, H3; the height numerals h1 to h39 in table order; the name Aura-Hōth; the town names in table order; the key lines, top to bottom.

Every line (rivers, road, casing) has round caps and round joins: `stroke-linecap="round" stroke-linejoin="round"`.

### 6.3 Relief (`layer-relief`)

Light comes from the upper left (azimuth 315 degrees, altitude 45). Slopes facing north-west are lit, slopes facing south-east are shaded, flat ground is unpainted. The plateau south of the coast stands at 130 to 170 m and is nearly flat; the Aura-Hōth massif in the south-east rises to 328 m; the coast falls to the sea on the north.

Paint one 32 x 32 rect per listed hex and wash (x, y = the hex's top-left corner): a relief_shadow rect at the shadow alpha, then a relief_light rect at the light alpha, each as its own `<rect width="32" height="32" fill="<hex>" fill-opacity="<alpha>"/>`. An alpha written "-" is zero and gives no rect. Each alpha is the hex's live opacity (baked weight times the ceiling), so none passes the ceilings 0.6 (shadow) and 0.5 (light) of `/paint/alpha`; hex 1696, 1600 sits at the shadow ceiling. Put every relief rect in `<g clip-path="url(#land)" mask="url(#no-ink)">`, so the land outline of 6.1 decides land and the print ink stays dark; the open sea gets no relief.

| hex x, y | shadow alpha | light alpha |
|---|---|---|
| 1216, 1376 | - | 0.4 |
| 1248, 1376 | 0.25 | 0.15 |
| 1280, 1376 | 0.2 | 0.15 |
| 1312, 1376 | 0.3 | 0.15 |
| 1344, 1376 | 0.05 | 0.2 |
| 1216, 1408 | 0.05 | 0.35 |
| 1248, 1408 | 0.15 | 0.1 |
| 1280, 1408 | 0.45 | 0.05 |
| 1312, 1408 | 0.35 | 0.1 |
| 1344, 1408 | 0.25 | 0.15 |
| 1376, 1408 | 0.15 | 0.2 |
| 1408, 1408 | 0.4 | 0.1 |
| 1216, 1440 | - | 0.4 |
| 1248, 1440 | 0.05 | 0.15 |
| 1280, 1440 | 0.1 | 0.05 |
| 1312, 1440 | 0.05 | 0.35 |
| 1344, 1440 | - | 0.4 |
| 1376, 1440 | - | 0.2 |
| 1408, 1440 | 0.1 | 0.15 |
| 1440, 1440 | - | 0.3 |
| 1472, 1440 | 0.25 | 0.05 |
| 1216, 1472 | - | 0.1 |
| 1248, 1472 | 0.05 | - |
| 1280, 1472 | - | 0.05 |
| 1312, 1472 | - | 0.2 |
| 1344, 1472 | - | 0.1 |
| 1376, 1472 | - | 0.05 |
| 1408, 1472 | - | 0.1 |
| 1440, 1472 | - | 0.15 |
| 1472, 1472 | 0.05 | - |
| 1504, 1472 | 0.35 | 0.05 |
| 1216, 1504 | 0.05 | - |
| 1248, 1504 | - | 0.05 |
| 1280, 1504 | - | 0.05 |
| 1312, 1504 | - | 0.05 |
| 1344, 1504 | - | 0.05 |
| 1376, 1504 | - | 0.1 |
| 1408, 1504 | 0.05 | - |
| 1440, 1504 | - | 0.05 |
| 1472, 1504 | 0.05 | - |
| 1504, 1504 | 0.15 | - |
| 1536, 1504 | 0.45 | - |
| 1568, 1504 | 0.25 | 0.1 |
| 1216, 1536 | 0.3 | - |
| 1248, 1536 | 0.15 | 0.05 |
| 1280, 1536 | 0.05 | 0.05 |
| 1312, 1536 | - | 0.05 |
| 1344, 1536 | - | 0.1 |
| 1376, 1536 | - | 0.05 |
| 1408, 1536 | - | 0.1 |
| 1440, 1536 | - | 0.05 |
| 1472, 1536 | - | 0.1 |
| 1504, 1536 | 0.05 | 0.05 |
| 1536, 1536 | - | 0.2 |
| 1568, 1536 | 0.15 | 0.15 |
| 1600, 1536 | 0.35 | 0.05 |
| 1632, 1536 | 0.05 | 0.15 |
| 1664, 1536 | 0.5 | - |
| 1248, 1568 | - | 0.25 |
| 1280, 1568 | - | 0.1 |
| 1312, 1568 | - | 0.05 |
| 1344, 1568 | - | 0.05 |
| 1376, 1568 | - | 0.1 |
| 1408, 1568 | - | 0.2 |
| 1440, 1568 | - | 0.05 |
| 1472, 1568 | 0.05 | 0.05 |
| 1504, 1568 | - | 0.05 |
| 1536, 1568 | - | 0.15 |
| 1568, 1568 | - | 0.4 |
| 1600, 1568 | - | 0.5 |
| 1632, 1568 | 0.05 | 0.3 |
| 1664, 1568 | 0.4 | - |
| 1696, 1568 | 0.55 | 0.05 |
| 1216, 1600 | 0.05 | 0.25 |
| 1248, 1600 | - | 0.4 |
| 1280, 1600 | 0.05 | 0.05 |
| 1312, 1600 | - | 0.05 |
| 1344, 1600 | - | 0.1 |
| 1376, 1600 | - | 0.1 |
| 1408, 1600 | - | 0.1 |
| 1440, 1600 | 0.05 | - |
| 1472, 1600 | - | 0.05 |
| 1504, 1600 | 0.05 | - |
| 1536, 1600 | 0.05 | - |
| 1568, 1600 | - | 0.05 |
| 1600, 1600 | 0.1 | 0.1 |
| 1632, 1600 | 0.25 | - |
| 1664, 1600 | 0.6 | - |
| 1696, 1600 | 0.6 | - |
| 1216, 1632 | 0.15 | 0.05 |
| 1248, 1632 | 0.1 | - |
| 1280, 1632 | - | 0.05 |
| 1312, 1632 | - | 0.05 |
| 1344, 1632 | - | 0.05 |
| 1376, 1632 | - | 0.1 |
| 1408, 1632 | - | 0.05 |
| 1440, 1632 | - | 0.1 |
| 1472, 1632 | - | 0.05 |
| 1504, 1632 | 0.05 | - |
| 1536, 1632 | - | 0.05 |
| 1568, 1632 | 0.05 | 0.05 |
| 1600, 1632 | 0.2 | - |
| 1632, 1632 | 0.35 | - |
| 1664, 1632 | 0.45 | - |
| 1696, 1632 | 0.3 | - |
| 1728, 1632 | 0.1 | 0.1 |

For reference, the highest ground in each hex (metres; `c` = the hex is partly sea in the heightfield; `sea` = no land). The heightfield's coastline differs from the print in places; the print's coast wins for every wash.

| y \ x | 1216 | 1248 | 1280 | 1312 | 1344 | 1376 | 1408 | 1440 | 1472 | 1504 | 1536 | 1568 | 1600 | 1632 | 1664 | 1696 | 1728 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1376 | 72c | 77c | 24c | 43c | 19c | sea | sea | sea | sea | sea | sea | sea | sea | sea | sea | sea | sea |
| 1408 | 99c | 112c | 87c | 49c | 66c | 83c | 46c | sea | sea | sea | sea | sea | sea | sea | sea | sea | sea |
| 1440 | 133c | 134 | 125c | 112c | 131 | 138c | 124c | 112c | 103c | sea | sea | sea | sea | sea | sea | sea | sea |
| 1472 | 145 | 140 | 133 | 131 | 136 | 143 | 143 | 142 | 139c | 108c | sea | sea | sea | sea | sea | sea | sea |
| 1504 | 143 | 146 | 147 | 135 | 135 | 141 | 143 | 142 | 141 | 135c | 88c | 62c | sea | sea | sea | sea | sea |
| 1536 | 134c | 147c | 152 | 143 | 141 | 139 | 145 | 146 | 150 | 152 | 149 | 152c | 170c | 195c | 177c | sea | sea |
| 1568 | 13c | 141c | 154 | 152 | 145 | 151 | 162 | 164 | 152 | 151 | 171 | 222 | 311c | 326 | 306c | 167c | sea |
| 1600 | 120c | 142 | 149 | 149 | 154 | 157 | 163 | 163 | 160 | 153 | 165 | 222 | 313 | 328 | 311 | 172c | 32c |
| 1632 | 119c | 142 | 142 | 150 | 156 | 162 | 168 | 170 | 165 | 157 | 144 | 179 | 247 | 266 | 264 | 168c | 123c |

### 6.4 Water (`layer-water`)

- **Sea**: a flat water wash over every part of the print that is water by the outline of 6.1, and over nothing else: `<rect x="1216" y="1376" width="544" height="288" fill="#a3aa8b" fill-opacity="0.45"/>` inside `<g clip-path="url(#water)" mask="url(#no-ink)">`. Islets stay land; the NW corner west of Epēshu and Āglaz's water get the wash. No land gets it: the mainland, the plateau (about 1488, 1560), Pharzeban (about 1306, 1620) and every islet north of Epēshu (about x 1250-1340, y 1376-1440) keep the print's warm paper, and at those points the water group adds nothing to the drawing (`/paint/mask/sheet_one/svg/land_untouched`).
- **Shore**: along every shore, on the sea side only, a pooled band 5 atlas px wide that darkens toward the land (live: weight w = (1 - d/5)^2 at distance d from the shore, colour mixed from water toward water_pool by w, alpha from 0.45 to 0.75 by w). No stroke is added; the print's own coast stroke stays. On the drawing the band is the land outline itself stroked inside the same water-clipped, ink-masked group, after the sea wash: `<path d="<land_d>" fill="none" stroke="#90916c" stroke-opacity="0.6" stroke-width="10" stroke-linejoin="round"/>`. Half the stroke (5 atlas px) falls on the water side of every shore (mainland, every islet, Āglaz's shore), tight against the print's coast stroke and following every inlet; the land half is clipped away, so no band shows inside the land along any shore. Where the mainland ring runs along the sheet frame (the west edge, x 1216, and the south edge, y 1664) the stroke's outer half lies off the sheet and its inner half on land, so both halves are clipped away and no strip runs along the frame.
- **Rivers**: solid wet_blue_water `#2f5668` lines, 0.7 atlas px wide (1.5 CSS px at z 5.1), `fill="none"`, round caps and round joins. Two rivers reach sheet one; no river and no fork lies east of x 1580, and sheet one has no river fork.

**R1** (west, ends in Āglaz's water) is **one** `<path data-of="R1">` with **two subpaths**: first the head segment, which leaves the sheet's west edge; then a new `M` and the run that re-enters the sheet and reaches the mouth. Nothing is drawn between the two subpaths (no connector outside the sheet). In the second subpath the span from (1267.25, 1503.25) to (1288.5, 1529.5) lies under the capital L of the printed region lettering: draw it straight through as part of the line.

Head segment: (1221, 1444) → (1221, 1449) → (1219.75, 1456) → (1217, 1461) → (1216, 1463).

Re-entry to the mouth: (1216, 1473.9) → (1224.75, 1470.1) → (1232.25, 1473.25) → (1239, 1474) → (1237.9, 1478.25) → (1244.75, 1486.4) → (1249.75, 1487.6) → (1257.25, 1483.25) → (1263.5, 1484.5) → (1268.5, 1492) → (1265.4, 1498.25) → (1267.25, 1503.25) → (1288.5, 1529.5) → (1291, 1533.25) → (1284.75, 1538.25) → (1274.75, 1535.75) → (1271.6, 1539.5) → (1273.5, 1544.5) → (1272.25, 1549.5) → (1272.25, 1554.5) → (1274, 1559.5) → (1271, 1560.75) → (1266, 1557) → (1262.25, 1554.5).

Exactly: `d="M1221 1444 L1221 1449 L1219.75 1456 L1217 1461 L1216 1463 M1216 1473.9 L1224.75 1470.1 L1232.25 1473.25 L1239 1474 L1237.9 1478.25 L1244.75 1486.4 L1249.75 1487.6 L1257.25 1483.25 L1263.5 1484.5 L1268.5 1492 L1265.4 1498.25 L1267.25 1503.25 L1288.5 1529.5 L1291 1533.25 L1284.75 1538.25 L1274.75 1535.75 L1271.6 1539.5 L1273.5 1544.5 L1272.25 1549.5 L1272.25 1554.5 L1274 1559.5 L1271 1560.75 L1266 1557 L1262.25 1554.5"`.

**R2**, the Aldorūs river, one `<path data-of="R2">` from its head south-west of Aldorūs to its mouth at the coast-road ford H1: (1414.75, 1551.5) → (1416.25, 1547.5) → (1417.5, 1540) → (1418.75, 1530) → (1421.25, 1522.5) → (1425, 1518.75) → (1428.75, 1516.25) → (1433.75, 1516.25) → (1440, 1515) → (1447.5, 1511.25) → (1452.5, 1506.25) → (1458.75, 1500) → (1462.5, 1492.5) → (1463.75, 1486.25) → (1461.25, 1480) → (1455, 1475) → (1445, 1467.5) → (1440.5, 1461.25) → (1440, 1454).

### 6.5 The rust coast road (`layer-rust_road`)

One continuous rust line over the print's dotted coast road, never dotted, never broken, not even where print lettering crosses it (under the "hup" of Rhup and under AURA-HŌTH it runs straight through). Draw the casing first (road_casing `#efe6cf`, 1.9 atlas px wide), then the road (rust_road `#7e2f1c`, 0.95 atlas px wide; 2 CSS px at z 5.1), both `fill="none"` with round caps and round joins, both carrying `data-of="coast_road"`, both fully opaque (no `stroke-opacity`, no `stroke-dasharray`). `<g id="layer-rust_road">` carries no `clip-path`, `mask`, `filter` or `opacity`: the road is line work and crosses printed ink at full colour. The road reads as one continuous rust stroke along its whole length, straight, vertical and diagonal runs alike: its centre line is the rust_road hue `#7e2f1c` (within CIE76 delta E 15 in a truecolour raster at 2 or more image px per atlas px), never sepia or grey, and nothing painted after it tints it (the reserves are cut away under it, 6.6). It runs from the west edge into Epēshu, along the coast through Sokundo, Kanae, Rhup, Tamaron and Mago, and leaves at the south-east corner:

(1216, 1453.5) → (1221, 1451) → (1231, 1444.75) → (1239.75, 1438.5) → (1241, 1426) → (1239.75, 1413.5) → (1248.5, 1408) → (1256, 1409.8) → (1262.3, 1418.5) → (1269.8, 1434.8) → (1278.5, 1443.5) → (1291, 1451) → (1303.5, 1456) → (1318.5, 1459.3) → (1331, 1457.3) → (1341, 1451) → (1351, 1444) → (1358.5, 1443) → (1376, 1447.3) → (1391, 1451) → (1406, 1454.8) → (1421, 1458.5) → (1440.5, 1460.5) → (1455, 1457) → (1466, 1452.3) → (1478, 1450) → (1483.75, 1457.5) → (1487.5, 1467.5) → (1490, 1477.5) → (1495, 1486.25) → (1505, 1489.5) → (1517.5, 1490) → (1523, 1489.5) → (1521.25, 1493.75) → (1518, 1502.5) → (1521.25, 1512.5) → (1530, 1522.5) → (1540, 1532.5) → (1550, 1538.75) → (1560, 1540) → (1566.9, 1540.6) → (1573.75, 1542) → (1578, 1550) → (1583, 1558.75) → (1591, 1562) → (1596.25, 1567.5) → (1603.75, 1574.4) → (1612.5, 1577) → (1624, 1577.5) → (1634, 1580.6) → (1648, 1577) → (1654.4, 1573.75) → (1657, 1570.6) → (1657.75, 1563) → (1658.75, 1553) → (1666, 1558.75) → (1670, 1563) → (1673.75, 1568.75) → (1678, 1576) → (1682.5, 1580) → (1689.4, 1582.5) → (1692.5, 1590) → (1695, 1595) → (1700, 1597) → (1703.5, 1606.5) → (1706, 1619) → (1708.5, 1631.5) → (1711, 1641.5) → (1718.5, 1649) → (1733.5, 1651.5) → (1748.5, 1654) → (1760, 1659).

It passes the settlement rings at Epēshu (1236.1, 1415), Sokundo (about 1478, 1450 on the print), Kanae (about 1523, 1489.5), Rhup (1566.9, 1540.6), Tamaron (1658.75, 1553) and Mago (1689.4, 1582.5), and crosses the Aldorūs river at the ford H1 (1440.5, 1460.5). The canon Sun Road trace shipped in the atlas lies off this printed road and is not used.

The print's other dotted roads (Āglaz to Rēketis; the south road from about (1263.5,1560) to (1243.5,1664); Āglaz's approach from the west edge at y 1529) are left as printed: only the coast road is inked on sheet one.

### 6.6 Reserves (`layer-reserves`)

A reserve is every forest-and-pine cluster of the sim's seeded biome grid (seed `epeshu`) of at least 1024 cells, clipped to the print's land and kept off settlement footprints (for a painted city the footprint is the union of its radius disc and its `cityBox` box, the city sheet's own footprint; the points listed below are the sheet-one drawing's, and the bake re-cuts W1, which reaches into the corners of Epēshu's `cityBox` box outside its radius-26 disc). Each is a wash of reserve `#b1ab72` at alpha 0.55 with no outline and no pin (live: pooled inward to reserve_pool `#a39762` over its outer 3 atlas px, alpha up to 0.80); the wash is cut away under the rust road and its casing. On the drawing each reserve is one `<path d="M x y L ... Z" fill="#b1ab72" fill-opacity="0.55"/>` with `data-class="reserve_wash" data-rank="4" data-of="W<n>" data-name=""`, all inside `<g clip-path="url(#land)" mask="url(#no-ink)"><g mask="url(#off-road)">` ... `</g></g>`. Write each polygon's points exactly as listed below: never cut a polygon geometrically at the sheet box or the coast (W1 reaches x 1186; W2, W3, W5 and W7 reach below y 1664). The drawing itself clips them to the sheet box: the outer group's `#land` clip keeps only land, and `land_d` lies inside the box (x 1216-1760, y 1377-1664), and the viewBox and the box regions of masks `#no-ink` and `#off-road` (x 1216-1760, y 1376-1664) cut the same way (`/sheet_one/draft/reserves/*/clip`). The cut is the mask `#off-road` of `/paint/mask/sheet_one/svg/defs` (`/sheet_one/draft/reserves_cut`): `<mask id="off-road" maskUnits="userSpaceOnUse" x="1216" y="1376" width="544" height="288"><g filter="url(#ink-off)"><rect x="1216" y="1376" width="544" height="288" fill="#efe6cf"/><path d="<road_d>" fill="none" stroke="#7e2f1c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g></mask>`, with `<road_d>` the road path of 6.5 (`/sheet_one/draft/road/d`: its points written `M x y L x y ...`). Filter `#ink-off` turns the pale rect (luma 230) white, so the wash is kept, and the rust stroke (luma 62) black, so the wash is gone along a band 1.9 atlas px wide (0.95 each side of the road line, the casing's width) with round caps and joins; it uses only palette hex values. The road and casing, painted before the reserves, show through every reserve unchanged (for example the west leg from (1216, 1453.5) to (1239.75, 1438.5) inside W1). A wash stops at the coast of 6.1 and never greys a print letter, ring or dotted road. Reserve names are not yet minted, so no reserve is lettered on the drawing; each arrives (rank 4) from z 4.7 once minted, by z 5.1 on the desktop. W3 and W5 reach into the sheet but their names sit outside it. Polygons (closed, atlas px):

- **W1** (8541 cells; centroid 1296.4, 1479; bbox 1186, 1391, 1394, 1548): 1255,1390 1260,1399 1267,1396 1263,1411 1274,1417 1273,1425 1257,1401 1232,1419 1255,1459 1265,1458 1274,1472 1289,1468 1294,1457 1300,1464 1301,1447 1310,1451 1312,1463 1333,1450 1337,1464 1380,1464 1383,1458 1394,1464 1386,1471 1384,1490 1344,1498 1344,1516 1336,1524 1330,1531 1319,1525 1311,1548 1288,1526 1288,1514 1302,1515 1300,1507 1286,1508 1289,1498 1266,1506 1262,1515 1243,1503 1236,1471 1244,1464 1221,1455 1191,1461 1185,1446 1206,1439 1213,1447 1231,1443 1220,1434 1235,1426 1226,1412 1242,1401 1243,1392 1252,1396 1255,1390
- **W2** (5977 cells; centroid 1541, 1655.1; bbox 1468, 1618, 1613, 1687): 1553,1617 1568,1623 1567,1634 1579,1624 1586,1647 1608,1639 1613,1682 1564,1678 1558,1688 1542,1673 1533,1679 1502,1670 1487,1683 1467,1663 1498,1618 1518,1638 1534,1630 1549,1634 1553,1617
- **W3** (4148 cells; centroid 1404.1, 1699.1; bbox 1350, 1623, 1457, 1783; name outside sheet one): 1414,1622 1433,1654 1436,1674 1451,1689 1427,1690 1412,1680 1398,1733 1375,1723 1368,1738 1395,1745 1411,1768 1425,1763 1431,1776 1446,1768 1458,1774 1425,1783 1423,1773 1406,1776 1386,1757 1371,1755 1368,1744 1350,1743 1354,1726 1365,1724 1385,1697 1395,1696 1380,1667 1414,1622
- **W4** (3476 cells; centroid 1397.8, 1586.7; bbox 1358, 1549, 1451, 1630): 1401,1548 1434,1550 1452,1578 1448,1583 1427,1575 1404,1597 1403,1618 1393,1630 1369,1629 1358,1579 1384,1578 1401,1548
- **W5** (2598 cells; centroid 1295.2, 1690.6; bbox 1232, 1648, 1346, 1743; name outside sheet one): 1237,1647 1253,1653 1260,1667 1305,1657 1303,1674 1285,1678 1305,1682 1313,1699 1337,1693 1344,1707 1335,1707 1334,1715 1346,1724 1337,1734 1334,1743 1330,1723 1321,1732 1314,1719 1286,1717 1298,1700 1292,1686 1246,1685 1255,1669 1243,1673 1232,1657 1237,1647
- **W6** (2411 cells; centroid 1486.3, 1579.8; bbox 1444, 1536, 1519, 1620): 1504,1536 1519,1548 1511,1559 1511,1581 1498,1588 1507,1589 1505,1605 1496,1597 1495,1609 1481,1620 1465,1603 1455,1606 1446,1608 1443,1594 1448,1586 1455,1591 1467,1568 1480,1597 1488,1594 1482,1556 1504,1536
- **W7** (1975 cells; centroid 1672.3, 1645.8; bbox 1632, 1620, 1717, 1686): 1665,1619 1677,1630 1701,1620 1717,1636 1703,1637 1701,1647 1686,1657 1665,1657 1667,1667 1666,1681 1655,1687 1656,1670 1645,1664 1642,1648 1632,1647 1634,1641 1656,1647 1654,1629 1665,1619
- **W8** (1564 cells; centroid 1293.4, 1587.4; bbox 1258, 1569, 1322, 1614): 1285,1568 1314,1570 1323,1581 1319,1604 1301,1603 1292,1614 1279,1592 1265,1597 1259,1589 1260,1575 1276,1580 1285,1568
- **W9** (1335 cells; centroid 1564.9, 1549.7; bbox 1531, 1509, 1607, 1577): 1531,1509 1548,1518 1541,1530 1551,1538 1581,1533 1586,1557 1608,1558 1594,1561 1584,1566 1582,1578 1556,1571 1552,1565 1563,1548 1550,1549 1534,1536 1538,1521 1531,1509

### 6.7 Names, heights and marks (`layer-names_heights`)

Type: EB Garamond, named by `font-family="'EB Garamond','EB Garamond fb',serif"` only; the drawing neither embeds nor links a font file. Sizes in CSS px convert at 2.144 CSS px per atlas px: 13 px = 6.06 atlas px, 12 px = 5.60 atlas px. All type is label_ink `#2c2418` and every `<text>` has `text-anchor="start"`; a position below is the start of its baseline at z 5.1.

| text | style | size | letter spacing | drawn on sheet one |
|---|---|---|---|---|
| town name (`town_name`) | upright 600 | 13 px (6.06) | none | yes, all twelve |
| principal peak name (`principal_peak`) | italic 400 | 13 px (6.06) | `letter-spacing="0.08em"` | yes, Aura-Hōth |
| height numeral (`spot_height`) | upright 400, lining figures: `style="font-variant-numeric:lining-nums"` on every numeral `<text>` | 12 px (5.60) | none | yes, all 39 |
| ridge or top name (`landform_name`) | italic 400 | 12 px (5.60) | none | no: not yet minted |
| caravan halt name (`caravan_halt`) | upright 400 | 12 px (5.60) | none | no: not yet minted |
| reserve name (`reserve_wash`) | italic 400 | 12 px (5.60) | `letter-spacing="0.15em"` | no: not yet minted |
| key line | upright 400 | 5.6 atlas px | none | yes, nine lines |

Letter spacing is always written in em on the `<text>`, never in atlas px.

**Attribute form** (`/sheet_one/draft/type/svg_attributes`, 2026-12-26). Every `<text>` carries exactly these presentation attributes: `font-family`, `font-size`, `font-weight`, `font-style` only when italic, `fill`, `text-anchor`, `letter-spacing` only when the row above gives one, and `style="font-variant-numeric:lining-nums"` only on a numeral `<text>`. `x`, `y` and the `data-` attributes of 6.9 come in addition; attribute order carries no meaning.

- `font-size` is a unitless number in atlas px (the viewBox's user units), written as the atlas-px size in the table exactly: `font-size="6.06"` for the 13 px rows, `font-size="5.6"` for the 12 px rows and the key. Never CSS px, `px`, `pt` or `em`.
- `font-weight` is the numeric weight: `font-weight="600"` for upright 600, `font-weight="400"` for every 400 row. Never `bold` or `normal`.
- Italic rows write `font-style="italic"`; upright rows write no `font-style` attribute.
- `fill="#2c2418"` (label_ink) on every `<text>`.
- No CSS class, `<style>` block or inherited group attribute sets any of these.

| class | attributes, verbatim |
|---|---|
| `town_name` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="6.06" font-weight="600" fill="#2c2418" text-anchor="start"` |
| `principal_peak` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="6.06" font-weight="400" font-style="italic" fill="#2c2418" text-anchor="start" letter-spacing="0.08em"` |
| `spot_height` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="5.6" font-weight="400" fill="#2c2418" text-anchor="start" style="font-variant-numeric:lining-nums"` |
| `landform_name` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="5.6" font-weight="400" font-style="italic" fill="#2c2418" text-anchor="start"` |
| `caravan_halt` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="5.6" font-weight="400" fill="#2c2418" text-anchor="start"` |
| `reserve_wash` | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="5.6" font-weight="400" font-style="italic" fill="#2c2418" text-anchor="start" letter-spacing="0.15em"` |
| key line | `font-family="'EB Garamond','EB Garamond fb',serif" font-size="5.6" font-weight="400" fill="#2c2418" text-anchor="start"` |

**Marks** (mark_ink `#3d2f1c`), exactly as written here (`/sheet_one/draft/marks/svg`):

- The principal peak: a filled triangle 4.2 atlas px tall and wide (9 CSS px) on its summit point: `<path d="M1649.06 1601.26 L1651.16 1605.46 L1646.96 1605.46 Z" fill="#3d2f1c"/>`.
- Every ridge and promoted top: a spot dot 1.4 atlas px across (3 CSS px): `<circle r="0.7">` at its point.
- Caravan halts: a hollow diamond 3.3 atlas px across (7 CSS px) with a 0.47 atlas px (1 CSS px) mark_ink stroke and no fill. The template `<path d="M x y-1.65 L x+1.65 y L x y+1.65 L x-1.65 y Z" fill="none" stroke="#3d2f1c" stroke-width="0.47"/>` is evaluated with each halt's x and y (table below): every coordinate is the exact sum, written as a plain decimal rounded half away from zero to 2 decimals with trailing zeros and a bare trailing point dropped (1532, never 1532.00), no exponent, a space between x and y and none after the command letter, as in the peak path. The three drawn paths are exactly H1 `d="M1440.5 1458.85 L1442.15 1460.5 L1440.5 1462.15 L1438.85 1460.5 Z"`, H2 `d="M1658 1530.35 L1659.65 1532 L1658 1533.65 L1656.35 1532 Z"`, H3 `d="M1691 1566.35 L1692.65 1568 L1691 1569.65 L1689.35 1568 Z"`; the template's placeholder words never appear in the drawing. (2026-12-26)
- **The one shield**: only Aldorūs carries an overlay shield, its waystation's sign. A shield 12 x 14 CSS px (5.6 x 6.5 atlas px), fill road_casing `#efe6cf`, a 0.47 atlas px (1 CSS px) mark_ink outline, no lettering. Its outline: flat top; straight sides down to the shoulder at 55 percent of the height; from each shoulder a quadratic curve, its control point on the side line at 80 percent of the height, to the point at the bottom centre. On the drawing exactly `<path d="M1438.1 1524.25 H1443.7 V1527.83 Q1443.7 1529.45 1440.9 1530.75 Q1438.1 1529.45 1438.1 1527.83 Z" fill="#efe6cf" stroke="#3d2f1c" stroke-width="0.47" data-shield="" data-x="1440.9" data-y="1527.5"/>` (in a 12 x 14 CSS px box: `M0 0 H12 V7.7 Q12 11.2 6 14 Q0 11.2 0 7.7 Z`). It hangs just west of the printed Aldorūs ring so the ring stays visible: centre (1440.9, 1527.5), 7.7 atlas px from the anchor (1448.6, 1527.5), which is the placement of §8.3 (ring radius 4 atlas px + 8 CSS px west of the anchor) at this scale. Kanae, Sokundo and every other ring get no shield, on any sheet. Exactly one shield is drawn.

**Town names** (class `town_name`, rank 3) and the principal peak. All thirteen must-label names are lettered: the drawing is at z 5.1, at or above z 5. Every sheet-one town is print-lettered, so with the table map on its filigree name is absent below z 5, where the print's lettering is its one name, and stands from z 5 (section 8.7; owner-answers.json `region_town_names`); Epēshu included, the shipped marker label of those towns is hidden, and Epēshu's name stands where that marker label stood. "Reference arrival" is the zoom at which the reference placement first places the name on the desktop, before the z 5 threshold of a print-lettered town applies (a guide; the label bake decides; each town here shows from max(5, its reference arrival) = 5.0 on the desktop and by 5.5 on a coarse pointer).

| name | anchor | reference arrival (z) | text start x, baseline y | box |
|---|---|---|---|---|
| Aura-Hōth (`principal_peak`, rank 1) | SW | 0 | 1616.6, 1613.3 | numeral 328 at 1616.6, 1620.2 |
| Epēshu | E | 4.2 | 1244.2, 1419.1 | 1243.7, 1412.9, 1263, 1421.1 |
| Sardil | NE | 4.2 | 1489.4, 1630 | 1488.9, 1623.8, 1504.3, 1632 |
| Sokundo | E | 4.2 | 1483.1, 1446.3 | 1482.6, 1440.1, 1505.5, 1448.3 |
| Aldorūs | E | 4.2 | 1454, 1529.6 | 1453.5, 1523.4, 1474.3, 1531.6 |
| Kanae | NE | 4.2 | 1526.9, 1475.8 | 1526.4, 1469.6, 1542.8, 1477.8 |
| Mago | SW | 4.2 | 1672, 1592.8 | 1671.5, 1586.6, 1686.4, 1594.8 |
| Perōna | E | 4.2 | 1652.9, 1633.8 | 1652.4, 1627.6, 1670.5, 1635.8 |
| Pharzeban | S | 4.2 | 1294, 1632.4 | 1293.5, 1626.2, 1320.3, 1634.4 |
| Rhup | NE | 4.2 | 1571.4, 1532.1 | 1570.9, 1525.9, 1586.3, 1534.1 |
| Āglaz | NE | 4.2 | 1239.4, 1547.7 | 1238.9, 1541.5, 1253.7, 1549.7 |
| Rēketis | SE | 4.5 | 1285.2, 1562.6 | 1284.7, 1556.4, 1304.2, 1564.6 |
| Tamaron | NE | 4.55 | 1663.3, 1541.4 | 1662.8, 1535.2, 1686, 1543.4 |

Kind, ring and footprint of each place (kind and anchor point from `maps-site/data/city-anchors.json`; ring = the centre of the printed ring on the base image; a footprint is measured from the ring on the drawing and from the anchor point on the live map):

| place | kind | footprint radius | printed ring (x, y) | anchor point (x, y) |
|---|---|---|---|---|
| Epēshu | capital | 26 | 1237.75, 1414.75 | 1236.1, 1415 |
| Sardil | town | 14 | 1482.25, 1636.25 | 1484, 1636.9 |
| Sokundo | town | 14 | 1477.25, 1450 | 1477.7, 1444.2 |
| Aldorūs | village | 9 | 1446.25, 1527 | 1448.6, 1527.5 |
| Kanae | village | 9 | 1522.5, 1489.25 | 1521.5, 1482.7 |
| Mago | village | 9 | 1689.25, 1582.5 | 1691.3, 1581.7 |
| Perōna | village | 9 | 1648, 1631.25 | 1647.5, 1631.7 |
| Pharzeban | village | 9 | 1305.25, 1620.25 | 1306.9, 1621.3 |
| Rhup | village | 9 | 1566.25, 1540 | 1566, 1539 |
| Āglaz | village | 9 | 1234.25, 1555.5 | 1234, 1554.6 |
| Rēketis | village | 9 | 1279.25, 1550.5 | 1279.8, 1551.5 |
| Tamaron | town | 14 | 1656.25, 1553.75 | 1657.9, 1548.3 |

**Heights.** Every window ridge (a heightfield summit with prominence of at least 15 m) in the sheet and every promoted top (the highest hex top of each aligned 2 x 2 hex block that holds no ridge) is a landform block of rank 3: its spot dot, its name (italic) and below it its height as a bare whole-metre numeral with no unit. Sheet one holds **39** of them, every one drawn at z 5.1: the principal peak, 15 ridges and 23 promoted tops, counted by point. Band W (the western coast band) holds 20 of them (13 ridges, 7 tops), band M 12 and band E 7, as `density-bible.json#ridges` lists them. Points that lie only a few atlas px apart (h17 beside the principal, h19 and h20, h29, h30 and h31) are separate blocks, each with its own dot and numeral. The principal peak (prominence of at least 100 m inside a canon range) is the sheet's highest summit and takes the canon range name **Aura-Hōth**, with its triangle and its height 328. The other two canon ranges' summits, Rhoshkhon (1460.52, 1709.27) and Sūs Gimīlīn (1600.1, 1735.31), lie south of sheet one.

Minted names are not yet made (`tools/mint-names.js` is not built), so each ridge and top is recorded with the empty name "" (never a hand-made name). On the live map a block with an empty name is not drawn and the label bake refuses one, so the build mints before it letters. This drawing is a proof made before minting: it draws each block's spot dot with `data-name=""`, writes no name text, and writes its numeral (class `spot_height`) beside the empty name record. B-08 (a height never stands alone) binds the map, and this proof is not the map: it is a planning drawing that never ships, and its numerals stand beside the reserved boxes of names the mint will fill. This pre-mint proof exemption covers this drawing alone and the Job 2 gate's reading of it (`/sheet_one/draft/b08_exemption`); every rendering of the map, the label bake and every capture keep B-08 whole, and the matching bible amendment is owed (section 20, "Owed to the bible"). "Name box (reserved)" is the start of the box the reference placement kept for the minted name, above the numeral; "-" means the label bake places that name. "Aura-Hōth" is written as class `principal_peak`.

| # | id | kind | cell | band | point x, y | height (m) | prominence (m) | numeral anchor | numeral start | name box (reserved) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | h1 | principal | 51,50 | E | 1649.06, 1604.06 | 328 | 146.75 | SW | 1616.6, 1620.2 | Aura-Hōth at 1616.6, 1613.3 |
| 2 | h2 | ridge | 41,43 | W | 1329.27, 1399.9 | 43 | 49.41 | N | 1324.8, 1396.4 | 1324.8, 1389.7 |
| 3 | h3 | ridge | 41,45 | W | 1321.98, 1441.56 | 46 | 48.38 | SW | 1311, 1455.7 | 1311, 1449 |
| 4 | h4 | ridge | 44,44 | M | 1418.85, 1436.35 | 46 | 47.88 | NW | 1407.8, 1432.8 | 1407.8, 1426.1 |
| 5 | h5 | ridge | 53,50 | E | 1724.06, 1606.15 | 64 | 46.59 | SE | 1726.2, 1620.3 | 1726.2, 1613.6 |
| 6 | h6 | ridge | 40,44 | W | 1301.15, 1423.85 | 42 | 43.81 | E | 1303.3, 1425.8 | - |
| 7 | h7 | ridge | 41,44 | W | 1341.77, 1426.98 | 35 | 38.41 | NW | 1330.8, 1423.5 | 1330.8, 1416.8 |
| 8 | h8 | ridge | 41,44 | W | 1314.69, 1420.73 | 36 | 37.81 | SE | 1316.8, 1428.1 | - |
| 9 | h9 | ridge | 39,43 | W | 1278.23, 1399.9 | 29 | 33.09 | N | 1273.8, 1396.4 | 1273.8, 1389.7 |
| 10 | h10 | ridge | 40,44 | W | 1306.35, 1430.1 | 31 | 33.03 | SW | 1295.3, 1444.2 | 1295.3, 1437.5 |
| 11 | h11 | ridge | 40,43 | W | 1295.94, 1397.81 | 24 | 31 | S | 1291.5, 1411.9 | 1291.5, 1405.2 |
| 12 | h12 | ridge | 42,44 | W | 1348.02, 1418.65 | 29 | 30.53 | SE | 1350.2, 1432.8 | 1350.2, 1426.1 |
| 13 | h13 | ridge | 42,44 | W | 1369.9, 1414.48 | 25 | 29.31 | SE | 1372, 1428.6 | 1372, 1421.9 |
| 14 | h14 | ridge | 40,43 | W | 1308.44, 1407.19 | 23 | 24.94 | E | 1310.6, 1412.5 | 1310.6, 1405.8 |
| 15 | h15 | ridge | 42,43 | W | 1357.4, 1407.19 | 19 | 23.38 | NE | 1359.5, 1403.7 | 1359.5, 1397 |
| 16 | h16 | ridge | 41,44 | W | 1335.52, 1431.15 | 25 | 16.41 | S | 1331.1, 1445.3 | 1331.1, 1438.6 |
| 17 | h17 | promoted | 51,49 | E | 1650.1, 1599.9 | 326 | - | NE | 1652.2, 1596.4 | - |
| 18 | h18 | promoted | 52,49 | E | 1664.69, 1599.9 | 306 | - | S | 1660.3, 1614 | 1660.3, 1607.3 |
| 19 | h19 | promoted | 49,49 | E | 1599.06, 1599.9 | 222 | - | NE | 1601.2, 1596.4 | - |
| 20 | h20 | promoted | 49,50 | E | 1599.06, 1601.98 | 222 | - | SE | 1601.2, 1609.3 | - |
| 21 | h21 | promoted | 45,51 | M | 1454.27, 1663.44 | 170 | - | NW | 1443.3, 1659.9 | 1443.3, 1653.2 |
| 22 | h22 | promoted | 46,51 | M | 1473.02, 1661.35 | 165 | - | SE | 1475.2, 1675.5 | 1475.2, 1668.8 |
| 23 | h23 | promoted | 45,49 | M | 1444.9, 1596.77 | 164 | - | NE | 1447, 1593.3 | 1447, 1586.6 |
| 24 | h24 | promoted | 43,51 | M | 1404.27, 1647.81 | 162 | - | NE | 1406.4, 1644.3 | 1406.4, 1637.6 |
| 25 | h25 | promoted | 40,49 | W | 1294.9, 1580.1 | 154 | - | E | 1297, 1585.4 | 1297, 1578.7 |
| 26 | h26 | promoted | 46,49 | M | 1490.73, 1579.06 | 152 | - | E | 1492.9, 1584.4 | 1492.9, 1577.7 |
| 27 | h27 | promoted | 43,49 | M | 1407.4, 1599.9 | 151 | - | NW | 1396.4, 1596.4 | 1396.4, 1589.7 |
| 28 | h28 | promoted | 41,51 | W | 1343.85, 1645.73 | 150 | - | NE | 1346, 1642.2 | 1346, 1635.5 |
| 29 | h29 | promoted | 40,47 | W | 1285.52, 1535.31 | 147 | - | E | 1287.7, 1540.6 | 1287.7, 1533.9 |
| 30 | h30 | promoted | 39,48 | W | 1279.27, 1538.44 | 147 | - | NW | 1267.9, 1533.1 | - |
| 31 | h31 | promoted | 39,47 | W | 1279.27, 1535.31 | 146 | - | NE | 1283.3, 1530 | - |
| 32 | h32 | promoted | 43,46 | M | 1404.27, 1487.4 | 143 | - | NW | 1393.3, 1483.9 | 1393.3, 1477.2 |
| 33 | h33 | promoted | 44,46 | M | 1420.94, 1489.48 | 143 | - | N | 1416.5, 1486 | 1416.5, 1479.3 |
| 34 | h34 | promoted | 39,50 | W | 1270.94, 1628.02 | 142 | - | E | 1273.1, 1633.3 | 1273.1, 1626.6 |
| 35 | h35 | promoted | 46,47 | M | 1475.1, 1512.4 | 141 | - | NE | 1477.2, 1508.9 | 1477.2, 1502.2 |
| 36 | h36 | promoted | 39,45 | W | 1258.44, 1466.56 | 134 | - | N | 1254, 1463.1 | 1254, 1456.4 |
| 37 | h37 | promoted | 54,51 | E | 1728.23, 1663.44 | 123 | - | SE | 1730.4, 1677.6 | 1730.4, 1670.9 |
| 38 | h38 | promoted | 46,45 | M | 1473.02, 1471.77 | 103 | - | SE | 1475.2, 1485.9 | 1475.2, 1479.2 |
| 39 | h39 | promoted | 48,47 | M | 1536.56, 1535.31 | 88 | - | S | 1532.1, 1549.4 | 1532.1, 1542.7 |

The numbering keeps the reference order (window-run peaks by prominence, then promoted tops), so every id stays stable when names are minted.

**Caravan halts** (class `caravan_halt`, rank 4, from z 4.7). A halt is a network node: a ford where a traced river meets a way, a sea-lane end, a stop of the Company's route, or the end of a sim caravan route. A node inside a settlement footprint (radius 26 capital, 14 town, 9 village, 8 ruin; for a painted city the union of that disc and its `cityBox` box, the city sheet's own footprint) is not drawn on any sheet: the town is the waystation there; Aldorūs's waystation is its shield. Sheet one has three. Their names are not yet minted, so the drawing draws each diamond unlettered (`data-name=""`, no text); "name box (reserved)" is the start of the box the minted name will take.

| id | point | source | anchor | name box (reserved) |
|---|---|---|---|---|
| H1 | 1440.5, 1460.5 | ford where the Aldorūs river meets the coast road | SE | 1443.6, 1468.9 |
| H2 | 1658, 1532 | landing at Tamaron, start of the strait sea-lane | NW | 1636.9, 1527.6 |
| H3 | 1691, 1568 | landing at Mago, end of the north-coast packet sea-lane | NE | 1694.1, 1563.6 |

Reserve names (class `reserve_wash`, rank 4, from z 4.7) are likewise unminted and not lettered; the boxes the reference placement kept are in `/sheet_one/draft/reserves/*/name_box_reserved` (W1, W2, W7 and W9; the bake places W4, W6 and W8).

### 6.8 The key

The drawing carries a key in the open water east of Kanae and north of Tamaron (no print ink and no land in x 1598-1700, y 1461-1523), as nine `<text>` lines in `layer-names_heights`, label_ink, upright 400, 5.6 atlas px, `text-anchor="start"`, starting at x 1600, first baseline y 1468, then every 6.5 atlas px (baselines 1468, 1474.5, 1481, 1487.5, 1494, 1500.5, 1507, 1513.5, 1520). Each line carries the `data-class` and `data-rank` shown, `data-of="key"` and no `data-shield`. Every class sheet one must draw is thereby carried by at least one `<text>`: town_name and principal_peak by their names, spot_height by the numerals and its key line, and the unminted (landform_name, caravan_halt, reserve_wash) and unlettered classes by their key lines.

| line | data-class | data-rank |
|---|---|---|
| the shaded slopes, lit from the upper left | relief_shade | 1 |
| the shore | coast_edge | 1 |
| river | river_line | 1 |
| the coast road | road_rust | 1 |
| the waystation shield | town_shield | 1 |
| height above the sea | spot_height | 3 |
| ridge or top name, above its height | landform_name | 3 |
| caravan halt | caravan_halt | 4 |
| warded woods | reserve_wash | 4 |

On the live map the same lines are the table map's legend; "height above the sea" is its only line about heights.

### 6.9 Drawing format

- One `<g id="layer-relief">`, `<g id="layer-water">`, `<g id="layer-rust_road">`, `<g id="layer-reserves">`, `<g id="layer-names_heights">`, in that order, and no other `layer-` group.
- Every label is a `<text>` with `data-class` (its class id) and `data-rank` (its rank number), positioned in atlas px, with the font attributes of its class written exactly as in 6.7 (attribute form). The principal peak's name is `principal_peak` rank 1; every numeral `spot_height` rank 3; towns `town_name` rank 3. Only `<text>` elements are labels; a mark never counts as a label.
- Marks and washes: every drawn element also carries the `data-class` and `data-rank` of its class and a `data-of` naming its record, as below. `data-name=""` goes only on the spot dots, halt diamonds and reserve washes, never on a numeral, a name or any other element.

| element | data-class | data-rank | data-of |
|---|---|---|---|
| relief rect | relief_shade | 1 | the hex `x,y` |
| sea wash rect, shore band path | coast_edge | 1 | `sea` |
| river path | river_line | 1 | `R1` / `R2` |
| road casing and road paths | road_rust | 1 | `coast_road` |
| reserve wash path | reserve_wash | 4 | `W1` ... `W9` |
| the shield | town_shield | 1 | `Aldorūs` (plus `data-shield`, `data-x="1440.9"`, `data-y="1527.5"`) |
| principal triangle | principal_peak | 1 | `h1` |
| spot dot | landform_name | 3 | `h2` ... `h39` |
| halt diamond | caravan_halt | 4 | `H1` / `H2` / `H3` |
| height numeral `<text>` | spot_height | 3 | `h1` ... `h39` |
| Aura-Hōth `<text>` | principal_peak | 1 | `h1` |
| town name `<text>` | town_name | 3 | the town name |
| key line `<text>` | as in 6.8 | as in 6.8 | `key` |

- Fills and strokes only as the hex values of 6.2 (or `none`).
- Nothing of these classes appears on sheet one: contour_hair, river_fork, blazed_path, homestead, structure, cover_wash, city_tone, built_grain, park_void, arterial, fog_wash, block_label, rest_pin. In particular there are **no homestead dots or names, no contour hair, no blazed paths and no fog** on sheet one.

## 7. Sheets and zoom bands, in full (`/sheets/*/band`, `/sheet_one`)

Stamped 2026-12-26. Owns `/sheets/*/band` and `/sheet_one`. Ground: coast C1, river town Aldorūs, painted city Epēshu. Positions are atlas px of the 4390 x 2188 print. z is the atlas's Leaflet zoom; one atlas px is 2^(z-4) CSS px.

### The four sheets
| sheet | band [zmin, zmax] | where it holds | question | middle of band |
|---|---|---|---|---|
| country | [2.55, 4.2] | every zoom under 4.2, those under 2.55 included | where is the coast, the river, the one town? | 3.375 |
| region | [4.2, 6] | 4.2 up to but not including 6 | which valley do we commit to? | 5.1 |
| valley | [6, 8] | 6 and closer, wherever the city sheet does not hold | what is around us? | 7 |
| city | [7.5, 9.88] | 7.5 and closer, inside a painted city's footprint | where are the park, the arterial and the fog? | 8.69 |

The band pair is what a link lock and a test view use. "Where it holds" is what the map does when nothing is locked.

- **2.55** is not an edge. The country sheet starts at the whole chart, and the zoom of the whole chart depends on the screen (about 2.55 in a 1280x800 window, about 0.5 on an upright phone). The number is recorded so the country sheet has a middle to look at.
- **4.2** is the atlas constant `Z_TIER_C`, **7.5** is `Z_TIER_D`, **8** is `Z_OPEN_MAX`. **6** is the one new constant.
- **9.88** is the deepest zoom of the Epēshu plate as it is registered today (2863 x 3072 px over a footprint 52 atlas px tall). It is computed by `cityMaxZ` and never passes `Z_STREET` 11.5.

### Against the atlas's own tiers
| atlas tier | zoom | filigree sheet |
|---|---|---|
| A | the map floor to 3.4 | country |
| B | 3.4 to 4.2 | country (3.4 is not a sheet edge) |
| C | 4.2 to 7.5 | region to 6, valley from 6 |
| D | 7.5 and closer | city inside a painted footprint, valley outside it |

`TIER_CEIL` (6, or 5 on a dense screen) only decides where a `#place` flight lands, together with the window's height. So the same place link can land on different sheets on different screens. No sheet edge is taken from it.

### Where one sheet gives way to the next
A sheet's new marks arrive when the zoom settles at or past its edge, and ease in. When the live zoom drops under the edge they go at once. What a wider sheet carries stays on every closer one: the shaded slopes, the pooled shore, the river, the rust road, the principal peak, and every name and height. The one shield at Aldorūs stays through the valley sheet. Going into Epēshu's city sheet takes away no name and no height.

### Closer than the data
The print holds its detail at z 4. Deeper tiles are an enlargement. Above z 6.2 it fades to a ghost and by z 8 it is at 0.12, while the Epēshu plate comes up between z 6.8 and 7.8. The filigree leaves both ramps as they are and lays its own ink over them.

One DEM cell is about 1.04 atlas px: about 17 screen px at z 8 and 61 at z 9.88. Lines stay sharp when magnified, but sharpness is not survey. A traced line keeps the same course at every zoom, and no wiggle, grain of ground or finer hill is made up for going closer.

The sheets cover the DEM window x 1060 to 1860, y 1240 to 2040. Outside it there is the print and its canon markers, and no filigree relief.

### Sheet one
The region sheet over the Pēshunor north coast: x 1216 to 1760, y 1376 to 1664. In a 1280x800 window all of it is on screen at `#view=1488,1520,5.10`.

Paint, bottom first:

1. `relief`: the shaded slopes. No contour hair.
2. `water`: the pooled shore and the traced river.
3. `rust_road`: the coast road.
4. `reserves`: the named washes.
5. `names_heights`: the principal peak, ridge names, heights, town names and the shield. The Aldorūs shield is drawn with `names_heights` (`pFilMark` 475); caravan halt marks ride `pFilHalt` 474 in the over group just under it; only the sheet-one drawing keeps the halt diamonds in `layer-names_heights`.

No homesteads, city grain or fog. Epēshu reads here as a town name on the coast, not as a city.

Thirteen canon names must be lettered. The only principal peak on this ground is Aura-Hōth, 328 m at (1649, 1604): the summits of the Rhoshkhon and Sūs Gimīlīn ranges lie south of the sheet. The towns are Epēshu, Sokundo, Kanae, Tamaron, Rhup, Mago, Aldorūs, Rēketis, Āglaz, Pharzeban, Sardil and Perōna. Ridge names are minted and are not listed here.

### The DM's lock
When the party commits to a valley, the DM holds a sheet with a link such as `#filigree=1&sheet=valley&at=Aldorūs`. The lock holds the zoom and the sheet's rules. It does not hold the party still: panning stays free.

### On a phone
The band edges are the same numbers on every screen. At 390x664 the whole of sheet one would need z 3.5, which is country-sheet ground, so a phone reads sheet one by panning: at z 5.1 it shows about 180 atlas px across, about one coast band. At 844x340 it shows about 390 across and fewer down. All thirteen names stand by z 5.5 there at the latest: Aura-Hōth from the whole chart, and the twelve towns, which the print letters below z 5, from z 5 (section 8.7). The lock works the same way, and a pinch stops at its limits.

Rules of this part: S-s01-01, S-s01-02, S-s01-03, S-s01-04, S-s01-05, S-s01-06, S-s01-07, S-s01-08, S-s01-09, S-s01-10, S-s01-11, S-s01-12, S-s01-13, S-s01-14, S-s01-15, S-s01-16, S-s01-17, S-s01-18, S-s01-19, S-s01-20, S-s01-21, S-s01-22 (section 21).

## 8. Label ranks, placement, the appear effect and spacing (`/label_ranks`, `/appear`, `/spacing`, `/sheets/*/must`, `/sheets/*/must_when`, `/sheets/*/forbidden`)

Date: 2026-12-26. Section s02 of the Filigree sheet spec (Job 2). It owns the JSON pointers `/label_ranks`,
`/appear`, `/spacing`, `/sheets/*/must` and `/sheets/*/forbidden`. Ground: coast C1 (the Pēshunor north coast,
Epēshu - Sokundo - Kanae - Rhup - Tamaron), river town Aldorūs, painted city Epēshu. Sheet one is the region
sheet over atlas bbox 1216,1376 .. 1760,1664; the DEM window is 1060,1240 .. 1860,2040. Paint order (bottom to
top): relief, contours, water, rust road, reserves, homesteads, names and heights, city grain, fog.

Units. "Atlas px" are pixels of the 4390 x 2188 print. The atlas uses native zoom NZ = 4 (`var NZ=`), so at
zoom z one atlas px is s = 2^(z-4) CSS px. Every zoom named here is an absolute map zoom: no viewport size,
device pixel ratio, fit zoom, `var TIER_CEIL=` or reveal-tier class (`map-tier-*`, `atlas-labels`) moves it.

### 8.1 What a rank is
Every class has one rank. The rank says WHEN the class arrives (its threshold), never HOW it is inked (R2,
B-27). Ranks follow the sheets: 1 and 2 arrive on the country sheet, 3 and 4 on the region sheet, 5 and 6 on
the valley sheet, 7 (city texture) and 8 (city names) on the city sheet, 9 never. The second rank of the
country, region and valley sheets arrives later than the first, so a sheet fills in two steps.

| rank | threshold zoom | read from |
|---|---|---|
| 1 | 0, present from the whole chart | the country sheet's start, whatever the fit zoom |
| 2 | 3.4 | the atlas's absolute B reveal, `Z_TIER_B` (`var Z_TIER_B=3.4, Z_TIER_C=4.2;`) |
| 3 | 4.2 | the region entry, `Z_TIER_C` (the same line; `ATLAS.tiers().c` on every profile used here) |
| 4 | 4.7 | region entry + 0.5 |
| 5 | 6.0 | the valley entry (the region band's end) |
| 6 | 6.5 | valley entry + 0.5 |
| 7 | 7.5 | the city entry, `Z_TIER_D` (`var Z_STREET=11.5, Z_OPEN_MAX=8.0, Z_TIER_D=7.5;`) |
| 8 | 8.5 | city entry + 1.0: quarter and great-street names, one step above the city entry (R4) |
| 9 | never | refused classes |

The filigree reads the two constants themselves, not `function tierZoom(t){`, which lifts a reveal to the fit
zoom on a viewport whose fit zoom is above it. The thresholds restate the sheet bands of B-46 as they stand on
2026-12-26 (country from the whole chart to 4.2, region 4.2 to 6, valley 6 to 8 in open country, city from 7.5
inside a painted footprint). If a band edge is ever changed, the ranks follow it: rank 3 = region start,
rank 4 = that + 0.5, rank 5 = valley start, rank 6 = that + 0.5, rank 7 = city start, rank 8 = that + 1.0.

#### The rank table (per class)

| class | rank | threshold | lettered | what arrives |
|---|---|---|---|---|
| `principal_peak` | 1 | 0 | yes | filled triangle and canon range name (Aura-Hōth, Rhoshkhon, Sūs Gimīlīn); its height joins the block at 4.2 (rank 3) |
| `relief_shade` | 1 | 0 | no | the hillshade, lit from the upper left |
| `coast_edge` | 1 | 0 | no | the pooled shore |
| `river_line` | 1 | 0 | no | the river; no river is named |
| `road_rust` | 1 | 0 | no | the continuous rust coast road |
| `town_shield` | 1 | 0 | no | the one shield, at Aldorūs only |
| `old_survey` (the Elder Chart's tiles) | 2 | 3.4 | no | the Elder Chart's tiles, while the reader has it on |
| `muster_day` (a bandit-held Polygon) | 2 | 3.4 | no | the hatch strokes of bandit-held country, while Muster days is on |
| `landform_name` (window-run ridge or promoted top) | 3 | 4.2 | yes | ridge name |
| `spot_height` (with that ridge, or with a principal peak) | 3 | 4.2 | yes | bare numeral in the same block |
| `town_name` | 3 | 4.2 | yes | settlement name from the anchors |
| `old_survey` (old names, dead roads, regrown wood) | 3 | 4.2 | yes | the Elder Chart's ink, while the reader has it on |
| `muster_day`, `shut_way` (Point and LineString marks) | 3 | 4.2 | mark only | the herald's tidings signs and stretches, while their rows are on |
| `caravan_halt` | 4 | 4.7 | yes | halt mark and its name |
| `reserve_wash` | 4 | 4.7 | yes | green wash and its spaced name |
| `landform_name` (knoll) | 5 | 6.0 | yes | knoll name on every other land hex top |
| `spot_height` (with a knoll) | 5 | 6.0 | yes | bare numeral |
| `contour_hair`, `river_fork`, `blazed_path`, `cover_wash` | 5 | 6.0 | no | hair, forks, paths, cover |
| `homestead` | 5 | 6.0 | yes | a small dot, then its plain name |
| `city_tone`, `fog_wash` | 5 | 6.0 | no | the painted city's tone (filigree pane), the sea-fog |
| `old_survey` at a ruin hex, Elder Chart off | 5 | 6.0 | yes | the ruin's old name, as a member of its six |
| `structure` | 6 | 6.5 | no | small marks |
| `built_grain`, `park_void`, `arterial` | 7 | 7.5 | no | grain, green voids, ocher great streets |
| quarter and great-street names; extra landform labels of B-61 (Bangeph Rock), reported as `arterial`, `built_grain` and `landform_name` (names only) | 8 | 8.5 | yes | city names |
| `block_label`, `rest_pin` | 9 | never | - | refused on every sheet |

A landform instance is one thing whatever its rank. Its rank is a lookup in `density-bible.json#ridges` (B-60):
rank 3 when its x,y is a listed window-run peak or a promoted 2 x 2-block top the near-principal rule does not drop (section 12, `/relief/promotion/dropped`), else rank 5; B-61's extra landform
labels on the city sheet (Bangeph Rock) are rank 8 (section 9.3). The placement reads
only that list; it never runs the probe and never reads the hex-local prominence. Rank never changes the
instance, its source, its name or its citation. A rank-3 landform name (a ridge or promoted top) is drawn at
12 CSS px on the desktop (`/label_ranks/3/size_px`), the size of every landform name, italic 400; a rank-3 town
name is 13 px and a rank-3 height 12 px (8.2).

### 8.2 How names are inked (one ink, one family, one size step)
All filigree names use one face family, EB Garamond with the atlas's local fallback 'EB Garamond fb', and one
ink, the theme's `--ink` (day `#2c2418`); a name over a drawn city chart (inside its footprint where `overlayOpacity(z) > 0`,
from z 6.8, and on the city sheet) takes the day `label_ink`, at night too, because the chart does not invert
(S-s05-04). Everywhere else, Epēshu's own name inside its footprint below z 6.8 included, a name takes the theme's ink. Only faces the atlas already ships are used: upright 400, upright
600, italic 400. Two sizes exist, 12 and 13 CSS px, so no two ranks differ by more than one size step.

| what | size | style | weight | letter spacing |
|---|---|---|---|---|
| principal peak range name | 13 px | italic | 400 | 0.08 em |
| ridge and knoll names | 12 px | italic | 400 | 0 |
| heights (bare numerals) | 12 px | upright, `font-variant-numeric: lining-nums` | 400 | 0 |
| town names | 13 px | upright | 600 | 0 |
| caravan halt names | 12 px | upright | 400 | 0 |
| homestead names | 12 px | upright | 400 | 0 |
| reserve names | 12 px | italic | 400 | 0.15 em |
| old names (Elder Chart) | 12 px | italic | 400 | 0 |
| quarter and great-street names, extra landform labels | 12 px | upright (landform labels italic) | 400 | 0.05 em |

Letter spacing is given in em, never converted to atlas px. Every size meets the coarse-pointer floor (12 CSS
px, italic too), so a phone draws every name at exactly its desktop size. Type never shrinks to fit: no name
is drawn smaller than on the desktop, at any zoom, on any device. Landform and homestead names share the one
ink and the one family; rank never recolours or re-faces a name.

Heights are bare whole metres of the raw `EPESHU_HF` decode (`const EPESHU_HF_URI`), no unit, never alone: a
height sits in the block of its landform name or beside a principal triangle. The legend carries one line,
"height above the sea", prov derived.

### 8.3 The label block and its anchors
Each lettered instance is one block: a point mark on its own cell and a text box placed at one of its anchors.

- Marks: principal peak, a filled triangle 9 CSS px tall on the summit cell; ridge and knoll, a spot dot 3 CSS
  px on the hex top cell; homestead, a round dot 4 CSS px on its minted land cell; caravan halt, its own mark;
  town names use the print's own ring as their mark (nothing is added); the shield, 12 x 14 CSS px, its centre
  west of Aldorūs' anchor (1448.6, 1527.5) by the print ring's radius (4 atlas px) at the current scale + 8 CSS px
  (the 2 CSS px anchor gap + half its 12 px width), y unchanged, at every zoom, so the printed ring stays visible;
  at the sheet-one scale that is (1440.9, 1527.5), 7.7 atlas px west of the anchor (§6.7). The mark never moves:
  only the text box moves.
- A mark of a lettered instance arrives with its block: it is drawn from the zoom at which its name is first
  placed on that profile, and the name follows it (§8.8). The principal triangle, the shield, the print's
  rings and the point marks of the blank-hex six (a knoll's spot dot, a homestead dot) are the exceptions: they are
  present from their own threshold whether or not a name has been placed, so every six is complete at the valley
  entry (z 6.0).
- Text box: one line (the name) or two (the name above its height). Its size is the measured advance in the
  label's own font by 1.2 x the font size per line, padded 1 CSS px.
- Anchors, tried in this order, the box's nearest corner or edge 2 CSS px off the mark: NE, E, SE, NW, W, SW,
  N, S. For a town name the offset starts at the print ring's radius (measured by the bake from the ink mask
  around the anchor, about 4 atlas px for a ring-dot) at the current scale, + 2 CSS px. A reserve name tries
  its wash centroid first, then N, S, E, W of it by half a box.
- A block whose name is still "" (the mint has not emitted it) is not drawn at all, so no height ever stands
  alone; the bake fails on any rank 3 or 5 landform with an empty name.

### 8.4 The collision pass (one ranked, weighted greedy pass in CSS px)
The pass is our own, about fifty lines; no outside library (labelgun, the weighted-box model it follows, is
archived). It runs over every lettered instance in the DEM window, not over the visible view, so its result
depends only on the profile and the zoom, never on where the reader has panned or how large the screen is.

Order of placement at a zoom step (every key ascending unless said):
1. Obstacles, never moved: every present mark (inflated by 2 CSS px); every shipped atlas label inside the
   window that any Contents plate (`var THEMES=`, `var DEFAULT_ON=`) can show at that zoom, except the town
   labels the filigree replaces (§8.7).
2. Names already placed at an earlier step, in arrival order; each tries its previous anchor first.
3. New candidates whose rank threshold is reached: by rank; within a rank by class order (principal peak,
   town, ridge or knoll, halt, reserve, homestead, old name, city name); then by weight descending (landform:
   window-run ridge before promoted top, then prominence, then height; town: capital, town, village, ruin;
   others: none); then by id (cell id "cx,cy" or canon name). No randomness, no clock.

For each name, each anchor in order:
- reject the anchor if the box, inflated by the profile's minimum gap, meets a placed name box, or if the box
  meets any obstacle, or if the name's own mark (when it arrives with this placement) would sit under a placed
  name box, or, on the city sheet, if the box covers chart ground on which the day `label_ink` falls under 4.5:1
  (WCAG 1.4.3: the Epēshu chart's wood green `#667755` at 3.2:1 and its grey at 4.4:1, as the chart pass
  classes its pixels); this contrast reject is part of `blocked()` at every gap, the forced gap 0 included, so
  the name tries its next anchor;
- otherwise score it: cost = the share of the box's atlas pixels that carry printed ink (the ink mask, §8.7)
  + 0.05 for each crossing of the rust road, a river line or the coast stroke;
- take the first anchor with cost <= 0.02; if none is that clean, take the free anchor of lowest cost (the
  earlier one on a tie).

If no anchor is free the name is held back at this step. Printed ink and overlay lines only steer a name;
only another overlay name or mark, or a shipped label, holds it back.

Steps run from the rank's threshold to its sheet's band end at integer multiples of 0.05 zoom (z = zFrom +
k x 0.05, no float drift). A placement must hold through the whole step: for every pair the bake checks the
two boxes at both ends of [z_k, z_k+1), and they must be separated along the same axis at both ends (each
axis's gap is linear in the scale, so that pair is clear for the whole step).

```
for k = 0 .. round((zTo - zFrom) / 0.05):
  z = zFrom + k*0.05; s0 = 2^(z-4); s1 = 2^(z+0.05-4)
  grid = 64 px buckets; add obstacles(z) inflated 2 px
  for L in placed(arrival order) ++ eligible(z)(rank, class order, weight desc, id):
    tries = L.prev ? [L.prev] ++ L.anchors : L.anchors; best = null
    for a in tries:
      if blocked(grid, L, a, s0, s1, P.gap) or markUnderName(grid, L, s0, s1): continue
      c = inkShare(L, a, s0) + 0.05 * lineCrossings(L, a, s0)
      if c <= 0.02: best = a; break
      if best == null or c < bestC: best = a; bestC = c
    if best == null and (L.placed or z >= bound(L, P)):
      best = first a in tries with blocked(grid, L, a, s0, s1, 0) false
      if best == null: fail(L, z)          // a bake error, never silent, never an overlap
    if best != null: L.prev = best; L.z[P] ??= z; L.steps[P].push([k, best]); add(grid, L, best)
```

`bound(L, fine)` is `desktop_by` of L's rank (§8.5); `bound(L, coarse)` is min(rankThreshold(L) + 0.5, the end
of the band of L's sheet). R2's "desktop threshold" is the class threshold of §8.1, never a name's own z.fine.

### 8.5 Desktop reference, thresholds per name, and the phone
The desktop placement is the reference. A new bake tool, `tools/filigree-labels.js`, opens the atlas in the
Chromium the capture harness drives, waits for `window.ATLAS.ready` and the fonts, measures every box in the
live fonts, and runs the pass twice over the same instances: once with the fine-pointer profile, once with the
coarse-pointer profile. It writes `maps-site/data/filigree-labels.json`: for every lettered instance {id,
class, rank, x, y, text, height, z: {fine, coarse}, steps: {fine: [[k, anchor]...], coarse: [...]}} plus the
profile gaps and the sha256 of the inputs. `z.fine` is the name's own desktop arrival (at or after its class
threshold, which is R2's desktop threshold; for a print-lettered town that threshold is 5, section 8.7): on a fine pointer it is present exactly when the settled zoom is at or
above it. `z.coarse` is its threshold on a coarse pointer.

The live page runs no pass: it reads the file, picks the profile by the pointer and the viewport (the coarse profile applies when `(pointer: coarse)`
and the viewport is narrower or shorter than the desktop reference 1366 x 768 CSS px, the three phone profiles
included; every other viewport reads the fine profile), shows a name when the settled zoom is at or above its z, and puts it at the
anchor of the last step at or below that zoom. The ink mask therefore stays an offline input and is never
fetched by a reader.

Bounds:
- Fine (the desktop): a rank 1 name is never held back (at its threshold it takes the first anchor that
  meets nothing at gap 0). Every other name is placed by `desktop_by` of its rank, which is never later than its
  class threshold + 0.5 (R2): rank 2 by 3.9, rank 3 by 4.7, rank 4 by 5.1 (the region gate view, inside R2's
  5.2), rank 5 by 6.0 (never held back, so every six is complete at the valley entry), rank 6 by 7.0, rank 8 by
  9.0; a print-lettered town name (threshold 5, section 8.7) by 5.0. So the B-49 counts hold at the desktop gate views of the region (5.1) and valley (7.0) sheets.
- Coarse (the phone): every name arrives by min(its class threshold + 0.5, the end of its sheet's band: country
  4.2, region 6.0, valley 8.0, city the chart's deepest zoom), that is rank 2 by 3.9, rank 3 by 4.7, rank 4 by
  5.2, rank 5 by 6.5, rank 6 by 7.0 and rank 8 by 9.0; a print-lettered town name by 5.5. A phone never drops a class the desktop shows on a sheet,
  never draws a name smaller, and never changes anything the desktop shows: the fine profile reads only its own
  half of the file.

#### Spacing

The minimum gap between overlay name boxes is a per-viewport setting in CSS px, keyed to the bible's phone
profiles. The pass works in CSS px, so the gap and the pointer are the only things a viewport changes.

| profile | viewport | DPR | pointer | min gap |
|---|---|---|---|---|
| `desktop_control` (the reference) | 1366 x 768 | 1 | fine | 6 CSS px |
| `desktop_retina` | 1440 x 900 | 2 | fine | 6 CSS px (the identical result) |
| `phone_portrait` (the gate viewport) | 390 x 664 | 3 | coarse | 8 CSS px |
| `phone_tall` | 412 x 839 | 2.625 | coarse | 8 CSS px |
| `phone_landscape` | about 844 x 340 | 3 | coarse | 8 CSS px |

Any other viewport reads the coarse profile and 8 CSS px when `(pointer: coarse)` and it is narrower or shorter than the desktop reference 1366 x 768 CSS px; every other viewport, a coarse-pointer one at least that large included, reads the fine profile and the 6 CSS px gap. There is no count budget on any profile:
the gap is the budget, and every name arrives by its bound. Mark clearance is 2 CSS px on every profile.
Phone behaviour per sheet (FM1): no label budget; gap 8 CSS px on both phone profiles; a held-back name
arrives by min(its class threshold + 0.5, band end).

The spacing fixture is the closest pair on sheet one, Rēketis (1279.8,1551.5) and Āglaz (1234,1554.6), 45.9
atlas px apart, both villages, both rank 3. The research's estimate (fixed right-hand boxes, 8 px clearance)
had them collide at 4.2-4.5 and fit from 5.0; with eight anchors they may fit sooner. The bake records both
z values; both are print-lettered towns (threshold 5, section 8.7), so the check is 5 <= z.fine <= 5.0 and
5 <= z.coarse <= 5.5 (min(5 + 0.5, 6.0)).

### 8.6 Selective masking: knockout, no halo
Overlay names carry no halo of their own: a halo paints over the print's letters, which the sheet accepts as
they are (R5). Legibility comes from placement off ink and from knocking out overlay work under overlay names
only, by name box + 2 CSS px:
- erased: contour hair, form lines and index contours, blazed paths, overlay river lines and forks (the
  print's own river ink stays beneath), the fog wash (fog never lies over a name);
- lowered to 40 percent of their opacity, with a 2 px soft edge: relief shade, cover wash, reserve wash, city
  tone;
- never touched: the rust road (it stays one unbroken line; the pass's crossing cost keeps names off it),
  every point mark, the shield, the tidings marks, the city's built grain inside its footprint (names on the
  city sheet are steered off it by the same cost), and the print itself with its lettering and rings.

Knockout is applied by each layer to its own drawing on the settled zoom, from the name boxes of that step
(canvas layers composite the boxes `destination-out`; SVG layers take a mask), so it never changes the
paint order of B-44 and never touches a pane the filigree does not own.

### 8.7 Names against the print's own lettering, and shipped labels
The print letters every ring town at z0-5 and is accepted as it is (R5): its lettering and rings are never
moved, masked, recoloured or knocked out, and no de-lettered raster is made. "Nothing smaller than the one
town" binds the filigree overlay only.

Where an overlay name would sit on printed ink (Aura-Hōth's summit 2.5 atlas px from the printed
HANATH lettering; a knoll inside spaced region lettering; a town name beside the print's own lettering of that
town), the name moves along its anchors to the cleanest one while its mark stays on its own cell (B-56). The
ink mask behind the cost is baked once by `tools/filigree-labels.js` from the modern z5 base tiles over the
DEM window: one bit per atlas px, set where the print is darker than grey 90 (the research's threshold), kept
in memory by the bake and never committed or fetched. The Imperial and War eras are a land-hue recolour with
the same lettering, so one mask serves every era.

Towns the print letters (owner-answers.json `region_town_names`, "Only towns the print skips"). The print
letters every ring town below z 5 (R5), and there its lettering is that town's one name: on the region sheet
the filigree letters a town only where PatrinorModern.png leaves it unlettered at z < 5, and no town name
appears twice. A town is print-lettered when the label bake's print-ink mask holds a printed ring within the
town's footprint radius of its anchor (26 capital, 14 town, 9 village, 8 ruin); the bake writes
`print_lettered: true|false` on each `town_name` record. Every sheet-one town is print-lettered (their printed
rings are listed in section 6.7). A print-lettered town's filigree name keeps rank 3, its ink, size and anchors,
but its threshold is z 5 (`/label_ranks/print_lettered_town`): absent below 5, placed by 5.0 on the desktop and
by 5.5 on a coarse pointer (5 + 0.5, inside the region band). A town the print leaves unlettered keeps the
rank-3 threshold 4.2. From z 5 the print is an enlargement past its lettered z5 tiles and the filigree letters
every town (B-19).

Shipped labels. With the filigree on, the shipped marker label (`.mk .lbl`) of every town the filigree letters,
each sheet-one town among them, is hidden at every zoom; their glyph, tap and card are unchanged, and nothing
changes with the filigree off. So below z 5 a print-lettered town carries the print's name alone and from z 5
the filigree's. Every other shipped label inside the window is an obstacle (§8.4).

### 8.8 The appear effect
Presence is a threshold (R6, B-28). A feature is present only while the settled zoom (the end of a pinch,
wheel burst, fling or fly: Leaflet `zoomend`) is at or above its own threshold: a name's `z` for the active
profile; its rank threshold for every unlettered class. Below its threshold it is absent.

- Leaving: on the live zoom event (the hook beside `map.on('zoom zoomend moveend',worldOpacityUpdate);`) a
  feature whose threshold is above the live zoom is hidden at once (opacity 0, no transition); at the next
  settle it leaves the DOM (FM9). Nothing fades in below its threshold.
- Arriving: on the settle a newly present feature enters at opacity 0 and eases to its full opacity on CSS
  opacity only: 200 ms ease-out, inside the ceiling of 0.25 zoom or 250 ms. Its name starts 50 ms after its
  own ink (dot, triangle, contour, way, ring) and ends by 250 ms, so at every instant a name is no more opaque
  than its ink: names land at or after their own ink, never before.
- No ease starts or restarts mid-gesture; several thresholds crossed in one gesture all arrive on its settle.
  An arrived name that changes anchor at a new step moves at once, at full opacity.
- Under `prefers-reduced-motion: reduce` every arrival is instant; the thresholds are unchanged.
- The painted city's tone is drawn by the filigree in its own pane from 6.0 with this same ease; the shipped
  `pCityWash` keeps its own crossfade (`function overlayOpacity(z)`), which is a crossfade between two
  paintings, not an arrival.

### 8.9 What each sheet must carry, and what it refuses
`/sheets/<sheet>/must` lists every class the sheet must draw wherever its instance rule places one in view,
each with its one governing rule (B-58); `when` marks a reader-toggled layer. `/sheets/<sheet>/forbidden`
lists every class the sheet never draws. Together they cover every class once per sheet. The bible's sheet
rules that own no class are carried elsewhere in this section: B-27 and B-29 by §8.1-§8.5, B-46 by §8.1, B-30 and
B-55 by the sheet questions below, B-31 by §8.6-§8.7, B-26 by the class rules, B-05 by the valley list (every class
of every ground class's six is on it), B-38 by the city's `contour_hair`.

Country (where is the coast, the river, the one town?): principal peaks, relief shade, the pooled shore, the
river, the rust coast road, the one shield; the Elder Chart's tiles and the hatch of bandit-held country when on (old names, Elder ink and
every tidings sign or stretch wait for the region entry, B-47). Refused: shut ways,
heights, ridge and knoll names, contour hair, forks, blazed paths, halts, overlay town names (the print letters
the towns), homesteads, structures, cover, reserves, city tone, fog, built grain, park voids, arterials, block
labels, pins at rest.

Region, sheet one (which valley do we commit to?): the country's classes plus heights, ridge names, town names
(a town the print letters only from z 5, §8.7), caravan halts and reserves as a named wash. Refused: contour hair, forks, blazed paths, homesteads, structures,
cover, city tone, fog, built grain, park voids, arterials, block labels, pins at rest.

Valley (what is around us?): everything the region carries, nothing dropped, plus contour hair, forks, blazed
paths, homesteads, every structure, cover, and at the painted city its tone and fog; at a ruin hex the old name
even with the Elder Chart off. Refused: built grain, park voids and arterials (outside a painted footprint;
inside one from 7.5 it is the city sheet), block labels, pins at rest; no shield but Aldorūs'.

City (where are the park, the arterial and the fog?): built grain, park voids, ocher arterials, fog as weather,
contour hills (contour hair from the DEM), city tone, the pooled park edge, and what has arrived above it
(principal peak, heights, landform names, relief, shore, river, forks, rust road, the city's name). Refused:
blazed paths, halts, the shield, homesteads, structures, cover, reserves, block labels, pins at rest.

A landform is never carried by a pin: a point of interest whose name holds a landform word is drawn as a
landform label, and its halo stays reachable only by hover, tap or long-press, never drawn at rest.

### 8.10 Checks
- Desktop captures at the gate views: `labels.overlaps = 0`; every must class of the view's sheet present
  (toggled ones with their layer on); no forbidden class present; `appear.below_minzoom_visible` and
  `appear.violations` empty.
- Phone capture at 390 x 664, DPR 3 (and 844 x 340): `phone.overlaps = 0`, `phone.hscroll` false,
  `phone.min_name_px` null or >= 12, `phone.min_italic_px` null or >= 12 (the coarse floor, upright and italic
  alike: R18, FM3) and `phone.wrong_taps = 0`. Every name here is drawn at 12 or 13 px and never shrinks.
  Class parity (FM2) is gated on both phone profiles by each slice's `<S>.phone_parity` check: at every gate
  view, every class the desktop page counts inside the phone page's frame (`phone.parity_ref`) whose coarse bound
  (min(class threshold + 0.5, band end)) is at or below the view's zoom has a count above 0 in `phone.counts`
  (section 18); a feature the phone's narrower frame leaves out is not a dropped class.
- Bake: zero `fail` reports; every z.fine <= `desktop_by` of its rank; every z.coarse <= min(class threshold + 0.5,
  band end); the fixture pair as in §8.5; re-running the bake on the same inputs gives the same file byte for byte.
- Live: the page's shown names and anchors at each gate view equal the file's for the active profile.

Rules of this part: S-s02-01, S-s02-02, S-s02-03, S-s02-04, S-s02-05, S-s02-06, S-s02-07, S-s02-08, S-s02-09, S-s02-10, S-s02-11, S-s02-12, S-s02-13, S-s02-14, S-s02-15, S-s02-16, S-s02-17, S-s02-18, S-s02-19, S-s02-20, S-s02-21, S-s02-22, S-s02-23 (section 21).

## 9. The city sheet (`/city_rule`)

Date: 2026-12-26. Section s03 of the Filigree sheet spec (Job 2). Owns the JSON pointer `/city_rule`. Rulings used: R4 and R13 (default text), R7 (the owner's override in `docs/filigree/rulings.json`). Ground: the painted city is Epēshu (anchor 1236.1, 1415 atlas px, kind capital, footprint radius 26 atlas px), on coast C1; the river town is Aldorūs. The gate view for this section is V6: centre 1236.1, 1415, z 8.69 (the middle of the city band), 1280 x 800 CSS px.

The city sheet answers one question: where are the park, the arterial and the fog? It answers with paint, not type. A reader who zooms into Epēshu sees a painted quarter of rose-brown grain, green voids, one ocher road, the hills in contour hair and a seeded sea-fog. Almost nothing is lettered and nothing is pinned. Names arrive late and sparingly. Every clickable mark the atlas already has inside the city stays reachable, but none is drawn until the reader reaches for it.

### 9.1 Where the city sheet is
- The city sheet is the zoom band z >= 7.5 (the atlas constant `Z_TIER_D`) inside a painted city's footprint, up to that city's own deepest zoom. The footprint is the box `cityBox` gives for the city's anchor and registered overlay; nothing reads `CITY_ANCHORS` directly for placement. A seeded (generated) town plan is not a painted city: it never turns the sheet into the city sheet (S-s01-03), and the valley sheet refuses built grain, park voids and arterials. So every clause below about a seeded plan's building mask, park-void primitive or top-road geometry is held for the owner and not built in this job; only the bare drawing of a seeded plan (section 9.4) is built.
- Epēshu's deepest zoom is `cityMaxZ` of its registered overlay (2863 x 3072 px): 4 + log2(3072 / 52) = 9.88. Every zoom this section names (6.0, 7.5, 8.25, 8.5, 9.0, 9.3) lies below it.
- Band edges are absolute zooms. They are never read from `fitZoom`, `TIER_CEIL`, the reveal-tier classes or the pointer's zoom step (a fine pointer steps 0.25, a coarse pointer 0.5; neither moves a threshold).
- Outside a footprint at the same zoom the map is still the valley sheet; open country tops out at `Z_OPEN_MAX` 8.
- Nothing from the valley sheet's homestead or structure layers is drawn inside a painted footprint on the city sheet: no homestead dot or name, no structure mark.

### 9.2 Texture before type
The city is painted in the `city_grain` step of the paint order (relief > contours > water > rust_road > reserves > homesteads > names_heights > city_grain > fog). The print stays the ground under it, accepted and never de-lettered; the Epēshu chart stays the plan, never edited. The filigree adds two panes for the city, both outside every tier hide list:

| pane | z-index | holds | present from |
|---|---|---|---|
| `pFilCityTone` | 448 | the city tone | z 6.0 (settled) |
| `pFilCity` | 452 | built grain, park voids, ocher arterial, contour hills, in that order | z 7.5 (settled), contour hills from z 6.0 |

`pCityWash` (449) and `pCity` (450) are the shipped panes and keep their shipped ramps. Below its threshold a layer is absent: its features are removed from the document, not left at opacity 0. On arrival a layer eases on opacity over at most 0.25 zoom or 250 ms, decided on the settled zoom (zoomend); it hides at once when the live zoom drops below its threshold. Under reduced motion the ease is instant.

1. **City tone.** One wash over the footprint box, the `washMake` tone sampled from the print's land hue under the plan, with its fill at `/paint/wash_hex/city_tone` (s11). It arrives with the valley sheet at z 6.0, so on the valley sheet the painted city reads as this tone and nothing else; on the city sheet the same tone lies under everything else. It is never a palette colour and never carries a name. The shipped `pCityWash` keeps its own `overlayOpacity` crossfade (0 at z 6.8, full at z 7.8) untouched.
2. **Built grain.** Fine, aperiodic, rose-brown (palette token `rose_brown_block`, s05), drawn in `pFilCity`. It is the filigree's own layer, never a recolour of the chart image (which rides `overlayOpacity` and would bring the grain in from z 6.8). On Epēshu the grain is the chart's built fill used as a mask: a pass over the chart image already loaded by `registerCityOverlay` (no new request), in tiles of 512 chart px intersecting the view, run when idle, classes each pixel by colour as built fill, water, green, open ground or dark ink, and paints the built-fill pixels in rose-brown. On a seeded plan the grain would be the plan's building fill (a building mask returned by `genCityCanvas` beside its unchanged raster); that clause is held with the other seeded-plan clauses (section 9.1). The Epēshu fill decorrelates within 3 to 4 chart px, so near z 7.5 the grain is sub-pixel tone, between about z 8.75 and z 9.75 it resolves into a textile of blocks (re-derived for the registered plate, 59.1 chart px per atlas px, about +0.45 zoom on the 80.77 px figure; the range is re-measured in slice C), and deeper it is structure. Grain is read at z 8, z 9 and the city's deepest zoom. Grain never comes from labels.
3. **Park voids.** Green voids with no built grain inside, edged by the pooled-edge pass (s11) on the paint side, never by a drawn stroke; the chart's own drawn outline (around the Māmban) is the chart's ink and stays, as the print's coast stroke stays. On Epēshu the voids are the Māmban garden (chart point 8), the grove of the Necropolis of the Founders (point 1) and the temple lawn (point 5; the chart shows no lawn at point 6, the Temple of the Ēkromatkar, so that point gives no void): each is the connected green region of the chart that holds the point's display position, traced once in chart px and committed to `maps-site/data/filigree-city.json`. Cream open ground, fields and the wood at the city edge are not voids. Held with the seeded-plan clauses (section 9.1): seeded plans would gain a park-void primitive applied after the plan is drawn, from its own stream `mulberry32(xmur3("park_void|" + cityName)())`, so the plan's own draws are untouched: on open ground away from the top road class, filled in a green step of the sampled print hue over the plan, and cut out of the building mask. Count by kind: town 1, capital 2, village 0, ruin 0.
4. **Arterials in ocher.** The top road class through the painted city is stroked in `ocher_arterial` (s05) on top of the width ranking, as a new colour channel; the chart's slate bar and the plan's cream roads stay beneath. On Epēshu the arterial is the Road That Walks with the Sun through the Epēshīn Forum (chart points 7 and 15): a polyline in chart px traced over the chart's own widest bar, committed in `filigree-city.json`, carried to atlas px through `cityBox` exactly as the halos are. On a seeded plan it would be the plan's widest road tier (the gate-to-square roads where tiers tie), returned by `genCityCanvas` as geometry; that clause is held with the other seeded-plan clauses (section 9.1). The ocher stroke is a little narrower than the bar it rides, so the ranking still reads, and never under 1.5 CSS px.
5. **Contour hills.** The relief section (s06) supplies the lines: the same 5 m contour hair (2.5 m form lines where hex relief is under 40 m), where the heightfield puts the high ground (at Epēshu, one rise from the west shore to the south-east), smoothed as s06 smooths it. Inside a painted footprint the contour hair is drawn here, multiplied into the city painting so the grain reads through, from the valley entry (z 6.0), so the plan never hides it; outside a footprint it stays in the contours step. It is clipped to land on both counts: the land side of the print's land/water mask (as `sampleCityMask` reads it) and the land side of the chart's own coast (the water class of the chart pass), so no contour runs over painted water.

Above these comes the fog (section 9.5), and above the fog, every name.

### 9.3 Type on the city sheet
**No block labels.** No block, house, lane or yard carries a label at any zoom; the class `block_label` is never instantiated.

**One threshold for city names.** Arterial names, street names and quarter names are rank 8. They arrive at **z 8.5**: one whole zoom level above the city sheet entry at z 7.5. The textures of section 9.2 (built grain, park voids, arterial) are rank 7 and arrive at z 7.5, so a city name always lands after its own ink. Below z 8.5 no rank-8 name is drawn or counted, anywhere. Once arrived, a name is never dropped, shrunk or replaced by a pin at a closer zoom.

**What is lettered, and from where.**
- Arterial names: the name of the ocher arterial, set along its line, upright, letter-spaced, once per screen length of road. Epēshu's is "Road That Walks with the Sun" as `maps-site/data/chart-pois.json` spells it (the atlas trace in `named-ways.json` writes "Road that Walks with the Sun"; inside the city the chart's spelling wins).
- Quarter names: Epēshu's quarters at the chart points Wood Quay (2), Whitestreet (3), Marble Quarter (4), Outwall (11), Eelwynd (12), Kohabron (13) and Old Quarry Lot (16), each at its chart point carried through `cityBox`. The printed numbered badge lies on that point (the chart's own legend, accepted), so the name tries its anchors in placement order until its box clears a 13 CSS px disc round the badge; the point stays put.
- Street names: only where data names a street. Epēshu's lesser streets have no canon names and none are minted in this job; seeded plans carry none. The threshold binds any street name a later data pass adds.
- Not lettered on the city sheet: temples, gardens, the forum, the amphitheatre, the inn, the Fairy Arch (a built arch) and every other point of interest. Their names stay with their halos (section 9.4).
- Landform points: Mount Mastery (17) and Bangeph Rock (18) are the city's two landform points. Mount Mastery, first in chart order, names the top of the anchor's hex as that hex's landform name, at the hex's highest cell; Bangeph Rock is drawn as an additional landform label at its chart point's display position. Both are landform labels, never pins; their halos stay, invisible at rest.

**How the hook reports city names.** `ATLAS.filigree.names(bbox)` returns every placed city name with `rank: 8`; an arterial or street name has `class: 'arterial'`, a quarter name `class: 'built_grain'` (the class of the ink it names). Bangeph Rock, B-61's additional landform label, is also rank 8 and reports `class: 'landform_name'`; no other name is rank 8.

**Ink and face.** City names use the one name ink and face family of the label ranks section (s02), at most one size step from the other ranks, never below 12 CSS px on a coarse pointer, italic included. They are placed by the same greedy pass in CSS px as every other name, with the minimum gap s02 sets per viewport.

### 9.4 Nothing at rest
On the city sheet the filigree draws no pin, roundel, icon, badge, cartouche or floating control. Paint and names are not pins: grain, voids, ocher line, contour hair, fog and the names of section 9.3 are the sheet. The chart's printed numbered badges are the print's own legend and are not counted.

**Epēshu's halos stay.** The shipped halos over Epēshu's nineteen chart points (pane `pCityPOI`, built by `buildWorldPOIs`, shown from z 8 by `setCityPOIVisible`, each a 26 CSS px ring centred on its chart point) remain, invisible at rest on every pointer: border, background, text and shadow all at alpha 0. They are unpainted, never faded or tier-hidden, so they still take a tap.
- Fine pointer: unchanged. The ring shows only while the cursor is on it; its name rides the hover tooltip; a click opens its card.
- Touch (hover:none): today the shipped style draws a pale ring at rest on touch screens. With the table map on and the reader on the city sheet, that ring is not drawn at rest. A tap on a halo's footprint reveals its ring and opens its card; the ring stays while that card is open and clears when it closes. A long-press of 600 ms (Leaflet's figure, R7) shows the halo's name and opens no card. With the table map off, the atlas keeps today's ring; the hold is 600 ms there too: the shared coarse-pointer tap resolver's 500 ms hold (Mobile A-U5) becomes 600 ms on every pointer, with the table map on or off (owner-answers.json `long_press`).

**Census pins are suppressed.** The cursor-growing census (lesser settlement) pins are hidden inside the footprint on the city sheet. The shipped tier-D rule already fades their pane and hides their icons from z 7.5; the filigree never re-enables them, and nothing it adds depends on hover or cursor growth.

**Seeded plans.** `genCityCanvas` bakes a title cartouche and a "drawn from hearsay" mark into a plan's raster, after its last seeded draw. With the table map on the plan is drawn bare (the same plan, without those two boxes), and the provenance line ("drawn from hearsay, awaiting a true survey") moves to the city's card, so the reader loses nothing.

**Taps on every sheet.** An interactive glyph keeps its drawn size. It carries an invisible hit pad of exactly 44 CSS px on a coarse pointer (up to 44 on a fine one), but a pad never decides a tap. The atlas's one tap resolver decides: one drawn glyph centre within 22 CSS px of the tap opens that card; two or more open the small chooser naming each, nearest first; none opens no card and leaves the tap to the map. A faded or tier-hidden glyph never takes a tap. An Epēshu halo registers with that resolver as a drawn glyph.

**Deep links still land.** `#chart=Epēshu&poi=<n>` flies into the city and opens that point's card with its halo revealed, as a tap would. A `#view=x,y,z&filigree=1` link at a city-sheet zoom lands on the city sheet with nothing at rest.

### 9.5 Fog as weather
Fog is weather, not decoration, and it is seeded: the same place on the same tidings day always shows the same fog, and another day shows other fog. It is not sim state: the sim's weather has clear, overcast, rain, snow and storm and no fog, and nothing in `index.html` changes. It never reads the clock: no `Date`, `performance.now` or `Math.random` in the fog code.

**Seed.** For each fog cell (hex) with `cellId = cx + "," + cy`: `mulberry32(xmur3("fog_wash|" + cellId + "|" + snapshotDay)())`, using the atlas's own `xmur3` and `mulberry32`. `snapshotDay = cried_ab - 494280` of the herald's tidings snapshot in force, as section 10.7 defines it once (`/notices/in_force`). When none is in force, `snapshotDay = FOG_DAY_DEFAULT = 400`, the committed sample's sim day. The fog never triggers a tidings fetch; when the reader loads tidings later, the fog is redrawn for that day. The day shapes the fog; it never decides whether a painted-city hex has fog at all.

**Reach.** Fog cells are the hexes whose centre lies within 3 x the footprint radius + 16 atlas px of the anchor (Epēshu: 3 x 26 + 16 = 94 atlas px).

**Shape.** Each fog cell draws, in this order from its stream: a density `d`, then three banks, each a centre inside the hex (two draws) and a radius of 10 + 14 x draw atlas px. The cell weight is `w = 0.45 + 0.55 d`, so every fog cell has fog whatever the day. A bank's falloff is Gaussian with sigma = radius / 2; banks combine as a soft union, `F = 1 - product(1 - w * g)`.

**Where it is thick.** Fog is denser over water and the far shores than over the built core. Each pixel's place weight is 1.0 over water (the print's land/water mask, as `sampleCityMask` reads it), 0.8 on land outside the footprint, 0.55 on land inside the footprint, and 0.3 in the built core (within 0.6 x the footprint radius of the anchor).

**Never over a name.** Fog sits in its own pane, `pFilFog` (z-index 460), above `pCity` and `pFilCity` and below every name pane, mark pane and `pCityPOI` (650), with pointer events off; no overlay name can be veiled. Fog alpha is zero wherever the ground below is dark ink (luminance below 0.35, grown by one atlas px): the print's lettering and rings below the city sheet, and the chart's lettering and printed badges on it. So on the city sheet the fog lies over paint only (grain, voids and water), never over a name or a badge.

**Colour.** The fog fill is the fog step over the print land sampled under it (`/paint/wash_recipe`, s11), whose sheet-one reference is `/paint/wash_hex/fog`; never a palette token.

**Zoom.** Fog is rank 5. Its strength `A(z)`: absent below z 6.0 (so never on the region sheet, sheet one); 0.32 from z 6.0, eased in on arrival like any ink; 0.32 to z 7.5 (the zoomed-out valley band, where fog is thickest); thinning linearly to 0.12 from z 7.5 to z 9.3 as the city sheet resolves; 0.12 from z 9.3 to the deepest zoom. At V6 (z 8.69) it is about 0.19. The pixel alpha is `F x place x A(z)` with the ink knockout applied.

**Build.** The field is computed per pixel in plain arithmetic into an RGBA buffer at 2 raster px per atlas px over the reach plus half a hex (Epēshu: about 440 x 440 px), whatever the device pixel ratio, drawn once per city and snapshot day, and laid as one image overlay. `A(z)` is that overlay element's opacity, set on the live zoom event beside the shipped `worldOpacityUpdate` ramps; the pane itself stays at opacity 1, so the hook still sees the fog. The fog makes no network request.

### 9.6 The label cap
The city sheet is sparse by rule, and the cap makes that measurable.

- **Desktop reference.** At most **24** names (everything `names()` returns: the town name, landform names, height numerals and city names) in any 1280 x 800 CSS px desktop view on the city sheet, and at most **8** of them rank 8. At V6 (z 8.69, about 50 x 31 atlas px, hexes cx 37 to 39 by cy 43 to 44) the worst case is 20: Epēshu's town name, up to six landform names and six heights over the six hexes in view, the Bangeph Rock label, five quarters (Wood Quay, Whitestreet, Marble Quarter, Outwall, Kohabron) and the arterial. On the desktop the cap is a ceiling the design must meet, never a trimming device: if a desktop city view would exceed it, the placement data is wrong and is fixed there; no arrived name is removed to meet it.
- **Smaller viewports.** There is no count budget on a phone (section 8.5): the per-viewport gap of 8 CSS px is the only phone limit. A name the gap holds back is held, not dropped: it arrives by its class threshold + 0.5 zoom or the end of the band, whichever is first (city names: by z 9.0). Names already on screen keep their places as the reader zooms in. The 24-name desktop cap stays a check on the placement data; nothing on a phone thins the desktop.

### 9.7 Phone behaviour (both phone profiles)
- No label budget; minimum label gap: the per-viewport value of the spacing section (s02), 8 CSS px.
- City names arrive at z 8.5 on the desktop and by z 9.0 on a phone; landform names and heights by their class thresholds + 0.5 or the band end. Every class the desktop shows on the city sheet is on the phone by then.
- No name under 12 CSS px, upright or italic.
- Nothing at rest on touch; a halo by tap (card) or 600 ms long-press (name only); no wrong-card tap on the fixture cells.
- The fog is one image overlay, the grain one canvas per chart tile in view; no city feature outside its band stays in the document.

### 9.8 What the checks read
At V6 (Epēshu, centre 1236.1, 1415, z 8.69, viewport 1280 x 800, the pointer parked off the map, no tap):

| metric | how it is read | expected |
|---|---|---|
| `city.pins_at_rest` | marker icons intersecting the viewport, in any pane whose opacity is above 0.5, with visibility visible, that paint anything (a border, background, text colour or shadow with alpha above 0, or an image child), excluding the elements behind `names()` | 0 |
| `city.controls_at_rest` | visible controls and fixed or absolute chrome over the map with the table map on, minus the same count with it off | 0 |
| `city.block_labels` | `names()` entries of class `block_label`, plus visible text (colour alpha above 0) in the city panes (`pFilCityTone`, `pCityWash`, `pCity`, `pFilCity`, `pFilFog`, `pCityPOI`) that is not a `names()` entry | 0 |
| `city.street_names_below` | rank-8 `names()` entries at the V6 centre at z 8.25 | 0 |
| `city.street_names_above` | rank-8 `names()` entries at V6 | > 0 |
| `city.label_count` | all `names()` entries at V6 | <= 24 |
| `fog.opacity` | the fog overlay's computed opacity x the largest raster alpha in view at V6 | > 0 |
| `fog.same_day_equal` | SHA-256 of the fog raster's RGBA from two fresh loads with the same tidings in force (none: day 400) | true |
| `fog.diff_day_differs` | the same hash from a load whose tidings snapshot gives a sim day one later | true |

The pins, controls and block-label reads hold on the phone_portrait page too, where a tap at each halo's centre must open that halo's card (or a chooser that lists it).

Rules of this part: S-s03-01, S-s03-02, S-s03-03, S-s03-04, S-s03-05, S-s03-06, S-s03-07, S-s03-08, S-s03-09, S-s03-10, S-s03-11, S-s03-12, S-s03-13, S-s03-14, S-s03-15, S-s03-16, S-s03-17, S-s03-18, S-s03-19, S-s03-20, S-s03-21, S-s03-22, S-s03-23, S-s03-24, S-s03-25, S-s03-26, S-s03-27, S-s03-28 (section 21).

## 10. Overlays, the address, the switch and the herald's tidings (`/overlays`, `/hash`, `/toggle`, `/notices`)

Sheet-spec section s04, written 2026-12-26 for Filigree 2 (planning). It owns the spec
pointers `/overlays`, `/hash`, `/toggle` and `/notices`. It carries rulings R12 (notices
outside the release), R14 (the old survey under the live base) and R18 (the default-off
toggle), with R10 for the words. Code is cited by pattern, never by line number (README §7).

Ground: coast C1 (the Pēshunor north coast, Epēshu - Sokundo - Kanae - Rhup - Tamaron),
river town Aldorūs, painted city Epēshu. Sheet one is the region sheet over bbox
1216,1376,1760,1664 (atlas px); the DEM window is 1060,1240,1860,2040. The paint panes
of the other sections (relief > contours > water > rust_road > reserves > homesteads >
city_grain > fog, 402-469) lie between the Elder Chart's ink and the over group;
names_heights rides `pFilMark` 475 and `pFilName` 476 above the over group.

Coordinates here are atlas px with the origin at the top left and y growing down, the same
frame `#view=x,y,z` and `city-anchors.json` use (`map.project(latlng, NZ)`).

This draft keeps the rule ids of the 2026-12-26 first pass and settles four points the red
team raised against it: `era` is dormant with the toggle off (section 10.6), the device keep of
the tidings is keyed per app (section 10.7), the sparse view's request count has one definition,
the capture's (section 10.5), and the snapshot in force is defined once for the fog (section 10.7).

### 10.1 The stack
Seven layers make the table map's stack. One is the base, one lies under it, and six are
the overlay ids, in this fixed order:
`old_survey, structures, caravan_halts, blazed_paths, muster_days, shut_ways`.
This is the order in which the brief's Implementation step names the six overlay sheets,
under the table names of section Renames (`/renames/brief_overlay_order`; the Renames list
itself is not in this order). It is the write order of the hash `layers` grammar and the
writer (`/overlays/order`); the drawn stack, bottom to top, is the table below.

| id | bible class | row label at the table | group | host | z | sheets | default |
|---|---|---|---|---|---|---|---|
| (base) | - | (the era radio, as shipped) | base | `tilePane`, the live `curBase` | zIndex 1 | all | on |
| `old_survey` | `old_survey` | The Elder Chart | under | `tilePane`, a second tile layer | zIndex 0 | country, region, valley, city | off |
| `old_survey` ink (dead roads, regrown wood; old names in `pFilName` 476) | `old_survey` | (part of the Elder Chart) | under | pane `pFilElderInk` | 401 | region, valley, city | with the Elder Chart |
| `blazed_paths` | `blazed_path` | Blazed paths | over | pane `pFilPath` | 470 | valley | on |
| `structures` | `structure` | Wells, folds and shrines | over | pane `pFilStruct` | 472 | valley | on |
| `caravan_halts` | `caravan_halt` | Caravan halts | over | pane `pFilHalt` | 474 | region, valley | on |
| `muster_days` | `muster_day` | Muster days | top | pane `pFilMuster` | 648 | country, region, valley, city | off |
| `shut_ways` | `shut_way` | Shut ways | top | pane `pFilShut` | 649 | region, valley, city | off |

Why these numbers:

- The old survey is raster, so it lives in Leaflet's `tilePane` as a second tile layer with a
  lower `zIndex` than the live base. It is never a vector pane: `pWater` 618 and every
  marker pane sit above all tile layers, so a vector pane could not lie "under" the print.
- The Elder Chart's line ink (dead roads, wood that grew back) sits at 401, just over
  Leaflet's `overlayPane` 400 and below every live filigree paint pane and below the
  shipped realm lines (`pRealm` 410). Its old names ride `pFilName` (476) with every other
  overlay name, above the fog and the painted city (section 10.2).
- The over group sits above the paint stack (relief through fog, which ends below 470 over
  the painted city at `pCity` 450) and below the shipped name panes (`pWater` 618 up), so
  names stay over paths, marks and halts. Inside the group, structure marks lie under the
  halts and over the ways (B-44): paths 470, structures 472, halts 474.
- The herald's tidings ride on top of every inked pane: above the route waypoints
  (`pRouteWp` 640) and the traveller (`pJTrav` 645). Only chrome sits higher: the hover-only
  chart POI halos (`pCityPOI` 650), Leaflet's tooltips (650) and popups (700). Shut ways
  draw over muster days because a shut way changes where the party can go.

The paint panes of other sections (relief, contours, water, rust road, reserves,
homesteads, names and heights, city grain, fog) are not set here; s04 needs only that they
stay inside 402-469; their point marks and every overlay name and height ride `pFilMark` 475 and `pFilName` 476, above the over group and below the shipped marker panes (the full pane table is under "Paint order and panes" near the start of this spec).

Every filigree pane is created the first time its layer enters one of its sheets' bands
with the toggle on, and its element is removed from the DOM (and from `map._panes`) when
the layer leaves its bands, is switched off, or the toggle goes off. No filigree pane
exists in a session that never turned the toggle on.

**The Aldorūs shield is not a halt row.** B-20 calls the river town's one shield its
waystation's sign, but the shield is drawn by the names and marks of its own section from
the country sheet down. Unchecking "Caravan halts" removes the halt marks and their names,
never the shield; the halts row never decides whether the shield is drawn.

**Nothing at rest on the city sheet.** Over a painted city at the city band the overlays add
nothing at rest (B-39, R7): structures and blazed paths are valley-only, caravan halts stop
at the valley sheet, the tidings are off by default, draw only while the reader has their row on, and inside a painted footprint draw only line and hatch ink, never a Point sign (section 10.4), and the Elder Chart's divider exists only while side by side is on.

### 10.2 The Elder Chart (old_survey)
The player-facing name is **the Elder Chart** (the chart of the elder days). "Old survey" is
the layer id and the brief's word; it never appears at the table.

**Tiles.** The Elder Chart is its own `makeBase` instance of `tiles-imperial/` or
`tiles-war/` (the internal directory names stay), chosen by the layer attribute
`@era=imperial|war` (default `imperial`; the labels are the shipped era radio's, "Imperial
(the golden age)" and "War of the Patrons (1124-1133)"). It is a new instance, never one of
the `BASES` entries, so `setEra` and the Elder Chart never fight over one layer. Its
`zIndex` is 0; the live base keeps Leaflet's default 1. Its tiles carry `?e=<TILES_V>` (a `makeBase` option for
the query key), never the `?t=` the live base writes, so the atlas worker never keeps one by itself: `sw.js`
classes a `tiles-imperial/` or `tiles-war/` request with an `e` key as `elder` and answers it from
`atlas-raster-t<TILES_V>` only where `keepPack` put that tile (looked up under its `?t=` address), else from the
network with no cache write. Elder Chart tiles are therefore kept only through `keepPack` while the Elder Chart is
on (R14); this is the stated exception to FM12's rule that a filigree raster is fetched with `?t=` and kept
cache-first (owed to the bible, section 20). The live era base keeps today's `?t=` path untouched.

- The layer is added to the map only while the Elder Chart is checked and the toggle is on.
  It is never prefetched: no Elder Chart tile is asked for before the reader turns it on
  (R14, FM7).
- When the Elder Chart's era equals the live era (`curBase` is that era's base), the layer
  is not added and makes no request; its row reads "The live chart already shows these
  days."
- When the live base leaves the map (a chart opens and `curBase` is removed), the Elder
  Chart leaves with it, and returns when the live base returns. `worldOpacityUpdate` returns
  early while a chart is open, so the Elder Chart's opacity is set again when the live base
  returns.

**Fade.** In fade mode the Elder Chart shows through the live base. With `m` the layer's
opacity field (0 to 1, default 0.5) and `b = baseOpacity(z)`:
live base opacity = `b × (1 − m)`; Elder Chart opacity = `b`. Both are set in
`worldOpacityUpdate` on the live `zoom` event, and `setEra` sets the live base to
`b × (1 − m)` instead of `b` while the Elder Chart is visible, so the Elder Chart rides the
atlas's own fade into the painted city. At `m = 0` the reader sees the live chart; at
`m = 1` the elder days alone.

**Swipe.** The hash key `compare=<c>` turns on side by side. It is active only when
`0 < c < 1`; any other value, or no key, means fade mode and the key is dropped on the next
write. With side by side on, the live base's tile container is clipped with a CSS
`clip-path` so the strip left of `c × (map container width)` shows the Elder Chart at full
`b`; the live base keeps `b` on the right. The clip is recomputed on `move`, `zoom` and
`resize` from `map.containerPointToLayerPoint`, because the tile container moves with the
map pane.

- The divider is a handle inside the map container, outside every pane. Its hit area is at
  least 44 CSS px wide on every pointer (the drawn line is 2 CSS px). It is drawn only
  while side by side is on; it is part of the Elder Chart, not a control at rest.
- Only the handle moves the divider: pointerdown on the handle takes the pointer
  (`setPointerCapture`) and stops the event from reaching the map, so a map drag never
  moves the divider and a handle drag never pans the map (R14).
- The handle is `role="slider"` with `aria-valuemin="0"`, `aria-valuemax="1"`,
  `aria-valuenow` = `c` and the label "Where the elder days end"; arrow keys step 0.05,
  clamped to 0.05-0.95.
- `compare` is written on pointerup and on each key step, never during the drag.

**Elder ink.** The eras are a land-hue recolour of the same linework, so tiles alone give
tint only (B-40). Old names, dead roads and wood that grew back come from the data file
`maps-site/data/filigree-elder.json` (`{date, names:[{text, x, y, prov, etym}],
dead_roads:[{name, coords:[[x,y],…], prov}], regrown_wood:[{name, ring:[[x,y],…], prov}]}`),
drawn only while the Elder Chart is visible, except each ruin hex's old name, which the valley
sheet draws from `filigree-elder.json` in `pFilName` with the Elder Chart off. Loading that file for the ruin name
fetches no Elder Chart tile. Names are canon first, else
an older form minted from the lexicon etymology through the roots tool (s07's mint and
veto list), `prov: "invented"`; dead roads and regrown wood are named the same way (classes `dead_road` and
`regrown_wood`, section 13). Every `prov: "invented"` name in `filigree-elder.json` is a record of
`filigree-names.json` and a line of `names-for-owner.md` (section 13).

Dead roads and regrown wood are drawn in `pFilElderInk` (401) and follow the Elder Chart's tiles: that pane's
opacity is `m × b` in fade mode (the stated exception to S-s01-10), and in side by side it carries the same clip
as the Elder Chart side (only the strip left of the divider shows it). Old names are drawn in `pFilName` (476),
above the fog and the painted city, at the full opacity of label_ink like every filigree name, so each keeps
4.5:1 or more on its ground (FM11, section 8.2); `m` and `b` never reach them. The Elder Chart row and the
side-by-side strip decide whether an old name shows: in side by side an old name shows only while its point lies
in the strip left of the divider. The `m` field fades only the Elder Chart's tiles and the dead-road and
regrown-wood ink in `pFilElderInk`. An arrived old name is never faded by a closer zoom.

- On the country sheet the Elder Chart shows its tiles alone: they keep rank 2 (3.4), while its old names, dead
  roads and regrown wood are rank 3 and arrive with the region entry (4.2), so the country sheet holds nothing
  smaller than the one town (B-47). Their ranks are s02's (`/label_ranks/by_class/old_survey`).
- Against the print (B-56): an old name never moves or knocks out the print's lettering or
  rings; where its point sits on printed ink the name offsets along its placement order
  while the point stays; dead roads and regrown wood are knocked out under overlay labels
  only. The names join s02's one ranked placement pass while they are drawn.

**Kept for the table.** `keepPack` adds the Elder Chart's era tiles (the same zoom set it
takes for the live era) only when the Elder Chart is visible at
the moment the reader presses "Keep this chart for the table", the tiles under their `?t=` addresses in
`atlas-raster-t<TILES_V>`, where the `elder` rule finds them. `filigree-elder.json` is kept with the other filigree
data whenever the toggle is on (section 10.5), Elder Chart visible or not, because the valley sheet draws each ruin
hex's old name from it with the Elder Chart off; R14 gates only the tiles. Otherwise none of the Elder Chart's tiles is kept (R14):
viewing it without pressing Keep leaves no `tiles-imperial/` or `tiles-war/` entry in any cache while the live era
is modern (check `D.elder_not_kept`).

### 10.3 The over group
Wells, folds and shrines (`structures`: every structure, that is folds, wells, wayside Kembar shrines, granaries and
ruined towers; the row never hides homestead dots), caravan halts (`caravan_halts`) and blazed paths
(`blazed_paths`) are drawn by their own sections from their own rules (B-23, B-18, B-17).
s04 only registers them: a row each, a pane each (table above), a default of visible, and
presence only inside their sheets' bands (structures and blazed paths on the valley sheet;
caravan halts on the region and valley sheets). Their features join the atlas tap resolver
by adding their panes to its `KIND` table (`pFilStruct: 'structure'`, `pFilHalt: 'caravan
halt'`), so a tap within 22 CSS px of one drawn glyph centre opens its card and two or more
raise the chooser; each such feature carries a hit pad of exactly 44 CSS px on a coarse
pointer (up to 44 on a fine one) that never decides a tap (R7, FM4). Halts that reuse the
shipped "The Beacon Post" POI are looked up by that name; any lookup of the tribute POIs
uses "The Tribute-Yard" / "The Tribute-Barn" or a name-agnostic key.

### 10.4 The herald's tidings (muster_days, shut_ways)
The notices are called **the herald's tidings** at the table; `notices` stays the file,
param and schema name. They are two layers, Muster days and Shut ways, under one heading
row "The herald's tidings" in the layers list.

- **On top and swappable.** Their panes ride above every inked pane (section 10.1). A new
  snapshot replaces only the features of these two layer groups (`clearLayers` then add);
  the live base, the Elder Chart and every other pane keep their DOM nodes (`===`), and the
  page never reloads.
- **Never in the base.** No notice is baked into a tile, a relief bake or any other layer.
- **Marks.** A Point is a small sign at the place (a levy banner for muster days, a bar
  across the way for shut ways); a LineString is the stretch, drawn as a barred line over
  the way for shut ways and a fine line for a dragon's flight; a Polygon (bandit-held
  country) is hatch strokes in `notice_red` only: line work, with no fill and no tint under
  it. A shut way's detour is a fine line in the blazed-path ink, never dotted (dotted is the
  print's major roads). Colours are s05's tokens. Signs and stretches are rank 3 (from 4.2);
  the bandit-held hatch is rank 2 (from 3.4) and is the only tidings mark on the country sheet.
- **On the city sheet.** Inside a painted footprint at the city band the tidings draw only
  line and hatch ink (LineString and Polygon); no Point sign is drawn there (R7). A Point
  notice whose place lies inside the footprint is folded into the tidings list and into the
  city's card; inside the footprint such a notice is reached from its line in the tidings
  list, or from the city card when a drawn glyph of the city (a halo or marker) is the one
  glyph within 22 CSS px of the tap. Outside the footprint, and on every other sheet, its
  sign is drawn as above.
- **Cards.** Each mark opens a card on click or tap through the tap resolver (`KIND` gains
  `pFilMuster: 'muster day'` and `pFilShut: 'shut way'`), with the same 22 CSS px rule and
  the 44 CSS px coarse hit pad as section 10.3: the kind's name, the place, the voice ("from
  the levy-master's board"), the text, and the days ("from the 3rd of Summer, 1374 A.B. to
  the 9th of Summer, 1374 A.B.", or "until further word"). Nothing is hover-only, and every
  `:hover` style sits inside `@media (hover:hover)` (FM5).
- **The list.** Under the heading row, while either layer is on, a short list gives one line
  per drawn notice, and notices without a place (Tamar's dark hour) appear only here. The
  list's first line is the cry date: "Cried the 12th of Summer, 1374 A.B." for a snapshot
  loaded now, or "last cried, 1374 A.B." for a kept one (section 10.7). With nothing loaded it
  reads "No tidings have been cried."
- **Which notices draw.** A notice draws when it has not ended before the cry day
  (`end_ab` null or `end_ab >= cried_ab`). The "Where can we go this week?" card narrows that
  further (s08).

### 10.5 The toggle
The table map ships behind a default-off toggle: the hash key `filigree=1` and one row in
the layers list, **"❦ The table map"** (R18).

- The row is a checkbox in the Leaflet layers control's list (`.leaflet-control-layers-list`),
  added after the shipped rows. Checking it sets the toggle on; unchecking it sets it off.
  Both write the hash through the composer (section 10.6).
- While the toggle is off, the row is the only filigree element in the list. While it is
  on, the child rows appear under it, each with a leading space as the shipped sub-rows
  have: " ◫ The Elder Chart", " ▪ Wells, folds and shrines", " ◇ Caravan halts",
  " ⟋ Blazed paths", then the heading " The herald's tidings" with " ⚐ Muster days",
  " ⊘ Shut ways" and the button " Post tidings from a file". The Elder Chart's era choice,
  its "How much of the elder days shows" slider and its "Side by side" switch appear under
  its row only while it is checked.
- **Default.** One constant per pointer class, `FIL_DEFAULT = {fine: false, coarse: false}`,
  read once at load with `matchMedia('(pointer:coarse)')`. The owner flips it after Job 4
  passes: fine pointers may flip first; coarse pointers flip only after Job 4's phone checks
  pass at 390x664 portrait, DPR 3 (no label overlap, no horizontal scroll, no name under
  12 CSS px, no wrong-card tap). While the default is off, `filigree=1` turns the table map
  on; once a default is on, `filigree=0` turns it off. The key is written only when the
  state differs from that device's default.
- **Coarse pointer.** On every coarse-pointer viewport (`(pointer:coarse)`) the table drawer is in force:
  `tdControls` and the drawer's media rules take `PHONE || (pointer:coarse)` wherever they read `PHONE`
  today, so the layers control, the toggle row and its children live in the drawer's layers list (`#tdLayers`)
  whether the toggle is on or off. That is R18's own placement and the one layout change a coarse tablet sees with the
  toggle off (the other toggle-off changes are listed in section 1 and `/toggle/off_changes`); on a fine pointer nothing moves. Every filigree row, heading, button, switch and slider there is at
  least 44 CSS px tall (`/toggle/coarse_row_min_height_px` = 44). The toggle adds no floating control (FM8); the
  Elder Chart's divider exists only while side by side is on (section 10.2).
- **Sparse = toggle off.** The sparse view is the same view with the toggle off. It is
  checked by DOM: no pane whose name starts with `pFil` (the panes are exactly s12's twenty
  pre-filigree panes), no element with a `fil-` class, no Elder Chart tile layer, no
  divider, `ATLAS.filigree.on === false`, `ATLAS.filigree.sparse(true)` true, and every
  `ATLAS.filigree.count(bbox)` value 0.
- **Zero filigree requests.** The sparse view's filigree requests are counted by the one
  metric the capture defines, `net.toggle_off_requests` (s12's `/capture`, unchanged here):
  the requests a page loaded without `filigree=1` makes to any URL that a page loaded with
  `filigree=1` additionally requests. It must be 0. The kinds of request the table map adds
  (`data/filigree-*` files, the relief bake, the notices file, Elder Chart tiles) are listed
  here only so a builder knows what must stay lazy; they are not a second count. The
  filigree data loads lazily on the first switch on, never in the atlas's start-up
  `Promise.all`, and joins the chart kept for the table only while the toggle is on: `keepPack`'s data filter
  (`^data/(?!lexicon)`) also skips every `data/filigree-` file, `data/rivers.json` and `data/sim-roads.json`
  while the toggle is off; with the toggle on it keeps `data/filigree-elder.json` with them, Elder Chart visible or
  not, since the valley sheet draws each ruin hex's old name from it, and the committed tidings sample
  `notices/sample.json`, so the table shows it offline (S-s04-37, section 10.7). Pressing "Keep this chart for the table" with the toggle off requests no filigree URL (check
  `D.keep_off_requests`).
- **Navigators.** Search, `#place`, `#journey`, `#chart`, `#company` and `#faction` behave as
  today with the toggle off, and none of them turns the toggle on.

### 10.6 The hash
All views are written `#view=x,y,z&filigree=1&…`. The hash is a list of `key=value` parts
joined by `&`. A part splits at its first `=`.

**Keys and canonical order.** An entity key, if any, comes first exactly as today (`journey`,
`chart` with its `poi`, `company`, `faction`, `place`), else `view`. Then the state keys in
this order, each written only when it differs from its default:

| key | value | default | read and written | owner |
|---|---|---|---|---|
| `filigree` | `1` or `0` | the device's `FIL_DEFAULT` | always | s04 |
| `sheet`, `at` | the DM's sheet lock | none | only with the toggle on | s01 |
| `era` | `war` or `imperial` (the live base) | `modern` | only with the toggle on | s04 |
| `layers` | the grammar below | every layer at its default | only with the toggle on | s04 |
| `compare` | a number strictly between 0 and 1, two decimals | none (fade) | only with the toggle on | s04 |
| `notices` | `encodeURIComponent(url)` or `kept` | none | only with the toggle on | s04 |

Keys the composer does not know are kept verbatim, in their original order, after the known
ones. Keys read "only with the toggle on" stay in the hash while the toggle is off (dormant,
never acted on), so switching back on restores them.

**`era` is dormant with the toggle off.** With the toggle off the atlas is today's atlas:
`setEra` and the era radio write no hash, and an `era=` key in the hash is neither read nor
dropped. With the toggle on, `handleHash` applies `era` through `setEra`, and a change of
the era radio writes the hash through the composer (the radio's `change` handler calls the
composer after `setEra`; `setEra` itself still writes nothing). When the toggle is turned on
the live era wins: `era` is written from `curBase`, not restored from a dormant value, so
turning the table map on never switches the chart the reader is looking at. `era` is the live
base's era; the Elder Chart's era is `old_survey@era` inside `layers`.

**The layers grammar** (after the reference viewer's `layers` parameter):

```
layers = item *( ";" item )
item   = id *( "@" key "=" val ) [ "," vis [ "," op ] ]
id     = "old_survey" / "structures" / "caravan_halts" / "blazed_paths" / "muster_days" / "shut_ways"
key    = 1*( a-z / 0-9 / "_" )
val    = 1*( a-z / 0-9 / "_" / "-" / "." )
vis    = "t" / "f"                     ; f hides the layer
op     = "0" / "1" / "0." 1*2DIGIT     ; layer opacity, 0..1
```

- **Reader.** Tolerant: a missing `vis` is `t`, a missing `op` is the layer's default (0.5
  for `old_survey`, 1 for the rest); an unknown id, an unknown key, a bad value or an `op`
  outside 0..1 drops that item or attribute alone, silently (the console stays clean). A
  layer the list does not name keeps its default visibility. The only attribute today is
  `old_survey@era=imperial|war`.
- **Writer.** Canonical: items in the fixed id order; an item only when its state differs
  from the default; each written in full as `id[@k=v…],<t|f>,<op>` with attributes sorted by
  key and only when not default, and `op` with at most two decimals and no trailing zeros.
  So `write(parse(write(s))) === write(s)` for every state.
- **Example.** `#view=1449,1528,6.50&filigree=1&era=war&layers=old_survey@era=imperial,t,0.35;shut_ways,t,1&compare=0.5&notices=notices%2Fsession.json`
  (live chart in the War of the Patrons, the Imperial Elder Chart side by side at the middle,
  shut ways on from the default off, tidings from a session file).

**The writer keeps the trailing params.** Today the moveend writer (anchor
`!/^#view=/.test(location.hash)`) rewrites the hash to `#view=x,y,z` and drops everything
after it; U00 makes it keep them:

1. A hash is a *view hash* when it holds no entity key; a hash of state keys only (for
   example `#filigree=1`) is a view hash. The moveend writer leaves entity hashes alone, as
   today, and rewrites only the `view` part of a view hash.
2. `setHash(h)` appends the composer's tail to every hash it writes: the canonical state keys
   when the toggle is on, or, when it is off, the dormant state keys and the unknown keys
   exactly as the hash held them. So `#place=Aldorūs` written with the table map on becomes
   `#place=Aldor%C5%ABs&filigree=1&…`.
3. The two hash clears keep the tail too: the journey's (`if(/#journey=/.test(location.hash||''))`
   then `history.replaceState`) and the panel's (`closePanel`, its `else
   history.replaceState(null,'',location.pathname+location.search);`). Each leaves
   `#filigree=1&…` rather than no hash.
4. `setHash` still uses `replaceState`, so no write fires `hashchange` and nothing loops.

**Reading.** `handleHash` runs the composer's state pass first, on load and on every
`hashchange`, then its entity precedence unchanged. The state pass:

- reads its keys anchored on `(^|&)key=`;
- rewrites a non-canonical `layers` value to its canonical form (dropping what the reader
  drops) with `replaceState` before the entity precedence reads the hash, whether the
  toggle is on or off, so a hand-made `layers` item can never carry text that the shipped
  unanchored regexes (`place=`, `chart=`, `company=`, …) would read;
- applies the keys as a diff: a key whose value did not change touches nothing, so a hash
  edit that only swaps `notices` reloads only the tidings, and one that only flips
  `old_survey` adds or removes only the Elder Chart.

None of the new key names contains `view=`, `place=`, `chart=`, `poi=`, `company=`,
`faction=` or `journey=`, and a `notices` value is `encodeURIComponent`'d (so its `=`, `&` and
`?` never appear raw), so the shipped regexes in `handleHash` never misread the new keys.

### 10.7 Notices: schema and loading
**The file.** One JSON object:

```
{ "schema": "annals-notices/1",
  "date": "2026-12-26",            // calendar day the file was written; informational, never shown
  "made": "snapshot" | "dm",
  "seed": "epeshu" | null,         // snapshot only
  "sim_days": 400 | null,          // snapshot only
  "cried_ab": 494680,              // the file's own A.B. day: what "current" and "last cried" mean
  "notices": [ notice, … ] }
```

**A notice.** `{id, kind, voice, start_ab, end_ab, geom}` are required; `place`, `text`,
`way` and `detour` are optional.

| field | type | rule |
|---|---|---|
| `id` | string | `^[a-z0-9_-]{1,40}$`, unique in the file |
| `kind` | enum | decides the layer (table below) |
| `voice` | enum | `levy_master` "the levy-master's board", `innkeeper` "the innkeeper's slip", `old_local` "an old local's word", `gate_watch` "the gate-watch's word", `herald` "the herald's cry" |
| `start_ab` | integer | A.B. day (below) |
| `end_ab` | integer or null | A.B. day, `>= start_ab`; null = until further word |
| `geom` | object or null | `{type:"Point", coordinates:[x,y]}`, `{type:"LineString", coordinates:[[x,y],…]}` (2-200 vertices) or `{type:"Polygon", coordinates:[[[x,y],…]]}` (one ring, 4-200 vertices, closed), atlas px; null = no place (Tamar's dark hour) |
| `place` | string | at most 60 characters: the settlement, ford or pass named on the card |
| `text` | string | at most 280 characters: the cry itself |
| `way` | string | shut ways: at most 60 characters, the way's name, or "" if it has none |
| `detour` | LineString or null | shut ways: the detour; null when there is none |

| layer | kinds (display name) |
|---|---|
| `muster_days` | `levy_muster` (levy muster on the sling-field), `army_afield` (the army in the field), `bandit_hold` (bandit-held country), `dragon_flight` (a dragon's flight), `dark_hour` (Tamar's dark hour) |
| `shut_ways` | `flooded_ford` (flooded ford), `rockfall_pass` (rockfall on the pass), `plague_gate` (plague-watched gate), `war_gate` (gate shut for war), `hunger_gate` (hungry town, gates barred), `bandit_road` (bandit-held road) |

A shut way always names the way, the shut stretch (its `geom`) and the detour (B-42); a
`bandit_road` with no detour reads "no way round is known" on its card.

**A.B. days.** The sim's year has 360 days in four seasons of 90 (`function dateStr(day)`),
and sim day 0 is the 1st of Spring, 1374 A.B. (`const YEAR_AB = 1373;`). An A.B. day is
`(year − 1) × 360 + day of the year (0-359)`, so sim day `d` is A.B. day `494280 + d`. The
year is `floor(ab / 360) + 1`, the season `floor((ab mod 360) / 90)`, the day of the season
`(ab mod 90) + 1`; the card prints them as `dateStr` does ("12th of Summer, 1374 A.B.").

**Checks on load.** The file is read as text, at most 256 KB, and parsed with `JSON.parse`;
`schema` must be `annals-notices/1` and `cried_ab` an integer. Each notice is checked
alone and a bad one is dropped; at most 200 are kept. Every coordinate is a finite number
inside the chart (0..4390 × 0..2188). Every string reaches the page through `textContent`,
never `innerHTML`, because a `notices=` link can be made by anyone. A file that fails the
top-level check is treated as a failed load (below). Nothing is written to the console.

**Sources, in order.**

1. `notices=<url>`: the URL is `decodeURIComponent`'d and resolved against the page. Only
   `https:` URLs, or same-origin paths, are fetched (`cache: 'no-cache'`); a cross-origin
   file must allow CORS, and its list line adds "cried from <host>".
2. `notices=kept`: the device keep, with no fetch.
3. No key and no device keep: the committed sample `notices/sample.json` (under `maps-site/`, outside `data/`,
   with no `?t=`). This is a stated exception to FM12's data rule: the atlas worker answers
   `data/*.json` stale-while-revalidate and would hand back an old copy as if it had just
   loaded (and flag a changed body as a new cut), which would show a kept snapshot as
   current. Outside `data/` and without `?t=` the worker does not touch it. The bible's FM12 is owed this exception in its own
   words (section 20, "Owed to the bible"). While the toggle is on, `keepPack` keeps `notices/sample.json` (its
   offline-manifest entry) with the filigree data, in the `atlas-data` cache under its own unversioned address
   (no `?t=`); when the fetch of the sample fails (offline at the table), this source reads that kept copy with
   `caches.open('atlas-data')` and `match`, and shows it as the committed sample, marked last cried. It stays the
   release sample: it is never written to the device keep and never replaces it (S-s04-37).
4. No key with a device keep: read as `notices=kept`. The keep is shown, marked last cried, with no fetch of
   the sample and no overwrite of the keep.
5. "Post tidings from a file": an `<input type="file" accept=".json,application/json">`
   behind the button row; the file goes through the same checks. A good file is shown as
   current, kept, and the hash gets `notices=kept`.

Nothing is fetched until the toggle is on and Muster days or Shut ways is visible (the table pack's copy of the
sample, fetched only by pressing Keep with the toggle on, aside).
Turning one on with no `notices` key shows the device keep as last cried, or loads the sample when there is no keep; `notices=<url>` in a link turns both
on unless `layers` hides them.

**The keep.** Each load that passes the checks replaces this app's device keep (R12). Showing the keep with no key is not a load and replaces nothing:

- in a secure context with `window.caches`: the Cache API cache `filigree-notices`, key
  `<page directory>notices-kept.json` (atlas `…/maps-site/notices-kept.json`, sim
  `…/notices-kept.json`);
- otherwise: `localStorage` key `filigree-notices-kept:<page directory>` (atlas
  `filigree-notices-kept:/maps-site/`, sim `filigree-notices-kept:/`; under Pages the
  directory carries `/annals-kingdom/`). The atlas and the sim share one origin, so a single
  key would let one app's load overwrite the other's keep; the directory suffix keeps them
  apart exactly as the Cache API key does.

The cache name never starts with `atlas-`, because the atlas worker deletes every `atlas-*`
cache not in its `KEEP` list when it activates. The device keep is not in the "keep this chart
for the table" pack; it is always the last snapshot this app loaded. The pack holds only the committed sample
`notices/sample.json`, kept while the toggle is on, so that source 3 still shows it offline (owner-answers.json
`tidings_default`).

**Current and last cried.** A snapshot is current only when it was loaded in this page from
its source (a fetch that answered 200 and passed the checks, or a file just posted). When a
fetch fails (network down, an error status, a failed check), the keep is shown instead, and
a kept snapshot is never current: its list line reads `last cried, <n> A.B.` with `n` the year
of the kept file's own `cried_ab`. No date in the tidings is ever read from the device clock.
With no keep either, source 3 shows the sample from the table pack if the pack holds it (above); only with
neither does the list read "No tidings have been cried." and no notice draw.

**The snapshot in force (for the fog).** The snapshot in force is the current load (a snapshot
loaded in this page), else the device keep, whether or not a tidings row is visible; else the sample read from
the table pack, if source 3 read it in this page (its `cried_ab` gives day 400, the same as the default); else none, which gives
`FOG_DAY_DEFAULT = 400` (B-37's "none loaded or kept"). This is its one definition; section 9.5 points here. The tidings
module exposes its `cried_ab` (or null) to the fog of s03, which takes `snapshotDay =
cried_ab − 494280`, or the constant `FOG_DAY_DEFAULT = 400` when none is in force (B-37). The
fog reads only what is already loaded or kept: asking for the day never fetches, never loads
the sample and never turns a tidings row on.

**The sample snapshot.** One committed sample, `maps-site/notices/sample.json`, made from a
fixed seed and a fixed day count and nothing else: seed `epeshu`, `sim_days` 400 (the
project's standing sim smoke, and B-37's `FOG_DAY_DEFAULT`), generated by
`node tools/filigree-notices.js --seed epeshu --days 400 --out maps-site/notices/sample.json`,
which loads the sim in the same Chromium the capture tool uses, runs `ANNALS.simDays(400)`,
and reads the sim's state. Places come through the sim-to-atlas transform (B-50:
atlas = (1060,1240) + (g + 0.5) × 800/768 for sim grid cell g), so only events inside the
DEM window are kept. It never calls `ANNALS.fate()` and never reads the wall clock.

| sim source | notice |
|---|---|
| the Pebros camp chronicle line ("General Pebros and the army of the city lie encamped …") | `army_afield`, Point at the camp, voice `levy_master`, end null |
| `W.banditCamps` | `bandit_hold`, Polygon of the 260-unit ambush reach; plus a `bandit_road` shut way for each stretch of `W.roads` inside that reach, voice `innkeeper` |
| `W.dragon` | `dragon_flight`, LineString from the lair, voice `old_local` |
| a settlement's `plagueFlag` | `plague_gate`, Point at the settlement, voice `gate_watch` |
| a settlement's `hungerFlag` | `hunger_gate`, Point at the settlement, voice `gate_watch` |
| a town whose plan rolls "The Muster Ground" | `levy_muster`, Point at that city's anchor, voice `levy_master` |
| canon: Tamar's daily dark hour | `dark_hour`, geom null, voice `herald` |

The DM's per-session files use the same schema (`made: "dm"`), live outside the repo, and
load by `notices=<url>` or the file button. Only the sample is committed, and only at a
version cut: no mid-cycle push.

**The sim's side.** R12 asks each app to keep its last snapshot, the sim included, and this spec builds it
(S-s04-31, a slice D unit in `index.html`). The sim gains one tidings line under its chronicle head
(`#chronHead`). It loads a snapshot from its own hash key `notices=<url>` (the atlas's fetch rules and checks
above) or from a "Post tidings from a file" import beside the line. Each load that passes the checks replaces the
sim's keep: the Cache API cache `filigree-notices`, key `<sim directory>notices-kept.json`, else `localStorage`
`filigree-notices-kept:/` (under Pages `filigree-notices-kept:/annals-kingdom/`). When a load fails, or with no
key and no import, the line shows the kept copy as `last cried, <n> A.B.` with `n` the year of the kept file's
own `cried_ab`, never as current and never with a date read from the device clock; with no keep either it shows
nothing. The line lists one entry per notice as the atlas list does and draws nothing on the sim's map. The sim's
two seed readers (`location.hash.match(/s=([^&]+)/)`) are anchored to `(^#|&)s=` in the same unit, so `notices=`
is never read as a seed; world generation and its seeded streams are untouched.

Rules of this part: S-s04-01, S-s04-02, S-s04-03, S-s04-04, S-s04-05, S-s04-06, S-s04-07, S-s04-08, S-s04-09, S-s04-10, S-s04-11, S-s04-12, S-s04-13, S-s04-14, S-s04-15, S-s04-16, S-s04-17, S-s04-18, S-s04-19, S-s04-20, S-s04-21, S-s04-22, S-s04-23, S-s04-24, S-s04-25, S-s04-26, S-s04-27, S-s04-28, S-s04-29, S-s04-30, S-s04-31, S-s04-32, S-s04-33, S-s04-34, S-s04-35, S-s04-36, S-s04-37, S-s04-38 (section 21).

## 11. Palette (`/palette`)

Date: 2026-12-26. Ruling R3. Owns `/palette`.

The print is the paper. The filigree adds only thin ink on it, so this section names the inks and nothing else. Washes (water, reserves, fog, city tone, relief shade) are sampled from the print and listed under `/paint/wash_hex`.

### The ground the ink sits on
Sampled from the modern base tiles (zoom 4, median of 24 px squares) inside sheet one: land about `#c2ad7b`, sea about `#afa77e`. Night is not a second print: the atlas filters the tile pane with `invert(1) brightness(0.92) saturate(0.6)`, which turns land into `#404b67` and sea into `#4d5269`. So night inks are light on slate. City charts sit in their own pane and stay day-coloured at night.

### Tokens
Ratios are WCAG contrast of the token against the sampled land and sea. Names need 4.5:1, meaningful lines and marks 3:1. `road_casing` is a backing, not an ink, and `contour_hair` is texture, so their ratios are information only.

| token | day | night | day on land / sea | night on land / sea | use |
|---|---|---|---|---|---|
| `bone_paper` | `#c2ad7b` | `#404b67` | - | - | Reference only: the print itself, sampled inland in sheet one. Never painted as a fill. |
| `label_ink` | `#2c2418` | `#e8ecf3` | 6.96 / 6.30 | 7.32 / 6.50 | Every filigree name and height. It is the atlas's `--ink` of each theme. |
| `road_casing` | `#efe6cf` | `#0b1424` | 1.77 / 1.95 | 2.12 / 2.39 | Casing under the rust road and fill of the one town shield. Never a halo behind a name. |
| `mark_ink` | `#3d2f1c` | `#eadfbf` | 5.89 / 5.33 | 6.53 / 5.80 | Point marks: peak triangle, spot-height dot, homestead dot, structures, caravan halts, shield outline. |
| `rust_road` | `#7e2f1c` | `#f0a27c` | 4.14 / 3.74 | 4.20 / 3.73 | The one continuous coast road over the dotted print road. |
| `ocher_arterial` | `#a46a14` | `#a46a14` | 2.06 / 1.86 | see S-s05-04 | Top road class through the painted city. |
| `rose_brown_block` | `#95594f` | `#95594f` | 2.50 / 2.26 | see S-s05-04 | Built grain of the painted city, in its own layer (`pFilCity`). |
| `contour_hair` | `#7a6248` | `#b9a98c` | 2.61 / 2.36 | 3.77 / 3.34 | 5 m contour hairlines, form lines and city contour hills. |
| `wet_blue_water` | `#2f5668` | `#9fcfe0` | 3.60 / 3.26 | 5.15 / 4.58 | The traced river line. |
| `path_brown` | `#5c4024` | `#d9bd90` | 4.32 / 3.91 | 4.81 / 4.27 | Blazed paths and a shut way's detour. |
| `notice_red` | `#8e1f14` | `#ffb09a` | 4.06 / 3.67 | 4.93 / 4.38 | Muster-day and shut-way marks, lines and hatch strokes (a bandit-held Polygon has no fill or tint). |

The rust road on its casing is 7.3:1 by day and 8.9:1 by night.

### Names over washes
Names carry no halo (the label ranks section, s02). They pass because the work under a name box is erased or lowered to 40 percent. Worked worst cases for `label_ink`, with washes composited over the ground at the alphas of `/paint`:

| under the name | day | night |
|---|---|---|
| relief shade, cover and reserve pool stacked, each at 40 percent | 5.56 | 7.52 |
| shore pool on the sea, full strength (the least favourable wash) | 5.05 | - |
| relief light at full strength, at night | - | 6.17 |

A relief shade left at full strength (opacity 0.6) would give only 4.14 by day, so the lowering under names is required, not cosmetic.

Lines are not protected that way. Under a full shore pool or deep shade, `wet_blue_water`, `path_brown` and `notice_red` fall below 3:1 by day (as low as 2.1). The 3:1 test is therefore stated against the bare ground.

### Over a city chart
The charts do not invert at night, so every ink over a drawn chart takes its day value: inside the footprint where `overlayOpacity(z) > 0` (from z 6.8), and on the city sheet. Everywhere else, Epēshu's own name and the rust road through the footprint below z 6.8 included, ink takes the theme's ink and the theme's token values, because there the ground is the print (night `#404b67`), not the chart. Day `label_ink` is 13.8:1 on the Epēshu chart's cream, 4.9:1 on its sea, 4.4:1 on its grey and 3.2:1 on its wood green (`#667755`). The last two miss 4.5:1, so names never stand on them: a name over the drawn chart takes the day `label_ink` (section 8.2), and a city-sheet name box over chart ground that gives under 4.5:1 (the wood green and the grey) is a hard reject in the placement pass, so the name takes its next anchor (section 8.4). Every name over a chart therefore stands at 4.5:1 or more (FM11).

Rules of this part: S-s05-01, S-s05-02, S-s05-03, S-s05-04, S-s05-05, S-s05-06, S-s05-07, S-s05-08, S-s05-09, S-s05-10, S-s05-11, S-s05-12, S-s05-13, S-s05-14 (section 21).

## 12. Relief, contours, heights and rivers (`/relief`, `/rivers`)

Date: 2026-12-26. Owns spec pointers `/relief` and `/rivers`. Rulings used: R20, R22.

All positions are atlas pixels, x from the left and y from the top of the print.

### What the ground is made from
The print draws no relief on sheet one. Every relief mark is derived from one heightfield, the 768 by 768 image held in
`index.html` as `const EPESHU_HF_URI`. A cell's height in metres is (R x 256 + G) / 32 - 300. Cell (gx, gy) covers
x from 1060 + gx x 800/768 and y from 1240 + gy x 800/768, one cell wide each way (about 1.04 atlas px), and its
height sits at the middle of that square. Read it through `tools/filigree-dem.js` (`load`, `at`, `bbox`). Read the raw
decode only. The sim lowers its own working copy along its rivers and lakes, and that copy is never used here.

The heightfield covers the window x 1060 to 1860, y 1240 to 2040, and nothing else. Outside it nothing is derived or
invented: no shade, contour, height, river, ridge or knoll. The print and its canon markers still show. A hex (a 32 px
square of the grid) whose centre lies outside the window is owed nothing (fixture F12). Sheet one (x 1216 to 1760,
y 1376 to 1664) lies wholly inside the window.

### The bake
A new tool, `tools/filigree-bake.js`, plain Node (fs, path, zlib only, no clock, no chance), builds three files. Two
runs give byte-identical files. The files are never edited by hand. Nothing is copied from the frozen sheet-one
drawing of section 6.3 (`/sheet_one/draft/relief/cells`, 2026-12-26), whose alphas predate the Sūs Gimīlīn massif: every
weight, the massif hexes x 1536 to 1632 in row y 1632 among them, comes from the live heightfield.

| file | holds |
|---|---|
| `maps-site/data/filigree-relief.png` | 768 by 768 RGB, one pixel per cell: red = shadow weight, green = light weight, blue = 0 |
| `maps-site/data/filigree-contours.json` | contour and form-line strokes, atlas px to 0.1 |
| `maps-site/data/filigree-heights.json` | principal peaks, ridges, promoted tops and knolls, with heights |

Before shading or contouring, set every cell below 0 m to 0 m, then smooth twice with a 1-2-1 kernel across and then
down (edge cells repeat). This removes the facets of the grid and stops the sea floor from making a false cliff at the
shore. Height numerals are read from the unsmoothed decode.

### The shading
The light comes from the upper left: azimuth 315 degrees (clockwise from north), altitude 45 degrees.

1. Take the slope of the smoothed ground from the eight neighbours of each cell: gx = ((ne + 2e + se) - (nw + 2w + sw))
   / (8 x 800/768), eastward; gy the same way, southward. Both are in metres per atlas px.
2. The surface normal is (-0.25 gx, -0.25 gy, 1), made unit length. The 0.25 is the height exaggeration. The light
   vector is (-0.5, -0.5, 0.7071) as (east, south, up).
3. I = the dot of the two, never below 0. Flat ground gives I = 0.7071.
4. Slope shadow s = max(0, 0.7071 - I) / 0.7071. Light l = max(0, I - 0.7071) / 0.2929.
5. Valley shadow v = min(1, max(0, mean - height) / 10), where mean is the mean smoothed height of the 25 by 25 cell
   square round the cell.
6. Red = 255 x min(1, s + 0.2 x v). Green = 255 x l. Both are rounded. A cell whose raw height is below 0 m is 0, 0.

The app lays two translucent washes on the print from this one image:

- **Shadow.** Fill `/paint/wash_hex/relief_shadow`, opacity in proportion to red. It must read cooler than the land
  under it (its blue minus red is greater than the land's), so that the valleys lie in cool shadow.
- **Light.** Fill `/paint/wash_hex/relief_light`, opacity in proportion to green.

The paint section sets the two opacity ceilings and the night fills. At night the same two weights are used, so the
light still comes from the upper left. Flat ground is left as the bone paper is.

The shadow pane (`pFilShade`) sits at z 403 and the light pane (`pFilLight`) at z 404, below the realm strokes and below every line and name. The
image is placed on the window corners with `px(1060,1240)` and `px(1860,2040)`. In the browser both washes are cut by
the paint section's baked print land and ink mask, the same one the pooled shore uses, so no shade lies on printed
water or on the print's black ink. Where the print shows land but the heightfield reads sea, the ground
stays flat. Under overlay names the shade is thinned as the names section sets. The relief ships as this one file at
every zoom, since the grid holds no finer detail. The shading carries no names. It shows from the country sheet down,
and on the city sheet it lies under the city painting.

### Contour hair (valley sheet and closer)
- A line at every 5 m level from 5 m up (the 0 m shore is left to the print's own coast stroke). Trace the smoothed
  field, join the pieces, smooth the corners once, simplify to within 0.25 atlas px. About 1 screen px wide, in the
  `contour_hair` colour of the palette, with round joins and round caps.
- Every 25 m level (25, 50, ... 325) is an index line, 1.6 px.
- **Form lines.** In a hex whose relief is under 40 m, add the 2.5 m levels (2.5, 7.5, 12.5 and so on), 0.6 px and
  fainter. Hex relief = highest cell minus the lowest cell counted no lower than 0 m, from `--bbox` on the hex. Form
  lines are solid. They are never dotted, since dotted means a major road.
- If no level at all crosses a land hex (one hex in the window, cell 43,40, lies between 0.4 and 1.7 m once smoothed),
  draw one form line at the middle of its height range. No land hex is left without hair.
- **Thinning on rock.** Where the slope is g metres per atlas px, 5 m lines stand 5 / g x 2^(z-4) screen px apart at
  zoom z. Where that is under 3 px, only the 25 m index lines draw, and no other stroke stands in for the dropped lines: the
  filigree draws no hachures (B-11). The bake marks each run of line with its steepest g so
  the app can apply the test at the live zoom. Each run in the line file is `{level, pts, g}`: level in m, pts as
  `[[x, y], ...]` in atlas px, g in m per atlas px.
- Contour hair is not drawn on the country sheet or the region sheet, so sheet one has none.
- Contours and form lines are erased under overlay names, as the names section sets. Nothing of the print is.

The line pane (`pFilContour`) sits at z 405, above the two shade panes and below water. The line file is fetched only once the map
reaches the valley sheet with the table map on.

On the city sheet the same lines serve as contour hills. They fall where the heightfield puts the high ground (at
Epēshu that is the south-east), and they are clipped to land on both counts, the print's land mask and the chart's own land
(the intersection, section 9.2), so where the two shores disagree no line runs over either water. They are
drawn inside the city painting step, in the order the city rule sets, and blended by multiply so the built grain still
reads through.

For counting, `ATLAS.filigree` registers one `relief_shade` feature per land hex at its highest cell, and on the valley
and city sheets one `contour_hair` feature per land hex, at the hex centre if that is land, otherwise at the highest
cell.

### Peaks, ridges, knolls and heights
No one judges a hill by eye. The ridge and promoted-top lists are read from `density-bible.json#ridges`; summits and
knolls come from the probe's own functions.

**Principal peaks.** Each of the three canon ranges has one: the highest summit (a local high point, not merely the
highest cell) inside its outline in `maps-site/data/minor-regions.geojson`. Take first a summit of prominence 100 m or
more; if the range has none, the highest summit of the window run at prominence 15 m; if that has none, the highest at
prominence 1 m.

| range | x, y | height | prominence | numeral |
|---|---|---|---|---|
| Aura-Hōth | 1649.06, 1604.06 | 328.19 m | 147 m | 328 |
| Rhoshkhon | 1460.52, 1709.27 | 190.5 m | 26 m | 191 |
| Sūs Gimīlīn | 1600.1, 1735.31 | 1200 m | 1246 m | 1200 |

Each takes a filled triangle and the range's name from the country sheet down, and its height from the region sheet.
Sūs Gimīlīn's summit is the 1,200 m massif that `tools/raise-massif.js` bakes into the heightfield, the window's highest;
its outline also takes in a flank of the Aura-Hōth mass at 316 m, which is not a summit and gets nothing. Only Aura-Hōth
stands on sheet one. The 176 m summit at 1094.9, 1760.31 is claimed by no canon range and ranks as a ridge. No summit
is promoted on an invented name.

**Ridges.** The window run at prominence 15 m or more gives 34 peaks. Three of them are principal peaks; the other 31
are ridges. Each gets a name and a height from the region sheet down.

**Promoted tops.** In every aligned block of 2 by 2 hexes (even cx, even cy) that holds none of those peaks, the highest
hex top at 0 m or above is raised to region rank. The bible lists 88 of them, 23 on sheet one.

**Near a principal** (`/relief/promotion/near_principal`). A block within one block of a principal summit's block
(Chebyshev distance 1 or less on that block grid, so both block numbers lie within 2 of the summit block's) promotes
nothing, for each of the three principal peaks: Aura-Hōth's block is 50,50, Rhoshkhon's 44,52 and Sūs Gimīlīn's 50,54.
The principal's own height label stands for that top: no flank cell of those blocks prints a region-rank height beside
it, and the top ranks 5 like any other hex top. This drops the 19 tops below (`/relief/promotion/dropped`) and leaves
69, 16 of them on sheet one. Sheet one therefore carries 32 heights: 20 in the west coast band, 9 in the middle and 3 in
the east. The bible's B-07 is owed the rule (section 20, "Owed to the bible", item 23). The frozen sheet-one drawing of
section 6 (`/sheet_one/draft/heights`, 2026-12-26) predates the rule and still draws h17, h18, h19, h20, h21, h22 and
h24, the seven tops it drops on sheet one.

| block | cell | x, y | height | numeral | beside |
|---|---|---|---|---|---|
| 48,48 | 49,49 | 1599.06, 1599.9 | 222.16 m | 222 | Aura-Hōth |
| 50,48 | 51,49 | 1650.1, 1599.9 | 326.44 m | 326 | Aura-Hōth |
| 52,48 | 52,49 | 1664.69, 1599.9 | 305.97 m | 306 | Aura-Hōth |
| 42,50 | 43,51 | 1404.27, 1647.81 | 162.34 m | 162 | Rhoshkhon |
| 44,50 | 45,51 | 1454.27, 1663.44 | 170.19 m | 170 | Rhoshkhon |
| 46,50 | 46,51 | 1473.02, 1661.35 | 165.38 m | 165 | Rhoshkhon |
| 48,50 | 49,50 | 1599.06, 1601.98 | 222.44 m | 222 | Aura-Hōth |
| 42,52 | 43,53 | 1407.4, 1726.98 | 167.06 m | 167 | Rhoshkhon |
| 46,52 | 46,53 | 1475.1, 1711.35 | 189.13 m | 189 | Rhoshkhon |
| 48,52 | 49,53 | 1599.06, 1726.98 | 1077.84 m | 1078 | Aura-Hōth, Sūs Gimīlīn |
| 50,52 | 50,53 | 1601.15, 1726.98 | 1080.28 m | 1080 | Aura-Hōth, Sūs Gimīlīn |
| 52,52 | 52,53 | 1664.69, 1726.98 | 311.88 m | 312 | Aura-Hōth, Sūs Gimīlīn |
| 42,54 | 43,54 | 1407.4, 1728.02 | 167 m | 167 | Rhoshkhon |
| 44,54 | 45,54 | 1459.48, 1731.15 | 188.16 m | 188 | Rhoshkhon |
| 46,54 | 47,54 | 1535.52, 1728.02 | 185.81 m | 186 | Rhoshkhon |
| 48,54 | 49,54 | 1599.06, 1735.31 | 1182.34 m | 1182 | Sūs Gimīlīn |
| 52,54 | 52,54 | 1664.69, 1736.35 | 324.5 m | 325 | Sūs Gimīlīn |
| 50,56 | 50,56 | 1613.65, 1792.6 | 349.31 m | 349 | Sūs Gimīlīn |
| 52,56 | 52,56 | 1664.69, 1792.6 | 150.94 m | 151 | Sūs Gimīlīn |

**Knolls.** From the valley sheet every land hex also names its own highest cell (`--bbox` on the hex, least
prominence 1; if a dead-flat hex returns none, the first cell of the greatest height). Where that cell is already a
peak, ridge or promoted top, it is one and the same mark.

`filigree-heights.json` lists each as `{x, y, h, prom, rank, hex, range}`, with rank one of principal, ridge, promoted,
knoll. Names come from the names section; `range` is filled only for a principal peak. The tool calls the probe's
functions inside its own run; a probe's printed output is never saved to a file.

A height is a bare numeral, the raw height at that cell rounded to the nearest metre (halves go up), with no unit. The
key carries the one line "height above the sea". Its provenance is `derived`. A height is drawn only beside its name or
its triangle, never alone and never on a pin. When a label must move off printed lettering, the triangle or dot stays
on its cell. The country sheet shows no height and no ridge or knoll name. Once shown, a name or height is never
dropped, generalized or swapped for a pin at closer zoom.

### Rivers
The river is what the print draws as a solid black line. The heightfield is a smooth dome that does not know where the
printed rivers run, and the sim's own rivers miss them almost entirely. So the print gives the line, and the heightfield
gives only each point's height, the direction of flow and a note of whether the ground agrees.

**River ink.** Stitch the zoom-5 tiles (`maps-site/tiles/5/<x>/<y>.jpg`, 128 atlas px per tile, 2 image px per atlas
px). Ink is brightness under 145 on land. Take away lettering and road dots (what survives an erosion of 2 image px,
grown back by 5), the graticule lines (listed by hand in the tool), and a band 4.5 atlas px either side of the shore.

**Tracing.** A new tool, `tools/filigree-rivers.js`, holds the waypoints of each reach and finds the darkest path between
them, then simplifies to about 1 atlas px. It decodes the tiles with ImageMagick `convert` and uses no other outside
program. It writes `maps-site/data/rivers.json`. Where the line passes under lettering it is bridged by hand, and at a
mouth it is carried by hand to the shore; both kinds of span are marked in the file.

The print shows four river systems in the window, in eleven reaches, about 1,250 atlas px in all:

| system | ground it crosses | known points |
|---|---|---|
| R1 | west coast band | 1221,1446 to 1267,1503; bridged under a capital L; 1291,1531 to 1273,1560 and on toward the Marble Gulf shore |
| R2 | middle band, past Aldorūs on its west side | mouth 1437,1461 to 1411,1548 |
| R3 | south of sheet one, one branch grazing its south edge | from 1356,1731; side stream near 1380,1694; fork 1505,1692; ends 1544,1663 and 1588,1681 |
| R4 | south of sheet one | from 1532,1825; fork 1672,1771; side stream joining 1594,1825 |

There are four forks, all below y 1664, so sheet one has none. The east coast band of sheet one has no river at all,
and none is put there.

File shape: `{date, prov:"trace", reaches:[{id, system, pts:[[x,y,h]], spans:[{i0,i1,kind}], dem_supported}],
forks:[{x, y, reaches:[id]}]}`. Points run from head to mouth, `kind` is bridge or mouth, and `dem_supported` is true
when at least half the reach's cells lie within 3 px of a flow path of 50 or more cells worked from the heightfield.
The file carries no names. A river is never drawn from the heightfield alone or from the sim, and the sim is not changed.

**Drawing.** The river is a solid line in the `wet_blue_water` colour of the palette, about 1.5 screen px, with round
joins and round caps, at the water step of the paint order, from the country sheet down. Bridged spans are drawn
through, so the river does not stop at a letter. `ATLAS.filigree` registers one `river_line` feature for each hex a
reach crosses. A fork is registered as a `river_fork` feature from the valley sheet, only where two traced reaches meet.

**Overlap check.** `node tools/filigree-check.js rivers_overlap` samples every reach once each atlas px, leaves out the
spans recorded as carried by hand (bridge and mouth), and asks the deepest modern tiles whether dark river ink lies
within 3 atlas px. It prints `{overlap, samples, bridged}` and passes when there are at least 100 samples and at least
90 in 100 lie within reach. The measure is against river ink, with lettering, road dots, shore and graticule removed,
never against any dark mark: a random spot on land lies within 3 px of some dark mark about one time in four.

**Coverage check.** `node tools/filigree-rivers.js --check` guards against a trace that passes by drawing little. It
passes when the left-out spans are no more than 12 in 100 of all length; the total length is at least 1,100 px; there
are 4 systems and 4 forks; no fork lies inside sheet one; no river point east of x 1580 lies inside sheet one; and
nothing leaves the window.

### The two relief checks
- **Light.** `node tools/filigree-check.js imhof_F01` reads the written image over hex F01 (x 1632 to 1664,
  y 1600 to 1632). The lightness of a cell is green minus red. Among land cells with slope at least 0.3 m per atlas px
  (measured on the raw decode from the four side neighbours), it averages the lightness of those facing north-west and
  those facing south-east (the downhill direction within 60 degrees of that bearing). It prints
  `{nw_mean, se_mean, n_nw, n_se}` and passes when both counts are above 0 and the north-west mean is the greater. A
  trial bake on 2026-12-26 gave 109 (57 cells) and -129 (542 cells).
- **Data.** `node tools/filigree-bake.js --check` passes when no stroke or height lies outside the window, every `h` in
  the heights file equals the raw decode at its cell, and the file holds 3 principal peaks, 31 ridges and 69 promoted
  tops.

Rules of this part: S-s06-01, S-s06-02, S-s06-03, S-s06-04, S-s06-05, S-s06-06, S-s06-07, S-s06-08, S-s06-09, S-s06-10, S-s06-11, S-s06-12, S-s06-13, S-s06-14, S-s06-15, S-s06-16, S-s06-17, S-s06-18, S-s06-19 (section 21).

## 13. Minted names (`/names`)

Date: 2026-12-26. Implements R9. Spec pointer: `/names`.

### What this section does
Canon names come first. Where the land has none, `tools/mint-names.js` draws one from the Patrinaic roots, offline, and writes it as data. The atlas never mints at run time. The sim's own naming is not touched.

The tool reads `PATRINAIC_ROOTS`, `PATRINAIC_SUFS`, `PAT_HIATUS`, `PAT_LONG` and `patJoin` out of `index.html` by their text, the way `tools/filigree-dem.js` reads the heightfield. It never keeps its own copy of them. Its `xmur3` and `mulberry32` are the atlas's functions, lifted the same way from `maps-site/index.html`. It uses no clock and no `Math.random()`.

### What gets a name
| class | minted when | shape of the name |
|---|---|---|
| landform_name | no canon point names the peak (B-07, B-09) | one of the `NAME.peak` heads (`Mount `, `Mārosh `, `High `, `Old `) + stem. The stem is one root, or one draw in three a two-root compound |
| homestead | always | stem + `-ban` or `-ila` for attempts 0-7; from attempt 8 a two-root compound |
| blazed_path | a path the tool places, or a sim road that needs a name | stem + ` Drove`, ` Cairn-way` or ` Shrine-path` |
| caravan_halt | the halt has no canon name | stem + ` Ford`, ` Stair`, ` Landing` or ` Beacon`, matching the kind of halt |
| reserve_wash | the reserve has no canon name | stem + ` Grove`, ` Chase` or ` Commons`, matching the kind of reserve |
| old_survey | no canon old name | an older form of a root, taken from the etymology links in `lexicon/patrinaic.json`; if the root has none, a two-root compound |
| dead_road | the Elder Chart's dead road has no canon name | an older form of a root (as old_survey) + ` Way` or ` Track`; key cell = the hex holding the point at half the road's length along its `coords` |
| regrown_wood | the Elder Chart's regrown wood has no canon name | an older form of a root (as old_survey) + ` Wood` or ` Holt`; key cell = the hex holding the area centroid of its `ring` |

Settlements are never minted. Structures, fog and rivers get no name from this tool.

Every name in `maps-site/data/filigree-elder.json` with `prov: "invented"` (an old name, a dead road's or a regrown wood's) is minted by this run as an `old_survey`, `dead_road` or `regrown_wood` record: the same name stands in `filigree-names.json` and in `names-for-owner.md`, and the elder file holds no invented name that is not there. Sheet one needs no river name.

Window-run ridges need care, because one hex can hold more than one of them. The hex's highest cell keeps the key `landform_name|cx,cy`. Any other window-run peak in the same hex takes `landform_name|cx,cy|p2`, then `|p3`, in the order the probe lists the peaks. A principal summit takes its canon range name and is not minted.

### The key and the stream
The instance key is `class|cx,cy` (with `|pN` for a further peak). The stream is `mulberry32(xmur3(key)())`. A reroll salts the key, `key|a1`, `key|a2`, and so on, so one cell never consumes another's stream. Where the tool also places the instance (homestead, path), the place draws come first on the unsalted stream and attempt 0 carries on from there. Rerolls draw only the name, so a veto never moves a dot.

### Order and the used set
The tool keeps one used set of folded full names, apart from the sim's `NAME.used`. It works in two passes.

1. Mint every instance, with cells ascending by cx then cy (as numbers), then by class in the order of the table above, then by peak number. This pass applies the sayability rules and the used set.
2. Re-mint only the instances whose name is struck, by the veto list or by the canon blocklist, in the same order. The used set holds every pass-1 name and each new pass-2 name.

So a new veto, or a newly written canon name, renames what it strikes and, short of a rare clash among re-minted names, nothing else.

A change to the list of instances (a new canon point in a hex, a moved ground class) can still shift later names. The owner should veto only after the instance list is settled.

If an instance reaches attempt 1000 with no name, the tool exits non-zero and writes nothing. It never accepts a failing name, unlike the sim's loop, which gives up after 40 tries.

### Sayability
These thresholds are proposals. The DM has not ruled on them. They apply to the minted stem, not to the head or tail word.

- 4 to 10 letters.
- No four consonants in a row, counting `ph th kh sh zh gh` as one each.
- No three vowel letters in a row.
- No echo of two or three letters, so no doubled digraph: the sim's own repeat rule, `/(..|...)\1/` on the lower-cased stem (see the `NAME.used.has(n)` loop).
- A compound uses two different roots.
- The gloss may not repeat itself ("town-town").
- Every join goes through `patJoin`, so hiatus, doubled consonants and nasal seams follow the DM's grammar.
- No name or gloss may hold a word barred by the vocabulary ruling (R10).

The pools are small. About 80 roots pass alone, and about a hundred `-ban` / `-ila` stems pass, against 384 hexes in the window that hold some land (322 have a land centre). Compounds (several thousand) carry the rest.

### Reserved words and the canon blocklist
The roots already leave out the reserved words of `tools/pgd2lexicon.js`. The blocklist is compared with diacritics folded and case dropped, against both the stem and the full name. It is built from:

- `gazetteer.json` entries that are not `prov: "invented"` (so a second run does not block the tool's own names)
- `maps_markers.json`, the keys of `city-anchors.json`, `chart-pois.json` names and `wiki-places.json` titles
- a short fixed list in the tool: the nine Kembar, Nīmlad, Leponnia, Lamor, Pēshunor, Aura-Hōth, Rhoshkhon, Sūs Gimīlīn

The blocklist is needed: the pool can produce Mīthrabash, which is already a marked place.

### The veto
The tool holds `VETO`, an array of `{name}` or `{root}` entries, each with a comment saying who struck it and when. To veto, add an entry, run the mint, then run the gazetteer. Nobody edits the JSON or the owner's list by hand. There is no cap on invented names.

### Outputs
`maps-site/data/filigree-names.json` holds `{version:1, names:[...]}`. Each record is `{key, class, cell, x, y, name, gloss, prov:"invented", attempt}`, sorted by the order above. Canon names are not in this file. When this file exists, no mint record keeps the empty name that stood in for it.

`docs/filigree/names-for-owner.md` is written by the same run. It opens with how to veto, then gives one table per class: name, gloss, cell, attempt, prov. It lists every record in the JSON, no more and no fewer. Its date is a fixed string in the tool, not the clock.

### Gazetteer
`tools/build-gazetteer.js` reads `filigree-names.json` when it is present. It adds each record as `{name, kind, x, y, etym: gloss, prov: "invented"}`, after the canon sources and before the sort. Canon entries stay as they are today. If an invented name would be dropped by the folded-name de-duplication, the build fails. `gazetteer.json` is only ever regenerated.

The atlas fetches `gazetteer.json` whether or not the table map is on. Its loader must therefore skip `prov: "invented"` entries when it fills `GAZ`, so search, `#place` and the sparse view stay as they are. The filigree layer reads `filigree-names.json` itself, only when the toggle is on.

### Run order and proof
1. `node tools/mint-names.js`
2. `node tools/build-gazetteer.js`

Running both a second time changes no byte of the three outputs. Adding one `{name}` veto changes that record (and, only on a clash, another re-minted one). Every record has `prov: "invented"`, a unique folded name and a name that passes the rules above.

Rules of this part: S-s07-01, S-s07-02, S-s07-03, S-s07-04, S-s07-05, S-s07-06, S-s07-07, S-s07-08, S-s07-09, S-s07-10, S-s07-11 (section 21).

## 14. Readers and navigators: one-question cards (`/plates`)

Sheet-spec section s08, written 2026-12-26 for Filigree 2 (planning). It owns the spec
pointer `/plates`. It implements B-30, with the toggle of R18 and the words of R10. Code is
cited by pattern, never by line number (README §7).

### Two kinds of reader
One reader wants a sheet that answers one question and nothing else. The other wants to
find a named place and go there. The first is served by two new cards on the Contents
page. The second keeps the search box, the `#place` link and the Company's journey exactly
as they are.

Four of the questions are answered simply by arriving at a zoom: country, "where is the
coast, the river, the one town?"; region, "which valley do we commit to?"; valley, "what is
around us?"; city, "where are the park, the arterial and the fog?" (s01). Only two get a
card: "Where can we go this week?", which is about tidings and not about zoom, and "What is
around us?", which must first find the party.

### Where the cards live
They are two entries in the themes table (`var THEMES=`) beside whole, realms, roads and
company, under the keys `week` and `around`. The FILIGREE block assigns them, and adds one
`.tcard` button for each to the Contents grid, titled with its question. The shipped card
wiring runs once, at load, so these two buttons carry their own click handlers, which call
`applyTheme`.

With the toggle off the two buttons and the two entries do not exist, and the four shipped
cards behave as they do today. Turning the toggle on adds them; turning it off removes them
and drops any question in force. No card turns the toggle on. No filigree layer joins the
fresh-load list (`var DEFAULT_ON=`).

Card lines, in the chronicle voice:

- "Where can we go this week?" — "The ways, the waystations, what is shut and where the
  levy musters."
- "What is around us?" — "The country about the Company: every knoll, steading and track."

### "Where can we go this week?"
This is the Roads & Waters card with more on it.

1. It does everything `roads` does: sea lanes and named ways come up; the company and
   region layers go down.
2. It turns on Caravan halts, Muster days and Shut ways, and turns off Blazed paths and
   Wells, folds and shrines. These choices are written to `layers=` as any row click
   would write them.
3. Of the filigree paint it keeps only the ways and waters that the Roads & Waters card is
   about: the rust coast road, the traced river and the pooled shore. The one shield at
   Aldorūs stays, as the waystation's sign, and so do halt names. Relief, contour hair,
   heights, knoll and ridge names, town names, homestead dots, reserve and cover washes,
   city grain and fog are put away. The print and the shipped settlement markers are
   untouched.

The card does not move the view. The reader asks the question of the ground in front of
them, and each mark keeps its own arrival zoom: on the country sheet there are no halts
yet.

"This week" runs from the day the tidings were cried (`cried_ab`) through the seven days
after. A notice shows if it starts no later than `cried_ab + 7` and has not ended before
`cried_ab`; a shut way with no end day therefore stays. The same filter applies to the
tidings list. The device clock is never read. Cards, list heading, "No tidings have been
cried." and "last cried, <n> A.B." are as s04 gives them. With no `notices` key, turning on
Muster days and Shut ways shows the device keep, marked last cried (read as `notices=kept`), with
no fetch of the sample and no overwrite of the keep; only with no keep does it load the committed
sample (section 10.7). With no tidings the card still shows the roads and halts.

### "What is around us?"
This is the valley sheet laid at the party's place. The party's place is the last waystone
of the Company's route as loaded from `party-route.json` (today Epēshu, 1222, 1404). The
card:

1. closes an open city chart and stops a running journey (it never starts one);
2. removes any sheet lock (`sheet=`, `at=`) and any entity link from the address;
3. restores the full filigree, with every valley-sheet class at its own default;
4. sets the view on the waystone at zoom 7, the middle of the valley band.

Zoom 7 is past every valley arrival on the desktop, structures (6.5) included (homesteads
arrive at 6.0); a coarse-pointer name may arrive up to min(its class threshold + 0.5, 8.0), so
by 7.0 there too, and 7 is below the city sheet's entry at 7.5. So a party standing in a painted city reads the country about it, with the
painted plan only beginning to show. The zoom is the same on every screen. The blazed
paths and the wells, folds and shrines are on by default; muster days and shut ways stay as the reader left
them.

A waystone outside the surveyed window still receives the view, and shows only what the
print and the shipped layers hold; nothing is guessed. With no route there is no card.

### Leaving a question
A question holds until another card is chosen or the toggle is turned off. The six layer
rows go back to what they were before "this week", and the paint returns, before the next
card does its own work. The FILIGREE block does this by wrapping the `THEMES` entries, so
the Contents buttons and `ATLAS.contents.theme` behave alike. A reader who ticks a layer
row while a question is in force keeps that choice until the question ends.

The question itself is not written to the address. A reload keeps what `layers=` holds and
shows the full paint again. The capture tool asks the question of view V7 by calling
`ATLAS.contents.theme('week')` after the view has opened.

### Navigators
Choosing a search result, following `#place=Name`, or following the journey never turns the
filigree on, never picks a question and never changes which filigree layers are up. With
the toggle off they add no filigree pane, feature or request. Names the filigree invents
(`prov: "invented"`) are not offered by the search box and are not `#place` targets.

Rules of this part: S-s08-01, S-s08-02, S-s08-03, S-s08-04, S-s08-05, S-s08-06, S-s08-07, S-s08-08, S-s08-09 (section 21).

## 15. Performance budget (`/perf`)

Stamped 2026-12-26. Source: `docs/research/web-performance.md` (frame budgeting; Leaflet knobs; the Long Animation Frames report). Every figure below is a proposed ceiling, not a measurement: no frame has been timed for the table map yet, and no real phone at all.

### The idea in plain words
A steady sheet matters more than a fast one. The reader's eye forgives a slow, even zoom and does not forgive a hitch. So the table map does its heavy labour before the reader arrives (in the tools, offline), does a little when the hand stops moving, and does almost nothing while the hand is moving.

There are three moments.

1. **Offline.** Hillshade, contour hair, washes, traced rivers, the coast road and every minted name are made by the tools and shipped as data or images. The browser does not read the height field, sample a biome or mint a name.
2. **While zooming or panning.** Leaflet stretches what is already drawn. The filigree only lets the opacity ramps run.
3. **When the view settles** (`zoomend`, `moveend`). The filigree decides which band is in, adds and removes panes, and applies the baked placement of `filigree-labels.json` for the active profile (no pass runs in the page).

### Frame ceilings
Chrome reports a Long Animation Frame (LoAF) only when a frame runs past 50 ms, so a LoAF p95 alone says nothing about ordinary smoothness. The budget therefore reads two numbers from the same scripted run.

| Reading | Ceiling |
|---|---|
| Time between animation frames while a gesture is under way, p95 | 33.3 ms (an even 30 Hz), and no more than 4 ms above the same run with the toggle off |
| Long Animation Frames while a gesture is under way | none that names a filigree script, and no more of them than with the toggle off |
| Long Animation Frames at settle, p95 of their length | 100 ms |
| Any one filigree task | 50 ms; longer work is cut into pieces handed to idle time |
| Worst single settle frame | 200 ms |

The run is the same on each profile: three zoom steps in and three out, then one pan of half a screen, at the region view of sheet one, the valley view about Aldorūs and the city view of Epēshu. Run it five times with the toggle off and five with it on, on the same machine, and compare. A headless browser without a graphics card is slow of itself; there the comparison with the toggle off binds and the absolute figures are only noted. Where the browser gives no LoAF report, only the frame times are read.

### Names in view
The bible's targets are floors. This is the ceiling above them, counted as overlay names whose boxes touch the screen. A name and its height are one.

| Profile | Screen | Ceiling |
|---|---|---|
| desktop_control | 1366 x 768 | 180 |
| desktop_retina | 1440 x 900 | 240 |
| phone_portrait | 390 x 664 | 70 |
| phone_landscape | 844 x 340 | 60 |
| phone_tall | 412 x 839 | 90 |

The city sheet has its own tighter budget for names (s03: 24 in a 1280 x 800 desktop view, a check on the placement data; no count budget on a phone), and that one holds there. The collision pass still has no count budget (s02): this ceiling is a check on the data and the drawing, never a knife. A view that breaks it fails the capture and is mended by drawing less off screen or drawing more cheaply. No name the rank pass would place is dropped, shrunk or pushed past its latest arrival (its class threshold + 0.5 zoom or the band end) to get under the figure.

Only names inside the view, with a margin of a quarter screen on every side, are in the page at all. Panes outside their band are taken out, not faded to nothing. At the whole chart on phone_portrait the page holds at most 150 more elements with the toggle on than with it off.

### Work in one zoom frame
While the zoom is moving the filigree may change the opacity of at most 12 panes or layers, and spend at most 4 ms of script doing it. The names, marks and lines that the live zoom has just carried below their threshold are hidden at once (s02), grouped by threshold so that one crossing flips one group and counts as one of the 12; they leave the page at the next settle. While the zoom moves the filigree does not add or remove elements, read sizes back from the page, run the placement pass, redraw a canvas, or fetch.

Which marks exist is decided when the zoom settles; a mark that has just crossed its threshold then eases in by CSS opacity within 250 ms. The washes and city tone that already ramp with the live zoom in `worldOpacityUpdate` keep doing so.

### Applying the placement
No placement pass runs in the page: the one ranked pass runs offline in `tools/filigree-labels.js` (section 8.5). At each settle the page reads the baked anchors of `maps-site/data/filigree-labels.json` for the active profile and the settled zoom once, and writes to the page once. It never reads a size between two writes. On phone_portrait and desktop_control it should finish within 16 ms; it may not pass 50 ms.

### What the capture reports
The `loaf` block of the capture's report keeps `p95_ms`, `max_ms` and `frames` (Long Animation Frames at settle) and needs `frame_p95_ms` (time between animation frames under way) and `gesture_loafs` (those naming a filigree script, and the count in all), each with the toggle off and on. Names in view come from the report's `labels` list, element counts from `dom_nodes`, bytes from `net`.

### Drawing and bytes
Line layers with many segments (contour hair, blazed paths, ways) are drawn on a canvas renderer or baked into images, never one page element for each segment. Relief and washes are images. No new tile pyramid is made. With the toggle off the filigree adds no request, no element and no listener work on zoom. Each sheet entry on phone_portrait adds at most 153,600 bytes of transfer, and no single file over 512,000 bytes ships without a small first step. The Elder Chart's tiles are fetched only while it is on.

Rules of this part: S-s09-01, S-s09-02, S-s09-03, S-s09-04, S-s09-05, S-s09-06, S-s09-07, S-s09-08, S-s09-09, S-s09-10 (section 21).

## 16. Data prerequisites and data truth (`/prerequisites`)

Date: 2026-12-26. Rulings R11 and R21. Owns `/prerequisites`.

Pretty maps do not fix bad data. This section says what must be true of the data before each slice is drawn, and where each known fault is mended. A named thing on the sheet is only as good as the print, the markers and the traces beneath it.

### What each slice needs
The slices are A (ground), B (named things from data), C (city grain) and D (overlays, plates and the last gate).

| data | slice A | slices B, C, D | where it comes from |
|---|---|---|---|
| Relief and heights | needed | read | the committed height grid, raw decode; present today |
| Rivers (`maps-site/data/rivers.json`) | built here | read | traced by a slice A unit from the print's solid black lines; absent today |
| Roads | not needed | needed | POLISH "Traced road network (USER FLAG)"; unchecked today |
| Census | not needed | needed | POLISH "Census second pass"; unchecked today |

While either POLISH item is unchecked, the build script holds every slice, A among them. The owner may pass `overridePrereqs` to build slice A alone. Nothing lets B, C or D go ahead without both.

A unit states what it waits for in its `requires` list (`roads`, `census`, `rivers`). The script looks for `rivers.json` once, when a run starts. A unit that requires `rivers` in the same run that traces them is therefore set aside until the next run, so inside slice A a reader of the rivers names the tracing unit in `depends_on` instead.

Rivers are not a POLISH prerequisite, since the build makes them itself. They have no entry in `/prerequisites`. The queued "Living later" river tracing is a different work and never writes this file.

### Roads
The coast road follows the print's dotted line (canon: dotted lines are great roads, solid black lines are rivers). The shipped Sun Road trace, the chains now in `maps-site/data/traced-roads.json` and the sea lanes lie off the printed road and do not feed it.

### Census
Some printed rings still have no marker, and at least one marker may carry a wrong name. Settlement names and minted steadings therefore wait for the census. A minted steading stands on a land cell clear of print ink, so it never sits on a printed ring or its lettering, and it never takes the name of a printed town. A hex that also holds a town still gets its steading when its ground class names one.

### Known faults
| fault | what is on disk | mended by |
|---|---|---|
| Aldorūs and the sea | the anchor says sea to the north-east at 77 atlas px; the town note says "out of sight of the sea entirely" and the biome note says it lies well inland | POLISH "Filigree data — Aldorūs sea note" |
| Drāmūz marker | marker at (1344, 1769); anchor and printed dot near (1335, 1733.8), about 35 px north | POLISH "Anchor 3 · Rings, not labels" |
| Hordon and Maeges | both anchors at (1139, 1730); Hordon's marker at (1124, 1690), Maeges' at (1139, 1731) | POLISH "Anchor 3 · Rings, not labels" |
| Sūs Gimīlīn summit and outline | until 2026-12-28 `minor-regions.geojson` spelled the range "Sūs Gimilīn" and its highest summit was 143 m with a prominence of 1.4 m (1580.31, 1716.56), against canon's "Leponnia's greatest mountains"; its outline takes in a 316 m flank of the Aura-Hōth mass | done 2026-12-28: POLISH "Filigree data — Sūs Gimīlīn summit", by "Sūs Gimīlīn · raise the mountain" (summit 1,200 m at 1600.1, 1735.31; geojson spelling Sūs Gimīlīn) |

**Aldorūs.** The note is marked `invented`, not canon. The height grid also reads below sea level 77 px to the north-east, which speaks for the anchor, but the data item decides. No filigree unit edits the note or the anchor.

**Drāmūz, Hordon and Maeges.** They lie south of sheet one but inside the height window. Each also has its own "Filigree data —" line in POLISH, closed when Anchor 3 is checked, so nothing new is queued for them.

**Sūs Gimīlīn.** It lies south of sheet one but inside the height window. The data item is done (2026-12-28): the heightfield carries the 1,200 m summit at (1600.1, 1735.31), the window's highest, and the geojson spells the range as the map letters it, so slice B draws the triangle on that summit (section 12, S-s06-12) and nothing on the Aura-Hōth flank. The item no longer blocks slice B's principal-peak names. No filigree unit edits the geojson.

All four data lines are queued directly above Filigree 3 and are meant to block slice B (R21); "Filigree data — Sūs Gimīlīn summit" is done (2026-12-28) and no longer blocks it. The build script does not check them; queue order keeps them. While any "Filigree data —" line stands unchecked, the street-view build is also held.

### Other queued work
Five more items sit above the build for slices C and D: grain softening and region-chart zoom-through (C), and data cache-busting, tier-hidden clicks and sim-to-atlas links (D). These are not faults in the data, and the build script does not check them.

Rules of this part: S-s10-01, S-s10-02, S-s10-03, S-s10-04, S-s10-05, S-s10-06, S-s10-07, S-s10-08, S-s10-09, S-s10-10 (section 21).

## 17. Paint on the base (`/paint`)

Date: 2026-12-26. Ruling R3. Owns `/paint`.

### What this section does
The print is the paper and it is never repainted. Over it the filigree lays thin washes whose hues are sampled from what lies under them: the print for the region and valley sheets, the city chart or plan for the city sheet. Shores, reserve edges and park edges read because colour pools there, with no stroke. Relief shade, cover, city tone and fog take their fills from the same list. The colours of drawn line work are the palette section's business and never appear here.

### The grounds
| ground | hex | where it was sampled |
|---|---|---|
| land | `#c2ad7b` | the print, sheet one |
| sea | `#afa77e` | the print, sheet one |
| land_night, sea_night | `#404b67`, `#4d5269` | the same under the atlas's night tile filter |
| chart_wood | `#667755` | the Epēshu chart: grove and garden green |
| chart_lawn | `#c3cb98` | the Epēshu chart: the pale temple lawn |
| chart_sea | `#779988` | the Epēshu chart: harbour water |
| plan_sea | `#7fa3a0` | `WATER` in `genCityCanvas` |

### The wash fills
Each wash is its ground plus a fixed CIELAB step, by day as by night. The built map samples the ground locally, as `washMake` and `sampleCityMask` read it: the median ink-free print pixel under each mask tile or region on the open sheets, the chart or plan pixels under a city wash, and `MASKQ[key].m.land || LAND_TAN` for the city tone; it then adds that class's step. The hexes below are the sheet-one reference values, the step applied to the sheet-one ground (`/paint/wash_hex_role`): the drawing of sheet one paints them, flat if it likes, and the ΔE check reads them. Each lies within ΔE 10 (CIE76) of its ground. The built map lays the washes at the alpha shown, so what the reader sees is closer still to the print.

| name | sheet-one reference hex | ground | ΔE (the step) | alpha |
|---|---|---|---|---|
| `water` | `#a3aa8b` | sea | 8.3 | 0.45 flat, 0.75 at the shore |
| `water_pool` | `#90916c` | sea | 9.9 | 0.75 at the shore |
| `reserve` | `#b1ab72` | land | 7.4 | 0.55 flat, 0.80 at the edge |
| `reserve_pool` | `#a39762` | land | 9.9 | 0.80 at the edge |
| `park` | `#667755` | chart_wood | 0.0 | 1.0 (new seeded park voids only; held with the city part's seeded-plan clauses) |
| `park_pool` | `#4e603d` | chart_wood | 9.5 | 0.80 at the edge |
| `lawn_pool` | `#a7b37f` | chart_lawn | 9.3 | 0.80 at the edge |
| `chart_shore_pool` | `#5e8072` | chart_sea | 9.7 | 0.80 at the shore |
| `plan_shore_pool` | `#668a89` | plan_sea | 9.5 | 0.80 at the shore |
| `cover_wood` | `#a7a06b` | land | 8.5 | 0.50 |
| `cover_tilth` | `#cdb97a` | land | 7.6 | 0.50 |
| `cover_meadow` | `#bab071` | land | 7.8 | 0.50 |
| `cover_marsh` | `#a7a377` | land | 9.3 | 0.50 |
| `cover_sand` | `#d7c089` | land | 7.4 | 0.50 |
| `cover_rock` | `#afa47f` | land | 9.1 | 0.50 |
| `city_tone` | `#c5b180` | land | 1.6 | as `washUrl` (0.94 at the heart) |
| `fog` | `#d8c698` | land | 9.5 | set by the city section |
| `relief_shadow` | `#a8966c` | land | 9.5 | up to 0.60 |
| `relief_light` | `#dac38a` | land | 8.7 | up to 0.50 |

These are day colours. There is no second list for night: the night colours come from the recipe under "Order and night".

### The shore mask
The bake is offline and covers the height window only, at two samples per atlas px (the z5 tiles). It runs the atlas's own classifier, `buildCityMask` (the heart of `sampleCityMask`), over the whole window instead of one city's patch: dark ink gives no signal, sea is r − b of 54 or less, a light blur, and only water that reaches the border counts. Three additions make it fit for paint:

1. A piece of "land" that holds no clear land pixel (luminance 110 or more, r − b of 60 or more, no ink among its eight neighbours) is sea. This fills the hearts of the sea lettering and their counters.
2. The shore is where the band starts: water pixels, free of ink, that touch land or ink and lie within 5 z5 px of clear land.
3. Ink is held out. Where the print is darker than luminance 110 the wash has no alpha, so the coast stroke and every printed letter stay as they are.

The mask holds two things: the water weight, and a clear-land flag (land that is not ink). Relief shade, cover and reserves are cut by the flag. The flat sea wash fades out over the last 32 atlas px before the window's edge, so no seam crosses open water. The pooled band does not fade.

A trial on 2026-12-26 (a throwaway re-write of these steps over the whole window) kept the islets off Epēshu as land and showed the pooled shore without a stroke. Its mask was about 39 KB at one sample per atlas px and 96 KB at two. The print's own pale halo round its ink stays visible.

### Pooled edges
Sea and reserve washes have a flat value away from the edge. Park voids and chart shores have none (flat alpha 0): only the band is painted, so the chart shows through unchanged.

Let d be the distance from the edge, measured into the painted side, and W the band. The weight is w = (1 − d/W)² inside the band and 0 beyond. Colour runs from the fill to the pool fill by w, and alpha from the flat value to the edge value by w.

| edge | painted side | fill, pool | band W (atlas px) | L* drop at the edge | gate: mean drop at least |
|---|---|---|---|---|---|
| coast | sea | water, water_pool | 5 | 6.8 | 4.0 |
| reserve | inside the reserve | reserve, reserve_pool | 3 | 6.0 | 3.5 |
| grove or garden void | inside the void | chart paint or park, park_pool | 0.5 | 7.5 | 4.0 |
| temple lawn void | inside the void | chart paint, lawn_pool | 0.5 | 7.2 | 4.0 |
| shore on a city chart | the chart's water | chart paint, chart_shore_pool or plan_shore_pool | 0.75 | 7.6 | 4.0 |

The gate's mean drop is the mean L* at d ≥ W less the mean L* at d ≤ W/5, with the wash composited over its flat ground and ink-held samples left out. It may not exceed 10, and L* must not fall again as d grows (that would read as a stroke).

A reserve mask is the reserve's forest and pine cluster from the biome grid, cut to clear land, with its blocky corners blurred by half a grid cell and cut again at one half.

A park void on the Epēshu chart is found from its named point in `chart-pois.json` (the Necropolis grove, point 1; the Temple of Thobrauk's lawn, point 5; the Māmban, point 8), scaled from the POI reference size to the chart image. Take the pixels within ΔE 8 of chart_wood or chart_lawn, close gaps of up to 3 chart px (tree outlines), and keep every run of 200 chart px or more that touches a disc of 1 atlas px round the point. A printed badge on a void counts as inside it. The wood at the city's edge is not a void. A chart shore is the chart water that reaches the image border.

### The other washes
- **Sea beyond the band** is the flat water wash. An open-sea hex gets nothing else.
- **Relief shade** is coloured with relief_shadow and relief_light. Their strength follows the two weights the relief section bakes, up to 0.60 for shadow and 0.50 for light. Flat ground gets none. The shade is cut to clear land, so ink and water stay uncovered. The shadow fill is cooler than the land (its blue minus red is greater).
- **Cover** is flat, with no pooled edge and soft borders, from the valley sheet only. It lies under the relief shade.
- **City tone** is the washMake wash. From the valley entry at z 6.0 the filigree draws it in its own pane, `pFilCityTone` (z-index 448, below `pCityWash`), from `washUrl` on the same bounds `washMake` uses, and eases it in over at most 0.25 zoom or 250 ms. The shipped `pCityWash` keeps its own `overlayOpacity` crossfade, unchanged. The hue is the sampled print land under the city (`LAND_TAN`, the measured print average, until the mask has been read).
- **Fog** takes the fog step over the land sampled under it. Its field, strength by zoom and ink knockout belong to the city section, and its erasing under names to the names section. This section sets only the hue.

### Order and night
From the bottom: cover, relief shade, contours, water, rust road, reserves. Cover (`pFilCover`, 402) sits below the relief shadow pane (403). Water and reserves sit above the contour pane and below the realm strokes (410). City tone lies under the city chart or plan. Park and chart-shore pools lie on top of the chart: baked into a seeded plan as an image op, or for the canon chart as a layer just above `pCity`, `pFilCityPool` (451), which rides neither shipped ramp. It is present from the settled z 7.5 for park pools (rank 7), like `pFilCity`, and from its own threshold for chart-shore pools, the city sheet entry (settled z 7.5), because the chart's shore is the coast only on the city sheet. On arrival it eases on its own opacity within 0.25 zoom or 250 ms; below its threshold it is absent. They touch only void or water pixels, so printed badges stay clear. Fog comes last of the paint, and every name lies above it.

Washes sit in their own panes and take no night tile filter, since inverting a wash would turn green to rose and light the relief from the wrong side. Night colours are made from the print sample by the same recipe as day:

1. Take the night ground: the day ground as the night tile filter `invert(1) brightness(0.92) saturate(0.6)` shows it (land `#404b67`, sea `#4d5269`).
2. Take the day step: the CIELAB difference between the day fill and its day ground.
3. The night fill is the night ground plus that step, at the same alpha.

So the pool stays darker than its fill, reserves stay greener, water cooler, shadow darker and light lighter, and each night fill is as close to its ground as the day fill is. Anything on a city chart keeps its day fill, because the chart does not invert. City tone keeps its day value, as the shipped wash does.

### How it ships
The shore mask is `maps-site/data/filigree-mask.png`: red holds the water weight and green the clear-land flag. A one-sample file (`filigree-mask-1x.png`) is used at entry and the two-sample file at closer zoom. Reserve and cover masks are baked the same way. The browser colours each mask once per theme, tile by tile, from the ground sampled under that tile plus the class's step. No mask is worked out from the height field or the biome grid in the browser, and with the toggle off no mask is fetched.

### The real-colour check
1. ΔE (CIE76) of each wash fill against its ground is 10 or less. At night the same holds against the night ground.
2. Each fill as laid is within ΔE 10 of the ground actually sampled under it (the local print, chart or plan ground of its tile or region), by day and at night.
3. The live city tone is within ΔE 10 of the print land sampled under the city (`MASKQ[key].m.land`, else `LAND_TAN`).
4. Ordering: water is cooler (lower b*) than the sea; reserve, wood and meadow are greener (lower a*) than the land; marsh is bluer; sand and tilth are lighter; rock is greyer (lower chroma); shadow is darker and light lighter than the land; each pool is darker than its fill. The biome picks only the direction of a step; the print sets its size.

Rules of this part: S-s11-01, S-s11-02, S-s11-03, S-s11-04, S-s11-05, S-s11-06, S-s11-07, S-s11-08, S-s11-09, S-s11-10, S-s11-11, S-s11-12, S-s11-13, S-s11-14, S-s11-15 (section 21).

## 18. Fixtures and test contracts (`/fixtures`, `/hook`, `/capture`, `/checks`, `/generators`)

Date: 2026-12-26. This section fixes the ground we test on, the windows the tests look through, the camera that looks, and the checks each slice of the build must pass. It owns `/fixtures`, `/hook`, `/capture`, `/checks` and `/generators`. The ground is the ruled one: coast C1, river town Aldorūs, painted city Epēshu, with sheet one the region sheet.

### The seven views
Each view is a centre in atlas px and a zoom at the middle of its sheet's band, as the sheets section sets the bands: country 2.55 to 4.2, region 4.2 to 6, valley 6 to 8, city 7.5 to 9.88 (the Epēshu chart's deepest zoom as registered). `gates/views.json` writes V1's 3.375 rounded to 3.38; the two name the same view.

| view | sheet | centre (x, y) | zoom | covered | what stands there |
|---|---|---|---|---|---|
| V1 | country | 1488, 1520 | 3.375 | nothing | sheet-one centre |
| V2 | region | 1448.6, 1527.5 | 5.1 | Aldorūs | Aldorūs |
| V3 | valley | 1448.6, 1527.5 | 7 | Aldorūs | Aldorūs |
| V4 | region | 1477.7, 1444.2 | 5.1 | Sokundo | Sokundo, C1 coast |
| V5 | valley | 1392, 1584 | 7 | nothing | F02 plateau |
| V6 | city | 1236.1, 1415 | 8.69 | nothing | Epēshu |
| V7 | region | 1448.6, 1527.5 | 5.1 | nothing | one-question plate: "Where can we go this week?" |

A view is written as `#view=x,y,z&filigree=1`. Today the atlas rewrites the address after a move and drops what follows the zoom; the first build unit mends that. V7 is asked its question after it has opened.

A covered town is hidden under an opaque disc of radius max(96, 1.5 times its footprint) atlas px. Every other anchor or marker in view is hidden under a disc of radius 48 atlas px, so that the hand-lettered town names on the print cannot answer a question by themselves.

### The twelve hexes
The hexes F01 to F12 are frozen in `docs/filigree/gates/hexes.json`. One hex is one z7 tile of 32 atlas px. They are not repeated or changed here.

### The hook
The atlas gives the tests one window into the overlay, `ATLAS.filigree`:

```
ATLAS.filigree = {on, classes, version, count(bbox)->{class:n}, names(bbox)->[{text,class,rank,x,y}], sparse(bool)}
- bbox is [x0,y0,x1,y1] in atlas px.
- count and names see only features whose pane opacity is > 0.5 and that intersect the viewport.
- sparse(true) equals the toggle off.
- All filigree code lives in one block /* FILIGREE */ … /* /FILIGREE */ in maps-site/index.html.
```

The panes present today, read from the one pane-making loop in `maps-site/index.html`, are: pRealm, pDistrict, pTrail, pLane, pWay, pRouteLine, pJTrail, pCityWash, pCity, pWater, pMajor, pMtn, pLesser, pSettle, pMinor, pOrigin, pFaction, pRouteWp, pJTrav, pCityPOI. With the toggle off only these may exist. The shield belongs to Aldorūs alone; Kanae and Sokundo have none.

### The camera
One tool, `tools/filigree-capture.js`, takes every picture and every number:

```
node tools/filigree-capture.js --views <views.json> [--only V2,V3] [--modes dense,sparse] [--themes day,night]
  [--dpr 1,2] [--mask auto|none] [--mask-scale 1|1.5] [--cells <hexes.json>]
  [--metrics labels,counts,tiles,stack,appear,loaf,phone,net,city,edges,fog] [--viewport 1280x800]
  [--phone 390x664@3] [--throttle none|slow4g] [--cpu 1|4]
  [--port 8544] [--cdn-dir <dir>] --out <dir>
  -> <out>/<view>-<mode>-<theme>-dpr<k>.jpg (<=300 KB each) and <out>/metrics.json:
  {viewport:{w,h,dpr}, phone_viewport:{w,h,dpr}, views:{<V>:{<mode>:{labels:[{text,class,rank,x,y,opacity}], counts:{<class>:n}, heights:n, visible_landform_labels_outside_mask:[name]}}},
   cells:{<F>:{<mode>:{<class>:n}}},
   tiles:{<toggle>:{base_requests:n}},
   stack:{node_identity_kept:bool, reload:bool, roundtrip_equal:bool, moveend_keeps_params:bool},
   appear:{steps:n, violations:[{class, z_from, z_to, op_from, op_to}], below_minzoom_visible:[class]},
   loaf:{p95_ms, max_ms, frames}, phone:{min_label_gap_px, overlaps, hscroll:bool, min_name_px, min_italic_px, wrong_taps, chrome_cover, dom_nodes},
   city:{pins_at_rest, controls_at_rest, block_labels, street_names_below, street_names_above, label_count},
   edges:{<V>:{band_mean, interior_mean}}, fog:{opacity, same_day_equal:bool, diff_day_differs:bool},
   net:{views:{<V>:{<mode>:{bytes, requests}}}, max_asset_bytes, max_asset_path, toggle_off_requests},
   panes_when_off:[name], filigree_counts_when_off:{<class>:n},
   console_errors:[string], infra_error:null|string}
Behaviour:
- Starts `node server.js` if the port is free.
- Routes **/leaflet@1.9.4/dist/* and **/three.js/r128/three.min.js to the extracted `npm pack leaflet@1.9.4
  three@0.128.0` files in --cdn-dir.
- Uses Chromium at /opt/pw-browsers (Playwright from NODE_PATH=/opt/node22/lib/node_modules).
- Never runs `playwright install`.
- Waits for window.ATLAS.ready + document.fonts.ready + network idle + 400 ms after zoomend.
- Counts are taken ONLY through ATLAS.filigree (visible = pane opacity > 0.5 AND intersects the viewport).
- Phone metrics come from a second page at --phone (default 390x664, deviceScaleFactor 3, isMobile, hasTouch), never from the --viewport page; visible = intersects that page's recorded viewport. min_name_px = the smallest computed font-size in CSS px among upright (non-italic) filigree names visible in that page's viewport (null when none); min_italic_px = the same among italic filigree names (null when none), because the coarse-pointer floor is 12 px upright and 11 px italic (R2, FM3). chrome_cover = the fraction of that viewport's area covered by the union of visible fixed or absolute non-map chrome rects. dom_nodes = document.querySelectorAll('*').length after settle. wrong_taps = taps at each interactive filigree glyph centre in the --cells fixture cells that open a card other than that glyph's (a chooser that lists it counts as right); it is a number whenever --cells is passed and null only without --cells.
- net counts the app's OWN assets only: transferred bytes (CDP Network.loadingFinished encodedDataLength) of responses from the server origin, per view and mode from a cold cache. Requests fulfilled by the CDN routes from --cdn-dir (leaflet, three.js) report no real encodedDataLength, so they are excluded from net and ignored by max_asset_path. max_asset_bytes and max_asset_path = the largest single app-origin response in the first view. toggle_off_requests = the number of requests, from a page loaded without filigree=1, to any URL that a page loaded with filigree=1 additionally requests (set difference of the two loads' request URLs). --throttle slow4g = 1.6 Mbps / 150 ms RTT and --cpu k = CDP CPU throttling are recorded, never gated on time.
- Every browser context is created with serviceWorkers:'block' (a context option).
- Any setup failure sets infra_error and exits 2. Map defects never set infra_error.
```

When a phone capture covers several views, the phone block holds the worst case across them, with one addition beside the contract above (whose text stays verbatim): when `--metrics` lists both `counts` and `phone`, the phone block also holds `counts:{<V>:{<class>:n}}`, per view and not a worst case, read through `ATLAS.filigree.count` on the phone page at each view (visible = pane opacity > 0.5 and intersects that page's viewport; `/fixtures/capture_phone_counts`), and beside it `frames:{<V>:[x0,y0,x1,y1]}` (the phone page's map bounds in atlas px) and `parity_ref:{<V>:{<class>:n}}` (`ATLAS.filigree.count(frames.<V>)` on a desktop page at the same view and mode). The class-parity checks compare `counts` with `parity_ref`, so a feature the phone's narrower frame leaves out is not a dropped class (amended 2026-12-29). The contract's clause "12 px upright and 11 px italic" is the workflow's fixed wording, owed the matching change (section 20, "Owed to the workflows' fixed text"); the floor this spec gates is 12 px for upright and italic names alike (R18, FM3), so every phone check reads `phone.min_italic_px` null or >= 12. Leaflet and three.js are now kept in the repository, so the checks pass no `--cdn-dir`.

### The checks
Each check is a command that prints JSON and a condition on that JSON. The river overlap, the light check and the two keep checks of slice D (`elder_keep`, `keep_off`, run in a context with the service worker allowed, unlike the capture) run in `tools/filigree-check.js`; each `<S>.phone_parity` check runs the capture twice, at 390 x 664 and 844 x 340, both DPR 3; the river coverage and relief data checks are run by the tools that bake those files. The exact commands are in `/checks`; the captures write their pictures under `/tmp/filigree-check/`, never into the repository.

| slice | id | condition |
|---|---|---|
| A | A.rivers_overlap | samples >= 100 and overlap >= 0.9 |
| A | A.rivers_coverage | JSON ok true: excluded_frac <= 0.12, length_px >= 1100, systems 4, forks 4, sheet_one_forks 0, sheet_one_east_points 0, outside_window 0 |
| A | A.imhof_F01 | n_nw > 0 and n_se > 0 and nw_mean > se_mean |
| A | A.coast_edge_V4 | interior_mean - band_mean is >= 4 and <= 10 in edges.V4, and infra_error is null |
| A | A.relief_data | JSON ok true: outside_window 0, height_mismatch 0, principal 3, ridges 31, promoted 69 |
| A | A.toggle_off | every value of filigree_counts_when_off is 0 (or it has no keys), panes_when_off as a set equals /hook/pre_filigree_panes, and console_errors is empty |
| A | phone | phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0 |
| A | A.phone_parity | in portrait and in landscape: for every view V in the run and every class C with phone.parity_ref.<V>.C > 0 (the desktop page's count of C inside that phone page's frame, phone.frames.<V>: a feature the narrower frame leaves out is not a dropped class) whose coarse bound min(class threshold of C + 0.5, end of the band of V's sheet) is at or below V's zoom, phone.counts.<V>.C > 0; and infra_error is null (FM2) |
| B | B.one_shield | views.<V>.dense.counts.town_shield = 1 for V1, V2, V3 and V4, and every entry of class town_shield in their labels lies within 48 atlas px of x 1448.6, y 1527.5 (at least one such entry per view) |
| B | B.names_for_owner | names > 0 and missing = 0 and unmarked = 0 |
| B | B.gazetteer_prov | records > 0 and invented = records and missing = 0 |
| B | phone | phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0 |
| B | B.phone_parity | in portrait and in landscape: for every view V in the run and every class C with phone.parity_ref.<V>.C > 0 (the desktop page's count of C inside that phone page's frame, phone.frames.<V>: a feature the narrower frame leaves out is not a dropped class) whose coarse bound min(class threshold of C + 0.5, end of the band of V's sheet) is at or below V's zoom, phone.counts.<V>.C > 0; and infra_error is null (FM2) |
| C | C.city_rest_V6 | city.pins_at_rest = 0 and city.block_labels = 0 and city.street_names_below = 0 and city.street_names_above > 0 and city.label_count <= 24 |
| C | C.fog_V6 | fog.opacity > 0 and fog.same_day_equal true and fog.diff_day_differs true |
| C | C.pooled_edge_V6 | edges.V6.interior_mean - edges.V6.band_mean >= 4 |
| C | phone | phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0 |
| C | C.phone_parity | in portrait and in landscape: for every view V in the run and every class C with phone.parity_ref.<V>.C > 0 (the desktop page's count of C inside that phone page's frame, phone.frames.<V>: a feature the narrower frame leaves out is not a dropped class) whose coarse bound min(class threshold of C + 0.5, end of the band of V's sheet) is at or below V's zoom, phone.counts.<V>.C > 0; and infra_error is null (FM2) |
| D | D.stack_pull | stack.node_identity_kept true, stack.reload false, stack.roundtrip_equal true, stack.moveend_keeps_params true, and base_requests = 0 under every key of tiles (at least one key) |
| D | D.appear_V2 | appear.steps > 0 and appear.violations is empty and appear.below_minzoom_visible is empty |
| D | D.toggle_off_requests | net.toggle_off_requests = 0 and console_errors is empty |
| D | phone | phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0 |
| D | D.phone_parity | in portrait and in landscape: for every view V in the run and every class C with phone.parity_ref.<V>.C > 0 (the desktop page's count of C inside that phone page's frame, phone.frames.<V>: a feature the narrower frame leaves out is not a dropped class) whose coarse bound min(class threshold of C + 0.5, end of the band of V's sheet) is at or below V's zoom, phone.counts.<V>.C > 0; and infra_error is null (FM2) |
| D | D.elder_not_kept | JSON with elder_entries = 0 (no tiles-imperial/ or tiles-war/ URL in any cache after viewing the Elder Chart at V2 with the live era modern and without pressing Keep, service worker allowed) and infra_error null (R14) |
| D | D.keep_off_requests | JSON with filigree_requests = 0 (no data/filigree-*, data/rivers.json, data/sim-roads.json, notices or Elder Chart tile URL requested by pressing "Keep this chart for the table" with the toggle off, service worker allowed) and infra_error null (R18) |

Slice A letters no names yet, so its phone name sizes may read null.

### The generators
These commands write data that the atlas reads, or prove a tool sound, and each must give the same bytes every time. They run in this order, because the later ones read what the earlier ones wrote.

- `node tools/filigree-dem.js --bbox 1632,1600,1664,1632` (writes nothing)
- `test ! -f tools/filigree-rivers.js || node tools/filigree-rivers.js` writes `maps-site/data/rivers.json`
- `test ! -f tools/filigree-bake.js || node tools/filigree-bake.js` writes `maps-site/data/filigree-relief.png`, `maps-site/data/filigree-contours.json`, `maps-site/data/filigree-heights.json`
- `test ! -f tools/mint-names.js || node tools/mint-names.js` writes `maps-site/data/filigree-names.json`, `docs/filigree/names-for-owner.md`
- `node tools/build-gazetteer.js` writes `maps-site/data/gazetteer.json`
- `test ! -f tools/filigree-labels.js || node tools/filigree-labels.js` writes `maps-site/data/filigree-labels.json`
- `test ! -f tools/filigree-notices.js || node tools/filigree-notices.js --seed epeshu --days 400 --out docs/filigree/shots/notices-det.json` writes `docs/filigree/shots/notices-det.json`
- `test ! -f tools/filigree-handq.js || node tools/filigree-handq.js --out docs/filigree/shots/handq-det.json` writes `docs/filigree/shots/handq-det.json`
- `test ! -f tools/filigree-capture.js || node --check tools/filigree-capture.js` (writes nothing)

Rules of this part: S-s12-01, S-s12-02, S-s12-03, S-s12-04, S-s12-05, S-s12-06, S-s12-07, S-s12-08, S-s12-09, S-s12-10, S-s12-11, S-s12-12, S-s12-13, S-s12-14, S-s12-15, S-s12-16, S-s12-17, S-s12-18 (section 21).

## 19. What this spec settled between the parts

Where two parts disagreed, this spec decided once, and the JSON carries the decision:

1. **Band middles and frozen views.** Country 3.375, region 5.1, valley 7, city 8.69 (`/sheets/*/middle`, `/fixtures/views`). The city band ends at 9.88, Epēshu's deepest zoom as registered; the country band's 2.55 is the whole-chart zoom of a 1280 x 800 window. `gates/views.json` writes V1 as 3.38 (rounded); it is the same view.
2. **Panes.** One pane table (section 4, `/paint/panes`): cover 402, shadow 403, light 404, contours 405, water 406, rust road 407, reserves 408, homesteads 409, filigree city tone 448, canon-chart pools 451, city grain 452, fog 460 (`pFilFog`), the over group 470-474, marks 475 (`pFilMark`), names 476 (`pFilName`), tidings 648-649. The relief part's first numbers (405-407) and the paint part's "(405)" are brought into line; `/overlays/name_panes` records the two top panes.
3. **Painted cities only.** The city sheet holds inside a painted city's footprint, and inside the window that is Epēshu alone. A seeded town plan never reaches the city sheet and the valley sheet refuses built grain, park voids and arterials, so the seeded-plan building mask, park-void primitive and top-road geometry are held for the owner (`/city_rule/seeded_plans`). A seeded plan is still drawn bare with the table map on.
4. **Park voids on Epēshu** come from chart points 8 (the Māmban), 1 (the Necropolis grove) and 5 (the temple lawn). Point 6 has no lawn on the chart and gives no void.
5. **Rose-brown grain** is the filigree's own layer in `pFilCity` (452), present from the settled z 7.5 and eased (at most 0.25 zoom, 250 ms), with the chart's built fill as a mask; it never recolours the chart image.
6. **Night washes** come from the recipe of section 17 (night ground plus the day step); no fixed night wash hex exists.
7. **Tidings and fog.** The fog's day is the tidings snapshot in force, else `FOG_DAY_DEFAULT` = 400; the fog never triggers a tidings fetch. Each app keeps its own last snapshot under its own key: Cache API `<page directory>notices-kept.json`, else `localStorage` `filigree-notices-kept:<page directory>` (atlas `filigree-notices-kept:/maps-site/`, sim `filigree-notices-kept:/`; `/notices/keep`, `/notices/sim_side/keep`). The sim keeps its own and shows a kept one as last cried in its tidings line (S-s04-31, slice D).
8. **The address.** `era` is read and written only with the toggle on, and `setEra` itself writes no hash; `net.toggle_off_requests` has one definition, the one in `/capture`.
9. **Italic floor and class parity.** Every name is drawn at 12 or 13 CSS px and never shrinks, so on a coarse pointer the drawn floor is 12 px for italic names too, and every phone check gates upright and italic names at 12 (R18, FM3). Class parity on the phone (FM2) is gated by each slice's `<S>.phone_parity` check through `phone.counts` against `phone.parity_ref`, on both phone profiles (section 18).
10. **Checks and tools.** The river overlap and light checks run in `tools/filigree-check.js`; the river coverage check in `tools/filigree-rivers.js --check`; the relief data check in `tools/filigree-bake.js --check`, which is also the relief generator (`/checks/A`, `/generators`). The relief counts are exact: 3 principal peaks, 31 ridges, 69 promoted tops.
11. **Heights on sheet one.** All 39 region-rank blocks are drawn as separate blocks at z 5.1, counted by point (band W 20, M 12, E 7). Seven numerals the reference placement had not placed (h6, h8, h17, h19, h20, h30, h31) were placed here as numerals only; their names are left to the label bake.
12. **Unminted names.** On the live map an empty name is never drawn; the drawing of sheet one is a proof made before minting and shows dots and numerals beside empty name records, under the pre-mint proof exemption to B-08 stated in section 6.7 (`/sheet_one/draft/b08_exemption`).
13. **Conditional must classes** (the Elder Chart and the tidings) are listed under `/sheets/*/must_when`, so `/sheets/*/must` holds only what each sheet always draws.
14. **Halts and reserves inside footprints.** A reserve wash is kept off every settlement footprint and a halt node inside one is not drawn, so the city sheet's refusal of halts and reserves never removes a name that stood at a wider zoom. For a painted city that footprint, the one the reserve cut, the halt exclusion and the homestead and structure mint avoid, is the union of the radius disc and its `cityBox` box (the city sheet's own footprint); W1 is re-cut at bake.
15. **Key wording** on sheet one: "the shaded slopes, lit from the upper left" and "warded woods".

## 20. Open items

Items each part left for the owner, for Job 3 or for Job 4, with what this spec settled. "Open" items do not block the build unless a rule says so.

**Section 7 (s01)**

1. Country band lower end: the bible gives no number ('from the whole chart'). 2.55 is the floor of a 1280x800 window, computed from fillZoom, not measured in a browser; it is used only so V1 (the band middle, 3.375, frozen earlier as 3.38) is reachable. s12 and the integrator must use the same pair. 3.38 sits just under the 3.4 reveal, so anything s02 puts at rank 2 is not on V1. Settled: V1 at 3.375 (section 19, item 1).
2. The Epēshu plate registered in the atlas is 2863x3072, so cityMaxZ is 9.88. Bible B-33 says 10.34 (from the 4200 px chart) and asks for tests at zooms 10 and 10.34, which the world map cannot reach today. Settled for this spec: 9.88 everywhere (city band, V6, the city part), grain read at z 8, 9 and 9.88, and the textile range of section 9.2 re-derived for 59.1 chart px per atlas px (about z 8.75 to 9.75, re-measured in slice C). The bible's City grain paragraph and B-33 are owed the registered plate's numbers ("Owed to the bible" below).
3. B-46 gives the city sheet to painted cities only. The earlier s03 text also put seeded town plans on the city sheet. The integrator should keep one. Settled: painted cities only (section 19, item 3).
4. The city sheet refuses caravan_halt and reserve_wash (section 8.9), while a halt or a reserve name could stand inside a painted footprint at wider zooms and vanish at the city entry. Settled: section 19, item 14.
5. The shipped Epēshu and Tamaron marker labels may stand beside the overlay's own town names on sheet one. s02's pass must say whether a shipped label counts as the required lettering or is only an obstacle. Settled: with the table map on the shipped label of each sheet-one town is hidden; below z 5 the print's lettering is the town's one name and from z 5 the filigree letters it (section 8.7; owner-answers.json `region_town_names`).
6. The sheet-one view at z 5.10 in a 1280x800 window and the phone extents are computed from the zoom arithmetic, not captured. (Open.)

**Section 8 (s02)**

1. R2's text sets the coarse italic floor at 11 CSS px; the bible (B-29, FM3, R18) sets 12 for italic too. Every name here is drawn at 12 or 13 px. Settled: every phone check gates italic names at 12 (section 19, item 9).
2. Region town names would double the print's own lettering of the same towns (B-19 must on the region sheet vs R5's accepted print lettering). Settled by owner-answers.json `region_town_names` ("Only towns the print skips"): below z 5 the filigree letters only towns PatrinorModern.png leaves unlettered, and a print-lettered town's filigree name has threshold 5 (section 8.7, `/label_ranks/print_lettered_town`); no town name appears twice below z 5. B-19 and B-47 are owed the wording ("Owed to the bible", item 22).
3. With the filigree on, the shipped `.mk .lbl` of the sheet-one towns (Epēshu, Tamaron among them) is hidden so each town carries one name at a time: the print's below z 5 and the filigree's from z 5 (as section 7's item 5 settles; owner-answers.json `region_town_names`); the owner may still prefer a variant baked per Settlements layer state. Settled for this spec; owner may confirm.
4. Dynamic shipped labels (journey playback stops, faction badges) cannot be baked as obstacles; the union over Contents plates covers static ones only. Job 3 should measure whether any dynamic label enters the DEM window. (Open.)
5. desktop_by (2: 3.9; 3: 4.7; 4: 5.1; 5: 6.0; 6: 7.0; 8: 9.0) is never later than each class threshold + 0.5 (R2) and meets the gate views; if band W's 20 region-rank names cannot all fit by 4.7 at gap 6, or a valley six's names by 6.0, the bake fails and the gap or anchor set must be revisited with real boxes. (Open.)
6. Rank 8 city names (quarter and great-street names) have no class id in the bible's class table; the city rule section must name them and their data source for the pass. Settled by the city part: arterial and street names report as class arterial and quarter names as built_grain, both rank 8.
7. The +0.5 offsets for ranks 4 and 6 are this section's settings derived from B-27's arrival order; Job 4 may tune them by eye. Rank 8 is not tunable: it stays `Z_TIER_D` + 1.0 = 8.5, fixed by R4 (one step above the city entry; section 9.3, B-27). Any Job 4 tuning of the rank 4 or rank 6 offset also updates `/label_ranks/band_follow`, `/spacing/desktop_by` and the coarse bounds (`/spacing/coarse_bound`, `/label_ranks/pass/bound/coarse`) in the same change, so section 8.1 stays true. (Open for ranks 4 and 6.)

**Section 9 (s03)**

1. Contour-hill clip: bible B-38 says clip to the chart's own coast; README section 7 (anchor finding gap-coasts:tc-6) says slice C clips relief to the print mask, never the chart coast. S-s03-06 clips to land on both (their intersection), which honours both texts; B-38 is owed the print mask ("Owed to the bible" below). Kept: both clips apply (their intersection).
2. Long-press time: R7 says Leaflet's 600 ms, but the shipped coarse-pointer resolver holds 500 ms. Settled by owner-answers.json `long_press` ("600 ms everywhere"): the shared resolver holds 600 ms on every pointer, with the table map on or off (S-s03-17); the change is listed among the toggle-off changes (section 1, `/toggle/off_changes`).
3. Touch at-rest ring: the mobile lane's @media (hover:none) ring on .poi-mk is not drawn on the city sheet with the table map on (S-s03-17). Confirm that the chart's printed numbered badges are enough of a cue on touch. (Open.)
4. fog.diff_day_differs needs a second fixture tidings snapshot whose cried_ab is one day later than the first; its file and how the capture loads it belong to /notices (s04) and /fixtures (s12). (Open.)
5. names() class for city names: the bible has no street-name or quarter-name class. Settled: class `arterial` for arterial and street names and `built_grain` for quarter names, both rank 8 (section 9.3; s02 item 6).
6. genCityCanvas gains three additions for slice C: a bare-raster option (no title cartouche, no hearsay mark), a building-mask return and a top-road geometry return, all leaving the seeded draws and the toggle-off raster unchanged. The owner should confirm moving the hearsay disclosure to the city card. Settled: the seeded-plan returns are held (section 19, item 3); the bare-raster option stays.
7. maps-site/data/filigree-city.json (Epēshu's park-void polygons and the arterial polyline in chart px) is new data traced once by hand in slice C; README section 7 names data files filigree-*.json but no tracing tool. Decide whether a tools/filigree-*.js tracer is wanted. (Open.)
8. Cost of the Epēshu chart colour-class pass (2863x3072 image, 512 px tiles in view, run when idle) on a phone has not been measured; s09's frame budget (LoAF p95) may cap the tile rate. (Open.)
9. Fog hash determinism (fog.same_day_equal) assumes one browser engine: Math.exp may differ in the last bits between engines, so the hash is compared within one Chromium run only. (Open.)
10. Pane z-indices pFilCityTone 448, pFilCity 452 and pFilFog 460 are proposals; s01's paint-order mapping and s12's pane list must agree with them. Settled: section 19, item 2.
11. Whether Epēshu's unnamed lesser streets should ever be lettered (DM canon names or minted names under R9) is the owner's call (S-s03-28). (Open.)

**Section 10 (s04)**

1. R12 says each app, the sim included, keeps the last notices snapshot it loaded. Settled: S-s04-31 is built in slice D (section 10.7): a tidings line under the sim's chronicle head, the sim's own keep, and seed readers anchored so `notices=` is never read as a seed.
2. tools/filigree-notices.js (the sample-snapshot generator) is new machinery that README §7 names only as 'a notices sample'; s12's /generators should register it, or the owner names another way to make the sample. Settled: `/generators` lists `tools/filigree-notices.js`.
3. Sample day count: sim_days 400 matches the project's sim smoke and B-37's FOG_DAY_DEFAULT but cries in 1375 A.B., a year past the campaign present 1374 A.B.; a count under 360 keeps it in 1374 but must change B-37's constant with it. Settled by owner-answers.json `tidings_default`: sim_days 400, cried in 1375 A.B. (the 41st of Spring), with FOG_DAY_DEFAULT unchanged.
4. Cross-origin notices= URLs are allowed here (https, CORS, host shown on the list) so the DM can host session files anywhere; the owner may prefer same-origin only. (Open.)
5. The Elder Chart's side-by-side divider is an on-map element while side by side is on; FM8 forbids floating controls. Settled: R14 requires the handle, which is part of the Elder Chart, drawn only while side by side is on; FM8 is owed the exception ("Owed to the bible" below).
6. R18 puts the toggle row in the table drawer's layers list on a coarse pointer, but the shipped drawer is in force only under the PHONE query. Settled: on every coarse-pointer viewport the drawer is in force (`PHONE || (pointer:coarse)`) and the rows live in `#tdLayers` (section 10.5, S-s04-17).
7. The notices sample sits outside data/ against FM12's 'filigree JSON follows the atlas data rule', because the worker's stale-while-revalidate would show a kept copy as current (R12). Settled in this spec (section 10.7); the bible's FM12 is owed the matching exception ("Owed to the bible" below).
8. The paint-stack panes owned by other sections must stay within z 402-469 (or the shipped name panes for names) for this stack order to hold; the integrator should confirm against s02/s06/s11. Settled: section 19, item 2.

**Section 11 (s05)**

1. City names over a chart: day label_ink is only 3.16:1 on the Epēshu chart's wood green (#667755) and 4.42:1 on its grey (#95896c). Settled: a city-sheet name box over chart ground under 4.5:1 is a hard reject in the placement pass, so the name takes its next anchor (section 8.4); no halo.
2. s02 said names take the current theme's --ink, which over a city chart at night is light ink on a day-coloured chart. Settled: a name over a drawn city chart (inside its footprint where overlayOpacity(z) > 0, from z 6.8, and on the city sheet) takes the day label_ink; everywhere else, Epēshu's own name below z 6.8 included, it takes the theme's ink (section 8.2, S-s02-03, S-s05-04).
3. Under a full shore pool or deep relief shade, wet_blue_water, path_brown and notice_red fall below 3:1 by day (about 2.0 to 3.0). The test is stated against the bare ground only. (Open.)
4. s04 called a bandit-held Polygon a 'light hatched wash', but /paint has no such wash. Settled: the Polygon is notice_red hatch strokes only, with no fill or tint (section 10.4, S-s05-10).
5. A spec/s05.md from an earlier run was already on disk and was revised in place. It used label_halo and water_ink, which are now removed or renamed to road_casing because they conflicted with s02 (no halo, one name ink). Any consumer of the old token names needs the new ones; no other section file referred to them. (Open.)

**Section 12 (s06)**

1. The relief bake writes `filigree-relief.png`, `filigree-contours.json` and `maps-site/data/filigree-heights.json`, and the river part adds `tools/filigree-rivers.js`; `/generators` must list all of them. Settled: `/generators` runs `tools/filigree-bake.js` with all three outputs.
2. s12's prose for imhof_F01 says 'slope 5 degrees or more'. A degree has no meaning without a ground scale, so this section defines the threshold as 0.3 m per atlas px. The check command and pass condition match s12's. The integrator should keep one wording. Settled: the slope threshold of 0.3 m per atlas px is the one wording (`/relief/imhof_check_def`).
3. s11 (S-s11-14) asks for a one-sample and a two-sample file for each baked wash. The heightfield is 1.04 atlas px per cell, so relief ships as one 768 px weight image, and the land and ink mask is applied in the browser. (Open.)
4. The day fill relief_shadow (#a8966c) is only slightly cooler than the land (#c2ad7b), so by day the valley shadow reads mostly as darkening. s11 may want a cooler hex that still passes delta E <= 10. (Open.)
5. B-06 gives Sūs Gimīlīn a triangle on a 143 m summit of prominence 1.4 m, hardly a visible top, although the wiki calls these Leponnia's greatest mountains. Its outline also takes in a 316 m flank of the Aura-Hōth mass. minor-regions.geojson spells it 'Sūs Gimilīn'. Settled: recorded as a data fault (section 16, `/prerequisites`) and queued as "Filigree data — Sūs Gimīlīn summit" directly above Filigree 3 (R21), blocking slice B's principal-peak names; until it is checked the spec's reading of section 12 stands. Closed 2026-12-28 as done: `tools/raise-massif.js` bakes Sūs Gimīlīn into the heightfield (1,200 m at 1600.1, 1735.31, prominence 1246.03, the window's highest summit; Aura-Hōth keeps 328.19 m), minor-regions.geojson spells it 'Sūs Gimīlīn', and section 12 and `/relief/principal` name that summit.
6. River R1 breaks for 36.5 atlas px where a capital L is printed. The section bridges it and draws through the letter. The print does not prove it is one river. Settled for the drawing: R1 is drawn through the letter as one line.
7. B-38 clips city contour hills to the chart's own coast. README section 7, row 'city placement', says slice C clips relief to the print mask, never the chart coast. Settled: city contour hills clip to the intersection of the print land mask and the chart's land (section 9.2, section 12, S-s03-06, S-s06-11), as s03 item 1 keeps; window relief clips to the print mask. B-38 is owed the print mask ("Owed to the bible" below).
8. B-44 puts contours under city grain and names under city grain and fog, while the city rule draws contour hills last inside the city_grain step, multiplied, and names ride `pFilName` above the fog. Kept: `/paint_order` holds the gate's B-44 id sequence and the drawn stack follows the pane table (section 4); the bible's B-44 keeps its id sequence and is owed a pane note ("Owed to the bible" below). (Open until the bible is amended.)
9. B-11 says only index contours draw where 5 m spacing is under 3 px. Settled: the filigree draws no hachures; S-s06-10 states B-11's thinning (section 12).
10. B-60 says probe output is never written to a file. The bake calls the probe's functions in-process and writes derived heights (knolls) as map data, as the bible's spot_height reuse ('relief bake heights data file') foresees. Settled: `tools/filigree-bake.js` is B-60's one exception, writing the derived heights (principal, ridge, promoted, knoll) to `maps-site/data/filigree-heights.json`; B-60 is owed it ("Owed to the bible" below).
11. The shade stops with a hard edge at the window's border where that crosses land, west of sheet one among other places. No fade is specified. (Open.)
12. The s06 brief says 'within 3 px of dark ink'. The check measures against river ink, which is stricter, because a random land point lies within 3 px of some dark ink about one time in four. (Open.)
13. The research trace waypoints (q10) were held in a temporary directory. The Job 3 unit must place them again in tools/filigree-rivers.js from the approximate points given here; mouth positions are good only to about 5 to 8 atlas px. (Open.)
14. The sim's peak-sourced rivers and the print-traced rivers.json show two river systems for the same ground. The sim is left unchanged. (Open.)

**Section 13 (s07)**

1. Sayability thresholds and the head/tail word sets are proposals, not DM-ruled. (Open.)
2. Who bakes the instance list (ten ground tests, mint positions, off-print-ink check) that mint-names consumes is not fixed by this section; the units must name it, and structure placement (unnamed) is also unowned here. (Open.)
3. Five cells hold more than one window-run ridge peak; the |pN key is this section's addition to the bible's class|cellId key. Settled: the |pN key stands (section 13); B-09 is owed it ("Owed to the bible" below).
4. The bible says the steading pool is about 147 names; under the proposed filter about 109 stem+ban/ila names pass. Compounds cover the shortfall either way. (Open.)
5. No rule keeps one stem from recurring under different heads within a view (High X, Old X). (Open.)
6. Whether older forms from the etymology links sound right for the Elder Chart is a DM judgement. (Open.)
7. A new data file under maps-site/data may enter the offline manifest and be precached with the toggle off. Settled: keepPack's data filter skips filigree data while the toggle is off, and keeps the Elder Chart's file with it whenever the toggle is on (S-s04-37, `D.keep_off_requests`).

**Section 14 (s08)**

1. The question in force is not written to the hash (s04's key list has none): a reload or shared link keeps the layers= choices but shows the full paint. A shareable question would need a new key owned by s04. (Open.)
2. B-30 says week extends Roads & Waters with halts, shut ways and muster days only. This section also keeps the rust road, river and pooled shore (the plate's own ways and waters) and the Aldorūs shield, and puts away town names, leaving the print and shipped settlement markers to name destinations. Settled by owner-answers.json `week_plate` ("Keep them for orientation"): the plate keeps the rust coast road, the traced river, the pooled shore and the Aldorūs shield. B-30 is owed the matching wording ("Owed to the bible" below).
3. The party's place is taken as the last waystone in party-route.json; no separate current-position field was found or checked in party.json. (Open.)

**Section 15 (s09)**

1. No frame has been timed and no real phone measured: every /perf figure is a proposal to be re-set from the first capture run. (Open.)
2. s12's report format has loaf {p95_ms, max_ms, frames} only; it needs frame_p95_ms and gesture_loafs (toggle off and on) for S-s09-01 and S-s09-10 to be checkable. (Open.)
3. The names-in-view ceilings were reasoned from hex counts, not measured. If the rank pass breaks one, the DM or Job 3 must rule whether to raise it or change ranks. (Open.)
4. s02's collision pass over the whole window's labels and whether it fits in 50 ms per settle on a phone. Closed as moot: the pass runs offline in `tools/filigree-labels.js` (section 8.5); the page only applies the baked placement at each settle (section 15, `/perf/settle_apply`).
5. s02 hides below-threshold features on the live zoom; phone thresholds are per name, so grouping them to stay within 12 opacity targets may need thresholds rounded to shared steps. (Open.)

**Section 16 (s10)**

1. Aldorūs: whether the invented trait note or the anchor's sea record (NE, 77 px) is wrong is left to the data item. The height grid reads below sea level there (h -1.53 m at 1503,1473), which favours the anchor. (Open.)
2. Drāmūz and Hordon/Maeges are each queued twice: a 'Filigree data —' line and Anchor 3. /prerequisites points at the Anchor 3 title, following the README §7 reuse map. Anchor 3's text also tells the central session to drop or check off such inserts. (Open.)
3. rivers.json has no /prerequisites entry: a slice A unit builds it, and an entry with no POLISH title would be inserted as a new 'Filigree data —' line, which would also hold Street 3. (Open.)
4. The build script does not check the four data lines or the five other queued items against their slices; only queue order keeps them. (Open.)
5. The file and format that 'Traced road network' will deliver is not fixed, so the coast-road unit's input path cannot be named yet. (Open.)

**Section 17 (s11)**

1. The shipped Epēshu chart shows no lawn at chart point 6 (Temple of the Ēkromatkar): only its badge on built grain. S-s11-07 therefore seeds voids from points 1, 5 and 8 only; the city section's list of temple lawns (points 5 and 6) should be brought into line, or a lawn added to the chart. Settled: section 19, item 4.
2. Night washes: B-26 (print-sampled) is read as the night-filtered ground plus the day fill's Lab step, not the day fill pushed through the night filter, which would invert lightness. Confirm. Kept as the reading of this spec; owner may confirm.
3. The delta E 10 cap makes the relief shade faint (about 6 L* at full shadow on flat paper) and leaves the six cover fills only a few delta E apart at alpha 0.5. Judge both by eye in slice A; a looser cap or a texture would be an owner decision. (Open.)
4. Country sheet: a 5 atlas px shore band is only about 1 to 2.5 CSS px below z3, so the pooled shore reads faintly there. Should a wider country bake be allowed? (Open.)
5. Above z 6.2 the print fades while the mask still holds wash off its ink, so the coast stroke may show as a pale seam inside the pooled shore on the valley and city sheets. Judge in slice A. (Open.)
6. At night the city tone and city charts stay day-coloured while the washes round them turn to night fills; the seam at the footprint needs an eye check. (Open.)
7. The task's delta E check 'vs the print hue / biome' is read as each fill against the sampled print or chart ground, with the biome setting only the direction of the step. Confirm. (Open.)
8. The offline bake must decode the z5 JPEG tiles. Plain Node has no JPEG decoder, so it needs a headless-browser canvas (as sampleCityMask uses) or another decoder. (Open.)
9. The print's own pale halo round its ink stays partly unwashed in the trial; cosmetic. (Open.)

**Section 18 (s12)**

1. Italic floor: the amended bible (B-29, FM3) and R18 say 12 CSS px for italic too, while the verbatim /capture text says 11. Settled: every phone check expects min_italic_px null or >= 12; the /capture text keeps its clause verbatim as the workflow's fixed wording (sections 18 and 19, item 9), and that text is owed the 12 px clause ("Owed to the workflows' fixed text" below).
2. The bands, the frozen views and the city part must agree on the band middles (G2.13); earlier drafts used other band ends (a country band from 0, a city band to 11.5) and other middles. Settled: section 19, item 1.
3. `net.toggle_off_requests` is defined once, in the verbatim capture contract (a set difference of request URLs); the s04 part had wanted a URL-pattern definition instead. Settled: one definition, the one in `/capture`.
4. The verbatim contract routes CDN globs to --cdn-dir, but Leaflet and three.js are now vendored in the repo. The '**/leaflet@1.9.4/dist/*' route would also catch app-origin files and drop them from net. The checks pass no --cdn-dir. Settled: /capture routes the CDN globs only when --cdn-dir is given and never drops app-origin responses from net; the /capture text keeps its clause verbatim and is owed this one ("Owed to the workflows' fixed text", item 3).
5. The JSON keys printed by `tools/filigree-rivers.js --check` and `tools/filigree-bake.js --check` are set here; the relief part gives the pass conditions. The units that build those tools must print these keys. Settled: `/checks/A` uses these keys.
6. Earlier relief counts (1 principal peak, 32 ridges) predate the amended B-06, which makes Rhoshkhon and Sūs Gimīlīn principal peaks too. Settled: the counts are exact (section 19, item 10).
7. Job 3's G3.C5 reads edge_delta from /paint/pooled_edge/delta_lum, which the s11 fragment in the earlier state does not carry (it has coast.min_dL = 4). If it stays absent, the edge delta is taken as 0. Settled: `/paint/pooled_edge/delta_lum` = 4.
8. No tool is named for the print-ink mask (filigree-ink.png, s02), the coast mask and wash masks (s11), the Elder Chart names file (s04), the coast-road bake or the biome bake. Each needs a tools/filigree-*.js name and a /generators entry, or must be folded into a listed tool. (Open.)
9. filigree-labels.js and filigree-notices.js need a browser, while Job 3's determinism agent is told to start none. S-s12-18 has the tools start their own, on a free port. Job 3 does not say that outputs absent before and after count as equal. (Open.)
10. s09 asks the capture for frame_p95_ms, gesture_loafs and per-profile repeat runs; these stay open. Per-class counts on the phone page are settled: the capture writes `phone.counts` beside the verbatim contract and each slice's `<S>.phone_parity` reads it (section 18). (Open for the frame figures.)
11. The aggregation of the phone block over several views (S-s12-09) is not stated in the capture contract. The slice A phone check runs before names exist, so its name-size conditions pass on null. (Open.)

Also open from the integration: the reference placement could not fit the minted-name boxes of h6, h8 and h19 by z 5.1 at the 6 px gap with guessed name widths; with real minted names the label bake either fits them by 4.7 (`/spacing/desktop_by/3`) or fails and the gap or anchor set is revisited (section 8, open item 5).

**Owed to the bible.** This job writes only the sheet spec, so these density-bible amendments are owed to the next central amendment run; the spec already reads each rule as amended:

1. FM12: add "except Elder Chart tiles, which carry `?e=` and are kept only through keepPack while the Elder Chart is on (R14), and the herald's tidings (notices/*.json), which sit outside data/, are kept by the R12 per-app keep and never in the table pack, except the committed sample notices/sample.json, which the table pack keeps while the toggle is on so the sample still shows offline (owner-answers.json `tidings_default`)"; and read "joins the chart kept for the table" as "joins the chart kept for the table only while the toggle is on (R18), `filigree-elder.json` included whether or not the Elder Chart is on, because the valley sheet draws each ruin hex's old name from it with the Elder Chart off; R14 gates only the Elder Chart's tiles".
2. B-47, amendment (12): drop the Elder Chart exemption; the Elder Chart's names and ink and every tidings sign or stretch are rank 3, so nothing smaller than the one town stands on the country sheet. With it, B-42's sheets lose country (region, valley, city); the per-class table's ranks become `old_survey` 2/3/5, `muster_day` 2/3 and `shut_way` 3 (sheets region, valley, city; forbidden on country); and the Country "Classes present" line drops `shut_way`.
3. B-44: keep the id sequence ("relief, contours, water, rust road, reserves, homestead dots, names and heights, city grain, fog") and add a pane note: "names and heights ride `pFilName` above city grain and fog; on the city sheet the contour hills are multiplied over the grain inside the city grain step; notices above every inked pane (648-649), under `pCityPOI` 650, tooltips and popups".
4. City grain paragraph and B-33: the registered plate, 59.1 chart px per atlas px, cityMaxZ 9.88, tests at z 8, 9 and 9.88, the textile range about z 8.75 to 9.75 (re-measured in slice C).
5. ## Prerequisites and `density-bible.json#prerequisites`: the three "Filigree data —" items are "queued (open)"; replace "are not yet queued" with "are queued directly above Filigree 3 (R21); Drāmūz and Hordon/Maeges close when Anchor 3 is checked"; add a fourth, "Sūs Gimīlīn summit" (geojson spelling 'Sūs Gimilīn', 143 m summit of prominence 1.4 m against canon's greatest mountains, outline over a 316 m Aura-Hōth flank), queued the same way (section 16).
6. B-08: a pre-mint proof exemption for the sheet-one drawing alone (section 6.7).
7. B-43: the loading parenthesis reads "(the hash param notices=<url>, or a local file import; with neither, the device keep, shown as last cried; with none of these and no device keep, the one committed fixed-seed sample)".
8. B-37, the ## City grain paragraph's fog sentence and the fog_wash instance rule: "on the city sheet it lies over paint only (built grain, park voids and water), never over a name or a printed badge", in place of "over built grain only, never over a name" (section 9.5).
9. B-38 and the ## City grain table's contour_hill gap cell: "smoothed, and clipped to land on both counts: the print's land/water mask and the chart's own coast (their intersection)", in place of "clipped to the chart's own coast where the DEM shore disagrees with it" (B-38) and "a clip to the chart coast" (the gap cell) (sections 9.2 and 12).
10. B-30: "which extends the shipped Roads & Waters plate with halts, shut ways and muster days, keeping the rust coast road, the traced river, the pooled shore and the Aldorūs shield for orientation" (owner-answers.json `week_plate`; section 14).
11. FM8: "Chrome: the filigree adds no floating control, except the Elder Chart's side-by-side handle (R14), drawn only while side by side is on" (section 10.2).
12. B-09: "a further window-run peak in the same hex is keyed class|cellId|pN (p2, p3, …) in probe order; the hex's highest cell keeps class|cellId" (section 13).
13. ## Targets: set the band W caravan_halt target to 0 and reword the basis: the Epēshu harbour's sea-lane ends lie inside the capital's 26 atlas px footprint, where the town is the waystation (S-s01-09, R1).
14. sheets.city's forbidden list gains blazed_path, caravan_halt, town_shield, cover_wash and reserve_wash (each class's forbidden_on gains city); sheets.valley's gains built_grain, park_void and arterial outside a painted footprint (their forbidden_on gains valley, per B-54); B-25's "elsewhere it may still be drawn" narrows to "elsewhere on the valley sheet" (section 5, S-s02-20, S-s02-21).
15. B-29: "one ranked, greedy pass in CSS px, baked offline by tools/filigree-labels.js over every lettered instance in the DEM window, once for the fine and once for the coarse profile, with a minimum gap per profile (section 8.4-8.5)", in place of "over the live map container".
16. B-41 and the ## Fiction stack notices sentence: "a start in A.B. days, an end in A.B. days or null (until further word), a place or none (geom null: Tamar's dark hour), and an in-fiction voice" (section 10.7).
17. B-56: reads "overlay lines are knocked out under overlay labels only, except the rust coast road (B-16, unbroken) and the tidings marks, which steer names by crossing cost instead" (section 8.6).
18. B-60: gains "except tools/filigree-bake.js, which calls the probe's functions in-process and writes the derived heights (principal, ridge, promoted, knoll) to maps-site/data/filigree-heights.json" (section 12; s06 item 10).
19. B-33, B-35 and B-36: their seeded-plan clauses are marked held for the owner (B-33's "or the seeded plan", B-35's park primitive for generated plans, B-36's ocher channel over the seeded plans' cream roads), because B-46 gives the city sheet to painted cities only (section 19, item 3; `/city_rule/seeded_plans`).
20. B-35: reads "the temple lawn (chart point 5; point 6 has no lawn)" in place of "the temple lawns" (section 9.2 item 3, section 17 item 1, section 19 item 4).
21. B-09, B-40 and the old_survey instance rule: "dead roads and regrown wood are minted under the mint-only keys `dead_road|cx,cy` and `regrown_wood|cx,cy` (drawn as old_survey)" beside the old name's `old_survey|cellId` key (section 13, `/names/classes`).
22. B-19 and B-47: "on the region sheet the overlay letters a town only where the print leaves it unlettered below z 5; a town the print letters takes its overlay name from z 5, so no town name appears twice below z 5" (owner-answers.json `region_town_names`; section 8.7).
23. B-07: gains "and neither does a block within one block of a principal summit's block (B-06; Chebyshev distance <= 1 on the aligned 2x2-block grid): the principal's own height label stands for that top, and no flank cell prints a region-rank height beside it" after "a block whose highest cell is below 0 m (all sea) promotes nothing", which closes research gap f11 (`research/f11.json`: block 50,48's 326.44 m slope cell, 4.3 atlas px from the 328.19 m Aura-Hōth summit, which B-07 did not address); with it `density-bible.json#ridges` moves the 19 blocks of `/relief/promotion/dropped` out of `promoted_tops` (88 to 69 tops), and B-60, B-49, ## Targets and `#ridges/band_counts` recount (M 1 + 8 = 9, E 2 + 1 = 3; W stays 13 + 7 = 20) (section 12; `amendments/2026-12-29-flank-tops-items.json`).

**Owed to the workflows' fixed text.** The /hook and /capture blocks of section 18 stay verbatim as the workflow gives them; the workflow's text is owed these changes, applied centrally with the bible amendments:

1. /capture: "min_italic_px = the same among italic filigree names (null when none), because the coarse-pointer floor is 12 px for upright and italic names alike (R18, FM3)", in place of "12 px upright and 11 px italic (R2, FM3)" (section 18; section 19, item 9).
2. /hook: "All filigree code lives in one block /* FILIGREE */ … /* /FILIGREE */ in maps-site/index.html, except sw.js's `elder` request rule (S-s04-38), the sim's tidings line and its keep in index.html (R12, S-s04-31), and the named edits to shipped code (setHash, the moveend writer and the two hash clears, S-s04-22; tdControls and the drawer's media rules, S-s04-17; keepPack's data filter, S-s04-37; the coarse-pointer tap resolver's long-press hold, 500 to 600 ms, S-s03-17; the gazetteer loader's skip of invented entries, section 13; the R10 renames)".
3. /capture: "Routes **/leaflet@1.9.4/dist/* and **/three.js/r128/three.min.js to the extracted `npm pack leaflet@1.9.4 three@0.128.0` files only when --cdn-dir is given; app-origin responses (the vendored maps-site/vendor/leaflet@1.9.4/dist/ and vendor/three.js/r128/ files included) are never routed and never dropped from net", in place of the unconditional route (section 18; section 20, s12 item 4).

## 21. Rules (`/rules`)

Every rule, by part. Each carries the bible rules it serves (`from`) and whether a build unit can meet it (`buildable`); its code anchors are in `/rules/*/anchors`.

### Section 7 (s01)

- **S-s01-01** The four sheets are zoom bands over the same ground, with edges at 4.2 (`Z_TIER_C`), 6 (a new filigree constant) and 7.5 (`Z_TIER_D`); 8 is `Z_OPEN_MAX`. The build reads these constants. No edge is computed from fitZoom, `TIER_CEIL`, `relZoom`, the dense-screen flag or the window size, and every screen shows the same edges. (B-46) [from B-46; buildable]
- **S-s01-02** With no lock, the sheet is decided for each ground point in this order: city if z >= 7.5 and the point is inside a painted city's footprint; else valley if z >= 6; else region if z >= 4.2; else country. An edge counts as reached from 0.01 below it, as the atlas's `tierFor` does. At z 7.5 and closer one screen can hold city rules inside the footprint and valley rules around it. (B-46) [from B-46; buildable]
- **S-s01-03** A painted city is a city-anchors.json anchor whose detail-charts.json entry is labelled CITY CHART; inside the DEM window that is Epēshu alone. Its footprint is the box `cityBox` gives its registered plate, about x 1212 to 1260, y 1389 to 1441. A seeded town plan is not a painted city and never turns the sheet into the city sheet. (B-46, B-57) [from B-46, B-57; buildable]
- **S-s01-04** The country sheet has no lower edge: it holds at every zoom from the map floor to 4.2, and no presence decision reads the 2.55 in its band. That number is the whole-chart zoom of a 1280x800 window and serves only as the lower end for the country middle view. The city band's upper end is the plate's own `cityMaxZ` (9.88 for Epēshu as registered), never past `Z_STREET` 11.5. (B-46) [from B-46; buildable]
- **S-s01-05** Against the atlas reveal tiers: A and B (floor to 4.2) are the country sheet, C begins the region sheet at 4.2 and passes to the valley sheet at 6, and D begins the city edge at 7.5. Filigree panes are their own panes: they are named in no `map-tier-*` hide list, `updTier` does not switch them, no filigree code reads a tier class, and they are hidden in chart mode. (B-46, B-27) [from B-46, B-27; buildable]
- **S-s01-06** A sheet edge is a presence threshold. Arrival is decided on the settled zoom (`zoomend`), leaving under an edge hides at once on the live zoom, and after arriving ink eases on opacity over at most 0.25 zoom or 250 ms. Nothing fades in below its edge. (B-28) [from B-28; buildable]
- **S-s01-07** Each sheet answers one question: country, where is the coast, the river, the one town; region, which valley do we commit to; valley, what is around us; city, where are the park, the arterial and the fog. (B-30) [from B-30; buildable]
- **S-s01-08** The shaded slopes, the pooled shore, the river, the rust coast road and the principal peaks arrive on the country sheet and stay on every closer sheet. Names and heights that arrive on the region or valley sheet stay at every closer zoom. The one shield at Aldorūs is drawn on the country, region and valley sheets. (B-06, B-07, B-12, B-13, B-15, B-16, B-19, B-20) [from B-06, B-07, B-12, B-13, B-15, B-16, B-19, B-20; buildable]
- **S-s01-09** Crossing into the city sheet removes no name or height. What the city sheet refuses is kept from vanishing by placement: a reserve wash is kept off every settlement footprint, a caravan halt whose node falls inside a settlement footprint is not drawn on any sheet (the town is the waystation there; Epēshu's harbour landing is such a node), and a minted homestead or structure is never placed inside a painted footprint (the mint takes a land cell of the same hex outside it). For a painted city the footprint each of these avoids is the union of its radius disc and its `cityBox` box (the city sheet's own footprint); Epēshu's reserve W1 is re-cut at bake. (B-07, B-18, B-19, B-21, B-22, B-23) [from B-07, B-18, B-19, B-21, B-22, B-23; buildable]
- **S-s01-10** The filigree never changes `baseOpacity` (1 up to z 6.2, falling to 0.12 at z 8) or `overlayOpacity` (0 up to z 6.8, 1 from z 7.8), and its line work, washes and names ride neither ramp, except the Elder Chart's dead roads and regrown wood, which follow the Elder Chart's tiles at `m × baseOpacity(z)` in fade mode (section 10.2); the Elder Chart's old names ride no ramp. The sheets add no second base and no new raster level to the print. (B-31) [from B-31; buildable]
- **S-s01-11** The filigree's city tone is its own pane, present from the valley entry at z 6.0 and eased like other ink. The shipped `pCityWash` keeps its own `overlayOpacity` crossfade. (B-57) [from B-57; buildable]
- **S-s01-12** Overzoom honesty: the print holds its detail at z 4 and one DEM cell is about 1.04 atlas px. Going closer adds no mark from either source beyond the sheet's own classes: a traced line keeps one course at every zoom, no jitter or finer terrain is made up, and no magnified raster is sharpened and shown as finer survey. (B-31, B-46, B-38) [from B-31, B-46, B-38; buildable]
- **S-s01-13** Above z 6.2 the print fades, so on the valley and city sheets the shore, the river, the rust road and every required name are the filigree's own ink and never rely on the print's stroke or lettering staying legible. (B-13, B-15, B-16, B-19) [from B-13, B-15, B-16, B-19; buildable]
- **S-s01-14** Outside a painted footprint the valley sheet holds at every z >= 6, above 8 included: near a town with a plan the atlas lets the zoom go past `Z_OPEN_MAX`. Nothing is added up there. (B-46) [from B-46; buildable]
- **S-s01-15** With the toggle on and the view centre inside the DEM window, the uncharted grain and the "uncharted at this scale" mark are not shown. With the toggle off, or outside the window, they behave as today. (B-46) [from B-46; buildable]
- **S-s01-16** Sheets exist only inside the DEM window x 1060 to 1860, y 1240 to 2040. Outside it no filigree sheet is drawn and no relief is derived or shaded, at any zoom and under any lock; the print and canon markers still show. (B-03, B-46) [from B-03, B-46; buildable]
- **S-s01-17** Sheet one is the region sheet over the Pēshunor north coast, bbox x 1216 to 1760, y 1376 to 1664. The whole bbox is on screen at `#view=1488,1520,5.10` in a 1280x800 window. (B-55, B-46) [from B-55, B-46; buildable]
- **S-s01-18** Sheet one is painted in this order, bottom first: `relief` (shading only), `water` (pooled shore and traced river), `rust_road`, `reserves`, `names_heights`. The Aldorūs shield is drawn with `names_heights` (`pFilMark` 475); caravan halt marks ride `pFilHalt` 474 in the over group just under it; only the sheet-one drawing keeps the halt diamonds in `layer-names_heights`. It carries no `contours`, `homesteads`, `city_grain` or `fog`. (B-44, B-55, B-12, B-13, B-15, B-16, B-18, B-20, B-24, B-22, B-48) [from B-44, B-55, B-12, B-13, B-15, B-16, B-18, B-20, B-24, B-22, B-48; buildable]
- **S-s01-19** Sheet one letters Aura-Hōth at the sheet's highest summit (1649, 1604), and Epēshu, Sokundo, Kanae, Tamaron, Rhup, Mago, Aldorūs, Rēketis, Āglaz, Pharzeban, Sardil and Perōna. With the sheet in view, all thirteen stand at z 5.1 on a desktop and by z 5.5 at the latest on a coarse pointer; every sheet-one town is print-lettered, so its filigree name is absent below z 5, where the print's lettering is its one name (owner-answers.json `region_town_names`), and Aura-Hōth stands from the whole chart. The print's lettering and rings are left as they are. (B-06, B-19, B-29, B-55, B-56) [from B-06, B-19, B-29, B-55, B-56; buildable]
- **S-s01-20** The DM holds a sheet with the hash pair `sheet=<country|region|valley|city>&at=<place>`, acted on only with the toggle on. `at=` is resolved as a city anchor, else a map marker, else a gazetteer place, with diacritics folded. An unknown sheet sets no lock. An absent or unknown `at=` locks without moving the view, except that a city lock needs a painted city as its place and is otherwise not set. No case raises an error. (B-46) [from B-46; buildable]
- **S-s01-21** A lock keeps the zoom inside the held sheet's band: country from the map floor to 4.2, region 4.2 to 6, valley 6 to 8, city 7.5 to the plate's depth (8 while the view is far from the city). It is re-applied after every place where the atlas resets its zoom limits (`worldCityUpdate`, `refit`, `flyIntoCity`, leaving chart mode). While held, every point follows the held sheet's rules, so a held valley sheet does not turn into the city sheet over Epēshu; a held city sheet still keeps city rules to the footprint, with valley rules around it. Panning stays free. (B-46) [from B-46; buildable]
- **S-s01-22** A locked link opens on its `view=` centre if it has one, with the zoom clamped to the band; else, with no entity key, on the `at=` place at the middle of the band (country 3.375, region 5.1, valley 7, city 8.69). The lock itself opens no card. Removing `sheet=` restores the atlas's own zoom limits. (B-46) [from B-46; buildable]

### Section 8 (s02)

- **S-s02-01** Absolute rank thresholds. Rank 1 at 0, 2 at 3.4 (`Z_TIER_B`), 3 at 4.2 (`Z_TIER_C`), 4 at 4.7, 5 at 6.0, 6 at 6.5, 7 at 7.5 (`Z_TIER_D`), 8 at 8.5, 9 never; read from the constants and the band edges, never from the fit zoom, `TIER_CEIL`, `tierZoom` or a tier class. (B-27, B-46, B-06, B-07; buildable) [from B-27, B-46, B-06, B-07; buildable]
- **S-s02-02** Class ranks. Each class takes the rank of the table in §8.1; a landform's rank 3 or 5 is a lookup in `density-bible.json#ridges`, never a probe run; the Elder Chart's tiles are rank 2 and its old names and ink rank 3 while it is on, the tidings' bandit-held hatch is rank 2 and their signs and stretches rank 3, and a ruin hex's old name is rank 5 with the Elder Chart off; B-61's extra landform labels are rank 8. (B-27, B-60, B-07, B-40, B-61; buildable) [from B-27, B-60, B-07, B-40, B-61; buildable]
- **S-s02-03** One ink, one family, one size step. Names are EB Garamond in the theme's `--ink`, in the shipped faces (upright 400 and 600, italic 400); only 12 and 13 CSS px; landform names italic; letter spacing in em; a name over a drawn city chart (inside its footprint where `overlayOpacity(z) > 0`, from z 6.8, and on the city sheet) uses the day `label_ink`, at night too, and everywhere else, Epēshu's own name below z 6.8 included, the theme's `--ink`. Every size meets the 12 px coarse floor, so a phone draws each name at its desktop size. (B-27, B-29; buildable) [from B-27, B-29; buildable]
- **S-s02-04** Landform blocks and bare heights. A principal peak, ridge or knoll is one block: mark on its own cell, name, and height as a bare whole-metre numeral of the raw decode with no unit; the legend line is "height above the sea"; the principal peak gains its height at 4.2; a block with an empty name is not drawn, so a height never stands alone. (B-06, B-07, B-08; buildable) [from B-06, B-07, B-08; buildable]
- **S-s02-05** Marks and anchors. Marks keep their cells and arrive with their block (triangle, shield, print rings and the six's knoll and homestead dots from their own threshold); text boxes are measured in the live fonts; anchors NE, E, SE, NW, W, SW, N, S at 2 CSS px, town names offset from the print ring, reserve names from the wash centroid. (B-56, B-19, B-24, B-21; buildable) [from B-56, B-19, B-24, B-21; buildable]
- **S-s02-06** The collision pass. One ranked, weighted greedy pass in CSS px over every lettered instance in the window: obstacles first, then placed names in arrival order, then new names by rank, class order, weight and id; an anchor is rejected when its box breaks the profile gap or covers a mark, or on the city sheet covers chart ground where day `label_ink` is under 4.5:1 (chart wood or grey); the first anchor with ink cost <= 0.02 wins, else the free anchor of lowest cost; with none free the name is held back. No randomness. (B-29, B-56; buildable) [from B-29, B-56; buildable]
- **S-s02-07** Steps hold. Steps are integer multiples of 0.05 zoom from the rank threshold to the band end, and every placed pair must stay separated along the same axis at both ends of its step. (B-29; buildable) [from B-29; buildable]
- **S-s02-08** Baked placement. `tools/filigree-labels.js` runs the pass for the fine and the coarse profile in the capture harness's Chromium and writes `maps-site/data/filigree-labels.json` (per instance z.fine, z.coarse and anchor steps); the live page runs no pass, picks the coarse profile when `(pointer: coarse)` and the viewport is narrower or shorter than the desktop reference 1366 x 768 CSS px (the three phone profiles included) and the fine profile otherwise, and shows a name from its z; the bake is byte-for-byte repeatable. (B-27, B-29; buildable) [from B-27, B-29; buildable]
- **S-s02-09** Minimum gap per viewport. Name boxes keep 6 CSS px apart on `desktop_control` and `desktop_retina` and 8 CSS px on `phone_portrait`, `phone_tall` and `phone_landscape`; any other viewport takes 8 (coarse profile) when `(pointer: coarse)` and it is narrower or shorter than the desktop reference 1366 x 768 CSS px, and 6 (fine profile) otherwise; mark clearance 2 CSS px; no count budget. (B-29; buildable) [from B-29; buildable]
- **S-s02-10** Desktop bounds. On a fine pointer a rank 1 name is never held back, and every other name is placed by `desktop_by` of its rank, never later than its class threshold + 0.5 (2: 3.9; 3: 4.7; 4: 5.1; 5: 6.0; 6: 7.0; 8: 9.0; a print-lettered town name, threshold 5: 5.0, §8.7), so every listed ridge and promoted top in a region view is placed by the region gate zoom and every six is complete at the valley entry. (B-29, B-49, B-06; buildable) [from B-29, B-49, B-06; buildable]
- **S-s02-11** Held back, never dropped. On a coarse pointer every name arrives by min(its class threshold + 0.5, its sheet's band end) (2: 3.9; 3: 4.7; 4: 5.2; 5: 6.5; 6: 7.0; 8: 9.0; a print-lettered town name, threshold 5: 5.5, §8.7), taking at the bound any anchor that meets nothing at gap 0; no class the desktop shows on a sheet is missing there on a phone, and the fine profile is never removed, delayed or shrunk by the coarse one. (B-29, B-49; buildable) [from B-29, B-49; buildable]
- **S-s02-12** Once arrived, kept. A placed name is placed first at every later step with its previous anchor tried first; it is never dropped, generalised, shrunk or replaced by a pin at a closer zoom; its mark never moves; a forced overlap is a bake error. (B-07, B-06, B-10, B-27; buildable) [from B-07, B-06, B-10, B-27; buildable]
- **S-s02-13** Appear effect. Presence is decided on the settled zoom; a feature above the live zoom hides at once and leaves the DOM at the next settle; arrivals ease on CSS opacity only, 200 ms ease-out (ceiling 0.25 zoom or 250 ms), each name starting 50 ms after its own ink and ending by 250 ms; nothing eases mid-gesture; instant under reduced motion; the filigree's city tone uses the same ease. (B-28, B-57; buildable) [from B-28, B-57; buildable]
- **S-s02-14** Selective masking. Overlay names carry no halo; contour hair, form lines, blazed paths, overlay rivers and forks and the fog are erased under each name box + 2 CSS px; relief, cover, reserve wash and city tone drop to 40 percent there; the rust road, marks, the shield, tidings marks, built grain and the print are never knocked out. (B-56, B-37, B-16, B-31; buildable) [from B-56, B-37, B-16, B-31; buildable]
- **S-s02-15** The print's lettering. The print's lettering and rings are never moved, masked or knocked out; an overlay name on printed ink moves along its anchors while its mark stays; the ink mask (grey < 90 on the modern z5 tiles, one bit per atlas px over the window) is an offline input of the bake only; printed ink steers and never holds a name back. (B-56, B-31; buildable) [from B-56, B-31; buildable]
- **S-s02-16** Shipped labels. With the filigree on, the filigree letters a town the print letters (every sheet-one town among them) only from z 5, and a town the print leaves unlettered from 4.2, so below z 5 no town name appears twice (owner-answers.json `region_town_names`); it hides the shipped `.mk .lbl` of the towns it letters only (glyph, tap and card unchanged); every other shipped label the Contents plates can show in the window is an obstacle. (B-19; buildable) [from B-19; buildable]
- **S-s02-17** The one shield. Only Aldorūs carries the overlay shield, a rank 1 mark from the whole chart down that enters the pass as an obstacle and carries no lettering; Kanae, Sokundo and every other ring get none on any sheet; the print's double rings and rings are untouched. (B-20; buildable) [from B-20; buildable]
- **S-s02-18** Country lists. Country must: principal_peak, relief_shade, coast_edge, river_line, road_rust, town_shield, and while their layers are on old_survey (its tiles only) and muster_day (the bandit-held hatch only); every other class, shut_way included, is forbidden, so nothing smaller than the one town stands there. (B-06, B-12, B-13, B-15, B-16, B-20, B-30, B-31, B-46, B-47, B-22, B-10, B-40, B-41, B-42; buildable) [from B-06, B-12, B-13, B-15, B-16, B-20, B-30, B-31, B-46, B-47, B-22, B-10, B-40, B-41, B-42; buildable]
- **S-s02-19** Region lists. Region must: the country's classes plus spot_height, landform_name, caravan_halt, town_name and reserve_wash; forbidden: contour_hair, river_fork, blazed_path, homestead, structure, cover_wash, city_tone, fog_wash, built_grain, park_void, arterial, block_label, rest_pin. (B-06, B-07, B-08, B-12, B-13, B-15, B-16, B-18, B-19, B-20, B-24, B-30, B-55, B-48, B-22, B-52, B-53, B-10; buildable) [from B-06, B-07, B-08, B-12, B-13, B-15, B-16, B-18, B-19, B-20, B-24, B-30, B-55, B-48, B-22, B-52, B-53, B-10; buildable]
- **S-s02-20** Valley lists. Valley must: the region's classes plus contour_hair, river_fork, blazed_path, homestead, structure, cover_wash, city_tone, fog_wash, and old_survey at a ruin hex whatever the toggle; forbidden: built_grain, park_void, arterial, block_label, rest_pin. (B-05, B-07, B-11, B-13, B-14, B-15, B-16, B-17, B-20, B-21, B-23, B-25, B-30, B-37, B-57, B-40, B-54, B-52, B-53, B-10; buildable) [from B-05, B-07, B-11, B-13, B-14, B-15, B-16, B-17, B-20, B-21, B-23, B-25, B-30, B-37, B-57, B-40, B-54, B-52, B-53, B-10; buildable]
- **S-s02-21** City lists. City must: principal_peak, spot_height, landform_name, contour_hair (contour hills), relief_shade, coast_edge (shore and park edge), river_line, river_fork, road_rust, town_name, city_tone, built_grain, park_void, arterial, fog_wash; forbidden: blazed_path, caravan_halt, town_shield, homestead, structure, cover_wash, reserve_wash, block_label, rest_pin. (B-33, B-35, B-36, B-37, B-38, B-11, B-57, B-15, B-26, B-31, B-34, B-39, B-22, B-10, B-61; buildable) [from B-33, B-35, B-36, B-37, B-38, B-11, B-57, B-15, B-26, B-31, B-34, B-39, B-22, B-10, B-61; buildable]
- **S-s02-22** Toggled layers. The Elder Chart (old_survey) and the herald's tidings (muster_day, shut_way) are must while the reader has them on (`when`) on every sheet their rank reaches: the Elder Chart's tiles and the bandit-held hatch from rank 2, its old names and ink and every tidings sign or stretch from rank 3 (so shut_way is refused on the country sheet); inside a painted footprint on the city sheet the tidings draw no Point sign. They go through the same pass and appear effect; with them off they draw nothing except the ruin hex's old name on the valley sheet. (B-40, B-41, B-42, B-47; buildable) [from B-40, B-41, B-42, B-47; buildable]
- **S-s02-23** Checks. Gate captures read `labels.overlaps = 0`, empty `appear.violations` and `appear.below_minzoom_visible`, every must class present and no forbidden one; at 390 x 664 DPR 3 and 844 x 340 `phone.overlaps = 0`, `phone.hscroll` false, upright and italic names >= 12 px (R18, FM3), and `phone.wrong_taps = 0`; class parity at each class's threshold + 0.5 or the band end is gated on both phone profiles through `phone.counts` (each slice's `<S>.phone_parity`); the bake reports no failure and meets the Rēketis-Āglaz fixture. (B-28, B-29, B-49; buildable) [from B-28, B-29, B-49; buildable]

### Section 9 (s03)

- **S-s03-01** The city sheet is z >= 7.5 (`Z_TIER_D`) inside a painted city's footprint as `cityBox` gives it, up to the city's own `cityMaxZ` (Epēshu 9.88); its question is "where are the park, the arterial and the fog?". Its edges are absolute zooms, never read from fitZoom, TIER_CEIL, the tier classes or the pointer's zoom step. (from B-30, B-46; buildable) [from B-30, B-46; buildable]
- **S-s03-02** City tone: one print-hue wash over the footprint box, the `washMake` tone sampled from the print's land hue, fill `/paint/wash_hex/city_tone`, in the filigree's own pane `pFilCityTone` (448) from the settled z 6.0, eased; on the valley sheet the painted city reads as this tone only, on the city sheet it lies under everything else; never a palette colour, never a label; the shipped `pCityWash` keeps its `overlayOpacity` crossfade. (from B-57, B-26; buildable) [from B-57, B-26; buildable]
- **S-s03-03** Built grain is the filigree's own layer in `pFilCity` (452), rose-brown (`rose_brown_block`), present from the settled z 7.5 and eased, never a recolour of the chart image: on Epēshu the chart's built fill used as a mask (a colour-class pass over the already loaded chart image, in 512 chart px tiles in view, when idle, no new request); the seeded-plan counterpart (a building mask returned by `genCityCanvas`) is held, because a seeded plan never reaches the city sheet (S-s01-03). It reads as tone near z 7.5, a textile between about z 8.75 and 9.75 (re-derived for the registered plate; re-measured in slice C) and structure deeper, checked at z 8, 9 and the deepest zoom; built hue stays below arterial hue; never from labels. (from B-33, B-26; buildable) [from B-33, B-26; buildable]
- **S-s03-04** Park voids are green voids with no built grain, edged by the pooled-edge pass and never by an added stroke (the chart's own outline stays): on Epēshu the connected green regions holding chart points 8, 1 and 5, traced once in chart px into `maps-site/data/filigree-city.json`; the seeded-plan void primitive (`mulberry32(xmur3("park_void|" + cityName)())`, town 1, capital 2, village and ruin 0) is held with the other seeded-plan clauses. (from B-35, B-15; buildable) [from B-35, B-15; buildable]
- **S-s03-05** The top road class through the city is stroked in `ocher_arterial` on top of the width ranking as a new colour channel, a little narrower than the bar it rides and never under 1.5 CSS px: on Epēshu a traced chart-px polyline of the Road That Walks with the Sun through the Forum (points 7 and 15) in `filigree-city.json`, placed through `cityBox`; the seeded-plan counterpart (the widest road tier, as geometry from `genCityCanvas`) is held with the other seeded-plan clauses. (from B-36, B-26; buildable) [from B-36, B-26; buildable]
- **S-s03-06** Contour hills are s06's 5 m contour hair (2.5 m form lines under 40 m hex relief) where the heightfield puts the high ground, smoothed; inside a painted footprint they are drawn in `pFilCity` from z 6.0, multiplied so the grain reads through; they are clipped to land on both the print's land/water mask and the chart's own coast. (from B-38, B-11; buildable) [from B-38, B-11; buildable]
- **S-s03-07** Inside the city_grain step the order is city tone, built grain, park voids, ocher arterial, contour hills; the fog follows; every name lies above the fog. The print and the chart stay the ground, never de-lettered or edited; paint never carries a name. (from B-31, B-33; buildable) [from B-31, B-33; buildable]
- **S-s03-08** Every city-sheet layer is absent below its threshold (its features removed from the document, not left at opacity 0); presence is decided on the settled zoom, a layer hides at once when the live zoom drops below its threshold, and on arrival it eases on opacity over at most 0.25 zoom or 250 ms (instant under reduced motion). (from B-28, B-27; buildable) [from B-28, B-27; buildable]
- **S-s03-09** No homestead dot or name and no structure mark is drawn inside a painted footprint on the city sheet. (from B-22; buildable) [from B-22; buildable]
- **S-s03-10** No block, house, lane or yard carries a label at any zoom; `block_label` is never instantiated. (from B-34; buildable) [from B-34; buildable]
- **S-s03-11** Arterial, street and quarter names are rank 8 and arrive at z 8.5, one whole zoom level above the city entry and after their rank-7 ink (7.5); below it none is drawn or counted; once arrived none is dropped, shrunk or replaced by a pin deeper in. (from B-34, B-27, B-28; buildable) [from B-34, B-27, B-28; buildable]
- **S-s03-12** City names come only from data: the arterial's name in the chart's spelling, Epēshu's quarter names at chart points 2, 3, 4, 11, 12, 13 and 16, street names only where data names a street (none minted in this job); every other point of interest, the Fairy Arch included, is not lettered. Mount Mastery (17) names the anchor hex's top at its highest cell and Bangeph Rock (18) is an additional landform label at its display position; neither is a pin. `names()` reports city names with rank 8 and class `arterial` (roads) or `built_grain` (quarters); Bangeph Rock, B-61's additional landform label, is also rank 8 and reports `class: 'landform_name'`; no other name is rank 8. (from B-34, B-09, B-10, B-61; buildable) [from B-34, B-09, B-10, B-61; buildable]
- **S-s03-13** City names use s02's one ink and face family, its greedy pass and its per-viewport gap; an arterial name runs upright and letter-spaced along its line once per screen length; a quarter name tries its anchors in placement order until its box clears a 13 CSS px disc round the printed badge, while its point stays on the chart point; no city name is below 12 CSS px on a coarse pointer, italic included. (from B-56, B-29, B-27; buildable) [from B-56, B-29, B-27; buildable]
- **S-s03-14** Label cap: at most 24 names, at most 8 of them rank 8, in any 1280 x 800 desktop view on the city sheet (V6 worst case 20); the cap is met by placement data, never by removing an arrived name. (from B-29, B-19, B-27; buildable) [from B-29, B-19, B-27; buildable]
- **S-s03-15** On a smaller viewport there is no count budget: the 8 CSS px gap of s02 is the only phone limit; a held name arrives by its class threshold + 0.5 or the band end (city names by z 9.0); names on screen keep their places when zooming in; the desktop is never thinned, and the 24-name desktop cap (S-s03-14) is checked on the placement data. [from B-29; buildable]
- **S-s03-16** Nothing is drawn at rest on the city sheet: the filigree adds no pin, roundel, icon, badge, cartouche or floating control; printed chart badges are the chart's legend and are not counted; at V6 `pins_at_rest` = 0 and `controls_at_rest` = 0 on the desktop and phone_portrait pages. (from B-39, B-30; buildable) [from B-39, B-30; buildable]
- **S-s03-17** Epēshu's halos stay in `pCityPOI`, invisible at rest on every pointer (border, background, text and shadow at alpha 0; never faded or tier-hidden): on a fine pointer hover reveals ring and name and a click opens the card, as today; with the table map on and on the city sheet, a touch screen draws no at-rest ring, a tap on a halo's footprint reveals its ring and opens its card (the ring clearing when the card closes), and a 600 ms long-press shows its name without a card; with the table map off the atlas keeps today's ring; the shared tap resolver's long-press hold is 600 ms on every pointer with the table map on or off, today's 500 ms becoming 600 ms (owner-answers.json `long_press`). (from B-39, B-10; buildable) [from B-39, B-10; buildable]
- **S-s03-18** Cursor-growing census pins stay suppressed inside the footprint on the city sheet (the shipped tier-D fade and icon hiding from z 7.5); the filigree never re-enables them and nothing it adds depends on hover or cursor growth. (from B-39; buildable) [from B-39; buildable]
- **S-s03-19** Taps on every sheet go through the atlas's one tap resolver: a glyph keeps its drawn size; a hit pad of exactly 44 CSS px on a coarse pointer (up to 44 on a fine one) never decides; one drawn glyph centre within 22 CSS px opens its card, two or more open the chooser nearest first, none opens no card and leaves the tap to the map; faded or tier-hidden glyphs never take a tap; a halo registers as a drawn glyph. (from B-39; buildable) [from B-39; buildable]
- **S-s03-20** With the table map on, a seeded plan is drawn bare (the same plan without its baked title cartouche and hearsay mark) and the hearsay provenance line moves to the city's card. (from B-39; buildable) [from B-39; buildable]
- **S-s03-21** Deep links still land: `#chart=Epēshu&poi=<n>` flies in and opens that card with its halo revealed; a `#view=x,y,z&filigree=1` link at a city-sheet zoom lands on the city sheet with nothing at rest. (from B-30, B-39; buildable) [from B-30, B-39; buildable]
- **S-s03-22** Fog is seeded per fog cell by `mulberry32(xmur3("fog_wash|" + cellId + "|" + snapshotDay)())`, cellId = "cx,cy", snapshotDay = cried_ab - 494280 of the tidings snapshot in force, else `FOG_DAY_DEFAULT` = 400; the fog never triggers a tidings fetch and is redrawn when tidings load; no sim change, no new weather state, no Date, performance.now or Math.random in fog code. (from B-37, B-43; buildable) [from B-37, B-43; buildable]
- **S-s03-23** Fog shape: cells whose centre lies within 3 x footprint radius + 16 atlas px of the anchor (Epēshu 94); per cell a density d then three Gaussian banks (radius 10 + 14 x draw, sigma radius / 2) joined by soft union with weight 0.45 + 0.55 d, so presence never depends on the day; place weight 1.0 over water, 0.8 on land outside the footprint, 0.55 inside it, 0.3 in the built core (0.6 x footprint radius). (from B-37; buildable) [from B-37; buildable]
- **S-s03-24** Fog is rank 5: absent below z 6.0, 0.32 from the settled z 6.0 (eased in), 0.32 to z 7.5, thinning linearly to 0.12 at z 9.3, 0.12 deeper (about 0.19 at V6); the strength is the overlay element's opacity on the live zoom event, the pane staying at opacity 1. (from B-37, B-28; buildable) [from B-37, B-28; buildable]
- **S-s03-25** Fog sits in its own non-interactive pane `pFilFog` (460), above `pCity` and `pFilCity` and below every name pane, mark pane and `pCityPOI`; its alpha is zero over dark ink (luminance < 0.35, grown 1 atlas px) of the print and of the chart, so it never veils a name, a printed badge or the print's lettering; its fill is `/paint/wash_hex/fog`; it is one locally computed image overlay at 2 raster px per atlas px, independent of device pixel ratio, with no network request. (from B-37, B-26, B-31, B-56; buildable) [from B-37, B-26, B-31, B-56; buildable]
- **S-s03-26** At V6: `fog.opacity` > 0, `fog.same_day_equal` true and `fog.diff_day_differs` true, read from SHA-256 of the fog raster's RGBA as section 9.8 defines. (from B-37; buildable) [from B-37; buildable]
- **S-s03-27** At V6: `city.block_labels` = 0, `city.street_names_below` = 0 (rank-8 names at z 8.25), `city.street_names_above` > 0 and `city.label_count` <= 24, as section 9.8 defines each read. (from B-34, B-39, B-29; buildable) [from B-34, B-39, B-29; buildable]
- **S-s03-28** Whether Epēshu's unnamed lesser streets should ever be lettered (canon names from the DM or minted names) is the owner's call; until then none are. (from none; not buildable) [from none; not buildable]

### Section 10 (s04)

- **S-s04-01** The overlay ids are, in this fixed order, `old_survey, structures, caravan_halts, blazed_paths, muster_days, shut_ways`, each bound to one bible class (`old_survey`, `structure`, `caravan_halt`, `blazed_path`, `muster_day`, `shut_way`) and to the row label, group, host, z, sheets and default of the section 10.1 table. `ATLAS.filigree.count` reports them under those class ids. [from B-17, B-18, B-23, B-40, B-41, B-42; buildable]
- **S-s04-02** Stack order: the Elder Chart is a second tile layer in `tilePane` at `zIndex` 0 under the live base (`zIndex` 1) and its dead roads and regrown wood sit in `pFilElderInk` 401, its old names in `pFilName` 476; the over group sits at `pFilPath` 470 < `pFilStruct` 472 < `pFilHalt` 474 (structure marks under the halts and over the ways); the herald's tidings sit at `pFilMuster` 648 < `pFilShut` 649, above every inked pane, with only `pCityPOI`, tooltips and popups higher. [from B-23, B-40, B-41, B-42, B-44; buildable]
- **S-s04-03** A filigree pane exists only while its layer is on, the toggle is on, and the view is inside one of its sheets' bands; otherwise its element is removed from the DOM, never left at opacity 0. [from B-40, B-41, B-42; buildable]
- **S-s04-04** The Elder Chart is its own `makeBase` instance of `tiles-imperial/` or `tiles-war/` (with `?e=<TILES_V>`, never the live base's `?t=`, so the atlas worker never keeps one by itself) chosen by `old_survey@era` (default imperial); it is added only while its row is checked with the toggle on, is never prefetched, is not added when its era equals the live era, and leaves and returns with the live base. [from B-40; buildable]
- **S-s04-05** Fade mode: with `m` the old_survey opacity (default 0.5) and `b = baseOpacity(z)`, the live base takes `b × (1 − m)` and the Elder Chart `b`, both set in `worldOpacityUpdate` on the live zoom event and by `setEra` while the Elder Chart is visible. [from B-40; buildable]
- **S-s04-06** Side by side: `compare=c` with `0 < c < 1` clips the live base's tile container (CSS `clip-path`, recomputed on move, zoom and resize) so the strip left of `c × width` shows the Elder Chart; out-of-range or absent `compare` means fade mode and is dropped on the next write. [from B-40; buildable]
- **S-s04-07** The side-by-side divider is drawn only while side by side is on, has a hit area at least 44 CSS px wide on every pointer, moves only by its own handle (pointer capture; a map drag never moves it and a handle drag never pans), is a keyboard `role="slider"` labelled "Where the elder days end" stepping 0.05 within 0.05-0.95, and writes `compare` on pointerup or key step only. [from B-40; buildable]
- **S-s04-08** The Elder Chart's ink (old names, dead roads, regrown wood) comes from `maps-site/data/filigree-elder.json`, names canon first else minted through s07 (`prov: "invented"`, each one a record of `filigree-names.json` and a line of `names-for-owner.md`), and draws only while the Elder Chart is visible (except each ruin hex's old name, which the valley sheet draws from that file in `pFilName` with the Elder Chart off, fetching no Elder Chart tile); dead roads and regrown wood draw in `pFilElderInk` at pane opacity `m × b` in fade mode, clipped to the Elder Chart's side in side by side; old names draw in `pFilName` at the full opacity of label_ink (FM11's 4.5:1 in both themes), never multiplied by `m` or `b`: the Elder Chart row and the side-by-side strip decide whether one shows (in side by side only while its point lies on the Elder Chart's side), `m` fades only the tiles and the `pFilElderInk` ink, and an arrived old name is never faded by a closer zoom. [from B-40; buildable]
- **S-s04-09** `keepPack` adds the Elder Chart's era tiles (under their `?t=` addresses) only when the Elder Chart is visible at the press of "Keep this chart for the table" (`filigree-elder.json` is kept with the other filigree data whenever the toggle is on, for the ruin hexes' old names); otherwise none of its tiles is kept, and viewing it without Keep leaves no `tiles-imperial/` or `tiles-war/` entry in any cache while the live era is modern (`D.elder_not_kept`). [from B-40; buildable]
- **S-s04-10** Pulling the Elder Chart, changing its era or mix, or swapping the tidings needs no redraw: only the Elder Chart layer, its ink pane, the base opacity and the two notice layer groups change; the live base layer instance and every other pane keep their DOM nodes, and the page does not reload (capture `stack.node_identity_kept` true, `stack.reload` false). [from B-40, B-41, B-42; buildable]
- **S-s04-11** Wells, folds and shrines, caravan halts and blazed paths are registered here (row, pane, default visible, band presence: structures and blazed paths on the valley sheet, caravan halts on the region and valley sheets); their features are drawn by their own rules' units, and the structure and halt panes join the tap resolver's `KIND` table with a hit pad of exactly 44 CSS px on a coarse pointer that never decides a tap. [from B-17, B-18, B-23; buildable]
- **S-s04-12** Muster days and shut ways ride on top and swap between sessions: a new snapshot clears and refills only their two layer groups; no notice is ever baked into a tile, relief or other layer. [from B-41, B-42, B-43; buildable]
- **S-s04-13** Notice marks: a Point is a sign at the place, a LineString the stretch (barred for shut ways), a Polygon hatch strokes in `notice_red` with no fill or tint; inside a painted footprint on the city sheet no Point sign is drawn (its notice is in the list and the city's card; inside the footprint such a notice is reached from its line in the tidings list, or from the city card when a drawn glyph of the city (a halo or marker) is the one glyph within 22 CSS px of the tap); a shut way's detour is a fine solid line, never dotted; every mark opens its card on click or tap through the tap resolver (`pFilMuster: 'muster day'`, `pFilShut: 'shut way'`, 22 CSS px rule, 44 CSS px coarse hit pad), with kind, place, voice, text and days; nothing is hover-only and every `:hover` style sits inside `@media (hover:hover)`. [from B-41, B-42; buildable]
- **S-s04-14** The tidings list under "The herald's tidings" shows one line per drawn notice plus the notices with no place, headed "Cried the <day>, <year> A.B." for a current snapshot, "last cried, <n> A.B." for a kept one, and "No tidings have been cried." when nothing is loaded; a notice draws when `end_ab` is null or `end_ab >= cried_ab`. [from B-41, B-42, B-43; buildable]
- **S-s04-15** The toggle is the hash key `filigree` and the layers-list row "❦ The table map"; the child rows (" ◫ The Elder Chart", " ▪ Wells, folds and shrines", " ◇ Caravan halts", " ⟋ Blazed paths", " The herald's tidings" with " ⚐ Muster days", " ⊘ Shut ways", " Post tidings from a file") exist only while it is on. [from B-30; buildable]
- **S-s04-16** The default is `FIL_DEFAULT = {fine:false, coarse:false}`, chosen once per load by `(pointer:coarse)`; `filigree=1` turns the table map on while the default is off, `filigree=0` turns it off once a default is on, and the key is written only when the state differs from the device default. The owner flips the default after Job 4 passes, fine pointers first if he chooses; coarse pointers flip only after Job 4's phone checks pass at 390x664 portrait, DPR 3 (no label overlap, no horizontal scroll, no name under 12 CSS px, no wrong-card tap). [from B-30; buildable]
- **S-s04-17** On every coarse-pointer viewport the table drawer is in force: `tdControls` and the drawer's media rules take `PHONE || (pointer:coarse)` wherever they read `PHONE`, so the layers control, the toggle row and its children live in `#tdLayers` whether the toggle is on or off; each filigree row, heading, button, switch and slider there is at least 44 CSS px tall (`/toggle/coarse_row_min_height_px` = 44); the toggle adds no floating control. [from B-30; buildable]
- **S-s04-18** Sparse = the same view with the toggle off, checked by DOM: no `pFil*` pane (only the twenty pre-filigree panes), no `fil-` element, no Elder Chart layer, no divider, `ATLAS.filigree.on` false, `sparse(true)` true and every `count` value 0; and zero filigree requests by the capture's one metric, `net.toggle_off_requests` = 0, because filigree data, the relief bake, the notices file and Elder Chart tiles load lazily on the first switch on and never in the start-up `Promise.all`. [from B-30, B-31; buildable]
- **S-s04-19** With the toggle off, search, `#place`, `#journey`, `#chart`, `#company` and `#faction` behave as today and none turns the toggle on; question cards write their layer choices through the composer and never turn the toggle on. [from B-30; buildable]
- **S-s04-20** Hash keys and order: the entity key or `view`, then `filigree`, `sheet`, `at`, `era`, `layers`, `compare`, `notices`, each only when not default, then unknown keys verbatim in their original order; every key but `filigree` is read and written only with the toggle on and stays dormant (kept, never acted on) while it is off. `setEra` and the era radio write no hash with the toggle off; with it on, the radio's change writes `era` through the composer, and turning the toggle on writes `era` from `curBase`, never from a dormant value. [from B-40, B-41, B-42; buildable]
- **S-s04-21** The `layers` value follows the grammar of section 10.6: a tolerant reader that drops bad items or attributes silently, and a canonical writer (fixed id order, only non-default items, each as `id[@k=v…],<t|f>,<op>`, attributes sorted, op with at most two decimals) such that `write(parse(write(s))) === write(s)` (capture `stack.roundtrip_equal`). [from B-40; buildable]
- **S-s04-22** The moveend writer keeps trailing params: a hash with no entity key (including a state-only hash such as `#filigree=1`) is a view hash whose `view` part alone is rewritten; `setHash` appends the composer's tail to every write; the journey's and the panel's hash clears keep the tail; writes stay `replaceState` (capture `stack.moveend_keeps_params` true). [from B-40; buildable]
- **S-s04-23** `handleHash` runs the state pass first, on load and on every `hashchange`, then its entity precedence unchanged; the state pass reads its keys anchored on `(^|&)key=`, rewrites a non-canonical `layers` value to canonical form with `replaceState` before the precedence reads the hash, and applies keys as a diff; no new key name contains a shipped key name and `notices` values are URI-encoded. [from B-40; buildable]
- **S-s04-24** The notices file is `{schema:"annals-notices/1", date, made, seed, sim_days, cried_ab, notices}`; each notice has the required `{id, kind, voice, start_ab, end_ab, geom}` and the optional `place`, `text`, `way`, `detour` of the section 10.7 table; `kind` decides the layer by the kind table; a shut way names the way, the shut stretch and the detour. [from B-41, B-42; buildable]
- **S-s04-25** Dates are integer A.B. days, `(year − 1) × 360 + day of year`, so sim day `d` is `494280 + d`; cards print them as the sim's `dateStr` does. [from B-41, B-42; buildable]
- **S-s04-26** Notices are untrusted data: at most 256 KB, `JSON.parse` only, each notice checked alone and dropped if bad, at most 200 kept, coordinates finite and inside 0..4390 × 0..2188, strings capped and set only through `textContent`, no console output. [from B-41, B-42, B-43; buildable]
- **S-s04-27** Notices load outside the release: `notices=<url>` (https or same-origin, `cache:'no-cache'`, CORS for cross-origin with "cried from <host>"), `notices=kept`, the "Post tidings from a file" import, or with no key and no device keep the committed `maps-site/notices/sample.json`, outside `data/` and with no `?t=` so the atlas worker never answers it (a stated exception to FM12); with no key and a device keep, the keep, read as `notices=kept` and marked last cried, with no fetch of the sample and no overwrite of the keep; nothing is fetched until the toggle is on and Muster days or Shut ways is visible. [from B-41, B-42, B-43; buildable]
- **S-s04-28** Every load that passes the checks replaces this app's device keep: the Cache API cache `filigree-notices` (never an `atlas-` name), key `<page directory>notices-kept.json`, in a secure context, else `localStorage` key `filigree-notices-kept:<page directory>` (atlas `filigree-notices-kept:/maps-site/`, sim `filigree-notices-kept:/`), so neither app overwrites the other's keep; showing the keep with no key is not a load and never overwrites it; the keep is not part of the table pack. [from B-41, B-42, B-43; buildable]
- **S-s04-29** A snapshot is current only when loaded in this page from its source; when a load fails the kept snapshot is shown and reads `last cried, <n> A.B.` with `n` the year of its own `cried_ab`; a kept snapshot is never shown as current, and no tidings date is read from the device clock. [from B-41, B-42, B-43; buildable]
- **S-s04-30** The committed sample is made only from seed `epeshu` and `sim_days` 400 by `tools/filigree-notices.js`, mapping the sim's Pebros camp line, `W.banditCamps`, `W.dragon`, the `plagueFlag` and `hungerFlag` of settlements, and "The Muster Ground" plans through the B-50 transform (inside the DEM window only), plus canon's daily dark hour; it never calls `ANNALS.fate()` or reads the wall clock, and is committed only at a version cut. [from B-41, B-42, B-50; buildable]
- **S-s04-31** The sim (`index.html`) loads tidings from its own hash key `notices=<url>` (the atlas's fetch rules and checks) or a "Post tidings from a file" import, keeps the last snapshot that passed under its own key (Cache API `filigree-notices`, key `<sim directory>notices-kept.json`, else `localStorage` `filigree-notices-kept:/`), and shows it in one tidings line under `#chronHead`, a kept one as "last cried, <n> A.B." with the snapshot's own date, never as current and never from the device clock; nothing is drawn on the sim map; its two seed readers are anchored to `(^#|&)s=` so `notices=` is never read as a seed, and world generation is untouched (R12, "each app"; a slice D unit). [from B-43; buildable]
- **S-s04-32** Player-facing words: the Elder Chart (never "old survey"), Wells, folds and shrines, Caravan halts, Blazed paths, Muster days, Shut ways, the herald's tidings (never "notices"); `old_survey`, `notices`, `tiles-imperial/` and `tiles-war/` stay internal names. [from B-40, B-45; buildable]
- **S-s04-33** The snapshot in force is the current load, else the device keep (whether or not a tidings row is visible), else none; the tidings module exposes its `cried_ab` (or null) to the fog, which takes `snapshotDay = cried_ab − 494280` or `FOG_DAY_DEFAULT = 400` when none is in force; reading it never fetches, never loads the sample and never turns a tidings row on. [from B-37, B-43; buildable]
- **S-s04-34** The Aldorūs shield is drawn by its own section from the country sheet down and is never part of the `caravan_halts` layer: unchecking Caravan halts removes halt marks and halt names only. [from B-18, B-20; buildable]
- **S-s04-35** The Elder Chart's old names, dead roads and regrown wood are rank 3 and arrive at the region entry (4.2), never on the country sheet, where only its rank-2 tiles show (B-47); the names join s02's one placement pass; they never move or knock out the print's lettering or rings, offset along their placement order where their point sits on printed ink, and the Elder Chart's dead roads and regrown wood are knocked out under overlay labels only. [from B-40, B-47, B-56; buildable]
- **S-s04-36** Over a painted city at the city band the overlays draw nothing at rest: structures, blazed paths and caravan halts are absent there by band, the tidings draw only while the reader has their row on (default off) and inside a painted footprint only as line or hatch ink, never a Point sign, and the divider exists only while side by side is on. [from B-39, B-41, B-42; buildable]
- **S-s04-37** `keepPack`'s data filter skips every `data/filigree-` file, `data/rivers.json` and `data/sim-roads.json` while the toggle is off, and keeps `data/filigree-elder.json` with them whenever the toggle is on, Elder Chart visible or not, because the valley sheet draws each ruin hex's old name from it (F11), and with them the committed tidings sample `notices/sample.json` (in `atlas-data` under its own unversioned address), which the no-link, no-import, no-keep source reads when its fetch fails, as the release sample and never as the device keep (owner-answers.json `tidings_default`); so keeping the chart for the table with the toggle off requests no filigree URL (R18; `D.keep_off_requests`), and only the Elder Chart's tiles wait on it being on (R14). [from B-30, B-40; buildable]
- **S-s04-38** `sw.js` gains one request kind, `elder`: a `tiles-imperial/` or `tiles-war/` request with an `e` query key is answered from `atlas-raster-t<TV>` under that tile's `?t=<TV>` address when `keepPack` kept it, else from the network with no cache write; only the Elder Chart layer uses `?e=`, so the live era base keeps today's `?t=` cache-first path, and viewing the Elder Chart without Keep caches none of its tiles (R14; `D.elder_not_kept`). [from B-40; buildable]

### Section 11 (s05)

- **S-s05-01** Declare each /palette token once as a CSS custom property --fg-<token> with its day value, and override it with its night value under body[data-theme="night"]. All filigree strokes, marks and name colours read these properties; canvas or baked SVG layers re-read them and redraw when the theme changes. [from B-31; buildable]
- **S-s05-02** Never paint bone_paper. The paper is the era raster under the overlay; the token only records the print's sampled land colour for contrast sums and drafts. [from B-31; buildable]
- **S-s05-03** Named palette hexes colour drawn line work and marks only. Water, reserve, cover, fog, city-tone and relief washes take their fills from /paint/wash_hex, sampled from the print hue; the city tone is never a palette token. [from B-24, B-25, B-37, B-57; buildable]
- **S-s05-04** Anything drawn over a painted or generated city chart where the chart is drawn (inside its footprint where `overlayOpacity(z) > 0`, from z 6.8, and on the city sheet), names included, uses the day value of its token at night too, because night does not invert the chart. Everywhere else, Epēshu's own name and the rust road through the footprint below z 6.8 included, takes the theme's ink and the theme's token values. ocher_arterial and rose_brown_block hold one value for both themes. [from B-33, B-36, B-38; buildable]
- **S-s05-05** The coast road is a solid, fully opaque rust_road stroke on a road_casing, one continuous line with no dash pattern, reading rust along its whole length (straight and diagonal runs alike); no wash, clip or mask lies over or on it, and reserve washes are cut away under it and its casing. [from B-16; buildable]
- **S-s05-06** The traced river and its forks are solid wet_blue_water lines. No palette token strokes a shore or park edge; they read by the pooled wash alone. [from B-13, B-14, B-15; buildable]
- **S-s05-07** Blazed paths use path_brown, solid or dashed, never dotted. Homestead dots and structures use mark_ink; their names use label_ink. [from B-17, B-21, B-23; buildable]
- **S-s05-08** contour_hair colours every contour and form line, on the open sheets and on the city's contour hills. It is a faint texture, carries no text and is exempt from the 3:1 line test. [from B-11, B-38; buildable]
- **S-s05-09** In the city, built grain strokes are rose_brown_block and the top road class is ocher_arterial, drawn above the width ranking. The colour test is ordering: built hue below arterial hue, arterial hue within 10 degrees of ocher (36 degrees). [from B-33, B-36; buildable]
- **S-s05-10** Muster-day and shut-way marks, lines and hatch strokes use notice_red (a bandit-held Polygon has no fill or tint), except a shut way's detour, which is path_brown; their words use label_ink, so a notice never depends on colour alone. [from B-41, B-42; buildable]
- **S-s05-11** Every filigree name and height uses label_ink, whatever its class or rank, river and reserve names included. No second name ink exists. [from B-06, B-07, B-19, B-21; buildable]
- **S-s05-12** No name has a halo. Every filigree name is drawn at full opacity once arrived and, on the open sheets, reaches at least 4.5:1 (WCAG 1.4.3) in both themes against the sampled land and sea, and over a drawn city chart (day `label_ink` there) by the placement pass's hard reject of chart ground under 4.5:1, with the washes and relief inside its box lowered to 40 percent and the line work there erased as the label ranks section sets. [from B-56; buildable]
- **S-s05-13** rust_road, wet_blue_water, path_brown, notice_red and mark_ink reach at least 3:1 (WCAG 1.4.11) against the bare sampled land and sea in both themes. [from B-13, B-16, B-17, B-41, B-42; buildable]
- **S-s05-14** The one town shield is filled with road_casing and outlined in mark_ink. [from B-20; buildable]

### Section 12 (s06)

- **S-s06-01** Relief, contours and heights are derived from the raw `EPESHU_HF_URI` decode through `tools/filigree-dem.js`, with cells placed by the 800/768 transform; the sim's carved ground is never read. (B-08, B-11, B-12) [from B-08, B-11, B-12; buildable]
- **S-s06-02** Nothing is derived or invented outside the window 1060,1240 to 1860,2040; a hex whose centre lies outside it is owed nothing. (B-03) [from B-03; buildable]
- **S-s06-03** `tools/filigree-bake.js` bakes the shade image, the line file and the heights file, byte-identical between runs, from ground clamped to 0 m and smoothed twice with a 1-2-1 kernel; numerals come from the unsmoothed decode. (B-08, B-11, B-12) [from B-08, B-11, B-12; buildable]
- **S-s06-04** The shade is lit from azimuth 315, altitude 45, height exaggeration 0.25, and draws from the country sheet down. (B-12) [from B-12; buildable]
- **S-s06-05** Shadow and light are two translucent washes from baked weights, filled and capped by the paint section; the shadow adds a cool valley term; both lie under every line and name and carry no name. (B-12, B-31) [from B-12, B-31; buildable]
- **S-s06-06** Shade is cut to the print land and ink mask shared with the pooled shore, so the print's ink stays uncovered and open sea gets nothing. (B-04, B-12, B-31) [from B-04, B-12, B-31; buildable]
- **S-s06-07** The light check on F01 must pass: the north-west facing mean lightness is greater than the south-east facing mean, with cells on both sides. (B-12) [from B-12; buildable]
- **S-s06-08** From the valley sheet, contour hair runs at every 5 m level, smoothed, about 1 px, with index lines every 25 m; none on the country or region sheet. (B-11, B-47, B-48) [from B-11, B-47, B-48; buildable]
- **S-s06-09** Hexes of relief under 40 m gain 2.5 m form lines; a land hex no level crosses gains one mid-height form line; where 5 m spacing falls under 3 screen px only index lines draw. (B-05, B-11) [from B-05, B-11; buildable]
- **S-s06-10** Thinning on rock, with no hachures: where 5 m lines would stand under 3 screen px apart at the live zoom only the 25 m index contours draw there, and no other stroke stands in for the dropped lines. (B-11, B-12) [from B-11, B-12; buildable]
- **S-s06-11** City-sheet contour hills come from the heightfield, smoothed, clipped to the intersection of the print's land mask and the chart's own land (inside its coast), and blended into the city painting by multiply. (B-38, B-11) [from B-38, B-11; buildable]
- **S-s06-12** Each canon range in the window (Aura-Hōth, Rhoshkhon, Sūs Gimīlīn) carries one filled triangle and its name on its highest summit, preferring prominence of 100 m or more, from the country sheet down, and its height from the region sheet. (B-06) [from B-06; buildable]
- **S-s06-13** The other window-run peaks of prominence 15 m or more are ridges, and each 2 by 2 hex block without a window-run peak promotes its highest top, except a block within one block of a principal summit's block, whose top the principal's own height stands for (`/relief/promotion/near_principal`); both lists are read from the bible's ridge data and arrive on the region sheet, and every land hex top arrives on the valley sheet. (B-05, B-07) [from B-05, B-07; buildable]
- **S-s06-14** Heights are bare whole-metre numerals of the raw decode with the key line "height above the sea", provenance derived, drawn only with a name or triangle, the point fixed on its cell, and never dropped once shown. (B-07, B-08, B-56) [from B-07, B-08, B-56; buildable]
- **S-s06-15** Contour, form-line and hachure strokes are erased only under overlay names, never for print lettering, and the print's lettering and rings are never moved or knocked out. (B-31, B-56) [from B-31, B-56; buildable]
- **S-s06-16** `rivers.json` is traced from river ink on the print, with bridges and mouth spans marked; the heightfield gives only height, flow direction and `dem_supported`. (B-13) [from B-13; buildable]
- **S-s06-17** Traced rivers draw as solid lines from the country sheet down; forks are registered from the valley sheet only where traced reaches meet; no river comes from the heightfield or the sim. (B-13, B-14) [from B-13, B-14; buildable]
- **S-s06-18** The river overlap check passes only with at least 100 samples of which at least 90 in 100 lie within 3 atlas px of dark river ink, and the coverage check holds its limits. (B-13) [from B-13; buildable]
- **S-s06-19** `ATLAS.filigree` counts one `relief_shade` per land hex, on the valley and city sheets one `contour_hair` per land hex, and one `river_line` per hex a traced reach crosses. (B-05, B-11, B-12, B-13) [from B-05, B-11, B-12, B-13; buildable]

### Section 13 (s07)

- **S-s07-01** Canon first; mint only unnamed instances of landform_name, homestead, blazed_path, caravan_halt, reserve_wash, old_survey, dead_road and regrown_wood, in the shapes of the table; every `prov: "invented"` name in `filigree-elder.json` is a record of `filigree-names.json` and a line of `names-for-owner.md`. Settlements are never minted. (B-09, B-07, B-17, B-18, B-21, B-24, B-40) [from B-09, B-07, B-17, B-18, B-21, B-24, B-40; buildable]
- **S-s07-02** `tools/mint-names.js` runs offline, lifts the roots, affixes, `patJoin`, `xmur3` and `mulberry32` from the source files, uses no clock or `Math.random()`, and leaves sim naming untouched. (B-09) [from B-09; buildable]
- **S-s07-03** The key is `class|cx,cy`, with `|pN` for further window-run peaks in a hex and `|aK` for rerolls; place draws precede name draws, and rerolls never move an instance. (B-09, B-07, B-21, B-17) [from B-09, B-07, B-21, B-17; buildable]
- **S-s07-04** One used set and two passes in ascending order; vetoes and canon strikes re-mint only struck records; attempt 1000 fails the run with nothing written. (B-09) [from B-09; buildable]
- **S-s07-05** Every minted stem passes the sayability rules, including the sim's repeat rule and the `patJoin` seams, and holds no barred word. (B-09, B-45) [from B-09, B-45; buildable]
- **S-s07-06** The folded canon blocklist and the reserved words are applied; invented gazetteer entries are left out of the blocklist. (B-09) [from B-09; buildable]
- **S-s07-07** The veto list lives in the tool; a veto is followed by a re-mint and a gazetteer build; no output is edited by hand; no numeric cap. (B-09) [from B-09; buildable]
- **S-s07-08** `filigree-names.json` carries every minted name with `prov: "invented"`, and fills every empty mint name of a named class. (B-09, B-05, B-21, B-07) [from B-09, B-05, B-21, B-07; buildable]
- **S-s07-09** `names-for-owner.md` is generated in the same run and lists exactly the records of the JSON. (B-09, B-21) [from B-09, B-21; buildable]
- **S-s07-10** `build-gazetteer.js` takes the minted records with `prov: "invented"`; canon entries are unchanged and a dropped duplicate fails the build. (B-09, B-40) [from B-09, B-40; buildable]
- **S-s07-11** The atlas skips invented entries when it fills `GAZ`; only the filigree layer shows them. (B-09) [from B-09; buildable]

### Section 14 (s08)

- **S-s08-01** The themes table gains `week` ("Where can we go this week?") and `around` ("What is around us?"), each assigned in the FILIGREE block with its own Contents card and click handler. No other question card is added; the country, region and city questions are answered by their zoom bands. (B-30) [from B-30; buildable]
- **S-s08-02** With the toggle off neither card is in the DOM and neither entry is in the themes table, the four shipped cards behave as today, and no card turns the toggle on. No filigree layer is added to `DEFAULT_ON`. (B-30) [from B-30; buildable]
- **S-s08-03** `week` performs the `roads` theme, turns `caravan_halts`, `muster_days` and `shut_ways` on and `blazed_paths` and `structures` off, and of the filigree paint keeps only the rust coast road, the traced river, the pooled shore, the Aldorūs shield and halt names. It does not move the view, and arrival zooms are unchanged. (B-30, B-13, B-15, B-16, B-18, B-20, B-41, B-42) [from B-30, B-13, B-15, B-16, B-18, B-20, B-41, B-42; buildable]
- **S-s08-04** Under `week` a notice shows only if `start_ab <= cried_ab + 7` and `end_ab` is null or `>= cried_ab`, on the map and in the list alike; the device clock is never read; no tidings reads "No tidings have been cried." and a kept snapshot reads "last cried, <n> A.B.". (B-30, B-41, B-42, B-43) [from B-30, B-41, B-42, B-43; buildable]
- **S-s08-05** `around` closes a chart, stops a running journey, drops `sheet=`, `at=` and any entity key from the hash, restores the full filigree, and sets the view on the last route waystone at zoom 7 on every screen. It starts no journey. With no route there is no card; outside the DEM window nothing is derived. (B-30, B-46) [from B-30, B-46; buildable]
- **S-s08-06** Choosing any other card, or turning the toggle off, ends a question: the six layer rows return to their state before it and the put-away paint returns. The wrapping is on the `THEMES` entries, so buttons and `ATLAS.contents.theme` behave alike. (B-30) [from B-30; buildable]
- **S-s08-07** Search, `#place` and `#journey` never turn the toggle on, pick a question or change filigree layers; search and `#place` offer no filigree-invented name. (B-30) [from B-30; buildable]
- **S-s08-08** On a coarse pointer each question card is at least 44 CSS px tall; the cards add no floating control. (B-30) [from B-30; buildable]
- **S-s08-09** The question is not a hash key. View V7 is captured by opening its address with `filigree=1` and then calling `ATLAS.contents.theme('week')`. (B-30) [from B-30; buildable]

### Section 15 (s09)

- **S-s09-01** While a gesture is under way, the p95 time between animation frames is at most 33.3 ms and at most 4 ms above the toggle-off run on the same machine, and no Long Animation Frame names a filigree script. [from B-28; buildable]
- **S-s09-02** At settle, the p95 length of Long Animation Frames is at most 100 ms, none passes 200 ms, and no single filigree task passes 50 ms. [from B-28, B-46; buildable]
- **S-s09-03** Overlay names in view stay at or under 180 (desktop_control), 240 (desktop_retina), 70 (phone_portrait), 60 (phone_landscape) and 90 (phone_tall). Breaking a ceiling fails the capture; it never drops, shrinks or over-delays a name. [from B-29, B-49; buildable]
- **S-s09-04** Only names within the view plus a quarter-screen margin, and only panes of the band in force, are in the page. At the whole chart on phone_portrait the toggle adds at most 150 elements. [from B-29, B-46; buildable]
- **S-s09-05** In one zoom frame the filigree changes opacity on at most 12 panes, layers or threshold groups within 4 ms of script, and does no element insert or removal, size read, placement pass, canvas redraw or fetch. [from B-28; buildable]
- **S-s09-06** Presence by threshold is decided on the settled zoom; a newly arrived mark eases by CSS opacity within 250 ms, at once under reduced motion. Live-zoom opacity ramps stay live. [from B-28, B-46; buildable]
- **S-s09-07** The baked placement is applied once for each settle: no pass runs in the page (it runs offline in `tools/filigree-labels.js`); the page reads the baked anchors of `filigree-labels.json` for the active profile and the settled zoom once, writes once, aims at 16 ms and takes at most 50 ms. [from B-29, B-56; buildable]
- **S-s09-08** Relief, contour hair, washes and sim-sourced layers are baked offline; the browser reads no height field and samples no biome for the filigree. Many-segment lines use a canvas renderer or a baked image. [from B-11, B-12, B-25, B-31, B-50; buildable]
- **S-s09-09** Toggle off adds no request, element or zoom work. A sheet entry on phone_portrait adds at most 153,600 bytes; no file over 512,000 bytes ships without a small first step; Elder Chart tiles load only while it is on. [from B-40, B-31; buildable]
- **S-s09-10** The capture tool records frame times, Long Animation Frames, names in view, element counts and bytes for each profile and view, toggle off and on, over five runs each, and fails on any ceiling above. [from B-28, B-49; buildable]

### Section 16 (s10)

- **S-s10-01** No slice A unit lists `roads` or `census` in `requires`, so that slice A can be finished under `overridePrereqs`; settlement names and homestead dots are not slice A work. [from B-32, B-19, B-21; buildable]
- **S-s10-02** Slices B, C and D are built only when POLISH "Traced road network" and "Census second pass" are both checked; `overridePrereqs` never opens them. [from B-32, B-16, B-19, B-21; buildable]
- **S-s10-03** The unit that bakes the coast road requires `roads` and takes its line from the print's road dots, never from the old Sun Road trace, the earlier chains in `traced-roads.json` or the sea lanes. [from B-16; buildable]
- **S-s10-04** Every unit that bakes settlement names or homestead dots requires `census`; a minted homestead stands on a land cell off print ink and never takes a printed town's name. [from B-19, B-21, B-56; buildable]
- **S-s10-05** One slice A unit traces `maps-site/data/rivers.json` from the print's solid black lines; slice A readers name it in `depends_on`, later slices may require `rivers`. No sim or height-grid channel is added to it. [from B-13; buildable]
- **S-s10-06** A river fork is drawn only where traced rivers in `rivers.json` meet or split. [from B-14; buildable]
- **S-s10-07** Contours and relief read the raw height decode, never the sim's carved ground; they wait on no data item. [from B-11, B-12; buildable]
- **S-s10-08** Filigree data reads settlement places from the marker, anchor and gazetteer files as they stand at bake time and copies no coordinate for Drāmūz, Hordon or Maeges into code, so Anchor 3's mending flows through on the next bake. [from B-19; buildable]
- **S-s10-09** No filigree unit edits `city-traits.json`, `city-anchors.json` or `maps_markers.json`, and none prints the Aldorūs sea note on a sheet. [from B-32; buildable]
- **S-s10-10** The central session queues any further data fault the build finds directly above the filigree job it blocks. [from B-32; not buildable]

### Section 17 (s11)

- **S-s11-01** Paint on the base: every wash is a translucent layer over the print or the city chart, its fill the ground sampled under it (as washMake and sampleCityMask read it) plus its class's fixed CIELAB step (/paint/wash_recipe; /paint/wash_hex holds the sheet-one reference values), at the alpha in /paint/alpha (city tone as washUrl draws it). No wash repaints the paper, carries a name or uses a /palette line-work token. [from B-31, B-26; buildable]
- **S-s11-02** Real colour: every /paint/wash_hex reference fill is within CIE76 delta E 10 of its /paint/ground hex; each fill as laid is within delta E 10 of the ground actually sampled under it; the live city tone is within delta E 10 of the print land sampled under the city; water is cooler than the sea, reserves and wood greener than the land, and each pool darker than its fill. [from B-26, B-31; buildable]
- **S-s11-03** Shore mask: bake it offline over the DEM window at two samples per atlas px by running buildCityMask (the classifier under sampleCityMask) on the z5 tiles, then turn into sea every non-water piece that holds no clear land pixel. Wash alpha is 0 on print ink (luminance below 110). [from B-15, B-31; buildable]
- **S-s11-04** Pooled shore: on every sheet, every hex with 0 < land_frac < 1 carries the water wash pooled on the sea side with band 5 atlas px, w = (1 - d/5)^2, from water to water_pool and alpha 0.45 to 0.75, with no stroke added and the print's coast stroke left in place. The band lies on water only: none of it falls inside the land, and none runs along the sheet frame where land meets it. The gate is a mean L* drop of at least 4.0 and at most 10, measured as in /paint/pooled_edge/dL_measure. [from B-15; buildable]
- **S-s11-05** Sea away from the band is the flat water wash at alpha 0.45; open-sea hexes get nothing else. The sea wash lies on water only: land and every islet keep the print's paper with no sea wash. The flat fill fades to nothing over the last 32 atlas px inside the window; the pooled band does not fade, and no sea wash is painted outside the window. [from B-04, B-15; buildable]
- **S-s11-06** Reserve wash: the biome forest and pine cluster cut to clear land and softened, filled with reserve and pooled inward to reserve_pool over 3 atlas px (alpha 0.55 to 0.80, mean L* drop at least 3.5). No outline and no pin; the alpha is cut away under the rust road and its casing. [from B-24, B-15; buildable]
- **S-s11-07** Park voids on the city sheet pool inward over 0.5 atlas px at edge alpha 0.80 (mean L* drop at least 4.0), with park_pool on grove or garden green and lawn_pool on the pale temple lawn, and no outline. Canon voids keep the chart paint inside and are grown from the chart points /paint/park_seeds; a seeded park primitive would be painted with park first (held with the city section's seeded-plan clauses). The wood at the city edge is not a void. [from B-35, B-15; buildable]
- **S-s11-08** Shore on the city sheet: the chart or plan water that reaches the image border pools over 0.75 atlas px to chart_shore_pool (canon chart) or plan_shore_pool (seeded plan, held with the city section's seeded-plan clauses) at edge alpha 0.80, mean L* drop at least 4.0. [from B-15; buildable]
- **S-s11-09** Relief shade is coloured with relief_shadow (alpha up to 0.60) and relief_light (alpha up to 0.50) by the relief section's two baked weights; flat ground is unpainted; the layer is cut to clear land, so print ink and water stay uncovered. [from B-12, B-31; buildable]
- **S-s11-10** Cover wash: six flat fills, cover_wood, cover_tilth, cover_meadow, cover_marsh, cover_sand and cover_rock, at alpha 0.50, cut to clear land, soft-edged, with no pooled band, from the valley sheet only; it lies under the relief shade. [from B-25, B-26, B-31; buildable]
- **S-s11-11** City tone: from z 6.0 the filigree draws the washUrl print-hue tone at the painted city's anchor in pane pFilCityTone (z-index 448) on washMake's bounds, eased over at most 0.25 zoom or 250 ms; the shipped pCityWash keeps its overlayOpacity crossfade. Never a palette colour and never a label. [from B-57, B-26; buildable]
- **S-s11-12** Fog takes its fill from the land sampled under it plus the fog step (/paint/wash_hex/fog is its sheet-one reference); its strength, zoom ramp, ink knockout and name erasing are set by the city and names sections. [from B-37, B-26; buildable]
- **S-s11-13** Paint order from the bottom: cover, relief shade, contours, water, rust road, reserves, all above the tile pane and below the realm strokes; city tone under the chart; park and chart-shore pools on the chart (for the canon chart a layer just above pCity, `pFilCityPool` 451, on its own opacity and never the chart's ramp: present from the settled z 7.5 for park pools (rank 7, like `pFilCity`) and from its own threshold, the city sheet entry (settled z 7.5), for chart-shore pools, easing in within 0.25 zoom or 250 ms; in a seeded plan an image op, held with the city section's seeded-plan clauses); fog last of the paint, under every name. [from B-31, B-44; buildable]
- **S-s11-14** Washes take no night tile filter. At night each fill is the night-filtered ground sample plus the CIELAB step of the day fill from its day ground, at the same alpha (/paint/wash_recipe/night); no fixed night wash hex exists. Washes on a city chart, and the city tone, keep their day fill. [from B-26, B-31; buildable]
- **S-s11-15** Each baked wash ships as a weight mask for both themes, coloured in the browser once per theme, with a one-sample-per-atlas-px entry file and the two-sample file at closer zoom; no wash is worked out from the height field or biome grid in the browser, and none is fetched with the toggle off. [from B-31, B-12, B-15; buildable]

### Section 18 (s12)

- **S-s12-01** The seven views V1 to V7 are frozen in gates/views.json exactly as /fixtures/views gives them. Each zoom is the middle of its sheet's band in /sheets; if a band edge changes, the zoom follows it, and the id, sheet, centre and mask never do. [from B-46, B-55, B-30; buildable]
- **S-s12-02** A view is opened as #view=x,y,z&filigree=1, and the address keeps every trailing part after the map is moved. For V7 the capture tool then calls ATLAS.contents.theme('week'), which asks "Where can we go this week?". [from B-30; buildable]
- **S-s12-03** In a masked view the named town is covered by an opaque disc of radius max(96, 1.5 times its footprint) atlas px, and every other anchor or marker in view by a disc of radius 48 atlas px, so the lettering on the print is covered too. [from B-56; buildable]
- **S-s12-04** The twelve fixture hexes F01 to F12 are read from gates/hexes.json and never edited; one hex is one z7 tile of 32 atlas px. Changing them needs the research job run again. [from B-05, B-55; buildable]
- **S-s12-05** Only Aldorūs carries the overlay shield. Kanae and Sokundo carry none on any filigree sheet, and the print's own ring glyphs are left as they are. B.one_shield counts it on V1 to V4. [from B-20; buildable]
- **S-s12-06** ATLAS.filigree is exactly the contract in /hook. names() returns every named or shield-bearing feature it counts, with class, rank and atlas position. All filigree code sits in the one FILIGREE block of maps-site/index.html, except sw.js's `elder` request rule (S-s04-38), the sim's tidings line and its keep in index.html (S-s04-31), and the named edits to shipped code (S-s04-22, S-s04-17, S-s04-37, the tap resolver's 600 ms long-press of S-s03-17, the gazetteer loader's skip of invented entries, the R10 renames). [from B-05, B-29; buildable]
- **S-s12-07** With the toggle off there is no filigree pane and no filigree feature: the atlas adds no pane beyond the twenty in /hook/pre_filigree_panes, and sparse(true) answers true. Leaflet's own built-in panes are not listed or compared. [from B-31; buildable]
- **S-s12-08** tools/filigree-capture.js takes the flags and writes the metrics.json of /capture with no change of name or shape. It counts only through ATLAS.filigree, so a mark in a faded pane or off the screen is not counted. [from B-05, B-27; buildable]
- **S-s12-09** The phone numbers come from a second page at 390 by 664, DPR 3, touch. Over several views the phone block holds the worst case: overlaps and wrong taps summed, hscroll true if any view scrolls, and the smallest name sizes and gap seen. [from B-27, B-29; buildable]
- **S-s12-10** A setup failure sets infra_error and ends the capture with code 2; a fault in the map never does. Slow network and CPU settings are recorded and never used to pass or fail on time. [from none; not buildable]
- **S-s12-11** node tools/filigree-check.js rivers_overlap prints {samples, overlap}, measured as the river section sets: at least 100 samples, at least 90 in 100 within 3 atlas px of river ink, never of any dark mark; node tools/filigree-rivers.js --check prints {ok, excluded_frac, length_px, systems, forks, sheet_one_forks, sheet_one_east_points, outside_window}. [from B-13, B-14; buildable]
- **S-s12-12** node tools/filigree-check.js imhof_F01 prints {n_nw, n_se, nw_mean, se_mean} from the baked shade image over F01, and node tools/filigree-bake.js --check prints {ok, outside_window, height_mismatch, principal, ridges, promoted}. [from B-12, B-06, B-07, B-08; buildable]
- **S-s12-13** The capture tool's edges numbers are CIE L* means measured as /paint/pooled_edge/dL_measure says: band_mean over samples within a fifth of the band from the shore or park edge, interior_mean over samples at or past the band. The V4 shore passes at a drop of 4 to 10; V6 passes at 4 or more. [from B-15, B-35; buildable]
- **S-s12-14** The name checks pass when every minted name in filigree-names.json is non-empty, marked invented, listed in names-for-owner.md and present in the regenerated gazetteer as invented. [from B-09, B-40, B-21; buildable]
- **S-s12-15** At V6 nothing is pinned and no block is labelled at rest, street names show only above their threshold, there are at most 24 names in view, and the fog shows, is the same twice on one day and differs on another day. [from B-33, B-36, B-37, B-57; buildable]
- **S-s12-16** Every slice runs its phone check on its own views with the fixture hexes: no overlapping labels, no sideways scroll, no upright name under 12 px, no italic name under 12 px, and no tap that opens the wrong card; a second check per slice (`<S>.phone_parity`) compares `phone.counts` with `phone.parity_ref` (the desktop page's counts inside the phone's frame) on both phone profiles for class parity. The sheet itself letters nothing under 12 px on a coarse pointer. [from B-27, B-29, B-21; buildable]
- **S-s12-17** The last slice proves that turning any overlay on asks for no base tile and does not reload the page, that the address survives a round trip, that nothing shows below its threshold, and that the sparse view asks for nothing extra. [from B-40, B-28; buildable]
- **S-s12-18** Every command in /generators writes the same bytes when run twice. A tool not yet built is skipped by its own command, and an output absent after both runs counts as equal. A tool that needs the atlas or the sim starts its own server on a free port and its own browser. [from B-09, B-50; buildable]

## Renames

The brief's modern words are renamed for the table, and two shipped points of the atlas whose names use a word foreign to Nīmlad are renamed (ruling R10; `/renames`):

- Brief "the 1864 sheet" / Zeitreihen -> the old survey (id `old_survey`); at the table, the
  Elder Chart.
- Brief "artillery hours" and live-fire "range days" -> muster days.
- Brief "closures" -> shut ways. "Building register" -> every structure (row label "Wells, folds and
  shrines", id `structures`; the bible's checklist key is `every_structure`); the row never hides homestead dots. "Marked paths" -> blazed
  paths. "Coach posts" -> caravan halts / waystations.
- Order: the brief's Implementation step names the six overlay sheets in this order: old survey,
  structures, coach posts, blazed paths, range days, closures. Renamed, that is the fixed
  overlay order `/overlays/order`: `old_survey, structures, caravan_halts, blazed_paths,
  muster_days, shut_ways` (`/renames/brief_overlay_order`). The renames above are not listed in
  that order.
- "Notices" -> the herald's tidings at the table; `notices` stays the file, param and schema
  name.
- Shipped POIs "The Tithe-Yard" / "The Tithe-Barn" -> "The Tribute-Yard" / "The
  Tribute-Barn", with the description's "harvest-tithe" -> "harvest-tribute" (a Job 3 unit);
  overlay code never looks them up by the old names.

Rename unit acceptance (`/renames/acceptance`): `grep -ci tithe maps-site/index.html` prints 0, and `grep -c "n:'The Tribute-Yard'" maps-site/index.html`, `grep -c "n:'The Tribute-Barn'" maps-site/index.html` and `grep -c 'harvest-tribute' maps-site/index.html` each print at least 1. The new description of the yard reads: "A walled yard where the harvest-tribute is weighed, counted, and grumbled over."

## Provenance

This spec was integrated on 2026-12-26 (Filigree Job 2, run 2) from these sources; nothing above depends on reading them.

- **The owner's brief**, "Filigree for the Table" (`docs/research/filigree-for-the-table.pdf`), which sets the paint order, the four sheets, the one shield, the overlay stack and the one-question cards.
- **The posts behind the brief**: Patrick Collison's post of 29 Sep 2026 showing Bay Atlas (the Sonoma coast drawn after the swisstopo national maps), and Azlen Elza's quote-post of 1 Oct 2026 with a watercolour flyover; replies by Evan Applegate, Casey Handmer and Rasmus Andersson (contrast pooled at edges, which became the pooled shore). The brief's plate one (Bay Atlas, dense, named ridges with heights) is the model of sheet one's density; plate two (Queens Peak and Pole Mountain as icon pins, Cazadero, Guerneville, park pins, hillshade) and plate three (the Guerneville river-valley knot, Goat Rock and its neighbours) are the sparse plates whose deletions the blank-hex six forbid. The Swiss 1:25k layer stack (geo.admin / swisstopo: huts, footpaths, rock faces) is the model of the valley sheet. The shading manner (light from the upper left, cool shadow in the valleys) follows Eduard Imhof's relief practice as the research dossier records it.
- **The density bible** (`docs/filigree/density-bible.json`, `.md`; rules B-01 to B-61 as amended, ground classes, ridges, fixture hexes F01 to F12) and its research dossier (`docs/filigree/research-dossier.md`), and the frozen gates `docs/filigree/gates/hexes.json`, `views.json` and `2-probes.json`.
- **Owner rulings** R1 to R22 (`docs/filigree/rulings.json` overrides R2, R7, R12, R14 and R18; R10 drives the Renames section).
- **Part drafts** `docs/filigree/spec/s01.md` to `s12.md` and their fragments in the ledger `docs/filigree/state/2-plan.json`, and the run-1 gate findings in `docs/filigree/gates/2-plan.json`, whose fixes this run applies.
- **Sheet-one ground facts**, carried over from the run-1 integration: heights and prominence from `tools/filigree-dem.js` over the window (recounted here from `density-bible.json#ridges`); reserves from the sim's seeded biome grid (seed `epeshu`, forest and pine clusters of at least 1024 cells); rust road and river traces read off the z5 print tiles; the reference placement run in headless Chromium with the shipped EB Garamond faces; the base crop `docs/filigree/spec/assets/sheet-one-base.jpg`.
- **Campaign canon**: the wiki at princexizor.ddns.net and the atlas print `PatrinorModern.png` (dotted lines are major roads, solid black lines are rivers).

What each part read:

**Part s02.** Written 2026-12-26 from the density bible of that date (rules B-01 to B-61, its sheets, classes, ridges and Phone tables, FM1-FM12), the README reuse map (§7), the research dossier (§2 findings 25-27 on the archived labelgun library and rbush, finding 45 on today's labels, §6 pane table, §8 "Label ranks", §9 "Names on a threshold"), research files q15 (c08, c09, c11-c14) and q16 (print lettering per fixture, c02-c16), the gate views (`gates/views.json`) and rulings R1, R2 (owner override, confirmed), R5, R6, R19, R20. The atlas constants (`Z_TIER_B` 3.4, `Z_TIER_C` 4.2, `Z_TIER_D` 7.5, `Z_OPEN_MAX` 8, NZ 4), the shipped font faces and the `--ink` colour were read from `maps-site/index.html` on this date. The two-size scale, the gaps 6 / 8 CSS px, the 0.05 zoom step, the 200 / 50 ms ease and the `desktop_by` zooms are this section's settings.

**Part s03.** - Rulings: R4 and R13 default text (README section 9); R7 as overridden and confirmed in `docs/filigree/rulings.json` (city sheet nothing at rest, halos by tap, 600 ms long-press, 22 px tap radius, pads up to 44 px). - Density bible (2026-12-26, amended): B-09, B-10, B-11, B-15, B-19, B-22, B-26 to B-31, B-33 to B-39, B-43, B-46, B-56, B-57, B-61; the city_grain table; the ## Phone block FM1 to FM9; classes built_grain, park_void, arterial (rank 7), city_tone and fog_wash (rank 5), block_label and rest_pin (never). Amendments (5), (7), (8), (9) and (13) of that bible settle the earlier run's contradictions on city name rank, ease timing, the city tone pane, the fog default day and halo wording; the same run's red-team fix moves the rose-brown grain into its own layer rather than recolouring the chart image. - Research dossier: the city target (cream sheet, rose-brown block grain, green park voids, contour hair, ocher arterials, sea-fog washes, no chrome and no pins; "texture before type, fog as weather"); conflict (d), texture over type against maps that drop street names, settled by the R4 threshold. - README section 7 (reuse map): place through `cityBox`, never read `CITY_ANCHORS` for placement; slice C clips relief to the print mask (anchor finding gap-coasts:tc-6), which section 2 item 5 meets together with B-38's chart-coast clip; `genCityCanvas` edits may add texture as image ops. - Shipped code read: `maps-site/index.html` (the zoom constants, `FOOT_R`, `cityBox`, `cityMaxZ`, `washMake`, `overlayOpacity`, `worldOpacityUpdate`, `worldCityUpdate`, `setCityPOIVisible`, `buildWorldPOIs`, the `.poi-mk` styles, the tier-D hide list, the census proximity lens, the coarse-pointer tap resolver and its 500 ms hold, the pane table, `xmur3`/`mulberry32`, `genCityCanvas` with `var roadHalf=`, its cartouche and its watermark, `handleHash`, `flyIntoCity`, `window.ATLAS=`); `maps-site/data/chart-pois.json` (Epēshu's nineteen points); `maps-site/data/city-anchors.json`; `maps-site/data/detail-charts.json`; `maps-site/data/named-ways.json`; `index.html` (`W.weather =`, no fog state). - Arithmetic: CSS px per atlas px = 2^(z - 4) (`NZ` = 4); at V6 (z 8.69) that is 25.8, so a 1280 x 800 view covers about 49.6 x 31.0 atlas px (x 1211.3 to 1260.9, y 1399.5 to 1430.5). Chart points carried through `cityBox` (half-sides 24.23 x 26 atlas px, chart reference 3914 x 4200): in view are points 1 to 11, 13, 14, 15, 18 and 19; Eelwynd (12), Old Quarry Lot (16) and Mount Mastery (17) fall outside. Fog strength at z 8.69: 0.32 - 1.19 x 0.2 / 1.8 = 0.188.

**Part s04.** - Bible rules B-17, B-18, B-20, B-23, B-30, B-37, B-39, B-40, B-41, B-42, B-56 (must or   forbidden), B-43, B-44, B-45, B-47, B-50 (source and forbidden); the fiction-stack table   (`layers`); the phone block FM4, FM5, FM7, FM8, FM9, FM12. - Rulings R7, R10, R12, R14, R18 (`docs/filigree/rulings.json`). - The 2026-12-26 red-team findings on the first pass of this section (gate   `gates/2-plan.json`, G2.9): the shared localStorage keep, `era` writing with the toggle   off, the two definitions of `net.toggle_off_requests`, the fog's missing snapshot day, and   the Elder Chart's old names on the country sheet (now B-47's exemption). - Dossier §2 items 1-5 (the reference viewer's `layers`, `@year`, `timeSlider` and   `compareRatio` parameters, read from its `layersParamParser.js` and param-config   classes), the era row of the fiction table (`setEra` writes no hash), §6 pane table   (the old survey belongs in `tilePane`, notices above `pRouteWp` 640), §8 (sim notices   from a fixed-seed snapshot, never `ANNALS.fate()`). - Code read 2026-12-26: `maps-site/index.html` (`function makeBase(path,deepZoom)`,   `var BASES={`, `function setEra`, `function addEraControl()`, `function setHash(h)`,   `function closePanel()`, `function handleHash`, the moveend writer, `function   worldOpacityUpdate`, `function baseOpacity(z)`, `function keepPack(files)`, `function   tdControls()` and the `PHONE` query, the tap resolver's `KIND` table, the pane list);   `maps-site/sw.js` (cache names, the `atlas-` sweep, the data rule); `index.html`   (`function dateStr(day)`, `const YEAR_AB = 1373;`, `function chron(cls, text, x, z, pri)`,   `W.banditCamps`, `W.dragon`, the plague and hunger flags, the Pebros camp line). - Sibling sections read for agreement: s01 (`sheet`/`at` lock), s03 (fog seed), s08 ("Where   can we go this week?" and its tidings strings), s12 (the pre-filigree pane list and the   capture's `net.toggle_off_requests`).

**Part s06.** The shading manner (light from the upper left, cool shadow in the valleys) follows Eduard Imhof's relief practice, as the research dossier records it; the check named `imhof_check_cmd` in the spec refers to it. River measures come from research question q10, contour spacing from q09.
