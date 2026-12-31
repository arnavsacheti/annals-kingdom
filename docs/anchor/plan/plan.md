# Anchoring: the plan (revision 5, review findings and completeness gaps applied)

Revision 4 of the synthesis. Base: `draft-instrument-first.md` (highest combined judge total, 140), with grafts
from `draft-data-first.md` (137) and `draft-integration-first.md` (122). Revision 4 applies every confirmed finding
of the plan review: lenses evidence (EV1, EV2, EV4, EV6, EV7, EV8, EV10), constraints (C1-C9), owner (OWN-1 to
OWN-7), testability (T1-T12, T14-T16) and feasibility (F1-F17). Where two findings disagreed, §0.3 says which
reading this plan takes and why. A completeness pass then closed seven gaps (§0.4): undeclared mobile byte and
request leaves, the `#view` writer against the mobile reference, the Window B fallback deadlock, the unreachable DM
drawn band, the DM level-of-detail ladder and budget, the hard-coded town count, and two artifacts without an owner.

Sources, all read at the HEAD export (`/tmp/claude-0/s/848456082722/scratchpad/anchor/head`):
- the dossier `docs/anchor/research-dossier.md` (Executive summary, §5-§8, probe list P0-P19), `docs/anchor/findings.json`
  and the companion JSONs (chiefly `generated-plan-vector-budget.json`, `dm-chart-vector-budget.json`,
  `anchors-off-print.json`, `three-coasts-epeshu.json`, `placement-consumers.json`), the digest `docs/research/zoom-anchoring.md`;
- the six owner answers `docs/anchor/owner-answers.json`, plus `docs/mobile/owner-answers.json` (`q1_2026_10_07`:
  "same zoom everywhere"; `releases`: keep work on the feature branch);
- `POLISH.md`; `docs/mobile/{README.md,units.json,state.json}`; `docs/filigree/{README.md,rulings.json,density-bible.md}`;
  `docs/street/{README.md,rulings.json}`; `docs/living/{README.md,rulings.json}`, `docs/living/design/DELIVERED.json`;
- `tools/mobile-capture.js`, `tools/mobile-tree.js`, `tools/living-drift.js`, `.claude/workflows/mobile-build.js`,
  `.claude/workflows/filigree-{1-research,2-plan}.js`, `.claude/workflows/street-1-research.js`,
  `docs/living/design/workflows/living-1-research.js`, `maps-site/index.html`,
  `maps-site/vendor/leaflet@1.9.4/dist/leaflet.js`.

Finding ids are `findings.json` ids. **[S]** = survived (2/2). **[D]** = disputed (1/2): every target that rests on a
[D] figure is marked **to re-measure**. Anchor 1a or 1b replaces the dossier figure with a measured one, and no accept
file cites it until `remeasure.json` holds it (AN2).

> **Key distinction, carried by every item.** Registration fixes the shift: where art or geometry sits against the
> printed coast, rivers, dotted roads and ring-dots. The medium (raster or vector) does not. A drawn city placed
> through today's `cityBox` misaligns exactly as the raster does (refs:C9 [S], gap-G7:G7-9 [D], gap-vecbudget:C7 [D]).
> So the drawn cities come last, and they read the same placement record as the raster.

---

## 0. How this plan was made

### 0.1 Grafts

| graft | from | where it lands |
|---|---|---|
| A measured, **per-glyph** point convention. In `anchors-off-print.json` (98 anchors in scope, 88 within 3 px of a ring), about 66 of the 88 on-ring rows lie within 0.2 px of ring −(1,1). The 12 marker-less Leponnia towns sit 1-3 px E/SE (Tarap note). The one ◉ in the set, Epēshu, sits at ring centre (0.05 px, readme calibration). So ○ and ◉ are decided separately from the Anchor 1b table, never fixed in advance (EV1) | integration, revised | AN4, Anchor 1b, Anchors 3 and 6 |
| Anchor 1b must reproduce gap-coasts:tc-4 [S] (0.6x + 3 px E, 3.58 rms) within ±0.25 atlas px, else the item fails | data | Anchor 1b gates |
| `remeasure.json`: one row per disputed id; verdict confirmed iff \|delta\| ≤ max(10 % of \|dossier value\|, floor[unit]), with a floor per unit (EV8) | data | Anchors 1a/1b, AN2 |
| Epēshu's anchor (1236.1,1415) never moves: it is filigree fixture F10 and the seed of Filigree 2's V6 view (own-atlas:b3 [D]). Epēshu is registered by a record | data | AN9, Anchor 3 exclusion, Anchor 4 |
| A count gate on Summarch's old literal: the pair 523/58 appears 0 times in `maps-site/index.html` and `maps-site/data/{factions,party,party-route}.json` | data | Anchor 3 |
| `tools/anchor-drift.js` (staged, installed by Anchor 0): `--hold`, `--staged`, `--install-window`, `snapshot/check/restore` ported from `tools/mobile-tree.js` with an anchor GUARD, **and the scorer** `--lint-accept` / `--score` (T1) | data, revised | §2.1, §2.2, §2.5 |
| Counts gate, times advise (`docs/street/rulings.json` ST8 "never wall-clock times"; mobile A-U12 "ADVISORY in the sandbox"). The phone budget comes from counts, not a sandbox timing (F8) | data | AN3, AN25 |
| Plain buildings carry ids but open no card (R7: "none opens no card and leaves the tap to the map") | data | AN17, Anchors 7 and 8 |
| The scale checkpoint sits directly after the measuring item and blocks only Anchor 4 (now also in `items.json`, OWN-1) | data | Anchor 4o |
| Pre-existing hazard: `docs/research/README.md` no longer hashes to its entry in `docs/living/design/DELIVERED.json` (bb1a5… listed vs 3ebc… actual; the only mismatch of 23) | data | §6 Living row; AN14 |
| `ATLAS.cityRecord(name)`, a read-only hand-off so Living never calls a pinned function | data | Anchor 4, Anchor 7, §6 |
| The trio re-cut also waits for "Traced road network" (a road re-trace changes the trio's gates; otherwise a second re-cut) | integration | Anchor 6 depends_on |
| The census-dependent rows land directly under "Census second pass" (before Filigree 3) | integration | Anchor 3c |
| The drawn band, recorder parity, the geometry census and the vector budget are measured only after Filigree 4, on the final `genCityCanvas` | integration | Anchor 7a |
| The recorder runs inside the one existing `genCityCanvas` call (no second generation pass, no new clock token) | integration | Anchor 7 |
| Artifact ownership table | integration | §2.7 |
| Docs-only Filigree 2 reuse-map rows, landing now, citing only literals present at HEAD (C3) | integration, revised | Anchor 0r |
| Owner-run real-device checks (registration; drawn-city frame feel) | integration | Anchors 4r, 7d, 9r |
| Drawn-city lane queued after Street 4 (or between Street 3 runs), before Living 1 | integration, judges | §3 queue |
| Filigree fixture hexes F01-F12 class sets reported after anchor moves (`node tools/filigree-dem.js --bbox`) | integration | Anchors 3, 3c (report) |
| Crossfade ≤ 0.25 zoom (filigree R6: "ink eases ≤0.25 zoom / ≤250 ms") | data | AN15 |

### 0.2 Fatal flaws dropped, and dossier targets replaced

| flaw (draft) or dossier target | what this plan does instead |
|---|---|
| Drawn band below native zoom, so every `flyIntoCity` landing (`var target=Math.max(map.getZoom(),cz-0.5)`) falls inside the drawn city | Hand-off at z_native = `cityMaxZ` (1 texel per CSS px), dossier OQ18 (d). Flies still land at z_native − 0.5, on the painted view (AN15) |
| Wash left up to ~8 px off; `washMake` centres on the raw anchor (`px(a.atlasX-box.hw*f,a.atlasY-box.hh*f)`) | `placedAnchor(key)` is passed at both unpinned `washMake` call sites (`washMake(key,reg,a)` in `ensureCityOverlay`, `washMake(key,CITYREG[key],CITY_ANCHORS[key])` in `washRefresh`), so the pinned function follows translation and scale with no edit (AN10) |
| Disputed budget figures as hard gates (8,500 vertices; 150/32/320 KB), wall-clock gates, and a phone budget set by a sandbox timing | `V_max_*` are provisional constants derived from deterministic per-town counts plus a stated headroom. P11 timing is advisory. An owner-run phone check (7d) confirms or lowers them, or the risk is accepted in a recorded ruling (AN25) |
| One point convention, ring −(1,1), for every glyph, justified as "the convention the 88 on-ring anchors share" | Per-glyph convention measured in Anchor 1b. The 87 unmoved on-ring rows of the 98-anchor scope stay byte-identical; Paril is a move (EV1) |
| A geometry census of 136 towns before Filigree 3 edits the generator | The census runs in Anchor 7a, after Filigree 4 and Anchor 6; 7a re-runs if any later generator edit lands before Anchor 7's accept file |
| A G0-3 trio prediction made in Window A and used as Anchor 6's reference | G0-3 in Anchor 1b is a report only. Anchor 6 re-predicts on its own pre-unit tree in fresh pages with routed anchors, sha-locked in its red record (EV4, C5, T3, F4) |
| `drawn=0` shipped as a hash flag | The audit hides the layer from the tool through `page.evaluate`; nothing new in `maps-site` URLs (AN13) |
| A monolithic Anchor 1, so the camera fix waits for every registration probe | Anchor 1a (harness, camera, plan hashes) gates Anchor 2 only; Anchor 1b (registration, Epēshu sheet) gates 4o, 3 and 4 (F7) |
| Reusing `tools/mobile-tree.js`, leaving anchor accept files unguarded | `tools/anchor-drift.js` with its own GUARD |
| Installing Living 0 in the same session as Anchor 0 | Anchor 0 is its own central step |
| A second full `genCityCanvas` pass after `moveend` | Recording inside the existing call only |
| An Anchor-owned edit of `genCityCanvas`'s river block ("Anchor later · plan rivers") | P15 is report-only; the verdict goes to the generator's owner through a §7 row (C2, OWN-6) |
| Dossier P4: "Target after registration: ≤2 screen px at z7.3" | Unreachable for any allowed placement: tc-4 [S] puts the best translate-plus-scale fit at 3.58 atlas px rms (about 35 screen px at z7.3, 211 at 9.885), and G0-11 [S] rejects a warp. Replaced by `[sweep at s] + 0.10 atlas px`; the residual is handled by the clip (P13/P14), the fill (P16) and the crossfade (AN15) (EV10) |

### 0.3 Review findings applied, and where two disagreed

Every confirmed finding is applied with its corrected fix. Where findings overlapped, they are folded together:
- **Trio prediction** (EV4, C5, T3, F4): one mechanism. Anchor 6's preflight re-predicts on the post-Filigree-4 tree in fresh pages with `page.route` (§3 Anchor 6).
- **Mobile re-cut hand-off** (C1, F1): one central, mobile-owned POLISH line, "Mobile rebase · trio cityCanvasSha re-cut (central)", reading `docs/anchor/handoff/cityCanvasSha.json`. It names the mobile track's own capture tooling, not `tools/mobile-tree.js` (F1's verifier).
- **River edits** (C2, OWN-6, F3): C2 and OWN-6 hold that this track never edits a pinned function. F3 wanted a planned Anchor-owned river edit. This plan takes C2/OWN-6, because the brief says the drawn city is "never an edit of" `genCityCanvas` and §2.7 forbids it. It keeps F3's real concern, a census gone stale: the P15 verdict reaches Filigree 3 slice C through a §7 row before Filigree 2 runs, so any river edit lands before Anchor 7a. A later generator edit (for example a Living river trace) re-runs 7a's census before Anchor 7's accept file is authored.
- **Generated-town LOD** (OWN-4, T11, F9): F9's three deterministic levels, T11's per-town budget rows, OWN-4's named fallback (AN27).
- **Profiles** (T14, F14): every profile-wide gate runs all five keys of `PROFILES`. Per-town hash equality is scored per DPR class: all N towns (AN33: derived from the tree, 136 at HEAD) on `desktop` (1x class) and `iphone13` (dpr>1 class), plus a 12-town sample, frozen at Anchor 3c, on the other three profiles (§2.4).
- **Tap sample** (EV6, OWN-5, T12, F13): 12 towns frozen in the accept file: 5 towns, 4 villages and all 3 ruins, every POI of each (≥ 36). Plus a deterministic all-town footprint probe and a defined generated POI footprint.
- **Anchor 5's window dependency** (OWN-1, F2): a conditional edge in `items.json` (`depends_on_window_a`) and a preview check.
- **Paril** (EV1): a move verdict, but one of the six `trace` records the census must fix first (gap-G0:G0-4 [S]), so it moves in Anchor 3c. Anchor 3 lists it as "moved in 3c", never in a keep or unmoved set.

### 0.4 Completeness gaps closed

| gap | what this plan now does |
|---|---|
| Mobile byte and request leaves were never declared: any edit to `maps-site/index.html` or a boot-fetched data file moves `atlas.<p>.first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes, by_cat.data.bytes}` and `repeat_visit.bytes`, and `acceptScore` fails every undeclared leaf as "unchanged" (`strip` drops only timing, shots, meta, reach_vs_controls and extra_errors) | **AN32**: every unit that edits a served file declares the concrete leaves on all five profiles, computed by `anchor-drift.js --byte-leaves` from the reference capture, each scored as a bound (code: `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`; data: `<= ref + max(256 B, …)`), as `docs/mobile/units.json` does. Anchor 4 **fetches** `data/city-registration.json` in the existing boot `Promise.all` (applied beside `CITY_ANCHORS` in `meshedWorldInit`, so it is ready before the first `worldCityUpdate`), so it also declares `first_load.requests`, `by_cat.data.requests`, `repeat_visit.requests` and `repeat_visit.cache_hits` at exactly +1. Expected deltas are written into each accept file before its red record (§2.2, §2.4) |
| Anchor 2's `#view` writer change would move `atlas.landscape.tap_epeshu.opened_hash` = "#view=1236,1417,3.30" (`docs/mobile/captures/rebase-13.json`) | **AN8**: zoom-scaled precision, `min(3, max(0, ceil((z − NZ)·log10 2)))` decimals with `NZ=4`: every view at z ≤ 4 writes exactly today's string (no declaration), and the round trip stays ≤ 0.5 screen px up to z11.5 (integer px loses up to 90 screen px there). A reference `#view=` string at z > 4 found when an accept file is authored is declared as a concrete leaf and scored by parse-equality |
| The Window B fallback deadlocked on an open 4o (Anchor 6 → 4f → 4 → 4o), blocking the trio re-cut, 7a, 7 and the Mobile rebase line | **AN31**: three placements recorded as `anchor4_window`. Anchor 6's 4f edge applies only in Window B. Window C (4o still open when Anchor 6 reaches the head): Anchor 4 and 4f park directly above Anchor 8, and Anchors 6, 7t, 7a, 7d, 7 and the Mobile rebase line proceed. Living 1 does not wait for Anchor 9 when only 4o holds it; it freezes, and one recorded LV5/LV6 re-freeze follows Anchor 4. The `mode:'plan'` preview checks all three placements |
| The DM cities' drawn band was unreachable: their cap stayed at `cityMaxZ` | **Anchor 8** extends `capAt` and `cityRecord` for Epēshu and Summarch (hasDrawn, top 11.5, catchment 3·footR·s around the record), with targets for the cap inside and outside, the fly landing at z_native − 0.5, pinch entry to full opacity at z_native + 0.25, and Anchor 2's accept file re-scored green |
| The DM cities had no level-of-detail ladder or budget derivation; `V_max` = census × 1.25 made the per-town phone gate true by construction | **Anchor 7a** (now depending on 7t) writes a DM rows block in `bands.json` and `budget.json` (per city and per s: DP 2 / 1 / 0.5 by zoom, CSS-px tolerance, worst-view vertices per LOD on iphone13 and desktop2x). **AN25**: an independent ceiling `V_ceiling_phone` = 8,500 vertices per view (gap-vecbudget:C1 [S]), fixed before the census, so the per-town and DM gates can trip. New deferred row "Anchor later · DM chart budget" above Anchor 8 |
| The town count was hard-coded at 136 (17/116/3) though "Census second pass" lands before 7a and may add anchors | **AN33**: `town-set@<unit>.json` derives N and the kind split from the tree; Anchor 3c lists added names, takes their plan shas, and freezes the profile and tap samples once in `samples.json` |
| `roads.json` had no writer; `epeshu-fit-at-pick.json` was written by the unit whose reference depends on it | `roads.json` is an Anchor 1b file with a gate. The re-fit at the pick is a central step of Anchor 4o, committed before Anchor 4's expected record and red record; Anchor 4 only reads it, and a stale fit holds the unit for central re-authoring |

---

## 1. Summary for the owner

**What you saw.** When the map zooms, things seem to slide. Three separate things cause it. Leaflet itself does not
drift (vlod:VL10 [S]: image rounding stays within about 1 px).

1. **Fixed placement errors that zoom magnifies.**
   - Many town anchors sit on the first letter of the printed name, not on the ring (39 anchors more than 5 px off,
     shift:anchor-on-label [S]).
   - Summarch uses a hard-coded coordinate about 20 px off its ring; Hordon was copied onto Maeges' dot.
   - The two DM charts are set into a fixed-size box instead of being fitted to the printed coast. Epēshu's chart
     coast is about 8.5 atlas px off the print, about 84 screen px at the zoom where the chart fades in (to re-measure).
2. **The camera moving on its own.** After a pan the zoom cap drops and the map eases out by up to three levels
   (shift:maxzoom-ease-down [S]). A pending "arrival" timer can also teleport you after you have taken over.
3. **Timing.** Overlays pop and swap mid-flight.

A drawn (vector) city does not fix any of this by itself: drawn shapes placed the same way land in the same wrong place.

**What this plan does, in order.**

1. **A measuring tool for the camera first** (Anchor 1a). It records every unrequested zoom change and fingerprints
   every generated town's plan.
2. **The camera stays where you leave it** (Anchor 2): the zoom cap never drops below your zoom (your answer 3). Pans
   and pinches still build town plans, and the printed map stays under every zoom the camera allows, on every device.
3. **A measuring tool for placement** (Anchor 1b). It measures the city zooms nothing measures today, re-measures every
   disputed number in the research, and lays out the **Epēshu scale sheet**: the coast fit (about 0.6x, 3.58 atlas px
   rms) and the sim fit (about 1.0x) side by side, with the steps between.
4. **You pick Epēshu's scale** from that sheet, anywhere in 0.6-1.0x (Anchor 4o). Your pick is recorded once and never
   asked again; if a later re-measure moves the best centre, the tool re-fits the centre at your scale. Only the
   Epēshu and Summarch registration (and their drawn cities) wait for it: if the pick is still open later, the trio,
   the generated towns' drawn cities and the living chart go ahead, and registration lands when you answer.
5. **Towns onto their printed rings** (Anchor 3): Summarch with every copy of its coordinate, Hordon on its own dot.
   Tamaron, Sokundo and Kanae wait, as you asked. A few towns (Paril among them) wait for the census pass (Anchor 3c).
6. **Epēshu and Summarch registered** (Anchor 4): one placement record that every part of the city reads (picture,
   hover points, deep links, wash, zoom cap, fly target). Chart land over printed sea is clipped away and a sea-toned
   fill covers the gap. **Even the best fit leaves a coast misfit of about 3.6 atlas px at 0.6x, and more toward 1.0x.
   The clip, the sea fill and a short crossfade hide it; registration does not remove it.**
7. **After the table map is built,** Tamaron, Sokundo and Kanae move onto their rings and the phone fingerprint is
   re-cut once (Anchor 6, then one central mobile step that records it; your answer 5).
8. **Last, the drawn cities** (Anchors 7a, 7t, 7, 8). Your painted chart, or a town's plan, stays the city view. Past
   the zoom where it stops being sharp, a crisp drawn city takes over, and it is the layer you click.
   - Every generated town gets one drawn from its own seeded plan: the same town, just crisp, with three levels of
     detail and its own phone budget row (Anchor 7).
   - Epēshu and Summarch get one traced from your charts, since there are no generator files (Anchor 8; your answer 1).
   - Each has its own zoom band, fingerprint and phone budget, and sits through the same record as its picture.
   - With the living chart on, the drawn Epēshu comes before the street poster by default (AN26), and Living 2 makes
     the final call.

**What you will be asked.** Only the Epēshu scale, once the sheet is in front of you. Three optional phone checks (4r,
7d, 9r) are yours to run when convenient; they block nothing.

**Settled by default; override in `docs/anchor/rulings.json` before the listed item.** Rulings locked by one of your
answers are never reopened.

| ruling | default, in a few words | first item that reads it |
|---|---|---|
| AN4 (OQ5) | point convention measured per glyph: ○ and ◉ separately (◉ defaults to ring centre unless the table shows otherwise) | Anchor 3 |
| AN5 (OQ1-OQ4) | Paga moved; Paril moved with the census rows; Drāmūz's marker fixed, its anchor kept; Penthelon, Kolens, Ūmak-nūs-Ion and Sjefenhold kept off-dot with reasons | Anchor 3 |
| AN7 (OQ7) | Summarch translated onto its ring; its river-side mismatch with the chart accepted and recorded | Anchor 3 |
| AN8 radii, `#view` | catchment hysteresis: enter 3, leave 4·footR and off screen; `#view` precision scales with zoom (today's string at z ≤ 4) | Anchor 2 |
| AN12 (OQ11) | the full-screen chart stays in its own frame; Back restores your view | Anchor 2 |
| AN29 | the print stays under every zoom the camera allows (base tile cap) | Anchor 2 |
| AN13 (OQ12) | the swipe audit is tools-only; no URL flag | Anchor 1b |
| AN22 (OQ21) | the sim stays out; label-follow is a separate optional item | Anchor 1b |
| AN9 fixed parts (OQ10) | no rotation, no warp; Epēshu's anchor never moves | Anchor 4 |
| AN11 (OQ9) | seam clip plus a sea-toned fill | Anchor 4 |
| AN14 (OQ14) | a standalone track; reaches Filigree only through README §7 rows | Anchor 0r |
| AN17 (OQ19), AN27, AN28 | click rules; three levels of detail per town; the drawn city paints its own ground, the plan is never faded | Anchor 7 |
| AN26 (OQ20, crossfade-source part; O53) | with living on, the drawn Epēshu is the street-poster crossfade source | Anchor 9 (frozen in `bands.json`), then Living 2 |
| AN31 | if the scale pick is still open when Living 1 is due, Living 1 does not wait; one recorded LV5/LV6 re-freeze follows Anchor 4 | Anchor 6 (placement), Living 1 |

---

## 2. The build mechanism

### 2.1 Staged now, installed after Mobile 14

The repo is frozen for this track until Mobile 14 is checked. A new `.claude/workflows/*.js` changes `pipeline_sha`
(`tools/mobile-capture.js`: `R.pipeline_sha[wf + '/' + f]`), and `tools/`, `maps-site/` and `.claude/` are inside the
mobile loop's tree snapshot. So everything is staged under `docs/anchor/design/` (following the living precedent,
`docs/living/design/`) by **Anchor 0r** and installed by **Anchor 0**.

