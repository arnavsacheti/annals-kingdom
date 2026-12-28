# Roads and census: the implementation plan

Planned 2026-12-27 for the POLISH items **"Traced road network (USER FLAG)"** and **"Census second pass — orphan ○
dots & unmarkered towns"**. Built units, file lists and acceptance are in [`units.json`](units.json).

Revised 2026-12-27 for the owner's three plan answers (`answered_2` in the owner file: `mith_gloss` "Town of the
artisans", `census_towns` "Full towns", `roads_card` "Yes, turn it on") and for the completeness critic's gaps (§12).
Revised again 2026-12-27 for the plan review's findings (the §6.0 fallback loop, the `overridePrereqs` wedge, the pin
paths, the lane-window preflights, the A6 patches, the week edge, the Sun Road gate and the census lookups; §12).
Revised 2026-12-28 for `answered_3` in the owner file: the owner answer `spellings_2` ("Follow the print": Phumkha →
Phumkhar, Bēgroth Amar → Bēgrokh Amar) and the canon ruling `canon_neth` (Netho → Neth). They join the two
`spellings` renames, so the plan carries five renames, all applied by Anchor 3c (§1, §11).

Sources: the corrected digest `docs/research/roads-and-census.md` (findings F1-F32; criteria C31, C32), its lab
`docs/research/roads-lab/`, the owner answers `docs/research/roads-and-census.owner.json` (final), the research
verifier's list (`$R/verify-open.json`, committed by RC0-U1 as
`docs/research/roads-lab/plan/verify-open.json`), the anchor, mobile, filigree, street and living guides,
and the code as it reads today. `$R` = `/tmp/claude-0/s/848456082722/scratchpad/roads`. Planning only: no app file
was edited.

The plan judged three drafts. The base is the "gates" draft (cross-track safety first). It adds the format contract
and the independent checker from the "consumers" draft, and the record split and early commit of the lab scripts
from the "unblock" draft (§9).

## 0. Facts read today that shape the plan

1. **Anchor 2, 3 and 3c are held today by Filigree data lines.** `node tools/anchor-drift.js --hold --item 'Anchor 3c'`
   prints `held:true`. The two lines are "Filigree data — Aldorūs sea note", which names `city-anchors.json` and
   `maps_markers.json`, and "Filigree data — Sūs Gimīlīn summit", which names no file and so counts as writing all
   three. Both run before Anchor 3, so the Aldorūs decision lands before the census writes an Aldorūs marker (r114).
   `--hold --item 'Anchor 2'` also prints `held:true`, because the Sūs Gimīlīn line "counts as writing
   maps-site/index.html". So Anchor 1b may run before Anchor 2; the windows below never assume A2 runs first.
2. **Plans are seeded by the anchor name and read no marker.**
   - `genCityCanvas(name,…)` seeds `xmur3(name)` (`maps-site/index.html`:2857-2858) and is called with the anchor key.
   - Traits are looked up by the same folded key (`cityAnchorKey`, 2481).
   - `cityApproaches` reads only `APPR_POLYS`, which `buildApprPolys(route,res[13],res[12])` (2816, 4371) builds once
     at boot from the party route, the named ways and the sea lanes.
   - So marker-only census rows change no plan sha and no town set. The five renames re-seed five plans (Mīth
     Mirdānak, Ilongazoro, Phumkha, Netho, Bēgroth Amar; none is in the trio), the deletion removes a town, and a
     rename that skips `city-traits.json` loses the traits (only Mīth has a traits row).
3. **The sim rename is RNG-neutral.**
   - `genSettlements` takes a given `s.name` and draws a name only when one is missing (`index.html`:1534).
   - Every seeded stream is keyed by seed strings (`makeStream`: 818, 3773, 3915, 4435, 7613). No code sorts by name.
   - The epeshu fingerprint record keys settlements and routes by name (`tools/mobile-capture.js`:209-216), so the
     rename changes its strings, not its numbers.
   - UG3 compares the fingerprint with B0 (`docs/mobile/README.md`:24), so B0 must be re-pinned with a proof that the
     difference is the name alone. tamar1374 is procedural and does not move.
4. **The rename reverses an older DM ruling.** `lexicon/research/dm-rulings.md`:15 (2026-07-16) reads "Mīth Mīrdak was
   a mistake — canon is now Mīth Mirdānak '(town) of the artisans'".
   - `tools/build-gazetteer.js`:21 keys the etymology `'mith mirdanak'`.
   - `lexicon/research/canon-etym.json` glosses "Mīth Mīrdak" as "town of toil's end", with medium confidence.
   - The 2026-12-27 answer settles the spelling, and the plan answer `mith_gloss` keeps the gloss "the town of the
     artisans" (§11).
5. **The mobile `city_canvas` set is what the capture visits.** The loop descends only into Tamaron, Sokundo and Kanae
   (`tools/mobile-capture.js`:874), so Anchor 6's `city_canvas.differing = 3` stays true when about 60 plan shas move.
   Re-verify this against the newest `docs/mobile/captures/rebase-*.json` keys when A6's accept files are written.
6. **Pinned literals the layer unit must keep.** The filigree jobs anchor `var THEMES=`, `var DEFAULT_ON=` and
   `getJSON('data/gazetteer.json')` at count 1 each (all three hold today). No track pins `buildDistricts`,
   `openDistrict`, `District borders` or `_wwDistrictWasOn`.
7. **The prereq finders match titles by text.**
   - Filigree 3 matches "contains" (`filigree-3-build.js`:320, 341).
   - Living matches the prefix `'- [x] **' + title` (`tools/living-drift.js`:292).
   - Anchor matches the full title (`tools/anchor-drift.js`:1212).
   - So neither item title changes, and no new title may contain "Traced road network", "Census second pass" or
     "river".
8. **`anchor-build` accepts one write command.** `WRITE_CMD_OK` (`.claude/workflows/anchor-build.js`:430) allows a
   single `node tools/<tool>.js [args]`. Anchor 6 therefore cannot chain the named-ways rewrite onto
   `anchor-rings.js --write --include trio`, so `anchor-rings.js --write --include trio` writes `named-ways.json`
   itself, with the bytes of `require('./roads-to-ways.js').plan(root)`. Its `--plan` still writes nothing (RC0-U2b).
9. **The anchor snapshot walks `tools/`, `maps-site/`, `index.html`, `.claude/` and `vendor/`.** So:
   - no roads or census file lands while an anchor-build or anchor-review run is live;
   - the Python venv lives outside the repo;
   - Python runs with `-B`, so no `__pycache__` appears under `tools/`.
10. **The lab grey path.** `rings.py` and `census_common.py` read `atlas.png` with `cv2.imread(…, GRAYSCALE)`, and
    `sp_detect.py` reads it in colour. `stitch.py` wrote that PNG from tiles decoded by PIL. A byte-faithful port
    re-encodes the stitched RGB as PNG in memory and decodes it with `cv2.imdecode`, which keeps OpenCV's own grey
    conversion. Pillow decodes the JPEGs, so Pillow is pinned too.
11. `docs/anchor/state.json` does not exist yet. `docs/anchor/measure/` holds only `expected/`. Anchor 1a, running now
    in another checkout, measures today's 136 names (17/116/3).
12. **What holds an anchor item.** `--hold` reads busy tools, locks and open Filigree/Living lines, never `depends_on`.
    `depends_on` is enforced by `--plan-preview`, which `anchor-build` runs at preflight (`depCheck`,
    `.claude/workflows/anchor-build.js`:389-401): an item whose `blocked_by` is non-empty returns `blocked`. An external
    entry resolves through `entryOf` (exact title, or the title followed by " ·" or " ("); an entry that resolves to no
    POLISH line is `unresolved`, and that sets `chain_ok:false` for every item. So a new edge and its POLISH line land in
    one commit.
13. **The Anchor 5 prompt.** `.claude/workflows/anchor-review.js`:80 (`NOT_DEFECTS_ALL`) lists "towns kept off-dot with
    written reasons (Penthelon, Kolens, Sjefenhold, Ūmak-nūs-Ion)", and its rubric makes a dropped name a blocker. The
    file is installed (`docs/anchor/design/DELIVERED.json` stamps it under `docs/anchor/design/workflows/anchor-review.js`).
14. **Filigree 3's prerequisite check is code for slices B-D only.** `filigree-3-build.js`:345-351 returns `blocked`
    while either title is unchecked; `overridePrereqs` lets slice A run without them. U10 (`build-gazetteer.js`) is in
    slice B and U31 (the two question cards, S-s08-06) in slice D.
15. **The gazetteer adds markers before anchors** (`tools/build-gazetteer.js`:37-41, first name wins). A marker added for
    an anchor-only town changes that row's `kind`, `x` and `y`; an anchor added for a marker-backed town changes nothing.
16. **A stale deep link is benign.** `#place=` with no `MREF`/`GAZ` hit returns (`maps-site/index.html`:4316-4322); a
    `#chart=` name that is no fly-in city falls to `enterChart`, whose `detailKey` miss returns `false` (2381). None of
    the five old names (Mīth Mirdānak, Ilongazoro, Phumkha, Netho, Bēgroth Amar) occurs in the wiki's
    `contentIndex.json` (`$R/dl/wiki/`; 0 hits each, read 2026-12-28). The wiki names "Neth" in prose only;
    `wiki-places.json` (51 pages) has no Neth page.
17. **The Roads card.** `THEMES.roads` (1814) turns on Ways & Waters, Sea lanes and Named ways; `THEMES.realms` turns
    every `WW_LABELS` row off; the capture taps only `.tcard[data-theme=whole]` (`tools/mobile-capture.js`:728, 944,
    957), so no first-load capture leaf sees the Roads card.
18. **Anchor rows need four fields.** A `city-anchors.json` row is `{atlasX, atlasY, kind, harbor, sea, prov?}`;
    `traitsFor` falls back to `{kind, harbor, sea}` for an anchor with no traits row, so an anchor alone makes a
    fly-in town with a seeded plan (2486-2493). `harbor` is not a function of `sea.distPx` (non-harbor rows at 2 px).

## 1. Decisions taken from the evidence and the recorded answers (not owner questions)

