# Street bible: what the street view must stand on

Date: 2026-12-30. Street 1 integration. Companion file: `docs/street/street-bible.json` (same date). Filigree density bible read only, sha256 `e3299f78fbd21ac8e262fa5590d81546e377192ec9f6b3dfdbcbd6b229aeddd6`. Sources: the trusted research files q01 to q15 and f11 to f13 (claim ids `<qid>-cNN`; struck claims are never cited), `docs/street/research-dossier.md`, `docs/street/todo-inputs.json`, the frozen `docs/street/gates/views.json` and `docs/street/gates/baseline.json` (index.html sha256 `1da69cd7...`).

## Naming rules (settled input)

Restated verbatim from `docs/street/todo-inputs.json` (naming, dated 2026-12-30). A follow-up patch never rewords, reorders, renumbers or drops them. Where another passage of this bible seems to differ, these rules decide.

- **NR-1.** Name six distinct classes in this order and in no other. First the settled classes: the classes the view's kind settles (its focus token, its day and tod tokens, and the focus-kind tests of the settles table), table row by table row and, within a row, in its written order. Then the view's tier row, from its head (NR-2). A class enters only when the view's tier lies in its band and, for a settled class, its subject holds (NR-3, NR-8). Skip a class already named, skip a class that fails, stop at six; if the settled classes alone pass six, name the first six in table order. Write the six in the order they entered. Nothing else chooses or reorders: not how telling a class seems, not what the still or the frame shows, not the camera's pitch, and not the street view being on (with street=1 the street classes draw wherever their bands hold; that gives them no place ahead of this order).
- **NR-2.** Every tier row begins with these six classes, in this order: T0 and T1: street_quad, street_ground, facade_detail, built_grain, terrain_ground, sky. T2: street_quad, arterial, built_grain, terrain_ground, sun_shadow, sky. T3 and T4: built_grain, terrain_ground, tree_chunk, road, caravan, sky. For a way view (a bridge focus outside a settlement) at T0 or T1 the row begins: street_quad, street_ground, one_lane_bridge, water, terrain_ground, sky. After its six a row may go on, in a fixed written order, with other classes required in every view of that tier and kind. A tier-row class enters by its band alone, with no subject test: a tier row holds only classes required in every view of its tier and kind. Fill strictly from the head: never pass over a tier-row class whose band holds because it seems off frame, small, hidden or less telling than a later one.
- **NR-3.** The focus token's own object stands at d = 0, inside every reach: a label: focus's own cityLabels point, a gate: focus's gate site, a bridge: focus's span, a settlement: or largest-settlement focus's centre, a building-near-label: focus's building (the label it is near is not the focus; its point is tested by its recorded distance like any other). Every cityLabels entry is a quarter_name subject, whatever it names: a quarter, a forum, a quay, a necropolis, a rock or a landmark. A settled class whose band and subject hold is always named ahead of every tier-row class; it is never dropped to make room for one.
- **NR-4.** A class enters the six only through a settled row or the tier row. A fact that the world holds something (a caravan, ship or host anywhere, the weather on a view that is not a weather day, a halt or ford site, a tiding, fog) never puts a class in the six by itself, even where the bible records that it holds; such classes stay required wherever they hold, and are named only when a settled row or the tier row reaches them. A numeric day or tod settles nothing. cloud_deck, and precip_points for rain, storm or snow, enter only on a weather day (day token weather), however the weather stands on any other view, overcast included.
- **NR-5.** A view's tests text is the fixture author's note. It names no class, takes no slot, and the bible never copies it. A class label is description only: no word in a label names a class (street_ground's 'market paving' does not make a market view, and 'market' never names street_ground).
- **NR-6.** From R 2200 out the six are named by the same procedure as anywhere else; settled classes whose bands end before the view's tier are skipped as at any view, so a settlement view there names the head of its tier row. Far quiet changes no name. The far-quiet check (calls, tris, geoms and objects equal with the street view on and off, and equal to the baseline) is a count check on caps, never a naming step; words such as far quiet, hysteresis band or measure only name nothing.
- **NR-7.** Each named class carries exactly one source, its canonical one: a keyed-render class its key exactly as the bible writes it (st:<class>:<id expr>:day); a sim-read or seeded-gen class the first literal of its own sim_source list, copied verbatim; a notice class its R12 notice class. The bible writes the canonical literal first in both files and marks any later literal of the same class as an anchor. Never cite a later literal, a literal listed under another class or quoted as another class's subject anchor (for example function routePos(route, d){ for caravan), a literal the class does not list (for example the map-data record line {name:'the Marble Quarter', dx:120, dz:-105},), a filigree class id (the fil_class column is a cross-reference; source kind fil is never used), or a probe metric (probe figures check caps, not a class).
- **NR-8.** Apart from the focus's own object (NR-3), a subject holds for naming only by a fact the bible records for that view in its view table. Facts are horizontal x,z distances from the frozen focus, point to point (a building, wall or tower piece at its centre; a label at its label point; a gate at its gate site; a bridge, street, road or river at the nearest point of its line; water at its nearest water cell), against the reach r = 1.5R + 30 m (d <= r), measured at the frozen view's resolved values (simDays(120) lands on clock day 194.4). Drawn extents, label boxes, the frame, the still, occlusion and whether anything shows on screen never decide: a submitted mesh counts as drawn. A reader never measures, estimates or works out a subject from greps, the still or its own arithmetic; a subject the bible does not record does not hold for naming. A class with no subject (always drawn) needs no fact.
- **NR-9.** A view is in Epēshu when its seed is epeshu and its focus point lies within s.R of Epēshu's centre (s.x, s.z), 265 m today, by horizontal distance (d <= s.R). The wall ring decides nothing (it is open on the sea side and at each gate gap); a gate focus on the wall line passes or fails the same distance test. The Epēshu-only classes test their own subjects, never the focus: for marble_facade, a tier-3 building that is not a wall or tower piece, itself within s.R of the centre and within reach.
- **NR-10.** The bible's view table gives, for each frozen view, its id, tier, kind and tokens, copied from its views.json rules entry: seed; the focus token as written; the day token (weather, queue or a number); the tod token (dark or a number); and the subject facts it records (NR-8), taken from trusted research only, never a view's six. A token decides and its frozen number never does: day weather makes a weather day, day queue a queue day and tod dark a dark view, though their frozen numbers are 120 and 0.7195. Kind comes from the focus token: a town view for label:, gate:, settlement:, building-near-label: and largest-settlement; a way view for bridge:. Readers take kinds, tokens and facts from the bible's table, never from views.json's focus, rules or tests fields.
- **NR-11.** Worked example (not a frozen view). Seed epeshu; the focus a label: whose own point lies 200 m from Epēshu's centre; R 20 (T0, town view, r = 60 m); day 130 (a number); tod 0.5 (a number). Recorded facts: in Epēshu (200 <= 265); outside the market reach of 0.30*s.R (79.5 m); no tier-3 building, wall or tower piece within 60 m; it rains. Settled: the in-Epēshu row gives quarter_name (the focus's own label, d = 0); its other classes fail their subjects; no gate, dark, bridge, queue, weather-day or market row applies. Tier row T0, town, from its head: street_quad, street_ground, facade_detail, built_grain, terrain_ground. The six, in order: quarter_name, street_quad, street_ground, facade_detail, built_grain, terrain_ground. Not named though they hold: sky (it would be the seventh), cloud_deck and precip_points (it rains, but day 130 is a number) and caravan (the world holds one).

## Tiers

A radius tier is a nearness band of the camera radius R (CAM.radius, metres, log-linear from 9 to 11000). It is not a building tier (material class 1 to 3) and not a label tier (near, mid, far). The bands are contiguous and cover [9, 11000]; a view's tier is the band with R_min <= R < R_max; tier_min and tier_max of a class are these names (SB-01).

| tier | R_min | R_max | reach r = 1.5R + 30 at the band edges | what changes at this nearness |
|---|---|---|---|---|
| T0 | 9 | 40 | 43.5 .. 90 m | person scale: doors, ruts, figures; near plane 0.5 m up to R 25 |
| T1 | 40 | 150 | 90 .. 255 m | the near string of a caravan at true size (R < 150); gates and fords |
| T2 | 150 | 700 | 255 .. 1080 m | a ward: streets, quarter names (R < 950), shadows (R < 1650) |
| T3 | 700 | 2400 | 1080 .. 3630 m | far quiet from R 2200; settlement hi/lo swap 2200/2400 |
| T4 | 2400 | 11001 | 3630 .. 16531.5 m | the realm; nothing new draws |

One metre projects about 21.2 px at R 40, 5.65 px at R 150, 1.21 px at R 700 and 0.35 px at R 2400 (1280x720, fov 46; q15-c01). Every new class ends by T2 because the street view draws nothing at R >= 2200 (far quiet, SB-04; q15-c02).

## Classes by tier

Each class lists its canonical source first (NR-7): a keyed-render class its key, a sim-read or seeded-gen class the first literal of its own sim_source list (copied verbatim from index.html), a notice class its R12 notice class. Any later literal is an anchor and is never a source. fil_class is a cross-reference to the filigree density bible, never a source.

### Class table