| staged file | installed by Anchor 0 to | what it is |
|---|---|---|
| `docs/anchor/design/workflows/anchor-build.js` | `.claude/workflows/anchor-build.js` | one Anchor POLISH item, unit by unit (§2.2) |
| `docs/anchor/design/workflows/anchor-review.js` | `.claude/workflows/anchor-review.js` | a lane review (§2.3) |
| `docs/anchor/design/tools/anchor-drift.js` | `tools/anchor-drift.js` | `--hold` (one JSON line, §2.5); `--staged` (sha check against DELIVERED); `--install-window` (the UG11 rule ported from `tools/living-drift.js`; must agree with `node tools/living-drift.js --install-window` on the same tree); `snapshot`/`check`/`restore` ported from `tools/mobile-tree.js` with GUARD = `docs/anchor/accept/<unit>.json`, `docs/anchor/accept/<unit>.red.json`, `docs/anchor/owner-answers.json`, keeping its `{len,sum}` relay check; **the scorer** `--lint-accept FILE` and `--score FILE --capture JSON`, both wrapping the exported `lintAccept` and `acceptScore` of `tools/mobile-capture.js` (`require`d read-only). `OPS` is not exported (`const OPS = [` is module-local), so the op list is a literal copy with a self-test that it equals the array in that file; `--plan-preview [--placement A|B|C]` (the dependency check of §2.2); `--byte-leaves <unit>` (the AN32 leaf list from the reference capture) |
| `docs/anchor/design/DELIVERED.json` | stays | sha256 of every staged file and of `docs/anchor/{README.md,rulings.json,units.json,.gitignore}` |

**Why not reuse `mobile-build` / `mobile-review`:** `.claude/workflows/mobile-build.js` accepts only
`/^(Mobile \d{1,2}b?( \(fix \d{1,2}\))?|Fixture [a-z0-9-]+)$/` and units under `docs/mobile/`. Its UG8 ("equal except
declared keys") is the scoring that cost the mobile lane eight runs. Editing it moves `pipeline_sha` as much as adding
files and puts a second track's gates into the mobile loop. The per-unit loop shape is ported, not reused (the living
precedent). Workflow names never match `^(filigree|street)-\d-` (the UG4 anchor regex).

