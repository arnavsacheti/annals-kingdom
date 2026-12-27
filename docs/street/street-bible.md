# The street bible

Date: 2026-12-27. Street 1 integration of the trusted research (q01-q15, struck claims left out), the
research dossier, `todo-inputs.json`, the frozen views (`gates/views.json`) and the baseline
(`gates/baseline.json`). Machine form: `street-bible.json` (same date). Filigree density-bible class ids are read
at sha `87df9f4a3a1f8be2a3790332032409f0151df1662c7e50d97ceb81906a531cee` (read-only). Rule ids `SB-NN` are
stable across rounds; claim ids `<qid>-cNN` are the research evidence.

How a blind reader uses this: take a view's camera radius R and read its tier from the bands (SB-01); list the
classes whose `tier_min..tier_max` holds that tier; the core six for the view's focus kind are in SB-03 (table
under "Classes by tier"); each class carries its state and its source (a verbatim `index.html` literal, a keyed
stream, or an R12 notice class).

## Tiers

Radius tiers are fixed nearness bands of the camera, in camera radius R metres, `R_min <= R < R_max`, contiguous
over [9, 11000]. A view's tier is the band that holds its R. A radius tier is not a building tier (wattle,
plaster, stone: tier 1-3, q06-c02) and not a label tier (near, mid, far).

| tier | R_min | R_max | px per metre at the band's near edge (1280x720, fov 46) | what reads there |
|---|---|---|---|---|
| T0 | 9 | 40 | ~94 at 9 | doors, kerbs, figures; the near plane is 0.5 m |
| T1 | 40 | 150 | ~21.2 at 40 | facades, gate leaves, pack beasts (~10 px at 150) |
| T2 | 150 | 700 | ~5.65 at 150 | wards, great streets, bridges, cloud shadows |
| T3 | 700 | 2400 | ~1.21 at 700 | whole towns; the hi/lo swap at 2200/2400 sits here |
| T4 | 2400 | 11001 | ~0.35 at 2400 | the land; far quiet |

R is `CAM.radius`, the eye-to-focus orbit distance, log-linear from 9 to 11000 m (q07-c09). Pitch rides zoom,
and the eye never drops below 3.5 m over the ground (q07-c10, q07-c11).

- **Presence (SB-02).** A class is drawn, with `street=1`, rows at defaults and degradeStep 0, at every R inside
  its bands, for each of its subjects in the frame within R of the focus. If the place lacks the subject, the
  class draws nothing, and that is not a fault. The subjects that can be absent are: a wall and so a gate, a
  market quarter, Epēshu itself, tidings in force, rain, storm or snow, and a host afield.
- **Far quiet (SB-04).** No new class draws at R >= 2200, the cloud deck included. A view at R >= 2200 is identical
  with `street=1` and `street=0`. Every new class therefore stops at T2 (q15-c02). The settlement hi/lo swap (lo
  above 2400, hi below 2200, on eye-to-centre distance) is left alone (q07-c01).
- **Threshold and ease (SB-05, R6).** Below its threshold a class is absent and nothing fades in. After arrival,
  ink eases over <= 0.25 s of `ST.t` (or <= 0.25 zoom). Names arrive at or after their ink.
  - A dither fade is a discard injected through `onBeforeCompile`. It goes on a separate street material with its
    own program cache key, because `MAT.world` is shared by everything (q14-c10, q14-c13).
  - Cast shadows are not faded by the dither (q14-c14).
  - Label opacity eases over 0.5 s today (q07-c15), so street-tier names need their own transition.
- **Hysteresis (SB-06).** r128 `LOD.addLevel` has no hysteresis and flips at the bare threshold (q14-c16, q14-c17).
  Every swap hand-rolls its in/out pair inside one band, as the settlements do (q14-c18):
  - the caravan near swap has both thresholds inside T2;
  - any further caravan tier also lives inside T2;
  - from R 700 out, the existing caravan mesh is drawn unchanged at `clamp(R/300, 1, 6)` (q03-c10).
  A settlement rebuild resets hi/lo (q07-c03), so street tiers keep their own state.