| id | label | state | canonical source | anchors | band | row | new | fil_class | subject |
|---|---|---|---|---|---|---|---|---|---|
| street_quad | the near ground, streamed piece by piece | keyed-render | `st:street_quad:quad.id:day` | - | T0..T2 | street | yes | - | none (drawn wherever its band holds with street=1) |
| street_ground | ruts, kerbs, thresholds and market paving | keyed-render | `st:street_ground:quad.id:day` | - | T0..T1 | street | yes | - | none (laid on the streets and ways of the near quads) |
| facade_detail | doors, lintels and courses up close | keyed-render | `st:facade_detail:b.xz:day` | - | T0..T1 | street | yes | built_grain | a building (not a wall or tower piece) within reach; a building-near-label focus's own building at d = 0 |
| marble_facade | the marble-pale houses of Epēshu | keyed-render | `st:marble_facade:b.xz:day` | - | T0..T1 | street | yes | built_grain | a tier-3 building that is not a wall or tower piece, itself within s.R of Epēshu's centre and within reach (NR-9) |
| marble_wall | the marble-pale wall of the capital | seeded-gen | `const stone = s.kind==='capital' ? 3 : 2;   // tier 3 tints the capital's stone marble-pale` | anchor: `const base = tier>=3 ? shade(hexRGB(PAL.wallStone), 1.18) : hexRGB(PAL.wallStone);` | T0..T2 | - | no | - | a tier-3 WALL or TOWER piece within reach |
| landmark_facade | the Blue Temple of Thobrauk | seeded-gen | `templeName:'the Blue Temple of Thobrauk'` | anchor: `{name:'Wood Quay'` | T0..T2 | street | yes | built_grain | the Wood Quay label point (the temple stands on Wood Quay's northern edge) within reach; seed epeshu |
| quarter_name | quarter and landmark names | seeded-gen | `else if(l.cls==='dist') op = R < 950 ? 1 : 0;` | anchor: `s.cityLabels.forEach(c => addLabelRaw` | T0..T2 | - | no | - | a cityLabels point within reach (every cityLabels entry, whatever it names); a label focus's own point at d = 0 |
| town_name | town and village names | seeded-gen | `else if(l.cls==='vil') op = (R > 300 && R < 3400) ? 1 : 0;` | anchor: `if(l.cls==='cap') op = R > 150 ? 1 : 0;`<br>anchor: `else if(l.cls==='town') op = R > 260 ? 1 : 0;` | T3..T3 | - | no | town_name | none at T3 (every settlement label kind is on across the band) |
| built_grain | the houses and halls of each town | seeded-gen | `if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }` | anchor: `s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);` | T0..T4 | - | no | built_grain | none (one of meshHi or meshLo of every settlement is always submitted) |
| arterial | the great streets | seeded-gen | `s.streets.push({pts:path, w: s.kind==='village'?4.2:5.2});` | anchor: `s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));` | T0..T2 | - | no | arterial | none (the street ribbons are part of the one roads mesh) |
| road | the ways between towns | seeded-gen | `function buildRoads(){` | anchor: `const flush = ()=>{ if(run.length>1) ribbonInto(gb, run, rd.major?7.8:6.0, PAL.roadDirt, 0.50); run = []; };` | T0..T4 | - | no | - | none (one mesh of roads, streets and bridges, always submitted) |
| terrain_ground | the ground itself | seeded-gen | `const N = 768;                  // heightfield grid (CELL ≈ 11.72 m, unchanged)` | anchor: `function hAt(x,z){` | T0..T4 | - | no | relief_shade | none (always drawn) |
| water | sea, lakes and rivers | seeded-gen | `function buildWater(){` | anchor: `W.waterMask = new Uint8Array(N*N);   // 1 river, 2 lake, 3 sea` | T0..T4 | - | no | - | none (water meshes are never frustum-culled) |
| sky | the sky, the sun, Tamar and the dark hour | sim-read | `skyMesh = new THREE.Mesh(new THREE.SphereGeometry(60, 28, 18),` | anchor: `const darkHour = smooth((_sunDir.dot(_tamarDir) - 0.955) / (0.985 - 0.955)) * clamp01(sunElev*6);`<br>anchor: `const raw = seasonWeights(W.clock.day);` | T0..T4 | - | no | - | none (the sky dome is never frustum-culled) |
| tree_chunk | woods, drawn in chunks | seeded-gen | `const CHUNKS = 6;` | anchor: `for(const ch of W.chunks) ch.visible = _frust.intersectsSphere(ch.userData.sphere);` | T0..T4 | - | no | cover_wash | a tree chunk whose sphere meets the frustum |
| sun_shadow | shadows | sim-read | `const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;` | anchor: `let shadowsOn = true;` | T0..T2 | shadows | no | - | none (the sun casts while R < 1650, degradeStep < 3 and the row is on) |
| caravan | caravans on the ways | sim-read | `AGENT_GEO.caravan = gbToGeometry(gbC);` | anchor: `const sc = clamp(CAM.radius/300, 1, 6)` | T2..T4 | roads and folk | no | - | a caravan in the world (drawn wherever routePos puts it) |
| caravan_near | caravan strings: donkeys, carts and drovers | keyed-render | `st:caravan_near:a.key:day` | anchor: `function routePos(route, d){` | T0..T1 | roads and folk | yes | - | a caravan within reach |
| ship | ships on the sea lanes | sim-read | `AGENT_GEO.cog = gbToGeometry(gbS);` | - | T0..T4 | roads and folk | no | - | a ship within reach |
| army | hosts on the march | sim-read | `function updateArmies(){` | - | T0..T4 | roads and folk | no | - | a host within reach |
| sheep_flock | flocks at pasture | seeded-gen | `W.sheepMesh = inst;` | anchor: `if(W.sheepMesh && CAM.radius < 2200){` | T0..T4 | roads and folk | no | - | a flock within reach (flocks are submitted at every radius) |
| crowd | folk in the market quarter | keyed-render | `st:crowd:s.idx:day` | - | T0..T1 | roads and folk | yes | - | the focus within the market reach, 0.30*s.R of a settlement's centre |
| town_gate | town gates, shut at the dark hour | seeded-gen | `if(best>=0 && !gateEdges.has(best)){ gateEdges.add(best); s.gates.push(ea); }` | anchor: `s.gates = [];` | T0..T1 | street | yes | - | a gate site within reach; a gate focus's own site at d = 0 |
| one_lane_bridge | one-lane bridges, crossed in turn | seeded-gen | `W.bridges.push({ a: A, b: B,` | anchor: `W.bridges = [];` | T0..T2 | - | no | structure | a bridge span within reach; a bridge focus's own span at d = 0 |
| ford_stones | fords and their stepping stones | keyed-render | `st:ford_stones:route.key:day` | - | T0..T1 | street | yes | caravan_halt | a ford (a route crossing a drawn river without a bridge) within reach |
| caravan_halt | caravan halts, waystations and toll halts | keyed-render | `st:caravan_halt:route.key:day` | - | T0..T1 | street | yes | caravan_halt | a halt site (a route end or crossing) within reach |
| cloud_deck | the cloud deck and its shadows | keyed-render | `st:cloud_deck:cell.idx:day` | anchor: `W.weather = { state: 'clear', until: 0, wind: 0 };` | T0..T2 | clouds | yes | - | no place subject: W.weather.state overcast, rain or storm (a weather-day token holds it) |
| fog_wash | sea-fog and mist | keyed-render | `st:fog_wash:cell.idx:day` | - | T0..T2 | weather | yes | fog_wash | the R13 fog field above zero at the place (recorded gap until the atlas function exists) |
| precip_points | rain and snow | sim-read | `function precipFrame(dt){` | anchor: `const n = 1500;` | T0..T2 | weather | no | - | W.weather.state rain, storm or snow, recorded at the view's resolved day |
| shut_way | shut ways (the herald's tidings) | notice | `shut ways` | - | T0..T2 | street | yes | shut_way | a loaded shut-ways notice in force whose geometry lies within reach |
| muster_day | muster days (the herald's tidings) | notice | `muster days` | - | T0..T2 | street | yes | muster_day | a loaded muster-days notice in force whose place lies within reach |

Each class is built from these checklist keys (`from`):

- street_quad: tiling, refine_rule, build_budget, eviction, culling, fade_in
- street_ground: street_surface, terrain_drape, near_plane
- facade_detail: facades, near_plane, fade_in
- marble_facade: facades, facade_materials
- marble_wall: facade_materials
- landmark_facade: facades, facade_materials
- quarter_name: refine_rule, fade_in
- town_name: refine_rule
- built_grain: refine_rule, build_budget, eviction, facades
- arterial: street_surface
- road: street_surface
- terrain_ground: terrain_drape
- water: terrain_drape
- sky: sky_clouds
- tree_chunk: tiling, culling
- sun_shadow: shadows, shadows_row, layer_ui
- caravan: traffic, agent_lod, caravan_strings, roads_and_folk
- caravan_near: traffic, agent_lod, caravan_strings, instancing, roads_and_folk
- ship: roads_and_folk
- army: roads_and_folk
- sheep_flock: roads_and_folk, culling
- crowd: crowds, instancing, roads_and_folk, near_plane
- town_gate: gates_bridges_tolls, traffic
- one_lane_bridge: gates_bridges_tolls, traffic
- ford_stones: gates_bridges_tolls, street_surface, traffic
- caravan_halt: gates_bridges_tolls, traffic
- cloud_deck: sky_clouds, cloud_deck, layer_ui
- fog_wash: sky_clouds, weather_density
- precip_points: weather_density, layer_ui
- shut_way: tidings
- muster_day: tidings

### What must be there at each nearness

A class must be drawn in a view when the tier lies in its band and its subject holds (SB-02). By tier:

| tier | classes whose band covers it |
|---|---|
| T0 | street_quad, street_ground, facade_detail, marble_facade, marble_wall, landmark_facade, quarter_name, built_grain, arterial, road, terrain_ground, water, sky, tree_chunk, sun_shadow, caravan_near, ship, army, sheep_flock, crowd, town_gate, one_lane_bridge, ford_stones, caravan_halt, cloud_deck, fog_wash, precip_points, shut_way, muster_day |
| T1 | street_quad, street_ground, facade_detail, marble_facade, marble_wall, landmark_facade, quarter_name, built_grain, arterial, road, terrain_ground, water, sky, tree_chunk, sun_shadow, caravan_near, ship, army, sheep_flock, crowd, town_gate, one_lane_bridge, ford_stones, caravan_halt, cloud_deck, fog_wash, precip_points, shut_way, muster_day |
| T2 | street_quad, marble_wall, landmark_facade, quarter_name, built_grain, arterial, road, terrain_ground, water, sky, tree_chunk, sun_shadow, caravan, ship, army, sheep_flock, one_lane_bridge, cloud_deck, fog_wash, precip_points, shut_way, muster_day |
| T3 | town_name, built_grain, road, terrain_ground, water, sky, tree_chunk, caravan, ship, army, sheep_flock |
| T4 | built_grain, road, terrain_ground, water, sky, tree_chunk, caravan, ship, army, sheep_flock |

### Tier rows (NR-2)

Each row begins with the six of NR-2; after the bar it goes on, in this written order, with other classes required in every view of that tier and kind. A tier-row class enters by its band alone, with no subject test.

| tier and kind | the six (in order) | then |
|---|---|---|
| T0 town | street_quad, street_ground, facade_detail, built_grain, terrain_ground, sky | sun_shadow, road |
| T1 town | street_quad, street_ground, facade_detail, built_grain, terrain_ground, sky | sun_shadow, road |
| T0 way | street_quad, street_ground, one_lane_bridge, water, terrain_ground, sky | sun_shadow, road |
| T1 way | street_quad, street_ground, one_lane_bridge, water, terrain_ground, sky | sun_shadow, road |
| T2 town and way | street_quad, arterial, built_grain, terrain_ground, sun_shadow, sky | road |
| T3 town and way | built_grain, terrain_ground, tree_chunk, road, caravan, sky | town_name, water |
| T4 town and way | built_grain, terrain_ground, tree_chunk, road, caravan, sky | water |

### Settles table (NR-1)

Rows in this fixed order. A row applies when its test holds for the view; within a row each class enters, in its written order, when the view's tier lies in its band and its subject holds by a fact in the view table (NR-8) or as the focus's own object at d = 0 (NR-3). A class with "none" needs no fact. Reach r = 1.5R + 30 m.

| row | test | classes, in order (subject) |
|---|---|---|
| 1 in Epēshu | seed epeshu and the focus point within s.R (265 m) of Epēshu's centre (s.x, s.z), by horizontal distance (NR-9) | quarter_name (a cityLabels point within reach (the focus's own label at d = 0)); marble_facade (a tier-3 building, not a wall or tower piece, within s.R of the centre and within reach); marble_wall (a tier-3 WALL or TOWER piece within reach); landmark_facade (the Wood Quay label point within reach) |
| 2 gate focus | focus token gate: | town_gate (the focus's own gate site (d = 0)) |
| 3 dark | tod token dark | town_gate (a gate site within reach (a gate focus's own site at d = 0)) |
| 4 bridge focus | focus token bridge: | one_lane_bridge (the focus's own span (d = 0)) |
| 5 queue | day token queue | caravan_near (a caravan within reach); one_lane_bridge (a bridge span within reach (a bridge focus's own span at d = 0)) |
| 6 weather day | day token weather | cloud_deck (none beyond the token (a weather day is overcast, rain or storm)); precip_points (W.weather.state rain, storm or snow, recorded at the resolved day) |
| 7 market | the focus within the market reach, 0.30*s.R of a settlement's centre (a settlement: or largest-settlement focus's own centre at d = 0) | crowd (none beyond the row test) |
| 8 building focus | focus token building-near-label: | facade_detail (the focus's own building (d = 0)) |

### View table (NR-10)

Kinds, tokens and facts are copied here from the views.json rules entries and from trusted research; readers take them from this table only. The resolved numbers are the frozen values; a token decides and its frozen number never does. Distances are horizontal, point to point, from the frozen focus. Epēshu's centre is the settlement:Epēshu point (-2516.949, -2528.683); s.R = 265 m (capital radius; q11-c10); the market reach is 0.30*s.R = 79.5 m (q05-c09).

| view | tier | kind | seed | focus token | day token | tod token | R | reach r | resolved day, tod |
|---|---|---|---|---|---|---|---|---|---|
| SV1 | T0 | town | epeshu | label:Epēshīn Forum | 120 | 0.5 | 30 | 75 | 120, 0.5 |
| SV2 | T1 | town | epeshu | gate:Epēshu>Tamaron | 120 | dark | 60 | 120 | 120, 0.7195 |
| SV3 | T2 | town | epeshu | label:Whitestreet | weather | 0.4 | 600 | 930 | 134, 0.4 |
| SV4 | T1 | way | epeshu | bridge:Epēshu | queue | 0.45 | 120 | 210 | 120, 0.45 |
| SV5 | T3 | town | epeshu | settlement:Epēshu | 120 | 0.5 | 2300 | 3480 | 120, 0.5 |
| SV6 | T0 | town | epeshu | building-near-label:the Marble Quarter | 120 | 0.5 | 9 | 43.5 | 120, 0.5 |
| SV7 | T0 | town | tamar1374 | largest-settlement | 120 | 0.5 | 30 | 75 | 120, 0.5 |
| SV8 | T2 | town | epeshu | label:Wood Quay | weather | 0.45 | 200 | 330 | 134, 0.45 |
| SV9 | T4 | town | epeshu | settlement:Epēshu | 120 | 0.5 | 11000 | 16530 | 120, 0.5 |

Recorded subject facts (anything not listed here is not recorded and does not hold for naming):

- **SV1**: focus 15.0 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; own label Epēshīn Forum at d = 0 [NR-3]; Wood Quay label point 165.1 m (beyond reach 75 m) [views.json frozen points]; Whitestreet label point 76.2 m (beyond reach 75 m) [views.json frozen points]; focus 15.0 m from the centre: inside the market reach (79.5 m) [views.json frozen points; q05-c09]; tier-3 buildings, tier-3 WALL or TOWER pieces, gate sites, bridges, caravans within reach: not recorded [none]
- **SV2**: focus 271.0 m from Epēshu's centre; s.R = 265 m: not in Epēshu [views.json frozen points; q11-c10]; focus = its own gate site (d = 0), on the wall line; the opening is an omitted wall edge with no leaves drawn today [NR-3; q05-c05; q05-c07]; focus 271.0 m from the centre: outside the market reach (79.5 m) [views.json frozen points; q05-c09]; tod token dark (frozen number 0.7195 decides nothing, NR-10) [views.json rules]; Kohabron label point 118.4 m (within reach 120 m); the view is not in Epēshu, so no in-Epēshu row applies [views.json frozen points]; caravans, bridges, tier-3 pieces within reach: not recorded [none]
- **SV3**: focus 83.2 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; own label Whitestreet at d = 0 [NR-3]; Wood Quay label point 107.9 m (within reach 930 m) [views.json frozen points]; focus 83.2 m from the centre: outside the market reach (79.5 m) [views.json frozen points; q05-c09]; day token weather, resolved day 134 (clock day 208.4): W.weather.state at that day not recorded [views.json; q01-c26]; tier-3 buildings, tier-3 WALL or TOWER pieces within reach at day 134: not recorded [none (f12 measured day 120)]
- **SV4**: focus = its own bridge span (d = 0), a W.bridges entry on a route; a way view by its bridge: token [NR-3; NR-10]; focus 3510.1 m from Epēshu's centre; the span is 3675 m from the Wood Quay label [views.json frozen points; f12-c14]; day token queue, resolved day 120 with no fallback: at least 2 caravans within 300 m of the span; within the reach (210 m): not recorded [views.json rules; q03-c26]
- **SV5**: focus 0.0 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; focus = Epēshu's centre (d = 0): in Epēshu, inside the market reach [NR-3; views.json frozen points]
- **SV6**: focus 131.4 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; focus = its own building (d = 0), tier 3 as read in research (slate roof over stone), not a wall or tower piece [NR-3; q11-c22]; the Marble Quarter label point 29.6 m (within reach 43.5 m) [q11-c15; views.json frozen points]; Wood Quay label point 211.4 m (beyond reach 43.5 m) [views.json frozen points]; focus 131.4 m from the centre: outside the market reach (79.5 m) [views.json frozen points; q05-c09]; tier-3 WALL or TOWER pieces within reach: not recorded [none]
- **SV7**: seed tamar1374: not in Epēshu; focus = the largest settlement's centre (d = 0): inside the market reach [NR-3; NR-9]; gate sites, bridges, caravans within reach: not recorded [none]
- **SV8**: focus 177.6 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; own label Wood Quay at d = 0 (it is also the landmark_facade subject point) [NR-3; SB-34]; focus 177.6 m from the centre: outside the market reach (79.5 m) [views.json frozen points; q05-c09]; day token weather, resolved day 134 (clock day 208.4): W.weather.state at that day not recorded [views.json; q01-c26]; tier-3 WALL or TOWER pieces, bridges, caravans within reach at day 134: not recorded [none (f12 measured day 120)]
- **SV9**: focus 0.0 m from Epēshu's centre; s.R = 265 m: in Epēshu [views.json frozen points; q11-c10]; focus = Epēshu's centre (d = 0): in Epēshu, inside the market reach [NR-3; views.json frozen points]

Stale measurements, not facts of the frozen views: f12 measured SV8 and SV3 at day 120 (clock day 194.4, overcast; wall pieces and buildings near Wood Quay), but both views now resolve to day 134, so none of those day-dependent readings is used. Research ran on index.html `46046ef0...`; the frozen views run on `1da69cd7...`; static points (labels, the centre, s.R) are unaffected.

## Determinism

### States

| state | meaning | its source |
|---|---|---|
| seeded-gen | its data is made by world generation from the seed and read as it stands; a new class of this state adds geometry from that data only, with no new randomness | first sim_source literal |
| sim-read | read, never written, from sim or render state the sim already keeps | first sim_source literal |
| keyed-render | presentation only, every choice from its own keyed stream | its key `st:<class>:<id expr>:day` |
| notice | drawn from a loaded R12 notice (the herald's tidings) | its R12 notice class |

Allowed sources: keyed-hash and sim-read-only. New sim state: none. Key idiom: `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, the sim's own `function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }` (the sim has no mulberry32), cached per key (SB-12). Presentation time is ST.t, from dt only (SB-13). Street code moves only mesh transforms (SB-14) and the simDays(400) fingerprint is identical with the street view on, off and never loaded (SB-15).

### Keys

| class | key | day term |
|---|---|---|
| street_quad | `st:street_quad:quad.id:day` | 0 (static near detail) |
| street_ground | `st:street_ground:quad.id:day` | 0 (static near detail) |
| facade_detail | `st:facade_detail:b.xz:day` | 0 (static near detail) |
| marble_facade | `st:marble_facade:b.xz:day` | 0 (static near detail) |
| caravan_near | `st:caravan_near:a.key:day` | Math.floor(W.clock.day) |
| crowd | `st:crowd:s.idx:day` | Math.floor(W.clock.day) |
| ford_stones | `st:ford_stones:route.key:day` | 0 (static near detail) |
| caravan_halt | `st:caravan_halt:route.key:day` | Math.floor(W.clock.day) |
| cloud_deck | `st:cloud_deck:cell.idx:day` | Math.floor(W.clock.day) |
| fog_wash | `st:fog_wash:cell.idx:day` | the notices-snapshot sim day (R13 copy, ST11) |

### Debts

Every occurrence of `Math[.]random`, `Date[.]now`, `performance[.]now`, `W.rng.amb` and `nowMs` in index.html (sha `1da69cd7...`): 97 occurrences (nowMs 58, performance.now 19, Math.random 18, W.rng.amb 2, Date.now 0) in 36 (fn, token) pairs, named by the debt naming rule (nearest enclosing function, method or property name; `<anon>@<line>` for an unnamed callback, the line of its start; `<top-level>` for module scope) and kinded by the code that owns the call: gen 2, sim 5, render 29 (SB-41; f11-c01, f11-c03 to f11-c07). The JSON lists one entry per occurrence.

| fn | token | kind | lines |
|---|---|---|---|
| updateFx | performance.now | render | 4497 |
| updateFx | Math.random | render | 4517 |
| buildPrecip | Math.random | render | 4557, 4558, 4559 |
| dragonFrame | nowMs | render | 4642, 4655, 4687 |
| cometFrame | nowMs | render | 4706, 4708 |
| buildAmbient | W.rng.amb | render | 4727 |
| ambientFrame | nowMs | render | 4791, 4816, 4817, 4840 |
| ambientFrame | Math.random | render | 4797, 4797, 4832, 4840 |
| earthquake | performance.now | sim | 5646 |
| sendComet | performance.now | sim | 5651 |
| tickOmens | performance.now | sim | 5669 |
| flyTo | performance.now | render | 6260 |
| updateCamera | nowMs | render | 6274, 6282, 6301, 6302 |
| updateCamera | Math.random | render | 6303, 6304, 6305 |
| &lt;anon>@6350 | performance.now | render | 6353 |
| &lt;anon>@6363 | performance.now | render | 6367, 6379 |
| endPtr | performance.now | render | 6393 |
| &lt;anon>@6408 | performance.now | render | 6410 |
| &lt;anon>@6429 | performance.now | render | 6432 |
| updateSkyAndLight | Math.random | render | 6557 |
| updateSkyAndLight | performance.now | render | 6560 |
| &lt;anon>@6743 | Math.random | render | 6744 |
| &lt;anon>@6788 | Math.random | render | 6790 |
| setOverlay | performance.now | render | 7204 |
| directorFrame | nowMs | render | 7347, 7350, 7351, 7362, 7366, 7368, 7370, 7374, 7375, 7394 |
| directorFrame | Math.random | render | 7377, 7378, 7386, 7388 |
| forgeWorld | W.rng.amb | gen | 7685 |
| forgeWorld | performance.now | gen | 7688 |
| &lt;anon>@764 | performance.now | render | 7730 |
| tick | nowMs | render | 7767, 7776, 7780, 7782, 7784, 7788, 7790, 7793, 7795, 7800, 7801, 7802, 7803, 7804, 7805, 7806, 7807, 7812 |
| frame | nowMs | render | 7835, 7838, 7839, 7840, 7856, 7865, 7866, 7868, 7869, 7872 |
| drawMinimap | nowMs | render | 7980, 7983, 7984 |
| updateMap | nowMs | render | 8021, 8022, 8025, 8026 |
| simDays | performance.now | sim | 8084 |
| hold | performance.now | render | 8091, 8091 |
| step | performance.now | sim | 8127 |

The omen eclipse (`tickOmens`, `W.eclipseUntil = performance.now() + 20000`) is an accepted, recorded debt: no street unit fixes it, street code never reads it, and fixing it is a separate owner decision (q04-c22, q02-c18).

## Clocks

| clock | value | moved by | street use |
|---|---|---|---|
| dark_hour | render | renderTod, dt/300 a frame (2.9x at night) at every sim speed; darkHour is a local of updateSkyAndLight | gate leaves shut while drawn darkHour >= 0.5 (SB-20) |
| sim_day | W.clock.day | simAdvance(SPEEDS[speed]*dt) and simDays only | daily keys (crowds, caravans, clouds), the queue closed form |
| presentation | ST.t | tick's dt only | eases, drift, animation |

One light day is about 188 to 214 s of dt; at speed 2 about 200 sim days pass in one light day, so the two are decoupled (q02-c08, q02-c09). The drawn sky reads its season from W.clock.day through a 5 s filter (q02-c11, f13-c12): simDays(120) lands on clock day 194.4 (autumn weights), simDays(134) on 208.4. A gate rule never derives the dark hour from W.clock.day (q02-c17). The probe's virtual clock drives ST.t; wall-clock time never enters a gate (SB-39).

## Caravans and queues

- **SB-16** (must): Queue closed form (ST3, ST6): per (route, day) a sorted copy of the caravans on that route, ordered by departDay, then GOODS index, then W.agents index; d_true = clamp((W.clock.day - departDay)*speed, 0, route.dist); d_vis[0] = d_true[0]; d_vis[k] = min(d_true[k], d_vis[k-1] - (L + gap)) with L = 10.13 m at scale 1; drawn through routePos(route, d_vis) with height and heading recomputed; a caravan with d_vis < 0 is hidden by scale 0. It runs after updateAgents and before updateCamera and writes only a.mesh transforms.
- **SB-17** (threshold): Queue spacing uses only the IDM equilibrium gap of IDM.calcAccDet: s_e(v) = (s0 + vT)/sqrt(1 - (v/v0)^4) with presentation constants (proposed s0 2 m, T 4 s, v0 1.2 m/s, nominal v 1.0 m/s: 12.13 m centre to centre stopped, 18.47 m moving), one constant gap per route queue. The sim rate is never fed in as v and IDM.calcAcc (random noise) is never used. Spacing is arc length along the route; a probe states whether it measures arc or chord.
- **SB-18** (threshold): Caravan tiers (agent LOD): caravan meshes scale by clamp(CAM.radius/300, 1, 6), so the drawn queue and the near string (caravan_near) live in T0..T1, where they stand at true size; the existing caravan mesh draws unchanged from R 2200 outward; the swaps use hand-rolled hysteresis pairs inside the street band.
- **SB-19** (must): Obstacles (ST6): one-lane bridges and fords are crossed in turn by arrival order, from a per-(obstacle, day) set built from every route that crosses the obstacle (a per-route set misses other routes on the same road); toll halts hold a dwell scheduled from st:caravan_halt:route.key:day; each hold is a closed form of the day and the neighbours, visual only; arrivals, ambush tests and the inspector keep using departDay and the true position.
- **SB-14** (forbidden): Render-only (ST3): street code moves only mesh transforms (position, rotation, scale, visible). It never writes departDay, route, speed, qty, good, src, dst, robbed or kind; never reorders, filters or splices W.agents (it sorts its own copy); never writes W.clock, W.weather or any other W field; adds no sim state; and feeds no accumulator from render frames.

Known limits carried to Street 2: opposing caravans on the same road would pass through each other (no side-offset rule yet); removal of an arrived leader moves followers forward up to about 34 m in the synthetic test, and ambushes step back up to about 162 m (q03-c22); the property test covered caravans only, not ships or hosts. Caravans and ships today never see one another; the only interaction is the bandit ambush.

## Sky and weather

- **SB-20** (must): Gates at the dark hour (ST5): gate leaves are drawn shut while the drawn darkHour >= 0.5 and open otherwise. The leaf rule reads darkHour after updateSkyAndLight (a hook passes it in, or it is recomputed from _sunDir and _tamarDir), never derives it from W.clock.day and never reads W.eclipseUntil; it writes only leaf transforms and caravans pass regardless. Player text: 'the gates shut at the dark hour'. Canon unconfirmed: an owner veto leaves them open.
- **SB-21** (source): Gate sites: s.gates holds bearings from the settlement centre, not positions; a gate site is the midpoint of the wall edge whose bearing is nearest; the opening is a whole omitted wall edge and no gatehouse is drawn today (buildWalls has no caller), so gate leaves bring their own frame.
- **SB-24** (must): Clouds: cloud_deck draws a deck and a drifting ground shadow mask while W.weather.state is overcast, rain or storm, read only (one global state re-rolled every 2 to 6 sim days on W.rng.hist); placement is keyed st:cloud_deck:cell.idx:day; nothing cloud-like exists today.
- **SB-25** (must): Fog (ST11, R13): fog is the R13 seeded function of (place, notices-snapshot sim day), copied byte-identical with the helpers it calls (mulberry32 included) from the atlas /* FILIGREE */ block into the STREET namespace; that copy is the one exception to the ST4 stream form. There is no W.weather fog state; until the atlas function exists the fog unit records a gap and invents nothing; the shipped fog distances (far plane x0.72 in rain or storm, x0.8 in snow) stay.
- **SB-26** (must): Weather density (ST19): the weather row has four steps (full, three-quarters, half, quarter) that scale only the draw range of the existing 1500-point precipitation (no new randomness; nothing sets a draw range today); roof masks only where the drawn count stays exact under the probe, else a recorded gap.
- **SB-27** (must): Shadows row (ST7): the row wires the never-written shadowsOn (default on, today's look); the sun casts while R < 1650, degradeStep < 3 and shadowsOn; the row reads 'held off for speed' while degradeStep >= 3 and re-reads it live, because the ladder steps back up.
- **SB-28** (source): Caps see the main pass only: renderer.info, ANNALS.stats() and every baseline count exclude the shadow pass, so street shadow casters are counted by a GL draw wrapper split by framebuffer; a ladder pin lives inside the sim IIFE and holds LAD.step, DEV.seen and degradeStep together, through a forge.
- **SB-47** (source): Existing always-submitted classes: water meshes and the sky dome are never frustum-culled and are submitted at every radius; a submitted mesh counts as drawn for naming, whatever the frame shows.

W.weather is one global state (clear, overcast, rain, storm, snow) with no fog field and no place (q09-c01); it is sim state that feeds floods, fires and battles, so street code only reads it (q09-c04). Overcast draws no precipitation (f12-c04). Windows do not light at the drawn dark hour, because night glow needs the sun below the horizon (q06-c11).

## Layers and hash

- **SB-29** (must): Layers (ST7): rows only, no new keys (the one keydown listener stays byte-identical); hash param street=1, default off; sub-rows 'roads and folk', 'clouds', 'weather', 'shadows'; the rows sit in #ovMenu outside #overlayRow (whose buttons are exclusive overlay modes); on a coarse pointer they are at least 44 CSS px tall in that menu, never a floating control.
- **SB-30** (must): Hash (ST18, slice S0): both seed parse sites anchor the seed to a param boundary ((?:^#|&)s=); all seven #s= writers, the boot writer included, keep the other params; existing hashes parse as today; a new param matches ^[a-z]+$, does not end in s, and is not s, goto or filigree (so street passes and clouds, shadows, roads and notices fail as new street params; row labels may still use those words); notices= is read only after S0 lands.

Rows (ST7): the street master row (hash `street=1`, default off) and its sub-rows. Classes by row: 

- street: street_quad, street_ground, facade_detail, marble_facade, landmark_facade, town_gate, ford_stones, caravan_halt, shut_way, muster_day
- roads and folk: caravan, caravan_near, ship, army, sheep_flock, crowd
- clouds: cloud_deck
- weather: fog_wash, precip_points
- shadows: sun_shadow
- no row (existing, drawn as today): marble_wall, quarter_name, town_name, built_grain, arterial, road, terrain_ground, water, sky, tree_chunk, one_lane_bridge

The shadows row defaults on and reads "held off for speed" while degradeStep >= 3. The owner flips the street default only after Street 4 passes and the ST8 device run passes. Taken keys today: space, 1-5, h, l, f, t, c (watch mode), g, m, escape (q08-c01); no street key is added.

Seed parse sites (both unanchored today): `const m = location.hash.match(/s=([^&]+)/);` (hashchange listener and boot). The seven `#s=` writers, in file order, each of which today writes only `#s=<seed>`:

| writer | literal line |
|---|---|
| btnReforge | `history.replaceState(null, '', '#s='+encodeURIComponent(s));` |
| btnEpeshu | `history.replaceState(null, '', '#s=epeshu');` |
| the custom-map forge (btnForgeDnd) | `history.replaceState(null, '', '#s='+encodeURIComponent(s));` |
| btnClearDnd | `history.replaceState(null, '', '#s='+encodeURIComponent(s));` |
| the copy-link button | `const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);` |
| ANNALS.seed | `seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }` |
| boot | `if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));` |

Param name: `street` matches `^[a-z]+$`, does not end in s, and is not s, goto or filigree (q08-c18). Today `#notices=u&s=a` reads seed `u` and `#clouds=1` reads seed `1`; after S0 they read `a` and none, while `#s=epeshu`, `#s=a&goto=B`, `#goto=B&s=a`, `#s=a&street=1` and `#street=1` parse as today (q08-c08).

## Notices

- **SB-31** (must): Notices (R12): shut ways and muster days load outside the release (hash notices=<url>, a file import, or the device keep); a kept snapshot is never shown as current and reads 'last cried, <n> A.B.' with the snapshot's own A.B. date, never the device clock; dates are integer A.B. days; notice geometry is in atlas px (about 11.26 m a px), mapped only inside the Epēshu window (a procedural seed has no placement) and snapped to a sim gate, bridge or road; notice props are presentation only (a shut way is drawn while caravans still pass).
- **SB-32** (source): Notices today: no sample is committed and the sim reads no notices, so shut_way and muster_day have nothing to draw until the sample (fixed seed, fixed simDays) and its generator exist.

Player-facing label: the herald's tidings. Shut-ways kinds: flooded_ford, rockfall_pass, plague_gate, war_gate, hunger_gate, bandit_road; muster-days kinds: levy_muster, army_afield, bandit_hold, dragon_flight, dark_hour (q10-c05, q10-c06). Proposed street forms (presentation only): a barred gate with a gate-watch for the gate kinds, a way barrier with a waymark to the detour for fords, passes and bandit roads, levy banners at a muster point; bandit_hold, dragon_flight and dark_hour draw no street prop (q10-c17). Each app keeps the last snapshot it loaded (the Cache API, or local storage without a secure context) and, offline, shows it marked as last cried with the snapshot's own A.B. date; on a first visit it reads "No tidings have been cried." (q10-c12). An A.B. day is (year-1)*360 + day of year, so sim day d is A.B. day 494280 + d (q10-c07).

## Epēshu

- **SB-23** (must): Scope (ST2): every settlement gets the generic tiers, tested on the procedural seed tamar1374; the Epēshu-only classes (marble_facade, landmark_facade) draw only inside Epēshu (seed epeshu, within s.R = 265 m of its centre, NR-9).
- **SB-33** (must): Marble (ST12): stone-tier (tier 3) buildings inside Epēshu's footprint take a marble-pale palette in the near facade mesh, under their own key or a colour remap that keeps the number of draws unchanged; never through ARCH_CACHE (keyed t*10+tier for every settlement) or wallColFor; other cities unchanged. Today's only pale stone is the capital's tier-3 WALL runs (x1.18).
- **SB-34** (must): Landmark (ST12): the Blue Temple of Thobrauk is the one landmark facade, new render-only geometry on Wood Quay's northern edge; its subject point for naming is the Wood Quay label point. The sim's generic TEMPLE piece (templeName only) stands inland, 262.1 m from that label, and is not moved (moving it changes the seeded world).
- **SB-22** (forbidden): Street ground (ST2, R22): street ground sits on the existing heightfield through hAt (bilinear over the 11.73 m grid corners) and never adds relief; where the drawn 15.65 m terrain mesh differs, a lift or a draw-order offset is a render choice, not height data; outside the EPESHU_HF window (no-DEM rule) no relief is invented anywhere.

In Epēshu means seed epeshu and the focus within s.R = 265 m of its centre (NR-9); the wall ring decides nothing. Canon (the wiki page): Epēshu, the Marble City, is a city-state on the north-western shore of Leponnia; a crumbling inner wall rings part of it; the page speaks of marble-work, marble blocks and a marble statue, not marble walls or house fronts (q11-c01). The Blue Temple of Thobrauk rests on the northern edge of Wood Quay, the old port of wooden docks (q11-c02); the city chart draws it as its own pale precinct on the shore with an L-shaped hall (q11-c07). The sim keeps only its name, `templeName:'the Blue Temple of Thobrauk'` (q11-c09); its generic tier-3 TEMPLE stands 106 m east of the centre and 262.1 m from the Wood Quay label, 172 m from the shore (f12-c18 to f12-c20). The Wood Quay label point lies under water, 16.5 m from dry ground (f12-c20). The nine cityLabels are text-only quarter names: no district geometry, street class or material comes from them (q11-c13). Marble-pale today is a sim tint on the capital's tier-3 WALL runs only; towers take plain wall stone (q11-c17). The Epēshu window (R22): sheets and DEM cover the EPESHU_HF window only, and no relief is invented outside it.

## Caps

**SB-39** (threshold): Caps (ST8): each frozen view's ceiling = its baseline + a tier allowance (T0 and T1: +24 calls, +300000 tris, +40 objects; T2: +16 calls, +200000 tris, +24 objects; T3 and T4: +0, far quiet). Sandbox gates use deterministic counts under the probe's virtual clock, never wall-clock times; device fps (desktop >= 42 with degradeStep 0 over a 60 s descent; phone median >= 27 at the 30 fps cap over 5 minutes) is owner-run evidence for the default flips.

| view | tier | baseline calls / tris / objects | ceiling calls / tris / objects |
|---|---|---|---|
| SV1 | T0 | 22 / 887662 / 151 | 46 / 1187662 / 191 |
| SV2 | T1 | 24 / 981938 / 151 | 48 / 1281938 / 191 |
| SV3 | T2 | 27 / 932204 / 146 | 43 / 1132204 / 170 |
| SV4 | T1 | 29 / 1196069 / 148 | 53 / 1496069 / 188 |
| SV5 | T3 | 39 / 1059524 / 148 | 39 / 1059524 / 148 |
| SV6 | T0 | 22 / 887662 / 151 | 46 / 1187662 / 191 |
| SV7 | T0 | 25 / 1301344 / 126 | 49 / 1601344 / 166 |
| SV8 | T2 | 23 / 888184 / 149 | 39 / 1088184 / 173 |
| SV9 | T4 | 114 / 1773932 / 148 | 114 / 1773932 / 148 |

SV5 and SV9 (T3, T4) are far quiet: calls, tris, geoms and objects equal with street=1 and street=0 and equal the baseline. The baseline counts the main pass only (SB-28). Build caps per frame: at most 6 quad jobs (phone 3) under a triangle cap (phone half); a full LRU stays coarse (SB-07, SB-08). Sandbox counts are measured for every device class, the phone class at 390x664 and pixel ratio 1.6 with ?dc=phone. The desktop device run (tools/street-probe.js --device -> docs/street/device/<date>.json: fps >= 42 with degradeStep 0 over a 60 s descent) gates the desktop flip; the phone device run (ANNALS.deviceReport() over a 5-minute descent and idle, median fps >= 27 at the 30 fps cap, degradeStep never past the phone floor step) is filed as docs/street/device-phone/<date>.json and gates the phone flip only.

## Phone (mobile block)

Restated from `docs/street/todo-inputs.json` (mobile, dated 2026-10-04). These are acceptance criteria and proposed budgets for the street spec, not street classes; they change no frozen view, baseline or fingerprint. Rule: Delay, never drop. A device class scales how much is drawn and how far (instance fraction, draw distance, weather step, cloud count). It never removes a class, and it never touches W.rng, the seed or the sim.

| id | carrier | criterion |
|---|---|---|
| SM1 | ST8 + this block | Device classes (desktop, tablet, phone; separate from the radius tiers T0-T4) live in /device_classes and mirror the sim's DEVICE table. Per class: the selection inputs and thresholds, then max_jobs_frame, tri_cap_frame, resident_bytes, calls_cap, tris_cap, ladder_floor_fps, ladder_floor_step, instance_frac, draw_dist_frac and weather_step. The desktop max_jobs_frame and tri_cap_frame equal /stream (ST9's default caps). The phone class runs at most 3 quad jobs and half the desktop triangle cap per frame. Phone-class sandbox counts are measured at 390x664, pixel ratio 1.6, with ?dc=phone. |
| SM2 | this block | Every unit states its device-class behaviour as a scale (instance fraction, draw distance, weather step, cloud count), never as a removed class. ST19's steps stay (full, three-quarters, half, quarter), and the default step follows the class (desktop full, phone half). The simDays(400) fingerprint and street-off identity are identical under ?dc=desktop and ?dc=phone. An instance fraction never reorders or rewrites instances that W.treeIndex (or any W field) addresses by index, and never moves a per-instance draw out of its generation order. Instead it thins a separately built presentation copy by draw range or by distance, keyed off the chunk id, never W.rng. |
| SM3 | this block | Quality ladder: the spec builds on the sim's ladder as the mobile pass leaves it. That ladder uses real, unclamped rAF intervals over a sliding window, with hysteresis and upward recovery. The desktop steps down below a 42 fps median over 4 s and back up above 50 fps for 30 s. The phone class, capped at 30 fps, steps down when more than 20% of frames in 4 s miss the 33 ms deadline, and back up after 30 s under 2%. degradeStep keeps its meaning. The street steps (weather step, cloud count, instance fraction, draw distance) come before the ladder holds shadows off. The shadows row reads "held off for speed" from the live ladder state. Antialias is fixed at context creation, so the phone class runs without it all session. |
| SM4 | this block | Context loss: on webglcontextlost and webglcontextrestored, street resources rebuild from their ST4 keys, and the world and the sim are never regenerated. The fingerprint and the visible street match before and after a WEBGL_lose_context round trip in the probe. |
| SM5 | this block | Hidden and idle: visibilitychange to hidden pauses the streaming queue and rendering. Idle frames stay inside the class's frame cap or are rendered on demand, and dt accounting keeps sim days per second unchanged. |
| SM6 | this block | Touch: caravan and building picks use a screen-space tolerance of at least 22 px radius, resolved to the nearest drawn centre: two or more within 22 px offer a choice, none picks nothing. The street camera gestures are stated for one and two fingers, with a hint per pointer type. No street function is keyboard-only. On a coarse pointer the street rows sit in the existing overlay menu (#ovMenu), at least 44 CSS px tall, never as a new floating control. |
| SM7 | this block + the S0.U01 probe text | Phone shots and metrics are required for every SV view (SV1-SV9) at 390x664 with ?dc=phone, not only for SV1 and SV2. The probe gains --phone and --class (S0.U01). |
| SM8 | this block | Resident caps: each class's resident-byte cap stays under the phone ceiling that /device_classes states. A full cache stays coarse and never leaves a quad undrawn (never black). |
| SM9 | R12 + this block | Session overlays (the herald's tidings, weather notes) render in the sim's existing sheets on phones (the ledger or the inspector), never in a new floating panel. No sheet covers more than 50% of the screen at peek or half. |
| SM10 | this block | Code weight: the spec states and caps the gzip bytes the STREET block adds. Street data is generated from the seed, never shipped. |
| SM11 | ST8 | The phone device run: a real phone runs ANNALS.deviceReport() over a 5-minute descent plus idle. It needs a median fps >= 27 at the 30 fps cap, with degradeStep never past the phone floor step. The run is filed as docs/street/device-phone/<date>.json and gates only the phone default flip. |

Proposals (proposals, not measurements: no real phone GPU or WebKit run exists yet; the owner's real-device pass and the ST8 phone run settle them):

| field | desktop | phone |
|---|---|---|
| max_jobs_frame | 6 | 3 |
| ladder | median below 42 fps over 4 s steps down; above 50 fps for 30 s steps up | more than 20% of frames in 4 s missing the 33 ms deadline steps down; under 2% for 30 s steps up (a failed step-up doubles the wait) |
| ladder_floor_fps | 42 | 27 |
| ladder_floor_step | 0 | 2 |
| instance_frac | 1 | 0.5 |
| draw_dist_frac | 1 | 0.7 |
| weather_step | 1 | 0.5 |
| tri_cap_frac_of_desktop | - | 0.5 |
| resident_bytes_cap | - | 100000000 |
| frame_cap_fps | - | 30 |

Profiles: phone_portrait 390x664, dpr 3, pixel ratio 1.6, ?dc=phone; phone_tall 412x839, dpr 2.625, pixel ratio 1.6, ?dc=phone; phone_landscape 844x340, dpr 3, pixel ratio 1.6, ?dc=phone; desktop_control 1366x768, dpr 1, pixel ratio 1, ?dc=desktop; desktop_retina 1440x900, dpr 2, pixel ratio 2, ?dc=desktop.

## Prerequisites

| item | blocks | status |
|---|---|---|
| Street probe tools/street-probe.js (sha256 613f11a5...) present; frozen views (docs/street/gates/views.json) and street-off baseline (docs/street/gates/baseline.json) written 2026-12-30 on index.html 1da69cd7... | S0 | checked |
| Mobile pass in index.html: device classes chosen once (?dc=), two-way quality ladder, ANNALS.device() and ANNALS.deviceReport(), context-loss handling, pause while hidden, phone 30 fps cap | S0 | checked |
| ST15 lenient start: docs/filigree/gates/3-build.json passed (full, unforced), the Filigree 3 box checked, no Filigree 3 stuck unit, Filigree 4 punch or Filigree data item open | S0 | open |
| Stable street ids: buildings, gates, agents and routes carry no id field; SB-12 fixes the id expressions (b.xz, a.key, route.key) for Street 2 to confirm | S1 | open |
| Landmark placement: the sim temple piece stands inland, 262.1 m from the Wood Quay label; ST12 puts the facade on Wood Quay's northern edge as render-only geometry placed by street code | S2 | open |
| SV2 dark-hour fixture: frozen tod 0.7195 scores 1.000 on the day-120 formula but draws darkHour 0.411 at clock day 194.4 (overlap 0.687..0.717); a central ruling and re-freeze | S3 | open |
| Canon: do gates shut at the dark hour? (ST5; an owner veto leaves them open) | S3 | open |
| ST18 hash parser fix (seed anchored at both parse sites, all seven #s= writers keep the other params), the precondition for reading notices= | S4 | open |
| Ladder pin inside the sim IIFE (holds LAD.step, DEV.seen and degradeStep together) for the shadows-row checks | S4 | missing |
| R13 fog function in the atlas /* FILIGREE */ block (filigree unit U22) | S4 | missing |
| R12 notices sample snapshot (fixed seed, fixed simDays) and its generator committed | S4 | missing |

Slices: S0 instrument, S1 streaming, S2 near detail, S3 life, S4 sky and layers.

## Rules

| id | kind | rule | cites |
|---|---|---|---|
| SB-01 | threshold | Radius tiers are fixed nearness bands of the camera radius R (CAM.radius, metres): T0 [9, 40), T1 [40, 150), T2 [150, 700), T3 [700, 2400), T4 [2400, 11001); a view's tier is the band with R_min <= R < R_max. A radius tier is not a building tier (material class 1 to 3) and not a label tier (near, mid, far). | q15-c01, q07-c09 |
| SB-02 | must | Presence: a class must be drawn in a view when the view's tier lies within its tier_min..tier_max (the nearest..farthest band it must cover whole) and its subject holds; with street=1 the street classes draw wherever their bands hold. Naming (NR-1 to NR-11) picks six of the present classes and never changes presence. | q15-c01, q15-c02 |
| SB-03 | threshold | Reveal (R6): presence is a threshold. A class is absent outside its band; after arriving its ink eases in over at most 250 ms of ST.t (or 0.25 of a zoom step), nothing fades in outside its band, and a name arrives at or after its own ink. Street names take their own ease (the shipped label ease is 0.5 s, slower than R6). A cross-fade is a discard dither injected through onBeforeCompile on its own material with its own program cache key; the cast shadow is not faded by it. | q07-c15, q14-c10, q14-c13, q14-c14 |
| SB-04 | forbidden | Far quiet: no new class and no street change draws at R >= 2200. In T3 and T4 views calls, tris, geoms and objects with street=1 equal street=0 and equal the baseline; every new class has tier_max <= T2. | q15-c02, q07-c01, q07-c04 |
| SB-05 | threshold | Hysteresis is hand-rolled (r128 THREE.LOD switches at the bare threshold and takes no hysteresis argument). The sim's settlement swap (to low detail above 2400, back to high below 2200) is the pattern to follow. Street detail is released by R 2200, so it never draws in the far-quiet band, and returns only below its own lower bound; near and far swaps inside the street band use their own pairs; a settlement rebuild resets the sim's swap state today, so street swaps keep their own state. | q14-c16, q14-c17, q14-c18, q07-c03 |
| SB-06 | threshold | Refinement: a street quad refines when geomErr*H/(2*d*tan(fov/2)) > 16 px, with H the CSS innerHeight (never device pixels, so the quality ladder cannot move tiers), fov = camera.fov = 46 degrees and d the eye distance to the nearest point of the quad's bounds; each tier's geometric error is authored at build; a hand-rolled hysteresis band applies. At H 720 the refine distance is 53 m per metre of error. | q07-c19, q07-c20, q07-c21, q07-c09 |
| SB-07 | must | Build budget (ST9): no Workers; a time-sliced main-thread queue builds at most 6 quad jobs per frame (phone class at most 3) under a per-frame triangle cap (phone class half the desktop cap); near detail never re-batches meshHi (a whole-settlement merge). | q07-c05, q06-c13 |
| SB-08 | must | Eviction: built quads live in a Map LRU with hard caps on resident triangles and bytes; eviction and reforge dispose geometries and call InstancedMesh.dispose(); a full cache keeps the view coarse and never leaves a quad undrawn. | q06-c25 |
| SB-09 | must | Culling: each street quad group and instanced pool sets its own visible flag from Frustum.intersectsSphere on a bounding sphere (r128 builds InstancedMesh with frustumCulled false and would cull by the base geometry's sphere); camera.updateMatrixWorld() runs before the test so the shared frustum carries no one-frame rotation lag. | q14-c06, q14-c08, q14-c09, q06-c19, q07-c08 |
| SB-10 | must | Instancing: every InstancedMesh on MAT.world carries instanceColor, every slot coloured at creation (spare capacity included) before count is lowered; one pooled mesh per prop type. | q14-c02, q14-c04, q06-c16, q06-c17, q06-c18 |
| SB-11 | must | Near detail is its own scene mesh, never appended into meshHi; it is invalidated when its settlement enters W.rebuildQueue, and it takes its variant identity at append time or from its own keyed stream (the variant is not stored on the building record). | q06-c08, q06-c12, q06-c13 |
| SB-12 | determinism | Keys (ST4): every street choice comes from makeStream(W.seed+':st:'+cls+':'+id+':'+day) (index.html makeStream: xmur3 -> sfc32), cached per key; the bible writes it as st:<class>:<id expr>:day. day is Math.floor(W.clock.day) for daily classes (crowd, caravan_near, caravan_halt dwell, cloud_deck) and 0 for static near detail (street_quad, street_ground, facade_detail, marble_facade, ford_stones); an id expression is a stable id (a building's rounded x,z as b.xz, a route's settlement pair as route.key, an agent's route key, departDay and GOODS index as a.key), never an array index that splice or growth can shift, except s.idx (settlements are never removed) and cell.idx and quad.id (pure functions of position). | q06-c14, q05-c04, q11-c21 |
| SB-13 | forbidden | The STREET block never names W.rng (any stream), Math.random, Date.now, performance.now or nowMs, and never calls archVariant or buildArch with W.rng.det; presentation time is ST.t, accumulated from tick's dt only (ANNALS.step advances it, a stalled frame does not). | q06-c14, q02-c15, q02-c01 |
| SB-14 | forbidden | Render-only (ST3): street code moves only mesh transforms (position, rotation, scale, visible). It never writes departDay, route, speed, qty, good, src, dst, robbed or kind; never reorders, filters or splices W.agents (it sorts its own copy); never writes W.clock, W.weather or any other W field; adds no sim state; and feeds no accumulator from render frames. | q03-c02, q03-c05, q09-c04, q03-c21 |
| SB-15 | determinism | Off-identity: the simDays(400) fingerprint is identical with the street view on, off and never loaded, on epeshu and tamar1374, at speed 0 with integer or cumulative chunks from a fixed start; a gate compares the probe's sha256 field, never baseline's walk value (that is the views-file sha). | q02-c03, q02-c04, q02-c05, q02-c06, q02-c07 |
| SB-16 | must | Queue closed form (ST3, ST6): per (route, day) a sorted copy of the caravans on that route, ordered by departDay, then GOODS index, then W.agents index; d_true = clamp((W.clock.day - departDay)*speed, 0, route.dist); d_vis[0] = d_true[0]; d_vis[k] = min(d_true[k], d_vis[k-1] - (L + gap)) with L = 10.13 m at scale 1; drawn through routePos(route, d_vis) with height and heading recomputed; a caravan with d_vis < 0 is hidden by scale 0. It runs after updateAgents and before updateCamera and writes only a.mesh transforms. | q03-c01, q03-c02, q03-c03, q03-c07, q03-c08, q03-c09, q03-c18, q03-c19, q03-c20 |
| SB-17 | threshold | Queue spacing uses only the IDM equilibrium gap of IDM.calcAccDet: s_e(v) = (s0 + vT)/sqrt(1 - (v/v0)^4) with presentation constants (proposed s0 2 m, T 4 s, v0 1.2 m/s, nominal v 1.0 m/s: 12.13 m centre to centre stopped, 18.47 m moving), one constant gap per route queue. The sim rate is never fed in as v and IDM.calcAcc (random noise) is never used. Spacing is arc length along the route; a probe states whether it measures arc or chord. | q03-c11, q03-c13, q03-c14, q03-c15, q03-c17, q03-c25 |
| SB-18 | threshold | Caravan tiers (agent LOD): caravan meshes scale by clamp(CAM.radius/300, 1, 6), so the drawn queue and the near string (caravan_near) live in T0..T1, where they stand at true size; the existing caravan mesh draws unchanged from R 2200 outward; the swaps use hand-rolled hysteresis pairs inside the street band. | q03-c10, q07-c17, q14-c16 |
| SB-19 | must | Obstacles (ST6): one-lane bridges and fords are crossed in turn by arrival order, from a per-(obstacle, day) set built from every route that crosses the obstacle (a per-route set misses other routes on the same road); toll halts hold a dwell scheduled from st:caravan_halt:route.key:day; each hold is a closed form of the day and the neighbours, visual only; arrivals, ambush tests and the inspector keep using departDay and the true position. | q03-c22, q03-c23, q03-c24 |
| SB-20 | must | Gates at the dark hour (ST5): gate leaves are drawn shut while the drawn darkHour >= 0.5 and open otherwise. The leaf rule reads darkHour after updateSkyAndLight (a hook passes it in, or it is recomputed from _sunDir and _tamarDir), never derives it from W.clock.day and never reads W.eclipseUntil; it writes only leaf transforms and caravans pass regardless. Player text: 'the gates shut at the dark hour'. Canon unconfirmed: an owner veto leaves them open. | q02-c10, q02-c12, q02-c13, q02-c14, q02-c16, q02-c17, q02-c18 |
| SB-21 | source | Gate sites: s.gates holds bearings from the settlement centre, not positions; a gate site is the midpoint of the wall edge whose bearing is nearest; the opening is a whole omitted wall edge and no gatehouse is drawn today (buildWalls has no caller), so gate leaves bring their own frame. | q05-c05, q05-c07 |
| SB-22 | forbidden | Street ground (ST2, R22): street ground sits on the existing heightfield through hAt (bilinear over the 11.73 m grid corners) and never adds relief; where the drawn 15.65 m terrain mesh differs, a lift or a draw-order offset is a render choice, not height data; outside the EPESHU_HF window (no-DEM rule) no relief is invented anywhere. | q05-c18, q05-c22, q07-c13 |
| SB-23 | must | Scope (ST2): every settlement gets the generic tiers, tested on the procedural seed tamar1374; the Epēshu-only classes (marble_facade, landmark_facade) draw only inside Epēshu (seed epeshu, within s.R = 265 m of its centre, NR-9). | q06-c04, q11-c10 |
| SB-24 | must | Clouds: cloud_deck draws a deck and a drifting ground shadow mask while W.weather.state is overcast, rain or storm, read only (one global state re-rolled every 2 to 6 sim days on W.rng.hist); placement is keyed st:cloud_deck:cell.idx:day; nothing cloud-like exists today. | q09-c01, q09-c02, q09-c03, f12-c05 |
| SB-25 | must | Fog (ST11, R13): fog is the R13 seeded function of (place, notices-snapshot sim day), copied byte-identical with the helpers it calls (mulberry32 included) from the atlas /* FILIGREE */ block into the STREET namespace; that copy is the one exception to the ST4 stream form. There is no W.weather fog state; until the atlas function exists the fog unit records a gap and invents nothing; the shipped fog distances (far plane x0.72 in rain or storm, x0.8 in snow) stay. | q09-c08, q09-c10, q09-c11, q09-c12, q09-c13 |
| SB-26 | must | Weather density (ST19): the weather row has four steps (full, three-quarters, half, quarter) that scale only the draw range of the existing 1500-point precipitation (no new randomness; nothing sets a draw range today); roof masks only where the drawn count stays exact under the probe, else a recorded gap. | q09-c05, q09-c06, q09-c07, f12-c04 |
| SB-27 | must | Shadows row (ST7): the row wires the never-written shadowsOn (default on, today's look); the sun casts while R < 1650, degradeStep < 3 and shadowsOn; the row reads 'held off for speed' while degradeStep >= 3 and re-reads it live, because the ladder steps back up. | q13-c01, q13-c02, q13-c03, q13-c05, q13-c06, q13-c07, q13-c08 |
| SB-28 | source | Caps see the main pass only: renderer.info, ANNALS.stats() and every baseline count exclude the shadow pass, so street shadow casters are counted by a GL draw wrapper split by framebuffer; a ladder pin lives inside the sim IIFE and holds LAD.step, DEV.seen and degradeStep together, through a forge. | q13-c11, q13-c15, q13-c16, q13-c17 |
| SB-29 | must | Layers (ST7): rows only, no new keys (the one keydown listener stays byte-identical); hash param street=1, default off; sub-rows 'roads and folk', 'clouds', 'weather', 'shadows'; the rows sit in #ovMenu outside #overlayRow (whose buttons are exclusive overlay modes); on a coarse pointer they are at least 44 CSS px tall in that menu, never a floating control. | q08-c01, q08-c02, q08-c03, q08-c04, q08-c05, q08-c06 |
| SB-30 | must | Hash (ST18, slice S0): both seed parse sites anchor the seed to a param boundary ((?:^#\|&)s=); all seven #s= writers, the boot writer included, keep the other params; existing hashes parse as today; a new param matches ^[a-z]+$, does not end in s, and is not s, goto or filigree (so street passes and clouds, shadows, roads and notices fail as new street params; row labels may still use those words); notices= is read only after S0 lands. | q08-c07, q08-c08, q08-c10, q08-c11, q08-c12, q08-c13, q08-c15, q08-c16, q08-c18, q08-c19, q08-c20, q10-c14 |
| SB-31 | must | Notices (R12): shut ways and muster days load outside the release (hash notices=<url>, a file import, or the device keep); a kept snapshot is never shown as current and reads 'last cried, <n> A.B.' with the snapshot's own A.B. date, never the device clock; dates are integer A.B. days; notice geometry is in atlas px (about 11.26 m a px), mapped only inside the Epēshu window (a procedural seed has no placement) and snapped to a sim gate, bridge or road; notice props are presentation only (a shut way is drawn while caravans still pass). | q10-c03, q10-c04, q10-c05, q10-c06, q10-c07, q10-c11, q10-c12, q10-c16, q10-c17, q10-c18 |
| SB-32 | source | Notices today: no sample is committed and the sim reads no notices, so shut_way and muster_day have nothing to draw until the sample (fixed seed, fixed simDays) and its generator exist. | q10-c01, q10-c02, q10-c09, q10-c10, f12-c17 |
| SB-33 | must | Marble (ST12): stone-tier (tier 3) buildings inside Epēshu's footprint take a marble-pale palette in the near facade mesh, under their own key or a colour remap that keeps the number of draws unchanged; never through ARCH_CACHE (keyed t*10+tier for every settlement) or wallColFor; other cities unchanged. Today's only pale stone is the capital's tier-3 WALL runs (x1.18). | q06-c03, q06-c06, q06-c07, q11-c17, q11-c18, q11-c21 |
| SB-34 | must | Landmark (ST12): the Blue Temple of Thobrauk is the one landmark facade, new render-only geometry on Wood Quay's northern edge; its subject point for naming is the Wood Quay label point. The sim's generic TEMPLE piece (templeName only) stands inland, 262.1 m from that label, and is not moved (moving it changes the seeded world). | q11-c02, q11-c07, q11-c09, q11-c11, f12-c18, f12-c19, f12-c20 |
| SB-35 | must | Crowds (ST13): near-only instanced figures in a settlement's market reach (0.30*s.R of its centre), keyed daily by st:crowd:s.idx:day and scaled by s.pop; every figure tests real building and street footprints; no named market day. | q05-c09, q05-c01 |
| SB-36 | forbidden | Vocabulary (R10, ST16): new player-facing words come from the Patrinaic lexicon (reserved canon words excluded) or plain bronze-age English: the gates shut at the dark hour, caravan halts and waystations, toll halts, fords and one-lane bridges crossed in turn, roads and folk, the herald's tidings. The banned list never appears in new player-facing text, fiction names, class labels or row labels; the shipped 'cog' stays but is not spread; 'market ward' is a code term only. | q12-c22, q12-c03, q12-c16, q12-c19 |
| SB-37 | source | Lexicon (ST16): attested words a label may use: Heterban (marketplace), Khidi (bridge), Iedban (ford), Sam (cloud), Sambar (mist), Perun (rain cloud), Ietūk (gatekeeper), Khophesh (caravan, file), Lanondas (tidings), Hūzunos (onlookers). There is none for gate as such, toll, caravan halt or herald, so those stay plain English; nothing is coined. | q12-c01, q12-c02, q12-c03, q12-c04, q12-c07, q12-c08, q12-c10, q12-c13, q12-c14, q12-c15, q12-c16, q12-c18, q12-c19, q12-c20 |
| SB-38 | forbidden | VTT export and party presence (ST10) are out of scope: unsourced, with no grid, scale or capture spec. The battle sheet is a separate owner-gated item, enabled only when ST10 is overridden with its scale. | q15-c32 |
| SB-39 | threshold | Caps (ST8): each frozen view's ceiling = its baseline + a tier allowance (T0 and T1: +24 calls, +300000 tris, +40 objects; T2: +16 calls, +200000 tris, +24 objects; T3 and T4: +0, far quiet). Sandbox gates use deterministic counts under the probe's virtual clock, never wall-clock times; device fps (desktop >= 42 with degradeStep 0 over a 60 s descent; phone median >= 27 at the 30 fps cap over 5 minutes) is owner-run evidence for the default flips. | q01-c18, q01-c30, q06-c26, q13-c11 |
| SB-40 | must | Near plane: camera.near is already clamp(R*0.02, 0.5, 50) every frame (0.5 m up to R 25) and the eye stays at least 3.5 m above the ground, so T0 detail needs no near-plane change; flush overlays need polygonOffset or a lift beyond a few hundred metres. | q07-c11, q07-c12, q07-c13, q15-c34 |
| SB-41 | determinism | Debts: index.html holds 97 occurrences of the five clock and random tokens in 36 (fn, token) pairs (gen 2, sim 5, render 29, by the code that owns each call). They are accepted, recorded debts outside the STREET block; street code never reads them and never copies the unseeded precipitation, sheep, hearth or lightning patterns; the omen eclipse (tickOmens) stays a recorded debt that only a separate owner decision fixes. | f11-c01, f11-c03, f11-c04, f11-c05, f11-c06, f11-c07, q04-c22, q06-c24, q09-c09, q02-c18 |
| SB-42 | must | Clocks: the dark hour is render time (renderTod advances by dt/300, 2.9x at night, at every sim speed, so one light day is about 188 to 214 s of dt); the sim day is W.clock.day, moved only by simAdvance(speed*dt) or simDays; the drawn sky takes its season from W.clock.day through a 5 s filter; street presentation time is ST.t. The light day and the sim day are decoupled. | q02-c01, q02-c02, q02-c08, q02-c09, q02-c11, q02-c14, f13-c12 |
| SB-43 | source | Naming: a view's six classes are named by NR-1 to NR-11 from the settles table, the tier rows and the view table; each named class carries one canonical source (keyed-render: its key; sim-read or seeded-gen: the first sim_source literal; notice: its R12 notice class); later literals are anchors only. | q15-c01, q15-c33 |
| SB-44 | must | Releases and start (ST14, ST15): every street run is its own polish run and cuts its own patch release; docs-only runs use a 'docs:' CHANGELOG line; nothing street-made sits unpushed across a filigree cut; Street 3 starts only when the Filigree 3 gate passed (full, unforced), its box is checked and no Filigree 3 stuck unit, Filigree 4 punch or Filigree data item is open. | q09-c12 |
| SB-45 | must | Placement (ST1): the street view lives in the sim only (index.html, 3D), inside one /* STREET */ ... /* /STREET */ block plus the hook lines the spec declares; the atlas, docs/filigree/ and tools/filigree-* are never edited; the atlas-to-sim deep link belongs to the POLISH item 'Sim <-> atlas continuity'. | q08-c14, q08-c17 |
| SB-46 | must | Device classes (mobile block): delay, never drop. A device class scales how much is drawn and how far (instance fraction, draw distance, weather step, cloud count), never removes a class and never touches W.rng, the seed or the sim; SM1 to SM11 are acceptance criteria for the street spec. | q13-c03, q13-c08, q07-c21 |
| SB-47 | source | Existing always-submitted classes: water meshes and the sky dome are never frustum-culled and are submitted at every radius; a submitted mesh counts as drawn for naming, whatever the frame shows. | f12-c08, f12-c10 |
| SB-48 | must | Rocks, sheep and birds are never culled today and the sheep wander on the unseeded generator; street culling may add a per-pool test, but street code copies none of their randomness. | q06-c21, q06-c22, q06-c23, q06-c24 |

Checklist (each key maps to one class or rule id):

| key | id |
|---|---|
| tiling | street_quad |
| refine_rule | SB-06 |
| build_budget | SB-07 |
| eviction | SB-08 |
| culling | SB-09 |
| fade_in | SB-03 |
| facades | facade_detail |
| street_surface | street_ground |
| instancing | SB-10 |
| traffic | SB-16 |
| sky_clouds | cloud_deck |
| shadows | sun_shadow |
| layer_ui | SB-29 |
| terrain_drape | terrain_ground |
| vtt_scene | SB-38 |
| agent_lod | SB-18 |
| near_plane | SB-40 |
| gates_bridges_tolls | SB-19 |
| caravan_strings | caravan_near |
| crowds | crowd |
| cloud_deck | cloud_deck |
| shadows_row | SB-27 |
| roads_and_folk | caravan |
| weather_density | SB-26 |
| tidings | SB-31 |
| facade_materials | marble_facade |
| vtt_out_of_scope | SB-38 |

## Renames

The words on the left belong to the source post, to the filigree layer names before R10, or to modern streets; they never reach player-facing text. The street view says the words on the right (R10, ST16; SB-36).

| was (never shown) | becomes (player-facing) | ruling |
|---|---|---|
| coach posts | caravan halts, waystations | R10 |
| artillery hours, live-fire range | muster days | R10 |
| the 1864 sheet | the old survey (Imperial and War era sheets) | R10 |
| closures | shut ways | R10 |
| The Tithe-Yard, The Tithe-Barn (atlas POIs; their "harvest-tithe" description too) | The Tribute-Yard, The Tribute-Barn ("harvest-tribute"), renamed by a filigree Job 3 unit in the atlas, never by street code | R10 |
| traffic signals, stoplights, traffic lights | the gates shut at the dark hour; fords and one-lane bridges crossed in turn | ST5, ST6 |
| curfew | the gates shut at the dark hour | ST5 |
| cars, trucks, buses, taxis | caravan strings: donkeys, carts and drovers | ST6, ST16 |
| trains, trams, railways | none (no rail in Nīmlad) | ST16 |
| pedestrians | folk | ST13 |
| lane lines, zebra crossings, stop lines | ruts, kerbs and thresholds | ST16 |
| sidewalks, asphalt, tarmac | beaten earth, paving stones, market paving | ST16 |
| toll booths | toll halts | ST6 |
| headlamps, neon | hearth glow at the window (shipped night glow only) | ST16 |
| police | the gate-watch (only beside a shut way) | R12 |
| closures feed, notices | the herald's tidings | R12 |
| cars slider | the roads and folk row | ST7 |

## Provenance

Date 2026-12-30. Names of the source post, its repository and its data sources appear only in this section (ST17); the post itself stays the owner's paraphrase.

- Best candidate for the post's project: github.com/jeantimex/tokyo ("Procedural-Tokyo", a three.js driving game), medium confidence. It compiles PLATEAU CityGML (transport layer included), the GSI DEM and OpenStreetMap roads and rail (ODbL), with Poly Haven CC0 textures, into binary 256 m tiles streamed around the camera and meshed in Web Workers.
- What was read of it: facades textured by use, windows with frames and interior-mapped rooms; road markings (lane lines, zebra crossings, stop lines); street trees (ez-tree up close, simple shapes far away); a procedural sky with clouds; sun shadows that scale with the view; traffic signals that cycle; cars, trains, headlamps and white birds; a settings panel with a clouds toggle (off by default), a cars slider, headlight strength and a whole-city or progressive view toggle; ?night=1 and ?radius= URL params. Commits dated 3 to 4 Oct 2026, first page of the log only.
- Paraphrase only (never read): the post's text, author, date and link; who built the repository; traffic that obeys signals; a shadows layer toggle; aerial photos; frame-rate figures; a hosted demo.
- Lookalike, not the post: tanuu5/tokyo-auto-drive, a single-file three.js r128 drive with no PLATEAU, OSM or GSI data.
- Techniques the research compared, cited by claim id only in the rules above: 3DTilesRendererJS (screen-space error refinement, LRU, a per-frame build queue), movsim (the IDM car-following model, used here only for its equilibrium gap), FXMaster for Foundry VTT and Watabou's city generator (VTT export, out of scope by ST10).
- Inputs of this bible: the trusted research files q01 to q15, f11, f12, f13 (`docs/street/research/`, the orchestrator's trusted copies), `docs/street/research-dossier.md`, `docs/street/todo-inputs.json`, `docs/street/gates/views.json`, `docs/street/gates/baseline.json`, the class ids of `docs/filigree/density-bible.json` (read only), and index.html sha256 1da69cd70155e3d26c1e610f17586b699fe4467d2520c516c5faa1d53c8a765e (literals and the debt scan).
