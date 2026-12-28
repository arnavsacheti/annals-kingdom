# The street view: engineering spec

Date: 2026-12-27. Machine form: `docs/street/street-spec.json` (same date). Source of truth: the street bible,
`docs/street/street-bible.md` and `docs/street/street-bible.json` (sha256
`1c2cde6e06328132c540479f838f9936ac8b4bd742afda037ee6145d699befc9`). Each numbered part below fills the JSON pointer
named in its heading; the rules at the end carry the stable ids SS-01 to SS-171.

## 0. What is built, and how to read this

The street view is a presentation layer of the sim (`index.html`, three.js r128, one file, no build step). As the
camera descends into a town of Nīmlad it adds what a walker would see: worn ground and kerbs, doors and lintels,
Epēshu's marble and the Blue Temple of Thobrauk, folk in the market quarter, caravans that keep their distance and take
turns at one-lane bridges and fords, toll halts, town gates that shut at the dark hour, a cloud deck with its shadows,
and the herald's tidings (shut ways and muster days) drawn where they stand. Nothing of it reaches the sim: a world
forged from a seed and run for any number of days is the same whether the street view is on, off or was never loaded.

**Where it lives.** One block, `/* STREET */` ... `/* /STREET */`, inside the sim's enclosing function, plus thirteen
hook lines outside it (part 22). The atlas (`maps-site/`), `docs/filigree/` and `tools/filigree-*` are never edited by
this work. Every settlement of every seed gets the generic street view; Epēshu-specific facades exist only inside
Epēshu.

**Code citations.** A citation line starts with the file name `index.html` and a spaced double colon, and the rest of
the line is text that occurs verbatim in `index.html` at sha256
`46046ef0520fce737a206f50468e0a1a3d6d7df26b6d4a554f3729270743ca00` (8345 lines); search for the text, never for a line
number.

**Words used throughout.**

