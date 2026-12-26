# The table map: sheet spec

Date: 2026-12-26. Job: Filigree 2 (planning). Machine copy: `docs/filigree/sheet-spec.json` (same date, same decisions). This text names the JSON pointer behind each decision; where the two ever disagree, that is a defect to report, and the JSON value is the one the build reads.

## 1. What this is and how to read it

The table map is an optional layer of ink and wash ("the filigree") laid over the atlas's painted print of Leponnia, so that a table of players can read the ground: the shore, the river, the one coast road, the heights, the named places, and, closer in, every knoll, steading and track. It is switched on and off as one thing (section 11). Without it the atlas is exactly what ships today.

Units and words used throughout:

- **Atlas px**: the print is 4390 x 2188 px; x runs right, y runs down, origin top left. All geometry here is in atlas px.
- **Zoom (z)**: the atlas's map zoom. At z 4 one atlas px is one CSS px; each whole zoom step doubles it. Screen scale = 2^(z - 4) CSS px per atlas px, so at z 5.1 one atlas px is 2.144 CSS px.
- **Heights**: metres above the sea, read from the heightfield embedded in the sim (`EPESHU_HF_URI` in `index.html`, decoded by `tools/filigree-dem.js`). It covers only the **window** x 1060 to 1860, y 1240 to 2040, in 768 x 768 cells of about 1.04 atlas px. Outside the window nothing is derived or invented.
- **Hex**: one 32 x 32 atlas px cell; cell (cx, cy) is the box [32 cx, 32 cy, 32 cx + 32, 32 cy + 32].
- **Class**: every feature belongs to one snake_case class id (`road_rust`, `town_name`, `spot_height` ...). Counts, labels, checks and the drawing's `data-class` attributes all use these ids.
- **Rule ids**: `S-sNN-MM`, listed in full in section 22 and in `/rules`, each with the density-bible rule ids (`B-xx`) it serves.
- **Time**: years After the Binding (A.B.); the campaign present is 1374 A.B. The nine Kembar are the gods; Tamar's daily dark hour is canon.

Fixed values the build reads (each is stated again in its own section; the JSON pointer holds the same value):

| value | answer | JSON pointer |
|---|---|---|
| region sheet (sheet one) begins at | z **4.20** | `/sheets/region/band/0` |
| rust coast road, day colour | `#7e2f1c` | `/palette/rust_road/day` |
| contour hair line, day colour | `#7a6248` | `/palette/contour_hair/day` |
| minimum label gap, desktop (fine pointer, the reference) | **6** CSS px | `/spacing/desktop/min_gap_css_px` |
| minimum label gap, phone portrait 390 x 664 at DPR 3 | **8** CSS px | `/spacing/phone_portrait/min_gap_css_px` |
| desktop size of a rank-3 landform (ridge or top) name | **12** CSS px (italic 400) | `/label_ranks/landform_name/size_css_px` |
| overlay stack, bottom to top | old_survey, blazed_paths, structures, caravan_halts, muster_days, shut_ways | `/overlays/order` |
| sim day of the committed tidings sample | simDays **400** | `/notices/sample/simDays` |
| relief light azimuth | **315** degrees clockwise from north (upper left) | `/relief/light_azimuth_deg` |
| arterial and street names arrive on the city sheet at | z **8.50** (rank 8; the city sheet begins at 7.5) | `/city_rule/street_names_min_zoom` |

## 2. Ground picks (`/picks`)

| pick | choice | atlas px |
|---|---|---|
| coast | C1, the Pēshunor north coast: Epēshu, Sokundo, Kanae, Rhup, Tamaron | sheet one covers it |
| river town | **Aldorūs** (a village on the Aldorūs river, inland of Sokundo) | 1448.6, 1527.5 |
| painted city | **Epēshu**, the Marble City | 1236.1, 1415 |

Places come from `maps-site/data/city-anchors.json` as it stands at bake time.

## 3. The four sheets and their zoom bands (`/sheets/*/band`)

A sheet is a zoom band over the same ground. Each answers one question.

| sheet | band (z) | question | edges |
|---|---|---|---|
| country | 2.55 to under 4.2 | where is the coast, the river, the one town? | lower end = the map's floor (2.55 is the floor of the 1280 x 800 reference window; nothing is keyed to it, and rank 1 arrives at z 0); upper edge 4.2 = `Z_TIER_C` |
| region | 4.2 to under 6 | which valley do we commit to? | 6 is a new filigree constant |
| valley | 6 to 8 | what is around us? | 8 = `Z_OPEN_MAX`; outside a painted city the valley sheet also holds above 8 |
| city | 7.5 to the city's own deepest zoom | where are the park, the arterial and the fog? | 7.5 = `Z_TIER_D`; the deepest zoom is the city's `cityMaxZ`: for Epēshu as registered (overlay 2863 x 3072, footprint radius 26) 4 + log2(3072 / 52) = **9.88**; never past `Z_STREET` 11.5 |

