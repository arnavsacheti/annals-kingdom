# Anchoring: plan draft, DATA-FIRST angle

Planner angle: the smallest set of items that removes the biggest measured shifts soonest. Each fix lands as data or
a few lines; the drawn cities come last and inherit the registration record. Every repo fact below is cited by path
plus a unique pattern, read from the HEAD export. Findings are cited by `findings.json` id with status
(S = survived 2/2, D = disputed 1/2; a disputed number is an estimate, and every target that rests on one is marked
**to re-measure**).

---

## 1. Summary for the owner

**What moves, and why.** Leaflet itself does not drift (`vlod:VL10` S). The atlas tiles, the city picture and its
wash all go through one projection. What you see has two causes.

1. **Things sit in the wrong place, and zoom magnifies it.** An error of 20 atlas pixels is about 200 screen pixels
   at the city fade (z7.3). The errors are:
   - most city anchors sit on the first letter of their printed name, not on the ring-dot;
   - Summarch is hard-coded 20 px off its ring;
   - Hordon was copied onto Maeges' dot;
   - the Epēshu chart is sized by a fixed box, not fitted to the coast. Its coast misses the printed coast by about
     8.5 px rms, and it lays chart land over printed sea.
2. **The camera moves when nobody asked.** After a pan, the zoom ceiling drops and Leaflet eases the view out by up
   to 3 zoom levels. A late safety timer can teleport you mid-drag. Leaving a chart lands you far from where you were.

**What this plan does, in order.**

1. **Measure first.** A tool measures the city zooms the phone tests never reach, re-measures every disputed number,
   and lays the Epēshu fits side by side.
2. **Your one checkpoint.** You pick Epēshu's scale from the measured options. The coast fit is about 0.6x
   (3.58 px rms); the sim's spread is about 1.0x. You choose anything in 0.6-1.0x.
3. **The cheap wins, while you decide.** These need no answer from you:
   - the camera stops zooming out by itself (your answer: the ceiling never drops below where you are);
   - the anchors move onto their rings, except the three hashed towns;
   - Summarch, and every copy of its coordinate, moves onto its ring;
   - Hordon moves onto its own dot.
4. **Epēshu registered.** One stored placement at your chosen scale is read by everything that places the city:
   the picture, its hover points, deep links, the wash and the zoom ceiling. Chart land over printed sea is clipped
   away, and a sea-toned fill covers the gap.
5. **After the table map is built.** Tamaron, Sokundo and Kanae move onto their rings, and the phone fingerprint is
   re-cut once (your answer).
6. **Last, the drawn cities.** Past the point where each painted chart or plan goes soft, a crisp drawn city takes
   over, and it is the clickable layer:
   - Epēshu and Summarch are traced from the DM's charts (there are no generator sources: your answer);
   - every generated town, about 136, is drawn from its own seeded plan.

   Each drawn city sits through the same stored placement as its picture, so it lines up exactly where the picture
   does.

Nothing here edits the pinned generator functions. Nothing moves the sim, adds WebGL, or labels blocks. No item asks
you anything beyond the Epēshu scale.

---

## 2. The build mechanism

### 2.1 Two saved workflows, staged now, installed after Mobile 14

The workflows are a port of the mobile loop, not a reuse of it. `.claude/workflows/mobile-build.js` is bound to its
own track:

- it accepts only `args.item` matching `/^(Mobile \d{1,2}b?( \(fix \d{1,2}\))?|Fixture [a-z0-9-]+)$/`;
- it reads `docs/mobile/units.json` and writes `docs/mobile/state.json`;
- it scores UG1-UG11 against B0/R1;
- `tools/mobile-tree.js` guards only `docs/mobile/accept/<id>.json` and `docs/mobile/owner-answers.json`
  (pattern `const GUARD = id =>`).

Editing either file changes `pipeline_sha` and belongs to the mobile track. So the anchor track stages its own pair
and copies the proven loop shape: accept, snapshot, implement, measure, ≤2 fixes, review, restore.

**Staged now** (docs-only delivery commit, in a gap between mobile runs, central session), under
`docs/anchor/design/`:

| staged file | installed by Anchor 0 to | what it is |
|---|---|---|
| `workflows/anchor-build.js` | `.claude/workflows/anchor-build.js` | One Anchor POLISH item. Per unit: central accept file (read-only to agents) → snapshot → implementer → scope check (in code) → measurer → ≤2 fixes → review lenses → refute → restore on failure → state record. The item regex is `^Anchor \d{1,2}[a-z]?( \(fix \d\))?$`. It never runs git, never authors `.claude/`, and never writes `docs/{mobile,filigree,street,living}/**`. |
| `workflows/anchor-review.js` | `.claude/workflows/anchor-review.js` | Blind finder lenses → reproduce → refute → opus/high judge. Mechanical gates (the item's accept files re-scored, pins, determinism, identity) fail it in code whatever the votes. Surviving majors become `Anchor N (fix K)` items directly above it. |
| `tools/anchor-drift.js` | `tools/anchor-drift.js` | Three jobs. (1) `--hold`: one JSON line, ported from `tools/living-drift.js --hold`. It holds while any `Mobile N`/`Nb`/`fix K` item other than Mobile 15 is open, while `tools/(mobile-capture\|mobile-tree\|street-probe).js` runs, or while Filigree 3, Street 3/4/punch or Living 3 is live. (2) `--staged` / `--install-window`. (3) `snapshot` / `check` / `restore`, a port of `tools/mobile-tree.js`'s three commands with GUARD = `docs/anchor/accept/<id>.json` and `docs/anchor/owner-answers.json`, keeping the same `{len,sum}` FNV relay check. |
| `DELIVERED.json` | (stays) | sha256 of every staged file and of `docs/anchor/{README.md,rulings.json,units.json}` |

The workflow names avoid `^(filigree|street)-\d-`, the UG4 anchor regex, so their anchors never enter a mobile gate.

**Docs that are not staged** (they live in `docs/anchor/` from the delivery commit):

- `README.md` (the operator's guide);
- `rulings.json` (AN1-AN24, `overrides:{}`, `confirmed:[]`);
- `units.json` (the units of every item below, with `files` and `acceptance`);
- `accept/` (central accept files, added before each item runs);
- `measure/` (instrument output);
- `geom/` (geometry hashes).

**Why install only after Mobile 14.** A new `.claude/workflows/*.js` changes `R.pipeline_sha` in
`tools/mobile-capture.js` (pattern `R.pipeline_sha[wf + '/' + f]`). A mobile unit would then fail UG11 or be forced
to rebase. `tools/` and `maps-site/` are inside the mobile loop's tree snapshot (`const TREE = ['index.html',
'maps-site/', 'tools/', '.claude/', 'server.js', 'vendor/']`). Living 0 solved the same problem the same way
(POLISH "Living 0 · Install the living workflows (central)", blocked by Mobile 9 and 14 and no lane fix item open).

### 2.2 How it scores: absolute targets, central accept files, two scorers

Every unit's accept file `docs/anchor/accept/<unit>.json` is written by the **central session before the run**,
never by an agent. It has two blocks, and both must exit 0.

1. **Identity outside the city footprints.** This is the existing scorer:
   `node tools/mobile-capture.js --accept docs/anchor/accept/<u>.json --capture docs/anchor/captures/<u>.json --ref
   <u>-before=docs/anchor/captures/<u>-before.json`. It is the "Atlas reduced motion" pattern (POLISH: `--ref
   LRM-before=docs/living/captures/LRM-before.json`). It covers:
   - UG1-UG3 (the five pins `xmur3`, `mulberry32`, `genCityCanvas`, `washMake`, `sampleCityMask`; `cityCanvasSha`;
     clock tokens 1 narrow / 2 wide in `maps-site/index.html`);
   - UG8 (shots and metrics);
   - UG10, UG11.

   `declared_change_keys` may list **only keys enumerated from a real rehearsal diff**, never a pattern guessed from
   prose. This is the lesson of the 8 lost mobile runs.
2. **The city band, absolute.** `node tools/anchor-measure.js --accept docs/anchor/accept/<u>.json --capture
   docs/anchor/measure/<u>.json`. Every target is a named leaf with an op (`<=`, `>=`, `between`, `==`), a value and
   a unit. Examples:
   - anchor-to-ring distance in atlas px;
   - coast/road chamfer rms in atlas px at z7.3;
   - seam band areas in atlas px²;
   - unrequested zoom change after a pan, in zoom levels;
   - POI-to-art coherence in screen px;
   - geometry hash per drawn city.

   There is no "equal except declared" wildcard in this block: every leaf the unit is meant to move is listed with
   its bound.

**Red before, green in rehearsal.** Before a run, the central session takes two steps.

- It scores the accept file against the current real capture. The targeted leaves must be red and every identity
  leaf green, or the file is rejected.
- It applies the intended change to a throwaway copy:
  - `tools/mobile-capture.js --mutate-html FILE` (an existing flag) for code units;
  - a mktemp copy of `maps-site/data/` for data units.

  The same accept file must then score green. A target no implementation could meet, or a leaf the author forgot, is
  caught before an agent spends a run on it.

**Determinism and frame budgets.** Sandbox gates are deterministic counts: vertices and paths drawn per frame, draw
calls, bytes and requests, hashes. Wall-clock frame times (LoAF, longtask) are recorded as **advisory** and confirmed
by the owner-run device pass. This follows the precedents of `docs/street/rulings.json` ST8 ("sandbox gates use
deterministic counts … never wall-clock times") and mobile A-U12 ("The numbers are ADVISORY in the sandbox").

**Deferred probes.** `docs/anchor/measure/deferred.json` maps each probe that is deferred or conditional to a
verdict. Examples: P15 river crossings; the Summarch seam; the Sun Road offset; Penthelon's land source. A tripped
verdict becomes a POLISH entry "Anchor later · …":

- registration-class entries go directly above Anchor 5 (the registration review);
- drawn-city-class entries go directly above Anchor 9.

---

## 3. The ordered POLISH items

### Queue overview (where each item sits)

`Mobile 5-9 → Mobile 10-14 → Mobile 15 (owner, non-blocking) → Atlas reduced motion → **Anchor 0 → Anchor 1 →
[Anchor 1o owner checkpoint, non-blocking] → Anchor 2 → Anchor 3 → Anchor 4 (when the scale is recorded) → Anchor 5
review** → Filigree 2 → Street 1 → Street 2 → side items (Census second pass, Traced road network, …) → Filigree 3 →
Filigree 4 → **Anchor 6 → Anchor 7 → Anchor 8 → Anchor 9 review** (between Street 3/4 runs, never beside one) →
Street 3 / Street 4 → Living 0 → sea mask → Living 1 … → **Anchor 10 (owner-run device pass, non-blocking)**`.

**Rules that hold for every item:**

- No anchor item runs while `node tools/anchor-drift.js --hold` reports held. That is any mobile item open other than
  Mobile 15, a mobile or street tool running, or a live Filigree 3, Street 3, Street 4, Street punch or Living 3 run.
  Street 3 digests `maps-site/**` per run (GS.8); Filigree 3 holds `maps-site/index.html`.
- Anchor app edits never land while a Filigree 2 run is live. Its POLISH prerequisite reads "no edit to index.html or
  maps-site/index.html in flight".
- Window A is Anchor 0-5: after Mobile 14, before Filigree 2 by preference, and in any case before Filigree 3.
  Window B is Anchor 6-9: after Filigree 4 is checked, and before Living 1, which freezes LV views of Epēshu at the
  city band.
- If Anchor 4 misses Window A because the owner has not answered by the time Filigree 3 starts, it moves to the head
  of Window B. Cost: the filigree slice C gate pictures of Epēshu go stale. LV5/LV6 are not frozen yet.
- An item reached while blocked or held is noted, and the run takes the next item. That is the POLISH rule.

---

### Anchor 0 · Install the anchor workflows (central)

- **Scope.** Move the staged files byte for byte:
  - `docs/anchor/design/workflows/anchor-{build,review}.js` → `.claude/workflows/`;
  - `docs/anchor/design/tools/anchor-drift.js` → `tools/`.

  Then check each sha256 against `docs/anchor/design/DELIVERED.json`, remove the staged copies, and run
  `node tools/anchor-drift.js` (exit 0) and `node tools/street-drift.js` (exit 0). Executor: the central session
  only, as for Living 0. Its own commit, absorbed by the next cut.
- **Why.** Pipeline isolation (§2.1); there is no finding id. It is a process step.
- **depends_on.** Mobile 9 and Mobile 14 checked; no `Mobile 9 fix K` / `Mobile 14 fix K` item open; the delivery
  commit present (`node tools/anchor-drift.js --staged` exits 0 when run from its staged path).
- **Gates.**
  - The window prints `"open":true` just before the copy.
  - Every installed sha equals DELIVERED.
  - Every `.claude/workflows/{filigree,street,mobile}-*.js` sha is unchanged.
  - Both anchor workflows' `mode:'plan'` previews return `reason:'plan'`.
- **UG3/cityCanvasSha.** None. `pipeline_sha` gains two keys; `docs/mobile/baseline.json` and
  `docs/street/gates/baseline.json` keep their older value and are re-measured by their own tracks, never edited
  here.
- **Owner gate.** None.
- **Queue.** Directly after "Atlas reduced motion" (both are post-Mobile-14 atlas-lane items). It may run in the same
  window as Living 0, never concurrently with it.

---

### Anchor 1 · The city-band instrument and the re-measure (tool unit; FIRST BUILD ITEM)

- **Scope.** One tool unit plus measurements. It makes no app edit.
  - `tools/anchor-measure.js` is a thin extension that `require`s the exports of `tools/mobile-capture.js`
    (`startServer`, `launch`, `resolveCdn`, `openPage`, `PROFILES`, `imageDiff`, `pngDecode`; pattern
    `module.exports = {tapOutcome,`). It never edits that tool and takes the same capture lock.
  - Modes:
    - `--probe <id>[,…]`
    - `--static`
    - `--accept FILE --capture F`
    - `--compare A B`
    - `--self-test`
  - Outputs: `docs/anchor/measure/baseline.json` (every probe), `docs/anchor/measure/remeasure.json` (the disputed
    numbers), `docs/anchor/measure/epeshu-fit.json` (the checkpoint table), `docs/anchor/measure/targets.json` (the
    numbers later accept files cite), and `docs/anchor/measure/deferred.json`.
- **What it measures (deterministic tool output).**
  - **P0 setup.** Its own server on a free port (never 8544); profiles desktop 1366x768@1, desktop2x 1440x900@2,
    iphone13 390x664@3 touch, pixel7 where named. It waits for `window.ATLAS.ready`.
  - **P1** setMaxZoom ease-down. **P2** synthetic-to-melded swap. **P4** crossfade residuals (coast and road
    chamfer rms and max). **P5** Hordon/Maeges end state. **P6** exitChart clamp. **P7** mid-fly mask callback.
    **P8** ensureArrival hijack. **P9** #view boot cap. **P10** generation longtasks (advisory). **P11** vector
    cost: a synthetic page sweeping N = 300 / 1,000 / 3,000 / 8,500 vertices, SVG merged by class vs one canvas,
    with counts as gates and times as advisory. **P12** retina base dropout. **P13** seam bands. **P14** clip-path
    on the overlay `<img>`, using a throwaway mutated copy. **P15** river crossings for the 18 plans. **P16** sea
    fill ΔE. **P17** chart-conditioned build time (advisory). **P18** DPR crispness. **P19** era invariance.
    **R1** Leaflet rounding. **R2** the swipe audit, tools-only.
  - **R3** (H2z camera mapping) is recorded `deferred: gated on street=1` in `deferred.json`.
  - **S13** sim fingerprint under a +20 m `cityLabels` shift, against a mktemp copy of `index.html`.
  - **S22** atlas gates vs the sim's `s.entries`, recorded as a baseline.
  - **G0-3** `cityCanvasSha` per point convention for the trio, recorded only and never committed as a baseline.
  - **Static, in the page canvas:**
    - the **anchor-to-ring table** for all 138 anchors (`maps-site/data/city-anchors.json` has 136, plus the
      `CITY_ANCHORS['Summarch']` and `CITY_ANCHORS['Penthelon']` literals). It uses the ring detector on the z5
      tiles, under convention (a) ring centre, with (b) and (c) alongside;
    - the **Epēshu fit sweep**: scale 0.60-1.00 in 0.05 steps × centre shift 0..+8 E in 1 px steps;
    - **coast rms** both ways against the print water mask, plus the band 1 and band 2 areas at each cell;
    - the sim label spread at each cell;
    - the **Sun Road** median offset;
    - **POI/halo coherence**.
- **Why.** The dossier ran no browser: "No browser was run". 184 of 354 items are disputed. These are the targets
  that rest on disputed numbers:
  - `shift:canon-art-fit-by-box` D
  - `shift:catchment-swap-pop` D
  - `shift:synthetic-to-melded-swap` D
  - `shift:view-hash-lossy` D (the checks disagree on the boot cap)
  - `shift:ensurearrival-hijack` D
  - `shift:setminmax-zoom-race` D
  - `shift:midfly-mask-callback` D
  - `shift:svg-css-scale-bloom` D
  - `shift:gen-jank-frame-drops` D
  - `gap-G0:G0-2` D (Sokundo and Kanae rings)
  - `gap-G0:G0-15` D (scale criteria)
  - `gap-G0:G0-18` D (DPR softness)
  - `gap-G8:G8-1..11` D (clip and fill)
  - `gap-vecbudget:C3` D, `C4` D
  - `gap-print:vop-01` D (Sun Road 31.3 px)
  - `gap-G7:G7-9` D, `G7-10` D

  Survived anchors for the method: `shift:maxzoom-ease-down` S, `gap-coasts:tc-4` S (3.58 rms at 0.6x+3E),
  `gap-G0:G0-12` S (seam 91.9 / 74.4 px²), `gap-G0:G0-3` S, `gap-G0:G0-1` S (45/2/4).
- **depends_on.** Anchor 0.
- **Gates and absolute targets.**
  - Two full runs give 0 differing keys under `--compare` outside the `timing` and `shots` blocks.
  - `--self-test` exits 0.
  - Coverage: every id in {P1, P2, P4-P19, R1, R2, S13, S22, G0-3} has a record with `status: measured` or
    `deferred` plus a reason. P3 does not exist; R3 is deferred.
  - `remeasure.json` has one row per disputed id listed above, each with `dossier_value`, `measured`, `unit`,
    `delta`, `verdict ∈ {confirmed (|delta| ≤ tolerance), revised}`. Tolerance: ±10% or ±0.5 atlas px, whichever is
    larger.
  - `epeshu-fit.json` has all 9 × 9 cells, each with coast rms both ways, band 1 and band 2 areas, label-spread
    ratio and `cityMaxZ` at that scale. It reproduces `gap-coasts:tc-4` at 0.6x+3E within ±0.25 atlas px rms; if it
    does not, the item fails and the cause is written down.
  - App and data tree digest of `index.html`, `maps-site/**` unchanged; `atlas_fn_sha` and `cityCanvasSha` equal
    to the reference.
- **UG3/cityCanvasSha.** None. G0-3 re-hashes the trio in-page under changed `ATLAS.cityAnchors` and discards the
  result. That probe runs only in the instrument's own browser, never in a mobile capture.
- **Owner gate.** None. It produces the checkpoint table.
- **Queue.** Right after Anchor 0, in Window A.

---

### Anchor 1o · Epēshu's scale (OWNER CHECKPOINT, non-blocking for 2 and 3)

- **Scope.** No build. The central session shows the owner `epeshu-fit.json`:
  - three or four columns between 0.6x and 1.0x, with the coast fit (about 0.6x, 3.58 atlas px rms) and the sim fit
    (about 1.0x) at the ends, each re-measured;
  - for each column: coast rms (art→print and print→art), band 1 and band 2 area, label-spread ratio, `cityMaxZ`
    and drawn-city hand-off zoom;
  - two screenshots per column at z7.3 and at its `cityMaxZ`, with the print shown through a 50% swipe (R2,
    tools-only).

  The owner picks one scale s ∈ [0.6, 1.0]. The centre shift defaults to the coast-best shift **at that s**
  (AN8b). The session records the answer in `docs/anchor/owner-answers.json` as `"epeshu_scale_chosen":
  {"s":…, "dx_e":…, "dy_s":…, "answered":"YYYY-MM-DD", "from":"docs/anchor/measure/epeshu-fit.json@<sha>"}`.
- **Why.** Owner answer 2026-12-24 `epeshu_scale`: "the owner picks a scale inside 0.6-1.0x then". Settles OQ8 (a)
  and, by default, OQ8 (b) and (c). Evidence: `gap-coasts:tc-4` S; `gap-G0:G0-15` D (coast shape cannot choose the
  scale: free fit hits its search edge); `docs/anchor/epeshu-scale-vs-sim.json` `scale_criteria` (label spread
  ratio 1.12, or 0.94 without Fairy Arch; built-up extent 1.53-1.63x).
- **depends_on.** Anchor 1.
- **Gate.** The answer is present and well-formed; `s` is in [0.6, 1.0]; `from` names the measured file's sha.
  Anchor 4 refuses (`blocked`) without it.
- **Owner gate.** YES. This is the only new owner gate in the plan.
- **Queue.** Raised as soon as Anchor 1 lands. Anchors 2 and 3 do not wait for it.

---

### Anchor 2 · The camera stays where the reader leaves it (lifecycle, a few lines)

- **Scope.** `maps-site/index.html` only, in non-pinned functions.
  - **One helper `capAt(x,y)`.** It returns, for an atlas point: Z_OPEN_MAX outside every catchment; the city's
    `cityMaxZ(a,reg.w,reg.h)` inside one; later Z_STREET where a drawn city exists (Anchor 7/8 extend the helper,
    they do not fork it). `worldCityUpdate` and every fly entry share it.
  - **Owner answer 3** in `worldCityUpdate`. The line `if(Math.abs(map.getMaxZoom()-allowed)>0.001)
    map.setMaxZoom(allowed); // Leaflet eases down` becomes "allowed = max(capAt(centre), map.getZoom())". The cap
    ratchets down only as the reader zooms out.
  - **Catchment hysteresis** in `nearestCity` use. Enter at ≤3 FOOT_R as today; keep the current city until it is
    >3.5 FOOT_R away **and** a rival is ≥0.5 FOOT_R closer.
  - **A per-descent arrival token.** `ensureArrival` checks a token that any user `dragstart`, `zoomstart` from
    wheel or pinch, or a new fly invalidates. It never `setView`s after the reader has taken over.
  - **`exitChart`.** Restore min and max without the queued animated zoom. Set `map.options.minZoom/maxZoom`, then
    `setView`, then fire the update, so the saved centre and zoom survive (pattern `map.setMinZoom(s.minZoom);
    map.setMaxZoom(s.maxZoom);`).
  - **`#view` boot.** `handleHash`'s `#view=` path raises the cap to `min(request, capAt(dest))` before its
    `setView`, so a link lands where it says.
  - **The fly clamp.** Every fly entry targets `min(request, capAt(dest))`: `flyIntoCity`, `flyToMarker`, the
    company and faction flies (`Math.max(map.getZoom(),flyZoom(`), and the gazetteer flies in search and in
    `handleHash` (`revealZoom('Settlements')`). Only fly entries may lower zoom, because they are reader requests.
  - **The mid-fly mask callback.** `ensureCityGen`'s callback calls `worldCityUpdate()` only when no fly is in
    progress (the token), so the eager overlay is not dropped at z ≤ 6.5.
  - **The synthetic-to-melded swap.** Only if P2 measured a POI destination error >2 screen px: the hot-swap waits
    for `moveend`, and the open POI destination is re-resolved after it.
- **Why.**
  - `shift:maxzoom-ease-down` S (dz up to 3.0).
  - `shift:catchment-swap-pop` D.
  - `shift:ensurearrival-hijack` D.
  - `shift:setminmax-zoom-race` D (1113 atlas px).
  - `shift:view-hash-lossy` D.
  - `shift:midfly-mask-callback` D.
  - `shift:synthetic-to-melded-swap` D.
  - `own-atlas:a3` D: nobody owns the ease-down.
  - Owner answer `auto_zoom_out` ("the zoom cap never drops below the current zoom … ships with the registration
    work") settles OQ13.
- **depends_on.** Anchor 1 (baseline numbers). It does not depend on the checkpoint.
- **Gates and absolute targets** (tool: `anchor-measure.js --probe`; desktop and iphone13):
  - **P1.** After `ATLAS.descend('Kanae')` then `panBy([1800,0])`, and after a drag at z9 from Epēshu into open sea:
    |Δzoom| ≤ 0.001 for 3 s without input. Was ~2.3 / 1.885 dz; to re-measure.
  - **Seeded tour.** A seeded 40-step pan and zoom tour over 12 cities: on every `zoomend`/`moveend`,
    `getMaxZoom() ≥ getZoom() − 1e-6`; 0 zoom changes not caused by input.
  - **P8.** With a synthetic drag at t=300 ms into `ATLAS.descend('Epēshu')`: 0 `setView` calls after the drag, and
    the view stays where the drag left it. Was a ~4.7-level teleport; to re-measure.
  - **P6.** `ATLAS.chart('Epēshu')` then `ATLAS.exitChart()`: the centre is within 1 atlas px of the saved centre and
    |Δzoom| ≤ 0.001. A following `ATLAS.fly('Kanae')` lands within 0.5 zoom of its target. Was 1113 px; to
    re-measure.
  - **P9.** `#view=1236,1415,9.5` lands within 0.5 atlas px and 0.01 zoom. A request above `capAt` lands at `capAt`
    ±0.001. To re-measure.
  - **P7.** The `.leaflet-pCity-pane img` count is never 0 between fly start and `moveend` on a cold
    `ATLAS.descend('Sokundo')`.
  - **Catchment.** An oscillation ±0.25 FOOT_R across the Sokundo/Kanae bisector at z7.6, 10 cycles: ≤1 overlay
    swap. Today's count is to re-measure.
  - **Fly clamp.** Each of the six fly entries lands at ≤ `capAt(dest)` + 0.001.
  - **P2, if fixed.** The POI destination error after landing is ≤ 2 screen px.
  - **Identity** (mobile-capture block): every key equals `A2-before` with an empty `declared_change_keys`. The tap
    views stop at `city_z6_15` (`const TAP_VIEWS = [`), below the 6.8 overlay fade, so none should move.
- **UG3/cityCanvasSha.** No pinned function is touched, so `atlas_fn_sha` is unchanged. `cityCanvasSha` must be
  unchanged on all five profiles: the capture's trio descend settles on the melded plan either way. Flag-1 literals
  (`var Z_STREET=`, `function worldOpacityUpdate`, `window.ATLAS=`) are kept; add, never rename.
- **Owner gate.** None. Owner answer 3 is applied. Hysteresis margins, the token and the clamp are AN defaults.
- **Queue.** Window A, after Anchor 1.

---

### Anchor 3 · Rings, not labels: the anchor table, Summarch, Hordon (data)

- **Scope.**
  - **`tools/anchor-data.js`.** Offline and deterministic: it reads `docs/anchor/measure/baseline.json`'s
    anchor-to-ring table and a reviewed by-name exception table, and writes data only.
  - **`maps-site/data/city-anchors.json`.** The 45 "move" rows minus two groups. The held rows go to Anchor 6: the
    trio (Tamaron, Sokundo, Kanae; owner answer 5) and the census-dependent rows (Shengo, the six `prov:'trace'`
    records whose marker equals the anchor and both are off print; `gap-G0:G0-4` S). The excluded row is Epēshu,
    whose anchor (1236.1,1415) is frozen in filigree fixture F10 (`own-atlas:b3` D) and is registered by Anchor 4,
    not moved.
  - **Hordon** → its own dot (1124,1690), no longer Maeges' (1139,1730). That resolves filigree R21's "Hordon/Maeges
    anchor" row.
  - **Summarch**, translation only, onto its ring under AN1: (542.0,50.0) by the ring-centre detector. FOOT_R 14,
    north-up. All copies of the literal move:
    - `CITY_ANCHORS['Summarch']={atlasX:523,atlasY:58` in `maps-site/index.html` (one line);
    - `maps-site/data/factions.json` (`"x": 523, "y": 58`, the Allhammers seat);
    - every `"joined": {"label": "Summarch", "x": 523, "y": 58}` in `maps-site/data/party.json`;
    - the `(523,58)` waypoint in `maps-site/data/party-route.json`.

    The second visit at (545,80) is left alone on purpose (OQ7).
  - **The twins alias table** `docs/anchor/data/twins.json`. Faction seats and route pips copied from a town's old
    coordinate move with it. Example: the Epēshu route pip and three faction seats at (1222,1404), 17.9 px from the
    ring, go to the ring. The Sepos waypoint (410.6 px off) is **kept by default** and recorded: it is a party-route
    fact, not an anchor twin.
  - **Drāmūz:** fix the marker in `maps-site/data/maps_markers.json`, keep the anchor. **Paga:** re-snap both
    records to the printed ring near (2074,809), refined by the detector.
  - **Keeps with an explicit `offDot` reason:**
    - Penthelon, because moving it needs a non-colour land source inside the pinned `sampleCityMask`
      (`gap-anchor:C3` S);
    - Sjefenhold, Kolens and Ūmak-nūs-Ion, which are uncharted (no ring under them).
  - **Regenerate:** `maps-site/data/gazetteer.json` with `node tools/build-gazetteer.js` (17 anchor-only names;
    `gap-consumers:C11` D); the offline manifest with `node tools/build-offline-manifest.js --atlas`, then `--check`.
- **Why.**
  - `shift:anchor-on-label` S.
  - `shift:summarch-anchor-literal` S (19.9 px, about 196 screen px at z7.3).
  - `shift:hordon-maeges-duplicate` S (Maeges never selected).
  - `gap-G0:G0-1` S (45/2/4).
  - `gap-anchor:C1`/`C2` D (the glyph is the truth; derive offline, no runtime marker-wins rule).
  - `gap-anchor:C6` D (six approach sets change; only invented plans show it).
  - Settles OQ1 (a, with held rows), OQ2 (b), OQ3, OQ4 and OQ7 by default (AN2-AN7).
- **depends_on.** Anchor 1 (the ring table). It does not depend on the checkpoint, Anchor 2 or Census second pass:
  the census-dependent rows are held.
- **Gates and absolute targets.**
  - **Rings.** Every moved anchor is ≤ 0.5 atlas px from its detected ring centre.
  - **Counts.** After the edit, the anchors > 3 px from a ring are exactly the set {held ∪ keeps ∪ Epēshu-if-off}.
    The tool lists it, and 0 rows are unlisted.
  - **Summarch.** The literal and every twin equal (542.0,50.0) ±0.25. The count of the pair `523`/`58` in
    `maps-site/index.html` and `maps-site/data/{factions,party,party-route}.json` is 0. `lexicon.json`'s
    unrelated `523` is not a twin.
  - **Hordon.** It is ≠ the Maeges anchor. P5 cold `#chart=Maeges` shows Maeges' plan, with the largest unrequested
    Δzoom ≤ 0.15. Was a 2.33 dz yank; to re-measure.
  - **P4 at Summarch.** The ring-dot to plan-centre offset at z7.3 is ≤ 1 atlas px.
  - **Determinism.** Two runs of `anchor-data.js` are byte-identical. The gazetteer and manifest regenerate
    byte-identically on a rerun.
  - **Identity** (mobile-capture block). Only keys from the rehearsal diff are declared; gazetteer-fed search rows
    are expected to move, others are not expected. `atlas_fn_sha` and `cityCanvasSha` are equal to `A3-before` on
    all five profiles.
- **UG3/cityCanvasSha.**
  - Unchanged by construction: `cityCanvasSha` hashes only the trio (`for (const n of ['Tamaron', 'Sokundo',
    'Kanae'])`, and B0 lists only those three keys), and the trio is held.
  - The scope check refuses any edit to an approach polyline within 2.5 FOOT_R of a trio anchor, because
    `cityApproaches` reads `APPR_POLYS` and the trio's gates would change.
  - Declared in the accept file as an explicit leaf: `atlas.*.cityCanvasSha == A3-before`.
- **Owner gate.** None; AN1-AN7 are defaults, overridable in `docs/anchor/rulings.json`.
- **Queue.** Window A, after Anchor 2 (either order works; data and code touch disjoint lines). It must land before
  "Living · the sheet-wide sea mask (tool)", whose `--check` reads `city-anchors.json` (`gap-anchor:C5` D: 14 → 21
  of 38 pass).

---

### Anchor 4 · Epēshu registered: one record, a print-land clip, a sea fill

- **Scope.**
  - **`maps-site/data/city-registration.json`**, written by `tools/anchor-data.js --register` from the recorded
    owner answer. It holds:
    - `{"Epēshu":{"s":…,"dx":…,"dy":…,"convention":"ring-centre","from":"<epeshu-fit sha>"}}`;
    - `"clip"`: an offline percent polygon, the print-land ring minus the band-2 region, islet-filled, DP 0.25 or
      0.5 per P14;
    - `"fill"`: the band-1 sea polygon as an inline SVG `data:` URL plus its atlas bounds.
  - **`maps-site/index.html`**, a few lines in non-pinned code.
    - **`cityBox(a,w,h)`** reads the record when the anchor carries one. Attach it at init as `a._reg` from the
      loaded file, keyed by `cityAnchorKey`. The record is not written into the anchor coordinates, so F10's anchor
      stays (1236.1,1415). `cityBox` is the single reader. That makes these follow without edits: `ensureCityOverlay`
      (bounds), `buildWorldPOIs` (halos), `worldPOICoord` (deep links and the `flyIntoCity` POI destination), and
      `washMake` (`var box=cityBox(a,reg.w,reg.h),f=1.7;`, pinned and untouched).
    - **`cityMaxZ`** calls `cityBox` instead of repeating `footR`. At s it rises by −log2(s): 10.62 at 0.6x
      (`gap-G0:G0-17` S).
    - **`ensureCityOverlay`** sets the clip as a CSS `clip-path: polygon(…)` on the overlay element (P14), and adds
      the fill as `L.imageOverlay(fillUrl, b, {pane:'pCityWash', zIndex:2, interactive:false})` riding
      `overlayOpacity` (`gap-G8:G8-5` S).
    - It never calls `registerCityOverlay` a second time (`gap-mobile:C3` S), never touches
      `art/overlay-Epeshu.jpg`, and keeps the `registerCityOverlay('Epēshu','art/overlay-Epeshu.jpg'` literal
      (A-U11's acceptance: "registerCityOverlay literal kept").
  - **Manifest:** regenerate `--atlas`, then `--check`.
- **Why.**
  - `shift:canon-art-fit-by-box` D (8.48 rms today, 84 screen px at z7.3; to re-measure).
  - `shift:canon-hard-edge-seam` S.
  - `gap-consumers:C9` S (one record or the halos split from the art).
  - `gap-G0:G0-12` S (bands 91.9 / 74.4 px² at 0.6x+3E).
  - `gap-G0:G0-11` S (warp rejected).
  - `gap-G8:G8-5` S (fill pane).
  - `own-atlas:b5` S (`cityBox` is unpinned: a blind spot, so the change is **declared**, not hidden).
  - Owner answer `epeshu_scale` (the chosen s). OQ9, OQ10 and OQ11 are defaulted by AN9-AN11.
- **depends_on.** Anchor 1o recorded (otherwise `blocked`), Anchor 2 (`capAt` reads the new `cityMaxZ`) and
  Anchor 3. Mobile 6 must have passed so that A-U11 is not open; Mobile 14 already implies it.
- **Gates and absolute targets** (Epēshu, desktop and iphone13, z7.3 and at the new `cityMaxZ`):
  - **Coast (P4).** Chamfer rms art→print ≤ `epeshu-fit[s].art_to_print` + 0.25 atlas px, and print→art likewise.
    The value is to re-measure; static: 3.58 / 5.30 at 0.6x+3E.
  - **Seam (P13).** With clip and fill, visible band 1 ≤ 2 atlas px² and band 2 ≤ 2 atlas px². Static was 91 / 75 at
    0.6x+3E; to re-measure.
  - **Fill (P16).** Mean screen RGB in band 1 within ΔE ≤ 5 of the print sea mean [159,152,117]. The wash measures
    14.1. The fill stays above the wash after a forced `washRefresh`.
  - **Clip (P14).** It tracks the image through a button zoom, a pinch and `ATLAS.descend('Epēshu')`: the clip edge
    is ≤ 1 screen px off the image edge it was cut from, on every rAF. There is no hairline: no ring of print-sea
    pixels wider than 1 screen px at the clip edge.
  - **Coherence.** For all 19 POIs, `worldPOICoord` equals the overlay's own mapping of the chart point ±0.01 atlas
    px. The halo centre is ±0.5 screen px from its painted badge at z9.
  - **Cap.** `cityMaxZ(Epēshu)` = 4 + log2(3072/(52·s)) ±0.001.
  - **R1.** Image corners against the projected `cityBox` corners ≤ 1 screen px.
  - **P19.** The overlay, clip and POIs move 0 px across `setEra` modern/war/imperial.
  - **Identity.** The mobile-capture block equals `A4-before` except rehearsal-enumerated keys, expected none. The
    tap views stop at z6.15, where the overlay opacity is 0.
  - **Pins.** F10's anchor is unchanged. `atlas_fn_sha` is unchanged; `cityCanvasSha` is unchanged (canon art is
    never hashed). TILES_V is unchanged: no raster bytes.
- **UG3/cityCanvasSha.** No pin moves. The accept file **declares** that `washMake`'s output bounds change through
  `cityBox` (the `own-atlas:b5` blind spot). It also declares that the wash stays centred on the anchor: `washMake`
  reads `a.atlasX`, so it follows the scale but not the translation. That is a known ≤ 8 px offset inside a 1.7×
  halo, measured and reported, not fixed.
- **Owner gate.** It consumes the 1o answer and raises no new question.
- **Queue.** Window A, as soon as 1o is recorded and before Filigree 3. Otherwise it heads Window B.

---

### Anchor 5 · Registration review (anchor-review)

- **Scope.** `anchor-review` over Anchors 1-4: the whole diff, the captures and the measure files. The lenses are:
  registration numbers, camera behaviour, desktop/phone identity outside footprints, pins and determinism, data
  twins, and voice. Docs-only. It writes `docs/anchor/review/registration.json`.
- **Why.** The mobile precedent: majors surface in a lane review, not unit by unit.
- **depends_on.** Anchors 2, 3 and 4 checked. If Anchor 4 slipped to Window B, Anchor 5 still reviews 1-3, and a
  short Anchor 4 delta is added to Anchor 9.
- **Gates.**
  - Every accept file of 1-4 re-scores green on a fresh capture.
  - `tools/anchor-measure.js --compare` against the item captures shows 0 drift.
  - There is no surviving blocker or major.
  - "Anchor later · …" entries from `deferred.json` are inserted directly above this item before it runs.
- **UG3.** Re-checked: no pin and no `cityCanvasSha` change across 1-4.
- **Owner gate.** None.
- **Queue.** The end of Window A, before Filigree 3. It ideally lands before Filigree 2, so the spec sees registered
  cities.

---

### Anchor 6 · The trio onto their rings, and the one re-cut (after the table map)

- **Scope.**
  - **`maps-site/data/city-anchors.json`:**
    - Tamaron → ◉ (1659,1554), Sokundo → ○ (1478.0,1450.0) and Kanae → ○ (1523.0,1490.0), each refined by the
      AN1 detector after a crop check (O5);
    - the census-held rows (Shengo, the six `trace` records), now resolvable because "Census second pass" is a
      Filigree 3 prerequisite (R11) and so is checked;
    - re-measured `sea.side` / `sea.distPx` for each moved row.
  - Gazetteer and manifest regenerated.
  - **The one `cityCanvasSha` re-cut**, done by the central session, never by an anchor agent. Anchor never writes
    `docs/mobile/**`. It is recorded the way the mobile README records a reference: "Baselines: B0 … R1 … final.json
    … and a rebase whenever a non-mobile commit changes an app file". That means a reference capture of all five
    profiles plus one `baselines` entry naming the new trio hash. Later mobile runs (Mobile later items, the
    Filigree 3/4 phone gates) compare against it.
- **Why.** Owner answer `trio_recut` ("only after the filigree table map is built") settles OQ6 (b).
  `gap-consumers:C5` D (the trio move changes `cityCanvasSha` on every profile); `gap-G0:G0-3` S (convention before
  re-cut); `gap-G0:G0-2` D (ring targets; to re-measure); `gap-G0:G0-4` S (the census before or with); filigree
  `density-bible.json` B-55 (coast C1 is Epēshu - Sokundo - Kanae - Rhup - Tamaron, so moving them before the table
  map would churn sheet one).
- **depends_on.**
  - "Filigree 4 · Review → punch list" checked, so Filigree 3 no longer holds `maps-site/`;
  - Anchor 5;
  - "Census second pass" checked (implied by Filigree 3's R11);
  - no Street 3/4, Living 3 or sea-mask run live.
- **Gates and absolute targets.**
  - **Rings.** Each trio anchor and each census row is ≤ 0.5 atlas px from its ring.
  - **G0-3 rerun.** The hash under AN1 is recorded, and the other two conventions differ from it, as
    G0-3-predicted. This confirms the convention was ruled before the cut.
  - **The hash moves once.** `cityCanvasSha` changes on all five profiles, and the new value is equal within each
    DPR class (dpr 1 and dpr > 1; mobile README: "a 1x desktop is its own class").
  - **Everything else is equal.** All other mobile-capture keys equal `A6-before`. `atlas_fn_sha` is unchanged.
  - **Sea mask.** The living sea-mask rule pass set is recomputed and handed over: `docs/anchor/handoff/sea-mask.json`.
  - **P15** is re-run at the moved trio and census rows.
- **UG3/cityCanvasSha.** **Declared change** of `atlas.<profile>.cityCanvasSha` on all five profiles, with the
  reason, the owner's answer, the date and the new hash. It is the only `cityCanvasSha` change in the track.
- **Owner gate.** Already answered (yes, after the table map). No new question.
- **Queue.** Head of Window B: directly after Filigree 4 and before Street 3 starts, or between Street 3 runs.
  It goes before "Living · the sheet-wide sea mask (tool)" and before Living 1.

---

### Anchor 7 · Detail past the chart: the drawn Epēshu and Summarch, traced from the DM's charts

- **Scope.** Four units, in order.
  1. **7.1 tracer** `tools/anchor-trace.js`, offline and deterministic. Input: the deepest level of
     `maps-site/charts/epeshu` (3914×4200) and `maps-site/charts/summarch` (4245×3951), decoded through pinned
     ImageMagick to PPM (the `tools/art-previews.js` precedent). Steps:
     - palette classes: water, ground or hinterland, building, tree, field, and Summarch's wall ring;
     - the 28 POI badges and the legend in-filled from neighbours before classing;
     - contour plus Douglas-Peucker at three LODs (DP 2 / 1 / 0.5 chart px);
     - chunking on a fixed chart-px grid;
     - output `maps-site/cities/{epeshu,summarch}/<lod>/<cx>_<cy>.json` (delta-int quantized) and `manifest.json`.

     The charts hold no street network (lanes are unpainted ground), so streets are drawn as the negative of ground
     and are not traced as lines.
  2. **7.2 layer.** One custom Leaflet layer in `maps-site/index.html`, `cityDraw`, with its own `<canvas>` appended
     to the existing `pCity` pane. It has no `createPane` and no WebGL.
     - It re-projects on every `zoom`, `move` and `zoomanim` frame, so it never CSS-scales (the
       `shift:svg-css-scale-bloom` D mechanism).
     - Strokes are in screen px.
     - Each frame it draws only the chunks intersecting the view, at the LOD for the zoom, merged by class into one
       path per class.
     - Every building and POI footprint keeps a stable id.
  3. **7.3 Epēshu data.** Traced chunks are placed through `cityBox`, that is through the Anchor 4 record. The chart
     → atlas transform is the same one the overlay uses (`own-sim:S28`: the overlay and the chart have the same
     aspect).
  4. **7.4 Summarch data.** The same, through its translated anchor.

  **Interactivity.** The 28 named POI footprints become resolver candidates through one hook in the coarse-pointer
  resolver (pattern `function near(x,y,mi){`), with the footprint centre as glyph centre. Each opens its existing
  card (`openWorldPOI`). On desktop the footprint outline shows on hover only (R7). Nothing is drawn at rest beyond
  the city drawing itself, and there are no labels on blocks (R4). Plain buildings carry ids but open no card (AN19).

  **Band.**
  - The hand-off zoom is `z_hand = cityMaxZ(record) − 1`: the raster's sharp limit at DPR 2. It is one absolute zoom
    on every device (AN15), following the owner's "same zoom everywhere" in `docs/mobile/owner-answers.json`
    `q1_2026_10_07`.
  - Values: Epēshu 9.62 at s 0.6 and 8.885 at s 1.0; Summarch 4+log2(3072/28) − 1 = 9.78.
  - Crossfade raster→drawn over [z_hand − 0.125, z_hand + 0.125], within R6's 0.25-zoom ease.
  - `capAt` returns Z_STREET 11.5 inside a footprint that has a drawn city.
  - Fly targets still land on the painted view (`cz − 0.5`), so the painted chart stays the city view and the
    drawn city is reached by the reader's own zoom.

  **Delivery.** `?t=VEC_V`, a new version token separate from TILES_V, so the 3,364 rasters are not refetched
  (`gap-G0:G0-13` D). Chunks are fetched only past z_hand − 0.25. The manifest is regenerated.
- **Why.**
  - Owner answers `mfcg_sources` (none: trace), `vector_city` (OQ18 d: detail past the chart's zoom, clickable) and
    `vector_city_scope` settle OQ17, OQ18 and the scope.
  - `docs/anchor/dm-chart-vector-budget.json` `verdict`: full-building Epēshu is 27,763 features / 177k vertices at
    DP 1, 20.8× the 8.5k live ceiling; Summarch is 4.6×. So view-centre chunks and LOD are mandatory, not optional.
  - `gap-G7:G7-9` D (through `cityBox` the trace misregisters like the raster, so the record is used).
  - `gap-G0:G0-18` D / `gap-G0:G0-17` S (DPR softness, which is why the band starts at the sharp limit).
  - `own-atlas:d3` S (one tap resolver).
- **depends_on.** Anchor 4 (the record and the scale), Anchor 6 (Window B open), Anchor 2 (`capAt`).
- **Gates and absolute targets.**
  - **Determinism.** Two tracer runs are byte-identical. `docs/anchor/geom/dm.json` records sha256 per chunk and per
    manifest, and the browser-loaded manifest sha equals it.
  - **Fidelity, per class against the source raster** (to re-measure from `dm-chart-vector-budget.json` `variants`):
    - Summarch building IoU ≥ 0.95 at DP 1;
    - Epēshu building IoU ≥ 0.96 at the deepest LOD (DP 0.5);
    - water IoU ≥ 0.98 both cities;
    - 0 traced buildings intersect a POI badge disc after in-fill.
  - **Registration.** The drawn water edge against the overlay's own water edge at z_hand is ≤ 1 screen px. The
    drawn coast against the print is within the Anchor 4 measured rms + 0.25 atlas px. The drawn city inherits the
    record; it is never refitted.
  - **Phone frame budget** (deterministic counts, iphone13 390x664@3):
    - ≤ 8,500 vertices and ≤ 6 class paths per frame at any zoom in [z_hand, 11.5], over a scripted pinch and a
      pan across the city;
    - ≤ 4 chunk fetches in flight;
    - first view at z_hand ≤ 150 KB gzip fetched; each chunk ≤ 32 KB gzip; all of Epēshu ≤ 320 KB gzip.

    Frame ms at 4× CPU is advisory, with a target p95 ≤ 10 ms (P11's 10-15 ms bar), confirmed by Anchor 10.
  - **Band.** At z_hand − 0.2 the drawn layer has opacity 0 and draws 0 vertices. At z_hand + 0.2 the raster
    opacity is 0. 0 unrequested zoom changes inside the band.
  - **Interactivity.** City tap fixture at z_hand + 1 on iphone13 and pixel7: 0 wrong-card taps over the 28
    footprints; a chooser iff ≥ 2 centres within 22 px. Rest-state render with no pointer: 0 halo pixels and 0 text
    nodes in the layer.
  - **Identity.** Below z_hand − 0.25 every mobile-capture key equals `A7-before`; the drawn layer fetches 0 bytes
    there. The clock tokens stay 1 / 2 (no `requestIdleCallback` added).
- **UG3/cityCanvasSha.** Clear by construction:
  - the traced data is a static canon asset and enters no generator;
  - the geometry lives in its own registry (`CITYVEC`), never in `CITYREG`, so the capture's `prov 'invented'` /
    `data:` hash walk never sees it;
  - the five pins are untouched;
  - the accept file asserts `cityCanvasSha == A7-before`.
- **Owner gate.** None.
- **Queue.** Window B, after Anchor 6, between Street 3/4 runs if they have started (never beside one), and before
  Living 1 freezes its LV views.

---

### Anchor 8 · Detail past the plan: every generated town drawn from its own seeded plan

- **Scope.** Two units. `maps-site/index.html` only; no new data files.
  1. **8.1 `genCityGeom(name,t,a,mask)`.** A new sibling function. It runs the **pinned `genCityCanvas` under a
     recording 2D context**: a canvas whose `getContext('2d')` records path ops and transforms, swapped in only
     around the synchronous call, inside try/finally. It turns the op log into classed geometry:
     - building, lane, primary road, wall run, tower, tree and gate, in plan canvas px;
     - water from the same `mask` by a deterministic contour, because `genCityCanvas` paints water as raster
       (`rasterOnlyOps` in `generated-plan-vector-budget.json`).

     The same draws give the same plan as the raster, by construction. When Filigree 3 edits `genCityCanvas`
     (B-35 park voids, `built_grain`), the recorder follows without a fork. It never edits or forks the generator,
     never registers into `CITYREG`, and never touches `MASKQ[key].applied`.
  2. **8.2 band and hash.** The `cityDraw` layer from Anchor 7 hosts one generated town at a time: the current
     `CITYVIEW` town. Geometry is built after `moveend` once the reader passes z_hand − 0.5, using `setTimeout(…,0)`
     chunks, never `requestIdleCallback` (a wide clock token), and is cached per town.
     - Per-town geometry hash: sha256 of the canonical quantized geometry JSON.
     - `tools/anchor-geom.js` computes all of them in node by extracting `genCityCanvas` and its helpers from
       `maps-site/index.html`, the way the dossier's budget probe did (a stubbed context, same op log twice), into
       `docs/anchor/geom/towns.json`. There are 136 rows: 17 towns, 116 villages and 3 ruins
       (`generated-plan-vector-budget.json` `population.counts`).
- **Why.** Owner answer `vector_city_scope` ("every generated town gets one drawn from its own seeded plan").
  - `gap-vecbudget:C8` D: `genCityCanvas` returns no geometry, so a sibling is needed, and it must not be an edit of
    the pinned function.
  - `gap-vecbudget:C5` S: buildings are 1-2 screen px in the fade band, so no vector below about z8. The band starts
    above 9.
  - `gap-vecbudget:C3` D: 715-2,065 features, viable merged into 11-30 paths.
  - `own-atlas:c4` D: replacing the `data:` canvas would null `cityCanvasSha`, so the drawn town sits beside it.
- **depends_on.** Anchor 7 (the layer, the resolver hook, `capAt`), Anchor 6 (trio anchors final), Filigree 4
  (generator final).
- **Gates and absolute targets.**
  - **Band.** z_hand = `cityMaxZ(kind)` − 1, the same on every device: town 9.19, village 9.83, ruin 10.00 (GEN_SIZE
    2048 / 2·FOOT_R). Crossfade ±0.125. `capAt` returns 11.5 inside the footprint.
  - **Hashes.** All 136 `towns.json` hashes are reproduced in the browser on desktop. The hash is equal across all
    five profiles (no DPR or viewport leak). Two node runs are byte-identical.
  - **Fidelity.** The geometry rasterised at plan resolution against the plan raster `data:` image: per-class IoU ≥
    0.98 for buildings, roads and walls, on a fixed sample of 12 towns (4 per kind, seeded pick). To re-measure;
    a recorder mismatch is a fail, never a reason to fork.
  - **Registration.** The geometry is placed through the same `cityBox` frame as the raster: corner offset against
    the overlay at z_hand ≤ 0.5 screen px.
  - **Phone frame budget** (counts, iphone13):
    - ≤ 30 class paths and ≤ 8,500 vertices per frame;
    - build ≤ 1 task per 4 ms slice, cache hit on re-entry;
    - 0 bytes fetched.

    Frame ms at 4× CPU is advisory (p95 ≤ 10 ms).
  - **Interactivity.** Each generated POI (`gen.pois`) footprint is a resolver candidate; 0 wrong-card taps in a
    12-town fixture. Nothing at rest, no labels (R4, R7).
  - **Pins.** `atlas_fn_sha` is unchanged. `cityCanvasSha` equals `A8-before` (the post-Anchor-6 re-cut) on all five
    profiles, which proves the recorder left `CITYREG` and the trio's `data:` URLs untouched. Clock tokens are
    unchanged. No `W.rng` and no `Math.random`.
- **UG3/cityCanvasSha.** It calls the pinned `genCityCanvas` and does not edit it, so the source sha is unchanged.
  It runs on the name's own `xmur3(name)` → `mulberry32` stream, a fresh closure per call, so no shared stream is
  perturbed. Declared leaves: `atlas.*.cityCanvasSha == A8-before`, `atlas_fn_sha.* == A8-before`.
- **Owner gate.** None.
- **Queue.** Window B, after Anchor 7, between Street 3/4 runs, before Living 1.

---

### Anchor 9 · Drawn-city review (anchor-review)

- **Scope.** `anchor-review` over Anchors 6-8, plus Anchor 4 if it slipped. The lenses are: band and hand-off,
  registration inheritance, phone counts, determinism and hashes, resolver and R4/R7, delivery bytes, and voice.
  "Anchor later · …" entries are inserted above it first.
- **Gates.**
  - Every accept file of 6-8 re-scores green.
  - `docs/anchor/geom/{dm,towns}.json` reproduce.
  - The one declared `cityCanvasSha` change is the only one.
  - There is no surviving blocker or major.
- **Queue.** The end of Window B, before Living 1.

---

### Anchor 10 · Real-device pass (OWNER-RUN, non-blocking)

- **Scope.** On a real iPhone (Safari) and an Android phone (Chrome), at the table:
  - pinch past Epēshu's and a town's hand-off;
  - fly in and leave;
  - pan out to sea at z9 (no zoom-out);
  - the clip edge at Epēshu (O28: `clip-path` evenodd on iOS);
  - tap a footprint;
  - frame feel.

  Findings go directly above this item.
- **Owner gate.** Owner-run; it is left unchecked and the queue takes the next item. It is not a decision gate.
- **Queue.** After Anchor 9; it may share Mobile 15's session.

---

## 4. Rulings this track needs (`docs/anchor/rulings.json`)

Every ruling is defaulted from evidence and overridable append-only, the living convention. The only owner gate is
AN8a, already answered as a checkpoint. The OQ links show the deduplication against the dossier's OQ1-OQ24.

| id | ruling (default) | OQ | gated? | evidence |
|---|---|---|---|---|
| AN1 | Point convention = **ring centre** (pixel-centre detector on the z5 tiles); Summarch (542.0,50.0) | OQ5 | default | `gap-G0:G0-3` S (convention changes mask, plan and hash, so rule it before any re-cut); `gap-anchor:C1/C2` D (the printed glyph is the truth) |
| AN2 | Anchor table approved as derived by `tools/anchor-data.js` with a reviewed exception table; trio and census-dependent rows held to Anchor 6; no runtime marker-wins rule | OQ1 | default | `gap-G0:G0-1` S; `gap-G0:G0-4` S; `gap-anchor:C1` D |
| AN3 | Penthelon kept off-dot with a fresh stated reason (no new land source in the pinned `sampleCityMask`) | OQ2 | default | `gap-anchor:C3` S |
| AN4 | Paga: both records re-snapped to its printed ring (~2074,809). Drāmūz: fix the marker, keep the anchor | OQ3 | default | `anchor-correction-table.json` verdicts; `gap-anchor:C2` D |
| AN5 | Kolens, Ūmak-nūs-Ion, Sjefenhold kept off-dot with explicit `offDot` reasons (uncharted) | OQ4 | default | `gap-G0:G0-1` S |
| AN6 | Trio moved and `cityCanvasSha` re-cut once, after Filigree 4 (Anchor 6) | OQ6 | **settled by owner** (b, after the table map) | owner-answers `trio_recut` |
| AN7 | Summarch: translation only onto its ring, FOOT_R 14, north-up; literal + factions seat + party `joined` + party-route waypoint move; (545,80) kept; DM-vs-atlas river side mismatch accepted (atlas authoritative), recorded | OQ7 | default | `shift:summarch-anchor-literal` S; ties survived 2/2 |
| AN8 | (a) Epēshu scale chosen by the owner in 0.6-1.0x at checkpoint 1o; (b) centre shift = coast-best at that scale; (c) the atlas city fabric is a drawn symbolisation with no metric scale (the sim is not matched) | OQ8 | (a) **owner checkpoint** (answered "decide after measuring"); (b, c) default | `gap-coasts:tc-4` S; `gap-G0:G0-15` D; `epeshu-scale-vs-sim.json` |
| AN9 | Seam band 2 (chart sea over print land) hidden by cutting it from the clip polygon, so the wash land tone shows; band 1 clipped + sea fill in `pCityWash` zIndex 2 | OQ9 | default | `gap-G0:G0-12` S; `gap-G8:G8-5` S; `gap-G8:G8-6` D (opaque-base option impossible) |
| AN10 | Canon art: translate + uniform scale only; no rotation, no warp, no pre-warped plate | OQ10 | default | `gap-G0:G0-11` S; `gap-G0:G0-14` S |
| AN11 | Modal chart (`enterChart`) stays in its own chart-px frame; Back returns exactly to the saved view (Anchor 2) | OQ11 | default | POLISH "Region-chart zoom-through": "keep modal where the geometry doesn't fit" |
| AN12 | The swipe/opacity audit is tools-only (`anchor-measure.js`), never a URL flag in `maps-site` | OQ12 | default | R7 (nothing at rest) |
| AN13 | Lifecycle: cap never below current zoom (**owner**), plus by default hysteresis (enter 3 / leave 3.5 FOOT_R and a 0.5 FOOT_R rival margin), a per-descent arrival token, the `exitChart` and `#view` fixes, and every fly clamped by one `capAt` | OQ13 | cap: **settled by owner** (a); rest default | `shift:maxzoom-ease-down` S; the disputed lifecycle sources |
| AN14 | Ownership: a standalone anchor track with its own staged workflows; reaches Filigree 2 via a README §7 row; never a `Filigree data —` title (would hold Street 3, ST15) | OQ14 | default | `own-atlas:v2` S; `own-atlas:q1/q2` S |
| AN15 | Drawn-city hand-off z_hand = `cityMaxZ(record or kind)` − 1, the same absolute zoom on every device; 0.25-zoom crossfade; cap Z_STREET inside a drawn footprint; flies land on the painted view | OQ18 (band detail) | default | owner `vector_city`; mobile owner `q1_2026_10_07` "same zoom everywhere"; R6; `gap-G0:G0-17` S |
| AN16 | One custom canvas layer `cityDraw` in `pCity`, re-projected per zoom/move frame, screen-px strokes, view-chunked, merged by class; no SVG city, no new pane, no WebGL | OQ20 (medium part) | default | `shift:svg-css-scale-bloom` D; LC13; `own-atlas:c6` D (pin-safe panes); `gap-vecbudget:C3` D |
| AN17 | Generated-town geometry = a recorder over the pinned `genCityCanvas` (`genCityGeom`), never an edit or fork; geometry outside `CITYREG` | — (open question O43) | default | `gap-vecbudget:C8` D; `own-atlas:c4` D |
| AN18 | Roads: no road re-trace in this track; the Sun Road offset is recorded in `deferred.json` and handed to "Traced road network (USER FLAG)" | OQ15 | default | `gap-print:vop-01` D; a re-trace changes gates and so `cityCanvasSha` |
| AN19 | Hit-testing: only named footprints (canon POIs, generated POIs) are interactive, through the one resolver; buildings carry stable ids, no card; desktop outline on hover only | OQ19 | default | R4, R7, FM4; `own-atlas:d3` S |
| AN20 | LC7 untouched: the drawn city is 2D; the H2z source question goes to Living as a hand-off (§6), not ruled here | OQ20 (LC7 part) | default | `own-sim:S3` D; `own-atlas:c5` S |
| AN21 | The sim stays out: no `cityLabels` move, no `planStreetsFor` change; S13/S22 measured only | OQ21 | default | `own-sim:S12` / `S13` D; `own-sim:S25` |
| AN22 | Names, district deep links and view-state hash keys are not this track's (handed to "Sim ↔ atlas continuity" and Living) | OQ22, OQ23, OQ24 | default | `own-sim:S5-S7`; LC rulings |
| AN23 | Delivery: drawn-city data under `maps-site/cities/` behind its own `VEC_V` token; the manifest regenerated; never a TILES_V bump | — | default | `gap-G0:G0-13` D; mobile D5/D7 |
| AN24 | Scoring: absolute tool targets; central accept files, red before and green in rehearsal; counts gate, times advise; deferred probes become "Anchor later" entries | — | default | mobile lane lesson (8 runs lost); ST8; A-U12 |
| — | Mile constant | OQ16 | out of scope (unchanged) | — |
| — | MFCG sources | OQ17 | **settled by owner**: none, trace | owner `mfcg_sources` |
| — | What the vector city is for | OQ18 | **settled by owner**: (d), clickable, every town | owner `vector_city`, `vector_city_scope` |

---

## 5. Questions for the owner

**None.** The one owner decision is the Epēshu scale (checkpoint Anchor 1o). The owner already asked for it to be
decided after the measuring step, so it is scheduled, not asked again. Every other choice is defaulted from evidence
(§4) and can be overridden in `docs/anchor/rulings.json`.

---

## 6. Cross-track rows

| to | row | when |
|---|---|---|
| **Filigree 2** | **A README §7 "Reuse map" row** (docs-only, central, in a mobile gap now): "city placement/registration → `cityBox` reads the per-city record `maps-site/data/city-registration.json` (Anchor 4); anchors on their printed rings (Anchor 3; the trio after Filigree 4); slice C paints through the record and never edits `cityBox`, the record or `CITYVEC`; past z_hand = cityMaxZ − 1 the drawn city (Anchor 7/8, canvas in `pCity`) is the surface; slice C must not replace `genCityCanvas`'s `data:` output with vectors (`cityCanvasSha`)". Pattern anchor `## 7. Reuse map`; `filigree-2-plan.js` reads it live (`const REUSE = DOCS + '/README.md § "7. Reuse map"'`). No density-bible edit (that would force a Path B re-integration), no new R-id (rulingsMerge ignores it), no `Filigree data —` title. | before Filigree 2 runs |
| **Filigree 3/4** | Anchor 8's recorder follows any `genCityCanvas` edit (B-35 park voids, `built_grain`) with no fork; Anchor 6/8 wait for Filigree 4. R21's "Hordon/Maeges anchor" and "Drāmūz marker" data rows are closed by Anchor 3; a central note stops a duplicate `Filigree data —` insert. B-38 (contours clipped to the chart coast) is left alone; after Anchor 4 the chart coast is registered to the print within the measured rms (O31 stays open, no bible change). | Filigree 2 onward |
| **Living** | (1) **The H2z source**: at the zoom-through, the visible city surface is the drawn city past z_hand and the registered overlay below. Living reads it through one read-only hook, proposed as `ATLAS.cityRecord(name)` → `{box, z_hand, hasDrawn}`. It is added by Anchor 4 and extended by Anchor 7, so living never calls the five pinned functions (LC12). (2) LV5/LV6 are frozen after Anchors 4 and 7 (so before Living 1). (3) The sea-mask `--check` reads `city-anchors.json`: the pass set is recomputed by Anchor 6 (`docs/anchor/handoff/sea-mask.json`). (4) **Pre-existing hazard for the central session:** `docs/research/README.md` no longer matches its sha256 in `docs/living/design/DELIVERED.json` (the anchor research index line). `tools/living-drift.js --staged` still exits 0 (it does not hash DELIVERED), but Living 0's literal prerequisite "every path it lists hashes to its entry" fails. The anchor track never edits a DELIVERED-listed file (`.claude/CLAUDE.md`, `.gitignore`, `docs/research/README.md`); the living owner re-stamps or waives. | Anchor 4 / 6 / 7; before Living 0 |
| **Street / Sim** | Later and separate, not queued: S13 and S22 baselines (Anchor 1) go to Street 1's q11 (`chart-pois.json` vs `cityLabels`). The sim follows the atlas only by an owner-gated LC17-class item after the street hold (AN21). The Blue Temple / Wood Quay pair is noted as a candidate control point (`own-sim:S16` D). ST1 is respected: this track never writes `index.html`. | after Street 4, if ever |
| **Mobile** | (1) `pipeline_sha` gains the two anchor workflows at Anchor 0, after Mobile 9 and 14 with no fix item open, as Living 0. (2) The **one `cityCanvasSha` re-cut** lands in Anchor 6, after Filigree 4. The central session records the new trio hash as the reference later mobile runs compare against (Mobile later items, the Filigree 3/4 phone gates); never before the table map. (3) A-U11: the overlay file and the `registerCityOverlay` literal are kept; Anchor 4 overrides bounds only through `cityBox`. (4) Every drawn-city tap target registers with A-U3's single resolver (FM4). (5) The offline manifest is regenerated by every item that adds a served file. (6) Anchor 10 can share Mobile 15's real-device session. | Anchor 0, 4, 6, 7 |