| term | meaning |
|---|---|
| R | `CAM.radius`, the eye-to-focus orbit distance in metres |
| tier | the radius band holding R (part 1): T0 nearest to T4 farthest |
| row | a presence state with an arrival and a departure radius (part 1); also a switch in the layers menu (part 15), named in quotes |
| class | one kind of street ink, by its id in the bible's class table (`street_quad`, `facade_detail`, `crowd`, ...) |
| keyed stream | `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, the street's only source of chance (part 20) |
| `ST.t` | the street's presentation time in seconds, summed from frame `dt` only |
| the street rung | the street's own pace reduction under the sim's frame ladder (part 3) |
| slice | one stage of the build: S0 instrument, S1 streaming, S2 near detail, S3 life, S4 sky and layers (part 24) |

**Today's frame, for orientation.** `tick` advances the sim, then poses agents and hosts, then moves the camera, lights
the sky, swaps settlement meshes near and far, and draws:

```
index.html :: updateAgents();
index.html :: if(W.armies) updateArmies();
index.html :: updateCamera(dt, nowMs);
index.html :: updateSkyAndLight(nowMs/1000);
index.html :: updateLOD();
index.html :: renderer.render(scene, camera);
```

The street adds two calls to that order: `STREET.agents()` directly after the hosts are posed (caravan transforms and
the roads-and-folk row), and `STREET.frame(dt)` directly after `updateLOD()` (everything else).

## 1. Tiers, presence rows and refinement (`/tiers`)

### 1.1 Radius tiers

R is set each frame by the camera code as `exp(lerp(ln 9, ln 11000, CAM.t))`; the zoom is log-linear from 9 m to
11000 m. A frame's tier is the band holding R, with `R_min <= R < R_max`:

| tier | R_min | R_max | what reads there |
|---|---|---|---|
| T0 | 9 | 40 | doors, kerbs, figures |
| T1 | 40 | 150 | facades, gate leaves, pack beasts |
| T2 | 150 | 700 | wards, great streets, bridges, cloud shadows |
| T3 | 700 | 2400 | whole towns (the settlement near/far swap lives here) |
| T4 | 2400 | 11001 | the land, far quiet |

The bands are contiguous and cover every reachable R: 9 is the zoom floor, 11000 the ceiling, and the last band's open
edge 11001 holds R = 11000. A radius tier is a nearness band of the camera only; it is not a building tier (wattle,
plaster, stone) and not a label tier. The band lookup is a pure function of R: no device class, ladder rung, pixel
ratio, viewport size or sim day moves it.

```
index.html :: const R = Math.exp(lerp(Math.log(9), Math.log(CAM_ALT_MAX), CAM.t));
index.html :: CAM.radius = R;
index.html :: const CAM_ALT_MAX = 11000;
```

### 1.2 Presence rows and hysteresis

three.js r128 `LOD.addLevel` flips at the bare threshold, so the street keeps its own two-threshold state, the way the
settlements already swap near and far meshes at 2200 and 2400 m.

There is one presence row per tier that a new class can end at. A class follows the row of its `tier_max`:

| row | in_R | out_R | classes that follow it |
|---|---|---|---|
| T0 | 40 | 46 | the T0-only elements, drawn in each detail piece's fine mesh (part 5.5): plank lines and shutters (part 5.2), kerb joints (part 6) |
| T1 | 150 | 172 | `street_ground`, `facade_detail`, `marble_facade`, `town_gate`, `ford_stones`, `caravan_halt`, `crowd` |
| T2 | 700 | 805 | `street_quad`, `landmark_facade`, `cloud_deck`, `shut_way`, `muster_day`, the weather row |

The caravan strings are the one exception: their swap with the existing caravan mesh uses the caravan tiers of part
10, all inside T2. T3 and T4 have no row, because no new class reaches them (far quiet).

The T0 row alone decides whether a T0-only element is drawn. The level the street quadtree reaches under the eye (1.3)
depends on the viewport and on the eye-to-box distance, not on R, so it never adds, removes or fades an element: a T0
quad only samples ink that is already drawn more finely. The T0-only elements arrive with the T0 row (R < 40), ease in
over `/fade/ms` as part 2 sets out, and leave the frame the row departs (R >= 46), at whatever level the quads stand.

Each row holds one boolean, `on`, kept in the street namespace object `STREET` (inside the block, `ST`, the same object), never on a settlement and never in `meshHi`.
Each frame, after the camera is placed and before the frame is drawn:

- if `on` is false and `R < in_R`, the row arrives: `on = true`, and the arrival time is recorded as `ST.t`;
- if `on` is true and `R >= out_R`, the row departs: `on = false`;
- otherwise `on` keeps its value.

`in_R` equals the `R_max` of the row's tier, so a class is drawn at every R inside its bands whichever way the camera
came. `out_R` lies inside the next band out, 15 % further (`ln(out_R / in_R)` is about 0.14). A class can linger
between `in_R` and `out_R` while the camera pulls away; it never arrives there, so nothing appears beyond its
threshold.

**Initial state and jumps.** The row is set from R alone, `on = (R < in_R)`, on the first street frame after load, on a
seed change or new forge, when the street master row turns on, on a WebGL context restore, and on any frame where
`|ln R - ln R_prev|` exceeds `ln(out_R / in_R)` for that row. A snapped camera move (`CAM.t = CAM.tT` with snap) is
such a jump, and so is a one-frame resume step; a jump therefore lands in the same state whatever the path before it.
The camera's eased zoom moves `ln R` by well under 0.14 per frame at both 30 and 60 frames per second, so ordinary
zooming never counts as a jump.

```
index.html :: const kF = 1-Math.exp(-dt*(CAM.intro?0.6:4.5)), kA = 1-Math.exp(-dt*7), kT = 1-Math.exp(-dt*rate);
index.html :: if(snap){ CAM.focus.copy(CAM.focusT); CAM.t = CAM.tT; CAM.intro = false; }
```

**Settlement rebuilds** reset that settlement's near/far pair but never these rows; near meshes rebuilt for a settlement
in `W.rebuildQueue` take the current row state when they are re-attached.

**Far quiet.** Every `out_R` is at most 805 m, well inside the settlement near band (below 2200 m). No new class draws at
R >= 2200, so a frame there is the same with the street view on or off. The rows never read or write the settlement
near/far state, which keeps its own 2200/2400 pair on the eye-to-centre distance.

```
index.html :: if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }
index.html :: else if(!s.meshHi.visible && d < 2200){ s.meshHi.visible = true; s.meshLo.visible = false; }
```

Neither the device class nor the ladder moves a band or a row. Whatever a device class scales (instance fraction, draw
distance, weather step, cloud count) is applied after presence has been decided.

### 1.3 The street quadtree and its screen-error refinement

The near ground is a quadtree over the 9000 m world square, one level per tier:

| level | depth | quad side (m) | geomErr (m) | split distance at H 720 (m) | drawn |
|---|---|---|---|---|---|
| T4 | 3 | 1125 | 45.3 | 2401 | no: scaffolding, the existing ground only |
| T3 | 4 | 562.5 | 13.2 | 700 | no: scaffolding, the existing ground only |
| T2 | 5 | 281.25 | 2.83 | 150 | yes: a ground quad |
| T1 | 6 | 140.625 | 0.75 | 40 | yes: a ground quad, or a detail piece (part 5) |
| T0 | 7 | 70.3125 | 0.17 | 9 | yes: the leaf, never splits |

A quad's id is its quadtree path from the world root, one digit 0..3 per step (x half + 2 times z half). A quad's level
is chosen by its own projected error, not by R:

```
sse(q) = geomErr(level(q)) * H / (2 * d(q) * tan(fov / 2))
split q   when sse(q) >  target_px            (16 px)
merge q's children back into q when sse(q) < 0.85 * target_px   (13.6 px)
```

- **H** is the CSS viewport height, `innerHeight`, never multiplied by the pixel ratio, so a ladder rung that lowers the
  pixel ratio never changes a quad's level.
- **fov** is `camera.fov`, 46 degrees. At H 720, `H / (2 tan 23°)` is 848.1, so a quad splits while
  `d < 53.0 * geomErr` metres; at H 1440 every split distance doubles. Each level's error is its tier's `R_min` divided
  by 53.0, so at H 720 a quad of level Tk splits at about the near edge of Tk.
- **d(q)** is the distance from `camera.position` to the nearest point of the quad's box: its x,z square, with y from the
  least to the greatest `hAt` over its grid corners. Take d after `camera.updateMatrixWorld()`, clamped below at
  `camera.near`. `CAM.radius` is not d: the eye is held at least 3.5 m above the ground and looks at the focus plus
  2.5 m, so the quad under the eye is usually much nearer than R.

```
index.html :: camera = new THREE.PerspectiveCamera(46, innerWidth/innerHeight, 2, CAM_FAR);
index.html :: camera.near = clamp(R*0.02, 0.5, 50);
index.html :: const gy = hAt(px,pz) + 3.5;
index.html :: const pitch = clamp(lerp(0.30, 1.42, smooth(CAM.t)) + CAM.pitchOff, 0.14, 1.50);
```

**What a drawn ground quad holds.** `street_quad`'s own ink is the trodden band: along the centre of every street,
road and bridge-deck segment (resampled every 8 m, as part 6 cuts them) whose midpoint lies in the quad, a worn band
half the ribbon's width, coloured the low tone of the ribbon's ramp times 0.85, lifted 0.01 m above the ribbon surface,
with a tone jitter of plus or minus 3 per cent per 8 m segment. The jitter comes from `st:street_quad:quad.id:0` with
`quad.id` the id of the quad's T2 ancestor (the quad itself at T2): that one record holds a value for every segment of
the T2 quad, indexed by the segment's place in the T2 quad's draw order (part 6), and a T1 or T0 quad reads each of its
segments' values from it by that index. The band is therefore laid alike at every level, so a split or merge changes
nothing that is seen; finer levels only carry it with finer ground sampling. Ground quads receive shadow and cast none.

**How the levels behave.**

- T3 and T4 quads draw nothing new, so the far quiet holds even where a high quad's box comes within reach of the eye.
- The ground quadtree runs only while the T2 row is on; detail pieces run only while the T1 row is on. When a row
  departs, its quads are released to the cache under the stream rules of part 3.
- A split is complete only when all four children are built; until then the parent stays drawn, so a quad is never left
  as a hole. A merge hides the children only after the parent is built and drawn again.
- Level swaps of the ground itself are instant, with no fade: both levels lie on the same `hAt` corners and the
  geometric difference is below the 16 px target by construction.
- A level adds, removes and recolours nothing. A finer quad reads the records of its T2 ancestor (the band) and of its
  detail piece (street ground), and carries only finer sampling of ink its parent already draws; the T0-only elements
  follow the T0 row (1.2) through the pieces' fine meshes, whatever the level.
- Split order is by descending sse, then quad id, so the build order is a pure function of camera and viewport.
- Heights never invent relief: every level samples `hAt`, bilinear over the 11.72 m grid corners (part 7).

## 2. The fade (`/fade`)

New ink eases in over **250 ms of `ST.t`**, by an ordered **dither**. The longest ease after a class crosses its
threshold is 250 ms (the R6 ceiling), and `/fade/ms` is that 250.

- **Clock.** The fade value of an arriving thing is `f = clamp((ST.t - t_arrive) * 1000 / 250, 0, 1)`. `ST.t`
  accumulates frame `dt` only, so the ease runs the same under a fixed frame step as under the live loop; no wall-clock
  or ambient random source is involved.
- **When it starts.** `t_arrive` is the `ST.t` of the row's arrival, or the frame a near mesh is first attached while its
  row is already on (for example, when a streamed piece brings its facades and kerbs). Nothing starts a fade while its
  row is off, so nothing fades in below its threshold.
- **How it draws.** A fragment discard against a 4x4 ordered (Bayer) matrix on `gl_FragCoord.xy`: discard when
  `f <= bayer(x, y)`. The pattern has no randomness and is identical on every run.
- **The material.** The fading material is a street material, never `MAT.world`, which is shared by the terrain, trees,
  agents and more. Build it with `patchWorldMaterial` on a fresh `MeshLambertMaterial({vertexColors:true})`, then chain
  a second `onBeforeCompile` that calls the world patch first and then injects the discard and a `uFade` uniform. Give
  it its own `customProgramCacheKey` (`'annals-street-fade'`). Its geometry carries the world patch's attributes
  (`aGlow`, `aAut`), as everything built through `gbToGeometry` does.
- **One fading material per group.** Each fading group (a piece's near meshes, or a pool) takes its own clone of the
  fade material, so it has its own `uFade` and shares the program. At `f = 1` the group swaps back to the plain street
  material, so finished ink pays no discard.
- **Departure** is instant: at `out_R` the class is hidden that frame; the hysteresis keeps it from flickering back.
- **Shadows.** The cast shadow is not dithered (the shadow pass uses the default depth material); a caster's shadow
  appears at full strength on arrival, which is accepted.
- **Names.** A name the street view adds is shown no earlier than `t_arrive` of the ink it names, and eases on its own
  250 ms CSS opacity transition, never the labels' shared 0.5 s one.
- **Every street ease is this one.** The cloud deck, the near caravan strings and every pool use the same 250 ms; no
  street ease is longer, so 250 ms is the longest ease after a class crosses its threshold.
- **Settling.** The street's pending count includes every fade still running, so a settled frame shows all ink at full.

```
index.html :: MAT.world = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true}));
index.html :: function patchWorldMaterial(mat){
index.html :: mat.customProgramCacheKey = function(){ return 'annals-world'; };
index.html :: function gbToGeometry(gb){
index.html :: transition:opacity .5s}
```

## 3. Streaming (`/stream`)

The near ground and the near detail arrive piece by piece. The refine pass of part 1 says which ground quads the camera
wants, and the detail disc of part 5 says which detail pieces it wants. This part owns everything after that: the build
queue, the budget, the `Map` LRU, culling and the shared pools. There are no workers: one main-thread queue is sliced
per drawn frame by counts (jobs started, triangles built), never by elapsed time.

| key | value | meaning |
|---|---|---|
| `max_jobs_frame` | 6 | jobs started per drawn frame, at most (desktop) |
| `tri_cap_frame` | 48000 | triangles built per drawn frame, at most (desktop) |
| `resident_tris` | 480000 | triangles held by built quads and pieces, drawn or cached, at most (desktop) |
| `lru` | `map` | one JS `Map` keyed by id; insertion order is recency |
| `cull` | `sphere` | `Frustum.intersectsSphere` on a conservative sphere per quad, piece and pool |

Derived constants, computed once and never stored apart:

- **Job bound** `Q_JOB = tri_cap_frame / max_jobs_frame = 8000` triangles, the same on every device class.
- **Bytes per triangle** 156: `gbToGeometry` writes a non-indexed geometry with position, colour, `aGlow`, `aAut` and
  computed normals, 13 floats per vertex, 3 vertices per triangle. **Bytes per pool slot** 76: a 16-float instance
  matrix and a 3-float instance colour.
- **Class resident triangles** `resident_tris * class.resident_bytes / desktop.resident_bytes`: 480000 desktop and
  tablet, 240000 phone. The cap in force is the lower of that figure and the view tier's resident figure in part 18
  (600000 at T0 and T1, 300000 at T2).

```
index.html :: g.setAttribute('aAut', new THREE.Float32BufferAttribute(gb.a, 3));
index.html :: g.computeVertexNormals();
```

### 3.1 Where the step runs

One street step runs per drawn frame inside `tick`, from `STREET.frame(dt)` after `updateLOD()` and before the render.
Because it lives inside `tick`, it stops whenever the loop parks (hidden page, lost context) and whenever no scene is
ready (a forge). Nothing catches up on resume: the per-frame caps hold on the first frame back.

```
index.html :: function glxIdle(){ return document.hidden || GLX.lost; }
```

Order inside the step:

1. **Flush check** (3.8). If it flushes, the step ends.
2. **Frustum.** Call `camera.updateMatrixWorld()`, then build the street's own `THREE.Frustum` from
   `camera.projectionMatrix` times `camera.matrixWorldInverse`. The shared frustum is built before the camera's rotation
   is refreshed, so it lags one frame; the street never reuses it.
3. **Wanted set.** Run the refine pass and the detail disc under the admission budget (3.3).
4. **Drawn set.** Resolve coverage (3.5) from the wanted leaves and what is resident.
5. **Touch.** Re-insert every drawn quad and piece into the LRU in ascending id order.
6. **Jobs.** Start jobs from the queue under the per-frame caps, evicting as needed.
7. **Cull.** Set `visible` on drawn meshes and on pools.
8. **Counters.** Publish the frame's counters.

```
index.html :: const _frust = new THREE.Frustum(), _pm = new THREE.Matrix4();
```

### 3.2 The queue and its jobs

The queue is rebuilt each frame from the wanted set: every wanted ground quad, detail piece or fine mesh that is not
resident, plus every resident one marked stale. Order, each tie resolved by the next key: level, coarse first (a detail
piece counts as level T1, its fine mesh as level T0), so a parent exists before its children are needed; screen error,
largest first; id, ascending as a string. A stale detail piece whose walls changed goes to the head (3.7). The queue
carries no state between frames except what is resident and the one partial build below; it never orders by arrival time and never reads frame timing.

**Jobs.** A ground quad or detail piece is built by one or more jobs of at most `Q_JOB` (8000) triangles each, cut only
between buildings, way segments or paving cells, in the piece's own draw order (ground first). Let `J` and `T` be the
class's `max_jobs_frame` and `tri_cap_frame` (with the street rung, 3.9). Jobs start from the head of the queue while
`jobs_started < J` and `tris_built + Q_JOB <= T`, and each job ends in the frame it starts. A quad or piece is attached
only when its last job has ended, so nothing half-built is drawn; a partial build that stops being wanted is dropped.
Content per piece is bounded by 600 triangles per building and 90000 per piece; ground and trodden band are laid first
and never dropped, and a piece that would pass 90000 drops its last buildings in draw order.

A job reads only the seed, the world (read-only) and its keys. Every choice comes from the keyed stream of its class:
`street_quad` by the `quad.id` of the T2 ancestor and `street_ground` by the `quad.id` of the detail piece (a finer quad
reads those records), `facade_detail` and `marble_facade` by `b.xz`, day term 0 for all four,
each cached per key as a derived record. The same keys always give the same piece, so a rebuilt piece is identical to
the one it replaces. A job records the piece's triangle count, byte count, sphere and the near-mesh identity of every
settlement it touches.

```
index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }
```

**Room before building.** Before a job starts, the LRU makes room: while resident triangles plus 8000 pass the cap in
force, or resident bytes plus 8000 x 156 pass the class's `resident_bytes`, it evicts. If nothing can be evicted, no
further job starts that frame and the view stays coarse.

### 3.3 Admission budget

- `calls_budget = min(class calls_cap, tier calls allowance)` and `tris_budget = min(class tris_cap, tier tris
  allowance)`. The tier allowance is the bible's caps table: T0 and T1 +30 calls and +300000 triangles; T2 +16 and
  +150000. Beyond T2 nothing is wanted.
- **Leaves** are the drawn ground quads, detail pieces and fine meshes together. They stay at or under
  `floor(calls_budget / 2)`: 15 on the desktop class at T0 and T1, 8 at T2, and 8 on the phone class. The other half of the calls goes to the
  shared pools and the near classes outside the stream.
- Leaves are taken in this order: the ground quad holding `CAM.focus`; then, while the T1 row is on, detail pieces
  meeting the detail disc, nearest the focus first (ties by id); then, while the T0 row is on, the fine mesh of each
  admitted piece, in the same order; then ground-quad splits in screen-error order (ties by id). They are attached in
  that order while their drawn triangles stay at or under `floor(2 * tris_budget / 3)`:
  200000 on the desktop class at T0 and T1, 100000 at T2 and on the phone class.
- A leaf that would pass either bound is not admitted: the view stays coarser, never empty, and the refused job is not
  pending. Once the queue drains, every admitted leaf is resident, since 200000 drawn triangles sit inside every
  resident cap.

### 3.4 The LRU

Built quads and pieces live in one `Map` from id to entry (mesh, triangles, bytes, owned instance records, sphere,
settlement identities, level). Insertion order is recency.

- **Touch.** Delete the key, then set it again. Drawn entries are touched every frame in ascending id order, so recency
  never depends on draw-list order.
- **Evict.** Walk from the first key. Skip an entry that is in this frame's drawn set or is the drawn fallback for some
  wanted leaf; evict the first that is neither. Repeat until the triangle and byte totals sit under the caps, or nothing
  is evictable.
- **Eviction work.** Detach the mesh, `dispose()` its geometry, and drop the instance records it owned; the pools they
  sat in are refilled (3.6). A pool with no drawn instance is detached. `disposeScene` never calls
  `InstancedMesh.dispose()`, so a flush or forge does it for every pool.
- **Detached when not drawn.** A resident entry outside the drawn set is detached from the scene but keeps its geometry
  until evicted, so cached entries add no scene objects.

```
index.html :: function disposeScene(){
```

### 3.5 Coverage: coarse, never empty

Refinement of ground quads is all-or-nothing per parent. A resident ancestor stays drawn in place of its whole subtree
until every wanted leaf under it is resident; then, in one frame, the ancestor is detached and the children attached.
A resident descendant is never drawn beside its drawn ancestor. A drawn detail piece stands in for the ground quads it
covers, which stay cached and detached. Where nothing street-made is resident, the world shows as it is today (terrain,
near meshes, roads): the street is an overlay, so a missing quad is never a hole and never black, and a full cache
stays coarse.

### 3.6 Culling and pools

- **Sphere per quad or piece.** At build time each gets a `THREE.Sphere` centred at `(cx, hAt(cx,cz), cz)` with radius
  `0.7072*size + (hmax - hmin)/2 + 20`: the half-diagonal, plus half the height span over its `hAt` corners, plus 20 m for
  raised detail, after the tree chunks' conservative sphere.
- **Sphere per pool.** It encloses the pool's placed instances, grown by the shape's own radius, and is recomputed when
  the pool's records change, never per frame.
- **Visibility.** Each step sets `visible = frustum.intersectsSphere(sphere)` on every drawn quad, piece and pool with at
  least one live instance. Pools keep `frustumCulled = false`, the r128 `InstancedMesh` default; otherwise the renderer
  would check only the prototype's own sphere.
- **One pool per prop shape for the whole world**, never per quad or per settlement, to keep draw calls and program
  switches down. Instance records are held by their owners (part 8); a pool is refilled from its live records, nearest
  the focus first, whenever that set changes. Capacity is fixed at creation and the same on every class; a full pool
  drops the farthest records first.
- **Written at creation.** `instanceColor` exists before `count` is set, and every slot, spare capacity included, is
  written at creation with a zero-scale matrix and a neutral colour; `needsUpdate` is set after writes.
- **Instance fraction.** An owner draws every keyed choice for all `n` of its items, so stream use is the same on every
  class, and writes only the first `ceil(n * instance_frac)` in keyed order. **Draw distance** is scaled per class by
  `draw_dist_frac`, applied by each class to its own range.
- A device class thins presentation copies only; it never reorders anything that a `W` field addresses by index.

```
index.html :: for(const ch of W.chunks) ch.visible = _frust.intersectsSphere(ch.userData.sphere);
index.html :: mesh.userData.sphere = new THREE.Sphere(new THREE.Vector3(ccx, hAt(ccx,ccz), ccz), chunkW*0.75 + 300);
```

### 3.7 Staleness

A settlement rebuild replaces `s.meshHi` with a new mesh, one settlement per 700 ms, from `W.rebuildQueue`. A ground
quad or detail piece stores the `s.meshHi` object it saw for every settlement it touches (a settlement whose centre lies
within 2 s.R of it), and a detail piece also stores `W.roadsMesh`.

- When a recorded `meshHi` is no longer that settlement's `s.meshHi`, the walls have changed. A ground quad stays drawn
  and is queued again at its normal place; a detail piece is disposed that frame (its doors would no longer match the
  walls) and queued at the head.
- When only `W.roadsMesh` is replaced (a new lane), the piece is queued and its old mesh is drawn until the new one is
  ready.
- While a settlement only waits in `W.rebuildQueue`, its old walls are still drawn and the old detail still matches.

The street reads `W.rebuildQueue`, `s.meshHi` and `W.roadsMesh` only. It never appends to `meshHi`, never writes the
queue and never forces a rebuild.

```
index.html :: s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);
index.html :: if(W.rebuildQueue && W.rebuildQueue.size && nowMs - (W.lastRebuildMs||0) > 700){
index.html :: W.roadsMesh = mesh;
```

### 3.8 Flush and context loss

The cache is emptied in one frame, before render, when the street row is off, when `CAM.radius >= 2200` (far quiet), or
when the world object differs from the one the cache was built for (a forge). Emptying detaches and disposes every
quad, piece and pool and clears the `Map`; afterwards the scene holds nothing street-made, so a far view, or a view with
the street off, draws exactly as today. Between R 805 and 2200 nothing is wanted; resident entries stay cached and
detached.

The step does not run while the loop is parked. On `webglcontextrestored` three re-uploads CPU-side geometry and
instance buffers itself, as for the sim's own meshes, so the cache is kept; because every piece is a pure function of
its keys, a flush followed by a refill is always a correct fallback. The world and the sim are never regenerated.

```
index.html :: cv.addEventListener('webglcontextrestored', () => {
```

### 3.9 The street rung

The street sheds its own pace before the sim's ladder holds shadows off (step 3). It reads `degradeStep` and never
writes it, `LAD` or `DEV`:

- `degradeStep >= 1`: `J = ceil(max_jobs_frame / 2)` and `T = tri_cap_frame / 2`; on the phone that is one 8000-triangle
  job per frame.
- `degradeStep >= 2`: `tris_budget` is scaled by 0.75, so fewer leaves are admitted.

The rung scales pace and count only; it never removes a class and never changes a piece's content.

```
index.html :: if(W && W.terrainMesh) W.terrainMesh.castShadow = degradeStep < 2;
index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
```

### 3.10 Counters

Each step publishes plain integers for the frame: `quads_per_frame` (jobs started), `built_tris_per_frame`,
`resident_tris`, `resident_bytes`, `evicted`, `queue_len` and `drawn_quads` (leaves drawn), and a digest of the pending
order followed by the LRU key order. Once the queue is empty, the drawn set is a pure function of camera pose, CSS
viewport size, device class and the sim state read; it does not depend on frame rate or on the path the camera took.

## 4. Device classes (`/device_classes`)

The classes are the sim's `DEVICE` classes, chosen once before the renderer exists and fixed for the session: `?dc=`
forces a class; otherwise a coarse pointer with a short side of at most 600 CSS px is a phone and everything else is
desktop. Tablet is reachable only through `?dc=tablet` and takes desktop settings. A class scales pace, counts and
distance only; it never changes the seed, a key, a piece's content or any sim state, and the fingerprint and the
street-off view are identical under `?dc=desktop`, `?dc=tablet` and `?dc=phone`.

```
index.html :: function chooseDevice(){
index.html :: const cls = forced ? q : (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) <= 600 ? 'phone' : 'desktop');
index.html :: // Presentation only: never the seed, the seeded streams or instance counts. Tablet takes desktop settings.
index.html :: return Math.min(dpr || 1, step >= 1 ? 1 : cls === 'phone' || w <= 760 ? 1.6 : 2);
index.html :: const frameCapFor = (cls, step) => cls === 'phone' ? (step > 3 ? 20 : 30) : 0;
index.html :: const shadowRes = DEVICE.phone ? 1024 : 2048;
```

| key | desktop | tablet | phone |
|---|---|---|---|
| inputs | `?dc=desktop`, or auto when not a phone | `?dc=tablet` only | `?dc=phone`, or auto: coarse pointer and short side <= 600 CSS px |
| pixel_ratio | 2 | 2 | 1.6 |
| max_jobs_frame | 6 (= `/stream`) | 6 | 3 |
| tri_cap_frame | 48000 (= `/stream`) | 48000 | 24000 |
| resident_bytes | 96000000 | 96000000 | 48000000 |
| calls_cap (street-added draw calls per frame) | 30 | 30 | 16 |
| tris_cap (street-added triangles per frame) | 300000 | 300000 | 150000 |
| ladder_floor_fps | 42 | 42 | 27 |
| ladder_floor_step | 0 | 0 | 2 |
| instance_frac | 1 | 1 | 0.5 |
| draw_dist_frac | 1 | 1 | 0.7 |
| weather_step | 1 | 1 | 0.5 |

- **Pixel ratio** is the class ceiling of the sim's pure `pixelRatioFor`; the live value is
  `min(devicePixelRatio, ceiling)`, 1.6 at widths up to 760 CSS px, and 1 at any degradeStep >= 1. Tier choice uses CSS
  pixels, so the ratio never moves a quad.
- **Phone frame cap.** The phone draws at a 30 fps cap, so its pieces fill at 3 jobs x 30 frames = 90 jobs a second
  against desktop's 360. That is delay, never loss: the settled drawn set holds the same pieces, and only the number of
  leaves admitted differs.
- **Resident bytes.** Every class sits under the 100000000-byte phone ceiling: desktop 480000 x 156 = 74880000 bytes of
  built geometry, leaving 21120000 for pool slots; phone 240000 x 156 = 37440000, leaving 10560000.
- **Floors.** `ladder_floor_fps` is the device-run floor (a median at or above it is the evidence) and
  `ladder_floor_step` the deepest degradeStep that run may reach. The sim's ladder steps the phone down below 28 fps;
  that stays, one fps above the phone floor of 27, so it sheds load before the floor is crossed. The phone's floor step 2
  allows pixel ratio 1 and terrain casting off and keeps the sun's shadows; the street rung acts at steps 1 and 2.
  These values stand until the owner's device runs settle them.

```
index.html :: const LADDER = {arm: 4000, win: 4000, up: 50, hold: 30000, floor: {phone: 28}, top: {phone: 4}};
index.html :: if(fps < (LADDER.floor[cls] || 42) && L.step < (LADDER.top[cls] || 3)){
index.html :: async deviceReport(o){
```

**Evidence of speed.** Counts are deterministic integers taken for every class under the counting clock (60 frames a
second of virtual time, degradeStep 0): calls, triangles, geometries, quads and triangles built per frame, and resident
triangles; never wall-clock times. The phone class is counted at 390x664 with pixel ratio 1.6, forced with `?dc=phone`.
The tablet class is counted at the desktop frame, 1280x720 at device scale factor 1, forced with `?dc=tablet`; it takes
desktop settings, so its figures are held to the desktop rows of `/caps`.
The street default flips on desktops only after the owner's desktop descent shows fps >= 42 with degradeStep 0 over
60 s (`tools/street-probe.js --device`, filed as `docs/street/device/<date>.json`). The phone flip needs a separate
run on a real phone: `ANNALS.deviceReport()` over a 5-minute descent and idle, median fps >= 27 at the 30 fps cap,
degradeStep never past 2, in the same file shape, filed as `docs/street/device-phone/<date>.json` and never under
`docs/street/device/`. The owner may flip desktops first.

## 5. Facades, marble and the landmark (`/facades`)

| class | what it draws | row | key |
|---|---|---|---|
| `facade_detail` | jambs, lintels, planks, sills, shutters, plinths, wall courses | T1 (in 150, out 172) | `st:facade_detail:b.xz:0` |
| `marble_facade` | marble-pale wall skin and trim, Epēshu only | T1 | `st:marble_facade:b.xz:0` |
| `landmark_facade` | the Blue Temple of Thobrauk, Epēshu only | T2 (in 700, out 805) | none (no chance) |

Nothing here exists with the street row off. All of it is presentation inside the STREET block.

### 5.1 Capturing the walls that are really drawn

The settlement mesh picks a cached archetype variant for each building at every rebuild and does not store it. Detail
must therefore take the variant at the moment it is appended. Two hook lines do this (part 22): H01, directly below the
head of `buildSettlementMeshes`, opens a fresh capture map for the settlement and marks its near pieces stale; H02
replaces the variant pick with the same statement followed by `STREET.capture(s, b, v)`, which stores
`{x, z, t, tier, ry, sc, dims, gb}` under `b.xz` (`Math.round(b.x)+','+Math.round(b.z)`) in that settlement's map (a
`WeakMap` keyed by the settlement record). The base height is recomputed in the block as `buildingGroundY(b.x, b.z)`,
a pure read of `hAt`. The capture draws no chance, writes no field of `b`, `v` or `W`, and runs whether or not the street
view is on, so turning the row on later needs no rebuild. Street code never calls `archVariant` or `buildArch`. A record
with no capture yet (grown since the last rebuild) gets no detail until its settlement is rebuilt.

```
index.html :: const v = archVariant(b.t, b.tier, rng);
index.html :: const gy = buildingGroundY(b.x, b.z);
index.html :: return mn + 0.06;
index.html :: const key = t*10+tier;
```

Local geometry is authored in the variant's own frame and placed with `gbAppend(piece, local, b.x, gy, b.z, b.ry, b.sc)`,
the same transform the wall takes.

```
index.html :: function gbAppend(dst, src, x, y, z, ry, s){
```

### 5.2 Facade detail

**Which buildings.** Every captured record except WALL, TOWER and GRANARY whose variant holds a door or window quad, in
every admitted detail piece.

**Finding the openings.** `buildArch` returns only `{gb, dims}`, but doors and windows are the only quads in the
unjittered `PAL.door` and `PAL.window` colours. Scan `v.gb.c` in runs of six vertices; each run of an exact match is one
opening. Take its box from `v.gb.p` and its outward face from the triangle normal. Cache the result per variant.

```
index.html :: function buildArch(t, tier, rng){
index.html :: door: 0x4a3826, window: 0x2f2b26,
index.html :: function addDoor(gb, x, wallZ, hgt){
index.html :: function gbWindow(gb, x, y, z, w, h, nx, nz, glowPhase){
```

**Wall box.** The first 30 vertices of `v.gb` are the first box appended: they give the wall footprint (centred on
z = 1.4 for the temple-tower) and the wall height `wh`. The first vertex colour is the wall base colour.

**Elements** (metres, in the variant's frame; "proud" is the depth out from the wall). Boxes have no underside.

| element | size and place |
|---|---|
| door jambs | two, 0.12 wide, 0.10 proud, floor to door top |
| door lintel | door width + 0.4 wide, 0.18 high, 0.14 proud, at door top |
| plank lines (T0 only) | 3 or 4 flat strips 0.03 wide, 0.05 out from the wall, `PAL.door` x 0.75 |
| window sill | window width + 0.2, 0.08 high, 0.12 proud |
| window lintel | window width + 0.2, 0.10 high, 0.08 proud |
| shutter (T0 only) | flat leaf 0.30 wide, window height, 0.06 out, beside the window; chance 0.33 x instance_frac |
| plinth | 0 to 0.35 high, 0.05 proud, wall base x 0.80 |
| eaves course (building tiers 2, 3) | at wh - 0.14, 0.12 high, 0.05 proud |
| door-head course (building tier 3) | at door top + 0.18, 0.12 high, 0.05 proud |
| withy bands (building tier 1) | at 0.9 and 1.7, 0.08 high, 0.03 proud, `PAL.wattle` x 0.80 |

A plinth or course is a front face and a top face per segment, cut wherever a door or window of that face overlaps its
height, with 0.10 clearance. Trim colour is `PAL.timber` at building tiers 1 and 2 and `PAL.stoneWall2` x 1.08 at tier 3.

**The T0 level.** A T0 piece (70.3125 m) carries the content of its quarter of the parent T1 piece, read from the same
records (the buildings by `b.xz`, the street ground from the parent's record, part 6), with finer ground sampling and
nothing else. It adds, removes and recolours nothing, so a swap between the levels is instant. The elements marked T0
only (plank lines and shutters) and the kerb joints of part 6 are not quad content: they lie in the piece's fine mesh
(5.5), which follows the T0 presence row (in 40, out 46) whatever the quad level, and eases in over `/fade/ms` when
the row arrives.

**Draws.** Eight values per building, in this order: d0 plank count (below 0.5 three, else four), d1 shutter side, d2 to
d7 the shutter chance for window index mod 6. Values are cached per key; a rebuild may pick another variant, and the
choices stay with the plot.

### 5.3 Marble

**Which houses.** Epēshu is the settlement whose `templeName` is the Blue Temple of Thobrauk; its footprint is its own
`s.buildings`. Every building-tier-3 record there turns marble-pale, except WALL, TOWER, KEEP and GRANARY. Other
settlements are unchanged, and the capital wall keeps its present pale tint.

```
index.html :: if(d.templeName) s.templeName = d.templeName; if(d.cityLabels) s.cityLabels = d.cityLabels;
index.html :: templeName:'the Blue Temple of Thobrauk',
index.html :: const cw = wallColFor(tier, rng), cr = roofColFor(tier, rng);
```

**Palette.** The sim has no marble colour. Use marble `#e6e4de`, second tone `#d9d8d3`, trim `#f2f0ea`: cooler and clearly
paler than plaster and both wall stones. These stand until the owner's glance (part 26).

**Skin.** The wall is not rebuilt. Copy each triangle of `v.gb` that is upright (face normal |ny| < 0.1) and whose colour
is wall base x f, each channel within 1e-6, with f one of 1, 0.95, 0.97, 0.91 (box faces); 0.96, 0.864 (gable ends);
0.94, 0.893, 0.9118, 0.8554, 0.846 (temple-tower upper work). Push the copy 0.02 m along its normal and colour it
marble x jitter x f. This takes in walls, gables, the temple-tower shaft and the stone lower storey of a tavern; roofs,
timber, plaster upper storeys and chimneys do not match. A smithy's marble is further multiplied by 0.8 for its soot.
Door and window quads sit 0.04 and 0.045 out, so they stay in front of the skin and no holes are cut.

Jambs, lintels, sills and courses of a marble house take the trim colour; its plinth takes the second tone. Draws: m0
(below 0.6 first tone, else second), m1 jitter 1 +/- 0.03.

The marble exists only in the near mesh. It never passes through `wallColFor` or the shared variant cache, and `meshHi`
colours are never rewritten.

### 5.4 The Blue Temple of Thobrauk

The one landmark facade. The Wood Quay label point lies over open sea, and the sim's generic temple-tower stands inland
and is left where it is. The temple is new geometry on the water at the quay's northern edge.

```
index.html :: {name:'Wood Quay', dx:-95, dz:-150},
index.html :: const SEA_Y = 0;
index.html :: W.waterMask = new Uint8Array(N*N);
index.html :: function hAt(x,z){
```

**Site.** Centre x = `s.x + quay.dx`, z = `s.z + quay.dz - 30` (north is -z). Floor height = the greater of `SEA_Y + 1.6`
and 0.1 above the highest `hAt` of a 5 by 5 spread over the precinct. A stone footing runs from the floor down to 0.5
below the lowest of those heights. No chance and no building list enter the placement, so it never moves as the city
grows. The site stands until the owner's glance (part 26).

**Form** (local metres from the precinct centre at floor height; +z south):

- Precinct 24 x 24, floor pale green `#b9c8a2`; parapet 1.1 high and 0.5 thick, open on the south side from x 8.5 to 11.5.
- Hall, L-shaped. Long wing: centre (-4, -1), 5 wide, 18 deep, walls 6, gable rise 2.6, ridge north-south. Short arm:
  centre (2, 5.5), 7 wide, 5 deep, walls 5, gable rise 2.2, ridge east-west. The angle opens north-east.
- A round stone drum in the angle: centre (2, -2), radius 1.6, height 1.2, 9 sides.
- Four columns, radius 0.28, height 4, at (-0.9, -6), (-0.9, -2), (0.5, 2.3), (3.5, 2.3).
- A lintelled double door 2.2 x 2.8 on the south face of the short arm.
- Window slits 0.45 x 1.5, five on the west wall of the long wing and three on its east, in `PAL.window` with glow phase
  0.7, so the shared shader lights them at night.
- Walls `#e6e4de`, trim `#f2f0ea`, roofs deep blue `#2f5d8c`, ridges `#244a73`, footing `PAL.stoneWall2`.
- Plank causeway 2.4 wide in `PAL.timber` on posts: from local (10, 12) walk south-east in 2 m steps, at most 80 m, to the
  first point with `waterMask` 0 and `hAt` of at least 0.6; the planks slope from the floor to 0.3 above that point. If
  none is found, there is no causeway.

One mesh, at most 1200 triangles, casting and receiving shadow, drawn while the T2 row is on.

### 5.5 Detail pieces and the detail disc

- **Detail piece.** A T1-level quad of the street quadtree: a square of side 140.625 m (9000 / 64) on the grid aligned to
  the world square, id its six-step quadtree path. Facade and surface detail exist only on detail pieces, on their T0
  quarters and in their fine meshes.
- **Which pieces.** While the T1 row is on, every piece meeting the disc of radius `draw_dist_frac * (1.5R + 30)` round
  `CAM.focus` is wanted, nearest first. Pieces count among the stream's leaves (part 3.3): at most
  `floor(calls_budget / 2)` leaves together with the ground quads (15 on the desktop class), attached nearest first
  while the leaves' drawn triangles stay within `floor(2 * tris_budget / 3)` (200000 on the desktop class). Farther
  wanted pieces wait, coarse.
- **One mesh per piece.** Trodden band, facade detail, marble skin and street ground merge into one `gbToGeometry` mesh,
  so a piece is one draw call. It receives shadow and casts none; its `visible` comes from the piece sphere.
- **Fine mesh.** The T0-only elements of a piece (the plank lines and shutters of its buildings, the joints of its
  kerbs) form a second mesh of the piece, its fine mesh, id the piece id followed by `f`. It is wanted only while the
  T0 row is on and the piece or its T0 quarters are drawn, whatever the quad level under the eye. It is built in jobs
  of at most 8000 triangles from the records the piece reads (no new key and no new draw), queued as level T0, held in
  the LRU beside its piece and evicted with it, and counted as one leaf toward the bounds of part 3.3. It holds at most
  24000 triangles, dropping its last items in draw order past that, takes the street detail material, receives shadow
  and casts none. It is its own fading group: it eases in over `/fade/ms` from the T0 row's arrival, or from the frame
  it is first attached while the row is on, and is hidden the frame the row departs.
- **Material.** The street detail material: vertex-colour Lambert with the world shader patch (snow, wetness, night) and
  the street fade, `polygonOffset` factor -4, units -4 (the ribbon uses -3), under its own program cache key.
- **Instancing.** None here. Any `InstancedMesh` that shares `MAT.world` carries `instanceColor` with every slot written
  at creation.
- **Limits.** 600 triangles per building, 90000 per piece; built in jobs of at most 8000 triangles, the mesh appearing
  when the last job ends; staleness as in part 3.7; a new world empties every facade and surface cache.

```
index.html :: W.roadsMesh = mesh;
index.html :: s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);
```

**Device classes** change reach and grain only: the disc takes `draw_dist_frac`; kerb stones, paving flags and the
shutter chance take `instance_frac`. No element is removed and the temple is the same everywhere.

## 6. Street surface (`/surface`)

`street_ground` lies on what the sim already draws: streets (lift 0.55, mid strip 0.60), roads outside settlements
(lift 0.50) and bridge decks. It follows the T1 row, in every settlement of every seed.

```
index.html :: function ribbonInto(gb, ptsIn, w, ramp, yOff){
index.html :: const pts = resample(ptsIn, 8);
index.html :: s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));
index.html :: const flush = ()=>{ if(run.length>1) ribbonInto(gb, run, rd.major?7.8:6.0, PAL.roadDirt, 0.50); run = []; };
index.html :: if(dist2d(p.x,p.z,s.x,s.z) < s.R*0.86){ skip=true; break; }
index.html :: gbBoxRot(gb, ex.x, ex.z, ey.x, ey.z, deckY-0.7, 0.7, 5.8, stone, shade(stone,1.08));
index.html :: MAT.road  = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide,
```

**Segments.** Resample each polyline every 8 m as `ribbonInto` does; roads break into the same runs as `buildRoads` (no
bridge points, nothing within 0.86 s.R of a settlement). A segment belongs to the piece that holds its midpoint. Segments
over river, lake or sea cells get no detail; bridge decks take their own ruts at deck height.

**Ruts.** Two strips 0.18 wide at 0.75 m either side of the centreline, in 2 m lengths, each length left out with chance
0.25. Colour is the low tone of the ribbon's ramp x 0.70. Ruts run on streets, roads and bridge decks, so a bridge far
from any town still has its ground.

**Kerbs** (streets only). Capital: stones 0.22 wide, top 0.12 above the ribbon, `PAL.stoneWall2`. Town: 0.16 wide, top
0.08, the low `PAL.rock` tone. Village: none, only beaten earth and ruts. Stones are 2 / instance_frac m long, laid end
to end, with +/- 5 per cent tone, set just inside each edge of the ribbon. A stone whose centre is within half width plus
0.1 m of another street of the same settlement is left out, which keeps junctions open. **Kerb joints** (T0 only, in the
piece's fine mesh under the T0 row): at each stone end a strip 0.04 m wide over the stone's top and street-side face,
0.005 m proud, the stone's own tone x 0.75.

**Market paving.** In towns and capitals, square flags on a world-aligned grid, side 2 / sqrt(instance_frac) m with 0.06
joints, wherever the cell centre is within 0.30 s.R of the centre. Capital: one of the two `PAL.roadCobble` tones by draw.
Town: `PAL.roadDirt` x 1.10, six flags in ten laid by draw. Leave out wet cells, cells whose corner heights differ by
more than 0.6 m, and cells under a street ribbon.

```
index.html :: // market ward: shops and taverns by the square, shop density decays outward
```

**Doorsteps.** For each door found in 5.2: a slab door width + 0.5 wide and 0.9 deep, from 0.2 below the building base
up to 0.06 above the higher of the base and `hAt` in front of the door. Building bases sit at the lowest of five
heights, so a door can be part buried; the step still shows above the ground. Colour `PAL.stoneWall`, or marble trim at
an Epēshu marble house.

**Draw order** per piece: street segments by settlement, street, segment; then road segments; then paving cells by z
then x. Sixteen values per segment (eight rut lengths, eight kerb tones) and one per cell, drawn whether used or not,
make one record under `st:street_ground:quad.id:0` with `quad.id` the detail piece's id, drawn in one pass from a fresh
stream on a miss and cached. Every build reads that record, a segment's or cell's values by its index in the piece's
draw order: a T0 quarter reads its parent's record and lays the same ruts, kerb tones and paving, and a rebuild over
unchanged streets lays the same stones.

## 7. Ground heights (`/ground`)

`/ground/rule` is `hAt`: street ground follows the existing height function `hAt` for its height, as set out below.

Every street-ground height comes from the existing heightfield: `hAt(x,z)`, the bilinear reading of the sim's 768 by
768 grid corners (nominal 11.72 m apart; 11.73 m as computed, 9000/767). On a street, road or bridge ribbon the ground is
the ribbon's own surface (the triangle covering the point, built from `hAt` at the points resampled every 8 m; on a
bridge the deck height `br.y`) plus the layer's fixed lift; off the ribbons it is `hAt` plus the layer's fixed lift.

| layer | lift |
|---|---|
| trodden band | 0.01 m above the ribbon surface |
| ruts | 0.02 m on a ribbon, 0.015 m on a bridge deck |
| kerb tops | 0.12 m (capital) or 0.08 m (town) above the ribbon |
| kerb joints | 0.005 m proud of the kerb top and street-side face |
| market paving | 0.08 m above `hAt` |
| doorstep tops | 0.06 m above the higher of the building base and `hAt` at the door |

A lift is a drawing choice, not height data. No noise, displacement, smoothing, height map or finer height grid is added
anywhere; `W.H` is never written; the drawn terrain mesh (15.65 m cells) is neither read as a height source nor altered.
No relief is invented: seed epeshu lies wholly inside the `EPESHU_HF` window [1060,1240]..[1860,2040] of the Epēshu
height data, and a procedural seed, which has no such data, uses its own heightfield as it stands. Outside that window there is
no height data and none is made up.

```
index.html :: const N = 768;
```

Where the drawn terrain rises above a ribbon, the ribbon and its detail are both hidden there, as the ribbon is today;
that is not repaired by adding height.

## 8. Props (`/props`)

The small repeated things of the street view: folk, ford stones, halt fittings, gate fittings, way bars and banners.
Every one is instanced; all are presentation, read the sim and write only street-owned meshes.

**Pools.** One `InstancedMesh` per pool serves the whole world. Instance records (position, yaw, size, colour) are held
by their owners: a settlement holds its folk; a gate its leaves, piers, lamps and watch; a crossing its ford stones; a
halt site its fittings; a tidings entry its barrier or banners. Dropping an owner drops its records, and the pool is
refilled from the live records, nearest the focus first, whenever that set changes.

| pool | class | shape | slots | triangles each, at most | day term | casts shadow |
|---|---|---|---|---|---|---|
| `folk` | `crowd` (also the gate watch) | legs, tunic, head, shoulder bundle: four boxes | 192 | 48 | floor(W.clock.day) | yes |
| `ford_stone` | `ford_stones` | flat six-sided stone | 128 | 24 | 0 | no |
| `halt_rail` | `caravan_halt` | tether rail on two posts | 48 | 36 | floor(W.clock.day) | yes |
| `halt_jar` | `caravan_halt` | water jar | 160 | 32 | floor(W.clock.day) | yes |
| `halt_bundle` | `caravan_halt` | roped bale | 96 | 24 | floor(W.clock.day) | yes |
| `gate_leaf` | `town_gate` | plank leaf with two bands | 16 | 48 | none (no draw) | yes |
| `gate_pier` | `town_gate` | stone gate pier with cap | 16 | 24 | none (no draw) | yes |
| `gate_lamp` | `town_gate` | lamp bowl and flame | 16 | 24 | none (no draw) | no |
| `way_bar` | `shut_way` | barred frame with waymark | 32 | 48 | none (no draw) | yes |
| `levy_banner` | `muster_day` | pole and hanging cloth | 64 | 24 | none (no draw) | yes |

With every slot filled the ten pools hold 26048 triangles in 768 slots (76 bytes of matrix and colour per slot) and add
at most ten draw calls and ten scene objects to the colour pass. The near caravan pools (part 10) follow the same rules.

**Geometry and material.** Each pool's base shape is built once with the sim's own box builder and turned into one
geometry, origin at its foot. All pools but `gate_lamp` share one street material, made the way the world material is
made, with the street fade and its own program cache key. `gate_lamp` takes an unlit material of its own, so it reads at
the dark hour, when the sim's windows stay unlit. Every pool carries `instanceColor`, allocated at full capacity by
writing every slot before `mesh.count` is lowered.

```
index.html :: function gbBox(gb, cx, y0, cz, sx, sy, sz, colSide, colTop, opts){
index.html :: // every InstancedMesh sharing MAT.world MUST carry instanceColor: the
```

**Culling, attachment and disposal.** r128 leaves `frustumCulled` false on an `InstancedMesh`; keep it, and set `visible`
from the pool sphere after `camera.updateMatrixWorld()`. A pool is added to the scene when its drawn count first rises
above zero and removed when it returns to zero. The sim's teardown never frees instance buffers and cannot see a detached
pool, so the street's reset runs beside it and calls `dispose()` on each pool mesh, geometry and material.

**Keys and layouts.** Every keyed choice uses the street's keyed stream with `cls` the class id. A layout is drawn from a
fresh stream in one pass: item k takes draws `k*n` to `k*n+n-1`, with `n` fixed per class, whether or not the item is
kept; a rejected item never shifts its neighbours, and a larger count only appends. The finished layout is cached under
its key (a `Map` of at most 32 entries, oldest dropped); the stream itself is not kept. Idle motion comes from `ST.t` and
the item's drawn phase.

| class | id | draws | what the draws set |
|---|---|---|---|
| `crowd` | `s.idx` | 16 per figure | four candidate spots of three draws each; yaw, height, tunic colour, sway phase |
| `ford_stones` | `crossing.id` | 4 per stone | along-offset, side-offset, radius, yaw |
| `caravan_halt` | `route.key` | u0, u1, two counts, then 4 per fitting | dwell (part 10), jar and bale counts, then angle, reach, yaw, colour per fitting |

`town_gate`, `shut_way` and `muster_day` draw nothing: their places come from the gate edge or the tidings site.

**The props.**

- **Ford stones.** Stepping stones every 1.2 m along the way from bank to bank at a ford (part 10), each shifted by up to
  0.15 m along and across, radius 0.35 to 0.55 m, top 0.15 m above `hAt`.
- **Halt fittings.** Two tether rails, three to seven water jars and two to four bales within 6 m of the halt site and
  clear of the way by at least 1 m. The counts come from the third and fourth draws of the day's record, after the dwell
  draws u0 and u1 and ahead of the per-item draws. The clearance steps of the folk apply.
- **Gate fittings.** Two leaves, two piers, three lamps (one on each pier, one by the way) and two watchmen from the folk
  pool at each gatehouse (part 11). Leaf swing and lamp light follow the drawn dark hour; the way past a shut leaf stays
  open.
- **Way bars and banners.** One barred frame for each shut way in force, and for each muster day in force
  `clamp(ceil(s.pop / 600), 1, 4)` banners on poles round its site (two where the site is not a settlement), at the
  snapped place of the tidings (part 17). With no tidings in force the two pools stay detached.

**Bands, rows and device classes.** Folk, halt fittings, ford stones and gate fittings follow the T1 row; way bars and
banners follow the T2 row; no pool draws at R >= 805. Folk follow the "roads and folk" row as well as the street row; the
other pools follow the street row. Wanted instances are those within `draw_dist_frac * (R + 30)` m of the focus; of each
owner's `n`, the first `ceil(n * instance_frac)` in keyed order are drawn. Capacity is the same on every class, and a
full pool drops the farthest records first.

## 9. Crowds (`/crowds`)

`/crowds` is `{key: "st:crowd:s.idx:day", scale: "s.pop"}`: the settlement field that scales the crowd count is
`s.pop`. The count rule, the ward and the placing steps are below.

**Who and how many.** Only capitals and towns. The id is `s.idx`, the settlement's index in `W.settlements`
(settlements are appended and keep their place); the key is `st:crowd:s.idx:day` with day `floor(W.clock.day)`, the same
rule every day. There is no named market day. Wanted folk: `n = clamp(round(s.pop * 0.03), 6, 96)`; a town of 420 has
13, a capital of 2500 has 75.

```
index.html :: W.settlements.push(s);
```

**Where they stand.** The ward is the disc of radius `0.30 * s.R` round the centre, the same measure the sim uses to lay
shops there. It is a trade rule and keeps no ground clear, so every spot is checked. Each figure tries its four
candidates in order and takes the first that passes every step:

1. A candidate is a street spot when its first draw is below 0.7: a point along the `s.streets` segments inside the ward
   (the second draw picks the point by length, the third the sideways offset, up to 0.4 of the street's width).
   Otherwise it is an open spot, uniform over the ward disc (radius from the square root of the second draw, bearing
   from the third). With no street inside the ward, every candidate is an open spot.
2. It lies inside the ward.
3. It is dry: `W.waterMask` is zero at the nearest grid cell.
4. It is clear of every entry of `s.buildings`, walls and towers included: outside the rectangle of the building's
   captured width and depth (turned by `ry`, scaled by `sc`) grown by 0.5 m. A record with no captured size counts as a
   disc of radius `5.5 * sc` metres.
5. It is at least 2.2 m from every stall and the well in `s.props`.
6. It is at least 0.8 m from every figure already placed.

A figure whose four candidates all fail is left out. Height is `hAt(x, z) + 0.6` for a street spot (on the raised
street ribbon) and `hAt(x, z) + 0.06` for an open one.

```
index.html :: if(dd < 0.30){
index.html :: s.streets.push({pts:path, w: s.kind==='village'?4.2:5.2});
index.html :: function idx(ix,iz){ return iz*N + ix; }
index.html :: s.props.push({t:'stall', x:s.x+Math.cos(a)*rad, z:s.z+Math.sin(a)*rad, ry:rr(R,0,6.28), col:pick(R,PAL.canopyA)});
```

**Look and motion.** A figure is 1.5 to 1.8 m tall: legs, a tunic, a head and a shoulder bundle, one shape for all. The
instance colour is drawn from undyed wool, ochre, madder and woad tones and multiplies the shape's vertex colours, so the
shape carries a pale tunic with darker legs, head and bundle. Feet stay where placed; the yaw sways by 0.25 radians on
`ST.t` with the drawn phase.

**When the layout is remade.** When the day, the wanted count `n`, or the settlement's near mesh object changes (the sim
replaces it whenever it rebuilds the town after losses or growth). At most one ward layout is made per frame. Buildings
farther than `0.30 * s.R + 12` m from the centre are skipped before the per-figure steps.

```
index.html :: s.buildings.splice(s.buildings.indexOf(b), 1);
```

Folk draw only in T0 and T1 (the T1 row), with the street view on and the "roads and folk" row on, and arrive with the
common fade. A device class scales the drawn count and the range and never removes the class.

## 10. Caravans on the way (`/traffic`)

Caravans in the sim are pure functions of the sim day: `d_true = clamp((day - departDay)*speed, 0, route.dist)` at
300 m a sim day, one fixed mesh of three beasts and a drover, 10.13 m long, swollen by `clamp(R/300, 1, 6)` so it stays
legible from altitude. They never see one another. This part makes them gain detail as the camera descends, keep their
distance on the way, take turns at one-lane bridges and fords, wait at toll halts, and pass town gates whose leaves shut
at the dark hour. All of it is presentation: the street moves mesh transforms and draws its own meshes; it never touches
`departDay`, `route`, `speed` or any other sim field, and the drawn queue is a closed form of the sim day and the
neighbours.

**Constants.** `s0` 2 m, `T` 4 s, `v0` 1.2 m/s (a donkey's free-walk ceiling), nominal presentation speed v 1.0 m/s.
L = 10.13 m (the mesh at scale 1, z -4.6 to 5.53), F = 5.53 m (origin to front), gap = s_e(v) =
(s0 + vT)/sqrt(1 - (v/v0)^4) = 8.3386 m, so L + gap = 18.4686 m centre to centre. `speed` is the agent's own `a.speed`
(300 m per sim day), used only to turn metres into sim days. The constants stand until the owner's glance (part 26).

### 10.1 Caravan tiers

Tiers are chosen by R, the same R the radius tiers use. The ladder is one render-side state for the whole view,
`ST.carTier`: `out`, `far`, `mid` or `near`. Every tick the state steps down while R is below the next finer tier's
`in_R`, then steps up while R is above the current tier's `out_R`, repeating until it holds still. It resets to `out` on
every forge and on a context restore and is stepped again in the same frame, so a jump from R 11000 to R 120 lands in
`near` at once.

| tier | in_R | out_R | drawn as |
|---|---|---|---|
| far | 620 | 680 | the far marker: the caravan's own mesh at today's place and today's swollen scale, a dot on the way; the street writes nothing to it |
| mid | 360 | 420 | the current mesh pinned to true size (scale 1) on its drawn place |
| near | 230 | 270 | individual animals and load from instanced pools; the caravan's own mesh scaled to 0 once the pools have eased in |

- All six thresholds lie inside T2 [150, 700). `near` therefore holds at every R < 230, covering the whole of
  `caravan_near`'s bands T0..T1, and the existing caravan keeps T3..T4 untouched. Each `out_R` sits below the next
  coarser tier's `in_R` (270 < 360, 420 < 620), so the ladder never skips a rung ambiguously.
- From R 680 outward, and so at every R >= 2200, the street writes no caravan transform: the drawing equals the street
  view off. The settlement near/far swap is left alone.
- Mid pins scale 1: between R 300 and 420 today's mesh would be 1 to 1.4 times true size, and true size keeps a string
  shorter than the bridge decks and gate passages it uses.
- No frozen view radius (9, 30, 60, 120, 200, 600, 2300, 11000) lies inside a hysteresis pair, so each of them has one
  tier whatever the camera did before.
- The tier state decides only what is drawn, never where: every drawn place below is a pure function of the sim day, the
  neighbours and the current R.

### 10.2 Where a caravan is drawn

The caravan pass runs every tick in `STREET.agents()`, directly after `updateAgents()` and `updateArmies()` and before
`updateCamera`, so the follow camera and picking see the drawn place. It works on sorted copies of the kind-caravan
agents and recomputes every stage from `W.agents` and `W.clock.day`; no queue data survives a frame. Each stage only ever
lowers a distance.

**Stage 1: holds at crossings and halts.** Every route has a list of spans, computed from geometry alone and memoised per
route object (recomputed when `W.bridges`, `W.rivers` or the destination's `s.wall` object changes; dropping the memo
changes no drawn place):

- **One-lane bridges.** Every `W.bridges` span whose midpoint lies within 7 m of the route polyline (the same 7 m that
  lifts travellers onto the deck). On the route its span runs from the projected midpoint minus half the deck length
  minus 3 m to plus the same (the deck overruns each end by 3 m). Its side is the sign of the route tangent against the
  bridge axis b - a. Id `bridge.xz`: the rounded midpoint.
- **Fords.** Every crossing of the route polyline with a `W.rivers` polyline (`segInt`) lying more than 7 m from every
  bridge span: no deck lifts the way there. Span: the crossing arc plus and minus half the river width
  (`(rv.pts[j].w || 16)/2`) plus 3 m. Side: the bank the caravan starts from (the sign of the river tangent crossed with
  the route tangent). Id `crossing.id`: the hit rounded to whole metres.
- **Toll halts.** Where a route enters its destination's walls: the first crossing of the route polyline with a gate
  edge of the destination (the `s.wall` edge chosen for an `s.gates` bearing, as in part 11). Its hold point is 12 m
  before that crossing.
- **Waystations.** A route to an unwalled destination has a waystation instead, at the first route point within `s.R` of
  the destination centre: fittings, and no dwell.
- Halt and waystation sites within 12 m of an earlier site (in route-key order) merge into it; the merged site keeps the
  lowest route key for its fittings.

For a bridge or ford, the hold point is eta = span start - F - s0 (front of the string s0 short of the span, never below
0), and `t_in` = departDay + eta/speed is the sim day the true centre reaches it. The crossing set is every live caravan
on any route that crosses the span (routes are per ordered settlement pair and share roads and bridges). It is ordered by
`t_in`, then departDay, route key and goods index, and released in turn:

    r_k = max(t_in_k, last_same + (L + gap)/speed, last_other + (2*s0 + span + L)/speed)

where `last_same` and `last_other` are the latest releases so far going the same way and the other way. The same way
follows at queue spacing; the other way waits until the span is clear; nobody is passed over, because the order is
arrival order. One-lane turn-taking draws no number; the obstacle keys `st:one_lane_bridge:bridge.xz:day` and
`st:ford_stones:crossing.id:day` name the crossing sets, and only the ford's stepping stones are laid from the latter
(day term 0).

A toll halt's members are its route's caravans in arrival order. Its schedule for sim day n is the record of
`makeStream(W.seed+':st:caravan_halt:'+route.key+':'+n)`, drawn once and cached per key, in this order: u0, u1, the jar
count, the bale count, then four draws per fitting. A caravan reads the record of the whole sim day n on which its true
centre reached the hold point: the halt is manned when u0 < 0.6 and then holds a dwell of 0.04 + 0.08*u1 sim days, else
0, so a dwell never changes while a caravan waits. Release: `r_k = max(t_in_k + dwell_k, r_(k-1) + (L + gap)/speed)`. The
fittings drawn today read the record of n = `floor(W.clock.day)`.

The lag at each span is a closed form of the day D:

- D <= t_in: drawn = d_true (no lag);
- t_in < D < r: drawn = eta (waiting at the hold point);
- D >= r: drawn = min(d_true, eta + 1.5*(D - r)*speed) (catching up at half again the sim rate).

`d1` = d_true minus the largest lag over the route's spans.

**Stage 2: one line at a crossing.** For each bridge and ford, per side and in release order, take u = eta - d1 (metres
before the hold point). A follower is pushed back to at least its predecessor's u' + L + gap:

    u'_k = u_k + z(u_k) * max(0, u'_j + L + gap - u_k)

with z = 1 from 150 m before the hold point until the follower's rear has cleared the span (u >= -(span + 2*s0 + L)),
fading linearly to 0 over the next 40 m, and 0 beyond. `d2` = the smallest of d1 and every span's eta - u'. Caravans of
different routes thus keep one line where they share a crossing.

**Stage 3: the route queue.** Per route, a sorted copy (departDay, then goods index; never `W.agents` itself):

    d_vis[0] = d2[0];  d_vis[k] = min(d2[k], d_vis[k-1] - (L + gap))

Away from crossings d2 = d_true, and this is the plain queue. The gap is the equilibrium gap of the intelligent driver
model (IDM) at one nominal speed, a constant per queue, so the spacing never steps when a crossing holds the line. The model is
never integrated per frame (30 and 60 frames per second would differ), never fed the sim's 300 m a sim day as v, and its
noisy acceleration is never used: only the zero of its deterministic acceleration enters, as the constant gap.

Results, for every caravan and every day: d_vis <= d_true; the drawn order on a route is departure order; drawn arc
clearance on a route is at least gap (8.34 m), so at least s0. On bends the chord can be shorter than the arc. A caravan
whose d_vis is below 0 (several left together) is hidden by scale 0 at its route start until its turn comes, and the pick
hook (H06) skips it while it is hidden.

**Showing the offset.** The offset is shown only in `caravan_near`'s bands, through a weight that is a pure function of
the current R:

    w(R) = 1 - smooth((R - 125)/25)        drawn distance = d_true - w(R) * (d_true - d_vis)

w is 1 at R <= 125 and 0 at R >= 150. From R 150 outward caravans stand on their true places, as today; the near pools
and the mid mesh at R 150 to 360 draw the true place too.

**Way side.** Caravans keep 1.2 m to the right hand of their heading, so the two directions on one road pass side by
side. The offset is weighted by `1 - smooth((R - 300)/60)` (none above R 360, where strings are swollen markers) and
eased to 0 over the 8 m before and after every bridge or ford span, so one-lane spans are crossed on the centre line. The
right hand of heading (tx, tz) is (-tz, tx) normalised.

**Placement.**

    p = routePos(route, drawn distance)
    x, z = p + way-side offset
    y = roadY(x, z) + 0.12 + sin(drawn distance * 0.9) * 0.05
    rotation.y = atan2(p.tx, p.tz)

`routePos` is a pure read and `roadY` lifts the string onto a bridge deck. Nothing in placement reads `ST.t`, so a still
sim draws still caravans; near beasts bob by the same term with a phase of 2.1 per slot.

**The queue digest.** `ANNALS.street.queueHash()` returns the `xmur3` digest of every caravan's trip key, d_vis rounded to
1 cm and hidden flag, sorted by trip key and taken before the R weight. No stage reads dt, so it is the same at any frame
rate and after any partition of whole sim days.

### 10.3 Near strings

- **Pools.** One instanced pool per prop type: beast, pack load, cart, drover (four draw calls). Every slot's
  `instanceColor` is written at creation, spare capacity included, and `needsUpdate` is set after writes. Pools are sized
  for 36 strings, the spawn cap; a string beyond capacity keeps the mid drawing. `frustumCulled` stays false and
  `visible` comes from `Frustum.intersectsSphere` on a pool sphere, after `camera.updateMatrixWorld()`.
- **Arrival.** On entering `near` the pools ease in over the common 250 ms fade of `ST.t`; when the ease ends the
  caravan's own mesh is set to scale 0. On leaving `near` the mesh returns at once and the pools hide. A caravan drawn by
  the pools stays pickable through its own (zero-scaled) mesh position, which stands on the drawn place.
- **Footprint.** A string keeps the mesh footprint, z -4.6 to 5.53, so L and the queue hold: a pack string is three
  donkeys at z -4, 0 and 4 with a pack on each; a cart string (chance 0.25) is a draught donkey at z 4 and a two-wheeled
  cart over z -4.0 to 1.6. The drover walks at x 0.55, z 5.4. Width stays under 1.6 m, so with the 1.2 m way-side offset
  two strings pass clear.
- **Keyed look.** `makeStream(W.seed+':st:caravan_near:'+a.trip+':'+Math.floor(a.departDay))`, where `a.trip` joins the
  route key (`si+'>'+di`, from the source and destination indices in `W.settlements`), departDay and goods index with
  `,`. The record (string kind, hide tint within 5 % of the mesh hide 0x7a6248, drover's tunic from a five-dye palette) is
  drawn once and cached per key; the record is dropped when its caravan leaves `W.agents`. A string keeps its beasts for
  the whole trip.
- **Loads by goods.** grain 0xc8a860 sacks, fish 0x8f9aa0 baskets, timber 0x7a5a3a logs, ore 0x5a5650 panniers, tools
  0xa8743c bronze bundles, cloth a keyed dye from the drover palette, wine 0x8a3a2e jars.
- **Cost.** At most 30240 triangles for 36 strings (beast 160, load 60, cart 120, drover 60), four calls, four objects.
  From degradeStep 2 the pools stop casting shadows; nothing is removed.

### 10.4 Rows, device classes and the sim

- The "roads and folk" row governs `caravan_near` and `caravan` (and the ship and host meshes, part 15): off, the pass
  sets every such mesh to scale 0 and hides the pools at every R, and the pick hook skips those meshes. That row is the
  only write above far's `out_R`.
- Device classes never move caravan thresholds and never thin strings: each string is a sim agent, and there are at most
  36.
- Ships and hosts are not queued and keep today's drawing.
- Nothing here writes sim state; the `simDays(400)` fingerprint is identical with the street view on, off and never
  loaded.

**Accepted differences.** A leader's removal on arrival moves its followers forward at once (up to about 34 m). A
lagging drawn caravan may show ambush dust ahead of itself, or vanish short of its destination when it arrives in the
sim. Caravans of different routes on one stretch going the same way are spaced only at crossings. On bends the chord
between two strings can be shorter than their arc gap.

```
index.html :: function routePos(route, d){
index.html :: a.mesh.position.set(p.x, y, p.z);
index.html :: a.mesh.rotation.y = Math.atan2(p.tx, p.tz);
index.html :: const sc = clamp(CAM.radius/300, 1, 6)
index.html :: a.mesh.scale.setScalar(sc);
index.html :: for(const mz of [-4, 0, 4]){
index.html :: gbBox(gbC, 0.55, 0, 5.4, 0.3, 1.0, 0.26,
index.html :: _lv.copy(a.mesh.position).project(camera);
index.html :: for(const a of W.agents.slice()){
index.html :: if((day - a.departDay) * a.speed < a.route.dist) continue;
index.html :: spawnAgent('caravan', src, best.dst, g, qty, best.rt, day);
index.html :: if(nCar >= 36) return;
index.html :: const a = { kind, src, dst, good, qty, departDay: day, route,
index.html :: const GOODS = ['grain','fish','timber','ore','tools','cloth','wine'];
index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});
index.html :: const rt = W.routes.get(si+'>'+di);
index.html :: const seg = p.e.rev ? p.e.pts.slice().reverse() : p.e.pts.slice();
index.html :: const SPEEDS = [0, 0.1, 1, 5, 30, 120];
index.html :: battleDust(p.x, p.z, day);
index.html :: const smooth = t=>{ t=clamp01(t); return t*t*(3-2*t); };
index.html :: W.bridges.push({ a: A, b: B,
index.html :: if(W.bridges.some(br => dist2d((br.a.x+br.b.x)/2, (br.a.z+br.b.z)/2, hit.x, hit.z) < 45)) continue;
index.html :: const half = (rv.pts[j].w || 16)*0.5 + 9;
index.html :: function segInt(a, b, c, d){
index.html :: W.rivers.push({ pts: poly, main });
index.html :: function roadY(x, z){
index.html :: if(dist2d(x, z, br.a.x + dx*t, br.a.z + dz*t) < 7) y = Math.max(y, br.y);
```

## 11. Town gates at the dark hour (`/gates`)

`/gates/clock` is `render`: gate leaves follow the drawn dark hour, the render clock, never the sim day. The sim day and
the light day are decoupled, so a sim-side gate schedule cannot exist, and the leaves never hinder a caravan.

- **When.** The gatehouse step runs in `STREET.frame`, after `updateSkyAndLight` in the same tick, and recomputes the drawn
  dark hour exactly: `smooth((_sunDir.dot(_tamarDir) - 0.955)/(0.985 - 0.955)) * clamp01(Math.asin(_sunDir.y)*6)` (since
  `_sunDir.y = sin(sunElev)`). It never reads `W.clock.day` or `W.eclipseUntil` (the omen eclipse is another thing).
- **Swing.** Shut fraction f = smooth((darkHour - 0.3)/0.2): the leaves begin to swing at 0.3 and are fully shut while the
  drawn dark hour is >= 0.5; leaf yaw = (1 - f) * 90 degrees from shut. The dark hour rises over a few seconds of
  light-day time, so the swing reads as motion with no carried state.
- **Where.** One gatehouse per gate edge: the `s.wall` edge whose midpoint bearing is nearest an `s.gates` bearing (ties
  to the lower edge index), the edge `buildTownWall` left open. The gatehouse is centred on the edge midpoint and slid
  along the edge, if needed, until its 14 m width (two 3 m piers, an 8 m passage with two 4 m leaves) stands at least
  4 m clear of every route crossing that edge. Gate edges are 56 to 110 m long, so the way beside it stays open: shut
  leaves stand beside the gate watch (two watchmen at the passage) with the way clear, and caravans pass as before. If
  no clear place exists the gatehouse stands with its leaves open. There is no chance in any of it.
- **Lamps.** Three lamps per gate (one on each pier, one by the way at the watch) glow by max(darkHour,
  `SH.uNightG.value`) times a flicker 0.9 + 0.1*sin(7*`ST.t` + 2.4*k) for gate k, on a street-owned unlit material.
  Windows do not light at the dark hour (they need the sun below the horizon), so the lamps are the street's own term.
- **Presence.** Gates draw only in T0..T1 with the street view on, arriving and leaving by the T1 row; at most four draw
  calls (the shared gate and folk pools) and 2000 triangles per walled settlement in range.
- **Words.** Player text is exactly "the gates shut at the dark hour".
- **Canon.** Unconfirmed: one STREET constant `gatesShutAtDarkHour` (default true); an owner veto sets it false, the
  leaves stay open, and nothing else changes.

```
index.html :: s.wall = pts;
index.html :: if(best>=0 && !gateEdges.has(best)){ gateEdges.add(best); s.gates.push(ea); }
index.html :: _sunDir.set(Math.cos(sunElev)*Math.cos(az), Math.sin(sunElev), Math.cos(sunElev)*Math.sin(az));
index.html :: const darkHour = smooth((_sunDir.dot(_tamarDir) - 0.955) / (0.985 - 0.955)) * clamp01(sunElev*6);
index.html :: const _tamarDir = new THREE.Vector3(-0.665, 0.244, -0.706);
index.html :: SH.uNightG.value = night; WATERU.uNight.value = night;
index.html :: renderTod = (renderTod + (dt/300) * (nightNow ? 2.9 : 1)) % 1;
```

## 12. Sky: the cloud deck and the shadows row (`/sky`)

| piece | what it is | layers row | where |
|---|---|---|---|
| cloud deck | a high layer of flat cloud puffs and their drifting shadows on the ground (new, street only) | clouds | the T2 row |
| sun shadows | the sim's existing shadow map | shadows | as today (R < 1650) |

The sky sphere, Tamar's dark hour, the light and the existing distance fog are left exactly as they are. Everything here
is presentation: it reads the sim's weather and day and writes neither.

**The weather the sky reads.** The sim holds one weather state for the whole realm: clear, overcast, rain, storm or snow,
with a wind angle in radians, re-rolled every few days on its own history stream. STREET reads `W.weather.state`,
`W.weather.wind` and `W.clock.day` and never assigns to any of them.

```
index.html :: W.weather = { state: 'clear', until: 0, wind: 0 };
index.html :: function tickWeather(day){
index.html :: wt.wind = rr(R, 0, 6.28);
```

### 12.1 Cells and keys

The deck is a grid of square cells, 512 m on a side, in a frame that drifts with the wind.

- Drift offset: `ox = cos(wind) * 6 * ST.t`, `oz = sin(wind) * 6 * ST.t` (6 m per second of presentation time).
- A world point (x, z) lies in cell `ix = floor((x - ox) / 512)`, `iz = floor((z - oz) / 512)`; `cell.id` is the text
  `ix,iz`, and `day` is `floor(W.clock.day)`.
- Each cell takes its record from `makeStream(W.seed+':st:cloud_deck:'+cell.id+':'+day)`.

A cell has 4 puff slots. For each slot, in order, the stream gives five numbers: presence, x within the cell, z within the
cell, radius (90 to 220 m) and stretch (1.0 to 1.8 along the wind). All five are drawn even when the slot stays empty, so
a change of cover adds or removes puffs without moving the others. A slot is filled when its presence number is below the
state's cover. Records are cached by cell key in a `Map`; when the day changes, entries of older days are dropped once the
crossover below has ended; the map is cleared on every forge.

### 12.2 Cover by state

| state | cover | shadow strength | puff colour |
|---|---|---|---|
| clear | 0.15 | 0.18 | 0xf2efe6 |
| overcast | 0.75 | 0.22 | 0xb9bcc0 |
| rain | 0.85 | 0.24 | 0x969ca6 |
| storm | 0.95 | 0.30 | 0x6f7480 |
| snow | 0.80 | 0.16 | 0xd6dae0 |

These are starting values, set by design and tuned by eye.

### 12.3 The puffs

- One `InstancedMesh` on a street-owned `MeshBasicMaterial` (transparent, `depthWrite` off, fogged, front side only); it
  never uses `MAT.world`.
- Geometry: a 12-segment circle turned to face down; only the front side draws, so an eye above the deck sees nothing of
  it. Height y = 1400 m.
- Grid: 7 by 7 cells centred on the cell under `CAM.focus`, so at most 196 puffs, 2352 triangles, one draw call and one
  object.
- Night: multiply the puff colour by `1 - 0.7 * SH.uNightG.value`.
- `frustumCulled` stays false; set `visible` from a conservative sphere round the whole grid, after
  `camera.updateMatrixWorld()`.

### 12.4 Cloud shadows on the ground

Cloud shadows belong to the clouds row, not the shadows row. They are a shader term, so they stay when sun shadows are
held off.

- STREET keeps a 128 by 128 `DataTexture` (linear filter) covering the 3584 m grid and paints one soft disc per filled
  slot, from the same slot numbers as the puffs, so each shadow lies straight below its cloud. It repaints only when the
  centre cell, the day or the state changes; drift moves the uniform origin and needs no repaint.
- STREET wraps the existing `onBeforeCompile` of `MAT.world` and `MAT.road` from inside its own block: it calls the
  original first, then adds the uniforms `uCsMap`, `uCsOrigin`, `uCsInv`, `uCsK` and, after the colour fragment chunk,
  multiplies `diffuseColor.rgb` by `1.0 - uCsK * mask`, the mask read from `vWPos.xz` and 0 outside the texture. No
  existing line changes. It sets a `customProgramCacheKey` of its own on both materials and `needsUpdate = true`. The
  street's own Lambert materials carry the same term. This term is the only thing the street ever adds to `MAT.world`
  or `MAT.road`: never a fade uniform or a discard.
- It is installed once per page, the first time the deck is wanted; a page that never turns the street view on never
  installs it.
- `uCsK` is the state's shadow strength times `1 - SH.uNightG.value`, and 0 whenever the deck is not drawn, which leaves
  every ground pixel as before. Water has its own shader and takes no cloud shadow.

```
index.html :: .replace('#include <color_fragment>', '#include <color_fragment>\n'+
```

### 12.5 When it draws, and how it eases

- The deck and its shadows draw when the street view is on, the clouds row is on and the T2 row is on (arrives below
  R 700, departs at R >= 805). Otherwise the mesh is hidden and `uCsK` is 0. At R >= 2200 nothing of it exists on screen.
- On arrival opacity and `uCsK` rise from 0 over the common 250 ms of `ST.t`; leaving is immediate.
- A change of day or state crosses over within 250 ms of `ST.t`: the old layout fades out over 125 ms, the new one is
  painted at zero strength and fades in over 125 ms. A further change that arrives meanwhile is taken up when the cross
  ends.
- Quality ladder steps do not hide the deck.
- **Device classes** scale the deck and never remove it: `draw_dist_frac` shrinks the grid to the nearest odd number of
  cells, at least 3 (0.7 gives 5 by 5); `instance_frac` keeps only the first `ceil(4 * instance_frac)` slots of each cell.
  The kept puffs stand where they stand on a desktop.

### 12.6 The shadows row

The sim already declares the switch and reads it each frame; nothing writes it today.

```
index.html :: let shadowsOn = true;
index.html :: const shadowRes = DEVICE.phone ? 1024 : 2048;
```

- The row is on by default, which is today's look.
- STREET assigns `shadowsOn = !streetOn || rowShadows`: with the street view off, shadows are as today whatever the
  sub-row holds. The STREET block sits inside the sim's one enclosing function, so the name is in scope.
- While `degradeStep >= 3` the row is disabled and reads "held off for speed". It is re-read every frame, because the
  ladder moves both ways; the stored choice of the row is kept and returns when the step falls.
- STREET never writes `degradeStep`, and leaves the shadow range, the map size and the terrain's shadow casting as they
  are.

## 13. Fog (`/fog`)

Fog is a seeded function of (place, tidings-snapshot sim day), with no sim weather state and no clock of the real world.
The atlas function that will compute it does not exist yet. The fog source is therefore `absent`, the helper list is
empty, and STREET draws no fog. This is a recorded gap: nothing is invented to stand in for it.

When the atlas gains the function in its `/* FILIGREE */` block, the change that adds fog copies it byte for byte into
the STREET namespace, together with each helper it calls, sets `/fog/source` to `filigree:<function name>` and lists the
helpers. If a helper is a generator name that part 20 forbids, that same change lifts the ban for the copied span only.
The copy adds no fog state to `W.weather`. The existing distance fog, which rain, storm, snow and winter draw closer,
stays untouched.

```
index.html :: const fogFar = clamp(4200 + R*2.3, 5200, CAM_FAR) * (1 - 0.20*sw[3])
```

## 14. Weather density (`/weather`)

The sim has one `Points` object of 1500 drops or flakes, built by `buildPrecip` and moved by `precipFrame`; no draw range
is set on it today.

```
index.html :: function buildPrecip(){
index.html :: const n = 1500;
index.html :: function precipFrame(dt){
```

| step | row text | drawn points |
|---|---|---|
| 1 | full | 1500 |
| 0.75 | three-quarters | 1125 |
| 0.5 | half | 750 |
| 0.25 | quarter | 375 |

- After `precipFrame` (from `STREET.frame`), STREET calls `W.precip.geometry.setDrawRange(0, Math.round(1500 * step))`
  whenever the wanted count differs from the current one. A forge builds a new geometry, so the check runs every frame.
- The wanted count is 1500 when the street view is off or the T2 row is off.
- The default step is the device class's `weather_step` (desktop full, phone half); the player's choice on the row
  overrides it.
- Only the draw range changes. All 1500 positions still move as before, and no new number is drawn; the points were laid
  out at random, so any leading run of them fills the whole box.
- Clear and overcast show no points at any step, as today.
- Roof masks are not built: dropping the points over roofs would make the drawn count depend on where each drop stands,
  so it could not be held at the step's figure. This is a recorded gap: rain and snow still pass through roofs.

## 15. Layer rows (`/layers`)

`/layers` is `{param: "street", rows: [...]}`: one master row and four sub-rows. Top to bottom in the layers panel the
rows stand in this order, which is also the order of `/layers/rows`: street, roads and folk, clouds, weather, shadows. Rows only; no new keys, and the keydown
handler stays byte-identical.

```
index.html :: window.addEventListener('keydown', e => {
```

| row label | default | governs |
|---|---|---|
| street | off | every new street class that has no sub-row, the tidings props included |
| roads and folk | on | `caravan_near`, `caravan`, `ship`, `army`, `crowd` |
| clouds | on | `cloud_deck` (deck and its shadows) |
| weather | device step | the drawn count of the precipitation points |
| shadows | on | the sun's shadows |

### 15.1 Where the rows sit

The STREET block builds the rows with `createElement` on the first `STREET.frame` that finds a ready scene (whatever the
street state, since the master row is how the view is turned on) and appends them to `#ovMenu`, after `#overlayRow`, in
their own container `#stRows`. They stay outside `#overlayRow`: its buttons are exclusive overlay modes, every one wired
to `setOverlay`.

```
index.html :: <div id="ovMenu" class="parch hidden">
index.html :: <div id="overlayRow">
index.html :: document.querySelectorAll('#overlayRow button').forEach(b => {
```

Each row is a `<button type="button">` showing its label, with `aria-pressed` for on and off. The block injects its own
style element. The rows fit both menu layouts: the narrow 148px column, where a long label wraps, and the wide scrolling
sheet of the small-screen rules. On a coarse pointer each row is at least 44 CSS px tall
(`@media (pointer:coarse){ #stRows button{min-height:44px} }`). No row is ever a floating control.

```
index.html :: #ovMenu{position:fixed;top:52px;right:12px;z-index:24;padding:8px 10px;width:148px}
index.html :: #ovMenu{max-height:60dvh;overflow-y:auto;z-index:25;width:min(308px, calc(100vw - 70px))}
```

### 15.2 Behaviour

- **street.** Off until the hash says `street=1`. A tap turns it on or off and rewrites the hash with
  `history.replaceState`, adding or removing `street=1` and keeping every other param. The default stays off until the
  owner flips it, which waits for the finished review of the street view and the owner's own device run (part 4).
- **While street is off** the four sub-rows are disabled and dimmed, and every existing class draws as today: the
  sun-shadow switch is true and the rain and snow draw at full count.
- **Sub-row choices** last for the session and survive a reforge. They are not written to the hash or to the device.
- **roads and folk off.** Crowds and caravan strings are not drawn. The existing caravan, ship and host meshes are hidden
  by scale 0, written each frame by `STREET.agents()` after the sim has posed them and before the camera moves; the sim's
  own pose step restores the scale on the next frame after the row is turned on again. A hidden mesh cannot be picked:
  the pick hook (H06) skips any agent or host the street has hidden this frame. The minimap and the full chart are
  unchanged.
- **clouds off.** The deck and the cloud shadows are both absent.
- **weather.** A tap cycles four steps: full, three-quarters, half, quarter. The row reads `weather: <step>`. It starts at
  the device class's `weather_step` and applies only while the street view and the T2 row are on (part 14).
- **shadows.** The row writes the existing switch `shadowsOn`. Off means the sun casts no shadow at any height. While
  `degradeStep >= 3` the button is disabled and reads `shadows: held off for speed` (part 12.6).

```
index.html :: updateAgents();
index.html :: for(const a of [...W.agents, ...(W.armies||[])]){
index.html :: function chooseDevice(){
```

## 16. Hash and parser (`/hash`)

`/hash` is `{params: ["street"], consumes: ["notices"], parser: {pattern: "(?:^#|&)s=", sites: 2}, table: [...]}`. This
work lands first (slice S0); `notices=` is read only after it.

**The fault.** Both places that read the seed match `s=` anywhere, so any param ending in `s` that stands before it is
taken as the seed: `#notices=u&s=a` reads seed `u`.

```
index.html :: const m = location.hash.match(/s=([^&]+)/);
```

Both sites (the hashchange listener and boot) become, by hook lines H04 and H12:

```js
const m = location.hash.match(/(?:^#|&)s=([^&]+)/);
```

Decoding stays as today, so every existing link parses the same.

**Writers.** Seven places write `#s=`, and each drops every other param today:

```
index.html :: history.replaceState(null, '', '#s='+encodeURIComponent(s));
index.html :: history.replaceState(null, '', '#s=epeshu');
index.html :: const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);
index.html :: seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }
index.html :: if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));
```

The first literal stands for three of the seven (the reforge button, the custom-map forge and the clear button). Boot
(H13) and the copy-link button (H03) are rewritten in place to use `STREET.hashFor(seed)`, which returns
`'#s='+encodeURIComponent(seed)` followed by `'&'+param` for each kept param, raw and in order. The other five (the
reforge, Epēshu, custom-map forge and clear buttons, and `ANNALS.seed`) each write `#s=<seed>` and then call `forgeWorld`
in the same task; the forge hook H07 runs synchronously at the top of `forgeWorld`, before its first `await` and before
the `forging` guard, and puts the kept params back with `history.replaceState`. `replaceState` fires no hashchange, so
nothing re-enters. So a load of `#street=1` with no seed becomes `#s=epeshu&street=1`, `ANNALS.seed` from
`#s=epeshu&street=1` leaves `#s=x&street=1` at once, and the copied link carries every param.

**Reading `street` and `notices`.** `STREET.readHash(h)` runs at both parse sites (H04, H12):

- `street` is on only for `/(?:^#|&)street=1(?:&|$)/`; any other value, or none, is off.
- `notices` is `/(?:^#|&)notices=([^&]*)/`, decoded inside `try`, with the raw text used if decoding fails.
- Both are read at boot and in the hashchange listener, on every change, whether or not the seed changed. The listener
  keeps today's seed and goto behaviour, except that a change to `street=` or `notices=` alone does not re-fly the goto
  (H05, through `STREET.hashOnly`). A row tap or a file import applies its own state directly.

```
index.html :: window.addEventListener('hashchange', ()=>{
index.html :: else applyGotoFromHash();
index.html :: const gm = location.hash.match(/goto=([^&]+)/);
```

A street param name matches `^[a-z]+$`, does not end in `s`, and is not `s`, `goto` or `filigree`. Because the goto match
is unanchored, no new name may end in `goto`. `street` is the only new name; `notices` is consumed, not owned.

**Parse table.** `seed: null` means the hash names no seed, and boot then forges `epeshu`.

| hash | seed | goto | street |
|---|---|---|---|
| `#s=epeshu` | epeshu | null | off |
| `#s=a&goto=B` | a | B | off |
| `#goto=B&s=a` | a | B | off |
| `#notices=u&s=a` | a | null | off |
| `#s=a&street=1` | a | null | on |
| `#street=1` | null | null | on |
| `#notices=u` | null | null | off |
| `#notices=kept&s=epeshu` | epeshu | null | off |
| `#s=a&street=0` | a | null | off |

## 17. The herald's tidings (`/notices`)

`/notices` is `{schema_source: "bible", fixture: "fixtures/tidings.json", classes: ["shut_way", "muster_day"]}`. The
player reads "the herald's tidings", "shut ways" and "muster days". The two classes draw only from a tidings snapshot,
never from sim state, and only while the street view and the T2 row are on. A snapshot travels outside the release;
nothing is pushed mid-cycle to change it.

### 17.1 Accepted forms

The loader accepts two forms and turns both into one record list `{cls, kind, start_ab, end_ab, place, text, voice, at}`.
Days are A.B. days; sim day `d` is A.B. day `494280 + d`.

1. **The contract form**, `annals-notices/1`: `{schema, date, made, seed, sim_days, cried_ab, notices[]}`. The kind alone
   decides the class. Shut ways: `flooded_ford`, `rockfall_pass`, `plague_gate`, `war_gate`, `hunger_gate`,
   `bandit_road`. Muster days: `levy_muster`, `army_afield`, `bandit_hold`, `dragon_flight`, `dark_hour`.
2. **The committed sample**, `docs/street/fixtures/tidings.json`: `{date, frozen, seed, day, schema_source, shut_ways[],
   muster_days[]}`, days in sim days, `cried_ab = 494280 + day`. A shut way `{route, from_day, to_day, kind}` gives
   `start_ab` and `end_ab` from its two days; a muster day `{settlement, day, kind}` starts and ends on its own day.
   `route` must match `^\d+>\d+$` and `settlement` `^\d+$`. The sample is made for seed `epeshu` at day 120: one shut way
   on route `0>10` (days 120 to 121) and one muster day at settlement `0`, the capital.

Limits: at most 262144 bytes, `JSON.parse` only, at most 200 entries, each entry checked alone and a bad one dropped, a
bad file treated as a failed load, every string set through `textContent`, nothing written to the console.

A contract-form entry is **in force** when `end_ab` is null or `end_ab >= cried_ab`; a sample entry when
`start_ab <= cried_ab <= end_ab`. Both compare against the file's own day, never the sim's day or the device clock.

### 17.2 Loading and keeping

- `notices=<url>`: resolved against the page, https or same-origin only, fetched with `cache:'no-cache'`. A cross-origin
  source adds "cried from <host>" to the list.
- "Post tidings from a file": `<input type=file accept=".json,application/json">`, the same checks, no fetch. It is shown
  as current, kept, and the hash gets `notices=kept`.
- `notices=kept`, or `street=1` with no `notices` param: the device keep, with no fetch.
- With the street view off and no `notices` param nothing is read, fetched or shown.

Every load that passes replaces the keep with the file's text: the Cache API cache `filigree-notices`, key
`<sim directory>notices-kept.json`, where there is a secure context; otherwise local storage
`filigree-notices-kept:<sim directory>`. The directory is part of the key, so the sim and the atlas never overwrite each
other. Showing the keep is not a load. If the sim already holds a tidings line and keep from the table-map work when this
is built, the STREET block reads that snapshot, adds the sample form to its loader and adds only the drawing: one keep and
one line, never two.

### 17.3 Words

The tidings live in the chronicle sheet, one line under its head with the file button beside it, never in a new
floating panel. The line expands to one row per entry in force.

```
index.html :: <div id="chronHead">
index.html :: function dateStr(day){
```

| state | line |
|---|---|
| loaded in this page from its source | `The herald's tidings. Cried the <day>, <year> A.B.` |
| the keep shown (load failed, or no fetch asked) | `The herald's tidings, last cried, <n> A.B.` |
| nothing loaded or kept | `No tidings have been cried.` |

`<n>` is the year of the snapshot's own `cried_ab`, `floor(cried_ab / 360) + 1`. The day of a current snapshot is printed
with `dateStr`'s own wording. A kept snapshot is never shown as current. A shut way's row reads
`shut way: <way or route names>`; a muster day's `muster day: <place or settlement name>`.

### 17.4 Placing

Tidings are drawn only inside the Epēshu window: seed `epeshu` on its built-in map. A sample file also needs its `seed` to
equal the world's. Any other world lists the entries and draws nothing.

- **Sample shut way.** Take `W.routes.get(route)`; it starts at the first-named settlement `i`. The site is
  `routePos(route, Math.min(route.dist/2, W.settlements[i].R*1.1))`, turned to the way's heading.
- **Sample muster day.** The site is the centre of `W.settlements[settlement]`.
- **Contract geometry** is in atlas px. `x = gridToWorld((ax - 1060)*768/800 - 0.5)`, and `z` likewise from `ay - 1240`.
  A Point uses itself, a LineString its two ends. Gate kinds snap to the nearest gatehouse of a walled town; ford, pass
  and road kinds snap to the nearest bridge, ford or road point. An entry more than 400 m from any such site is listed
  and not drawn. A null geometry is listed only.
- An unknown route or settlement is listed by its raw id and not drawn.

```
index.html :: function buildTradeRoutes(){
index.html :: function gridToWorld(i){ return (i/(N-1) - 0.5) * W_SIZE; }
```

### 17.5 Drawing

| kind | prop |
|---|---|
| sample `shut_way`, `flooded_ford`, `rockfall_pass`, `bandit_road` | a way barrier drawn aside, with a waymark |
| `plague_gate`, `war_gate`, `hunger_gate` | a bar set aside at the gate, with a gate watch |
| sample `muster_day`, `levy_muster`, `army_afield` | levy banners on poles round the site |
| `bandit_hold`, `dragon_flight`, `dark_hour` | no prop; listed only |

Each entry in force with a site gives exactly one prop group, from the `way_bar`, `levy_banner` and `folk` pools (part 8).
Caravans still pass a shut way, so every barrier leaves the way clear. Heights follow `hAt`, or the bridge deck. Places,
counts and looks draw no number: they follow from the site, the entry and the settlement. The props follow the street
view's fade, pooling and eviction rules, and are rebuilt after a reforge or a new load. With no entry in force there are
no tidings objects. The device class never drops one.

## 18. Caps per view (`/caps`)

All figures are whole numbers taken under the measuring tool's virtual clock; none is a wall-clock time.

| figure | meaning |
|---|---|
| calls, tris | `renderer.info.render.calls` and `.triangles` of the settled frame, equal to `ANNALS.stats()`; the shadow pass is not in them |
| objects | the number of nodes `scene.traverse` visits, visible or not |
| geometries, textures | `renderer.info.memory` |
| quads_per_frame | the most jobs started in any one frame, from camera placement to the end of the settle |
| built_tris_per_frame | the most street triangles built in any one frame over the same span |
| resident_tris | triangles held by built street quads and pieces at the settled frame, drawn or not; an instanced pool counts its base triangles times its live instance count |

```
index.html :: stats(){ return { fps: Math.round(fpsAvg), calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
```

Two consequences follow for the build. `objects` counts hidden nodes: a view at T0 or T1 has room for 64 street nodes and
a view at T2 for 32, so pieces and props are pooled and merged (one pooled mesh per prop type, never one per block), and a
piece that is cached but not drawn is detached from the scene. Every visible street mesh is a draw call, and the room is
30 calls at T0 and T1 and 16 at T2.

`/caps` is the desktop class. The calls, tris and objects of a near or middle view are the street-off reading plus the
tier allowance: T0 and T1 add 30 calls, 300000 tris and 64 objects; T2 adds 16, 150000 and 32; a view at R 2200 or more
adds nothing. The street-off reading is the one taken at the `index.html` sha named in part 0.

| view | R | tier | street-off calls / tris / objects | calls | tris | objects | jobs per frame | built tris per frame | resident tris |
|---|---|---|---|---|---|---|---|---|---|
| SV1 | 30 | T0 | 22 / 886726 / 150 | 52 | 1186726 | 214 | 6 | 150000 | 600000 |
| SV2 | 60 | T1 | 25 / 981036 / 150 | 55 | 1281036 | 214 | 6 | 150000 | 600000 |
| SV3 | 600 | T2 | 24 / 930487 / 147 | 40 | 1080487 | 179 | 6 | 150000 | 300000 |
| SV4 | 120 | T1 | 31 / 1198896 / 147 | 61 | 1498896 | 211 | 6 | 150000 | 600000 |
| SV5 | 2300 | T3 | 38 / 1057823 / 147 | 38 | 1057823 | 147 | 0 | 0 | 0 |
| SV6 | 9 | T0 | 22 / 886726 / 150 | 52 | 1186726 | 214 | 6 | 150000 | 600000 |
| SV7 | 30 | T0 | 25 / 1301344 / 126 | 55 | 1601344 | 190 | 6 | 150000 | 600000 |
| SV8 | 200 | T2 | 22 / 886726 / 150 | 38 | 1036726 | 182 | 6 | 150000 | 300000 |
| SV9 | 11000 | T4 | 112 / 1788719 / 147 | 112 | 1788719 | 147 | 0 | 0 | 0 |

- **Per frame.** 6 jobs is the desktop limit. 150000 built triangles is the ceiling a view may show in one frame; the
  queue also obeys the class's own triangle cap (48000 on desktop), and the lower figure binds.
- **Resident.** A T0 or T1 view may hold 600000 street triangles and a T2 view 300000; the class figure of part 3 applies
  as well, and again the lower figure binds.
- **A full cache stays coarse.** A leaf that cannot be admitted leaves the coarse ground drawn; the refused job is dropped
  from the queue and does not count as pending, so the view still settles.

**Far views.** SV5 (R 2300) and SV9 (R 11000) are far quiet. With the layer on they equal the street-off reading of the
same build in calls, tris, geometries, textures and objects, and their three street figures are 0. To hold this, at
R >= 2200 no street node is attached to the scene, the cloud deck included, and pools, materials, gatehouses and the deck
are made on first need, never at forge or at load. The boot camera stands at R 3000, so a fresh load builds nothing before
the camera is placed.

```
index.html :: t: 0.95, tT: 0.62, radius: 3000, intro: true, lastInput: 0, follow: null
```

If `index.html` changes for reasons outside the street work, the street-off reading is taken again; the far views then
equal the new reading, and the near figures are the new reading plus the same allowance.

**Device classes.** Counts are measured for every class of part 4. The tablet class is measured at 1280x720, device
scale factor 1, with `?dc=tablet`: it takes desktop settings at the desktop frame, so its nine views are held to the same
`/caps` rows, its far views equal the street-off reading, and its jobs, built triangles and resident bytes stay within
its own figures of part 4. The phone class is measured at 390x664 and pixel ratio 1.6 with `?dc=phone`. A portrait
frame sees a different slice of the world, so a phone view is judged against the
phone's own street-off reading of that view: street on minus street off stays within the view's tier allowance; the
street-on figures stay within the class's `calls_cap` and `tris_cap`; jobs and built triangles per frame stay within its
`max_jobs_frame` and `tri_cap_frame`, and resident bytes within its `resident_bytes`; the two far views equal the
phone's street-off reading. Counts do not show frame rate: the default flips wait for the owner's device runs (part 4).
The phone run calls `ANNALS.deviceReport` with a date and with `seconds` long enough to cover the 5-minute descent and the
idle after it; the sim keeps the last 600 seconds.

```
index.html :: const q = new URLSearchParams(location.search).get('dc');
index.html :: function pixelRatioFor(cls, dpr, step, w){
index.html :: if(DEV.log.length > 600) DEV.log.shift();
```

## 19. Page interface and measuring tool (`/probe`)

### 19.1 `ANNALS.street`

A getter on the debug object, in the manner of `sheet`. It is present once the STREET block has loaded, whether the layer
is on or off. It is the only place street figures appear; `ANNALS.stats()` keeps its keys.

```
index.html :: window.ANNALS = {
index.html :: get sheet(){ return PHONE_SHEET.matches ? {stop: sheetStop} : undefined; },
```

| member | contract |
|---|---|
| `on` | read-only boolean: the street row is on |
| `set(patch)` | a boolean sets the street row; an object sets rows by label: `"street"`, `"roads and folk"`, `"clouds"`, `"shadows"` (booleans) and `"weather"` (one of 1, 0.75, 0.5, 0.25). It does exactly what using the row does. |
| `stats()` | a fresh plain object, fields below |
| `settledHash()` | a hex string over what the layer draws this frame; `""` when off |
| `queueHash()` | a hex string over every caravan's drawn distance at the current sim day (part 10); `""` when off |
| `parseHash(hash)` | `{seed, goto, street, notices}` as boot would read that string; a missing seed, goto or notices is `null`; seed and goto are strings, street a boolean |
| `pinDegrade(n)` | holds the quality ladder at rung n; `null` releases it. Returns what `ANNALS.device()` returns. |

**`stats()` fields.**

| field | value |
|---|---|
| `pending` | jobs still to be started, plus pieces whose ease is below 1 |
| `objects` | street nodes attached to the scene; 0 when off |
| `jobs_frame`, `built_tris_frame` | jobs started and triangles built in the last frame stepped |
| `resident_quads`, `resident_tris`, `resident_bytes` | what the cache holds |
| `shadow_casters` | street meshes with `castShadow` set |
| `classes` | `{class id: instances drawn this frame}`; empty when off and at R >= 2200 |
| `builds` | `{class id: the most times any one piece of that class has been built since the forge}` |
| `arriving` | `{piece id: ease 0..1}`: a piece is listed from its first drawn frame through the frame its ease reaches 1 |
| `bands` | `{tier name: true while its near form is drawn}`, named as the presence rows and the caravan tiers name them |
| `queue` | `{min_gap, ahead}`: the least clearance in metres between drawn caravans of one route (`null` with fewer than two), and the number drawn ahead of their true distance |
| `clouds` | `{state, hash}`: the weather state the deck shows and a hex string over its placement |
| `precip_drawn` | the draw range of the precipitation points |
| `tidings` | `{barriers, musters}` drawn from the herald's tidings; both 0 with none loaded |

Every member but `set` and `pinDegrade` is a pure read: it builds nothing, moves nothing, draws from no keyed stream,
reads no clock of the host and writes no sim field.

**The two digests.** Both are computed synchronously with the sim's own `xmur3` string hash, over lines sorted by key,
with lengths rounded to 1 cm. `settledHash()` takes, for each drawn street piece, its id, level, instance transforms and
colours; pieces held in the cache but not drawn are left out, so the string does not depend on the path the camera took.
`queueHash()` takes, for each caravan, its trip key, drawn distance and whether it is hidden; it reads the sim day and
`W.agents` only, never `ST.t`, so no frame rate can enter it. Calling `xmur3` here is a hash, not a stream: the block
defines no generator of its own and never calls `sfc32` or `mulberry32`, and its one stream stays the key idiom of
part 20.

```
index.html :: function xmur3(str){
```

**`parseHash`** applies the same anchored seed expression, the same `goto` expression and the same `street` and `notices`
expressions that boot and the hashchange listener apply (one source for each), on the string given, and changes neither
the address nor the world.

**`pinDegrade`.** The ladder's bindings are private to the sim's function scope, so the pin is defined inside it and
reached through declared hook lines. `pinDegrade(n)` sets `STREET.pin` to `n` clamped as `ladderForce` clamps it (0..3,
phone 0..4) and calls `ladderForce(pin)`, which sets `LAD.step`, `DEV.seen` and `degradeStep` (`min(n, 3)`) together and
applies pixel ratio and terrain shadows. While pinned, H11 puts `LAD.step` back to the pin after each `ladderNext`, so
the step-change branch never fires, and H08 re-arms a forged scene on the pin. `pinDegrade(null)` sets `pin` to `-1`
and clears the ladder's window, so it measures afresh from the rung it holds; with `pin` at `-1` both lines behave
exactly as the originals. A caller releases the pin before using `ANNALS.ladder`.

```
index.html :: function ladderNext(L, ms, cls){
index.html :: function ladderArm(h){ LAD = ladderNew(DEVICE.rung, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }
index.html :: function ladderForce(n){
index.html :: ladder(n){ ladderForce(n); return this.device(); },
```

### 19.2 The measuring tool

`tools/street-probe.js` serves the repository itself and runs the sim under a virtual clock with seeded page chance, so
its counts and digests repeat exactly. It is extended in place: its existing flags, focus, day and time-of-day tokens and
output fields keep their meanings, and the frozen views and baseline are not measured anew by this work.

**Added flags** (`/probe/flags_added`):

| flag | does |
|---|---|
| `--hash-table` | passes each row of `/hash/table` through `parseHash` and writes `[{hash, ok, got}]`; also confirms that `ANNALS.seed` from `#s=epeshu&street=1` keeps `street=1` |
| `--queue-hash <t>` | at SV4, pumps t frames at 60 a second (t/2 at 30), then reads `queueHash()`; 600 is 10 s of presentation time |
| `--phone <SVn,..\|all>` | loads each listed view at 390x664, device scale factor 3, mobile and touch, with `?dc=phone` |
| `--class <desktop\|tablet\|phone>` | adds `?dc=<class>` to the page address for every figure and for the fingerprint; `tablet` keeps the desktop frame (1280x720, scale factor 1) |
| `--cpu <k>` | slows the processor k times; recorded, with no limit on it |
| `--tidings <path>` | loads the page with `notices=` naming that fixture and counts what is drawn, and again without it |
| `--sky` | measures the cloud deck, the shadows row and the weather steps |
| `--fog-pairs <n>` | compares the street fog function with the atlas one on n fixed pairs; while the atlas has none it writes `present: false` with both equalities `null` |

**New values of existing flags.** `--layers` takes `street=0`, `street=1` or both, comma-separated; `street=1` appends
`&street=1` to the hash. With one value the figures keep their old place under `/views/<SVn>`; with both they go under
`/views/<SVn>/off` and `/on`. `street=0` holds when `ANNALS.street` is absent or `stats().objects` is 0. `--metrics`
also takes `classes`, `appear`, `swaps`, `jobs` and `resident`.

**Settle.** Each view pumps its full 600 frames, street on or off, so both readings are taken at the same virtual instant
(sheep, birds and eases in the same places). The tool reads `stats()` after each frame, keeps the maxima of `jobs_frame`
and `built_tris_frame`, and notes the first frame at which `pending` was 0 and the sim's rebuild queue empty. A view still
pending at the last frame is a fault.

**Flyaway readings.** `geoms_first` and `geoms_return` are the geometry counts parked at SV1 after the first and the
second flight out to R 11000 and back. `geoms_reseed` is the count parked there after a reseed to tamar1374 and back
followed by one such flight, so that all three follow a like history. `resident_max` is the most `resident_tris` of any
frame. A forge releases every street geometry and calls `InstancedMesh.dispose()` on every pool.

**Output paths.**

| path in the `--out` file | content |
|---|---|
| `/views/<SVn>/off`, `/views/<SVn>/on` | `calls, tris, geoms, textures, objects`; under `on` also `quads_per_frame, built_tris_per_frame, resident_tris, classes` |
| `/phone/<SVn>/off`, `/phone/<SVn>/on` | the same figures for the phone class |
| `/views/SV1/on/stats_keys` | the keys of `ANNALS.stats()`, in order |
| `/appear/violations`, `/appear/slowest_ms` | pieces first seen at ease 0.9 or more; the longest ease in virtual ms |
| `/swaps/<tier name>/in`, `/out` | how often each tier swapped on a single crossing each way |
| `/paths/oscillate/builds/<class>` | from `stats().builds` |
| `/paths/flyaway/{geoms_first,geoms_return,geoms_reseed,resident_max}` | as above |
| `/paths/jobs_max`, `/paths/built_tris_max` | the per-frame maxima over every path run |
| `/vfps/h30`, `/vfps/h60` | `queueHash()` at each frame rate |
| `/spacing/min_gap`, `/spacing/dvis_over_dtrue` | `queue.min_gap` and `queue.ahead` at SV4 |
| `/hash_table`, `/writer_roundtrip` | the parse rows; a boolean |
| `/inst_no_color` | instanced meshes on `MAT.world` lacking `instanceColor`, counted from the scene |
| `/sky/clouds/{same_day_equal,next_day_differs,deck_matches_weather}` | booleans from `stats().clouds` |
| `/sky/shadows_row/{held_text,disabled,off_kills_shadow,default_on_equal}` | the row under `pinDegrade(3)`, row off at SV1, and the default against street off |
| `/sky/weather_dial/{exact,counts}` | `precip_drawn` at the four steps, each `round(1500 x step)` |
| `/tidings/{barriers,musters,off_zero,atlas_equal}` | drawn counts; zero without tidings; `null` with no atlas sample |
| `/fog/{present,src_equal,pairs_equal}` | as under `--fog-pairs` |
| `/console_errors` | page errors |

The owner-run device pass (`--device`) is described in part 4; it is never part of the sandbox counts.

## 20. Determinism (`/determinism`)

The street view is presentation over a sim that must not notice it. A world forged from a seed, run for any number of
days, yields the same sim state whether the street view is on, off or was never loaded, on every device class, at every
frame rate.

**Sources.** `allowed_sources` is `["keyed-hash", "sim-read-only"]` and `new_sim_state` is `[]`.

- **keyed-hash**: a value drawn from the street key idiom. This is the only chance street code has.
- **sim-read-only**: a value read, never written, from sim or render state: `W` and its fields (clock, settlements,
  buildings, streets, gates, bridges, routes, agents, armies, weather), `CAM`, `camera`, `renderTod`, `degradeStep`,
  `DEVICE`, `LAD`, `_sunDir`, `_tamarDir`.
- No new sim state: `W` gains no field, `W.clock` and `W.weather` are never written, and nothing street-made is saved,
  hashed into the fingerprint or read back by sim code. All street state lives inside the `STREET` closure.

**The key idiom.** `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`: the sim's own `xmur3 -> sfc32` stream. The block holds
exactly one call of `makeStream`, inside one helper, and that call is this literal text.

- `cls` is the class id from the bible's class table.
- `id` is the class's id expression, a string with no `:` in it, stable for the life of the world: never an object
  identity, never an array index the sim can shift. `b.xz` is `Math.round(b.x)+','+Math.round(b.z)` (the `s.buildings`
  order is not stable); `s.idx` is the settlement's index in `W.settlements`; `a.trip` joins route key, `departDay` and
  goods index with `,`; `route.key` is the `W.routes` key; `crossing.id` is the crossing's rounded `x,z`; `quad.id` is the
  quadtree path (for `street_quad` that of the T2 ancestor, for `street_ground` that of the detail piece; finer quads
  read those records); `cell.id` is the sky cell's integer pair; `bridge.xz` is the bridge's rounded midpoint.
- `day` is `0` for `street_quad`, `street_ground`, `facade_detail`, `marble_facade` and `ford_stones` (they never change
  by the day); `Math.floor(a.departDay)` for a caravan string (a string keeps its beasts for the whole trip);
  `Math.floor(W.clock.day)` for `crowd`, `caravan_halt` (its record of a given whole day) and `cloud_deck`.
- **Cached per key, as a derived record.** On a miss the helper makes a fresh stream from the key, the class builder
  draws its whole record from it in a fixed code order, and the stream is dropped; the cache maps key to record. A
  half-drawn stream is never kept, so a record rebuilt after an eviction or a lost context is identical to the first one.
  Draw order inside a record never depends on frame timing, visibility or the order in which pieces stream in. The
  record cache is bounded with the LRU (evicting a piece evicts its records) and cleared at a forge.

**Presentation time.** `ST.t` is the one street clock: `ST.t += dt` as the first statement of `STREET.frame(dt)`, so it
advances under `ANNALS.step` as under the frame loop. Eases (250 ms), drift and sway phases read `ST.t`. A drawn
position is a pure function of keys, sim-read state, `ST.t` and the camera. No other value carried from one frame to the
next decides where anything stands: the caravan queue is recomputed from scratch each frame, and the driver model enters
only through its equilibrium gap, never integrated per frame. The streaming queue and the LRU carry state between frames,
but they decide only how fine the ground is drawn and when, never where anything stands. The town gate leaves read the
drawn dark hour recomputed inside `STREET.frame` from the same frame's sun (part 11).

**Writes.** Street code writes only these eight:

1. Street-owned objects: its meshes, geometries, materials, textures, instanced pools, the DOM rows it builds in
   `#ovMenu`, the tidings line in the chronicle sheet, and its closure state; adding and removing its own objects to and
   from `scene`.
2. Inside `STREET.agents()` only: `a.mesh.position`, `a.mesh.rotation.y` and `a.mesh.scale` of members of `W.agents` (the
   caravan queue; scale 0 hides a queued-out caravan or a row-hidden caravan or ship) and the scale of a host's mesh in
   `W.armies` (scale 0 while the roads-and-folk row is off). It runs after `updateAgents()` and `updateArmies()`, which
   rewrite those transforms every frame, and before `updateCamera`, so the follow camera tracks the drawn caravan and
   nothing accumulates.
3. The draw range of the existing precipitation points (`W.precip.geometry.setDrawRange`), the weather row's step.
4. `shadowsOn`, the shadows row.
5. The location hash, through `history.replaceState`, always keeping every param (part 16).
6. The ladder pin, through `ladderForce`, only on an explicit `ANNALS.street.pinDegrade(n)`.
7. `camera.updateMatrixWorld()` before its frustum work (matrices only).
8. The cloud-shadow term on `MAT.world` and `MAT.road` (part 12.4), installed once, chained after their patch, under its
   own program cache key, zero whenever the deck is not drawn.

It never writes `W.clock`, `W.weather`, `departDay`, `route`, `speed`, `qty`, `robbed` or any other `W` field, never calls
a mutating method on a `W` path, and never reorders, filters or splices `W.agents` (`processArrivals` draws the sim's
history stream in array order); the queue sorts its own copy.

**Forbidden names** (`/determinism/forbidden`). The block never contains any of these strings (a plain substring ban),
and a hook line never adds one that the line it replaces did not already hold:

| name | why |
|---|---|
| `W.rng` | the sim's generators (gen, hist, det, amb) and their render debts; one draw shifts every later one |
| `Math.random` | unseeded |
| `Date.now`, `Date(`, `Date.parse`, `Intl.DateTimeFormat` | wall clock |
| `performance.now`, `nowMs` | high-resolution timer and its frame value |
| `crypto.getRandomValues` | unseeded |
| `requestIdleCallback`, `requestAnimationFrame`, `setTimeout`, `setInterval` | a second loop paced by the wall clock; street work runs only from the two frame hooks and from user and load events |
| `new Worker` | no workers: the build queue is time-sliced on the main thread |
| `mulberry32` | the atlas fog copy is absent; the name may enter only with that byte-identical copy (part 13) |
| `W.eclipseUntil` | the omen eclipse is not the dark hour |
| `calcAcc(` | the driver model's acceleration with unseeded noise; only the equilibrium gap of the deterministic one enters |
| `archVariant(`, `ARCH_CACHE` | the shared variant cache is keyed `t*10+tier` for every town and drawn from the sim's det stream; the facade variant comes from the capture hook |

The 97 recorded render, sim and gen debts of the bible stay where they are; street code copies none of them.

**Invariance.** The `simDays(400)` fingerprint (its `sha256` field) is identical with the street view on, off and never
loaded, under `?dc=desktop`, `?dc=tablet` and `?dc=phone`, and across a `WEBGL_lose_context` round trip. Runs go at speed 0 from a
fixed start day, with integer chunks or cumulative targets. "Never loaded" means no street mesh, material, texture,
pool or stream record was ever built; the capture hooks still record CPU-side variant references in a `WeakMap` keyed by
settlement, which draws no chance and touches no sim value. On `webglcontextrestored` street resources rebuild from their
keys alone; the world is never regenerated.

## 21. The STREET block (`/block`)

`placement` is `// ---------- boot ----------` and `namespace` is `STREET`.

The street namespace object is `STREET`, and its field `STREET.t` is presentation time. Inside the closure the object
the block returns is bound to the short local name `ST` (`ST === STREET`), so every `ST.t` in this spec is `STREET.t`.

```
/* STREET */
const STREET = (() => {
  ...
})();
/* /STREET */
// ---------- boot ----------
```

- One block, each marker on its own line at column 0, the close marker directly above the boot comment line.
- That spot is inside the sim's enclosing function (the closure that owns `W`, `LAD`, `DEV`, `degradeStep`, `shadowsOn`,
  `forging`, `scene`, `camera`), after `window.ANNALS = {` and every function the street reads, and before boot runs
  `initRenderer()`, `initUI()` and the first forge. So every hook line resolves `STREET` lexically, and no hook can run
  before the block has been evaluated (`ladderArm()` in `initRenderer` is the earliest, and it runs after).
- The block's only top-level binding is `const STREET`; everything else is inside its closure, so nothing collides with
  the sim's names.
- Evaluating the block builds nothing that needs the renderer or the scene. It sets `window.ANNALS.street` (part 19) and
  returns the surface below. The layer rows are built on the first `STREET.frame` that finds `W.sceneReady` and no forge
  running; listeners on `renderer.domElement` and every GPU resource are built lazily, on the first such frame with the
  street view on.
- The block gzips (level 9) to at most 32768 bytes.

```
index.html :: (function(){
index.html :: (function boot(){
```

**Surface the hook lines use** (members of the returned object):

| member | behaviour (street off and never loaded in brackets) |
|---|---|
| `pin` | the pinned rung, set only by `pinDegrade` (`-1`) |
| `hashOnly` | `true` after `readHash` when neither the seed (absent or equal to `W.seed`) nor `goto` changed since the last read |
| `readHash(h)` | parses `h` (`(?:^#\|&)s=`, first `s` wins), keeps every non-seed param raw and in order, sets `hashOnly`, records the wanted street state and tidings source; builds nothing |
| `hashFor(seed)` | `'#s='+encodeURIComponent(seed)` then `'&'+param` for each kept param, raw and in order |
| `onForge(seed)` | if the hash lacks a kept param, `history.replaceState(null, '', hashFor(seed))`; then, unless `forging` is already true, releases every street resource (scene removal, geometry, material and texture disposal, `InstancedMesh.dispose()`), clears the record cache and the capture maps |
| `rebuilt(s)` | starts a fresh capture map for `s` and marks its near pieces stale |
| `capture(s, b, v)` | stores `{x, z, t, tier, ry, sc, dims: v.dims, gb: v.gb}` under `b.xz` in `s`'s map; draws nothing, writes nothing on `b` or `v` |
| `unpicked(a)` | `true` only while the street has hidden `a`'s mesh this frame (a queued-out caravan, or any caravan, ship or host with the roads-and-folk row off); a caravan drawn by the near pools is not hidden (`false`) |
| `agents()` | the caravan pass and the roads-and-folk scale writes (returns at once) |
| `t` | presentation time in seconds, the sum of every frame's `dt`, advanced only by `frame(dt)` (`0`) |
| `frame(dt)` | `ST.t += dt`, then the street step (the clock, the one-time row build and, after a switch-off, the flush and the restore of `shadowsOn` and the full draw range; nothing else) |

## 22. Hook lines (`/hook_lines`)

Thirteen lines, all outside the block, each carrying `/*ST-HOOK*/`. They land together with the block skeleton in slice
S0 (later slices edit only inside the block), so from S0 on the set of tagged lines is exactly this list.

**Applying them.** First each replacing hook swaps the one whole line equal to its `replaces` (whole-line equality,
indentation included; the two seed parse sites differ only by indentation); then each inserting hook (`replaces` null)
goes on a new line directly below the one line containing its `anchor`, at the indentation shown. A replacing hook keeps
the original line's indentation.

| id | kind | where | purpose |
|---|---|---|---|
| H01 | insert below `function buildSettlementMeshes(s){` | settlement mesh build | new capture map; near pieces of `s` go stale |
| H02 | replace the variant pick | settlement mesh build | capture variant and dims at append time, no chance |
| H03 | replace the copy-link URL line | link button | the copied link keeps every param |
| H04 | replace the hashchange seed parse | hashchange listener | anchored seed parse; read `street=` and the rest |
| H05 | replace the goto fall-through | hashchange listener | a change to `street=` or `notices=` alone does not re-fly the goto |
| H06 | replace the pick loop's clip check | canvas pick | a caravan, ship or host the street has hidden cannot be picked |
| H07 | insert below `async function forgeWorld(seed){` | forge entry, before the `forging` guard | restore kept params after the five forge-preceded writers; release street resources |
| H08 | replace `ladderArm` | ladder | a pin survives the re-arm after every forge |
| H09 | insert below `  if(W.armies) updateArmies();` | tick | caravan queue and row transforms, before `updateCamera` |
| H10 | insert below `  updateLOD();` | tick | streaming, culling, eases, clouds, crowds, gate leaves, weather range; after `updateSkyAndLight` and `updateLOD`, before `renderer.render` |
| H11 | replace the `ladderNext` call | frame loop | hold `LAD.step` at the pin while pinned |
| H12 | replace the boot seed parse | boot | anchored seed parse; read the params |
| H13 | replace the boot writer | boot | a hash with no `s=` gains it and keeps the rest |

The lines in file order, each followed by what it replaces or the line it goes directly below (exact text):

**H01**, inserted directly below the one line containing `function buildSettlementMeshes(s){`:

```
  STREET.rebuilt(s);   /*ST-HOOK*/
```

**H02** replaces the whole line

```
    const v = archVariant(b.t, b.tier, rng);
```

with

```
    const v = archVariant(b.t, b.tier, rng); STREET.capture(s, b, v);   /*ST-HOOK*/
```

**H03** replaces the whole line

```
    const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);
```

with

```
    const url = location.href.split('#')[0] + STREET.hashFor(W.seed);   /*ST-HOOK*/
```

**H04** replaces the whole line

```
    const m = location.hash.match(/s=([^&]+)/);
```

with

```
    const m = location.hash.match(/(?:^#|&)s=([^&]+)/); STREET.readHash(location.hash);   /*ST-HOOK*/
```

**H05** replaces the whole line

```
    else applyGotoFromHash();   // same world, new &goto= target: just fly there, no reforge
```

with

```
    else if(!STREET.hashOnly) applyGotoFromHash();   /*ST-HOOK*/ // same world, new &goto= target: just fly there, no reforge
```

**H06** replaces the whole line

```
    if(_lv.z > 1 || _lv.z < -1) continue;
```

with

```
    if(_lv.z > 1 || _lv.z < -1 || STREET.unpicked(a)) continue;   /*ST-HOOK*/
```

**H07**, inserted directly below the one line containing `async function forgeWorld(seed){`:

```
  STREET.onForge(seed);   /*ST-HOOK*/
```

**H08** replaces the whole line

```
function ladderArm(h){ LAD = ladderNew(DEVICE.rung, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }
```

with

```
function ladderArm(h){ LAD = ladderNew(STREET.pin < 0 ? DEVICE.rung : STREET.pin, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }   /*ST-HOOK*/
```

**H09**, inserted directly below the one line containing `  if(W.armies) updateArmies();`:

```
  STREET.agents();   /*ST-HOOK*/
```

**H10**, inserted directly below the one line containing `  updateLOD();`:

```
  STREET.frame(dt);   /*ST-HOOK*/
```

**H11** replaces the whole line

```
    ladderNext(LAD, raw, DEVICE.cls);
```

with

```
    ladderNext(LAD, raw, DEVICE.cls); if(STREET.pin >= 0) LAD.step = STREET.pin;   /*ST-HOOK*/
```

**H12** replaces the whole line

```
  const m = location.hash.match(/s=([^&]+)/);
```

with

```
  const m = location.hash.match(/(?:^#|&)s=([^&]+)/); STREET.readHash(location.hash);   /*ST-HOOK*/
```

**H13** replaces the whole line

```
  if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));
```

with

```
  if(!m) history.replaceState(null, '', STREET.hashFor(seed));   /*ST-HOOK*/
```

**Notes.**

- **The seven seed writers.** Boot (H13) and the copy-link button (H03) are rewritten in place. The other five each write
  `#s=<seed>` and then call `forgeWorld` in the same task; H07 runs synchronously at the top of `forgeWorld`, before its
  first `await` and the `forging` guard, and puts the kept params back. The reforge and clear buttons share one identical
  writer line, so a per-line rewrite could not name either alone; H07 covers all five with one line.
- **The pick hook.** H06 adds `STREET.unpicked(a)` to the clip check of the canvas pick loop, which walks
  `[...W.agents, ...(W.armies||[])]`. With the street view off it returns `false`, so the line behaves as the original.
- **Order inside `tick`.** H09 sits after `updateAgents()` and `updateArmies()` and before `updateCamera`; H10 after
  `updateCamera`, `updateSkyAndLight` and `updateLOD` and before `updateLabels` and `renderer.render`. Because
  `ANNALS.step` and `simDays` drive the same `tick`, both hooks run there too.
- **Street off.** With the street view off and no pin, every hook is either the original statement or a call that returns
  at once, except that the forge hook still keeps the hash params (the point of it) and the frame hook builds the layer
  rows once and, after a switch-off, flushes the cache and restores today's shadows and full rain count.
- No hook or replaced line holds a street anchor literal or a filigree anchor literal; every anchor occurs on exactly one
  line of `index.html`.

```
index.html :: function frame(nowMs){
index.html :: function tick(dt, nowMs){
```

## 23. Static checks (`/static`)

Thirteen checks, run from the repository root after every street change to `index.html`. Each prints `OK` (some add a
count) and exits 0. `STREET_BASE` is the commit the street run started from; the checks that need it read its
`index.html` with `git show`. The exact commands are in `/static/checks[].cmd` of the JSON.

| id | what it holds | prints |
|---|---|---|
| ST-K01 | One STREET block: each marker occurs once, open before close, the line after the close marker holds /block/placement, and the block's only top-level binding is const STREET. | prints OK, exit 0 |
| ST-K02 | No name in /determinism/forbidden appears in the block, and no hook line adds one beyond the line it replaces. | prints OK, exit 0 |
| ST-K03 | The key idiom is the block's one and only stream: /determinism/key_idiom occurs once, makeStream( occurs once, and the block defines no generator of its own (no function, const, let, var, property or method named xmur3, sfc32 or mulberry32) and calls neither sfc32 nor mulberry32. Calling the sim's xmur3 as the string hash of settledHash and queueHash is allowed. | prints OK, exit 0 |
| ST-K04 | The block writes no sim state: no assignment, increment or mutating call on a W path, no assignment to W, and no assignment to departDay, route, speed, qty or robbed anywhere in the block. | prints OK, exit 0 |
| ST-K05 | Hook census: at most 16 declared; the lines carrying /*ST-HOOK*/ are exactly the declared hook lines, none inside the block; replaced hooks keep the original indentation; anchor is set exactly when replaces is null; no hook or replaced line holds a street or filigree anchor literal. | prints OK 13, exit 0 |
| ST-K06 | Pure addition: index.html with the block removed and every hook reverted (an inserted hook deleted, a replaced hook restored) equals the same normalisation of index.html at STREET_BASE, the commit the street run started from. | prints OK, exit 0 |
| ST-K07 | Hook placement: in the normalised index.html every replaced line occurs as a whole line exactly once and every inserted hook's anchor on exactly one line; each inserted hook sits directly below its anchor line, the anchor carries no tag and is not part of the hook line. | prints OK, exit 0 |
| ST-K08 | The keydown handler is byte-identical: sha256 of the text from window.addEventListener('keydown' to its closing ");" equals the frozen baseline keydown digest. | prints OK, exit 0 |
| ST-K09 | Seed parse: outside the block the anchored pattern (?:^#\|&)s= occurs exactly twice, each time on a hook line, and the unanchored seed match is gone. | prints OK, exit 0 |
| ST-K10 | Every street and filigree anchor literal is still found in index.html outside the block. | prints OK, exit 0 |
| ST-K11 | Every inline script block of index.html compiles. | prints OK followed by the block count, exit 0 |
| ST-K12 | The atlas, docs/filigree and tools/filigree-* are untouched since STREET_BASE (tracked and untracked). | prints OK, exit 0 |
| ST-K13 | Code weight: the block, markers included, gzips to at most 32768 bytes. | prints OK followed by the gzip byte count (<= 32768), exit 0 |

## 24. Checks per slice (`/checks`)

A check is one command, run from the repository root, and one expected output. Its stdout, trimmed, is compared with
`expect`: an exact string, `re:<regex>`, `==N`, `<=N` or `>=N` (the output is one number), or `json:<value>` (the output
parses to the same JSON, keys sorted). A slice is done only when all of its checks print what is expected. Slice S4 closes
the build, so every slice's checks are run again with it.

**The slices.** S0, the instrument: the block skeleton, all thirteen hook lines, the anchored parser and the param-keeping
writers, `ANNALS.street`, the ladder pin and the measuring tool's additions. S1, streaming: tiers and rows, the fade, the
queue, LRU, culling, pools and the trodden band. S2, near detail: facades, marble, the Blue Temple, the street surface. S3,
life: crowds, caravan tiers and the queue, fords, one-lane bridges, halts, town gates. S4, sky and layers: the cloud deck,
the shadows and weather rows, the roads-and-folk row and the herald's tidings.

**The measuring tool's `--check <name>`.** Added in slice S0. It takes the measurements the name calls for, through the
same code paths as the tool's other flags; prints exactly one line to stdout (progress and fault detail go to stderr);
accepts `--cdn-dir` and `--port` beside it (a sandbox without the public script hosts appends them; a static name ignores
them); writes nothing inside the repository; on a failed comparison prints the first faults on that one line, which then
does not match `expect`; and on a setup fault (port, browser, script host) exits 3 with the reason on stderr. Allow each
browser command 600000 ms; runs inside one name may use parallel pages, since each page is a fresh load. Three checks are
plain shell, so they hold before the tool has been extended. A name whose subject arrives in a later slice is added by
the work that adds the subject.

**The reference record** is `docs/street/state/3-build/off-ref.json` when that file exists (the baseline measured again
after an outside change to the sim, on `index.html` with the block and its hook lines taken out), else
`gates/baseline.json`. It gives `views.<SVn>.{calls,tris,geoms,textures,objects}`, `fingerprint.<seed>.plain` and
`keydown_sha`. A run's sim hash is its `fingerprint.sha256` field; `fingerprint.<seed>.walk` in the baseline is the sha of
the views file and is never compared with a sim hash.

**Shared checks** (every slice, S0 to S4):

```
street.fingerprint
  cmd:    node tools/street-probe.js --check fingerprint
  expect: equal
street.off_identity
  cmd:    node tools/street-probe.js --check off_identity
  expect: equal
street.caps
  cmd:    node tools/street-probe.js --check caps
  expect: within
street.static_clock
  cmd:    awk 'index($0,"/* STREET */"){f=1;n++} f&&/Math[.]random|Date[.]now|new Date[(][)]|performance[.]now|now[M]s/{h++} index($0,"/* /STREET */"){f=0} END{print (n==1?h+0:"noblock")}' index.html
  expect: ==0
street.static_rng
  cmd:    awk 'index($0,"/* STREET */"){f=1;n++} f&&(/W[.]rng/||(/makeStream[(]/&&!/:st:/)){h++} index($0,"/* /STREET */"){f=0} END{print (n==1?h+0:"noblock")}' index.html
  expect: ==0
street.instance_color
  cmd:    node tools/street-probe.js --check instance_color
  expect: ==0
street.fil_anchors
  cmd:    node tools/street-probe.js --check fil_anchors
  expect: ==0
street.untouched
  cmd:    { grep -rlF -e "/* STREET */" -e "ST-HOOK" maps-site docs/filigree tools/filigree-* 2>/dev/null || true; } | wc -l
  expect: ==0
street.console
  cmd:    node tools/street-probe.js --check console
  expect: ==0
street.hooks
  cmd:    node tools/street-probe.js --check hooks
  expect: ==0
street.keydown
  cmd:    node tools/street-probe.js --check keydown
  expect: equal
street.stats_keys
  cmd:    node tools/street-probe.js --check stats_keys
  expect: json:["fps","calls","tris","buildings","trees","seed","realm","treasury","pop","agents","chron"]
```

**Slice S0, the instrument**: the shared checks, and

```
street.hash_table
  cmd:    node tools/street-probe.js --check hash_table
  expect: pass
```

**Slice S1, streaming**: the shared checks, and

```
street.fade
  cmd:    node tools/street-probe.js --check fade
  expect: pass
street.swaps
  cmd:    node tools/street-probe.js --check swaps
  expect: pass
street.paths
  cmd:    node tools/street-probe.js --check paths
  expect: pass
```

**Slice S2, near detail**: the shared checks only; the new near meshes are held by caps, instance_color, fingerprint and the static pair.

**Slice S3, life**: the shared checks, and

```
street.vfps
  cmd:    node tools/street-probe.js --check vfps
  expect: equal
street.spacing
  cmd:    node tools/street-probe.js --check spacing
  expect: pass
street.caravan_tiers
  cmd:    node tools/street-probe.js --check caravan_tiers
  expect: pass
```

**Slice S4, sky and layers**: the shared checks, and

```
street.clouds
  cmd:    node tools/street-probe.js --check clouds
  expect: json:{"deck_matches_weather":true,"next_day_differs":true,"same_day_equal":true}
street.shadows_row
  cmd:    node tools/street-probe.js --check shadows_row
  expect: json:{"default_on_equal":true,"disabled":true,"held_text":true,"off_kills_shadow":true}
street.weather_dial
  cmd:    node tools/street-probe.js --check weather_dial
  expect: json:{"counts":[1500,1125,750,375],"exact":true}
street.tidings
  cmd:    node tools/street-probe.js --check tidings
  expect: json:{"atlas_ok":true,"barriers":1,"musters":1,"off_zero":true}
street.folk_row
  cmd:    node tools/street-probe.js --check folk_row
  expect: pass
```

**What each name does.** "Both seeds" means epeshu and tamar1374; "the nine views" means every entry of the views file.

- **fingerprint.** Per seed, `--fingerprint --days 400` six ways: no street param, `street=0`, `street=1`, `street=1`
  with `--walk docs/street/gates/views.json`, `street=1` under the phone class and `street=1` under the tablet class.
  All twelve sha256 values equal the
  reference's `fingerprint.<seed>.plain`. The walk advances by cumulative targets (`simDays(target - world.clock.day)`),
  so it lands on the same day as the single call.
- **off_identity.** The nine views with `street=0`: calls, tris, geoms, textures and objects equal the reference exactly.
  Under the phone and tablet classes, `street=0` equals a load with no street param, view by view. At SV5 and SV9,
  `street=1` equals `street=0` on all five counts, on all three classes.
- **caps.** The nine views with `street=1`, settled. Every key present in `/caps/<SVn>/on` reads at or under its value,
  and SV5 and SV9 on equal off. A reading that is absent counts as over. The nine views are read again under the tablet
  class (`?dc=tablet`, 1280x720, scale factor 1) and held to the same rows.
- **static_clock.** Counts the lines of the block that hold a clock or unseeded chance token or the frame timestamp name;
  prints `noblock` unless there is exactly one block.
- **static_rng.** Counts the block lines that name the sim's generator object, or call `makeStream` without `:st:` on the
  same line; the one keyed-stream helper therefore writes its key inline. Comments in the block count too.
- **instance_color.** SV1, SV4 and SV7 with `street=1`, then once more after a reseed: instanced meshes in the scene with
  no `instanceColor`, plus slots of street-owned instanced meshes, up to capacity, that still read (0,0,0).
- **fil_anchors.** Reads the `const ANCHORS` list of `.claude/workflows/filigree-1-research.js` (entries for `index.html`
  with flag 1; read only) and counts the literals that `index.html` no longer holds plus those found inside the block. An
  empty list counts as one fault.
- **untouched.** Counts files under `maps-site/`, `docs/filigree/` and `tools/filigree-*` that carry a street block or hook
  marker.
- **console.** Both seeds, `street=0` and `street=1`, desktop, tablet and phone: load, wait for `ANNALS.ready`, visit the camera
  points of SV1 to SV8, run `simDays(400)`; prints the number of console and page errors, the aborted font hosts left out.
- **hooks.** Takes the block out, then counts: a marked line that equals no `/hook_lines` entry exactly; an entry present
  twice; an inserted hook whose `anchor` text is on neither the nearest unmarked line above nor the one below; more than
  16 entries. An entry not yet built is not a fault.
- **keydown.** sha256 of the handler, from its `addEventListener` call to the matching `});`, against the reference's
  `keydown_sha`. The layer rows add no key.
- **stats_keys.** Prints `Object.keys(ANNALS.stats())` as JSON, read with `street=1`; if `street=0` gives another list,
  prints both.
- **hash_table** (S0). Every row of `/hash/table` goes through `ANNALS.street.parseHash` and gives the row's seed, goto
  and street; from `#s=epeshu&street=1`, `ANNALS.seed` keeps `street=1`; `index.html` holds no unanchored seed match, and
  the anchored `(?:^#|&)s=` stands at exactly two sites.
- **fade** (S1). No class goes from under 0.1 to 0.9 or more opacity in one 1/60 s virtual step, and the slowest ease is
  at most `/fade/ms`.
- **swaps** (S1). On a scripted radius sweep down and back, at least one threshold is listed and every one reads in 1,
  out 1.
- **paths** (S1). `--paths descent,oscillate,flyaway`. Oscillating R 170 to 230 and 2150 to 2450 builds each class at most
  twice. After two fly-aways and a reseed, `geoms_return` and `geoms_reseed` equal `geoms_first`, and `resident_max` is at
  most `/stream/resident_tris`. Per frame, `jobs_max` is at most `/stream/max_jobs_frame` and `built_tris_max` at most
  `/stream/tri_cap_frame`; the paths run again under the phone and tablet classes, each against its own two figures of
  `/device_classes`.
- **vfps** (S3). `--vfps 30,60 --queue-hash 600` at SV4: the two digests are equal and not empty.
- **spacing** (S3). At the day of SV4, over every pair of neighbours drawn from one route queue anywhere in the world, the
  least clear gap (the 10.13 m string length taken off) is at least `/traffic/s0`, and no string is drawn ahead of its
  true place. No pair at all is a fault.
- **caravan_tiers** (S3). `/traffic/tiers` holds far, mid and near, each with 0 < in_R < out_R <= 2200; a radius sweep from
  2300 to 9 and back at SV4 records one entry per tier under `/swaps/caravan:<tier>`, each in 1, out 1.
- **clouds** (S4). Two loads on one sim day place the deck alike, the next day places it otherwise, and the deck's cover
  follows `W.weather.state` at SV3 and SV8.
- **shadows_row** (S4). With the ladder pinned at degradeStep 3 the row is disabled and reads "held off for speed";
  switched off at SV1 the shadow pass stops; left at its default the sun casts as it does today.
- **weather_dial** (S4). The draw range at the steps 1, 0.75, 0.5 and 0.25, in that order, with `exact` true when each
  equals round(1500 x step).
- **tidings** (S4). Loads `fixtures/tidings.json` and prints way barriers drawn, muster sites drawn, `off_zero` (nothing is
  drawn when no tidings are loaded) and `atlas_ok` (false only when an atlas sample exists and differs).
- **folk_row** (S4). SV1 and SV4 with `street=1`, the "roads and folk" row set through `ANNALS.street.set`. Row off: the
  drawn counts of caravan, caravan_near, ship, army and crowd, with any load or cart drawn for them, are 0 (a hidden or
  zero-scale instance does not count). Row on: both views are within their caps, the crowd count at SV1 is above 0, and
  caravan plus caravan_near at SV4 is above 0. The 400-day fingerprint of both seeds equals the reference with the row
  off and on. Halts, fords and town gates follow the street master row, not this one.

```
index.html :: simDays(n){
```

## 25. Fixtures (`/fixtures`)

All paths are under `docs/street/`. The three files are frozen: a check reads them and never rewrites them.

The committed tidings sample snapshot fixture's path is `fixtures/tidings.json`, exactly as `/fixtures/tidings` holds
it; units, checks and the measuring tool name every fixture by its `/fixtures` path in that form.

| key | path | holds |
|---|---|---|
| views | `gates/views.json` | the nine frozen views SV1 to SV9 (seed, day, x, z, R, tod, yaw); SV7 is on seed tamar1374 |
| baseline | `gates/baseline.json` | street-off counts per view, the 400-day fingerprints of both seeds, the stats keys, the keydown sha |
| tidings | `fixtures/tidings.json` | one shut way (route `0>10`, days 120 to 121) and one muster day (settlement `0`, day 120) on seed epeshu |

## 26. Prerequisites (`/prerequisites`)

Data the build needs that the bible lists as open or missing, the slice each one holds back, and the queue entry that
carries it.

| item | holds back | queue entry |
|---|---|---|
| ST15 filigree hold (lenient): docs/filigree/gates/3-build.json passed full and unforced, the Filigree 3 box checked, no open Filigree 3 stuck unit, Filigree 4 punch or Filigree data item | S0 | Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN) |
| pinDegrade inside the sim function scope, holding LAD.step, DEV.seen and degradeStep together through a forge (hook lines H08 and H11 and ANNALS.street.pinDegrade) | S0 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| Stable building id b.xz and the archetype variant captured at append time (hook lines H01 and H02) | S2 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| Marble-pale palette value for ST12 | S2 | Street data (S3) — Marble-pale palette value for ST12 |
| Blue Temple site at the northern edge of Wood Quay | S2 | Street data (S3) — Blue Temple site at the northern edge of Wood Quay |
| Caravan queue presentation constants s0, T, v0 and nominal v | S3 | Street data (S3) — Caravan queue presentation constants s0, T, v0 and nominal v |
| SV2 dark tod against the drawn dark hour | S3 | Street data (S3) — SV2 dark tod against the drawn dark hour |
| Ford and caravan-halt sites (no sim entity; derived from route and river crossings, gate edges and route ends) | S3 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| ST18 parser fix (slice S0) landed before notices= is read | S4 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| R13 fog function in the atlas /* FILIGREE */ block (filigree unit U22) | S4 | Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN) |
| Committed atlas tidings sample snapshot (maps-site/notices/sample.json, seed epeshu, fixed simDays) and its generator | S4 | Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN) |
| Sim-side tidings loader and device keep from the table-map work (filigree S-s04-31, unit U28) | S4 | Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN) |
| Filigree tidings contract ratified (the table-map sheet spec that carries it was not yet accepted on 2026-12-26) | S4 | Filigree 2 · Planning → sheet spec (USER REQUEST) |

- **Owner data items.** Four items are carried as `Street data (S3) — <item>` entries. Three of them this spec settles
  with figures that stand until the owner's glance: the marble palette (marble `#e6e4de`, second tone `#d9d8d3`, trim
  `#f2f0ea`, part 5.3), the Blue Temple site (a precinct centred 30 m north of the Wood Quay label point on a stone
  footing, part 5.4) and the caravan queue constants (`s0` 2 m, `T` 4 s, `v0` 1.2 m/s, nominal v 1.0 m/s, part 10). The
  fourth stays open: the frozen view SV2 was chosen for the dark hour by a scan at `seasonWeights(120)`, while the view
  draws at clock day 194.4, where the drawn dark hour is 0.411 at tod 0.7195, below the 0.5 at which the gate leaves are
  fully shut. The frozen view is not changed by this spec.
- **Declared here.** The ladder pin, the building capture, the ford and halt sites and the parser fix are built by
  slice work in the street run itself (parts 10, 16, 19, 22).
- **Until the table-map work lands**, `/fog/source` stays `absent` and the street draws no fog; the street build uses
  `docs/street/fixtures/tidings.json` in place of the atlas sample; and the STREET block carries its own tidings loader
  and keep.

## 27. Rules (`/rules`)

Every rule carries a stable id and the bible rules it traces.

- **SS-01** The radius tiers are T0 [9, 40), T1 [40, 150), T2 [150, 700), T3 [700, 2400) and T4 [2400, 11001), with R_min <= R < R_max, in metres of CAM.radius. They are contiguous over the whole zoom range 9..11000. (traces SB-01, SB-04)
- **SS-02** A frame's tier is a pure function of R. No device class, ladder step, pixel ratio, viewport size or sim day moves a band. (traces SB-01, SB-07, SB-42)
- **SS-03** Each new class follows the presence row of its tier_max: T0 (in 40, out 46), T1 (in 150, out 172) or T2 (in 700, out 805). The caravan strings are the exception and use /traffic/tiers. A row arrives when R < in_R, departs when R >= out_R, and otherwise keeps its state. (traces SB-02, SB-06)
- **SS-04** A row's in_R equals its tier's R_max, and its out_R lies in the next band out, so a class is drawn at every R inside its bands and never arrives beyond them. (traces SB-02, SB-06)
- **SS-05** A row is set from R alone (on = R < in_R) in five cases: the first street frame, a seed change or forge, street turning on, a context restore, and any one-frame change of ln R larger than ln(out_R / in_R). (traces SB-06, SB-16)
- **SS-06** Row state lives in ST, outside meshHi and every settlement record. A settlement rebuild never resets it, and near meshes re-attached after a rebuild take the current state. (traces SB-06, SB-12)
- **SS-07** Every in_R and out_R is at most 805 m. No new class draws at R >= 2200, and the rows never read or write the settlement hi/lo state or its 2200/2400 pair. (traces SB-04)
- **SS-08** A street quad splits when geomErr * H / (2 * d * tan(fov / 2)) > 16 px. H is innerHeight in CSS px, fov is camera.fov (46 degrees), and d is the eye distance to the nearest point of the quad's hAt-bounded box, taken after camera.updateMatrixWorld() and clamped below at camera.near. (traces SB-07)
- **SS-09** Children merge back when their parent's sse falls below 13.6 px (0.85 of the target), so a quad does not flicker at the split distance. (traces SB-07)
- **SS-10** Quad levels: T4 quads are 1125 m (depth 3 of the 9000 m world square) with geomErr 45.3 m, T3 562.5 m with 13.2 m, T2 281.25 m with 2.83 m, T1 140.625 m with 0.75 m and T0 70.3125 m with 0.17 m. T3 and T4 quads are undrawn scaffolding and T0 is the leaf. A drawn ground quad holds street_quad's own ink, the trodden band of every way segment whose midpoint lies in it, laid alike at every level so a split or merge changes nothing that is seen. (traces SB-07, SB-04)
- **SS-11** A split is complete only when all four children are built; until then the parent draws. A merge hides the children only after the parent draws again. No quad is ever left as a hole. (traces SB-07, SB-09)
- **SS-12** The ground quadtree runs only while the T2 row is on; the detail pieces run only while the T1 row is on. (traces SB-04, SB-02)
- **SS-13** Splits are ordered by descending sse, then by quad id, so the build order depends only on the camera and the viewport. (traces SB-07, SB-14)
- **SS-14** Arriving ink eases in by an ordered 4x4 dither over 250 ms of ST.t, with f = clamp((ST.t - t_arrive) * 4, 0, 1) in seconds; 250 ms is the longest ease after a class crosses its threshold. The ease reads no wall-clock source and no random source. (traces SB-05, SB-14)
- **SS-15** A fade starts only on arrival, or when a near mesh is attached while its row is on. Nothing fades in while its row is off. Departure is instant at out_R, and level swaps of the ground itself are instant. (traces SB-05)
- **SS-16** The dither is a discard injected by a second onBeforeCompile, chained after the world patch on a separate street material with its own program cache key ('annals-street-fade'). Each fading group takes its own clone for its uFade, and swaps back to the plain street material at f = 1. MAT.world is never given a fade uniform. (traces SB-05)
- **SS-17** Cast shadows are not dithered and appear at full strength on arrival. (traces SB-05)
- **SS-18** A street-added name is shown no earlier than its ink's t_arrive. It eases on its own 250 ms opacity transition, never the labels' shared 0.5 s one. (traces SB-05)
- **SS-19** The street pending count includes every running fade, so a settled frame shows all ink at full. (traces SB-05, SB-14)
- **SS-20** /stream is {max_jobs_frame: 6, tri_cap_frame: 48000, resident_tris: 480000, lru: "map", cull: "sphere"}. There are no workers. One main-thread queue is sliced per drawn frame by jobs started and triangles built, never by elapsed time. (traces SB-08, SB-14)
- **SS-21** Jobs are slices of a build: a ground quad or a detail piece is built by one or more jobs of at most 8000 triangles each (tri_cap_frame / max_jobs_frame of /stream, the same bound on every device class), cut only between buildings, segments or cells. A job starts only while jobs_started < J and tris_built + 8000 <= T and ends in the frame it starts. A quad or piece is attached only when its last job has ended; nothing half-built is drawn, and a partial build that stops being wanted is dropped. (traces SB-08)
- **SS-22** The queue is rebuilt each frame from the wanted set: non-resident wanted ground quads, detail pieces and fine meshes plus stale resident ones, ordered by level ascending (a detail piece counts as level T1, a fine mesh as level T0), screen error descending, then id ascending. It carries no frame timing; a partial build decides only when a quad appears, never what it holds. (traces SB-07, SB-13, SB-14)
- **SS-23** Admission: calls_budget = min(class calls_cap, tier calls allowance) and tris_budget = min(class tris_cap, tier tris allowance), the tier allowance being +30 calls and +300000 triangles at T0 and T1 and +16 and +150000 at T2. Drawn leaves (ground quads, detail pieces and fine meshes together) stay at or under floor(calls_budget/2): 15 on the desktop class at T0 and T1, 8 at T2, 8 on the phone class. Leaves are taken in this order: the ground quad holding CAM.focus; then, while the T1 row is on, detail pieces meeting the detail disc, nearest the focus first; then, while the T0 row is on, the fine mesh of each admitted piece in the same order; then ground-quad splits in screen-error order. They are attached in that order while their drawn triangles stay at or under floor(2*tris_budget/3) (200000 on the desktop class at T0 and T1). A leaf that would pass either bound is not admitted and leaves the view coarser, never empty; the other half of the calls is kept for the shared pools and the near classes outside the stream. (traces SB-38, SB-07, SB-04)
- **SS-24** Built quads and pieces live in one Map keyed by id. Drawn ones are touched each frame (delete, then set) in ascending id order. Eviction walks from the first key, skips what is drawn and every drawn fallback, and runs until resident triangles and bytes are under their caps (resident triangles: the lower of the class figure and the view tier's /caps resident_tris). Before a job starts there must be room for 8000 more triangles; otherwise no further job starts that frame. (traces SB-09)
- **SS-25** Eviction detaches the mesh, disposes its geometry and drops the instance records it owned, whose pools are refilled; a pool with no drawn instance is detached, and a flush or a forge calls InstancedMesh.dispose() on every pool. A resident quad or piece outside the drawn set is detached from the scene. (traces SB-09, SB-11)
- **SS-26** Refinement of ground quads is all-or-nothing per parent. A resident ancestor draws for its whole subtree until every wanted leaf under it is resident, and a descendant never draws beside it. A drawn detail piece stands in for the ground quads it covers, which stay cached and detached. With nothing street-made resident, today's world shows through. A full cache stays coarse, never empty and never black. (traces SB-09, SB-02)
- **SS-27** The street builds its own frustum after camera.updateMatrixWorld(), never the shared one. Each quad and piece gets a conservative sphere (cx, hAt(cx,cz), cz) with radius 0.7072*size + (hmax-hmin)/2 + 20. Each pool gets a sphere round its placed instances, grown by the shape's own radius, recomputed when its records change. visible is set from intersectsSphere, and pools keep frustumCulled = false. (traces SB-10)
- **SS-28** There is one shared InstancedMesh pool per prop shape for the whole world, never one per quad or per settlement. Capacity is fixed at creation and the same on every class; instanceColor is present and every slot up to capacity is written at creation (zero scale, neutral colour) with needsUpdate set. A pool is refilled from its live records, nearest the focus first, when that set changes. A record set draws all n keyed choices and writes the first ceil(n*instance_frac) in keyed order. (traces SB-11, SB-42)
- **SS-29** A ground quad or detail piece records the s.meshHi object of every settlement it touches, and a detail piece also W.roadsMesh. When a recorded meshHi is replaced, a ground quad stays drawn and is re-queued, while a detail piece is disposed that frame and re-queued at the head, since its doors would no longer match the walls; when only W.roadsMesh changes, the piece stays drawn until its replacement is ready. The street never appends to meshHi and never writes W.rebuildQueue. (traces SB-12, SB-08)
- **SS-30** When the street row is off, at CAM.radius >= 2200, or when the world object changes, the cache is flushed in that frame before render: every quad, piece and pool is disposed and the Map is cleared, leaving nothing street-made in the scene. (traces SB-04, SB-09)
- **SS-31** The step runs inside tick, between updateLOD() and the render. It parks with the loop when the page is hidden or the context is lost, and does no catch-up on resume. On context restore the CPU-side cache is kept; a flush and keyed refill is always a correct fallback. The world is never regenerated. (traces SB-42, SB-14)
- **SS-32** Quad and piece content comes only from makeStream(W.seed+':st:'+cls+':'+id+':'+day), cached per key (street_quad by the quad id of the T2 ancestor, street_ground by that of the detail piece, finer quads reading those records; facade_detail and marble_facade by b.xz; day 0 for all four). The stream decides when and whether, never where. It reads camera, CSS viewport, degradeStep, W.rebuildQueue, s.meshHi and hAt. It writes only street-owned objects and never names W.rng, Math.random, Date.now, performance.now or nowMs. Once the queue is empty, the drawn set is a pure function of camera pose, viewport and device class. (traces SB-13, SB-14, SB-15)
- **SS-33** Each step publishes integer counters (quads_per_frame, built_tris_per_frame, resident_tris, resident_bytes, evicted, queue_len, drawn_quads) and a digest of the pending order followed by the LRU key order. (traces SB-08, SB-38)
- **SS-34** /device_classes mirrors the sim's DEVICE classes (desktop, tablet, phone), chosen once per session. Desktop and tablet use the /stream pace. The phone uses 3 jobs and 24000 triangles per frame, with resident bytes 48000000. Each class carries the values in the table above. A class scales pace, counts and distance only. It never changes a key, a quad's content, the seed or the sim, and fingerprint and street-off identity hold under every ?dc=. (traces SB-42, SB-39, SB-08)
- **SS-35** Resident memory is 156 bytes per built triangle and 76 per pool slot. A class's resident triangles are resident_tris * class.resident_bytes / desktop.resident_bytes. Every class's resident_bytes is at most 100000000. (traces SB-09, SB-42)
- **SS-36** The street rung reads degradeStep and never writes it. At >= 1, J = ceil(max_jobs_frame/2) and T = tri_cap_frame/2. At >= 2, tris_budget is scaled by 0.75. This acts before the sim holds shadows off. (traces SB-32, SB-42)
- **SS-37** Counts are integers under the counting clock for every class, the phone at 390x664, pixel ratio 1.6, ?dc=phone. The desktop flip needs the owner's 60 s desktop descent at fps >= 42 with degradeStep 0 (docs/street/device/<date>.json). The phone flip needs a separate real-phone ANNALS.deviceReport() over a 5-minute descent and idle: median fps >= 27 at the 30 fps cap, degradeStep <= 2, filed as docs/street/device-phone/<date>.json. The sim ladder's phone step-down point of 28 stays one fps above the phone floor of 27. (traces SB-39, SB-38)
- **SS-38** The building variant is captured where buildSettlementMeshes picks it, by the replacing hook line 'const v = archVariant(b.t, b.tier, rng); STREET.capture(s, b, v);', which stores {x, z, t, tier, ry, sc, dims, gb} under b.xz in that settlement's capture map; the base height is recomputed in the block as buildingGroundY(b.x, b.z), a pure read of hAt. The capture draws no randomness, writes no field of b, v or W, and runs whether or not the street view is on. Street code never calls archVariant or buildArch. (traces SB-12, SB-14, SB-15)
- **SS-39** facade_detail stands while the T1 row is on (arrives below R 150, departs at R >= 172) on every captured building with a door or window quad, WALL, TOWER and GRANARY excepted, in every admitted detail piece that meets the disc of radius draw_dist_frac * (1.5R + 30) round the focus. (traces SB-02, SB-05, SB-46)
- **SS-40** Doors and windows are placed from the captured variant's own door-colour and window-colour quads, scaled, turned and moved exactly as gbAppend places the variant, so detail always matches the walls drawn. (traces SB-12)
- **SS-41** Every facade and surface choice comes from makeStream(W.seed+':st:'+cls+':'+id+':0') with cls facade_detail, marble_facade or street_ground, in a fixed draw order; b.xz is the rounded x,z of the record, never its index; the day term is always 0. (traces SB-13, SB-14)
- **SS-42** Inside Epēshu, tier 3 records other than WALL, TOWER, KEEP and GRANARY get a marble-pale skin and trim in the near mesh only; wallColFor, ARCH_CACHE and meshHi colours are untouched, the capital wall keeps its tint, and no other settlement turns pale. (traces SB-26, SB-28)
- **SS-43** The Blue Temple of Thobrauk stands on a stone footing centred 30 m north of the Wood Quay label point: a pale-green precinct, an L-shaped marble hall with deep-blue roofs, a round drum in the angle and a plank causeway to the shore. It uses no randomness, reads only the label, templeName and the heightfield, and moves nothing that world generation made. (traces SB-27, SB-28, SB-45)
- **SS-44** The landmark is drawn while the T2 row is on (arrives below R 700, departs at R >= 805) as one mesh of at most 1200 triangles that casts and receives shadow. (traces SB-02, SB-04, SB-38)
- **SS-45** street_ground draws ruts on streets, roads outside settlements and bridge decks, kerbs on capital and town streets, flag paving in the market quarter of towns and capitals, and doorsteps, while the T1 row is on, in every settlement of every seed. (traces SB-02, SB-03, SB-28)
- **SS-46** Every street-ground height comes from the existing heightfield: hAt(x,z), the bilinear reading of the sim's 768 by 768 grid corners (nominal 11.72 m apart; 11.73 m as computed, 9000/767). On a street, road or bridge ribbon the ground is the ribbon's own surface (the triangle covering the point, built from hAt at the points resampled every 8 m; on a bridge the deck height br.y) plus the layer's fixed lift; off the ribbons it is hAt plus the layer's fixed lift. Lifts: ruts 0.02 m on a ribbon and 0.015 m on a bridge deck, kerb tops 0.12 m (capital) or 0.08 m (town) above the ribbon, market paving 0.08 m above hAt, doorstep tops 0.06 m above the higher of the building base and hAt at the door. A lift is a drawing choice, not height data. No noise, displacement, smoothing, height map or finer height grid is added anywhere; W.H is never written; the drawn terrain mesh (15.65 m cells) is neither read as a height source nor altered. No relief is invented: seed epeshu lies wholly inside the EPESHU_HF window [1060,1240]..[1860,2040], and a procedural seed, which has no DEM, uses its own heightfield as it stands (R22). (traces SB-24, SB-25, SB-28)
- **SS-47** Each detail piece (a T1-level quad, side 140.625 m) is one merged, non-instanced mesh on the street detail material holding its trodden band, facade detail, marble skin and street ground. Pieces count among the drawn leaves of the stream (at most floor(calls_budget/2) leaves, 15 on the desktop class) and are attached nearest the focus first while the leaves' drawn triangles stay within floor(2*tris_budget/3) (200000 on the desktop class). Any InstancedMesh on MAT.world carries instanceColor, written for every slot at creation. (traces SB-11, SB-10, SB-38)
- **SS-48** A piece is built by queue jobs of at most 8000 triangles and appears only when its last job ends; when a recorded meshHi is replaced the piece mesh is disposed that frame and queued at the head, when only W.roadsMesh is replaced the old mesh stays until the new one is ready, and a new world empties every facade and surface cache. (traces SB-08, SB-09, SB-12, SB-42)
- **SS-49** Device classes scale and never remove: the detail disc takes draw_dist_frac, kerb stones lengthen to 2/instance_frac m, paving cells to 2/sqrt(instance_frac) m and the shutter chance takes instance_frac; the landmark is the same on every class. (traces SB-42)
- **SS-50** Facades, surface and landmark follow the street row and write only their own meshes; with street=0 none is built or drawn, and once the T2 row has departed none of them is drawn. (traces SB-04, SB-15, SB-33, SB-43)
- **SS-51** Every street prop and figure is instanced: one InstancedMesh per pool for the whole world, never one per quad or per settlement. Instance records are held by their owners (a settlement for folk, a gate for its fittings and watch, a crossing for ford stones, a halt site for halt fittings, a tidings entry for barriers and banners); dropping an owner drops its records and refills the pool. (traces SB-11, SB-09)
- **SS-52** Every pool carries instanceColor, written for every slot up to capacity at creation and before mesh.count is lowered; needsUpdate is set after each write of matrices or colours. Pools use the street's own materials, not MAT.world. (traces SB-11, SB-05)
- **SS-53** A pool keeps frustumCulled false and takes its visible flag from Frustum.intersectsSphere on a sphere round its placed instances, after camera.updateMatrixWorld(). A pool with no drawn instance is detached from the scene, so at R >= 2200 and with the street view off the scene holds no street pool. (traces SB-10, SB-04)
- **SS-54** A reforge calls dispose() on every pool mesh, geometry and material and empties the layout cache; after a lost WebGL context the pools are rebuilt from their keys. The world is never regenerated for a prop. (traces SB-09, SB-42)
- **SS-55** Every keyed choice for a prop or figure uses makeStream(W.seed+':st:'+cls+':'+id+':'+day). Each item takes a fixed number of draws in a fixed order, and the finished layout is cached per key, so a layout is a function of its key and the sim state read, never of frame history. (traces SB-13, SB-14)
- **SS-56** Crowds are keyed daily as st:crowd:s.idx:day, where s.idx is the settlement's index in W.settlements and day is floor(W.clock.day). There is no named market day. (traces SB-13, SB-23)
- **SS-57** A capital or town has clamp(round(s.pop * 0.03), 6, 96) wanted folk in its ward; a village has none. (traces SB-23)
- **SS-58** Folk stand only within 0.30 * s.R of the centre, on dry ground, clear of every building record, wall piece and market stall; a figure whose four candidate spots all fail is left out. (traces SB-23)
- **SS-59** Folk and props are placed with y from hAt and add no relief. Street code writes only its own pool transforms and colours and no field of W. (traces SB-15, SB-23)
- **SS-60** Folk draw only in T0 and T1 (the T1 row), with the street view on and the roads and folk row on. Arrival uses the street's common fade. (traces SB-02, SB-43, SB-05)
- **SS-61** A device class scales the drawn count to ceil(wanted * instance_frac) and the range to draw_dist_frac * (R + 30); it never removes a class, and the kept instances are a prefix of the same keyed order. (traces SB-42)
- **SS-62** Caravan tiers are a render-side ladder on the camera radius R (CAM.radius): out, far, mid, near. Each frame the state steps down while R is below the next finer tier's in_R and steps up while R is above the current tier's out_R (far 620/680, mid 360/420, near 230/270), repeating until it is stable; it resets to out on every forge and every context restore and is then stepped in the same frame. All six thresholds lie inside T2 [150, 700), so caravan_near keeps the whole of T0..T1 and the existing caravan keeps T3..T4. (traces SB-06, SB-01, SB-02)
- **SS-63** Out and far: above far's out_R (and while the state is out or far) the street writes no caravan transform at all, so from R 680 outward, and at every R >= 2200, the caravan draws exactly as with the street view off. The far tier is today's swollen marker, a dot on the way at that nearness. (traces SB-06, SB-04)
- **SS-64** Mid: the caravan's own mesh is drawn at true size (scale 1, where today it swells to clamp(R/300, 1, 6)), on the place the placement pipeline gives; it is the current mesh, unchanged in shape. (traces SB-06)
- **SS-65** Near: individual animals and load from instanced pools, one pool per prop type (beast, pack load, cart, drover; four draw calls), every slot's instanceColor written at creation including spare capacity, pools sized for 36 strings (the spawn cap), frustumCulled left false and visible set from Frustum.intersectsSphere on a pool sphere after camera.updateMatrixWorld(). On entering near the pools ease in over /fade/ms (250 ms) of ST.t and the caravan's own mesh is then set to scale 0; on leaving near the mesh returns at once and the pools are hidden. A string beyond pool capacity keeps the mid drawing. (traces SB-06, SB-11, SB-10, SB-05)
- **SS-66** Near strings keep the mesh footprint (z -4.6 to 5.53, L 10.13 m): pack string (three donkeys at z -4, 0 and 4, packs on each) or, with probability 0.25, cart string (a draught donkey at z 4 and a two-wheeled cart over z -4.0 to 1.6); the drover walks at x 0.55, z 5.4. Choices come from makeStream(W.seed+':st:caravan_near:'+a.trip+':'+Math.floor(a.departDay)) with a.trip the route key, departDay and goods index joined with ','; the drawn record (string kind, hide tint, tunic colour) is drawn once and cached per key, never drawn again from a kept stream, and dropped when its caravan leaves W.agents. (traces SB-13, SB-14)
- **SS-67** The caravan pass runs every tick after updateAgents and updateArmies and before updateCamera. It writes only a.mesh position, rotation.y and scale of caravans, plus street-owned meshes; it never writes W.clock, departDay, route, speed, qty, robbed or any other W field, and never reorders, filters or splices W.agents: it works on sorted copies of the kind-caravan agents. (traces SB-15, SB-14)
- **SS-68** Stage 1, holds: every caravan's held distance d1 = d_true minus the largest lag over the one-lane bridges, fords and toll halts on its route, each lag a closed form of the sim day and the crossing set: zero before the caravan reaches the hold point, growing while it waits there until its release, then closing at 0.5 times its sim rate until it meets the true place. (traces SB-21)
- **SS-69** Toll halts hold a dwell on a schedule keyed on (seed, route, day) through st:caravan_halt:route.key:day, the day term being the whole sim day (a value of floor(W.clock.day)) on which the caravan reached the hold point, so a dwell never changes while it is held; the fittings drawn today read the record of floor(W.clock.day). The halt rule is presentation only. (traces SB-21, SB-13)
- **SS-70** Stage 2, lines at a crossing: for each bridge and ford, per direction and in release order, a follower's distance before the hold point is pushed back to at least its predecessor's plus L + gap, weighted 1 from 150 m before the hold point until the follower's rear clears the span, then fading to 0 over the next 40 m; caravans of different routes therefore keep one line at a crossing. (traces SB-21, SB-20)
- **SS-71** Stage 3, the route queue: per route, a sorted copy (departDay, then goods index); d_vis[0] = d2[0], d_vis[k] = min(d2[k], d_vis[k-1] - (L + gap)), with L = 10.13 m and gap the equilibrium gap s_e(v) = (s0 + vT)/sqrt(1 - (v/v0)^4) at the nominal presentation speed v = 1.0 m/s, s0 = 2 m, T = 4 s, v0 = 1.2 m/s: gap 8.3386 m, 18.4686 m centre to centre, one constant per queue. Away from crossings d2 = d_true, which is the bible's queue exactly. (traces SB-20, SB-22)
- **SS-72** The IDM is never integrated per frame and never fed the sim's 300 m per sim-day as v; only its deterministic equilibrium gap enters, as a constant; the noisy acceleration is never used. The sim rate a.speed enters only to turn metres into sim days for holds and releases. (traces SB-22)
- **SS-73** Every stage is non-increasing in distance, so d_vis <= d_true for every caravan, the drawn order on a route equals departure order, and drawn arc clearance on a route is at least gap >= s0. A caravan whose drawn distance is below 0 is hidden by scale 0 at the route start, and the pick hook skips it while it is hidden. (traces SB-20, SB-43)
- **SS-74** The offset is shown only in caravan_near's bands: drawn distance = d_true - w(R)*(d_true - d_vis), with w(R) = 1 - smooth((R - 125)/25), so w is 1 at R <= 125, 0 at R >= 150, and a pure function of the current R; at R 150 and beyond caravans stand on their true places, as today. (traces SB-20, SB-06)
- **SS-75** Way side: caravans keep 1.2 m to the right hand of their heading, weighted by 1 - smooth((R - 300)/60) and eased to 0 over the 8 m before and after every bridge or ford span, so the two directions pass side by side and cross one-lane spans on the centre line; lateral offset is a mesh transform only. (traces SB-20, SB-15)
- **SS-76** Placement: p = routePos(route, drawn distance); position = p plus the way-side offset; y = roadY(x, z) + 0.12 + sin(drawn distance*0.9)*0.05; rotation.y = atan2(p.tx, p.tz); near beasts bob by the same term with phase 2.1 per slot. Nothing in placement reads ST.t, so a still sim draws still caravans. (traces SB-20, SB-15)
- **SS-77** No queue data survives a frame: sets, releases and distances are recomputed each tick from W.agents and W.clock.day. Only pure geometry is memoised (route spans of bridges, fords and toll halts, route keys from W.settlements indices), keyed on the route object and the W.bridges, W.rivers and destination s.wall objects; dropping the memo at any frame changes no drawn place. (traces SB-20, SB-14)
- **SS-78** The debug API's queueHash() is the xmur3 digest of every caravan's trip key, drawn distance d_vis rounded to 1 cm and hidden flag, sorted by trip key, taken before the R weighting; it is the same at any frame rate and any partition of whole sim days, because no stage reads dt. (traces SB-14, SB-16)
- **SS-79** Accepted differences: a leader's removal on arrival moves its followers forward at once; a lagging drawn caravan may show ambush dust ahead of itself or vanish short of its destination; caravans of different routes on one stretch the same way are spaced only at crossings; on bends the chord gap can fall below the arc gap. (traces SB-21)
- **SS-80** Rows and devices: with the roads and folk row off the pass sets every caravan mesh to scale 0 and hides the pools at every R (the row is the only write above far's out_R), and the pick hook skips those meshes; device classes never move caravan thresholds or thin strings, since each string is a sim agent; from degradeStep 2 the near pools stop casting shadows. (traces SB-43, SB-42)
- **SS-81** The simDays(400) fingerprint is identical with the street view on, off and never loaded: nothing here writes sim state, and ships and hosts are not queued. (traces SB-15)
- **SS-82** Gates run on the render clock: the gatehouse step runs after updateSkyAndLight in the same tick and recomputes the drawn dark hour exactly as smooth((_sunDir.dot(_tamarDir) - 0.955)/(0.985 - 0.955)) * clamp01(Math.asin(_sunDir.y)*6); it never reads W.clock.day or W.eclipseUntil. (traces SB-18, SB-17)
- **SS-83** Leaf swing is a closed form of the dark hour: shut fraction f = smooth((darkHour - 0.3)/0.2), so the leaves begin to swing at 0.3 and are fully shut while the drawn dark hour is >= 0.5; leaf yaw = (1 - f)*90 degrees from shut. (traces SB-18, SB-05)
- **SS-84** Gatehouse: one per gate edge (the s.wall edge whose midpoint bearing is nearest an s.gates bearing, ties to the lower edge index), centred on the edge midpoint and slid along the edge, if needed, until its 14 m width stands at least 4 m clear of every route crossing the edge; two 3 m piers, two 4 m leaves, two watchmen and three lamps (one on each pier, one by the way). If no clear place exists the gatehouse stands with leaves open. No randomness. Caravans never wait for it: the way beside it stays open. (traces SB-19, SB-18)
- **SS-85** Gate lamps glow by max(darkHour, SH.uNightG.value) times a flicker 0.9 + 0.1*sin(7*ST.t + 2.4*k) for gate k, on a street-owned unlit material; windows stay as they are. (traces SB-18, SB-14)
- **SS-86** Player text is exactly 'the gates shut at the dark hour'. Canon is unconfirmed: a single STREET constant gatesShutAtDarkHour (default true) left false by an owner veto keeps the leaves open and changes nothing else. (traces SB-18)
- **SS-87** Town gates draw only in T0..T1 with the street view on, arriving and leaving by the T1 pair of /tiers/hysteresis; at most four draw calls and 2,000 triangles per walled settlement in range; the near caravan pools cost at most four calls and 30,240 triangles. (traces SB-02, SB-04, SB-38)
- **SS-88** The cloud deck and its shadows are keyed render only: each cell draws from makeStream(W.seed+':st:cloud_deck:'+cell.id+':'+day) with day = floor(W.clock.day), cached per key; drift comes from ST.t and the sim wind angle. (traces SB-13, SB-29)
- **SS-89** Cloud cover and shadow strength follow W.weather.state over clear, overcast, rain, storm and snow; STREET never writes W.weather, W.clock or any other sim field. (traces SB-29, SB-15)
- **SS-90** The deck and its shadows draw only with the street view on, the clouds row on and the T2 row on (arrives below R 700, departs at R >= 805); nothing of them shows at R >= 2200. (traces SB-04, SB-43, SB-29)
- **SS-91** The deck eases in over /fade/ms (250 ms) of ST.t on arrival, and a change of day or state crosses over within 250 ms (125 ms out, 125 ms in). (traces SB-05)
- **SS-92** Puffs are one instanced mesh on a street material, culled by setting visible. Cloud shadows are a shader term installed once on MAT.world and MAT.road from inside STREET, chained after their existing patch, with its own program cache key and zero strength whenever the deck is not drawn; the street's own Lambert materials carry the same term. No fade uniform or discard ever goes on MAT.world. (traces SB-05, SB-10, SB-29)
- **SS-93** Device classes scale the grid by draw_dist_frac and the puffs per cell by instance_frac, and never remove the deck. (traces SB-42)
- **SS-94** The shadows row drives shadowsOn, defaults on, and leaves shadows as today while the street view is off. (traces SB-32, SB-43)
- **SS-95** While degradeStep >= 3 the shadows row reads "held off for speed", re-read live, and keeps its stored choice. (traces SB-32)
- **SS-96** The weather row has the steps 1, 0.75, 0.5 and 0.25 and changes only the draw range of the 1500 precipitation points (1500, 1125, 750, 375), with no new random numbers; the default step follows the device class. (traces SB-30, SB-42, SB-43)
- **SS-97** The full count is drawn when the street view is off or the T2 row is off. (traces SB-04, SB-30, SB-43)
- **SS-98** Roof masks are not built; this is a recorded gap. (traces SB-30)
- **SS-99** Fog source is absent: STREET draws no fog and adds no W.weather fog state until the atlas function exists, then copies it and its helpers byte for byte into the STREET namespace; the existing distance fog is untouched. (traces SB-31)
- **SS-100** Layer rows are one master row 'street' (default off) and sub-rows 'roads and folk', 'clouds', 'weather', 'shadows'; no new keys, and the keydown handler is byte-identical. (traces SB-33)
- **SS-101** The rows are built in #ovMenu outside #overlayRow, styled for both menu layouts, at least 44 CSS px tall on a coarse pointer, never floating. (traces SB-33)
- **SS-102** With street off the sub-rows are disabled and every existing class draws as today. (traces SB-43, SB-04)
- **SS-103** 'roads and folk' off omits crowds and caravan strings and hides caravan, ship and host meshes by scale 0; the pick hook skips any mesh the street has hidden, so a hidden caravan, ship or host cannot be picked. (traces SB-43, SB-15)
- **SS-104** The weather row has four steps that set only the draw range of the 1500 points, starts at the device class's step, and applies only with street on and the T2 row on. (traces SB-30, SB-42, SB-04, SB-02)
- **SS-105** The shadows row writes shadowsOn, defaults on, and is disabled reading 'held off for speed' while degradeStep >= 3, re-read live. (traces SB-32)
- **SS-106** Both seed parse sites anchor to (?:^#|&)s=, and existing links parse as before. (traces SB-34)
- **SS-107** All seven #s= writers keep every other hash param, boot and the copied link included. (traces SB-34)
- **SS-108** 'street' is the only new hash param, on only for street=1, read at boot and on every hashchange. (traces SB-34, SB-33)
- **SS-109** notices= is read only after the anchored parser is in place. (traces SB-34, SB-35)
- **SS-110** shut_way and muster_day draw only from a tidings snapshot, in the annals-notices/1 form or the committed sample form, never from sim state. (traces SB-35, SB-45)
- **SS-111** A snapshot is at most 256 KB and 200 entries, each checked alone, strings set through textContent, nothing written to the console. (traces SB-35)
- **SS-112** The sim keeps the last snapshot that passed; a kept one reads 'last cried, <n> A.B.' from its own cried_ab, is never shown as current, and no date comes from the device clock; with none the line reads 'No tidings have been cried.'. (traces SB-35, SB-14)
- **SS-113** With street off and no notices param nothing about tidings is read, fetched or shown. (traces SB-35, SB-43)
- **SS-114** Tidings draw only in the Epēshu window, snapped to a sim gate, bridge, ford, road or settlement; another world lists them and draws nothing. (traces SB-35, SB-24)
- **SS-115** Tidings props are presentation only: caravans still pass, the way stays clear, no W field is written, and their places and counts draw no number. (traces SB-35, SB-15)
- **SS-116** Player text says 'the herald's tidings', 'shut ways' and 'muster days', and sits in the chronicle sheet, never a new floating panel. (traces SB-37, SB-35)
- **SS-117** With the street layer on, at the desktop class, every frozen view SV1 to SV9 reads at or under its /caps entry in calls, tris, objects, quads_per_frame, built_tris_per_frame and resident_tris. The figures are whole-number counts under the virtual clock, never wall-clock times. (traces SB-38)
- **SS-118** Far quiet: SV5 and SV9 with the layer on equal the street-off reading of the same build in calls, tris, geometries, textures and objects, and read 0 for quads_per_frame, built_tris_per_frame and resident_tris after a fresh load. At R >= 2200 no street object is attached to the scene, and no street pool, geometry or material is made before a piece first needs it. (traces SB-04, SB-38)
- **SS-119** With the layer off, every view equals the street-off reference exactly, stats().objects is 0, nothing is queued or built, and the keys of ANNALS.stats() are unchanged. Street figures are reported only under ANNALS.street. (traces SB-02, SB-33, SB-38)
- **SS-120** quads_per_frame and built_tris_per_frame are the largest number of quad jobs started, and of street triangles built, in any one frame from camera placement to the end of the settle. resident_tris is the triangles held by all built street pieces, drawn or not, at the settled frame. (traces SB-08, SB-09, SB-38)
- **SS-121** The build queue obeys both the view figure in /caps and the device class budget, so the lower of the two binds. When a piece would pass the resident limit and nothing can be evicted, the coarse piece stays drawn and the refused job does not count as pending. (traces SB-08, SB-09)
- **SS-122** Every device class is measured. A class other than desktop adds no more than the view's tier allowance over its own street-off reading of the same view, stays within that class's calls_cap, tris_cap, max_jobs_frame, tri_cap_frame and resident_bytes, and leaves the far views identical to its street-off reading. (traces SB-38, SB-39, SB-42)
- **SS-123** Counts are the only sandbox evidence of cost. The desktop default flip waits for the owner's desktop device run and the phone flip for the owner's separate real-phone run; neither run stands in for the other. (traces SB-39)
- **SS-124** ANNALS.street exists as soon as the STREET block has loaded, on or off, and has the members on, set, stats, settledHash, queueHash, parseHash and pinDegrade. (traces SB-33)
- **SS-125** Reading on, stats, settledHash, queueHash or parseHash builds nothing, moves nothing, draws from no seeded stream, reads no wall clock and writes no sim field. (traces SB-14, SB-15)
- **SS-126** stats().pending counts quad jobs still to be started plus pieces whose ease is below 1; a settled view reads 0 within its settle frames. (traces SB-05, SB-08)
- **SS-127** settledHash() is a function of what the layer draws in the current frame only: two runs with the same seed, sim day, camera and device class give the same string, whatever pieces the cache holds out of sight. (traces SB-13, SB-14, SB-16)
- **SS-128** queueHash() is a function of the sim day and the caravans alone: after the same presentation time at 30 and at 60 virtual frames a second it gives the same non-empty string. (traces SB-20, SB-22)
- **SS-129** parseHash(hash) runs the same anchored expressions that boot and the hash-change listener run, on the string given, and changes neither the address nor the world. (traces SB-34)
- **SS-130** pinDegrade(n) holds the ladder rung, the last-seen rung and degradeStep together at n, through frames and through a forge, until pinDegrade(null) releases them. (traces SB-32, SB-42)
- **SS-131** Every measured view pumps its full 600 frames with the layer on as with it off, so that both readings are taken at the same virtual time. (traces SB-16, SB-38)
- **SS-132** The measuring tool is extended, never broken: each existing flag and output field keeps its meaning, the added flags are those in /probe/flags_added, and views, baseline and fingerprints stay as they are. (traces SB-38, SB-39)
- **SS-133** A forge releases every street geometry and instanced buffer, so the geometry count after a reseed round trip returns to what it was before. (traces SB-09)
- **SS-134** Street shadow casters are reported in stats().shadow_casters, apart from calls and tris, which leave out the shadow pass. (traces SB-38)
- **SS-135** Every street value is keyed-hash or sim-read-only; the street adds no sim state, writes no W field and keeps all its state in the STREET closure. (traces SB-13, SB-15, SB-29)
- **SS-136** The block's one makeStream call is makeStream(W.seed+':st:'+cls+':'+id+':'+day) inside one helper; ids are :-free strings stable for the world's life (b.xz = rounded x,z, s.idx = index in W.settlements); the day term is 0, floor(a.departDay) or floor(W.clock.day) by class as the bible sets it. (traces SB-13)
- **SS-137** The key cache stores derived records, never a half-drawn stream: a miss draws the whole record from a fresh stream in fixed code order; the cache is evicted with its quad and cleared at a forge, so a rebuild after eviction or context loss is identical. (traces SB-09, SB-13, SB-42)
- **SS-138** ST.t += dt in STREET.frame is the only street clock; a drawn position is a pure function of keys, sim-read state, ST.t and the camera; the queue keeps no cache across frames and the IDM is never integrated. (traces SB-14, SB-17, SB-20, SB-22)
- **SS-139** The block never contains a name in /determinism/forbidden; a hook line never adds one. (traces SB-14, SB-22, SB-26, SB-31, SB-40, SB-08)
- **SS-140** Street writes are only the eight listed under /determinism; W.agents is never reordered, filtered or spliced; MAT.world and MAT.road receive only the cloud-shadow term, never a fade uniform or discard. (traces SB-15, SB-20, SB-05, SB-30, SB-32)
- **SS-141** The town gate leaves read the dark hour recomputed in STREET.frame from _sunDir and _tamarDir of the same frame; never W.clock.day, never the omen eclipse. (traces SB-18, SB-17)
- **SS-142** The simDays(400) fingerprint sha256 is identical with the street view on, off and never loaded, under ?dc=desktop, ?dc=tablet and ?dc=phone, and across a context loss, at speed 0 with integer chunks. (traces SB-15, SB-16, SB-42)
- **SS-143** One /* STREET */ ... /* /STREET */ block sits directly above // ---------- boot ----------, inside the sim IIFE, with const STREET its only top-level binding; it builds nothing at evaluation and sets window.ANNALS.street. (traces SB-41)
- **SS-144** Exactly the thirteen declared hook lines carry /*ST-HOOK*/; they land with the block skeleton in S0; replacing hooks swap one whole line and keep its indentation; inserting hooks go directly below the one line holding their anchor. (traces SB-41)
- **SS-145** Both seed parse sites use (?:^#|&)s=; every seed writer keeps the other params (boot and copy link in place, the five forge-preceded writers through the forge hook); a change to street= or notices= alone does not re-fly the goto; the pick loop skips a mesh the street has hidden. (traces SB-34, SB-33)
- **SS-146** The forge hook runs before the forging guard: it always keeps the hash params and releases street resources (InstancedMesh.dispose() included) only when no forge is already running. (traces SB-09, SB-34)
- **SS-147** The capture hooks record each building's variant and dims under b.xz at append time, draw no randomness and write nothing on the building or the variant; near meshes of a rebuilt settlement go stale. (traces SB-12, SB-26)
- **SS-148** The agents hook runs after updateAgents() and updateArmies() and before updateCamera; the frame hook runs after updateLOD() and before renderer.render, calling camera.updateMatrixWorld() before its frustum work. (traces SB-15, SB-10, SB-20)
- **SS-149** pinDegrade(n) holds LAD.step, DEV.seen and degradeStep together through the ladder and through a forge; with no pin the ladder lines behave as the originals. (traces SB-32, SB-38)
- **SS-150** With the street view off and no pin, every hook is the original statement or an immediate return, except the forge hook's hash keep, the frame hook's one-time build of the layer rows and its restore of today's state after a switch-off; with the street view never turned on, no street mesh, material, texture, pool or stream record is built. (traces SB-02, SB-04, SB-43)
- **SS-151** All thirteen static checks print OK after every street change to index.html; the keydown handler stays byte-identical and the atlas, docs/filigree/ and tools/filigree-* stay untouched. (traces SB-33, SB-41)
- **SS-152** The measuring tool tools/street-probe.js gains one value flag, --check <name>, in slice S0: it takes the measurements that name calls for, prints exactly one line to stdout (progress goes to stderr), accepts --cdn-dir and --port beside it, and writes nothing inside the repository. A name whose subject arrives in a later slice is added by the work that adds the subject. (traces SB-38, SB-16)
- **SS-153** Every slice S0 to S4 runs the twelve shared checks; S0 adds the hash table, S1 the fade, swaps and paths checks, S3 the frame-rate, spacing and caravan-tier checks, S4 the cloud, shadows-row, weather-dial, tidings and folk-row checks. A check keeps the same command and expected output in every slice. (traces SB-15, SB-38)
- **SS-154** A check reads only counts, hashes, booleans and static text taken at speed 0 under the virtual clock, on integer or cumulative day targets. No check reads a wall clock, an unseeded number or a frame rate; device frame rates are recorded by the owner-run device pass alone. (traces SB-16, SB-38, SB-39)
- **SS-155** The reference record is docs/street/state/3-build/off-ref.json when that file exists, else docs/street/gates/baseline.json. Fingerprints compare with fingerprint.<seed>.plain through the sha256 field of each run, never with the walk field of the baseline. (traces SB-15, SB-16)
- **SS-156** The 400-day fingerprint of both seeds is equal with the street view never loaded, off, on, on during the camera walk, on under the phone class and on under the tablet class. (traces SB-15, SB-42)
- **SS-157** With street=0 the nine views repeat the reference calls, tris, geoms, textures and objects exactly, under the phone and tablet classes street=0 equals a load without the param, and at SV5 and SV9 street=1 equals street=0. (traces SB-04, SB-42, SB-43)
- **SS-158** With street=1 every view stays within /caps/<SVn>/on for every key listed there; a missing reading counts as over the cap. (traces SB-38, SB-04)
- **SS-159** The STREET block names no clock or unseeded random source and no sim generator, and every line that calls makeStream carries the :st: key on that same line. A missing or doubled block fails both static checks. (traces SB-13, SB-14)
- **SS-160** Every instanced mesh in the scene carries instanceColor, and every slot of a street-owned instanced mesh is written up to its capacity. (traces SB-11)
- **SS-161** Outside the STREET block only declared hook lines change, the keydown handler and the stats keys stay as they are, the filigree anchors resolve outside the block, and no street marker appears under maps-site, docs/filigree or tools/filigree-*. (traces SB-33, SB-41)
- **SS-162** Both seeds load and run with no console or page error, street off and on, desktop, tablet and phone; only the aborted font hosts are left out. (traces SB-28, SB-42)
- **SS-163** Both seed parse sites are anchored, every row of /hash/table parses as written, and a seed written through ANNALS.seed keeps street=1. (traces SB-34)
- **SS-164** No class pops in within one virtual step, every ease ends within /fade/ms (at most 250), each tier threshold swaps once in and once out, and the three camera paths hold the build, reuse, return and per-frame budgets, the phone and tablet budgets included. (traces SB-05, SB-06, SB-08, SB-09)
- **SS-165** Queue positions hash the same at 30 and 60 virtual frames a second, no drawn caravan stands closer than /traffic/s0 to the one ahead or passes its true place, and the far, mid and near caravan tiers each swap once in and once out. (traces SB-06, SB-20, SB-22)
- **SS-166** Clouds repeat within a sim day, differ the next and follow the weather; the shadows row kills the shadow pass when off and reads held off for speed at degradeStep 3; the weather dial draws 1500, 1125, 750 and 375 points; the fixture tidings draw one way barrier and one muster, and none when not loaded. (traces SB-29, SB-30, SB-32, SB-35)
- **SS-167** With the roads and folk row off the caravan, caravan_near, ship, army and crowd counts at SV1 and SV4 are 0; with it on those views are within their caps and show folk at SV1 and caravans at SV4; the fingerprint is the reference either way. (traces SB-15, SB-38, SB-43)
- **SS-168** The T0-only elements, the plank lines and shutters of /facades and the kerb joints of /surface, follow the T0 presence row (in 40, out 46), never the quad level. They lie in each detail piece's fine mesh, wanted only while the T0 row is on, which eases in over /fade/ms from the row's arrival or from the frame it is first attached while the row is on, and is hidden the frame the row departs. A T0 quad adds, removes and recolours nothing: it carries only finer sampling of ink its parent already draws. (traces SB-02, SB-05, SB-06, SB-07)
- **SS-169** Street draws do not depend on the quad level. street_quad draws come from the record keyed by the quad id of the containing T2 quad, one value per segment in that quad's draw order; street_ground draws from the record keyed by the quad id of the containing detail piece, sixteen per segment and one per cell in the piece's draw order. A finer quad reads its segments' and cells' values from those records by their index there, so an instant split or merge lays the same jitter, ruts, kerb tones and paving. (traces SB-07, SB-13, SB-14)
- **SS-170** The block may call the sim's xmur3 as the string hash of settledHash and queueHash. It defines no xmur3, sfc32 or mulberry32 of its own (no function, const, let, var, property or method of those names) and never calls sfc32 or mulberry32; its one stream is the key idiom. (traces SB-13, SB-14)
- **SS-171** The tablet class is counted like the others: forced with ?dc=tablet at 1280x720 and device scale factor 1, it is held to the desktop rows of /caps, its paths to its own per-frame figures of /device_classes, and the fingerprint, street-off identity and console hold under it. (traces SB-39, SB-42)

## Renames

The ruled renames this spec follows (R10):

| was | is |
|---|---|
| coach posts | caravan halts / waystations |
| artillery hours, live-fire range | muster days |
| the 1864 sheet | the old survey (Imperial / War era sheets) |
| closures | shut ways |
| The Tithe-Yard / The Tithe-Barn (and "harvest-tithe") | The Tribute-Yard / The Tribute-Barn ("harvest-tribute"; renamed by a table-map unit in the atlas, never by street work) |

VOCAB_ST, the street view's extension of that list (ST16). Every label, row and line of player text uses the right-hand
words; new words come from the Patrinaic lexicon (reserved canon words excluded) or plain bronze-age English, and minted
names follow R9.

| old term | street word |
|---|---|
| traffic signals, traffic lights, stoplights | the gates shut at the dark hour; one-lane bridges and fords crossed in turn; toll halts |
| curfew | the gates shut at the dark hour |
| cars, trucks, buses, taxis | caravans: pack donkeys, carts and drovers |
| trains, railways, trams | caravan strings |
| pedestrians | folk |
| sidewalks, lane lines, zebra crossings, crosswalks, stop lines | kerbs, ruts, doorsteps and market paving |
| toll booths | toll halts |
| asphalt, tarmac | beaten earth, cobbles |
| traffic (the toggle) | roads and folk |
| police | the gate watch |
| neon, headlights | lamps |
| market day (named) | none: crowds are daily, with no named market day (ST13) |
| car-following model | the queue spacing (the equilibrium gap of part 10) |
| cog | stays in shipped prose, not spread (ST16) |

Names settled at integration (the section drafts used the left-hand names):

| was | is |
|---|---|
| `STREET.facadeCapture(b, v, gy)`, an inserted line keyed by the building record | `STREET.capture(s, b, v)`, hook H02, keyed by `b.xz` per settlement |
| `hashWith(s)`, a helper called at all seven seed writers | `STREET.hashFor(seed)` at boot and the copy link, and the forge hook H07 for the other five |
| quad bound `Q_TRIS` (whole-quad atomic jobs) | job bound `Q_JOB` (sliced builds) |
| "thresholds" (in `/surface`) | doorsteps |
| twelve hook lines H01 to H12 | thirteen, H01 to H13, the pick hook inserted as H06 |

## Provenance

- **The source post.** It stays the owner's paraphrase: x.com was blocked, so its author, date, link and figures are
  unread.
- **Best candidate repository (medium confidence).** `github.com/jeantimex/tokyo`, "Procedural-Tokyo", a three.js driving
  game. It compiles Project PLATEAU CityGML (including `tran`), GSI DEM tiles and OpenStreetMap roads and rail (OSM,
  ODbL), plus Poly Haven CC0 textures; it streams 256 m tiles meshed in Web Workers; it has facades by use, lane lines,
  zebra crossings and stop lines, cycling signals and cars that follow ramps; its settings panel holds clouds and a cars
  slider. The README names BoundlessNYC as the tile pattern's origin. `tanuu5/tokyo-auto-drive` is a lookalike (a
  single-file r128 drive demo with none of those data sources), not the post.
- **Research sources behind the street rules** (research only, not the post's data): 3DTilesRendererJS (screen-space
  error refinement, job queues, the LRU, the 250 ms fade ceiling; part 3 and the 3D Tiles refine idiom of part 1);
  movsim traffic-simulation-de `js/models.js` (`IDM.prototype.calcAccDet`, the intelligent driver model whose equilibrium
  gap sets the queue spacing of part 10; its noisy `calcAcc` is the forbidden name of part 20); Foundry VTT's FXMaster
  (the weather-density dial and its roof masks, part 14); Watabou's town generator; npm three@0.128.0, byte-identical to
  the vendored r128. Instanced pools stand where BatchedMesh would in later three.js releases, which r128 lacks.
- **Bronze-age colour.** Old Assyrian caravans and the Kanesh kārum are real-world colour, not Nīmlad canon.
- **Canon.** The campaign wiki, the Epēshu city chart and the Patrinaic lexicon (`lexicon/patrinaic.json`).
- **Pipeline.** Street bible (sha256 `1c2cde6e...befc9`, 2026-12-27) from research files q01 to q15; ten section drafts
  (`docs/street/spec/s01` to `s10`, 2026-12-27) merged here on 2026-12-27; rule ids renumbered in section order
  (s01-01 is SS-01, s10-16 is SS-167); SS-168 to SS-171 were appended on 2026-12-27 to settle four contradictions
  (the T0 row, level-independent street draws, the digest hash, the tablet class). The measuring tool is `tools/street-probe.js`; `index.html` is at sha
  `46046ef0`.

### Conflicts resolved at integration

Each was settled in favour of the bible, the rulings and the determinism rule.

1. **Capture hook.** One draft inserted `STREET.facadeCapture(b, v, gy)` below the base line, keyed by the building
   record; another replaced the variant pick with `STREET.capture(s, b, v)` keyed by `b.xz`. The replacing hook (H02) is
   kept: `b.xz` is the bible's stable id (record order and identity are not stable), and the base height is recomputed by
   the pure `buildingGroundY`.
2. **Picking a hidden caravan.** One draft kept a queued-out caravan pickable at its route start; another made every
   street-hidden mesh unpickable through a scale check the pick loop does not make. Resolved by one added hook line (H06,
   `STREET.unpicked(a)` in the pick loop's clip check), inert with the street view off; the hook count is thirteen, within
   the cap of 16, and ST-K05 expects `OK 13`. The section drafts measured the fingerprint with twelve hooks; H06 runs
   only in the pick path, and all thirteen static checks print OK on a throwaway copy of `index.html` with the thirteen
   hooks and a block skeleton applied.
3. **Cloud shadows on the world material.** The sky draft wraps `MAT.world` and `MAT.road`; the determinism draft said
   `MAT.world` never gets a uniform or `onBeforeCompile`. The cloud-shadow term is allowed as write 8 of part 20 (chained,
   own program cache key, zero when the deck is not drawn); a fade uniform or discard on `MAT.world` stays forbidden.
4. **Ease lengths.** The sky draft eased the deck over 0.25 s with a 0.25 s crossover, and the caravan draft allowed up to
   250 ms; all are unified to `/fade/ms` = 250 ms, the R6 ceiling, the crossover as 125 ms out and 125 ms in.
5. **Presence thresholds.** Plain "R < 150" and "R < 700" in the facade, prop, sky and layer drafts are replaced by the
   hysteresis rows (T1 in 150 / out 172, T2 in 700 / out 805), as the tier draft and SB-02 require.
6. **One quadtree.** The tier draft's street quadtree, the stream draft's 8000-triangle atomic quad jobs and the facade
   draft's 140.625 m detail pieces of up to 90000 triangles are one structure: the detail piece is the T1 level of the
   quadtree, every build is sliced into jobs of at most 8000 triangles, and a piece attaches when its last job ends. The
   drafts left the content of a drawn ground quad undefined; the trodden band is set here as `street_quad`'s own ink
   (keyed `st:street_quad:quad.id:0` on the T2 ancestor), and the T0 level is set as finer sampling of its parent's content,
   the T0-only elements drawn in each piece's fine mesh under the T0 row.
7. **Admission.** The stream draft bounded leaves at half the calls and half the triangles at 8000 a leaf; the facade
   draft allowed 21 pieces in the disc and 200000 drawn triangles. One bound now holds: ground quads and pieces together
   at most `floor(calls_budget/2)`, drawn triangles at most `floor(2*tris_budget/3)`, nearest the focus first; the
   resident cap is the lower of the class figure and the view tier's caps figure.
8. **Pools.** The stream draft's per-quad slot ranges give way to the prop draft's world-wide pools refilled
   nearest-first from owner records.
9. **Halt record.** The prop draft put the fitting counts first in the halt stream; the caravan draft drew the dwell
   (u0, u1) first and keyed it on the arrival day. One record per whole sim day now draws u0, u1, the counts, then the
   per-fitting draws; a dwell reads its arrival day's record and today's fittings read today's. Waystations for unwalled
   destinations and the 12 m merge of halt sites come from the bible's `caravan_halt` label ("caravan halts, waystations
   and toll halts").
10. **Gate lamps.** Two per gate (prop draft) against three (gate draft): three, since the lamp flicker numbers gates and
    the watch stands by the way; the watch is drawn from the folk pool.
11. **Tidings draws.** The tidings draft drew cosmetic choices from a stream with day `start_ab`; the prop draft and the
    bible (class state "notice", no key) draw nothing for shut ways and muster days. They draw nothing; the banner count
    follows the settlement's size.
12. **Trip key.** Joined with `|` in the caravan draft and with `,` in the determinism draft and the bible's id table:
    `,`.
13. **Hash writers and rows.** The hash draft rewrote all seven writers through one helper; the hook lines rewrite two
    in place and restore params for five through the forge hook, which keeps the hook count bounded. The rows were to be
    built at boot (layers draft) or lazily only with the street view on (block draft); they are built on the first frame
    with a ready scene whatever the street state, since the master row is how the view is turned on, while GPU resources
    stay lazy.
14. **Queue digest rounding.** Six decimals (caravan draft) against 1 cm (page-interface draft): 1 cm.
15. **Crowd key.** "settlement id" (prop draft) is the bible's `s.idx`.
16. **The fog helper.** `mulberry32` is forbidden in the block while the fog copy is absent; ST11 requires the copy with
    its helpers byte for byte, so the change that adds the copy lifts that ban for the copied span only.
17. **Owner data the spec settles.** The marble palette, the temple site and the queue constants are set by this spec and
    carried as owner-glance data items in part 26; the SV2 dark-hour time is recorded as open and the frozen view is not
    changed.
