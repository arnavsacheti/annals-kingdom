# Roads and census lab (research evidence)

Scripts and JSON results behind `docs/research/roads-and-census.md`, copied from the research run
(2026-12-27) so they survive a container reset. Paths inside the scripts point at the run's scratch
folder (`.../scratchpad/roads/`); the raster they read is the z4 tiles stitched and cropped to
4390x2188 from the top-left (`scripts/` in this folder rebuilds it). Large candidate dumps were left
out (`census/candidates.json`, `m-spacing/work/cands.json`, `m-spacing/work/raw_chains.json`); the
scripts regenerate them. Evidence only: the delivered tracer is committed under `tools/` by the
"Traced road network" item.

`plan/` holds the planning step's measurements behind the corrected digest (C31/C32): the coast-road cut, the
graph-format size, the stand-in Sun Road, the approach-bearing counts and the offset/recall counters
(`plan/scripts/*.py` and their JSON outputs), the research verifier's open list (`plan/verify-open.json`), the
both-ways named-ways size measure (`plan/review-build/gs_cat1.py`), and today's `named-ways.json` frozen as
`plan/named-ways-pre-a6.json` (the pre-Anchor-6 input of the East-West audit and of roads-to-ways' names).