- The sheet is decided per ground point: city if z >= 7.5 and the point is inside a painted city's footprint (`cityBox`); else valley if z >= 6; else region if z >= 4.2; else country. A painted city is an anchor whose detail chart is a CITY CHART; inside the window that is Epēshu alone.
- Every edge is an absolute zoom. None is read from `fitZoom`, `TIER_CEIL`, the tier classes, the window size or the pixel ratio.
- The middle of each band (used for frozen views and for a held sheet's opening zoom): country 3.38, region 5.1, valley 7, city 8.69.
- The DM may hold a sheet with `sheet=<country|region|valley|city>&at=<place>` in the address (section 11). A held sheet keeps the zoom inside its band (country up to 4.19, region 4.2 to 5.99, valley 6 to 8, city 7.5 to the chart's depth).

## 4. Paint order (`/paint_order`) and panes (`/paint/panes`)

The table map paints in this order, from the bottom (painted first) to the top (painted last):

1. `relief` - shaded relief (and, on valley and city sheets, the cover wash beneath it)
2. `contours` - 5 m contour hair, index lines, form lines, hachures
3. `water` - pooled shore, flat sea wash, traced rivers, river forks
4. `rust_road` - the one continuous rust coast road over its pale casing
5. `reserves` - the green washes of the named reserves
6. `homesteads` - homestead dots
7. `names_heights` - every name and height, with its point mark (peak triangle, spot dot, halt diamond, the one shield)
8. `city_grain` - inside a painted city: city tone, built grain, park voids, ocher arterials, contour hills
9. `fog` - the fog wash over a city's built grain

So `rust_road` is painted 4th and `names_heights` 7th. Names are painted before city grain and fog, yet never lie under either: names ride their own pane at the top of the filigree stack (`pFilName`), fog is cut away under every name box, and over a city the fog lies over the built grain only, never over a name. This is needed because the opaque city chart would otherwise hide the names on the city sheet.

Pane plan (z-index; everything the paint stack adds sits between 402 and 469 except the marks and names):

| content | pane | z |
|---|---|---|
| the Elder Chart tiles / the live base raster | `tilePane` | layer zIndex 0 / 1 |
| the Elder Chart's ink (old names, dead roads) | `pFilElderInk` | 401 |
| cover wash (valley and city sheets) | `pFilCover` | 402 |
| relief shadow wash | `pFilShade` | 403 |
| relief light wash | `pFilLight` | 404 |
| contours | `pFilContour` | 405 |
| water | `pFilWater` | 406 |
| rust road and casing | `pFilRoad` | 407 |
| reserves | `pFilReserve` | 408 |
| homestead dots | `pFilHome` | 409 |
| shipped realm, district, trail, lane, way and route lines | `pRealm` ... `pJTrail` | 410 to 416 |
| filigree city tone (valley and city sheets, the painted city only) | `pFilCityTone` | 448 |
| the shipped city tone / the painted city chart | `pCityWash` / `pCity` | 449 / 450 |
| park and chart-shore pools on the canon chart | `pFilCityPool` | 451 |
| fog | `pFog` | 460 |
| blazed paths / raised halls and steadings / caravan halts | `pFilPath` / `pFilStruct` / `pFilHalt` | 470 / 472 / 474 |
| peak triangles, spot dots, the one shield | `pFilMark` | 475 |
| every overlay name and height numeral | `pFilName` | 476 |
| muster days / shut ways (the herald's tidings) | `pFilMuster` / `pFilShut` | 648 / 649 |

Shipped marker panes (618 to 645) and `pCityPOI` (650), tooltips and popups stay above all of these. A filigree pane exists only while its layer is on, the switch is on and the view is inside one of its sheets' bands; otherwise its element is removed, never left at opacity 0.

## 5. What each sheet must draw, and must not (`/sheets/*/must`, `/sheets/*/forbidden`)

| sheet | must draw (class, bible rule) | must not draw |
|---|---|---|
| country | `principal_peak` (B-06), `relief_shade` (B-12), `river_line` (B-13), `coast_edge` (B-15), `road_rust` (B-16), `town_shield` (B-20) | `spot_height`, `landform_name`, `contour_hair`, `river_fork`, `blazed_path`, `caravan_halt`, `town_name`, `homestead`, `structure`, `cover_wash`, `reserve_wash`, `city_tone`, `built_grain`, `park_void`, `arterial`, `fog_wash`, `block_label`, `rest_pin` |
| region | `principal_peak` (B-06), `spot_height` (B-08), `landform_name` (B-07), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `road_rust` (B-16), `caravan_halt` (B-18), `town_name` (B-19), `town_shield` (B-20), `reserve_wash` (B-24) | `contour_hair`, `river_fork`, `blazed_path`, `homestead`, `structure`, `cover_wash`, `city_tone`, `built_grain`, `park_void`, `arterial`, `fog_wash`, `block_label`, `rest_pin` |
| valley | `principal_peak` (B-06), `spot_height` (B-08), `landform_name` (B-07), `contour_hair` (B-11), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `river_fork` (B-14), `road_rust` (B-16), `blazed_path` (B-17), `caravan_halt` (B-18), `town_name` (B-19), `town_shield` (B-20), `homestead` (B-21), `structure` (B-23), `reserve_wash` (B-24), `cover_wash` (B-25), `city_tone` (B-57), `fog_wash` (B-37) | `block_label`, `rest_pin` |
| city | `principal_peak` (B-06), `spot_height` (B-08), `landform_name` (B-07), `contour_hair` (B-11), `relief_shade` (B-12), `coast_edge` (B-15), `river_line` (B-13), `river_fork` (B-14), `road_rust` (B-16), `town_name` (B-19), `city_tone` (B-57), `built_grain` (B-33), `park_void` (B-35), `arterial` (B-36), `fog_wash` (B-37) | `homestead`, `structure`, `block_label`, `rest_pin` |

In words: the country sheet draws principal peaks, relief shade, the river, the pooled shore, the rust coast road and the one shield, and nothing smaller than the one town (no height numeral, no ridge name, no settlement label of its own: the print letters the towns). The region sheet (sheet one) adds heights, ridge names, caravan halts, town names and reserves drawn as a named wash; contour hair, river forks, blazed paths, homesteads, structures, cover, city tone and fog wait for the valley sheet. The valley sheet adds those, so every land hex carries its six. The city sheet adds built grain, park voids, ocher arterials and fog over the grain; no homestead or structure inside a painted city.

What arrives on a sheet stays on every closer sheet: the relief shading, the pooled shore, the river, the rust coast road and the principal peaks from the country sheet; the one shield at Aldorūs on the country, region and valley sheets.

**The blank-hex six.** From the valley entry (z 6.0, rank 5) on, no land hex inside the window may be empty: each carries the six classes its ground class names, each instance sourced inside the hex. Every member of every six arrives by z 6.0 (homestead, city tone and fog are rank 5). The ruin six's `old_survey` item is the Elder Chart's old name, which stands only while the Elder Chart is on (off by default, the owner's choice), so that item is satisfied only then; the `--cells` read of F11 turns the Elder Chart on (`layers=old_survey,t`). Every `--cells` read is taken at z 7, the valley middle (`/fixtures/cells_read`).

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

Sheet one is the region sheet over the Pēshunor north coast: bbox x 1216 to 1760, y 1376 to 1664 (544 x 288 atlas px). In a 1280 x 800 window the whole box is on screen at `#view=1488,1520,5.10`. Draw it as it stands at **z 5.1** (the region band's middle). Everything below is the full recipe; a drafter needs nothing else.

### 6.1 Frame and base

- Canvas: the root element is exactly `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1216 1376 544 288" width="1166.34" height="617.47">` (the sheet box at its z 5.1 size, 2.144 CSS px per atlas px; no `preserveAspectRatio`); every coordinate in atlas px. Every position this section lists is drawn exactly as listed, even where it or the text set from it falls outside the box (the numerals of heights #22 and #37 and the name of #37 lie below y 1664, and reserve polygons run past the edges): nothing is moved, shortened or dropped to fit, and the root viewport clips whatever falls outside.
- Land and water: the print's coast is given as one outline, `/paint/mask/sheet_one/land_d` (an SVG path in atlas px, 19 rings, fill-rule evenodd), derived from the base image. It is the only coast the drawing uses. Land = that path; water = the sheet box `M1216 1376 H1760 V1664 H1216 Z` followed by the same path, evenodd. Water is the open sea north of the coast (the NW corner west of Epēshu and the water between the islets included), Āglaz's water at the west edge (about x 1216-1265, y 1546-1608) and the water beyond the south-west shore (about x 1216-1239, y 1628-1664). Every print islet north of Epēshu is land, with its own ring. Put the four `defs` of `/paint/mask/sheet_one/svg/defs` (clip paths `#land` and `#water`, filter `#ink-off`, mask `#no-ink`) in a `<defs>` before the base, with `<land_d>` and `<water_d>` replaced by those two paths and `<base_href>` by the base href of the next item. Nothing inside `clipPath`, `mask` or `filter` carries a fill or stroke attribute, and the outline is never stroked as a line of its own.
- Base: `docs/filigree/spec/assets/sheet-one-base.jpg` is the print over exactly this box at 2 px per atlas px (1088 x 576 px; origin 1216, 1376; see `sheet-one-base.json`). Embed it as `<image href="<base_href>" x="1216" y="1376" width="544" height="288"/>` before the first layer group, where `<base_href>` is the relative path from the directory the drawing file is written in to `docs/filigree/spec/assets/sheet-one-base.jpg`, so the print shows when the file is opened from disk: `assets/sheet-one-base.jpg` for a drawing in `docs/filigree/spec/`, `../../spec/assets/sheet-one-base.jpg` for a drawing at `docs/filigree/<dir>/<subdir>/sheet-one.svg`. The `#no-ink` mask's `<image>` takes the same `<base_href>`. Never a `data:` URI, never an absolute path, never a copy of the asset: the drawing writes no file but itself. The print is the paper: the bone paper of the sheet is the print itself, never a flat fill. The print's own lettering, rings, dotted roads, coast stroke and dashed sea-lanes stay exactly as printed and at full dark ink: nothing moves them, and no wash lies over them. Every wash element (relief cells, sea wash, shore band, reserve washes) carries `mask="url(#no-ink)"`, the mask of `/paint/mask/sheet_one/svg/defs` built from this same base image: it is black (wash alpha 0) wherever the print is darker than luma 110 and white (wash kept) where it is lighter than about luma 123. Only drawn line work (the rust road and its casing, the rivers) and the overlay marks and type may cross printed ink.
- On the print: dark rings are settlements (a double ring is a major city); dotted lines are major roads; solid black lines are rivers; the large spaced capitals (L E P O N ..., P Ē S H U N O R, D R A N I M O S, A U R A - H O T H - H A N A T H) are region lettering.

### 6.2 Layers and colours

Sheet one paints exactly five layers, in this order, one `<g id="layer-<id>">` each: **relief, water, rust_road, reserves, names_heights**. It paints no contours, no homesteads, no city grain and no fog.

| layer | what | colours (day) |
|---|---|---|
| `layer-relief` | shadow wash, then light wash, per hex (6.3) | relief_shadow `#a8966c`, relief_light `#dac38a` |
| `layer-water` | flat sea wash, pooled shore band, the two rivers | water `#a3aa8b` (alpha 0.45), water_pool `#90916c` (alpha up to 0.75), river line wet_blue_water `#2f5668` |
| `layer-rust_road` | casing, then the road | casing label_halo `#efe6cf`, road rust_road `#7e2f1c` |
| `layer-reserves` | the reserve washes | reserve `#b1ab72` (alpha 0.55), reserve_pool `#a39762` (alpha up to 0.80) |
| `layer-names_heights` | peak triangle, spot dots, halt diamonds, the shield, every name, height numeral and key line | label_ink `#2c2418` (all type), mark_ink `#3d2f1c` (marks), shield fill label_halo `#efe6cf` |

Use only these hex values (or `none`). Washes are translucent: set `fill-opacity`, never a new colour. No stroke outlines a wash. No name carries a halo on the drawing (the live map keeps a tight halo only where a wash would push a name below 4.5:1 contrast).

### 6.3 Relief (`layer-relief`)

Light comes from the upper left (azimuth 315 degrees, altitude 45). Slopes facing north-west are lit, slopes facing south-east are shaded, flat ground is unpainted. The plateau south of the coast stands at 130 to 170 m and is nearly flat; the Aura-Hōth massif in the south-east rises to 328 m; the coast falls to the sea on the north.

Paint one 32 x 32 rectangle per listed hex (x, y = its top-left corner): first relief_shadow at the shadow alpha, then relief_light at the light alpha. Clip both to the print's land (where the print shows sea, paint nothing); the open sea gets no relief. On the drawing: put every relief rectangle in `<g clip-path="url(#land)" mask="url(#no-ink)">`, so the land outline of 6.1 decides land and the print ink stays dark.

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
| 1696, 1600 | 0.7 | - |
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

Hexes not listed (and every sea hex) get no relief paint.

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

- **Sea**: a flat water wash (`#a3aa8b`, alpha 0.45) over every part of the print that is water by the outline of 6.1, and over nothing else: on the drawing `<rect x="1216" y="1376" width="544" height="288" fill="#a3aa8b" fill-opacity="0.45"/>` inside `<g clip-path="url(#water)" mask="url(#no-ink)">`. Islets stay land tone; the NW corner west of Epēshu and Āglaz's water get the wash.
- **Shore**: along every shore, on the sea side only, a pooled band 5 atlas px wide that darkens toward the land: weight w = (1 - d/5)^2 at distance d from the shore, colour mixed from water `#a3aa8b` toward water_pool `#90916c` by w, alpha from 0.45 to 0.75 by w (the live bake). No stroke is added; the print's own coast stroke stays. On the drawing the band is the land outline itself stroked inside the same water-clipped, ink-masked group, after the sea wash: `<path d="<land_d>" fill="none" stroke="#90916c" stroke-opacity="0.6" stroke-width="10" stroke-linejoin="round"/>`. Half the stroke (5 atlas px) falls on the water side of every shore (mainland, every islet, Āglaz's shore), tight against the print's coast stroke and following every inlet; the land half is clipped away, so the band never lies on land and never crosses an islet.
- **Rivers**: solid wet_blue_water `#2f5668` lines, 0.7 atlas px wide (1.5 CSS px at z 5.1), round joins. Two rivers reach sheet one; no river and no fork lies east of x 1580, and sheet one has no river fork.

R1 (west, ends in Āglaz's water), head to mouth. It leaves the sheet's west edge and comes back; a short span is hidden under the capital L of the region lettering (draw it through as one line, the gap is only where the print's lettering covers it):

Head segment, leaving the sheet: (1221, 1444) → (1221, 1449) → (1219.75, 1456) → (1217, 1461) → (1216, 1463).

Re-entering and running to the mouth (the span from (1267.25, 1503.25) to (1288.5, 1529.5) is the stretch under the capital L): (1216, 1473.9) → (1224.75, 1470.1) → (1232.25, 1473.25) → (1239, 1474) → (1237.9, 1478.25) → (1244.75, 1486.4) → (1249.75, 1487.6) → (1257.25, 1483.25) → (1263.5, 1484.5) → (1268.5, 1492) → (1265.4, 1498.25) → (1267.25, 1503.25) → (1288.5, 1529.5) → (1291, 1533.25) → (1284.75, 1538.25) → (1274.75, 1535.75) → (1271.6, 1539.5) → (1273.5, 1544.5) → (1272.25, 1549.5) → (1272.25, 1554.5) → (1274, 1559.5) → (1271, 1560.75) → (1266, 1557) → (1262.25, 1554.5).

R2, the Aldorūs river (from its head south-west of Aldorūs to its mouth at the coast road ford, H1):

(1414.75, 1551.5) → (1416.25, 1547.5) → (1417.5, 1540) → (1418.75, 1530) → (1421.25, 1522.5) → (1425, 1518.75) → (1428.75, 1516.25) → (1433.75, 1516.25) → (1440, 1515) → (1447.5, 1511.25) → (1452.5, 1506.25) → (1458.75, 1500) → (1462.5, 1492.5) → (1463.75, 1486.25) → (1461.25, 1480) → (1455, 1475) → (1445, 1467.5) → (1440.5, 1461.25) → (1440, 1454).

### 6.5 The rust coast road (`layer-rust_road`)

One continuous rust line over the print's dotted coast road, never dotted, never broken, not even where print lettering crosses it (under the "hup" of Rhup and under AURA-HŌTH it runs straight through). Draw the casing first as one `<path id="road-casing">` (label_halo `#efe6cf`, 1.9 atlas px wide; the reserves' road cut of 6.6 reuses it), then the road (rust_road `#7e2f1c`, 0.95 atlas px wide; 2 CSS px at z 5.1), round joins and caps. It runs from the west edge into Epēshu, along the coast through Sokundo, Kanae, Rhup, Tamaron and Mago, and leaves at the south-east corner:

(1216, 1453.5) → (1221, 1451) → (1231, 1444.75) → (1239.75, 1438.5) → (1241, 1426) → (1239.75, 1413.5) → (1248.5, 1408) → (1256, 1409.8) → (1262.3, 1418.5) → (1269.8, 1434.8) → (1278.5, 1443.5) → (1291, 1451) → (1303.5, 1456) → (1318.5, 1459.3) → (1331, 1457.3) → (1341, 1451) → (1351, 1444) → (1358.5, 1443) → (1376, 1447.3) → (1391, 1451) → (1406, 1454.8) → (1421, 1458.5) → (1440.5, 1460.5) → (1455, 1457) → (1466, 1452.3) → (1478, 1450) → (1483.75, 1457.5) → (1487.5, 1467.5) → (1490, 1477.5) → (1495, 1486.25) → (1505, 1489.5) → (1517.5, 1490) → (1523, 1489.5) → (1521.25, 1493.75) → (1518, 1502.5) → (1521.25, 1512.5) → (1530, 1522.5) → (1540, 1532.5) → (1550, 1538.75) → (1560, 1540) → (1566.9, 1540.6) → (1573.75, 1542) → (1578, 1550) → (1583, 1558.75) → (1591, 1562) → (1596.25, 1567.5) → (1603.75, 1574.4) → (1612.5, 1577) → (1624, 1577.5) → (1634, 1580.6) → (1648, 1577) → (1654.4, 1573.75) → (1657, 1570.6) → (1657.75, 1563) → (1658.75, 1553) → (1666, 1558.75) → (1670, 1563) → (1673.75, 1568.75) → (1678, 1576) → (1682.5, 1580) → (1689.4, 1582.5) → (1692.5, 1590) → (1695, 1595) → (1700, 1597) → (1703.5, 1606.5) → (1706, 1619) → (1708.5, 1631.5) → (1711, 1641.5) → (1718.5, 1649) → (1733.5, 1651.5) → (1748.5, 1654) → (1760, 1659).

It passes the settlement rings at Epēshu (1236.1, 1415), Sokundo (about 1478, 1450 on the print), Kanae (about 1523, 1489.5 on the print), Rhup (1566.9, 1540.6), Tamaron (1658.75, 1553) and Mago (1689.4, 1582.5), and crosses the Aldorūs river at the ford H1 (1440.5, 1460.5). The canon Sun Road trace shipped in the atlas lies off this printed road and is not used.

The print's other dotted roads (Āglaz to Rēketis, the south road from about 1263, 1560 to 1243, 1664, and Āglaz's approach from the west edge at y 1529) are left as printed: only the coast road is inked on sheet one.

### 6.6 Reserves (`layer-reserves`)

A reserve is every forest-and-pine cluster of the sim's seeded biome grid (seed `epeshu`) of at least 1024 cells, clipped to the print's land and kept off settlement footprints. Each is a wash of reserve `#b1ab72` at alpha 0.55, pooled inward to reserve_pool `#a39762` over its outer 3 atlas px (alpha up to 0.80), with no outline and no pin; the wash is cut away under the rust road and its casing. On the drawing every reserve wash sits in `<g clip-path="url(#land)" mask="url(#no-ink)">`: it stops at the coast of 6.1 and never greys a print letter, ring or dotted road under it.

On the drawing, exactly (`/sheet_one/draft/reserves/*/svg`, `/sheet_one/draft/reserves_svg`, `/paint/pooled_edge/reserve/svg`):

- `layer-reserves` holds one `<g clip-path="url(#land)" mask="url(#no-ink)">`, and inside it one `<g mask="url(#no-road)">` holding every reserve in list order (W1 to W9). `<poly>` below is `M` + the reserve's points + `Z`.
- Per reserve W<n>, first its wash `<path d="<poly>" fill="#b1ab72" fill-opacity="0.55" data-class="reserve_wash" data-rank="4" data-of="W<n>" data-name=""/>`, then its pooled edge `<path d="<poly>" fill="none" stroke="#a39762" stroke-opacity="0.55" stroke-width="6" stroke-linejoin="round" clip-path="url(#res-W<n>)" data-class="reserve_wash" data-rank="4" data-of="W<n>"/>`. The pooled edge carries no `data-name` (`data-name=""` sits once per reserve, on its wash).
- The pooled edge is the reserve's own outline stroked 6 atlas px wide and clipped to its own polygon, so only the inner 3 atlas px stay: there reserve_pool at 0.55 over the 0.55 wash gives alpha 0.55 + 0.55 x 0.45 = 0.80 at the edge, falling to the flat 0.55 at 3 atlas px in. On the drawing this one 3 atlas px step stands for the falloff w = (1 - d/3)^2 of `/paint/pooled_edge` (the live bake draws the curve), as the shore's single stroke does in 6.4.
- The cut under the road is a mask made from the casing itself: the casing path of 6.5 carries `id="road-casing"`, and the drawing adds to its `<defs>`, after the four of 6.1: one `<clipPath id="res-W<n>"><path d="<poly>"/></clipPath>` per reserve; `<filter id="road-off" filterUnits="userSpaceOnUse" x="1216" y="1376" width="544" height="288" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 -1 1 0 0 0 -1 1 0 0 0 -1 1 0 0 0 0 1"/></filter>`; `<mask id="no-road" maskUnits="userSpaceOnUse" x="1216" y="1376" width="544" height="288"><use href="#road-casing" filter="url(#road-off)"/></mask>`. The mask is white everywhere but black on the casing's footprint (1.9 atlas px, round caps and joins), so the reserves vanish exactly where the casing lies and the road layer painted before them shows through unwashed. No buffer polygon is computed, and nothing inside these `clipPath`, `mask` and `filter` elements carries a fill or stroke attribute. Its name sits at the cluster's centroid (section 6.7). Polygons (closed, atlas px, clip to the sheet's box):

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

Type: EB Garamond, named by `font-family="'EB Garamond','EB Garamond fb',serif"` only; the drawing neither embeds nor links a font file (`/label_ranks/faces/embedding`). Sizes (`/sheet_one/draft/type`): town names upright 600, 13 CSS px (6.06 atlas px at z 5.1); the principal peak's name italic 400, 13 CSS px (6.06 atlas px), letter-spaced 0.08 em; ridge and promoted-top names (`landform_name`) italic 400, **12 CSS px (5.60 atlas px)**; reserve names italic 400, 12 CSS px (5.60), letter-spaced 0.15 em; halt names upright 400, 12 CSS px (5.60); height numerals upright 400, lining figures, 12 CSS px (5.60). All type is label_ink `#2c2418`. Positions below give the start of each text's baseline (`text-anchor="start"`) at z 5.1.

**Marks** (mark_ink `#3d2f1c`, drawn under the type):

- The principal peak: a filled triangle 9 CSS px across (4.2 atlas px) on its summit cell: equilateral, point up, base 4.2 atlas px and height 3.64 atlas px, its centroid on the summit point, fill mark_ink, no stroke. On the drawing exactly `<path d="M1649.06 1601.64 L1651.16 1605.27 L1646.96 1605.27 Z" fill="#3d2f1c"/>`.
- Every ridge and promoted top: a spot dot 3 CSS px across (1.4 atlas px) on its cell, drawn even where its name is held back: `<circle cx="<x>" cy="<y>" r="0.7" fill="#3d2f1c"/>` centred on the heights table's point, no stroke.
- Caravan halts: a hollow diamond 7 CSS px across (3.3 atlas px), 1 CSS px stroke: a square turned 45 degrees, both diagonals 3.3 atlas px (half-diagonal 1.65) measured on the stroke's centre line, centred on the halt point, `fill="none" stroke="#3d2f1c" stroke-width="0.47"`. On the drawing exactly H1 `M1440.5 1458.85 L1442.15 1460.5 L1440.5 1462.15 L1438.85 1460.5 Z`, H2 `M1658 1530.35 L1659.65 1532 L1658 1533.65 L1656.35 1532 Z`, H3 `M1691 1566.35 L1692.65 1568 L1691 1569.65 L1689.35 1568 Z`.
- **The one shield**: only Aldorūs carries an overlay shield, its waystation's sign. A shield 12 x 14 CSS px (5.6 x 6.5 atlas px), fill label_halo `#efe6cf`, 1 CSS px (0.47 atlas px) mark_ink outline, no lettering. Its outline (`/sheet_one/draft/shield/shape`): flat top; straight sides down to the shoulder at 55 percent of the height; from each shoulder a quadratic curve, its control point on the side line at 80 percent of the height, to the point at the bottom centre. On the drawing exactly `<path d="M1438.1 1524.25 H1443.7 V1527.83 Q1443.7 1529.45 1440.9 1530.75 Q1438.1 1529.45 1438.1 1527.83 Z"/>` (in a 12 x 14 CSS px box: `M0 0 H12 V7.7 Q12 11.2 6 14 Q0 11.2 0 7.7 Z`). It hangs on the west side of the Aldorūs ring so the printed ring stays visible: centre (1440.9, 1527.5). Mark it `data-shield="Aldorūs"` (the value is the name of the town that bears it) with `data-x="1440.9" data-y="1527.5"`: the shield is exactly `<path d="M1438.1 1524.25 H1443.7 V1527.83 Q1443.7 1529.45 1440.9 1530.75 Q1438.1 1529.45 1438.1 1527.83 Z" fill="#efe6cf" stroke="#3d2f1c" stroke-width="0.47" data-class="town_shield" data-rank="1" data-of="Aldorūs" data-shield="Aldorūs" data-x="1440.9" data-y="1527.5"/>`. Kanae, Sokundo and every other ring get no shield, on any sheet. Exactly one shield is drawn.

**Town names** (class `town_name`, rank 3). All thirteen must-label names (the twelve towns plus Aura-Hōth) are lettered:

| name | anchor | arrives (z) | text start x, baseline y |
|---|---|---|---|
| Aura-Hōth (principal_peak, rank 1) | SW | 0 | 1616.6, 1613.3 (numeral 328 at 1616.6, 1620.2) |
| Epēshu | E (the shipped marker label) | 4.2 | 1244.2, 1419.1 |
| Sardil | NE | 4.2 | 1489.4, 1630 |
| Sokundo | E | 4.2 | 1483.1, 1446.3 |
| Aldorūs | E | 4.2 | 1454, 1529.6 |
| Kanae | NE | 4.2 | 1526.9, 1475.8 |
| Mago | SW | 4.2 | 1672, 1592.8 |
| Perōna | E | 4.2 | 1652.9, 1633.8 |
| Pharzeban | S | 4.2 | 1294, 1632.4 |
| Rhup | NE | 4.2 | 1571.4, 1532.1 |
| Āglaz | NE | 4.2 | 1239.4, 1547.7 |
| Rēketis | SE | 4.5 | 1285.2, 1562.6 |
| Tamaron | NE | 4.55 | 1663.3, 1541.4 |

Kind, ring and footprint of each place (`/sheet_one/draft/towns/*/kind`, `ring`, `footprint_r`, `anchor_point`; kind and anchor point from `maps-site/data/city-anchors.json`, ring = the centre of the printed ring on the base image; a footprint is measured from the ring on the drawing and from the anchor point on the live map):

| place | kind | footprint radius | printed ring (x, y) | anchor point (x, y) |
|---|---|---|---|---|
| Epēshu | capital (double ring) | 26 | 1237.75, 1414.75 | 1236.1, 1415 |
| Sokundo | town | 14 | 1477.25, 1450 | 1477.7, 1444.2 |
| Tamaron | town (double ring) | 14 | 1656.25, 1553.75 | 1657.9, 1548.3 |
| Sardil | town | 14 | 1482.25, 1636.25 | 1484, 1636.9 |
| Kanae | village | 9 | 1522.5, 1489.25 | 1521.5, 1482.7 |
| Rhup | village | 9 | 1566.25, 1540 | 1566, 1539 |
| Mago | village | 9 | 1689.25, 1582.5 | 1691.3, 1581.7 |
| Aldorūs | village | 9 | 1446.25, 1527 | 1448.6, 1527.5 |
| Rēketis | village | 9 | 1279.25, 1550.5 | 1279.8, 1551.5 |
| Āglaz | village | 9 | 1234.25, 1555.5 | 1234, 1554.6 |
| Pharzeban | village | 9 | 1305.25, 1620.25 | 1306.9, 1621.3 |
| Perōna | village | 9 | 1648, 1631.25 | 1647.5, 1631.7 |

Epēshu's name is the atlas's own capital marker label (shown from the region sheet); the overlay does not letter it twice on the live map, but the drawing letters it once at the marker label's place, as `town_name`.

**Heights.** Every window ridge (a heightfield summit with prominence of at least 15 m) in view and every promoted top (the highest hex top of each aligned 2 x 2 hex block that holds no ridge) is a landform block on the region sheet: its spot dot, its name (italic) and below it its height as a bare whole-metre numeral with no unit. A height is never drawn without its name record or triangle. The principal peak (prominence of at least 100 m inside a canon range) is the window's highest summit and takes the canon range name **Aura-Hōth**, with its triangle and its height 328. Sheet one holds 35 heights: the principal, 15 ridges and 19 promoted tops (four near-coincident tops are merged, below). The other two canon ranges' summits, Rhoshkhon (1460.52, 1709.27) and Sūs Gimīlīn (1580.31, 1716.56), lie south of sheet one. Minted names are not yet made (`tools/mint-names.js` is not built): each ridge and promoted top is recorded with the empty name "" (B-09, never a hand-made name), so on the drawing its spot dot carries `data-name=""`, no name text is written, and its numeral (class `spot_height`) stands beside that empty name record; "Aura-Hōth" is written as class `principal_peak`.

"On at 5.1" says whether the block's name and numeral stand at z 5.1 in the reference placement; a block that is not on at 5.1 shows only its dot on the drawing and gets its name by the zoom in "arrives". A block marked "yes" is drawn at its listed positions even where they fall outside the sheet box (#22's numeral at y 1675.5; #37's name and numeral at y 1670.9 and 1677.6): not moved, not dropped, clipped by the root viewport (6.1).

| # | kind | cell | point x, y | height (m) | prominence (m) | on at 5.1 | arrives (z) | anchor | name start | numeral start |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | principal | 51,50 | 1649.06, 1604.06 | 328 | 374.22 | yes | 0 | SW | 1616.6, 1613.3 | 1616.6, 1620.2 |
| 2 | ridge | 41,43 | 1329.27, 1399.9 | 43 | 49.41 | yes | 4.2 | N | 1324.8, 1389.7 | 1324.8, 1396.4 |
| 3 | ridge | 41,45 | 1321.98, 1441.56 | 46 | 48.38 | yes | 4.2 | SW | 1311, 1449 | 1311, 1455.7 |
| 4 | ridge | 44,44 | 1418.85, 1436.35 | 46 | 47.88 | yes | 4.2 | NW | 1407.8, 1426.1 | 1407.8, 1432.8 |
| 5 | ridge | 53,50 | 1724.06, 1606.15 | 64 | 46.59 | yes | 4.2 | SE | 1726.2, 1613.6 | 1726.2, 1620.3 |
| 6 | ridge | 40,44 | 1301.15, 1423.85 | 42 | 43.81 | no (dot only) | 5.3 | - | - | - |
| 7 | ridge | 41,44 | 1341.77, 1426.98 | 35 | 38.41 | yes | 4.25 | NW | 1330.8, 1416.8 | 1330.8, 1423.5 |
| 8 | ridge | 41,44 | 1314.69, 1420.73 | 36 | 37.81 | no (dot only) | 5.15 | - | - | - |
| 9 | ridge | 39,43 | 1278.23, 1399.9 | 29 | 33.09 | yes | 4.2 | N | 1273.8, 1389.7 | 1273.8, 1396.4 |
| 10 | ridge | 40,44 | 1306.35, 1430.1 | 31 | 33.03 | yes | 4.2 | SW | 1295.3, 1437.5 | 1295.3, 1444.2 |
| 11 | ridge | 40,43 | 1295.94, 1397.81 | 24 | 31 | yes | 4.2 | S | 1291.5, 1405.2 | 1291.5, 1411.9 |
| 12 | ridge | 42,44 | 1348.02, 1418.65 | 29 | 30.53 | yes | 4.75 | SE | 1350.2, 1426.1 | 1350.2, 1432.8 |
| 13 | ridge | 42,44 | 1369.9, 1414.48 | 25 | 29.31 | yes | 4.2 | SE | 1372, 1421.9 | 1372, 1428.6 |
| 14 | ridge | 40,43 | 1308.44, 1407.19 | 23 | 24.94 | yes | 4.8 | E | 1310.6, 1405.8 | 1310.6, 1412.5 |
| 15 | ridge | 42,43 | 1357.4, 1407.19 | 19 | 23.38 | yes | 4.6 | NE | 1359.5, 1397 | 1359.5, 1403.7 |
| 16 | ridge | 41,44 | 1335.52, 1431.15 | 25 | 16.41 | yes | 4.75 | S | 1331.1, 1438.6 | 1331.1, 1445.3 |
| 18 | promoted | 52,49 | 1664.69, 1599.9 | 306 | - | yes | 4.6 | S | 1660.3, 1607.3 | 1660.3, 1614 |
| 19 | promoted | 49,49 | 1599.06, 1599.9 | 222 | - | no (dot only) | 5.8 | - | - | - |
| 21 | promoted | 45,51 | 1454.27, 1663.44 | 170 | - | yes | 4.2 | NW | 1443.3, 1653.2 | 1443.3, 1659.9 |
| 22 | promoted | 46,51 | 1473.02, 1661.35 | 165 | - | yes | 4.2 | SE | 1475.2, 1668.8 | 1475.2, 1675.5 |
| 23 | promoted | 45,49 | 1444.9, 1596.77 | 164 | - | yes | 4.2 | NE | 1447, 1586.6 | 1447, 1593.3 |
| 24 | promoted | 43,51 | 1404.27, 1647.81 | 162 | - | yes | 4.2 | NE | 1406.4, 1637.6 | 1406.4, 1644.3 |
| 25 | promoted | 40,49 | 1294.9, 1580.1 | 154 | - | yes | 4.2 | E | 1297, 1578.7 | 1297, 1585.4 |
| 26 | promoted | 46,49 | 1490.73, 1579.06 | 152 | - | yes | 4.2 | E | 1492.9, 1577.7 | 1492.9, 1584.4 |
| 27 | promoted | 43,49 | 1407.4, 1599.9 | 151 | - | yes | 4.2 | NW | 1396.4, 1589.7 | 1396.4, 1596.4 |
| 28 | promoted | 41,51 | 1343.85, 1645.73 | 150 | - | yes | 4.2 | NE | 1346, 1635.5 | 1346, 1642.2 |
| 29 | promoted | 40,47 | 1285.52, 1535.31 | 147 | - | yes | 4.2 | E | 1287.7, 1533.9 | 1287.7, 1540.6 |
| 32 | promoted | 43,46 | 1404.27, 1487.4 | 143 | - | yes | 4.2 | NW | 1393.3, 1477.2 | 1393.3, 1483.9 |
| 33 | promoted | 44,46 | 1420.94, 1489.48 | 143 | - | yes | 4.2 | N | 1416.5, 1479.3 | 1416.5, 1486 |
| 34 | promoted | 39,50 | 1270.94, 1628.02 | 142 | - | yes | 4.2 | E | 1273.1, 1626.6 | 1273.1, 1633.3 |
| 35 | promoted | 46,47 | 1475.1, 1512.4 | 141 | - | yes | 4.2 | NE | 1477.2, 1502.2 | 1477.2, 1508.9 |
| 36 | promoted | 39,45 | 1258.44, 1466.56 | 134 | - | yes | 4.2 | N | 1254, 1456.4 | 1254, 1463.1 |
| 37 | promoted | 54,51 | 1728.23, 1663.44 | 123 | - | yes | 4.2 | SE | 1730.4, 1670.9 | 1730.4, 1677.6 |
| 38 | promoted | 46,45 | 1473.02, 1471.77 | 103 | - | yes | 4.2 | SE | 1475.2, 1479.2 | 1475.2, 1485.9 |
| 39 | promoted | 48,47 | 1536.56, 1535.31 | 88 | - | yes | 4.2 | S | 1532.1, 1542.7 | 1532.1, 1549.4 |

Merged, not drawn (`/relief/near_coincident`: a promoted top within 8 atlas px of an earlier instance is drawn once, as that instance): #17 into #1 (Aura-Hōth), #20 into #19, #30 and #31 into #29. Numbers keep their gaps so every row keeps its id.

**Caravan halts** (class `caravan_halt`, rank 4, from z 4.7). A halt is a network node: a ford where a traced river meets a way, a sea-lane end, a stop of the Company's route, or the end of a sim caravan route. A halt point inside a settlement's footprint (radius 26 capital, 14 town, 9 village, 8 ruin) is not drawn: the ring is the waystation there. Aldorūs's waystation is the shield, named by the town name alone. Sheet one has three; their names are not yet minted, so the drawing draws each halt's diamond unlettered (`data-name=""`, no text); the text start is the box the minted name will take:

| id | point | source | name | anchor | text start |
|---|---|---|---|---|---|
| H1 | 1440.5, 1460.5 | ford where the Aldorūs river meets the coast road | "" (unminted) | SE | 1443.6, 1468.9 |
| H2 | 1658, 1532 | landing at Tamaron, start of the strait sea-lane | "" (unminted) | NW | 1636.9, 1527.6 |
| H3 | 1691, 1568 | landing at Mago, end of the north-coast packet sea-lane | "" (unminted) | NE | 1694.1, 1563.6 |

**Reserve names** (class `reserve_wash`, rank 4, from z 4.7, italic, letter-spaced 0.15 em). Their names are not yet minted: each wash is drawn unlettered (`data-name=""` on the wash, no text), and the text start is the box the minted name will take. Reserves W3 and W5 reach into the sheet but their names sit outside it.

| reserve | centroid | lettered at 5.1 | arrives (z) | anchor | text start |
|---|---|---|---|---|---|
| W1 | 1296.4, 1479 | yes | 4.7 | centroid | 1288.6, 1481 |
| W2 | 1541, 1655.1 | yes | 4.7 | cW | 1524.9, 1657.1 |
| W4 | 1397.8, 1586.7 | no | 5.65 | cN | - |
| W6 | 1486.3, 1579.8 | no | 5.25 | cW | - |
| W7 | 1672.3, 1645.8 | yes | 4.7 | cE | 1672.8, 1647.8 |
| W8 | 1293.4, 1587.4 | no | 5.4 | cW | - |
| W9 | 1564.9, 1549.7 | yes | 4.7 | cS | 1557.1, 1555.5 |

### 6.8 The key

The drawing carries a key in the open water east of Kanae and north of Tamaron (no print ink and no land in x 1598-1700, y 1461-1523), as nine `<text>` lines in `layer-names_heights`, label_ink, upright 400, 5.6 atlas px, `text-anchor="start"`, starting at x 1600, first baseline y 1468, then every 6.5 atlas px (baselines 1468, 1474.5, 1481, 1487.5, 1494, 1500.5, 1507, 1513.5, 1520). Each line carries the `data-class` and `data-rank` shown and no `data-shield`. Every class sheet one must draw is thereby carried by at least one `<text>`: town_name and principal_peak by their names, spot_height by the numerals, and the unminted (landform_name, caravan_halt, reserve_wash) and unlettered classes by their key lines:

| line | data-class | data-rank |
|---|---|---|
| shaded relief, lit from the upper left | relief_shade | 1 |
| the shore | coast_edge | 1 |
| river | river_line | 1 |
| the coast road | road_rust | 1 |
| the waystation shield | town_shield | 1 |
| height above the sea | spot_height | 3 |
| ridge or top name, above its height | landform_name | 3 |
| caravan halt | caravan_halt | 4 |
| forest reserve | reserve_wash | 4 |

On the live map the same lines are the table map's legend; "height above the sea" is its only line about heights.

### 6.9 Drawing format

- One `<g id="layer-relief">`, `<g id="layer-water">`, `<g id="layer-rust_road">`, `<g id="layer-reserves">`, `<g id="layer-names_heights">`, in that order, and no other `layer-` group.
- Every label is a `<text>` with `data-class` (its class id) and `data-rank` (its rank number), positioned in atlas px. The principal peak's name is `principal_peak` rank 1; its numeral `spot_height` rank 3; ridge and top names `landform_name` rank 3 with numerals `spot_height` rank 3; towns `town_name` rank 3; halts `caravan_halt` rank 4; reserve names `reserve_wash` rank 4. Until `tools/mint-names.js` runs, ridge, top, halt and reserve names are empty records: their marks and washes carry `data-name=""` and no name `<text>` is written for them.
- Marks and washes (`/sheet_one/draft/marks/attributes`): every drawn mark and wash element also carries the `data-class` and `data-rank` of its class and a `data-of` naming its record: principal triangle `principal_peak` 1 `h1`; spot dot `landform_name` 3 `h<n>` (n = its heights-table number); halt diamond `caravan_halt` 4 `H1`-`H3`; reserve wash `reserve_wash` 4 `W<n>`; the shield `town_shield` 1 `Aldorūs`; relief rectangle `relief_shade` 1; sea wash and shore band `coast_edge` 1; river `river_line` 1 `R1`/`R2`; road and casing `road_rust` 1. Height numerals and name texts carry `data-of` of their record too (`h<n>`, the town name). `data-name=""` goes only on the spot dots, halt diamonds and reserve washes, never on a numeral, a name or any other element. Only `<text>` elements are labels.
- Fills and strokes only as the hex values in 6.2 (or `none`).
- Nothing of these classes appears on sheet one: contour_hair, river_fork, blazed_path, homestead, structure, cover_wash, city_tone, built_grain, park_void, arterial, fog_wash, block_label, rest_pin. In particular there are **no homestead dots or names, no contour hair, no blazed paths and no fog** on sheet one.

## 7. Label ranks, type and placement (`/label_ranks`, `/spacing`)

Rank decides when a name appears, never how it is inked. Every class has one rank and arrives at its rank's absolute threshold; no class is exempt:

| rank | threshold z | classes |
|---|---|---|
| 1 | 0 (whole chart) | principal_peak (name; its height joins at 4.2), town_shield, relief_shade, coast_edge, river_line, road_rust |
| 2 | 3.4 (`Z_TIER_B`) | old_survey (only while the Elder Chart is on), muster_day, shut_way |
| 3 | 4.2 (region entry) | town_name, landform_name (ridges and promoted tops), spot_height |
| 4 | 4.7 | caravan_halt, reserve_wash |
| 5 | 6.0 (valley entry) | contour_hair, river_fork, blazed_path, cover_wash, homestead (dot, then name), fog_wash, city_tone (filigree pane `pFilCityTone`); knoll names and heights of every land hex top |
| 6 | 6.5 | structure |
| 7 | 7.5 (city entry) | built_grain, park_void, arterial (the lines and grain) |
| 8 | 8.5 | city names: arterial, quarter and street names (section 9) |
| 9 | never | block_label, rest_pin |

- **Type**: one family, the atlas's shipped EB Garamond faces only (400 upright, 400 italic, 600 upright; no new font file). The live map adds no `@font-face`: `maps-site/index.html` already loads the shipped woff2 files and the local fallback family `'EB Garamond fb'`, and the filigree names them by font-family only; the sheet-one drawing likewise names them only and embeds or links no font file (`/label_ranks/faces/embedding`); one ink (`--ink`, label_ink); only two sizes, 12 and 13 CSS px. Landform names are italic, everything else upright. Principal peak: italic 400, 13 px, letter-spaced 0.08 em. Ridge and knoll names (rank-3 landform names): italic 400, **12 px**. Town names: upright 600, 13 px. Halt and homestead names: upright 400, 12 px. Reserve names: italic 400, 12 px, letter-spaced 0.15 em. City names: upright 400, 12 px, letter-spaced 0.05 em. A phone draws every name at its desktop size; type never shrinks to fit (coarse floor 12 px, upright and italic).
- **Marks and names**: a mark (dot, triangle, diamond, shield) is present from its rank threshold; its name and numeral from the name's own baked threshold `z_desktop` (never below the class threshold, never past its sheet's band end). A height numeral never stands alone.
- **The placement pass**: one ranked, weighted, greedy pass in CSS px over the window's labels. Obstacles first (marks, shown shipped labels), then names that have already arrived in arrival order, then new names by rank, class order (principal_peak, town_name, landform_name, caravan_halt, reserve_wash, homestead, city names), weight and id. Each tries its anchors in order NE, E, SE, NW, W, SW, N, S (reserve names: centred, then N, S, E, W), rejects any that breaks the gap, takes the first whose box covers no more than 2 percent printed ink (plus 0.05 per road or river crossing), else the cheapest free anchor; with none free it is held back. No randomness.
- **Gap**: name boxes keep **6 CSS px** apart on a fine pointer (desktop) and **8 CSS px** on a coarse pointer (phones 390 x 664, 412 x 839, 844 x 340). There is no count budget: the gap is the budget. The perf ceilings of section 18 and the city's `label_cap` are measurements; none ever holds back, drops or delays a name.
- **Held back, never dropped**: a held name arrives at the latest by min(its desktop threshold + 0.5, the end of its sheet's band), taking at that bound the first anchor that keeps the gap; there is no gap-0 fallback. Every `z_desktop` is below its sheet's band end. A principal peak's name is never held back on the country sheet: its `z_desktop` is 0 and at its bound it takes any free anchor, so the range names stand across the whole country band. Once arrived, a name is placed first at every closer zoom with its previous anchor tried first; it is never dropped, generalised, shrunk or replaced by a pin, and its mark never moves. A forced overlap is a bake error.
- **Desktop reference bake**: `tools/filigree-labels.js` runs the pass for the desktop profile and writes `maps-site/data/filigree-labels.json` (each name's `z_desktop` and anchor steps); the live desktop pass reproduces it.
- **The print's lettering**: never moved or masked. An overlay name on printed ink moves along its anchors to the cleanest one while its mark stays on its cell. The print-ink mask `maps-site/data/filigree-ink.png` (1 bit per atlas px over the window, ink darker than grey 90 on the z5 tiles) feeds the ink cost; printed ink never holds a name back.
- **Selective masking**: overlay names carry no halo by default; contour hair, form lines, blazed paths and fog are erased under every name box plus 2 CSS px; relief, cover, reserve wash and city tone drop to 40 percent there; the rust road, rivers, forks, marks, the shield, notices and the print are never knocked out.

## 8. Arrival and the ease (`/appear`)

Presence is decided on the settled zoom. Below its threshold a feature is hidden at once on the live zoom and removed at the next settle; nothing fades in below its threshold. After arriving, ink eases in on opacity only over 200 ms, at most **0.25 zoom or 250 ms**; a name starts 50 ms after its own ink, so a name arrives **at or after its ink**, never before. Under reduced motion it is instant. No ease starts mid-gesture. No class is exempt: the filigree city tone (pane `pFilCityTone`) arrives at z 6.0 and eases like every other ink; the shipped `pCityWash` tone keeps its own overlayOpacity crossfade (z 6.8 to 7.8), which the filigree never touches (S-s01-08).

## 9. The city sheet (`/city_rule`)

- **Where**: z >= 7.5 inside a painted city's footprint, up to the city's `cityMaxZ` (Epēshu 9.88). A seeded village or town plan never switches the sheet: it keeps its own grain rules (park primitive, widest-road ocher, S-s03-04/05) on the valley sheet.
- **Inside the city_grain step**, bottom to top: city tone (the painted city's print-hue wash, drawn by the filigree in `pFilCityTone` from z 6.0 under the shipped `pCityWash` crossfade; never a palette colour, never a label), built grain (rose-brown `#95594f`, fine and aperiodic: tone at z 8, a textile from 8.3 to 9.3, structure deeper), park voids (green, never outlined, edged by a pooled band: on Epēshu the Māmban, the Necropolis grove and the temple lawns), the ocher arterial (`#a46a14`, on Epēshu the Road That Walks with the Sun through the Forum), and contour hills (the 5 m lines where the ground is high, clipped to the chart's own coast). Fog follows.
- **Fog** lies over the built grain only, never over a name: its own non-interactive pane `pFog` (460) above the city chart and below every name, halo and mark pane, cut away inside every name box and halo, and knocked out where the print below is dark ink. Its shape is seeded per fog cell by `mulberry32(xmur3('fog_wash|' + cx + ',' + cy + '|' + snapshotDay)())`: from the **place and the snapshot day** (snapshotDay = the snapshot's `cried_ab` − 494280, so a DM file with `sim_days` null still seeds it), never the wall clock, `Math.random` or a sim weather state. Strength: absent below z 6 (rank 5), easing from 0 to 0.32 by z 6.25, 0.32 to 7.5, thinning to 0.12 at 9.3. Fill from the wash recipe (drafting value `#d8c698`), at most alpha 0.55.
- **Type**: **no block, house, lane or yard carries a label, at rest or ever**. Arterial, street and quarter names are rank 8 and arrive at **z 8.5** (the rank-8 threshold), one whole zoom step above the city entry (7.5); below it none is drawn or counted. City type comes only from data: the arterial's name and Epēshu's quarter names from the chart's points; every street that chart-pois.json or a seeded plan names is lettered from 8.5 through the pass, and an unnamed street stays unlettered (no name exists; none is minted in this job).
- **No cap on names**: city names follow the gap-only pass of section 7 on every profile; held names arrive by threshold + 0.5 (z 9.0) or band end. `label_cap` 24 (names in any 1280 x 800 city view) is a measurement ceiling like section 18's: the capture records `label_count` against it and a breach is reported against the placement data, never met by holding back, dropping or delaying a name.
- **Nothing at rest**: no pin, roundel, icon, badge, cartouche or floating control; the chart's own printed badges are its legend. Halos stay invisible at rest on every pointer; a tap on a halo's footprint opens its card; a 600 ms long-press names a halo without opening a card. Taps go through one resolver: one drawn glyph centre within 22 CSS px opens its card, two or more open a chooser nearest first; every interactive glyph's hit pad is exactly 44 CSS px on a coarse pointer (up to 44 on a fine one) and never decides a tap.

## 10. Overlays (`/overlays`)

Six switchable overlays, stacked bottom to top in this order (`/overlays/order`, also the canonical id order of the `layers` address value):

| order | id | player-facing row | group | where | sheets | default |
|---|---|---|---|---|---|---|
| 1 | `old_survey` | The Elder Chart | under | `tilePane` zIndex 0, **under the live base**; ink in `pFilElderInk` 401 | all | off |
| 2 | `blazed_paths` | Blazed paths | over | `pFilPath` 470 | valley | on |
| 3 | `structures` | Raised halls and steadings | over | `pFilStruct` 472 | valley | on |
| 4 | `caravan_halts` | Caravan halts | over | `pFilHalt` 474 | region, valley | on |
| 5 | `muster_days` | Muster days | top | `pFilMuster` 648 | all | off |
| 6 | `shut_ways` | Shut ways | top | `pFilShut` 649 | all | off |

- The Elder Chart, muster days and shut ways are must-when-switched-on (B-40, B-41, B-42): drawn on every sheet of their band whenever on, off by default by the owner's choice (`/overlays/must_when_on`).
- Structure marks lie under the halts and over the ways. The herald's tidings (muster days and shut ways) sit **above everything** the table map inks, with only the halos, tooltips and popups higher; they swap between sessions without redrawing anything else.
- **The Elder Chart** (internal id `old_survey`; never called "old survey" to players) is a second copy of the base from the imperial or war-era tiles (`era`, default imperial), added under the live base. Fade mode: with m its mix (default 0.5) and b the base opacity at this zoom, the live base takes b x (1 - m) and the Elder Chart b. Side by side: `compare=c` (0 < c < 1) clips the live base so the strip left of c x width shows the Elder Chart; the divider has a 44 px hit area and its own keyboard slider ("Where the elder days end"). Its era choices read "Imperial (the golden age)" and "War of the Patrons (1124-1133)"; a same-era choice reads "The live chart already shows these days."
- Pulling an overlay, changing the era or mix, or swapping the tidings changes only that layer group, its pane and the base opacity: every other node is kept and the page never reloads.

## 11. The address (`/hash`) and the switch (`/toggle`)

- Views are written `#view=x,y,z&filigree=1&...`. Today the moveend writer (anchor `!/^#view=/.test(location.hash)`) rewrites the hash to `#view=x,y,z` and drops trailing params; the build's first unit makes it keep them.
- Key order: the entity key or `view`, then `filigree`, `sheet`, `at`, `era`, `layers`, `compare`, `notices`, each only when not default, then unknown keys verbatim. `sheet`, `at`, `layers`, `compare` and `notices` act only with the switch on and stay dormant otherwise.
- `layers` grammar: items joined by `;`, each `id[@key=val...],<t|f>[,<op>]`, ids in the order of section 10; a tolerant reader drops bad items silently; a canonical writer writes only non-default items so that write(parse(write(s))) = write(s).
- The switch: the address key `filigree` (1 on, 0 off) and the layers-list row "❦ The table map"; its child rows exist only while it is on. Default off on every device until the owner flips it after the review job; a coarse pointer flips only after the phone checks pass. With it off the atlas is exactly today's: no filigree pane, element or request. The request test counts the sparse page's requests whose URL matches `/toggle/sparse/no_request_for` (data/filigree-*, data/rivers.json, notices/*, tiles-imperial/, tiles-war/); that count is `net.toggle_off_requests` (`/toggle/sparse/request_count`).

## 12. The herald's tidings file (`/notices`)

The tidings are untrusted JSON: `{schema: "annals-notices/1", date, made, seed, sim_days, cried_ab, notices}`, each notice `{id, kind, voice, start_ab, end_ab, geom}` plus optional `place`, `text`, `way`, `detour`. Days are A.B. days, (year - 1) x 360 + day of year; sim day d is 494280 + d. Kinds: muster days (levy muster on the sling-field, the army in the field, bandit-held country, a dragon's flight, Tamar's dark hour) and shut ways (flooded ford, rockfall on the pass, plague-watched gate, gate shut for war, hungry town with gates barred, bandit-held road). Voices: the levy-master's board, the innkeeper's slip, an old local's word, the gate-watch's word, the herald's cry. The list reads "Cried the <day>, <year> A.B." for a current snapshot, "last cried, <n> A.B." for a kept one, "No tidings have been cried." when none. The committed sample `maps-site/notices/sample.json` is made only from seed `epeshu` at **simDays 400** (cried_ab 494680) by `tools/filigree-notices.js`, never from the wall clock. The sim keeps the tidings the same way (S-s04-31): it loads from the same sources, keeps the last snapshot that passed the checks in the same keep (Cache API `filigree-notices`, else localStorage `filigree-notices-kept`), and shows a kept one as "last cried, <n> A.B." from its own `cried_ab`, never a device-clock date, outside world generation.

## 13. Palette (`/palette`) and paint (`/paint`)

Line work and type use named tokens; washes use colours sampled from the print's own hue.

| token | day | night | use |
|---|---|---|---|
| `bone_paper` | `#c2ad7b` | `#404b67` | Reference only: the print itself, sampled inland in sheet one. Never painted as a fill. |
| `label_ink` | `#2c2418` | `#f4ecd4` | Every landform, homestead, town, river-fork and notice name. |
| `label_halo` | `#efe6cf` | `#0b1424` | Halo behind overlay names, casing under the rust road, fill of the one town shield. |
| `water_ink` | `#1c3a4a` | `#d3ecf4` | Names of rivers and seas, where any are set. |
| `mark_ink` | `#3d2f1c` | `#eadfbf` | Point marks: peak triangle, spot-height dot, homestead dot, structures, caravan halts, shield outline. |
| `rust_road` | `#7e2f1c` | `#f0a27c` | The one continuous coast road over the dotted print road. |
| `ocher_arterial` | `#a46a14` | `#a46a14` | Top road class through the painted city. Same value day and night (the chart is not inverted). |
| `rose_brown_block` | `#95594f` | `#95594f` | Built grain strokes in seeded city plans. Same value day and night. |
| `contour_hair` | `#7a6248` | `#b9a98c` | 5 m contour hairlines and city contour hills. |
| `wet_blue_water` | `#2f5668` | `#9fcfe0` | The traced river line. |
| `path_brown` | `#5c4024` | `#d9bd90` | Blazed paths, fine solid or dashed, never dotted. |
| `notice_red` | `#8e1f14` | `#ffb09a` | Muster-day and shut-way marks. |

- The **water wash is coloured from the sampled print hue** (`/paint/wash_recipe`), never a named palette hex; so are reserve, cover, fog, city-tone and relief washes. Per baked hex the bake samples the print colour under the wash on the z5 tiles (as washMake samples under a plan) and shifts it in CIELAB by the wash's offset (`/paint/wash_recipe/lab_offset`); fog and city tone apply the same recipe to the painted city's washMake sample in the browser. The values below (`/paint/wash_hex`) are the sheet-one drafting values only, the recipe applied to the sheet-one grounds. Drafting fills (day): water `#a3aa8b`, water_pool `#90916c`, reserve `#b1ab72`, reserve_pool `#a39762`, park `#667755`, park_pool `#4e603d`, chart_shore_pool `#5e8072`, plan_shore_pool `#668a89`, cover_wood `#a7a06b`, cover_tilth `#cdb97a`, cover_meadow `#bab071`, cover_marsh `#a7a377`, cover_sand `#d7c089`, cover_rock `#afa47f`, city_tone `#c5b180`, fog `#d8c698`, relief_shadow `#a8966c`, relief_light `#dac38a`.
- Each baked cell is within CIE76 delta E 10 of the print sampled under it, and each drafting value within delta E 10 of its ground (land `#c2ad7b`, sea `#afa77e`); each pool is darker than its fill. Pooled edges: shore band 5 atlas px (L* drop at least 4, at most 10), reserve band 3 (at least 3.5), park 0.5, chart shore 0.75. `/paint/pooled_edge/delta_lum` = 4: the minimum CIE L* drop the edge metric (band mean darker than interior mean) must show.
- Land and water: the live bake classifies the z5 tiles over the window (`/paint/mask`: ink below luma 110, clear land at R - B of at least 60); the sheet-one drawing uses the committed outline `/paint/mask/sheet_one` (section 6.1), derived from the base image by the same thresholds. On both, wash alpha is 0 on print ink, and every islet is land.
- Night: every line token swaps to its night value; each wash swaps to its `_night` fill at the same alpha; anything drawn over a city chart keeps its day values.
- Contrast: every name at least 4.5:1 against the sampled land and sea in both themes; meaningful line work (rust road, river, paths, notices) and marks at least 3:1. Contour hair is a faint texture exempt from the line test.

## 14. Relief, contours and heights (`/relief`)

- Source: the raw heightfield decode (never the sim's carved ground), clamped at 0 m and smoothed twice with a 1-2-1 kernel, baked offline by `tools/filigree-relief.js` into `filigree-relief.png`, `filigree-contours.json` and `filigree-heights.json`. Every filigree raster (the relief bake, each wash and its @2 file, the print-ink mask) is fetched as `<path>?t=<TILES_V>`; filigree JSON follows the atlas data rule (no-cache with ETag revalidation) (`/relief/fetch`, `/paint/bake/fetch`, S-s09-11).
- Shade: light from azimuth **315** (upper left), altitude 45, exaggeration 0.25; shadow a multiply wash (pane 403), light a soft-light wash (pane 404); clipped to the print's land; from the country sheet down.
- Contours from the valley sheet only: 5 m hair (about 1 px), index lines every 25 m, 2.5 m form lines in hexes of under 40 m relief, hachures on ground steeper than 6.67 m per atlas px; none on the country or region sheet.
- Heights: bare whole-metre numerals, **no unit**; legend "height above the sea"; the highest summit of each canon range in the window (prominence of at least 100 m where one exists; `/relief/principal_rule`) carries a triangle and range name from the country sheet and its height from the region sheet: Aura-Hōth (1649.06, 1604.06; 328 m), Rhoshkhon (1460.52, 1709.27; 191 m, the only window-run peak in its polygon) and Sūs Gimīlīn (1580.31, 1716.56; 143 m, at `--min-prom 1`, since no 15 m peak lies in its polygon); ridges (prominence of at least 15 m) and promoted tops arrive on the region sheet, a promoted top within 8 atlas px of an earlier instance merged into it (`/relief/near_coincident`); every land hex top as a knoll from the valley sheet. Window counts: 33 peaks, 3 principal (two from the 33, Sūs Gimīlīn from the 1 m run), 31 ridges, 77 promoted tops (89 promoted, 12 merged); 35 heights on sheet one. **No height numeral is drawn on the country sheet.**

## 15. Rivers (`/rivers`)

`maps-site/data/rivers.json` is traced from the print's solid black river ink (lettering, road dots, graticule and a 4.5 px coast band removed), bridges under lettering and mouth spans recorded; the heightfield gives only vertex height, flow direction and a `dem_supported` flag; no river comes from the heightfield alone or the sim. Rivers draw as solid lines from the country sheet down; forks only on the valley and city sheets, only where traced reaches meet. Window: 4 systems, 11 reaches, 4 forks, none on sheet one. Check: at least 9 samples in 10 within 3 atlas px of river ink.

## 16. Minted names (`/names`)

Canon first; only unnamed landform names, homesteads, blazed paths, caravan halts, reserves and Elder Chart names are minted, offline, by `tools/mint-names.js` from the Classical Patrinaic roots, keyed `class|cx,cy`, deterministic (no clock, no `Math.random`). Shapes: landform heads "Mount ", "Mārosh ", "High ", "Old "; homesteads end -ban or -ila; path tails " Drove", " Cairn-way", " Shrine-path"; halt tails " Ford", " Stair", " Landing", " Beacon"; reserve tails " Grove", " Chase", " Commons". Every minted name is marked `prov: "invented"`, listed in `docs/filigree/names-for-owner.md`, and carried into the gazetteer as invented; settlements are never minted; search and `#place` never list invented names.

## 17. Question cards (`/plates`)

With the switch on, the themes list gains two cards. "Where can we go this week?" shows only the rust road, the caravan halts with the Aldorūs shield, shut ways and muster days for the snapshot day and the seven after it, without moving the view. "What is around us?" shows the valley sheet's layers and sets the view on the Company's last route waystone at z 6.5. No other question card is added.

## 18. Performance (`/perf`)

During a gesture the p95 frame interval stays at most 33.3 ms and within 4 ms of the switch-off run; at settle no long frame over 200 ms and no filigree task over 50 ms; names in view at most 180 (desktop), 240 (retina desktop), 70 (phone portrait), 60 (phone landscape), 90 (tall phone), as measurements that never hold back, drop or delay a name; one placement pass per settle (at most 50 ms); relief, contours and washes are baked offline; a sheet entry on a phone adds at most 150 KB.

## 19. Prerequisites (`/prerequisites`)

| item | blocks | status | queued as |
|---|---|---|---|
| Traced road network | F3-B | open | Traced road network (USER FLAG) |
| Census second pass | F3-B | open | Census second pass — orphan ○ dots & unmarkered towns |
| Aldorūs sea note (trait "out of sight of the sea" vs the anchor record: sea 77 px NE) | F3-B | not queued | to queue: Filigree data — Aldorūs sea note |
| Drāmūz marker 35 px off its anchor | F3-B | not queued | to queue: Filigree data — Drāmūz marker, directly above Filigree 3 (closed when Anchor 3 · Rings, not labels is checked) |
| Hordon/Maeges anchor | F3-B | not queued | to queue: Filigree data — Hordon/Maeges anchor, directly above Filigree 3 (closed when Anchor 3 · Rings, not labels is checked) |
| Data fetch cache-busting | F3-D | open | Data fetch cache-busting |
| Tier-hidden markers intercept clicks | F3-D | open | Tier-hidden markers intercept clicks |
| Sim ↔ atlas continuity | F3-D | open | Sim ↔ atlas continuity |
| Uncharted-band softening | F3-C | open | Uncharted-band softening |
| Region-chart zoom-through | F3-C | open | Region-chart zoom-through |

Slice letters here are the spec's, not the bible's: slice C is the city (bible F3-D: city grain) and slice D the stack, overlays, plates and final gate (bible F3-C: fiction-stack layers and overlay hooks); the "blocks" column above follows the spec's letters. Slice A (ground: relief, rivers, washes) is built first and may be finished before the road and census items; slices B to D wait for "Traced road network" and "Census second pass". The coast-road unit takes its line from the traced print dots, never from the old Sun Road trace or the sea lanes. No filigree unit edits the anchor, marker or trait files. The river trace (`maps-site/data/rivers.json`) is not a prerequisite: a slice A unit builds it.

## 20. Fixtures, hook, capture, checks and generators

**Views** (`/fixtures/views`, frozen into `docs/filigree/gates/views.json`; each opened as `#view=x,y,z&filigree=1`; zoom = its band's middle):

| id | sheet | centre | zoom | mask | note |
|---|---|---|---|---|---|
| V1 | country | 1488, 1520 | 3.38 | - | sheet-one centre |
| V2 | region | 1448.6, 1527.5 | 5.1 | Aldorūs | Aldorūs |
| V3 | valley | 1448.6, 1527.5 | 7 | Aldorūs | Aldorūs |
| V4 | region | 1477.7, 1444.2 | 5.1 | Sokundo | Sokundo, C1 coast |
| V5 | valley | 1392, 1584 | 7 | - | F02 plateau |
| V6 | city | 1236.1, 1415 | 8.69 | - | Epēshu |
| V7 | region | 1448.6, 1527.5 | 5.1 | - | one-question plate; question card "Where can we go this week?" |

**Cells** (`/fixtures/cells_read`): every `--cells` read opens each fixture hex at its centre at z 7 (`#view=<cx>,<cy>,7&filigree=1`), past the valley entry where the six is complete; F11 (ruin) is read with the Elder Chart on (`&layers=old_survey,t`).

Masks: Settlement disc: radius max(96, 1.5 × footprint) atlas px. Every other anchor/marker in view: a disc of r = 48 atlas px, so the print's hand-lettered town names are covered as well.

**Hook** (`/hook/contract`, verbatim):

```
ATLAS.filigree = {on, classes, version, count(bbox)->{class:n}, names(bbox)->[{text,class,rank,x,y}], sparse(bool)}
- bbox is [x0,y0,x1,y1] in atlas px.
- count and names see only features whose pane opacity is > 0.5 and that intersect the viewport.
- sparse(true) equals the toggle off.
- All filigree code lives in one block /* FILIGREE */ … /* /FILIGREE */ in maps-site/index.html.
```

With the switch off the atlas holds only its twenty shipped panes (`/hook/pre_filigree_panes`): pRealm, pDistrict, pTrail, pLane, pWay, pRouteLine, pJTrail, pCityWash, pCity, pWater, pMajor, pMtn, pLesser, pSettle, pMinor, pOrigin, pFaction, pRouteWp, pJTrav, pCityPOI.

**Capture** (`/capture`, verbatim):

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

**Checks** per build slice (`/checks`; each command prints JSON, each expect is the pass condition):

Slice A:

- `A.rivers_overlap`: `node tools/filigree-check.js rivers_overlap`
  - expect: samples >= 100 and overlap >= 0.9
- `A.imhof_F01`: `node tools/filigree-check.js imhof_F01`
  - expect: n_nw > 0 and n_se > 0 and nw_mean > se_mean
- `A.coast_edge_V4`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V4 --modes dense --metrics edges --out /tmp/filigree-check/A-edge >&2 && cat /tmp/filigree-check/A-edge/metrics.json`
  - expect: edges.V4.band_mean < edges.V4.interior_mean and infra_error null
- `A.toggle_off`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V2 --modes sparse --metrics counts,net --out /tmp/filigree-check/A-off >&2 && cat /tmp/filigree-check/A-off/metrics.json`
  - expect: every value of filigree_counts_when_off is 0 (or it has no keys), panes_when_off as a set equals {pRealm, pDistrict, pTrail, pLane, pWay, pRouteLine, pJTrail, pCityWash, pCity, pWater, pMajor, pMtn, pLesser, pSettle, pMinor, pOrigin, pFaction, pRouteWp, pJTrav, pCityPOI}, and console_errors is empty, and net.toggle_off_requests = 0 (sparse-page requests matching /toggle/sparse/no_request_for)
- `phone`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1,V4,V5 --modes dense --phone 390x664@3 --cells docs/filigree/gates/hexes.json --metrics labels,phone --out /tmp/filigree-check/A-phone >&2 && cat /tmp/filigree-check/A-phone/metrics.json`
  - expect: phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0

Slice B:

- `B.one_shield`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1,V2,V3 --modes dense --metrics counts,labels --out /tmp/filigree-check/B-shield >&2 && cat /tmp/filigree-check/B-shield/metrics.json`
  - expect: views.V1.dense.counts.town_shield = 1, views.V2.dense.counts.town_shield = 1, views.V3.dense.counts.town_shield = 1, and in V1, V2 and V3 every entry of labels with class town_shield lies within 48 atlas px of x 1448.6, y 1527.5 (at least one such entry per view)
- `B.names_for_owner`: `node -e 'const fs=require("fs");const n=JSON.parse(fs.readFileSync("maps-site/data/filigree-names.json","utf8")).names;const t=fs.readFileSync("docs/filigree/names-for-owner.md","utf8");console.log(JSON.stringify({names:n.length,missing:n.filter(r=>!t.includes(r.name)).length,unmarked:n.filter(r=>r.prov!=="invented").length}))'`
  - expect: names > 0 and missing = 0 and unmarked = 0
- `B.gazetteer_prov`: `node -e 'const fs=require("fs");const r=f=>JSON.parse(fs.readFileSync("maps-site/data/"+f,"utf8"));const n=r("filigree-names.json").names,g=r("gazetteer.json"),inv=g.filter(e=>e.prov==="invented"),have=new Set(inv.map(e=>e.name));console.log(JSON.stringify({records:n.length,invented:inv.length,missing:n.filter(x=>!have.has(x.name)).length}))'`
  - expect: records > 0 and invented = records and missing = 0
- `phone`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1,V2,V3,V4,V5 --modes dense --phone 390x664@3 --cells docs/filigree/gates/hexes.json --metrics labels,phone --out /tmp/filigree-check/B-phone >&2 && cat /tmp/filigree-check/B-phone/metrics.json`
  - expect: phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0

Slice C:

- `C.city_rest_V6`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V6 --modes dense --metrics city --out /tmp/filigree-check/C-city >&2 && cat /tmp/filigree-check/C-city/metrics.json`
  - expect: city.pins_at_rest = 0 and city.block_labels = 0 and city.street_names_below = 0 and city.street_names_above > 0
- `C.fog_V6`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V6 --modes dense --metrics fog --out /tmp/filigree-check/C-fog >&2 && cat /tmp/filigree-check/C-fog/metrics.json`
  - expect: fog.opacity > 0 and fog.same_day_equal true and fog.diff_day_differs true
- `C.pooled_edge_V6`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V6 --modes dense --metrics edges --out /tmp/filigree-check/C-edge >&2 && cat /tmp/filigree-check/C-edge/metrics.json`
  - expect: edges.V6.band_mean < edges.V6.interior_mean
- `phone`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V6 --modes dense --phone 390x664@3 --cells docs/filigree/gates/hexes.json --metrics labels,phone --out /tmp/filigree-check/C-phone >&2 && cat /tmp/filigree-check/C-phone/metrics.json`
  - expect: phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0

Slice D:

- `D.stack_pull`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V2 --modes dense --metrics stack,tiles --out /tmp/filigree-check/D-stack >&2 && cat /tmp/filigree-check/D-stack/metrics.json`
  - expect: stack.node_identity_kept true, stack.reload false, stack.roundtrip_equal true, stack.moveend_keeps_params true, and base_requests = 0 under every key of tiles (at least one key)
- `D.appear_V2`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V2 --modes dense --metrics appear --out /tmp/filigree-check/D-appear >&2 && cat /tmp/filigree-check/D-appear/metrics.json`
  - expect: appear.steps > 0 and appear.violations is empty and appear.below_minzoom_visible is empty
- `D.toggle_off_requests`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V2 --modes dense,sparse --metrics net --out /tmp/filigree-check/D-net >&2 && cat /tmp/filigree-check/D-net/metrics.json`
  - expect: net.toggle_off_requests = 0 and console_errors is empty
- `phone`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1,V2,V3,V4,V5,V6,V7 --modes dense --themes day,night --phone 390x664@3 --cells docs/filigree/gates/hexes.json --metrics labels,phone --out /tmp/filigree-check/D-phone >&2 && cat /tmp/filigree-check/D-phone/metrics.json`
  - expect: infra_error null and console_errors is empty and phone.chrome_cover <= 0.0355 (docs/mobile/final.json /atlas/profiles/iphone13/chrome_cover/whole), and phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0, in both themes
- `D.phone_landscape`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1,V2,V3,V4,V5,V6,V7 --modes dense --themes day,night --viewport 844x340 --phone 844x340@3 --cells docs/filigree/gates/hexes.json --metrics counts,labels,phone --out /tmp/filigree-check/D-landscape >&2 && cat /tmp/filigree-check/D-landscape/metrics.json`
  - expect: infra_error null and phone.chrome_cover <= 0.027 (docs/mobile/final.json /atlas/profiles/landscape/chrome_cover/whole) and phone.overlaps = 0 and phone.hscroll false and phone.min_name_px null or >= 12 and phone.min_italic_px null or >= 12 and phone.wrong_taps = 0, in both themes; class parity (FM2): in every view, each class of that view's /sheets/<sheet>/must with an instance inside the 844 x 340 viewport has views.<V>.dense.counts > 0
- `D.phone_dom_V1`: `node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1 --modes sparse --phone 390x664@3 --metrics phone --out /tmp/filigree-check/D-dom-off >&2 && node tools/filigree-capture.js --views docs/filigree/gates/views.json --only V1 --modes dense --phone 390x664@3 --metrics phone --out /tmp/filigree-check/D-dom-on >&2 && node -e 'const r=f=>JSON.parse(require("fs").readFileSync(f,"utf8"));const a=r("/tmp/filigree-check/D-dom-off/metrics.json"),b=r("/tmp/filigree-check/D-dom-on/metrics.json");console.log(JSON.stringify({baseline_dom_nodes:a.phone.dom_nodes,dom_nodes:b.phone.dom_nodes,added:b.phone.dom_nodes-a.phone.dom_nodes,infra_error:a.infra_error||b.infra_error}))'`
  - expect: added <= 150 (/perf/phone_portrait_whole_chart_added_dom_max: phone.dom_nodes at V1 with the table map on <= the same with it off + 150) and infra_error null

The `phone` check of each slice stays one capture run at 390 x 664 (the gate the planning job reads); slice D's second phone profile (844 x 340, FM2 and FM8) and the V1 element count against the toggle-off baseline (FM9) are the two checks after it, because each needs its own `--phone` or a second run.

**Generators** (`/generators`; each writes the same bytes when run twice; a tool not yet built is skipped by its own guard):

- `node tools/filigree-dem.js --bbox 1632,1600,1664,1632` → (prints only)
- `test ! -f tools/filigree-relief.js || node tools/filigree-relief.js` → `maps-site/data/filigree-relief.png`, `maps-site/data/filigree-contours.json`, `maps-site/data/filigree-heights.json`
- `test ! -f tools/filigree-rivers.js || node tools/filigree-rivers.js` → `maps-site/data/rivers.json`
- `test ! -f tools/filigree-washes.js || node tools/filigree-washes.js` → `maps-site/data/filigree-wash-water.png`, `maps-site/data/filigree-wash-water@2.png`, `maps-site/data/filigree-wash-reserve.png`, `maps-site/data/filigree-wash-reserve@2.png`, `maps-site/data/filigree-wash-cover.png`, `maps-site/data/filigree-wash-cover@2.png`
- `test ! -f tools/mint-names.js || node tools/mint-names.js` → `maps-site/data/filigree-names.json`, `maps-site/data/filigree-elder.json`, `docs/filigree/names-for-owner.md`
- `node tools/build-gazetteer.js` → `maps-site/data/gazetteer.json`
- `test ! -f tools/filigree-labels.js || node tools/filigree-labels.js` → `maps-site/data/filigree-labels.json`, `maps-site/data/filigree-ink.png`
- `test ! -f tools/filigree-notices.js || node tools/filigree-notices.js --seed epeshu --days 400 --out maps-site/notices/sample.json` → `maps-site/notices/sample.json`
- `test ! -f tools/filigree-handq.js || node tools/filigree-handq.js --out docs/filigree/shots/handq-det.json` → `docs/filigree/shots/handq-det.json`

## 21. Open items

Decisions this spec takes where the section drafts disagreed (settled here; the JSON carries them):

- **Region entry.** The region sheet begins at the atlas's absolute constant `Z_TIER_C` 4.2, fixed once, read directly or as `ATLAS.tiers().c`; bible B-46's estimate of the tier-C reveal on a 900 px desktop (about z 4.92) is superseded by that constant and is not used.
- **Prerequisite titles.** The three data items are queued directly above Filigree 3 as "Filigree data — Aldorūs sea note", "Filigree data — Drāmūz marker" and "Filigree data — Hordon/Maeges anchor" (R21); the last two close when "Anchor 3 · Rings, not labels" is checked. The river trace is not a prerequisite (a slice A unit builds it). Slice letters are the spec's: C = city, D = stack and overlays (the bible's F3-C and F3-D swapped); the blocks follow the spec's letters.
- **City band end.** The city band runs from 7.5 to the painted city's own `cityMaxZ`, 9.88 for Epēshu as registered (overlay 2863 x 3072, footprint radius 26). The 3914 x 4200 detail chart (10.34) is not registered and sets no depth. View V6 therefore sits at the middle, z 8.69; the city checks read street names below their threshold at z 8.25.
- **Country band start.** The country band is recorded as 2.55 to 4.2: 2.55 is the map's floor in the 1280 x 800 reference window, so V1's middle (3.38) is reachable without clamping. Rank 1 still arrives at 0 and no edge is computed from the window.
- **Overlay order.** `/overlays/order` is the true stack, bottom to top: old_survey, blazed_paths, structures, caravan_halts, muster_days, shut_ways; the `layers` writer uses the same order.
- **Pane plan.** The paint stack uses panes 402 to 409 (relief shadow 403 and light 404, not 405 and 406); marks and names ride 475 and 476 above fog (460); names therefore never lie under fog or the city chart.
- **Type weights.** Only the shipped EB Garamond faces (400, 400 italic, 600) are used; no 500 or 600 italic file is added.
- **Halts inside a footprint** are not drawn (the ring is the waystation), so no halt vanishes when the city sheet begins; on sheet one this drops the Epēshu sea-lane ends, the Company's Epēshu stop and the sim caravan route ends.
- **No double town names.** A town whose shipped marker label is shown (Epēshu) is not lettered again by the overlay.
- **The shield** follows the river-town pick: Aldorūs is a village in the anchor file and still carries the one shield; it hangs west of its ring so the ring stays visible.
- **Pooled-edge metric.** `/paint/pooled_edge/delta_lum` = 4 (CIE L*) is the minimum shore and park edge drop the capture's edges block must show.
- **Generators.** The relief, river, wash, label and tidings tools are registered in `/generators` under their own names, each guarded so an unbuilt tool is skipped.
- **Principal summits.** Each canon range in the window (R1) gets its highest window-run summit, prominence >= 100 m where one exists: Aura-Hōth, Rhoshkhon (from the 15 m run) and Sūs Gimīlīn (from the 1 m run), each with its triangle and name from z 0 and its height from 4.2. This widens bible B-06; the amendment is queued (open item 16).
- **Near-coincident heights** (formerly open item 1) are settled: a promoted top within 8 atlas px of an earlier instance is merged into it (`/relief/near_coincident`; 12 in the window, 4 on sheet one: #17, #20, #30, #31). No name is ever placed below the profile's gap: the gap-0 fallback is gone, every `z_desktop` lies below its band end, and a name with no free anchor at its bound fails the bake (S-s02-08). The crowded islet ridges east of Epēshu (ridge #6 among them) are held to that bake gate.
- **River and road from the whole chart.** `river_line` and `road_rust` are rank 1 (z 0), so both stand across the whole country band, V1 included; old_survey, muster_day and shut_way stay rank 2.
- **The valley six from z 6.0.** Homestead, fog and city tone are rank 5, so every six is complete at the valley entry; the `--cells` read is taken at z 7 (`/fixtures/cells_read`).
- **No appear exemption.** The filigree draws its own city tone in `pFilCityTone` (448), present from z 6.0 and eased like every other ink; the shipped `pCityWash` crossfade is untouched (S-s01-08). Bible B-57's "on the overlay opacity ramp" describes the shipped tone only. Fog is absent below 6.0 and eases to 0.32 by 6.25.
- **City names are rank 8 (8.5).** The rank threshold and the arrival zoom agree for every class.
- **No name cap.** `label_cap` 24 and `/perf/names_in_view_max` are measurement-only perf ceilings; no count holds back a name.
- **Coarse floor 12 px for italic too** (R18). This supersedes the bible's phone target of 11 px italic and the explanatory clause of the frozen `/capture` text; every phone check reads `phone.min_italic_px` null or >= 12.
- **Off requests.** `net.toggle_off_requests` is read as the sparse page's requests whose URL matches `/toggle/sparse/no_request_for` (`/toggle/sparse/request_count`); the set-difference wording in the verbatim `/capture` text is superseded, and A.toggle_off also reads it.
- **Tidings in the sim** (formerly open item 8) are buildable (S-s04-31, R12): one sim unit keeps the last snapshot as the atlas does.
- **Streets** (formerly open item 21): every street the data names is lettered from 8.5; an unnamed street stays unlettered because no name exists.
- **snapshotDay** = `cried_ab` − 494280 of the snapshot in force; this supersedes the bible's single-constant wording (B-37 fog_wash instance rule) so a DM file with `sim_days` null still seeds the fog.
- **Presence on the settled zoom.** Bible FM6 (presence decided at Leaflet zoomend) supersedes B-28's "on the live zoom event" clause; leaving below a threshold still hides at once on the live zoom.
- **Hit pad.** Exactly 44 CSS px on a coarse pointer (`hit_pad_coarse_px`), never deciding a tap: R7's cap and FM4's floor both hold.
- **Unminted names** (formerly open item 20): until `tools/mint-names.js` runs, ridge, top, halt and reserve names are empty records (B-09); the sheet-one drawing draws their marks unlettered with `data-name=""`.
- **Halo knockouts.** A halo knocks out contour hair, form lines, blazed paths and fog only; B-16's continuous coast road overrides B-56's "overlay lines are knocked out under overlay labels" for the rust road and the rivers. Halos are drawn only under the S-s05-12 contrast condition.
- **Must when switched on.** B-40, B-41 and B-42 (the Elder Chart, muster days, shut ways) are must-when-switched-on: all three are off by default by the owner's choice (`/overlays/must_when_on`).
- **Wash colour.** Every wash samples the print hue under it per baked hex and shifts it by its CIELAB offset (`/paint/wash_recipe`, R3, B-26); `/paint/wash_hex` holds sheet-one drafting values only.
- **Raster fetch.** Every filigree raster is fetched as `<path>?t=<TILES_V>` and filigree JSON follows the atlas no-cache/ETag rule (FM12, S-s09-11).
- **Seeded plans** never switch the sheet; only a painted city does.
- **Phone checks of slice D** add an 844 x 340 run with both themes (FM2, FM8, FM11) and the V1 element count against the toggle-off baseline (FM9) as `D.phone_landscape` and `D.phone_dom_V1`.

Still open (owner or build calls; none blocks drawing sheet one):

1. **Heightfield coast vs the print.** Several islet ridges east of Epēshu sit on the print's water or coast ink; heights keep their heightfield cells while every wash follows the print's coast.
2. **R1 under the L.** The western river breaks for about 36 atlas px under a printed capital L; it is bridged and drawn through. The owner may prefer it to stop at the letter.
3. **Two clip masks.** City contour hills clip to the chart's own coast; window relief and washes clip to the print's land mask.
4. **Long-press.** Ruling R7 sets 600 ms; the shipped coarse-pointer resolver uses 500 ms. The build moves the shared resolver to 600 ms; confirm for every sheet.
5. **Touch ring on city halos.** With the table map on, the at-rest touch ring on the city sheet is removed; a tap reveals it. Confirm the printed chart badges are cue enough on touch.
6. **Tidings sample year.** simDays 400 cries in 1375 A.B., a year past the campaign present; a count under 360 keeps 1374. Owner's choice; the spec keeps 400.
7. **Cross-origin tidings** are allowed over https with CORS, the list naming the host; the owner may prefer same-origin only.
8. **Side-by-side divider** is an on-map element while side by side is on; read as part of the Elder Chart, not a control at rest. Review to confirm.
9. **`era=` with the switch off** keeps today's behaviour (read and written always).
10. **Cover fills** sit only a few delta E apart once composited; if tilth and meadow do not read apart on the valley sheet, the owner may allow a texture or a looser cap.
11. **Night washes** are proposals; the seam at a city footprint (day chart, night washes) needs an eye check.
12. **JPEG decoding.** The wash bake must decode the z5 JPEG tiles; plain Node has no decoder, so it runs in a headless-browser canvas as the atlas's own mask sampler does.
13. **CDN glob.** The capture's `--cdn-dir` glob for the Leaflet CDN path would also catch the vendored copy; the checks omit `--cdn-dir`.
14. **Prerequisites.** The three "Filigree data" items are not yet queued (S-s10-10); the Drāmūz and Hordon/Maeges items close when Anchor 3 is checked.
15. **Ink-mask size and fallback fonts.** The print-ink mask's byte size and label boxes on a device without EB Garamond are unmeasured; the bake measures both.
16. **B-06 amendment (queued for the bible).** B-06 limits the triangle to prominence >= 100 m; R1 names three ranges and only Aura-Hōth holds such a summit. The bible should read: "the highest summit of each canon range in the window, prominence >= 100 m where one exists (window run at --min-prom 15, else --min-prom 1)".
17. **Coarse-page class counts.** The frozen `/capture` contract gives the `--phone` page no per-class counts, so `D.phone_landscape` reads class parity on its 844 x 340 viewport page; a `phone.counts` block for the capture tool is a request for the owner.

## 22. Rules (`/rules`)

Each rule: id, text, the density-bible rules it serves, and whether a build unit implements it.

### s01: Sheets and bands

- **S-s01-01** (B-46; buildable): The four sheets are zoom bands over the same ground: country from the map's floor (2.55 in the 1280 x 800 reference window; nothing is keyed to that number and rank 1 arrives at 0) to under 4.2, region 4.2 to under 6, valley 6 to 8, city 7.5 to the painted city's own deepest zoom (cityMaxZ: 9.88 for Epēshu as registered), never past 11.5. The edges are fixed numbers: 4.2 is the atlas constant Z_TIER_C, read directly or as ATLAS.tiers().c, which reports that constant (4.2 on every profile of docs/mobile/final.json); 7.5 is Z_TIER_D, 8 is Z_OPEN_MAX, 11.5 is Z_STREET, and 6 is a new filigree constant. No edge is computed from a viewport-derived value (fitZoom, TIER_CEIL, a viewport-derived tierZoom() result such as tier a), the retina flag or the window size.
- **S-s01-02** (B-46; buildable): The sheet is decided for each ground point, in this order: city if z >= 7.5 and the point is inside a painted city's footprint; else valley if z >= 6; else region if z >= 4.2; else country. At z 7.5 and above one screen can therefore hold city rules inside the footprint and valley rules around it.
- **S-s01-03** (B-46, B-57; buildable): A painted city is an anchor in city-anchors.json whose detail-charts.json entry is labelled CITY CHART; inside the DEM window that is Epēshu alone. Its footprint is the box cityBox gives its registered chart (about x 1212 to 1260, y 1389 to 1441). A seeded village or town plan is not a painted city and never switches the sheet.
- **S-s01-04** (B-46; buildable): Against the atlas reveal tiers: tiers A and B (floor to 4.2) are the country sheet, tier C begins the region sheet, and tier D begins the city edge. Filigree panes are their own panes: they are in none of the map-tier-a, map-tier-b or map-tier-d hide lists, updTier does not switch them, their presence is decided on the settled zoom (zoomend), leaving below a threshold hides at once on the live zoom event, and they are hidden in chart mode.
- **S-s01-05** (B-46, B-06, B-19; buildable): A band edge is a presence threshold: below it the mark is absent, at it the mark may begin its short ease in. A principal peak, a town name or a height that has arrived stays at every closer zoom. No homestead is placed inside a painted city's footprint on any sheet, so none vanishes when the city sheet begins.
- **S-s01-06** (B-30; buildable): Each sheet answers one question: country, where is the coast, the river, the one town; region, which valley do we commit to; valley, what is around us; city, where are the park, the arterial and the fog.
- **S-s01-07** (B-06, B-12, B-13, B-15, B-16, B-20; buildable): What arrives on the country sheet stays on every closer sheet: the relief shading, the pooled shore, the traced river, the rust coast road and the principal peaks. The one shield at Aldorūs is drawn on the country, region and valley sheets.
- **S-s01-08** (B-31; buildable): Filigree never changes baseOpacity (1 up to z 6.2, falling to 0.12 at z 8) or overlayOpacity (0 up to z 6.8, 1 from z 7.8), and its line work and names do not ride either ramp. Paint is laid on the print; no second base and no new raster level is added by the sheets.
- **S-s01-09** (B-57; buildable): The painted city's tone has two layers, neither on the other's ramp: the shipped washMake tone in pCityWash keeps overlayOpacity (nothing up to z 6.8, full from z 7.8), which the filigree never changes (S-s01-08); the filigree draws its own city_tone, the same print-hue wash (washUrl), in its own pane pFilCityTone (448, under pCityWash), present from z 6.0 (rank 5) and eased in over at most 0.25 zoom or 250 ms like every other ink, so the painted city reads as tone from the valley entry.
- **S-s01-10** (B-31, B-46; buildable): Overzoom honesty: the print holds one atlas px of detail at z 4 and is only magnified above that, and one DEM cell is about 1.04 atlas px (about 17 screen px at z 8). Going closer never adds or invents a mark from either source beyond what the sheet's own classes call for; no sharpening and no upscaled relief is presented as finer survey.
- **S-s01-11** (B-13, B-15, B-16, B-19; buildable): Above z 6.2 the print fades, so on the valley and city sheets the shore, the river, the rust road and every required name are filigree's own ink and never depend on the print's stroke or lettering staying legible.
- **S-s01-12** (B-46; buildable): Outside a painted city's footprint the valley sheet holds at every z >= 6, including above 8: the atlas raises its zoom ceiling to the nearest registered plan's depth even in open country. Nothing is added up there.
- **S-s01-13** (B-46; buildable): With the toggle on and the view centre inside the DEM window, the uncharted grain and the 'uncharted at this scale' mark are not shown; a charted valley sheet must not call itself uncharted. With the toggle off, or outside the window, they behave as today.
- **S-s01-14** (B-46, B-12; buildable): Sheets exist only inside the DEM window x 1060 to 1860, y 1240 to 2040. Outside it no filigree sheet is drawn and no relief is shaded, at any zoom.
- **S-s01-15** (B-46; buildable): The city sheet's deepest zoom is the chart's own cityMaxZ (9.88 for Epēshu as registered: 4 + log2(3072 / 52)), never past Z_STREET 11.5; the unregistered detail chart sets no depth.
- **S-s01-16** (B-55, B-46; buildable): Sheet one is the region sheet over the Pēshunor north coast, bbox x 1216 to 1760, y 1376 to 1664. The whole bbox is on screen at #view=1488,1520,5.10 in a 1280x800 window.
- **S-s01-17** (B-55, B-12, B-13, B-15, B-16, B-18, B-20, B-24; buildable): Sheet one is painted in this order: relief (shading only), water (traced river and pooled shore), rust_road, reserves, names_heights. Caravan halt marks and the Aldorūs shield go with names_heights. It carries no contours, no homesteads, no city grain and no fog.
- **S-s01-18** (B-06, B-19, B-55; buildable): Sheet one letters Aura-Hōth at the window's highest summit (1649, 1604), and Epēshu, Sokundo, Kanae, Tamaron, Rhup, Mago, Aldorūs, Rēketis, Āglaz, Pharzeban, Sardil and Perōna. On the desktop all thirteen stand from z 5.1 upward; the print's own lettering and rings are left as they are.
- **S-s01-19** (B-46; buildable): The DM holds a sheet with the hash pair sheet=<country|region|valley|city>&at=<place>, read only when filigree=1. A city lock needs a painted city as its place. An unknown sheet or place, or a city lock on a place that is not painted, sets no lock and raises no error.
- **S-s01-20** (B-46; buildable): A lock keeps the zoom inside its band (country from the map's floor to 4.19, region 4.2 to 5.99, valley 6 to 8, city 7.5 to the chart's depth, 9.88 for Epēshu), never below the map's floor, and is re-applied after every worldCityUpdate and window resize, both of which reset the zoom limits. Panning stays free. While locked, every point follows the locked sheet's rules, so a held valley sheet does not turn into the city sheet over Epēshu.
- **S-s01-21** (B-46; buildable): A locked link opens on the view= centre if it has one, else on the at= place at the band's middle zoom (country 3.38, or the floor if higher; region 5.1; valley 7; city 8.69 for Epēshu, in general the middle of 7.5 and that city's cityMaxZ, after that city's plan is registered). It opens no card. The pair survives the #view= writer, and removing sheet= restores the normal zoom limits.

### s02: Ranks, type and placement

- **S-s02-01** (B-27, B-06, B-07, B-46; buildable): Ranks and absolute thresholds. Every class has one rank and arrives at its rank's threshold, which is its arrival zoom: rank 1 at 0, 2 at 3.4, 3 at 4.2, 4 at 4.7, 5 at 6.0, 6 at 6.5, 7 at 7.5, 8 at 8.5 (city names: arterial, quarter and street names), 9 never. No class is exempt. Thresholds are absolute zooms tied to the sheet bands, never read from the fit zoom, the relative ceiling or the tier classes.
- **S-s02-02** (B-27, B-29; buildable): One ink, one family, one size step. All filigree names are EB Garamond in the theme's `--ink`; landform names italic, the rest upright; only 12 and 13 CSS px; a ridge name is 12 px italic. Every size meets the coarse floor, so a phone draws each name at its desktop size; type never shrinks to fit.
- **S-s02-03** (B-06, B-07, B-08; buildable): Landform blocks and bare heights. A ridge, knoll or principal peak is one block: its mark at its own DEM cell, its name, and its height as a bare whole-metre numeral with no unit; the principal peak shows triangle and range name from the whole chart and gains its height at 4.2; the legend has one line "height above the sea". A height is never drawn alone.
- **S-s02-04** (B-29, B-56, B-19; buildable): The collision pass. One ranked, weighted greedy pass in CSS px over the window's labels: obstacles (marks, shown shipped labels) first, then arrived names in arrival order, then new names by rank, class order, weight and id; each tries its anchors in order (NE, E, SE, NW, W, SW, N, S), rejects any that breaks the profile's gap, and takes the first with ink cost <= 0.02 or else the lowest-cost free anchor; with no free anchor it is held back. No randomness.
- **S-s02-05** (B-27, B-29; buildable): Desktop reference bake. `tools/filigree-labels.js` runs the pass for the desktop profile in the capture harness's Chromium and writes `maps-site/data/filigree-labels.json` with each name's `z_desktop` and anchor steps; the desktop shows a name exactly from its `z_desktop`, and the live desktop pass must reproduce the file.
- **S-s02-06** (B-29; buildable): Minimum gap per profile. Name boxes keep 6 CSS px apart on a fine pointer and 8 CSS px on a coarse pointer (390 x 664, 412 x 839, 844 x 340); the profile follows the pointer; no count budget.
- **S-s02-07** (B-29, B-49; buildable): Held back, never dropped. A coarse-pointer pass may hold a name back, but every held-back name arrives by min(its desktop threshold + 0.5, the end of its sheet's band), taking at the bound the first anchor that keeps the profile's gap; there is no gap-0 fallback, and a name with no such anchor fails the bake (S-s02-08). Every z_desktop is below its sheet's band end. A principal peak's name is never held back on the country sheet (z_desktop 0; any free anchor at its bound). No class the desktop shows on a sheet is ever missing there on a phone, and nothing on the desktop is removed, delayed or shrunk by a phone budget.
- **S-s02-08** (B-07, B-06, B-10; buildable): Once arrived, kept. An arrived name is placed first at every closer zoom, with its previous anchor tried first; it is never dropped, generalised or replaced by a pin, and its mark never moves. A forced overlap is reported as a bake error, never hidden.
- **S-s02-09** (B-28; buildable): Appear effect. Presence is decided on the settled zoom; below its threshold a feature is hidden at once on the live zoom and removed from the DOM at the next settle; after arriving, ink eases on opacity only over 200 ms (ceiling 0.25 zoom or 250 ms), the name starting 50 ms after its own ink; instant under reduced motion; no ease starts mid-gesture.
- **S-s02-10** (B-31, B-37, B-16, B-56; buildable): Selective masking. Overlay names carry no halo; contour hair, form lines, blazed paths and fog are erased under every name box + 2 CSS px; relief, cover, reserve wash and city tone drop to 40 percent inside it; the rust road, rivers, forks, marks, the shield and the print are never knocked out.
- **S-s02-11** (B-56, B-31; buildable): The print's lettering. The print's lettering and rings are never moved, masked or knocked out; an overlay name on printed ink moves along its anchors to the cleanest one while its mark stays on its cell; the print-ink mask (`maps-site/data/filigree-ink.png`, 1 bit per atlas px over the window, ink darker than grey 90 on the z5 tiles) feeds the cost; printed ink never holds a name back. No wash ever covers print ink: relief, water and reserve washes have alpha 0 wherever the print is darker than luma 110, so every print letter and ring stays full dark ink under them (on the sheet-one drawing, mask #no-ink of /paint/mask/sheet_one/svg).
- **S-s02-12** (B-20; buildable): The one shield. Only Aldorūs carries the overlay shield, a mark from the whole chart down that enters the pass as an obstacle; Kanae, Sokundo and every other ring get none on any sheet; the print's double rings and rings are untouched; the shield carries no lettering, Aldorūs' name is its town name.
- **S-s02-13** (B-19, B-18, B-24, B-07, B-48; buildable): Region names. On the region sheet town names come from the anchor file and the gazetteer (a town whose shipped marker label is shown is not lettered twice), caravan halt names at their halts, reserve names centred on their washes, ridge names and heights at the window-run ridges and promoted tops; no homestead, hair, path, structure or cover yet.
- **S-s02-14** (B-21, B-07, B-23, B-17, B-05; buildable): Valley names. From the valley entry (z 6.0) every land hex top carries its knoll name and height, and each homestead its dot and then its name (upright, the landform ink); from 6.5 structures stand as unlettered marks; blazed paths are unlettered lines; nothing that arrived on the region sheet leaves.
- **S-s02-15** (B-34, B-33, B-39; buildable): City names. On the city sheet no block, house or lane is lettered; arterial, quarter and street names are rank 8 and arrive at z 8.5, the rank-8 threshold one whole step above the city entry (7.5), and go through the same pass; no pin or roundel at rest.
- **S-s02-16** (B-06, B-12, B-13, B-15, B-16, B-20; buildable): Country must. The country sheet draws principal peaks, relief shade, the river, the pooled shore, the rust coast road and the one shield wherever they fall in view.
- **S-s02-17** (B-06, B-07, B-08, B-12, B-13, B-15, B-16, B-18, B-19, B-20, B-24; buildable): Region must. The region sheet (sheet one) draws principal peaks, heights, ridge names, relief shade, the river, the pooled shore, the rust coast road, caravan halts, town names, the one shield and reserves as a named wash.
- **S-s02-18** (B-05, B-07, B-11, B-13, B-14, B-15, B-16, B-17, B-20, B-21, B-23, B-25, B-37, B-40, B-57; buildable): Valley must. The valley sheet draws the region's classes plus contour hair, river forks, blazed paths, homesteads, every structure, cover, city tone and fog at the painted city, and, while the Elder Chart is on, the old name at a ruin, so that every land hex carries its six from z 6.0 (rank 5). The ruin six's old_survey item counts only while the Elder Chart is on (off by default, the owner's choice); the --cells read of F11 turns it on (layers=old_survey,t).
- **S-s02-19** (B-33, B-35, B-36, B-37, B-38, B-57, B-11; buildable): City must. The city sheet draws built grain, park voids, ocher arterials, fog as weather, contour hills and city tone, keeping the peaks, heights, landform names, relief, shore, river, forks, rust road and the city's name that have arrived.
- **S-s02-20** (B-22, B-47, B-48, B-52, B-53, B-54, B-34, B-39, B-10; buildable): Forbidden per sheet. Each sheet's forbidden list is the bible's verbatim: no homestead on the country or region sheet or inside a painted city on the city sheet; nothing smaller than the one town in the country overlay; what waits on the region sheet waits; block labels and pins at rest never; no landform carried by a pin.
- **S-s02-21** (B-28, B-29; buildable): Checks. Gate captures read `labels.overlaps = 0`, empty `appear.violations` and `appear.below_minzoom_visible`, and at 390 x 664 DPR 3 `phone.overlaps = 0`, `phone.hscroll` false, `phone.min_name_px` null or >= 12, `phone.min_italic_px` null or >= 12, with class parity at each desktop threshold + 0.5 or the band end.

### s03: The city sheet

- **S-s03-01** (B-46, B-30; buildable): The city sheet is z >= 7.5 (`Z_TIER_D`) inside a painted city's footprint as `cityBox` gives it, up to the city's own `cityMaxZ`; its question is "where are the park, the arterial and the fog?". A seeded plan never switches the sheet: it keeps its own grain rules (S-s03-04, S-s03-05) on the valley sheet. Its edges are absolute zooms, never read from fitZoom, TIER_CEIL, the tier classes or the pointer's zoom step.
- **S-s03-02** (B-57, B-26; buildable): City tone: the filigree draws the painted city's washMake print-hue tone (washUrl) in its own pane pFilCityTone (448, under pCityWash), present from z 6.0 and eased in over at most 0.25 zoom or 250 ms; on the valley sheet the painted city reads as this tone, and on the city sheet it lies under the grain. The shipped pCityWash tone and its `overlayOpacity` ramp are left untouched. Never a palette colour, never a label.
- **S-s03-03** (B-33, B-26; buildable): Built grain is rose-brown (`rose_brown_block`), fine and aperiodic, from the chart's fill (recoloured toward rose-brown as an image operation on the canon chart) or the seeded plan's buildings, never from labels; it reads as tone at z 8, a textile between z 8.3 and 9.3, and structure deeper, and is checked at z 8, 9 and the city's deepest zoom. Built hue stays below the arterial hue.
- **S-s03-04** (B-35; buildable): Park voids are green voids with no built grain, edged by the pooled-edge pass and never outlined: on Epēshu the Māmban (8), the Necropolis grove (1) and the temple lawns (5, 6); seeded plans gain a seeded park-void primitive (one per town, two per Māgos-class city, none for a village or ruin) on open land away from the top road class.
- **S-s03-05** (B-36, B-26; buildable): The top road class through the city is drawn in `ocher_arterial` on top of the width ranking as a new channel: on Epēshu a traced chart-px polyline of the Road That Walks with the Sun through the Forum, in seeded plans the widest road tier.
- **S-s03-06** (B-38, B-11; buildable): Contour hills on the city sheet are the 5 m contour lines of /relief where the heightfield puts the high ground, clipped to the chart's own coast where the shores disagree, multiplied into the city painting within the city_grain step so grain reads through.
- **S-s03-07** (B-34; buildable): No block, house, lane or yard carries a label at any zoom; `block_label` is never instantiated.
- **S-s03-08** (B-34, B-27, B-28; buildable): Arterial, street and quarter names are rank 8 and arrive at z 8.5 (`street_names_min_zoom`, the rank-8 threshold), one whole zoom level above the city entry; below it none is drawn or counted; from it each eases in over at most 0.25 zoom or 250 ms, lands at or after its own ink, and is never dropped, shrunk or replaced by a pin deeper in.
- **S-s03-09** (B-34, B-09, B-10; buildable): City type comes only from data: the arterial's name from the chart points (chart spelling), Epēshu's quarter names from chart points 2, 3, 4, 11, 12, 13 and 16, street names wherever data names a street (S-s03-26; none are minted in this job). Other points of interest are not lettered. Landform points 17, 18 and 19 are drawn as landform labels, never pins. `names()` reports these names with rank 8 and class `arterial` (roads and streets) or `built_grain` (quarters).
- **S-s03-10** (B-56, B-29, B-27; buildable): City names use the one ink and face family of /label_ranks and the greedy pass and gap of /spacing; an arterial name runs along its line once per screen length; a quarter name offsets along its placement order until it clears a 13 CSS px disc round the printed badge, while its point stays on the chart point.
- **S-s03-11** (B-29, B-27; buildable): No name cap. City names follow the gap-only pass of /spacing and are never held back, dropped or delayed to meet a count. `label_cap` 24 (names() entries in any 1280 x 800 desktop city view) is a measurement-only perf ceiling like /perf/names_in_view_max: the capture records `city.label_count` against it and a breach is reported against the placement data, never met by removing or holding back a name.
- **S-s03-12** (B-29; buildable): On a smaller viewport there is no name budget either: the coarse pass is the same gap-only pass with the 8 CSS px gap; held names arrive by desktop threshold + 0.5 or band end (city names by z 9.0); names on screen keep their places when zooming in; no name under 12 px, upright or italic, on a coarse pointer; the desktop is never thinned.
- **S-s03-13** (B-39, B-31; buildable): Nothing is drawn at rest on the city sheet: no pin, roundel, icon, badge, cartouche or floating control is added; printed chart badges are the print's legend; at V6 `pins_at_rest` = 0 and `controls_at_rest` = 0 on desktop and phone.
- **S-s03-14** (B-39; buildable): Epēshu's halos stay in pCityPOI, invisible at rest on every pointer: with the table map on and on the city sheet, the touch at-rest ring is not drawn; a tap on a halo's footprint reveals its ring and opens its card, the ring clearing when the card closes; on a fine pointer hover reveals it as today.
- **S-s03-15** (B-39; buildable): Cursor-growing census pins stay suppressed inside the footprint on the city sheet (the shipped tier-D fade and icon hiding from z 7.5); the filigree never re-enables them and nothing it adds depends on cursor growth.
- **S-s03-16** (B-39; buildable): Taps on every sheet go through the one tap resolver: a glyph keeps its drawn size; its hit pad is exactly 44 CSS px on a coarse pointer (`hit_pad_coarse_px`, up to 44 on a fine one) and never decides; one drawn glyph centre within 22 CSS px opens its card, two or more open the chooser nearest first, none opens no card and leaves the tap to the map; faded or tier-hidden glyphs never take a tap; a halo counts as a drawn 26 px glyph; a 600 ms long-press names a halo without opening a card.
- **S-s03-17** (B-39; buildable): With the table map on, a seeded plan's baked title cartouche and hearsay mark do not show over the city sheet; the hearsay provenance line moves to the city's card.
- **S-s03-18** (B-30, B-39; buildable): Deep links still land: `#chart=Epēshu&poi=<n>` flies in and opens that card with its halo revealed; a `#view=` link at a city-sheet zoom with the table map on lands on the city sheet with nothing at rest.
- **S-s03-19** (B-37, B-43; buildable): Fog is seeded per fog cell by `mulberry32(xmur3("fog_wash|" + cx + "," + cy + "|" + snapshotDay)())`, snapshotDay = `cried_ab` − 494280 of the tidings snapshot in force (400 for the committed sample), so every file seeds it, a DM file whose `sim_days` is null included; no sim change, no new weather state, no Date, performance.now or Math.random in fog code.
- **S-s03-20** (B-37; buildable): Fog shape: cells within 3 x footprint radius + 16 atlas px of the anchor; per cell a density d and three Gaussian banks (radius 10 + 14 x draw, sigma radius / 2) joined by soft union with weight 0.45 + 0.55 d, so presence never depends on the day; place weight 1.0 over water, 0.8 on land outside the footprint, 0.55 inside it, 0.3 in the built core.
- **S-s03-21** (B-37; buildable): Fog strength by zoom: absent below z 6 (the rank-5 threshold), easing from 0 at z 6 to 0.32 by z 6.25 (within the 0.25-zoom ease), 0.32 to z 7.5, thinning to 0.12 at z 9.3, 0.12 deeper; the strength follows the live zoom with the shipped opacity ramps, while presence is decided on the settled zoom.
- **S-s03-22** (B-37, B-26, B-31; buildable): Fog sits in its own non-interactive pane above pCity and below every name, halo and mark pane, is knocked out wherever the print below is dark ink (luminance < 0.35, grown 1 atlas px), takes its colour from `/paint/wash_recipe` (fog, over the painted city's washMake land sample; drafting value `/paint/wash_hex/fog`), and is one locally computed image overlay with no network request.
- **S-s03-23** (B-37; buildable): At V6: `fog.opacity` > 0, `fog.same_day_equal` true and `fog.diff_day_differs` true, read from SHA-256 of the fog raster's RGBA.
- **S-s03-24** (B-34, B-39, B-29; buildable): At V6: `city.block_labels` = 0, `city.street_names_below` = 0 (rank-8 names at z 8.25), `city.street_names_above` > 0, as /city_rule/checks defines each read; `city.label_count` is recorded against `label_cap` as a measurement (S-s03-11), not a gate of C.city_rest_V6.
- **S-s03-25** (B-33, B-37; buildable): Inside the city_grain step the order is tone, built grain, park voids, ocher arterials, contour hills; fog follows; every name lies above the fog.
- **S-s03-26** (B-34; buildable): Street names: every street that chart-pois.json (for the painted city) or a seeded plan names is lettered from z 8.5 through the placement pass; an unnamed street stays unlettered because no name exists (nothing is minted in this job). On Epēshu the data names no street today, so none is lettered there.

### s04: Overlays, address, switch and tidings

- **S-s04-01** (B-17, B-18, B-23, B-40, B-41, B-42; buildable): The overlay ids are, in this fixed order, `old_survey, blazed_paths, structures, caravan_halts, muster_days, shut_ways` (bottom to top, /overlays/order), each bound to one bible class (`old_survey`, `blazed_path`, `structure`, `caravan_halt`, `muster_day`, `shut_way`) and to the row label, group, host, z, sheets and default of /overlays/layers. `ATLAS.filigree.count` reports them under those class ids.
- **S-s04-02** (B-23, B-40, B-41, B-42, B-44; buildable): Stack order: the Elder Chart is a second tile layer in `tilePane` at `zIndex` 0 under the live base (`zIndex` 1) and its ink sits in `pFilElderInk` 401; the over group sits at `pFilPath` 470 < `pFilStruct` 472 < `pFilHalt` 474 (structure marks under the halts and over the ways); the herald's tidings sit at `pFilMuster` 648 < `pFilShut` 649, above every inked pane, with only `pCityPOI`, tooltips and popups higher.
- **S-s04-03** (B-40, B-41, B-42; buildable): A filigree pane exists only while its layer is on, the toggle is on, and the view is inside one of its sheets' bands; otherwise its element is removed from the DOM, never left at opacity 0.
- **S-s04-04** (B-40; buildable): The Elder Chart is its own `makeBase` instance of `tiles-imperial/` or `tiles-war/` chosen by `old_survey@era` (default imperial); it is added only while its row is checked with the toggle on, is never prefetched, is not added when its era equals the live era, and leaves and returns with the live base.
- **S-s04-05** (B-40; buildable): Fade mode: with `m` the old_survey opacity (default 0.5) and `b = baseOpacity(z)`, the live base takes `b × (1 − m)` and the Elder Chart `b`, both set in `worldOpacityUpdate` on the live zoom event.
- **S-s04-06** (B-40; buildable): Side by side: `compare=c` with `0 < c < 1` clips the live base (CSS `clip-path`, recomputed on move, zoom and resize) so the strip left of `c × width` shows the Elder Chart; out-of-range or absent `compare` means fade mode and is dropped on the next write.
- **S-s04-07** (B-40; buildable): The side-by-side divider is drawn only while side by side is on, has a hit area at least 44 CSS px wide on every pointer, moves only by its own handle (pointer capture; a map drag never moves it and a handle drag never pans), is a keyboard `role="slider"` stepping 0.05 within 0.05-0.95, and writes `compare` on pointerup or key step only.
- **S-s04-08** (B-40; buildable): The Elder Chart's ink (old names, dead roads, regrown wood) comes from `maps-site/data/filigree-elder.json`, names canon first else minted by tools/mint-names.js (/names) (`prov: "invented"`, listed for the owner), and draws in `pFilElderInk` only while the Elder Chart is visible, at pane opacity `m × b` in fade mode and clipped to the Elder Chart's side in side by side.
- **S-s04-09** (B-40; buildable): `keepPack` adds the Elder Chart's era tiles and `filigree-elder.json` only when the Elder Chart is visible at the press of "Keep this chart for the table"; otherwise nothing of it is kept.
- **S-s04-10** (B-40, B-41, B-42; buildable): Pulling the Elder Chart, changing its era or mix, or swapping the tidings needs no redraw: only the Elder Chart layer, its ink pane, the base opacity and the two notice layer groups change; the live base layer instance and every other pane keep their DOM nodes, and the page does not reload (capture `stack.node_identity_kept` true, `stack.reload` false).
- **S-s04-11** (B-17, B-18, B-23; buildable): Raised halls and steadings, caravan halts and blazed paths are registered here (row, pane, default visible, band presence: structures and blazed paths on the valley sheet, caravan halts on the region and valley sheets); their features are drawn by their own rules' units, and their panes join the tap resolver's `KIND` table.
- **S-s04-12** (B-41, B-42, B-43; buildable): Muster days and shut ways ride on top and swap between sessions: a new snapshot clears and refills only their two layer groups; no notice is ever baked into a tile, relief or other layer.
- **S-s04-13** (B-41, B-42; buildable): Notice marks: a Point is a sign at the place, a LineString the stretch (barred for shut ways), a Polygon a hatched wash; a shut way's detour is a fine solid line, never dotted; every mark opens its card on click or tap through the tap resolver (`pFilMuster: 'muster day'`, `pFilShut: 'shut way'`), with kind, place, voice, text and days; nothing is hover-only.
- **S-s04-14** (B-41, B-42, B-43; buildable): The tidings list under "The herald's tidings" shows one line per drawn notice plus the notices with no place, headed "Cried the <day>, <year> A.B." for a current snapshot, "last cried, <n> A.B." for a kept one, and "No tidings have been cried." when nothing is loaded; a notice draws when `end_ab` is null or `end_ab >= cried_ab`.
- **S-s04-15** (B-30; buildable): The toggle is the hash key `filigree` and the layers-list row "❦ The table map"; the child rows (" ◫ The Elder Chart", " ▪ Raised halls and steadings", " ◇ Caravan halts", " ⟋ Blazed paths", " The herald's tidings" with " ⚐ Muster days", " ⊘ Shut ways", " Post tidings from a file") exist only while it is on.
- **S-s04-16** (B-30; buildable): The default is `FIL_DEFAULT = {fine:false, coarse:false}`, chosen once per load by `(pointer:coarse)`; `filigree=1` turns the table map on while the default is off, `filigree=0` turns it off once a default is on, and the key is written only when the state differs from the device default. Coarse pointers flip only after Job 4's phone checks pass at 390x664 portrait, DPR 3.
- **S-s04-17** (B-30; buildable): On a coarse pointer the filigree rows live in the table drawer's layers list (`#tdLayers`, where `tdControls` moves the layers control), each at least 44 CSS px tall; the toggle adds no floating control.
- **S-s04-18** (B-30; buildable): Sparse = the same view with the toggle off, checked by DOM: no `pFil*` pane, no `fil-` element, no Elder Chart layer, no divider, `ATLAS.filigree.on` false and every `count` value 0; and zero filigree requests: no request whose URL matches /toggle/sparse/no_request_for (`data/filigree-*`, `data/rivers.json`, `notices/*`, `tiles-imperial/`, `tiles-war/`), counted as `net.toggle_off_requests` (/toggle/sparse/request_count), because filigree data loads lazily on the first switch on and never in the start-up `Promise.all`.
- **S-s04-19** (B-30; buildable): With the toggle off, search, `#place`, `#journey`, `#chart`, `#company` and `#faction` behave as today and none turns the toggle on; question cards write their layer choices through the composer and never turn the toggle on.
- **S-s04-20** (B-40, B-41, B-42; buildable): Hash keys and order: the entity key or `view`, then `filigree`, `sheet`, `at`, `era`, `layers`, `compare`, `notices`, each only when not default, then unknown keys verbatim in their original order; `sheet`, `at`, `layers`, `compare` and `notices` are acted on only with the toggle on and stay dormant in the hash while it is off; `era` is read always and written by `setEra`.
- **S-s04-21** (B-40; buildable): The `layers` value follows the grammar of /hash/layers_grammar: a tolerant reader that drops bad items or attributes silently, and a canonical writer (fixed id order of /overlays/order, only non-default items, each as `id[@k=v…],<t|f>,<op>`, attributes sorted, op with at most two decimals) such that `write(parse(write(s))) === write(s)` (capture `stack.roundtrip_equal`).
- **S-s04-22** (B-40; buildable): The moveend writer keeps trailing params: a hash with no entity key (including a state-only hash such as `#filigree=1`) is a view hash whose `view` part alone is rewritten; `setHash` appends the composer's tail to every write; the journey's hash clear keeps the tail; writes stay `replaceState` (capture `stack.moveend_keeps_params` true).
- **S-s04-23** (B-40; buildable): `handleHash` applies the state keys first, as a diff, on load and on every `hashchange`, then runs its entity precedence unchanged; the composer reads its keys anchored on `(^|&)key=`, and no new key name contains a shipped key name.
- **S-s04-24** (B-41, B-42; buildable): The notices file is `{schema:"annals-notices/1", date, made, seed, sim_days, cried_ab, notices}`; each notice has the required `{id, kind, voice, start_ab, end_ab, geom}` and the optional `place`, `text`, `way`, `detour` of /notices/notice; `kind` decides the layer by the kind table; a shut way names the way, the shut stretch and the detour.
- **S-s04-25** (B-41, B-42; buildable): Dates are integer A.B. days, `(year − 1) × 360 + day of year`, so sim day `d` is `494280 + d`; cards print them as the sim's `dateStr` does.
- **S-s04-26** (B-41, B-42, B-43; buildable): Notices are untrusted data: at most 256 KB, `JSON.parse` only, each notice checked alone and dropped if bad, at most 200 kept, coordinates finite and inside 0..4390 × 0..2188, strings capped and set only through `textContent`, no console output.
- **S-s04-27** (B-41, B-42, B-43; buildable): Notices load outside the release: `notices=<url>` (https or same-origin, `cache:'no-cache'`, CORS for cross-origin with "cried from <host>"), `notices=kept`, the "Post tidings from a file" import, or with no key the committed `maps-site/notices/sample.json` outside `data/` with no `?t=`; nothing is fetched until the toggle is on and Muster days or Shut ways is visible.
- **S-s04-28** (B-41, B-42, B-43; buildable): Every load that passes the checks replaces the device keep: Cache API cache `filigree-notices` (never an `atlas-` name) in a secure context, else `localStorage` key `filigree-notices-kept`; the keep is not part of the table pack.
- **S-s04-29** (B-41, B-42, B-43; buildable): A snapshot is current only when loaded in this page from its source; when a load fails the kept snapshot is shown and reads `last cried, <n> A.B.` with `n` the year of its own `cried_ab`; a kept snapshot is never shown as current, and no tidings date is read from the device clock.
- **S-s04-30** (B-41, B-42, B-50; buildable): The committed sample is made only from seed `epeshu` and `sim_days` 400 by `tools/filigree-notices.js`, mapping the sim's Pebros camp line, `W.banditCamps`, `W.dragon`, the `plagueFlag` and `hungerFlag` of settlements, and "The Muster Ground" plans through the B-50 transform (inside the DEM window only), plus canon's daily dark hour; it never calls `ANNALS.fate()` or reads the wall clock, and is committed only at a version cut.
- **S-s04-31** (B-41, B-42, B-43; buildable): The sim keeps the tidings too (R12, "each app"): one sim unit in index.html loads a tidings file from the atlas's sources (/notices/sources, resolved from the sim's page), applies the same checks (/notices/checks), keeps the last snapshot that passed them in the same keep (Cache API cache `filigree-notices` in a secure context, key = the sim page's directory + `notices-kept.json`, else localStorage `filigree-notices-kept`), and shows its tidings line in an existing sim panel (no new floating control), reading a kept snapshot as "last cried, <n> A.B." with n the year of the snapshot's own `cried_ab`. A kept snapshot is never shown as current, no tidings date is read from the device clock, and the keep is read and written outside world generation and the sim step, never touching a seeded stream.
- **S-s04-32** (B-40, B-45; buildable): Player-facing words: the Elder Chart (never "old survey"), Raised halls and steadings, Caravan halts, Blazed paths, Muster days, Shut ways, the herald's tidings (never "notices"); `old_survey`, `notices`, `tiles-imperial/` and `tiles-war/` stay internal names.

### s05: Palette

- **S-s05-01** (B-31; buildable): Declare each /palette token once as a CSS custom property --fg-<token> with its day value, and override it with its night value under body[data-theme="night"]. All filigree strokes, marks and name colours read these properties; canvas or baked SVG layers re-read them and redraw when the theme changes.
- **S-s05-02** (B-31; buildable): Never paint bone_paper. The paper is the era raster under the overlay; the token only records the print's sampled land colour for contrast sums and drafts.
- **S-s05-03** (B-24, B-37, B-57; buildable): Named palette hexes colour drawn line work only. Water, reserve, cover, fog, city-tone and relief washes take their colour from /paint/wash_recipe, the print hue sampled under each wash and shifted by the wash's offset; /paint/wash_hex holds sheet-one drafting values only; the city tone is never a palette token.
- **S-s05-04** (B-33, B-36, B-38; buildable): Anything drawn over a painted or generated city chart (pane pCity and its wash, which night does not invert) uses the day value of every line-work and mark token at night too. ocher_arterial and rose_brown_block hold one value for both themes. Names over a chart follow the theme; a halo is added only under the S-s05-12 contrast condition.
- **S-s05-05** (B-16; buildable): The coast road is a solid rust_road stroke with a label_halo casing, one continuous line with no dash pattern.
- **S-s05-06** (B-13, B-15; buildable): The traced river is a solid wet_blue_water line. The shore and park edge get no stroke from any palette token; they read by the pooled wash alone.
- **S-s05-07** (B-17, B-21, B-23; buildable): Blazed paths use path_brown, solid or dashed, never dotted. Homestead dots and structures use mark_ink; their names use label_ink.
- **S-s05-08** (B-38; buildable): contour_hair colours every contour, on the open sheets and on the city's contour hills. It is a faint texture, carries no text and is exempt from the 3:1 line test.
- **S-s05-09** (B-33, B-36; buildable): In the city, built grain strokes are rose_brown_block and the top road class is ocher_arterial, drawn above the width ranking. The colour test is ordering: built hue below arterial hue, arterial hue within 10 degrees of ocher (36 degrees).
- **S-s05-10** (B-41, B-42; buildable): Muster-day and shut-way marks use notice_red; their words use label_ink, with a label_halo only under the S-s05-12 contrast condition, so the notice never depends on colour alone.
- **S-s05-11** (B-05, B-06, B-07, B-11, B-12, B-14, B-21; buildable): Landform and homestead names share label_ink, whatever their rank. water_ink is used only for a river or sea name.
- **S-s05-12** (B-56, B-30; buildable): Every filigree name is drawn at full opacity once arrived and reaches at least 4.5:1 (WCAG 1.4.3) in both themes against the sampled land and sea of the base and against label_halo. Where a wash or relief shade under a name would take it below 4.5:1 without the halo, the halo stays; the ink is not changed per place.
- **S-s05-13** (B-13, B-16, B-17, B-41, B-42; buildable): Solid line work that carries meaning (rust_road, wet_blue_water, path_brown, notice_red) and mark_ink reaches at least 3:1 (WCAG 1.4.11) against the sampled land and sea in both themes.
- **S-s05-14** (B-56; buildable): The label halo, where S-s05-12 calls for one, is a tight glow of at most 3 CSS px; it knocks out contour hair, form lines, blazed paths and fog only, never the rust road, rivers or forks; the name is offset off printed lettering and rings first, so the halo does not cover them.

### s06: Relief, heights and rivers

- **S-s06-01** (B-08, B-11, B-12; buildable): Relief, contours and heights are derived from the raw `EPESHU_HF_URI` decode through `tools/filigree-dem.js`, with cells placed by the 800/768 transform; the sim's carved ground is never read.
- **S-s06-02** (B-03; buildable): Nothing is derived or invented outside the window 1060,1240 to 1860,2040; a hex whose centre lies outside it is owed nothing.
- **S-s06-03** (B-11, B-12; buildable): `tools/filigree-relief.js` bakes the shade image, the line file and the heights file, byte-identical between runs, from ground clamped to 0 m and smoothed twice with a 1-2-1 kernel.
- **S-s06-04** (B-12; buildable): The shade is lit from azimuth 315, altitude 45, exaggeration 0.25, coded 128 flat, from the country sheet down.
- **S-s06-05** (B-12, B-31; buildable): Shadows are a cool wash blended by multiply, with a valley term; light is a soft-light wash; both lie under every line and name, leave printed ink readable and carry no name.
- **S-s06-06** (B-04, B-12, B-31; buildable): Shade and lines are cut to the print land mask shared with the pooled shore; the open sea gets nothing.
- **S-s06-07** (B-12; buildable): The light check on F01 must pass: north-west mean above 128, south-east mean below 128, gap at least 60.
- **S-s06-08** (B-11, B-47, B-48; buildable): From the valley sheet, contour hair runs at every 5 m level, smoothed, about 1 px, with index lines every 25 m; none on the country or region sheet.
- **S-s06-09** (B-05, B-11; buildable): Hexes of relief under 40 m gain 2.5 m form lines; a land hex no level crosses gains one mid-height form line; where 5 m spacing falls under 3 screen px only index lines draw.
- **S-s06-10** (B-11, B-12; buildable): Downslope hachures mark ground steeper than 6.67 m per atlas px on the valley and city sheets, on a fixed lattice.
- **S-s06-11** (B-38, B-11; buildable): City-sheet contour hills come from the heightfield, smoothed, clipped to the chart's own coast, and blended into the city painting by multiply.
- **S-s06-12** (B-06; buildable): The highest summit of each canon range in the window (prominence >= 100 m where one exists) carries a triangle and the range's canon name from the country sheet (z 0) and its height from the region sheet (z 4.2). A range is its maps-site/data/minor-regions.geojson polygon; its summit is the highest window-run peak inside it (tools/filigree-dem.js --bbox 1060,1240,1860,2040 at --min-prom 15, and only where the range holds none, at --min-prom 1). On this window: Aura-Hōth (1649.06, 1604.06; 328 m; prominence 374.22), Rhoshkhon (1460.52, 1709.27; 191 m; 42.34) and Sūs Gimīlīn (1580.31, 1716.56; 143 m; 1.44).
- **S-s06-13** (B-05, B-07; buildable): Ridges are the window peaks of prominence 15 m or more that are not a range's principal summit; each 2 by 2 hex block without a window peak promotes its highest top; a promoted top within 8 atlas px of an earlier instance (principal summits, ridges by prominence, then promoted tops by whole-metre height, smaller y, smaller x) is merged into it and drawn once (/relief/near_coincident: 12 merges in the window, 4 on sheet one); both arrive on the region sheet, and every land hex top arrives on the valley sheet.
- **S-s06-14** (B-07, B-08, B-56; buildable): Heights are bare whole-metre numerals of the raw decode with the key line "height above the sea", provenance derived, drawn only with a name or triangle, the point fixed on its cell, and never dropped once shown.
- **S-s06-15** (B-13; buildable): `rivers.json` is traced from river ink on the print, with bridges and mouth spans marked; the heightfield gives only height, flow direction and `dem_supported`.
- **S-s06-16** (B-13, B-14; buildable): Traced rivers draw as solid lines from the country sheet down; forks are registered from the valley sheet only where traced reaches meet; no river comes from the heightfield or the sim.
- **S-s06-17** (B-13; buildable): The river overlap check passes only with at least 90 in 100 samples within 3 atlas px of river ink and the coverage limits in /rivers/check.
- **S-s06-18** (B-05, B-11, B-12; buildable): `ATLAS.filigree` counts one `relief_shade` per land hex and, on the valley and city sheets, one `contour_hair` per land hex.

### s07: Minted names

- **S-s07-01** (B-09, B-07, B-17, B-18, B-21, B-24, B-40; buildable): Canon first; mint only unnamed instances of landform_name, homestead, blazed_path, caravan_halt, reserve_wash and old_survey, in the shapes of the table. Settlements are never minted.
- **S-s07-02** (B-09; buildable): `tools/mint-names.js` runs offline, lifts the roots, affixes, `patJoin`, `xmur3` and `mulberry32` from the source files, uses no clock or `Math.random()`, and leaves sim naming untouched.
- **S-s07-03** (B-09, B-07, B-21, B-17; buildable): The key is `class|cx,cy`, with `|pN` for further window-run peaks in a hex and `|aK` for rerolls; place draws precede name draws, and rerolls never move an instance.
- **S-s07-04** (B-09; buildable): One used set and two passes in ascending order; vetoes and canon strikes re-mint only struck records; attempt 1000 fails the run with nothing written.
- **S-s07-05** (B-09, B-45; buildable): Every minted stem passes the sayability rules, including the sim's repeat rule and the `patJoin` seams, and holds no barred word.
- **S-s07-06** (B-09; buildable): The folded canon blocklist and the reserved words are applied; invented gazetteer entries are left out of the blocklist.
- **S-s07-07** (B-09; buildable): The veto list lives in the tool; a veto is followed by a re-mint and a gazetteer build; no output is edited by hand; no numeric cap.
- **S-s07-08** (B-09, B-05, B-21, B-07; buildable): `filigree-names.json` carries every minted name with `prov: "invented"`, and fills every empty mint name of a named class.
- **S-s07-09** (B-09, B-21; buildable): `names-for-owner.md` is generated in the same run and lists exactly the records of the JSON.
- **S-s07-10** (B-09, B-40; buildable): `build-gazetteer.js` takes the minted records with `prov: "invented"`; canon entries are unchanged and a dropped duplicate fails the build.
- **S-s07-11** (B-09; buildable): The atlas skips invented entries when it fills `GAZ`; only the filigree layer shows them.

### s08: Question cards

- **S-s08-01** (B-30; buildable): The themes table gains `week` ("Where can we go this week?") and `around` ("What is around us?"), each with a Contents card. No other question card is added; the country, region and city questions are answered by their zoom bands.
- **S-s08-02** (B-30; buildable): With the toggle off neither card is in the DOM, the four shipped cards behave as today, and no card ever turns the toggle on.
- **S-s08-03** (B-30, B-16, B-18, B-20, B-41, B-42; buildable): `week` performs the Roads & Waters theme, then shows only these filigree layers: rust road, caravan halts (with the Aldorūs shield), shut ways, muster days. It does not move the view.
- **S-s08-04** (B-30, B-41, B-42, B-43; buildable): "This week" is the snapshot's A.B. day and the seven days after, never the device clock; open-ended shut ways stay. No tidings reads "No tidings have been cried."; stale tidings read "last cried, <n> A.B.".
- **S-s08-05** (B-30, B-46; buildable): `around` shows the valley-sheet layers and sets the view on the last route waystone at zoom 6.5 on every screen, without starting the journey. No route, no card.
- **S-s08-06** (B-30; buildable): Choosing any other card, or turning the toggle off, clears a question card's narrowing.
- **S-s08-07** (B-30; buildable): Search, #place and #journey never enable filigree, pick a question card or change filigree layers, and search and #place do not list invented filigree names.
- **S-s08-08** (B-30; buildable): On a coarse pointer each question card is at least 44 CSS px tall; the cards add no floating control.

### s09: Performance

- **S-s09-01** (B-28; buildable): While a gesture is under way, the p95 time between animation frames is at most 33.3 ms and at most 4 ms above the toggle-off run on the same machine, and no Long Animation Frame names a filigree script.
- **S-s09-02** (B-28, B-46; buildable): At settle, the p95 length of Long Animation Frames is at most 100 ms, none passes 200 ms, and no single filigree task passes 50 ms.
- **S-s09-03** (B-29, B-49; buildable): Overlay names in view stay at or under 180 (desktop_control), 240 (desktop_retina), 70 (phone_portrait), 60 (phone_landscape) and 90 (phone_tall). These are measurement-only perf ceilings: breaking one fails the capture as a defect report; it never drops, holds back, shrinks or over-delays a name.
- **S-s09-04** (B-29, B-46; buildable): Only names within the view plus a quarter-screen margin, and only panes of the band in force, are in the page. At the whole chart on phone_portrait the toggle adds at most 150 elements.
- **S-s09-05** (B-28; buildable): In one zoom frame the filigree changes opacity on at most 12 panes or layers within 4 ms of script, and does no element insert or removal, size read, placement pass, canvas redraw or fetch.
- **S-s09-06** (B-28, B-46; buildable): Presence by threshold is decided on the settled zoom; a newly arrived mark eases by CSS opacity within 250 ms, at once under reduced motion. Live-zoom opacity ramps stay live.
- **S-s09-07** (B-29, B-56; buildable): The placement pass runs once for each settle, caches name boxes by type size, reads once and writes once, and takes at most 50 ms.
- **S-s09-08** (B-11, B-12, B-25, B-31, B-50; buildable): Relief, contour hair, washes and sim-sourced layers are baked offline; the browser reads no height field and samples no biome for the filigree. Many-segment lines use a canvas renderer or a baked image.
- **S-s09-09** (B-40, B-31; buildable): Toggle off adds no request, element or zoom work. A sheet entry on phone_portrait adds at most 150 KB; no file over 500 KB ships without a small first step; Elder Chart tiles load only while it is on.
- **S-s09-10** (B-28, B-49; buildable): The capture tool records frame times, Long Animation Frames, names in view, element counts and bytes for each profile and view, toggle off and on, over five runs each, and fails on any ceiling in /perf.
- **S-s09-11** (B-31; buildable): Every filigree raster (the relief bake, each wash file and its @2 file, the print-ink mask, any tile) is fetched as <path>?t=<TILES_V>, never from a renamed tile directory; filigree JSON (contours, heights, labels, names, elder, rivers) follows the atlas data rule (no-cache with ETag revalidation); the tidings keep their own rule (S-s04-27).

### s10: Prerequisites

- **S-s10-01** (B-32; buildable): No slice A unit lists `roads` or `census` in `requires`, so that slice A can be finished under `overridePrereqs`.
- **S-s10-02** (B-32; buildable): Slices B, C and D are built only when POLISH "Traced road network" and "Census second pass" are both checked; `overridePrereqs` never opens them.
- **S-s10-03** (B-16; buildable): The unit that bakes the coast road requires `roads`, and takes its line from the traced print dots, never from the old Sun Road trace, the pre-trace chains in `traced-roads.json` or the sea lanes.
- **S-s10-04** (B-19, B-21, B-56; buildable): Every unit that bakes settlement names or homestead dots requires `census`; a homestead is placed on a land cell off print ink and at least 4 atlas px from any ring glyph or marker (B-21); a hex whose ground class names homestead is never skipped.
- **S-s10-05** (B-13; buildable): One slice A unit traces `maps-site/data/rivers.json` from the print's solid black lines; slice A readers of it use `depends_on`, later slices may require `rivers`. No sim or height-grid channel is added to it.
- **S-s10-06** (B-14; buildable): A river fork is drawn only where traced rivers in `rivers.json` meet or split.
- **S-s10-07** (B-11, B-12; buildable): Contours and relief read the raw height decode, never the sim's carved ground; they wait on no data item.
- **S-s10-08** (B-19; buildable): Filigree data reads settlement places from the marker and anchor files as they stand at bake time and copies no coordinate for Drāmūz, Hordon or Maeges into code, so Anchor 3's mending flows through on the next bake.
- **S-s10-09** (B-32; buildable): No filigree unit edits `city-traits.json`, `city-anchors.json` or `maps_markers.json`, and none prints the Aldorūs sea note on a sheet.
- **S-s10-10** (no bible rule; not buildable): (no bible rule; queue work, not a unit): The central session queues three data items directly above Filigree 3: "Filigree data — Aldorūs sea note", "Filigree data — Drāmūz marker" and "Filigree data — Hordon/Maeges anchor"; the last two are closed when "Anchor 3 · Rings, not labels" is checked. Any further data fault found by the build is queued in the same place.

### s11: Paint

- **S-s11-01** (B-31, B-26; buildable): Paint on the base: every wash is a translucent layer over the print or the city chart, coloured by /paint/wash_recipe (the print colour sampled under the wash, as washMake samples under a plan, shifted by the wash's CIELAB offset) and drawn at the alpha in /paint/alpha (city tone as washUrl draws it). The /paint/wash_hex values are sheet-one drafting values only. No wash repaints the paper, carries a name, or uses a /palette line-work token.
- **S-s11-02** (B-26, B-31; buildable): Real colour: every baked wash cell is within CIE76 delta E 10 of the print colour sampled under it, and every /paint/wash_hex drafting value within delta E 10 of its /paint/ground hex; the land and sea grounds re-sampled from sheet one are within delta E 4; the live city-tone sample is within delta E 10 of city_tone; water is cooler than the sea, reserves and wood greener than the land, and each pool darker than its fill.
- **S-s11-03** (B-15, B-31; buildable): Coast mask: bake it offline over the DEM window at two samples per atlas px by running buildCityMask (the classifier under sampleCityMask) on the z5 tiles; then turn into sea every non-water piece that holds no clear land pixel. Wash alpha is 0 on print ink (luminance below 110). Every print islet is land. The sheet-one drawing takes its coast only from the committed outline /paint/mask/sheet_one (land_d, fill-rule evenodd), derived from the base image by the same ink and land thresholds.
- **S-s11-04** (B-15; buildable): Pooled shore: on every hex with 0 < land_frac < 1 the water wash pools on the sea side with band 5 atlas px, w = (1 - d/5)^2, from water to water_pool and alpha 0.45 to 0.75, with no stroke added. The gate is an L* drop of at least 4.0 and at most 10, measured as in /paint/pooled_edge/dL_measure. The band lies on the water side only, tight against the print's coast stroke, following every inlet, islet and lake shore; it never lies on land (on the sheet-one drawing: the land outline stroked 10 atlas px wide inside the water clip, /paint/mask/sheet_one/svg/shore_band).
- **S-s11-05** (B-04, B-15; buildable): Sea away from the band is the flat water wash at alpha 0.45; open-sea hexes get nothing else. The flat fill fades to nothing over the last 32 atlas px inside the window; the pooled band does not fade, and no sea wash is painted outside the window.
- **S-s11-06** (B-24, B-15; buildable): Reserve wash: the biome cluster clipped to print land and softened, filled with reserve and pooled inward to reserve_pool over 3 atlas px (alpha 0.55 to 0.80, L* drop at least 3.5). No outline and no pin; the alpha is cut away under the rust road and its casing.
- **S-s11-07** (B-35, B-15; buildable): Park voids on the city sheet pool inward to park_pool over 0.5 atlas px at edge alpha 0.80, L* drop at least 4.0, with no outline. Canon chart voids keep the chart paint inside, masked by growing the chart green from a seed point in each void; a seeded plan paints its park primitive with park first. The wood at the city edge is not a void.
- **S-s11-08** (B-15; buildable): Shore on the city sheet: the chart or plan water that reaches the image border pools over 0.75 atlas px to chart_shore_pool (canon chart) or plan_shore_pool (seeded plan) at edge alpha 0.80, L* drop at least 4.0.
- **S-s11-09** (B-12, B-31; buildable): Relief shade is coloured with relief_shadow (alpha up to 0.70) and relief_light (alpha up to 0.50) in proportion to the hillshade difference from flat ground; flat ground is unpainted; the layer is clipped to print land and held off print ink.
- **S-s11-10** (B-25, B-26, B-31; buildable): Cover wash: six flat fills, cover_wood, cover_tilth, cover_meadow, cover_marsh, cover_sand and cover_rock, at alpha 0.50, clipped to print land, held off ink, soft-edged, with no pooled band, from the valley sheet only; it lies under the relief shade.
- **S-s11-11** (B-57; buildable): City tone is the painted city's washMake print-hue wash (washUrl; its hue the sampled print land under the plan, city_tone #c5b180 under Epēshu in drafts), drawn by the filigree in pFilCityTone from z 6.0 under the shipped pCityWash tone, which keeps its overlay opacity ramp; never a palette colour and never a label.
- **S-s11-12** (B-37, B-26; buildable): Fog uses the fog fill at no more than alpha 0.55 (fog_night at night outside a chart footprint) and its alpha is cut to 0 inside every drawn name and halo.
- **S-s11-13** (B-31, B-44; buildable): Paint order from the bottom: cover, relief shade, contours, water, rust road, reserves, all above the tile pane; the shipped city tone stays in pCityWash and the filigree city tone in pFilCityTone (448), both under the chart; park and chart-shore pools lie on the chart (an image op in a seeded plan, a layer just above pCity for the canon chart); fog is last. Washes take no night tile filter: at night each swaps to its _night fill at the same alpha; washes on a city chart keep the day fill.
- **S-s11-14** (B-31, B-12, B-15; buildable): Each baked wash ships per sample density (one sample per atlas px for entry, two at closer zoom) as one RGBA file: RGB = the day colour of /paint/wash_recipe for each baked hex, A = the wash weight; at night the browser recolours the same alpha with the wash's _night fill. Every file is fetched as <path>?t=<TILES_V>. No wash is computed from the height field or biome grid in the browser.

### s12: Fixtures, hook, capture and checks

- **S-s12-01** (B-46, B-55, B-30; buildable): The seven views V1 to V7 are frozen in gates/views.json exactly as /fixtures/views gives them. Each zoom is the middle of its sheet's zoom band. If a band edge changes, the zoom follows it; the id, sheet, centre and mask never do.
- **S-s12-02** (B-30; buildable): A view is opened as #view=x,y,z&filigree=1. V7 is the same ground as V2 with the question "Where can we go this week?" chosen. The address keeps every trailing part after the map is moved.
- **S-s12-03** (B-56; buildable): In a masked view the named town is covered by an opaque disc of radius max(96, 1.5 times its footprint) atlas px, and every other anchor or marker in view by a disc of radius 48 atlas px, so the lettering on the print is covered too.
- **S-s12-04** (B-05, B-55; buildable): The twelve fixture hexes F01 to F12 are read from gates/hexes.json and are never edited here; one hex is one z7 tile of 32 atlas px. Changing them needs the research job run again.
- **S-s12-05** (B-20; buildable): Only Aldorūs carries the overlay shield. Kanae and Sokundo carry none on any filigree sheet, and the print's own ring glyphs are left as they are.
- **S-s12-06** (B-05, B-29; buildable): ATLAS.filigree is exactly the contract in /hook. names() returns every named or shield-bearing feature it counts, with its class, rank and atlas position; all filigree code sits in the one FILIGREE block of maps-site/index.html.
- **S-s12-07** (B-31; buildable): With the toggle off there is no filigree pane and no filigree feature: the atlas holds only the twenty panes listed in /hook/pre_filigree_panes, and sparse(true) answers true. Leaflet's own seven built-in panes are not listed or compared.
- **S-s12-08** (B-05, B-27; buildable): tools/filigree-capture.js takes the flags and writes the metrics.json of /capture without change of name or shape. It counts only through ATLAS.filigree, so a mark in a faded pane or off the screen is not counted.
- **S-s12-09** (B-27, B-29; buildable): The phone numbers come from a second page at 390 by 664, DPR 3, touch. When several views are captured, the phone block holds the worst case: overlaps and wrong taps summed, hscroll true if any view scrolls, and the smallest name sizes and gap seen.
- **S-s12-10** (no bible rule; not buildable): A setup failure sets infra_error and ends the capture with code 2; a fault in the map never does. Slow network and CPU settings are recorded and never used to pass or fail on time.
- **S-s12-11** (B-13; buildable): The river check samples every traced river of rivers.json once for each atlas px, leaves out the recorded spans bridged under lettering, and passes when at least nine samples in ten lie within 3 px of dark river ink on the print.
- **S-s12-12** (B-12; buildable): The relief check reads the baked shading over hex F01 and passes when the slopes facing north-west are lighter than the slopes facing south-east.
- **S-s12-13** (B-15; buildable): The shore check reads V4 (and V6 for the city) and passes when the band beside the water is darker than the land inside it.
- **S-s12-14** (B-09, B-40; buildable): The name checks pass when every minted name in filigree-names.json is marked invented, stands in names-for-owner.md, and stands in the regenerated gazetteer as invented.
- **S-s12-15** (B-33, B-37, B-35, B-36; buildable): At V6 nothing is pinned and no block is labelled at rest, street names show only above their threshold, the fog shows, is the same twice on one day and differs on another day.
- **S-s12-16** (B-27, B-29, B-21; buildable): Every slice runs its phone check on its own views with the fixture hexes: no overlapping labels, no sideways scroll, no upright or italic name under 12 px, and no tap that opens the wrong card.
- **S-s12-17** (B-40, B-28; buildable): The last slice proves that turning any overlay on asks for no base tile again and does not reload the page, that the address survives a round trip, that no mark fades in below its threshold, and that the sparse view asks for nothing of the filigree.
- **S-s12-18** (B-50, B-09; buildable): Every command in /generators writes the same bytes when run twice. A tool not yet built is skipped by its own command, and an output absent after both runs counts as equal.

## Renames

R10 vocabulary ruling, carried out by a build unit in the overlays slice: the shipped points of interest "The Tithe-Yard" and "The Tithe-Barn" in `maps-site/index.html` are renamed "The Tribute-Yard" and "The Tribute-Barn", and their description strings are reworded the same way (the Tithe-Yard's "harvest-tithe" becomes "harvest-tribute": "A walled yard where the harvest-tribute is weighed, counted, and grumbled over."). Acceptance: `grep -ci tithe maps-site/index.html` prints 0. The same ruling retires other words of a later age from player-facing text: waystations and caravan halts (never coach posts), muster days (no live-fire hours), the Elder Chart (never "the 1864 sheet"), shut ways (never closures).

## Provenance

This spec was integrated on 2026-12-26 from these sources; nothing above depends on reading them.

- **The owner's brief**, "Filigree for the Table" (`docs/research/filigree-for-the-table.pdf`), which sets the paint order, the four sheets, the one shield, the overlay stack and the one-question cards.
- **The posts behind the brief**: Patrick Collison's post of 29 Sep 2026 showing Bay Atlas (the Sonoma coast drawn after the swisstopo national maps), and Azlen Elza's quote-post of 1 Oct 2026 with a watercolour flyover; replies by Evan Applegate, Casey Handmer and Rasmus Andersson (contrast pooled at edges, which became the pooled shore). The brief's plate one (Bay Atlas, dense, named ridges with heights) is the model of sheet one's density; plate two (Queens Peak and Pole Mountain as icon pins, Cazadero, Guerneville, park pins, hillshade) and plate three (the Guerneville river-valley knot, Goat Rock and its neighbours) are the sparse plates whose deletions the blank-hex six forbid. The Swiss 1:25k layer stack (geo.admin / swisstopo: huts, footpaths, rock faces) is the model of the valley sheet.
- **The density bible** (`docs/filigree/density-bible.json`, `.md`; rules B-01 to B-59, ground classes, fixture hexes F01 to F12) and its research dossier (`docs/filigree/research-dossier.md`), and the frozen gates `docs/filigree/gates/hexes.json` and `1-hex-answers.json`.
- **Owner rulings** R1 to R22 (`docs/filigree/rulings.json` overrides R2, R7, R12, R14 and R18; R10 drives the Renames section).
- **Section drafts** `docs/filigree/spec/s01.md` to `s12.md` and their fragments in the ledger `docs/filigree/state/2-plan.json`.
- **Sheet-one ground facts** computed for this spec: heights and prominence from `tools/filigree-dem.js` over the window; reserves from the sim's seeded biome grid (seed `epeshu`, forest and pine clusters of at least 1024 cells); rust road and river traces read off the z5 print tiles; the reference placement run in headless Chromium with the shipped EB Garamond faces; the base crop `docs/filigree/spec/assets/sheet-one-base.jpg`.
- **Campaign canon**: the wiki at princexizor.ddns.net and the atlas print `PatrinorModern.png` (dotted lines are major roads, solid black lines are rivers).
