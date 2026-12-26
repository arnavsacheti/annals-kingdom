# Anchoring: plan draft, instrument first

Planner angle: **instrument first.** One measuring item comes before any fix. Every later item is defined by the numbers it must hit, and those numbers come out of the tool, not out of the dossier.

Sources, all read at the HEAD export (`/tmp/claude-0/s/848456082722/scratchpad/anchor/head`):
- the dossier `docs/anchor/research-dossier.md` (Executive summary, §5-§8), `docs/anchor/findings.json` and the companion JSONs;
- the digest `docs/research/zoom-anchoring.md`;
- the six owner answers `docs/anchor/owner-answers.json`, plus `docs/mobile/owner-answers.json` (`q1_2026_10_07`: "same zoom everywhere"; `releases`: "keep work on the feature branch");
- `POLISH.md`;
- `docs/mobile/{README.md,units.json,state.json}`, `docs/filigree/{README.md,rulings.json}`, `docs/living/{README.md,rulings.json}`, `docs/living/design/`, `docs/street/README.md`;
- `tools/mobile-capture.js`, `.claude/workflows/mobile-build.js`, `maps-site/index.html`.

Finding ids are `findings.json` ids. **[S]** marks survived (2/2). **[D]** marks disputed (1/2); every target resting on a [D] finding is marked **to re-measure**, and Anchor 1 replaces the dossier figure with a measured one before any accept file uses it.

> **Key distinction, carried by every item.** Registration (where art or geometry sits against the printed coast, rivers, dotted roads and ring-dots) fixes the shift. The medium (raster or vector) does not. A drawn city placed through today's `cityBox` misaligns exactly as the raster does (refs:C9 [S], gap-G7:G7-9 [D], gap-vecbudget:C7 [D]). So the drawn cities come last, and they read the same placement record as the raster.

---

## 1. Summary for the owner

**What you saw.** When the map zooms, things seem to slide. Three separate things cause it.

1. **Fixed placement errors that zoom magnifies.**
   - Many town anchors sit on the first letter of the printed name, not on the ring.
   - Summarch and Hordon use wrong coordinates.
   - The two drawn city charts are set into a fixed-size box instead of being fitted to the printed coast. Epēshu's chart coast is about 8.5 atlas px off the print, which is about 84 screen px at the zoom where the chart fades in.
2. **The camera moving on its own.** After a pan the zoom cap drops, and the map eases out by up to three levels. A pending "arrival" timer also teleports you after you have taken over.
3. **Timing.** Overlays pop and swap mid-flight.

A drawn (vector) city does not fix any of this by itself. Drawn shapes placed the same way land in the same wrong place.

**What this plan does, in order.**

1. **Build the measuring tool first** (Anchor 1). It measures, in fixed numbers and the same way every run:
   - where each town's anchor sits against its printed ring;
   - how far each city picture's coast is from the printed coast;
   - whether the camera moves without being asked;
   - how heavy a drawn city would be on a phone.

   It re-measures every disputed figure in the research, and it produces the **Epēshu scale sheet**: the coast fit (about 0.6x) and the sim fit (about 1.0x), side by side.
2. **Stop the automatic zoom-out** and the other unasked camera moves (Anchor 2). This is your answer 3.
3. **Put towns on their printed rings,** together with Summarch's and Hordon's coordinates (Anchor 3). Tamaron, Sokundo and Kanae wait, as you asked.
4. **You pick Epēshu's scale** from the sheet, anywhere in 0.6-1.0x (Anchor 4o). This is the only new decision this plan asks of you.
5. **Fit Epēshu and Summarch** with one placement record that every part of the city reads (Anchor 4). Seams at the coast are hidden with a clip and a sea fill.
6. **After the table map is built,** move Tamaron, Sokundo and Kanae onto their rings and re-cut the mobile city fingerprint once (Anchor 6). This is your answer 5.
7. **Last, the drawn cities** (Anchor 7t, 7, 8). They take over past the zoom where the picture stops being sharp, and they are the clickable layer.
   - Every generated town gets one, drawn from its own seeded plan, so it is the same town, just crisp.
   - Epēshu and Summarch get one traced from your charts, since there are no generator files (your answer 1).

Each drawn city has its own fingerprint and a phone budget.

**What you will be asked.** Only the Epēshu scale, once the sheet is in front of you. Everything else starts from a default drawn from the evidence, and each default can be overridden.

---

## 2. The build mechanism

### 2.1 Two saved workflows, staged, installed after Mobile 14

The two workflows are `anchor-build` and `anchor-review`. They are written now and staged byte-final under `docs/anchor/design/workflows/anchor-{build,review}.js`, with `docs/anchor/design/DELIVERED.json` (sha256 of each staged file). A central **Anchor 0** step copies them to `.claude/workflows/` only after Mobile 9 and Mobile 14 are checked. This follows the precedent of the living staging (`docs/living/design/workflows/`, `docs/living/design/DELIVERED.json`, POLISH "Living 0 · Install the living workflows (central)").

**Why not reuse `mobile-build` / `mobile-review`:**
- `.claude/workflows/mobile-build.js` hard-codes its inputs. Its units must be a `.json` under `docs/mobile/` (`const UNITS_ABS = relArg('units', 'docs/mobile/units.json'`), and its item names must match `/^(Mobile \d{1,2}b?( \(fix \d{1,2}\))?|Fixture [a-z0-9-]+)$/`.
- Its universal gates assume desktop identity (UG8: "Metrics equal the reference except the unit's declared keys"). Registration intends to change the city band, so every registration unit would have to declare most leaves by hand. That is the "equal except declared" scoring that cost the mobile lane eight runs.
- Editing `mobile-build.js` would change `pipeline_sha` just as much as adding two new files, and it would put a second track's gates into the mobile loop.

**Why not run without a loop:** the fixes are multi-unit, touch `maps-site/index.html`, and need snapshot/restore, a measurer and review lenses. That is the same shape that worked for mobile.

**`anchor-build`** (args `{item, date, mode}`; `mode:'plan'` returns the schedule without writing). It runs the units of one Anchor item from `docs/anchor/units.json`, strictly in order. Per unit:

1. **Preflight and hold.**
   - Units file, `docs/anchor/state.json` and `docs/anchor/owner-answers.json` are read.
   - The loop refuses while a mobile-build, mobile-review, Filigree 3, Street 3, Street 4, a Street punch run or Living 3 is live.
   - Holds are read from `POLISH.md` lines and from the shared capture lock.
2. **Accept file present and red.** `docs/anchor/accept/<unit>.json` must already exist. It is authored **centrally**, never by an in-loop agent.
   - It must lint (`node tools/anchor-measure.js --lint-accept`).
   - Its sha must match `docs/anchor/accept/<unit>.red.json`, a central record that the file was scored against a real capture of the current tree and **failed on exactly its target keys** ("red before").
   - The same record must also show it **passed in rehearsal** ("green in rehearsal") against a throwaway patched copy in a `mktemp -d` tree, or against a synthetic capture for tool units.
   - A unit without both records is refused.
3. **Snapshot.** Whole tree: `maps-site/`, `tools/`, `.claude/`, `server.js`. Done by `tools/anchor-measure.js --snapshot`, which copies the method of `tools/mobile-tree.js` without editing it.
4. **Implement.** The writable set is the unit's files. Then come static gates scored in code:
   - the CLAUDE.md syntax one-liner on both app files;
   - `atlas_fn_sha` of the five pinned functions (`xmur3`, `mulberry32`, `genCityCanvas`, `washMake`, `sampleCityMask`) unchanged, unless the unit declares otherwise;
   - atlas clock tokens by occurrence unchanged (narrow 1, wide 2; `requestIdleCallback` is in the wide pattern);
   - the `.leaflet-pane` list unchanged (no `createPane`);
   - flag-1 literals still found (add, never rename: `function registerCityOverlay`, `function washMake`, `function sampleCityMask`, `function genCityCanvas`, `var Z_STREET=`, `!/^#view=/.test(location.hash)`, …);
   - no `.claude/` path;
   - `node tools/street-drift.js` exits 0.
5. **Measure.** sonnet/low runs `node tools/anchor-measure.js --accept docs/anchor/accept/<unit>.json` (absolute targets), and then `node tools/mobile-capture.js --accept docs/anchor/accept/<unit>-mobile.json --ref final=<mobile final>` for identity. The script scores exit codes and `failing[]`; no model judges a number.
6. **Fix and review.**
   - At most 2 fix rounds, fed the failing keys.
   - Then review lenses: registration truth, camera, determinism and pins, mobile identity, voice (bronze-age Nīmlad, the Kembar; never Christian-medieval words), and cross-track.
   - Refute each blocker/major, fix, re-review; at most 2 cycles.
