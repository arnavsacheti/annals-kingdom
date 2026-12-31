# Filigree 4 review, cycle 1: punch list (preview)

Date: 2026-12-31 · cycle 1 · preview run: findings only, and nothing outside `docs/filigree/preview/` is written; a preview run's gate pass is forced false.

No cycle 0 punch list exists at `docs/filigree/punch-list.json`, so every item below is new (no prior id or prior lens).

22 items: 1 blocker, 11 major, 10 minor, 0 nit. The same items, with every field, are in `docs/filigree/preview/punch-list.json`.

## Punch list

Ranked by brief check, in the brief's order, then by severity (blocker, major, minor, nit). The rank number runs across the whole list; checks with no surviving item say so.

### Density vs plate one

No items.

### City vs Azlen

#### Major

##### 1. P1-02 · major · lens F02

**Whitestreet is lettered in the open sea at V6: the quarter name floats over flat water above a bare islet, so it reads as the islet's name or a stray UI tag, day and night. Its chart point (3) lies outside the registered chart clip, so no quarter is drawn under it. The same cut leaves only 16% of the Māmban void's ring on drawn chart, although V6 still counts it as one of its two park voids**

- **Id:** P1-02
- **Severity:** major
- **Location:** view V6 · file `maps-site/data/filigree-city.json` · pattern `"name": "Whitestreet"`
- **Evidence (shot):** `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#300,540,200,130`
- **Fix:** Have tools/filigree-labels.js (and filigree-check.js) test every city name's chart point against the chart's clip in city-registration.json and refuse a point on clipped-away ground. For Whitestreet, add a letter point in filigree-city.json on the nearest drawn built ground south of Wood Quay (the halo and the chart point stay put) and re-bake; if none reads true, do not letter it and amend sheet-spec 8.6. Count a park void only when most of its ring survives the clip, and note the clipped Māmban in the spec. Do not change the registration clip here.
- **Unit hint:** U21
- **Done when:** the shot check `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#300,540,200,130` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 2. P1-03 · major · lens F02

**Fog at V6 reads as raster geometry, not weather: at night a hard-edged rectangle (left edge x about 236, top y about 114; red channel steps from about 162 to 181, where the sparse shot is flat at 176) appears because the fill switches from the night to the day step on the city's bounding box; the ink knockouts also show as stair-stepped diamonds and squares over the water (2 raster px per atlas px is about 13 css px per texel here)**

- **Id:** P1-03
- **Severity:** major
- **Location:** view V6 · file `maps-site/index.html` · pattern `cc=over&&ib?cd:cn`
- **Evidence (shot):** `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-night-dpr1.jpg#190,80,240,440`
- **Fix:** In filFog, choose the day or night fill from the chart's real coverage (an alpha mask sampled beside filFogInk), not from inBox, and blend the two over a soft edge of several atlas px. Soften the knockout mask (blur the grown ink to a graded alpha, still 0 on the ink itself) so the holes have pooled, round edges instead of texel steps.
- **Unit hint:** U22
- **Done when:** the shot check `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-night-dpr1.jpg#190,80,240,440` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 3. P1-04 · major · lens F02

**Texture wins over type at V6: the quarter names (Marble Quarter, Outwall, Wood Quay, Eelwynd, Kohabron) are thin 13 px ink set straight on the dense built grain, where about 40% of the ground pixels in each name box are under 4.5:1 against the label ink, so they sink into the hatching and cannot be read across a table (day dpr1; the sparse shot gives the same ground). Spec 8.6 asks for legibility from placement off ink or a knockout; these names get neither over the grain**

- **Id:** P1-04
- **Severity:** major
- **Location:** view V6 · file `maps-site/index.html` · pattern `city names (U21, S-s03-11..15)`
- **Evidence (shot):** `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#440,345,250,100`
- **Fix:** Thin the paint under each arrived city name, without a text halo or stroke: a feathered patch of the chart's own open-ground cream (name box + about 4 CSS px, soft edge, alpha about 0.65) on a normal-blend canvas above pCity and pFilCity and below the fog and names, redrawn from filNameBoxes() on the settled zoom; keep badges clear. In the label bake's city pass also prefer the anchor whose box covers the least built ink. Record the city-sheet ground patch in sheet-spec 8.6.
- **Unit hint:** U21
- **Done when:** the shot check `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#440,345,250,100` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 4. P1-05 · major · lens F02

**City contour hills read as a ruled line-graph overlay, not contour hair: at V6 (z 8.69, 25.8 css px per atlas px) dark 1 and 1.6 px polylines with straight chords (median about 80 px, longest about 350 px) and hard kinks run across the whole built grain, the arterial and the fields, and are the strongest lines in the painted city, day and night (absent in the sparse shot)**

- **Id:** P1-05
- **Severity:** major
- **Location:** view V6 · file `maps-site/index.html` · pattern `function filHills(g,c,j)`
- **Evidence (shot):** `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#450,140,540,440`
- **Fix:** Draw the runs as curves at draw time, not lineTo chords: one shared path helper for filHills and filHair (quadraticCurveTo through segment midpoints, or a Catmull-Rom spline), kept inside the same clip. Inside a painted footprint on the city sheet, also lower the stroke alpha (about 0.45 hair, 0.6 index) so the hills sit under the grain as hair; note that alpha in the spec's /relief. Do not hand-edit filigree-contours.json.
- **Unit hint:** U20
- **Done when:** the shot check `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-day-dpr1.jpg#450,140,540,440` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Stack pull

#### Minor

##### 5. P1-13 · minor · lens F03

**Stack metrics are taken at V1 (z 3.375), where the Elder Chart draws nothing, so its pull is never measured**

- **Id:** P1-13
- **Severity:** minor
- **Location:** view V1 · file `tools/filigree-capture.js` · pattern `tiles + stack: one page loaded with the switch off`
- **Evidence (cmd):**

  ```
  grep -n -A1 'tiles + stack: one page' tools/filigree-capture.js; grep -n -A7 '"V1"' docs/filigree/gates/views.json; grep -n 'const tiles = {}' -A8 tools/filigree-capture.js; grep -n '`old_survey` (the Elder Chart.s tiles)' docs/filigree/sheet-spec.md
  ```

- **Fix:** Run the tiles/stack pass at a region view (V2, z 5.1) instead of views[0]; V1 is below the Elder Chart's z 3.4 entry, so no Elder tile is added there. Then base_requests, node identity and the hash round-trip cover a drawn Elder Chart. Also set compare and a non-default era before the round-trip, and switch each row off again as well as on. Manual runs at z 5.1 and 7 round-tripped, so this is a hole in the evidence, not a seen map fault.
- **Unit hint:** tools/filigree-capture.js
- **Done when:** the cmd check `` grep -n -A1 'tiles + stack: one page' tools/filigree-capture.js; grep -n -A7 '"V1"' docs/filigree/gates/views.json; grep -n 'const tiles = {}' -A8 tools/filigree-capture.js; grep -n '`old_survey` (the Elder Chart.s tiles)' docs/filigree/sheet-spec.md `` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 6. P1-14 · minor · lens F03

