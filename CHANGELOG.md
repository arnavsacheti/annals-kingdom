# Changelog

All notable changes to this project are documented here. Versioning follows
[SemVer 2.0.0](https://semver.org/spec/v2.0.0.html); every release is currently
an `-alpha.N` prerelease. See `.claude/CLAUDE.md` for the release workflow.

## [0.12.0-alpha.18] — 2026-12-31
- The atlas no longer shows thin light lines between its tiles when you stop between zoom steps:
  each tile now overlaps its neighbour by a pixel instead of leaving a hairline gap, on desktop and
  phones alike. Measured by the new `tools/atlas-seams.js` (every profile had a seam before, none after).
- The table-map review harness no longer hangs when a timing sweep reaches the map's deepest zoom.

## [0.12.0-alpha.17] — 2026-12-31
- The table map is complete (still opt-in: ❦ The table map in the layers list, or `&filigree=1`).
  Two more sheets join the country, region and valley sheets:
  - the city sheet over Epēshu's painted chart: its built grain and a tone in the print's own
    hue, the garden voids, the ocher main road, its contour hills, street names that appear
    only once you are close, and a seeded fog over the city that changes with the sim day;
  - the stack: six overlays with their own rows in the layers list. ◫ The Elder Chart shows
    the old survey under today's map, with a fade and a side-by-side swipe. ▪ Wells, folds
    and shrines, ◇ Caravan halts and ⟋ Blazed paths each open a card when tapped.
    ⚐ Muster days and ⊘ Shut ways carry the herald's tidings: a sample from the sim at day
    400 until you load your own tidings file or a `notices=` link.
- Two question cards in the contents panel, "Where can we go this week?" and "What is around
  us?", set the map up to answer just that question.
- Links now carry the whole table-map state (its sheet, overlays and tidings), and a
  `sheet=` link holds the DM's chosen sheet in place.
- The sim's chronicle gains a tidings line: load a tidings file and the herald's notices show
  under the chronicle's head.
- Two seeded town places are renamed The Tribute-Yard and The Tribute-Barn.
- With the table map off, the atlas is unchanged and loads none of its files.

## [0.12.0-alpha.16] — 2026-12-31
- The table map arrives on the atlas, as an opt-in layer: switch on ❦ The table map in the
  layers list (it stays off on a fresh load, and links can carry it with `&filigree=1`). Over
  the Leponnia heartland it redraws the chart as a hand-inked survey in sheets that change
  with the zoom (country, region, valley):
  - the ground: hill shading lit from the north-west, contour lines on the valley sheet, the
    pooled coast and the traced rivers;
  - the ink: the coast road in rust, the warded woods as a green wash, homestead dots on the
    valley sheet, and every ridge, knoll and peak with its name and height, placed so that no
    two names overlap. Aldorūs carries the one town shield.
  The 793 names the chart had to invent for unnamed hills, woods and homesteads are composed
  from Patrinaic roots, marked as invented in the gazetteer, and listed for the DM in
  `docs/filigree/names-for-owner.md`. The city and stack sheets (painted-city grain, fog and
  the overlay sheets) follow in later releases.
- With the table map off, the atlas is unchanged and loads none of its files.

## [0.12.0-alpha.15] — 2026-12-31
- The roads of the printed atlas are on the map. A new layer, ⋯ Roads of the chart, draws the
  atlas's dotted roadways (75 traced roads) in their own dotted ink. It is off on a fresh
  load and is fetched only the first time it is shown; the Roads card in the contents panel
  turns it on.
- The ◌ District borders layer is retired, and the atlas no longer downloads its border file
  at start-up (one request fewer). The ◆ Minor Regions layer is unchanged.
- The sim now names the harbour village Mīth Mīrdak, as the printed atlas spells it (still
  'the town of the artisans'). Only the name changes: the generated world is otherwise the same.
- Old links that name the former spellings (Mīth Mirdānak, Ilongazoro, Phumkha, Netho or
  Bēgroth Amar) now open the plain chart instead of a place.
- docs: the Anchor 5 registration review passed; the road network item is closed out, with
  its two patches for Anchor 6 refreshed and verified.

## [0.12.0-alpha.14] — 2026-12-31
- Summarch's painted city chart moves 5 atlas px north so its centre sits inside the printed
  double ring, at the same size. Its river now runs closer to the printed one (about 5.9 px off
  instead of 9.6); its places and deep links move with it. The DM's painted river still takes a
  different course from the print's, and that difference is accepted.

## [0.12.0-alpha.13] — 2026-12-30
- The census towns become full towns (Anchor 3c). The eighteen towns added in the last
  release now open their own generated town when you fly in, like every other atlas town.
  Shengo, Pomos, Ishin, Pish, Ītor Hāspira and Paril move onto their printed rings. Five
  names now follow the printed atlas: Mīth Mīrdak (was Mīth Mirdānak), Ilongazor,
  Phumkhar, Neth and Bēgrokh Amar. The duplicate Ūmak-nūs-Ion marker, which sat on
  Iimak-nūs-Ion's lettering, is gone. The atlas now holds 153 towns.
- docs: Street 1 — street bible (blank-street gate pass).
- docs: Street 2 — street spec (cold-engineer gate pass).
- docs: the Sūs Gimīlīn mountain item is closed out; the drafted road layer (Roads R9) is
  kept as a held patch until the registration review.

## [0.12.0-alpha.12] — 2026-12-30
- Eighteen more towns on the atlas (census second pass). Every town the printed atlas
  draws with a ring but the atlas left unmarked now has a marker on its ring: Ernbury,
  Ūgdon, Herītor, Mūmakon, Tōron, Hauk, Tolēmi, Therel, Nīs, Rhelbe, Guzhub, Tasta,
  Nhandar, Hemer, Krot, Auloron, Mānūs and Rābamīth. Sixteen towns that could be flown to
  but had no marker of their own (among them Sokundo, Kanae, Aldorūs and Rēketis) now have
  one, and each opens its town's card. Drāmūz is marked as a major city, the sixteenth.
  The search index grows from 176 to 194 places.
- New tool `tools/census-rows.js` (`--plan`, `--write`, `--self-test`) writes those rows
  from the traced census.

## [0.12.0-alpha.11] — 2026-12-30
- The two DM city charts are registered on the atlas (Anchor 4). Epēshu's painted chart
  now sits on its printed double ring at 0.60 of its old size, fitted to the printed coast.
  The chart is trimmed to the print's land, and where it was cut away the print's own sea
  colour shows, fading out at the chart's edge, so the seam between chart and atlas no
  longer jumps as you zoom in. Summarch moves onto its ring without changing size. The
  chart, its wash, the place markers, deep links, the zoom cap and the fly-in target all
  read one placement record (`maps-site/data/city-registration.json`), so they can no
  longer disagree. Place markers are now centred on their points.
- New tool `tools/anchor-register.js` (`--write`, `--check`, `--self-test`) writes that
  record from the measured fit.

## [0.12.0-alpha.10] — 2026-12-30
- Towns sit on their printed rings (Anchor 3). On the atlas, 37 towns whose marks had
  drifted onto their name lettering now stand on the ring the print draws for them, so
  zooming in no longer slides a town off its dot. Summarch, with its faction seat, party
  rows and route waypoint, moves onto its ring centre. Hordon gets its own ring instead
  of Maeges', so `#chart=Maeges` opens Maeges' plan again. The Drāmūz marker joins its
  double ring. Penthelon, Kolens and Sjefenhold stay where they are, each with a written
  reason. The gazetteer and offline bundle follow.
- New tool `tools/anchor-rings.js` (`--plan`, `--write`, `--check`, `--self-test`) moves
  anchors to their rings and keeps every other row byte for byte.

## [0.12.0-alpha.9] — 2026-12-29
- The atlas camera stays where you leave it (Anchor 2). Panning away from a city at deep
  zoom no longer zooms the map back out by itself. A fly to a place never goes deeper than
  that place allows. Closing a city's painted chart returns to exactly the view you left.
  Your own touch, scroll or key cancels any arrival still pending, and the city plan you
  are leaving stays in place until a fly lands, so plans no longer swap mid-flight. On
  retina screens the printed atlas stays sharp at every zoom you can reach.
- The contents footer no longer flickers while the italic face loads.
- New measuring tools for the alignment work ahead: `tools/anchor-measure.js` now reads
  the printed atlas itself (its sea and land colours, ring and road windows, and probes of
  how well a city chart sits on the print), and the anchor checks no longer stop one
  build because another is taking screenshots.

## [0.12.0-alpha.8] — 2026-12-28
- Sūs Gimīlīn, Leponnia's greatest mountain, now stands in the Epēshu realm where the
  atlas letters it: a 1,200 m massif with snow on its heights, south of the Aura-Hōth
  hills. Rivers, roads and towns stay where they were, and the dragon still keeps its lair
  on Aura-Hōth. The sim's own peak label gives way to the chart's lettering while the
  painted chart is shown. Procedural seeds are unchanged.
- The atlas spells the mountain Sūs Gimīlīn, as the wiki does.
- New tool `tools/raise-massif.js` bakes the mountain into the heightfield and checks the
  result against pinned pixel hashes (`--check`, `--self-test`).

## [0.12.0-alpha.7] — 2026-12-27
- Desktop and phone fixes from the sim lane review (Mobile 14 fix 1): dragging a desktop
  window refits the scene at once again (the short delay now applies only to phones and
  touch screens); the full chart on a near-square desktop window is back to its full size,
  with the close button kept clear of it; and a phone that reports few CPU cores now starts
  one quality step down instead of being held at low sharpness for the whole session, so
  it climbs back to full sharpness when it keeps up.
- The capture tool now checks that the world stays identical while the sim runs live (as
  loaded, under the phone frame cap, through every quality step and across a hidden tab),
  not only when fast-forwarded.

## [0.12.0-alpha.6] — 2026-12-26
- Night ink for the sim on touch screens (Mobile 13 done): the masthead, ledger and sheets
  take a dark ink that stays readable at the table after dusk, with text contrast of at
  least 4.5:1 in both inks. It follows the device's dark setting until chosen; the button
  reads "Night ink: lit by Tamar's dark hour" / "Day ink", and a choice is kept. The
  painted charts redraw in the chosen ink. The desktop keeps its ledger as it was.

## [0.12.0-alpha.5] — 2026-12-26
- The sim laid out for a phone (Mobile 13, three of its four units): on a portrait phone
  the speed controls sit in a bar along the bottom, within thumb reach, and the masthead
  shrinks; a turned phone gets a compact two-line band. The ledger is a sheet with three
  stops (peek, half, full) drawn up or down by its handle.
- A first-touch card on touch screens, shown once: "One finger turns the sky · two fingers
  walk the land · spread two fingers to come near · touch to look · touch twice to
  journey". The World tab's hint gives the same touch words; the desktop hint is unchanged.
- The two sim lanes are joined: "Keep the realm for the table" and "Keep the chronicle
  lit" stay on screen and within reach in the new sheet, portrait and landscape.

## [0.12.0-alpha.4] — 2026-12-26
- The atlas lane passes its review (Mobile 9): no blocker or major across the whole lane
  (`docs/mobile/reviews/mobile-9.json`); five minor findings are queued as follow-ups.
- The generated city plans read their coastline mask from the same tiles as before the
  tile versioning, so every plan matches its pre-mobile shape; "Keep this chart for the
  table" now also keeps those mask tiles, and the atlas's offline worker finds them under
  either address, so a kept city draws the same plan, sea included, with no network.
- Save-Data's "load tiles when the pan ends" now applies to touch screens only; a desktop
  with the browser's data saver on loads tiles while panning, as before.
- `docs/mobile/final.json` holds the atlas's final reference (marker tiers B/C at zoom
  3.40/4.20 on every profile; the phones' chrome covers 2.6-3.6% of the whole chart).

## [0.12.0-alpha.3] — 2026-12-26
- The sim kept for the table (Mobile 12): the sim has its own offline worker, scoped to the
  sim page alone (network-first page, cache-first `vendor/` and fonts, a kill switch in
  `sw-kill.js`, registered only where it is safe); on a touch screen the ledger's World tab
  offers "Keep the realm for the table" with its size and "Keep the chronicle lit" (holds
  the screen awake while the page is shown). On a turned phone the open ledger stacks above
  the HUD and scrolls, so the new rows stay in reach.
- Rotating or resizing a phone re-sizes the 3D view once, at the device class's pixel
  ratio, after the resize settles; the Charts canvas is capped at twice its size on screen.
- Lane reviews score one combined acceptance built in code (`tools/mobile-combine-accept.js`).

## [0.12.0-alpha.2] — 2026-12-26
- The sim within reach on a phone (Mobile 10): every control is at least 44 px with 13 px
  HUD text, and the page may be zoomed again; "Hide the court" leaves a "Return the court"
  tab that brings it back in one touch, and the full chart has its own close button in the
  window's corner, clear of the painted names. Desktop screenshots unchanged.

## [0.12.0-alpha.1] — 2026-12-26
- The chart comes to the table (the mobile track, first cut): the atlas and the sim are
  measured on two phones, a landscape phone and two desktops by `tools/mobile-capture.js`,
  and every change below landed through the per-unit build loop with the desktop
  screenshots held byte-identical unless a change was declared
- Delivery: `server.js` gzips, answers ETag/304 and HEAD, and sends per-class
  Cache-Control; DEPLOY.md gives the nginx/Caddy blocks (the sim root as an allowlist,
  the worker kill switch, the TILES_V rule); `tools/build-offline-manifest.js`; Pages
  stages `vendor/` and the workers
- The atlas on a phone: Leaflet 1.9.4 and the OFL fonts served from `vendor/`; rasters
  versioned by `?t=TILES_V` so caches keep them; the frame honours notches and dynamic
  viewport height; reveal tiers B/C at zoom 3.40/4.20 on every device; one tap resolver
  with a "which mark?" chooser where marks overlap; 44 px controls and invisible marker
  pads; a one-row header, era/layers/Groups/the Company/journeys gathered into one bottom
  sheet (a side sheet in landscape); The Whole Chart letterboxed to the phone's width;
  720 px plate previews before the full overlays; place cards open as a short peek that
  expands to half or full; long-press names a mark without opening it; search at 16 px
  with 44 px result rows above the keyboard; half-step zoom on touch; Save-Data loads
  tiles only when the map rests
- The atlas kept for the table: an offline worker scoped to the atlas alone (network-first
  pages, cache-first versioned rasters, a "newer chart" prompt, a kill switch), "Keep this
  chart for the table" with its size, and "Keep the chart lit"
- The sim on a phone: three.js r128 and IM Fell English served from `vendor/`; a device
  class chosen once at load (phones draw at 1.6× pixel ratio without antialiasing, capped
  at 30 fps); the quality ladder runs on real frame time and recovers upward;
  `ANNALS.device()`/`ANNALS.deviceReport()`; the sim pauses while its tab is hidden and
  survives a lost WebGL context without regenerating the world
- Queued in POLISH.md with their saved workflows and guides: the table map ("Filigree for
  the Table", density bible done), the street view, the living chart, and the anchoring
  track (why the atlas shifts on zoom, registration of the drawn cities, a drawn vector
  city past the chart's zoom)

## [0.11.0-alpha.1] — 2026-07-18
- The atlas learns night, the road, and the index: a ☾/☀ toggle applies the tuned
  filter-night (straight invert — the hue-rotate recipe turns parchment khaki) with
  a full chrome-dark token palette, honoring prefers-color-scheme and persisting;
  journey mode gains true playback — a traveller marker on a distance-uniform
  path, the dotted route solidifying to bronze behind it, dwell-and-card arrivals
  with aria-live narration, scrubber/speed/step transport bar, reduced-motion
  stepping, and #journey=t deep links; and a generated gazetteer
  (`tools/build-gazetteer.js`, 176 places: name+kind+footprint+wiki+etymology)
  drives search by old-tongue gloss ("moon" finds Tamaron 'moon-town'), surfaces
  index-only places the plates never printed, and puts etymology lines on place
  cards linking into the lexicon
- The atlas opens on a Contents screen — five thematic plates (The Whole Chart ·
  The Realms · Roads & Waters · The Company's Road · The Old Tongue) per the
  two-level atlas pattern; accessibility hardened per the WCAG audit findings
  (named map container, aria-labelled markers answering Enter/Space, 44px touch
  targets, focus rings); any view is shareable via #view=x,y,zoom
- The sim's towns grow along their streets: planParcelsFor cuts street-fronting
  lots at settlement gen (guaranteed spacing, deliberate gaps, growth radiating
  from the market square) and building growth consumes them in order before
  falling back to scatter for the suburbs; hip roofs join the gables across
  house and shop archetypes (gbHipRoof, the prototype's analytic equal-pitch hip)
- Name seams obey the DM's reference grammar (lexicon/PaternicGrammar.pdf, §2.2):
  vowel hiatus resolves by the chart with cascading (Nē+ila → Nēla, Laego+on →
  Laegōn), identical consonants degeminate, nasals before s/z delete with
  compensatory lengthening, and word-initial glide-i is honored (Morzilioph
  stands); -(i)on 'town' simplifies to surface -on (Tamar+on → Tamaron)
- The lexicon page bears the tongue's own name — Peternek Hag, 'Language of the
  Patrin' — and accepts ?q= deep links
- Four prototypes join `prototypes/` as proven groundwork: skeleton-offset
  parcels + straight-skeleton roofs (claim-mask overlap-proofing, roof mix,
  garden gaps); Epēshu raised from its own chart (traced coast/primaries/extent
  with farm masks and an in-page editor — 5,837 parcels, 5,424 roofed buildings
  standing on the canon footprints); route playback; and the four-way night
  treatment comparison whose recommendation shipped
- Five verified research digests land in `docs/research/` (62 adversarially
  confirmed findings; 13 over-absolute claims refuted; open questions recorded) —
  the groundwork the above was built from

## [0.10.0-alpha.1] — 2026-07-16
- The realm learns its own tongue: the DM's Classical Patrinaic dictionary (PolyGlot
  save, 1,365 words) lives in `lexicon/`, extracted by the new zero-dependency
  `tools/pgd2lexicon.js` — including the full etymology web (1,848 internal
  derivations plus 355 external origins naming the family: Proto-Paternic,
  Proto-Patrinaic, Ghahuric, Bibunic, Old Gemenite, Sārmathic, Unknown Substrate)
- Procedural places are named in real Patrinaic: 109 curated roots compose with
  attested affixes (-(g)os/-(n)or 'land', -ban 'stead', -ila diminutive, and the
  DM-attested -(i)on 'town' behind canon Tamaron) and as fused two-root compounds
  on the canon Sokundo model (Gimīldrāg 'star-wolf', Bashazru 'tower-sea') — with
  vowel-hiatus, echo, and gloss-tautology rejection; every minted name keeps its
  meaning, shown in the settlement inspector, and same seed still forges the
  identical world
- The Leponnia realm's groundable names carry canon etymologies (Sokundo
  'white-stone', Tamaron 'moon-town', Pharzeban 'gilt-place', Aldorūs 'the height');
  per DM ruling Mīth Mīrdak is corrected to Mīth Mirdānak 'the town of the
  artisans', and Epēshu stays unglossed as a pre-Patrin substrate name
- The chronicle speaks a restrained old tongue with hover glosses: thar the
  flood-winter, the simūs dark-hour, nāk and laego for war and peace, gurum the
  good death, the mārtum, the tonshar, the hezban
- The maps site gains a Lexicon page: searchable (macron-blind), IPA, expandable
  definitions, clickable etymology cross-references and ancestor-tongue origins
- Linguistic groundwork and DM rulings archived under `lexicon/research/`

## [0.9.12-alpha.1] — 2026-07-13
- Census pins wear the cartographer's own idiom and are visible again: a tan disc
  with black ink border for towns, larger with an inner black dot for ◉ major
  cities; pins grow reactively as the hand draws near and their border turns gold
  under the cursor
- The double-ring census: a ◉ glyph sweep found all fifteen major cities on the
  atlas — ten had no marker at all and now stand (Alensis City, Sepos, Līm Haub,
  Tamaron, Bōlkhar, Gizalīs, Ākat, Kurūgnon, and the Lash-river cities Nub-Nefer
  and Men-Nehet, every name read from the print), and five known capitals snapped
  exactly onto their printed glyphs (Epēshu, Summarch, Penthelon, Hordon, Cyrikon)
- Cartographic key extended per the mapmaker: ◉ double-ring = major city

## [0.9.11-alpha.1] — 2026-07-13
- Every settlement pin now sits on the cartographer's own ring-dot: the whole atlas
  was swept with a matched-glyph detector and all 121 markers audited one-to-one —
  110 verified or snapped exact (35 had drifted 5–69 px in transcription), Hordon's
  double-ring ◉ measured by hand, and five false auto-matches (letter-o's and
  neighbours' dots) caught by eye and rejected
- Census pins no longer double the print: like Epēshu's chart badges, the printed ○
  and name carry the display and the live marker is an invisible halo — hover for
  the bronze ring, tap to open the card; pins clamped to the frame's edge stay visible
- The sweep found the map holds more towns than the census: six printed settlements
  have no marker yet (Parli, Mūmakon, Ilongazoro, Ūgdon, Kroton, Tōron) and Pish's
  label is unfindable at its recorded place — a census second pass is queued

## [0.9.10-alpha.1] — 2026-07-13
- Census pins sit exactly on their ring-dots (per-size icon anchors; the reported
  offset was mostly a stale deploy plus a 4px anchor nit, both gone)
- Places with traveller reviews wear their average in the card's corner — Summarch
  scores an honest 2.3 ★ from those who were imprisoned there
- Cartographic key recorded from the mapmaker: dotted lines are major roadways,
  solid black lines are rivers; the full road-network extraction is the queue's
  top item with the lab groundwork banked

## [0.9.9-alpha.1] — 2026-07-13
- The controls got out of the map's way: the layers panel collapses to its icon
  (hover or tap to open), and the era switcher is now a small chip showing the
  current age that expands only when you want to time-travel

## [0.9.8-alpha.1] — 2026-07-13
- Generated towns gained small institutions worth tapping: springs, wash-stones,
  plague-stones, beacon posts — and every proper town now keeps one weightier
  fixture (a gallows hill, a horse fair, a tithe-barn, a muster ground, or a
  counting-house), all honestly ✶

## [0.9.7-alpha.1] — 2026-07-13
- Penthelon stands on the Five Fingers at last: its anchor (which floated mid-lake at
  the wiki marker's position) snapped to the charted shore, the lake biome landed,
  and the Lakemen shallows carry stilt-piers, moored boats, and fishing-stake rows

## [0.9.6-alpha.1] — 2026-07-13
- Rivers flow through the generated towns that canon gives them: Kolens' river winds
  through its plan under two bridges with the Kolens Connection on the bank, and the
  Tungril passes ruined Ion Ephel on its way to the White Sea — lanes, buildings,
  and rubble all respect the banks by construction

## [0.9.5-alpha.1] — 2026-07-13
- City plans pre-bake during idle as you approach, so the first crossfade never
  stutters on generation; release policy gains the hotfix-vs-squash exception

## [0.9.4-alpha.1] — 2026-07-13
- Generated towns have real streets: a lane-graph pass with T-junctions and two lane
  widths replaces the scattered infill — every building fronts a walkable lane, the
  warren is traceable gate to door; ruins untouched byte-for-byte
- Roads and sea lanes are tappable: wide invisible hit-targets over every line
  (verified: tapping the Sun Road opens its thousand-league card)
- Chart cartouches speak their type: the Seat is a BUILDING PLAN, the Nīmlad diagram
  a COSMOLOGY — nothing calls itself a city that isn't

## [0.9.3-alpha.2] — 2026-07-13
- The Sun Road now follows its canon: Drāmūz to Cyrikon by Lepon, Epēshu, Tamaron,
  and Bōlkhar, hugging the coast (mask-validated through Leponnia) — no more
  mysterious water crossings; its card tells the thousand-league story
- Eight "detail charts" that were just blurry crops of the atlas removed; the five
  genuinely distinct charts (the Seat's building plan, the Nīmlad–Tamar cosmology,
  the Far North and Rhusagos reliefs, the Trogmunder Home Islands) typed properly

## [0.9.3-alpha.1] — 2026-07-13
- The sim's Atlas and Wiki links are now proper buttons in the top bar (bordered
  chips with hover) instead of a text chip camouflaged among the stats; Wiki link
  added (it was missing entirely)

## [0.9.2-alpha.1] — 2026-07-13
- Census completed: the 13 uncertain transcriptions resolved at wider crops — four
  more towns join the atlas (Netho, Nīs Garnata, Ūmak-nūs-Ion, Nhandar Khezīn),
  Clickerhall-by-Goblin-Hole snapped to its true printed dot, and a whole-atlas
  template sweep confirmed no double-ring city glyphs remain undiscovered

## [0.9.1-alpha.1] — 2026-07-13
- Summarch gets its true city plan — "Sun's March" (player-provided, 4245×3951):
  tiled to native for the modal chart, high-res overlay for the meshed descent
  (replacing the sketch), and nine legend POIs detected to exact badge centers —
  The Seat and the Winehall link their wiki chronicles from both card paths

## [0.9.0-alpha.1] — 2026-07-13
- The full settlement census: every named ring-dot on the atlas is now an anchored,
  searchable, descendable place — 167 towns transcribed from the map's own labels
  (diacritics preserved) and integrated with "traced from the atlas" provenance,
  revealed at street-approach zoom under a Lesser Settlements toggle; four existing
  approximate anchors snapped to their true printed dots

## [0.8.6-alpha.1] — 2026-07-13
- Zoom is now continuous — no more half-level jumps: free-form zoom everywhere,
  quarter-step +/− buttons, and the vertical-fill floor sits within 1% of exact

## [0.8.5-alpha.1] — 2026-07-13
- Epēshu's chart badges no longer double: POI coordinates now sit exactly on the
  cartographer's printed circles (detected + hand-measured), and the live markers
  render as invisible halos that reveal on hover — the print carries the numbers,
  the halo carries the interaction

## [0.8.4-alpha.1] — 2026-07-13
- The towns stop being interchangeable: biome-aware plans (frost-pale Sjefenhold,
  arid Hordon per canon's own "semi-arid island", wooded Leponnian coasts), decay
  states (fourteen lesser imperial towns render faded — gap-toothed blocks, breached
  walls — under the post-Sack decline, honestly ✶-flagged), hinterland market roads
  leaning toward Epēshu, and race-informed architecture: Lakemen stilt-wharves at
  Penthelon, goblin-and-dwarf burrow-holds at Clickerhall, Hord longhouse ruins at
  Sjefenhold, a Trogmunder quarter in Drāmūz
- Three new canon anchors join the meshed world: Hordon (Epēshu's gulf rival),
  Clickerhall-by-Goblin-Hole, and abandoned Ion Ephel at the Tungril's mouth

## [0.8.3-alpha.1] — 2026-07-13
- Routes and plans now line up: generated towns open their gates on the true
  bearings of arriving roads and routes, harbor quays bias toward their sea lanes
  (the atlas mask still decides where water is), and way-styled stubs persist into
  street tier so the world road visibly arrives at the gate; cities untouched by
  any line render bit-identically to before

## [0.8.2-alpha.1] — 2026-07-13
- Generated city plans now meld with the atlas: coastlines derived from the actual
  map pixels beneath each footprint (printed labels filtered out; quays ray-cast onto
  the true waterline), a parchment wash quiets the magnified ink under every plan
  (real charts included), and a seeded irregular vignette dissolves the plan edges —
  no more floating squares
- Mobile emulation sweep: atlas verified at five form factors (320px–iPad, portrait
  and landscape, DPR 2–3) with zero overflow and correct panel modes; two nits queued

## [0.8.1-alpha.1] — 2026-07-13
- Every canon point is now visible: off-chart markers (Far North, Fell Mountains,
  Hoarland, Moonless Lands) pin to the map's edge with a direction chevron and
  "beyond the charted north/west" honesty in tooltip and card; the journey
  fly-through lands every waypoint fully inside the locked viewport
- Fixed a latent Catmull-Rom denominator bug that flung the final sub-segment of
  every route/lane leg tens of thousands of pixels off-canvas
- Scrubbed editor annotations that had leaked into two waypoint notes

## [0.8.0-alpha.1] — 2026-07-13
- The meshed world: one continuous zoom from continent to alleyway — the atlas fades
  beneath you into real city plans (Epēshu with its 19 legend POIs, the Summarch
  sketch) or seeded canon-informed generated plans for every other anchored town
  (walls, gates, quays on true coastal bearings, ruin mode for Lepon), with dynamic
  zoom depth, an "uncharted at this scale" treatment in open country, and honest
  provenance everywhere: ⚜ archives / ⌖ traced / ✶ conjecture
- Ways & Waters: four sea lanes with cog glyphs, the Road that Walks with the Sun and
  the East-West Road as traced highways, seven Leponnian district borders (dotted,
  off by default), all fading out on descent
- Mac trackpad on the atlas: two-finger scroll pans, pinch and mouse wheels zoom
  (mirrors the sim); host-aware Sim link (works on Pages/localhost)
- Player canon: Sjefenhold (Frösted's ruined home village) and Kolens in Diapremon
  with the Kolens Connection drawn into its generated plan; Frösted's card carries
  the public arc of his backstory
- Fixes from review: deep-link zoom stall (Leaflet animation stranding), Gulf
  Crossing lane rerouted off the Mīth Mīrdak landmass, Ways master-toggle symmetry,
  Drāmūz provenance mislabel, retina chart tiles at max zoom

## [0.7.1-alpha.3] — 2026-07-13
- Mac trackpad gestures in the sim now follow the Apple/Google Maps convention:
  two-finger scroll PANS (pan previously had no gesture — only right-drag);
  pinch and real mouse wheels zoom toward the cursor (delta heuristic)
- Atlas gets the mirror treatment in the next site build

## [0.7.1-alpha.2] — 2026-07-13
- Sim ↔ atlas cross-links: an "⚘ Atlas" chip in the sim's top bar (host-aware:
  relative on Pages/localhost, subdomain in production); the atlas's Sim link
  gains the same host-awareness in the next site build

## [0.7.1-alpha.1] — 2026-07-13
- GitHub Pages deployment: every push to master publishes the sim at
  arnavsacheti.github.io/annals-kingdom/ and the atlas at /maps-site/ —
  zero-cost demo hosting (public repo), no DDNS required for feedback rounds

## [0.7.0-alpha.1] — 2026-07-12
- Detail charts from the wiki's MapArt: 15 locations open an in-depth chart from
  their place card (Epēshu's 3914×4200 city plan tiled to native zoom; the Seat,
  Summarch sketch, Rhusagos, Relkor, and more as fitted overlays), with a
  "Back to the Wide World" control that restores the exact prior view and era,
  and #chart= deep links
- Epēshu's chart carries 19 interactive POIs matching the map's printed legend
  (temples, Forum, Māmban, Relkhonak, amphitheatre, Black Barghest Inn…), each
  opening a canon description card
- 28 LocationArt illustrations as place/realm card header plates
- Fix: chart tiles blanking at max zoom on retina displays

## [0.6.1-alpha.2] — 2026-07-12
- Fix: bottom-left dock (Company strip, Groups button, scale bar) no longer hides
  behind the open side panel — it shifts clear on desktop, and yields to the
  bottom sheet on mobile

## [0.6.1-alpha.1] — 2026-07-12
- Deep-zoom quality: z5 tile level rebuilt with unsharp masking (linework and
  lettering crisp at max zoom, no halos) and extended to the Imperial and
  War-of-the-Patrons era maps — switching ages at full depth no longer blurs

## [0.6.0-alpha.1] — 2026-07-12
- The Company: character cards (grounded bios, fly-able road beats, gear, review
  dispatches), hometown POIs, conjectural origin trails, company strip — each
  toggleable; deep links (#company=…)
- Groups & Powers: nine factions with alignments, seat badges, member cross-links
  (the Eshbrīn, Orondēs, and Lektān of Epēshu; the Allhammers, Ninth House,
  the Cloister, Pebros's Army, the Senate, the Māgosh)
- Viewport locked vertical-fill with free side-scroll (Google-Maps feel); party
  route redrawn as centripetal Catmull-Rom curves through geographic via points
- The sim's Epēshu is now the canon city: nine district labels (Wood Quay,
  Whitestreet, the Marble Quarter…), the Blue Temple of Thobrauk, Bangeph Rock
  raised offshore, Mount Mastery and the Fairy Arch, Pebros's camp at Lepon with
  its chronicle line, ruler = Surīhurūk Hethel of the Mālaz (republic title
  threaded through chip/chronicle/inspector), &goto= deep links
- Canon-name hygiene: Selwin and Pebros removed from the random name pool
  (in-place swap, RNG draw order preserved)

## [0.5.0-alpha.1] — 2026-07-12
- Atlas UX overhaul: side-panel place cards with full wiki lore (popups retired),
  era base layers (Modern / War of the Patrons / Imperial), realm hover cartouches,
  fit-relative zoom-tier reveal, "Follow the journey" fly-through, Cyrikon-miles
  scale bar, cover-fit viewport with resize handling, retina tiles (z5 crisp),
  deep links (#place=…)
- server.js resolves directory paths (serves /maps-site/ alongside the sim)

## [0.4.0-alpha.1] — 2026-07-12
- New `maps-site/`: the interactive atlas for maps.princexizor.ddns.net — Leaflet over
  a tiled PatrinorModern (z0–4), wiki markers with lore popups and read-more links,
  realm-boundary polygons extracted from the atlas tints (all 8 legend realms), the
  party's 12-waypoint route with session notes, diacritic-folding search, and 16
  Traveller's Reviews grounded in the session logs (lore-reviewed and corrected)
- `DEPLOY.md`: nginx/Caddy blocks for sim. and maps. subdomains
- README rewritten for the campaign fork (upstream credit retained)

## [0.3.0-alpha.1] — 2026-07-12
- World enlarged 6 km → 9 km (N=768, CELL unchanged) with a whole-realm zoom ceiling
  (alt 11 km), altitude-scaled fog, and content density scaled to the larger land
- Town generator: wall circuits with road-aligned gates and towers (capital + towns,
  and mid-sim when a town crosses 650 souls, with a chronicle line), districts
  (temple precinct, market ward, dockside warehouses, smith row, granary edge),
  per-settlement patron Kembar, temple-towers
- Minimap (camera wedge, live markers) + full-screen world map on `M` with
  click-to-travel, canvas-rendered from world data
- Calendar switched to campaign reckoning: sim Year 1 = 1374 A.B. (After the Binding)
- Epēshu realm rebuilt from the campaign atlas `PatrinorModern.png` (source of truth):
  true Leponnian coastline decoded from an embedded 768² heightfield, 19 mapped
  settlements at atlas positions, Lepon the Old as eternal ruins, Aura-Hōth highlands,
  and the atlas art itself as a crossfade layer in the M-map

## [0.2.0-alpha.1] — 2026-07-12
- Nīmlad campaign reskin: Paternic naming, Kembar pantheon in fates/omens,
  bronze-age goods, chronicle prose in campaign voice
- Cosmology: gas giant Tamar rendered in the sky shader + daily dark-hour eclipse
- Custom Map Mode (`window.CUSTOM_MAP_DATA` / `CUSTOM_MAP_LOCK`) ported to the 3D
  renderer (heightmap, settlements, house names), with World-tab UI
- Epēshu set as the default realm (synthetic first-pass coastline)

## [0.1.0] — 2026-07-11
- Base single-file sim (fork point from upstream `emollick/annals-kingdom`)