7. **Restore or record.** On failure, restore from the snapshot. On success, record `docs/anchor/captures/<unit>.json` and `docs/anchor/state.json`.

Agents never run git, never touch port 8544, and never write `.claude/` (the UG11 rule, copied).

**`anchor-review`** (args `{item | lane, date}`). It reviews a lane:
- Anchor 5 reviews the registration lane, Anchor 2-4.
- Anchor 9 reviews the drawn-city lane, Anchor 7t-8.

The mechanical gates fail the review **in code** whatever the votes:
- the full `anchor-measure` baseline re-run, with every target green;
- `geom-shas.json` complete;
- the mobile identity accept green;
- zero page errors.

Then come five blind finder lenses and an opus/high judge. Surviving majors become `Anchor N (fix K)` items directly above the review item.

### 2.2 How it scores: absolute, deterministic, tool-computed

- **Absolute targets only.** Each accept check is `{key, op, value, unit, finding}`, for example `cam.ease_down.dz_max <= 0.001` or `reg.epeshu.coast_rms_atlas_px <= 3.70`. "Equal to the reference" is used only where identity is the point, and then only over **tool-derived regions**:
  - **Atlas identity outside city footprints.** The tool computes the union of every registered footprint (×1.7 for the wash), plus the old and new glyph rectangles of every alias-table move. It compares the atlas only **outside** that union. No unit ever declares a leaf by hand, so no leaf can be missed (the mobile lesson).
- **Geometry, not pixels, wherever possible.** Most numbers are exact arithmetic on positions the app already exposes, and need no screenshot:
  - anchors against rings;
  - art coast against print coast through the live overlay bounds;
  - seam band areas through the applied clip polygon;
  - zoom and cap logs under the virtual clock;
  - drawn-city vertex counts.

  Screenshots are used only for the clip rendering (P14), the fill tone (P16), the swipe evidence (R2) and the owner's scale sheet.
- **Cheap.**
  - The print side is a committed **print model**, rebuilt only when the tile bytes change: `docs/anchor/measure/print-model.json` holds the rings, the print coast polylines per footprint window, road-dot centroids and river pixels near the 18 river towns, keyed by the sha of every z5 tile it read.
  - A full baseline is one tool run, with `--only <probe ids>` for a unit's subset.
  - Timing probes (P10, P11, P17) are recorded under `timing`. They are informational except through the one frozen budget constant they calibrate (§3, Anchor 1 unit 1.5).

---

## 3. The ordered POLISH items

Queue skeleton (detail in each item):

```
Mobile 5-9 (atlas lane, in flight: state.json "item":"Mobile 5", A-U2 and A-U3 passed, A-U4 failed after 4 attempts)
Mobile 10-14 (sim lane)  ->  Mobile 15 (owner-run, skip)  ->  Atlas reduced motion
Anchor 0 (central install) -> Anchor 1 (instrument) -> Anchor 2 (camera) -> Anchor 3 (rings)
  -> Anchor 4o (OWNER checkpoint; the queue takes the next item) -> Anchor 4 (charts registered, once 4o is recorded)
  -> Anchor 5 (registration review)
Filigree 2 ‖ Street 1 -> Street 2 -> Region-chart -> Sim<->atlas continuity -> Census second pass -> Filigree 3 -> Filigree 4
  -> Anchor 6 (trio + the one cityCanvasSha re-cut)
  -> Anchor 7 (drawn towns) -> Anchor 8 (drawn Epēshu, Summarch) -> Anchor 9 (drawn-city review) -> [Anchor 9r owner, optional]
Street 3 -> Street 4 -> Living 0 -> sea mask -> Living 1-4 -> Living 3z/4z
Anchor 7t (tracer: tools + docs only) may run any time after Anchor 1 when no capture holds the lock (it must land before Anchor 8).
```

Filigree 2 (docs-only) and Street 1-2 (sim plus read-only probe) touch no file of this track. They may run in other sessions beside Anchor 1-5, never beside an Anchor capture (shared lock).

**Window B.** If Anchor 4o is unanswered when Filigree 3 reaches the top, Filigree 3 proceeds. Anchor 4 and Anchor 5 then move as a block to directly above Anchor 6 (after Filigree 4). They pay one documented re-freeze of the Filigree 3/4 city-sheet gate shots (dossier §5.7 step 3).

---

### Anchor 0 · Install the anchor workflows (central)

- **Scope.** Copy `docs/anchor/design/workflows/anchor-{build,review}.js` byte for byte to `.claude/workflows/`. The central (owner) session runs it, never a workflow agent. Its own commit, `anchor: install the two anchor workflows (Anchor 0)`.
- **Why.** The repo is frozen for this track until Mobile 14 (any new `.claude/workflows/*.js` changes `pipeline_sha`, which `.claude/workflows/mobile-build.js` reads through `PIPE_RULE`). Staging defers the cost to one point, after the mobile lanes close.
- **Depends on.** Mobile 9 and Mobile 14 checked. No `Mobile 9 (fix K)` / `Mobile 14 (fix K)` open. No mobile-build or mobile-review live. The delivery commit present: `DELIVERED.json` paths hash to their entries.
- **Gates.**
  - sha256 staged = installed = the `DELIVERED.json` entry, for both files;
  - the staged copies removed;
  - every `.claude/workflows/{filigree,street,mobile}-*.js` sha unchanged;
  - `node tools/street-drift.js` exits 0;
  - each anchor job's `mode:'plan'` preview returns `reason:'plan'` (an unmet chain shows `chain_ok:false`, never a throw).
- **UG3 / cityCanvasSha.** None.
  - The `pipeline_sha` change is recorded in the result note.
  - The next mobile-build run (a "Mobile later" item) re-takes its reference through its own rebase trigger.
  - No street baseline exists yet, because Street 1 runs after this step, so the street side costs nothing.
- **Owner gate.** None.
- **Queue.** After Mobile 14 (and Atlas reduced motion); before Filigree 2 and Street 1.

---

### Anchor 1 · The city-band instrument (tool)

The first build item. It adds the city-band measurement that nothing has today:
- `tools/mobile-capture.js` stops its tap views at `['city_z6_15', 'Epēshu', 6.15]` (`const TAP_VIEWS = [`), below the 6.8 overlay fade-in;
- only `R.cityCanvasSha` descends into the city band, and only for the hashed trio.

Anchor 1 then re-measures the disputed numbers before any fix sets a target.

**Scope.** New files only:
- `tools/anchor-measure.js`;
- `docs/anchor/measure/{probes.json,print-model.json,baseline.json,remeasure.json,deferred.json,budget.json,bands.json,geom-shas.json,plan-shas.json,epeshu-scale-options.{json,md}}`;
- `docs/anchor/evidence/epeshu-scale-options.jpg` (≤ 300 KB);
- `docs/anchor/captures/`; shots in git-ignored `docs/anchor/shots/`.

**No app file is edited.** `maps-site/index.html` sha is unchanged.

**How the tool coexists with `tools/mobile-capture.js`.**
- It `require`s the mobile tool's exported `startServer`, `launch`, `resolveCdn`, `openPage`, `PROFILES`, `pngDecode` and `imageDiff` (`module.exports = {tapOutcome, …}`). It uses them read-only and never edits the mobile tool. That is the same pattern POLISH "Atlas reduced motion" uses for its throwaway script.
- It takes the **same lock file** with the same JSON and the same stale-pid rule (`LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')`), so it never runs beside a mobile, filigree or living capture.
- It serves its own static server on a free port, never 8544.
- It writes only under `docs/anchor/`.
- It runs the mobile tool only as a subprocess for identity accepts.