- **Refinement (SB-07).** `street_quad` refines when `geomErr*H/(2*d*tan(fov/2)) > 16 px`, where:
  - H is the CSS viewport height (never device pixels: the ladder's pixel-ratio rung must not move tiers, q07-c21);
  - fov is 46 degrees;
  - d is the eye distance to the quad's bounds;
  - geomErr is authored per quad level by the spec, since none exists today (q07-c19).
  At H 720 a quad refines at about 53 m per metre of error (q07-c20).
- **Nothing new below about 142 m today.** The sim adds no near-only geometry as the camera closes in (q07-c06).
  The street view is the first thing that does.

## Classes by tier

28 classes: 13 new (every one bounded to T2 by far quiet) and 15 existing. States: `seeded-gen` (built from the
seed at forge), `sim-read` (read-only from sim or render state), `keyed-render` (presentation drawn from a keyed
stream), `notice` (an R12 tidings class).

| id | label | state | key | fil_class | tiers | row | new |
|---|---|---|---|---|---|---|---|
| `street_quad` | the near ground, streamed piece by piece | keyed-render | `st:street_quad:quad.id:day` |  | T0..T2 | street | yes |
| `street_ground` | ruts, kerbs, thresholds and market paving | keyed-render | `st:street_ground:quad.id:day` |  | T0..T1 | street | yes |
| `facade_detail` | doors, lintels and courses up close | keyed-render | `st:facade_detail:b.xz:day` | built_grain | T0..T1 | street | yes |
| `marble_facade` | the marble-pale houses of Epēshu | keyed-render | `st:marble_facade:b.xz:day` | built_grain | T0..T1 | street | yes |
| `landmark_facade` | the Blue Temple of Thobrauk | seeded-gen |  | built_grain | T0..T2 | street | yes |
| `town_gate` | town gates, shut at the dark hour | seeded-gen |  |  | T0..T1 | street | yes |
| `one_lane_bridge` | one-lane bridges, crossed in turn | seeded-gen |  | structure | T0..T2 |  | no |
| `ford_stones` | fords and their stepping stones | keyed-render | `st:ford_stones:crossing.id:day` | caravan_halt | T0..T1 | street | yes |
| `caravan_halt` | caravan halts, waystations and toll halts | keyed-render | `st:caravan_halt:route.key:day` | caravan_halt | T0..T1 | street | yes |
| `caravan_near` | caravan strings: pack donkeys, carts and drovers | keyed-render | `st:caravan_near:a.trip:day` |  | T0..T1 | roads and folk | yes |
| `caravan` | caravans on the ways | sim-read |  |  | T3..T4 | roads and folk | no |
| `ship` | ships on the sea lanes | sim-read |  |  | T0..T4 | roads and folk | no |
| `army` | hosts on the march | sim-read |  |  | T0..T4 | roads and folk | no |
| `crowd` | folk in the market quarter | keyed-render | `st:crowd:s.idx:day` |  | T0..T1 | roads and folk | yes |
| `cloud_deck` | the cloud deck and its shadows | keyed-render | `st:cloud_deck:cell.id:day` |  | T0..T2 | clouds | yes |
| `precip_points` | rain and snow | sim-read |  |  | T0..T2 | weather | no |
| `sun_shadow` | shadows | sim-read |  |  | T0..T2 | shadows | no |
| `sky` | the sky, the sun and Tamar's dark hour | sim-read |  |  | T0..T4 |  | no |
| `built_grain` | the houses and halls of each town | seeded-gen |  | built_grain | T0..T4 |  | no |
| `marble_wall` | the pale stone wall of the capital | seeded-gen |  |  | T0..T2 |  | no |
| `arterial` | the great streets | seeded-gen |  | arterial | T0..T2 |  | no |
| `road` | the ways between towns | sim-read |  |  | T0..T4 |  | no |
| `water` | rivers and the sea | seeded-gen |  |  | T0..T4 |  | no |
| `tree_chunk` | woods, drawn in chunks | seeded-gen |  | cover_wash | T0..T4 |  | no |
| `terrain_ground` | the ground itself | seeded-gen |  | relief_shade | T0..T4 |  | no |
| `quarter_name` | quarter and landmark names | seeded-gen |  |  | T0..T2 |  | no |
| `shut_way` | shut ways (the herald's tidings) | notice |  | shut_way | T0..T2 | street | yes |
| `muster_day` | muster days (the herald's tidings) | notice |  | muster_day | T0..T2 | street | yes |

Sources (verbatim `index.html` literals, each taken from a verified research anchor):

- `street_ground`: `s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));`; `function hAt(x,z){`
- `facade_detail`: `const v = archVariant(b.t, b.tier, rng);`
- `marble_facade`: `const key = t*10+tier;`
- `landmark_facade`: `templeName:'the Blue Temple of Thobrauk'`; `{name:'Wood Quay', dx:-95, dz:-150},`
- `town_gate`: `s.gates = [];`; `if(best>=0 && !gateEdges.has(best)){ gateEdges.add(best); s.gates.push(ea); }`;
  `const darkHour = smooth((_sunDir.dot(_tamarDir) - 0.955) / (0.985 - 0.955)) * clamp01(sunElev*6);`
- `one_lane_bridge`: `W.bridges.push({ a: A, b: B,`; `if(dist2d(x, z, br.a.x + dx*t, br.a.z + dz*t) < 7) y = Math.max(y, br.y);`
- `caravan_halt`: `if((day - a.departDay) * a.speed < a.route.dist) continue;`
- `caravan_near`: `function routePos(route, d){`; `a.mesh.position.set(p.x, y, p.z);`
- `caravan`: `AGENT_GEO.caravan = gbToGeometry(gbC);`; `const sc = clamp(CAM.radius/300, 1, 6)`
- `ship`: `speed: kind==='cog' ? 480 : 300, mesh, value: 0 };`
- `army`: `function updateArmies(){`
- `crowd`: `if(dd < 0.30){`; `// market ward: shops and taverns by the square, shop density decays outward`
- `cloud_deck`: `W.weather = { state: 'clear', until: 0, wind: 0 };`
- `precip_points`: `function precipFrame(dt){`; `const n = 1500;`
- `sun_shadow`: `const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;`; `const shadowRes = DEVICE.phone ? 1024 : 2048;`
- `sky`: the `darkHour` literal above; `renderTod = (renderTod + (dt/300) * (nightNow ? 2.9 : 1)) % 1;`;
  `function buildSky(){`; `function updateSkyAndLight(nowSec){`
- `built_grain`: `if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }`;
  `s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);`; `function buildSettlementMeshes(s){`
- `marble_wall`: `const stone = s.kind==='capital' ? 3 : 2;   // tier 3 tints the capital's stone marble-pale`
- `arterial`: `s.streets.push({pts:path, w: s.kind==='village'?4.2:5.2});`;
  `s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));`
- `road`: `if(dist2d(p.x,p.z,s.x,s.z) < s.R*0.86){ skip=true; break; }`
- `water`: `'  float nearW = 1.0 - smoothstep(320.0, 850.0, camD);',`; `function buildWater(){`
- `tree_chunk`: `for(const ch of W.chunks) ch.visible = _frust.intersectsSphere(ch.userData.sphere);`;
  `mesh.userData.sphere = new THREE.Sphere(new THREE.Vector3(ccx, hAt(ccx,ccz), ccz), chunkW*0.75 + 300);`
- `terrain_ground`: `function hAt(x,z){`; `function gridToWorld(i){ return (i/(N-1) - 0.5) * W_SIZE; }`;
  `function buildTerrainMesh(){`
- `quarter_name`: `else if(l.cls==='dist') op = R < 950 ? 1 : 0;`;
  `s.cityLabels.forEach(c => addLabelRaw(s.x + c.dx, s.z + c.dz, 'dist', c.name, 10, ()=>flyTo(s.x + c.dx, s.z + c.dz, 300)));`;
  `{name:'Wood Quay', dx:-95, dz:-150},`
- `shut_way`, `muster_day`: the R12 notice classes `shut_way` and `muster_day` (no sim source: tidings are never
  sim state).

**Each class by its own source (SB-45).** Evidence for a class at a view is that class's own source, and nothing else:

- A `sim-read` or `seeded-gen` class is evidenced by one of the literals listed under it above, the same as its
  json `classes[].sim_source`, copied verbatim. A literal listed under another class does not count for this one,
  and neither does a literal that occurs in `index.html` but is not listed. For example, the Wood Quay label entry is
  a source of both `quarter_name` and `landmark_facade`, but `const stone = ...` is only a source of `marble_wall`.
- A `keyed-render` class is evidenced by its key exactly as the table writes it (`st:<class>:<id expr>:day`).
- A `notice` class is evidenced by its R12 notice class (`shut_way` or `muster_day`).
- Probe evidence is `<SVn>.<metric>` of the baseline views. The metrics are `calls`, `tris`, `geoms`, `textures`
  and `objects` (f12-c01).
- A submitted mesh counts as drawn. The probe census lists what a view submits: the water meshes, the tree chunks,
  the terrain, the road ribbon, a settlement's `meshHi`, the sky sphere, the ground apron, and the instanced rocks,
  sheep and birds (f12-c08).

**Where each instance stands (SB-46).** A view's footprint is the disc of radius 1.5R + 30 m round its focus. Every
instance a view names stands inside that disc.

- Classes drawn across the whole frame take the focus point as their place: `terrain_ground`, `water`, `sky`,
  `sun_shadow`, `cloud_deck`, `precip_points` and `street_quad`.
- A building, street, label, wall or gate takes its own point inside the footprint.
- Until the spec fixes the site of `landmark_facade`, its place is the Wood Quay label point, which is the canon
  input of its pure placement (SB-27).
- A class whose nearest subject lies outside the footprint is not one of the view's six, even when its bands hold
  the view's tier. Such subjects include a caravan, a ship, a host, a bridge or a ford. For example, at R 200 the
  nearest cog, caravan or bridge can be 400 m to 3.7 km away (f12-c07, f12-c14).
- At T2 the camera pitches below the horizon, so no sky band is on screen. The top ray is 19.6 degrees down at
  R 200 and 34.8 at R 600 (f12-c10). The sky sphere is still submitted, so `sky` still counts as drawn, at the
  focus point.
- On a shore, `water` and `terrain_ground` both stand at the focus. When a quarter label sits over water, its houses
  (`built_grain`) and streets (`arterial`) still take the nearest dry ground inside the footprint (f12-c12, f12-c20).
- Instances whose origin lies inside the frame can be few even where a class draws. At R 200 on a shore, 3 of 50
  nearby building pieces and none of the nearby trees, sheep or rocks had their origin in the frame (f12-c09,
  f12-c12).

### What must be there at each nearness

| tier | every class whose bands hold it | core six, focus in a settlement (SB-03) |
|---|---|---|
| T0 [9, 40) | `street_quad`, `street_ground`, `facade_detail`, `marble_facade`, `landmark_facade`, `town_gate`, `one_lane_bridge`, `ford_stones`, `caravan_halt`, `caravan_near`, `ship`, `army`, `crowd`, `cloud_deck`, `precip_points`, `sun_shadow`, `sky`, `built_grain`, `marble_wall`, `arterial`, `road`, `water`, `tree_chunk`, `terrain_ground`, `quarter_name`, `shut_way`, `muster_day` (27: all but `caravan`) | `street_quad`, `street_ground`, `facade_detail`, `built_grain`, `terrain_ground`, `sky` |
| T1 [40, 150) | the same 27 as T0 | the same six |
| T2 [150, 700) | `street_quad`, `landmark_facade`, `one_lane_bridge`, `ship`, `army`, `cloud_deck`, `precip_points`, `sun_shadow`, `sky`, `built_grain`, `marble_wall`, `arterial`, `road`, `water`, `tree_chunk`, `terrain_ground`, `quarter_name`, `shut_way`, `muster_day` | `street_quad`, `arterial`, `built_grain`, `terrain_ground`, `sun_shadow`, `sky` |
| T3 [700, 2400) | `caravan`, `ship`, `army`, `sky`, `built_grain`, `road`, `water`, `tree_chunk`, `terrain_ground` | `built_grain`, `terrain_ground`, `tree_chunk`, `road`, `caravan`, `sky` |
| T4 [2400, 11001) | the same nine as T3 | the same six as T3 |

The core six (SB-03) change with the focus kind, always inside each class's own bands:

| focus kind | adds to, or replaces in, the core six |
|---|---|
| a bridge outside a settlement (T0, T1) | the six become `street_quad`, `street_ground`, `one_lane_bridge`, `water`, `terrain_ground`, `sky`; `caravan_near` for caravans in the frame (queued in turn) |
| a gate of a walled settlement | `town_gate`; its leaves are shut while the drawn dark hour lasts, with the street's own lamps |
| a labelled quarter of Epēshu | `quarter_name` (T0..T2); stone-tier houses take `marble_facade` (T0..T1) |
| the market quarter (within 0.30 of s.R) | `crowd` (T0..T1) |
| Wood Quay's northern edge | `landmark_facade` (T0..T2) |
| a day whose `W.weather.state` is overcast, rain or storm (or snow) | `cloud_deck`; `precip_points` for rain, storm or snow |
| any focus while tidings are in force (Epēshu only) | `shut_way` or `muster_day` at their snapped places |
| a procedural seed | generic classes only: no `marble_facade`, `landmark_facade` or `quarter_name` (SB-28) |

At T3 and T4 the new classes are absent, and the view equals the street-off view.

### Checklist (27 keys)

| key | id | key | id |
|---|---|---|---|
| tiling | `street_quad` | gates_bridges_tolls | SB-21 |
| refine_rule | SB-07 | caravan_strings | `caravan_near` |
| build_budget | SB-08 | crowds | `crowd` |
| eviction | SB-09 | cloud_deck | `cloud_deck` |
| culling | SB-10 | shadows_row | SB-32 |
| fade_in | SB-05 | roads_and_folk | SB-43 |
| facades | `facade_detail` | weather_density | SB-30 |
| street_surface | `street_ground` | tidings | SB-35 |
| instancing | SB-11 | facade_materials | `marble_facade` |
| traffic | SB-20 | vtt_out_of_scope | SB-36 |
| sky_clouds | `cloud_deck` | vtt_scene | SB-36 |
| shadows | `sun_shadow` | agent_lod | SB-06 |
| layer_ui | SB-33 | near_plane | SB-25 |
| terrain_drape | SB-24 | | |

Mechanism rules that govern `street_quad` and the near classes:

- **Build budget (SB-08, ST9).**
  - No workers.
  - A time-sliced main-thread queue starts <= 6 quad jobs per frame, 3 on the phone class.
  - A per-frame triangle cap applies, and the quads and triangles built per frame are counted.
  - Never append to `meshHi`: it is rebuilt whole, one settlement per 700 ms (q06-c13).
- **Eviction (SB-09).**
  - A `Map` LRU with a resident triangle cap holds the built quads.
  - Eviction disposes the quad's geometries and calls `InstancedMesh.dispose()`, which `disposeScene` never does
    (q06-c25).
  - A full cache stays coarse and never leaves a quad undrawn.
- **Culling (SB-10).**
  - Instanced pools keep `frustumCulled=false`, the r128 default (q14-c08).
  - They are culled by setting `visible` from the conservative `Frustum.intersectsSphere` (q14-c06).
  - Call `camera.updateMatrixWorld()` first, to avoid the shared frustum's one-frame rotation lag (q07-c08).
- **Instancing (SB-11).**
  - Every `MAT.world` InstancedMesh carries `instanceColor`, and every slot is written at creation, spare capacity
    included. An unwritten slot is black, and a colourless instanced mesh on the shared material breaks the colour
    program (q06-c16, q06-c17, q14-c02, q14-c04).
  - Use one pooled mesh per prop type (q06-c18).
- **Near-only meshes (SB-12).**
  - They are separate from `meshHi` and invalidated by `W.rebuildQueue`.
  - They never draw on `W.rng.det` (q06-c14).
  - The facade variant and dims are captured at append time by a declared hook. Today the variant is re-picked at
    every rebuild and is not stored (q06-c08).
- **Near plane (SB-25).** `camera.near = clamp(R*0.02, 0.5, 50)` is already dynamic, and there is no log depth buffer.
  Flush overlays need a polygon offset or a lift beyond a few hundred metres (q07-c12, q07-c13).

## Determinism (states, keys, debts)

- **Allowed sources:** `keyed-hash` and `sim-read-only`. **New sim state:** none.
- **Key idiom (SB-13, ST4).** Every street choice draws from `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, the sim's
  xmur3 -> sfc32 (the sim has no mulberry32), cached per key. The bible writes it `st:<class>:<id expr>:day`.

| id expr | meaning |
|---|---|
| `quad.id` | the quadtree path of a streamed piece |
| `b.xz` | the building's rounded x,z. The `s.buildings` index is not stable: the sim splices and appends (q05-c04) |
| `s.idx` | the settlement index (ST13 keys crowds by settlement) |
| `a.trip` | route key, departDay and goods index: the queue's tie-break (q03-c07, q03-c20) |
| `route.key` | the `W.routes` key (`'i>j'`) |
| `crossing.id` | a way-water crossing's rounded x,z (fords) |
| `cell.id` | a sky cell of the cloud deck |

The day term:

- `0` where the subject does not change by the day: `street_quad`, `street_ground`, `facade_detail`, `marble_facade`
  and `ford_stones`. This way facades and paving are not re-picked each sim day.
- `floor(a.departDay)` for a caravan string, so a string keeps its beasts for the whole trip.
- `floor(W.clock.day)` for `crowd`, `caravan_halt` dwells and `cloud_deck`. These change by the day and ease per R6.

**Forbidden (SB-14).** The STREET block never names any of these:

- `W.rng` (gen, hist, det or amb);
- `Math.random`, `Date.now`, `performance.now`;
- `nowMs`.

Presentation time is `ST.t`, accumulated from dt only, so it advances under `ANNALS.step` (q02-c15). No accumulator
is fed by render frames. An integrated queue drifts between 30 and 60 fps (q03-c21).

**Writes (SB-15).**

- Street code writes only the transforms of meshes it owns, plus `a.mesh` position, `rotation.y` and scale. These
  agent writes happen after `updateAgents()` and before `updateCamera` (q03-c02, q03-c03).
- It never writes `W.clock`, departDay, route, speed, qty, robbed, `W.weather` or any other `W` field.
- It never reorders `W.agents` (`processArrivals` draws `W.rng.hist` in array order, q03-c05).
- The `simDays(400)` fingerprint is identical with the street view on, off and never loaded.
- Compare the probe's `fingerprint.sha256` field. The baseline's `walk` value is the views-file sha (q02-c06).
- Today's sim is view-independent on both seeds: epeshu `3ef9f99c...15ef`, tamar1374 `4bf38ca4...17e2` (q01-c05).

**Tests (SB-16).** Run at speed 0 from a fixed start day, with integer chunks or cumulative targets. Fractional
chunks are not partition independent (q02-c03, q02-c04, q02-c07).

**Debts (SB-40, SB-44).** The json lists every occurrence of these tokens in `index.html`, one row per occurrence
with its 1-based line, by the debt naming rule: `Math.random` 18, `performance.now` 19, `nowMs` 58, `W.rng.amb` 2,
`Date.now` 0. That is 97 occurrences under 36 owner pairs (f11-c01, f11-c09). Street code copies none of them.

Kinds go by the code that owns the call (f11-c02, f11-c08):

- gen 1: `forgeWorld :: W.rng.amb`;
- sim 3: `earthquake`, `sendComet` and `tickOmens :: performance.now`;
- render 93: this includes the debug API's `simDays`, `hold` and `step`, which pass `performance.now()` into the
  render-side `tick`, and `forgeWorld`'s camera `lastInput` write.

How the naming rule reads the code (SB-44):

- A token in a function's parameter list belongs to that function. For example, `nowMs` in
  `function tick(dt, nowMs){` belongs to `tick` (f11-c07).
- An `if`, `for`, `while` or `try` block is not a function, so its tokens belong to the enclosing function. The
  `Math.random` in the pyre push at line 4510 is `updateFx`, not `<anon>@4502` (f11-c03).
- An anonymous callback, listener or IIFE is `<anon>@<line of its start>`. The frame loop's
  `let prevMs = performance.now()` (line 7723) sits in the IIFE that opens at line 764, so it is `<anon>@764`. The
  previous round wrote `<top-level>` for it (f11-c04). The listener starts are 6343, 6356, 6401, 6422, 6736 and 6781
  (f11-c06).
- A method of the `window.ANNALS` literal is named by its key: `simDays`, `hold` and `step` (f11-c05).

| fn | kind | tokens | lines |
|---|---|---|---|
| updateFx | render | performance.now, Math.random | 4490, 4510 |
| buildPrecip | render | Math.random x3 | 4550, 4551, 4552 |
| dragonFrame | render | nowMs x3 | 4635, 4648, 4680 |
| cometFrame | render | nowMs x2 | 4699, 4701 |
| buildAmbient | render | W.rng.amb | 4720 |
| ambientFrame | render | nowMs x4, Math.random x4 | 4784..4833 |
| earthquake | sim | performance.now | 5639 |
| sendComet | sim | performance.now | 5644 |
| tickOmens | sim | performance.now (the omen eclipse's wall-clock end: an accepted, recorded debt) | 5662 |
| flyTo | render | performance.now | 6253 |
| updateCamera | render | nowMs x4, Math.random x3 | 6267..6298 |
| `<anon>@6343` | render | performance.now | 6346 |
| `<anon>@6356` | render | performance.now x2 | 6360, 6372 |
| endPtr | render | performance.now | 6386 |
| `<anon>@6401` | render | performance.now | 6403 |
| `<anon>@6422` | render | performance.now | 6425 |
| updateSkyAndLight | render | Math.random, performance.now (lightning; eclipse dimming) | 6550, 6553 |
| `<anon>@6736` | render | Math.random (seed picker) | 6737 |
| `<anon>@6781` | render | Math.random (seed picker) | 6783 |
| setOverlay | render | performance.now | 7197 |
| directorFrame | render | nowMs x10, Math.random x4 | 7340..7387 |
| forgeWorld | gen, render | W.rng.amb, performance.now (`W.rng.amb` is gen; the camera `lastInput` write is render) | 7678, 7681 |
| `<anon>@764` | render | performance.now (the frame loop IIFE: `let prevMs = performance.now()`) | 7723 |
| tick | render | nowMs x18 | 7760..7805 |
| frame | render | nowMs x10 | 7828..7865 |
| drawMinimap | render | nowMs x3 | 7972, 7975, 7976 |
| updateMap | render | nowMs x4 | 8013, 8014, 8017, 8018 |
| simDays | render | performance.now (debug API) | 8076 |
| hold | render | performance.now x2 (debug API) | 8083, 8083 |
| step | render | performance.now (debug API) | 8119 |

**Alias rows (SB-44).** The json also carries 80 alias rows. Each one has `alias_of` (the owner above), the owner's
kind, and the line of the occurrence it names. Alias rows name the same occurrences under the names that a
brace-depth block scan gives:

- `<anon>@<block line>` for the innermost `if`, `for` or `try` block, and the same with that line less one;
- the preceding function for a signature parameter, for example `ensureDragonMesh :: nowMs` for `dragonFrame(nowMs)`;
- the names the 2026-12-27 validator run reported, such as `<anon>@8046 :: performance.now` for the `window.ANNALS`
  literal;
- the previous round's `<top-level> :: performance.now`.

Alias rows add no occurrence and no debt. They exist so that a block-scan check finds every pair it reports. The
whole list is derived again whenever `index.html` changes (this one is at sha `46046ef0...43ca00`).

## Clocks

| clock | source | owner | street use |
|---|---|---|---|
| sim day | `W.clock.day` | sim | crowd, halt and cloud keys; caravan `d_true` |
| light day | `renderTod` | render | sky and sun only |
| dark hour | `darkHour` in `updateSkyAndLight` | render | gate leaves (SB-18) |
| presentation | `ST.t` | street | eases and drift; from dt only |

**Sim day (q02-c01, q02-c02, q01-c26).**

- It starts at 74.4 at a forge.
- It advances only by `simAdvance(speed*dt)` and `simDays`. Each whole day runs `tickDay`.
- `simDays(120)` from a cold load lands on clock day 194.4.

**Light day (q02-c08, q02-c09).**

- `renderTod` advances by dt/300 each frame, 2.9 times faster at night, at every speed.
- It is decoupled from the sim day. One light day is about 188 to 214 s of dt.

**Dark hour (q02-c10, q02-c11, q02-c13, q02-c14).**

- `darkHour` is a pure function of `renderTod` and the eased season weights `W.sv`, which lag the season by a 5 s
  constant.
- Every season's dark hour peaks at 1. The part at >= 0.5 lasts about 20 s of dt.
- The omen eclipse is a different thing (q02-c18).

**Open: the SV2 dark tod (a prerequisite).** The written dark scan uses `seasonWeights(120)`, but the view draws at
clock day 194.4. So the frozen tod 0.7195 draws `darkHour` 0.411, and the two runs overlap on [0.687, 0.717]
(q01-c14, q01-c26; probe gap). The bible records this and does not change a frozen view.

## Caravans and queues

**Today.**

- Caravans are pure functions of the sim day: `d = clamp((day - departDay)*speed, 0, route.dist)` at 300 m a day.
- They are one fixed mesh (three beasts and a drover, 10.13 m long), scaled by `clamp(R/300, 1, 6)` (q03-c02,
  q03-c09, q03-c10).
- Caravans never see one another.

**Queue (SB-20, render only).** Per route, take a sorted copy of its caravans: departDay first, then goods index.
Then:

- `d_vis[0] = d_true[0]`;
- `d_vis[k] = min(d_true[k], d_vis[k-1] - (L + gap))`, with L = 10.13 m;
- `gap` is the IDM equilibrium `s_e(v) = (s0 + vT)/sqrt(1 - (v/v0)^4)` at one nominal presentation speed per
  queue (q03-c08, q03-c13);
- a caravan with `d_vis < 0` is hidden by scale 0 (q03-c19);
- position, height and heading come from `routePos(route, d_vis)`, a pure read (q03-c01).

The queue draws only in `caravan_near`'s bands, where the mesh is true size.

- **Proposed constants** (Street 2 fixes them): s0 2 m, T 4 s, v0 1.2 m/s, nominal v 1.0 m/s. That gives 12.13 m
  centre to centre when stopped and 18.47 m when moving (q03-c17).
- **Property-tested on synthetic routes** (q03-c18, q03-c20): order held, `d_vis <= d_true`, clearance >= s0, no
  writes, and path independence.
- **IDM use (SB-22).**
  - Never integrate it per frame.
  - Never feed it the sim's 300 m a day as v.
  - Only the deterministic acceleration `calcAccDet` enters, and only through its equilibrium gap.
  - Never use the noisy `calcAcc` (q03-c11, q03-c14, q03-c15).
- **Obstacles (SB-21, ST6).**
  - One-lane bridges and fords are crossed in turn by arrival order. Each uses a set per (obstacle, day) built
    from every route that crosses it, because routes are per settlement pair and share roads and bridges
    (q03-c24).
  - Toll halts hold a dwell scheduled on (seed, route, day).
  - Leader removals and ambushes make visible jumps (q03-c22). Ambush dust may lead a lagging drawn caravan
    (q03-c23). Both are accepted.
- **Agent tiers (SB-06).** `caravan_near` (instanced beasts, carts and drovers) covers T0..T1, and its swap pair sits
  inside T2. From R 700 out the existing mesh is drawn unchanged (`caravan`, T3..T4).
- **Not yet covered:**
  - Opposing caravans on one road need a lane-side offset rule.
  - Arc and chord gaps differ on bends (q03-c25).
  - Ships and hosts are not queued.
- **Gates (SB-18, SB-19).**
  - A gate site is the midpoint of the wall edge nearest an `s.gates` bearing (q05-c05).
  - No gatehouse is drawn today (q05-c07), so `town_gate` draws its own gatehouse, leaves and lamps.
  - Leaves are shut while the drawn `darkHour >= 0.5`. They are read after `updateSkyAndLight` or recomputed from
    `_sunDir`/`_tamarDir`, never from `W.clock.day` (q02-c16, q02-c17).
  - Caravans still pass: the leaves are drawn beside a gate watch with the way clear (q10-c18).
  - Player text: "the gates shut at the dark hour". Canon is unconfirmed, and an owner veto leaves them open.
- **Halts and fords.** Neither has a sim entity. `caravan_halt` (route ends, crossings, toll halts) and `ford_stones`
  (way-water crossings without a bridge) take deterministic sites (prerequisite, S3).

## Sky and weather

- **Weather (SB-29, q09-c01..c04).**
  - `W.weather` is one global `{state, until, wind}`: clear, overcast, rain, storm or snow.
  - It is re-rolled every 2 to 6 sim days on `W.rng.hist`.
  - It is sim state: it feeds snowpack, floods, battles and fire. Street code reads it and never writes it.
- **Cloud deck (`cloud_deck`).**
  - It is the cloud deck plus drifting cloud shadows, inside the street band only.
  - Its cover follows `W.weather.state`. Its placement is keyed per (cell, day), and its drift runs on `ST.t`.
  - There is no cloud layer today, and overcast only dims the light.
- **Precipitation (SB-30, ST19, q09-c05..c07).**
  - It is one 1500-point `Points` box around the focus, seeded with `Math.random` (a render debt).
  - The weather row's four steps (full, three-quarters, half, quarter) scale the draw range only.
  - Roof masks apply only where the count stays exact under the probe. Elsewhere they are a recorded gap.
- **Fog (SB-31, R13, ST11).**
  - The atlas fog function is to be copied byte-identical, with its helpers (mulberry32 included), into the STREET
    namespace.
  - It does not exist yet (q09-c10). The fog unit records a gap and draws nothing. There is no `W.weather` fog state.
  - The planned field is keyed on (cell, notices-snapshot day), with a default day of 400 (q09-c12).
  - The existing distance fog (far plane x0.72 in rain or storm, x0.8 in snow, shortened in winter) is untouched
    (q09-c08).
- **Shadows (SB-32).**
  - `shadowsOn` is declared true and is never written.
  - The sun casts while R < 1650 and degradeStep < 3, with a half-extent of `clamp(R*1.6, 140, 1600)` and a 2048
    map (1024 on the phone class) (q13-c01, q13-c02, q13-c07, q13-c08).
  - The ladder is two-way (q13-c03), so the shadows row reads "held off for speed" live while degradeStep >= 3.
- **Night and the dark hour.** Windows glow only when the sun is below the horizon, so they stay dark at the dark
  hour (q06-c11). The gate's lamps are the street's own term.
- **Light debts.** The storm flash (`Math.random`) and the omen eclipse (`performance.now`) make storm light
  unrepeatable. Street code never copies either (q09-c09).

## Layers and hash

**Rows (SB-33, ST7).** Rows only, and no new keys: the keydown handler stays byte-identical (q08-c01, q08-c02).

| row | default | governs |
|---|---|---|
| street | off (hash `street=1`) | every new class not in a sub-row |
| roads and folk | on | `caravan_near`, `caravan`, `ship`, `army`, `crowd` |
| clouds | on | `cloud_deck` |
| weather | the class's step (desktop full, phone half) | `precip_points` |
| shadows | on (today's look); "held off for speed" while degradeStep >= 3 | `sun_shadow` |

- The rows sit in `#ovMenu` outside `#overlayRow`, whose seven buttons are exclusive overlay modes (q08-c03,
  q08-c05). They are styled for both menu layouts (q08-c06).
- On a coarse pointer each row is at least 44 CSS px tall, and no row is ever a floating control.
- With `street=0` every existing class draws as today.
- Picking reads `a.mesh.position`, so a caravan hidden by its row or by scale 0 stays pickable unless the spec
  excludes it (SB-43).

**Hash (SB-34, ST18, slice S0).**

- The two seed parse sites, the hashchange listener and boot, use the unanchored
  `const m = location.hash.match(/s=([^&]+)/);`. This reads `#notices=u&s=a` as seed `u` (q08-c07, q08-c08).
- S0 anchors both to `(?:^#|&)s=`. Existing hashes parse as today.
- All seven `#s=` writers drop the other params today (q08-c10). Each must keep them:
  - btnReforge (:6738), btnEpeshu (:6745, `history.replaceState(null, '', '#s=epeshu');`), btnForgeDnd (:6759) and
    btnClearDnd (:6785);
  - `ANNALS.seed` (:8126, `seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }`);
  - boot (:8218, `if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));`), which also loses a
    lone `#street=1` or `#goto=` today (q08-c13);
  - the copy-link button (:6789, `const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);`).
- The hashchange listener today only re-runs the goto path when another param changes, so it gains a `street=`
  reader (q08-c16).
- GS.X5 rows: `#s=epeshu`, `#s=a&goto=B`, `#goto=B&s=a`, `#notices=u&s=a` (seed a), `#s=a&street=1`, `#street=1`,
  `#notices=u`, and `ANNALS.seed` from `#s=epeshu&street=1` keeps `street=1` (q08-c20).
- **Param names.**
  - A new name matches `^[a-z]+$` and ends in neither `s` nor `goto` (the goto regex is unanchored too, q08-c15).
  - It is not `s`, `goto` or `filigree`, nor a living-track reserved name: notices, journey, chart, poi, company,
    faction, place, view (q08-c19).
  - `street` qualifies (q08-c18).
  - `notices=` is read only after S0 lands (q10-c14).

## Notices

- **Contract (SB-35, R12).** The tidings travel outside the release, as `annals-notices/1` (q10-c03..c07):
  - fields: `{schema, date, made, seed, sim_days, cried_ab, notices[]}`;
  - limits: at most 256 KB and 200 notices, each checked alone, strings set via `textContent`;
  - places: geometry is in atlas px;
  - days: integer A.B. days, where sim day d = 494280 + d.
- **Kinds.** The kind alone decides the layer:
  - shut ways: flooded_ford, rockfall_pass, plague_gate, war_gate, hunger_gate, bandit_road;
  - muster days: levy_muster, army_afield, bandit_hold, dragon_flight, dark_hour.
- **Loads in the sim.** The sim reads `notices=<url>` (only after S0), a file import, or its device keep: the Cache
  API cache `filigree-notices`, else localStorage (q10-c11, q10-c12).
  - A kept snapshot is never current. It reads "last cried, <n> A.B." from its own `cried_ab`, never from the
    device clock.
  - With nothing loaded or kept it reads "No tidings have been cried.".
- **What is committed today.** Nothing: no sample snapshot, no generator and no sim reader (q10-c01). The two
  filigree documents disagree on whether the sim side is held (q10-c15).
- **Drawing (proposal, presentation only).**
  - plague_gate, war_gate and hunger_gate: a barred gate with a gate watch at an `s.gates` site.
  - flooded_ford, rockfall_pass and bandit_road: a way barrier with a waymark to the detour.
  - levy_muster and army_afield: levy banners at the place.
  - bandit_hold, dragon_flight and dark_hour: no street prop. The sim's own dark hour already covers the gates.
  - Caravans still pass a shut way, because ST3 never moves them (q10-c17, q10-c18).
- **Placement.** A notice in atlas px maps to sim metres by B-50, at about 11.26 m per px (q10-c16), and snaps to a
  sim gate, bridge or road. The mapping exists only for the Epēshu window, so a seed with no mapping draws no
  tidings.
- **On phones (SM9).** Tidings render in the sim's existing sheets, never a new floating panel.

## Epēshu

- **Canon (q11-c01..c08).**
  - Epēshu is the Marble City, a city-state on Leponnia's north-western shore.
  - A crumbling inner wall parts the older districts from the newer ones.
  - The wiki speaks of marble-work, blocks, a statue and a stripped quarry, not marble walls or house fronts.
  - The Blue Temple of Thobrauk Tegendes rests on Wood Quay's northern edge, the original wooden port. Whitestreet is
    the southern port, and the Necropolis of the Founders lies between them.
  - The city chart draws the temple as an L-shaped hall in its own pale-green precinct on the shore.
- **Sim (q11-c09..c17).**
  - The temple exists only as the name string `templeName`. Its generic TEMPLE piece stands inland, at 0.20 to 0.40
    of s.R.
  - The quarters are text-only `dist` labels (R < 950). Several label points disagree with the chart, and the Wood
    Quay point lies over open water.
  - The only marble is the capital's pale WALL tint, which every capital gets.
- **Marble (SB-26, ST12).**
  - Stone-tier (tier 3) buildings inside Epēshu's footprint take a marble-pale palette in the near facade mesh only,
    under its own key.
  - They never go through `wallColFor` or `ARCH_CACHE` (`t*10+tier`, shared by all cities), and never through
    `meshHi` colours.
  - Only a minority turns pale: first-generation lots roll tier 3 at 0.50 inside 0.32 R and 0.21 out to 0.66 R
    (q11-c20).
  - PAL has no marble colour, so the spec sets it (q11-c18).
- **Landmark (SB-27).**
  - The Blue Temple is the one landmark facade, placed by a pure function of canon data (`templeName` and the Wood
    Quay label point) with no randomness.
  - The spec picks the shore site. World generation is never moved.
- **Scope (SB-28, ST2).**
  - Every settlement of every seed gets the generic classes, and tamar1374 tests them.
  - Epēshu-only classes stand only inside Epēshu.
  - Street ground follows `hAt`, never new relief.
- **No-DEM rule (SB-24, R22, fixture F12).** On seed epeshu the whole sim grid maps inside the EPESHU_HF window
  [1060,1240]..[1860,2040]. A procedural seed has no DEM. Nowhere is relief invented.
  - `hAt` is bilinear over the 11.73 m grid corners (q05-c18).
  - The drawn terrain mesh (15.65 m) can differ from `hAt`. Any lift is a render choice, never height data (q05-c22).

## Caps

Ceilings are the baseline plus a tier allowance (SB-38):

| band | calls | tris | objects |
|---|---|---|---|
| T0, T1 | +30 | +300000 | +64 |
| T2 | +16 | +150000 | +32 |
| T3 below R 2200 | +8 | +50000 | +12 |
| R >= 2200 | +0 (identical) | +0 | +0 |

| view | R | tier | baseline calls / tris / objects | ceiling calls / tris / objects |
|---|---|---|---|---|
| SV1 | 30 | T0 | 22 / 886726 / 150 | 52 / 1186726 / 214 |
| SV2 | 60 | T1 | 25 / 981036 / 150 | 55 / 1281036 / 214 |
| SV3 | 600 | T2 | 24 / 930487 / 147 | 40 / 1080487 / 179 |
| SV4 | 120 | T1 | 31 / 1198896 / 147 | 61 / 1498896 / 211 |
| SV5 | 2300 | T3 | 38 / 1057823 / 147 | 38 / 1057823 / 147 |
| SV6 | 9 | T0 | 22 / 886726 / 150 | 52 / 1186726 / 214 |
| SV7 | 30 | T0 | 25 / 1301344 / 126 | 55 / 1601344 / 190 |
| SV8 | 200 | T2 | 22 / 886726 / 150 | 38 / 1036726 / 182 |
| SV9 | 11000 | T4 | 112 / 1788719 / 147 | 112 / 1788719 / 147 |

- **Counts (q01-c10, q01-c30, q06-c26).**
  - Counts are integers under the probe's virtual clock, where fps reads 60 and degradeStep 0. They are never
    wall-clock times.
  - The near ceilings keep near the ~1.6M tris and ~50 calls of today's busiest frames.
- **Shadow pass.** `renderer.info`, and so `ANNALS.stats()` and every baseline number, excludes the shadow pass
  (q13-c11). Street shadow casters are counted separately.
- **Per frame.** Sandbox gates also count quads and triangles built per frame, and resident triangles.
- **Device runs (SB-39, ST8).**
  - The desktop default flip needs an owner-run desktop descent: fps >= 42 with degradeStep 0 over 60 s, filed as
    `docs/street/device/<date>.json` (q01-c23).
  - The phone flip needs a separate real-phone run, filed under `docs/street/device-phone/<date>.json`.
  - Headless frame rates are no evidence.
- **Phone class.** Sandbox counts are measured at 390x664 with pixel ratio 1.6 and `?dc=phone`.

## Prerequisites

| item | blocks | status |
|---|---|---|
| `tools/street-probe.js` at sha 613f11a5 with the frozen views and baseline (q01-c01) | S0 | checked |
| Mobile pass in the sim: `?dc=` device class, the two-way `LADDER`, the frame cap, `ANNALS.deviceReport` (q13-c03, q07-c21, q10-c13) | S0 | checked |
| ST15 filigree hold: filigree 3-build gate passed full and unforced, the Filigree 3 box checked, no open F3 stuck unit, F4 punch or Filigree data item ("Filigree 3" unchecked, q09-c12) | S0 | open |
| pinDegrade hook inside the sim IIFE, holding `LAD.step`, `DEV.seen` and degradeStep together through a forge (q13-c15..c17) | S0 | missing |
| Stable building id `b.xz` and the variant captured at append time (declared hooks; q05-c04, q06-c08) | S2 | missing |
| Marble-pale palette value (no PAL marble entry; q11-c18) | S2 | open |
| Blue Temple site: the canon shore at Wood Quay's northern edge against the inland TEMPLE piece (q11-c10, q11-c14) | S2 | open |
| Queue constants s0, T, v0, nominal v (q03-c17) | S3 | open |
| Ford and caravan-halt sites (no sim entity) | S3 | missing |
| SV2 dark tod against the drawn dark hour at clock day 194.4 (q01-c14, q01-c26) | S3 | open |
| ST18 parser fix landed before `notices=` is read (q10-c14) | S4 | open |
| R13 fog function in the atlas FILIGREE block, unit U22 (q09-c10, q09-c12) | S4 | missing |
| Committed tidings sample and its generator (q10-c01) | S4 | missing |
| Sim-side tidings reader and keep, S-s04-31 / U28 (q10-c11, q10-c15) | S4 | missing |
| Filigree tidings contract ratified (2-plan gate read pass false, q10-c02) | S4 | open |

Placement and cadence (SB-41):

- The street view lives in `index.html` only, in one `/* STREET */ ... /* /STREET */` block plus its declared hook
  lines.
- The atlas, `docs/filigree/` and `tools/filigree-*` are never edited.
- Every street run cuts its own patch release (docs-only runs use a "docs:" CHANGELOG line, R15).
- Nothing street-made sits unpushed across a filigree cut.
- Review runs at most 2 cycles, then goes to the owner. Punch items go directly above Street 4.

## Phone (mobile block)

Carried from `todo-inputs.json#mobile`. These are acceptance criteria and proposed budgets for the street spec,
not street classes. They change no frozen view, baseline or fingerprint.

The governing rule is delay, never drop. A device class (desktop, tablet, phone), which is separate from the radius
tiers, scales how much is drawn and how far. It never removes a class, and it never touches `W.rng`, the seed or the
sim (SB-42).

| id | carrier | criterion |
|---|---|---|
| SM1 | ST8 + this block | **Device classes.** They live in `/device_classes` and mirror the sim's DEVICE table. Per class: the selection inputs and thresholds, `max_jobs_frame`, `tri_cap_frame`, `resident_bytes`, `calls_cap`, `tris_cap`, `ladder_floor_fps`, `ladder_floor_step`, `instance_frac`, `draw_dist_frac` and `weather_step`. Desktop `max_jobs_frame` and `tri_cap_frame` equal `/stream` (ST9's defaults). The phone class runs at most 3 quad jobs and half the desktop triangle cap per frame. Phone sandbox counts are taken at 390x664, pixel ratio 1.6, `?dc=phone`. |
| SM2 | this block | **Scale, never remove.** Every unit states its device behaviour as a scale (instance fraction, draw distance, weather step, cloud count). ST19's four steps stay, and the default step follows the class (desktop full, phone half). Fingerprint and street-off identity are the same under `?dc=desktop` and `?dc=phone`. An instance fraction never reorders instances that `W.treeIndex` (or any W field) addresses by index. It thins a separately built presentation copy by draw range or distance, keyed off the chunk id, never `W.rng`. |
| SM3 | this block | **Quality ladder.** It uses real, unclamped rAF intervals with hysteresis and upward recovery. Desktop steps down below a 42 fps median over 4 s and back up above 50 fps for 30 s. The phone class (30 fps cap) steps down when more than 20% of frames in 4 s miss 33 ms, and back up after 30 s under 2%. degradeStep keeps its meaning. Street steps come before shadows are held off. The shadows row reads "held off for speed" from the live state. Phone antialias stays off all session. |
| SM4 | this block | **Context loss.** On `webglcontextlost`/`restored`, street resources rebuild from their ST4 keys. The world and the sim are never regenerated. Fingerprint and street match across a `WEBGL_lose_context` round trip in the probe. |
| SM5 | this block | **Hidden and idle.** Going hidden pauses the streaming queue and rendering. Idle frames stay inside the class frame cap or render on demand. dt accounting keeps sim days per second unchanged. |
| SM6 | this block | **Touch.** Caravan and building picks use a >= 22 px screen tolerance, resolved to the nearest drawn centre: two or more within 22 px offer a choice, none picks nothing. Gestures are stated for one and two fingers, with a hint per pointer type. No street function is keyboard-only. On a coarse pointer the rows sit in `#ovMenu`, >= 44 CSS px tall. |
| SM7 | this block + the S0.U01 probe text | **Phone captures.** Phone shots and metrics are taken for every view, SV1 to SV9, at 390x664 with `?dc=phone`. The probe gains `--phone` and `--class`. |
| SM8 | this block | **Resident caps.** Each class's resident-byte cap stays under the phone ceiling in `/device_classes`. A full cache stays coarse and is never black. |
| SM9 | R12 + this block | **Session overlays.** The tidings and weather notes render in the sim's existing sheets (the ledger or the inspector), never a new floating panel. No sheet covers more than 50% of the screen at peek or half. |
| SM10 | this block | **Code weight.** The spec states and caps the gzip bytes the STREET block adds. Street data is generated from the seed, never shipped. |
| SM11 | ST8 | **Phone device run.** A real phone runs `ANNALS.deviceReport()` over a 5-minute descent plus idle, at a median fps >= 27 at the 30 fps cap, with degradeStep never past the phone floor step. It is filed as `docs/street/device-phone/<date>.json` and gates only the phone flip. |

Proposals (not measurements; the owner's device runs settle them):

| class | max_jobs_frame | tri cap | resident bytes | frame cap | ladder | floor fps | floor step | instance_frac | draw_dist_frac | weather_step |
|---|---|---|---|---|---|---|---|---|---|---|
| desktop | 6 | /stream default | - | - | median < 42 over 4 s down; > 50 for 30 s up | 42 | 0 | 1 | 1 | 1 |
| phone | 3 | 0.5 x desktop | 100000000 | 30 fps | > 20% of 4 s frames miss 33 ms down; < 2% for 30 s up (a failed step-up doubles the wait) | 27 | 2 | 0.5 | 0.7 | 0.5 |

The sim today has `LADDER` with phone floor 28 and top step 4 (a 20 fps cap), while degradeStep stays at
`min(step, 3)` (q13-c03, q13-c06). The spec reconciles the floor of 27 with 28.

## Renames

R10 renames, which this bible follows:

| was | is |
|---|---|
| coach posts | caravan halts / waystations |
| artillery hours, live-fire range | muster days |
| the 1864 sheet | the old survey (Imperial / War era sheets) |
| closures | shut ways |
| The Tithe-Yard / The Tithe-Barn (and "harvest-tithe") | The Tribute-Yard / The Tribute-Barn ("harvest-tribute"; a filigree Job 3 rename) |

VOCAB_ST extends the R10 list for the street view. These are source-post terms and the street words that replace
them in every label, row and line of player text:

| source-post term | street word |
|---|---|
| traffic signals, traffic lights, stoplights | gates shut at the dark hour; one-lane bridges and fords crossed in turn; toll halts |
| curfew | the gates shut at the dark hour |
| cars, trucks, buses, taxis | caravans: pack donkeys, carts and drovers |
| trains, railways, trams | caravan strings |
| pedestrians | folk |
| sidewalks, lane lines, zebra crossings, crosswalks, stop lines | kerbs, ruts, thresholds and market paving |
| toll booths | toll halts |
| asphalt, tarmac | beaten earth, cobbles |
| traffic (the toggle) | roads and folk |
| police | the gate watch |
| neon, headlights | lamps |
| market day (named) | none: crowds are daily, no named market day (ST13) |
| cog | stays in shipped prose, not spread (ST16) |

## Provenance

- **The source post.** It stays the owner's paraphrase: x.com was blocked, so its author, date, link and figures are
  unread.
- **Best candidate repository (medium confidence).** `github.com/jeantimex/tokyo`, "Procedural-Tokyo", a three.js
  driving game.
  - It compiles Project PLATEAU CityGML (incl. `tran`), GSI DEM tiles and OpenStreetMap roads and rail (OSM, ODbL),
    plus Poly Haven CC0 textures.
  - It streams 256 m tiles meshed in Web Workers.
  - It has facades by use, lane lines, zebra crossings and stop lines; signals cycle; cars follow ramps.
  - A settings panel holds clouds and a cars slider. No shadows toggle was seen.
  - The README names BoundlessNYC as the tile pattern's origin.
- **Lookalike.** `tanuu5/tokyo-auto-drive` is a single-file r128 drive demo with none of those data sources. It is
  not the post.
- **Research sources behind the street rules** (research only, not the post's data):
  - 3DTilesRendererJS (SSE refinement, job queues, LRU, the 250 ms fade);
  - movsim traffic-simulation-de `js/models.js` (`IDM.prototype.calcAccDet`; q03-c11);
  - Foundry VTT's FXMaster (the weather-density dial and roof masks);
  - Watabou's town generator;
  - npm three@0.128.0, byte-identical to `vendor/three.js/r128/three.min.js` (q14-c01).
- **Bronze-age colour.** Old Assyrian caravans and the Kanesh kārum are real-world colour, not Nīmlad canon.
- **Canon.** The campaign wiki (`maps-site/data/wiki-places.json`), the Epēshu city chart
  (`maps-site/charts/epeshu`, `chart-pois.json`), and the Patrinaic lexicon (`lexicon/patrinaic.json`, saved
  2026-06-17).
- **Pipeline.** Evidence comes from research files q01-q15 (2026-12-27). Struck claims are never cited. The probe is
  `tools/street-probe.js` at sha 613f11a5, and `index.html` is at sha 46046ef0.