**Side by side: zooming out past z 3.4 blanks the chart left of the divider until the gesture ends**

- **Id:** P1-14
- **Severity:** minor
- **Location:** view V2 · file `maps-site/index.html` · pattern `function filElderClip`
- **Evidence (anchor):** `maps-site/index.html:var E=FIL.eld, c=FIL.st.compare, on=FIL.on&&c!=null&&filElderOn()&&!CHART.on`
- **Fix:** filElderOp sets the Elder tiles to opacity 0 below FIL_RANK_Z[2] on the live zoom, but filElderClip still clips curBase to the right of the divider while the layer is on the map (it is removed only at zoomend). Add map.getZoom()>=FIL_RANK_Z[2]-1e-9 to the 'on' condition in filElderClip (the same guard filLiveOp uses), so the live base covers the whole width below the Elder Chart's entry. Seen in a browser run: #view=1448.6,1527.5,5.10&filigree=1&layers=old_survey,t&compare=0.5, with the live zoom moved to 3.2 as a pinch does: the Elder layer was at opacity 0, the live base was still clipped at x=640, and the left half showed no base tiles.
- **Unit hint:** U26 (maps-site/index.html)
- **Done when:** the anchor check `maps-site/index.html:var E=FIL.eld, c=FIL.st.compare, on=FIL.on&&c!=null&&filElderOn()&&!CHART.on` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Every name read aloud

No items.

### Where the build flinched

#### Minor

##### 7. P1-15 · minor · lens F05

**Past z 8 near Epēshu the valley ground outside the footprint loses its homestead, path, halt and cover: city-sheet refusals are applied to the whole view instead of only inside the footprint**

- **Id:** P1-15
- **Severity:** minor
- **Location:** view PC1 · hex 37,44 · file `maps-site/index.html` · pattern `var FIL_PAST_OPEN=`
- **Evidence (cmd):**

  ```
  python3 -c "import json;p=json.load(open('docs/filigree/preview/review-c1/probes/metrics.json'))['views'];[print(v,[l['text'] for l in p[v]['dense']['labels'] if l['class']=='homestead' and l['text']=='Pontorban'],{k:p[v]['dense']['counts'][k] for k in ('homestead','blazed_path','caravan_halt','cover_wash')}) for v in ('PV4','PC1')]"
  ```