**Docs not staged** (they live in `docs/anchor/` from Anchor 0r): `README.md` (operator's guide), `rulings.json`
(AN1-AN33, `overrides:{}`, `confirmed:[]`), `units.json`, `owner-answers.json` (the six answers, then the scale pick),
`.gitignore` (one line, `shots/`: anchor-owned and not listed in Living's DELIVERED, so the root `.gitignore`, which
`docs/living/design/DELIVERED.json` lists, stays untouched; C6), `accept/`, `measure/`, `captures/`, `state.json`.
Shots go to the ignored `docs/anchor/shots/<unit>/`.

### 2.2 `anchor-build` (args `{item, date, mode}`; `mode:'plan'` returns the schedule without writing)

Item regex `^Anchor (\d{1,2}[a-z]?|later · .+?)( \(fix \d\))?$` (the `later · …` form runs deferred entries, §2.6).
Units in `docs/anchor/units.json`, strictly in order. **`mode:'plan'` also runs the dependency check** (OWN-1, F2):
it evaluates `depends_on` plus the window edges. `depends_on_window_a` (Anchor 5's Anchor 4 edge) applies only in
placement A; `depends_on_by_window` (Anchor 4: B adds Filigree 4, C adds Filigree 4, Anchor 6 and Anchor 7; Anchor 6:
B adds Anchor 4f; Anchor 8: C adds Anchor 4f) applies only in the named placement. The placement is
`docs/anchor/state.json` `anchor4_window` (AN31): **A** if `epeshu_scale_pick` is recorded before "Mobile · Filigree 3
phone slice pass" reaches the head; **B** if it is recorded later but before Anchor 6 reaches the head; **C** if 4o is
still open when Anchor 6 reaches the head (then Anchor 4 and 4f park directly above Anchor 8). Until it is recorded,
the preview evaluates all three. In every placement, with 4o unanswered, only Anchors 4, 4f, 4r, 8, 9 and 9r may show
"Anchor 4o" in their transitive `blocked_by` (Living 1 never; it does not wait on Anchor 9 when only 4o holds it,
AN31), and no placement may contain a cycle; anything else is `chain_ok:false`. Per unit:

1. **Preflight.** `node tools/anchor-drift.js --hold` clear. The unit's owner input is present (Anchor 4 refuses with
   `blocked: epeshu_scale_pick missing or out of range`, and returns `held: epeshu-fit-at-pick stale` when a re-fit at
   the recorded s differs from the centrally written `epeshu-fit-at-pick.json`). The unit reads `docs/anchor/rulings.json` `overrides` for
   every ruling it applies (AN4, AN5 and AN7 for Anchors 3, 3c and 6), and the overrides are recorded in its state
   row. A refusal is `held` or `blocked`, never a release.
2. **Accept file present, red, rehearsed.** `docs/anchor/accept/<unit>.json` is authored **centrally**, never by an
   in-loop agent. It lints with `node tools/anchor-drift.js --lint-accept`. Its sha matches
   `docs/anchor/accept/<unit>.red.json`, the central record of two things:
   - (a) the accept file **failed on exactly its target keys** and passed every identity key against a real capture of
     the current tree;
   - (b) it **passed in rehearsal** against a throwaway patched copy: the tree copied to a `mktemp -d` directory with
     the unit's central reference patch applied, then
     `node tools/anchor-measure.js --root <copy> --accept docs/anchor/accept/<unit>.json` and
     `node tools/mobile-capture.js --atlas --root <copy> --unit <unit>-rehearsal --accept docs/anchor/accept/<unit>-mobile.json --shots-dir <copy>/shots --out <copy>/<unit>-rehearsal.json`.
     `--mutate-html` is the D7/D8 service-worker fixture and is never used for rehearsal (T2, F5). Rehearsal captures
     live only inside the mktemp tree, never under `docs/mobile/` or `docs/anchor/captures/`. The red record stores
     the rehearsal tree's index and atlas sha, so `capture.stale` is not confused with the live tree.

   **Units that create their own tool** (Anchors 1a and 1b: `anchor-measure.js`; 3, 3c, 6: `anchor-rings.js`;
   4: `anchor-register.js`; 7t: `anchor-trace.js`; 7a: the census extension) are rehearsed against a **centrally
   authored expected output** applied to the copy, never the unit's own tool (T1). For Anchor 1a the red/green record
   is a centrally written synthetic capture JSON (expected keys present; red against an empty capture), scored by
   `anchor-drift.js --score`. Anchor 1b emits `docs/anchor/measure/expected/anchor-3.json` (the moved rows of
   `anchor-rings-table.json`). The Anchor 4 expected record is written centrally from the recorded pick plus
   `epeshu-fit-at-pick.json`, which the central 4o step commits before that record is authored (Anchor 4 never writes
   it). Gate for these units: the tool's `--write` on a fresh copy is byte-equal to the expected output it was
   rehearsed against.

   **Declared keys are bounded** (T8, AN32). Every accept file carries `allowed_declared`, authored centrally, and
   every unit that edits a served file includes its **mobile byte and request leaves** there: the concrete
   `atlas.<p>.first_load.*` and `atlas.<p>.repeat_visit.*` keys on all five profiles that
   `node tools/anchor-drift.js --byte-leaves <unit>` lists from the reference capture, each scored as a bound in
   `docs/anchor/accept/<unit>-mobile.json` `checks` with its expected delta (from the rehearsal capture) written into
   the accept file before the red record is made:

   | unit | leaves declared (each per profile, five profiles) | bound |
   |---|---|---|
   | Anchor 2, 7, 8 (code) | `first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}`, `repeat_visit.bytes` | `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`; request counts unchanged; `declared_first_view_growth {bytes: bound, requests: 0}` |
   | Anchor 4 (code + one boot fetch) | the code leaves plus `first_load.by_cat.data.bytes`; `first_load.requests`, `first_load.by_cat.data.requests`, `repeat_visit.requests`, `repeat_visit.cache_hits` | bytes `between [ref, ref + bound]`; the four counts `== ref + 1`; `declared_first_view_growth {bytes: bound, requests: 1}` |
   | Anchor 3 (data + the Summarch literal) | `first_load.{bytes, by_cat.data.bytes, by_cat.html_other.bytes, max_asset.bytes}`, `repeat_visit.bytes`, plus the gazetteer and search-row keys | `<= ref + max(256 B, 1.10 × rehearsal delta)` (a coordinate rewrite may shrink gzip); request counts unchanged; `declared_first_view_growth {bytes: bound, requests: 0}` (UG10) |
   | Anchor 3c, 6 (data) | `first_load.{bytes, by_cat.data.bytes}`, `repeat_visit.bytes` (html_other and max_asset only if a literal twin is written), plus 3c's gazetteer rows and 6's trio leaves | as Anchor 3 |

   `max_asset.bytes` is listed only when the unit writes the file `max_asset.path` names (`/maps-site/`, 68,739 B at
   `docs/mobile/captures/rebase-13.json`) or a written file could exceed it. Anchor 2 declares no `opened_hash`: its
   `#view` writer keeps every z ≤ 4 string byte-identical (AN8). Tool-only units (0, 1a, 1b, 7t, 7a) and docs-only
   steps declare nothing. The target `declare.surplus_keys = 0` (keys that `--declare` emits from the rehearsal diff outside
   `allowed_declared`) is scored while the red record is made. The emitted set is stored in `.red.json` under the sha
   lock, and the real run's declaration must equal it. A unit without (a), (b) and a zero surplus is refused.
3. **Snapshot and before-capture** (T4). `node tools/anchor-drift.js snapshot <unit>` (whole tree: `index.html`,
   `maps-site/`, `tools/`, `.claude/`, `server.js`, `vendor/`). Then, on the current tree:
   - `node tools/anchor-measure.js --capture docs/anchor/captures/<unit>-before.anchor.json --only plan-shas,footprint-shots`
     (plan hashes of all N towns of the unit's town set per DPR class, and z7.3 shots inside every registered footprint; probes the
     instrument has at that point; two runs equal on deterministic keys);
   - for app and data units, `node tools/mobile-capture.js --atlas --unit <unit>-before --shots-dir docs/anchor/shots/<unit>-before --out docs/anchor/captures/<unit>-before.json`.
   Every "equal to the reference" check scores against these before-captures, never against an older file.
4. **Implement.** Writable set = the unit's files. For the data units (3, 3c, 6) it is the unit's files ∪ the files
   `node tools/anchor-rings.js --plan --include <group>` resolves through `docs/anchor/data/aliases.json`, refused
   outside `maps-site/data/`, `maps-site/index.html` and `docs/anchor/data/` (F15). Static gates, scored in code:
   - the CLAUDE.md syntax one-liner on both app files;
   - `atlas_fn_sha` of the five pinned functions (`xmur3`, `mulberry32`, `genCityCanvas`, `washMake`,
     `sampleCityMask`, hashed as `tools/mobile-capture.js` does) unchanged in every unit, without exception;
   - atlas clock tokens unchanged (narrow 1, wide 2; `requestIdleCallback` is in the wide pattern);
   - `.leaflet-pane` list unchanged (no `createPane`);
   - **other tracks' flag-1 literals, read live, never retyped** (C7). By the `FIL_ST_ANCHOR_TASK` method of
     `living-1-research.js`: for each of `.claude/workflows/filigree-1-research.js`,
     `.claude/workflows/street-1-research.js` and the Living list (`docs/living/design/workflows/living-1-research.js`
     while staged, `.claude/workflows/living-1-research.js` once installed), take the text from the line
     `const ANCHORS = [` through the next line that is exactly `]`, evaluate it as an array literal, keep the entries
     whose flag is 1, and record at preflight which literals resolve (`String.indexOf`). The unit fails if any stops
     resolving (add, never rename). Backstop, should a list fail to parse: `function registerCityOverlay`,
     `function washMake`, `function sampleCityMask`, `function genCityCanvas`, `function xmur3`, `function mulberry32`,
     `function handleHash`, `function setEra`, `var THEMES=`, `var DEFAULT_ON=`, `var TIER_CEIL=`, `var Z_STREET=`,
     `function worldOpacityUpdate`, `window.ATLAS=`, `!/^#view=/.test(location.hash)` (own-atlas:b8 [S]);
   - no `.claude/` path, no `docs/{mobile,filigree,street,living}/**` write, no DELIVERED-listed file of another track;
   - `node tools/street-drift.js` exits 0; `node tools/living-drift.js --staged` result unchanged from preflight.
5. **Measure.** sonnet/low runs; the script scores exit codes and `failing[]` (no model judges a number):
   - `node tools/anchor-drift.js --score docs/anchor/accept/<unit>.json --capture docs/anchor/captures/<unit>.anchor.json`,
     after `node tools/anchor-measure.js --capture docs/anchor/captures/<unit>.anchor.json --ref docs/anchor/captures/<unit>-before.anchor.json`
     (absolute targets, plus the identity keys against the before-capture);
   - for app and data units, `node tools/mobile-capture.js --atlas --accept docs/anchor/accept/<unit>-mobile.json
     --capture docs/anchor/captures/<unit>.json --ref <unit>-before=docs/anchor/captures/<unit>-before.json
     --shots-dir docs/anchor/shots/<unit>` (the "Atlas reduced motion" pattern). Its `declared_change_keys` are the set
     stored in `.red.json`. A gate checks that the capture's shots directory resolves under `docs/anchor/shots/` (C6).
6. **Fix and review.** ≤ 2 fix rounds fed the failing keys; then single-lens review (registration truth, camera,
   determinism and pins, mobile identity, voice: bronze-age Nīmlad, the Kembar, never Christian-medieval words,
   cross-track), each finding reproduced and refuted; ≤ 2 cycles.
7. **Restore or record.** On failure `anchor-drift.js restore`. On success `docs/anchor/state.json` (unit status,
   captures, rulings overrides applied, pins block `{atlas_fn_sha:'unchanged', cityCanvasSha:'unchanged'|'re-cut'}`),
   returned `polish_note`, `polish_inserts`, `changelog_line`.

Agents never run git, never touch port 8544, never write `.claude/`. Models: opus/high for camera and layer code,
sonnet/medium for data units, sonnet/high for tools (CLAUDE.md delegation).

### 2.3 `anchor-review` (args `{lane, date}`)

Lanes: `registration` (Anchor 5: Anchors 2, 3, 3c, and 4 in Window A) and `drawn` (Anchor 9: Anchors 6, 7a, 7t, 7, 8,
plus Anchor 4 if it ran in Window B or C). Mechanical gates fail it **in code** whatever the votes: every accept file of the
lane re-scores green on a fresh capture the review itself takes; `anchor-measure --compare` against the item captures
shows 0 drift on deterministic keys; pins unchanged; zero page errors on all five profiles; `--check` of every data tool
exits 0. Then five blind single-lens finders, reproduce, refute, and an opus/high judge. Surviving majors become
`Anchor N (fix K)` items directly above the review. "Anchor later · …" entries from `deferred.json` are inserted above
the review before it runs.

### 2.4 How it scores: absolute, deterministic, tool-computed

- **Absolute targets only.** Each check is `{key, op, value, unit, finding}`, for example `cam.ease_down.dz_max <= 0.001`.
  "Equal to the reference" is used only where identity is the point, always against the unit's own before-capture,
  and then only **outside tool-derived regions**: the union of every registered footprint ×1.7 (the wash extent,
  `washMake` `f=1.7`) plus the old and new glyph rectangles of every alias-table move, computed by the tool per
  profile view. No unit declares a leaf by hand.
- **Re-measure verdicts** (EV8). `remeasure.json` holds `floors`, read by `anchor-measure.js`: `atlas_px` 0.5,
  `atlas_px2` 1, `screen_px` 1, `zoom` 0.05, `deg` 1, `deltaE` 1, `ms` 50, `count` 0 (exact), `bool`/`categorical`
  exact. A row's verdict is `confirmed` iff |delta| ≤ max(10 % of |dossier value|, floor[unit]), else `revised`. A row
  whose `unit` is missing from `floors` fails the self-test.
- **Profiles** (T14, F14). The instrument's profile set is all five keys of the `PROFILES` export of
  `tools/mobile-capture.js`: iphone13 390x664@3, pixel7 412x839@2.625, landscape 844x340@3, desktop 1366x768@1,
  desktop2x 1440x900@2. It is read from the module, so the two tools cannot drift apart (`DEFAULT_PROFILES` is not
  exported, so it is not imported). A self-test checks that every gate named "five profiles" ran
  `Object.keys(PROFILES)`. `--profiles` may narrow the set only for report-only probes. Page-error, identity and
  `cityCanvasSha` gates run all five. **Per-town hash equality** (plan-shas, geom-shas, recorder parity) is scored per
  DPR class: all N towns on `desktop` (the 1x class, mobile README "a 1x desktop is its own class") and `iphone13`
  (the dpr>1 class), plus a 12-town sample (`xmur3('anchor|profiles')` over sorted names) on pixel7, landscape and
  desktop2x, required equal to their class. The sample is provisional (derived from the unit's own town set) until
  Anchor 3c freezes it in `docs/anchor/measure/samples.json`.
- **The town set is derived** (AN33). `node tools/anchor-measure.js --census-set` writes
  `docs/anchor/measure/town-set@<unit>.json`: the sorted names `ensureCityGen` generates (CITY_ANCHORS keys from
  `city-anchors.json` plus the `maps-site/index.html` literals, minus the canon-registered Epēshu and Summarch), their
  kinds, N and the town/village/ruin split (136 = 17/116/3 at HEAD, `generated-plan-vector-budget.json`
  `population.counts`), cross-checked against the live app. Every accept file reads N, the split and the samples from
  these files when it is authored; no gate types a town count.
- **Mobile byte and request leaves** (AN32). Any edit to `maps-site/index.html` or a boot-fetched data file moves
  `atlas.<p>.first_load` and `repeat_visit` byte leaves on every profile, and `acceptScore` fails every undeclared leaf
  as "unchanged" (`strip` drops only timing, shots, meta, reach_vs_controls and extra_errors). So those leaves are
  declared per unit and scored as bounds (§2.2 table), never left to identity and never declared by a wildcard.
- **Run time.** Every per-town probe (plan-shas, G0-3, geometry census, parity) records a measured time per generation
  from a 5-town calibration and a wall-time estimate in its item. It runs as a background job with `--jobs N` and
  `--only`/resume by town; times are kept under `timing` and are advisory.
- **Geometry before pixels.** Most numbers are arithmetic on positions the app exposes: anchors against rings, art
  coast against print coast through the live overlay bounds, seam band areas through the applied clip polygon, zoom
  and cap logs under the virtual clock, drawn-city vertex counts. Screenshots are used only for the clip rendering
  (P14), the fill tone (P16), the swipe evidence (R2), the footprint shots of the before-capture and the owner's scale
  sheet.
- **Counts gate, times advise.** Frame times, long tasks and build times are recorded under `timing` and are never a
  sandbox gate (ST8, A-U12). The repo's capture tool says sandbox timings do not transfer
  (`tools/mobile-capture.js`: "real clock, informational only: the ladder's behaviour under SwiftShader says nothing
  about a phone"; dossier O46). So the budget constants come from counts (AN25), and P11 timing is advisory.
- **Cheap print side.** A committed **print model** `docs/anchor/measure/print-model.json` (rings, print coast polylines
  per footprint window, road-dot centroids, river pixels near the 18 river towns), keyed by the sha of every z5 tile it
  read and rebuilt only when tile bytes change. A full baseline is one tool run; `--only <probe ids>` runs a subset.

### 2.5 The hold (computed in code)

`node tools/anchor-drift.js --hold` returns one JSON line. Both workflows return `held` (take the next item) while:
- any `Mobile N`, `Mobile Nb` or `Mobile N (fix K)` item other than Mobile 15 is unchecked, or
  `tools/(mobile-capture|mobile-tree|street-probe).js` is running, or the shared capture lock
  (`tools/mobile-capture.js` `const LOCK_FILE = path.join(os.tmpdir(), 'annals-mobile-capture.lock')`) is held;
- Filigree 3 is started and unchecked (`docs/filigree/state/3-build.json` exists), or an unchecked
  `Filigree 3 stuck unit` / `Filigree 4 punch c` line exists, except for anchor items queued below Filigree 4 once its
  latest gate passed;
- an unchecked `Filigree data —` line exists **that writes the same file as the anchor item** (`city-anchors.json`,
  `maps_markers.json`, or the `maps-site/index.html` literal). A `Filigree data —` line naming an R21 row Anchor 3
  owns (Hordon/Maeges anchor, Drāmūz marker) never holds Anchor items; the existing exemption for items below
  Filigree 4 stays (C4);
- a Living 3 run is started and unchecked (`docs/living/state/3-build.json` exists).

A live Filigree 2, Street 3/4/punch or mobile-build run in another session is invisible to `pgrep` in its agent
phases, so the central session checks open sessions before starting an Anchor run (the Living 0 rule). No anchor app
or data edit lands while a Filigree 2 run is live (its prerequisite: "no edit to index.html or maps-site/index.html in
flight") or during a Street 3/4/punch run (GS.8 digests `maps-site/**` per run).

### 2.6 Deferred probes and "Anchor later" entries

`docs/anchor/measure/deferred.json` maps each probe that cannot run yet, or whose verdict needs a later fix, to a
verdict and an action. A tripped verdict becomes one POLISH entry `Anchor later · <what>`: registration-class entries
directly above Anchor 5, drawn-class entries directly above Anchor 7a (anything that changes the generator), above Anchor 7
(anything that changes the drawn layer, its band or its budget), above Anchor 8 (anything that changes the DM drawn
cities, their ladder or their budget), or above Anchor 9. **Runner** (F12): `anchor-build` accepts `Anchor later · …` titles. When an entry trips, the central
session appends its units to `units.json` and authors its accept file and red record. Anchors 7, 8 and 9 depend only on
`Anchor later` entries actually present in POLISH when they reach the head, so an entry that is never raised blocks
nothing.

| probe | trips when | action |
|---|---|---|
| Summarch coast after translation | rms > 5 atlas px | "Anchor later · Summarch scale" above Anchor 5 |
| P15 river crossings | a printed river hidden in ≥ 1 of the 18 river towns (dossier 17 of 18, gap-G0:G0-7 [S]) | **reported, not fixed, by this track** (C2, OWN-6): the verdict ("printed river hidden in N of 18 river towns", gap-G0:G0-7, G0-9 [S]) goes to the `genCityCanvas` owner, Filigree 3 slice C, through §7 row 4 (Anchor 0r) before Filigree 2 runs, or to "Living later · trace the rivers". No Anchor POLISH item, no `atlas_fn_sha` rebase, no edit of a pinned function by this track |
| P12 retina base dropout | — | **not deferred**: certain from the source (F12). `makeBase` sets `maxZoom:Z_STREET` with `detectRetina:true`, and Leaflet 1.9.4 lowers the effective maxZoom by 1 on retina, so the base draws no tiles at z ≥ 10.5 on every DPR > 1 device (and none at exactly z11.5 on 1x, since `Math.round(11.5)` = 12). Fixed by Anchor 2 (AN29); Anchor 1a records it as a known positive |
| P10 generation long tasks | advisory only | recorded; handed to Anchor 9's per-frame lens |
| R3 H2z camera mapping | needs `street=1` (Street 3/4) | handed to Living 3z as a defined probe |
| S13, S22 | always (sim out of scope, ST1) | reported to "Sim ↔ atlas continuity" and Street 1 q11 |
| generated-town budget | a town's coarsest-LOD worst view exceeds the independent `V_ceiling_phone` (8,500 vertices per view, fixed before the census, AN25; Anchor 7a) | "Anchor later · generated-town budget" above Anchor 7, central review, never a silent relaxation |
| DM chart budget | a DM city's worst view at any step of its `bands.json` ladder exceeds `V_ceiling_phone` at the recorded s (Anchor 7a DM rows; at every sheet column while 4o is open, re-evaluated at the pick) | "Anchor later · DM chart budget" above Anchor 8: a coarser DP step or a later threshold for that city, central review, never a silent relaxation |
| recorder parity | 7a's with/without-proxy plan-shas differ | "Anchor later · geometry sibling fork" above Anchor 7 (AN18) |
| drawn ground budget | AN28's opaque ground fails its budget | "Anchor later · overlay ceiling hook": an `overlayCeil(key,z)` factor at the single overlay/wash call site in `worldOpacityUpdate`, agreed with Filigree through a §7 row (central, docs-only, before Filigree 2 if possible; otherwise through Filigree's own punch channel) |
| phone frame check | Anchor 7d or 9r finds frames over budget on a real phone | "Anchor later · lower V_max_phone" above Anchor 9 |

### 2.7 Who owns each artifact

| artifact | owner | writes it | reads it |
|---|---|---|---|
| `placedAnchor(key)` | **Anchor** | Anchor 2 (pass-through: returns the raw `CITY_ANCHORS` entry); Anchor 4 (fills it from the record) | every placement consumer; drawn layer; Filigree slice C |
| `maps-site/data/city-registration.json` (per-city record, clip ring, sea fill; fetched in the boot `Promise.all`, AN32) | **Anchor** | Anchor 4 (tool `tools/anchor-register.js`) | `placedAnchor`; Living via `ATLAS.cityRecord` |
| `docs/anchor/measure/epeshu-fit-at-pick.json` | **Anchor (central)** | the central step of Anchor 4o, before Anchor 4's expected record; re-run centrally if stale | Anchor 4 (read only), its accept file |
| `docs/anchor/measure/{town-set@<unit>.json, samples.json}` | **Anchor** | Anchor 1a, 3c (samples frozen), 7a; any item that changes the set | every accept file (AN33) |
| `docs/anchor/measure/roads.json` | **Anchor** | Anchor 1b | "Traced road network"; Anchor 6's prediction |
| `docs/anchor/handoff/living-refreeze.json` | **Anchor** | Anchor 4 in Window C, if Living 1 froze first | the living-owned re-freeze line |
| `maps-site/data/city-anchors.json` rows, the Summarch literal and twins, Drāmūz/Paga markers | **Anchor** (data) | Anchors 3, 3c, 6 (tool `tools/anchor-rings.js`) | everything; Filigree seeds keep their own constants |
| `maps-site/data/gazetteer.json` | generated by `tools/build-gazetteer.js` | regenerated by Anchors 3, 3c, 6 (Filigree 3 regenerates too) | maps-site, lexicon |
| `maps-site/data/offline-manifest.json` | Mobile (D7) | regenerated by `node tools/build-offline-manifest.js --atlas`, never hand-edited | Mobile 7 keep-for-table |
| camera code (`worldCityUpdate`, `nearestCity`, `flyIntoCity`, `ensureArrival`, `exitChart`, `handleHash` body, `capAt`, `makeBase` tile cap) | **Anchor** (nobody today: own-atlas:a3 [D]) | Anchor 2 (Anchor 7 extends `capAt`); the `function handleHash` declaration text stays byte-identical | Living 3z |
| the five pinned functions | Mobile UG3 pins; Filigree 3 slice C is the planned editor of `genCityCanvas` (own-atlas:c2 [S]) | **never this track, no exception** | Anchor 7 records `genCityCanvas` by calling it |
| river crossings in generated plans (P15) | the `genCityCanvas` owner (Filigree 3 slice C), or "Living later · trace the rivers" | never this track | Anchor 1b reports; §7 row 4 hands over |
| `cityCanvasSha` reference (`docs/mobile/final.json`, `docs/mobile/state.json`) | **Mobile** | the central "Mobile rebase · trio cityCanvasSha re-cut (central)" step, under the mobile track's rules, reading `docs/anchor/handoff/cityCanvasSha.json`; this track's agents never write `docs/mobile/**` | mobile-capture `--accept` users |
| drawn geometry (`maps-site/drawn/**`, `VEC_V`), `cityDraw` layer, `CITYVEC`, `ATLAS.cityGeomSha`, `ATLAS.drawnStats`, `ATLAS.cityRecord` | **Anchor** | Anchors 7t, 7, 8 | Living 2/3z (band) |
| fade ramps, tier classes, appear effect (`function worldOpacityUpdate`, `function overlayOpacity`) | Filigree (own-atlas:a2 [D]) | not this track (AN28: the drawn layer paints its own ground instead of fading the plan) | — |
| sim `cityLabels`, `planStreetsFor` | Street (ST1) / owner-gated LC17-class | not this track | — |

---

## 3. The ordered POLISH items

Queue skeleton (POLISH positions in brackets):

```
Mobile 5-9 (atlas lane, in flight: docs/mobile/state.json "item":"Mobile 5") -> Mobile 10-14 (sim lane)
  -> Mobile 15 (owner-run, non-blocking) -> Atlas reduced motion
  -> Anchor 0r (docs-only, central; lands NOW between mobile runs and is checked by its own commit)
WINDOW A (after Mobile 14; before Filigree 2 by preference; Anchor 4 and Anchor 5 before Filigree 3 at the latest):
  Anchor 0 (central install) -> Anchor 1a (harness, camera, plan hashes) -> Anchor 2 (camera)
  -> Anchor 1b (registration instrument, Epēshu sheet) -> Anchor 4o (OWNER checkpoint, raised when 1b lands)
  -> Anchor 3 (rings; closes filigree R21 rows) -> Anchor 4 (charts registered, once 4o is recorded)
  -> [Anchor 4r owner-run, optional]
Filigree 2 -> Street 1 -> Street 2 -> side items ... -> Sim <-> atlas continuity -> Census second pass
  -> Anchor 3c (census rows) -> Anchor 5 (registration review)
  -> Mobile · Filigree 3 phone slice pass -> Filigree 3 -> Mobile · Filigree 4 phone gate -> Filigree 4
WINDOW B:
  [-> Anchor 4 here, directly above Anchor 6, only if 4o was answered after the slice pass reached the head
      and before Anchor 6 does (anchor4_window = B); then Anchor 4f below it]
  -> Anchor 6 (trio + the one cityCanvasSha re-cut; needs Traced road network checked; waits for 4f only in B)
  -> Mobile rebase · trio cityCanvasSha re-cut (central, mobile-owned)
  -> Mobile later ... -> Street 3 -> Street 4 -> ... -> Street battle sheet
  -> Anchor 7t (tracer; floating: any time after Anchor 1a when the hold is clear; must land before Anchor 7a)
  -> Anchor 7a (drawn band measured on the final generator) -> [Anchor 7d owner-run, optional]
  -> Anchor 7 (drawn layer, every generated town)
  [-> WINDOW C: Anchor 4, then Anchor 4f, here, only if 4o was still open when Anchor 6 reached the head
      (anchor4_window = C); plus "Living re-freeze · LV5/LV6 after Anchor 4" below them if Living 1 froze first]
  -> Anchor 8 (drawn Epēshu, Summarch; needs Anchor 4)
  -> Anchor 9 (drawn-city review) -> [Anchor 9r owner-run, optional]
  (7a-9 may run between Street 3 runs, never beside a Street 3/4/punch run; all before Living 1, except that
   Living 1 does not wait when only an open 4o holds Anchors 4, 8 and 9: AN31)
### The living chart: Living 0 -> sea mask -> Living 1 ... 4 -> 3z -> 4z
```

**Why this order.**
- **Mobile first.** Anchor 0r is docs-only (allowed between mobile runs); everything else needs Mobile 9 and 14 checked.
- **Camera before registration** (F7). Anchor 2 needs only Anchor 1a's camera probes and plan hashes, so the most
  visible fix (owner answer 3) does not wait for the registration probes or the tc-4 reproduction gate. If Anchor 1b
  fails its tc-4 gate, Anchors 2 and 7t still proceed; only 4o, 3 and 4 wait for an "Anchor 1b (fix N)".
- **Window A before Filigree 2 by preference.** Filigree 2 freezes its gate views and base crops (`.claude/workflows/
  filigree-2-plan.js` `{id: 'V6', sheet: 'city', x: 1236.1, y: 1415`), and the §7 rows are read live
  (`const REUSE = DOCS + '/README.md § "7. Reuse map"'`). Registered cities then cost Filigree nothing
  (`placement-consumers.json` `sequencing_facts.implication`). Epēshu's anchor never moves, so V6 stays valid even if
  Anchor 4 lands after Filigree 2.
- **Hard limit before Filigree 3**, which holds `maps-site/index.html` while running (own-atlas:q4 [S]).
- **Window B fallback.** If Anchor 4o is unanswered when "Mobile · Filigree 3 phone slice pass" reaches the head
  and answered before Anchor 6 reaches it, Anchor 4 moves to directly above Anchor 6 (after Filigree 4) and is
  reviewed by Anchor 9 (still open then: Window C, below); Anchor 5 reviews 2, 3 and
  3c (its Anchor 4 edge is Window-A-only). Two costs, each now owned by an item: slice C's Epēshu gate pictures are
  re-shot by **Anchor 4f** (central, filigree tools; C9), and slice C runs without the seam clip and sea fill (its
  print-mask relief clip, gap-coasts:tc-6 [S], stays). Living has frozen nothing yet.
- **Window C fallback** (AN31). If 4o is still open when Anchor 6 reaches the head, Anchor 4 and 4f park directly
  above Anchor 8. Anchor 6, the Mobile rebase line, 7t, 7a, 7d and 7 proceed: none of them reads the Epēshu record
  (Anchor 6 waits for 4f only in Window B; Anchor 7 places generated towns through the raw anchor). Anchor 4 in C
  keeps the `cityRecord` fields Anchor 7 added and re-scores Anchor 7's accept file. If Living 1 reaches the head
  first, it does not wait: it freezes LV1-LV9 and `docs/anchor/handoff/living-refreeze.json` names the views that meet
  the Epēshu or Summarch wash extent at z ≥ 6.8 (LV5, LV6); when Anchor 4 lands, the central, living-owned line
  "Living re-freeze · LV5/LV6 after Anchor 4" re-freezes them by the rule `docs/living/README.md` gives (delete
  `gates/views.json` and `gates/view/`). Living 2 reads `bands.json` as 7a's draft (`frozen:false`) until Anchor 9
  freezes it. The `mode:'plan'` preview checks this placement with the other two.
- **The trio after Filigree 4** (owner answer 5): Filigree 2 hard-codes Sokundo's HEAD anchor as a masked view
  (`{id: 'V4', sheet: 'region', x: 1477.7, y: 1444.2, mask: 'Sokundo'`), and density-bible coast C1 runs Epēshu -
  Sokundo - Kanae - Rhup - Tamaron.
- **Drawn cities after Street 4, before Living 1.** They are a new feature behind an earlier request (the street view).
  The street track only checks that `maps-site/**` is unchanged across each Street 3 run (GS.8), so between-run edits
  are legal. Living 1 freezes LV1-LV9 on the finished atlas, so landing the drawn cities first means no re-freeze.

---

### Anchor 0r · Stage the track and the Filigree 2 reuse rows (docs-only, central, now)

- **Scope.** One docs-only central commit, in a gap between mobile runs:
  - `docs/anchor/design/{workflows/anchor-build.js, workflows/anchor-review.js, tools/anchor-drift.js, DELIVERED.json}`;
  - `docs/anchor/{README.md, rulings.json, units.json, .gitignore}` (`.gitignore` holds `shots/`),
    `owner-answers.json` unchanged, empty `accept/`, `measure/`;
  - four rows in `docs/filigree/README.md` § "7. Reuse map" (`## 7. Reuse map` pattern). They cite **only literals
    present at HEAD** (C3):
    1. **placement:** "city placement → place through `cityBox`/`ensureCityOverlay` (`function cityBox`,
       `function ensureCityOverlay`, `function washMake`, `function registerCityOverlay`); never read
       `CITY_ANCHORS` directly for placement. *Future contract, not an anchor and not to be cited until it exists:*
       the Anchor track adds a pass-through `placedAnchor(key)` (Anchor 2) and fills it from one per-city record
       (Anchor 4, with a print-land seam clip and a `pCityWash` sea fill; anchors on printed rings checked by the
       anchor ring tool). Slice C clips relief to the print mask (gap-coasts:tc-6 [S]), never the chart coast.
       `genCityCanvas` edits may add texture as image ops (they stay raster below the hand-off). Epēshu (F10, V6)
       never moves; Sokundo (V4) does not move before Filigree 4. → `function cityBox`, the Anchor block in POLISH.md";
    2. **presentation timing:** tier classes flipping only on zoomend (shift:tier-classes-zoomend-only [S]) and
       opacity steps on animated zoom (shift:opacity-steps-on-animated-zoom [D]) handed to slice A/D's appear-effect
       unit, not to registration;
    3. **R21 rows** (C4): "R21 data rows 'Hordon/Maeges anchor' and 'Drāmūz marker' → the POLISH item
       'Anchor 3 · Rings, not labels (anchor data; closes filigree R21: Hordon/Maeges anchor, Drāmūz marker)'; its
       polish_title is that exact title";
    4. **river crossings** (C2, OWN-6): "plan rivers (P15: a printed river hidden in a generated plan, dossier 17 of
       18, gap-G0:G0-7 [S], G0-9 [S]) → slice C's to fix in `function genCityCanvas` if it chooses; the Anchor track
       measures it (`docs/anchor/measure/deferred.json`, from Anchor 1b) and never edits the pinned function".
  - the Anchor block in `POLISH.md` (titles start `Anchor`, never `Filigree data —`), with this item checked.
- **Why.** own-atlas:v2 [S] (the §7 rows reach Filigree 2 only if they land before it runs), own-atlas:v5 [S],
  own-atlas:v1 [S] (no bible edit, which would re-open Filigree 1), gap-consumers:C1 (refuted: POLISH-only items never
  reach the spec), own-atlas:q1 [S]; `filigree-2-plan.js` fails `C('G2.2', 'anchors resolve (by pattern)'` on any
  anchor `grep -nF` cannot find (C3).
- **Follow-up rows (central, docs-only, only if Filigree 2 has not yet run).** After Anchor 2 lands, the placement row
  gains `function placedAnchor`. After Anchor 4 lands, it gains `maps-site/data/city-registration.json`. If Filigree 2
  has already run, or Window B applies, these follow-ups are not made, and slice C relies on the `cityBox` routing.
- **Depends on.** None. Not during a mobile-build or mobile-review run.
- **Gates.** Commit touches only `docs/` and `POLISH.md`; every pattern in the four §7 rows resolves with `grep -nF`
  at HEAD; `docs/filigree/density-bible.{md,json}` sha unchanged; `node tools/street-drift.js` exits 0;
  `node tools/living-drift.js --staged` gives the same result as before the commit; no DELIVERED-listed file of another
  track edited (root `.gitignore` untouched); no unchecked POLISH title starting `Filigree data —`; each staged `.js`
  passes `node --check`; `DELIVERED.json` hashes match.
- **UG3 / cityCanvasSha.** None (no app file).
- **Owner gate.** None. **Queue.** Now, between mobile runs; before Filigree 2.

### Anchor 0 · Install the anchor workflows (central)

- **Scope.** `node tools/living-drift.js --install-window` prints `"open":true`; copy
  `docs/anchor/design/workflows/anchor-{build,review}.js` to `.claude/workflows/` and
  `docs/anchor/design/tools/anchor-drift.js` to `tools/`, byte for byte; remove the staged copies. Central (owner)
  session only. Own commit `anchor: install the anchor workflows (Anchor 0)`, absorbed by the next cut (feature branch).
- **Why.** Pipeline isolation (§2.1); own-atlas:q1 [S].
- **Depends on.** Mobile 9 and Mobile 14 checked; no `Mobile 9 (fix K)` / `Mobile 14 (fix K)` open; Anchor 0r present
  (`node docs/anchor/design/tools/anchor-drift.js --staged` exits 0).
- **Gates.** sha256 staged = installed = `DELIVERED.json` for all three files; every
  `.claude/workflows/{filigree,street,mobile}-*.js` sha unchanged; `node tools/anchor-drift.js --install-window` and
  `node tools/living-drift.js --install-window` both printed open; `node tools/street-drift.js` exits 0;
  `node tools/anchor-drift.js --self-test` exits 0 (its op literal equals `const OPS = [` in `tools/mobile-capture.js`;
  `--lint-accept` and `--score` agree with `lintAccept`/`acceptScore` on mobile's own fixtures); each anchor workflow's
  `mode:'plan'` preview returns `reason:'plan'` with `chain_ok:true` in each Anchor 4 placement A, B and C
  (`--plan-preview --placement`; an unmet chain shows `chain_ok:false`, never a throw); with 4o unanswered only Anchors
  4, 4f, 4r, 8, 9 and 9r show it in `blocked_by`, and in placement C Anchor 6, the Mobile rebase line, 7t, 7a, 7d, 7
  and Living 1 are unblocked (AN31).
- **UG3 / cityCanvasSha.** None. `pipeline_sha` gains two keys; the next mobile run re-takes its reference through its
  rebase trigger (it watches the pipeline). No street baseline exists yet (`docs/street/gates/` absent at HEAD).
- **Owner gate.** None. **Queue.** After Anchor 0r, before Filigree 2. Never in the same commit as Living 0.

---

### Anchor 1a · The harness, the camera baseline and the plan hashes (tool)

The first build item. Nothing measures the city band today: `tools/mobile-capture.js` stops its tap views at
`['city_z6_15', 'Epēshu', 6.15]` (`const TAP_VIEWS = [`), below the 6.8 overlay fade-in, and only `R.cityCanvasSha`
descends into the trio.

- **Scope.** New files only: `tools/anchor-measure.js`; `docs/anchor/measure/{probes.json, baseline-camera.json,
  remeasure.json (camera rows and the floors), town-set@1a.json, plan-shas.json, run-time.json}`. **No app file is edited.**
- **Coexistence with the mobile tool.** It `require`s the exports of `tools/mobile-capture.js` (`module.exports =
  {tapOutcome,` … `startServer`, `launch`, `resolveCdn`, `openPage`, `PROFILES`, `pump`, `lintAccept`, `acceptScore`,
  `pngDecode`, `imageDiff`, `runCapture`) read-only; takes the same `LOCK_FILE`; serves on a free port, never 8544;
  takes `--root DIR` (default the repo), which it serves and hashes exactly as mobile-capture's
  `startServer(o.root, o.port)` does; writes only under `docs/anchor/` (or inside the `--root` tree when rehearsing);
  runs the mobile tool only as a subprocess and always passes `--shots-dir docs/anchor/shots/<unit>`. Profiles: all
  five keys of `PROFILES` (§2.4). Virtual clock by default.
- **Units.**
  1. **Harness.** Bootstrap on `window.ATLAS.ready` and the hooks present at HEAD (`.map`, `.descend`, `.chart`,
     `.exitChart`, `.fly`, `.cityReg`, `.cityAnchors`, `.registerCityOverlay`). Commands: `--capture`, `--ref`,
     `--only`, `--compare`, `--declare <unit>`, `--compare-city-canvas`, `--census-set`, `--root`, `--jobs`, `--self-test` on
     synthetic pages. Scoring is not here: it is `tools/anchor-drift.js --score`.
  2. **Camera probes** (event logs of `getZoom()`, `getMaxZoom()`, `getCenter()`, the pCity img count and src, every
     `setView`/`setMaxZoom` call wrapped in-page): P1, P2, P5, P6, P7, P8, P9, a 12-pan sweep (every city kind, open
     sea, frame edge) for unrequested zoom change and catchment pops, a Sokundo/Kanae bisector oscillation, every fly
     entry point (`flyIntoCity`, `flyToMarker`, company/faction flies, gazetteer flies, `handleHash`) for second-stage
     zoom and overshoot, P12 (visible base tiles at z10.5/11.0/11.5 per profile and era), and a scripted pinch/wheel
     descent past z6.5 with no fly (does a plan register?).
  3. **Town set and plan hashes by name** (T5, AN33). `town-set@1a.json`: the generated-town set derived from the tree
     (`--census-set`; 136 at HEAD: 17 towns, 116 villages, 3 ruins, matching `generated-plan-vector-budget.json`
     `population.counts`), static derivation and live set compared. `plan-shas.json`: per town of that set the sha256 of
     its plan `data:` URL, per DPR class. Each
     town is generated **by name, not by catchment**: a fresh page per town (or small batch) at a fixed start view,
     `ATLAS.descend(name)` (flyIntoCity calls `ensureCityGen(key)` and `ensureCityGenNow(key)` by key), wait for
     network idle and tile load, then read `ATLAS.cityReg[name].url` twice ≥ 500 ms apart after the mask sample has
     applied; record only when both reads match (the synthetic-to-melded swap has happened). Each row records its
     generation path (`descend`). A `setView(anchor, 7, {animate:false})` pass is an optional cross-check that excludes
     alias-table twins (Maeges shares Hordon's anchor at HEAD, and `nearestCity` keeps the first strict minimum,
     `if(d<bd){bd=d;best=k;ba=a;}`).
  4. **Camera baseline and known positives.** Two runs → `baseline-camera.json`; the camera rows of `remeasure.json`
     (shift:* camera ids, refs:C1) with the `floors` object; `run-time.json` (5-town calibration, wall-time estimate
     for the N-town probes). The AN8 catchment radii may be revised centrally from the sweep before Anchor 2's accept
     file is written.
- **Why.** The dossier ran no browser; 184 of 354 items are disputed. Re-measured here (**to re-measure** in every later
  target): shift:catchment-swap-pop [D], shift:ensurearrival-hijack [D], shift:hard-arrival-setview [D],
  shift:setminmax-zoom-race [D], shift:view-hash-lossy [D] (P9 decides), shift:midfly-mask-callback [D],
  shift:eager-overlay-swap-on-fly [D], shift:synthetic-to-melded-swap [D], shift:flyto-unclamped-target [D],
  shift:retina-base-dropout [D], refs:C1 [D]. Known positives (survived): shift:maxzoom-ease-down [S] (dz up to 3.0),
  shift:hordon-maeges-duplicate [S].
- **Depends on.** Anchor 0. (A-U3's tap resolver has passed: `docs/mobile/state.json`.)
- **Gates and absolute targets.** Rehearsed against a centrally written synthetic capture (T1).
  - `node tools/anchor-measure.js --self-test` exits 0 (including: every gate named "five profiles" ran
    `Object.keys(PROFILES)`; every `remeasure.json` unit has a floor);
  - two camera baseline runs equal on every key outside `timing` and `shots` (`--compare` 0 differing keys);
  - every camera probe id in `probes.json` has `status:measured` or a `deferred.json` row with a reason;
  - **known positives at HEAD** (T9), each failing the item if missed: `cam.ease_down.dz_max_at_head` ≥ 1.0 (P1 after
    `panBy([1800,0])` at Kanae); `base.tiles_visible_at_z10_5_dpr_gt1` = 0 on iphone13, pixel7, desktop2x (P12);
    `p5.maeges_selects_hordon_plan_at_head` = true;
  - `town_set.static_vs_live_mismatch` = 0; `plan-shas.json` has N(town-set@1a) rows (136 at HEAD);
    `plan_shas.ungenerated` = 0; `plan_shas.twin_duplicate` = 0 (two names with the same sha and the same anchor);
    equal within each DPR class (all N on desktop and iphone13; the provisional 12-town sample on the other three) and
    across both runs;
  - `maps-site/**`, `index.html`, every `.claude/workflows/*.js`, `tools/mobile-capture.js` and `docs/mobile/**`
    sha-unchanged; every mobile-capture call passed `--shots-dir` under `docs/anchor/shots/`; lock held during browser
    work; port ≠ 8544.
- **UG3 / cityCanvasSha.** None.
- **Owner gate.** None. **Queue.** Directly after Anchor 0.

---

### Anchor 2 · The camera stays where the reader leaves it

- **Scope.** `maps-site/index.html` only, lifecycle code (none pinned): `function worldCityUpdate`,
  `function nearestCity` (its use), `function flyIntoCity`, `function ensureArrival`, `function exitChart`,
  `function enterChart`, the body of `function handleHash` (its declaration text stays byte-identical: it is a Filigree
  flag-1 literal), the fly entry points, `function makeBase`, and two new helpers: `capAt(x,y)` (Z_OPEN_MAX outside
  every catchment; the city's `cityMaxZ` inside one; Anchor 7 extends it, never forks it) and the pass-through
  `placedAnchor(key)` (returns the raw `CITY_ANCHORS` entry; Anchor 4 fills it; F17).
- **Changes.**
  1. **Owner answer 3.** In `worldCityUpdate`, `allowed = max(capAt(centre), map.getZoom())` before the compare in
     `if(Math.abs(map.getMaxZoom()-allowed)>0.001)map.setMaxZoom(allowed); // Leaflet eases down`. The cap only
     ratchets down as the reader zooms out.
  2. **Catchment hysteresis.** Enter at 3·footR (today `bd<=3*footR(ba.kind)`); keep the active city until the centre
     is beyond 4·footR *and* its box is off screen; switch only to a city nearer by ≥ 1·footR. Radii are AN8
     defaults; the Anchor 1a sweep may revise them centrally before the accept file is written.
  3. **A per-descent arrival token.** `ensureArrival` acts only while its token is current; any pointerdown, wheel,
     key, touch or new fly since the descent began invalidates it.
  4. **`exitChart`.** Restore the saved centre and zoom after the min/max clamps settle (the queued animated
     `setZoom` race behind `map.setMinZoom(s.minZoom); map.setMaxZoom(s.maxZoom);`).
  5. **`#view`** (AN8). The cap for the first `worldCityUpdate` comes from the requested view
     (`min(request, capAt(dest))`). The writer
     `setHash('#view='+c.x.toFixed(0)+','+c.y.toFixed(0)+','+map.getZoom().toFixed(2))` gains zoom-scaled precision:
     `d = min(3, max(0, ceil((z − NZ)·log10 2)))` decimals with `NZ=4`. Every view at z ≤ 4 therefore writes exactly
     today's string, so the mobile reference's `atlas.landscape.tap_epeshu.opened_hash` = "#view=1236,1417,3.30"
     (`docs/mobile/captures/rebase-13.json`, the only `#view=` string it holds) stays byte-identical and is not
     declared; the round trip stays ≤ 0.5 screen px up to z11.5, where whole atlas px lose up to 90 screen px. The
     parser (`/view=([-\d.]+),([-\d.]+),([-\d.]+)/`) already accepts both forms. If the reference current when the
     accept file is authored holds a `#view=` string at z > 4, that leaf is declared concretely and scored by
     parse-equality instead.
  6. **Fly clamp** (C8, T6, F16). Every fly entry targets `min(request, capAt(dest))` and generates its plan through
     flyIntoCity (`ensureCityGen` + `ensureCityGenNow`), as today. Only fly entry points apply the clamp; `capAt`
     never generates. Plan generation is otherwise unchanged: the branch
     `if(near&&z>6.5)ensureCityGen(near.name);` in worldCityUpdate and the prewarm line
     `(window.requestIdleCallback||function(f){setTimeout(f,180);})` (the second wide clock token) stay byte-identical,
     so pans and pinches still generate.
  7. **Overlay continuity.** The departing overlay stays until z < 6.8 during a fly. A mask callback or a melded plan
     that lands **while a fly is animating** waits for `moveend` (no swap and no `worldCityUpdate` mid-fly); one that
     lands while nothing is animating swaps at once, or on the next frame.
  8. **The print under every allowed zoom** (F12, AN29). In `makeBase`, the tile layer's `maxZoom` becomes
     `Math.ceil(Z_STREET)+(RETINA?1:0)`, so the effective maxZoom is 12 on every DPR after `detectRetina`. The map's
     own maxZoom stays `Z_STREET`; `maxNativeZoom` and `TILES_V` are unchanged.
- **Why.** shift:maxzoom-ease-down [S] (dz up to 3.0), refs:C3 [S], own-atlas:a3 [D]; **to re-measure**:
  shift:catchment-swap-pop, shift:ensurearrival-hijack, shift:hard-arrival-setview, shift:setminmax-zoom-race,
  shift:view-hash-lossy, shift:midfly-mask-callback, shift:eager-overlay-swap-on-fly, shift:synthetic-to-melded-swap,
  shift:flyto-unclamped-target, shift:ceiling-by-centre-not-cursor, shift:retina-base-dropout (all [D]); OQ13 settled
  by owner answer 3.
- **Depends on.** Anchor 1a (its baseline gives every "before"). Not on 1b, 4o or Anchor 3.
- **Gates and absolute targets** (anchor-measure, desktop and iphone13 unless stated, virtual clock):
  - P1: `cam.ease_down.dz_max` ≤ 0.001 over 3 s without input after `panBy([1800,0])` at Kanae, Epēshu, one village,
    one ruin, and after a drag at z9 from Epēshu into open sea (dossier ~2.3 / 1.885; to re-measure);
  - `cam.cap_below_zoom` = 0 events (`getMaxZoom() < getZoom() − 1e-3` after any zoomend/moveend in the sweep);
  - `cam.unrequested_zoom_changes` = 0 in the 12-pan sweep;
  - P8: `cam.jump_after_input` = 0 view changes from timers after a synthetic drag at t = 300 ms (dossier ~4.7 levels;
    to re-measure);
  - P6: exitChart centre error ≤ 1.0 atlas px and zoom error ≤ 0.01 for 'Epēshu' and 'Seat'; a following
    `ATLAS.fly('Kanae')` lands within 0.5 zoom of its target (dossier ~1113 atlas px; to re-measure);
  - P9: landed zoom = min(request, capAt(dest)) ± 0.01 and centre ≤ 0.1 atlas px for `#view=1236,1415,9.5`,
    `#view=542,50,10.5` and a ruin at 11; `view_hash.roundtrip_screen_err` ≤ 0.5 screen px at z6.15, 9.5, 10.5 and
    11.5; `view_hash.reference_strings_changed` = 0 against the mobile reference;
  - P7 / eager swap: `.leaflet-pCity-pane img` count never 0 in any rAF with z ≥ 6.8 during a cold
    `ATLAS.descend('Sokundo')`;
  - P2: POI destination drift ≤ 1 atlas px between fly start and landing;
  - catchment: ≤ 1 overlay swap over 10 oscillations of ±0.25·footR across the Sokundo/Kanae bisector at z7.6; no
    overlay whose box is ≥ 25 % on screen loses > 0.25 opacity in one frame;
  - fly clamp: `cam.fly_overshoot` = 0 and second-stage zoom change after `moveend` = 0 for every fly entry;
  - **generation kept** (T6, C8): `gen.setview_probe_complete` = N(town-set@2) minus listed twins (Maeges at HEAD), each sha
    equal to `Anchor 2-before`; `gen.pinch_descent_registered` = 1 for each of an ungenerated village, a ruin and a
    town after a scripted pinch/wheel descent past z6.5 with no fly; `cam.melded_swap_pending_after_settle` = 0;
  - **print under the cap** (F12): `base.tiles_visible` > 0 at z10.5, z11.0 and z11.5 on iphone13, pixel7, desktop2x
    and desktop, in all three eras;
  - `placedAnchor(key)` deep-equals `CITY_ANCHORS[key]` for every key;
  - identity: pins, clock tokens 1/2, panes, `ATLAS.tiers()` unchanged; the `function handleHash` declaration and
    every live flag-1 literal still resolve; mobile identity against `Anchor 2-before` with `allowed_declared` = the AN32 code-unit byte
    leaves only (`first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}`, `repeat_visit.bytes` on all five
    profiles, each `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`, request counts unchanged) and
    `declare.surplus_keys` = 0 (tap views end at z6.15 and the whole chart sits at `Z_OPEN_MAX` 8); the `city_canvas`
    key set and values unchanged.
- **UG3 / cityCanvasSha.** Untouched by construction (the trio descents land the same plans); gated by identity.
- **Owner gate.** None (answer 3 applied). **Queue.** Window A, directly after Anchor 1a. After it lands, the central
  session adds `function placedAnchor` to the §7 placement row if Filigree 2 has not yet run (docs-only).

---

### Anchor 1b · The registration instrument and the Epēshu sheet (tool)

- **Scope.** Extends `tools/anchor-measure.js`; new files `docs/anchor/measure/{print-model.json, baseline.json,
  remeasure.json (remaining rows), deferred.json, roads.json, anchor-rings-table.json, g0-3.json,
  epeshu-scale-options.{json,md}, expected/anchor-3.json}`; `docs/anchor/evidence/epeshu-scale-options.jpg` (≤ 300 KB). **No app file is edited.**
- **Units.**
  1. **Print and art models.** Overlay bounds from the `.leaflet-pCity-pane img` rect through
     `containerPointToLatLng`. Print model from the z5 tiles: ring detector (enclosed-component centroid, the
     `anchors-off-print.json` method), glyph class (○ / ◉), print water mask per footprint window, road-dot
     centroids, river pixels. Art model from `maps-site/art/overlay-{Epeshu,Summarch}.jpg` with the
     `three-coasts-epeshu.json` colour rule.
  2. **Registration probes.** P4 (coast and road chamfer, art→print and print→art, atlas px and screen px at
     z7.1/7.3/7.5/7.8/cityMaxZ, for Epēshu, Summarch at ring and literal, Sokundo, Damoklir); **roads**: the road
     chamfer metric (printed dotted-road centroids against the shipped road polylines of `maps-site/data/named-ways.json`,
     rms / p95 both ways, per footprint window and network-wide; never the unloaded fragments of `traced-roads.json`)
     and the Sun Road offset (the Road that Walks with the Sun, 28 'trace approximate' vertices, median 31.3 atlas px,
     gap-print:vop-01 [D], to re-measure), written to `docs/anchor/measure/roads.json` with the `named-ways.json` sha,
     so "Traced road network" can re-score its own output with the same metric (§6);
     P13 seam bands; P15
     river crossings (18 towns, decoded from the plan `data:` URLs; report only, §2.6); P18 crispness; P19 eras; R1
     rounding at rest and per rAF during `ATLAS.fly`; R2 swipe evidence (tools-only); road-stub miss.
  3. **The anchor-to-ring table with a per-glyph convention measure** (EV1). For all 138 anchors (136 rows plus the
     Summarch and Penthelon literals): nearest ring, glyph, verdict, and the offset anchor − ring. For ○ and ◉
     separately: how many on-ring anchors lie within 0.2 px of each candidate (ring −(1,1), ring centre, marker
     −(0,2), census marker ring −(1,0) / ◉ ring +(0,2)) and the residual. The table's `convention` block names one
     point per glyph; AN4 reads it (◉ defaults to ring centre unless the table shows otherwise). Also
     `expected/anchor-3.json`: the moved rows under that convention.
  4. **G0-3, a report only** (T3). The trio's plan hash under each convention: one fresh browser context per
     (town, convention) plus the HEAD anchor (3 × 4). The town's row in `data/city-anchors.json` is rewritten by
     `page.route` before boot, so `CITY_ANCHORS`, the closure-private mask cache (`var MASKQ={};`) and the cached
     approaches (`if(a._appr)return a._appr;`) are all built from the new point. Then `ATLAS.descend(name)`, wait until
     the melded url is stable over two rAFs after the mask callback, hash, and log the gate and sea sets. Written to
     `g0-3.json`, labelled "HEAD `genCityCanvas`; convention sensitivity only; never a gate reference". Never by
     deleting a `cityReg` entry in a page that already generated the town (the cache would reuse the old mask).
  5. **Seam rendering probes** on throwaway copies (`mktemp -d`): P14 percent `clip-path: polygon()` on the Epēshu img
     at DP 0.25 and 0.5, at z7.3 and at its cap, through button zoom, pinch and `ATLAS.descend('Epēshu')`, with the
     `-webkit-mask` fallback; P16 fill ΔE against the print sea the model measures in the chart's window (central ruling 2026-12-29: Epēshu about [176,168,129] at z5; the earlier [159,152,117] is not reproduced by the tiles). The only screenshot-scored probes.
  6. **Baseline, re-measure, deferred, Epēshu sheet.** Two full runs → `baseline.json` (M0); the remaining
     `remeasure.json` rows; `deferred.json` (§2.6). Optional unit: S13 (sim fingerprint under a +20 m `cityLabels`
     move, on a `mktemp -d` copy of `index.html`) and S22 (atlas gate bearings against sim `s.entries`), reports only;
     their failure only adds a `deferred.json` row.
- **The Epēshu scale sheet** (`epeshu-scale-options.{json,md}` + the composite JPEG):
  - sweep s ∈ {0.60, 0.65, …, 1.00}. At each s an **adaptive centre grid** (EV2): dx, dy ∈ [−16, +16] atlas px in
    1 px steps, translation only; if the best centre lies on the boundary, the window extends by 8 px on that side and
    is searched again, up to ±32. Per column `best_dx`, `best_dy`, `grid` (the final window) and `edge_hit`;
  - per column: coast chamfer rms / p95 / max both ways (atlas px; screen px at z7.3 and at that s's z_native); seam
    band 1 and 2 areas before and after clip + fill (atlas px²), **with the clip ring at the DP P14 selects (0.25 or
    0.5), through the same mask port and islet fill as the stored ring, the DP recorded beside the column** (T16); sim
    label spread ratio and built-up/sim-disc ratio (`epeshu-scale-vs-sim.json` method); where the Epēshīn Forum and the
    harbour mouth fall against the printed ring; POI displacement from today; z_native = 4 + log2(3072/(52·s)) (the cap
    and the drawn hand-off; 10.62 at 0.6, 9.885 at 1.0, gap-G0:G0-17 [S]); texels per device px at the fly landing on
    iphone13;
  - highlighted: the coast fit (dossier 0.6x + 3 E, 3.58 rms, gap-coasts:tc-4 [S]) and the sim fit (about 1.0x,
    gap-G0:G0-15 [D], to re-measure); `edge_hit` shown on the .md and the composite;
  - the image: three placements (0.6x, 0.8x, 1.0x) × (swipe at z7.3, print coast drawn over the chart at z9);
  - the sheet states no preference.
- **Why.** Re-measured here (**to re-measure** in every later target): shift:canon-art-fit-by-box [D],
  shift:crossfade-double-image [D], gap-G0:G0-2 [D], gap-G0:G0-15 [D], gap-G0:G0-18 [D],
  gap-G8:G8-1/G8-4/G8-8/G8-9/G8-11 [D], gap-anchor:C2/C5/C6 [D], gap-print:vop-01 [D], own-sim:S13 [D], own-sim:S22
  [D]. Survived anchors for the method: gap-coasts:tc-4 [S], gap-G0:G0-12 [S] (91.9 / 74.4 px²), gap-G0:G0-1 [S],
  gap-G0:G0-3 [S], gap-G0:G0-7 [S], vlod:VL10 [S], shift:anchor-on-label [S], shift:summarch-anchor-literal [S].
- **Depends on.** Anchor 1a.
- **Gates and absolute targets.** Rehearsed against a central expected output (T1).
  - `--self-test` exits 0; two baseline runs equal on every key outside `timing` and `shots`;
  - every probe id in `probes.json` (P1, P2, P4-P19, R1, R2, S13, S22, G0-3; P3 does not exist) has `status:measured`
    or a `deferred.json` row with a reason; R3 deferred;
  - `remeasure.json` has one row per [D] id above and in Anchor 1a, each `{finding, dossier_value, measured, unit,
    probe, delta, verdict}`, scored with the per-unit floors (§2.4);
  - **known positives** (T9), each failing the item if missed: `rings.within3px` over the 98 anchors in scope = 88,
    and the over-3 px set equals `anchors-off-print.json` `summary.over_3px` (10 names); `rings.gt5px_count` = 39 within
    the remeasure tolerance; Penthelon literal-to-ring 112.8 ± 0.5 atlas px; Summarch literal-to-ring within ± 0.5 of
    the shift:summarch-anchor-literal [S] value read from `findings.json` at authoring (19.9 to the marker (542,52));
  - `anchor-rings-table.json` has a `convention` block for ○ and for ◉ (each with candidate counts and residuals);
  - the sheet reproduces gap-coasts:tc-4 at (0.60, +3 E, 0) within ±0.25 atlas px rms (3.58); if not, the item fails
    and the cause is written down;
  - `gap-G0:G0-12` reproduced at 0.6x + 3E within ±10 % (91.9 / 74.4 px²);
  - **sheet gates** (T9, EV2): `scale_sheet.columns` = 9 (0.60..1.00 by 0.05); `scale_sheet.missing_measures` = 0 over
    the per-column set above; `scale_sheet.highlighted` = {coast fit, sim fit} (2); composite jpg ≤ 300 KB with the
    3 placements × 2 views; `scale_sheet.preference_words` = 0 (a tool lint of the .md); **`edge_hit` false in every
    column**, else the item fails and the column and side are written down;
  - `roads.missing_measures` = 0 (Sun Road offset with its remeasure row, chamfer per footprint and network-wide,
    the `named-ways.json` sha);
  - `g0-3.json` present and labelled report-only;
  - app tree, `.claude/workflows/*.js`, `tools/mobile-capture.js` and `docs/mobile/**` sha-unchanged; lock held;
    port ≠ 8544.
- **UG3 / cityCanvasSha.** None.
- **Owner gate.** None; it produces the 4o sheet. **Queue.** Directly after Anchor 2 (Window A).

---

### Anchor 4o · Epēshu's scale (OWNER CHECKPOINT)

- **Scope.** The central session puts `docs/anchor/measure/epeshu-scale-options.md` and
  `docs/anchor/evidence/epeshu-scale-options.jpg` before the owner, only once the sheet has passed every Anchor 1b
  sheet gate: the coast fit and the sim fit side by side, every column with the same measures. The owner picks s in
  [0.60, 1.00] (owner answer 4). Recorded in one docs-only commit:
  - `"epeshu_scale_pick": {"s": <number>, "answered": "YYYY-MM-DD", "from": "docs/anchor/measure/epeshu-scale-options.json@<sha256>"}`
    in `docs/anchor/owner-answers.json`. `from` is **provenance only, never a validity test** (OWN-2);
  - the sheet the owner saw, frozen as `docs/anchor/evidence/epeshu-scale-options@<sha>.{json,md,jpg}`.
  The centre is not asked: it is the measured interior coast best fit at that s (AN9).
  - **Central re-fit step** (in the same docs-only commit, after the pick is recorded and before Anchor 4's expected
    record, accept file and red record are authored): `node tools/anchor-measure.js --probe epeshu-fit --s <pick>`,
    with the same adaptive window and `edge_hit` check, writes `docs/anchor/measure/epeshu-fit-at-pick.json`
    (`{s, centre, rms, sheet_sha, edge_hit}`), never `epeshu-scale-options.json`. Anchor 4 only reads it; its expected
    record and its bracketed targets are computed from it, so nothing Anchor 4 writes feeds its own reference.
  - If Anchor 1b is later re-run and the coast best fit moves, Anchor 4's preflight re-fit no longer equals the file:
    the unit returns `held: epeshu-fit-at-pick stale`, the central session re-runs the step above (old and new sheet
    shas noted in `state.json`) and re-authors Anchor 4's expected record and red record. It never re-raises 4o and
    never asks the owner again, unless the owner chooses to revise the pick.
  - **Placement.** The same commit records `anchor4_window` in `docs/anchor/state.json`: A if the pick lands before
    "Mobile · Filigree 3 phone slice pass" reaches the head, else B. If Anchor 6 reaches the head with the pick still
    open, the central session records C (AN31).
- **Why.** Owner answer `epeshu_scale` ("the owner picks a scale inside 0.6-1.0x then"; OQ8); gap-G0:G0-15 [D] (coast
  and sim disagree); gap-coasts:tc-4 [S]; ties:Epēshu [S] (0 strict ties: a policy choice).
- **Depends on.** Anchor 1b (sheet gates green).
- **Gate.** The pick exists, parses and has 0.60 ≤ s ≤ 1.00. Otherwise Anchor 4 preflight returns
  `blocked: epeshu_scale_pick missing or out of range`. `epeshu-fit-at-pick.json` exists with s equal to the pick and
  `edge_hit` false before `docs/anchor/accept/anchor-4.json` is authored; `anchor4_window` is recorded.
- **Owner gate.** Yes, the only one. Owner-run: a polish run leaves it unchecked and takes the next item. It blocks
  Anchor 4 only (and through it 4f, 4r, 8, 9, 9r), never Anchors 2, 3, 3c, 5, 6, 7a, 7t or 7, the Mobile rebase line
  or Living 1 (AN31: with Anchor 4 in Window C, Anchor 6 does not wait for it and Living 1 does not wait for Anchor 9).
- **Queue.** Raised as soon as Anchor 1b lands; to be answered before Filigree 3 starts (Window A), else before Anchor 6
  reaches the head (Window B), else Anchor 4 and 4f park directly above Anchor 8 (Window C).

---

### Anchor 3 · Rings, not labels (anchor data; closes filigree R21: Hordon/Maeges anchor, Drāmūz marker)

- **Scope.** A data tool `tools/anchor-rings.js` (offline, deterministic; reads `print-model.json` and
  `anchor-rings-table.json`; `--write`, `--check`, `--plan`, `--include <group>`). Preflight reads `rulings.json`
  overrides for AN4, AN5 and AN7. Outputs:
  - `maps-site/data/city-anchors.json`: the verdict-"move" rows of the G0-1 table, minus the held groups;
  - the meshedWorldInit literal `CITY_ANCHORS['Summarch']={atlasX:523,atlasY:58,` (one line);
  - the twins alias table `docs/anchor/data/aliases.json`, applied: every exact copy of a moved town's old coordinate
    moves with it. For Summarch: the `maps-site/data/factions.json` seat (`"seat": { "label": "Summarch", "x": 523,
    "y": 58 }`), the seven `"x": 523` rows of `maps-site/data/party.json`, the `party-route.json` waypoint. The second
    visit (545,80) is kept on purpose; approximate pips are kept (the Sepos pip (560,300), 410.6 px off,
    "interpolated"); road geometry is never a twin (AN23);
  - `docs/anchor/data/exceptions.json` (reviewed, by name, each with a reason);
  - re-measured `sea.side` / `sea.distPx` for moved rows (gap-anchor:C5 [D]);
  - marker rows in `maps-site/data/maps_markers.json`: Drāmūz's marker onto its ring (anchor kept); Paga's anchor and
    marker re-snapped to the printed ○ near (2074,809);
  - regenerated `maps-site/data/gazetteer.json` (`node tools/build-gazetteer.js`, never hand-edited; 17 anchor-only
    names, gap-consumers:C11 [D]) and offline manifest (`--atlas`, then `--check`).
- **Targets.** Each moved row goes to the **measured convention point of its glyph** (AN4, from the Anchor 1b table:
  ○ and ◉ separately; ◉ targets default to ring centre unless the table shows otherwise). Summarch: by translation
  to its detected ◉ (ring centre (542.0,50.0) by the detector, dossier P4 541.75,49.75). Hordon: to its own ◉ at
  (1124,1690), off Maeges' (1139,1730).
- **Held, not moved here.** The trio (Anchor 6; owner answer 5). The census-dependent rows (Anchor 3c): Shengo, the six
  `trace` records whose marker equals the anchor and both are off print (Pomos, Ishin, Pish, Ītor Hāspira,
  Ūmak-nūs-Ion, **Paril**; gap-G0:G0-4 [S]). Paril is a "move" verdict (on Mūmakon's ring, the wrong town), listed as
  "moved in 3c", never in a keep or unmoved set (EV1). Epēshu (F10/V6; registered by Anchor 4; own-atlas:b3 [D]).
  Keeps with a written `offDot` reason: Penthelon (a move drowns its plan through the pinned `sampleCityMask`'s colour
  test, gap-anchor:C3 [S]), Kolens and Sjefenhold (no printed ring within 3·footR, `anchors-off-print.json`).
  Ūmak-nūs-Ion (a duplicate of Iimak-nūs-Ion) is kept off-dot by default and decided with the census rows (AN5). **Any twin move whose plan-shas diff or approach set would change a trio plan** (e.g. Sun
  Road vertices near Tamaron, gap-anchor:C7 [D]) is deferred to Anchor 6 by the tool, or recorded as an exception if it
  is road geometry.
- **Filigree 2 inserts** (C4). When the central session applies Filigree 2's returned `polish_inserts`, it drops any
  insert whose item names Hordon/Maeges or Drāmūz and records the drop in this item's entry. If such a line was
  already written, Anchor 3 checks it off centrally, citing the `anchor-rings.js --check` result.
- **Why.** shift:anchor-on-label [S] (39 anchors > 5 px; Penthelon 112.8); shift:summarch-anchor-literal [S];
  ties:Summarch [S] (translation (+18.75,−8.25)); shift:hordon-maeges-duplicate [S]; gap-G0:G0-1 [S] (45 move / 2 keep
  / 4 owner calls); gap-G0:G0-3 [S] (convention before any re-cut); gap-anchor:C1/C2 [D] (the printed glyph is the
  truth; derived offline, no runtime marker-wins rule); shift:route-faction-coords-off-town [D]; filigree R21 rows
  closed here.
- **Depends on.** Anchor 1b only (the ring table with its convention block, and `expected/anchor-3.json`).
- **Gates and absolute targets** (against `Anchor 3-before`).
  - every moved row ≤ 0.5 atlas px from its glyph's convention point; `--check` fails any moved row that is not;
  - **`anchor.unmoved_changed` = 0** over every row the tool does not move, including the 87 unmoved on-ring anchors
    of the 98-anchor scope (OQ1). Paril is a move (3c);
  - anchors > 3 px from a ring = exactly {held ∪ keeps ∪ deferred}, listed by the tool; 0 unlisted;
    `anchor.exception_without_reason` = 0; `anchor.shared_ring` = 0;
  - Summarch literal and every twin at the same convention point ± 0.25; the count of the 523/58 pair in
    `maps-site/index.html` and `maps-site/data/{factions,party,party-route}.json` = 0; `alias.unresolved` = 0;
  - Hordon ≠ Maeges; P5 cold `#chart=Maeges` selects Maeges' plan, largest unrequested Δzoom ≤ 0.15 (dossier 2.33 dz;
    to re-measure); P4 at Summarch: ring-dot to plan-centre ≤ 1 atlas px at z7.3;
  - `node tools/anchor-rings.js --check` exits 0 (two runs byte-identical); `--write` on a fresh copy byte-equals
    `expected/anchor-3.json`; gazetteer and manifest regenerate byte-identically on rerun; manifest `--check` exits 0;
  - plan-shas: only towns whose anchor or twin moved differ; **the trio's entries unchanged**; `cityCanvasSha` equal
    to the before-capture on all five profiles;
  - identity outside the tool-derived regions; mobile `declare.surplus_keys` = 0 against `allowed_declared` (the
    gazetteer-fed search rows, plus the AN32 data-unit byte leaves on all five profiles: `first_load.{bytes,
    by_cat.data.bytes, by_cat.html_other.bytes, max_asset.bytes}` and `repeat_visit.bytes`, html_other and max_asset
    because the Summarch literal sits in `maps-site/index.html`, each `<= ref + max(256 B, 1.10 × rehearsal delta)`;
    request counts unchanged);
  - reports (no gate): P15 and stub-miss at the new anchors; filigree fixture hexes F01-F12 class sets
    (`node tools/filigree-dem.js --bbox`); the living sea-mask rule pass count (14 of 38 at HEAD, gap-anchor:C5 [D]).
- **UG3 / cityCanvasSha.** Data plus one `maps-site/index.html` literal (so the mobile app_sha trigger fires);
  `atlas_fn_sha` unchanged; `cityCanvasSha` unchanged by construction (trio held, trio-affecting twins deferred,
  guarded by plan-shas).
- **Owner gate.** None; AN4, AN5, AN7 overridable before it runs. **Queue.** Window A, after 4o is raised; before
  "Living · the sheet-wide sea mask (tool)", whose `--check` reads `city-anchors.json`.

---

### Anchor 4 · The two DM charts registered: one record, every reader

- **Scope.** `maps-site/index.html` (unpinned code) and `maps-site/data/city-registration.json`, written by
  `tools/anchor-register.js` (deterministic; `--write` / `--check`) from the recorded pick and
  `epeshu-fit-at-pick.json` (written by the central 4o step; this unit only reads it).
  - **Delivery: fetched, not inlined** (AN32). The record joins the existing boot data load as a 17th
    `getJSON('data/city-registration.json')` in the `Promise.all` that already loads `data/city-anchors.json`, and is
    applied in `meshedWorldInit` beside `CITY_ANCHORS`, so `placedAnchor` and `capAt` hold it before the first
    `worldCityUpdate` and `handleHash` (the `updTier(); updScale(); worldOpacityUpdate(); worldCityUpdate(); handleHash();`
    line runs inside that promise). Inlining would make the tool write into `maps-site/index.html` and give Living two
    readers of one record; the cost of fetching is exactly one request on every profile's first view and repeat visit,
    declared below.
  - **`placedAnchor(key)`** (Anchor 2's pass-through, now filled) returns `{atlasX, atlasY, kind, harbor, sea, s}`: the
    anchor shifted by the record's (dx, dy), with its scale s. For any key without a record (every generated town) it
    returns the raw anchor object. `cityBox` and `cityMaxZ` multiply `footR` by `(a.s||1)`. `CITY_ANCHORS` is never
    written, so F10's anchor stays (1236.1,1415).
  - **Every placement consumer reads it:** `ensureCityOverlay` (bounds, and its `washMake(key,reg,a)` call),
    `washRefresh` (its `washMake(key,CITYREG[key],CITY_ANCHORS[key])` call), `buildWorldPOIs`, `worldPOICoord`,
    `flyIntoCity` (`cz=cityMaxZ(a,…)` and `dest=px(a.atlasX,a.atlasY)`), `nearestCity` and `capAt`. The **pinned
    `washMake` follows translation and scale through its `a` argument with no edit** (it reads only `a.atlasX`,
    `a.atlasY` and `cityBox(a,…)`).
  - **Epēshu:** s = the owner's pick; centre = the interior coast best fit at that s. **Clip:** a percent
    `clip-path: polygon()` single ring = print land ∩ registered chart land (DP 0.25 or 0.5 per P14, islet-filled),
    stored in the record and set on the overlay `<img>` (it rides the img's own zoom transform). **Sea fill:**
    `L.imageOverlay` of an SVG `data:` polygon of print sea in the wash box, `{pane:'pCityWash', zIndex:2,
    interactive:false}`, riding `overlayOpacity`. Band 2 (chart sea over print land) is cut by the same clip so the
    land-toned wash shows.
  - **Summarch:** already on its ring (Anchor 3); its record holds the tie residual translation only (s = 1, north-up).
  - **`ATLAS.cityRecord(name)`** (read-only, added): `{box, s, z_native, hasDrawn:false}`; Anchor 7 extends it.
  - The modal chart (`enterChart`) stays in its own chart-px frame (AN12). `registerCityOverlay` is never called a
    second time; the `registerCityOverlay('Epēshu','art/overlay-Epeshu.jpg'` literal and `art/overlay-Epeshu.jpg`
    are kept (A-U11: "registerCityOverlay literal kept"; gap-mobile:C3 [S]).
  - Offline manifest regenerated (`--atlas`, `--check`).
- **Why.** shift:canon-art-fit-by-box [D] (8.48 rms; to re-measure); ties:Epēshu [S]; ties:Summarch [S];
  gap-consumers:C9 [S] (one record, or halos split from art); shift:canon-hard-edge-seam [S]; gap-G0:G0-12 [S];
  gap-G0:G0-11 [S] (no warp); gap-G0:G0-17 [S] (the cap follows the registered size); gap-G8:G8-5 [S];
  gap-G8:G8-1/G8-4/G8-9/G8-11 [D] (clip and fill; to re-measure); gap-G9:G9-1 [S] (one record for every era);
  gap-coasts:tc-6 [S]; own-atlas:b5 [S] (`cityBox` is outside `atlas_fn_sha`, so the change is declared, not hidden).
  **P4's gate replaces the dossier's "Target after registration: ≤2 screen px at z7.3"** (EV10), which no allowed
  placement can reach: gap-coasts:tc-4 [S] puts the best translate-plus-scale fit at 3.58 atlas px rms (about 35
  screen px at z7.3, 211 at 9.885), and gap-G0:G0-11 [S] rejects a warp. The remaining misfit is handled by the P13/P14
  clip, the P16 fill and the AN15 crossfade, not by the P4 number.
- **Depends on.** Anchor 4o recorded (with `epeshu-fit-at-pick.json`); Anchor 2 (`capAt`, `placedAnchor`); Anchor 3
  (Summarch on its ring). Mobile 6 passed (A-U11). In Window B also "Filigree 4 · Review → punch list" checked; in
  Window C also Anchors 6 and 7 (it then keeps the `cityRecord` fields Anchor 7 added and re-scores Anchor 7's accept
  file green).
- **Gates and absolute targets** (bracketed values filled centrally from the Anchor 1b sheet or `epeshu-fit-at-pick.json`
  at the owner's s; all to re-measure; desktop, desktop2x, iphone13; z7.3 and z_native; against `Anchor 4-before`):
  - preflight: `epeshu_fit_at_pick.stale` = 0 (else `held`, §4o); `record_ready_before_first_worldCityUpdate` = true
    (a boot `#chart=Epēshu` and a `#view` deep link into the catchment are placed and capped by the record);
  - P4: `reg.epeshu.art_to_print_rms` ≤ [sweep at s] + 0.10 atlas px, and `print_to_art_rms` likewise (dossier 3.58 at
    0.6x + 3E; 5.88-7.21 at 1.0x);
  - `reg.consumer_spread` = 0.00 atlas px: overlay box, wash centre and size, all 19 Epēshu and 9 Summarch POI halos,
    `worldPOICoord`, `cityMaxZ`, `capAt` and the fly destination put each chart point at the same atlas px; halo
    centre within 0.5 screen px of its painted badge at z9;
  - P13 (T16, F10): visible band 1 and band 2 each ≤ [sheet after-clip area at s and the chosen DP] × 1.10 + 0.5 atlas
    px² (the 0.5 floor is one mask pixel) through the applied clip (today 666.5 / 0 at the box,
    `three-coasts-epeshu.json`; 91.9 / 74.4 static at 0.6x + 3E);
  - P14 split (F10, F6): (a) **registration of the clip**: the clip polygon's vertices, projected through the overlay
    img's box transform, stay within 1 screen px of the record's stored polygon at rest and in every rAF of a flyTo, a
    pinch and `ATLAS.descend('Epēshu')`, and, during a button/wheel zoom transition, within 0.5 screen px of the img's
    own computed transform; (b) **print agreement**, static: the stored ring's Hausdorff distance to print-model land
    ≤ its DP tolerance + 0.5 atlas px (the z5 print-model resolution), stated in atlas px; (c) at z7.3 only, ≤ 1 % of
    seam-band screen pixels show chart colour; no hairline wider than 1 device px;
  - P16: fill ΔE76 ≤ 5 against the measured print sea of the chart's window (Epēshu about [176,168,129]; central ruling 2026-12-29) (wash today 14.1), also after a forced `washRefresh`;
  - P16 edge: the fill fades out past the registered chart box (x ramp × y ramp, 1 across the box, 0 at the fill box's
    edge), so at z8.6, where the print has faded to 0.12, the colour step across the fill box edge over print sea is
    ≤ 3 ΔE76 (unfeathered prototype 8.31; central ruling 2026-12-30). The record is `JSON.stringify(rows.record, null, 1)`
    + newline of the central `docs/anchor/measure/anchor-4-rows.json`; `tools/anchor-register.js` derives no geometry;
  - R1 ≤ 1 screen px at rest and per frame; P19: bounds, clip and POIs move 0 px across modern, war, imperial;
  - `cityMaxZ(Epēshu)` = 4 + log2(3072/(52·s)) ± 0.001; `#chart=Epēshu&poi=n` lands on the registered POI ± 0.5
    atlas px; the A-U11 preview → full swap keeps bounds, clip and fill;
  - `node tools/anchor-register.js --check` exits 0; `--write` on a fresh copy byte-equals the central expected record;
  - identity: pins, `TILES_V`, panes, clock tokens unchanged; `cityCanvasSha` unchanged (canon is not hashed); the
    atlas outside the tool-derived footprint union unchanged on all five profiles; mobile `allowed_declared` = the AN32
    leaves of a code unit that adds one boot fetch (on all five profiles: `first_load.{bytes, max_asset.bytes,
    by_cat.html_other.bytes, by_cat.data.bytes}` and `repeat_visit.bytes` `between [ref, ref + max(512 B, 1.10 ×
    rehearsal delta)]`; `first_load.requests`, `first_load.by_cat.data.requests`, `repeat_visit.requests` and
    `repeat_visit.cache_hits` `== ref + 1`; `declared_first_view_growth {bytes: bound, requests: 1}`), expected deltas
    written into the accept file before the red record, and `declare.surplus_keys` = 0 (no mobile view reaches z ≥ 6.8
    near either city, so nothing else moves).
- **UG3 / cityCanvasSha.** None. `washMake` is reached only through its arguments; the placement change is declared in
  `state.json` (own-atlas:b5 [S]).
- **Owner gate.** Reads Anchor 4o; nothing else asked (AN9-AN12 defaults).
- **Queue.** Window A, as soon as 4o is recorded and before "Mobile · Filigree 3 phone slice pass"; otherwise Window B,
  directly above Anchor 6, if 4o is recorded before Anchor 6 reaches the head; otherwise Window C, directly above
  Anchor 8 (AN31). After it lands in Window A, the central session adds `maps-site/data/city-registration.json`
  to the §7 placement row if Filigree 2 has not yet run.

### Anchor 4f · Filigree slice C Epēshu gate re-shoot (central, filigree tools; raised only in Window B or C)

- **Scope** (C9). Raised by the central session directly below Anchor 4 only when Anchor 4 runs in Window B or C. Anchor 4
  first records in `docs/anchor/state.json` the key `filigree_slice_c_epeshu_views_superseded: {by: "Anchor 4",
  reg_sha: <city-registration.json sha>}`. This item is central-owned and is the only step allowed to write
  `docs/filigree/gates/**`: it re-runs Filigree's own slice C Epēshu gate capture against the registered record. It
  never touches the frozen files (`gates/hexes.json`, `gates/hex/*.jpg`, `gates/3-handtest-questions.json`). If
  Filigree's tools cannot re-shoot a closed gate, it records the supersession in `state.json` only and says so in the
  §6 Filigree row.
- **Why.** Window B's cost had no owner (C9). Dossier §5.7 step 3 is cited for the Living re-freeze only.
- **Depends on.** Anchor 4 (Window B or C). **Gates.** Title avoids `Filigree data —`, `Filigree 3 stuck unit` and
  `Filigree 4 punch c`; frozen filigree files sha-unchanged; done before Anchor 6 (Window B) or Anchor 8 (Window C).
- **Owner gate.** None. **Queue.** Window B: directly below Anchor 4, above Anchor 6. Window C: directly below
  Anchor 4, above Anchor 8.

### Anchor 4r · Registration on real phones (OWNER-RUN, optional, non-blocking)

On an iPhone (Safari) and an Android phone: Epēshu and Summarch at z7.3 and at the cap, the clip edge during a pinch
(O28: `clip-path` on iOS), the fill tone, no ease-out after a pan, and the print under z11.5. Notes in
`docs/anchor/devices.json`; findings go directly above Anchor 5. It gates nothing; a polish run leaves it unchecked
and takes the next item. It may be folded into "Mobile 15 · Real-device pass" if that has not run, or into Anchor 9r.

---

### Anchor 3c · The census rows (anchor data)

- **Scope.** `tools/anchor-rings.js --write --include census`: the rows the tool flags `needs_census` (Shengo, the six
  `trace` records including Paril, Pish), plus any anchor whose marker the census adds or moves; their `sea` fields;
  alias-table twins of those rows; gazetteer and manifest regenerated. Never the trio; never Epēshu. Preflight reads
  `rulings.json` overrides for AN4 and AN5.
  - **Town set after the census** (AN33). `anchor-measure --census-set` writes `docs/anchor/measure/town-set@3c.json`;
    every name not in `town-set@1a.json` (an orphan printed town such as Parli, Mūmakon or Ilongazoro that the census
    gave an anchor) is listed, and its plan sha is taken by name per DPR class, so `plan-shas@3c.json` holds all N
    rows with the added names flagged. Then the two 12-town samples are frozen once, here, in
    `docs/anchor/measure/samples.json` (`xmur3('anchor|profiles')` and `xmur3('anchor|taps')` over the sorted names
    of town-set@3c per kind, with its sha). Anchors 6, 7a, 7 and 9 read N, the kind split and the samples from these
    files; a later change to the set is listed by the item that makes it.
- **Why.** gap-G0:G0-4 [S] (a by-name derivation cannot fix them before the census); gap-G0:G0-1 [S]; POLISH
  "Census second pass" ("resolve Pish"); `anchors-off-print.json` (Paril on Mūmakon's ring).
- **Depends on.** "Census second pass — orphan ○ dots & unmarkered towns" checked; Anchor 3.
- **Gates.** As Anchor 3 for these rows (≤ 0.5 atlas px from the glyph's convention point; unmoved rows byte-identical;
  `--check` exits 0; trio plan-shas and approach sets identical against `Anchor 3c-before`; `cityCanvasSha` unchanged;
  identity outside tool-derived regions; `allowed_declared` = the gazetteer rows plus the AN32 data-unit byte leaves
  on all five profiles, `declare.surplus_keys` = 0); `plan_shas_at_3c_rows` = N(town-set@3c);
  `town_set.added_without_plan_sha` = 0; `samples_frozen` = 2 (the tool fails if a kind is short of the taps sample);
  F01-F12 hex report.
- **Mobile reference** (C1). This item is data-only, so mobile's app_sha trigger does not fire. When it is checked, the
  central session, acting under the mobile track's rules (never an anchor agent), sets `ref_stale:true` in
  `docs/mobile/state.json` or re-takes the reference, declaring no change to `cityCanvasSha`; the step is recorded in
  `docs/anchor/state.json`.
- **UG3 / cityCanvasSha.** Unchanged, declared. **Owner gate.** None.
- **Queue.** Directly below "Census second pass", above Anchor 5 (the census is already Filigree 3's R11 blocker, so
  this adds no wait).

### Anchor 5 · Registration review

- **Scope.** `Workflow({name:'anchor-review', args:{lane:'registration', date}})` over Anchors 2, 3 and 3c, plus
  Anchor 4 in Window A.
- **Mechanical gates** (fail in code): baseline M1, a fresh capture taken by the review with every lane target green;
  remeasure deltas explained; mobile identity green; zero page errors on five profiles; `--check` of `anchor-rings`
  and (in Window A) `anchor-register`.
- **Lenses:** registration truth (R2 swipe evidence at z7.0/7.5/8.0), camera feel, determinism and pins, mobile
  identity, data twins, voice.
- **Output.** `docs/anchor/measure/final-registration.json`. M1 serves only this review and Filigree 3 slice C; later
  items compare against their own before-captures. Surviving majors become `Anchor 5 (fix K)` above it.
- **Depends on.** Anchors 2, 3, 3c; Anchor 4 only in Window A (`depends_on_window_a`). **Owner gate.** None.
- **Queue.** Directly below Anchor 3c, above "Mobile · Filigree 3 phone slice pass".

---

### Anchor 6 · The trio on their rings, and the one cityCanvasSha re-cut (after the table map)

- **Scope.** `tools/anchor-rings.js --write --include trio`: Tamaron → ◉ (1659,1554), Sokundo → ○ (1478.0,1450.0),
  Kanae → ○ (1523.0,1490.0) (ring centres; final points at the measured per-glyph convention, refined by the detector
  after a crop check, O5); their re-measured `sea` fields; every twin Anchor 3 deferred (except road geometry,
  AN23); gazetteer and manifest. Then **one re-cut**, recorded for the mobile track:
  - `docs/anchor/handoff/cityCanvasSha.json`: per profile the `cityCanvasSha` before and after; the three trio
    `city_canvas` values before and after; the trio plan-shas; the commit;
  - the central POLISH line "Mobile rebase · trio cityCanvasSha re-cut (central)" directly below this item (C1, F1).
  This track's agents never write `docs/mobile/**`; the mobile rebase trigger watches only the app files
  (`.claude/workflows/mobile-build.js`: `app_sha = … of ${REPO}/index.html and ${REPO}/maps-site/index.html`), so it
  would not fire on this data-only commit.
- **Preflight prediction ("Anchor 6m")** (EV4, C5, T3, F4). While the accept file is authored centrally (Filigree 4
  checked, no open `Filigree 4 punch c`, "Traced road network" checked):
  - `node tools/anchor-rings.js --plan --include trio` gives the crop-checked, detector-refined points the unit will
    write;
  - `node tools/anchor-measure.js --probe G0-3 --coords <those points>` runs on the pre-unit tree in fresh pages whose
    `data/city-anchors.json` request is routed (`page.route`) to the moved trio rows (and deferred twins) before boot,
    so `CITY_ANCHORS`, `MASKQ` and `_appr` are built from the new anchors;
  - it writes `docs/anchor/measure/pre-anchor6/g0-3.json` (the predicted trio plan shas per DPR class, the tree's
    `atlas_fn_sha` and the road-data sha) and `pre-anchor6/plan-shas.json`; their shas are locked in
    `docs/anchor/accept/anchor-6.red.json` and recorded in `state.json`.
  If `atlas_fn_sha` or the road-data sha at unit time differs from the prediction file, the prediction is stale: the
  accept file is re-authored, never accepted. Anchor 1b's `g0-3.json` is never a reference here.
- **Mobile accept** (T7). The Anchor 6 mobile accept **waives UG3** with the written reason "the single declared trio
  re-cut (owner answer 5); `atlas_fn_sha`, clock tokens and the sim fingerprints are scored by anchor-measure static
  gates". Those are added as anchor-measure targets: every `atlas_fn_sha` entry unchanged, `clock_tokens` multisets
  equal, the sim `fingerprint`/`rng_next` for epeshu and tamar1374 equal on all five profiles. Its `allowed_declared`
  holds concrete leaves only (never `atlas.*.cityCanvasSha`, which `lintAccept` rejects as too broad):
  `atlas.<p>.cityCanvasSha` and `atlas.<p>.city_canvas.{Tamaron,Sokundo,Kanae}` for p ∈ {iphone13, pixel7,
  landscape, desktop, desktop2x}, plus the AN32 data-unit byte leaves on the same five profiles
  (`first_load.{bytes, by_cat.data.bytes}` and `repeat_visit.bytes`, html_other and max_asset only if a literal twin in
  `maps-site/index.html` is written; each `<= ref + max(256 B, 1.10 × rehearsal delta)`; request counts unchanged).
- **Why.** Owner answer `trio_recut` (OQ6 b); gap-G0:G0-3 [S]; gap-G0:G0-2 [D] (Sokundo 5.81 px, Kanae 7.45 px; to
  re-measure); gap-consumers:C5 [D]; own-atlas:c4 [D]; gap-anchor:C6/C7 [D]; filigree density-bible coast C1.
- **Depends on.** "Filigree 4 · Review → punch list" checked (owner answer 5), with no open `Filigree 4 punch c` item;
  "Traced road network" checked (a road re-trace changes the trio's gates; this keeps the re-cut single); Anchor 5;
  Anchor 4f **only when `anchor4_window` = B** (`depends_on_by_window`). In Window A, Anchor 4 already precedes through
  Anchor 5; in Window C (4o still open when this item reaches the head) Anchor 4 and 4f park above Anchor 8 and this
  item does not wait (AN31). No Street 3/4, Living 3 or sea-mask run live.
- **Gates and absolute targets.**
  - each trio anchor ≤ 0.5 atlas px from its glyph's convention point; the crop check (ring fit residual ≤ 0.5 px)
    passes for Sokundo and Kanae before writing;
  - `node tools/anchor-measure.js --compare-city-canvas docs/anchor/captures/anchor-6-before.json <after> <after2>`:
    `city_canvas.differing` = 3 (exactly the trio), `city_canvas.keyset_changed` = 0, `city_canvas.dpr_gt1_classes` = 1
    (the 1x desktop scored as its own class), `city_canvas.unstable` = 0 across two captures;
  - `trio_hash_vs_prediction_mismatch` = 0 against `pre-anchor6/g0-3.json` within each DPR class, and the live
    `atlas_fn_sha` equals the one recorded there;
  - plan-shas against `Anchor 6-before`: only the trio and deferred-twin rows differ; `atlas_fn_sha` unchanged; every
    other mobile-capture key equals the before-capture outside tool-derived regions, the AN32 byte leaves within their
    bounds; `declare.surplus_keys` = 0 against the trio leaves plus the byte leaves;
  - `handoff/cityCanvasSha.json` after values equal the accepted capture; the "Mobile rebase · trio cityCanvasSha
    re-cut (central)" line exists directly below this item before it is checked;
  - reports: Filigree gates whose fixtures include the trio, re-scored read-only by the filigree tools (Kanae and
    Sokundo are R19 shield cases); the living sea-mask pass set recomputed to `docs/anchor/handoff/sea-mask.json`; P15
    at the trio.
- **UG3 / cityCanvasSha.** The single intended change: concrete leaf keys, UG3 waived with a reason, counts scored by
  `--compare-city-canvas`, recorded in the hand-off file.
- **Owner gate.** None beyond answer 5. **Queue.** Directly below "Filigree 4 · Review → punch list" (or below Anchor
  4f in Window B; in Window C it does not wait for Anchor 4), above "Mobile later · census pin names on phones"; before Street 3 starts (or between Street 3 runs)
  and before the sea mask.

### Mobile rebase · trio cityCanvasSha re-cut (central, mobile-owned)

- **Scope** (C1, F1). The central session, under the mobile track's rules (never an anchor agent):
  1. re-takes the mobile reference with the mobile track's own capture tooling (`tools/mobile-capture.js`, with
     `--shots-dir` outside `docs/mobile`);
  2. checks that the only change from the previous reference is the declared trio: exactly the three
     `atlas.<p>.city_canvas` values and the `atlas.<p>.cityCanvasSha` values, matching
     `docs/anchor/handoff/cityCanvasSha.json`;
  3. records it in `docs/mobile/state.json` `rebase[]` (or sets `ref_stale:true` so the next mobile-build run re-takes
     the reference) and updates the reference in `docs/mobile/final.json`.
- **Why.** Owner answer 5 ("re-cut once") needs a recording step; mobile's trigger only sees app files.
- **Depends on.** Anchor 6. **Gates.** Changed keys = exactly those in the hand-off file; must be checked before any
  later Mobile item runs. **Queue.** Directly below Anchor 6, above "Mobile later · census pin names on phones".

---

### Anchor 7t · The chart tracer (tool, offline data)

- **Scope.** `tools/anchor-trace.js` (deterministic) and `docs/anchor/trace/{epeshu,summarch}/` (unserved; Anchor 8
  installs). Decode `maps-site/charts/epeshu` (3914×4200) and `maps-site/charts/summarch` (4245×3951) at their native
  level in the same Playwright Chromium (no new dependency); classify to the fixed palette centroids of
  `dm-chart-vector-budget.json` (water, ground/hinterland, building, tree, field, Summarch's wall ring); mask the 28 POI
  badges and the legend by a hand-reviewed `docs/anchor/data/trace-masks.json`, in-filled before classing; marching
  squares + Douglas-Peucker at three LODs (DP 2 / 1 / 0.5 chart px); **chunk on a fixed grid `CHUNK_PX` = 512 chart
  px, aligned to chart px (0,0)** (EV7), recorded in `docs/anchor/geom/dm.json`, the manifest and the gates; POI
  footprints = the traced building the badge sits on, by its rim (≥ 45 of 360 samples at r + 2), else the badge disc as a
  site (central ruling 2026-12-29, README §7); `dm.json` holds the sha per chunk and the manifest. Streets are
  the negative of ground (the charts paint none, gap-G0:G0-20 [S]). The ground/hinterland and water classes are kept
  as fills (AN28: the drawn city paints its own ground).
- **Why.** Owner answer 1 (no MFCG sources: tracing is the only route; OQ17); gap-G0:G0-19 [S] (full-building Epēshu
  177k vertices at DP 1; skeleton 4,624); gap-G0:G0-20 [S]; gap-G0:G0-21 [D]; `dm-chart-vector-budget.json`
  `labelContamination`.
- **Depends on.** Anchor 1a (harness). Writes no app file; runs whenever `anchor-drift --hold` is clear.
- **Gates and absolute targets** (T15). Rehearsed against a central expected output.
  - two runs byte-identical (`--check`);
  - **decode anchors**: the decoded mosaic sha256 equals `inputs.<city>.mosaicPixelSha256` of the budget file, or, if
    Chromium's JPEG decode differs from PIL's, a per-decoder value recorded centrally with the pixel delta reported;
    conn4 building components at minimum area 6 px within ±2 % of `buildingCount.<city>.conn4["6"]` (Epēshu 25,371;
    Summarch 3,772); class pixel fractions within ±1 pt of `semanticClasses.<city>.pixelFractionPct`;
  - DP-loss targets in **`iouVsTracedMask`** (as in the budget's `perClass`): Epēshu buildings ≥ 0.95 at DP 0.5 and
    ≥ 0.88 at DP 1 (0.966 / 0.883), Summarch buildings ≥ 0.95 at DP 1 (0.959), water/coast ≥ 0.98, Summarch wall
    ≥ 0.96; **`iouVsRawClassMask` floors** for building and water only (Epēshu building ≥ 0.95 at DP 0.5, water
    ≥ 0.90; field and tree left out, since their raw IoU measures JPEG speckle); all to re-measure;
  - 0 zero-area polygons; 0 traced building pixels inside a badge disc; 28/28 POIs with a footprint id; per-chunk
    vertices and gzip bytes at each LOD recorded (inputs to Anchor 8's derived caps).
- **UG3 / cityCanvasSha.** None (static asset; `dm-chart-vector-budget.json` `verdict.determinismAndPins`).
- **Owner gate.** None. **Queue.** Floating after Anchor 1a; listed directly above Anchor 7a; must land before Anchor 7a
  (whose DM rows read its per-chunk counts) and so before Anchor 8.

### Anchor 7a · Measure the drawn band on the final generator (tool)

- **Scope.** Extend `tools/anchor-measure.js`; writes `docs/anchor/measure/{town-set@7a.json, geom-canon.json,
  geom-shas.json, budget.json, bands.json, drawn-band.json, plan-shas@7a.json}`; no app file. N and the kind split come
  from `town-set@7a.json` (equal to town-set@3c unless a later item changed the set, which is then listed; AN33).
  - **Canonical geometry** (T10). `geom-canon.json` defines the recording boundary (only contexts created between
    entry and return of the single `genCityCanvas` call; which internal canvases contribute, the main canvas plus the
    vectorised raster-only classes, and which are excluded, the mask/sample scratch canvases; `washUrl` and
    `sampleCityMask` contexts are always excluded), the class table keyed by op signature (fill or stroke, style string,
    lineWidth, composite op), the merge rule, vertex order inside a path, path order, class order, the sort key, 0.25
    canvas px quantisation, excluded ops (text), and **golden `geomSha` vectors** for Kanae, Tamaron and one ruin,
    hand-checked. The tool and `genCityGeom` both implement against it.
  - **Recorder parity, from outside.** `page.evaluate` wraps `HTMLCanvasElement.prototype.getContext` within the canon's
    boundary so each recorded context returns a forwarding proxy that logs path ops, styles and transforms in canvas px;
    the raster must stay byte-identical (plan-shas with and without the proxy).
  - **Geometry census per town and per LOD** (F9, T11, OWN-4; AN27). For each of the N towns: `geom-shas.json` rows
    `{name, raster_key: sha256 of the melded plan data: URL, lod, sha256, features, vertices, paths}` for three levels
    on the class-merged geometry: **G0** full detail; **G1** Douglas-Peucker at 0.5 canvas px; **G2** Douglas-Peucker
    at 1 canvas px with the small decoration classes dropped, named from the census's own class list (tree blobs,
    fallen stones, colonnade dots and the like), never assumed in advance. DP is deterministic: fixed vertex order,
    quantise before hashing, no `W.rng`, no `Math.random`. The raster-only op classes the final generator uses (mask
    water and river band vectorised from their source field; any texture ops) are listed.
  - **POI footprints** (T12, F13; AN17). Per town, each `gen.pois` entry gets the smallest recorded building or square
    polygon that contains its point (x,y) in plan px; if none does (an inn off a building, a gate, a quay, a ruin's
    keep), a disc at the point whose plan-px radius equals 22 CSS px at z_native + 0.5 (density-bible FM4, R7). The
    footprint id is part of the geometry, so `geomSha` covers it.
  - **Budget** (F8, AN25). `budget.json`: `towns[]`, one row per town with `vertices_full`, `vertices_lod[]`,
    `paths_lod[]`, worst-view visible vertices and merged paths per LOD on iphone13 and desktop2x (post-cull, at the
    zooms where each LOD applies), `fits_phone`/`fits_desktop` and the LOD chosen.
    - **An independent ceiling, fixed before the census runs.** The 7a accept file states `V_ceiling_phone` = 8,500
      vertices per view (gap-vecbudget:C1 [S]: the counterfactual capital, 2,065 features / 8.5k vertices, whole in one
      view) and `V_ceiling_desktop` = `V_ceiling_phone` × (desktop2x CSS area / iphone13 CSS area) = 8,500 × (1440·900)
      / (390·664) ≈ 42,540, both with their source. They are never derived from the census; Anchor 7d or a gross P11 outlier may
      lower them centrally, never raise them. The per-town gate scores against the ceiling, so it can trip.
    - **Regression constants.** `V_max_phone` / `V_max_desktop` = min(census maximum worst view × 1.25, ceiling),
      seeded by `generated-plan-vector-budget.json` `vectorWorthyVertices` (2,581-5,560 across the generated kinds),
      with source and headroom written into `budget.json`. Anchor 7's per-view gates use them; they catch a layer that
      draws more than the census measured.
    - **DM rows** (from Anchor 7t). For Epēshu and Summarch and for each s (the nine sheet columns 0.60-1.00, plus the
      recorded pick if 4o is answered; Summarch at s = 1): the DP-to-zoom ladder, the on-screen DP tolerance in CSS px at
      each step, and the worst-view vertices and chunk counts per LOD on iphone13 and desktop2x (7t's per-chunk counts
      swept over the band at 0.1 zoom steps and a 5×5 grid of centres). A step whose worst view exceeds
      `V_ceiling_phone` at the recorded s (at every column while 4o is open) raises "Anchor later · DM chart budget"
      above Anchor 8. Anchor 8's accept file reads the row at the recorded s; an off-grid pick is computed centrally by
      `anchor-measure --probe dm-budget --s <pick>` before that accept file is authored. P11 (a throwaway Leaflet 1.9.4 CRS.Simple page in a `mktemp -d` tree, N vertices
    merged into ≤ 30 paths, `flyTo` z6 → z_native and a scripted pinch, 4× CPU throttle on pixel7 and iphone13) is
    recorded under `timing` as **advisory only**: it may flag a bad renderer choice or a gross outlier, never set the
    value.
  - **Bands.** `bands.json` (draft, `frozen:false`; Anchor 9 freezes it): per city `z_native` (with the record), today's
    cap, drawn fade [z_native, z_native + 0.25], LOD thresholds (generated towns: G2 from z_native to z_native + 0.5, G1
    to z_native + 1.0, G0 above; **DM cities, per s**: DP 2 chart px over [z_native, z_native + 0.5), DP 1 to z_native +
    1.0, DP 0.5 to 11.5, the same zooms on every device, mobile `q1_2026_10_07`), the catchment the cap uses (3·footR
    for generated towns; 3·footR·s around the registered record for the DM cities), top `Z_STREET` 11.5, `h2z_source:'cityDraw'` and `h2z_min_z` = Z_STREET − 0.25 for Epēshu (AN26); P10/P17 timing
    records.
  - **Run time.** Calibrated per generation from 5 towns; recorded wall-time estimate; background job with `--jobs N`
    and resume by town.
  - **Re-run rule** (F3). If any `genCityCanvas` edit lands after this item (for example a Living river trace) and
    before Anchor 7's accept file is authored, 7a re-runs in full first.
- **Why.** vlod:VL17 [S] (no atlas vector cost exists); vlod:VL12 [D]; gap-vecbudget:C1 [S]; gap-vecbudget:C2/C3/C4/C8
  [D] (to re-measure); gap-vecbudget:C5 [S]; gap-G7:G7-3 [S], G7-10 [D]; shift:svg-css-scale-bloom [D];
  shift:gen-jank-frame-drops [D]; own-atlas:c2 [S] (Filigree 3 edits `genCityCanvas`, so geometry is measured only on
  the final generator); dossier O46 (SwiftShader fps is ungated).
- **Depends on.** Anchor 6 (trio anchors final); Anchor 7t (the DM rows); Filigree 4 checked.
- **Gates.** Rehearsed against a central expected output (golden vectors).
  - `--self-test`; two runs equal on deterministic keys; the three golden vectors reproduce;
  - recorder parity: plan-shas identical with and without the proxy, per DPR class (otherwise AN18's fallback is raised
    as "Anchor later · geometry sibling fork", never silently);
  - `geom-shas.json` has N × 3 rows (408 if N = 136), equal per DPR class and across two runs;
    `geom.lod_levels_per_town` ≥ 2 for N/N;
  - `pois_without_footprint` = 0 over all N towns; no footprint contains two POIs; `pois_footprint_disc_count`
    recorded;
  - `budget.json` has N town rows (two runs equal), the two ceilings (fixed in the accept file before the census, with
    source) and the two regression constants (with source and headroom);
    `budget.towns_over_vceiling_phone_at_coarsest` = 0, else "Anchor later · generated-town budget" is raised above
    Anchor 7 for central review;
  - DM block: `dm_rows.missing` = 0; `dm_rows.over_vceiling_phone_at_pick` = 0, else "Anchor later · DM chart budget"
    above Anchor 8;
  - `plan-shas@7a.json` written (N rows per DPR class); app tree sha-unchanged.
- **UG3 / cityCanvasSha.** None in the repo.
- **Owner gate.** None. **Queue.** After Street 4 (or between Street 3 runs), after Anchors 6 and 7t; before Living 1.

### Anchor 7d · Drawn-city frame feel on real phones (OWNER-RUN, optional, non-blocking)

- **Scope** (F8). After Anchor 7a and before Anchor 7's accept file is authored. On an iPhone and an Android phone, the
  owner pinches and flies (`flyIntoCity`) past the hand-off on a throwaway build of the drawn Kanae (the largest
  generated town), Tamaron and the Epēshu trace at the provisional `V_max_phone`. The central session serves the
  Anchor 7 rehearsal copy (a `mktemp -d` tree, never port 8544). Frame feel and long tasks go to
  `docs/anchor/devices.json`; the result confirms the constants or lowers them (appended to `budget.json`). May share
  a session with Mobile 15 or Anchor 4r.
- **If declined or not run when Anchor 7 queues:** the central session records the AN25 risk acceptance in
  `rulings.json` (the provisional constants stand); Anchor 9r becomes the confirmation and may raise
  "Anchor later · lower V_max_phone".
- **Gates nothing.** **Queue.** Directly below Anchor 7a.

### Anchor 7 · Detail past the plan: the drawn-city layer and every generated town

- **Scope.** `maps-site/index.html` (unpinned code only).
  1. **`genCityGeom`**, a geometry-emitting sibling of `genCityCanvas`: `ensureCityGen` / `ensureCityGenNow` wrap
     their **one existing** `genCityCanvas` call with the recorder of `geom-canon.json` (swapped in for that
     synchronous call, restored in `finally`). Same seed, same draws, same town; never an edit or fork of the pinned
     function; it follows any Filigree 3 edit. Raster-only water and river band vectorised from the source field by
     marching squares; text excluded (R4); geometry kept in its own registry `CITYVEC`, keyed by
     `(town, sha256 of the registered plan data: URL)` and written in the same synchronous step as each
     `registerCityOverlay` call site, so the melded hot-swap replaces raster and geometry together. Per-town LODs G0/G1/G2
     (AN27) and POI footprints per `geom-canon.json`; a per-town, per-class bounding-box grid for viewport culling,
     built once and stored in `CITYVEC`. No new `requestIdleCallback` (clock tokens stay 1/2); no `W.rng`, no
     `Math.random`.
  2. **One drawn-city layer `cityDraw`** (F6, AN16): an `L.Layer` with its own canvas appended to the existing `pCity`
     pane. It redraws crisp on every `zoom`/`move` event Leaflet emits per frame (flyTo: `frame()` calls `_move` each
     rAF; pinch: touchZoom `_move` per rAF). On `zoomanim` (button, wheel and keyboard zoom: one event plus a 250 ms
     CSS transition, `_animateZoom` … `setTimeout(a(this._onZoomTransitionEnd,this),250)`) it applies the
     L.Renderer/ImageOverlay-style transform (offset from `_latLngBoundsToNewLayerBounds`, scale from
     `getZoomScale(e.zoom)`) and carries `leaflet-zoom-animated`, so it rides the same transition as the plan overlay;
     it redraws crisp on `zoomend`. CSS scaling is bounded to ≤ 250 ms and ≤ 2^0.25 per step. Strokes in screen px;
     geometry merged by class + style into ≤ 30 paths. No `createPane`, no WebGL, no global `preferCanvas` (LC7, LC13
     analogue). This closes dossier O47.
  3. **The band** (AN15, AN28). z_native = `cityMaxZ` (1 texel per CSS px): town 10.19, village 10.83, ruin 11.00. The
     drawn layer **paints its own opaque ground** inside the town's footprint (the class-merged ground plus vectorised
     water from the recorder) and fades in **above the unchanged plan** over [z_native, z_native + 0.25] (R6). The plan
     and the wash are never faded by this track: `overlayOpacity`/`worldOpacityUpdate` stay Filigree's (F11). The plan
     stays the city view below z_native (owner answer 2). LOD by zoom (G2 / G1 / G0, thresholds from `bands.json`, the
     same zooms on every device, mobile `q1_2026_10_07`). `capAt` returns `Z_STREET` 11.5 inside a generated town's
     3·footR once its `cityRecord.hasDrawn` is true (Epēshu and Summarch keep `cityMaxZ` until Anchor 8 extends them).
     `flyIntoCity` still lands at z_native − 0.5, on the plan.
  4. **Clickable** (AN17). The drawn town is the hit layer through the single coarse-pointer resolver A-U3 built
     (pattern `function near(x,y,mi){`, FM4), point-in-polygon in plan px through the same placement. Candidates are
     **collapsed to one per POI identity**, keyed by (town, POI n), before the "two or more raise the chooser" rule, so a
     footprint and its own `poi-mk` badge count once (F13). Generated POI footprints open their card (`openWorldPOI`);
     plain buildings carry stable ids and a desktop hover outline but take no tap (the tap goes to the map, R7). The
     `poi-mk` badges stay. Nothing at rest; no block labels (R4).
  5. **Hooks.** `ATLAS.cityGeomSha(name, lod)`, `ATLAS.drawnStats()` (per-frame vertices after cull, paths, active LOD),
     `ATLAS.cityRecord(name)` extended with `{z_native, drawFull, top, hasDrawn}`.
- **Why.** Owner answers 2 and 6; gap-vecbudget:C1 [S] (715-2,065 features); gap-vecbudget:C5 [S] (no vector below
  ~z8; the band starts ≥ 10.19); gap-vecbudget:C3/C4/C8 [D]; vlod:VL9 [S] (Leaflet's renderer CSS-scales during
  animation); shift:svg-css-scale-bloom [D]; own-atlas:c4 [D] (a vector beside the `data:` raster keeps
  `cityCanvasSha`); gap-G7:G7-1 [S] (any invented addition seeds `xmur3(name+'|vec')`; none planned); own-atlas:d3 [S].
- **Depends on.** Anchor 7a (canon, census, parity, constants); Anchor 6; Anchor 5; any "Anchor later" entry present in
  POLISH above it (none is created by default); 7a re-run if the generator changed since (F3). Drawn towns record
  whatever the final `genCityCanvas` draws.
- **Gates and absolute targets** (against `Anchor 7-before`).
  - **Parity:** `ATLAS.cityGeomSha(name, lod)` from the live app equals `geom-shas.json` for N towns × 3 LODs
    (`town-set@7a.json`), no null, per DPR class and across two runs; the three golden vectors reproduce live;
  - **Raster pairing:** `drawn.geom_raster_pair_mismatch` = 0 (towns whose live `CITYVEC` raster key differs from the
    live `CITYREG` url hash) after settle on the descend path (synthetic then melded), the `setView(anchor,7,
    {animate:false})` path and a deep link; before the mask lands, the pair matches the synthetic raster;
  - **Raster untouched:** plan-shas and `cityCanvasSha` equal to `Anchor 7-before`, which equals `plan-shas@7a.json`;
  - **Budget (deterministic counts):** at every swept view (zoom steps of 0.1 over [z_native, 11.5]; centres on a 3×3
    grid over each town's box; iphone13 and desktop2x), post-cull vertices at the active LOD ≤ `V_max_phone` /
    `V_max_desktop` (`budget.json`: min(census × 1.25, ceiling)); merged paths ≤ 30; unlisted raster op classes = 0;
    geometry fetched bytes = 0; `budget.towns_over_vceiling_phone_at_coarsest` = 0 (against the independent ceiling); `ATLAS.drawnStats().lod` equals the LOD `budget.json` records for
    the view; timings advisory;
  - **Band:** `drawn.opacity` = 0 below z_native and 1 at ≥ z_native + 0.25; 0 drawn vertices below z_native;
    `CITYVIEW.overlay` and `CITYVIEW.wash` opacity equal `overlayOpacity(z)` at every swept zoom;
    `function worldOpacityUpdate` and `function overlayOpacity` source sha unchanged; plan pixels showing through inside
    the drawn footprint at z_native + 0.25 = 0; `capAt` = 11.5 inside a town's 3·footR, `Z_OPEN_MAX` outside; Anchor 2
    camera probes still green; LOD switches are a pure function of zoom;
  - **Registration in motion** (F6): `drawn.vs_raster_offset` = 0.00 atlas px and stroke width within ±0.25 CSS px,
    scored at rest (after zoomend/moveend) and at every rAF of a flyTo and a pinch; during a discrete-zoom transition
    the offset against the plan overlay ≤ 0.5 screen px (both carry the same transform); LOD changes keep the offset at
    0.00;
  - **Clicks** (EV6, OWN-5, T12, F13): the 12-town taps sample read from `docs/anchor/measure/samples.json` (frozen
    once at Anchor 3c by `xmur3('anchor|taps')` over the sorted names of each kind in town-set@3c): **5 towns, 4 villages and all 3 ruins**; every POI of
    each tested on iphone13 and pixel7; `taps.pois_tested` ≥ 36; `taps.poi_open_rate` = 100 % at the footprint centroid
    at z_native + 0.5; `taps.wrong_card` = 0; `taps.chooser_own_poi` = 0 (a tap at a footprint centroid yields one
    candidate per POI identity unless a different POI's centre is within 22 CSS px); a tap on a plain building opens no
    card; the tool fails if a kind has fewer members than the sample asks for. **All towns, deterministic**
    (`--probe taps-all`): for N/N towns, every `gen.pois` footprint centroid placed through
    `placedAnchor`/`cityBox` at z_native + 0.5 and resolved through the A-U3 resolver returns its own card (0 wrong, 0
    misses), and one plain-building centroid per town returns no card; POI count per town recorded;
  - **At rest:** 0 halo pixels and 0 text nodes at rest; halo on hover (desktop);
  - **Identity:** pins, clock tokens, panes unchanged; mobile `allowed_declared` = the AN32 code-unit byte leaves on all
    five profiles (`first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}` and `repeat_visit.bytes`, each
    `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`, expected deltas written into the accept file before the
    red record) and nothing else, `declare.surplus_keys` = 0 (no mobile view reaches z ≥ 10); first view +0 requests;
    first-view byte growth on iphone13 ≤ the same bound as the declared `atlas.iphone13.first_load.bytes` leaf (EV7),
    so the target and the declaration cannot disagree; `declared_first_view_growth {bytes: bound, requests: 0}`; zero
    console errors.
- **UG3 / cityCanvasSha.** Unchanged and gated: the sibling calls the pinned function, never edits it (UG3 forbids
  touching the five, not calling them); the trio entries stay raster `data:` URLs.
- **Owner gate.** None. **Queue.** After Anchor 7a (and 7d, if run).

### Anchor 8 · Detail past the chart: Epēshu and Summarch drawn from the DM charts

- **Scope.**
  - **The band made reachable.** `capAt` and `cityRecord` are extended for the two DM cities:
    `cityRecord('Epēshu')` and `cityRecord('Summarch')` report `hasDrawn:true` and `top:` `Z_STREET` 11.5, and `capAt`
    returns 11.5 inside each DM catchment, 3·footR·s around `placedAnchor` (the Anchor 4 record; s = 1 for Summarch),
    with the same hysteresis as Anchor 2. Without this the cap stays at `cityMaxZ` = z_native (9.885-10.62 for Epēshu,
    10.78 for Summarch) and the camera can never enter [z_native, 11.5], so neither the drawn DM city nor the AN26 H2z
    source would ever show. `flyIntoCity` still lands at z_native − 0.5 on the painted chart; the drawn city is reached
    by pinch, wheel or button zoom past z_native (owner answer 2).
  - **The DM level-of-detail ladder** from the `bands.json` DM rows at the recorded s (Anchor 7a): DP 2 chart px over
    [z_native, z_native + 0.5), DP 1 to z_native + 1.0, DP 0.5 to 11.5, the same zooms on every device.
  - Install the Anchor 7t trace as `maps-site/drawn/{epeshu,summarch}/<lod>/<cx>_<cy>.json` (delta-int, `CHUNK_PX`
    512) plus `manifest.json`, fetched with `?t=VEC_V` (one new constant; `TILES_V` untouched, so the 3,364 rasters
    are not refetched, gap-G0:G0-13 [D]).
  - The `cityDraw` layer gains view-centre chunk loading, the DM ladder above, an LRU of chunks; fetches start only past
    z_native − 0.25. It paints the traced ground/hinterland and water classes as its own opaque ground (AN28) and
    follows AN16's frame rule.
  - Placement **only through `placedAnchor` / the Anchor 4 record**: chart px → atlas px by the same transform as the
    overlay and POIs (own-sim:S28 [S]: same aspect); clipped by the same print-land polygon.
  - POI footprints from `trace-masks.json` map to the 28 canon POIs and open `openWorldPOI`, collapsed per POI identity
    in the resolver; plain buildings as in Anchor 7.
  - Bands: Epēshu z_native = 4 + log2(3072/(52·s)) (9.885 at s = 1.0, 10.62 at 0.6); Summarch 4 + log2(3072/28) =
    10.78; fade over [z_native, z_native + 0.25]; top `Z_STREET` 11.5. The painted chart stays the city view below
    z_native (owner answer 2).
  - Offline manifest regenerated (the drawn chunks are lazy, never in the first-view set).
- **Derived chunk caps** (EV7). For each profile (iphone13, desktop2x), city and LOD, the worst-case number of chunks
  the viewport overlaps at z_native − 0.25: (ceil(viewport_chart_px_w / CHUNK_PX) + 1) × (ceil(viewport_chart_px_h /
  CHUNK_PX) + 1) plus the LRU prefetch ring. `chunks.requests_per_band_entry` is set to that number; the formula and
  table are written into `bands.json`. `chunks.in_flight_max` = 4 is a **design constant** (browser per-origin
  concurrency, chosen 4), labelled as such, not a measured budget.
- **Why.** Owner answers 1, 2, 6; gap-G0:G0-19 [S]; gap-G0:G0-18 [D] (phones soft below the cap; P18; to re-measure);
  gap-G7:G7-9 [D] (through `cityBox` alone the trace lands 7.7 rms off, with 1,780 of 5,424 buildings on print sea);
  refs:C9 [S].
- **Depends on.** Anchor 7t, Anchor 7, Anchor 4 (Window A, B or C; and Anchor 4f in Window C); any "Anchor later · DM
  chart budget" entry present in POLISH above it.
- **Gates and absolute targets** (against `Anchor 8-before`; the M1 baseline is never used here, T4).
  - **Band reachable:** `capAt.dm_catchment` = 11.5 at every probe point inside each DM catchment (3·footR·s around
    the registered centre) and `Z_OPEN_MAX` outside it; `cityRecord.dm_hasDrawn_top` true for both;
    `fly.dm_landing_zoom_err` ≤ 0.01 against z_native − 0.5 for `flyIntoCity` Epēshu and Summarch;
    `pinch.dm_drawn_opacity_at_z_native_plus_0_25` = 1 after a scripted pinch from z_native − 0.5 to z_native + 0.25
    with no fly; Anchor 2's accept file re-scores green on this unit's capture (`anchor2_accept_rescored_red` = 0: no
    ease-down, no cap below zoom, no unrequested zoom change in the sweep);
  - **Ladder:** `drawn.lod_vs_bands_mismatch` = 0 (`ATLAS.drawnStats().lod` against the `bands.json` DM row at the
    recorded s at every swept view);
  - `drawn.vs_overlay_offset` = 0.00 atlas px (19 Epēshu + 9 Summarch badges: footprint centroid against overlay POI);
    drawn water edge against the overlay's water edge ≤ the DP of the LOD the `bands.json` DM row serves at z_native
    for the recorded s (DP 2 chart px, converted to atlas px through the record) + 0.10 atlas px (F10); drawn coast against print ≤ the
    Anchor 4 accepted P4 value + 0.10 atlas px; visible seam bands ≤ the Anchor 4 accepted P13 value at that LOD;
  - **Budget per view** (deterministic counts through `ATLAS.drawnStats()`; zoom steps of 0.1 over the band × a 5×5
    grid of centres over each footprint × iphone13 and desktop2x): drawn vertices ≤ `V_max_phone` / `V_max_desktop`,
    and each LOD's worst view ≤ its `bands.json` DM row at the recorded s (static estimate on iphone13 at Epēshu's
    z_native: ~3 % of the box, ~5.3k of 177k vertices at DP 1; to re-measure); chunk requests per band entry ≤ the derived cap; ≤ 4 in flight (design constant); first-band-entry
    bytes ≤ [set centrally from the 7t sizes] (to re-measure; dossier 285 KB / 208 KB deltaInt gzip for all of Epēshu
    at DP 1 / DP 2);
  - **Ground:** plan pixels showing through inside the drawn footprint at z_native + 0.25 = 0; overlay and wash opacity
    equal `overlayOpacity(z)`;
  - **Determinism:** installed bytes sha-equal to `docs/anchor/trace/` and `geom/dm.json`; `?t=VEC_V` on every chunk
    request; manifest `--check` exits 0;
  - **Clicks:** 28/28 POIs open their card by tap at z_native + 0.5 on iphone13 and pixel7; 0 wrong-card taps; one
    candidate per POI identity; a chooser iff ≥ 2 different POI centres within 22 CSS px (R7); nothing at rest; no
    labels;
  - **Registration in motion:** as Anchor 7 (rest, flyTo and pinch frames; ≤ 0.5 screen px during a discrete-zoom
    transition);
  - **Identity:** the overlay below z_native unchanged (z7.3 footprint shots equal `Anchor 8-before`); 0 bytes fetched
    below z_native − 0.25; `cityCanvasSha`, pins, panes, clock tokens unchanged; mobile `allowed_declared` = the AN32
    code-unit byte leaves on all five profiles (the drawn chunks are lazy and never in the first view, so only
    `first_load.{bytes, max_asset.bytes, by_cat.html_other.bytes}` and `repeat_visit.bytes` move, each
    `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`) and `declare.surplus_keys` = 0; first view +0 requests.
- **UG3 / cityCanvasSha.** None (canon, static data, outside `CITYREG`).
- **Owner gate.** None. **Queue.** After Anchor 7.

### Anchor 9 · Drawn-city review

- **Scope.** `anchor-review` lane `drawn` over Anchors 6, 7a, 7t, 7, 8 (plus Anchor 4 if it landed in Window B or C).
- **Mechanical gates.** `geom-shas.json` (per LOD) and `geom/dm.json` reproduce and equal the live app; every budget
  sweep green; the one declared `cityCanvasSha` change (Anchor 6) is the only one and the "Mobile rebase" line is
  checked; Anchor 4 targets still green on **M2, a fresh capture Anchor 9 itself takes**; mobile identity green; zero
  page errors on five profiles.
- **Lenses:** the same town past the hand-off; R4/R7 and the tap resolver; per-frame counts; determinism and pins;
  delivery bytes; voice.
- **Output.** `docs/anchor/final.json`; `bands.json` frozen for Living 2 (generated and DM ladders, the DM rows at the
  recorded s), with `h2z_source:'cityDraw'` and `h2z_min_z` (AN26). Anchor 8's band targets (cap 11.5 inside each DM
  catchment, landing at z_native − 0.5, pinch entry) re-score green on M2.
- **Depends on.** Anchor 8. **Owner gate.** None. **Queue.** After Anchor 8; before Living 1, unless only an open 4o
  holds Anchors 4, 8 and 9 (Window C): then Living 1 does not wait, and Anchor 9 runs after Anchor 4 lands (AN31).

### Anchor 9r · Drawn cities on real phones (OWNER-RUN, optional, non-blocking)

On an iPhone and an Android phone: pinch past Epēshu's and a town's hand-off; fly in and leave; pan out to sea at z9
(no zoom-out); the clip edge; tap a footprint and a plain building; frame feel. Notes in `docs/anchor/devices.json`,
findings directly above this line. If Anchor 7d did not run, this is the AN25 confirmation and may raise
"Anchor later · lower V_max_phone". It gates nothing.

### Living re-freeze · LV5/LV6 after Anchor 4 (central, living-owned; Window C only)

- **Scope** (AN31). Raised by the central session directly below Anchor 4 (and 4f), once Anchor 4 has landed, only if
  Living 1 froze `docs/living/gates/views.json` before it (so the line never exists while 4o is open and never shows in
  a 4o `blocked_by`). Under the living track's rules (never an anchor agent), it
  re-freezes the views `docs/anchor/handoff/living-refreeze.json` names (those whose frame meets the Epēshu or Summarch
  wash extent, footprint × 1.7, at z ≥ 6.8: LV5 and LV6 at HEAD) by the rule `docs/living/README.md` gives ("delete
  docs/living/gates/views.json and docs/living/gates/view/ to re-freeze"). The hand-off holds the LV ids, the
  `city-registration.json` sha and before/after stills.
- **Why.** Registration after the LV5/LV6 freeze costs one documented re-freeze (dossier Window B note; gap-consumers:C7);
  making Living 1 wait on an open owner checkpoint would block a user request indefinitely.
- **Depends on.** Anchor 4; "Living 1 · Research → living bible (USER REQUEST)". **Gates.** Re-frozen views = exactly
  the hand-off list; the hand-off's registration sha equals the live file; done before Living 2 resumes any frozen
  probe that reads LV5 or LV6. **Queue.** Window C only, directly below Anchor 4 (and 4f), above Anchor 8.

**Count.** 22 entries: 0r, 0, 1a, 2, 1b, 4o, 3, 4, 4f (Window B or C only), 4r, 3c, 5, 6, Mobile rebase (central,
mobile-owned), 7t, 7a, 7d, 7, Living re-freeze (Window C only, living-owned), 8, 9, 9r. Three are owner-run and
optional (4r, 7d, 9r), one is the owner checkpoint (4o), two are conditional (4f, Living re-freeze), and two belong to
other tracks (Mobile rebase, Living re-freeze).

---

## 4. Rulings this track needs (`docs/anchor/rulings.json`)

Deduplicated against OQ1-OQ24. The owner's answers settle OQ6 (trio after the table map), OQ8 (scale picked at 4o),
OQ13 (no automatic zoom-out), OQ17 (no MFCG sources), OQ18 (d: detail past the native zoom; clickable) and the
drawn-city scope (every town). The **status** column has exactly three values (OWN-7): *locked by owner answer N*
(never reopened), *fixed by method* (the track's scoring and pin rules), and *overridable* (append-only in
`rulings.json` `overrides`, before the first item that reads it; §1 lists them).

| id | ruling | default | status | evidence |
|---|---|---|---|---|
| AN1 | Registration before medium; the drawn city reads the raster's placement and comes last. | as stated | fixed by method | refs:C9 [S], gap-G7:G7-9 [D], dossier key distinction |
| AN2 | Instrument first: no accept file cites a [D] figure until `remeasure.json` holds it; verdict confirmed iff \|delta\| ≤ max(10 % of \|value\|, floor[unit]) with the per-unit floors of §2.4; Anchor 1b must reproduce tc-4 within ±0.25 rms. | as stated | fixed by method | 184 disputed items; gap-coasts:tc-4 [S] |
| AN3 | Scoring: absolute tool targets, scored by `tools/anchor-drift.js --score`; central accept files, red-before and green in rehearsal on a `--root` copy, sha-locked; tool-creating units rehearsed against central expected outputs; every unit compares against its own before-capture; declared mobile leaves always include the AN32 byte and request leaves of a unit that edits a served file; identity only outside tool-derived regions; declared keys bounded by `allowed_declared` with `declare.surplus_keys` = 0; counts gate, times advise. | as stated | fixed by method | mobile lane's 8 lost runs; ST8; A-U12; T1, T2, T4, T8 |
| AN4 | Point convention measured per glyph by Anchor 1b (○ and ◉ separately; candidates ring −(1,1), ring centre, marker, census marker). ◉ targets (Hordon, Summarch, Tamaron) default to ring centre unless the table shows otherwise. Only verdict-"move" rows move; the 87 unmoved on-ring rows of the 98-anchor scope stay byte-identical; `sea` fields re-measured in the same edit (OQ5). | per-glyph, measured | overridable | `anchors-off-print.json`: about 66 of the 88 on-ring rows lie within 0.2 px of ring −(1,1); 12 marker-less Leponnia towns sit 1-3 px E/SE (Tarap note); the one ◉ (Epēshu) sits at ring centre (0.05 px); gap-G0:G0-3 [S] |
| AN5 | Anchor verdicts: the G0-1 table (45 move / 2 keep / 4 owner calls over 138). Paga: anchor and marker to the ○ near (2074,809). Paril: a move, made in Anchor 3c with the census rows. Drāmūz: fix the marker, keep the anchor. Penthelon, Kolens and Sjefenhold kept off-dot with written reasons; Ūmak-nūs-Ion (a duplicate of Iimak-nūs-Ion) kept off-dot by default, decided with the census rows. Trio → Anchor 6; Epēshu never moved (OQ1-OQ4). | as stated | overridable | gap-G0:G0-1 [S], gap-G0:G0-4 [S], gap-anchor:C3 [S], own-atlas:b3 [D], `anchors-off-print.json` verdicts |
| AN6 | The trio moves only in Anchor 6, after Filigree 4 and "Traced road network", with one re-cut recorded by a central mobile step; any data edit that would change a trio plan or approach set is deferred with it. | as stated | locked by owner answer 5 | owner answer 5; own-atlas:c4 [D]; gap-anchor:C7 [D] |
| AN7 | Summarch moves by translation onto its ring; every exact twin moves with it (count gate 0); (545,80) kept; the DM river-side mismatch accepted and recorded (OQ7). | as stated | overridable | ties:Summarch [S]; shift:summarch-anchor-literal [S]; canon:C13 [D] |
| AN8 | Camera: the cap never drops below the current zoom (locked); one `capAt` for `worldCityUpdate` and every fly; hysteresis enter 3 / leave 4·footR and off screen, switch only if ≥ 1·footR nearer; a per-descent arrival token; exitChart and `#view` fixes (cap from the request; the writer's decimals = min(3, max(0, ceil((z − NZ)·log10 2))), NZ = 4, so every z ≤ 4 string, including the mobile reference's landscape `tap_epeshu.opened_hash` "#view=1236,1417,3.30", stays byte-identical and the round trip stays ≤ 0.5 screen px to z11.5; chosen over declaring `opened_hash` and over keeping `toFixed(0)`; a reference string at z > 4 is declared concretely); fly targets `min(request, capAt(dest))`; plan generation by pans, pinches and prewarm unchanged; no swap mid-fly, an immediate swap at rest. | as stated | cap clause locked by owner answer 3; the rest overridable | shift:maxzoom-ease-down [S]; own-atlas:a3 [D]; C8, T6 |
| AN9 | Epēshu record: translate + uniform scale only; s from 4o in [0.6, 1.0]; centre = interior coast best fit at s (adaptive grid, `edge_hit` false); the pick is recorded once, `from` is provenance only, a moved best fit is re-fitted at the recorded s, never re-asked; no rotation, no warp; the atlas and Epēshu's anchor never move (OQ10). | per owner pick | s and its range locked by owner answer 4; fixed parts overridable | gap-coasts:tc-4 [S], gap-G0:G0-11 [S], gap-G0:G0-14 [S], gap-G0:G0-15 [D]; EV2, OWN-2 |
| AN10 | One record, every reader: `placedAnchor(key)` (pass-through from Anchor 2, filled by Anchor 4) passed to overlay, wash (both unpinned `washMake` call sites), POIs, deep links, fly destination, catchment, cap and the drawn layer; data by tool in `maps-site/data/city-registration.json`; generated towns get the raw anchor. | as stated | overridable | gap-consumers:C9 [S]; own-atlas:b5 [S]; F17 |
| AN11 | Seam: a single-ring percent `clip-path` = print land ∩ chart land, plus an SVG sea fill as `L.imageOverlay` in `pCityWash` zIndex 2; band 2 shows the land wash (OQ9). Seam targets bracketed from the sheet at the chosen DP; print agreement stated in atlas px. No PNG mask, pre-warp or opaque base. | as stated | overridable | gap-G8:G8-5 [S]; gap-G8:G8-1/G8-6/G8-8/G8-9 [D]; T16, F10 |
| AN12 | The modal chart stays in its own chart-px frame; Back restores the saved view (OQ11). | modal | overridable | POLISH "Region-chart zoom-through"; shift:chart-frame-unregistered [D] |
| AN13 | The swipe/opacity audit is tools-only; no URL flag or debug parameter in `maps-site` (OQ12). | tools-only | overridable | R7 |
| AN14 | Ownership: a standalone track; reaches Filigree 2 through README §7 rows that cite only literals present at HEAD; closes R21's rows under the Anchor 3 title; never a `Filigree data —` title; no density-bible edit; never edits another track's DELIVERED-listed file (OQ14). | as stated | overridable | own-atlas:v1/v2/v5 [S]; `docs/living/design/DELIVERED.json`; C3, C4 |
| AN15 | Drawn band: hand-off at the source's native zoom (`cityMaxZ` with the record: 1 texel per CSS px), the same zoom on every device; crossfade ≤ 0.25 zoom (R6); top `Z_STREET` 11.5; cap 11.5 inside a drawn catchment (generated towns: 3·footR, Anchor 7; Epēshu and Summarch: 3·footR·s around the record, Anchor 8); flies still land at z_native − 0.5 on the painted view (OQ18 d). | as stated | locked by owner answer 2 (the hand-off past the sharp limit); the numbers overridable | owner answer 2; mobile `q1_2026_10_07`; R6; gap-G0:G0-17 [S]; gap-G0:G0-18 [D] |
| AN16 | Renderer: one custom canvas layer `cityDraw` in `pCity`; crisp redraw on every per-frame `zoom`/`move` (flyTo, pinch); on `zoomanim` (button, wheel, keys) the L.Renderer-style transform for ≤ 250 ms, crisp redraw on `zoomend`; screen-px strokes; merged by class (≤ 30 paths); view-chunked for the DM cities; no SVG city, no `createPane`, no WebGL, no global `preferCanvas` (OQ20, 2D part; closes O47). | as stated | overridable | vlod:VL9 [S]; Leaflet 1.9.4 `_animateZoom`; shift:svg-css-scale-bloom [D]; own-atlas:c6 [D]; LC7; LC13; F6 |
| AN17 | Clicks: through the single A-U3 resolver, candidates collapsed per POI identity; named footprints (28 canon POIs; `gen.pois` footprints: the smallest recorded building or square polygon containing the point, else a disc of 22 CSS px at z_native + 0.5) open their card; plain buildings carry ids and a desktop hover outline but take no tap; nothing at rest; no block labels (OQ19). | as stated | overridable | R4; R7 ("none opens no card"); density-bible FM4; own-atlas:d3 [S]; T12, F13 |
| AN18 | Generated towns: geometry recorded from the one existing `genCityCanvas` call (`genCityGeom`) against `geom-canon.json`, keyed with the raster it was recorded from; never an edit, never a fork; if 7a's parity fails, "Anchor later · geometry sibling fork" is raised for review, never a silent fork. | recorder | locked by owner answer 6 (a sibling, never an edit) | gap-vecbudget:C8 [D]; own-atlas:c2 [S]; T10 |
| AN19 | DM cities: a full-building trace of the chart pyramids, badges masked (hand-reviewed), three LODs, `CHUNK_PX` 512, `?t=VEC_V` delivery; DP-loss scored in `iouVsTracedMask` with raw floors for building and water. LOD by zoom per city and per s in the `bands.json` DM rows (DP 2 over [z_native, z_native + 0.5), DP 1 to z_native + 1.0, DP 0.5 to 11.5; tolerance in CSS px and worst-view vertices per LOD on iphone13 and desktop2x recorded); a step over `V_ceiling_phone` raises "Anchor later · DM chart budget" above Anchor 8. | as stated | trace locked by owner answer 1; method overridable | owner answer 1; gap-G0:G0-19 [S]; gap-G0:G0-20 [S]; T15, EV7 |
| AN20 | Hashes: per-town, per-LOD `geomSha` (canonical per `geom-canon.json`) in `geom-shas.json`; per-chunk sha in `geom/dm.json`; per-town `plan-shas` per DPR class; `cityCanvasSha` stays the mobile track's, changed only in Anchor 6 and recorded by the central mobile step; a drawn city sits beside the `data:` raster, never replacing it. | as stated | cityCanvasSha clause locked by owner answer 5; the rest overridable | own-atlas:c4 [D]; mobile README ("a 1x desktop is its own class") |
| AN21 | Twins alias table: exact copies of a town's old coordinate move with it; intentional offsets, approximate pips and road geometry stay (Summarch's second visit; the Sepos pip; the Sun Road). | as stated | overridable | gap-consumers:C10 refuted note; shift:route-faction-coords-off-town [D] |
| AN22 | The sim stays out: no `index.html` edit, no `cityLabels` move, no `planStreetsFor` change; S13/S22 measured and handed over; a labels follow is a separate owner-gated item (OQ21-OQ23). | sim out | overridable | own-sim:S12 [S], S13 [D]; ST1 |
| AN23 | Roads and rivers: measured, not re-traced or edited here (the Sun Road 31.3 px goes to "Traced road network", OQ15). Rivers enter plans only by the `genCityCanvas` owner (Filigree 3 slice C, or "Living later · trace the rivers"); P15 is reported, not fixed, by this track. | as stated | fixed by method (pins) | gap-print:vop-01 [D]; gap-G0:G0-7 [S], G0-9 [S]; C2, OWN-6 |
| AN24 | One record serves all three eras; no per-era fields. | as stated | overridable | gap-G9:G9-1 [S] |
| AN25 | Budget: an independent ceiling `V_ceiling_phone` = 8,500 vertices per view (gap-vecbudget:C1 [S], the counterfactual capital whole in one view) and `V_ceiling_desktop` = that × (desktop2x / iphone13 CSS area) ≈ 42,540, fixed in the 7a accept file before the census and never derived from it (7d or P11 may lower, never raise); the per-town and DM-row gates score against it, so they can trip. `V_max_phone` / `V_max_desktop` = min(census × 1.25, ceiling) are provisional regression constants derived from deterministic counts (the 7a census maximum worst view × 1.25, seeded by `vectorWorthyVertices` and the DM per-view estimate), written with source and headroom into `budget.json`; P11 timing is advisory only; the owner-run 7d check confirms or lowers them, and if it has not run when Anchor 7 queues, this ruling records the risk as accepted and 9r becomes the confirmation; builds gate on deterministic counts against whichever value `budget.json` holds at accept time; the dossier's 8,462 vertices is provisional only. | as stated | overridable | gap-vecbudget:C3 [D]; vlod:VL17 [S]; ST8; dossier O46; `tools/mobile-capture.js` "real clock, informational only"; F8 |
| AN26 | Street-poster crossfade source (OQ20, crossfade-source part; O53): inside the Epēshu window with `living=1`, the painted chart holds to z_native, the drawn Epēshu holds from z_native to the H2z threshold, and the H2z crossfade takes the drawn Epēshu as its source (not the raster overlay), starting no lower than Z_STREET − 0.25 and lasting ≤ 0.25 zoom (R6), so the poster stays reachable under the 11.5 cap. Frozen in `bands.json` as `h2z_source:'cityDraw'` and `h2z_min_z`; Living 2 decides alongside LC7; this track does not edit LC7. | as stated | overridable (defaulted from owner answers 2 and 6) | owner answers 2 and 6; POLISH "Living 3z"; `docs/living/README.md` LV6; dossier OQ20, O53; OWN-3 |
| AN27 | Generated-town level of detail: three deterministic levels on the class-merged geometry (G0 full; G1 DP 0.5 canvas px; G2 DP 1 canvas px with small decoration classes, named by the census, dropped), switched by zoom (G2 over [z_native, z_native + 0.5], G1 to z_native + 1.0, G0 above; town coarsest level judged against `V_ceiling_phone`, AN25), plus a per-class bounding-box cull; one `budget.json` row per town; a town whose coarsest level still exceeds `V_max_phone` raises "Anchor later · generated-town budget". | as stated | overridable | owner answer 6 (LOD and a phone budget per town); generated-plan-vector-budget.json `population.stats`; OWN-4, T11, F9 |
| AN28 | The drawn layer paints its own opaque ground (and water) inside its footprint and fades in above the unchanged plan; the plan and the wash are never faded by this track; `worldOpacityUpdate`/`overlayOpacity` stay Filigree's. Only if this fails its budget: an `overlayCeil(key,z)` hook agreed with Filigree through a §7 row ("Anchor later · overlay ceiling hook"). | as stated | overridable | `function overlayOpacity` (1 above 7.8); §2.7 Filigree owns the ramps; F11 |
| AN29 | The print stays under every zoom the camera allows: the base tile layer's `maxZoom` is `Math.ceil(Z_STREET)+(RETINA?1:0)` (effective 12 on every DPR); the map's maxZoom stays `Z_STREET`; `maxNativeZoom` and `TILES_V` unchanged. | as stated | overridable | `makeBase` `maxZoom:Z_STREET` with `detectRetina:true`; Leaflet 1.9.4 `e.maxZoom=Math.max(e.minZoom,e.maxZoom-1)` and `o>this.options.maxZoom` in `_setView`; shift:retina-base-dropout [D]; F12 |
| AN30 | "Anchor later · …" entries are runnable: `anchor-build` accepts their titles; the central session appends their units and authors their accept and red records when a deferred verdict trips; no item waits on an entry that is not in POLISH. | as stated | fixed by method | F12 |
| AN31 | Anchor 4's placement, recorded as `anchor4_window`: A (pick before the slice pass reaches the head), B (pick before Anchor 6 reaches the head: Anchor 4 above Anchor 6, 4f below, Anchor 6's 4f edge applies), C (pick still open when Anchor 6 reaches the head: Anchor 4 and 4f park directly above Anchor 8; Anchors 6, 7t, 7a, 7d, 7 and the Mobile rebase line proceed; Anchor 4 in C keeps Anchor 7's `cityRecord` fields and re-scores its accept file). Living 1 does not wait on Anchor 9 when only 4o holds it: it freezes, `docs/anchor/handoff/living-refreeze.json` names the views meeting the Epēshu or Summarch wash extent (LV5, LV6), and "Living re-freeze · LV5/LV6 after Anchor 4" follows Anchor 4; Living 2 reads `bands.json` as 7a's draft until Anchor 9 freezes it. The plan preview checks all three placements. | Living 1 does not wait; one recorded re-freeze | overridable (the 4o blocking scope locked by owner answer 4) | owner answer 4; `docs/living/README.md` re-freeze rule; dossier Window B note (own-atlas b12, gap-consumers:C7) |
| AN32 | Mobile byte and request leaves: every unit that edits a served file declares the concrete `atlas.<p>.first_load.*` / `repeat_visit.*` leaves it moves on all five profiles (listed by `anchor-drift.js --byte-leaves` from the reference capture), each scored as a bound: code `between [ref, ref + max(512 B, 1.10 × rehearsal delta)]`, data `<= ref + max(256 B, …)`; Anchor 4 fetches `data/city-registration.json` in the boot `Promise.all` (never inlined) and also declares `first_load.requests`, `by_cat.data.requests`, `repeat_visit.requests`, `repeat_visit.cache_hits` at `== ref + 1`; expected deltas written into each accept file before its red record. | as stated | fixed by method | `tools/mobile-capture.js` `strip` and acceptScore; `docs/mobile/units.json` "byte keys this unit moves, declared per profile"; `docs/mobile/accept/A-U1.json`; `docs/mobile/captures/rebase-13.json` (max_asset /maps-site/ 68,739 B) |
| AN33 | The generated-town set is derived, never typed: `town-set@<unit>.json` (names `ensureCityGen` generates, kinds, N, split; 136 = 17/116/3 at HEAD) read by every accept file; Anchor 3c lists census-added names, takes their plan shas, and freezes the profile and tap samples once in `samples.json`. | as stated | fixed by method | POLISH "Census second pass"; `generated-plan-vector-budget.json` `population`; `maps-site/data/city-anchors.json` |

Left open and untouched by this track: OQ16 (mile constant), OQ22/OQ23 (sim names; "Sim ↔ atlas continuity"), OQ24
(living's view-state keys; `#view` only gains zoom-scaled precision above z4, AN8).

---

## 5. Questions for the owner

**None now.** The Epēshu scale is the recorded checkpoint Anchor 4o, asked once the measured sheet exists and has
passed its gates, as owner answer 4 requires; it is never asked earlier and never asked twice. Every ruling marked
*overridable* in §4 can be overridden in `docs/anchor/rulings.json` before the item that first reads it (see the list
in §1). Rulings locked by an owner answer are never reopened. The three phone checks (4r, 7d, 9r) are optional.

---

## 6. Cross-track rows

| to | what | when / how |
|---|---|---|
| **Filigree 2** | Four README §7 reuse-map rows (placement, citing only HEAD literals with the record as a future contract; presentation timing; R21 rows → the Anchor 3 title; P15 river crossings → slice C), text in Anchor 0r. `filigree-2-plan.js` reads §7 live and fails G2.2 on an anchor that does not resolve. Follow-up rows (`function placedAnchor` after Anchor 2; the record file after Anchor 4) only while Filigree 2 has not run. No bible edit, no new R-id, no `Filigree data —` title. The central session drops any returned `polish_inserts` that name Hordon/Maeges or Drāmūz. | Anchor 0r, docs-only, central, between mobile runs, before Filigree 2 runs; follow-ups after Anchors 2 and 4 |
| **Filigree 3/4** | Anchors 2, 3, 3c and 5 land before Filigree 3; Anchor 4 too in Window A. In Window B (above Anchor 6) or Window C (above Anchor 8, AN31), Anchor 4 moves after Filigree 4 and **Anchor 4f** (central, filigree tools) re-shoots slice C's Epēshu gate pictures, or records them as superseded in `docs/anchor/state.json`; slice C then runs without the seam clip and sea fill. Nothing of this track runs while Filigree 3 is started or a stuck/punch item is open (the hold). Slice C owns any `genCityCanvas` edit, rivers included (P15 is reported to it); the recorder follows any edit without a fork, and 7a re-runs if an edit lands after it. B-38 (contours vs the chart coast) is left to slice C through the §7 row (tc-6). Anchor 6 re-scores trio fixtures read-only. | the hold (§2.5); Anchors 3, 4f, 5, 6, 7a |
| **Census second pass** | The census-dependent anchor rows wait for it (Anchor 3c, directly below it), Paril among them. | queue position |
| **Traced road network** | Sun Road offset (31.3 px, gap-print:vop-01 [D]) and the road chamfer metric, as `docs/anchor/measure/roads.json`, written by Anchor 1b (gated: `roads.missing_measures` = 0) with the `named-ways.json` sha, so that item can re-score its own trace with the same metric. It must be checked before Anchor 6 (already Filigree 3's R11 prerequisite), so the trio gates change once; Anchor 6's prediction records the road-data sha. | after Anchor 1b |
| **Mobile** | (1) Anchor 0 adds two `pipeline_sha` keys after Mobile 9 and 14 with no fix item open; the next mobile run rebases. (2) `cityCanvasSha` changes once, in Anchor 6, after Filigree 4 (owner answer 5). Mobile's trigger only sees app files, so the change is recorded by the central, mobile-owned line **"Mobile rebase · trio cityCanvasSha re-cut (central)"** directly below Anchor 6, reading `docs/anchor/handoff/cityCanvasSha.json`; it must be checked before "Mobile later · census pin names on phones" or any later Mobile item runs. After the data-only Anchor 3c, the central session sets `ref_stale:true` (or re-takes the reference) under the mobile rules. This track's agents never write `docs/mobile/**`. (3) Anchor identity accepts run `tools/mobile-capture.js --accept` with `--shots-dir docs/anchor/shots/<unit>`, and the shared lock is honoured. (4) Anchor 4 keeps A-U11's swap and the `registerCityOverlay` literal. (5) Every drawn-city tap target registers with A-U3's resolver (FM4), collapsed per POI identity. (6) The offline manifest is regenerated by every item that adds a served file. (7) 4r, 7d and 9r may share Mobile 15's real-device session. (8) **Byte and request leaves** (AN32): every anchor unit that edits a served file (2, 3, 3c, 4, 6, 7, 8) declares the concrete `atlas.<p>.first_load.*` and `repeat_visit.*` leaves it moves on all five profiles, scored as bounds as `docs/mobile/units.json` does; Anchor 4 adds one boot request (`data/city-registration.json`) and declares the request counts at +1. (9) Anchor 2's `#view` writer keeps every z ≤ 4 string byte-identical, so the reference's landscape `tap_epeshu.opened_hash` is never declared (AN8). | Anchors 0, 3, 3c, 4, 6, 7, 8 |
| **Living** | (1) `ATLAS.cityRecord(name)` (Anchor 4, extended by Anchor 7) and `docs/anchor/measure/bands.json` (frozen by Anchor 9) are the read-only band hand-off; Living never calls a pinned function. (2) LV5 (midway Z_TIER_D–Z_OPEN_MAX, 7.75) and LV6 (Z_OPEN_MAX + 0.5 = 8.5) lie below every z_native (≥ 9.885), so they see the registered painted chart; Epēshu's anchor never moves, so no LV re-freeze when Anchor 4 lands before Living 1 (Windows A and B; Window C is (7)). (3) **AN26 default for Living 2:** LC7 crossfades "the city overlay" into the street poster at the zoom-through threshold, which today sits below the drawn band inside the Epēshu window. This plan hands Living 2 a default from owner answers 2 and 6: the drawn Epēshu is the H2z crossfade source, starting no lower than Z_STREET − 0.25 and lasting ≤ 0.25 zoom (frozen in `bands.json` as `h2z_source:'cityDraw'`, `h2z_min_z`). Living 2 decides alongside its LC7 confirmation; this track does not edit LC7. (4) The sea-mask `--check` reads `city-anchors.json`: Anchors 3, 3c and 6 land before it; Anchor 6 hands over the recomputed pass set. (5) R3 (H2z camera mapping) is handed to Living 3z as a defined probe. (6) A later `genCityCanvas` edit by "Living later · trace the rivers" (after Living 1) changes generated plans: that item re-runs Anchor 7a's census and regenerates `geom-shas.json` as a declared step. (7) **Window C** (AN31): if 4o is still open when Anchor 6 reaches the head, Anchor 4 lands later, above Anchor 8. Living 1 does not wait for it: it freezes LV1-LV9, and the central, living-owned line "Living re-freeze · LV5/LV6 after Anchor 4" re-freezes the views named in `docs/anchor/handoff/living-refreeze.json` by the README rule; Living 2 reads `bands.json` as 7a's draft (`frozen:false`) until Anchor 9 freezes it. (8) **Pre-existing hazard for the central session:** `docs/research/README.md` no longer hashes to its entry in `docs/living/design/DELIVERED.json` (bb1a5… listed, 3ebc… actual; the only mismatch of 23), so Living 0's prerequisite "every path it lists hashes to its entry" fails as written; the living owner re-stamps or waives. This track never edits a DELIVERED-listed file (the root `.gitignore` included). | Anchors 4, 6, 7, 9 and the Window C re-freeze line; before Living 0/1 |
| **Street / Sim** | S13 (sim fingerprint under a `cityLabels` move) and S22 (gate bearings against `s.entries`) records go to Street 1's q11 and "Sim ↔ atlas continuity". An optional, separate central item "Sim · Epēshu labels follow the registered chart" may be offered after 4o (cheapest before Street 1 freezes `views.json`); not queued by default. The atlas never writes `index.html` (ST1); no Anchor run beside Street 3/4/punch (GS.8). | after Anchor 1b / 4o |
| **Region-chart zoom-through** | The fit method (ties, low-order fit, rms as the fit-or-stay-modal test) is reusable from `tools/anchor-measure.js`; scope not shared. | note only |
