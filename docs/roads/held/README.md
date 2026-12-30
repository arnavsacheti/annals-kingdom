# Held patches

`R9-draft.patch` is the R9 lazy road layer, drafted 2026-12-30 against b2bf5a0 (maps-site/index.html and the offline
manifest; District borders retired, ' ⋯ Roads of the chart' lazy on first overlayadd). Its static acceptance lines and
the five-profile lazy probe passed in the draft; review fixes are folded in (Whole chart no longer re-enables the
roads through the Ways & Waters master, a failed fetch retries on the next toggle, stale district comments updated).
It lands only after Anchor 5 is checked: re-take R8 on that tree, re-apply this diff to maps-site/index.html, re-run
`node tools/build-offline-manifest.js --atlas`, then score the full R9 acceptance (docs/roads/units.json).
