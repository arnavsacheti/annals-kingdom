# The street view: engineering specification

Date 2026-12-30. Street bible sha256 `9e776316ca72c43c80429bfbfebe1ad22eafe6d4f3f71c6945b2e4030397c05e`. Machine-readable twin:
`docs/street/street-spec.json` (same date); every figure named here sits at the JSON pointer given in the part title.
A code citation is the file name `index.html`, a space, two colons, a space and then a literal that occurs in
`index.html` (sha256 `1da69cd7...`, 8356 lines) exactly as quoted.

## 0. What is built and how the parts fit

The street view is a render-only layer of the 3D sim (`index.html`) that fills the nearest radius tiers with street
detail: facade detail on every settlement's houses, marble-pale houses and the Blue Temple of Thobrauk in Epēshu, ruts,
kerbs and market paving, a trodden-earth ground sheet on the existing heightfield, folk in the market quarter, ford
stones, toll-halt fittings, town gates whose leaves shut at the dark hour, caravans drawn as queues that take fords and
one-lane bridges in turn, a cloud deck with ground shadows, a weather row that thins the rain and snow, and the herald's
tidings (shut ways and muster days) drawn from a loaded snapshot. Nothing it draws feeds back into the sim.

- **Where it lives.** One `/* STREET */ ... /* /STREET */` block in `index.html`, directly above
  `// ---------- boot ----------`, whose only top-level binding is `const STREET`, plus thirteen hook lines tagged
  `/*ST-HOOK*/` (part 9). The atlas (`maps-site/`), `docs/filigree/` and `tools/filigree-*` are never edited.
- **Switch.** Hash param `street=1` or the master layers row; default off. With it off every frame is the sim's own.
- **Radius tiers.** T0 [9, 40), T1 [40, 150), T2 [150, 700), T3 [700, 2400), T4 [2400, 11001) on `CAM.radius`. Street
  detail lives in T0 to T2 with presence pairs (in, out) T0 40/48, T1 150/180, T2 700/840; at R >= 2200 the street holds
  nothing (far quiet).
- **Ids.** `b.xz` (a building's x and z rounded to whole metres), `a.key` (`route.key+'|'+Math.floor(a.departDay)+'|'+`
  the goods index), `route.key` (the `W.routes` key `i+'>'+j`, source then destination), `s.idx` (index in
  `W.settlements`), `quad.id` (the street quad's tree path), `cell.idx` (a sky cell's integer pair).
- **Randomness.** Every street choice comes from `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, the sim's own xmur3 to
  sfc32 stream, built once per key through one record cache. Presentation time `ST.t` accumulates from `dt` only. The
  block never names `W.rng`, the unseeded random function, the wall-clock date or the high-resolution timer.
- **Slices.** S0 the instrument (block skeleton, hooks, hash parser, ladder pin, the debug handle `ANNALS.street`), S1
  streaming (tiers, queue, residency, fade), S2 near detail (facades, surface, ground, landmark), S3 life (caravans,
  crossings, toll halts, gates, crowds), S4 sky and layers (cloud deck, shadows and weather rows, tidings). Each slice
  runs the checks of part 10. The build units are listed separately at `/units`.
- **Device classes.** desktop, tablet (desktop settings) and phone, the sim's own classes chosen once by `?dc=` or the
  pointer; a class scales how much is drawn and how far, never which classes draw (part 2, part 11).

Integration notes, applying across parts: the solid and surface meshes of a quad and every prop pool draw on their own
instances of the street fade material (the world patch chained with a 4x4 ordered dither, program key
`annals-street-fade`), never on `MAT.world` itself; the only change street code makes to `MAT.world` and `MAT.road` is
the cloud-shadow wrapper of part 6. The tidings props, the weather row and the way-bar, gate-watch and levy-banner pools
follow the T2 presence pair (in below R 700, out above R 840). The roads-and-folk row acts only below R 2200.

## 1. Tiers, refinement, presence pairs and fade (`/tiers`, `/fade`)

Date: 2026-12-30. Owns `/tiers` and `/fade` of street-spec.json. Source of truth: the street bible (SB-01 to SB-06, SB-11 to SB-13, SB-23, SB-46), rulings R6, ST2 and ST4.

### What this section fixes

How near the camera must be before each street level exists, how a street quad decides to split into finer quads, how a level is kept from flickering at its edge, and how anything new arrives on screen. Every other street section builds on these numbers: a class is drawn by the pair of its farthest tier, a quad refines by the screen-space-error rule below, and every arrival eases in by the fade below.

### Radius tiers

A radius tier is a nearness band of the camera radius R = CAM.radius (metres), the orbit distance from the eye to the focus, set once per frame in updateCamera from a log-linear zoom between 9 and 11000. It is not a building tier (material class 1 to 3) and not a label tier. The bands are half-open, contiguous and cover the whole zoom: a view's tier is the band with R_min <= R < R_max; T4 ends at 11001 so that R = 11000 lies inside it.

| tier | R_min | R_max | one metre on screen (H 720, fov 46) | what this nearness carries |
|---|---|---|---|---|
| T0 | 9 | 40 | ~94 px at R 9, 21.2 px at R 40 | person scale: door leaves, ruts, kerb stones, single figures |
| T1 | 40 | 150 | 5.65 px at R 150 | caravan strings at true size, town gates, fords, halts, folk in the market |
| T2 | 150 | 700 | 1.21 px at R 700 | a ward: street quads, the great streets, the landmark, the cloud deck |
| T3 | 700 | 2400 | 0.35 px at R 2400 | nothing new; the street draws nothing from R 2200 out (far quiet) |
| T4 | 2400 | 11001 | 0.08 px at R 11000 | the realm; nothing new |

Every street-made class has its farthest tier at T2 or nearer. Classes that reach T3 or T4 are the existing ones (built grain, roads, terrain, water, sky, woods, caravans, ships, hosts, flocks, town names) and are drawn exactly as today.

### Presence pairs (hysteresis)

Hysteresis is hand-rolled, after the sim's own settlement swap (to the low mesh above 2400 m, back to the high mesh below 2200 m). THREE.LOD is never used for it: in r128 it switches at the bare threshold and takes no hysteresis argument.

Each street tier T0, T1, T2 owns one pair (in_R, out_R) on CAM.radius:

| tier | in_R | out_R | admits |
|---|---|---|---|
| T0 | 40 | 48 | the T0 quad level: person-scale pieces of the T0..T1 classes (door leaves, lintels, ruts, kerb stones, figure detail) |
| T1 | 150 | 180 | the T1 quad level and every street class whose band ends at T1: street_ground, facade_detail, marble_facade, crowd, town_gate, ford_stones, caravan_halt |
| T2 | 700 | 840 | the T2 quad level and every street class whose band ends at T2: street_quad, landmark_facade, cloud_deck, fog_wash, shut_way, muster_day |

- A pair is either held or released. A released pair becomes held on the first frame with CAM.radius < in_R; a held pair becomes released on the first frame with CAM.radius > out_R. Between the two radii it keeps its previous state.
- in_R is the tier's own R_max. So on any camera path a class is present across its whole band (it is held everywhere below its band's far edge), and it only ever fades in inside its band, never outside it (R6).
- out_R = 1.2 x in_R. A class lingers at most 20% beyond its band when the camera pulls back, and every out_R lies far inside the settlement high-mesh band (all <= 2200).
- The street's nine reference views sit at R 9, 30, 30, 60, 120, 200, 600, 2300 and 11000. None lies in a window [in_R, out_R], so whether each pair is held at a reference view does not depend on how the camera got there.
- Caravan swaps (the far mark, the present mesh, the near string) take their own pairs from the traffic section. They keep this section's fade and its far ceiling.

Far ceiling. No street mesh, pool or name is visible while CAM.radius >= 2200, whatever any pair says. Crossing 2200 outward is a cut, not an ease: everything street-made is hidden that same frame, its queued build jobs are dropped, and the calls, triangles, geometries and objects of a T3 or T4 view equal the street-off counts.

State. The pair flags, the per-quad levels and the fade ages live in the STREET namespace (ST), presentation only. A settlement rebuild (W.rebuildQueue) resets the sim's own hi/lo swap but never these flags; it only invalidates that settlement's built street quads, which rebuild and fade in again. A reforge clears ST, so every pair starts released and is decided on the next frame.

### Refinement by screen-space error

Inside a held pair, street quads split and merge by screen-space error (SSE):

    sse_px = geomErr * H / (2 * d * tan(fov / 2))

- geomErr: the geometric error in metres authored for the quad's level (table below), a constant of the level, never measured at run time.
- H: the viewport height in CSS pixels, window.innerHeight. Never device pixels: the pixel ratio follows the device class and the quality ladder (any ladder step >= 1 drops it to 1), and the refine choice must not move when the ladder moves.
- fov: camera.fov in degrees (46 today), read each time, not copied as a constant.
- d: the eye distance (camera.position) to the nearest point of the quad's bounding box. Never CAM.radius, which is only the distance to the focus.
- A quad of level Tk with k >= 1 splits into level T(k-1) children when sse_px > target_px = 16 and the T(k-1) pair is held. Its children merge back into it when the quad's sse_px < 0.8 x 16 = 12.8 px, or at once when the T(k-1) pair is released.

| level | geomErr (m) | split distance at H 720 (16 px) | merge distance at H 720 (12.8 px) | meaning |
|---|---|---|---|---|
| T0 | 0.25 | 13.3 m | 16.6 m | leaf level; it never splits |
| T1 | 0.9 | 47.7 m | 59.6 m | splits into T0 pieces near the eye |
| T2 | 3.4 | 180.2 m | 225.3 m | splits into T1 quads |
| T3 | 15.8 | 837.5 m | 1046.9 m | the settlement's existing high mesh as the root; first street quads (T2) appear under it |
| T4 | 41.5 | 2199.8 m | 2749.7 m | the existing low/high settlement swap expressed as an error; street code never drives it |

At H 720 one metre of error splits at 53.0 m; the split distance scales with H (x2 at H 1440, x0.92 at H 664). Each level's error is set so that at H 720 its split distance meets the out_R of the next-finer pair, and so that on a 664 px phone viewport it still exceeds that tier's in_R (44.0 m > 40, 166.2 m > 150, 772.4 m > 700).

Focus floor. The quad that holds the orbit focus (CAM.focus) is always refined down to the finest level whose pair is held, whatever its sse_px. This keeps every class present at the focus on short or unusual viewports. The streaming section's job queue serves the focus quad's jobs first, so its budget never leaves this floor unmet; a full cache keeps only the other quads coarse.

Device classes never move a band, a pair, the 16 px target or a level's geomErr. A device class may scale how far from the eye quads other than the focus quad split (its draw-distance fraction, owned by the device section), never whether a class is present.

### Fade

`/fade` = { ms: 200, method: "dither" }.

- Ease. Whatever street-made arrives eases in over 200 ms of ST.t, within R6's 250 ms. Its age is 0 and its fade value is 0 on the first frame its mesh is submitted (not when its pair becomes held, and not while its build job waits in the queue); each later frame adds that frame's dt to the age; the fade value is min(1, age / 0.2), snapped to 1 once the age is within 1e-6 s of 0.2 s. At 60 frames a second the ease takes exactly 12 frames (a step of 0.083), at 30 frames a second exactly 6 (a step of 0.167).
- Clock. Age is accumulated from tick's dt only: ANNALS.step advances it, a stalled or hidden frame does not, and no wall-clock or high-resolution timer is ever read.
- Method. The fade is a screen-door dither, never alpha blending (no transparent pass, no sort, no change to the draw count). Street meshes use their own material: a patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true})) whose onBeforeCompile first runs the world patch, then appends a discard; and whose customProgramCacheKey returns its own key ('annals-street-fade'), never 'annals-world'. A per-material uniform uFade (0..1) drives it, so one fading quad never fades MAT.world or another quad. The fragment's threshold b is a fixed 4x4 ordered (Bayer) matrix indexed by gl_FragCoord.xy, b = (index + 0.5) / 16: no noise, no hash, no stream.
- Split and merge. An incoming mesh keeps a fragment when b < uFade; an outgoing mesh keeps it when b >= uFade; both read the same uFade. On a split the children ease in while the parent eases out on the complementary pattern, so each pixel is drawn by exactly one of them, with no hole and no overlap; when the ease ends the parent is hidden. A merge runs the same cross-fade the other way.
- Release below the ceiling. When a pair is released, its meshes ease out over the same 200 ms and are then hidden and handed to the eviction queue. At CAM.radius >= 2200 nothing eases: the far ceiling cuts at once.
- Shadows. The shadow pass does not see the dither (no custom depth material), so a mesh casts no shadow until its fade value reaches 1, and stops casting on the frame its ease-out starts.
- Names. A street-made name (a DOM label of the street block) takes its own label class with transition:opacity .2s, never the shipped .lbl ease of 0.5 s. A name starts its ease only on the frame its own ink reaches a fade value of 1, so a name arrives at or after its ink. The shipped labels keep their own ease and their own radii.

### Scope and determinism

- Every settlement on every seed gets the same bands, pairs, levels and fade (the procedural seed tamar1374 runs them unchanged). No radius, error or ease is specific to Epēshu; only the Epēshu-only classes (marble_facade, landmark_facade) add their own place condition on top of the T1 and T2 pairs.
- Nothing in this section draws a random number. Pairs and levels are functions of CAM.radius, camera.position, camera.fov, innerHeight and the quad bounds; the fade is a function of ST.t and the fixed dither matrix. Street choices elsewhere use the keyed stream makeStream(W.seed+':st:'+cls+':'+id+':'+day); this section needs none.
- These rules write only mesh visibility, material uniforms and castShadow on street-made meshes; they write no W field and add no sim state, so the simDays(400) fingerprint is the same with the street view on, off or never loaded.

### Code anchors

- index.html :: const CAM_ALT_MAX = 11000;
- index.html :: const R = Math.exp(lerp(Math.log(9), Math.log(CAM_ALT_MAX), CAM.t));
- index.html :: CAM.radius = R;
- index.html :: camera = new THREE.PerspectiveCamera(46, innerWidth/innerHeight, 2, CAM_FAR);
- index.html :: camera.near = clamp(R*0.02, 0.5, 50);
- index.html :: function updateLOD(){
- index.html :: if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }
- index.html :: else if(!s.meshHi.visible && d < 2200){ s.meshHi.visible = true; s.meshLo.visible = false; }
- index.html :: s.meshLo.castShadow = true; s.meshLo.visible = false;
- index.html :: function ratioNow(){ return pixelRatioFor(DEVICE.cls, window.devicePixelRatio, degradeStep, innerWidth); }
- index.html :: MAT.world = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true}));
- index.html :: mat.customProgramCacheKey = function(){ return 'annals-world'; };
- index.html :: transition:opacity .5s}
- index.html :: else if(l.cls==='dist') op = R < 950 ? 1 : 0;
- index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
- index.html :: if(W.sheepMesh && CAM.radius < 2200){
- index.html :: function tick(dt, nowMs){
- index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }

Rules of this part: SS-01 to SS-16 (full text under "Rules").

## 2. Streaming queue, budget, residency and device classes (`/stream`, `/device_classes`)

Date: 2026-12-30. It owns `/stream` and `/device_classes`. It follows the street bible (rules SB-04 to SB-13, SB-39, SB-46 and SB-48, and its "## Phone (mobile block)", criteria SM1, SM2, SM4, SM5 and SM8) and the rulings ST8 and ST9. Every code location is listed verbatim under "## Code locations".

### What this section builds

The stream is the part of the STREET block that turns "which street quads should exist near the eye this frame" into built, resident, culled scene meshes, without Workers and without ever letting a frame build more than a fixed amount. It owns four things:

1. the per-frame build queue (how many quad jobs and how many triangles a frame may build);
2. residency (a JavaScript `Map` used as an LRU, with hard caps on resident triangles and bytes);
3. culling (each quad group and each instanced pool sets its own `visible` from a bounding sphere);
4. the device classes, which set the per-frame caps and the presentation scales for each kind of device.

It does not own the tiling, the quad size, the refine target or the hysteresis pairs (those live in `/tiers`), nor what a quad contains (facades, ground, crowds and the rest live in their own sections). It calls their builders through one job interface: `count(quad)` returns the exact number of triangles a quad's build will emit, without making geometry; `build(quad, from, budget)` emits whole pieces in key order starting at piece `from` until the next piece would pass `budget`, and returns the pieces done and the triangles emitted.

### The numbers

| field | value | meaning |
|---|---|---|
| `/stream/max_jobs_frame` | 6 | quad jobs started or continued in one frame, desktop and tablet (ST9's ceiling) |
| `/stream/tri_cap_frame` | 24000 | triangles built in one frame, desktop and tablet |
| `/stream/resident_tris` | 480000 | triangles held by all resident street entries together, any class |
| `/stream/lru` | `map` | residency is one `Map` keyed by `quad.id`, insertion order = recency |
| `/stream/cull` | `sphere` | visibility from `Frustum.intersectsSphere` on each entry's bounding sphere |

Why these values. The near tiers may add at most 300000 triangles to the main pass over the street-off count of the same view (T2: 200000; SB-39). Resident triangles include quads built but out of the frustum this frame, so the resident cap is 1.6 times the largest drawn allowance: 480000. A street piece built through the sim's own geometry form carries position, colour, glow, autumn tint and normal (13 floats, 52 bytes a vertex, 156 bytes a non-indexed triangle), so 480000 resident triangles weigh about 74.9 MB, inside the 96 MB resident byte cap with room left for instance buffers. At 24000 triangles a frame, a desktop fills the full T0 allowance in 13 frames (about 0.2 s at 60 fps) and a phone, at half the cap and a 30 fps frame cap, in 25 frames (about 0.8 s), well inside what the reveal ease can carry.

### Where it runs in a frame

The stream advances once per drawn frame, from `tick`, after `updateLOD()` has run (the camera has moved and the settlements have taken their high or low mesh) and before `renderer.render(scene, camera)`. Because `tick` is only called on a drawn frame, the phone's 30 fps frame cap paces the queue too: three jobs a drawn frame, never three jobs a skipped rAF. The stream never reads a clock: no `nowMs`, no `performance.now`, no `Date.now`. A frame's budget is a count of jobs and a count of triangles, so the same seed, camera state and class always build the same quads in the same order.

One stream step, in order:

1. **Release check.** If the street view is off, or the camera radius is at or past the street band's release bound (`/tiers/hysteresis`; at the latest R 2200), run the release (below) and stop.
2. **Wanted set.** Walk the quad tiling around `CAM.focus` within the street reach times the class's `draw_dist_frac`, refining by the screen-space rule of `/tiers/refine` with H = CSS `innerHeight` (never device pixels, so neither the pixel ratio nor the frame ladder moves the wanted set). The leaves are the wanted quads. Each wanted quad gets an excess value e = projected error in px minus the refine target.
3. **Touch.** Every wanted quad already resident is moved to the recent end of the `Map` (`delete` then `set`) and marked drawn.
4. **Queue.** The pending list is rebuilt from scratch every frame: every wanted quad that is not resident, plus any job left half-built from an earlier frame whose quad is still wanted. A half-built job whose quad is no longer wanted is dropped and its partial arrays released. Order: the half-built job first (at most one exists, see slicing), then by e descending, then by `quad.id` ascending as a string. Nothing else orders the queue.
5. **Admission and build** (below).
6. **Swaps** (below): parents and children change places only whole.
7. **Eviction** (below), if any cap is exceeded.
8. **Cull** (below).

### Admission and build

Per frame the stream keeps two counters from zero: `jobs` and `built`. It walks the ordered queue:

- Stop when `jobs` equals the class's `max_jobs_frame`.
- Take the job's exact triangle count `n = count(quad)` (minus what it already built, for a half-built job).
- Make room first: if `resident + n` would pass `resident_tris`, or its bytes would pass the class's `resident_bytes`, evict (rule below) until it fits; if it cannot fit because every remaining entry is pinned, stop admitting for this frame: the view stays coarse where it is.
- If `built + n <= tri_cap_frame`, build it whole: `jobs += 1`, `built += n`.
- If `built + n > tri_cap_frame` and `jobs > 0`, stop: the job waits at the head for the next frame. The stream never skips a large job to start a smaller one behind it; strict order keeps the build sequence a function of the wanted set alone.
- If `jobs == 0` and `n > tri_cap_frame` on its own, slice it: build whole pieces in key order up to `tri_cap_frame`, keep the partial arrays and the piece cursor on the job, `jobs = 1`, and stop. The job continues at the head of the next frame. A sliced quad is not resident, not drawn and not counted resident until its last slice is built.

So every frame satisfies `jobs <= max_jobs_frame` and `built <= tri_cap_frame` exactly, with no overshoot. A finished job becomes one scene group under the street root, `visible = false` until its swap, entered at the recent end of the `Map` with its triangle count, its byte count and the identity of the `meshHi` of every settlement its bounds touch.

Each build takes all its choices from the cached keyed stream `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, so a quad evicted and built again produces the same arrays. No builder calls `archVariant` or `buildArch` with `W.rng.det`, and near detail is never appended into a settlement's `meshHi`; it is its own mesh.

### Swaps without holes

The coarse world under the street is always there (meshes, ground and roads the sim already draws), and street detail is added over it. Within the street detail, a parent quad and its four children change places only whole:

- refine: the parent stays drawn until all four children are resident; then, in one frame, the children are marked drawn and the parent is not;
- coarsen: the children stay drawn until the parent is resident; then the parent is drawn and the children are not;
- while a swap waits, the waiting side is pinned.

A quad is never left with a hole where neither it nor its replacement draws.

### Residency: the Map LRU

Residency is one `Map` from `quad.id` to an entry `{group, tris, bytes, sphere, hi}`. The `Map`'s insertion order is the recency order: touching an entry deletes and re-sets it; eviction walks from the head (least recent). Two running totals are kept exactly: resident triangles (sum of `tris`) and resident bytes (sum over every attribute array of `array.byteLength`, plus the index if any, plus `instanceMatrix.array.byteLength` and `instanceColor.array.byteLength` for instanced pools).

Caps: resident triangles never exceed `/stream/resident_tris` (480000) and resident bytes never exceed the class's `resident_bytes`. Because room is made before a build and a build is refused when room cannot be made, neither total ever passes its cap, even for one frame.

Pinned entries are never evicted: an entry drawn this frame, a parent kept as the fallback for children not yet all resident, and children waiting for their parent. When eviction meets only pinned entries it stops, and admission stops with it: a full cache keeps the view coarse and never leaves a quad undrawn.

Eviction of an entry: remove its group from the scene, call `geometry.dispose()` on every geometry it owns, call `dispose()` on every `InstancedMesh` it owns (that is what frees the instance matrix and colour buffers; the sim's scene disposal never calls it), subtract its totals, and delete it from the `Map`. The shared `MAT.world` and `MAT.road` materials are never disposed by street code.

### Instanced pools

Pools (props, figures) are built at full capacity with every slot coloured at creation, spare slots included, before `count` is lowered; every pool drawn with `MAT.world` carries `instanceColor`; one pool per prop type. A class's `instance_frac` lowers `count` (the draw range) on the street's own presentation copy, in the order the key gave; it never reorders instances and never touches an instance any `W` field addresses by index. Pool bytes count at full capacity.

### Culling by sphere

After the swaps the stream calls `camera.updateMatrixWorld()` and builds its own frustum from `camera.projectionMatrix` times `camera.matrixWorldInverse` (its own `Frustum` and `Matrix4`, never the sim's shared `_frust`, which can carry last frame's rotation). Then:

- each drawn quad group: `visible = frust.intersectsSphere(entry.sphere)`; the sphere is fixed at build, centred on the quad at ground height and wide enough for the quad's half diagonal plus its tallest piece;
- each instanced pool: `visible = count > 0 && frust.intersectsSphere(pool.sphere)`, where the pool's sphere encloses every live instance and is recomputed only when its live instances change (r128 builds an `InstancedMesh` with `frustumCulled` false and would otherwise cull only by the base geometry's sphere);
- every entry not drawn this frame: `visible = false`.

A hidden group also drops out of the shadow pass. Rocks, sheep and birds stay as the sim draws them; the stream adds no cull to them and copies none of their randomness.

### Release and far quiet

Release runs when the street view is turned off, when the camera radius reaches the street band's release bound (at the latest R 2200), and when the world is forged anew. It clears the queue (dropping any half-built job), evicts every entry through the eviction path (pins do not hold during a release), disposes every pool, and leaves the street root with no children. From the release bound outward no stream step runs, so from R 2200 the main pass's calls, triangles, geometries and scene objects equal those with the street view off. Detail returns only once the radius is back inside the band's own lower bound (`/tiers/hysteresis`). A forge replaces `W` and the scene; the stream treats a new `W` as a release and starts empty.

### A town rebuilt

A settlement's high mesh is replaced whole when it leaves `W.rebuildQueue`. Each entry remembers the `meshHi` object of each settlement its bounds touch; at the touch step, an entry whose remembered `meshHi` is no longer the settlement's current one is stale: it is evicted (pins do not hold for a stale entry; its parent or the coarse world covers it) and its quad, still wanted, re-enters the queue. The stream reads `s.meshHi` and never writes it.

### Hidden tab and lost context

The sim's frame loop parks while the tab is hidden or the GL context is lost, and `tick` is not called, so the queue makes no step and builds nothing until frames resume. On a restored context three re-uploads geometry from the CPU-side arrays, so the stream keeps every resident entry's arrays (it never frees them after upload) and nothing is regenerated. An entry found without its arrays is evicted and built again from its key, which gives identical arrays. The world and the sim are never regenerated.

### The counts it keeps

Each frame the stream records four integers for the street's stats: quads started or continued this frame (`jobs`), triangles built this frame (`built`), resident triangles and resident bytes. They are exact counts, a pure function of seed, sim day, camera state and class, and they are the values the per-view caps in `/caps` bound (`quads_per_frame <= max_jobs_frame`, `built_tris_per_frame <= tri_cap_frame`, `resident_tris <= /stream/resident_tris`).

### Device classes

The classes are the sim's device classes as it chooses them once, before the GL context exists: `?dc=desktop`, `?dc=tablet` or `?dc=phone` forces a class; otherwise a coarse pointer with the window's short side at most 600 CSS px chooses phone, and anything else desktop. Tablet is never chosen on its own and takes desktop settings. Host hints (device memory at most 2, at most 4 cores) only lower a phone's starting ladder rung; they never change the class. A device class is not a radius tier.

Rule of the classes: delay, never drop. A class scales how much is drawn and how far (instance fraction, draw distance, weather step, per-frame build caps); it never removes a street class and never touches `W.rng`, the seed or the sim. The per-frame caps are a function of the class only, never of `degradeStep` or the ladder, so the counts of a class are reproducible.

| field | desktop | tablet | phone |
|---|---|---|---|
| pixel_ratio (class ceiling; any ladder step at or past 1 gives 1) | 2 | 2 | 1.6 |
| max_jobs_frame | 6 (= `/stream`) | 6 | 3 |
| tri_cap_frame | 24000 (= `/stream`) | 24000 | 12000 (half) |
| resident_bytes | 96000000 | 96000000 | 96000000 |
| calls_cap (draw calls the street adds to the main pass) | 24 | 24 | 24 |
| tris_cap (triangles the street adds to the main pass) | 300000 | 300000 | 150000 |
| ladder_floor_fps | 42 | 42 | 27 |
| ladder_floor_step | 0 | 0 | 2 |
| instance_frac | 1 | 1 | 0.5 |
| draw_dist_frac | 1 | 1 | 0.7 |
| weather_step (default step of the weather row) | 1 | 1 | 0.5 |

Notes on the values.

- `resident_bytes`: the phone ceiling is the one byte cap for every class (SM8: each class stays at or under it). It is 96 MB, under the 100 MB phone proposal, and it covers the full `resident_tris` of 480000 at about 156 bytes a triangle plus pools. A phone reaches far less of it in practice, since its draw distance is 0.7 of the desktop's and its pools hold half.
- `calls_cap` and `tris_cap` are what the street may add over the street-off count of the same view in its nearest tiers (T0, T1). At T2 the per-view allowance in `/caps` (+16 calls, +200000 triangles) is tighter and binds; from R 2200 the street adds nothing. The phone keeps the full call allowance because a class draws every street class (delay, never drop); its triangle allowance is half, from half the instances and 0.7 of the reach.
- `ladder_floor_fps` and `ladder_floor_step` are the floors a class must hold on a real device: desktop at least 42 fps with `degradeStep` 0 over a 60 s descent; phone a median of at least 27 fps at its 30 fps frame cap over a 5-minute descent and idle, with `degradeStep` never past 2. The sim's ladder itself steps a phone down below 28 fps and a desktop below 42; the floors here do not change it.
- Phone counts are taken at a 390x664 viewport, pixel ratio 1.6, with `?dc=phone`; desktop counts at the desktop viewport with `?dc=desktop`. Counts under `?dc=desktop` and `?dc=phone` leave the simDays(400) fingerprint and the street-off identity unchanged.
- All class values are proposals until the owner's real-device runs settle them (the desktop run for the desktop flip, the real-phone run for the phone flip, filed separately); `max_jobs_frame` 6 and 3 and the half triangle cap are fixed by ST9 and ST8 and do not move.