- **The named-ways rewrite moves into Anchor 6.**
  - Owner answers `approach_bearings` ("re-cuts town plans and the trio's cityCanvasSha, so it moves into Anchor 6's
    one re-cut") and `trio_recut` (the re-cut only after the table map) decide it.
  - F15 measured the effect: the Sun Road rewrite alone moves 32 of 133 non-ruin anchors' bearings, the trio among
    them, and the East-West Road moves 3 more.
  - So the road item ships the ways as `routes`, scores them on a scratch copy, and gives Anchor 6 an emitter.
- **The road layer is part of the road item.** The item text says "render as the true road layer". The two answers
  moved only the bearings and the ways. The layer is lazy until Anchor 6 (F12).
- **The `minor-regions.geojson` boot fetch is dropped with District borders.**
  - F14: once the layer is gone, `res[14]` has no reader. The slot becomes `Promise.resolve(null)`, so the gazetteer
    stays `res[15]`.
  - The change is declared to mobile: −1 request and −4,312 data bytes on all five profiles.
  - The file itself stays, because Filigree reads it at bake time (sheet-spec.md:1722).
- **The census writes no anchor and moves no existing marker.**
  - The census adds marker rows and sets Drāmūz's `mag`.
  - Anchor 3c (amended) handles every row tied to an anchor change: the five trace records with their twin markers, the
    Shengo anchor, all five renames, the deletion and, by owner answer `census_towns`, anchors for the 18 added towns. The
    new Mīth marker is added under the anchor's current key, and Anchor 3c renames it with the anchor. So that the
    rejected spelling is never published on a fresh pin, release cut 3 (C2) waits until Anchor 3c has landed (§7
    Releases).
  - This keeps each marker and its anchor in step at every commit. It matches A3c's "with their twins". It also removes
    the digest's circular criterion: the census would be "scored after 3c" while 3c depends on the census.
- **The sim follows the print.** The `spellings` answer names "the sim's town list". Re-pinning the epeshu fingerprint
  in B0 is the mechanical consequence. The pin is gated by the name-only proof (S1), so no owner question.
  - Only Mīth has a sim surface. `grep -cE 'Phumkh|Netho|Neth|Bēgro|Ilongazor' index.html` = 0 (read 2026-12-28),
    so Ilongazor and the three 2026-12-28 renames have no sim surface. They need no S unit, no B0 re-pin and no name
    proof, and the epeshu and tamar1374 fingerprints do not move for them.
- **Three more renames (owner answer `spellings_2`, canon ruling `canon_neth`, 2026-12-28).** Phumkha → Phumkhar
  (ring r019), Netho → Neth (r065) and Bēgroth Amar → Bēgrokh Amar (r067) join Mīth Mirdānak → Mīth Mīrdak and
  Ilongazoro → Ilongazor. They use the same mechanism in the same place:
  - `census.json` `renames` holds all five pairs (§3 R3);
  - Anchor 3c applies all five, together, to marker, anchor and gazetteer (§6.1). Nothing renames them earlier:
    nothing in `maps-site/**` changes for the three before A3c, and `index.html` never changes for them;
  - each of the three is an existing marker (`minor:true`), an anchor and a gazetteer row today. None has a
    `city-traits.json` row, an ETYM key, a gazetteer `etym` or a `wiki-places.json` page, before or after the rename.
    So the trait-key rename and the gloss stay Mīth-only, and Neth gains no `wiki` field;
  - Bēgroth Amar's anchor is an Anchor 3 point (`points[]` owner a3, r067). Anchor 3 moves it under its current key,
    and A3c renames it with its marker. `points[]` records today's data keys, so its row stays "Bēgroth Amar" (§3 R3).
- **Labels come from the digest** (F19-F22: Nīs, Paril, Krot, Ilongazor, Mīth Mīrdak), never from the lab's
  `label_reads_by_eye` alone. Phumkhar, Neth and Bēgrokh Amar come from the 2026-12-28 blind label read and the
  answers `spellings_2` and `canon_neth` (§11).
- **New and moved rows sit at the marker convention point.**
  - Anchor 1b's `anchor-rings-table.json` covers the 138 anchors and has no marker column, so it is never the source.
  - The point is measured by C1 on the tree it runs on (after Anchor 3): the per-axis median of (marker − ring) over
    the `rings[]` rows with `marker_act` matched and `kind` ring whose marker lies ≤ 3 px from the ring. These rows C2
    never writes. **A row's marker** is defined the same way in C1 and R2: the nearest `type:'Settlements'` marker
    within 3 px of the ring; failing that, the marker whose fold(name) equals fold of the row's `name` mapped through
    the inverse of `renames` (so before Anchor 3c r037 Ilongazor finds "Ilongazoro", r113 finds "Mīth Mirdānak",
    r019 Phumkhar finds "Phumkha", r065 Neth finds "Netho" and r067 Bēgrokh Amar finds "Bēgroth Amar").
    Each written row is ring + that offset, rounded to whole px as 198 of 212 existing rows are (F1; today about
    (−0.98, +0.01)).
  - R2 derives the same point by the same stated rule, from the same committed files, and prints it as
    `convention_point: [dx, dy]`, so C2's ≤ 0.5 px check is scored against a point the census tool did not supply.
  - C1 also prints `convention_vs_a3_markers` (on stderr, with `convention_source` and `convention_offset`; §4 C1), the
    offset of the Drāmūz and Paga markers Anchor 3 wrote. Over 0.5 px on either axis stops C2, and the central session records which convention wins as an AN4 note.
  - Raw ring x,y is never written. No ◉ row is written beyond `set_mag`: none of the 34 rows is on a double ring.
- **The 18 added towns are full towns** (owner answer `census_towns`).
  - Anchor 3c writes their anchors: `atlasX/atlasY` at the ○ anchor convention point of `anchor-3-rows.json`, `kind`
    'village', `harbor:false`, `sea` by the rule Anchor 3 uses for moved rows, `prov:'trace'`. These are fact 18's
    four fields.
  - Their markers keep `minor:true`: they have no traits row and no wiki page, the rule 130 of 131 Settlements markers
    follow. So they keep the lesser glyph and the "traced from the atlas" card, and the anchor adds the fly-in and the
    seeded plan.
  - Kind 'village' is the evidence default: single rings, no chronicle claim, 116 of 136 anchors. The owner may promote
    one later; that is a data edit under the §7 staleness rule.
- **The Roads card turns the road layer on** (owner answer `roads_card`). The line lands in R9, the unit that creates the
  layer, so there is one served change and one rebase. The fetch stays reader-initiated, so the lazy rule holds until
  Anchor 6.
- **No served alias for the renamed deep links.**
  - An alias table would put the five old spellings back into a served file, against the owner's "everywhere" and
    "Follow the print", and against Z1's grep = 0.
  - The wiki, the campaign's link source, holds none of the five old names (fact 16).
  - A stale link lands on the plain chart with no error (fact 16, scored in Z1).
  - Z1's result note and the release's CHANGELOG line tell the owner.
- **The ◉ question goes to a named item.** The census item's "Consider whether ◉ majors should reveal a tier earlier
  than lesser towns" is not census data work. RC0-U3 queues it as "Census later · ◉ majors reveal a tier before lesser
  towns" directly below Anchor 9r. It is owner-gated and is a served atlas change with its own mobile accept.
- **S1 and Z1 before Filigree 3, by the road check-off.** R10, which checks "Traced road network", waits until S1, S2 and
  Z1 have landed. Filigree 3 refuses slices B-D in code while that title is open (fact 14), so U10 can never run before
  Z1. Only the owner's `overridePrereqs` (slice A) bypasses this. S1 then lands between Filigree 3 runs, never during
  one.
- **No `overridePrereqs` before Anchor 5.** Once slice A writes its ledger (`docs/filigree/state/3-build/`),
  `anchor-drift --hold` holds every anchor item that is not below Filigree 4 (`f3_started && !below_filigree4`):
  Anchors 3, 3c and 5. In this plan C2 needs A3, S1 and SIM need A5, R10 needs SIM and Z, and Filigree 3's slices B-D
  need R10 and C3. An early slice A would wedge the lane until Filigree 3 is checked, and that needs B-D. So
  `overridePrereqs` must not be used before "Anchor 5 · Registration review" is checked. RC0-U3 writes this sentence
  into the Filigree 3 POLISH entry body (POLISH only; `docs/filigree/**` untouched), and R10 scores it.

## 2. Items and units (summary; full acceptance in `units.json`)

Conventions:
- **Python.** `V=$(mktemp -d)/v; python3.13 -m venv $V && $V/bin/pip install -q -r tools/trace-roads.requirements.txt`,
  then `PY="$V/bin/python -I -B"`. `T` is a fresh `mktemp -d`.
- **CDN dir.** `D` is a `mktemp -d` holding the npm packs `anchor-build` uses (docs/anchor/README.md §7 step 2).
- **Browser runs.** They use `--server spawn` or port 0, wait for `/tmp/annals-mobile-capture.lock` and never kill its
  holder. Nothing touches port 8544.
- **Exit codes for `tools/trace-roads.py`.** 0 pass; 1 a check differs or fails; 2 usage or error; 3 the installed
  versions differ from the pins (no traceback).
- **Implementers.** Every implementer works in a scratch copy of the tree made centrally. The central session lands
  each unit and makes every commit. No agent runs git.

| item | units | what lands | blocked by |
|---|---|---|---|
| **RC0** "Roads 0 · anchor contracts and queue text (central)" (new line directly above Anchor 1b) | U1 lab plan scripts into `docs/research/roads-lab/plan/`; U2a the hold edges (two POLISH lines and four `depends_on` entries); U2b anchor contract amendments; U3 POLISH, dm-rulings and staged living text | docs, plus the one-string `anchor-review.js` edit | U1: none; U2a: in Anchor 1a's check-off commit; U2b: after U2a and R1-R3; U3: with U2b, in one commit |
| "Roads 1 · road data for Anchor 3 (central check)" (new line directly above Anchor 3) | none: checked in the commit that lands the last of R3, R5 and R6 | POLISH only | R3, R5, R6 |
| **ROADS** Traced road network (USER FLAG) | R1 ring detector and pins; R2 independent checker; R3 census table; R4 chain finder, byte-faithful; R5 the road graph `traced-roads.json`; R6 `roads-to-ways.js` (dormant); R7 Anchor 1b's metric on a copy; R8 central accept file, before-capture and voice reads; R9 road layer, Roads card line and District retirement; R10 check-off and `a6-layer.patch` | tools, `docs/roads/*`, `maps-site/data/traced-roads.json`, manifest, `maps-site/index.html` | RC0 (R1-R3 before U2b); R7 waits for Anchor 1b; R10 waits for SIM and Z |
| **CENSUS** Census second pass | C1 `census-rows.js`; C2 the census write, with its mobile accept and browser checks; C3 check-off | `maps_markers.json`, gazetteer, manifest, ETYM key | RC0-U2b, R3, Anchor 3 (and Anchor 4 in Window A), Filigree data — Aldorūs sea note |
| **SIM** "Census · the sim says Mīth Mīrdak (sim surface)" (new line directly below Anchor 5) | S1 the line edit; S2 central B0 and pin re-take | `index.html`:8194, sim manifest, mobile pins | Anchor 3c, Anchor 5 |
| **Z** "Roads and census · closeout (central)" (new line below SIM) | Z1 old ETYM key removed, phase-3c score | `tools/build-gazetteer.js` | Anchor 3c, SIM |
| **WEEK** "Roads · week card round trip with the road row (central check)" (new line directly below Filigree 3) | W1 `roads-check.js --week-roundtrip` on five profiles | `docs/roads/week-roundtrip.json` | Filigree 3's slice D gate; before "Mobile · Filigree 4"; holds Anchor 6 in code (its `depends_on`, RC0-U2b) |
| **MAJORS** "Census later · ◉ majors reveal a tier before lesser towns" (new line directly below Anchor 9r) | none planned here (owner-gated) | a served atlas change, later | Anchor 9r; the owner's tier choice |

Also amended (anchor-owned; RC0-U2a/U2b change their contracts, anchor-build runs them):
- **Anchor 1b** (`depends_on` += Roads 0, Roads 1; `A1b-U2`: `road_data_sha256` in `g0-3.json` and in `--probe pins`,
  recorded in `probe_registry` as an A1b-U2 extension of `pins`; the census group of `anchor-3-rows.json`, the 18
  added towns included with `from: null`);
- **Anchor 3** (`depends_on` += Roads 0, Roads 1, and in the §6.0 fallback the A1b re-run title; `A3-U1`, the tool
  contract, the added-anchor row rule);
- **Anchor 4** (`A4-U1`: the registration fetch goes before `getJSON('data/traced-roads.json')` when that call is
  present, so `TRACED` keeps binding the road file in Window C; §6.1);
- **Anchor 3c** (`A3c-U1`: files, the five renames, deletion, the 18 added anchors, N = 153, phase-3c score);
- **Anchor 5** (its prompt, `.claude/workflows/anchor-review.js`:80, drops Ūmak-nūs-Ion from the off-dot keeps and
  names the owner's census answers as not defects);
- **Anchor 6** (`depends_on` += "Roads · week card round trip with the road row (central check)"; `A6-U1`: the
  named-ways write, `docs/roads/a6-reference.patch` (the boot fetch and the feed) and
  `docs/roads/a6-layer.patch` (the road layer reads the bound file), both applied by `anchor-rings.js --write --include
  trio` itself, the `code+fetch` class, plan shas scored against
  the 6m prediction, masks along the rewritten ways, the road layer's own acceptance after the switch) and the 6m step
  in `docs/anchor/README.md` §7.

## 3. The road item

**R1 · The ring detector, pinned (tool).**
- One file, `tools/trace-roads.py`, with subcommands `rings | chains | graph | eval | all`, plus `--write`, `--check`,
  `--out FILE`, `--root DIR`, `--lab-out DIR`, `--versions` and `--self-test`. `--root` (default `.`) is a repo-shaped
  root: the tiles are read from `DIR/maps-site/tiles/4` and the committed records (`DIR/docs/roads/rings.json`,
  `DIR/docs/roads/census.json`) from the same root.
- R1 ports `stitch.py` (in memory, tiles under `maps-site/tiles/4` only), `census_common.py` and `census_detect.py`, and
  from `census_match.py` only lines 6-9 and 27-28: the ring filter (`ink_std<0.06`, `ink_frac≥0.9`, `gap_frac≥0.7`), the
  (y,x) sort, the `r001…` id format and the row mapping (`kind` 'double'|'ring', `score = ncc`, `fit`, `ink_std`). Its
  marker and anchor matching (lines 11-25) is never ported.
  The calibrated radii and blur from `roads-lab/census/calibration.json` are frozen as literals. The tool never
  re-calibrates and never reads markers or anchors (F13). No scratch `sys.path` line is kept.
- Pins (`tools/trace-roads.requirements.txt`): numpy 2.5.5, opencv-python-headless 5.1.0.95, scipy 1.18.1,
  pillow 13.0.0, under Python 3.13.
- Writes `docs/roads/rings.json`, whose `_meta` holds:
  - `tiles_sha256`, computed over the sorted `path\0sha256\n` lines of the 162 z4 JPEGs;
  - `raster_sha256`, over the decoded RGB, which separates decoder drift from tile drift;
  - the requirements sha, the versions and the calibration. No tool sha: tool provenance lives only in
    `traced-roads.json`, so R4/R5's tool edits never stale the ring record or the census's `rings_sha256`.
- Acceptance:
  - 162 rings, 16 double;
  - id, x, y and kind equal the lab `census.json` rings;
  - two runs byte-identical;
  - `--check` exits 0. It compares `tiles_sha256` first: on a mktemp root holding only `maps-site/tiles/4` and a copy of
    `docs/roads/rings.json`, with one byte appended after the EOI of one tile, it exits 1 with key `tiles_sha256`;
  - `--versions` under the system python (no cv2) exits 3.

**R2 · The independent checker (tool).** `tools/roads-check.js`, Node with built-ins only. It is written from this
plan, never from the tracer's code, by a different implementer. Modes:
- `--roads` scores C31's geometry from committed files. The 72 §6.5 vertices are read from
  `docs/filigree/sheet-spec.json` `/sheet_one/draft/road/points`, read only.
- `--roads` also reads `unlisted_raw_steps_over6` from the eval file and checks every bridge `[i, len, cause]`:
  0 ≤ i < pts.length−1, len ≤ 60, cause ∈ label|ring|gap.
- `--sunroad --ways FILE` is the stand-in check: the candidate Sun Road against the committed matched and morph lab
  chains. It ports `sunroad_indep.py`.
- `--census-table` and `--census --phase census|3c [--before-root DIR]` score C32 over `rings[]` and `points[]`; keys
  include `orphans`, `mag` and `convention_point: [dx, dy]` (printed whatever the exit code).
  - **Names by phase.** In phase `census`, every `census.json` name is mapped through the inverse of `renames` before
    markers and anchors are looked up (r113 is looked up as "Mīth Mirdānak", r037 as "Ilongazoro", r019 as "Phumkha",
    r065 as "Netho", r067 as "Bēgroth Amar"); in phase `3c` the names are used as written. `points[]` names are
    today's data keys and are never inverse-renamed: r067's anchor row is "Bēgroth Amar" until A3c. A row's marker
    is the one §1 defines (nearest Settlements marker ≤ 3 px, else the inverse-renamed fold match).
  - **Byte identity.** `--before-root DIR` names a root holding the pre-unit `maps-site/data/maps_markers.json` and
    `maps-site/data/gazetteer.json`; "every unwritten row byte-identical" and the gazetteer diff (§4 C2) are scored
    against it. Without it those two keys report `not_scored` and the run exits 1.
- `--lazy-probe --phase pre-a6|a6` is the browser count of `traced-roads.json` and `minor-regions.geojson` requests,
  on the five profiles. It uses mobile-capture's exported server and browser.
  - Steps: fresh load, "whole chart", the Roads card, the road row off then on, "whole chart" again.
  - **The row toggle.** Add the class `leaflet-control-layers-expanded` to `.leaflet-control-layers`, then click the
    `input` inside the `label` whose `textContent.trim()` is `⋯ Roads of the chart`; after each click assert that
    `ATLAS.hasOverlay(' ⋯ Roads of the chart')` flipped (a click that misses the row fails the step, key
    `row_toggle`). No new ATLAS method is added.
  - `traced_roads_requests_cumulative` holds the cumulative count after each step; `road_row_on` holds the row state
    (`ATLAS.hasOverlay`).
  - **Counting rule for the polylines.** R9 gives every edge polyline `className:'road-traced'`; bridged stretches drawn
    fainter carry `road-traced-bridge`; the Named ways polylines in the same `pWay` pane carry neither. `road_polylines`
    = the count of `.leaflet-pWay-pane path.road-traced` after the Roads card (the SVG renderer keeps one path per
    layer).
  - Pass, `pre-a6`: `[0,0,1,1,1]`, rows `[false,false,true,true,false]`, 75 polylines, 0 minor-regions requests,
    0 page errors. Pass, `a6`: `[1,1,1,1,1]` with the same rows and counts (§6.4).
- `--census-resolve --names census|3c`, in a booted atlas: each census-written marker (the 16 marker-for-anchor rows;
  with `3c` also the 18 adds) is found by `ATLAS.find`, exactly one key of `ATLAS.cityAnchors` folds equal to it, and
  `ATLAS.fly(name)` returns `true` and the card then holds `#panel .chart-btn[data-descend="<k>"]`, `k` being the
  folded anchor key (`openPlace` emits that button whenever `cityAnchorKey` resolves, `maps-site/index.html`:1714).
  Names follow the same phase rule as `--census` (inverse-renamed in `census`). 0 page errors.
- `--week-roundtrip` is dormant until Filigree 3's U31 exists (exit 2, "no week card"). On the five profiles, with the
  filigree toggle on, it records the layer rows and runs `ATLAS.contents.theme('week')`, then `('whole')`.
  - It passes when the six filigree rows return to their prior states (S-s08-06).
  - The road row is on during the question and off after "whole", and sea lanes and named ways are on during the
    question.
  - At most 1 cumulative `traced-roads.json` request, 0 page errors. The run is toggle-on only; the toggle-off byte
    rule is Filigree's own gate, not scored here.
- **The census convention point** is derived by R2's own rule, never read from `census-rows.js`: the per-axis median
  of (marker − ring) over the `rings[]` rows with `marker_act` matched and `kind` ring whose marker lies ≤ 3 px from
  the ring (§1).
- `--name-proof --before-root DIR --after-root DIR --from S --to S --cdn-dir D [--captures B,A]` boots the sim itself
  for epeshu and tamar1374 on the five profiles, on both trees, with the exact sequence of
  `tools/mobile-capture.js`:1088-1098. Per tree, profile and seed it opens a page of its own,
  `P = await openPage(env, key, 'sim', {...o, vclock: 'manual'})`, sets `P.vc = false`, runs
  `await simStart(P, base, seed, o)`, then `ANNALS.simDays(400)`, takes `fp = window.__mc.fingerprint()`, records
  `sha256(JSON.stringify(fp))` and `rng_next = window.__mc.rngNext()`, and closes the page, before any UI probe. A
  capture stores only the record's sha (`tools/mobile-capture.js`:1095-1096), so the records are taken here, written to
  a temp dir, substituted and compared; the captures' `fingerprint` fields are a cross-check. On HEAD (both roots `.`,
  `--from` = `--to`), the epeshu/desktop record sha equals `docs/mobile/baseline.json`
  `/sim/desktop/seeds/epeshu/fingerprint`.
- `--self-test` runs 18 mutants, each of which must fail its named key:
  1. coast_road x-clipped (sp001 indices 0-67 + 125-296);
  2. the two pieces joined;
  3. a vertex in the legend box;
  4. a vertex out of frame;
  5. a duplicate edge id;
  6. a 70 px bridge;
  7. a bridge dropped from its list;
  8. a marker renamed without its anchor;
  9. phase `census` looking r113 up under its new name "Mīth Mīrdak" (must fail: the marker is "Mīth Mirdānak" until
     3c);
  10. an unwritten marker row edited against `--before-root`;
  11. the roads file pretty-printed (`bytes_without_meta`);
  12. a written row one pixel off its convention point (`written_off_convention`);
  13. phase `3c` with the old name Phumkha left in prose beside Phumkhar (`old_names`);
  14. phase `3c` with the old word Bēgroth left in prose (`old_names`);
  15. phase `3c` with a gazetteer row still named Netho (`new_names`);
  16. phase `3c` with the `city-traits.json` key left as Mīth Mirdānak (`mith_traits_key`);
  17. phase `3c` with the Neth gazetteer row given a `wiki` key (`renamed_rows_unglossed`);
  18. the r067 `points[]` anchor row inverse-renamed to Bēgrokh Amar (`--census-table` key `points_rename_keys`).

The checker writes nothing in the repo. Before R5 and R9 land, `--roads` and `--lazy-probe` exit 1 on HEAD, which is
the red record. The `--census` red record runs on HEAD plus the R1 and R3 files (in a scratch copy).

**R3 · The census table (data).** `docs/roads/census.json` holds two record lists, because one ring can carry a
marker act and an anchor owner at once (Shengo), and the F23 split counts data points, some with no ring.
- `rings[]`, one row per ring: `{ring, x, y, kind, printed, name, source, marker_act, marker_owner, anchor_owner,
  set_mag, minor}`. `x`, `y` and `kind` are copied from `docs/roads/rings.json`, so the committed table lists each
  ring's id, x, y, kind, printed label and source, as criterion 32's Records line asks.
  - `marker_act` ∈ add | marker-for-anchor | matched | alias | none; `marker_owner` ∈ census | a3 | a3c;
    `anchor_owner` ∈ none | a3 | a3c.
  - `add`: 18 rows (F19), `marker_owner` census, `anchor_owner` a3c (owner answer `census_towns`), `minor` true.
  - `marker-for-anchor`: 16 rows (F20, with Mīth's marker under its current key), `marker_owner` census. Shengo r157
    is one of them, with `anchor_owner` a3c. `minor` is false iff the anchor has a `city-traits.json` row or a
    `wiki-places.json` page, the rule 130 of 131 Settlements markers follow today; all 16 have traits rows, so all 16
    are non-minor (a minor marker would show the lesser glyph and "traced from the atlas, no chronicle claim",
    `maps-site/index.html`:1698, 1728, 1884).
  - the five trace moves Pish r042, Paril r039, Ītor Hāspira r026, Pomos r038, Ishin r030: `marker_act` none,
    `marker_owner` and `anchor_owner` a3c.
  - Drāmūz r152: `marker_owner` a3, `set_mag` true. Paga r049: `marker_owner` a3.
  - `alias`: r104; `matched`: the rest.
- `points[]`: the 46 unfound data points `{src: marker|anchor, name, owner: a3|a3c|keep|removal, ring|null}`, each
  under its data key today (the lab's `unfound` names), never inverse-renamed: Anchor 3 acts on these points before
  A3c, so r067's anchor row stays "Bēgroth Amar" until A3c renames the anchor.
- Top-level fields:
  - `renames` {"Mīth Mirdānak": "Mīth Mīrdak", "Ilongazoro": "Ilongazor", "Phumkha": "Phumkhar", "Netho": "Neth",
    "Bēgroth Amar": "Bēgrokh Amar"} (owner answers `spellings`, `spellings_2`, canon ruling `canon_neth`);
  - `removals` ["Ūmak-nūs-Ion"];
  - `keeps` [Sjefenhold, Kolens];
  - `badges_excluded: 0` with its method;
  - the recall note (146/146 plain, 15/16 double; Men-Nehet missed where a river crosses it).
- Acceptance (`node tools/roads-check.js --census-table` exits 0):
  - the `points[]` owner split is 31 a3 / 9 a3c / 2 removal / 4 keep (F23's 31/11/4, Ūmak-nūs-Ion's two points
    deleted, not moved);
  - the `rings[]` ids, x, y and kinds equal `rings.json`;
  - the `rings[]` act and owner counts above hold (`anchor_owner` a3c on 24 rows: the five moves, Shengo, the 18 adds);
  - `rings_sha256` = sha256 of `JSON.stringify(rings.json .rings)`, the canonical array, not the file;
  - names are fold-unique, and Nhandar is distinct from Nhandar Khezīn;
  - no `name` equals an old name (a `renames` key or a removal): r113, r037, r019, r065 and r067 carry Mīth Mīrdak,
    Ilongazor, Phumkhar, Neth and Bēgrokh Amar in `name` and `printed`;
  - the only `points[]` name equal to a `renames` key or value is r067's anchor row "Bēgroth Amar" (key
    `points_rename_keys`), and `points[]` equals the lab `unfound` list by `src:name` (key `points_vs_lab_unfound`);
  - `renames` has exactly the five pairs above, and every key exists today in `city-anchors.json`.
- **The 2026-12-28 re-cut.** R3 first wrote `census.json` with the two `spellings` pairs and the old `name` on r019,
  r065 and r067. It is re-cut centrally to the five pairs and the printed names above, with those rows' `source`
  citing `spellings_2` or `canon_neth` in place of "owner question open". Only names, sources and `renames` change,
  so `rings_sha256` and every act and owner count stay. The re-cut lands before R5 and RC0-U2b, so no record is
  stale; if it lands later, the §7 staleness rule applies.

**R4 · The chain finder, byte-faithful (tool).**
- Ports `rings.py`, `sp_detect.py`, `sp_chain.py`, `sp_link.py`, `sp_solid.py` and the two `sp_eval.py` counters (never
  its `traced_roads` and `named_ways` comparison blocks, which read files that later units rewrite). The
  `handdots.json` block (`sp_detect.py`:56-62, which only prints) is dropped.
- `chains --lab-out $T` must write `chains.json` with sha256 `4491e9c3…e5d535` (7 chains, 2381 dots, 10755.9 px) and
  `rings.json` with `4033d935…6ff2c0`, both equal to the committed lab files.
- `eval` prints one JSON object on stdout, `{unchained_runs_ge4, reversals_over_130deg, solid_share,
  solid_longest_px, unlisted_raw_steps_over6}` (R5 adds the last key), which R5 and R10 pipe into `$T/eval.json` for
  `roads-check`. Pass: `unchained_runs_ge4` 0, `reversals_over_130deg` 0, `solid_share` ≤ 0.020 and
  `solid_longest_px` ≤ 10 (measured: 0.009, 7.1 px).
- Runtime ≤ 120 s (11.9 s measured).
- If the byte match fails while R5's bounds still hold, the unit stops and the central session records the delta
  before R5. It never relaxes the check silently.

**R5 · The road graph (data).** `maps-site/data/traced-roads.json`, in the F11 format with the `_meta` of R1 plus
`tool_sha256`, `params`, `counts`, `eval`, `crosscheck` (the shas of the lab matched and morph chains),
`east_west_audit` and `supersedes`.
- **Frozen inputs.** The tracer never reads a file it or a later unit rewrites:
  - `supersedes` is a literal in the tool, the sha of today's 46-polyline file (`7c2d9474…f330ba766`);
  - `east_west_audit` reads the East-West pts of `docs/research/roads-lab/plan/named-ways-pre-a6.json` (RC0-U1's copy
    of today's file), never the live `named-ways.json`, which Anchor 6 rewrites;
  - so `all --write` twice gives equal bytes, and `all --check` still reproduces after A6.
- **Rules.** It ports `graph_size.py` and `coast_cut.py` (committed by RC0-U1):
  - edges split at via rings (≤ 6 px), with node ids = census ring ids (nearest ≤ 0.5 px);
  - node names from `census.json` `name`, so Anchor 3c's renames never rewrite this file;
  - junction and map-edge nodes named by their coordinates rounded to 5 px;
  - edge ids from the sorted folded end names joined with `~`;
  - Douglas-Peucker at 0.5 px (fixed: the digest's raw reverse bound is 5.27 px, and 1.0 px could breach 6);
  - edge and route `pts` at 1 decimal, exactly as `graph_size.py` rounds them; node x,y at 2 decimals;
  - `bridges` as `[i, length_px, cause]`, where `i` is the index of the written segment `[pts[i], pts[i+1]]` that
    contains the raw bridge (DP may drop the raw endpoints) and cause ∈ label | ring | gap;
  - `eval` scores every raw-chain step over 6 px on the raw chain and exports `unlisted_raw_steps_over6`;
  - `routes`:
    - `coast_road`: sp001 cut between the projections of (1216,1453.5) and (1760,1659), never an x clip;
    - `sun_road`: all 44 sp001 edges, with `stretches` original (Drāmūz → Cyrikon) and imperial
      (Cyrikon → Nub-Nefer);
    - `east_west_road`: the sp005 edges.
- **Measured bounds** (`node tools/roads-check.js --roads --eval-file $T/eval.json` exits 0):
  - counts: 81 nodes, 75 edges, 44 sun_road edges, 0 duplicate ids;
  - frame: 0 vertices outside 0..4390 × 0..2188, 0 in the legend box;
  - coast_road:
    - U09 probes ≤ 6 px (0.88, 0.71, 0.46, 0.35);
    - ≥ 70 of the 72 §6.5 vertices ≤ 6 px (72; max 4.94);
    - endpoints ≤ 2 px (0.75, 1.22);
    - every route point ≤ 6 px from the §6.5 line (5.27);
    - no route bridge over 30 px (25.0);
  - observed share ≥ 80 % (84.4 %); no bridge over 60 px (53); `unlisted_raw_steps_over6` = 0 (a written step over
    6 px is usually a straightened run, so the listing is scored on the raw chain, not from the file);
  - coverage: ≥ 2300 dots (2381); ≥ 75 ring nodes (79);
  - crosscheck: matched ≥ 0.95 (0.978), morph ≥ 0.98 (0.998);
  - size, at `graph_size.py`'s 1-decimal rule: the file without its `_meta` ≤ 38,500 B (37,473 less the lab
    `_meta`'s 805 B, +5 %); `_meta` ≤ 2,560 B; the whole file ≤ 13,000 B gzip at level 9 (11,575, +5 %, plus 850 B for
    the larger R5 `_meta` and its shas). At 2 decimals the lab rule measures 39,656 / 13,062 B, so 2-decimal pts are
    never written.
- **Scope.** `named-ways.json`, `minor-regions.geojson`, `maps-site/index.html` and `index.html` keep their sha. The
  boot `Promise.all` does not name the file.
- **Central step in the landing commit.** `docs/mobile/state.json` `ref_stale:true` and, when it exists,
  `docs/anchor/state.json` `mobile_ref_stale`. A data-only commit fires no app_sha rebase, so the flag cannot wait for
  R10.

**R6 · `tools/roads-to-ways.js`, dormant until Anchor 6 (tool).**
- It exports a pure `plan(root)` that returns the exact bytes `--plan` prints; `anchor-rings.js` calls it in Anchor 6,
  so no second implementation exists. `--self-test` asserts the equality.
- `--plan` reads only `traced-roads.json` and the committed `docs/research/roads-lab/plan/named-ways-pre-a6.json` (names,
  wikiSlugs, note texts), never the live `named-ways.json`, so its output is the same before and after Anchor 6.
- `--plan` prints the full `named-ways.json` Anchor 6 will install:
  - the Sun Road's `pts` are the oriented concatenation of `routes.sun_road` (about 632 vertices);
  - the East-West Road's `pts` are `routes.east_west_road`;
  - names and wikiSlugs are kept;
  - the Sun Road note names Cyrikon as the end of the original course and the imperial extension to Nub-Nefer;
  - "Trace approximate" is dropped.
- **Output bytes.** `JSON.stringify(ways)` with no indentation and no trailing newline (UTF-8, non-ASCII kept), each
  way's keys in the order `name, prov, wikiSlug, note, pts`, `pts` at 1 decimal as in `traced-roads.json`. This is the
  compact form `gs_cat1.py` measured (`separators=(',',':')`, `ensure_ascii=False`, no newline); JS writes `1234`
  where Python writes `1234.0`, so the JS bytes are never larger. The same bytes become Anchor 6's `named-ways.json`
  and its byte leaves. Today's indent=1 shipped format is never kept.
- `--check` exits 1 while `named-ways.json` differs from the plan. It exits 1 today, which proves the check detects the
  difference.
- No write mode: `anchor-rings.js` writes the file in Anchor 6 (fact 8).
- Acceptance:
  - stand-in median ≤ 2.0 px (1.45 / 1.44), p95 ≤ 8.0 px (7.30 / 7.02), and ≥ 80 % within 3 px (86.7 / 86.3);
  - 72 of 72 §6.5 vertices ≤ 6 px (today's way: 17);
  - Lepon, Epēshu, Tamaron and Cyrikon ≤ 3 px (0.16-0.29), Drāmūz ≤ 10 px (7.8);
  - size ≤ 12,010 B and ≤ 4,590 B gzip at level 9 (11,435 / 4,368 with both ways rewritten at 1 decimal, measured by
    the reviewer's `gs_cat1.py`, committed by RC0-U1 under `plan/review-build/`, +5 %);
  - the notes have 0 VOCAB hits (`filigree-1-research.js`:97) and 0 hits for `traced|network`;
  - the output equals `JSON.stringify(JSON.parse(out))` byte for byte (compact, no newline) and every way's keys are
    `name, prov, wikiSlug, note, pts` in that order;
  - **the Sun Road answer (`sun_road`).** The Sun Road note contains "Cyrikon" and "Nub-Nefer" and matches
    `/original course[^.]*Cyrikon/i` (the original course ends at Cyrikon). Its first point is ≤ 10 px from Drāmūz's
    ring (r152) and its last ≤ 10 px from Nub-Nefer (its marker at 4354,1113, or its `census.json` ring when one lies
    ≤ 3 px from that marker). Every `pts` vertex of each of the 44 `routes.sun_road` edges occurs in the Sun Road
    `pts`, so the way covers the whole chain.
- **Central step.** The commit that lands the last of R3, R5 and R6 checks "Roads 1 · road data for Anchor 3 (central
  check)". It does so once `roads-check --census-table`, `trace-roads all --check` and `roads-to-ways --self-test` exit
  0 on that tree, which releases Anchor 3's edge (§6.0).

**R7 · Anchor 1b's metric, on a copy (record; waits for Anchor 1b).** This is the plan.md:1547 hand-off, which the
verifier listed as missing.
- In `C=$(mktemp -d)`, copy the repo without `.git` and replace `$C/maps-site/data/named-ways.json` with the output of
  `roads-to-ways.js --plan`.
- Run the copy's own `node tools/anchor-measure.js --probe roads --cdn-dir $D` inside `$C`.
- The baseline is the committed `docs/anchor/measure/roads.json`, read but never re-run in the repo.
- Writes `docs/roads/roads-rescore.json`.
- Pass:
  - Sun Road offset median ≤ 3 px (baseline 31.3);
  - art→print p95 ≤ 10 px;
  - no worse than the baseline either way, per footprint window and network-wide;
  - the repo's `roads.json` and `named-ways.json` keep their sha.
- If the tool cannot run from a copy, the unit stops `blocked` with 1b's usage line. It never edits
  `anchor-measure.js`.

**R8 · Central: the layer's mobile accept file and before-captures.** R8 runs in the same session as R9, immediately
before it, on the tree R9 lands on. A G1 cut would be stale by G4 (A2, A3, C2, A3c and other atlas writers land between).
- `docs/roads/accept/R9-mobile.json` uses the anchor envelope (docs/anchor/README.md §7 step 1). It declares:
  - the A-U8 "Layers of the chart" rows (+' ⋯ Roads of the chart', −' ◌ District borders');
  - `first_load.requests` and `by_cat.data.requests` −1, and `by_cat.data.bytes` = −(the size of the
    `data/minor-regions.geojson` request read from `R9-before.json`; 4,312 B today, never typed, because a Filigree
    data line may edit that file first);
  - `first_load.bytes`, `by_cat.html_other.bytes`, `max_asset.bytes` and `repeat_visit.bytes` each within
    [ref + Δreh − max(512 B, 0.10·|Δreh|), ref + Δreh + max(512 B, 0.10·|Δreh|)], Δreh being that leaf's rehearsal
    delta (R9 drops a fetch and deletes code, so the leaves may fall below ref);
  - all of these on the five profiles.
- `docs/roads/captures/R9-before.json` is taken with `--server spawn`, and `docs/roads/captures/R9-before.anchor.json`
  with `node tools/anchor-measure.js --capture … --cdn-dir $D` for R9's pins and plan-shas probes. The central session
  records the `maps-site/data/**` shas beside them.
- Red on the pre-unit tree (fails exactly its target keys) and green on a rehearsal copy.
- The label is added to `docs/mobile/README.md` §3 "Player-visible strings" (mobile-owned, edited centrally).
- **Voice reads.** UG9 keeps one step for a model: a read of each new player-facing string in the chronicle voice.
  - R8 runs that read for the label and for the two named-ways notes `roads-to-ways --plan` prints. The Sun Road note is
    the card text Anchor 6 installs.
  - It records `docs/roads/voice.json` (string, the `--plan` sha, verdict, reason, model, date).
  - A fail re-words the label before R9 or re-opens R6. Anchor 6's `roads-to-ways --check` then keeps the installed
    notes equal to the read ones.
- The Roads card moves no capture leaf, because no capture taps it (fact 17). The lazy probe scores it.

**R9 · The road layer, and District borders retired (atlas, opus).**
- **The layer.**
  - A lazy `L.layerGroup`, filled on its own first `overlayadd` by one `getJSON('data/traced-roads.json')`.
  - Drawn in the existing `pWay` pane with plain `L.polyline`, `className:'road-traced'`, `interactive:false` and no
    `crSpline`. Bridged stretches may be drawn fainter, as extra polylines with `className:'road-traced-bridge'`. No
    `createPane`.
  - It takes the District slot in `WW_LABELS` (1802) as ' ⋯ Roads of the chart' and stays out of `DEFAULT_ON`.
  - `THEMES.whole` turns it off in place of the District `layerOff` (1809).
  - `THEMES.roads` gains exactly one statement, `layerOn(' ⋯ Roads of the chart');`, after its Named ways call (owner
    answer `roads_card`). The card's own text is unchanged. `THEMES.realms` turns it off through `WW_LABELS`.
  - `coordWW` keeps a `_wwRoadsWasOn` flag in place of `_wwDistrictWasOn` (4452-4466).
- **The retirement.**
  - Removed: `openDistrict` and `buildDistricts` (2111-2142), `buildDistricts(res[14])` (4405), the registration
    (4414), the district branches, and the `DEFAULT_ON` comment that names District borders.
  - `getJSON('data/minor-regions.geojson')` (4354) becomes `Promise.resolve(null)`.
  - Kept: the `pDistrict` pane, its CSS, '◆ Minor Regions', the file itself and its manifest row.
- **Acceptance:**
  - the syntax check prints OK;
  - 0 hits for each removed name; the three filigree literals still at count 1; the `createPane` count unchanged;
  - `THEMES.roads` differs from before by exactly the one added `layerOn` statement; the Roads card text is unchanged;
  - `buildApprPolys(route,res[13],res[12]);` once, and `static.atlas_fn_sha_changed = 0` and
    `static.clock_tokens_multiset_changed = 0` from `anchor-measure --probe pins --ref
    docs/roads/captures/R9-before.anchor.json`;
  - `roads-check.js --lazy-probe --phase pre-a6` gives `traced_roads_requests_cumulative = [0,0,1,1,1]` for fresh load,
    "whole chart", the Roads card, row off/on and "whole chart", with rows `[false,false,true,true,false]`, 75
    `path.road-traced` and 0 page errors on the five profiles. This line and the "`getJSON` count 1, after
    `then(`" line hold until Anchor 6, whose `a6` phase supersedes them (§6.4);
  - the R9-mobile score exits 0 with 0 page errors;
  - `--probe plan-shas --ref docs/roads/captures/R9-before.anchor.json` gives `plan_shas.unexpected_changed = 0`. Never
    1a's `plan-shas.json`: after Anchor 3 every moved town's plan sha differs from it;
  - `street-drift.js` exits 0; the manifest check exits 0;
  - the two data files keep their sha.
- **Preflight.** `R9-before.json` `meta.atlas_sha` equals the sha256 of the current `maps-site/index.html`, and
  `maps-site/data/**` matches the shas R8 recorded; otherwise R8 is re-taken.
- **Lane window, checked in code at preflight.** Either (no `docs/anchor/accept/A2-U1*.json` or
  `docs/anchor/accept/A3-U1*.json` exists, and `docs/anchor/state.json` is absent or has no `units` row for A2-U1 or
  A3-U1) or POLISH has `- [x] **Anchor 5 ·`. Otherwise R9 stops `held` (it would sit between the lane's before-captures
  and Anchor 5's re-score).
- **Landing.** Never while another track's served unit (the living "Atlas reduced motion for its own animations" LRM
  unit, a mobile atlas unit such as "Mobile 9 follow-ups") holds an authored before-capture of an older tree.
  Otherwise that capture is re-taken under its own track's rule and listed in §8.

**R10 · Central check-off, in G4.**
- **When.** R10 runs only after S1, S2 and Z1 have landed and the SIM and Z lines are checked. This is the named
  mechanism behind "S1 and Z1 before Filigree 3" (§1, §7): Filigree 3 refuses slices B-D in code until this title is
  checked (fact 14).
- **`docs/roads/a6-layer.patch`.** On the tree R9 landed on, the central session authors a unified diff of
  `maps-site/index.html`. It removes the layer's lazy `getJSON('data/traced-roads.json')` and fills the layer from
  `TRACED`, the name `a6-reference.patch` binds, on its first `overlayadd`.
  - RC0-U2b could not carry this change, because it is authored before R9's code exists.
  - It is verified on a scratch copy with both patches applied: syntax OK, one `getJSON('data/traced-roads.json')`
    inside the boot `Promise.all`, and `--lazy-probe --phase a6` passing.
- **Both patches on the R10 tree.** Before verifying, the central session refreshes the context lines of
  `docs/roads/a6-reference.patch` onto the R10 tree (its +/− lines unchanged, as 6m does): R9 rewrote the
  `minor-regions` line beside its insertion point, and Anchor 4 may have added the registration fetch. The refreshed
  patch is committed with `a6-layer.patch`.
- The verification runs `$PY tools/trace-roads.py eval > $T/eval.json` first, in its own fresh `$T`.
- **`overridePrereqs` record.** No Filigree 3 ledger exists, or `- [x] **Anchor 5 ·` was checked before the ledger's
  first file was written (§1).
- Check the item. The result note answers sheet-spec §16 open item 5 (`maps-site/data/traced-roads.json`,
  `routes.find(r=>r.id==='coast_road').pts`).
- `node tools/living-drift.js --hold` reports `.polish.traced_roads_checked === true` (only `--hold` prints it).
- It confirms the `ref_stale` that R5's own landing commit set; it writes no state file.
- The road-data sha is sha256(`traced-roads.json`) + sha256(`roads-to-ways.js --plan` output) (§6). From here on, any
  change to `traced-roads.json`, `tools/trace-roads.py` (tool sha in `_meta`), `docs/roads/census.json` (names sha in
  `_meta`) or `tools/roads-to-ways.js` changes it. Before Anchor 6m that is free. After 6m it sets `prediction_stale`,
  and 6m is re-run. Freeze the tool once 6m has run.

## 4. The census item

**C1 · `tools/census-rows.js` (tool).**
- `--plan` writes exactly the would-be `maps_markers.json` bytes to stdout and nothing else there; the convention
  fields go to stderr as one JSON line `{convention_source, convention_offset, convention_vs_a3_markers}`. It writes
  no file, and two runs are byte-identical on both streams.
- `--write` applies only the `rings[]` rows whose `marker_owner` is census (18 adds with `minor:true`, 16
  marker-for-anchor rows with no `minor` key, as each row's `minor` says) and the `set_mag` row (Drāmūz `mag:true`), at
  the convention point (§1, with §1's definition of a row's marker), from `docs/roads/rings.json`. It prints the same
  stderr line. Its `convention_offset` equals, to 0.01 px per axis, the `convention_point` that
  `roads-check --census --phase census` prints on the same tree (read from its JSON whatever its exit code).
- It never touches a row whose `marker_owner` is `a3` or `a3c` beyond `set_mag`, never writes `city-anchors.json`, and
  never applies `renames` or `removals`.
- `--self-test` exits 0.

**C2 · The census write (data).**
- **Preflight, in code.** `- [x] **Anchor 3 ·` in POLISH; if `docs/anchor/state.json` `anchor4_window` is `'A'`,
  its `units['A4-U1'].status` is `passed`; and `docs/anchor/accept/A3c-U1*.json` and
  `docs/anchor/measure/expected/A3c-U1.json` are absent (C2 lands before A3c's accept files). Otherwise C2 stops
  `held`.
- Before the write, on the pre-unit tree: `node tools/anchor-measure.js --capture $T/C2-before.anchor.json --only
  plan-shas --cdn-dir $D`, and copy `maps-site/data/maps_markers.json` and `maps-site/data/gazetteer.json` to
  `$T/before/maps-site/data/`.
- `node tools/census-rows.js --write`, then `node tools/build-gazetteer.js`, then
  `node tools/build-offline-manifest.js --atlas`.
- Central step in the landing commit: `docs/mobile/state.json` `ref_stale:true` and `docs/anchor/state.json`
  `mobile_ref_stale` (C2 adds 10 markers inside the Epēshu tap-fixture views; a mobile run in between must not score
  against a reference that lacks them).
- The ETYM key `'mith mirdak'` is added beside the old one with `{etym: 'the town of the artisans', lex: 'mīth'}`
  (owner answer `mith_gloss`, final). The gazetteer's etymology output is unchanged, because no "Mīth Mīrdak" name
  exists until 3c.
- **Central, before the unit: the mobile accept and before-capture.** `docs/roads/accept/C2-mobile.json` uses the anchor
  envelope (five profiles, baseline `C2-before`). It declares:
  - the gazetteer and search rows;
  - the A-U8 controls rows for the 34 new marker buttons;
  - the AN32 data-unit byte leaves for `maps_markers.json` and `gazetteer.json`, each within
    ref + max(256 B, 1.10 × rehearsal delta), with request counts unchanged;
  - `wrong_card = 0` on the Epēshu tap-fixture views, which hold 10 of the new markers.

  `docs/roads/captures/C2-before.json` is taken with `--server spawn`. The file is red on the pre-unit tree and green on
  a rehearsal copy.
- **Browser checks** (a served data change, so CLAUDE.md's in-browser rule applies):
  - the C2 capture scored against `C2-mobile.json` exits 0, with 0 page errors (UG2), `wrong_card` 0 and only the
    declared leaves moved;
  - `roads-check --census-resolve --names census` exits 0: each of the 16 marker-for-anchor rows resolves to its anchor
    through `cityAnchorKey` and opens an anchor-enriched card.
- `node tools/roads-check.js --census --phase census --before-root $T/before` exits 0. It checks:
  - Settlements markers 131 → 165;
  - 16 `mag`, every double ring claimed;
  - the 18 adds `minor:true` and ≤ 3 px from their rings; the 16 marker-for-anchor rows non-minor (16/0);
  - every written row ≤ 0.5 px per axis from its convention point;
  - every ring claimed exactly once within 3 px, with exceptions derived from `owner` (never typed):
    - r104 (the alias);
    - the A3c move rings r042, r039, r026, r038 and r030, unclaimed until 3c;
    - r040 claimed twice (Mūmakon and Paril's old marker) until 3c;
  - markers with no ring ≤ 3 px = {Sjefenhold, Kolens} ∪ {Pish, Ītor Hāspira, Pomos, Ishin, Ūmak-nūs-Ion}, derived as
    the `points[]` markers owned a3c, removal or keep whose nearest ring is over 3 px (Paril's marker is 1.03 px from
    r040, so it is not in the set);
  - Paga ≤ 3 px from r049 and Drāmūz ≤ 3 px from r152 (Anchor 3 has landed);
  - every unwritten row byte-identical to `$T/before`'s file (the Phumkha, Netho and Bēgroth Amar markers among them:
    C2 renames nothing, so they keep their old spellings until 3c);
  - gazetteer 176 → 194 (diffed against `$T/before`). The diff holds exactly the 18 new rows and the 16 marker-for-anchor rows changed in
    {kind, x, y}, because markers win over anchors (fact 15). Every other row is byte-identical;
  - town set unchanged, and `--probe plan-shas --ref $T/C2-before.anchor.json` gives `plan_shas.unexpected_changed = 0`
    (never 1a's `plan-shas.json`, which Anchor 3's moves have outdated).
- On HEAD today the same command exits 1, reporting 24 orphans and mag 15.

**C3 · Central check-off.**
- Check the item.
- Change the CLAUDE.md count "15 on the map" to 16.
- Confirm the `ref_stale` that C2's landing commit set (no state file is written here).
- Note the marker convention used, as an AN4 note in the result.
- Record the ◉ question's deferral to "Census later · ◉ majors reveal a tier before lesser towns".

## 5. The sim line and the closeout

**S1 · `index.html`:8194** changes `name:'Mīth Mirdānak'` to `name:'Mīth Mīrdak'`. The `etym` stays 'the town of the
artisans' (owner answer `mith_gloss`, final). Then run `build-offline-manifest.js --sim`. Preflight, in code:
POLISH holds `- [x] **Anchor 5 · Registration review**` (A5 re-scores the A2/A3/A3c accept files against pre-S1 UG3
references), else S1 stops `held`. Acceptance:
- the syntax check prints OK;
- `grep -c 'Mirdānak' index.html` = 0, and `name:'Mīth Mīrdak'` and `name:'Aldorūs'` once each (the filigree
  literal);
- `roads-check.js --name-proof --before-root $B --after-root .` exits 0 ($B a scratch copy of the pre-S1 tree; the tool
  boots both trees itself, R2):
  - in the after record, substituting the old name back gives the before sha, on all five profiles;
  - the tamar1374 record and `rng_next` are byte-identical for both seeds;
  - the record shas equal the `fingerprint` fields of the before/after `mobile-capture.js --sim` captures;
- `street-drift.js` exits 0; the `--check --sim` manifest check exits 0; `maps-site/**` keeps its sha.
- Landing: never while another track's served unit (a mobile sim unit, a street unit) holds an authored
  before-capture of an older `index.html`; otherwise that capture is re-taken under its own track's rule and listed in
  §8.

**S2 · Central (mobile rules).** In the same session as S1's commit:
- re-pin B0's epeshu fingerprint in the live pins only, `docs/mobile/baseline.json` and `docs/mobile/final.json`. The
  old sha also sits in 58 history captures under `docs/mobile/captures/**`, the current reference
  `after-M9-F2.json` among them; they are records and are never rewritten;
- record the substitution proof as the written reason;
- set `docs/mobile/state.json` `ref_stale:true`. S2 does not re-take the reference itself: the next mobile-build run
  sees the app_sha drift and `ref_stale` (`mobile-build.js`:596-598) and rebases both surfaces under its own rule;
- record the Street 3 re-baseline (Street's `gates/baseline.json` is re-measured at Street 3's preflight, per
  `index_sha`).
- Pass when `mobile-capture.js --sim --accept docs/roads/accept/S2-sim.json` (a UG3-only accept file, five profiles,
  authored centrally in S2) scores UG3 green, and:
  - the epeshu fingerprint equals the new sha on all five profiles, read per file: `docs/mobile/baseline.json`
    `/sim/<profile>/seeds/epeshu/fingerprint` and `docs/mobile/final.json`
    `/sim/profiles/<profile>/seeds/epeshu/fingerprint`; tamar1374 at the same two paths (`seeds/tamar1374`) unchanged;
  - the old sha is in 0 of: the two pins, any `docs/mobile/accept/*.json`, any `docs/anchor/**` file outside
    `docs/anchor/captures/**` and `docs/anchor/shots/**`. `docs/mobile/captures/**` (the current reference included),
    `docs/mobile/shots/**`, `docs/anchor/captures/**` and `docs/anchor/shots/**` are history and excluded;
    `units.json` S2 carries the same exclusion;
  - `docs/mobile/state.json` `ref_stale` is `true`;
  - no file under `docs/anchor/**`, `docs/street/**` or `docs/filigree/**` is edited. If one later carries the old sha,
    it is re-taken under its own track's rule, never by string replacement.

**Z1 · Closeout.**
- Remove the dead `'mith mirdanak'` ETYM key; the gazetteer output stays byte-identical.
- `node tools/roads-check.js --census --phase 3c` exits 0:
  - 164 Settlements markers;
  - every ring claimed exactly once except r104;
  - `grep -o 'Mirdānak\|Ilongazoro\|Ūmak-nūs-Ion\|Phumkha\b\|Netho\|Bēgroth' maps-site/data/*.json | wc -l` = 0
    (20 today: 11 for the first three, three in `city-traits.json`, one of them the prose note "not stated for Mīth
    Mirdānak itself", which A3c's rename covers; and 9 for the three 2026-12-28 names, one each in markers, anchors
    and gazetteer). `Phumkha\b` keeps the new "Phumkhar" out of the count;
  - each new name exactly once, as a whole name (equality of `name` or key, never a substring, so "Neth" is not
    counted inside another name): Mīth Mīrdak, Ilongazor, Phumkhar, Neth and Bēgrokh Amar once each in markers,
    anchors and gazetteer (key `new_names`), and Mīth Mīrdak also as the `city-traits.json` key (key
    `mith_traits_key`);
  - Iimak-nūs-Ion ≤ 3 px from r010;
  - the five moved records ≤ 3 px from their rings;
  - Mīth Mīrdak's gazetteer row carries `etym` 'the town of the artisans' and `lex` 'mīth' (key `mith_etym`). The
    other renamed rows (Ilongazor, Phumkhar, Neth and Bēgrokh Amar) carry no `etym`, `lex` or `wiki` key, as their
    old rows do not (key `renamed_rows_unglossed`);
  - 153 anchors and 193 gazetteer rows.
- `roads-check --census-resolve --names 3c` exits 0 (34 rows: the 16 and the 18).
- `#chart=Mīth%20Mirdānak`, `#place=Ilongazoro`, `#chart=Phumkha`, `#place=Netho` and `#chart=Bēgroth%20Amar` each
  land on the plain chart with 0 page errors (fact 16).
- The result note tells the owner that the old links naming any of the five old spellings now open the plain chart
  (§1), and the release CHANGELOG line says so.
- Lands before Filigree 3, whose U10 edits the same tool. R10 waits for it, which enforces the order (§7).

**W1 · The week-card round trip (central check, after Filigree 3's slice D).** This is the S-s08-06 re-check that owner
answer `roads_card` asks for.
- The "week" card runs `THEMES.roads`, so it now also turns the road row on and makes the layer's one lazy fetch. The
  wrapping restores only the six filigree rows.
- `roads-check --week-roundtrip` scores the round trip on the five profiles and writes
  `docs/roads/week-roundtrip.json`. The line "Roads · week card round trip with the road row (central check)" is
  checked on pass.
- **Held in code.** RC0-U2b adds that title to Anchor 6's `depends_on`, so `anchor-build` blocks A6 until W1 passes,
  even if W1 runs late.
- **Preflight.** W1 records whether any `docs/filigree/gates/4-review-c*.json` already exists. A fail goes as a punch
  line directly above Filigree 4 and names U31's wrapping; if a Filigree 4 gate file already exists, the punch line goes
  directly above Anchor 6 instead. `docs/filigree/**` is never edited here.

## 6. Anchor amendments (RC0-U2a, RC0-U2b, central)

A1b-U2 decides the `anchor-3-rows.json` groups from which `expected/A3-U1.json` is derived. So the census split must
exist before A1b runs, not merely before Anchor 3 (fact 1: A1b may run before A2). RC0-U2b needs `census.json`, so it
waits for R1-R3. The order is therefore enforced by an edge, not by queue position.

### 6.0 The hold edges (RC0-U2a) and the fallback

- **Two checkbox lines.** RC0-U2a inserts:
  - "Roads 0 · anchor contracts and queue text (central)" directly above Anchor 1b. It is checked as soon as RC0-U2b
    and RC0-U3 have landed (one commit), in the normal case and in the fallback alike.
  - "Roads 1 · road data for Anchor 3 (central check)" directly above Anchor 3. It is checked in the commit that lands
    the last of R3, R5 and R6 (§3 R6).

  Neither title contains "Traced road network", "Census second pass" or "river" (fact 7).
- **Four `depends_on` entries** in `docs/anchor/units.json`: Anchor 1b += Roads 0 and Roads 1; Anchor 3 += Roads 0
  and Roads 1.
  - Anchors 4o, 4, 3c and 5 inherit them transitively. Anchor 2 is not held.
  - `anchor-build`'s preflight returns `blocked` while either title is open (fact 12).
  - This turns POLISH-only prerequisites into code: "census.json, traced-roads.json and roads-to-ways.js landed" now
    holds Anchor 1b and Anchor 3. The rings sha preflight still covers `census.json`.
  - Anchor 1b waits for Roads 1 as well, because A1b-U2 writes `road_data_sha256` into `g0-3.json` (a T1 output): if
    R5 or R6 landed between the authoring of `expected/A1b-U2.json` and the A1b run, T1's write-vs-expected check
    would fail, and with both files present the value is never a null part.
  - `traced-roads.json` and `roads-to-ways.js` are covered by the Roads 1 check and by the `inputs` shas below.
- **Landing.** The lines and the edges land in one commit (fact 12), which also re-stamps `DELIVERED.json` for
  `units.json`. That commit is the one that checks Anchor 1a off, or the next one, before any anchor-build launch.
- **Cost.** Anchor 1b, and through it the Epēshu scale sheet and Anchor 4o, wait for R1-R6 and RC0-U2b. G0 builds R1-R6
  in a scratch copy while 1a runs, so the wait is the landing time only.
- **Fallback, if Anchor 1b ran before RC0-U2a** (an A1b accept or expected file exists when RC0-U2b lands). RC0-U2b
  does not fail. Instead, in the RC0-U2b/U3 commit:
  1. It inserts "Anchor 1b re-run · after Roads 0 · anchor contracts and queue text (central)" directly below the
     Roads 0 line. The text is `anchor-build`'s `rerunEntry` (title `rerunTitle('Anchor 1b', <Roads 0 title>)`). Its
     runner is anchor-build, item "Anchor 1b", with `args.rerun ["A1b-U2"]`, plus any A1b unit whose output reads a
     changed contract.
  2. In the same commit it adds that exact re-run title to Anchor 3's `depends_on` in `docs/anchor/units.json`
     (`entryOf` resolves it by exact title), so Anchor 3 waits for the re-run in code.
  3. The central session re-authors `expected/A1b-U2.json`, A1b-U2's accept file and its red record on the amended
     contract.
  4. `expected/A3-U1.json` is derived only from the re-run's `anchor-3-rows.json`, never from the first run's.
  5. Roads 0 is checked in that commit (U2b and U3 have landed). That releases the re-run: `anchor-build` always runs
     `depCheck`, and once Roads 1 is checked too `blocked_by['Anchor 1b']` is empty, and the `rerunEntry`
     Prerequisites ("Roads 0 …" checked) hold. Anchor 3 stays held by the re-run title alone. No condition waits on
     itself.
  6. Scored by `--plan-preview` after the commit: `blocked_by['Anchor 1b']` does not list Roads 0, and
     `blocked_by['Anchor 3']` lists the re-run title until the re-run entry is checked.

### 6.1 The contract amendments (RC0-U2b)

RC0-U2b lands after RC0-U2a and R1-R3, never while an anchor-build or anchor-review run is live (`.claude/` and `tools/`
are in their snapshot).

- **AN5 override** in `docs/anchor/rulings.json` `overrides`: Ūmak-nūs-Ion is deleted, not kept (owner 2026-12-27).
  No `exceptions.json` keep row is written. Iimak-nūs-Ion keeps r010.
- **The road-data sha** (used by 6m, `g0-3.json` and `prediction_stale`) is
  sha256(`maps-site/data/traced-roads.json`) + ':' + sha256(stdout of `node tools/roads-to-ways.js --plan`). Both are
  Anchor 6's inputs and read the same before and after the unit (R6 never reads the live `named-ways.json`). The live
  `named-ways.json` is never hashed: A6 rewrites it, so a sha over it would go stale at A6's write or read stale at
  preflight. A part is null while its file is absent.
- **A1b-U2 contract**:
  - the G0-3 contract writes `road_data_sha256` into `g0-3.json` under that rule;
  - a new bullet: `--probe pins` recomputes `road_data_sha256` the same way and scores `prediction_stale` on it.
    `probe_registry` maps `pins` to A1a-U1, and its rule says the listed unit adds every key its citing units score, so
    RC0-U2b records beside it `probe_registry.extensions.pins = {unit: "A1b-U2", keys: ["road_data_sha256",
    "prediction_stale"]}`: A1b-U2, a measuring unit, extends the probe;
  - a census bullet: `anchor-3-rows.json` group `census` = the `census.json` a3c set (`points[]` owner a3c, `rings[]`
    with `marker_owner` or `anchor_owner` a3c, which now includes the 18 added towns) plus its `removals`, with no
    exceptions row for a removal. A row for an anchor the census adds has `from: null` and
    `to` = ring + `convention['○']`.
  - Central gate when `expected/A3-U1.json` is derived: the census-group set in `anchor-3-rows.json` equals the
    `census.json` a3c set plus removals.
- **A3-U1 contract** (`tools/anchor-rings.js` is created by Anchor 3, so its contract changes before Anchor 3's red
  record):
  - Preflight gate: `census.json` `rings_sha256` equals sha256 of `JSON.stringify(docs/roads/rings.json .rings)`.
  - The census group reads `docs/roads/census.json`: the a3c set, `renames` and `removals`.
  - Every `--check` set maps the frozen pre-Anchor-3 baseline through `renames` and `removals`. A renamed key is the same
    row, and a listed removal is a removed row. Neither counts in `anchor.unmoved_changed` or
    `anchor.offring_unlisted`.
  - Markers the census item added (`marker_owner` census) are census-group rows with baseline absent. They are never
    scored as unmoved or unlisted.
  - A ring pair where one side is a census-owned row (`marker_owner` census, or an a3c-owned row whose move is not yet
    applied) is exempt from `anchor.shared_ring` until `--include census` has moved it. Between C2 and A3c, r040 is
    claimed by both the added Mūmakon marker and Paril's old marker.
  - `--write --include trio` writes `maps-site/data/named-ways.json` with the bytes of
    `require('./roads-to-ways.js').plan(root)`, and applies `docs/roads/a6-reference.patch` then
    `docs/roads/a6-layer.patch` to `maps-site/index.html` (`patch -p1 --forward` through `execFileSync`; a patch that
    already reverse-applies is skipped, so a re-run is idempotent). So anchor-build's single write command reproduces
    every A6 output, and T1's reset-and-rerun covers them. `--plan --include trio` writes nothing, as every `--plan`
    (anchor-build's alias resolution and the 6m step rely on it): it lists both files under `files` and prints the
    named-ways content under `named_ways`. The bare set and `--include census` never touch the file.
  - `--self-test` adds a tree with the census applied and the renames and removal applied, and asserts that a bare
    `--check` exits 0 on a C2-applied, 3c-unapplied tree.
  - **Added anchors.** `--include census` creates the 18 added anchors (`rings[]` rows with `marker_act` add and
    `anchor_owner` a3c). Each row is `{atlasX, atlasY}` at the ○ anchor convention point, `kind:'village'`,
    `harbor:false`, `sea` by the rule Anchor 3 uses for moved rows, `prov:'trace'`. It is keyed by the printed name,
    exactly as the C2 marker is.
- **A4-U1** (Window C order). When `getJSON('data/traced-roads.json')` is already in the boot `Promise.all` (A6 ran
  first, placement C), A4 inserts `getJSON('data/city-registration.json')` before it, so `var TRACED=res[res.length-1]`
  still binds the road file. Acceptance += (Window C, or whenever the road fetch is present): `TRACED` binds
  `data/traced-roads.json` (the `getJSON` call is the last list member), `roads-check --lazy-probe --phase a6` exits 0,
  and `--probe plan-shas --ref <A4's before-capture>` gives `plan_shas.unexpected_changed = 0`.
- **A3c-U1**: files += `maps-site/data/city-traits.json`.
  - It writes:
    - the five trace records with their twin markers;
    - Shengo's anchor;
    - the five renames from `census.json` `renames` (Mīth Mirdānak → Mīth Mīrdak, Ilongazoro → Ilongazor, Phumkha →
      Phumkhar, Netho → Neth, Bēgroth Amar → Bēgrokh Amar), each applied to marker, anchor, `name` and gazetteer
      together, and for Mīth also to the trait key and every string value in `city-traits.json` (its note "not stated
      for Mīth Mirdānak itself"; the other four have no traits row). `cityAnchorKey` folds names, so a half-rename
      loses the plan and the card, and an anchor renamed without its marker leaves two gazetteer rows;
    - the deletion of both Ūmak-nūs-Ion records;
    - the 18 added anchors (§6.3).
  - Acceptance += `node tools/roads-check.js --census --phase 3c` exits 0, `--census-resolve --names 3c` exits 0, and
    `grep -o 'Mirdānak\|Ilongazoro\|Ūmak-nūs-Ion\|Phumkha\b\|Netho\|Bēgroth' maps-site/data/*.json | wc -l` = 0.
  - `town-set@3c.json` lists `added`, `removed` and `renamed {from,to}` beside N (§6.3 gives the numbers); `renamed`
    holds the five pairs.
  - `town_set.added_without_plan_sha = 0` counts renamed names as added. Renamed towns change their plan sha by seed,
    as listed rows, never unexpected ones. That holds for all five: each is re-seeded by its new name (`xmur3(name)`,
    fact 2), none is in the trio, so `cityCanvasSha` and the mobile `city_canvas` leaves do not move (fact 5).
  - Samples are frozen after the renames and the additions.
  - The central `ref_stale` step after A3c also re-takes `docs/mobile/controls.json` (`mobile-capture --controls`)
    under the mobile rules: it lists `button:Ilongazoro — lesser sett`, `button:Bēgroth Amar — lesser se`,
    `button:Netho — lesser settlemen` and `button:Ūmak-nūs-Ion — lesser se`, which A-U8 would otherwise report
    missing. The mobile reference (`docs/mobile/baseline.json` today) also lists `button:Phumkha — lesser settlem`
    on desktop2x, and its whole-view tap records name Ilongazoro and Phumkha and open `#place=Netho`; the rebase the
    `ref_stale` step triggers re-takes them under the mobile rules, never by string replacement. No sim leaf and no
    epeshu or tamar1374 fingerprint moves for any rename at A3c: the sim reads only `index.html`, which A3c never
    touches (Mīth's sim name moves later, in S1).
- **A6-U1**: files += `maps-site/data/named-ways.json`.
  - Scope of `maps-site/index.html` widens from "literal twins only" to exactly `docs/roads/a6-reference.patch` plus
    `docs/roads/a6-layer.patch` (R10, §6.4). The patches are applied by the write command (A3-U1 contract above), not
    by the implementer, and `expected/A6-U1.json` `outputs` lists the patched `maps-site/index.html` sha. `a6-reference.patch`, committed by RC0-U2b:
    - appends `getJSON('data/traced-roads.json')` last in the boot `Promise.all` and binds it once by name at the top of
      the `then` (`var TRACED=res[res.length-1]`). No res index is named for it: Anchor 4 adds
      `getJSON('data/city-registration.json')` to the same `Promise.all` (AN32) before A6, so `res[16]` would name
      another file;
    - gives `buildApprPolys` a fourth parameter whose `edges[].pts` are pushed as `{pts, cls:'land'}` after the named
      ways and before the sea lanes (`mergeAngles` clusters in input order, so the order is part of the prediction);
    - changes the call site to `buildApprPolys(route,res[13],res[12],TRACED)`.
    - 6m refreshes the context lines of both `a6-reference.patch` and `a6-layer.patch` onto the tree it runs on
      (their +/− lines never change) and commits both. Filigree 3 rewrites `maps-site/index.html` (the FILIGREE block,
      U31's wrapping of `THEMES` near the road layer and `WW_LABELS`) after R10 authored `a6-layer.patch`, so this
      refresh is what keeps it applicable.
    - A6's preflight: `patch --dry-run --forward -p1` exits 0 on HEAD for both patches, in order.
  - `byte_leaves` `data` → `code+fetch`: the four counts are exactly ref + 1. Data bytes grow by about 37.5 KB for the
    road file and by about 9.9 KB for the named-ways growth (1,555 → about 11,435 B).
  - `plan_shas.unexpected_changed` is scored against `measure/pre-anchor6/plan-shas.json`, the prediction of every
    changed plan sha (about 60 of 133 non-ruin anchors at today's positions, F30). It is no longer scored against the
    trio alone. `city_canvas.differing = 3` stays (fact 5).
  - The default-on ' ⌖ Named ways' layer is redrawn (the Sun Road moves about 31 px median onto about 632 traced
    vertices). The accept file declares masks or regions over the bbox of old ∪ new Sun Road and East-West Road pts,
    buffered by the hit-line width, for every atlas view and profile whose shot shows them. They are derived in code
    from `named-ways.json` and the `roads-to-ways --plan` output when the accept file is authored, under the
    35 %-of-viewport lint. The read-only Filigree re-score covers every fixture the rewritten ways cross, not only the
    trio's.
  - Acceptance adds:
    - `node tools/roads-to-ways.js --check` exits 0;
    - a live `--probe roads` Sun Road offset median ≤ 3 px (baseline 31.3);
    - `patch --dry-run -R -p1` exits 0 on the result for both patches, and the sha of the `buildApprPolys` source and
      of its call-site line equal the patch's;
    - the road layer's own acceptance after the switch (§6.4).
  - After the unit, the central session re-writes `docs/anchor/measure/roads.json` with 1b's command and notes
    `expected/A1b-U1.json` as superseded.
### 6.2 Inputs, 6m, POLISH text, the Anchor 5 prompt and the re-stamp (RC0-U2b, RC0-U3)

- **Inputs.** `expected/A1b-U2.json`, `expected/A3-U1.json`, `expected/A3c-U1.json` and `expected/A6-U1.json` record
  the sha256 of `docs/roads/census.json`, `maps-site/data/traced-roads.json` and `tools/roads-to-ways.js` as `inputs`,
  the way A7t records `trace-masks.json`. `anchor-3-rows.json` is derived from `census.json`, so A1b-U2 records them
  too. The staleness rule is in §7.
- **Anchor 6m** (README §7). The prediction runs on a copy with both patches applied and the `roads-to-ways --plan` ways
  installed. It records the road-data sha under the rule above, refreshes the context lines of both patches onto the
  tree it runs on and commits both (§6.1). The byte-leaves table lists A6 under `code+fetch`.
- **POLISH** (RC0-U3 writes the text; RC0-U2a the two checkbox lines):
  - Anchor 3 drops "(and Ūmak-nūs-Ion by default)" and gains the Prerequisites line "docs/roads/census.json,
    maps-site/data/traced-roads.json and tools/roads-to-ways.js landed (Traced road network R3, R5, R6)". The line is
    enforced through the Roads 1 edge: `anchor-rings.js` reads the first and calls the third, which reads the second.
  - Anchor 3c drops Ūmak-nūs-Ion from its six trace records and gains the five renames (each named old → new), the
    deletion and the 18 added anchors.
  - Anchor 6 gains the bearings, the boot fetch, the layer switch and the named-ways rewrite. "No other plan-shas
    change" becomes "only the predicted set changes". It also gets the Sun Road known-deferred note (§7 Filigree).
  - Anchor 7a and Anchor 7 note N = 153 from `town-set@3c`.
  - The Mobile rebase line notes that non-trio plan shas move by design.
  - The Filigree 3 entry body gains: "`overridePrereqs` must not be used before \"Anchor 5 · Registration review\" is
    checked: once slice A writes its ledger, `anchor-drift --hold` holds Anchors 3, 3c and 5, and the road and census
    check-offs slices B-D need depend on them" (§1).
  - The Filigree 4 entry gains a second "Known, deferred" sub-bullet: the week question turns on ' ⋯ Roads of the
    chart' by owner answer `roads_card` (`docs/research/roads-and-census.owner.json`, 2026-12-27); W1 re-checks it; it
    is not a Filigree 4 finding. (With R9 in place, V7's `theme('week')` runs everything `THEMES.roads` does, and the
    Filigree lenses read `docs/filigree/owner-answers.json`, whose `week_plate` names only the rust coast road.)
- **Anchor 6's week edge** (RC0-U2b, in the RC0-U2b/U3 commit that inserts the WEEK line): Anchor 6 `depends_on` +=
  "Roads · week card round trip with the road row (central check)", so `anchor-build` blocks A6 until W1 passes.
- **The Anchor 5 prompt** (fact 13). One string edit in `.claude/workflows/anchor-review.js`:80. The list "towns kept
  off-dot with written reasons (Penthelon, Kolens, Sjefenhold, Ūmak-nūs-Ion)" becomes:

  > towns kept off-dot with written reasons (Penthelon, Kolens, Sjefenhold); the owner\'s census answers of 2026-12-27
  > and 2026-12-28 (docs/research/roads-and-census.owner.json; the AN5 override): Ūmak-nūs-Ion deleted as a duplicate
  > of Iimak-nūs-Ion (its marker, anchor, card and plan gone), Mīth Mirdānak renamed Mīth Mīrdak, Ilongazoro renamed
  > Ilongazor, Phumkha renamed Phumkhar, Netho renamed Neth and Bēgroth Amar renamed Bēgrokh Amar to follow the
  > printed atlas (their plans re-seeded by name), and the 18 census towns added as anchored towns

  `NOT_DEFECTS_ALL` is a single-quoted JS literal that already escapes apostrophes (`Summarch\'s`), so the source
  carries `owner\'s` exactly as quoted. Without it, the registration lenses would read the deletion as a dropped name,
  which the rubric calls a blocker.
  Checks:
  - the file parses (`node --check` on a `.mjs` copy);
  - it differs by that one line;
  - each of the five "X renamed Y" phrases occurs once (`grep -c`), so no rename is read as a dropped name;
  - `--staged` shows `docs/anchor/design/workflows/anchor-review.js` "installed" at the new sha.
- **Re-stamp** `docs/anchor/design/DELIVERED.json` for `rulings.json`, `units.json`, `README.md` and
  `docs/anchor/design/workflows/anchor-review.js`. Then `node tools/anchor-drift.js --staged`, `--self-test` and
  `--plan-preview` (`chain_ok:true` in A, B and C, and `blocked_by['Anchor 6']` lists the week title) all exit 0.
  RC0-U2b and RC0-U3 land in one commit, because the week edge and its POLISH line must (fact 12).

### 6.3 Full towns: what the 18 anchors change (owner answer `census_towns`)

- **Town set.** `town-set@3c` N = 136 − 1 (Ūmak-nūs-Ion) + 18 = **153**, split 17 town / 133 village / 3 ruin at
  today's kinds (the renames change no kind). `added` = the 18 plus the five renamed names (23 = 18 + 5); `removed` = 1;
  `renamed` = the five pairs.
- **Plan shas.** `plan-shas@3c` holds 153 rows per DPR class, and `town_set.added_without_plan_sha = 0` covers the 23.
  - The five renamed towns re-seed by name (fact 2): Mīth Mīrdak, Ilongazor, Phumkhar, Neth and Bēgrokh Amar change
    their plan sha at 3c as listed rows.
  - The trio and `cityCanvasSha` are untouched; the 18 are far from them, and none of the five renamed towns is in
    the trio.
  - `samples.json` is frozen once at 3c over the 153 sorted names.
- **Anchor 6.** Eleven of the 18 lie on a traced chain: nine on sp001, Ernbury on sp006, Rābamīth on sp007. So 6m's
  prediction grows from about 60 of 133 non-ruin anchors to about 71 of 150, and 6m predicts them all.
- **Mobile.**
  - A3c's mobile accept declares the `city-anchors.json` growth (18 rows) among its AN32 data-unit byte leaves.
  - The gazetteer rows of the 18 do not change at 3c, because markers win (fact 15).
  - `controls.json` is re-taken after A3c (above), with the renamed buttons (Ilongazoro, Bēgroth Amar, Netho; Phumkha
    on desktop2x) and the deleted Ūmak-nūs-Ion button.
  - The five renames change bytes only by spelling in `maps_markers.json`, `city-anchors.json` and `gazetteer.json`
    (UTF-8, per occurrence: Mīth Mīrdak −2 B, Ilongazor −1, Phumkhar +1, Neth −1, Bēgrokh Amar ±0); A3c's AN32 data
    leaves cover them.
  - The authoring step checks that 0 of the 18 lie inside an Epēshu tap-fixture view. The nearest, Rābamīth, is about
    440 atlas px from Epēshu.
  - The capture's `city_canvas` descends only into the trio (fact 5), so the reference grows only by data bytes.
- **Anchor 7a and 7.** The workload scales with N:
  - the geometry census is 153 × 3 = 459 rows (405 without the 18), with 153 `budget.json` rows;
  - `plan-shas@7a` holds 153 rows;
  - Anchor 7 hashes 153 × 3 live geometries and runs the deterministic all-towns tap probe over 153 towns;
  - the 12-town frozen tap sample is unchanged in size.

  That is about 13 % more run time. The 18 are villages, the smallest footprint, so the `V_ceiling_phone` risk is low.
  Anchor 9's drawn lane reads the same N.
- **The sim.** No change: census towns stay out of `buildEpeshuMapData` (F24). Of the five renames only Mīth has a sim
  name (S1); Ilongazor, Phumkhar, Neth and Bēgrokh Amar have 0 hits in `index.html` (§1).

### 6.4 The road layer after Anchor 6

R9's layer fetches lazily; A6's `a6-reference.patch` makes the file a boot fetch bound as `TRACED`. Without a switch
the layer would fetch twice, and nothing would score it. So:
- **The switch.** R10 authors `docs/roads/a6-layer.patch` on the tree R9 landed on, because RC0-U2b predates R9's code.
  The patch drops the layer's `getJSON` and fills the layer from `TRACED` on its first `overlayadd`. A6's scope is
  exactly the two patches, applied by `anchor-rings.js --write --include trio`. R10 refreshes `a6-reference.patch`
  onto its own tree, and 6m refreshes both onto the tree it runs on (§6.1), so Filigree 3's later edits of
  `maps-site/index.html` never leave either patch stale.
- **New values, scored in A6-U1:**
  - `roads-check --lazy-probe --phase a6`: `traced_roads_requests_cumulative = [1,1,1,1,1]`, which is exactly one
    traced-roads request per load (the boot one) and 0 more on "whole chart", the Roads card, row off/on and "whole
    chart";
  - rows `[false,false,true,true,false]`, 75 `path.road-traced` drawn from `TRACED`, 0 minor-regions requests, 0 page
    errors;
  - `grep -c "getJSON('data/traced-roads.json')" maps-site/index.html` = 1, with its index before
    `]).then(function(res){` (inside the `Promise.all`);
  - both patches reverse-apply (`patch --dry-run -R -p1`), which proves the lazy fetch hunk is gone.
- **Superseded R9 checks:** the `pre-a6` lazy probe `[0,0,1,1,1]`, and "`getJSON('data/traced-roads.json')` count 1,
  after `]).then(`". A6-U1's entry names both, so a later re-score of R9's accept never runs against an A6 tree.
- **Mobile.** A6's `code+fetch` leaves already count the boot request (+1). The Roads card still moves no first-load
  leaf (fact 17).

## 7. Sequencing against the other tracks

```
G0  now, beside Anchor 1a   RC0-U1 lands (docs/research only). R1-R6 are BUILT in a central scratch copy; nothing in
                            tools/, maps-site/, .claude/ or index.html lands while an anchor run is live.
A1a ✓ + RC0-U2a (same commit: the Roads 0 and Roads 1 lines and edges; Anchor 1b and 3 now held in code)
G1  before the first of     R1-R3 land; then RC0-U2b + RC0-U3 (one commit) → "Roads 0" checked; R4-R6 land (tools,
    A1b's, A2's and A3's    docs/roads, traced-roads.json, manifest) → "Roads 1" checked (Anchor 1b released); then
    accept files            R8 → R9 in one session if R9 is ready. Zero capture_stale: no served anchor unit has a
                            before-capture yet. If R9 is not ready here, it never holds Anchor 2: it moves to G4,
                            and R8 moves with it.
A2, A1b (either order: the Sūs Gimīlīn line holds A2 today, fact 1; A1b waits for Roads 0 and Roads 1)
G2  after A1b ✓, whichever  R7 (scratch copy; record only).
    of A2 and A1b ran first
(Filigree data — Aldorūs sea note, Sūs Gimīlīn summit: they hold A2, A3 and A3c today)
A3 (→ A4 in Window A; A3 waits for Roads 0 and Roads 1)
G3  census gap, before      C1 (built any time after R3), central C2-mobile accept and before-capture, C2, C3:
    A3c's accept files      "Census second pass" checked.
A3c (amended: renames, deletion, 18 added anchors) → A5 (prompt amended by RC0-U2b)
G4  after A5 ✓, before      R8 → R9 (one session) if they missed G1; S1 → S2; Z1; then R10 (a6-layer.patch,
    Filigree 3's slice B    "Traced road network" checked). Outside any Street 3/4 run.
Mobile · Filigree 3 phone slice pass → Filigree 3 (slices B-D refused in code until R10) → W1 week round trip
  → Mobile · Filigree 4 → Filigree 4
Anchor 6m (both patches, copy) → A6 (amended) → Mobile rebase · trio → … → Anchor 9r → Census later · ◉ tier (owner)
  … → Living 0 → Living 1 → Living later · trace the rivers
```

Rule by rule:
- **Anchor.**
  - Nothing lands during an anchor-build or anchor-review run (snapshot scope, fact 9).
  - No roads or census commit (R1-R6, R9, C1, C2, C3, S1, Z1) lands while a mobile-build, mobile-review, Street 3/4/punch,
    Filigree 2/3 or Living 3 run is live: they snapshot the whole tree, `tools/` and `.claude/` included
    (docs/living/README.md:41). The central session checks its open sessions first, as anchor README §6 requires for
    anchor items.
  - A served change (R5, R9, C2, S1) lands only where no served anchor unit holds an authored before-capture of an
    older tree. Otherwise the central session re-takes that capture and re-authors its mobile accept and red record
    (README §7, AN32).
  - R9 sits before the first of A2's and A3's before-captures or after A5, never between them. A5 re-scores the lane's
    accept files on one atlas code base. R9's preflight checks this in code (§3 R9).
  - C2 is the one served change inside the lane: a data change of the same kind as A3c's own, declared the same way.
    Its preflight checks in code that A3 is checked, that A4-U1 passed in Window A, and that no A3c accept or expected
    file exists yet (§4 C2).
  - S1 lands after Anchor 5 (A5 re-scores the A2/A3/A3c accept files against pre-S1 UG3 references); its preflight
    checks `- [x] **Anchor 5 · Registration review**` (§5).
  - RC0-U2a lands in Anchor 1a's check-off commit, because 1a reads `units.json` live. From then on Anchor 1b is held in
    code by the Roads 0 edge until RC0-U2b (after R3, whose `census.json` A1b's census bullet reads) and RC0-U3 have
    landed, and by the Roads 1 edge until R3, R5 and R6 have landed (§6.0). If 1b ran first anyway, the §6.0 fallback
    re-runs A1b-U2 before Anchor 3, held by the re-run title on Anchor 3's `depends_on`.
  - Anchor 3 is held in code by the Roads 0 and Roads 1 edges until R3, R5 and R6 have landed (§6.0). A3-U1's
    preflight also checks `census.json` `rings_sha256` against `rings.json`, and its `inputs` record the three shas.
  - RC0-U2b's edit of `.claude/workflows/anchor-review.js` lands before Anchor 5 and never during an anchor run.
  - **Staleness rule for road and census inputs.** `expected/A1b-U2.json`, `A3-U1.json`, `A3c-U1.json` and
    `A6-U1.json` record the shas of `docs/roads/census.json`, `maps-site/data/traced-roads.json` and
    `tools/roads-to-ways.js` as `inputs`. Any later edit to one of them (an owner answer changing owner or act rows, a
    census fix, a tracer change) re-runs `trace-roads.py all --write` (the census sha is in `_meta.names`, so the road
    file is re-served), re-authors the expected outputs and red records of every unbuilt anchor data unit, and, after
    6m, re-runs 6m. If Anchor 1b has already passed and a unit that reads `anchor-3-rows.json` (A3, A3c) is still
    unbuilt, the central session also inserts an A1b-U2 re-run entry (`rerunEntry`, title
    `rerunTitle('Anchor 1b', <the changing line's title>)`) and adds that title to the `depends_on` of the next
    unbuilt one of Anchor 3 and Anchor 3c, in one commit.
  - Renames happen only inside A3c, the one point after 1a where the town set may change (AN33). That holds for all
    five, the three 2026-12-28 renames included: no earlier unit (R3's re-cut writes only `census.json`, C1/C2 never
    apply `renames`) changes a spelling in `maps-site/**`.
- **Mobile.**
  - Data-only changes (R5, C2, A3c) do not fire the app_sha trigger. The central session sets `ref_stale:true` or
    re-takes the reference (README:756).
  - R9 and S1 fire the automatic rebase of their surface (`mobile-build.js`:596-598).
  - Nothing lands while a mobile atlas unit holds `maps-site/index.html` (mobile README:102). No pane is added (UG7).
  - R5 and C2 set `ref_stale:true` in their own landing commits (central steps); R10 and C3 only confirm it.
  - C2 is scored in the browser like a served unit: its own mobile accept (0 page errors, Epēshu tap fixtures,
    declared leaves) and the `--census-resolve` check (§4).
  - The Roads card line moves no capture leaf (fact 17). The lazy probe scores it on the five profiles in R9, and in A6
    at the `a6` phase.
  - A3c's full towns grow only `city-anchors.json` bytes and the controls list on the mobile side (§6.3).
  - R9 and S1 never land while another track's served unit (the living LRM unit, a mobile atlas or sim unit such as
    "Mobile 9 follow-ups") holds an authored before-capture of an older tree. Otherwise that capture is re-taken under
    its own track's rule and listed in §8.
- **Filigree.**
  - Both items are checked before slice B (R11, S-s10-02).
  - C2 lands before slice B bakes `filigree-labels.json` and `filigree-names.json`; a later census fix re-bakes them
    (S-s10-08). The 18 added anchors land in A3c, before Filigree 3, so slice B bakes them too.
  - **S1 and Z1 before Filigree 3, enforced.** R10 checks "Traced road network" only after S1, S2 and Z1 (§3 R10), and
    `filigree-3-build` refuses slices B-D in code until that title is checked (fact 14). So U10 (slice B) never runs
    before Z1, and no Filigree 3 run past slice A starts before S1.
    - The one bypass is the owner's `overridePrereqs`, slice A only. Then S1 lands between Filigree 3 runs, never during
      one; slice A reads neither the sim nor the gazetteer.
    - `overridePrereqs` must not be used before "Anchor 5 · Registration review" is checked (§1): slice A's ledger
      would make `anchor-drift --hold` hold Anchors 3, 3c and 5, on which C2, S1, SIM, R10 and so slices B-D depend.
      RC0-U3 puts the sentence in the Filigree 3 POLISH body; R10 scores it.
    - Queue position alone is not relied on.
  - **The week card (S-s08-06).** With the Roads card turning the road row on, Filigree's "week" question turns it on
    too. The wrapping restores only the six filigree rows.
    - W1 re-checks it after slice D and before "Mobile · Filigree 4": `roads-check --week-roundtrip`, §5. Anchor 6's
      `depends_on` names the week title (RC0-U2b), so A6, which changes the same road layer, waits for W1 in code.
    - RC0-U3 adds a second "Known, deferred" sub-bullet to Filigree 4: the week question turns on ' ⋯ Roads of the
      chart' by owner answer `roads_card`; W1 re-checks it; it is not a Filigree 4 finding.
    - The U31 acceptance in `sheet-spec.json` (one V7 capture) never scores the round trip, so W1 is the named check.
  - **The Sun Road until Anchor 6.** The default-on ' ⌖ Named ways' Sun Road stays about 31 px off the printed road
    until Anchor 6 rewrites it (owner answers `approach_bearings`, `trio_recut`).
    - RC0-U3 adds a "Known, deferred" sub-bullet saying so to the Filigree 4 item and to Anchor 6.
    - If Filigree 4 still raises it, the central session closes that punch line by pointing to Anchor 6; it is not
      fixed in Filigree.
  - `docs/filigree/**` is never edited.
  - The answer to open item 5 travels in POLISH text.
- **Street.**
  - S1 never lands during a Street 3, Street 4 or Street punch run.
  - Street 3's preflight re-measures `gates/baseline.json` when `index_sha` differs.
  - No road or census change touches `index.html`, apart from S1.
- **Living.**
  - Living 1 needs "Traced road network" checked (`traced_roads_checked`) and "Sim ↔ atlas continuity".
  - L0 is not frozen yet, so nothing is re-taken.
  - The rivers item reads `edges[].pts` and reuses the tracer either by copy into its own tool or by
    `importlib.util.spec_from_file_location('trace_roads', 'tools/trace-roads.py')`. The hyphen rules out a plain
    `import`, and the file keeps its name because every acceptance line cites it.
  - `tools/trace-roads.py` and its requirements are never edited by another item (RC0-U3 text, with a sha-unchanged
    Done-when line). The same line goes on "Mobile later · WebP rasters", which keeps the z4 JPEGs as the tracer's
    input.
  - RC0-U3 writes the same rivers-line text into the staged copy `docs/living/design/polish-entries.md` and re-stamps
    `docs/living/design/DELIVERED.json` for it, so the two copies agree.
- **Sim.** Only S1, after A5. The atlas shows "Mīth Mīrdak" from A3c, and the sim follows in the next gap. The other
  four renames are atlas-only (no sim surface, §1), so they finish at A3c.
- **Releases.** Each landed feature is squash-merged to master, in four cuts:
  1. R1-R6 with RC0;
  2. R9 (its own cut if it lands in G1; otherwise with the G4 cut);
  3. C2 with the census check-off, held until Anchor 3c has landed (C2 adds the Mīth pin under the rejected spelling
     "Mīth Mirdānak", which only A3c renames; the `spellings` answer says "everywhere", so that pin is never published
     alone). Ilongazoro, Phumkha, Netho and Bēgroth Amar are already served under the old spellings today; no cut adds
     a fresh pin for them, and they change in the first cut after A3c;
  4. S1 + S2 + Z1 + R10, with the road check-off.

  Each cut follows CLAUDE.md:
  1. **Integration checks.** The inline-script syntax check prints OK. The browser smoke boots `#s=epeshu` and a
     procedural seed, waits for `ANNALS.ready`, runs `ANNALS.simDays(400)`, and loads the atlas to `ATLAS.ready`. All
     run with 0 console errors, on a spawned server, never port 8544.
  2. **Pages staging smoke under `/annals-kingdom/`.** A copy of the tree is served below an `annals-kingdom/`
     directory on a free port, so every path has the Pages prefix. Checks:
     - `/annals-kingdom/maps-site/` reaches `ATLAS.ready` with 0 page errors;
     - once R9 has landed: the Roads card makes exactly one GET of `/annals-kingdom/maps-site/data/traced-roads.json`,
       status 200 (the relative lazy fetch R9 adds; with `?sw=1` the worker classes it `data`), and there are 0
       requests for `minor-regions.geojson` at boot;
     - before R9 (cut 1, and cut 3 if R9 slips to G4): 0 `traced-roads.json` requests after the Roads card, and 1
       `minor-regions.geojson` request at boot;
     - `/annals-kingdom/#s=epeshu` boots and `simDays(400)` runs clean.

     The same smoke is repeated on the live Pages URL after the merge.
  3. **Version and log.** `VERSION` and `CHANGELOG.md` are bumped on the working branch. Bump the minor for the road
     network's first cut as a feature milestone (0.13.0-alpha.1 after today's 0.12.0-alpha.7); later cuts bump N. The
     CHANGELOG line is player-facing, in the chronicle voice. The cut that first publishes A3c's renames names the five
     printed spellings, and the S1/Z1 cut's line notes that old links to Mīth Mirdānak, Ilongazoro, Phumkha, Netho and
     Bēgroth Amar now open the plain chart.
  4. **Merge.** A squash-merged pull request titled `vX.Y.Z-alpha.N: <summary>`, then `master` merged back into the
     branch with `-s ours`.

## 8. What each change makes stale

| change | lands | mobile | anchor | filigree | street | living | sim fingerprint |
|---|---|---|---|---|---|---|---|
| RC0-U1 lab plan scripts | G0 | none | none | none | none | none | none |
| RC0-U2a hold edges | with A1a's check-off | none | two POLISH lines + four `depends_on` entries; Anchor 1b, 3 (and 4o, 4, 3c, 5 transitively) held in code until Roads 0 and Roads 1 are checked; DELIVERED re-stamp | none (no title contains the finder strings) | none | `living-drift --self-test` | none |
| RC0-U2b/U3 contracts, prompt, POLISH text | G1, after R1-R3 | none | DELIVERED re-stamp (incl. installed `anchor-review.js`); `--staged`, `--plan-preview` re-run; A1b/A3/A3c/A4/A6 accept files authored on the amended contracts; `a6-reference.patch` committed; `probe_registry.extensions.pins`; Anchor 6 `depends_on` += the week title; fallback re-run entry, with its title on Anchor 3's `depends_on`, if A1b ran first | Filigree 4 "Known, deferred" notes (Sun Road; the week question's road row); Filigree 3 body: no `overridePrereqs` before Anchor 5; W1 line queued below Filigree 3 | none | rivers text in POLISH and in `polish-entries.md` (re-stamped); `living-drift --self-test` | none |
| R1-R4, R6 tools, `docs/roads/*` | G1 | none | snapshot scope only (never during a run) | none | none | none | none |
| R5 `traced-roads.json` + manifest | G1 | `ref_stale:true` in R5's own landing commit (central) | no capture leaf (not boot-fetched); capture_stale for an older served before-capture (none in G1); road-data sha (with `roads-to-ways --plan`) now counts for 6m; "Roads 1" checked with R3 and R6, which releases Anchor 3's edge | U09's input exists; R11 still open | none | literal path kept (README:468) | none |
| R7 record | G2 | none | repo `roads.json`, `named-ways.json` unchanged (gated) | none | none | none | none |
| R9 layer, Roads card line, District retired | G1 or G4 | app_sha rebase; declared: layers rows ±1, requests −1, data −(minor-regions request size, 4,312 B today), html Δ ± band; UG9 string with its voice read (R8); the Roads card moves no capture leaf (lazy probe on five profiles instead); any other track's authored before-capture of an older tree (living LRM, a mobile atlas unit) re-taken under its own rule | before A2's and A3's captures or after A5: no capture_stale; plan shas, `atlas_fn_sha`, clock tokens unchanged (gated) | literals at count 1; no pane; before Filigree 3; the week card now turns the road row on (W1) | drift exit 0 | none | none |
| R10 check-off, `a6-layer.patch` | G4, after S1, S2, Z1 | none | A6 eligible once Filigree 4, A5 and W1 are checked; A6 scope gains `a6-layer.patch`; `a6-reference.patch` refreshed onto the R10 tree | R11 roads half met; slices B-D released in code | none | `traced_roads_checked` | none |
| C2 markers, gazetteer | G3 | `ref_stale` in C2's own landing commit; scored by its own mobile accept (0 page errors, Epēshu tap fixtures `wrong_card` 0, declared controls and data leaves) and `--census-resolve`; 16 gazetteer rows change {kind, x, y} by design | A3c accept files authored after (preflight: none exists yet); Window A: after A4-U1 passed; release cut 3 held until A3c | before slice B; S-s10-08 re-bake if later | none | census-pin hold unchanged | none |
| A3c amended | anchor | `ref_stale` (planned); `docs/mobile/controls.json` re-taken (renamed and deleted buttons) and the whole-view tap records rebased; `city-anchors.json` +18 rows and the five spellings in the AN32 data leaves; no sim leaf or fingerprint | town-set@3c N = 153 (23 added = 18 + 5 renamed, 1 removed), plan-shas@3c 153 rows (the five renamed towns re-seeded by name, none in the trio); samples frozen over 153 names; Anchor 7a/7 workloads scale to N = 153 | before Filigree 3 (slice B bakes the 18) | none | none | none |
| S1 + S2 | G4, after A5 ✓ (preflight) | sim app_sha rebase (S2 sets `ref_stale`); B0 epeshu re-pin in the live pins only (captures history untouched); `docs/roads/accept/S2-sim.json` UG3 score; any other track's authored sim before-capture of an older tree re-taken under its own rule | A6's later before-capture covers it | before Filigree 3 | baseline re-measured at Street 3 preflight | none | epeshu strings change, numbers equal; tamar1374 identical |
| Z1 | G4 | none (gazetteer identical) | none | before U10 (enforced by R10) | none | none | none |
| W1 week round trip | after Filigree 3 slice D | none (a check; writes `docs/roads/week-roundtrip.json`) | releases Anchor 6's week edge | S-s08-06 re-checked for the road row; a fail is a punch line above Filigree 4 | none | none | none |
| A6 amended | after Filigree 4 | Mobile rebase line; `code+fetch` leaves; the layer reads `TRACED` (`--lazy-probe --phase a6` [1,1,1,1,1]) | 6m on a copy with both patches, refreshing and committing both; about 71 of 150 non-ruin plan shas; R9's lazy checks superseded; `roads.json` re-written | after Filigree 4 | none | before Living 1 | none |
| later: tile change ("Mobile later · WebP rasters") | owner-gated | its own; z4 JPEGs kept as the tracer's input, tracer and road file sha-unchanged | only if the z4 JPEGs change: `trace-roads --check` fails; after 6m, `prediction_stale` | none | none | rivers item | none |
| later: census.json, traced-roads.json or roads-to-ways.js edit | central | `ref_stale` | §7 staleness rule: `all --write`, unbuilt anchor data units' expected outputs and red records re-authored, an A1b-U2 re-run entry if A1b passed and A3 or A3c is unbuilt, 6m re-run after it ran | none | none | none | none |

## 9. Judgement of the drafts

- **gates (base).** It has the most facts read in the code:
  - the hold by the Filigree data lines;
  - the trio-only `city_canvas`;
  - names kept independent of anchors;
  - the Pillow pin;
  - the sim rename after A5;
  - the named-ways emitter.
- **consumers (grafted).**
  - the per-consumer format contract;
  - `raster_sha256` and the environment exit;
  - the venv outside the repo with `-B`;
  - one independent Node checker with mutants;
  - labels from the digest, not the lab's eye reads;
  - the name-only substitution proof;
  - `city-traits.json` and the ETYM key in the rename;
  - title text matching;
  - `res[14]` kept as `Promise.resolve(null)`;
  - the 1b re-score run in a copy, which stops blocked rather than edit the tool.
- **unblock (grafted).**
  - commit the corrected plan scripts at once (RC0-U1);
  - the PNG round trip for the grey image;
  - the record split (census adds; A3c moves, renames and deletes);
  - exceptions derived from `owner`;
  - R9 never holding Anchor 2.
- **Rejected.**
  - Checking "Traced road network" without the visible layer (unblock): it narrows a USER FLAG item.
  - Moving the boot fetch into the layer before Anchor 6: it costs 37 KB at boot for a layer that is off by default.
  - Asking the owner what the recorded answers already decide (named ways in A6, the fetch drop, the fingerprint
    re-pin).

## 10. Risks

- **Determinism is proven on one venv only.** The pins, the exit-3 guard, `raster_sha256` and R4's lab sha match are
  the canaries. A tile change re-runs the tracer, and also Anchor 6m once it has run.
- **The marker convention is measured, not ruled.** A 1 px slip passes every 3 px bound, so C2 scores ≤ 0.5 px per axis
  against R2's independently derived point. A disagreement with the markers Anchor 3 wrote stops C2 (§1).
- **Anchor 6 grows to about 71 plan shas and `code+fetch`.** Its prediction must run on the copy with both patches, or
  it cannot match.
- **Dense ways.** `buildNamedWays` runs `crSpline(pts,16)` over about 632 Sun Road vertices. Anchor 6 may want a
  no-spline path for dense ways (report only).
- **Old links.** Old `#chart=`/`#place=` links for Mīth Mirdānak, Ilongazoro, Phumkha, Netho and Bēgroth Amar open
  the plain chart. This is decided, scored in Z1 and told to the owner (§1).
- **Census before Anchor 3.** The phase-census claims assume Anchor 3 has moved Paga and Drāmūz, so the census never
  runs before it.
- **Anchor 1b waits for the road data.** The Roads 0 and Roads 1 edges make Anchor 1b, and through it the Epēshu scale
  sheet and the owner's 4o pick, wait for R1-R6 and RC0-U2b. G0 builds them in a scratch copy, so the wait is the landing time only
  (§6.0).
- **Full towns lengthen the drawn lane** by about 13 % (§6.3). The 18 are villages, the smallest footprint.
- **The road layer on a phone after the Roads card** draws 75 SVG paths in the `pWay` pane. The lazy probe scores page
  errors, not frame time; Mobile's own review lanes keep frame-time gates.
- **An early Filigree 3 slice A wedges the lane.** Slice A's ledger makes `anchor-drift --hold` hold Anchors 3, 3c and
  5, on which the road and census check-offs depend. The plan forbids `overridePrereqs` before Anchor 5 is checked
  (§1), writes it into the Filigree 3 body (RC0-U3) and scores it in R10.
- **Unauditable vision claim.** F4 is unauditable; no acceptance rests on it. The recall counters bound only runs of 4
  dots or more.

## 11. Owner answers on the plan (2026-12-27 and 2026-12-28, final; recorded as `answered_2` and `answered_3` in the owner file)

1. **`mith_gloss`: "Town of the artisans".** Mīth Mīrdak keeps the old DM gloss "the town of the artisans" (lex
   *mīth*) under the printed spelling.
   - S1 leaves the sim's `etym` as it is.
   - C2 adds the ETYM key `'mith mirdak'` with that gloss, and Z1 removes the old key and checks the gazetteer row
     carries it.
   - RC0-U3's dm-rulings line records the spelling and the kept gloss. `canon-etym.json`'s medium-confidence "town of
     toil's end" is not adopted. That file is a research record, not served, and is left as it is.
2. **`census_towns`: "Full towns".** The 18 census-added towns get anchors in Anchor 3c (§1, §6.1, §6.3):
   - the census group gains them (`from: null`);
   - A3-U1's tool creates them;
   - A3c's N becomes 153;
   - Anchor 7 draws them with the rest.
3. **`roads_card`: "Yes, turn it on".** R9 adds `layerOn(' ⋯ Roads of the chart')` to `THEMES.roads` (§3).
   - The lazy probe scores the Roads card in R9 (`pre-a6`) and in A6 (`a6`).
   - The mobile accept records that no capture leaf moves.
   - W1 re-checks Filigree's S-s08-06 wrapping for the new row after Filigree 3's slice D.
4. **`spellings_2`: "Follow the print" (2026-12-28, `answered_3`), with the canon ruling `canon_neth`.** Phumkha →
   Phumkhar (r019) and Bēgroth Amar → Bēgrokh Amar (r067) follow the printed atlas (the wiki has neither spelling).
   Netho → Neth (r065) follows canon, not an owner question: the print reads "Neth" with the ring after it (the ring
   was transcribed as an "o", as with Ilongazoro), and the wiki names the seaport Neth that watches the Gates of Neth.
   - The three join the two `spellings` renames in `census.json` `renames` (R3's re-cut, §3) and are applied only by
     Anchor 3c, with the same contract and in the same commit as the other two (§6.1), never early.
   - Nothing in `maps-site/**` or `index.html` changes for them before A3c. They have no sim surface (0 hits in
     `index.html`), no traits row, no ETYM key and no wiki page, so S1, S2, the Mīth gloss and the dm-rulings line stay
     Mīth-only.
   - Counts that follow: `added` at 3c = 23 (18 + 5 renamed), five plans re-seeded by name (none in the trio), Z1's
     old-name grep over six names (20 hits today), the Anchor 5 prompt names all five renames, and the CHANGELOG and Z1
     note name all five old links.

No owner question remains open. One small evidence default is noted for the owner rather than asked: the 18 added
anchors take `kind` 'village' (§1).

## 12. Completeness-critic gaps and where each is closed

| gap | closed by |
|---|---|
| Anchor 1b could start before RC0-U2; no fallback | §6.0: RC0-U2a's Roads 0 edge on Anchor 1b (code-enforced via `--plan-preview`), U2a in 1a's check-off commit; the re-run fallback in RC0-U2b |
| Anchor 3's new prerequisites were POLISH text only | §6.0: the Roads 0 and Roads 1 edges on Anchor 3; Roads 1 is checked only when R3, R5, R6 have landed and pass their checks |
| No road-layer acceptance after Anchor 6 | §6.4: `a6-layer.patch` (R10), `--lazy-probe --phase a6` [1,1,1,1,1], 75 paths from `TRACED`, the `getJSON` position check; R9's two lazy checks named as superseded |
| `anchor-review.js`:80 still keeps Ūmak-nūs-Ion off-dot | §6.2: one-string edit in RC0-U2b with the DELIVERED re-stamp of the installed copy |
| C2 had no browser smoke or mobile scoring | §4: `C2-mobile.json` (0 page errors, Epēshu tap fixtures, declared leaves) and `--census-resolve` for the 16 rows |
| ◉ reveal tier neither answered nor deferred | §1: deferred to "Census later · ◉ majors reveal a tier before lesser towns" below Anchor 9r |
| S1/Z1 before Filigree 3 by queue position only | §1, §7: R10 waits for S1, S2, Z1; `filigree-3-build` refuses slices B-D in code until R10 |
| Renamed deep links | §1: no served alias, with reasons; benign miss scored in Z1; owner told in Z1's note and the CHANGELOG |
| Three more print spellings (owner file `answered_3`, 2026-12-28) | §1 "Three more renames"; §3 R3 re-cut (five `renames`, printed names); §6.1 A3c (five renames, grep over six old names, controls and tap records, plan shas); §6.2 Anchor 5 prompt; §6.3 counts (23 added); §5 Z1 (whole-name once checks, five deep links); §11 item 4 |
| S2's docs/anchor scan lacked the captures/shots exclusion | `units.json` S2 now excludes `docs/anchor/captures/**` and `docs/anchor/shots/**`, as plan §5 does |
| `census.json` rows lacked x, y, kind | §3 R3: `rings[]` rows carry x, y, kind copied from `rings.json`; R3 checks them |
| Release steps lacked VERSION, CHANGELOG and the Pages smoke | §7 Releases |
| Sun Road 31 px off until Anchor 6, unmarked for Filigree 4 | §7 Filigree: "Known, deferred" sub-bullets on Filigree 4 and Anchor 6 (RC0-U3) |
| `trace-roads.py` cannot be imported by name | §7 Living: copy or `importlib.util.spec_from_file_location` |
| No counting rule for the 75 polylines | §3 R2: `className:'road-traced'` paths in the `pWay` pane |
| C1's convention source underspecified | §1: measured per-axis median over matched ○ rows; R2 derives it independently; the A3-marker cross-check |
| The rivers line's staged copy in `polish-entries.md` | §7 Living: RC0-U3 edits both copies and re-stamps the living DELIVERED |
| Gazetteer rows of the 16 not bounded | §4 C2: diff = 18 new rows + 16 rows changed in {kind, x, y}; every other row byte-identical |
| No model voice read for the label or the Sun Road note | §3 R8: UG9 voice reads recorded in `docs/roads/voice.json` |
| Plan review (2026-12-27): the §6.0 fallback waited on itself | §6.0: Roads 0 checked when U2b/U3 land; Anchor 3 held by the re-run title in its `depends_on`; `--plan-preview` acceptance |
| `overridePrereqs` before Anchor 5 wedges the anchor lane | §1, §7 Filigree, §10, R10; RC0-U3 writes the rule into the Filigree 3 body |
| Pin paths differ between `baseline.json` and `final.json`; the current reference is history | §5 S2: per-file JSON paths; `ref_stale` set by S2, the next mobile-build rebase re-takes the reference |
| Lane windows (R9, C2, S1) were written but not checked | §3 R9, §4 C2, §5 S1 preflights in code |
| Window C could rebind `TRACED` to the registration file | §6.1 A4-U1: registration fetch before the road fetch; Window C acceptance |
| `a6-layer.patch` / `a6-reference.patch` could go stale | §6.1/§6.4: R10 refreshes `a6-reference.patch`; 6m refreshes both; A6 preflight applies both forward |
| W1 order not enforced | §5 W1, §6.2: Anchor 6 `depends_on` += the week title; fail line above Anchor 6 once Filigree 4 has a gate |
| The `sun_road` answer had no gate | §3 R6: Cyrikon/Nub-Nefer note, endpoints, all 44 edges covered |
| Census-phase lookups and the convention marker were undefined | §1 marker definition; §3 R2 names by phase, `convention_point`, `--before-root`; §4 C1 stdout/stderr split |
| R6 bytes unspecified | §3 R6: compact `JSON.stringify`, key order, no newline |
| Lazy-probe row toggle and `--name-proof` sequence unspecified | §3 R2: layers-control click with `hasOverlay` assert; mobile-capture.js:1088-1098 sequence and a HEAD pin cross-check |
| A1b could read road data that lands after it | §6.0: Anchor 1b also waits for Roads 1; `expected/A1b-U2.json` records the inputs; A1b-U2 re-run entry in the §7 staleness rule |
| Who applies the A6 patches | §6.1: `anchor-rings.js --write --include trio` applies both; `expected/A6-U1.json` lists the patched file |
| Release smoke assumed R9; cut 3 could publish the rejected spelling | §7 Releases: R9-conditional checks; cut 3 held until A3c |