**Profiles.** `desktop` 1366x768@1, `desktop2x` 1440x900@2, `iphone13` 390x664@3, `pixel7` 412x839@2.625, `landscape` where a probe needs it. Virtual clock by default (the mobile tool's `vclockInstall` through `openPage`). Real clock only for `timing`.

**Units** (one POLISH item, run by `anchor-build`, kind `tool`):

1. **Harness and print model.**
   - Page bootstrap and hooks: `window.ATLAS.ready`, `.map`, `.descend`, `.chart`, `.exitChart`, `.fly`, `.cityReg`, `.cityAnchors`, `.registerCityOverlay`, all present at HEAD in `window.ATLAS={map:map,…`. The overlay layer is found through `map.eachLayer`, and bounds are read from the DOM rect of `.leaflet-pCity-pane img` through `containerPointToLatLng`.
   - The print model is built in a blank Chromium page from the z5 tiles: the ring detector (enclosed-component centroid, the method of `anchors-off-print.json`), the print water mask per footprint window, road-dot centroids and river pixels.
   - The art model is built from `maps-site/art/overlay-{Epeshu,Summarch}.jpg`: the coast and land classes with the `three-coasts-epeshu.json` colour rule.
   - `--self-test` runs on synthetic pages.
2. **Camera probes.** P1 (ease-down), P2 (synthetic-to-melded swap), P5 (Hordon/Maeges), P6 (exitChart and enterChart), P7 (mid-fly mask callback), P8 (ensureArrival after input), P9 (#view boot cap), plus the catchment pop and the eager overlay swap.
   - Each is an event log of `getZoom()`, `getMaxZoom()`, `getCenter()`, the `.leaflet-pCity-pane img` count and src, and every `setView`/`setMaxZoom` call (wrapped in-page), on the virtual timeline.
3. **Registration probes.**
   - P4 crossfade residual (geometric chamfer, art→print and print→art, atlas px and screen px at z7.1/7.3/7.5/7.8/cityMaxZ);
   - P13 seam band areas;
   - P15 river crossings (18 river towns: plan pixels at printed river positions, decoded from the plan `data:` URL);
   - P18 crispness (texels per device px from bounds, natural size and DPR);
   - P19 eras (bounds identical under `setEra`);
   - R1 rounding (img rect against `latLngToContainerPoint` of the box corners, at rest and per rAF during `ATLAS.fly`);
   - R2 swipe evidence shots;
   - G0-3: the trio's plan hash under ring centre, ring−(1,0) and ring−(1,1), by setting `ATLAS.cityAnchors[name]` in the page and deleting the `cityReg` entry, so no repo edit is needed;
   - anchor-to-ring distances for all 138 anchors;
   - road-stub miss (`cityReg[k].stubs` against print road dots);
   - P12 retina base dropout (visible tile count at z>10.5).
4. **Seam rendering probes (on throwaway copies in `mktemp -d`).**
   - P14: a percent `clip-path: polygon()` on the Epēshu img at z7.3/z9.885, through button zoom, pinch and `ATLAS.descend('Epēshu')`, with the -webkit-mask fallback.
   - P16: fill tone ΔE against the print sea mean [159,152,117].
   - These are the only screenshot-scored probes.
5. **Budget and geometry harness.**
   - **P11 calibration.** A throwaway Leaflet 1.9.4 CRS.Simple page with one canvas layer in a pane. N vertices merged into at most 30 paths, at N = 1k/3k/8.5k/15k/30k. A `flyTo` from z6 to z9.4 and a scripted pinch at 4x CPU throttle, on the pixel7 and iphone13 profiles and on desktop2x unthrottled; 5 repetitions. Output is **one frozen constant per class**: `V_max_phone` and `V_max_desktop`, the largest N whose p95 per-frame draw is ≤ 8 ms and whose end-of-gesture task is ≤ 50 ms. They go in `budget.json` and are reviewed centrally.
   - **P10/P17.** Generation long tasks and the prototype build time, in timing only.
   - **The geometry recorder, applied from outside.** `page.evaluate` wraps `HTMLCanvasElement.prototype.getContext` so that every 2D context created during a town's generation returns a proxy. The proxy forwards each call unchanged and logs path ops, styles and transforms in canvas px.
     - The tool visits every generated town with `map.setView(anchor, 7, {animate:false})` until its `cityReg` entry is the melded plan.
     - It writes `geom-shas.json`: per town, the sha256 of canonical class-merged geometry quantised to 0.25 canvas px, with text ops excluded, plus features, vertices and merged-path counts.
     - It writes `plan-shas.json`: the sha256 of each town's `data:` URL, the per-town extension of cityCanvasSha. This tells later items exactly which plans a data move changes.
     - **The forwarding must leave the raster byte-identical**, which is checked by `plan-shas` with and without the recorder.
6. **Baseline and re-measure.**
   - Two full runs, `baseline.json` (M0), with every non-`timing` key equal between them.
   - `remeasure.json`: for every disputed figure a later target cites, `{finding, dossier_value, measured, unit, probe, verdict: confirmed|corrected}`.
   - `deferred.json`: probes that cannot run yet (R3 needs `street=1`, built by Street 3/4), and the rule that turns a tripped verdict into an "Anchor later · …" entry directly above Anchor 5 (registration) or Anchor 9 (drawn city).
   - `bands.json` (per city: `z_native`, today's cap, drawn-band top).
   - **The Epēshu scale sheet** (below).
   - Also S13 and S22, as cross-track records: the sim fingerprint under a +20 m `cityLabels` move, run on a `mktemp -d` copy of `index.html` and never written to the repo, and the atlas gate bearings against the sim's `s.entries`.

**The Epēshu scale sheet** (`epeshu-scale-options.{json,md}` + the composite JPEG).
- **The sweep.** Scale s ∈ {0.60, 0.65, …, 1.00}. At each s, the centre (dx, dy) is fitted to the print coast within ±8 atlas px, translation only.
- **Each column shows:**
  - coast chamfer rms / p95 / max in both directions (atlas px, and screen px at z7.3 and at that s's z_native);
  - seam bands before and after clip+fill (atlas px²);
  - the sim's label spread ratio and built-up/sim-disc ratio (the `epeshu-scale-vs-sim.json` method);
  - where the Epēshīn Forum and the harbour mouth land relative to the printed ring;
  - z_native = 4+log2(3072/(52·s)), which is the cap and the drawn-city hand-off;
  - texels per device px at the fly landing on iphone13.
- **Highlighted columns:** the coast fit (dossier: 0.6x+3E, 3.58 rms, gap-coasts:tc-4 [S]) and the sim fit (about 1.0x, gap-G0:G0-15 [D], **to re-measure**).
- **The image** is a composite of three placements (0.6x, 0.8x, 1.0x) × (swipe at z7.3, overlay with the print coast drawn over it at z9).
- The sheet states no preference.

**Why.**
- O3/O4 (nothing measured the share of shift by cause).
- 184 disputed items. The targets below cite these, all **to re-measure**: shift:canon-art-fit-by-box [D], shift:catchment-swap-pop [D], shift:ensurearrival-hijack [D], shift:setminmax-zoom-race [D], shift:view-hash-lossy [D], shift:synthetic-to-melded-swap [D], shift:midfly-mask-callback [D], shift:eager-overlay-swap-on-fly [D], gap-G0:G0-15 [D], gap-G0:G0-18 [D], gap-G8:G8-1/G8-4/G8-9/G8-11 [D], gap-vecbudget:C2/C3/C4 [D], refs:C1 [D], gap-G0:G0-2 [D], own-sim:S13/S22 [D].
- Survived anchors for the method: shift:maxzoom-ease-down [S], gap-coasts:tc-4 [S], gap-G0:G0-1 [S], gap-G0:G0-3 [S], vlod:VL10 [S].

**Depends on.** Anchor 0.

**Gates and absolute targets** (scored by `anchor-build` for a `tool` unit):
- `node tools/anchor-measure.js --self-test` exits 0;
- two baseline runs equal on every non-`timing` key (determinism);
- every probe id in `probes.json` (P0-P19 without P3, R1-R3, S13, S22, G0-3) has a value or a `deferred.json` verdict;
- `geom-shas.json` holds one entry for every generated town (136 at HEAD: 17 towns, 116 villages, 3 ruins, per `generated-plan-vector-budget.json` `population.counts`; about 135), and each entry is equal across all five profiles and both runs;
- `plan-shas.json` is identical with and without the recorder;
- `maps-site/index.html`, every `.claude/workflows/*.js`, `tools/mobile-capture.js` and `docs/mobile/**` are sha-unchanged;
- a run never starts while the lock is held;
- `remeasure.json` covers every [D] figure that §3 cites.

**UG3 / cityCanvasSha.** None. Nothing in the app moves. The recorder is page-side and test-only.

**Owner gate.** None. Its output feeds Anchor 4o.

**Queue.** Directly after Anchor 0.

---

### Anchor 2 · The camera stays where the reader leaves it

**Scope.** `maps-site/index.html` only, lifecycle code (none of it pinned):
- `function worldCityUpdate`, `function nearestCity`, `function flyIntoCity`, `function ensureArrival`, `function exitChart` / `function enterChart`, `function handleHash` (the `#view=` reader and writer).
- One new helper, `capAt(x,y)`, shared by `worldCityUpdate` and every fly entry point.

**Changes.**
1. **Owner answer 3:** the cap is `max(capAt(centre), getZoom())`, so it never drops below the current zoom. That removes the ease-down behind `if(Math.abs(map.getMaxZoom()-allowed)>0.001)map.setMaxZoom(allowed); // Leaflet eases down`.
2. **Catchment hysteresis.** Keep the active city until the centre leaves 4·footR *and* its box is off screen. Switch only to a city nearer by ≥ 1·footR.
3. **A per-descent arrival token.** `ensureArrival` acts only while its token is current and no pointerdown, wheel, key or touch has reached the map since the descent began.
4. **exitChart.** Restore the saved view after the min/max clamps settle (the queued animated `setZoom` race).
5. **#view.** The cap for the first `worldCityUpdate` comes from the requested view. The writer keeps one decimal; the parse accepts both.
6. **Fly clamp.** Every fly target is `min(request, capAt(dest))`. Only fly entry points generate plans.
7. **Overlay continuity.** Keep the departing overlay until z < 6.8 during a fly. No overlay is dropped mid-fly by the async mask callback.

**Why.**
- shift:maxzoom-ease-down [S] (dz up to 3.0);
- shift:catchment-swap-pop [D], shift:ensurearrival-hijack [D], shift:hard-arrival-setview [D], shift:setminmax-zoom-race [D], shift:view-hash-lossy [D], shift:midfly-mask-callback [D], shift:eager-overlay-swap-on-fly [D], all **to re-measure**;
- own-atlas:a3 [D] (no owner today);
- OQ13, settled by owner answer 3.

**Depends on.** Anchor 1 (baseline M0 provides every "before" number).

**Gates and absolute targets** (anchor-measure, desktop and iphone13, virtual clock):
- P1: `cam.ease_down.dz_max` ≤ 0.001 after `panBy([1800,0])` at Kanae, Epēshu, one ruin and one village, and after a drag at z9 from Epēshu to open sea (dossier: about 2.3 and 1.885; **to re-measure** against M0).
- `cam.cap_below_zoom` = 0 events (`getMaxZoom() < getZoom() − 1e-3` after any zoomend/moveend in the scripted suite).
- `cam.overlay_pop_onscreen` = 0 frames in which an overlay whose box is ≥ 25 % on screen loses > 0.25 opacity in one frame.
- P8: `cam.jump_after_input` = 0 zoom or centre changes from timers after a synthetic drag at t=300 ms (dossier about 4.7 levels; **to re-measure**).
- P6: `cam.exitchart.centre_err` ≤ 1.0 atlas px and `zoom_err` ≤ 0.01 for 'Epēshu' and 'Seat'; a following `ATLAS.fly('Kanae')` lands within 0.5 of its target (dossier about 1113 px; **to re-measure**).
- P9: landed zoom within 0.01 of the request whenever the request ≤ `capAt(dest)`; centre within 0.1 atlas px.
- P7 / eager swap: `cam.midfly_no_overlay_frames` = 0 while z ≥ 7.8.
- P2: `cam.poi_dest_drift` ≤ 1 atlas px after a melded swap.
- Fly clamp: `cam.fly_overshoot` = 0.
- Identity:
  - `atlas_fn_sha` unchanged;
  - clock tokens unchanged (narrow 1, wide 2; the token reuses `setTimeout`, which is not a token);
  - panes unchanged;
  - `ATLAS.tiers()` unchanged;
  - `mobile-capture --accept` against the mobile `final` reference with no declared keys (`zoom.max` at the whole chart stays `Z_OPEN_MAX` 8, because no city is near the fit centre; tap views end at z6.15);
  - `city_canvas` key set and values unchanged (the trio descents land the same plans).

**UG3 / cityCanvasSha.** Untouched by construction. Gated by the identity accept.

**Owner gate.** None. Answer 3 is recorded. The hysteresis radii are defaults (AN8).

**Queue.** After Anchor 1. It is the cheapest win and lands first.

---

### Anchor 3 · Rings, not labels (anchor data)

**Scope.**
- A data tool, `tools/anchor-rings.js`. Deterministic, offline, it reads `print-model.json`. `--write` and `--check`.
- Its outputs:
  - `maps-site/data/city-anchors.json`;
  - the two `meshedWorldInit` literals (`CITY_ANCHORS['Summarch']={atlasX:523,atlasY:58,` and Penthelon's);
  - the alias table `docs/anchor/data/aliases.json`;
  - the reviewed exception table `docs/anchor/data/exceptions.json`;
  - re-measured `sea.side` / `sea.distPx` for moved anchors;
  - the regenerated `maps-site/data/gazetteer.json` (`node tools/build-gazetteer.js`, never hand-edited);
  - the regenerated offline manifest (`node tools/build-offline-manifest.js --atlas`, then `--check`).
- **Twins move through the alias table.** These are exact copies of a moved town's old coordinate:
  - the Summarch literal (523,58) in `maps-site/data/factions.json` (`"seat": { "label": "Summarch", "x": 523, "y": 58 }`), in seven `"x": 523` rows of `maps-site/data/party.json`, and in the `party-route.json` waypoint.
  - The second visit (545,80) is kept, being offset on purpose.
  - Approximate pips stay, for example the 'Sepos' pip (560,300), which is 410.6 px from its marker and noted 'interpolated'.
- Two marker records are fixed as R21 data rows: Drāmūz's marker (35 px S, in open water) and Paga's (re-snapped with its anchor to the printed ○ near (2074,809)).
- **Defaults** (AN4, AN5, AN7):
  - point convention: ring centre;
  - verdicts: the G0-1 table (45 move / 2 keep / 4 owner calls over 138);
  - Hordon to (1124,1690);
  - Summarch by translation to its detected ring (542.0,50.0);
  - Penthelon, Kolens, Ūmak-nūs-Ion and Sjefenhold kept off-dot with written reasons;
  - Pish left to "Census second pass" (exception row `census`).
- **Excluded:** Tamaron, Sokundo and Kanae (exception row `Anchor 6`, owner answer 5). So is **any twin move whose `plan-shas` diff would change a trio plan** (for example a party leg passing within 2.5·footR of the trio): the tool computes that and defers the row to Anchor 6.

**Why.**
- shift:anchor-on-label [S] (39 anchors > 5 px; Penthelon 112.8);
- shift:summarch-anchor-literal [S] and ties:Summarch [S];
- shift:hordon-maeges-duplicate [S];
- gap-G0:G0-1 [S] (45/2/4) and gap-G0:G0-3 [S] (convention before any re-cut);
- gap-anchor:C1/C2 [D] (print glyph is truth; no runtime marker-wins rule);
- gap-consumers:C11 [D] (the gazetteer);
- gap-anchor:C5 [D] (the sea fields);
- OQ1-OQ5 and OQ7, defaulted.

**Depends on.** Anchor 2. It does not wait for "Census second pass": the tool is re-runnable, and the census item gains the cross-track check `node tools/anchor-rings.js --check` (§6).

**Gates and absolute targets.**
- `anchor.ring_dist` ≤ 0.5 atlas px for every anchor that has neither an exception nor a deferral (convention a); `anchor.offprint_unexcepted` = 0 (today 39 > 5 px, measured in M0).
- `anchor.exception_without_reason` = 0. `alias.unresolved` = 0: every exact old-coordinate copy found by the tool's grep of `maps-site/data/*.json` and `maps-site/index.html` is moved or listed with a reason.
- Summarch at (542.0, 50.0) ± 0.5. Hordon at (1124, 1690) ± 0.5.
- P5 cold `#chart=Maeges`: zoom change after landing ≤ 0.15; centring on Maeges' ring selects Maeges (`nearest.maeges` true; dossier 2.33 dz yank, **to re-measure**).
- `anchor.shared_ring` = 0 (no two anchors claim one ring).
- `node tools/anchor-rings.js --check` exits 0 (two runs byte-identical); `build-gazetteer` re-run equal; manifest `--check` exits 0.
- `plan-shas`: only towns whose anchor or twin moved differ, and **the trio's three entries are unchanged**; `cityCanvasSha` equal to `final` on all five profiles.
- Mobile identity: the `final` reference outside the tool-derived regions (old and new rects of the Summarch faction glyph, the moved route waypoint and the two markers, per profile view).
- P15 and stub-miss re-measured at the new anchors and recorded (no gate; handed to Traced road network and to "Anchor later · plan rivers").

**UG3 / cityCanvasSha.** Data only. `atlas_fn_sha` is unchanged. `cityCanvasSha` is unchanged by construction (trio excluded and guarded by `plan-shas`).

**Owner gate.** None. Defaults AN4/AN5/AN7 are overridable by an `owner-answers.json` entry before the run.

**Queue.** After Anchor 2, before Filigree 2.

---

### Anchor 4o · Epēshu's scale (OWNER-GATED checkpoint)

- **Scope.** The central session puts `docs/anchor/measure/epeshu-scale-options.md` and the composite `docs/anchor/evidence/epeshu-scale-options.jpg` in front of the owner. The coast fit and the sim fit are side by side, and every column carries the same measures. The owner picks a scale s in [0.60, 1.00] (owner answer 4).
- **The pick is recorded** by appending `"epeshu_scale_pick": {"s": <number>, "answered": "YYYY-MM-DD"}` to `docs/anchor/owner-answers.json` (docs-only commit). The centre is not asked: it is the measured coast best fit at that s, AN9.
- **Why.** OQ8 is settled by owner answer 4 into a decision taken *after* measurement. gap-G0:G0-15 [D] says coast and sim disagree; tc-4 [S].
- **Depends on.** Anchor 1 (the sheet).
- **Gate.** The pick exists, parses, and 0.60 ≤ s ≤ 1.00. Otherwise Anchor 4 preflight refuses with `blocked: epeshu_scale_pick missing`.
- **Owner gate.** Yes. This is the only new owner gate. Owner-run: a polish run leaves it unchecked and takes the next item.
- **Queue.** Directly after Anchor 3. It must be answered before Filigree 3 starts, or Anchor 4-5 move to Window B.

---

### Anchor 4 · The two DM charts registered

**Scope.** `maps-site/index.html` (unpinned code) plus new data `maps-site/data/city-registration.json`, written by `tools/anchor-register.js` (deterministic; `--write` / `--check`).

**One record, every reader.** A new `placedAnchor(key)` returns `{atlasX, atlasY, kind, s}`, which is the anchor shifted by the record's (dx, dy) with its scale s. `cityBox` and `cityMaxZ` multiply `footR` by `a.s||1`.

Every placement consumer is handed `placedAnchor(key)` instead of the raw anchor:
- `ensureCityOverlay` (bounds);
- `buildWorldPOIs` and `worldPOICoord` (halos, deep links, `flyIntoCity`);
- `washMake`, called from `ensureCityOverlay` and `washRefresh`;
- `nearestCity` / `capAt`.

So the **pinned `washMake` follows the record through its `a` argument, with no edit** (it reads only `a.atlasX`, `a.atlasY` and `cityBox(a,…)`). Generated towns have no record (`placedAnchor` returns the raw anchor).

**Epēshu.** The owner's s and the tool's coast-fit centre at that s.
- **Clip.** A percent `clip-path: polygon()` single ring = print land ∩ registered chart land (DP 0.25, islet-filled), stored in the record and applied on the overlay `<img>`.
- **Sea fill.** An `L.imageOverlay` of an SVG `data:` polygon of print sea in the wash box, `{pane:'pCityWash', zIndex:2}`.
- **Band 2** (chart sea over print land) is clipped away and shows the land-toned wash (AN11).

**Summarch.** It already moved onto its ring in Anchor 3. Its record holds the tie residual translation only (s = 1, north-up). If its measured coast rms after translation is > 5 atlas px, `deferred.json` inserts "Anchor later · Summarch scale".

**Modal chart mode** (`enterChart`) stays in its own chart-px frame (AN12).

**Why.**
- shift:canon-art-fit-by-box [D];
- ties:Epēshu [S] and ties:Summarch [S];
- gap-consumers:C9 [S] (one record for every reader);
- shift:canon-hard-edge-seam [S];
- gap-G8:G8-5 [S] (fill in `pCityWash`, zIndex 2);
- gap-G8:G8-1/G8-9/G8-11 [D] (clip; one unit with the record);
- gap-G0:G0-11 [S] (no warp);
- gap-G9:G9-1 [S] (one record for all eras);
- gap-coasts:tc-6 [S] (print mask is the target);
- gap-mobile:C3 [S] (A-U11's swap must survive).

**Depends on.** Anchor 3, and Anchor 4o recorded.

**Gates and absolute targets** (the values in brackets are filled into the accept file centrally from Anchor 1's sweep for the owner's s; all **to re-measure**):
- P4: `reg.epeshu.coast_rms` (art→print) ≤ [sweep rms at s] + 0.10 atlas px (dossier: 3.58 at 0.6x+3E, 5.88-7.21 at 1.0x); `print_to_art_rms` ≤ [sweep] + 0.10.
- `reg.consumer_spread` = 0.00 atlas px: overlay box, wash centre, POI markers, `worldPOICoord`, `cityMaxZ`, `capAt` and the fly destination all put chart point p at the same atlas px, for all 19 Epēshu POIs.
- P13: visible band 1 (chart land over print sea) ≤ 1.0 atlas px² and visible band 2 ≤ 1.0 atlas px², computed through the applied clip (before: 666.5 / 0 at today's box, `three-coasts-epeshu.json`).
- P14: ≤ 1 % of seam-band screen pixels show chart colour at z7.3 and z_native. The clip edge stays within 1 screen px of the print coast per frame through a button zoom, a pinch and `ATLAS.descend('Epēshu')`.
- P16: fill ΔE ≤ 5 against [159,152,117] (wash today 14.1), also after a forced `washRefresh`.
- R1: ≤ 1 screen px at rest and per frame.
- P19: bounds, clip and POIs identical under modern, war and imperial.
- P18 recorded. `cityMaxZ` for Epēshu = 4 + log2(3072/(52·s)) ± 0.001.
- `#chart=Epēshu&poi=n` lands on the registered POI ± 0.5 atlas px.
- The A-U11 preview → full swap keeps bounds, clip and fill (`registerCityOverlay` literal kept).
- Identity:
  - `atlas_fn_sha` unchanged; `cityCanvasSha` unchanged (canon is not hashed); `TILES_V` unchanged; panes and clock tokens unchanged;
  - mobile `final` identity with no declared keys (no mobile view reaches z ≥ 6.8 near Epēshu or Summarch);
  - the atlas outside the tool-derived footprint union unchanged on all five profiles;
  - `node tools/anchor-register.js --check` exits 0.

**UG3 / cityCanvasSha.** None. `washMake` is reached through its arguments (own-atlas:b5 [S] warns not to plan around the `cityBox` blind spot, so the record is declared in `state.json` as a placement change, not hidden).

**Owner gate.** Reads Anchor 4o. Everything else is defaulted (AN9-AN12).

**Queue.** After Anchor 4o is answered; before Filigree 3 (Window A). Else Window B, after Filigree 4.

---

### Anchor 5 · Registration review

- **Scope.** `Workflow({name:'anchor-review', args:{lane:'registration', date}})` over Anchor 2-4.
- **Mechanical gates** (fail in code):
  - the full anchor-measure baseline M1, with every Anchor 2-4 target green;
  - remeasure deltas explained;
  - mobile identity green;
  - zero page errors on the five profiles;
  - `--check` of `anchor-rings` and `anchor-register`.
- **Lenses:** registration truth (swipe evidence R2 at z7.0/7.5/8.0), camera feel, determinism and pins, mobile identity, voice.
- **Output.** `docs/anchor/final-registration.json` (the reference for Anchor 6-9). Surviving majors become `Anchor 5 (fix K)` above it.
- **Why.** The mobile lesson: lane reviews catch what unit gates miss.
- **Depends on.** Anchor 4.
- **Owner gate.** None.
- **Queue.** After Anchor 4. It must be checked before Filigree 3, or it moves with Window B.

---

### Anchor 6 · The trio on their rings, and the one cityCanvasSha re-cut

**Scope.**
- `maps-site/data/city-anchors.json` rows for Tamaron (◉ 1659,1554), Sokundo (○ 1478.0,1450.0) and Kanae (○ 1523.0,1490.0) through `tools/anchor-rings.js --write --include-trio`. The ring targets come from the detector and a crop check, O5.
- Their re-measured `sea` fields.
- Any twin rows Anchor 3 deferred.
- The gazetteer and the manifest.
- Then **one central re-cut.** The commit records before/after `cityCanvasSha` and `plan-shas` for the trio in `docs/anchor/state.json`. The mobile track's own rebase trigger re-takes its reference once at its next run (a changed `app_sha`). This track never writes `docs/mobile/**`.

**Why.** Owner answer 5 (settles OQ6: after the table map, once); gap-G0:G0-3 [S]; gap-G0:G0-2 [D] (ring targets **to re-measure**); own-atlas:c4 [D]; gap-consumers:C5 [D].

**Depends on.** "Filigree 4 · Review → punch list" checked (owner answer 5: only after Filigree 3/4); Anchor 5.

**Gates and absolute targets.**
- The trio's `anchor.ring_dist` ≤ 0.5. The crop check (`print-model` ring fit residual ≤ 0.5 px) passes for Sokundo and Kanae before writing.
- `cityCanvasSha`: the `city_canvas` key set is unchanged, **exactly the three trio values differ**, and the new values are equal across the dpr>1 profiles and stable across two captures.
- `plan-shas`: only the trio and the deferred-twin towns differ.
- `atlas_fn_sha` unchanged.
- Filigree gates whose fixtures include the trio are re-scored by the filigree tools read-only, and the deltas are recorded (Kanae and Sokundo are R19 shield candidates).
- Mobile identity outside the trio's footprints.

**UG3 / cityCanvasSha.** The single intended change, declared in the accept file as `atlas.*.cityCanvasSha` and recorded centrally.

**Owner gate.** None beyond answer 5.

**Queue.** Directly after Filigree 4, before Street 3.

---

### Anchor 7t · The chart tracer (tool, offline data)

**Scope.** `tools/anchor-trace.js`, deterministic, plus `docs/anchor/trace/{epeshu,summarch}/` (unserved; Anchor 8 installs them).
- **Decode.** The `charts/epeshu` (3914×4200) and `charts/summarch` (4245×3951) pyramid tiles at their native z3, decoded in the same Playwright Chromium (no new dependency).
- **Classify.** Each pixel goes to the fixed palette centroids of `dm-chart-vector-budget.json`.
- **Mask.** Labels, badges and cartouches are masked by a hand-reviewed `docs/anchor/data/trace-masks.json` (the 28 chart POIs plus legend boxes), then in-filled.
- **Vectorise.** Marching squares, then Douglas-Peucker at three LOD tolerances (DP 2 / 1 / 0.5 chart px), chunked on a fixed chart-px grid.
- **POI footprints.** Each chart POI maps to the building polygon under its badge.

**Why.** Owner answer 1 (no MFCG sources; settles OQ17: tracing is the only route); gap-G0:G0-19 [S] (skeleton 4,624 vertices; full-building 177,225 vertices / 903 KB gzip at DP 1); gap-G0:G0-20 [S] (no street network painted; 23,184 blobs); O40-O42.

**Depends on.** Anchor 1. It writes no app file, so it may run any time after Anchor 1 when the capture lock is free. It must land before Anchor 8.

**Gates and absolute targets.**
- `--check` byte-identical across two runs.
- Per-class IoU against the classified chart: buildings ≥ 0.95 at DP 0.5 and ≥ 0.88 at DP 1 (dossier 0.966 / 0.883); water/coast ≥ 0.99; Summarch wall ≥ 0.96.
- Zero-area polygons = 0.
- Every one of the 28 POIs has a footprint id.
- Per-chunk vertices at each LOD recorded (input to Anchor 8's budget).

**UG3 / cityCanvasSha.** None (static asset; touches no generation code; dm-chart-vector-budget `verdict.determinismAndPins`).

**Owner gate.** None.

**Queue.** Floating, any time after Anchor 1; listed directly above Anchor 7.

---

### Anchor 7 · The drawn-city layer and every generated town

**Scope.** `maps-site/index.html` (unpinned code only):

1. **`genCityGeom(key)`**, a sibling of `genCityCanvas`.
   - It calls the pinned `genCityCanvas` under the same recording 2D context Anchor 1 applied from outside: `HTMLCanvasElement.prototype.getContext` is wrapped for the duration of one synchronous call and restored in `finally`.
   - The geometry is therefore **the raster plan's own geometry**: same seed, same draws, same town. A town does not change at the hand-off.
   - Raster-only ops (mask water, river band) are vectorised from their source field by marching squares at a fixed level.
   - Text is excluded (R4).
   - It never edits `genCityCanvas` and never forks it (AN17). If Filigree 3 has edited `genCityCanvas` by then, the sibling follows automatically.
2. **Recording happens inside the existing generation.** `ensureCityGen` / `ensureCityGenNow` (unpinned) wrap their existing `genCityCanvas` call, so no extra generation pass and no new `requestIdleCallback` are added (the clock-token count stays 1/2).
3. **One drawn-city layer.** A `L.Layer` with its own canvas inside the existing `pCity` pane.
   - It redraws on every `zoom`/`move` frame, with stroke widths in screen px. Under CSS zoom animation it takes the renderer transform, then redraws exactly on `zoomend`.
   - Geometry is merged by class + style into ≤ 30 paths.
   - No `createPane`, no WebGL (LC7, LC13 analogue).
4. **The band.** `z_native` = the raster's 1-texel-per-CSS-px zoom (`cityMaxZ` with the record): village 10.83, town 10.19, ruin 11.00.
   - The drawn town fades in over [z_native, z_native + 0.5]. The raster stays the city view below z_native (owner answer 2).
   - `capAt` returns `Z_STREET` 11.5 near a city with a drawn layer.
   - `flyIntoCity` still lands at z_native − 0.5, on the painted plan.
   - Same zooms on every device (mobile `q1_2026_10_07`).
5. **Clickable.** The drawn town is the hit layer through the single coarse-pointer tap resolver A-U3 built (FM4), with point-in-polygon in plan px through the same placement.
   - POI footprints open their existing card (`openWorldPOI`).
   - Any other building opens the town's card.
   - Hover halo only, nothing at rest (R7), no block labels (R4).
6. **Debug hooks.** `ATLAS.cityGeomSha(name)` and `ATLAS.drawnStats()` (per-frame drawn vertices, paths, LOD).
7. **Audit param.** `drawn=0` in the hash turns the layer off for audits (R2 swipe).

**Why.**
- Owner answers 2 and 6 (every town; a vector sibling; per-town hash, LOD, phone budget; same registration as the raster);
- gap-vecbudget:C1 [S] (715-2,065 features per plan) and gap-vecbudget:C5 [S] (LOD/hand-off below about z8; not needed here because the band starts ≥ 10.19);
- gap-vecbudget:C3/C4/C8 [D] (merged 11-30 paths; cost lands at zoomend; a sibling is needed: **to re-measure** via the P11 constants);
- vlod:VL9 [S] (renderer CSS-scales during animation: hence the per-frame layer);
- shift:svg-css-scale-bloom [D];
- own-atlas:c4 [D] (a vector *beside* the `data:` raster keeps `cityCanvasSha`);
- gap-G7:G7-1 [S] (any invented addition seeds `xmur3(name+'|vec')`; none is planned);
- O43, O47, O48.

**Depends on.** Anchor 6 (the trio's plans and hashes are final before geometry hashes are frozen); Anchor 5.

**Gates and absolute targets.**
- **Parity.** For every generated town, `ATLAS.cityGeomSha(name)` from the live app equals the post-Anchor-6 re-run of the tool's outside-recorder census `geom-shas.json`. 136/136, no null, equal on all five profiles and two runs.
- **The raster untouched.** `plan-shas.json` (all towns) and `cityCanvasSha` equal to the post-Anchor-6 reference.
- **Budget (deterministic).** At every swept view (zoom steps of 0.1 across [z_native, 11.5], view centres on a 3×3 grid over each town's box, iphone13 and desktop2x viewports):
  - drawn vertices ≤ `V_max_phone` / `V_max_desktop` from `budget.json` (provisional ceiling 8,462, the counterfactual capital; **to re-measure**);
  - merged paths ≤ 30;
  - unvectorised raster ops = 0.
- **Budget (timing, recorded, flagged above 1.5× the calibration):** p95 draw ≤ 8 ms and end-of-gesture task ≤ 50 ms at 4x CPU throttle on pixel7.
- **Band.**
  - `drawn.opacity` is 0 below z_native and 1 at ≥ z_native + 0.5;
  - `cam` probes from Anchor 2 still green;
  - `capAt` = 11.5 inside any town's 3·footR, `Z_OPEN_MAX` outside;
  - `drawn.vs_raster_offset` = 0.00 atlas px (same box as the raster).
- **Strokes.** Rendered width constant within ±0.25 CSS px across the band.
- **Clicks.**
  - 100 % of each town's POIs open their card by a tap at the footprint centroid at z_native + 0.5 (iphone13, pixel7);
  - 0 wrong-card taps;
  - 0 labels and 0 halos at rest;
  - halo on hover (desktop).
- **Identity.**
  - `atlas_fn_sha` unchanged; clock tokens 1/2; panes unchanged;
  - mobile `final`-post-Anchor-6 identity with no declared keys (no mobile view reaches z ≥ 10);
  - +0 first-view requests and ≤ 12 KB first-view byte growth on iphone13 (geometry is computed, never fetched);
  - zero console errors.

**UG3 / cityCanvasSha.** Unchanged and gated. The sibling only calls the pinned function (UG3's atlas clause forbids touching the five functions; it does not forbid calling them).

**Owner gate.** None (AN15-AN17 defaults).

**Queue.** After Anchor 6, before Street 3.

---

### Anchor 8 · Epēshu and Summarch drawn from the DM charts

**Scope.**
- Install the Anchor 7t trace as `maps-site/drawn/{epeshu,summarch}/<lod>/<cx>_<cy>.json` (delta-int encoded), fetched with `?t=VEC_V` (one new constant; `TILES_V` untouched).
- The Anchor 7 layer gains view-centre chunk loading, with LOD by zoom and an LRU of chunks.
- Placement goes **only through `placedAnchor` / the Anchor 4 record**: chart px → atlas px by the same transform as the overlay and POIs.
- The drawn chart is clipped by the same print-land polygon.
- POI footprints from `trace-masks.json` map to the 28 canon POIs and open `openWorldPOI`.
- **Bands:**
  - Epēshu: z_native = 4 + log2(3072/(52·s)) (9.885 at s=1.0, 10.62 at s=0.6), fading over [z_native, z_native + 0.5];
  - Summarch: z_native = 4 + log2(3072/28) = 10.78;
  - top `Z_STREET` 11.5.
- The painted chart stays the city view below z_native (owner answer 2).
- Offline manifest regenerated.

**Why.** Owner answers 1, 2 and 6 (traced from the DM chart; detail past the chart's zoom; clickable); gap-G0:G0-19 [S]; gap-G0:G0-18 [D] (phones soft below the cap; **to re-measure**, P18); gap-G7:G7-9 [D] (placement through the record, not `cityBox`).

**Depends on.** Anchor 7t, Anchor 7, Anchor 4 (or its Window B landing).

**Gates and absolute targets.**
- `drawn.vs_overlay_offset` = 0.00 atlas px (19 Epēshu + 9 Summarch POI badges: drawn footprint centroid against overlay POI position).
- Drawn coast against print coast ≤ the overlay's P4 value + 0.10. The clip applies (visible band areas ≤ 1.0 atlas px²).
- **Budget per view** (deterministic, through `ATLAS.drawnStats()`): over zoom steps of 0.1 across the band × a 5×5 grid of view centres over each footprint × the iphone13 and desktop2x viewports:
  - drawn vertices ≤ `V_max_phone` / `V_max_desktop` (static estimate at z9.885 on iphone13: about 3 % of the box ≈ 5.3k of 177k vertices at DP 1; **to re-measure**);
  - chunk requests per band entry ≤ 6;
  - bytes ≤ 150 KB gzip (**to re-measure** against the 7t chunk sizes).
- **Determinism.** Installed bytes sha-equal to `docs/anchor/trace/`; `?t=VEC_V` on every request; manifest `--check` exits 0.
- **Clicks.** 28/28 POIs open their card by tap at z_native + 0.5 on iphone13 and pixel7; 0 wrong-card taps; nothing at rest (R7); no labels (R4).
- **Identity.**
  - the overlay below z_native unchanged (shots inside the footprint at z7.3 equal the M1 reference);
  - `cityCanvasSha`, `atlas_fn_sha`, panes and clock tokens unchanged;
  - mobile identity with no declared keys;
  - first view +0 requests (chunks are lazy).

**UG3 / cityCanvasSha.** None (canon, static data).

**Owner gate.** None.

**Queue.** After Anchor 7, before Anchor 9.

---

### Anchor 9 · Drawn-city review

- **Scope.** `anchor-review` over Anchor 7t-8, lane `drawn`.
- **Mechanical gates.**
  - `geom-shas.json` complete and equal to the live app;
  - every budget sweep green;
  - registration targets of Anchor 4 still green (baseline M2);
  - mobile identity green;
  - zero page errors.
- **Lenses:** does it read as the same town past the hand-off; R4/R7 and the tap resolver; per-frame cost; determinism and pins; voice.
- **Output.** `docs/anchor/final.json`; `bands.json` frozen for Living 2.
- **Depends on.** Anchor 8.
- **Queue.** Before Street 3, and in any case before Living 1, which freezes LV views and the H2z source.

### Anchor 9r · On a real phone (OWNER-RUN, optional, non-blocking)

The owner looks at Epēshu, Summarch and three towns past the hand-off on a real iPhone and Android phone. Notes go above this line.

It gates nothing, and the queue takes the next item. It is not a new owner gate: it adds checks the owner may fold into "Mobile 15 · Real-device pass" if that has not run yet.

### Deferred entries (inserted only when `deferred.json` trips)

- **"Anchor later · Summarch scale"** (above Anchor 5): Summarch rms after translation > 5 atlas px.
- **"Anchor later · plan rivers (central, atlas_fn_sha rebase)"** (above Anchor 9): P15 shows printed rivers hidden in ≥ 1 of the 18 river towns (dossier: 17 of 18, gap-G0:G0-7 [S]). It edits `genCityCanvas`'s RV block, so it is a declared pin rebase and a central commit. It leaves `cityCanvasSha` alone when RV-guarded (gap-G0:G0-9 [S]).
- **"Anchor later · H2z camera mapping (R3)"** (above Living 3z, as a row handed to Living): needs `street=1`.

**Count.** 13 items: Anchor 0, 1, 2, 3, 4o, 4, 5, 6, 7t, 7, 8, 9, 9r.

---

## 4. Rulings this track needs

Deduplicated against OQ1-OQ24. The owner answers settle OQ6 (trio after the table map), OQ8 (scale picked at the checkpoint), OQ13 (no auto zoom-out), OQ17 (no MFCG sources) and OQ18 (d: detail past the chart; clickable), plus the drawn-city scope (every town).

| id | ruling | default | owner-gated? | evidence |
|---|---|---|---|---|
| AN1 | Registration before medium. The drawn city reads the same placement as the raster and comes last. | fixed | no | refs:C9 [S], gap-G7:G7-9 [D], dossier key distinction |
| AN2 | Instrument first. No accept file cites a [D] figure until `remeasure.json` holds it. Accept files are authored centrally and recorded red-before and green-in-rehearsal. | fixed | no | the mobile lane's 8 lost runs (brief), 184 disputed items |
| AN3 | Absolute targets. Identity is scored only outside tool-derived footprint and alias regions, never by hand-declared leaves. | fixed | no | UG8's "except declared" scoring, the mobile lesson |
| AN4 | Point convention: ring centre (pixel-centre detector). Sea fields are re-measured in the same edit (OQ5 a). | ring centre | no (overridable) | gap-G0:G0-3 [S], gap-anchor:C1 [D] |
| AN5 | Anchor verdicts: the G0-1 table. Paga: anchor and marker to (2074,809). Penthelon kept off-dot with a fresh reason (a move would touch the pinned `sampleCityMask` path). Kolens, Ūmak-nūs-Ion, Sjefenhold kept with stated reasons (no printed ring within 3·footR). Drāmūz: fix the marker, keep the anchor. Pish left to the census (OQ1-OQ4). | as stated | no (overridable) | gap-G0:G0-1 [S], `anchors-off-print.json` `no_ring_within_3FOOT_R` |
| AN6 | The trio moves only in Anchor 6, after Filigree 4, with one re-cut. Any data edit that would change a trio plan is deferred with it. | fixed (owner answer 5) | answered | owner answer 5, own-atlas:c4 [D] |
| AN7 | Summarch moves by translation onto its ring. Every exact twin moves with it; (545,80) is kept; the DM river mismatch is accepted and recorded (OQ7). | as stated | no | ties:Summarch [S], `factions.json` `"seat": { "label": "Summarch", "x": 523, "y": 58 }` |
| AN8 | Camera: the cap never drops below the current zoom. One `capAt` serves `worldCityUpdate` and every fly. Hysteresis is enter 3·footR / leave 4·footR and off-screen, switching only to a city nearer by ≥ 1·footR. Plus a per-descent arrival token, the exitChart race fix, #view read before the first cap, and fly targets `min(request, capAt(dest))`. | as stated | answered (OQ13) | shift:maxzoom-ease-down [S], own-atlas:a3 [D] |
| AN9 | Epēshu record: translate + uniform scale only. s comes from Anchor 4o in [0.6,1.0]; the centre is the coast best fit at s within ±8 px. No rotation, no warp (OQ10 a). The atlas is never moved. | per owner pick | answered (s at 4o) | gap-coasts:tc-4 [S], gap-G0:G0-11 [S], gap-G0:G0-15 [D] |
| AN10 | One record, every reader: `placedAnchor(key)` → `cityBox` / `cityMaxZ`. Overlay, POIs, deep links, wash (through its args), catchment, cap, fly and the drawn layer all read it. Data in `maps-site/data/city-registration.json`, written by a tool. | as stated | no | gap-consumers:C9 [S], own-atlas:b5 [S] |
| AN11 | Seam: a single-ring percent `clip-path` = print land ∩ chart land, plus an SVG sea fill as `L.imageOverlay` in `pCityWash` zIndex 2. Band 2 shows the land wash (OQ9 a/c). No PNG mask, no pre-warp, no opaque base. | as stated | no | gap-G8:G8-5 [S], G8-1/G8-6/G8-8/G8-9 [D] |
| AN12 | The modal chart stays in its own chart-px frame; Back restores the saved view (OQ11, O26). | modal | no | Region-chart "keep modal where the geometry doesn't fit" |
| AN13 | The swipe/opacity audit is tools-only, never shipped at rest (OQ12). | tools-only | no | R7 |
| AN14 | Ownership: a standalone anchor track. Reaches Filigree 2 through a README §7 row. Never a "Filigree data —" title (that would hold Street 3 through ST15). No bible edit (OQ14 a). | as stated | no | own-atlas:v2 [S], street README (`Filigree data —` hold) |
| AN15 | Drawn band. Hand-off at the source's native zoom (1 texel per CSS px), the same on every device, fading over +0.5. Top `Z_STREET` 11.5. The cap near a drawn city is 11.5. Renderer: one custom canvas layer in `pCity`, redrawn per zoom/move frame, strokes in screen px, merged by class. No `createPane`, no WebGL, no global `preferCanvas` (OQ18 d, OQ20; O47, O48). | as stated | answered (OQ18) | owner answer 2, mobile `q1_2026_10_07`, vlod:VL9 [S], gap-vecbudget:C5 [S], LC7 |
| AN16 | Clicks: the drawn city is the hit layer through the single A-U3 tap resolver. POI footprints open their card; other buildings open the city's card; hover halo only; no labels (OQ19). | as stated | no | R4, R7 (`rulings.json` R7 text), own-atlas:d3 [S] |
| AN17 | Generated towns: geometry from the pinned `genCityCanvas` itself under a recording context (`genCityGeom`). Never an edit, never a fork. Same seed, so the same town as the raster. Fork only if parity fails (O43). | recorder | no | gap-vecbudget:C8 [D], generated-plan-vector-budget `method` (stub recording) |
| AN18 | DM cities: a full-building trace of the chart pyramids at three LODs, chunked by view centre, delivered by `?t=VEC_V`, label masks hand-reviewed. | as stated | no | owner answer 1, gap-G0:G0-19 [S], gap-G0:G0-20 [S] |
| AN19 | Hashes. Per-town `geomSha` (0.25 px canonical, text excluded) in `geom-shas.json`, equal on all five profiles. A per-town `plan-shas.json` for the rasters. `cityCanvasSha` stays the mobile track's, untouched except Anchor 6. A drawn city sits beside the `data:` raster, never replacing it. | fixed | no | own-atlas:c4 [D], mobile README (1x-desktop cityCanvasSha quirk) |
| AN20 | Twins alias table: exact copies of a town's old coordinate move with it. Approximate pips stay (the Sepos pip (560,300), "interpolated"). | as stated | no | gap-consumers:C10 refuted note, `findings.json` Sepos pip text |
| AN21 | Sim stays out. No `index.html` edit. A `cityLabels` follow is offered as a separate central sim item (OQ21 a). `planStreetsFor` is untouched (OQ21 b/c). | sim out | no | own-sim:S12 [S]/S13 [D], G7-13 [D] |
| AN22 | Roads and rivers. This track measures stub and river misfit but does not re-trace roads ("Traced road network" owns them, OQ15 b). Rivers into plans only via "Anchor later · plan rivers". | as stated | no | gap-print:vop-01 [D], gap-G0:G0-7 [S], G0-9 [S] |
| AN23 | One record serves all three eras; no per-era fields. | fixed | no | gap-G9:G9-1 [S] |

Left open and untouched by this track: OQ16 (mile constant), OQ22/OQ23 (sim names; first shared control point: "Sim ↔ atlas continuity"), OQ24 (living's view-state keys).

---

## 5. Questions for the owner

**None.**
- The Epēshu scale is not a question now. It is the recorded checkpoint Anchor 4o, asked once the sheet exists, as owner answer 4 requires.
- Every other choice is defaulted from evidence (AN4-AN23) and can be overridden by an entry in `docs/anchor/owner-answers.json` before the item that reads it.

---

## 6. Cross-track rows

| to | what | when / how |
|---|---|---|
| **Filigree 2** | One README §7 reuse-map row, drafted in `docs/anchor/design/filigree-row.md`. It says: "city placement → `maps-site/data/city-registration.json` through `placedAnchor`/`cityBox`; anchors on printed rings (`tools/anchor-rings.js --check`); seam clip + `pCityWash` zIndex-2 sea fill; slice C paints through the record; city contours clip to the print mask (tc-6), not the chart coast", with anchors `function cityBox`, `function washMake`. | A docs-only central commit between mobile runs, **before Filigree 2 runs**. `filigree-2-plan.js` reads `const REUSE = DOCS + '/README.md § "7. Reuse map"'` live. No bible edit, no `todo-inputs.json` block (inert for Filigree 2), no "Filigree data —" title. |
| **Filigree 3/4** | The drawn layer's palette for towns is the recorded raster styles, and the sibling follows any Filigree 3 edit of `genCityCanvas`. Anchor 6 re-scores fixtures that include the trio. | Read-only. No filigree file is written. |
| **Census second pass** | Its done-when gains `node tools/anchor-rings.js --check` (new or moved anchors sit on rings or carry an exception), and it resolves Pish. | When it runs (before Filigree 3). |
| **Living** | H2z source: inside the Epēshu window the city band now ends in the **drawn city** (z_native → `Z_STREET`). Living 2 reads `docs/anchor/measure/bands.json` to place its poster crossfade. The LC7 text "crossfades the city overlay" means the drawn city where one exists. Living 1 freezes LV views after Anchor 9, so there is no re-freeze. The R3 camera-mapping probe is handed over as defined. | Anchor 9 lands before Living 0/1. LC12/LC13 untouched (`pJTrail` vs `pCity`). |
| **Street / Sim** (later, separate) | S13 (fingerprint under a `cityLabels` move) and S22 (gate bearings against `s.entries`) records. After the owner's scale pick, an optional central item "Sim · Epēshu labels follow the registered chart" (data-only, fixtures SV1/SV3/SV6/SV8, cheapest before Street 1 freezes `views.json`). `planStreetsFor` untouched. | Offered, not queued by default. The atlas never writes `index.html` (ST1); no Anchor run beside Street 3/4 (GS.8 digests `maps-site/**`). |
| **Mobile** | (1) Anchor 0 changes `pipeline_sha`: the next mobile-build run re-takes its reference. (2) `cityCanvasSha` changes once, in Anchor 6, after Filigree 4 (owner answer 5): the central commit records before/after, and the mobile rebase trigger re-takes the reference once. (3) Anchor identity accepts run `tools/mobile-capture.js --accept` against the mobile `final` reference and never write `docs/mobile/**`. (4) The shared capture lock is honoured. (5) Anchor 4 keeps A-U11's preview swap and the `registerCityOverlay` literal. | As stated. Nothing runs while a mobile-build or mobile-review is live. |