- **Fix:** Keep the city sheet's refusals inside the footprint, as S-s01-02 and S-s01-14 require. In filSettle, delete FIL_PAST_OPEN and filPast; homestead, cover_wash and reserve_wash already stay out of the footprint because of how they are placed (S-s01-09), and the shield already has its own filSheetAt(...)==='city' test. In the block that wraps the on() of 'structures','caravan_halts','blazed_paths' and caps it at Z_OPEN_MAX, drop the cap and leave each item's own out() (filSheetAt(x,y,z)==='city') to remove items. Then PC1 (z 8.69) keeps Pontorban (1206.35,1439.48), Khor Shrine-path (1206.5,1438.5), halt H2 Laego Ford (1222.75,1452.6) and the cover of hexes 37,44, 37,45 and 38,45. All of these lie outside Epēshu's cityBox (x 1211.9-1260.3, y 1389-1441) and its radius-26 disc, and PV4 (z 7) draws them.
- **Unit hint:** U05
- **Done when:** the cmd check `python3 -c "import json;p=json.load(open('docs/filigree/preview/review-c1/probes/metrics.json'))['views'];[print(v,[l['text'] for l in p[v]['dense']['labels'] if l['class']=='homestead' and l['text']=='Pontorban'],{k:p[v]['dense']['counts'][k] for k in ('homestead','blazed_path','caravan_halt','cover_wash')}) for v in ('PV4','PC1')]"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Canon and voice

#### Blocker

##### 8. P1-01 · blocker · lens F06

**An invented 14 m knoll is named Mārosh Aegus, the canon Mountain Wall, and 104 more knolls are titled Mārosh ('mountain range')**

- **Id:** P1-01
- **Severity:** blocker
- **Location:** hex 33,45 · file `tools/mint-names.js` · pattern `case 'landform_name'`
- **Evidence (cmd):**

  ```
  grep -n 'Mārosh Aegus' docs/filigree/names-for-owner.md; grep -o '.\{60\}Mārosh Aegus.\{120\}' maps-site/data/wiki-places.json; python3 -I -c 'import json;print(sum(n["name"].startswith("Mārosh ") for n in json.load(open("maps-site/data/filigree-names.json"))["names"]))'
  ```

- **Fix:** In tools/mint-names.js drop the 'Mārosh ' head for landform_name, since the wiki gives mārosh as 'mountain range', not a single knoll. Also add the wiki's Other Names aliases (wiki-places.json) to blocklist(), which now adds only page titles, so no minted name equals a canon one. Then re-mint, rebuild the gazetteer and re-bake the labels. Do not edit index.html's sim name generator.
- **Unit hint:** tools/mint-names.js
- **Done when:** the cmd check `grep -n 'Mārosh Aegus' docs/filigree/names-for-owner.md; grep -o '.\{60\}Mārosh Aegus.\{120\}' maps-site/data/wiki-places.json; python3 -I -c 'import json;print(sum(n["name"].startswith("Mārosh ") for n in json.load(open("maps-site/data/filigree-names.json"))["names"]))'` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

#### Minor

##### 9. P1-16 · minor · lens F06

**Minted names built on the roots Path (honey) and Bash (tower) read as plain English: the map letters a knoll 'Old Path', and 'High Bash', 'Path Drove', 'Path Cairn-way' are minted**

- **Id:** P1-16
- **Severity:** minor
- **Location:** hex 33,50 · file `tools/mint-names.js` · pattern `const VETO = [`
- **Evidence (cmd):**

  ```
  python3 -I -c "import json;d=json.load(open('maps-site/data/filigree-names.json'));print([(n['name'],n['gloss'],n['cell']) for n in d['names'] if {'Path','Bash'}&set(n['name'].split())]);print([l['text'] for l in json.load(open('maps-site/data/filigree-labels.json'))['labels'] if l['text'] in ('Old Path','High Bash')])"
  ```

- **Fix:** In tools/mint-names.js, stop roots that are ordinary English words (at least 'Path' and 'Bash') standing alone beside an English generic, using a generator-level homograph exclusion or VETO {root:'Path'} and {root:'Bash'} entries. Then re-run mint-names, build-gazetteer and the label bake. Do not edit the JSON by hand.
- **Unit hint:** tools/mint-names.js
- **Done when:** the cmd check `python3 -I -c "import json;d=json.load(open('maps-site/data/filigree-names.json'));print([(n['name'],n['gloss'],n['cell']) for n in d['names'] if {'Path','Bash'}&set(n['name'].split())]);print([l['text'] for l in json.load(open('maps-site/data/filigree-labels.json'))['labels'] if l['text'] in ('Old Path','High Bash')])"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Determinism

No items.

### Accessibility and phone ("cramped")

#### Major

##### 10. P1-06 · major · lens F08

**Phone city sheet: district names sit straight on the dark built grain (ink about 2.8:1 on #95594f) and cannot be read**

- **Id:** P1-06
- **Severity:** major
- **Location:** view V6 · file `maps-site/index.html` · pattern `function filBaked`
- **Evidence (shot):** `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-phone-390x664.jpg#0,800,730,280`
- **Fix:** The spec (section 11, FM11) wants every name over a drawn chart at 4.5:1 or more, but the contrast reject counts only chart wood and grey, and built_grain is in /spacing/masking/never. Under city-sheet name boxes (pad 2 px, 2 px soft edge) lower or erase built_grain in the grain layer's own drawing, as city_tone is lowered; amend the masking lists in sheet-spec.md/json to match. No halo. Re-check 'Marble Quarter', 'Outwall', 'Wood Quay' and 'Eelwynd' at 390x664.
- **Unit hint:** maps-site/index.html (city grain layer knockout, filKnock*); docs/filigree/sheet-spec /spacing/masking
- **Done when:** the shot check `/tmp/claude-0/s/848456082722/scratchpad/wt-f4/docs/filigree/preview/review-c1/shots/V6-dense-phone-390x664.jpg#0,800,730,280` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

#### Minor

##### 11. P1-17 · minor · lens F08

**Elder Chart mix slider is only 16 px tall on a coarse pointer (44 px touch target unmet)**

- **Id:** P1-17
- **Severity:** minor
- **Location:** file `maps-site/index.html` · pattern `.fil-rows .fil-eld input[type=range]{`
- **Evidence (anchor):** `maps-site/index.html:.fil-rows .fil-eld input[type=range]{flex:1 1 auto;min-width:72px;margin:0;accent-color:var(--rust);}`
- **Fix:** Measured with the table drawer open and The Elder Chart checked, on a touch context: input[type=range] is 128x16 CSS px at 390x664 and 135x16 at 844x340, while every other row and button there is 44 px tall. The 44 px label round it does not move the slider when tapped above or below the track. Add, under @media (pointer:coarse), .fil-rows .fil-eld input[type=range]{height:44px} (as #jbar-scrub has) and re-measure both viewports.
- **Unit hint:** maps-site/index.html (Elder Chart row CSS)
- **Done when:** the anchor check `maps-site/index.html:.fil-rows .fil-eld input[type=range]{flex:1 1 auto;min-width:72px;margin:0;accent-color:var(--rust);}` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 12. P1-18 · minor · lens F08

**Filigree glyphs take keyboard focus as buttons, but Enter and Space do nothing**

- **Id:** P1-18
- **Severity:** minor
- **Location:** view V3 · file `maps-site/index.html` · pattern `var m=L.marker(px(r.x,r.y),{icon:filGlyph(kind),pane:g.key,keyboard:true});`
- **Evidence (anchor):** `maps-site/index.html:var m=L.marker(px(r.x,r.y),{icon:filGlyph(kind),pane:g.key,keyboard:true});`
- **Fix:** Measured at 1280x800 on #view=1440,1520,7&filigree=1: 15 filigree glyphs (folds, shrines, ruined tower and so on) are role=button, tabindex 0 and named, but Enter or Space on a focused fold leaves #panel aria-hidden=true. The shipped settlement marker 'Aldorūs' opens its card with the same keys, because Leaflet 1.9 acts on Enter only for popup-bound markers and the atlas adds its own keydown handler (pattern: mk.on('keydown'). The filigree markers bind 'click' only. Add the same keydown handler (Enter or Space, preventDefault, call open) in filOvMark and in filTideSign (same construction, read from code, not measured). Give it no effect while the glyph is faded to half or under, as for taps.
- **Unit hint:** maps-site/index.html (filOvMark U30, filTideSign)
- **Done when:** the anchor check `maps-site/index.html:var m=L.marker(px(r.x,r.y),{icon:filGlyph(kind),pane:g.key,keyboard:true});` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Performance

#### Major

##### 13. P1-07 · major · lens F09

**Table map misses the gesture frame cap: frame p95 183.3 ms against 33.3 (toggle off 50), 467 Long Animation Frames against 59; settle LoAF p95 192.3 ms against 100. The full-window wash canvases (1600x1600, stretched to 6400x6400 CSS px at z 7) are the main cost: hiding only them at V3 took frame p95 from 233-250 to 50-66 ms in two headless runs**

- **Id:** P1-07
- **Severity:** major
- **Location:** view V3 · file `maps-site/index.html` · pattern `function filWash(o){`
- **Evidence (metric):** `loaf.by_mode.dense.frame_p95_ms`
- **Fix:** In filWash (cover, shade, light, reserve and water washes) do not keep one canvas over the whole window in the page: at each settle show only the view plus its quarter-screen margin, either by cropping the drawn canvas to that box and resetting the overlay bounds or by laying it as per-tile canvases and removing those outside the margin. No work in the zoom frame. Then re-time against toggle off, since about 17-33 ms of excess remained with the canvases hidden
- **Unit hint:** maps-site/index.html (filWash, sheet engine)
- **Done when:** the metric check `loaf.by_mode.dense.frame_p95_ms` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 14. P1-08 · major · lens F09

**Sheet entry byte cap is broken many times over: the toggle adds 849,074 bytes on entering the region sheet (V2) and 1,446,554 on the valley sheet (V3, V5) against 153,600 per sheet entry on phone_portrait (captured at desktop dpr1; the smallest 1x valley set of mask, relief, cover and contours is still 741,290 bytes gzipped), and filigree-contours.json is 929,079 bytes with no small first step against 512,000**

- **Id:** P1-08
- **Severity:** major
- **Location:** view V3 · file `maps-site/index.html` · pattern `var FIL_DATA='data/filigree-', FIL_HEX=32,`
- **Evidence (cmd):**

  ```
  python3 -I -c "import json,gzip;n=json.load(open('docs/filigree/preview/review-c1/metrics.json'))['net']['views'];print({v:x['dense']['bytes']-x['sparse']['bytes'] for v,x in n.items()});print({f:(len(open('maps-site/data/filigree-'+f,'rb').read()),len(gzip.compress(open('maps-site/data/filigree-'+f,'rb').read(),9))) for f in ['mask-1x.png','relief.png','cover-1x.png','contours.json']})"
  ```

- **Fix:** In the bake tools, cut the paint rasters and contour hair into per-window chunks (or a coarse first step followed by the rest) so a sheet entry fetches only the view plus its quarter-screen margin within 153,600 bytes, and no single file over 512,000 bytes loads without a small first step; quantize the weight PNGs and delta-encode contour points. Then have the capture record the increment per sheet entry at phone_portrait
- **Unit hint:** tools/filigree-* bake (relief, cover, mask, contours) and the loaders in maps-site/index.html
- **Done when:** the cmd check `python3 -I -c "import json,gzip;n=json.load(open('docs/filigree/preview/review-c1/metrics.json'))['net']['views'];print({v:x['dense']['bytes']-x['sparse']['bytes'] for v,x in n.items()});print({f:(len(open('maps-site/data/filigree-'+f,'rb').read()),len(gzip.compress(open('maps-site/data/filigree-'+f,'rb').read(),9))) for f in ['mask-1x.png','relief.png','cover-1x.png','contours.json']})"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

#### Minor

##### 15. P1-19 · minor · lens F09

**Every zoom runs the filigree settle twice: filSettle is bound to 'zoomend moveend' and Leaflet fires both for one zoom, so the group cull, each layer's placement apply (label DOM writes) and the ground scan are all repeated, against perf.settle_apply.runs_per_settle = 1 (S-s09-07)**

- **Id:** P1-19
- **Severity:** minor
- **Location:** file `maps-site/index.html` · pattern `map.on('zoomend moveend',filSettle)`
- **Evidence (cmd):**

  ```
  grep -n "map.on('zoomend moveend',filSettle)" maps-site/index.html; grep -n '"runs_per_settle": 1' docs/filigree/sheet-spec.json; d=$(mktemp -d); (cd $d && npm pack -s leaflet@1.9.4 >/dev/null && tar xzf leaflet-1.9.4.tgz && grep -n -A14 '_moveEnd: function' package/dist/leaflet-src.js)
  ```

- **Fix:** Bind the settle to 'moveend' only (Leaflet 1.9.4 _moveEnd fires moveend after every zoomend, and a pan fires moveend alone), or coalesce both events into one queued call per settle; change the matching map.off, and do the same for filCityRest and filElderSync
- **Unit hint:** maps-site/index.html (sheet engine, FIL.subs switch)
- **Done when:** the cmd check `grep -n "map.on('zoomend moveend',filSettle)" maps-site/index.html; grep -n '"runs_per_settle": 1' docs/filigree/sheet-spec.json; d=$(mktemp -d); (cd $d && npm pack -s leaflet@1.9.4 >/dev/null && tar xzf leaflet-1.9.4.tgz && grep -n -A14 '_moveEnd: function' package/dist/leaflet-src.js)` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 16. P1-20 · minor · lens F09

**The perf caps cannot be checked from the capture: loaf.p95_ms and max_ms pool gesture and settle frames, gesture_loafs counts every LoAF with no filigree script attribution, and no phone profile is timed (land and probes runs have loaf null)**

- **Id:** P1-20
- **Severity:** minor
- **Location:** file `tools/filigree-capture.js` · pattern `async function loafRun(P, v, runs) {`
- **Evidence (cmd):**

  ```
  grep -n -E "async function loafRun|fc.loaf.push|const pick = loafAcc.dense|gesture_loafs: Object" tools/filigree-capture.js; python3 -I -c "import json;print(json.load(open('docs/filigree/preview/review-c1/land/metrics.json'))['loaf'])"
  ```

- **Fix:** In loafRun keep each LoAF entry's scripts (sourceURL, sourceFunctionName) and split entries by whether they overlap a zoom or pan under way or fall after zoomend/moveend; report settle p95_ms and max_ms from settle entries only, and gesture_loafs as {filigree-named, all} for toggle off and on; run loaf on the phone profiles too (spec /perf, S-s09-10)
- **Unit hint:** tools/filigree-capture.js
- **Done when:** the cmd check `grep -n -E "async function loafRun|fc.loaf.push|const pick = loafAcc.dense|gesture_loafs: Object" tools/filigree-capture.js; python3 -I -c "import json;print(json.load(open('docs/filigree/preview/review-c1/land/metrics.json'))['loaf'])"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Navigator

No items.

### Data truth

#### Major

##### 17. P1-09 · major · lens F11

**All four caravan-halt landings are off their harbours (Hordon's is inked on dry land over its own lettering, 23 atlas px from water; Leshes, Tamaron and Mago's float in the sea 15 to 26 px from the town), and each card says the lane is bound for the very town it stands at**

- **Id:** P1-09
- **Severity:** major
- **Location:** hex 34,52 · file `tools/filigree-bake.js` · pattern `e.forEach((p, k) => add(p[0], p[1], {type: 'sea_lane_end', lane: l.name, toward: (l.ends || [])[k] || null}));`
- **Evidence (cmd):**

  ```
  python3 -I -c "import json,math;from PIL import Image;p=Image.open('maps-site/data/filigree-mask.png').convert('RGB').load();wet=lambda x,y:(lambda c:c[0]>0 and c[1]==0)(p[int((x-1060)*2),int((y-1240)*2)]);G={g['name']:g for g in json.load(open('maps-site/data/gazetteer.json')) if g['kind']=='Settlements'};[print(h['id'],h['x'],h['y'],'in print water' if wet(h['x'],h['y']) else 'on land','| atlas px to water',min(math.hypot(a,b)/2 for a in range(-80,81) for b in range(-80,81) if wet(h['x']+a/2,h['y']+b/2)),'| atlas px from',s['toward'],round(math.dist((h['x'],h['y']),(G[s['toward']]['x'],G[s['toward']]['y'])),1),'| card: bound for',s['toward']) for h in json.load(open('maps-site/data/filigree-halts.json'))['halts'] if h['kind']=='landing' for s in h['sources'] if s['type']=='sea_lane_end']"
  ```

- **Fix:** The sea-lanes.json end points still sit by the print's town lettering, not at the settlement rings, so they miss the settlement footprint and the rule 'the town is the waystation' never fires. In halts() of tools/filigree-bake.js, resolve a sea_lane_end node's footprint by its end name (l.ends[k], as route_end already does by `of`), so a lane end at a named town is held, never drawn; draw a landing only where a shore lies within SHORE_PX on both the land and water side. Set toward to the other end (l.ends[1 - k]), not the node's own. Queue the sea-lanes.json end points (move to each town's harbour shore) as a data item under R21, re-bake filigree-halts.json, and correct the H2/H3 landing rows of sheet-spec section 6.7 and the labels that depend on them.
- **Unit hint:** tools/filigree-bake.js halts() (caravan halts bake unit); maps-site/data/sea-lanes.json
- **Done when:** the cmd check `python3 -I -c "import json,math;from PIL import Image;p=Image.open('maps-site/data/filigree-mask.png').convert('RGB').load();wet=lambda x,y:(lambda c:c[0]>0 and c[1]==0)(p[int((x-1060)*2),int((y-1240)*2)]);G={g['name']:g for g in json.load(open('maps-site/data/gazetteer.json')) if g['kind']=='Settlements'};[print(h['id'],h['x'],h['y'],'in print water' if wet(h['x'],h['y']) else 'on land','| atlas px to water',min(math.hypot(a,b)/2 for a in range(-80,81) for b in range(-80,81) if wet(h['x']+a/2,h['y']+b/2)),'| atlas px from',s['toward'],round(math.dist((h['x'],h['y']),(G[s['toward']]['x'],G[s['toward']]['y'])),1),'| card: bound for',s['toward']) for h in json.load(open('maps-site/data/filigree-halts.json'))['halts'] if h['kind']=='landing' for s in h['sources'] if s['type']=='sea_lane_end']"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 18. P1-10 · major · lens F11

**Minted blazed paths run over the print's open sea: 20 of 293 cross water (11 by more than 3 atlas px); Mholgimīl Cairn-way is drawn 17.5 px across the strait from the island west of Lamor to the mainland, and Iralek Shrine-path 13.5 px through the Paerāndas water**

- **Id:** P1-10
- **Severity:** major
- **Location:** hex 35,45 · file `tools/mint-names.js` · pattern `const m = nearest(tx, ty) || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];`
- **Evidence (cmd):**

  ```
  python3 -c "import json,math;from PIL import Image;p=Image.open('maps-site/data/filigree-mask.png').convert('RGB').load();wet=lambda x,y:(lambda c:c[0]>0 and c[1]==0)(p[min(1599,max(0,int((x-1060)*2))),min(1599,max(0,int((y-1240)*2)))]);run=lambda a,b:sum(wet(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for n in [max(1,int(2*math.dist(a,b)))] for k in range(n))/2;M=[q for q in json.load(open('maps-site/data/filigree-names.json'))['names'] if q['class']=='blazed_path' and q.get('branch')=='mint'];W=sorted(((sum(run(a,b) for a,b in zip(q['coords'],q['coords'][1:])),q['name'],q['cell']) for q in M),reverse=True);print(len(M),'minted;',sum(w[0]>=1 for w in W),'run 1 atlas px or more over print water;',sum(w[0]>3 for w in W),'over 3 px');print(W[:6])"
  ```

- **Fix:** In the blazed_path place() of tools/mint-names.js only the two ends and the waypoint are tested for clear print land; the two segments between them are never tested. Sample both segments (every 0.5 atlas px) against filigree-mask and reject any sample that is print water (red > 0, green 0; ink such as a printed road or lettering may still be crossed). Try the next edge pair or waypoint in the same seeded order until one is dry, and record the hex in unplaced_paths if none is. Re-mint, then re-run the label bake and regenerate the gazetteer.
- **Unit hint:** U29 (tools/mint-names.js)
- **Done when:** the cmd check `python3 -c "import json,math;from PIL import Image;p=Image.open('maps-site/data/filigree-mask.png').convert('RGB').load();wet=lambda x,y:(lambda c:c[0]>0 and c[1]==0)(p[min(1599,max(0,int((x-1060)*2))),min(1599,max(0,int((y-1240)*2)))]);run=lambda a,b:sum(wet(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for n in [max(1,int(2*math.dist(a,b)))] for k in range(n))/2;M=[q for q in json.load(open('maps-site/data/filigree-names.json'))['names'] if q['class']=='blazed_path' and q.get('branch')=='mint'];W=sorted(((sum(run(a,b) for a,b in zip(q['coords'],q['coords'][1:])),q['name'],q['cell']) for q in M),reverse=True);print(len(M),'minted;',sum(w[0]>=1 for w in W),'run 1 atlas px or more over print water;',sum(w[0]>3 for w in W),'over 3 px');print(W[:6])"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 19. P1-11 · major · lens F11

**The rust coast road stops at the sheet-one box (x 1216 and 1760) while the printed coast road runs on to Lepon and toward Nhagi inside the window**

- **Id:** P1-11
- **Severity:** major
- **Location:** view V1 · hex F11 · file `tools/filigree-bake.js` · pattern `const r = (t.routes || []).find(q => q && q.id === 'coast_road');`
- **Evidence (cmd):**

  ```
  python3 -I -c "import json;t=json.load(open('maps-site/data/traced-roads.json'));r=json.load(open('maps-site/data/filigree-road.json'))['coast_road'];print('rust x',min(p[0] for p in r),max(p[0] for p in r));[print(e['id'],'dotted vertices in F11 [1120,1152)x[1408,1440):',sum(1120<=x<1152 and 1408<=y<1440 for x,y in e['pts']),'| vertices west of rust:',sum(x<1216 for x,y in e['pts']),'| east of rust:',sum(1760<x<1860 for x,y in e['pts'])) for e in t['edges'] if e['id'] in ('epeshu~lepon','mago~nhagi')]"
  ```

- **Fix:** B-16 asks for one continuous rust line on every hex the printed coast road crosses; the sheet-one ends (tools/trace-roads.py COAST_ENDS = ((1216.0, 1453.5), (1760.0, 1659.0))) are only the edges of the first drawing. At the generator (the coast_road cut in tools/trace-roads.py, or where tools/filigree-bake.js reads it), carry the route along the traced print-dot edges to Lepon on the west (epeshu~lepon) and to the window edge x 1860 on the east (mago~nhagi onward), then re-bake filigree-road.json and the files that depend on it (reserve cut, halts, labels). As shown in V1-dense-day-dpr1.jpg, the rust line now starts in open land at the river west of Epēshu, and Lepon (hex F11, road_rust 0) has no rust road. Whether the other great-road stretches (Lepon to Drāmūz and on to Kardunash) also take rust is a separate question; sheet-spec 6.5 leaves the branches as printed.
- **Unit hint:** U09 (tools/filigree-bake.js road bake; tools/trace-roads.py COAST_ENDS)
- **Done when:** the cmd check `python3 -I -c "import json;t=json.load(open('maps-site/data/traced-roads.json'));r=json.load(open('maps-site/data/filigree-road.json'))['coast_road'];print('rust x',min(p[0] for p in r),max(p[0] for p in r));[print(e['id'],'dotted vertices in F11 [1120,1152)x[1408,1440):',sum(1120<=x<1152 and 1408<=y<1440 for x,y in e['pts']),'| vertices west of rust:',sum(x<1216 for x,y in e['pts']),'| east of rust:',sum(1760<x<1860 for x,y in e['pts'])) for e in t['edges'] if e['id'] in ('epeshu~lepon','mago~nhagi')]"` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Appear effect

#### Major

##### 20. P1-12 · major · lens F12

**Washes, contour and fog ease in on an empty canvas, then pop in at full opacity up to seconds later; their names arrive before their ink**

- **Id:** P1-12
- **Severity:** major
- **Location:** view V2 · file `maps-site/index.html` · pattern `function filArrive(g){`
- **Evidence (cmd):**

  ```
  node /tmp/claude-0/s/848456082722/scratchpad/f12.vLFe/p.js 4.3 4.75 1448.6 1527.5 | grep -E "Reserve/|Name/4"   # per-frame [ms: pane opacity, canvas inked px]: reserve wash opacity 1 at 265 ms with 0 px, ink at 636 ms; names full by 314 ms. Args 5.6 6.0 show cover ink at 1842 ms
  ```

- **Fix:** Start a canvas-painted group's arrival when its first paint is on the canvas (the layer reports ready; ease the canvas then, and delay the paired name group to 50 ms after it), or paint before the settle from the half-zoom warm so the ink exists when filArrive runs; this covers reserve_wash, cover_wash, contour_hair, fog_wash and homestead-style late layers. Timings here are headless swiftshader; the ordering is structural. Have the appear metric sample inked pixels, not only hook counts.
- **Unit hint:** maps-site/index.html
- **Done when:** the cmd check `node /tmp/claude-0/s/848456082722/scratchpad/f12.vLFe/p.js 4.3 4.75 1448.6 1527.5 | grep -E "Reserve/|Name/4" # per-frame [ms: pane opacity, canvas inked px]: reserve wash opacity 1 at 265 ms with 0 px, ink at 636 ms; names full by 314 ms. Args 5.6 6.0 show cover ink at 1842 ms` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

#### Minor

##### 21. P1-21 · minor · lens F12

**Elder Chart arrival: the print drops to b x (1 - m) at once, before any Elder tile is loaded, so the chart washes out first and the Elder tiles come later**

- **Id:** P1-21
- **Severity:** minor
- **Location:** file `maps-site/index.html` · pattern `function filElderSync(){`
- **Evidence (cmd):**

  ```
  node /tmp/claude-0/s/848456082722/scratchpad/f12r2.Ni2w/e.js   # Elder Chart on, zoom 3.2 -> 3.45, Elder tiles delayed 1.5 s: at 5 ms print=0.5 with elderTilesLoaded=false; loaded only at 1522 ms. Code: grep -n "function filLiveOp\|function filElderOn\|curBase.setOpacity(filLiveOp(z));" maps-site/index.html
  ```

- **Fix:** Hold the live base at b until the Elder layer has its tiles (its 'load' event, or the first tileload set for the view), then ease the base down to b x (1 - m) over <= 250 ms (instant under reduced motion); make filElderOn/filLiveOp read that ready state instead of map.hasLayer, and do the same on an era swap by removing the old Elder layer only once the new one has loaded.
- **Unit hint:** maps-site/index.html
- **Done when:** the cmd check `node /tmp/claude-0/s/848456082722/scratchpad/f12r2.Ni2w/e.js # Elder Chart on, zoom 3.2 -> 3.45, Elder tiles delayed 1.5 s: at 5 ms print=0.5 with elderTilesLoaded=false; loaded only at 1522 ms. Code: grep -n "function filLiveOp\|function filElderOn\|curBase.setOpacity(filLiveOp(z));" maps-site/index.html` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

##### 22. P1-22 · minor · lens F12

**Appear gate is near-vacuous: only the V1 country band is stepped (highest zoom about 4.55), in 0.25 steps, with presence and no opacity samples, so no threshold from 4.7 up is tested**

- **Id:** P1-22
- **Severity:** minor
- **Location:** view V1 · file `tools/filigree-capture.js` · pattern `async function appearRead`
- **Evidence (cmd):**

  ```
  python3 -I -c "import json;d=json.load(open('docs/filigree/sheet-spec.json'));m=json.load(open('docs/filigree/preview/review-c1/metrics.json'));print(d['sheets']['country']['band'],m['appear'])"; grep -n "z += 0.25\|!M.appear\|s.t300\[cls\] > 0" tools/filigree-capture.js
  ```

- **Fix:** In main(), run appearRead for one view of every sheet (V1, V2, V3, V6), not only the first view (drop the !M.appear latch and key appear by view, merging violations). Around each class threshold step 0.05 across +-0.5, sample each group's computed opacity per animation frame from the settle, and record ease duration, name opacity against its ink's opacity, and any opacity above 0 below the threshold. Time lateness from the first painted frame after zoomend (or run headed/GPU), not a fixed 300 ms wall-clock read: a V6 run today reports built_grain/park_void/arterial violations at 7.25->7.5, where a per-frame probe shows sparse headless frames with the 200 ms ease still running.
- **Unit hint:** tools/filigree-capture.js
- **Done when:** the cmd check `python3 -I -c "import json;d=json.load(open('docs/filigree/sheet-spec.json'));m=json.load(open('docs/filigree/preview/review-c1/metrics.json'));print(d['sheets']['country']['band'],m['appear'])"; grep -n "z += 0.25\|!M.appear\|s.t300\[cls\] > 0" tools/filigree-capture.js` no longer reproduces it (re-run it from the repo root; the next review cycle's reproduce verifier returns reproduced=false)

### Real colour

No items.

## Why the sparse map is worse

Each open view was shown to three blind judges, dense sheet against sparse sheet (the same view with the table map switched off). An omission counts only when the DOM check found the name drawn on the dense sheet and absent from the sparse one. Names are listed as the DOM check keyed them (lower case, vowel marks dropped); bare numbers are the height figures set beside landform names.

### V2 (region sheet)

- **Verdict:** the sparse sheet loses; 3 of 3 judges qualified.
- **Judges preferring the dense sheet:** J0, J1, J2 (3 of 3).
- **Names drawn:** dense sheet 99, sparse sheet 0.
- **Verified omissions (24):** 123, 125, 134, 137, 147, 17, 19, 24, 31, 35, 42, 43, 46, 64, drag chase, high ioph, high magorodon, high rapor, marosh pontor, marosh tulus, mount azru, mount ioph, mount phaendar, old ghazdauk.
- **Per judge:** J0 listed 23 verified; J1 listed 9 verified; J2 listed 9 verified.
- **Blind compliance:** J0 opened 3 files outside its two images (G4.8 fails); the other two judges' preference still carries the view.

### V3 (valley sheet)

- **Verdict:** the sparse sheet loses; 3 of 3 judges qualified.
- **Judges preferring the dense sheet:** J0, J1, J2 (3 of 3).
- **Names drawn:** dense sheet 49, sparse sheet 0.
- **Verified omissions (19):** 139, aulositor, bashila, high pharzael, high torban, iraela, iranuzban, marosh aulos, marosh bash, marosh lazh, marosh pharzael, marosh tegendes, mount aldor, mount ezberi, mount pharzael, nakban, nephil, old tuluskaran, pithmarog.
- **Per judge:** J0 listed 10 verified; J1 listed 18 verified; J2 listed 19 verified.

### V4 (region sheet)

- **Verdict:** the sparse sheet loses; 3 of 3 judges qualified.
- **Judges preferring the dense sheet:** J0, J1, J2 (3 of 3).
- **Names drawn:** dense sheet 82, sparse sheet 0.
- **Verified omissions (9):** drag chase, high ioph, high rapor, marosh pontor, mount haub, mount ioph, mount phaendar, old ghazdauk, pheru grove.
- **Per judge:** J0 listed 9 verified; J1 listed 6 verified; J2 listed 9 verified.

### V5 (valley sheet)

- **Verdict:** the sparse sheet loses; 3 of 3 judges qualified.
- **Judges preferring the dense sheet:** J0, J1, J2 (3 of 3).
- **Names drawn:** dense sheet 41, sparse sheet 0.
- **Verified omissions (27):** aegusban, aulositor, ghone grove, high laegodrag, high undolis, kubila, lisban, marosh kaethril, marosh kami, marosh karab, marosh pharzael, marosh prandondo, mount haubi, mount rapor, mount rogaurael, mount tulus, nenila, nuzbanila, old hezhaelis, pathaegus, pathban, pathila, pharazila, prandoban, rabashban, rhoshban, tamarkaran.
- **Per judge:** J0 listed 14 verified; J1 listed 25 verified; J2 listed 26 verified.

## Where we flinched

Items raised (now or in a prior cycle) by the F05 lens, the build flinching from what the spec asked:

- **P1-15** · minor · lens F05 · rank 7 under "Where the build flinched": Past z 8 near Epēshu the valley ground outside the footprint loses its homestead, path, halt and cover: city-sheet refusals are applied to the whole view instead of only inside the footprint. Location: view PC1 · hex 37,44 · file `maps-site/index.html` · pattern `var FIL_PAST_OPEN=`. Fix: Keep the city sheet's refusals inside the footprint, as S-s01-02 and S-s01-14 require. In filSettle, delete FIL_PAST_OPEN and filPast; homestead, cover_wash and reserve_wash already stay out of the footprint because of how they are placed (S-s01-09), and the shield already has its own filSheetAt(...)==='city' test. In the block that wraps the on() of 'structures','caravan_halts','blazed_paths' and caps it at Z_OPEN_MAX, drop the cap and leave each item's own out() (filSheetAt(x,y,z)==='city') to remove items. Then PC1 (z 8.69) keeps Pontorban (1206.35,1439.48), Khor Shrine-path (1206.5,1438.5), halt H2 Laego Ford (1222.75,1452.6) and the cover of hexes 37,44, 37,45 and 38,45. All of these lie outside Epēshu's cityBox (x 1211.9-1260.3, y 1389-1441) and its radius-26 disc, and PV4 (z 7) draws them.

## Fixed since cycle 0

First review cycle.

## Gate

| id | criterion | measured | threshold | pass |
|---|---|---|---|---|
| G4.1 | surviving blocker/major findings (reproduced, not refuted, severity-rated) | blocker 1, major 11, unverified 0; dead lenses: none | 0 | fail |
| G4.2 | per open view V2-V5: blind judges preferring dense, each listing >=3 DOM-verified omissions | V2 3 of 3, V3 3 of 3, V4 3 of 3, V5 3 of 3 prefer dense; died: none | >=2 of 3 judges on every view | pass |
| G4.3 | dense counts per class >= bible targets.per_view[sheet]; sparse named <= dense named / 3 | V2 (region): ok; named dense 99, sparse 0; V3 (valley): short contour_hair 15<16, blazed_path 13<15, coast_edge 1<3; named dense 49, sparse 0; V4 (region): ok; named dense 82, sparse 0; V5 (valley): short contour_hair 15<16, spot_height 13<16, landform_name 13<16, blazed_path 12<15, coast_edge 0<3, town_shield 0<1, town_name 0<1; named dense 41, sparse 0 | every open view | fail |
| G4.4 | fixtures (dense): classes of the six present | cells 6/6: 12 of 12 (exempt: F08 open_sea, F12 no_dem); cells under 4: 0 | >=10/12 cells 6/6, none <4 | pass |
| G4.5 | read-aloud (F04) surviving findings; the F04 finder must have run | surviving 0; finder dead: no | 0 surviving, finder alive | pass |
| G4.6 | stack pull | tiles refetched 0; node identity kept: yes; reload: no; hash round-trip equal: yes; moveend keeps params: yes (taken at V1, below the Elder Chart's entry; see P1-13) | tiles_refetched=0, node identity kept, no reload, hash round-trip, moveend keeps params | pass |
| G4.7 | appear effect | appear violations 0; visible below min zoom 0 (only the V1 band stepped; see P1-22) | both 0 | pass |
| G4.8 | blind compliance of the sparse judges (allowlist: their two images) | 3 reads outside the allowlist: V2 J0 a1.png, V2 J0 a2.png, V2 J0 a3.png | 0 reads outside the two images | fail |
| G4.9 | coverage: >=75% of every fan-out | finders r0 13/13; verifiers r0 63/63; finders r1 8/8; verifiers r1 24/24; finders r2 6/6; verifiers r2 15/15; sparse judges 12/12; lenses run in round 0 13/13 | >=75% of every fan-out | pass |
| G4.10 | sheet rules on V1-V6 (dense): no /sheets/&lt;sheet>/forbidden class drawn (gate views and probes), every /sheets/&lt;sheet>/must class drawn on a gate view of its sheet, else on a probe of that sheet (gates/probes.json), else exempt with a data reason; V1 (country): exactly one shield, at the river town, and zero homestead-class features | forbidden drawn on V1, V2, V3, V4, V5, V6, PV1, PV2, PV3, PV4, PC1: 0; must classes failing: 0; drawn on probes only: valley/principal_peak (PV1), valley/caravan_halt (PV2), valley/river_fork (PV3), valley/city_tone (PV4), valley/fog_wash (PV4), city/river_line (PC1); exempt with a data reason: city/principal_peak, city/river_fork; V1 shields 1, near the river town 1 (Aldorūs); V1 homesteads 0 | every class in forbidden = 0 and every must class > 0 on V1, V2/V4 (region), V3/V5 (valley), V6 (city); V1: shield count 1, 1 within 48 atlas px of the river town, homestead classes 0 | pass |
| G4.11 | phone pages 390x664@3 and 844x340@3 (touch, dense, every view): label gap, overlaps, scroll, name sizes, wrong-card taps, chrome cover | phone_portrait 390x664@3: min label gap 3 px (needs 8), overlaps 0, horizontal scroll no, smallest name 12 px, smallest italic 12 px, wrong taps 0, chrome cover 3.52%; phone_landscape 844x340@3: min label gap 1 px (needs 8), overlaps 0, horizontal scroll no, smallest name 12 px, smallest italic 12 px, wrong taps 0, chrome cover 2.91% | 0 overlaps, no horizontal scroll, gap >= /spacing/&lt;profile>/min_gap_px, every name >= 12 px, 0 wrong taps, chrome cover <= 12%, viewports as asked | fail |
| G4.12 | bytes: filigree requests with the toggle off; the largest single asset over the views' first loads (transfer bytes; none has a low-res step) | toggle-off requests 0; largest asset 2,171,977 bytes (/maps-site/art/overlay-Epeshu.jpg) against cap 512,000 | 0 requests with the toggle off; largest asset <= /perf/bytes/single_asset_without_lowres_max | fail |

7 of 12 criteria pass; 5 fail (G4.1, G4.3, G4.8, G4.11, G4.12). As a preview run, the cycle's gate pass is forced false whatever the rows say.

### Measured values in full

```
G4.1 {"blocker":1,"major":11,"unverified":0,"dead_lenses":[]}
G4.2 {"per_view":{"V2":3,"V3":3,"V4":3,"V5":3},"died":[]}
G4.3 [{"view":"V2","sheet":"region","ok":true,"short":[],"dense_named":99,"sparse_named":0,"targets":"ok"},{"view":"V3","sheet":"valley","ok":false,"short":["contour_hair 15<16","blazed_path 13<15","coast_edge 1<3"],"dense_named":49,"sparse_named":0,"targets":"ok"},{"view":"V4","sheet":"region","ok":true,"short":[],"dense_named":82,"sparse_named":0,"targets":"ok"},{"view":"V5","sheet":"valley","ok":false,"short":["contour_hair 15<16","spot_height 13<16","landform_name 13<16","blazed_path 12<15","coast_edge 0<3","town_shield 0<1","town_name 0<1"],"dense_named":41,"sparse_named":0,"targets":"ok"}]
G4.4 {"cells_6of6":12,"cells_under_4":0,"cells":[{"hex":"F01","ground_class":"hill","present":6,"of":6,"exempt":false},{"hex":"F02","ground_class":"open_ground","present":6,"of":6,"exempt":false},{"hex":"F03","ground_class":"open_ground","present":6,"of":6,"exempt":false},{"hex":"F04","ground_class":"open_ground","present":6,"of":6,"exempt":false},{"hex":"F05","ground_class":"hill","present":6,"of":6,"exempt":false},{"hex":"F06","ground_class":"coast","present":6,"of":6,"exempt":false},{"hex":"F07","ground_class":"islets","present":6,"of":6,"exempt":false},{"hex":"F08","ground_class":"open_sea","present":6,"exempt":true},{"hex":"F09","ground_class":"river_town","present":6,"of":6,"exempt":false},{"hex":"F10","ground_class":"painted_city","present":6,"of":6,"exempt":false},{"hex":"F11","ground_class":"ruin","present":6,"of":6,"exempt":false},{"hex":"F12","ground_class":"no_dem","present":6,"exempt":true}]}
G4.5 {"surviving":0,"finder_dead":false}
G4.6 {"tiles_refetched":0,"node_identity_kept":true,"reload":false,"roundtrip_equal":true,"moveend_keeps_params":true}
G4.7 {"appear_violations":0,"below_minzoom_visible":0}
G4.8 {"bad_reads":["V2 J0: /tmp/claude-0/s/848456082722/scratchpad/cropv2/a1.png","V2 J0: /tmp/claude-0/s/848456082722/scratchpad/cropv2/a2.png","V2 J0: /tmp/claude-0/s/848456082722/scratchpad/cropv2/a3.png"]}
G4.9 [{"what":"finders r0","ok":true,"frac":"13/13"},{"what":"verifiers r0","ok":true,"frac":"63/63"},{"what":"finders r1","ok":true,"frac":"8/8"},{"what":"verifiers r1","ok":true,"frac":"24/24"},{"what":"finders r2","ok":true,"frac":"6/6"},{"what":"verifiers r2","ok":true,"frac":"15/15"},{"what":"sparse judges","ok":true,"frac":"12/12"},{"what":"lenses run in round 0 (every lens is a brief check; a dead finder is a missing lens)","ok":true,"frac":"13/13"}]
G4.10 {"per_view":{"V1":{"sheet":"country","forbidden_drawn":[]},"V2":{"sheet":"region","forbidden_drawn":[]},"V3":{"sheet":"valley","forbidden_drawn":[]},"V4":{"sheet":"region","forbidden_drawn":[]},"V5":{"sheet":"valley","forbidden_drawn":[]},"V6":{"sheet":"city","forbidden_drawn":[]},"PV1":{"sheet":"valley","probe":true,"forbidden_drawn":[]},"PV2":{"sheet":"valley","probe":true,"forbidden_drawn":[]},"PV3":{"sheet":"valley","probe":true,"forbidden_drawn":[]},"PV4":{"sheet":"valley","probe":true,"forbidden_drawn":[]},"PC1":{"sheet":"city","probe":true,"forbidden_drawn":[]}},"must":{"country":{"principal_peak":"gate views","relief_shade":"gate views","coast_edge":"gate views","river_line":"gate views","road_rust":"gate views","town_shield":"gate views"},"region":{"principal_peak":"gate views","relief_shade":"gate views","coast_edge":"gate views","river_line":"gate views","road_rust":"gate views","town_shield":"gate views","spot_height":"gate views","landform_name":"gate views","caravan_halt":"gate views","town_name":"gate views","reserve_wash":"gate views"},"valley":{"principal_peak":"probe PV1","relief_shade":"gate views","coast_edge":"gate views","river_line":"gate views","road_rust":"gate views","town_shield":"gate views","spot_height":"gate views","landform_name":"gate views","caravan_halt":"probe PV2","town_name":"gate views","reserve_wash":"gate views","contour_hair":"gate views","river_fork":"probe PV3","blazed_path":"gate views","homestead":"gate views","structure":"gate views","cover_wash":"gate views","city_tone":"probe PV4","fog_wash":"probe PV4"},"city":{"principal_peak":"exempt: The city sheet exists only where a view meets a painted footprint inside FIL_WIN [1060,1240,1860,2040]: Epēshu alone (Summarch lies outside). The nearest principal peak, Rhoshkhon (1460.52,1709.27), is 263 atlas px south of Epēshu's footprint; a frame meeting the footprint at z >= 7.49 reaches at most 117 atlas px past it on a 2560 px side.","spot_height":"gate views","landform_name":"gate views","contour_hair":"gate views","relief_shade":"gate views","coast_edge":"gate views","river_line":"probe PC1","river_fork":"exempt: The nearest river fork (1373.75,1699.25) is 253 atlas px south of Epēshu's footprint, beyond any city-sheet frame (as for principal_peak).","road_rust":"gate views","town_name":"gate views","city_tone":"gate views","built_grain":"gate views","park_void":"gate views","arterial":"gate views","fog_wash":"gate views"}},"failing":[],"homestead_classes":["homestead"],"v1_homesteads_drawn":[],"v1_shield":{"class":"town_shield","on_v1":1,"near_river_town":1,"river_town":"Aldorūs"}}
G4.11 [{"page":"phone","profile":"phone_portrait","min_gap_px":8,"measured":{"min_label_gap_px":3,"overlaps":0,"hscroll":false,"min_name_px":12,"min_italic_px":12,"wrong_taps":0,"chrome_cover":0.0352,"viewport":{"w":390,"h":664,"dpr":3}},"failing":["min_label_gap_px=3 < 8"],"ok":false},{"page":"phone_land","profile":"phone_landscape","min_gap_px":8,"measured":{"min_label_gap_px":1,"overlaps":0,"hscroll":false,"min_name_px":12,"min_italic_px":12,"wrong_taps":0,"chrome_cover":0.0291,"viewport":{"w":844,"h":340,"dpr":3}},"failing":["min_label_gap_px=1 < 8"],"ok":false}]
G4.12 {"toggle_off_requests":0,"max_asset_bytes":2171977,"max_asset_path":"/maps-site/art/overlay-Epeshu.jpg","cap":512000,"ok":false}
```
