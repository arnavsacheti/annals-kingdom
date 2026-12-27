# Roads and census lab (research evidence)

Scripts and JSON results behind `docs/research/roads-and-census.md`, copied from the research run
(2026-12-27) so they survive a container reset. Paths inside the scripts point at the run's scratch
folder (`.../scratchpad/roads/`); the raster they read is the z4 tiles stitched and cropped to
4390x2188 from the top-left (`scripts/` in this folder rebuilds it). Large candidate dumps were left
out (`census/candidates.json`, `m-spacing/work/cands.json`, `m-spacing/work/raw_chains.json`); the
scripts regenerate them. Evidence only: the delivered tracer is committed under `tools/` by the
"Traced road network" item.