### Code locations

```
index.html :: const _frust = new THREE.Frustum(), _pm = new THREE.Matrix4();
index.html :: _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
index.html :: for(const ch of W.chunks) ch.visible = _frust.intersectsSphere(ch.userData.sphere);
index.html :: if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }
index.html :: s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);
index.html :: W.rebuildQueue.delete(s);
index.html :: g.setAttribute('aAut', new THREE.Float32BufferAttribute(gb.a, 3));
index.html :: g.computeVertexNormals();
index.html :: function disposeScene(){
index.html :: updateLOD();
index.html :: renderer.render(scene, camera);
index.html :: if(glxIdle()){ GLX.parked = true; return; }
index.html :: function glxIdle(){ return document.hidden || GLX.lost; }
index.html :: cv.addEventListener('webglcontextrestored', () => {
index.html :: let DEVICE = null;
index.html :: // Presentation only: never the seed, the seeded streams or instance counts. Tablet takes desktop settings.
index.html :: const q = new URLSearchParams(location.search).get('dc');
index.html :: const cls = forced ? q : (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) <= 600 ? 'phone' : 'desktop');
index.html :: const rung = !forced && cls === 'phone' && (mem > 0 && mem <= 2 || cores > 0 && cores <= 4) ? 1 : 0;
index.html :: return Math.min(dpr || 1, step >= 1 ? 1 : cls === 'phone' || w <= 760 ? 1.6 : 2);
index.html :: const LADDER = {arm: 4000, win: 4000, up: 50, hold: 30000, floor: {phone: 28}, top: {phone: 4}};
index.html :: const frameCapFor = (cls, step) => cls === 'phone' ? (step > 3 ? 20 : 30) : 0;
index.html :: if(cap && nowMs - DEV.drawn < 1000/cap - 4) return;
```

Rules of this part: SS-17 to SS-34 (full text under "Rules").

## 3. Near facades, street surface and ground (`/facades`, `/surface`, `/ground`)

Date: 2026-12-30. Owns `/facades`, `/surface` and `/ground`.

Three layers bring the last 150 m of a descent to life: detail on the house fronts, wear and stonework on the streets, and a fine ground sheet between them. All three are presentation only. They read the world and write nothing back. Quad tiling, refinement, the build queue, fades and culling belong to the streaming rules; this section says what a quad job builds.

### What a quad job yields

| mesh | material | holds | bands |
|---|---|---|---|
| solid | the quad's own instance of the street fade material (the world patch chained with the dither, program key `annals-street-fade`) | ground sheet; facade detail, marble skin and thresholds | sheet T0..T2, the rest T0..T1 |
| surface | a second instance of the street fade material with polygon offset -5, -5 | ruts, kerbs, market paving | T0..T1 |

Both are merged, non-indexed triangle soups built with the sim's own builder, with the same attributes (position, color, aGlow, aAut) and outward winding, so season, snow, wet and lamp-glow shading work unchanged. Empty meshes are not created. Each mesh carries its own bounding sphere for culling. Nothing here is instanced; if a pooled InstancedMesh on MAT.world is ever added for these pieces, every slot carries instanceColor. The landmark is one further mesh, built once per world.

### Capturing the variant

A building record does not store which of the four cached variants stands on it, and each rebuild of a settlement picks again. Detail that must meet the walls therefore takes the variant at the moment it is appended:

index.html :: const v = archVariant(b.t, b.tier, rng);

One hook line directly after it calls `STREET.capture(s, b, v)`. The block keeps, for each settlement, a Map from the building's stable id `b.xz` (its x and z rounded to whole metres) to `{t, tier, ry, sc, v}`, where `v` is the variant record `{gb, dims}`; the hook at the top of the settlement build (`STREET.rebuilt(s)`) starts a fresh map for that settlement. The call draws no random number and changes nothing in the sim, and it runs whether the street view is on or off, so the map is current when the view is switched on. A building with no entry gets no facade.

A quad is stale once its settlement is queued for rebuild:

index.html :: const s = W.rebuildQueue.values().next().value;

Its old facades still match the old walls while the settlement waits. As soon as `s.meshHi` is a different object they are hidden, and the quad is queued again. Replaced and evicted geometries are disposed.

### Reading a variant

`dims` gives only `sx`, `sz`, `h` and `col`; wall height and openings are read from the variant's vertices. The layouts below follow from the order of pushes here:

index.html :: function buildArch(t, tier, rng){
index.html :: function addDoor(gb, x, wallZ, hgt){
index.html :: function gbWindow(gb, x, y, z, w, h, nx, nz, glowPhase){
index.html :: door: 0x4a3826, window: 0x2f2b26,

- Body box: the first 30 vertices (four sides and a top). Its extents give the wall planes and the wall height `wh`. GRANARY: vertices 120..149, after its four posts. KEEP: 0..29 and 30..59. TAVERN at tier 2 or 3: 0..29 and the upper storey 30..59. TEMPLE: the nave 0..29 and the tower 60..89.
- Openings: every six-vertex run whose colour equals `hexRGB(PAL.door)` or `hexRGB(PAL.window)` exactly. Neither colour is jittered, so the match is exact. Each run gives a rectangle and the axis it faces.
- Gable ends: triangles lying in an end plane of any body box with every y at or above that box's top (the TEMPLE's are on its nave, a tavern's on its upper storey). Hip roofs have none.
- WALL and TOWER are skipped. Any other archetype is handled by the rules above.

Detail is generated in the variant's local frame and placed with the same transform as the walls (`b.x`, ground height `gy`, `b.z`, `b.ry`, `b.sc`), so it sits flush:

index.html :: function gbAppend(dst, src, x, y, z, ry, s){
index.html :: function buildingGroundY(x,z){

### Facade detail (every settlement, T0..T1)

Key `st:facade_detail:b.xz:day` with day 0 and `b.xz = Math.round(b.x)+','+Math.round(b.z)`. A fresh stream is made from the key each time, and values are drawn in one fixed order: door style, shutter state, shutter dye, stone tone, corner-stone count, beam ends.

index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }

Every piece stands 0.06 m or more off the wall, in front of the baked doors and windows (0.04 and 0.045 m) and clear of the opening rectangles, so lit windows stay visible.

| building tier | pieces |
|---|---|
| 1, wattle | corner posts, timber lintel over each opening, field-stone plinth, plank door or hide hanging |
| 2, plaster | darkened plaster plinth, timber lintel and sill, plank shutters dyed from PAL.canopyA, beam ends under the long eaves |
| 3, stone | dressed-stone lintel, sill and jambs, corner stones, two course lines, bronze-bound plank door, stone plinth |

Lintels and sills are three quads (front, top, underside); jambs and shutter leaves one quad each; a door set about 22 triangles.

The plinth hides the line where ground meets wall. Wall bases are often a little below the drawn ground, so its top stands `clamp(g - gy, 0, 0.8) + 0.35` above the base, where `g = max(hAt, drawn terrain height)` at the wall's midpoint; its foot is at -0.2.

GRANARY stands on posts and has no openings: it gets no plinth, corner posts or door set, only course lines and corner stones at tier 3.

A building stays within 360 triangles. Over that, pieces drop in this order: shutters, beam ends, corner stones, course lines, sills. A capital of about 390 houses and halls then costs near 70,000 triangles when all of it is refined.

### Marble-pale houses (Epēshu only, T0..T1)

A building is marble-pale when all of these hold: `W.seed` is `epeshu`; `b.tier` is 3; it is not a WALL or TOWER piece; it lies within `s.R` (265 m today) of the centre of the settlement named Epēshu. The wall circuit plays no part.

index.html :: {name:'Epēshu', kind:'capital'

The stone is a skin in the near mesh: one quad over each body wall and one triangle over each gable end, 0.02 m outward, so doors, windows and timbers stay in front. Key `st:marble_facade:b.xz:day`, day 0: one of three tones (0xdcd7ca, 0xd3cfc4, 0xe4ddcd) with a jitter of 0.02; course lines 0xbfbbb1; a smithy takes its tone at 0.85 to keep its soot. On these buildings the stone frames of facade detail use the same tones. At most 24 triangles a building.

The shared variant cache, the tier palette and the far meshes are untouched, so other cities keep their colours and the sim's draws do not shift:

index.html :: const key = t*10+tier;
index.html :: function wallColFor(tier, rng){

The capital's wall runs are already tinted marble-pale by the sim; nothing is added to them:

index.html :: const base = tier>=3 ? shade(hexRGB(PAL.wallStone), 1.18) : hexRGB(PAL.wallStone);

### The Blue Temple of Thobrauk (seed epeshu, T0..T2)

The one landmark facade. Its name is already on the map record:

index.html :: templeName:'the Blue Temple of Thobrauk'
index.html :: {name:'Wood Quay', dx:-95, dz:-150

The Wood Quay label point stands over open water, with dry ground only in a small knob to its east, and there is no dry site to its north. The temple therefore rests on a built quay platform of timber piles and stone deck at the quay's northern edge. The platform is masonry and timber; the heightfield is not touched.

- Centre: Epēshu centre + (-95, -166) m, 16 m north of the label. The long axis bears 20 degrees east of north (`ry = -0.349066`). Local `u` runs east and `v` north after that turn.
- Deck: 22 x 22 m, 0.6 thick, top at `SEA_Y + 2.2`. Piles: a 5 x 5 grid at 5.25 m, 0.5 m square, down to `hAt - 0.5`.
- Parapet: 1.1 m high, 0.5 thick, open 4 m on the west for sea steps and 3 m on the east for the gangway.
- Hall, L-shaped: long arm `u` 2..8, `v` -8..8, walls 6.0 m, gable roof rising 2.0; short arm `u` -4..2, `v` 3.5..8, walls 5.0 m, roof rising 1.4. The court opens south-west to the water.
- A round altar drum (radius 1.1, height 1.0) at `u` -0.8, `v` 1.2, in the angle of the L.
- Marble-pale walls (0xdcd7ca), a 0.7 m band of blue glazed brick (0x2f5d8c) under the eaves, blue-glazed roofs (0x375a7e), a door on the long arm facing the court, slit windows that glow at night.
- Gangway: 2.4 m planks from `u` 11 eastward in 1 m steps until `hAt` reaches the deck height, on posts every 4 m; on the present ground it lands at about `u` 20, by the lane on the knob. If no step reaches it within `u` 40, no gangway is built.

index.html :: const SEA_Y = 0;
index.html :: function gbBoxRot(gb, ax, az, bx, bz, y0, h, w, colSide, colTop){

It takes no random draw: design, colours and lamp phases are constants. At most 900 triangles, casting and receiving shadow. It belongs to the street row and is shown in T0..T2. The sim's own temple piece stays where generation put it, inland; moving it would change the seeded world.

### Street surface (T0..T1)

Key `st:street_ground:quad.id:day`, day 0. Streets and ways are already drawn as ribbons lifted above `hAt`; surface pieces are laid on the very same triangles. The quad job runs the ribbon builder into a scratch builder and reads the result (18 vertices per stretch: left edge, middle, right edge):

index.html :: function ribbonInto(gb, ptsIn, w, ramp, yOff){
index.html :: s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));
index.html :: const flush = ()=>{ if(run.length>1) ribbonInto(gb, run, rd.major?7.8:6.0, PAL.roadDirt, 0.50); run = []; };

Ways between towns are cut into runs exactly as the sim cuts them (bridge points and the inner part of each settlement left out):

index.html :: for(const s of W.settlements){ if(dist2d(p.x,p.z,s.x,s.z) < s.R*0.86){ skip=true; break; } }

The ribbons draw with a depth offset of -3; a lift of a few centimetres alone would lose to it at a grazing view. Surface pieces use one street-owned material with vertex colours, patched like the world material, with offset factor and units of -5. If a reforge disposes it, it is made again.

index.html :: MAT.road  = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide,
index.html :: polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3}));
index.html :: if(o.material && o.material !== MAT.world && o.material !== MAT.road) mats.add(o.material);

| piece | where | shape |
|---|---|---|
| ruts | every street and way ribbon | two strips 0.22 m wide at 0.75 m either side of the centreline, 0.02 m above the ribbon, its colour at 0.72 |
| kerbs | capital and town streets 4.2 m wide or more | stone 0.24 m wide and 0.12 m high, top and two sides, centred 0.12 m inside each edge |
| thresholds | every door with facade detail | a slab 1.4 x 0.45 m, top at `min(max(g, gy), gy + 0.4) + 0.08`; goes in the solid mesh |
| market paving | the reserved square: capital radius 26 m, towns 15 m | flags 1.6 x 1.1 m with 0.06 m joints, corners at `hAt + 0.62`, PAL.roadCobble tones |

index.html :: place(s.x, s.z, s.kind==='capital'?26:s.kind==='town'?15:7); // reserve the square

Villages keep trodden earth and have no flags. Nothing is laid on water cells or where `hAt` is below 0.2, nor on bridge spans. A kerb stretch whose midpoint lies on another ribbon or inside paving is left out, so junctions stay open. Fords and their stones are a class of their own and are not built here. A quad's surface mesh is rebuilt when the roads mesh is replaced:

index.html :: W.roadsMesh = mesh;

Tones: eight are drawn once per quad; a rut or kerb stretch takes tone `(round(mx) + 3*round(mz)) & 7` from its midpoint, so the choice does not depend on the order of streets. Paving draws one value per grid position of the quad in row-major order, laid or not.

### Sub-cell ground (near ground, T0..T2)

The only height source is `hAt`, bilinear between the corners of the existing grid (nominally 11.72 m; samples are `W_SIZE/(N-1)`, 11.73 m, apart). Nothing is displaced, noised, carved or added as new relief. Beyond the world edge `hAt` merely repeats the edge value, so nothing is laid there.

index.html :: function hAt(x,z){
index.html :: const N = 768;                  // heightfield grid (CELL ≈ 11.72 m, unchanged)

The drawn terrain is a coarser mesh (576 vertices a side, 15.65 m) and can stand above or below `hAt` between its vertices:

index.html :: const RES = 576;
index.html :: const geo = new THREE.PlaneGeometry(W_SIZE, W_SIZE, RES-1, RES-1);

`meshY(x,z)` is that triangle interpolation of `hAt` at the terrain vertices. With `t = W_SIZE/(RES-1)`, take the cell and fractions `fx`, `fz`; corners `a` (i,j), `b` (i,j+1), `c` (i+1,j+1), `d` (i+1,j). If `fx + fz <= 1` the height is `a + (d-a)*fx + (b-a)*fz`, else `c + (b-c)*(1-fx) + (d-c)*(1-fz)`.

The near ground sheet (class street_quad, key `st:street_quad:quad.id:day`, day 0):

1. Cut the quad into sub-cells 2.9335 m square, a quarter of the grid spacing and aligned to its corners.
2. Lay a sub-cell only if it is dry, lies within 6 m of a building footprint (centre distance at most `max(sx,sz)*sc/2 + 6`) or of a ribbon edge, and `abs(meshY - hAt) <= 0.35` at all four corners. Elsewhere the terrain shows through as today.
3. Corner height `max(hAt, meshY) + 0.08`. The sheet lies under the ribbons.
4. Colour PAL.trample with a jitter of 0.04, one value per sub-cell in row-major order, drawn whether or not it is laid.

index.html :: trample:     [0x9a8a62, 0xa4926c],
index.html :: W.waterMask = new Uint8Array(N*N);   // 1 river, 2 lake, 3 sea

Even if every sub-cell within the capital's 265 m were laid, the sheet would stay near 50,000 triangles. At nearness T2 the solid mesh is the sheet alone.

### Device classes

Phone, tablet and desktop build the same facades, surface and ground from the same keys. A class scales only the reach at which quads are refined and shown (`draw_dist_frac`); it removes no class of detail, and neither marble skin nor the landmark is thinned. After a lost graphics context the meshes are built again from the keys and the captured variants.

### Known limits

- Where the drawn terrain rises above a street ribbon, the ruts and kerbs are hidden with it. Curing that would need new relief, which is ruled out.
- Marble skin ends at R 150; farther off, the houses wear their ordinary stone.

## Rules

- **SS-35** Near facades are street-owned, render-only geometry: never appended into meshHi, never a change to a building record or to sim state. WALL and TOWER pieces get none. Every settlement gets the generic facade detail. (SB-11, SB-14, SB-23)
- **SS-36** The facade reads the variant that built the walls, handed to the block at append time. Street code never calls archVariant or buildArch with a W.rng stream. (SB-11, SB-13)
- **SS-37** A quad whose settlement enters W.rebuildQueue is stale; its facades are not drawn against a different meshHi; evicted or replaced meshes are disposed. (SB-11, SB-08)
- **SS-38** Every choice of facade, marble tone, surface tone and ground colour comes from the class key with day 0, in a fixed draw order, so a rebuild gives identical geometry. (SB-12, SB-13)
- **SS-39** facade_detail and street_ground draw in T0 and T1 only; the near ground sheet and the landmark in T0 to T2; nothing in this section draws at R >= 2200. (SB-01, SB-02, SB-04)
- **SS-40** Facade detail stays within 360 triangles a building, marble skin within 24, the landmark within 900; over the cap, pieces drop in the fixed order. (SB-07, SB-39)
- **SS-41** Marble-pale applies only to tier-3 buildings, other than WALL and TOWER, within s.R of Epēshu's centre on seed epeshu, as a skin in the near mesh; ARCH_CACHE, wallColFor and meshHi keep their colours. (SB-33, SB-23)
- **SS-42** The Blue Temple of Thobrauk is the one landmark facade: constant render-only geometry on a built quay platform at Wood Quay's northern edge, on seed epeshu only; the sim's inland temple piece is not moved. (SB-34, SB-23)
- **SS-43** Street surface pieces are laid on the triangles the ribbons themselves are made of, with fixed small lifts and a draw-order offset; water, bridge spans and crossing kerbs are skipped. (SB-22, SB-40)
- **SS-44** Street ground takes its height from hAt alone, interpolating the 11.72 m grid corners; no new relief anywhere, and nothing beyond the world edge. (SB-22)
- **SS-45** Every device class builds the same facade, surface and ground geometry; a class scales reach only and removes nothing. (SB-46)
- **SS-46** This section uses merged meshes only. Any InstancedMesh later added on MAT.world for these pieces carries instanceColor on every slot. (SB-10)

Rules of this part: SS-35 to SS-46 (full text under "Rules").

## 4. Instanced props and crowds (`/props`, `/crowds`)

Date: 2026-12-30. Owns `/props` and `/crowds`.

This section covers the small repeated things of the street view (folk, ford stones, halt fittings, gate fittings, way
bars, the gate-watch and levy banners) and the daily crowds of the market quarter. All of it is presentation: it reads
the sim and writes only street-owned meshes, and all of it lives inside the STREET block.

### Pools

One InstancedMesh per prop type serves the whole world. A settlement, halt, ford or gate site holds only instance
records (position, yaw, size, colour). A pool is refilled from the live records, nearest the focus first (ties by key,
then item number), whenever the set of wanted records changes.

| pool | class | shape | slots | triangles each, at most | day term | casts shadow | bands | row |
|---|---|---|---|---|---|---|---|---|
| `folk` | `crowd` | legs, tunic, head, shoulder bundle: four boxes | 192 | 48 | floor(W.clock.day) | yes | T0..T1 | roads and folk |
| `ford_stone` | `ford_stones` | flat six-sided stone | 128 | 24 | 0 | no | T0..T1 | street |
| `halt_rail` | `caravan_halt` | tether rail on two posts | 48 | 36 | floor(W.clock.day) | yes | T0..T1 | street |
| `halt_jar` | `caravan_halt` | water jar | 160 | 32 | floor(W.clock.day) | yes | T0..T1 | street |
| `halt_bundle` | `caravan_halt` | roped bale | 96 | 24 | floor(W.clock.day) | yes | T0..T1 | street |
| `gate_leaf` | `town_gate` | plank leaf with two bands | 16 | 48 | none | yes | T0..T1 | street |
| `gate_pier` | `town_gate` | stone gate pier with cap | 16 | 24 | none | yes | T0..T1 | street |
| `gate_lamp` | `town_gate` | lamp bowl and flame | 16 | 24 | none | no | T0..T1 | street |
| `way_bar` | `shut_way` | barred frame with waymark | 32 | 48 | none | yes | T0..T2 | street |
| `gate_watch` | `shut_way` | standing figure with a staff: four boxes | 16 | 48 | none | yes | T0..T2 | street |
| `levy_banner` | `muster_day` | pole and hanging cloth | 64 | 24 | none | yes | T0..T2 | street |

With every slot filled the 11 pools hold 26816 triangles in 784 slots (59584 bytes of instance matrices and
colours). They add at most 11 draws and 11 scene objects to the colour pass, and these count against the street's
call, triangle and object ceilings. Shadow-pass draws are counted apart from the colour pass.

The beasts, carts and drovers of the caravan strings are not in this table; their shapes and places belong to the
caravan rules, and any pool made for them follows the pool rules of this section.

The pools fix slot counts and triangle ceilings only. The size of a gate opening, the swing of its leaves and the place
of each halt, ford and tidings prop come from the rules for those things.

#### Geometry and material

Each pool's base shape is built once with the sim's own builder and turned into one geometry, origin at its foot.

index.html :: function gbBox(gb, cx, y0, cz, sx, sy, sz, colSide, colTop, opts){
index.html :: function gbToGeometry(gb){

All pools but `gate_lamp` share one street material: a vertex-coloured Lambert material made and patched as the world
material is, with the street's arrival dither and its own program cache key. The dither does not fade the cast shadow.
`gate_lamp` takes an unlit material of its own, so it reads at the dark hour.

index.html :: MAT.world = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true}));

Every pool carries `instanceColor`. Allocate it at full capacity by writing every slot, then lower `mesh.count`. After
each refill set `needsUpdate` on the matrix and colour buffers.

index.html :: // every InstancedMesh sharing MAT.world MUST carry instanceColor: the

#### Culling, attachment and disposal

- r128 builds an InstancedMesh with `frustumCulled` false. Keep it, and set `visible` from a sphere round the placed
  instances, grown by the shape's own radius. Call `camera.updateMatrixWorld()` before building the frustum.

index.html :: for(const ch of W.chunks) ch.visible = _frust.intersectsSphere(ch.userData.sphere);

- A pool is added to the scene when its drawn count first rises above zero and removed when it returns to zero. With
  the street view off, or at R >= 2200, the scene holds no street pool.
- The sim's teardown never frees instance buffers and cannot see a detached pool, so the street reset runs beside it
  and calls `dispose()` on each pool mesh, geometry and material, and empties the layout cache.

index.html :: function disposeScene(){

- After a lost and restored WebGL context the pools are rebuilt from their keys. The world is not remade.

index.html :: cv.addEventListener('webglcontextrestored', () => {

### Keys and layouts

Every keyed choice uses the sim's stream with `cls` the class id: `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`.

index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }

A layout is drawn from a fresh stream in one pass. Each item takes a fixed number of draws in a fixed order, whether
or not it is kept, so a rejected item never shifts its neighbours and a larger count only appends. The finished layout
is cached under the key (a `Map`, at most 32 entries, oldest dropped); the stream itself is not kept. Idle motion comes
from `ST.t` and the item's drawn phase.

| class | id | day | draws | what the draws set |
|---|---|---|---|---|
| `crowd` | settlement index | `Math.floor(W.clock.day)` | 16 per figure | four candidate spots of three draws each; yaw, height, tunic colour, sway phase |
| `ford_stones` | route key | 0 | 4 per stone | along-offset, side-offset, radius, yaw |
| `caravan_halt` | route key | props: `Math.floor(W.clock.day)`; the shared dwell draws: `Math.floor(t_in)` | 8 skipped, then per site 2 counts and 4 per piece | jar count, bale count; angle, reach, yaw, colour |

The route key is the sim's own `W.routes` key `i+'>'+j`: the source settlement's index, then the destination's. A ford or halt site shared by several
routes belongs to the lowest key among them, so it is laid once. Sites and stones are taken in order along that route.
A halt's record for one (route, day) key is built once through the record cache: draws 1 and 2 are the dwell's u0 and u1 (the halt rule), draws 3 to 8 stay unused, and the props take the draws after the eighth. The dwell reads the record at `day = Math.floor(t_in)`, the clock day a caravan reaches the halt; the props read it at `day = Math.floor(W.clock.day)`, the current clock day. Both name one record: the props on show today are laid from the same record whose dwells hold the caravans that reach the halt today, and both change together at the day's turn.

index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});

`town_gate`, `shut_way` and `muster_day` draw nothing from a stream: their places come from the gate site or the
tidings geometry.

### Crowds

#### Who and how many

- Every settlement has folk. The id is `W.settlements.indexOf(s)`; settlements are appended and never removed, so it
  holds.

index.html :: W.settlements.push(s);

- Wanted folk: `n = clamp(round(s.pop * 0.03), 6, 96)`. A town of 420 has 13; a capital of 2500 has 75; most villages
  have 6 to 9.
- The settlement field that scales the crowd count is `s.pop`, written in code exactly so; `/crowds/scale` holds that
  expression, `"s.pop"`, and `/crowds/count` holds the count's figures (per_head 0.03, min 6, max 96, ward_frac 0.3 and
  the placement measures below).
- The key is `st:crowd:s.idx:day` (s.idx is the settlement's index in `W.settlements`), in full `makeStream(W.seed+':st:crowd:'+s.idx+':'+day)`. Every day is keyed
  alike; no day of the week or month is singled out for market.

#### Where they stand

The market quarter (the ward) is the disc of radius `0.30 * s.R` round the centre, the measure the sim uses to lay
shops there. The sim keeps no ground clear inside it, so every spot is checked against what stands there.

index.html :: // market ward: shops and taverns by the square, shop density decays outward
index.html :: if(dd < 0.30){

Each figure tries its four candidates in order and takes the first that passes:

1. A candidate is a street spot when its first draw is below 0.7: a point along the `s.streets` segments inside the
   ward (the second draw picks the point by length, the third the sideways offset, up to 0.4 of the street's width).
   Otherwise it is an open spot, uniform over the ward disc (radius from the square root of the second draw, bearing
   from the third). With no street inside the ward every candidate is an open spot.

index.html :: s.streets.push({pts:path, w: s.kind==='village'?4.2:5.2});
index.html :: s.streets.push({pts:lane, w:3.2});

2. It lies inside the ward.
3. It is dry: `W.waterMask` is zero at the nearest grid cell.

index.html :: function idx(ix,iz){ return iz*N + ix; }
index.html :: function worldToGrid(x){ return clamp((x/W_SIZE + 0.5) * (N-1), 0, N-1); }

4. It is clear of every entry of `s.buildings`, walls and towers included. With `dx`, `dz` from the building to the
   spot, `lx = dx*cos(ry) - dz*sin(ry)` and `lz = dx*sin(ry) + dz*cos(ry)`; the spot is refused when `lx` and `lz`
   both lie within the type's plan extents below, times `sc`, grown by 0.5 m. The extents are the largest each type
   can be built, so no shape draw is needed.

index.html :: function gbAppend(dst, src, x, y, z, ry, s){
index.html :: function buildArch(t, tier, rng){

| type | half width (local x), m | local z, m |
|---|---|---|
| HOUSE | 3.2 | -3.8..3.8 |
| LONGHOUSE | 3.0 | -7.5..7.5 |
| SHOP | 3.3 | -3.9..3.9 |
| SMITHY | 3.3 | -4.0..4.0 |
| MILL | 3.1 | -3.9..3.9 |
| GRANARY | 2.0 | -2.0..2.0 |
| TAVERN | 4.85 | -5.5..5.5 |
| TEMPLE | 3.5 | -7.5..6.9 |
| WAREHOUSE | 4.25 | -8.0..8.0 |
| TOWER | 2.5 | -2.5..2.5 |
| WALL | 7.0 | -1.15..1.15 |
| KEEP | 8.9 | -6.9..6.9 |

5. It is at least 2.2 m from every stall and the well in `s.props`.

index.html :: s.props.push({t:'stall', x:s.x+Math.cos(a)*rad, z:s.z+Math.sin(a)*rad, ry:rr(R,0,6.28), col:pick(R,PAL.canopyA)});

6. It is at least 0.8 m from every figure already placed.

A spot within half a street's width of any `s.streets` segment stands on the street ribbon, at `hAt(x, z) + 0.6`,
whichever kind of candidate it was; any other stands at `hAt(x, z) + 0.06`.

index.html :: s.streets.forEach(st => ribbonInto(gb, st.pts, st.w, ramp, 0.55));
index.html :: function hAt(x,z){

A figure whose four candidates all fail is left out. If every figure of a ward fails, stand up to six on the ward's
street points, taken every 1 m along `s.streets` in array order, that pass steps 2 to 5; no further draw is taken.

#### Look and motion

A figure is 1.5 to 1.8 m tall: legs, a tunic, a head and a shoulder bundle, one shape for all. The instance colour is
drawn from undyed wool, ochre, madder and woad tones and multiplies the shape's vertex colours, so the shape carries a
pale tunic with darker legs, head and bundle. Feet stay where placed; the yaw sways by 0.25 radians on `ST.t` with the
drawn phase.

#### When the layout is remade

A cached ward layout is remade when the day, the wanted count `n`, or the settlement's near mesh object changes. The sim
replaces that object when it rebuilds a town after losses or growth.

index.html :: s.meshHi = new THREE.Mesh(gbToGeometry(hi), MAT.world);
index.html :: s.buildings.splice(s.buildings.indexOf(b), 1);

At most one ward layout is made per frame; it takes one job of the street build queue and counts as pending until done.
Buildings farther than `0.30 * s.R + 12` m from the centre are skipped before the per-figure checks.

### Props

- **Ford stones.** Stepping stones every 1.2 m along the way from bank to bank, each shifted by up to 0.15 m along and
  across, radius 0.35 to 0.55 m, top 0.15 m above `hAt`.
- **Halts.** Two tether rails, three to seven water jars and two to four bales within 6 m of the halt site and at least
  1 m clear of the way. Each site takes draws for 2 rails, 7 jars and 4 bales; the two count draws say how many jars
  and bales are kept. The building and water checks used for folk apply.
- **Gate fittings.** Two leaves, two piers and two lamps at each gate site. Leaf swing and lamp light follow the drawn
  dark hour. Only leaf transforms move, and caravans pass whether the leaves stand open or shut.
- **Shut ways.** For a flooded ford, a rockfall pass or a bandit road, one barred frame whose waymark points to the way
  round. For a plague, war or hunger gate, one barred frame and two of the gate-watch.
- **Muster days.** One to four banners at a levy muster or an army afield. Other muster kinds place no prop.
- With no herald's tidings loaded, `way_bar`, `gate_watch` and `levy_banner` stay empty and out of the scene. Tidings
  props go only where the notice geometry falls inside the Epēshu window.

Every prop takes its height from `hAt` and adds no relief.

### Bands, rows and device classes

- Each pool draws only in the bands of the table above (T0 is R 9 to 40, T1 40 to 150, T2 150 to 700), with the
  street's hysteresis pairs at the edges. No pool draws at R >= 2200.
- All pools need the street view on. `folk` also follows the roads and folk row.
- A record is wanted when it lies within `draw_dist_frac * (1.5R + 30)` m of the focus. When the focus is inside a
  ward, that ward's nearest `ceil(6 * instance_frac)` folk are wanted even beyond that range.
- Of each ward's or site's items, the first `ceil(count * instance_frac)` of each pool in keyed order are used. Gate
  leaves, piers, way bars and the gate-watch are not thinned, since each carries the meaning of its place.
- `draw_dist_frac` and `instance_frac` come from the device class and the quality ladder's street steps. They scale how
  much is drawn and how far; they never remove a class and never change a layout. Capacity is the same on every device
  class, and a full pool drops the farthest records first.

index.html :: function chooseDevice(){

Rules of this part: SS-47 to SS-58 (full text under "Rules").

## 5. Caravans, crossings, toll halts and town gates (`/traffic`, `/gates`)

Date: 2026-12-30. It fills `/traffic` and `/gates` and nothing else. Source of truth:
the street bible of 2026-12-30 (rules SB-xx); the code it names is quoted verbatim under "Code anchors".

Caravans in the sim are pure functions of the sim day: `d_true = clamp((W.clock.day - departDay)*speed, 0, route.dist)`
at 300 m a sim day, one fixed mesh of three pack donkeys and a drover, 10.13 m long, swollen by `clamp(R/300, 1, 6)` so it
stays legible from altitude. They never see one another. This section makes them gain detail as the camera descends
(a far marker, then the current mesh at true size, then individual animals and load), keep their distance on the way,
cross one-lane bridges and fords in turn, wait at toll halts, and pass town gates whose leaves shut at the dark hour.
All of it is presentation: the street moves mesh transforms and draws its own meshes; it never touches `departDay`,
`route`, `speed` or any other sim field, and every drawn offset is a closed form of the sim day and the neighbours.

### Constants (`/traffic`)

| name | value | meaning |
|---|---|---|
| `s0` | 2 m | standstill gap between two strings |
| `T` | 4 s | time headway |
| `v0` | 1.2 m/s | free-walk ceiling of a donkey |
| v (nominal, not stored) | 1.0 m/s | the one presentation pace the gap is taken at |
| L | 10.13 m | string length at scale 1 (mesh z from -4.6 to 5.53) |
| F | 5.53 m | origin to the front of the string |
| gap | 8.3386 m | `s_e(v) = (s0 + v*T)/sqrt(1 - (v/v0)^4)`, one constant per queue |
| L + gap | 18.4686 m | centre to centre on a moving queue |
| speed | `a.speed` = 300 m a sim day | used only to turn metres into sim days |

The gap is the equilibrium gap of the intelligent driver model at one nominal pace. The model is never integrated per
frame (30 and 60 frames a second would differ), the sim's 300 m a sim day is never fed in as a pace, and the model's
noisy acceleration is never used: only the zero of its deterministic acceleration enters, as a constant.

### Caravan tiers (`/traffic/tiers`)

Caravan tiers are chosen by the camera radius R (`CAM.radius`), the same R as the radius tiers. They are one
render-side ladder for the whole view, `ST.carTier`, with four states: `out`, `far`, `mid`, `near`. Every frame the
state steps one rung finer while R is below the next finer tier's `in_R`, and one rung coarser while R is above the
current tier's `out_R`, repeating until it holds still. It resets to `out` on every forge and every context restore
and is stepped again in the same frame, so a jump from R 11000 to R 120 lands in `near` at once.

| tier | in_R | out_R | drawn as |
|---|---|---|---|
| far | 1950 | 2150 | the far marker: the caravan's own mesh swollen by `clamp(R/300, 1, 6)` on its true place, an impostor that holds a near-constant screen size (about 25 to 30 px), with no queue offset; the street writes no transform to it |
| mid | 330 | 370 | the current mesh at true size: the caravan's own mesh, unchanged in shape, pinned to scale 1 on its drawn place, with the keep-side offset |
| near | 150 | 180 | individual animals and load: instanced beasts, packs or a cart, and the drover, laid along the string's footprint; the caravan's own mesh is scaled to 0 once the pools have eased in |

- Every threshold lies inside the street band (all at most 2150 < 2200), and each coarser tier's `in_R` lies above the
  finer tier's `out_R` (180 < 330, 370 < 1950), so the ladder never skips a rung ambiguously.
- `near.in_R` is 150, the T1/T2 edge: every R < 150 is `near` whatever the camera did before, so the near strings cover
  the whole of `caravan_near`'s bands T0..T1. A camera rising out of T1 keeps the strings up to R 180 (the hysteresis
  pair); there the near string is the caravan's drawing.
- At and above `far.out_R` the state is `out` and the street writes no caravan transform: from R 2150 outward, and so
  at every R >= 2200, caravans draw exactly as with the street view off. No new dot is drawn in `far`: a dot below the
  swollen mesh that `out` keeps would lose detail on the descent, so the far tier is the marker the sim already draws.
- The swap far to mid eases the scale from the marker's `clamp(R/300, 1, 6)` (at most 1.23 at R 370) to 1 over the
  street fade (`/fade`, at most 250 ms of `ST.t`), and back on the way out; the swap mid to near eases the pools in
  over the same fade. Neither swap moves a caravan's place.
- No frozen radius (9, 30, 60, 120, 200, 600, 2300, 11000) lies inside a pair: 9 to 120 are `near`, 200 is `mid`,
  600 is `far`, 2300 and 11000 are `out`.
- Tier swaps are render-only, like the queue: the ladder state is render state, it decides only what is drawn, never
  where, and no sim field reads it.

### The caravan pass

The pass runs every tick directly after `updateAgents()` and `updateArmies()` and before the rebuild queue and
`updateCamera`, so the follow camera and picking see the drawn place. It works on sorted copies of the agents of kind
caravan and recomputes every stage from `W.agents` and `W.clock.day`; no queue data survives a frame. Only pure
geometry is memoised: per route object, its bridge, ford and toll-halt spans (recomputed when `W.bridges`, `W.rivers`
or the destination's `s.wall` object changes; dropping the memo at any frame changes no drawn place) and its route key.

It writes only `a.mesh.position`, `a.mesh.rotation.y`, `a.mesh.scale` and `a.mesh.visible` of caravans, plus meshes
the street owns. It never writes `departDay`, `route`, `speed`, `qty`, `good`, `src`, `dst`, `robbed` or `kind`, never
writes `W.clock`, `W.weather` or any other `W` field, and never reorders, filters or splices `W.agents`. Ships and hosts
are not queued and keep today's drawing.

Ids: `route.key = si+'>'+di`, the indices of `a.src` and `a.dst` in `W.settlements` (the same key `W.routes` uses;
settlements are never removed). `a.key = route.key + '|' + Math.floor(a.departDay) + '|' + GOODS.indexOf(a.good)`;
`Math.floor` keeps it through the ambush's half-day step back, which happens at most once a trip.

### Where a caravan is drawn

Each stage only ever lowers a distance along the route.

#### Stage 1: holds at crossings and toll halts

Spans on a route, from geometry alone:

- **One-lane bridges.** Every `W.bridges` span whose midpoint lies within 7 m of the route polyline (the same 7 m that
  lifts travellers onto the deck). On the route the span runs from the nearer projected end minus 3 m to the farther
  projected end plus 3 m (the deck overruns each end by 3 m). Its side is the sign of the route tangent against the
  bridge axis `b - a`. Id `bridge.xz`: the midpoint rounded to whole metres.
- **Fords.** Every crossing (`segInt`) of the route polyline with a `W.rivers` polyline lying more than 7 m from every
  bridge span, so no deck lifts the way there (the sim bridges each road once per river and skips any crossing within
  45 m of a bridge already built, and rivers can be rebuilt later). Span: the crossing arc plus and minus
  `(rv.pts[j].w || 16)/2 + 3` m. Side: the sign of the river tangent crossed with the route tangent. Id `ford.xz`: the
  hit rounded to whole metres; crossings of several routes within 7 m of one another are one ford.
- **Toll halts.** Where a route enters its walled destination: the first crossing, in route order, of the route
  polyline with the destination's wall circuit `s.wall` (any edge, since roads also cross the circuit outside the gate
  gaps). The hold point puts the front 12 m short of the wall line. A destination with no `s.wall`, or a route that
  never crosses it, has no toll halt.

For a bridge or ford the hold distance is `eta = max(0, span_start - F - s0)` (the front s0 short of the span), and
`t_in = departDay + eta/speed` is the sim day the true centre reaches it. For a toll halt `eta = max(0, c - 12 - F)`
with c the arc length of the wall crossing.

**Crossing in turn.** A bridge's or ford's crossing set is every live caravan on any route that crosses it, because
routes are one entry per ordered settlement pair and share roads and bridges; it is rebuilt from `W.agents` each frame
and so changes only when `W.agents` does. It is ordered by arrival: `t_in`, then `departDay`, then route key, then goods
index. Releases go in that order:

    r_k = max(t_in_k, last_same + (L + gap)/speed, last_other + (2*s0 + span + L)/speed)

with `last_same` and `last_other` the latest releases so far going the same way and the other way. The same way
follows at the queue spacing; the other way waits until the span is clear; nobody is passed over. Turn-taking draws no
number from any stream.

**Toll halts.** Members are the route's caravans in arrival order. The halt's day schedule comes from
`makeStream(W.seed+':st:caravan_halt:'+route.key+':'+day)` with day = `Math.floor(t_in)`, the clock day on which the
caravan reaches the halt: two draws, u0 then u1, drawn once and cached per key. The halt is manned that day when
u0 < 0.6 and then holds a dwell of `0.04 + 0.08*u1` sim days; otherwise the dwell is 0. Because the day term is the
arrival day, a dwell never changes while a caravan waits. Release:
`r_k = max(t_in_k + dwell_k, r_(k-1) + (L + gap)/speed)`.

**The lag** at each span, with D = `W.clock.day`:

- D <= t_in: drawn = d_true (no lag);
- t_in < D < r: drawn = eta (waiting at the hold point);
- D >= r: drawn = min(d_true, eta + 1.5*(D - r)*speed) (catching up at half again the sim rate).

`d1` = d_true minus the largest lag over the route's spans.

#### Stage 2: one line at a crossing

For each bridge and ford, per side and in release order, take u = eta - d1 (metres before the hold point; negative
once past it). A follower is pushed back to at least its predecessor's u' plus L + gap:

    u'_k = u_k + z(u_k) * max(0, u'_j + L + gap - u_k)

with j the previous member on that side, and z = 1 for -(span + 2*s0 + L) <= u <= 150, z = clamp01((190 - u)/40)
for u > 150, and z = clamp01((u + span + 2*s0 + L + 40)/40) below the first bound. `d2` = the smallest of d1 and
every span's eta - u'. Caravans of different routes thus keep one line where they share a crossing.

#### Stage 3: the route queue

Per route, a sorted copy ordered by `departDay`, then goods index, then `W.agents` index (never `W.agents` itself):

    d_vis[0] = d2[0];  d_vis[k] = min(d2[k], d_vis[k-1] - (L + gap))

Away from crossings d2 = d_true and this is the bible's queue exactly. One constant gap per queue keeps the spacing
from stepping when a crossing holds the line.

For every caravan and every day: d_vis <= d_true; the drawn order on a route is departure order; the drawn arc
clearance on a route is at least gap (8.34 m), so at least s0. On bends the chord can be shorter than the arc. A
caravan whose drawn distance is below 0 (several left together) is hidden by scale 0 at its route start until its turn
comes; it stays pickable there.

#### Showing the offset

The offset is shown only in `caravan_near`'s bands, through a weight that is a pure function of the current R:

    w(R) = 1 - smooth((R - 125)/25)        drawn distance = d_true - w(R) * (d_true - d_vis)

w is 1 at R <= 125 and 0 at R >= 150. From R 150 outward caravans stand on their true places, as today, in every tier.
L is the true-size length, which holds there because the swell `clamp(R/300, 1, 6)` is 1 for R <= 300.

#### Keep-side

Caravans keep 1.2 m to one side of their heading, along n = (-tz, tx)/|t| for heading (tx, tz), so the two directions
on one road pass side by side rather than through each other. The offset is weighted by `1 - smooth((R - 300)/60)`
(none above R 360, where strings swell into markers) and eased to 0 over the 8 m before and after every bridge or ford
span, so one-lane spans are crossed on the centre line, in turn. A string is under 1.1 m wide, so two strings 2.4 m
apart pass clear. The offset is a mesh transform only.

#### Placement

    p = routePos(route, drawn distance)
    x, z = p + keep-side offset
    y = roadY(x, z) + 0.12 + sin(drawn distance * 0.9) * 0.05
    rotation.y = atan2(p.tx, p.tz)

`routePos` is a pure read and `roadY` lifts the string onto a bridge deck. Nothing in placement reads `ST.t`, so a
still sim draws still caravans; near beasts bob by the same term with a phase of 2.1 per slot.

The debug API's `queueHash()` returns the block's own 32-bit FNV-1a digest (8 hex digits) over every caravan, sorted by
`a.key`: its key, d_vis rounded to 0.01 m and whether it is shown, taken before the R weight. No stage reads dt, so it is the same at any frame rate and after any
partition of whole sim days.

### Obstacles (`/traffic/obstacles`)

| class | key | rule in one line |
|---|---|---|
| one_lane_bridge | `st:one_lane_bridge:bridge.xz:day` | the per-(bridge, day) crossing set over every route on the span; crossed in turn by arrival order; no draw |
| ford_stones | `st:ford_stones:route.key:day` | the same turn-taking at a ford; the stones' look is keyed per route with day 0 (static near detail); no draw for the order |
| caravan_halt | `st:caravan_halt:route.key:day` | a toll halt at the walled destination's circuit; a manned day holds a dwell of 0.04 to 0.12 sim days |

Each hold is a closed form of the day and the neighbours and is visual only: arrivals, ambushes and the inspector keep
using `departDay` and the true place.

### Near strings

- **Pools.** One instanced pool per prop type: beast, load, cart, drover (four draw calls, four objects). Sizes: 108
  beasts and 108 loads (three per string), 36 carts and 36 drovers, for the 36 strings the sim spawns at most. Every
  slot's `instanceColor` is written at creation, spare capacity included, before `count` is lowered, and
  `needsUpdate` is set after writes. The pools draw on their own material: the world patch chained with the street
  dither, under its own program cache key, so they fade without fading the world. `frustumCulled` stays false and
  `visible` comes from `Frustum.intersectsSphere` on a pool sphere bounding the drawn strings, after
  `camera.updateMatrixWorld()`. A string beyond capacity keeps the mid drawing.
- **Arrival.** On entering `near` the pools ease in over the street fade; when the ease ends the caravan's own mesh is
  set to scale 0. On leaving `near` the mesh returns at once and the pools hide.
- **Footprint.** A string keeps the mesh footprint, z -4.6 to 5.53, so L and the queue hold. A pack string is three
  donkeys at z -4, 0 and 4 with a pack on each. A cart string (probability 0.25) is a draught donkey at z 4 and a
  two-wheeled cart over z -4.0 to 1.6 with its load on the bed. The drover walks at x 0.55, z 5.4. A string is laid
  rigidly along the heading, as the mesh is.
- **Keyed look.** `makeStream(W.seed+':st:caravan_near:'+a.key+':'+day)`, with day the clock day on which the caravan
  set out: `Math.floor(a.departDay)` (spawnAgent stamps `departDay` with the clock day). The record (string kind, hide
  tint within 5% of the mesh hide 0x7a6248, the drover's tunic from a five-dye palette, the cloth dye) is drawn once and
  cached per key; a cached stream is never drawn from again; the record is dropped when its caravan leaves `W.agents`.
  A string keeps its beasts for the whole trip.
- **Loads by goods.** grain 0xc8a860 sacks, fish 0x8f9aa0 baskets, timber 0x7a5a3a logs, ore 0x5a5650 panniers,
  tools 0xa8743c bronze bundles, cloth a keyed dye from the drover palette, wine 0x8a3a2e jars.
- **Cost.** At most 30,240 triangles for 36 strings (beast 160, load 60, cart 120, drover 60), four calls, four
  objects. From degradeStep 2 the pools stop casting shadows; nothing is removed.

### Town gates at the dark hour (`/gates`)

`/gates/clock` is `render`: gate leaves follow the drawn dark hour, the render clock, never the sim day. The sim day
and the light day are decoupled (one light day is about 188 to 214 s of dt, about 200 sim days at speed 2), so a
sim-side gate schedule cannot exist, and the leaves never hinder a caravan.

- **When.** The gate pass runs directly after `updateSkyAndLight` in the same tick (before it, it would read the previous
  frame's sun) and recomputes the drawn dark hour exactly from the module vectors:
  `smooth((_sunDir.dot(_tamarDir) - 0.955)/(0.985 - 0.955)) * clamp01(Math.asin(_sunDir.y)*6)`, since
  `_sunDir.y = sin(sunElev)`. It never derives the dark hour from `W.clock.day` and never reads `W.eclipseUntil` (the
  omen eclipse is a separate, recorded matter).
- **Swing.** Shut fraction f = smooth((darkHour - 0.3)/0.2); leaf yaw = (1 - f) * 90 degrees inward from the wall line.
  The leaves are shut (f = 1) exactly while the drawn dark hour is >= 0.5, swing between 0.3 and 0.5, and stand fully
  open at or below 0.3. The dark hour rises over a few seconds of light-day time, so the swing reads as motion with no
  carried state.
- **Where.** One gatehouse per gate edge: the `s.wall` edge whose midpoint bearing is nearest an `s.gates` bearing
  (ties to the lower edge index), the edge `buildTownWall` left open. The gatehouse is centred on the edge midpoint (the
  gate site) and, if needed, slid along the edge to the nearest place where its 14 m width (two 3 m piers, an 8 m
  passage hung with two 4 m leaves) stands at least 4 m clear of every route crossing that edge. Gate edges are 56 to
  110 m long, so the way beside it stays open and caravans pass as before. If no clear place exists the gatehouse
  stands with its leaves open. Pier bases sit on `hAt` at each pier; the capital's piers take a marble-pale stone
  0xd6cfc0, other towns 0x9a8f7e; leaves are timber 0x6b4f33. No randomness enters.
- **Lamps.** Two lamps (one on each pier) glow by max(darkHour, `SH.uNightG.value`) times a flicker
  0.9 + 0.1*sin(7*`ST.t` + 2.4*k) for gate k, written into their instance colours on a street-owned unlit material.
  Windows do not light at the dark hour (they need the sun below the horizon), so the lamps are the street's own light.
- **Pools and presence.** Three instanced pools (piers, leaves, lamps; three draw calls in all) hold the gates of the
  settlements whose centre lies within 2*s.R + 300 m of the camera target, refilled when that set changes, culled by a
  pool sphere as above. Gates draw only in T0..T1 with the street view on, arriving and leaving by the T1 pair of the
  street tier hysteresis (`/tiers/hysteresis`), easing in over the street fade; at most 192 triangles a gate (two leaves of 48, two piers of 24, two lamps of 24); each pool has 16 slots, so the eight gate sites nearest the focus are drawn.
- **Words.** The player text is exactly 'the gates shut at the dark hour'.
- **Canon.** Unconfirmed: one STREET constant `gatesShutAtDarkHour` (default true); an owner veto sets it false, the
  leaves stay open, and nothing else changes.

### Rows, device classes and the sim

- The 'roads and folk' row governs `caravan_near` and `caravan` inside the street band only: off, the pass sets every
  caravan mesh to scale 0 and hides the pools while the ladder is `far`, `mid` or `near`. In `out` the street writes
  nothing, row or no row, so nothing differs at R >= 2200.
- Device classes never move caravan or gate thresholds and never thin strings: each string is a sim agent and there
  are at most 36. A device class scales only what it scales elsewhere; for these classes the one scale is the shadow
  step above (pools stop casting from degradeStep 2).
- Nothing here writes sim state, and the `simDays(400)` fingerprint is identical with the street view on, off and never
  loaded.

### Accepted differences

- A leader's removal on arrival moves its followers forward at once (up to about 34 m).
- A lagging drawn caravan may show ambush dust ahead of itself, or vanish short of its destination when it arrives in
  the sim; an ambushed caravan steps back up to about 162 m, as the sim already moves it.
- Caravans of different routes on one stretch going the same way are spaced only at crossings.
- Caravans of different routes entering one town keep separate toll-halt lines.
- On bends the chord between two strings can be shorter than their arc gap.

### Code anchors

```
index.html :: function updateAgents(){
index.html :: const d = clamp((now - a.departDay)*a.speed, 0, a.route.dist);
index.html :: : roadY(p.x, p.z) + 0.12 + Math.sin(d*0.9)*0.05;
index.html :: a.mesh.position.set(p.x, y, p.z);
index.html :: a.mesh.rotation.y = Math.atan2(p.tx, p.tz);
index.html :: const sc = clamp(CAM.radius/300, 1, 6)
index.html :: a.mesh.scale.setScalar(sc);
index.html :: function routePos(route, d){
index.html :: function roadY(x, z){
index.html :: if(dist2d(x, z, br.a.x + dx*t, br.a.z + dz*t) < 7) y = Math.max(y, br.y);
index.html :: AGENT_GEO.caravan = gbToGeometry(gbC);
index.html :: for(const mz of [-4, 0, 4]){
index.html :: gbBox(gbC, 0.55, 0, 5.4, 0.3, 1.0, 0.26,
index.html :: const hide = jit(rng, hexRGB(0x7a6248), 0.05), dark = hexRGB(0x4a3b2a);
index.html :: function spawnAgent(kind, src, dst, good, qty, route, day){
index.html :: const a = { kind, src, dst, good, qty, departDay: day, route,
index.html :: speed: kind==='cog' ? 480 : 300, mesh, value: 0 };
index.html :: spawnAgent('caravan', src, best.dst, g, qty, best.rt, day);
index.html :: if(nCar >= 36) return;
index.html :: const GOODS = ['grain','fish','timber','ore','tools','cloth','wine'];
index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});
index.html :: const rt = W.routes.get(si+'>'+di);
index.html :: function processArrivals(day){
index.html :: if((day - a.departDay) * a.speed < a.route.dist) continue;
index.html :: for(const a of W.agents.slice()){
index.html :: function removeAgent(a){
index.html :: if(a.kind !== 'caravan' || a.robbed) continue;
index.html :: a.departDay += 0.5;
index.html :: battleDust(p.x, p.z, day);
index.html :: for(const a of [...W.agents, ...(W.armies||[])]){
index.html :: _lv.copy(a.mesh.position).project(camera);
index.html :: const m = CAM.follow.mesh.position;
index.html :: function tick(dt, nowMs){
index.html :: simAdvance(sp*dt);
index.html :: const SPEEDS = [0, 0.1, 1, 5, 30, 120];
index.html :: updateAgents();
index.html :: if(W.armies) updateArmies();
index.html :: updateCamera(dt, nowMs);
index.html :: updateSkyAndLight(nowMs/1000);
index.html :: renderTod = (renderTod + (dt/300) * (nightNow ? 2.9 : 1)) % 1;
index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }
index.html :: function xmur3(str){
index.html :: const smooth = t=>{ t=clamp01(t); return t*t*(3-2*t); };
index.html :: const clamp01 = x=> x<0?0:(x>1?1:x);
index.html :: W.bridges.push({ a: A, b: B,
index.html :: function bridgeRoad(rd){
index.html :: if(W.bridges.some(br => dist2d((br.a.x+br.b.x)/2, (br.a.z+br.b.z)/2, hit.x, hit.z) < 45)) continue;
index.html :: const half = (rv.pts[j].w || 16)*0.5 + 9;
index.html :: function segInt(a, b, c, d){
index.html :: W.rivers.push({ pts: poly, main });
index.html :: s.wall = pts;
index.html :: const gateEdges = new Set();
index.html :: const ea = Math.atan2(e.z-s.z, e.x-s.x);
index.html :: const ma = Math.atan2((a.z+b.z)/2 - s.z, (a.x+b.x)/2 - s.x);
index.html :: if(best>=0 && !gateEdges.has(best)){ gateEdges.add(best); s.gates.push(ea); }
index.html :: function hAt(x,z){
index.html :: const _sunDir = new THREE.Vector3(), _moonDir = new THREE.Vector3(), _lightDir = new THREE.Vector3();
index.html :: const _tamarDir = new THREE.Vector3(-0.665, 0.244, -0.706);
index.html :: _sunDir.set(Math.cos(sunElev)*Math.cos(az), Math.sin(sunElev), Math.cos(sunElev)*Math.sin(az));
index.html :: const darkHour = smooth((_sunDir.dot(_tamarDir) - 0.955) / (0.985 - 0.955)) * clamp01(sunElev*6);
index.html :: SH.uNightG.value = night; WATERU.uNight.value = night;
index.html :: const nightNow = SH.uNightG.value > 0.45;
index.html :: if(s.meshHi.visible && d > 2400){ s.meshHi.visible = false; s.meshLo.visible = true; }
index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
```

Rules of this part: SS-59 to SS-86 (full text under "Rules").

## 6. Sky: cloud deck, shadows row, weather row, fog (`/sky`, `/fog`, `/weather`)

Date: 2026-12-30. Owns `/sky`, `/fog`, `/weather`.

### Scope

| piece | what it is | row | street tiers |
|---|---|---|---|
| cloud deck (`cloud_deck`) | a high layer of flat cloud puffs and their drifting shadows on the ground; new, street only | clouds | T0 to T2 |
| sun shadows (`sun_shadow`) | the sim's existing shadow map | shadows | as today (R < 1650) |
| rain and snow (`precip_points`) | the sim's existing falling points | weather | the dial applies in T0 to T2 |
| sea-fog and mist (`fog_wash`) | the atlas fog function, not yet written | weather | draws nothing |

"T0 to T2" means while the street view is on and the tier in force is T0, T1 or T2, with the tiers' own hysteresis. In
T3 and T4 nothing here differs from the street view being off, and nothing new draws at R >= 2200.

The sky sphere, Tamar's dark hour, the light and the existing distance fog are left exactly as they are. Everything
here is presentation: it reads the sim's weather and day, writes neither, and adds no sim state.

### The weather the sky reads

The sim holds one weather state for the whole realm: clear, overcast, rain, storm or snow, with a wind angle in
radians. It is re-rolled every 2 to 6 sim days on the sim's history stream. It also feeds floods, fires and battles, so
the STREET block reads `W.weather.state`, `W.weather.wind` and `W.clock.day` and never assigns to any of them.

index.html :: W.weather = { state: 'clear', until: 0, wind: 0 };
index.html :: function tickWeather(day){
index.html :: wt.until = day + ri(R, 2, 6);
index.html :: wt.wind = rr(R, 0, 6.28);

### Cloud deck

The deck draws only while the state is overcast, rain or storm. In clear and snow there is no deck and no cloud shadow.

#### Cells and keys

The deck is a grid of square cells, 512 m on a side, in a frame that drifts with the wind.

- Drift offset: `ox = cos(wind) * 6 * ST.t`, `oz = sin(wind) * 6 * ST.t` (6 m for each second of presentation time).
  `wind` is the angle read when the current layout was taken up, so the field never jumps under a standing layout.
- A world point (x, z) lies in cell `ix = floor((x - ox) / 512)`, `iz = floor((z - oz) / 512)`.
- `cell.idx` is the text `ix,iz`. `day` is `Math.floor(W.clock.day)`.
- Each cell takes its stream from `makeStream(W.seed+':st:cloud_deck:'+cell.idx+':'+day)`.

index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }

A cell has 4 puff slots. For each slot, in order, the stream gives five numbers: presence, x within the cell, z within
the cell, radius (90 to 220 m) and stretch (1.0 to 1.8 along the wind). All five are drawn even when the slot stays
empty, so a change of cover adds or removes puffs without moving the others. A slot is filled when its presence number
is below the state's cover.

Cache the slot numbers in a `Map` under the whole key string. Drop the entries of older days once the crossover below
has ended. Clear the map on every forge. After a lost context is restored, rebuild from the same keys.

#### Cover by state

| state | cover | shadow strength | puff colour |
|---|---|---|---|
| overcast | 0.75 | 0.22 | 0xb9bcc0 |
| rain | 0.85 | 0.24 | 0x969ca6 |
| storm | 0.95 | 0.30 | 0x6f7480 |

These are starting values, set by design and tuned by eye.

#### The puffs

- One `InstancedMesh` on a street-owned `MeshBasicMaterial` (transparent, `depthWrite` off, fogged, front side only).
  It never uses `MAT.world`, and it casts no sun shadow.
- Geometry: a 12-segment circle turned to face down. Only the front side draws, so an eye above the deck sees nothing
  of it.
- Height: y = 1400 m.
- Grid: 7 by 7 cells centred on the cell under `CAM.focus`, so at most 196 puffs, 2352 triangles, one draw call and one
  object.
- Night: multiply the puff colour by `1 - 0.7 * SH.uNightG.value`.
- `frustumCulled` stays false. Set `visible` from `Frustum.intersectsSphere` on a sphere round the whole grid, after
  `camera.updateMatrixWorld()`.

#### The shadows on the ground

Cloud shadows belong to the clouds row, not the shadows row. They are a shader term, so they stay when sun shadows are
off or held off.

- STREET keeps a 128 by 128 `DataTexture` (linear filter) covering the 3584 m grid and paints one soft disc for each
  filled slot, from the same slot numbers as the puffs, so each shadow lies straight below its cloud.
- Repaint only when the centre cell or the layout changes. Drift moves the uniform origin and needs no repaint.
- STREET wraps the existing `onBeforeCompile` of `MAT.world` and `MAT.road` from inside its own block. The wrapper
  calls the original first, then adds the uniforms `uCsMap`, `uCsOrigin`, `uCsInv`, `uCsK` and, after the colour
  fragment chunk, multiplies `diffuseColor.rgb` by `1.0 - uCsK * mask`. The mask is read from `vWPos.xz` and is 0
  outside the texture. No existing line changes, and this wrapper is the one change street code makes to `MAT.world`
  and `MAT.road`.
- Give both materials a `customProgramCacheKey` of their own and set `needsUpdate = true`. Install once per page, the
  first time the deck is wanted. A page that never turns the street view on never installs it.
- `uCsK` is the state's shadow strength times `1 - SH.uNightG.value`. It is 0 whenever the deck is not drawn, which
  leaves every ground pixel as before.
- Water has its own shader and takes no cloud shadow.

index.html :: function patchWorldMaterial(mat){
index.html :: MAT.world = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true}));
index.html :: MAT.road  = patchWorldMaterial(new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide,
index.html :: .replace('#include <color_fragment>', '#include <color_fragment>\n'+

#### When it draws, and how it eases

- The deck and its shadows draw when the street view is on, the clouds row is on, the tier is T0, T1 or T2 and the
  state is overcast, rain or storm. Otherwise the mesh is hidden and `uCsK` is 0.
- On arrival (the conditions above begin to hold) opacity and `uCsK` rise from 0 over the street fade, 0.2 s of `ST.t`. Leaving by
  tier or by row is immediate.
- A layout is the pair (day, state) with the wind read beside it. When the sim's day or state differs from the layout
  in force, STREET takes up the new one: the old fades out over 0.1 s, the new is painted at zero strength and fades
  in over 0.1 s. A change to clear or snow fades out only.
- The sim can pass many days in one second. To keep the sky from strobing, one take-up starts no sooner than 2 s of
  `ST.t` after the last; the newest day and state are then read. With the sim at rest the deck therefore settles on the
  current day's layout.

#### Device classes and the street rung

A device class scales the deck and never removes it. `draw_dist_frac` shrinks the grid to the nearest odd number of
cells, at least 3 (0.7 gives 5 by 5). `instance_frac` keeps only the first `ceil(4 * instance_frac)` slots of each
cell; the kept puffs stand where they stand on a desktop. At `degradeStep >= 1` half of the kept slots (rounded up) are
drawn, so the street sheds cloud before the sim's ladder holds shadows off. No ladder step hides the deck.

### Shadows row

The sim declares the switch and reads it every frame. Nothing writes it today.

index.html :: let shadowsOn = true;
index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
index.html :: const shadowRes = DEVICE.phone ? 1024 : 2048;

- The row is on by default, which is today's look.
- STREET assigns `shadowsOn = !streetOn || rowShadows`. With the street view off, shadows are as today whatever the
  sub-row holds. The STREET block sits inside the sim's one enclosing function, so the name is in scope.
- While `degradeStep >= 3` the row is disabled and reads "held off for speed". Read `degradeStep` afresh every frame:
  the ladder steps back up as well as down. The stored choice of the row is kept and returns when the step falls.
- STREET never writes `degradeStep`, and leaves the shadow range, the map size and the terrain's shadow casting as they
  are.

index.html :: (function(){

### Weather row (the density dial)

The sim has one `Points` object of 1500 drops or flakes, built by `buildPrecip` and moved by `precipFrame`. No draw
range is set on it today.

index.html :: function buildPrecip(){
index.html :: const n = 1500;
index.html :: function precipFrame(dt){

| step | row text | drawn points |
|---|---|---|
| 1 | full | 1500 |
| 0.75 | three-quarters | 1125 |
| 0.5 | half | 750 |
| 0.25 | quarter | 375 |

- After `precipFrame`, STREET calls `W.precip.geometry.setDrawRange(0, Math.round(1500 * step))` whenever the wanted
  count differs from the one set. A forge builds a new geometry, so the comparison runs every frame.
- The wanted count is 1500 when the street view is off or the T2 presence pair is released (out above R 840, in again
  below R 700).
- The default step is the device class's `weather_step` (desktop full, phone half). At `degradeStep >= 2` the default
  drops one step (full to three-quarters, half to quarter). A step the player has chosen on the row is never changed.
- Only the draw range changes. All 1500 positions still move as before, and no new random number is taken. The points
  were laid out at random, so any leading run of them fills the whole box.
- Clear and overcast show no points at any step, as today.
- Roof masks are not built. Dropping the points over roofs would make the drawn count depend on where each drop stands,
  so it could not be held at the step's figure. This is a recorded gap: rain and snow still pass through roofs.

### Fog (R13)

Fog is a seeded function of (place, notices-snapshot sim day), with no sim weather state and never the clock of the
real world. The atlas function that will compute it does not exist yet. The fog source is therefore `absent`, the
helper list is empty, and STREET draws no fog. This is a recorded gap: nothing is invented to stand in for it. The
missing function blocks no slice: S4 goes ahead with the fog absent and records the gap, and a later fog unit makes
the copy below once the function exists (part 12).

When the atlas gains the function in its /* FILIGREE */ block, copy it byte for byte into the STREET namespace,
together with each helper it calls, `mulberry32` included (the sim does not have it). That copy keeps its own mint key
and is the one exception to the street's key form. It adds no fog state to `W.weather`, and it draws under the weather
row. The existing distance fog, which rain, storm, snow and winter draw closer, stays untouched.

index.html :: const fogFar = clamp(4200 + R*2.3, 5200, CAM_FAR) * (1 - 0.20*sw[3])

Rules of this part: SS-87 to SS-99 (full text under "Rules").

## 7. Layers rows, the hash and the herald's tidings (`/layers`, `/hash`, `/notices`)

Date: 2026-12-30. Owns `/layers`, `/hash`, `/notices`. All of it is presentation only: nothing here writes sim state,
draws on the seeded world streams or reads the device clock.

### Layers rows

`/layers` is `{param: "street", rows: [...]}`. Five rows: one master row and four sub-rows. Rows only; no new keys,
and the keydown handler stays byte-identical.

```
index.html :: window.addEventListener('keydown', e => {
```

| row label | default | classes it governs |
|---|---|---|
| street | off | `street_quad`, `street_ground`, `facade_detail`, `marble_facade`, `landmark_facade`, `town_gate`, `ford_stones`, `caravan_halt`, `shut_way`, `muster_day` |
| roads and folk | on | `caravan_near`, `caravan`, `ship`, `army`, `sheep_flock`, `crowd` |
| clouds | on | `cloud_deck` (the deck and its ground shadows) |
| weather | device step | `precip_points`, and `fog_wash` once a fog function exists (this build draws no fog) |
| shadows | on | `sun_shadow` |

Every other class (walls, names, houses, great streets, roads, ground, water, sky, woods, the one-lane bridges) has no
row and draws as today.

#### Where the rows sit

The STREET block builds the rows at boot with `createElement` and appends them to `#ovMenu`, after `#overlayRow`, in
their own container `#stRows`. They must stay outside `#overlayRow`: its buttons are exclusive overlay modes, and
every button in it is wired to `setOverlay`.

```
index.html :: <div id="ovMenu" class="parch hidden">
index.html :: <div id="overlayRow">
index.html :: document.querySelectorAll('#overlayRow button').forEach(b => {
```

Each row is a `<button type="button">` showing its label, with `aria-pressed` for on and off. The block injects its
own style element. The rows must fit both menu layouts: the narrow 148px column, where a long label wraps, and the
wide scrolling sheet of the small-screen rules.

```
index.html :: #ovMenu{position:fixed;top:52px;right:12px;z-index:24;padding:8px 10px;width:148px}
index.html :: #ovMenu{max-height:60dvh;overflow-y:auto;z-index:25;width:min(308px, calc(100vw - 70px))}
```

On a coarse pointer each row is at least 44 CSS px tall (`@media (pointer:coarse){ #stRows button{min-height:44px} }`).
No row is ever a floating control, and none needs a key: each is reached by tap or click from the menu button.

#### Behaviour

- **street.** Off until the hash says `street=1`. A tap turns it on or off and rewrites the hash with
  `history.replaceState`, adding or removing `street=1` and keeping every other param. The default stays off until the
  owner flips it, which waits for the finished review of the street view and the owner's own device run.
- **While street is off** the four sub-rows are disabled and dimmed, and every existing class draws as today: the
  sun-shadow switch is true and the rain and snow draw at full count.
- **Sub-row choices** last for the session and survive a reforge. They are not written to the hash or to the device.
- **roads and folk off.** Crowds and caravan strings are not drawn. The existing caravan, ship and host meshes are
  hidden by scale 0, written each frame after the sim has posed them and before the camera moves. The sim's own pose
  step restores the scale on the next frame after the row is turned on again. A host's camp is a child of its mesh and
  hides with it. The flocks are one instanced mesh, hidden by `visible = false` and shown again by the same write. A
  hidden mesh stays where the sim posed it and the sim's own pick can still find it there; the street adds no skip to
  the pick loop. The minimap and the full chart
  are unchanged.

```
index.html :: updateAgents();
index.html :: for(const a of [...W.agents, ...(W.armies||[])]){
index.html :: W.sheepMesh = inst;
index.html :: group.userData.camp = camp;
index.html :: updateCamera(dt, nowMs);
```

- **clouds off.** The deck and the cloud shadows are both absent.
- **weather.** A tap cycles four steps: full, three-quarters, half, quarter. The row reads `weather: <step>`. It starts
  at the device class's `weather_step` (desktop full, phone half). The step sets the geometry's draw range to
  `round(1500 * step)` points, with no new random draw. It applies only while `street=1` and the T2 presence pair holds (in below
  R 700, out above R 840; the bands of `precip_points`); otherwise the draw range is the full 1500, so a far view
  matches the street-off view. At `degradeStep >= 2` the class default drops one step; a step the player chose is
  never changed.

```
index.html :: function precipFrame(dt){
index.html :: const n = 1500;
index.html :: function chooseDevice(){
```

- **shadows.** The row writes the existing switch `shadowsOn`, which nothing writes today. Off means the sun casts no
  shadow at any height. While `degradeStep >= 3` the button is disabled and reads `shadows: held off for speed`. This
  is re-read every frame, because the quality ladder steps both down and up. The user's choice is kept underneath and
  returns when the step falls. The held reading follows `degradeStep` whatever the street row says.

```
index.html :: let shadowsOn = true;
index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
```

### Hash and parser

`/hash` is `{params: ["street"], consumes: ["notices"], parser: {pattern: "(?:^#|&)s=", sites: 2}, table: [...]}`.
This work lands first (slice S0). `notices=` is read only after it.

#### The fault

Both places that read the seed match `s=` anywhere, so any param ending in `s` that stands before it is taken as the
seed: `#notices=u&s=a` reads seed `u`.

```
index.html :: const m = location.hash.match(/s=([^&]+)/);
```

Both sites (the hashchange listener and boot) become

```js
const m = location.hash.match(/(?:^#|&)s=([^&]+)/);
```

Decoding stays as today, so every existing link parses the same.

#### Writers

Seven places write `#s=`, and each drops every other param today.

```
index.html :: history.replaceState(null, '', '#s='+encodeURIComponent(s));
index.html :: history.replaceState(null, '', '#s=epeshu');
index.html :: const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);
index.html :: seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }
index.html :: if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));
```

The first literal covers three of the seven (the reforge button, the custom-map forge and the clear button). Two
writers are rewritten in place: the copied link (hook H03) and the boot writer (hook H12) call `STREET.hashFor(seed)`,
which writes `#s=<seed>` followed by every other param of the current hash, raw and in order. The other five (the
reforge, Epēshu, custom-map and clear buttons and `ANNALS.seed`) write `#s=<seed>` and call `forgeWorld` in the same
task; the forge hook (H06) runs first in `forgeWorld`, before its first `await`, and puts back any kept param the writer
dropped. A row tap or a file import writes its own hash through `hashFor` and updates the kept list at once, since
`replaceState` fires no hash change. The full hook list is in part 9.

So a load of `#street=1` with no seed becomes `#s=epeshu&street=1`, `ANNALS.seed` from `#s=epeshu&street=1` keeps
`street=1`, and the copied link carries every param.

#### Reading `street` and `notices`

- `street` is on only for `/(?:^#|&)street=1(?:&|$)/`. Any other value, or none, is off.
- `notices` is `/(?:^#|&)notices=([^&]*)/`, decoded inside `try`, with the raw text used if decoding fails.
- `STREET.parseHash(hash)` returns `{seed, goto, street}` from a hash string by the three rules (anchored seed,
  today's goto match, the street match) and never throws; a value that will not decode is returned raw. The two seed
  sites keep their own decode call.
- Both are read at boot and in the hashchange listener, on every change, whether or not the seed changed. The listener
  keeps today's seed and goto behaviour. A `replaceState` fires no hashchange, so a row tap or a file import applies
  its own state directly.

```
index.html :: window.addEventListener('hashchange', ()=>{
index.html :: else applyGotoFromHash();
index.html :: const gm = location.hash.match(/goto=([^&]+)/);
```

A street param name matches `^[a-z]+$`, does not end in `s`, and is not `s`, `goto` or `filigree`. Because the goto
match is unanchored, no new name may end in `goto`. `street` is the only new name.

#### Parse table

`seed: null` means the hash names no seed, and boot then forges `epeshu`.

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

### Notices: the herald's tidings

`/notices` is `{schema_source: "bible", fixture: "fixtures/tidings.json", classes: ["shut_way", "muster_day"]}`. The
path of the committed tidings sample snapshot is written `fixtures/tidings.json`: every path this spec writes is
relative to the street track's root `docs/street/`, which is the repository root for spec paths, so wherever the
sample's path is asked for it is exactly `fixtures/tidings.json` (no `docs/street/` prefix, no leading `./` or slash),
the value `/notices/fixture` and `/fixtures/tidings` hold. The
player reads "the herald's tidings", "shut ways" and "muster days". The two classes draw only from a tidings snapshot,
never from sim state, and only while `street=1` and the T2 presence pair holds (in below R 700, out above R 840). A snapshot travels outside the release; nothing is pushed
mid-cycle to change it.

#### Accepted forms

The loader accepts two forms and turns both into one record list
`{cls, kind, start_ab, end_ab, place, text, voice, at}`. Days are A.B. days; sim day `d` is `494280 + d`.

1. **The contract form**, `annals-notices/1`: `{schema, date, made, seed, sim_days, cried_ab, notices[]}`. The kind
   alone decides the class.
   - shut ways: `flooded_ford`, `rockfall_pass`, `plague_gate`, `war_gate`, `hunger_gate`, `bandit_road`
   - muster days: `levy_muster`, `army_afield`, `bandit_hold`, `dragon_flight`, `dark_hour`
2. **The committed sample**, `docs/street/fixtures/tidings.json`: `{date, frozen, seed, day, schema_source, shut_ways[],
   muster_days[]}`, days in sim days. `cried_ab = 494280 + day`. A shut way `{route, from_day, to_day, kind}` gives
   `start_ab` and `end_ab` from its two days. A muster day `{settlement, day, kind}` starts and ends on its own day.
   `route` must match `^\d+>\d+$` and `settlement` `^\d+$`.

The sample is made for seed `epeshu` at day 120: one shut way on route `0>10` and one muster day at settlement `0`,
the capital. This file is the committed sample that SB-32 waits for (amended in part 12): it is frozen and hand-set, so
it needs no generator, and S4 draws its shut way and muster day from it with no edit to the atlas. An atlas-side
snapshot and its generator, if they land later, are read through the contract form and block no slice.

Limits: at most 262144 bytes, `JSON.parse` only, at most 200 entries, each entry checked alone and a bad one dropped,
a bad file treated as a failed load, every string set through `textContent`, nothing written to the console.

A contract-form entry is **in force** when `end_ab` is null or `end_ab >= cried_ab`. A sample entry is in force when
`start_ab <= cried_ab <= end_ab`. Both compare against the file's own day, never the sim's day or the device clock.

#### Loading and keeping

- `notices=<url>`: resolved against the page, https or same-origin only, fetched with `cache:'no-cache'`. A
  cross-origin source adds "cried from <host>" to the list.
- "Post tidings from a file": `<input type=file accept=".json,application/json">`, the same checks, no fetch. It is
  shown as current, kept, and the hash gets `notices=kept`.
- `notices=kept`, or `street=1` with no `notices` param: the device keep, with no fetch.
- With `street=0` and no `notices` param nothing is read, fetched or shown.

Every load that passes replaces the keep with the file's text: the Cache API cache `filigree-notices`, key
`<sim directory>notices-kept.json`, where there is a secure context; otherwise localStorage
`filigree-notices-kept:<sim directory>`. The directory is part of the key, so the sim and the atlas never overwrite
each other. Showing the keep is not a load.

If the sim already holds a tidings line and keep from the table-map work when this is built, the STREET block reads
that snapshot, adds the sample form to its loader and adds only the drawing. There is one keep and one line, never two.

#### Words and where they sit

The tidings are one block: a line, the file button beside it, and the list it opens. It never gets a floating panel of
its own. It sits under the chronicle head; on the phone device class it sits in the ledger's World tab, an existing
sheet, inserted before the ink button so the tab's closing hints and the kept-for-the-table rows stay where they are.
The sheet's stops are not changed, so at peek and half it covers no more than it does today. The line expands to one row
per entry in force.

```
index.html :: <div id="chronHead">
index.html :: <div class="dtab hidden" id="tab-world">
index.html :: <button class="ubtn act hidden" id="btnInk">Day ink</button>
index.html :: function ord(n){
index.html :: const SEASONS = ['Spring','Summer','Autumn','Winter'];
index.html :: const YEAR_AB = 1373;
```

| state | line |
|---|---|
| loaded in this page from its source | `The herald's tidings. Cried the <day>, <year> A.B.` |
| the keep shown (load failed, or no fetch asked) | `The herald's tidings, last cried, <n> A.B.` |
| nothing loaded or kept | `No tidings have been cried.` |

`<n>` is the year of the snapshot's own `cried_ab`, `floor(cried_ab / 360) + 1`. The day of a current snapshot is
printed in `dateStr`'s own wording, worked from the same number: season `floor((cried_ab mod 360) / 90)`, day of season
`(cried_ab mod 90) + 1`. A kept snapshot is never shown as current. A shut way's row reads
`shut way: <way or route names>`; a muster day's `muster day: <place or settlement name>`.

#### Placing

Tidings are drawn only inside the Epēshu window: seed `epeshu` on its built-in map (`CUSTOM_MAP_LOCK` not set). A sample file also needs its `seed`
to equal the world's. Any other world lists the entries and draws nothing.

- **Sample shut way.** Take `W.routes.get(route)`; it starts at the first-named settlement `i`. The site is
  `routePos(route, Math.min(route.dist/2, W.settlements[i].R*1.1))`, turned to the way's heading.
- **Sample muster day.** The site is the centre of `W.settlements[settlement]`, moved to the nearest clear ground if a
  building stands on it.
- **Contract geometry** is in atlas px. `x = gridToWorld((ax - 1060)*768/800 - 0.5)`, and `z` likewise from
  `ay - 1240`. A Point uses itself, a LineString its two ends. Gate kinds snap to the nearest gate site of a walled
  town; ford, pass and road kinds snap to the nearest bridge, ford or road point. An entry more than 400 m from any such
  site is listed and not drawn. A null geometry is listed only.
- An unknown route or settlement is listed by its raw id and not drawn.

```
index.html :: function buildTradeRoutes(){
index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});
index.html :: function routePos(route, d){
index.html :: function gridToWorld(i){ return (i/(N-1) - 0.5) * W_SIZE; }
```

#### Drawing

| kind | prop |
|---|---|
| sample `shut_way`, `flooded_ford`, `rockfall_pass`, `bandit_road` | a way barrier drawn aside, with a waymark |
| `plague_gate`, `war_gate`, `hunger_gate` | a bar set aside at the gate, with a gate watch |
| sample `muster_day`, `levy_muster`, `army_afield` | one to four levy banners (the `levy_banner` pool of part 4) |
| `bandit_hold`, `dragon_flight`, `dark_hour` | no prop; listed only |

Each entry in force with a site gives exactly one prop group; a shut way's group holds its barrier, and a muster day's
group holds one to four levy banners and no other prop. Props draw only while `street=1` and the T2 presence pair holds (in below R 700, out above R 840). Caravans still pass a shut way, so every barrier leaves
the way clear. Heights follow `hAt`, or the bridge deck. Any cosmetic choice comes from
`makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, with `id` the entry's id (or its route or settlement) and `day` its
`start_ab`. The props follow the street view's fade, pooling and eviction rules, and are rebuilt after a reforge or a
new load. With no entry in force there are no tidings objects. The device class never drops one.

Rules of this part: SS-100 to SS-116 (full text under "Rules").

## 8. Caps per view and the measuring tool (`/caps`, `/probe`)

Date: 2026-12-30. Owns the street-spec.json pointers `/caps` and `/probe`.

This section fixes how much the street view may draw in each of the nine frozen views, how each figure is counted, the seven members of `ANNALS.street`, and the flags that the build adds to `tools/street-probe.js`.

### Conditions of a count

Every figure is a count taken under the measuring tool's virtual clock. No wall-clock time enters a cap.

- Views: SV1 to SV9 as frozen in `docs/street/gates/views.json`.
- Class and frame: the desktop device class at 1280x720, pixel ratio 1.
- Load: a cold load per view and per run, then the frozen day, tod, focus and R, then frames until the street is settled (`stats().pending === 0` and no settlement rebuild queued), 600 frames at most.
- `off` is the run with `street=0`; `on` is the run with `street=1`, every street sub-row at its default.
- `calls` and `tris` are the renderer's main-pass counts. The shadow pass is not in them.
- `objects` is every object reached by a traversal of the scene, visible or hidden.

index.html :: calls: renderer.info.render.calls, tris: renderer.info.render.triangles
index.html :: W.rebuildQueue = new Set();

### The six figures

| figure | meaning |
|---|---|
| calls | main-pass draw calls of the settled frame |
| tris | main-pass triangles of the settled frame |
| objects | scene objects in the settled frame |
| quads_per_frame | the largest number of quad jobs run in any one tick between the camera move and the settled frame |
| built_tris_per_frame | the largest number of triangles built in any one such tick |
| resident_tris | triangles held by the street's quad cache at the settled frame |

### Caps, desktop class, street on

| view | tier | R | calls | tris | objects | quads_per_frame | built_tris_per_frame | resident_tris |
|---|---|---|---|---|---|---|---|---|
| SV1 | T0 | 30 | 46 | 1187662 | 191 | 6 | 24000 | 480000 |
| SV2 | T1 | 60 | 48 | 1281938 | 191 | 6 | 24000 | 480000 |
| SV3 | T2 | 600 | 43 | 1132204 | 170 | 6 | 24000 | 400000 |
| SV4 | T1 | 120 | 53 | 1496069 | 188 | 6 | 24000 | 480000 |
| SV5 | T3 | 2300 | 39 | 1059524 | 148 | 0 | 0 | 0 |
| SV6 | T0 | 9 | 46 | 1187662 | 191 | 6 | 24000 | 480000 |
| SV7 | T0 | 30 | 49 | 1601344 | 166 | 6 | 24000 | 480000 |
| SV8 | T2 | 200 | 39 | 1088184 | 173 | 6 | 24000 | 400000 |
| SV9 | T4 | 11000 | 114 | 1773932 | 148 | 0 | 0 | 0 |

How the figures are formed:

- calls, tris and objects are the street-off figure of the same view (`docs/street/gates/baseline.json`) plus the tier's allowance: T0 and T1 add 24 calls, 300000 triangles and 40 objects; T2 adds 16, 200000 and 24; T3 and T4 add nothing.
- quads_per_frame is the desktop job cap of the queue.
- built_tris_per_frame is the queue's own per-frame triangle cap, `/stream/tri_cap_frame` (24000), the cap the queue enforces.
- resident_tris is the smaller of twice the tier's triangle allowance and the cache's global cap `/stream/resident_tris` (480000): 480000 in T0 and T1, 400000 in T2. It leaves room for built quads that the frustum hides.

The off figures were measured on the index.html whose sha256 begins `1da69cd7`. Each cap means "that view's off figure plus its allowance"; if the sim itself changes and the off figures are measured again, the numbers move with them.

### Living inside the caps

- Objects: the allowance counts hidden objects too. A cached quad that the present camera does not want is detached from the scene and stays only in the cache. The street's root group, quad meshes, instanced pools, gate leaves and cloud meshes together stay within 40 objects in T0 and T1 and within 24 in T2.
- Calls: one instanced pool per prop kind, and quad geometry merged so that the visible street costs at most 24 calls (T0, T1) or 16 (T2).
- One quad never exceeds the per-frame triangle cap by itself; a larger one is split before it is queued.
- Far quiet: at R >= 2200 the street holds no scene object, not even an empty root group, and on a load that has only been far it has created no geometry and no texture. In SV5 and SV9 the `on` run equals the `off` run exactly in calls, tris, geoms, textures and objects.
- Street shadow casters do not show in `calls` or `tris`. Where they are counted, a GL draw wrapper splits the draws by framebuffer.

### Phone class

The phone class is counted at 390x664, device scale factor 3 (the sim draws at pixel ratio 1.6), touch, with `?dc=phone`, for all nine views. The class is read once at load.

index.html :: const q = new URLSearchParams(location.search).get('dc');

- What the street adds (`on` minus `off` of the same phone run) stays within `calls_cap` and `tris_cap` of
  `/device_classes/phone` and within the tier allowance above; the smaller of the two binds.
- Quad jobs per tick stay within `/device_classes/phone/max_jobs_frame` (3 at most) and built triangles within its `tri_cap_frame` (half the desktop's at most).
- SV5 and SV9 `on` equal `off` exactly.

### ANNALS.street

The handle sits on the sim's debug object. The block assigns it once, the first time the view is asked for (a hash carrying `street=1`, at boot or on a hash change, or the master row turned on); before that `ANNALS.street` is absent, so a run that reads it loads with `street=1`. It has exactly seven members. None of them writes sim state, `W`, or the seeded streams.

index.html :: window.ANNALS = {

#### on

Read-only boolean: the master row's state. It is false unless the hash says `street=1` or the row was turned on.

#### set(value) and set(label, value)

`set(true|false)` moves the master row. `set(label, value)` moves a sub-row named by its label in `/layers/rows`: a boolean, or for "weather" one of the steps in `/weather/steps`. It acts as the row itself would and returns `stats()`. It builds nothing itself: builds run only in the tick.

#### stats()

A fresh plain object; reading it changes nothing. With the street off every number is 0 and every map is empty.

| key | value |
|---|---|
| pending | wanted jobs not yet built, plus drawn items whose ink is still easing in |
| objects | scene objects the street holds now |
| jobs | quad jobs run in the last tick |
| built_tris | triangles built in the last tick |
| resident_tris, resident_bytes | what the quad cache holds now |
| classes | `{<class>: count}` of items drawn in the last tick, after culling |
| builds | `{<class>: n}` builds since the world was forged |
| swaps | `{<threshold>: {in, out}}` since the forge; thresholds are `tier:<tier>` for each `/tiers/hysteresis` row and `caravan:<tier>` for each `/traffic/tiers` row |
| ink | `{<item id>: a}`, a from 0 to 1, for every resident item whose tier band holds, culled or not |
| inst_no_color | street instanced meshes that lack per-instance colour (always 0) |
| queue | `{min_gap, dvis_over_dtrue}`: the smallest drawn gap in arc metres between a queued caravan and the one ahead (spacing minus body length; null when nobody queues), and the number of caravans drawn ahead of their true place (always 0) |

A threshold counts one `in` when its finer form arrives and one `out` when it is released.

#### settledHash()

Returns null while `pending > 0`. Otherwise an 8-digit hex string, made with the block's own 32-bit FNV-1a string digest over the items the present camera wants, sorted by item id: class, id, triangle count and, for instanced pools, each live instance's matrix (rounded to 0.001) and colour (rounded to 1/255). Ink, visibility, `ST.t` and cache order are left out, so one seed, day and camera give one string at any frame rate and after any route there.


#### queueHash()

An 8-digit hex string by the same hash over every caravan, sorted by its stable key (route key, departDay, goods index): key, drawn arc distance rounded to 0.01 m, and whether it is shown. Level of detail and ink are left out.

#### parseHash(str)

Pure. Runs a hash string through the same parser the boot path uses and returns `{seed, goto, street}`, each value written as the rows of `/hash/table` write it. It never touches `location` or history.

index.html :: const m = location.hash.match(/s=([^&]+)/);

#### pinDegrade(n)

Pins the quality ladder at rung n: the ladder step, the last step seen and `degradeStep` are set together and held, through a reseed and a forge, until `pinDegrade(null)` frees them. n is clamped as the forced rung is today. Returns `ANNALS.device()`.

index.html :: LAD.step = DEV.seen = clamp(n|0, 0, LADDER.top[DEVICE.cls] || 3); LAD.s = LAD.t; LAD.g = 0;
index.html :: function ladderArm(h){ LAD = ladderNew(DEVICE.rung, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }
index.html :: ladder(n){ ladderForce(n); return this.device(); },

### The measuring tool

`tools/street-probe.js` is extended and never broken. Every existing flag, output field and exit code keeps its meaning, and a run that uses only the old flags on a street-off page yields the same figures as `baseline.json`.

#### New flags

| flag | value | does | writes |
|---|---|---|---|
| --queue-hash | t, in sixtieths of a virtual second (600 is 10 s) | at SV4, for each `--vfps` rate, settles, pumps `round(t*vfps/60)` frames, reads `queueHash()` | /vfps/h30, /vfps/h60; /spacing/{min_gap,dvis_over_dtrue} |
| --hash-table | none | runs `parseHash` over every `/hash/table` row of street-spec.json; then, on a `street=1` page, drives `ANNALS.seed` and each page control that rewrites the hash, and checks that `street=1` survives | /hash_table ([{hash, ok, got}]), /writer_roundtrip |
| --phone | SV ids by comma, or `all` | counts each listed view under the phone conditions above | /phone/<SVn>/{off,on} |
| --class | desktop or phone | adds `?dc=<class>` to the page address for every metric and the fingerprint | /class |
| --cpu | k | slows the processor by k in the browser; recorded, never capped | /cpu |
| --tidings | fixture file | loads the herald's tidings sample and counts what it draws | /tidings/{barriers,musters,off_zero,atlas_equal} |
| --sky | none | cloud deck, shadows row and weather dial readings | /sky/clouds, /sky/shadows_row, /sky/weather_dial |
| --check | a check name | takes the measurements the name calls for (part 10) and prints exactly one line | nothing; stdout only |
| --fog-pairs | n | compares the fog copy with its source on n fixed (place, day) pairs; reports absence when there is no source | /fog/{present,src_equal,pairs_equal} |

`--queue-hash`, `--hash-table`, `--phone`, `--class` and `--cpu` arrive with slice S0; `--tidings`, `--sky` and `--fog-pairs` with S4. A flag is accepted from the slice that adds it, and an unknown flag stays a usage error.

#### Wider values on old flags

- `--layers` takes `street=0`, `street=1` or `street=0,street=1`. `street=1` and `street=0` add that parameter to the hash. `street=0` passes its assertion when `ANNALS.street` is absent or `stats().objects === 0`. With the two-value form each view is loaded twice and written as `/views/<SVn>/off/...` and `/views/<SVn>/on/...`; with one value or none the output shape is as before.
- `--metrics` also takes `classes`, `appear`, `swaps`, `jobs` and `resident`.

| metric | reads | writes |
|---|---|---|
| classes | `stats().classes` at the settled frame | /views/<SVn>/on/classes |
| jobs | the per-tick maxima of `jobs` and `built_tris`, read after every pumped frame | /views/<SVn>/on/{quads_per_frame,built_tris_per_frame}; over all path runs /paths/jobs_max, /paths/built_tris_max |
| resident | `stats().resident_tris` | /views/<SVn>/on/resident_tris; /paths/flyaway/resident_max |
| appear | `ink`, frame by frame at 1/60 s while each `on` view settles. A violation is an item going from absent or below 0.1 to 0.9 or more in one step; the slowest ease runs from first sight to full ink | /appear/violations, /appear/slowest_ms |
| swaps | at SV1's centre, for each threshold, R is swept from 1.1 x out_R to 0.9 x in_R and back, 60 steps each way on a log scale | /swaps/<threshold>/{in,out} |

With `jobs` on, the settle loop reads `stats()` after every frame. With `--paths` the tool also writes `/paths/oscillate/builds/<class>` (the growth of `builds` over the walk) and `/paths/flyaway/{geoms_first,geoms_return,geoms_reseed}`. It further writes `/views/SV1/on/stats_keys` (the keys of `ANNALS.stats()`, unchanged by the street) and `/inst_no_color`.

Rules of this part: SS-117 to SS-128 (full text under "Rules").

## 9. Determinism, the STREET block, hook lines and static checks (`/determinism`, `/block`, `/hook_lines`, `/static`)

Date: 2026-12-30. Source of truth: the street bible (`docs/street/street-bible.md` and `docs/street/street-bible.json`,
sha256 `9e776316ca72c43c80429bfbfebe1ad22eafe6d4f3f71c6945b2e4030397c05e`), rules SB-02, SB-03, SB-04, SB-07, SB-08,
SB-09, SB-11, SB-12 to SB-17, SB-20, SB-25 to SB-30, SB-33, SB-41, SB-42, SB-45, SB-46, SB-48, and its Determinism,
Clocks, Layers and hash, and Phone sections. Code read: `index.html` sha256
`1da69cd70155e3d26c1e610f17586b699fe4467d2520c516c5faa1d53c8a765e`. This section fills `/determinism`, `/block`,
`/hook_lines` and `/static` of `street-spec.json`.

The street view is presentation over a sim that must not notice it. Everything below exists so that a world forged
from a seed and run for any number of days holds the same sim state whether the street view is on, off or was never
asked for, on every device class and at every frame rate.

### 9.1 Determinism contract (`/determinism`)

#### 9.1.1 Sources

`allowed_sources` is `["keyed-hash", "sim-read-only"]`; `new_sim_state` is `[]`.

- **keyed-hash**: a value drawn from the street key idiom (1.2). It is the only randomness street code has.
- **sim-read-only**: a value read, never written, from sim or render state the sim already keeps: `W` and its fields
  (clock, settlements, buildings, streets, gates, bridges, routes, agents, armies, weather, precipitation), `CAM`,
  `camera`, `renderTod`, `degradeStep`, `DEVICE`, `LAD`, `LADDER`, `_sunDir`, `_tamarDir`, `forging`, `scene`.
- No new sim state: `W` gains no field; `W.clock`, `W.weather` and every other `W` field are never written; nothing
  street-made is saved, folded into the sim fingerprint or read back by sim code. All street state lives inside the
  `STREET` closure (section 2).

#### 9.1.2 The key idiom

`key_idiom` is `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`, the sim's own `xmur3 -> sfc32` stream (its
`makeStream` is listed under Code locations); the sim has no mulberry32 and street code brings no generator of its own. The block holds exactly one call of `makeStream`, inside the one record helper
`rec(cls, id, day, build)`, and that call is this literal text. The bible writes the same key as
`st:<class>:<id expr>:day`.

- `cls` is the class id of the bible's class table (`street_quad`, `street_ground`, `facade_detail`, `marble_facade`,
  `caravan_near`, `crowd`, `ford_stones`, `caravan_halt`, `cloud_deck`).
- `id` is the class's id expression, a string with no `:` in it, stable for the life of the world, never an object
  identity and never an array index that a splice or growth can shift:
  - `b.xz` is `Math.round(b.x)+','+Math.round(b.z)` (the order of `s.buildings` is not stable: decay and fire splice
    it, growth appends to it);
  - `s.idx` is the settlement's index in `W.settlements` (settlements are never removed);
  - `route.key` is the route's `W.routes` key, the settlement pair `i+'>'+j` as the sim writes it
    (its `W.routes.set` line is listed under Code locations); a route object carries no key, so
    the block builds a `WeakMap` from route object to key by reading `W.routes` once per forge;
  - `a.key` is `route.key+'|'+Math.floor(a.departDay)+'|'+GOODS.indexOf(a.good)` (an agent carries no id field;
    `Math.floor` keeps the key through the ambush's half-day step back, so a caravan keeps one record for its whole trip);
  - `quad.id` is the street quad's tree path and `cell.idx` the integer cell pair of a sky cell, both pure functions of
    position.
- `day` follows the bible's Keys table as amended in part 12 (SB-12): `0` for static near detail (`street_quad`,
  `street_ground`, `facade_detail`, `marble_facade`, `ford_stones`); `Math.floor(W.clock.day)` for `crowd` and
  `cloud_deck`; `Math.floor(a.departDay)` for `caravan_near`, the clock day the caravan set out, so a string keeps one
  look for its whole trip; `Math.floor(t_in)` for the `caravan_halt` dwell, the clock day the caravan reaches the halt.
  The halt props of part 4 share the dwell's record and read it at `day = Math.floor(W.clock.day)`: the record of the
  current clock day, whose dwells hold the caravans that reach the halt that day. The fog field has no key this run: `fog.source` is `"absent"`, and its future
  copy is the one exception to this idiom (SB-25).

#### 9.1.3 The record cache

- Cached per key, as a derived record. On a miss `rec` makes a fresh stream from the key, the class builder draws its
  whole record from it in a fixed code order, the record is stored under `cls+':'+id+':'+day` and the stream is
  dropped. A half-drawn stream is never kept, so a record built again after an eviction or a lost GL context is
  identical to the first one.
- Draw order inside a record never depends on frame timing, visibility, the camera or the order in which quads stream
  in. Two records never share a stream.
- The cache is bounded with the quad LRU (evicting a quad evicts its records) and is cleared at a forge.

#### 9.1.4 Presentation time and the dark hour

- `ST.t` is the one street clock: `ST.t += dt;` is the first statement of `STREET.frame(dt)` and the only write of
  `ST.t` anywhere. It advances under `ANNALS.step` as under the frame loop, and a parked (hidden or context-lost) loop
  does not advance it. Eases (at most 250 ms of `ST.t`), drift and dwell phases read `ST.t`.
- A drawn position is a pure function of keys, sim-read state, `ST.t` and the camera. No value carried from one frame
  to the next decides where anything stands: the caravan queue is recomputed from scratch each frame from the closed
  form of SB-16, and the following-gap model enters only through its equilibrium gap (SB-17), never integrated per
  frame. The streaming queue and the LRU carry state between frames, but they decide only how fine a quad is drawn,
  never where anything stands.
- The town gate leaves read the drawn dark hour, recomputed inside `STREET.frame` from the same frame's sun with the
  sim's own formula: `smooth((_sunDir.dot(_tamarDir) - 0.955) / (0.985 - 0.955)) * clamp01(Math.asin(_sunDir.y)*6)`.
  This equals the local `darkHour` of `updateSkyAndLight`, because that function sets `_sunDir.y` to
  `Math.sin(sunElev)` with `sunElev` inside `[-pi/2, pi/2]`; `STREET.frame` runs after `updateSkyAndLight`, so it is
  that frame's value. It is never derived from `W.clock.day` and never from the omen eclipse.

#### 9.1.5 Writes

Street code writes only these:

1. Street-owned objects: its meshes, geometries, materials, textures, instanced pools, the rows it adds to the existing
   layers menu, its closure state, and adding and removing its own objects to and from `scene`.
2. In `STREET.agents()` only: `a.mesh.position`, `a.mesh.rotation.y`, `a.mesh.scale` and `a.mesh.visible` of members of
   `W.agents` (the caravan queue; scale 0 hides a caravan queued out of sight), and the scale or visible flag of agent
   and host meshes while the roads-and-folk row is off. `updateAgents()` and `updateArmies()` rewrite those transforms
   every frame and run just before, and `updateCamera` runs after, so a followed caravan is tracked where it is drawn
   and nothing accumulates.
3. The draw range of the existing rain and snow points (`W.precip.geometry.setDrawRange`), the weather row's step.
4. `shadowsOn`, the shadows row (the sim never writes it; default on).
5. The location hash, only through `history.replaceState`, always keeping every param (9.3).
6. The ladder pin, only through `ladderForce` on an explicit `pinDegrade(n)`, and through the two ladder hooks.
7. `camera.updateMatrixWorld()` before any frustum work (matrices only).
8. The cloud-shadow wrapper of `MAT.world` and `MAT.road` (part 6): installed once from inside the block on the first
   want of the deck, calling the original `onBeforeCompile` first, adding only the `uCs*` uniforms with `uCsK` 0 whenever
   the deck is not drawn, and giving each material a program cache key of its own.
9. `W.sheepMesh.visible` while the roads-and-folk row is off (the flocks), restored by the same write.
10. The inspector sheet, only through the sim's own `showInspector` when a tap offers a choice (hook H13, part 11).

It never writes `W.clock`, `W.weather`, `departDay`, `route`, `speed`, `qty`, `good`, `src`, `dst`, `robbed`, `kind` or any
other `W` field, never calls a mutating collection method on a `W` path, and never reorders, filters or splices
`W.agents` (`processArrivals` walks a copy in array order and draws `W.rng.hist` per arrival); the queue sorts its own
copy. Beyond that one cloud-shadow wrapper it never gives `MAT.world` or `MAT.road` a uniform or a shader change: the dithered
ease lives on the street's own fade material with its own program cache key.

#### 9.1.6 Forbidden names (`/determinism/forbidden`)

The block never contains any of these strings (a plain substring ban), and a hook line never holds one more often than
the line it replaces:

| name | why |
|---|---|
| `W.rng` | gen, det, hist and amb belong to the sim and its render debts; one extra draw shifts every later one |
| `Math.random`, `crypto.getRandomValues` | unseeded |
| `Date.now`, `Date(`, `Date.parse`, `Intl.DateTimeFormat` | the wall clock (a kept tidings snapshot shows its own A.B. date) |
| `performance.now`, `nowMs` | the high-resolution timer and its frame value |
| `requestIdleCallback`, `requestAnimationFrame`, `setTimeout`, `setInterval` | a second loop paced by the wall clock; street work runs only from the two frame hooks |
| `new Worker` | no workers: the build queue is time-sliced on the main thread (SB-07) |
| `mulberry32` | the fog copy is absent this run; the name enters only with that byte-identical copy (SB-25) |
| `W.eclipseUntil` | the omen eclipse is not the dark hour |
| `calcAcc(` | the acceleration with random noise; only the deterministic equilibrium gap enters |
| `archVariant(`, `buildArch(`, `ARCH_CACHE` | the shared variant cache is keyed `t*10+tier` for every town and drawn from `W.rng.det`; the facade variant comes from the capture hook |

An identifier that merely ends in `Date` must not be followed by `(` inside the block.

#### 9.1.7 Debts

The 97 recorded occurrences of the five clock and random tokens (gen 2, sim 5, render 29 by (fn, token) pair;
`determinism.debts` of the bible) stay where they are. Street code reads none of their results and copies none of the
unseeded rain, sheep, hearth or lightning patterns; the omen eclipse stays a recorded debt that only a separate owner
decision fixes.

#### 9.1.8 Invariance

- The `simDays(400)` fingerprint (its `sha256` field; never the `walk` field of the frozen street-off record, which is
  the hash of the views file) is identical with the street view on, off and never asked for, on `epeshu` and
  `tamar1374`, under `?dc=desktop` and `?dc=phone`, and across a `WEBGL_lose_context` round trip. Runs go at speed 0
  from a fixed start day, with integer chunks or cumulative targets. Street-off values today: `epeshu`
  `b705111ebff601eefe53d09736a6d2b1d7b15a9df02e41966a162f81459b0828`, `tamar1374`
  `4bf38ca44d17cf0e3e9da1d2bc38be3722fa54fea745421b61f2cfa39f6217e2`.
- "Never asked for" means the hash never carried `street=1` and the master row was never turned on: `ANNALS.street` is
  then absent (`undefined`), and no street mesh, material, texture, pool or record exists. The capture hooks still
  record CPU-side variant references in a `WeakMap` keyed by settlement; that bookkeeping draws nothing and touches no
  sim value.
- On `webglcontextrestored` three re-uploads street geometry and textures from their CPU-side copies; anything evicted
  is built again from its keys alone. The world is never regenerated.

### 9.2 The STREET block (`/block`)

`placement` is `// ---------- boot ----------` and `namespace` is `STREET`.

- One block: `/* STREET */` and `/* /STREET */`, each on its own line at column 0, and the close marker on the line
  directly above `// ---------- boot ----------`.
- That spot is inside the sim closure (which owns `W`, `LAD`, `DEV`, `degradeStep`, `shadowsOn`, `forging`, `scene`,
  `camera`), after `window.ANNALS = {` and every function the street reads, and before boot runs `initRenderer()`,
  `initUI()` and the first forge. Every hook line therefore resolves `STREET` lexically, and no hook runs before the
  block is evaluated (`ladderArm()` inside `initRenderer` is the earliest caller, and it runs from boot).
- The block's only top-level binding is `const STREET`. Everything else lives in its closure, so nothing collides with
  the sim's names.
- Evaluating the block builds nothing: no GPU resource, no row, no record, and no `ANNALS.street`. The instrument
  handle `window.ANNALS.street` (members `on`, `set`, `stats`, `settledHash`, `queueHash`, `parseHash`, `pinDegrade`)
  is assigned inside the block, once, the first time the view is asked for (a hash carrying `street=1`, at boot or on a
  hash change, or the master row turned on). GPU resources are built lazily by the first `STREET.frame` that finds the
  view wanted, `W.sceneReady`, `scene` present and no forge running. Before the view is first asked for, the block may
  build only the master row in the existing layers menu.

The skeleton that lands in the first slice (later slices fill its closure and never change the surface):

```js
/* STREET */
const STREET = (() => {
  const ST = {t: 0, want: false, on: false, asked: false, keep: [], goto: null, hashOnly: false, pin: -1, pending: 0};
  const recs = new Map();
  let caps = new WeakMap(), stale = new WeakSet();
  const xz = b => Math.round(b.x)+','+Math.round(b.z);
  function rec(cls, id, day, build){
    const k = cls+':'+id+':'+day;
    let r = recs.get(k);
    if(r === undefined){ r = build(makeStream(W.seed+':st:'+cls+':'+id+':'+day)); recs.set(k, r); }
    return r;
  }
  function fnv8(str){
    let h = 2166136261;
    for(let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16).padStart(8, '0');
  }
  function dec(v){ try { return decodeURIComponent(v); } catch(e){ return v; } }
  function split(h){
    const s = String(h || ''), m = s.match(/(?:^#|&)s=([^&]+)/), g = s.match(/goto=([^&]+)/);
    const keep = s.replace(/^#/, '').split('&').filter(x => x && x.indexOf('s=') !== 0);
    return {seed: m ? dec(m[1]) : null, goto: g ? dec(g[1]) : null, street: /(?:^#|&)street=1(?:&|$)/.exec(s) !== null, keep};
  }
  function parseHash(h){ const q = split(h); return {seed: q.seed, goto: q.goto, street: q.street}; }
  function hashFor(seed){ return '#s='+encodeURIComponent(seed)+ST.keep.map(p => '&'+p).join(''); }
  function stats(){
    return {pending: ST.pending, objects: 0, jobs: 0, built_tris: 0, resident_tris: 0, resident_bytes: 0,
      classes: {}, builds: {}, swaps: {}, ink: {}, inst_no_color: 0, queue: {min_gap: null, dvis_over_dtrue: 0}};
  }
  const API = {
    get on(){ return ST.want; },
    set(a, b){ if(b === undefined) ST.want = !!a; return stats(); },
    stats,
    settledHash(){ return ST.pending > 0 ? null : fnv8(''); },
    queueHash(){ return fnv8(''); },
    parseHash,
    pinDegrade(n){
      ST.pin = (n === null || n === undefined) ? -1 : clamp(n|0, 0, LADDER.top[DEVICE.cls] || 3);
      if(ST.pin >= 0) ladderForce(ST.pin);
      return window.ANNALS.device();
    }
  };
  function ask(){ if(!ST.asked){ ST.asked = true; window.ANNALS.street = API; } }
  function readHash(h){
    const q = split(h);
    ST.keep = q.keep; ST.hashOnly = q.goto === ST.goto; ST.goto = q.goto;
    ST.want = q.street;
    if(ST.want) ask();
  }
  function release(){ recs.clear(); caps = new WeakMap(); stale = new WeakSet(); ST.on = false; ST.pending = 0; }
  return {
    get pin(){ return ST.pin; },
    get hashOnly(){ return ST.hashOnly; },
    readHash, hashFor,
    onForge(seed){
      const have = split(location.hash).keep;
      if(ST.keep.some(p => have.indexOf(p) < 0)) history.replaceState(null, '', hashFor(seed));
      if(forging) return;
      release();
    },
    rebuilt(s){ caps.set(s, new Map()); stale.add(s); },
    capture(s, b, v){ let c = caps.get(s); if(!c) caps.set(s, c = new Map()); c.set(xz(b), {t: b.t, tier: b.tier, ry: b.ry, sc: b.sc, v}); },
    pick(best, cx, cy){ return false; },
    agents(){ if(!ST.on || forging || !W || !W.sceneReady) return; },
    frame(dt){
      ST.t += dt;
      if(!ST.want && !ST.on) return;
      if(forging || !W || !W.sceneReady || !scene) return;
      ST.on = ST.want;
      if(!ST.on) return;
      camera.updateMatrixWorld();
    }
  };
})();
/* /STREET */
```

Surface the hook lines use (members of the returned object):

| member | behaviour | street off, never asked for |
|---|---|---|
| `pin` | the pinned ladder rung, or `-1` | `-1` |
| `hashOnly` | after `readHash`: `true` when the `goto` param is unchanged since the previous read | as stated |
| `readHash(h)` | parses `h` with `(?:^#\|&)s=` (first `s` wins), keeps every other param raw and in order, sets `hashOnly`, records whether `street=1` is wanted and, if so, assigns the instrument handle | builds nothing |
| `hashFor(seed)` | `'#s='+encodeURIComponent(seed)`, then `'&'+param` for each kept param, raw and in order | `'#s='+encodeURIComponent(seed)` when nothing is kept |
| `onForge(seed)` | if the current hash lacks a kept param, `history.replaceState(null, '', hashFor(seed))`; then, unless `forging` is already true, releases every street resource (scene removal, geometry, material and texture disposal, `InstancedMesh.dispose()`), the record cache and the capture maps | writes nothing when nothing is kept |
| `rebuilt(s)` | starts a fresh capture map for `s`; its near meshes go stale | CPU bookkeeping only |
| `capture(s, b, v)` | stores `{t, tier, ry, sc, v}` under `b.xz` in `s`'s map; draws nothing, writes nothing on `b` or `v` | CPU bookkeeping only |
| `pick(best, cx, cy)` | with the view on, offers a choice when two or more shown caravans or hosts lie within 22 px of the tap and returns true; otherwise returns false | returns false |
| `agents()` | the caravan queue and row transforms (9.1.5, item 2) | returns at once |
| `frame(dt)` | `ST.t += dt`, then streaming, culling, eases, clouds, crowds and gate leaves | `ST.t += dt`, then returns |

### 9.3 Hook lines (`/hook_lines`)

Thirteen lines, all outside the block, each carrying `/*ST-HOOK*/`. They land together with the block skeleton in the
first slice; later slices edit only inside the block, so from then on the set of tagged lines is exactly this list.

Applying them: first each replacing hook swaps the one whole line equal to its `replaces` (whole-line equality,
indentation included: the two seed parse lines differ only by indentation, so the two-space boot text is also a
substring of the four-space listener line, and only whole-line matching tells them apart); then each inserting hook
(`replaces` null) goes on a new line directly below the one line that contains its `anchor`, at the indentation shown.
A replacing hook keeps the indentation of the line it replaces. Every anchor occurs on exactly one line of
`index.html`, carries no tag and is not part of its hook line; no hook line and no replaced line holds a street or
filigree anchor literal.

| id | kind | where | purpose |
|---|---|---|---|
| H01 | insert below `function buildSettlementMeshes(s){` | settlement mesh build | fresh capture map; the settlement's near meshes go stale (SB-11) |
| H02 | replace the variant pick | settlement mesh build | capture variant and placement at append time, no randomness (SB-11, SB-12) |
| H03 | replace the copy-link line | link button | the copied link keeps every param (SB-30) |
| H04 | replace the listener's seed parse | hash change listener | anchored seed parse; read `street=` and the rest (SB-30) |
| H05 | replace the goto fall-through | hash change listener | a change that leaves the seed and `goto` alone does not fly the camera again |
| H06 | insert below `async function forgeWorld(seed){` | forge entry, before the `forging` guard | restore kept params after the five writers that forge at once; release street resources |
| H07 | replace `ladderArm` | ladder | a pin survives the re-arm after every forge (SB-28) |
| H08 | insert below `  if(W.armies) updateArmies();` | `tick` | caravan queue and row transforms, before `updateCamera` (SB-16) |
| H09 | insert below `  updateLOD();` | `tick` | streaming, culling, eases, clouds, crowds, gate leaves; after `updateSkyAndLight` and the sim's frustum work, before `updateLabels` and `renderer.render` |
| H10 | replace the `ladderNext` call | frame loop | hold `LAD.step` at the pin while pinned (SB-28) |
| H11 | replace the boot seed parse | boot | anchored seed parse; read the params |
| H12 | replace the boot writer | boot | a hash with no `s=` gains it and keeps the rest |
| H13 | replace the agent branch of the tap pick | `doPick` | with the street view on, two or more shown caravans or hosts within 22 px offer a choice (part 11); otherwise the sim's own pick |

The lines, in file order (exact final text):

```
  STREET.rebuilt(s);   /*ST-HOOK*/
    const v = archVariant(b.t, b.tier, rng); STREET.capture(s, b, v);   /*ST-HOOK*/
    const url = location.href.split('#')[0] + STREET.hashFor(W.seed);   /*ST-HOOK*/
    const m = location.hash.match(/(?:^#|&)s=([^&]+)/); STREET.readHash(location.hash);   /*ST-HOOK*/
    else if(!STREET.hashOnly) applyGotoFromHash();   /*ST-HOOK*/ // same world, new &goto= target: just fly there, no reforge
  if(best){ if(STREET.pick(best, cx, cy)) return; if(best.kind === 'army') inspectArmy(best); else inspectAgent(best); return; }   /*ST-HOOK*/
  STREET.onForge(seed);   /*ST-HOOK*/
function ladderArm(h){ LAD = ladderNew(STREET.pin < 0 ? DEVICE.rung : STREET.pin, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }   /*ST-HOOK*/
  STREET.agents();   /*ST-HOOK*/
  STREET.frame(dt);   /*ST-HOOK*/
    ladderNext(LAD, raw, DEVICE.cls); if(STREET.pin >= 0) LAD.step = STREET.pin;   /*ST-HOOK*/
  const m = location.hash.match(/(?:^#|&)s=([^&]+)/); STREET.readHash(location.hash);   /*ST-HOOK*/
  if(!m) history.replaceState(null, '', STREET.hashFor(seed));   /*ST-HOOK*/
```

Notes:

- **The seven seed writers.** Boot (H12) and the copy-link button (H03) are rewritten in place. The other five
  (the reforge button, the Epēshu button, the custom-map forge, the clear button and `ANNALS.seed`) each write
  `#s=<seed>` and then call `forgeWorld` in the same task. H06 runs synchronously at the top of `forgeWorld`, before
  its first `await` and before the `forging` guard, and puts the kept params back. The reforge, custom-map and clear
  buttons share one identical writer line, so a per-line rewrite could not name any one of them alone; H06 covers all
  five with one line. `replaceState` fires no hash change, so nothing re-enters.
- **The hash cases.** `#s=epeshu`, `#s=a&goto=B`, `#goto=B&s=a` and `#notices=u&s=a` read seed `epeshu`, `a`, `a`, `a`
  and stay byte-identical; `#s=a&street=1` reads `a` and asks for the street view; `#street=1` becomes
  `#s=epeshu&street=1`; `#notices=u` becomes `#s=epeshu&notices=u`; `ANNALS.seed('x')` from `#s=epeshu&street=1`
  leaves `#s=x&street=1` at once. With no kept param every writer behaves exactly as today.
- **The ladder pin.** `pinDegrade(n)` sets `pin` to `clamp(n|0, 0, LADDER.top[DEVICE.cls] || 3)` and calls
  `ladderForce(pin)`, which sets `LAD.step`, `DEV.seen` and `degradeStep` together and applies pixel ratio and terrain
  shadows. H10 lets the ladder keep its own timing but puts `LAD.step` back to the pin each frame, so the step-change
  branch never fires; H07 re-arms a forged scene on the pin. `pinDegrade(null)` sets `pin` to `-1` and the ladder moves
  freely again. With `pin` at `-1` both lines behave exactly as the originals.
- **Order inside `tick`.** H08 sits after `updateAgents()` and `updateArmies()` and before `updateCamera`; H09 sits
  after `updateCamera`, `updateSkyAndLight` and `updateLOD` and before `updateLabels` and `renderer.render`. Because
  `ANNALS.step` and `simDays` drive the same `tick`, both hooks run there too, and `ST.t` advances by their `dt`.
- **Street off.** With the street view never asked for and no pin, every hook is either the original statement or a
  call that returns at once; the forge hook writes nothing because nothing is kept apart from params already in the
  hash; the capture hooks only keep CPU references.

### 9.4 Static checks (`/static`)

Fourteen checks, run from the repository root after every change a street run makes to `index.html`. Each prints `OK`
(some add a count) and exits 0. `STREET_BASE` is the commit the street run started from; ST-K06, ST-K07 and ST-K12
read it through git. The exact commands are in `/static/checks[].cmd`; each reads the hook list, the forbidden list,
the key idiom and the placement from `docs/street/street-spec.json`.

| id | what it holds |
|---|---|
| ST-K01 | one block, each marker once and on its own line, in order, directly above the placement line; one top-level binding `const STREET` |
| ST-K02 | no forbidden name in the block; no hook line adds one |
| ST-K03 | the key idiom is the block's one stream; `makeStream(` once; no generator of its own |
| ST-K04 | no write to a `W` path or to `W`, except the one declared `W`-path write, `W.sheepMesh.visible =` (Writes, item 9), which the command admits by an allow-list of exact matches; no write to `departDay`, `route`, `speed`, `qty`, `good`, `src`, `dst`, `robbed` or `kind` in the block |
| ST-K05 | the tagged lines are exactly the declared hook lines (at most 16, none in the block); indentation kept; `anchor` set exactly when `replaces` is null; no anchor literal on a hook or replaced line |
| ST-K06 | with the block removed and the hooks reverted, `index.html` equals the same normalisation of `index.html` at `STREET_BASE`: nothing else changed |
| ST-K07 | in the normalised file each `replaces` is one whole line and each `anchor` sits on one line; each inserted hook is directly below its anchor |
| ST-K08 | the keydown listener text still hashes to the frozen street-off keydown digest `5ff9338c06f5d8226ad44f5a4009a22b5337a340b20162df0178b4e00aebec21` |
| ST-K09 | outside the block `(?:^#\|&)s=` occurs exactly twice, both on hook lines, and the unanchored seed match is gone |
| ST-K10 | every street and filigree anchor literal is still found outside the block |
| ST-K11 | every inline script block compiles |
| ST-K12 | the atlas, `docs/filigree/` and `tools/filigree-*` are untouched since `STREET_BASE` |
| ST-K13 | the block gzips (level 9) to at most 32768 bytes (code weight, SM10) |
| ST-K14 | `ANNALS.street` is assigned and `ST.t` named only inside the block; the block writes `ST.t` exactly once, as `ST.t += dt` |

## Code locations

index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }
index.html :: rng: { gen: makeStream(seed+':gen'), det: makeStream(seed+':det'), amb: makeStream(seed+':amb') },
index.html :: function archVariant(t, tier, rng){
index.html :: const ARCH_CACHE = new Map();
index.html :: function buildSettlementMeshes(s){
index.html :: const v = archVariant(b.t, b.tier, rng);
index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});
index.html :: const GOODS = ['grain','fish','timber','ore','tools','cloth','wine'];
index.html :: const a = { kind, src, dst, good, qty, departDay: day, route,
index.html :: window.addEventListener('hashchange', ()=>{
index.html :: const m = location.hash.match(/s=([^&]+)/);
index.html :: else applyGotoFromHash();   // same world, new &goto= target: just fly there, no reforge
index.html :: const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);
index.html :: history.replaceState(null, '', '#s='+encodeURIComponent(s));
index.html :: history.replaceState(null, '', '#s=epeshu');
index.html :: seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }
index.html :: if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));
index.html :: async function forgeWorld(seed){
index.html :: if(forging) return;
index.html :: function disposeScene(){
index.html :: function ladderArm(h){ LAD = ladderNew(DEVICE.rung, h); DEV.seen = LAD.step; degradeStep = Math.min(LAD.step, 3); }
index.html :: } else { DEV.drawn = -1e9; if(LAD.t) ladderArm(LAD.h); }   // re-armed after every forge
index.html :: ladderNext(LAD, raw, DEVICE.cls);
index.html :: LAD.step = DEV.seen = clamp(n|0, 0, LADDER.top[DEVICE.cls] || 3); LAD.s = LAD.t; LAD.g = 0;
index.html :: if(W.armies) updateArmies();
index.html :: updateCamera(dt, nowMs);
index.html :: updateSkyAndLight(nowMs/1000);
index.html :: updateLOD();
index.html :: renderer.render(scene, camera);
index.html :: for(let i=0;i<(n||1);i++) tick(1/60, performance.now());
index.html :: tick(0.0001, performance.now());
index.html :: _sunDir.set(Math.cos(sunElev)*Math.cos(az), Math.sin(sunElev), Math.cos(sunElev)*Math.sin(az));
index.html :: const _tamarDir = new THREE.Vector3(-0.665, 0.244, -0.706);
index.html :: W.eclipseUntil = performance.now() + 20000;
index.html :: W.precip = new THREE.Points(g, W.precipMat);
index.html :: cv.addEventListener('webglcontextrestored', () => {
index.html :: // ---------- boot ----------

Rules of this part: SS-129 to SS-146 (full text under "Rules").

## 10. Checks per slice and fixtures (`/checks`, `/fixtures`)

Date: 2026-12-30. Owns `/checks` and `/fixtures`.

A check is one command, run from the repo root, and one expected output. Its stdout, trimmed, is compared with
`expect`: an exact string, `re:<regex>`, `==N`, `<=N` or `>=N` (the output is one number), or `json:<value>` (the output
parses to the same JSON, keys sorted). A slice is done only when every one of its checks prints what is expected. Slice
S4 closes the build, so the checks of all five slices are run again with it.

### Fixtures

All paths are under `docs/street/`.

| key | path | holds |
|---|---|---|
| views | `gates/views.json` | the nine frozen views SV1 to SV9 (seed, day, x, z, R, tod, yaw) |
| baseline | `gates/baseline.json` | street-off counts per view, the 400-day fingerprints of both seeds, the stats keys, the keydown sha |
| tidings | `fixtures/tidings.json` | on seed epeshu: one shut way (land route `0>10`, days 120 to 121) and one muster day (settlement `0`, day 120) |

The three files are frozen. A check reads them and never rewrites them. `fixtures/tidings.json` is also the committed
tidings sample of part 7, the one S4 draws from; it is not a stand-in for an atlas file.

**Reference record.** `docs/street/state/3-build/off-ref.json` when that file exists (the street-off figures measured
again, after an outside change to the sim, on index.html with the STREET block and its hook lines taken out), else
`gates/baseline.json`. It gives `views.<SVn>.{calls,tris,geoms,textures,objects}`, `fingerprint.<seed>.plain` and
`keydown_sha`. A run's sim hash is its `fingerprint.sha256` field. The baseline's `fingerprint.<seed>.walk` is the sha
of the views file and is never compared with a sim hash.

### The measuring tool

`tools/street-probe.js` serves the repo itself and runs the sim under a virtual clock with seeded page randomness, so
its counts and hashes repeat exactly. A view is loaded by the rule frozen in the views file: cold load, speed 0,
`simDays` to the view's day, the season filter snapped, the camera held and placed, frames pumped until
`ANNALS.street.stats().pending` is 0 or 600 frames have run.

Slice S0 adds `--layers street=1`, the phone class (`--class phone`: 390x664, pixel ratio 1.6, `?dc=phone`) and one
flag for these checks, `--check <name>`:

- it takes the measurements the name calls for, through the same code paths as the tool's other flags, and reads each
  figure at the same place those flags write it (the JSON paths named below);
- it prints exactly one line to stdout; progress and fault detail go to stderr;
- it accepts `--cdn-dir` and `--port` beside it (a sandbox without the public CDNs appends them); a static name ignores them;
- it writes nothing inside the repository;
- a failed comparison prints the first faults on that one line, which then does not match `expect`;
- a setup fault (port, browser, CDN) exits 3 with the reason on stderr.

Each command finishes within 600000 ms; runs inside one name may use parallel pages, since each page is a cold load.
Each name is added by the work that adds its subject, so a slice never calls a name that does not exist yet. Three
checks are plain shell and need no tool at all.

The twelve shared names must already pass at S0, before any street piece is drawn. So from S0 on `ANNALS.street.stats()` reports
`jobs`, `built_tris` and `resident_tris` (each 0 until its part is built); the measuring tool turns the per-tick maxima
of the first two into `quads_per_frame` and `built_tris_per_frame`.

### Shared checks (every slice, S0 to S4)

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

#### What each shared name does

"Both seeds" means epeshu and tamar1374. "The nine views" means every entry of the views file. The class is desktop
unless a line says phone.

- **fingerprint.** Per seed, `--fingerprint --days 400` five ways: no street param, `street=0`, `street=1`, `street=1` with
  `--walk docs/street/gates/views.json`, and `street=1` under the phone class. All ten sha256 values equal the
  reference's `fingerprint.<seed>.plain`. Prints `equal`. The walk advances by cumulative targets
  (`simDays(target - world.clock.day)`), so it lands on the same day as the single call. The hash covers the clock,
  settlements, agents (kind, departDay, route, speed), chronicle and treasury.
- **off_identity.** The nine views with `street=0`: calls, tris, geoms, textures and objects equal the reference exactly,
  and `ANNALS.street` is absent or reports 0 objects. Under the phone class, `street=0` equals a load with no street
  param, view by view. At SV5 and SV9 (R 2300 and 11000), `street=1` equals `street=0` on all five counts, on both
  classes. Prints `equal`.
- **caps.** The nine views with `street=1`, settled. Every key present in `/caps/<SVn>/on` of
  `docs/street/street-spec.json` (calls, tris, objects, quads_per_frame, built_tris_per_frame, resident_tris) reads at or
  under its value, and SV5 and SV9 read the same calls, tris, geoms and objects on as off. A reading that is absent counts
  as over. The nine views are then loaded under the phone class: what the street adds to each view (its phone reading with
  `street=1` minus its phone reading with `street=0`) is at or under the smaller of `/device_classes/phone/calls_cap`
  (`tris_cap`) and the view's tier allowance. Prints `within`.
  `renderer.info` leaves out the shadow pass, so shadow casters are not in these counts.
- **static_clock.** Counts the lines of the block, from `/* STREET */` through `/* /STREET */`, that hold a clock token, an
  unseeded random token or the frame timestamp name. Prints `noblock` unless there is exactly one block.
- **static_rng.** Counts the block lines that name the sim's generator object, or call `makeStream` without `:st:` on the
  same line. The one keyed-stream helper therefore writes its key inline:
  `makeStream(W.seed+':st:'+cls+':'+id+':'+day)`. Comment lines in the block count too.
- **instance_color.** SV1, SV4 and SV7 with `street=1`, then once more after a reseed. Counts instanced meshes on
  `MAT.world` or owned by the street view that have no `instanceColor`, or one shorter than their capacity, plus slots
  of street-owned instanced meshes that still read (0,0,0) anywhere up to capacity (field `/inst_no_color`). Prints the sum.
- **fil_anchors.** Reads the `const ANCHORS` list of `.claude/workflows/filigree-1-research.js` (the entries for index.html
  with flag 1; read only). Counts the literals that index.html no longer holds plus those found inside the block. An
  empty list counts as one fault.
- **untouched.** Counts files under `maps-site/`, `docs/filigree/` and `tools/filigree-*` that carry a street block or hook
  marker. Street work never edits those trees; other work does, so no frozen digest of them is kept here.
- **console.** Both seeds, `street=0` and `street=1`, desktop and phone: load, wait for `ANNALS.ready`, visit the camera
  points of SV1 to SV8, run `simDays(400)`. Prints the number of console and page errors (`/console_errors`), the aborted
  font hosts left out.
- **hooks.** Takes the block out, then looks at every remaining line holding `/*ST-HOOK*/`. Counts: a marked line that
  equals no `/hook_lines` entry exactly; an entry present twice; an inserted hook (`replaces` null) whose `anchor` text is
  not on exactly one line of what remains, or is on neither the nearest unmarked line above the hook nor the one below; more
  than 16 entries; and one more if the near-plane line is no longer present exactly once. An entry not yet built is not a
  fault.
- **keydown.** sha256 of the handler, from its `addEventListener` call to the matching `});`, against the reference's
  `keydown_sha`. Prints `equal`. The layer rows add no key.
- **stats_keys.** Prints `Object.keys(ANNALS.stats())` as JSON, read with `street=1`; if `street=0` gives another list,
  prints both. Street figures live under `ANNALS.street`.

### Slice S0: the instrument

Shared checks, and:

```
street.hash_table
  cmd:    node tools/street-probe.js --check hash_table
  expect: pass
```

- **hash_table.** Every row of `/hash/table` goes through `ANNALS.street.parseHash` and gives the row's seed, goto and
  street (`/hash_table`). Each of the seven `#s=` writers is then driven from a hash that carries `street=1`, through its
  own control or call (Reforge, Forge Epēshu, the custom-map forge, Clear, Copy link with the clipboard write captured,
  `ANNALS.seed`, and a boot from `#street=1`), and each keeps `street=1` (`/writer_roundtrip`). Outside the STREET block
  index.html holds no unanchored seed match, and the anchored `(?:^#|&)s=` stands at exactly two sites. Prints `pass`.

### Slice S1: streaming

Shared checks, and:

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

- **fade.** `/appear/violations` is empty (no class goes from under 0.1 to 0.9 or more of its ink in one 1/60 s virtual
  step, none shows ink outside its band, and no name arrives before its own ink) and `/appear/slowest_ms` is at most
  `/fade/ms`, which is at most 250.
- **swaps.** On a scripted radius sweep from 11000 to 9 and back, `/swaps` lists an entry for each row of
  `/tiers/hysteresis`, and every entry listed reads in 1, out 1.
- **paths.** `--paths descent,oscillate,flyaway`. Oscillating R 170 to 230 and 2150 to 2450 builds each class at most
  twice (`/paths/oscillate/builds/<class>`). After two fly-aways and a reseed, `/paths/flyaway/geoms_return` and
  `geoms_reseed` equal `geoms_first`, `resident_max` is at most `/stream/resident_tris`, and resident bytes are at most
  `/device_classes/desktop/resident_bytes`. Per frame, `/paths/jobs_max` is at most `/stream/max_jobs_frame` (6 or fewer)
  and `/paths/built_tris_max` at most `/stream/tri_cap_frame`. The paths are run again under the phone class against
  `/device_classes/phone/max_jobs_frame`, `tri_cap_frame` and `resident_bytes`. Last, at SV1 with `street=1`, the
  drawing context is lost and restored (`WEBGL_lose_context`): once settled, calls, tris, objects and the class counts
  read as before, and the seed and clock day are untouched. Prints `pass`.

### Slice S2: near detail

The shared checks only. The new near meshes, the marble-pale houses and the Blue Temple of Thobrauk on Wood Quay are held
by caps, instance_color, fingerprint and the static pair.

### Slice S3: life

Shared checks, and:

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

- **vfps.** `--vfps 30,60 --queue-hash 600` at SV4: the hash of the drawn queue positions (`ANNALS.street.queueHash`) is
  taken after the same 10 s of virtual time at each rate (600 sixtieths of a second). `/vfps/h30` and `/vfps/h60` are
  equal and not empty; the command prints `equal`. The queue is a closed form of the day, so frame rate cannot move it.
- **spacing.** At the day of SV4 and each of the nine days after it, over every pair of neighbours drawn from one route
  queue anywhere in the world, the least clear gap along the route (`/spacing/min_gap`, the 10.13 m string length taken
  off) is at least `/traffic/s0`, and the number of strings drawn ahead of their true place
  (`/spacing/dvis_over_dtrue`) is 0. On the same days, strings heading opposite ways never stand on the SV4 bridge span
  together. No pair on any of the days is a fault. Prints `pass`.
- **caravan_tiers.** `/traffic/tiers` holds far, mid and near, each with 0 < in_R < out_R <= 2200. A radius sweep from
  2300 to 9 and back at SV4 records one entry per tier under `/swaps/caravan:<tier>`, each in 1, out 1. Prints `pass`.

### Slice S4: sky and layers

Shared checks, and:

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

- **clouds.** Prints `/sky/clouds`. Two loads on one sim day lay out the deck alike. The layout for the next sim day
  differs (read from the keyed layout, cloudy or not). The deck is drawn when `W.weather.state` is overcast, rain or
  storm and not otherwise, read at SV3, at SV8 and on one clear day.
- **shadows_row.** Prints `/sky/shadows_row`. With the ladder pinned at degradeStep 3 (`ANNALS.street.pinDegrade`) the row
  is disabled and reads "held off for speed", and both lift when the pin does. Switched off at SV1, no shadow-pass draw
  is made (counted by a GL draw wrapper split by framebuffer). Left at its default, the sun casts at SV1 and SV5 exactly
  when it casts with `street=0`.
- **weather_dial.** Prints `/sky/weather_dial`: the precipitation draw range at the steps 1, 0.75, 0.5 and 0.25, in that
  order, set through `ANNALS.street.set`, with `exact` true when each equals round(1500 x step).
- **tidings.** Loads `fixtures/tidings.json` through `notices=`, on seed epeshu at day 120, with the camera parked at each
  notice's place inside T1. Prints the way barriers drawn (`/tidings/barriers`), the muster sites drawn
  (`/tidings/musters`), `off_zero` (nothing is drawn when no tidings are loaded) and `atlas_ok` (false only when an atlas
  sample exists and differs, `/tidings/atlas_equal`; with no sample it is true).
- **folk_row.** SV1 and SV4 with `street=1`, the "roads and folk" row turned off and on through `ANNALS.street.set`. A
  count is the number of submitted objects of a class anywhere in the world; a hidden or zero-scale instance does not
  count. Row off: in `/views/<SVn>/on/classes` the counts of caravan, caravan_near, ship, army, sheep_flock and crowd, and
  of any load or cart drawn for them, are 0. Row on: both views are within `/caps/<SVn>/on`, the crowd count at SV1 is
  above 0, and caravan plus caravan_near at SV4 is above 0. The 400-day fingerprint of both seeds equals the reference
  with the row off and on. Halts, fords and town gates follow the street master row, not this one. Prints `pass`.

### Code the checks lean on

```
index.html :: function makeStream(s){ const h = xmur3(s); return sfc32(h(),h(),h(),h()); }
index.html :: window.addEventListener('keydown', e => {
index.html :: window.ANNALS = {
index.html :: stats(){ return { fps: Math.round(fpsAvg), calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
index.html :: simDays(n){
index.html :: ladder(n){ ladderForce(n); return this.device(); },
index.html :: camera.near = clamp(R*0.02, 0.5, 50);
index.html :: // every InstancedMesh sharing MAT.world MUST carry instanceColor: the
index.html :: const m = location.hash.match(/s=([^&]+)/);
index.html :: history.replaceState(null, '', '#s=epeshu');
index.html :: history.replaceState(null, '', '#s='+encodeURIComponent(s));
index.html :: const url = location.href.split('#')[0] + '#s=' + encodeURIComponent(W.seed);
index.html :: seed(s){ history.replaceState(null,'','#s='+encodeURIComponent(s)); return forgeWorld(String(s)); }
index.html :: if(!m) history.replaceState(null, '', '#s='+encodeURIComponent(seed));
index.html :: W.routes.set(i+'>'+j, {pts:res, cum, dist:cum[cum.length-1]});
index.html :: W.sheepMesh = inst;
index.html :: const sc = clamp(CAM.radius/300, 1, 6)
index.html :: const wantShadow = R < 1650 && degradeStep < 3 && shadowsOn;
index.html :: const n = 1500;
```

Rules of this part: SS-147 to SS-162 (full text under "Rules").

## 11. Phone and touch

The phone criteria below are met by the parts named; the values live at `/device_classes`.

| criterion | how it is met |
|---|---|
| Classes mirror the sim's device table | `/device_classes` holds desktop, tablet and phone with their selection inputs (`?dc=` forces; otherwise a coarse pointer with the short side at most 600 CSS px is phone), then max_jobs_frame, tri_cap_frame, resident_bytes, calls_cap, tris_cap, ladder_floor_fps, ladder_floor_step, instance_frac, draw_dist_frac and weather_step (part 2). Desktop: 6 jobs and 24000 triangles a frame, equal to `/stream`. Phone: 3 jobs, 12000 triangles (half), pixel ratio 1.6, instance_frac 0.5, draw_dist_frac 0.7, weather step 0.5. |
| Scale, never remove | A class lowers instance counts, reach, weather step and cloud slots; every street class still draws. The weather row keeps its four steps (full, three-quarters, half, quarter); its default follows the class (desktop full, phone half). The `simDays(400)` fingerprint and the street-off identity are the same under `?dc=desktop` and `?dc=phone`. |
| Quality ladder | The street builds on the sim's ladder as it stands: the desktop steps down below a 42 fps median over 4 s and back up above 50 fps for 30 s; the phone, capped at 30 fps, steps down when more than 20% of frames in 4 s miss the 33 ms deadline and up when under 2% miss for 30 s (a failed step-up doubles the wait). Per-frame build caps depend on the class only; `ANNALS.street.pinDegrade(n)` holds a step for counting. |
| Lost context | On `webglcontextrestored` street geometry re-uploads from its CPU-side arrays and anything evicted is built again from its keys; the world and the sim are never regenerated (part 2, 9.1.8). |
| Hidden and idle | While the tab is hidden the sim's frame loop parks, so the queue takes no step and nothing is built; idle frames stay inside the class's frame cap; `dt` accounting is the sim's own, so sim days per second are unchanged. |
| Touch | Taps use the sim's pick: the nearest caravan or host centre within 26 px, falling through to the ground pick when none. With the street view on, two or more shown ones within 22 px offer a choice in the existing inspector sheet, nearest first (hook H13); building picks keep the sim's 9 m ground radius, at least 22 px wherever facade detail draws (about 39 px at R 180 on a 390x664 phone). Camera gestures are the sim's own, with its hint per pointer type (the touch line of the help panel, quoted in full below this table). No street function is keyboard-only; the street rows sit in the existing layers menu, at least 44 CSS px tall on a coarse pointer, never floating. |
| Phone counts for every view | The nine views SV1 to SV9 are counted at 390x664, device scale factor 3, pixel ratio 1.6, with `?dc=phone` (`--phone all`, `--class phone`; part 8). |
| Resident caps | Every class keeps resident bytes at or under 96000000 (the phone ceiling). A full cache keeps coarser quads drawn and never leaves a hole. |
| Overlays on phones | The herald's tidings sit under the chronicle head, or in the ledger's World tab on the phone class; the pick choice uses the inspector sheet. The street adds no floating panel and no sheet of its own, so no street sheet covers more than half the screen. |
| Code weight | The block gzips (level 9) to at most 32768 bytes; street data is made from the seed, never shipped. |
| Device runs | Owner-run, never in the sandbox. Desktop: at least 42 fps with `degradeStep` 0 over a 60 s descent (`node tools/street-probe.js --device`, filed as `docs/street/device/<date>.json`); the precondition for the desktop default flip. Phone: a real phone runs `ANNALS.deviceReport()` over a 5-minute descent and idle, median at least 27 fps at the 30 fps cap with `degradeStep` never past 2, filed as `docs/street/device-phone/<date>.json` and never under `docs/street/device/`; the precondition for the phone flip only, so desktops may flip first. The owner flips the street default only after the street review (POLISH item Street 4) finds nothing open and the device run of that class is filed. |

The touch hint the sim already shows, unchanged by the street view:

index.html :: by touch: one finger orbits · pinch zooms · two fingers pan · tap inspects · double-tap travels

## 12. Prerequisites (`/prerequisites`)

Data and decisions the build needs that are still open; each blocks the slice named.

| item | blocks | POLISH item |
|---|---|---|
| Lenient start: docs/filigree/gates/3-build.json shows a full, unforced pass, the Filigree 3 box is checked, and no Filigree 3 stuck unit, Filigree 4 punch or Filigree data item is open | S0 | Filigree 3 · Implementation → the table map (USER REQUEST, MULTI-RUN) |
| Stable street ids (buildings, gates, agents and routes carry no id field): b.xz = Math.round(b.x)+','+Math.round(b.z); a.key = route.key+'\|'+Math.floor(a.departDay)+'\|'+GOODS.indexOf(a.good); route.key = the W.routes key i+'>'+j; s.idx = the index in W.settlements; built with the slice S0 hooks H01 and H02 | S1 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| Marble-pale palette value for the stone tier inside Epēshu (proposed 0xdcd7ca, 0xd3cfc4, 0xe4ddcd; owner to confirm) | S2 | Street data (S3) — Marble-pale palette value for ST12 |
| Landmark placement: the sim's temple piece stands inland, 262.1 m from the Wood Quay label; the Blue Temple of Thobrauk facade goes on Wood Quay's northern edge as render-only geometry placed by street code (proposed centre: Epēshu + (-95, -166)) | S2 | Street data (S3) — Blue Temple site at the northern edge of Wood Quay |
| Caravan queue presentation constants s0 2 m, T 4, v0 1.2 m/s and the nominal pace 1.0 (owner to confirm) | S3 | Street data (S3) — Caravan queue presentation constants s0, T, v0 and nominal v |
| SV2 dark-hour view: the frozen tod 0.7195 fits the day-120 formula but draws darkHour 0.411 at clock day 194.4 (overlap 0.687 to 0.717); a central ruling and a re-freeze of the view | S3 | Street data (S3) — SV2 dark tod against the drawn dark hour |
| Canon: do the gates shut at the dark hour? An owner veto sets the STREET constant gatesShutAtDarkHour false and the leaves stay open | S3 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| Hash parser fix: seed anchored at both parse sites, all seven #s= writers keep the other params (slice S0 hooks H03, H04, H05, H06, H11, H12); the precondition for reading notices= | S4 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |
| Ladder pin inside the sim closure, holding LAD.step, DEV.seen and degradeStep together through a forge (slice S0 hooks H07 and H10 and ANNALS.street.pinDegrade), for the shadows-row checks | S4 | Street 3 · Implementation → the street view (USER REQUEST, MULTI-RUN) |

Two items the bible lists for S4 block no slice and are not in `/prerequisites`:

- **The R13 fog function** in the atlas /* FILIGREE */ block (filigree unit U22). S4 goes ahead with `fog.source`
  `"absent"`, draws no fog and records the gap (part 6, ruling ST11). Once the function exists, a later fog unit,
  queued after S4, copies it; that unit alone waits on it.
- **The R12 tidings sample.** The committed sample is `docs/street/fixtures/tidings.json` (part 7): frozen, seed
  `epeshu`, sim day 120, one shut way and one muster day. S4 draws from it and waits on no atlas edit (ST1). An
  atlas-side snapshot and its generator, if they land, are read through the contract form and block nothing.

### Amendments to the bible

The spec departs from the street bible (sha256 above) in these places; the bible text is to be read as amended here.

| bible | was | amended to |
|---|---|---|
| SB-12 and its Keys table | `day` is `Math.floor(W.clock.day)` for the daily classes `crowd`, `caravan_near`, `caravan_halt` dwell and `cloud_deck` | `day` is `Math.floor(W.clock.day)` for `crowd` and `cloud_deck`; `Math.floor(a.departDay)` for `caravan_near` (the clock day the caravan set out, stable through the ambush's half-day step back); `Math.floor(t_in)` for the `caravan_halt` dwell (the clock day the caravan reaches the halt); the halt props share the dwell's record and read it at `Math.floor(W.clock.day)`, the record of that day's arrivals; `0` for static near detail as before |
| SB-32 | no sample is committed, so `shut_way` and `muster_day` have nothing to draw until the sample and its generator exist | the committed sample is `docs/street/fixtures/tidings.json` (frozen, hand-set, no generator needed); `shut_way` and `muster_day` draw from it in S4 |
| Prerequisites table, R13 and R12 rows | both block S4 | neither blocks a slice: the fog waits only for a later fog unit, and the tidings sample is committed |

Rules of this part: SS-170 to SS-172 (full text under "Rules").

## Rules

Stable ids; each rule names the bible rules it carries.

- **SS-01** Radius tiers are T0 [9, 40), T1 [40, 150), T2 [150, 700), T3 [700, 2400), T4 [2400, 11001) of R = CAM.radius in metres; a view's tier is the band with R_min <= R < R_max. (traces SB-01)
- **SS-02** Each street tier T0, T1, T2 owns one hand-rolled hysteresis pair on CAM.radius: T0 in 40 / out 48, T1 in 150 / out 180, T2 in 700 / out 840. A pair becomes held below in_R and released above out_R and keeps its state between them; THREE.LOD is never used. (traces SB-05, SB-02)
- **SS-03** A street class rides the pair of its farthest tier (T1: street_ground, facade_detail, marble_facade, crowd, town_gate, ford_stones, caravan_halt; T2: street_quad, landmark_facade, cloud_deck, fog_wash, shut_way, muster_day); the T0 pair admits only the T0 quad level. in_R equals the band's far edge, so a class is present across its whole band and fades in only inside it. (traces SB-02, SB-03)
- **SS-04** Far ceiling: nothing street-made is visible while CAM.radius >= 2200; crossing 2200 outward hides it all that frame with no ease and drops its queued jobs, so T3 and T4 views count exactly as with the street view off. (traces SB-04)
- **SS-05** Pair flags, quad levels and fade ages are ST state, presentation only; a settlement rebuild never resets them (it only invalidates that settlement's street quads), a reforge clears them. (traces SB-05, SB-11)
- **SS-06** Quads split by screen-space error: sse_px = geomErr * H / (2 * d * tan(fov/2)), H = innerHeight in CSS pixels (never device pixels), fov = camera.fov, d = eye distance to the nearest point of the quad's bounds; split when sse_px > 16 and the finer pair is held, merge when sse_px < 12.8 or the finer pair is released. (traces SB-06)
- **SS-07** Level errors are authored constants: T0 0.25 m (leaf), T1 0.9 m, T2 3.4 m, T3 15.8 m (the settlement high mesh as the root), T4 41.5 m (the existing swap as an error, never driven by street code). (traces SB-06)
- **SS-08** The quad that holds CAM.focus is always refined to the finest level whose pair is held, whatever its sse_px or the device class. (traces SB-02, SB-46)
- **SS-09** Device classes never move a band, a pair, the 16 px target or a level error; they may only scale the split distance of quads other than the focus quad. (traces SB-46, SB-06)
- **SS-10** Every arrival eases in over 200 ms of ST.t (R6 bound 250 ms), from fade value 0 on the frame its mesh is first submitted, adding each frame's dt, min(1, age/0.2) snapped to 1 within 1e-6 s; the age comes from tick's dt only. (traces SB-03, SB-13)
- **SS-11** The fade is a screen-door dither: its own material chained after the world patch, its own program cache key, a per-material uFade uniform, a fixed 4x4 ordered matrix on gl_FragCoord; never alpha blending, never noise. (traces SB-03, SB-13)
- **SS-12** A split or merge cross-fades on complementary patterns (incoming keeps b < uFade, outgoing keeps b >= uFade); the parent hides when the ease ends. A released pair eases out over 200 ms below 2200 and is then hidden and handed to eviction. (traces SB-03, SB-05)
- **SS-13** A fading mesh casts no shadow until its fade value reaches 1 and stops casting when its ease-out starts. (traces SB-03)
- **SS-14** A street-made name eases over 0.2 s in its own label class and starts only when its own ink reaches 1; the shipped label ease is untouched. (traces SB-03)
- **SS-15** The bands, pairs, levels and fade are the same for every settlement on every seed; nothing here is specific to Epēshu. (traces SB-23)
- **SS-16** Nothing here draws a random number or reads a wall-clock timer, writes only street mesh visibility, uniforms and castShadow, and adds no sim state. (traces SB-12, SB-13, SB-14)
- **SS-17** No Workers: one time-sliced queue on the main thread, advanced once per drawn frame from tick after updateLOD() and before renderer.render(scene, camera); at most max_jobs_frame quad jobs started or continued a frame (6 desktop and tablet, 3 phone). (traces SB-07)
- **SS-18** Triangle cap: the triangles built in one frame never exceed the class's tri_cap_frame (24000 desktop and tablet, 12000 phone); a job's exact count comes from a counting pass before any geometry; a job larger than the whole cap is built in whole-piece slices across frames and is not resident until its last slice. (traces SB-07)
- **SS-19** Budgets are counts, never time: the stream reads no clock; per-frame caps depend on the device class only, never on degradeStep or the ladder. (traces SB-13, SB-39)
- **SS-20** Queue order: rebuilt every frame from the wanted set; a half-built job first, then refine excess descending, then quad.id ascending; a job no longer wanted is dropped; a large job is never skipped for a smaller one. (traces SB-06, SB-12)
- **SS-21** Map LRU: residency is one Map keyed by quad.id, touched by delete and set, evicted from the head; resident triangles never exceed /stream/resident_tris (480000) and resident bytes never exceed the class's resident_bytes; room is made before a build, and a build that cannot get room waits. (traces SB-08)
- **SS-22** Eviction disposes: the group leaves the scene, every owned geometry is disposed, every owned InstancedMesh has dispose() called, totals are subtracted; the shared world and road materials are never disposed. (traces SB-08)
- **SS-23** Never undrawn: entries drawn this frame, fallback parents and waiting children are pinned; a parent and its four children swap only whole; when only pinned entries remain, admission stops and the view stays coarse. (traces SB-08)
- **SS-24** Cull by sphere: after camera.updateMatrixWorld(), the stream's own frustum sets each drawn quad group's and each pool's visible from intersectsSphere on its bounding sphere (a pool's sphere encloses all its live instances); the sim's shared frustum is not reused; rocks, sheep and birds are left as the sim draws them. (traces SB-09, SB-48)
- **SS-25** Release: street off, the band's release bound (at the latest R 2200) or a new forge clears the queue, evicts every entry and disposes every pool; no step runs from the release bound outward, so calls, triangles, geometries and scene objects there equal the street-off counts. (traces SB-04, SB-05)
- **SS-26** A town rebuilt: an entry whose remembered meshHi is no longer its settlement's current one is stale, is evicted and its quad requeued; street detail is its own mesh and is never appended into meshHi. (traces SB-11)
- **SS-27** Keyed builds: every choice in a job comes from the cached makeStream(W.seed+':st:'+cls+':'+id+':'+day); a quad built again after eviction yields identical arrays; no builder uses W.rng, archVariant or buildArch with the sim's stream. (traces SB-12, SB-13)
- **SS-28** Hidden and lost: no step runs while the frame loop is parked; resident arrays are kept so a restored context re-uploads them; an entry without arrays is rebuilt from its key; the world and the sim are never regenerated. (traces SB-46)
- **SS-29** Wanted set: refine uses CSS innerHeight, never device pixels; the reach is multiplied by the class's draw_dist_frac; neither the pixel ratio nor the ladder moves the wanted set. (traces SB-06, SB-46)
- **SS-30** Pools: built at full capacity, every slot coloured before count is lowered, instanceColor on every pool drawn with the world material, one pool per prop type; instance_frac lowers only the draw range of the street's own copy, in key order. (traces SB-10, SB-46)
- **SS-31** Counts kept: quads this frame, triangles built this frame, resident triangles and resident bytes are exact integers, a pure function of seed, sim day, camera state and class. (traces SB-39)
- **SS-32** Device classes are the sim's: chosen once by ?dc= or by coarse pointer and a short side at most 600 CSS px; tablet forced only, with desktop settings; host hints move only a phone's starting rung. (traces SB-46)
- **SS-33** Class values: desktop max_jobs_frame and tri_cap_frame equal /stream's; phone at most 3 jobs and half the desktop triangle cap a frame; every class keeps resident_bytes at or under the phone's (96000000); phone counts at 390x664, pixel ratio 1.6, ?dc=phone; the values are proposals until the owner's real-device runs, except the ST8 and ST9 job and triangle bounds. (traces SB-07, SB-39, SB-46)
- **SS-34** Delay, never drop: a class scales instance fraction, draw distance, weather step and build caps; it removes no street class and touches no W.rng, seed or sim state; floors: desktop 42 fps at step 0, phone median 27 fps at its 30 fps cap with degradeStep never past 2. (traces SB-46, SB-39)
- **SS-35** Near facades are street-owned, render-only geometry: never appended into meshHi, never a change to a building record or to sim state. WALL and TOWER pieces get none. Every settlement gets the generic facade detail. (traces SB-11, SB-14, SB-23)
- **SS-36** The facade reads the variant that built the walls, handed to the block at append time. Street code never calls archVariant or buildArch with a W.rng stream. (traces SB-11, SB-13)
- **SS-37** A quad whose settlement enters W.rebuildQueue is stale; its facades are not drawn against a different meshHi; evicted or replaced meshes are disposed. (traces SB-11, SB-08)
- **SS-38** Every choice of facade, marble tone, surface tone and ground colour comes from the class key with day 0, in a fixed draw order, so a rebuild gives identical geometry. (traces SB-12, SB-13)
- **SS-39** facade_detail and street_ground draw in T0 and T1 only; the near ground sheet and the landmark in T0 to T2; nothing in this section draws at R >= 2200. (traces SB-01, SB-02, SB-04)
- **SS-40** Facade detail stays within 360 triangles a building, marble skin within 24, the landmark within 900; over the cap, pieces drop in the fixed order. (traces SB-07, SB-39)
- **SS-41** Marble-pale applies only to tier-3 buildings, other than WALL and TOWER, within s.R of Epēshu's centre on seed epeshu, as a skin in the near mesh; ARCH_CACHE, wallColFor and meshHi keep their colours. (traces SB-33, SB-23)
- **SS-42** The Blue Temple of Thobrauk is the one landmark facade: constant render-only geometry on a built quay platform at Wood Quay's northern edge, on seed epeshu only; the sim's inland temple piece is not moved. (traces SB-34, SB-23)
- **SS-43** Street surface pieces are laid on the triangles the ribbons themselves are made of, with fixed small lifts and a draw-order offset; water, bridge spans and crossing kerbs are skipped. (traces SB-22, SB-40)
- **SS-44** Street ground takes its height from hAt alone, interpolating the 11.72 m grid corners; no new relief anywhere, and nothing beyond the world edge. (traces SB-22)
- **SS-45** Every device class builds the same facade, surface and ground geometry; a class scales reach only and removes nothing. (traces SB-46)
- **SS-46** Near facades, surface and ground use merged meshes only, each on a quad's own instance of the street fade material. Any InstancedMesh later added on MAT.world for these pieces carries instanceColor on every slot. (traces SB-10)
- **SS-47** Every street prop and figure is instanced: one InstancedMesh per prop type for the whole world, never one per quad or per settlement. Sites and wards hold instance records only, and dropping one removes its records and refills the pool. (traces SB-10, SB-08)
- **SS-48** Every pool carries instanceColor, written for every slot up to capacity at creation and before mesh.count is lowered; needsUpdate is set after each write of matrices or colours. Pools use the street's own materials. (traces SB-10, SB-03)
- **SS-49** A pool keeps frustumCulled false and takes its visible flag from Frustum.intersectsSphere on a sphere round its placed instances, after camera.updateMatrixWorld(). A pool with no drawn instance is out of the scene, so at R >= 2200 and with the street view off the scene holds no street pool. (traces SB-09, SB-04)
- **SS-50** A reforge calls dispose() on every pool mesh, geometry and material and empties the layout cache; after a lost WebGL context the pools are rebuilt from their keys. The world is never remade for a prop. (traces SB-08, SB-46)
- **SS-51** Every keyed choice for a prop or figure uses makeStream(W.seed+':st:'+cls+':'+id+':'+day). Each item takes a fixed number of draws in a fixed order and the finished layout is cached per key, so a layout depends on its key and the sim state read, never on frame history. The street block takes no chance from any other source. (traces SB-12, SB-13)
- **SS-52** Crowds are keyed daily as st:crowd:s.idx:day, where s.idx is the settlement's index in W.settlements and day is Math.floor(W.clock.day). No market day is named. (traces SB-35, SB-12)
- **SS-53** Every settlement has clamp(round(s.pop * 0.03), 6, 96) wanted folk in its market quarter. (traces SB-35, SB-23)
- **SS-54** Folk stand only within 0.30 * s.R of the centre, on dry ground, clear of every building record and wall piece, market stall and well; street footprints set whether a figure stands on the ribbon or the ground. A figure whose candidates all fail is left out. (traces SB-35)
- **SS-55** Folk and props take y from hAt and add no relief. Street code writes only its own pool transforms and colours, and no field of W. (traces SB-14, SB-22)
- **SS-56** Folk draw only in T0 and T1, with the street view on and the roads and folk row on; way bars, gate-watch and levy banners draw in T0 to T2; every other pool in T0 and T1. (traces SB-02, SB-29, SB-04)
- **SS-57** A device class scales the drawn count to a prefix of ceil(count * instance_frac) in keyed order and the range to draw_dist_frac * (1.5R + 30); it never removes a class and never alters the simulation or a layout. (traces SB-46)
- **SS-58** Way bars, the gate-watch and levy banners appear only from loaded herald's tidings and are presentation only: caravans still pass a shut way. (traces SB-31, SB-14)
- **SS-59** Caravan tiers are one render-side ladder on the camera radius R (CAM.radius): out, far, mid, near. Each frame the state steps one rung finer while R is below the next finer tier's in_R and one rung coarser while R is above the current tier's out_R (far 1950/2150, mid 330/370, near 150/180), repeating until it holds still; it resets to out on every forge and every context restore and is stepped again in the same frame. All thresholds lie inside the street band (at most 2150), each coarser in_R above the finer out_R. (traces SB-18, SB-05, SB-01)
- **SS-60** Out and far: in out (R above far's out_R, so at every R >= 2200) the street writes no caravan transform and caravans draw exactly as with the street view off; far draws the far marker, the caravan's own mesh swollen by clamp(R/300, 1, 6) on its true place, an impostor of near-constant screen size, with no transform written by the street. (traces SB-04, SB-18)
- **SS-61** Mid: the current mesh, unchanged in shape, pinned to true size (scale 1) on its drawn place with the keep-side offset; the swap from far eases the scale from the marker's to 1 over the street fade (at most 250 ms of ST.t), and back on the way out. (traces SB-18, SB-03)
- **SS-62** Near: individual animals and load from four instanced pools (beast, load, cart, drover), sized for 36 strings, every slot's instanceColor written at creation including spare capacity, on their own faded material with its own program cache key, frustumCulled false and visible from Frustum.intersectsSphere on a pool sphere after camera.updateMatrixWorld(). On entering near the pools ease in over the street fade and the caravan's own mesh is then set to scale 0; on leaving near the mesh returns at once and the pools hide; a string beyond capacity keeps the mid drawing. near.in_R = 150, so every R < 150 is near and the strings cover caravan_near's T0..T1 whole. (traces SB-18, SB-10, SB-09, SB-03, SB-02)
- **SS-63** Tier swaps are render-only like the queue: the ladder decides what is drawn, never where; no sim field reads it; no frozen radius (9, 30, 60, 120, 200, 600, 2300, 11000) lies inside a hysteresis pair. (traces SB-05, SB-14)
- **SS-64** The caravan pass runs every tick after updateAgents and updateArmies and before the rebuild queue and updateCamera. It writes only a.mesh position, rotation.y, scale and visible of caravans plus street-owned meshes; it never writes departDay, route, speed, qty, good, src, dst, robbed, kind, W.clock or any other W field, and never reorders, filters or splices W.agents: it works on sorted copies. (traces SB-14, SB-16)
- **SS-65** Stage 1, holds: d1 = d_true minus the largest lag over the one-lane bridges, fords and toll halts on the route, each lag a closed form of the sim day D and the crossing set: none while D <= t_in, held at eta while t_in < D < r, then min(d_true, eta + 1.5*(D - r)*speed). (traces SB-19, SB-16)
- **SS-66** One-lane bridges and fords are crossed in turn by arrival order from a per-(obstacle, day) set of every live caravan on any route that crosses the span, ordered by t_in, departDay, route key and goods index; releases r_k = max(t_in_k, last_same + (L + gap)/speed, last_other + (2*s0 + span + L)/speed). Turn-taking draws no number from any stream. A bridge is a W.bridges span whose midpoint lies within 7 m of the route; a ford is a route crossing of a W.rivers polyline more than 7 m from every bridge span. (traces SB-19)
- **SS-67** Toll halts stand where a route first crosses its walled destination's circuit s.wall, holding the front 12 m short of it; the halt's day schedule is makeStream(W.seed+':st:caravan_halt:'+route.key+':'+day) with day = Math.floor(t_in), two draws cached per key: manned when u0 < 0.6, with a dwell of 0.04 + 0.08*u1 sim days, else 0; release r_k = max(t_in_k + dwell_k, r_(k-1) + (L + gap)/speed). (traces SB-19, SB-12)
- **SS-68** Stage 2, one line at a crossing: per bridge or ford, per side and in release order, a follower's distance before the hold point is pushed back to at least its predecessor's plus L + gap, with weight 1 from 150 m before the hold point until its rear clears the span and fading to 0 over 40 m beyond either bound; d2 is the smallest of d1 and every span's pushed distance. (traces SB-19, SB-17)
- **SS-69** Stage 3, the route queue: per route a sorted copy (departDay, then goods index, then W.agents index); d_vis[0] = d2[0], d_vis[k] = min(d2[k], d_vis[k-1] - (L + gap)) with L = 10.13 m; away from crossings this is the bible's closed form exactly. (traces SB-16)
- **SS-70** The gap is the equilibrium gap of the intelligent driver model, s_e(v) = (s0 + vT)/sqrt(1 - (v/v0)^4) at s0 = 2 m, T = 4 s, v0 = 1.2 m/s and the nominal pace v = 1.0 m/s: 8.3386 m, 18.4686 m centre to centre, one constant per queue. The model is never integrated per frame, the sim's 300 m a sim day is never fed in as v, and its noisy acceleration is never used; a.speed only turns metres into sim days. (traces SB-17)
- **SS-71** Every stage only lowers a distance, so d_vis <= d_true, the drawn order on a route is departure order and the drawn arc clearance on a route is at least gap (so at least s0). A caravan whose drawn distance is below 0 is hidden by scale 0 at its route start and stays pickable there. (traces SB-16)
- **SS-72** The offset is shown only in caravan_near's bands: drawn distance = d_true - w(R)*(d_true - d_vis), w(R) = 1 - smooth((R - 125)/25), a pure function of the current R; from R 150 outward caravans stand on their true places in every tier. (traces SB-18, SB-16)
- **SS-73** Keep-side: caravans keep 1.2 m to the side n = (-tz, tx)/|t| of their heading, weighted by 1 - smooth((R - 300)/60) and eased to 0 over the 8 m before and after every bridge or ford span, so the two directions pass side by side and one-lane spans are crossed on the centre line; the offset is a mesh transform only. (traces SB-19, SB-14)
- **SS-74** Placement: p = routePos(route, drawn distance); position = p plus the keep-side offset; y = roadY(x, z) + 0.12 + sin(drawn distance*0.9)*0.05; rotation.y = atan2(p.tx, p.tz); near beasts bob by the same term with phase 2.1 per slot; nothing in placement reads ST.t. (traces SB-16, SB-14)
- **SS-75** No queue data survives a frame: sets, releases and distances are recomputed each tick from W.agents and W.clock.day; only pure geometry (route spans, route keys) is memoised per route object and the W.bridges, W.rivers and s.wall objects, and dropping the memo at any frame changes no drawn place. (traces SB-14, SB-16)
- **SS-76** The debug API's queueHash() is the block's own 32-bit FNV-1a digest over every caravan sorted by a.key (its key, d_vis rounded to 0.01 m and whether it is shown), taken before the R weight; no stage reads dt, so it is the same at any frame rate and after any partition of whole sim days. (traces SB-15, SB-16)
- **SS-77** Near-string looks: makeStream(W.seed+':st:caravan_near:'+a.key+':'+day) with a.key = route.key + '|' + Math.floor(a.departDay) + '|' + goods index, route.key = si+'>'+di from W.settlements indices, and day = Math.floor(a.departDay), the clock day the caravan set out; string kind (pack, or cart with probability 0.25), hide tint, tunic and cloth dye are drawn once and cached per key, and dropped when the caravan leaves W.agents. A string keeps the mesh footprint (z -4.6 to 5.53). (traces SB-12, SB-13)
- **SS-78** Accepted differences: a leader's removal on arrival moves its followers forward at once; a lagging drawn caravan may show ambush dust ahead of itself or vanish short of its destination; caravans of different routes on one stretch the same way are spaced only at crossings, and keep separate toll-halt lines; on bends the chord gap can fall below the arc gap. (traces SB-19, SB-16)
- **SS-79** Rows and devices: the roads and folk row hides caravan meshes and pools only while the ladder is far, mid or near, never in out, so nothing differs at R >= 2200; device classes never move caravan or gate thresholds and never thin strings; from degradeStep 2 the near pools stop casting shadows, a scale and never a removal. (traces SB-29, SB-46, SB-04)
- **SS-80** The simDays(400) fingerprint is identical with the street view on, off and never loaded: nothing here writes sim state, and ships and hosts are not queued. (traces SB-15, SB-14)
- **SS-81** Gates run on the render clock (/gates/clock render): the gate pass runs directly after updateSkyAndLight in the same tick and recomputes the drawn dark hour exactly as smooth((_sunDir.dot(_tamarDir) - 0.955)/(0.985 - 0.955)) * clamp01(Math.asin(_sunDir.y)*6); it never derives it from W.clock.day and never reads W.eclipseUntil. (traces SB-20, SB-42, SB-41)
- **SS-82** Leaf swing is a closed form of the drawn dark hour: shut fraction f = smooth((darkHour - 0.3)/0.2), leaf yaw = (1 - f)*90 degrees inward from the wall line, so the leaves are shut exactly while the drawn dark hour is >= 0.5 and fully open at or below 0.3; leaves write only their own transforms and never hold a caravan. (traces SB-20)
- **SS-83** Gatehouse: one per gate edge (the s.wall edge whose midpoint bearing is nearest an s.gates bearing, ties to the lower edge index), centred on the edge midpoint and slid along the edge, if needed, until its 14 m width (two 3 m piers, an 8 m passage, two 4 m leaves) stands at least 4 m clear of every route crossing the edge; with no clear place it stands with leaves open; it brings its own frame; no randomness. (traces SB-21, SB-20)
- **SS-84** Gate lamps (two a gate, one on each pier) glow by max(darkHour, SH.uNightG.value) times 0.9 + 0.1*sin(7*ST.t + 2.4*k) for gate k, written into instance colours on a street-owned unlit material; windows stay as they are. (traces SB-20, SB-13)
- **SS-85** The player text is exactly 'the gates shut at the dark hour'. Canon is unconfirmed: one STREET constant gatesShutAtDarkHour (default true), set false by an owner veto, keeps the leaves open and changes nothing else. (traces SB-20, SB-36)
- **SS-86** Presence and cost: gates draw only in T0..T1 with the street view on, arriving and leaving by the T1 pair of the street tier hysteresis and easing in over the street fade, from three instanced pools (piers, leaves, lamps) holding the gates of settlements within 2*s.R + 300 m of the camera target, culled by pool sphere, at most 192 triangles a gate, the eight gate sites nearest the focus at once; the near caravan pools cost at most four calls and 30,240 triangles. (traces SB-02, SB-04, SB-39, SB-10, SB-09)
- **SS-87** The cloud deck and its shadows are keyed render only: each cell draws from makeStream(W.seed+':st:cloud_deck:'+cell.idx+':'+day) with day = Math.floor(W.clock.day), cached per key; drift comes from ST.t and the sim wind angle. (traces SB-24, SB-12, SB-13)
- **SS-88** The deck and its ground shadows draw only while W.weather.state is overcast, rain or storm; the STREET block reads the weather and the day and never writes W.weather, W.clock or any other sim field. (traces SB-24, SB-14, SB-15)
- **SS-89** The deck draws only with the street view on, the clouds row on and the tier T0, T1 or T2; nothing of it shows at R >= 2200. (traces SB-01, SB-02, SB-04, SB-29)
- **SS-90** The deck eases in over the street fade (0.2 s of ST.t), a change of day or state crosses over in 0.2 s (0.1 s out, then 0.1 s in), and one take-up starts no sooner than 2 s of ST.t after the last. (traces SB-03, SB-24)
- **SS-91** The puffs are one instanced mesh on a street material, culled by setting visible; the cloud shadows are a shader term installed on MAT.world and MAT.road from inside the STREET block, as the one change street code makes to those two materials, with its own program cache key and zero strength whenever the deck is not drawn. (traces SB-09, SB-24, SB-45)
- **SS-92** Device classes scale the grid by draw_dist_frac and the slots of each cell by instance_frac, degradeStep >= 1 halves the kept slots, and nothing removes the deck. (traces SB-46)
- **SS-93** The shadows row drives shadowsOn, defaults on, and leaves shadows as today while the street view is off. (traces SB-27, SB-29)
- **SS-94** While degradeStep >= 3 the shadows row is disabled and reads "held off for speed", re-read live, and keeps its stored choice. (traces SB-27)
- **SS-95** The weather row has the steps 1, 0.75, 0.5 and 0.25 and changes only the draw range of the 1500 precipitation points (1500, 1125, 750, 375), with no new random numbers. (traces SB-26)
- **SS-96** The default weather step follows the device class and drops one step at degradeStep >= 2; a step chosen by the player is never changed. (traces SB-26, SB-46)
- **SS-97** The full precipitation count is drawn when the street view is off or the tier is T3 or T4. (traces SB-04, SB-26)
- **SS-98** Roof masks are not built; this is a recorded gap. (traces SB-26)
- **SS-99** The fog source is absent: the STREET block draws no fog and adds no W.weather fog state until the atlas function exists, then copies it and its helpers byte for byte into the STREET namespace; the existing distance fog is untouched. (traces SB-25)
- **SS-100** Layer rows are one master row 'street' (default off) and sub-rows 'roads and folk', 'clouds', 'weather', 'shadows'; no new keys, and the keydown handler is byte-identical. (traces SB-29)
- **SS-101** The rows are built in #ovMenu outside #overlayRow, styled for both menu layouts, at least 44 CSS px tall on a coarse pointer, never floating. (traces SB-29)
- **SS-102** With street off the sub-rows are disabled, no new class draws and every existing class draws as today. (traces SB-29, SB-15, SB-04)
- **SS-103** 'roads and folk' off omits crowds and caravan strings, hides caravan, ship and host meshes by scale 0 and the flocks by visible=false, writes mesh transforms only, and adds no skip to the pick loop: a hidden mesh stays where the sim posed it and can still be picked there. (traces SB-29, SB-14)
- **SS-104** The weather row has four steps (full, three-quarters, half, quarter) that set only the draw range of the 1500 points, starts at the device class's step, drops one step from that default at degradeStep >= 2 unless the player chose a step, and applies only with street on while the T2 presence pair holds (in below R 700, out above R 840). (traces SB-26, SB-46, SB-04)
- **SS-105** The shadows row writes shadowsOn, defaults on, and is disabled reading 'held off for speed' while degradeStep >= 3, re-read live. (traces SB-27)
- **SS-106** Both seed parse sites anchor to (?:^#|&)s=, and existing links parse as before. (traces SB-30)
- **SS-107** All seven #s= writers keep every other hash param: boot and the copied link through STREET.hashFor (hooks H12, H03), the other five through the forge hook H06, which puts back any kept param before the forge's first await. (traces SB-30)
- **SS-108** 'street' is the only new hash param, on only for street=1, read at boot and on every hashchange. (traces SB-30, SB-29)
- **SS-109** notices= is read only after the anchored parser is in place. (traces SB-30, SB-31)
- **SS-110** shut_way and muster_day draw only from a tidings snapshot, in the annals-notices/1 form or the committed sample form, never from sim state. (traces SB-31, SB-32)
- **SS-111** A snapshot is at most 256 KB and 200 entries, each checked alone, strings set through textContent, nothing written to the console. (traces SB-31)
- **SS-112** The sim keeps the last snapshot that passed; a kept one reads 'last cried, <n> A.B.' from its own cried_ab, is never shown as current, and no date comes from the device clock; with none the line reads 'No tidings have been cried.'. (traces SB-31, SB-13)
- **SS-113** With street off and no notices param nothing about tidings is read, fetched or shown. (traces SB-31, SB-15)
- **SS-114** Tidings draw only in the Epēshu window, snapped to a sim gate, bridge, ford, road or settlement; another world lists them and draws nothing. (traces SB-31, SB-23)
- **SS-115** Tidings props are presentation only: caravans still pass, the way stays clear, and no W field is written. (traces SB-31, SB-14)
- **SS-116** Player text says 'the herald's tidings', 'shut ways' and 'muster days'; the tidings block sits under the chronicle head, or in the ledger's World tab on the phone class, never in a new floating panel. (traces SB-36, SB-31, SB-46)
- **SS-117** In every view, with the street on, calls, tris and objects stay at or below the view's figure in /caps, which is its street-off figure plus the tier allowance (T0, T1: 24, 300000, 40; T2: 16, 200000, 24; T3, T4: none). (traces SB-39)
- **SS-118** In SV5 and SV9 the on run equals the off run in calls, tris, geoms, textures and objects, and quads_per_frame, built_tris_per_frame and resident_tris are 0. (traces SB-04, SB-05, SB-39)
- **SS-119** No tick runs more than 6 quad jobs on the desktop class or 3 on the phone class, nor builds more triangles than the class's per-frame cap; no single quad exceeds that cap. (traces SB-07, SB-46)
- **SS-120** The quad cache holds no more than the view's resident_tris figure after a cold settle, and never more than /stream/resident_tris. (traces SB-08, SB-39)
- **SS-121** Cached quads that are not wanted are detached from the scene; far off, the street holds no scene object at all. (traces SB-04, SB-08, SB-39)
- **SS-122** Caps are counts under the virtual clock, main pass only; shadow casters are counted apart. Frame rate is measured only on real devices and is no part of /caps. (traces SB-28, SB-39)
- **SS-123** The phone class is counted for all nine views at 390x664 with ?dc=phone, within its own class caps and the same tier allowance over its own street-off run. (traces SB-46, SB-39)
- **SS-124** ANNALS.street has exactly on, set, stats, settledHash, queueHash, parseHash and pinDegrade; none writes sim state or draws from the seeded streams. (traces SB-14, SB-13, SB-45)
- **SS-125** stats().pending reaches 0 only when every wanted job is built and every ink has finished easing. (traces SB-03, SB-07)
- **SS-126** settledHash and queueHash give one string for one seed, day and camera at 30 and at 60 frames a second. (traces SB-12, SB-13, SB-16)
- **SS-127** pinDegrade holds the ladder step, the last step seen and degradeStep together until freed. (traces SB-28, SB-27)
- **SS-128** The measuring tool only gains flags and values; old flags, fields and exit codes keep their meaning, and the street never changes the keys of ANNALS.stats(). (traces SB-15, SB-39)
- **SS-129** Every street value is keyed-hash (the key idiom) or sim-read-only (read, never written, from sim or render state); the street adds no sim state, writes no W field and keeps all its own state inside the STREET closure. (traces SB-12, SB-14, SB-15, SB-46)
- **SS-130** The block holds exactly one makeStream call, makeStream(W.seed+':st:'+cls+':'+id+':'+day), inside one record helper; cls is the bible class id, id a colon-free string stable for the life of the world (b.xz, s.idx, a.key, route.key, quad.id, cell.idx as the bible fixes them), and day is 0 for static near detail, Math.floor(W.clock.day) for crowd and cloud_deck, Math.floor(a.departDay) for caravan_near and Math.floor(t_in) for the caravan_halt dwell; the halt props read the same caravan_halt record at day = Math.floor(W.clock.day), the record of that day's arrivals (SB-12 as amended in part 12). (traces SB-12)
- **SS-131** The key cache holds derived records, never a half-drawn stream: a miss draws the whole record from a fresh stream in a fixed code order and drops the stream; records are evicted with their quad and cleared at a forge, so a rebuild after eviction or a lost GL context is identical to the first build. (traces SB-12, SB-08, SB-11)
- **SS-132** ST.t += dt, the first statement of STREET.frame, is the only street clock; a drawn position is a pure function of keys, sim-read state, ST.t and the camera; the caravan queue keeps no value across frames and the following-gap model enters only through its equilibrium gap, never integrated per frame. (traces SB-13, SB-16, SB-17, SB-42)
- **SS-133** The block never contains a name in /determinism/forbidden, and a hook line never holds one more often than the line it replaces. (traces SB-13, SB-41, SB-07, SB-17, SB-20, SB-25, SB-33)
- **SS-134** Street writes are only those listed under Writes: its own objects, transforms and visible flags of agent and host meshes in the queue pass, the draw range of the existing rain points, shadowsOn, the location hash through replaceState, the ladder pin through ladderForce, and camera.updateMatrixWorld(); W.agents is never reordered, filtered or spliced; MAT.world and MAT.road get no fade uniform and no dither; their one change is the cloud-shadow wrapper of part 6; the flocks' W.sheepMesh.visible is written only while the roads-and-folk row is off; the inspector is touched only through showInspector when a tap offers a choice. (traces SB-14, SB-16, SB-26, SB-27, SB-03, SB-28)
- **SS-135** Town gate leaves read the dark hour recomputed inside STREET.frame from the same frame’s _sunDir and _tamarDir with the sim’s own formula; never from W.clock.day and never from the omen eclipse. (traces SB-20, SB-42)
- **SS-136** The simDays(400) fingerprint (its sha256 field) is identical with the street view on, off and never loaded, on epeshu and tamar1374, under ?dc=desktop and ?dc=phone and across a lost and restored GL context, run at speed 0 from a fixed start day with integer chunks or cumulative targets. (traces SB-15, SB-46)
- **SS-137** One /* STREET */ ... /* /STREET */ block sits directly above // ---------- boot ----------, inside the sim closure, with const STREET its only top-level binding; evaluating it builds no GPU resource. (traces SB-45, SB-28)
- **SS-138** Exactly the thirteen declared hook lines carry /*ST-HOOK*/ and they land with the block skeleton in the first slice; a replacing hook swaps one whole line and keeps its indentation; an inserting hook goes on the line directly below the one line holding its anchor. (traces SB-45)
- **SS-139** Both seed parse sites use (?:^#|&)s=; every #s= writer keeps the other params (boot and the copy link in place, the five writers that forge at once through the forge hook); a hash change that leaves the seed and goto alone does not fly the camera again. (traces SB-30, SB-29)
- **SS-140** The forge hook runs before the forging guard: it restores kept params when there are any (and writes nothing when there are none), and releases street resources, InstancedMesh.dispose() included, only when no forge is already running. (traces SB-30, SB-08)
- **SS-141** The capture hooks record each building’s variant reference and placement under b.xz at append time, draw no randomness and write nothing on the building or the variant; a rebuilt settlement starts a fresh capture map and its near meshes go stale. (traces SB-11, SB-12, SB-33)
- **SS-142** The agents hook runs after updateAgents() and updateArmies() and before updateCamera; the frame hook runs after updateCamera, updateSkyAndLight and updateLOD and before updateLabels and renderer.render, and calls camera.updateMatrixWorld() before any frustum work. (traces SB-16, SB-09, SB-20)
- **SS-143** pinDegrade(n) holds LAD.step, DEV.seen and degradeStep together through ladderForce, keeps them through the ladder’s own steps and through a forge, and pinDegrade(null) frees them; with no pin both ladder hooks behave exactly as the original lines. (traces SB-28, SB-27)
- **SS-144** With the street view never asked for, ANNALS.street is absent, no street mesh, material, texture, pool or record exists, and every hook is the original statement or an immediate return, apart from capture bookkeeping that draws nothing; the master row in the existing layers menu is the one element built before the view is asked for. (traces SB-15, SB-02, SB-04)
- **SS-145** The 97 recorded clock and random debts stay where they are; street code reads none of them and copies none of the unseeded rain, sheep, hearth or lightning patterns. (traces SB-41, SB-48)
- **SS-146** The fourteen static checks print OK after every street change to index.html; the keydown listener stays byte-identical; the atlas, docs/filigree and tools/filigree-* stay untouched. (traces SB-45, SB-29, SB-41)
- **SS-147** The measuring tool tools/street-probe.js gains one value flag, --check <name>, in slice S0. It takes the measurements the name calls for, prints exactly one line to stdout (progress goes to stderr), accepts --cdn-dir and --port beside it, and writes nothing inside the repository. A name whose subject arrives in a later slice is added by the work that adds the subject, and every flag and output field the tool already has keeps its meaning. (traces SB-39, SB-28)
- **SS-148** Every slice S0 to S4 runs the twelve shared checks. S0 adds the hash table; S1 the fade, swap and path checks; S3 the frame-rate, spacing and caravan-tier checks; S4 the cloud, shadows-row, weather-dial, tidings and folk-row checks. A check keeps the same command and expected output in every slice, and S4 runs the checks of all five slices. (traces SB-15, SB-39)
- **SS-149** A check reads only counts, hashes, booleans and static text, taken under the virtual clock at speed 0 on integer or cumulative day targets. No check reads a wall clock, an unseeded number or a frame rate; device frame rates come from the owner-run device pass alone. A stats() count behind a cap key (jobs, built_tris, resident_tris) reads 0 in ANNALS.street.stats() until its part is built, never absent. (traces SB-39, SB-42, SB-13)
- **SS-150** The reference record is docs/street/state/3-build/off-ref.json when that file exists, else docs/street/gates/baseline.json. Fingerprints compare with fingerprint.<seed>.plain through the sha256 field of each run, never with the walk field of the baseline. (traces SB-15, SB-39)
- **SS-151** The 400-day fingerprint of epeshu and tamar1374 is equal with the street view never loaded, off, on, on during the camera walk, and on under the phone class. (traces SB-15, SB-14, SB-46)
- **SS-152** With street=0 the nine views repeat the reference calls, tris, geoms, textures and objects exactly and ANNALS.street holds no object; under the phone class street=0 equals a load without the param; at SV5 and SV9 street=1 equals street=0. (traces SB-04, SB-29, SB-46)
- **SS-153** With street=1 every view stays within /caps/<SVn>/on for every key listed there, and a missing reading counts as over the cap. Under the phone class what the street adds to each view (its phone reading with street=1 minus its phone reading with street=0) stays, for calls and for tris, at or under the smaller of the phone class cap in /device_classes (calls_cap, tris_cap) and the view's tier allowance. (traces SB-39, SB-04, SB-46)
- **SS-154** The STREET block names no clock or unseeded random source and no sim generator, and every line that calls makeStream carries the :st: key on that same line. A missing or doubled block fails both static checks. (traces SB-12, SB-13, SB-41)
- **SS-155** Every instanced mesh on MAT.world or owned by the street view carries instanceColor sized to its capacity, and every slot of a street-owned instanced mesh is written up to that capacity. (traces SB-10)
- **SS-156** Every marked line outside the STREET block is a declared hook at its declared anchor, the keydown handler, the near-plane line and the stats keys stay as they are, the filigree anchors resolve outside the block, and no street marker appears under maps-site, docs/filigree or tools/filigree-*. (traces SB-45, SB-29, SB-40)
- **SS-157** Both seeds load and run with no console or page error, street off and on, desktop and phone; only the aborted font hosts are left out. (traces SB-23, SB-46)
- **SS-158** Both seed parse sites are anchored, every row of /hash/table parses as written, and each of the seven #s= writers keeps street=1. (traces SB-30)
- **SS-159** No class pops in within one virtual step, every ease ends within /fade/ms (at most 250), each tier row swaps once in and once out, the three camera paths hold the build, reuse, return, resident and per-frame budgets of both device classes, and a lost and restored drawing context brings back the same street without remaking the world. (traces SB-03, SB-05, SB-07, SB-08, SB-46)
- **SS-160** Queue positions hash the same at 30 and 60 virtual frames a second, no drawn caravan stands closer than /traffic/s0 to the one ahead or passes its true place, opposite-bound strings never share the SV4 span, and the far, mid and near caravan tiers each swap once in and once out. (traces SB-16, SB-17, SB-18, SB-19)
- **SS-161** Clouds repeat within a sim day, differ the next and follow the weather; the shadows row stops the shadow pass when off and reads held off for speed while degradeStep is 3 or more; the weather dial draws 1500, 1125, 750 and 375 points; the fixture tidings draw one way barrier and one muster, and nothing when not loaded. (traces SB-24, SB-26, SB-27, SB-28, SB-31)
- **SS-162** With the roads and folk row off the caravan, caravan_near, ship, army, sheep_flock and crowd counts and their loads and carts at SV1 and SV4 are 0; with it on those views are within their caps and show folk at SV1 and caravans at SV4; the fingerprint is the reference either way. (traces SB-29, SB-15, SB-14)
- **SS-163** Releases and start: every street run is its own polish run and cuts its own patch release; a docs-only run's changelog line starts 'docs:'; nothing street-made sits unpushed across a table-map release cut. The build begins only when the table-map build record (docs/filigree/gates/3-build.json) shows a full, unforced pass, its POLISH box is checked and no table-map stuck unit, table-map review punch or table-map data item is open; an override beginning 'strict' also needs the latest table-map review record to pass. (traces SB-44)
- **SS-164** Out of scope: export to a virtual tabletop and party presence (no grid, scale or capture spec exists). The battle sheet is a separate owner-gated POLISH item, enabled only when the owner states its scale. (traces SB-38)
- **SS-165** Words: new player-facing words come from the Patrinaic lexicon (reserved canon words excluded) or plain bronze-age English. Attested words a label may use: Heterban (marketplace), Khidi (bridge), Iedban (ford), Sam (cloud), Sambar (mist), Perun (rain cloud), Ietūk (gatekeeper), Khophesh (caravan, file), Lanondas (tidings), Hūzunos (onlookers). Gate, toll, caravan halt and herald stay plain English; nothing is coined; the shipped word 'cog' stays but is not spread. (traces SB-37)
- **SS-166** Naming: each drawn street class carries one canonical source: a keyed-render class its key, a sim-read or seeded-gen class the first sim literal it reads, a tidings class its tidings class; later literals are anchors only. (traces SB-43)
- **SS-167** Water meshes and the sky dome are never frustum-culled and are submitted at every radius; street culling never touches them, and a submitted mesh counts as drawn. (traces SB-47)
- **SS-168** The block's digests (settledHash, queueHash) use its own 32-bit FNV-1a string digest written as 8 hex digits; the block calls no generator or seeding hash of its own (xmur3, sfc32, mulberry32) beyond its one makeStream call. (traces SB-12, SB-41)
- **SS-169** Touch picks: with the street view on, a tap whose nearest caravan or host centre lies within the sim's 26 px and that finds two or more shown ones within 22 px offers a choice of them in the existing inspector sheet, nearest first (hook H13); one or none behaves exactly as the sim's own pick, and with the view off the pick is unchanged. Building picks keep the sim's 9 m ground radius, which is at least 22 px wherever facade detail draws. Street camera gestures are the sim's own, with a hint per pointer type, and no street function is keyboard-only. (traces SB-46)
- **SS-170** Day terms (SB-12 as amended in part 12): day is 0 for street_quad, street_ground, facade_detail, marble_facade and ford_stones; Math.floor(W.clock.day) for crowd and cloud_deck; Math.floor(a.departDay) for caravan_near; Math.floor(t_in) for the caravan_halt dwell; the halt props read the same caravan_halt record at Math.floor(W.clock.day). a.key is route.key+'|'+Math.floor(a.departDay)+'|'+GOODS.indexOf(a.good) wherever it is written. (traces SB-12)
- **SS-171** The committed tidings sample is docs/street/fixtures/tidings.json (SB-32 as amended in part 12): frozen, hand-set, seed epeshu, sim day 120; S4 draws shut_way and muster_day from it with no atlas edit, and an atlas-side snapshot, if one lands, is read through the contract form and blocks no slice. (traces SB-32, SB-31)
- **SS-172** The atlas fog function blocks no slice: S4 ships with fog.source absent, draws no fog and records the gap; a later fog unit, queued after S4, makes the byte-for-byte copy once the function exists. (traces SB-25)

## Renames

Old names that stay quoted for traceability; none of the words on the left reaches player-facing text.

| was (never shown) | becomes (player-facing) | ruling |
|---|---|---|
| coach posts | caravan halts, waystations | R10 |
| artillery hours, live-fire range | muster days | R10 |
| the 1864 sheet | the old survey (Imperial and War era sheets) | R10 |
| closures | shut ways | R10 |
| The Tithe-Yard, The Tithe-Barn (atlas POIs; their "harvest-tithe" description too) | The Tribute-Yard, The Tribute-Barn ("harvest-tribute"), renamed by a table-map unit in the atlas, never by street code | R10 |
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

Code names changed while the parts were joined (no player text): `STREET.noteVariant(b, v)` became `STREET.capture(s, b, v)`; the writer helper `hashWith(s)` became `STREET.hashFor(seed)` with the forge hook H06.

## Provenance

Date 2026-12-30. Names of the source post, its repository and its data sources appear only in this section; the post itself stays the owner's paraphrase.

- Best candidate for the post's project: github.com/jeantimex/tokyo ("Procedural-Tokyo", a three.js driving game), medium
  confidence. It compiles PLATEAU CityGML, the GSI DEM and OpenStreetMap roads and rail into binary 256 m tiles streamed
  around the camera and meshed in Web Workers. This spec borrows only ideas: radius tiers, screen-space error refinement,
  a per-frame build queue with an LRU (as in 3DTilesRendererJS), a cloud deck with ground shadows, a traffic density
  dial (as the roads and folk and weather rows), and a queue gap from movsim's intelligent driver model. FXMaster for
  Foundry VTT and Watabou's city generator were compared for tabletop export, which stays out of scope (ST10).
  BatchedMesh is not used (three.js r128 has none); merged meshes and InstancedMesh pools stand in.
- Inputs: the street bible (sha256 above), the ten part drafts of 2026-12-30 (`docs/street/spec/s01` to `s10`, .md and
  .json), `docs/street/gates/views.json`, `docs/street/gates/baseline.json`, `docs/street/fixtures/tidings.json`, and
  `index.html` sha256 1da69cd70155e3d26c1e610f17586b699fe4467d2520c516c5faa1d53c8a765e.

### Carried from the part drafts

These notes describe the drafts as written, before the joining amendments listed after them (the skeleton and hook count verified here were later amended; see the verification below).

- The queue's gap is the equilibrium of the intelligent driver model as written in movsim traffic-simulation-de
  `js/models.js` (`IDM.prototype.calcAccDet`); `IDM.calcAcc` adds unseeded noise and is not used (q03-c11, q03-c13).
  The constants s0, T, v0 and the nominal pace are presentation choices, not sourced (q03-c17); loaded working donkeys
  walk 0.42 to 0.55 m/s, so v0 1.2 m/s is a free-walk ceiling (q03-c16).
- Hand-rolled hysteresis follows the sim's own settlement hi/lo band; three.js r128 `LOD.addLevel` takes no hysteresis
  (q14-c16 to q14-c18).
- Evidence read: street research q02 (clocks, the dark hour), q03 (caravans and queues), q05 (gates, bridges, routes),
  q14 (instancing, culling, dither, hysteresis), and the street bible of 2026-12-30.
- Bible rules and sections as listed at the top; research claims behind them: q02-c01, q02-c03 to q02-c07, q02-c15,
  q03-c02, q03-c05, q03-c21, q05-c04, q06-c08, q06-c12 to q06-c14, q06-c24, q08-c07, q08-c08, q08-c10 to q08-c20,
  q10-c14, q11-c21, q13-c15 to q13-c17, f11-c01, f11-c03 to f11-c07, q04-c22.
- Verified on 2026-12-30 on a throwaway copy of `index.html` (sha `1da69cd7...`) with the twelve hook lines applied and
  the skeleton block above: thirteen static checks printed OK (ST-K06 and ST-K07 against the unmodified file, ST-K12
  needs git and was not run there), and planted faults (an unseeded call, a `W` write, a `W.agents` sort, a
  `departDay` write, a second stream, a second `ST.t` write, a stray edit outside the block, a tag inside the block)
  were each refused. The street instrument's `simDays(400)` fingerprint gave `b705111e...0828` (epeshu, street view
  never asked for and wanted on) and `4bf38ca4...17e2` (tamar1374), equal to the frozen street-off values, with
  `ANNALS.street` absent while never asked for and no console errors. In a browser the seven hash cases, a hash change
  adding `street=1`, `ANNALS.seed('tamar1374')` from `#s=epeshu&street=1` (leaving `#s=tamar1374&street=1`) and a pin
  of 2 held through that forge behaved as section 3 states.
- The keydown digest is the frozen street-off record's `keydown_sha`.

### Conflicts resolved while joining the parts (bible, rulings and the determinism rule win)

1. Variant capture: one capture call, `STREET.capture(s, b, v)` (hook H02), storing `{t, tier, ry, sc, v}` under `b.xz` in a per-settlement map, replaces the per-record WeakMap call of the facade part; hook H01 starts a fresh map per rebuild.
2. Seed writers: the helper that rewrote all seven writer lines is replaced by the hook design of part 9 (H03 and H12 rewritten through `hashFor`, the other five restored by the forge hook H06), since three writers share one identical line.
3. Picks: the layers part's claim that the pick loop skips agents at scale 0 was dropped (the sim's pick does not); a hidden mesh stays pickable where it stands. The phone criterion for a choice among close picks is met by a new hook H13 instead of a recorded gap, bringing the hooks to thirteen and the hook census check to `OK 13`.
4. Day terms: `caravan_halt` uses the arrival clock day `Math.floor(t_in)`, `caravan_near` the departure clock day `Math.floor(a.departDay)` (stable through an ambush), `crowd` and `cloud_deck` the current `Math.floor(W.clock.day)`; a halt's dwell and props share one record per (route, day) key (draws 1 and 2 dwell, 3 to 8 unused, props after), so the block keeps its single stream call.
5. Ids: `route.key` is the sim's own `W.routes` key `i+'>'+j` (source first), not the smaller index first; the crowd key is `st:crowd:s.idx:day` as the bible writes it; `a.key` keeps the goods index form.
6. Gate lamps: two a gate (one on each pier), matching the pool table; at most 192 triangles a gate instead of 160 with three lamps.
7. Fade material: the facade part's solid mesh on `MAT.world` conflicted with the fade part's own-material dither; every quad mesh and pool draws on its own instance of the street fade material.
8. Cloud shadows against the material ban: the cloud-shadow wrapper on `MAT.world` and `MAT.road` (a must of the bible) is kept as the one permitted change; the determinism part's ban was narrowed to no fade uniform and no dither, and the wrapper added to its writes list.
9. Eases: the cloud deck eases over the street fade (200 ms) and a day crossover takes 0.1 s out and 0.1 s in, inside the 250 ms ruling and equal to `/fade/ms`.
10. Bands: the weather row and the tidings props follow the T2 presence pair (in below 700, out above 840), not a bare R < 700; the weather default drops one step at `degradeStep >= 2` and a player's step is kept (the sky part's rule), replacing the layers part's minimum with a device cap.
11. Caps: built_tris_per_frame is the enforced per-frame cap 24000 (not the 300000 or 200000 outer bound) and resident_tris the binding 480000 (T0, T1) or 400000 (T2) instead of 600000; calls_cap and tris_cap mean what the street adds over the same view's street-off reading on the same class, so the phone caps check compares on minus off with the smaller of the class cap and the tier allowance.
12. Stats keys: `ANNALS.street.stats()` reports `jobs`, `built_tris` and `resident_tris`; the measuring tool turns the per-tick maxima into the cap keys.
13. Debug handle: `ANNALS.street` is assigned on the first ask (the determinism part), not whenever the block is present; `on` is a read-only getter; `set(a, b)` moves the master row when `b` is undefined and returns `stats()`; `parseHash` returns exactly `{seed, goto, street}` with `goto` decoded; `pinDegrade` returns `ANNALS.device()`.
14. Digests: `settledHash` and `queueHash` use the block's own FNV-1a digest, because the static check bans any call of `xmur3`, `sfc32` or `mulberry32` inside the block; `queueHash` rounds d_vis to 0.01 m and includes the shown flag, as the caps part states.
15. Static check commands: `.test(` became `.exec(` (same truth value) and ST-K05 expects `OK 13`; the measuring tool gains the `--check` flag in `/probe/flags_added`.
16. Fog: absent this run (no atlas fog function yet); `mulberry32` stays forbidden in the block until the byte-identical copy lands.
17. Rules added for bible rules no part traced: releases and start (SB-44), the out-of-scope tabletop export (SB-38), lexicon words (SB-37), naming sources (SB-43), always-submitted classes (SB-47), the block's digests (SB-12, SB-41) and touch picks (SB-46).

### Verification of this document (2026-12-30)

- On a throwaway copy of `index.html` with the part-9 skeleton block and the thirteen hook lines applied, the static checks printed: ST-K01 OK; ST-K02 OK; ST-K03 OK; ST-K04 OK; ST-K05 OK 13; ST-K06 OK; ST-K07 OK; ST-K08 OK; ST-K09 OK; ST-K10 OK; ST-K11 OK 3; ST-K12 skipped (git status); ST-K13 OK 1468; ST-K14 OK; street.static_clock 0; street.static_rng 0. ST-K06 and ST-K07 ran against the unmodified file in place of the git base.
- Planted faults were refused: unseeded call (ST-K02) printed "FAIL block names Math.random"; own generator (ST-K03) printed "FAIL own generator"; W write (ST-K04) printed "FAIL write: W.clock.day ="; second ST.t write (ST-K14) printed "FAIL ST.t writes: ST.t += dt | ST.t = 0"; edit outside (ST-K06) printed "FAIL change outside the block and hooks".
- The skeleton, run under stubs, parsed the nine `/hash/table` rows to the expected `{seed, goto, street}`, kept `street=1&notices=u` through a forge from `#s=x`, and `pinDegrade(2)` forced rung 2.
- Every code citation literal was found in `index.html`; every inserted hook anchor occurs on exactly one line; every replaced line occurs once as a whole line.
