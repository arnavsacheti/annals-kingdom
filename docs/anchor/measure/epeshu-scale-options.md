# Epēshu scale sheet

The Epēshu city chart laid over the atlas at nine shares of today's footprint box (1.00 is today's box, about 48.5 by 52 atlas px).
Each column moves the chart by whole atlas pixels, without turning or warping it, to where its coast lies closest to the atlas coast (chart to atlas, rms). The atlas and Epēshu's anchor do not move. The owner picks the column.
That search moves the columns 12 to 19 atlas px south and -3 to 2 atlas px east of the anchor (a negative figure is north or west); the ring distances in the table follow from it.

![Three placements, each as a swipe at z7.3 and as the atlas coast over the chart at z9](../evidence/epeshu-scale-options.jpg)

Offsets are atlas px from the anchor (east, south). Coast figures are rms / p95 / max. Two columns are marked: the coast fit (closest coast) and the sim fit (the sim's labels spread most like the chart's).

| measure | 0.60 | 0.65 | 0.70 | 0.75 | 0.80 | 0.85 | 0.90 | 0.95 | 1.00 |
|---|---|---|---|---|---|---|---|---|---|
| marked | coast fit |   |   |   |   |   |   |   | sim fit |
| centre offset E, S | -3, +12 | -2, +13 | -1, +13 | -1, +17 | -1, +17 | 0, +17 | 0, +18 | +1, +18 | +2, +19 |
| search window E; S | -16..16; -16..16 | -16..16; -16..16 | -16..16; -16..16 | -16..16; -16..24 | -16..16; -16..24 | -16..16; -16..24 | -16..16; -16..24 | -16..16; -16..24 | -16..16; -16..24 |
| edge hit (offset on the window's edge) | no | no | no | no | no | no | no | no | no |
| coast, chart to atlas (atlas px) | 1.041 / 2.0639 / 3.7301 | 1.2565 / 2.9899 / 3.8027 | 1.5314 / 3.2855 / 4.4134 | 1.5649 / 3.5158 / 4.8182 | 1.557 / 3.4166 / 5.8396 | 1.5325 / 3.4117 / 5.8735 | 1.5938 / 3.3715 / 6.9157 | 1.647 / 3.3537 / 7.1539 | 1.787 / 3.3585 / 7.2521 |
| coast, atlas to chart (atlas px) | 4.8684 / 10.0326 / 10.6646 | 4.9644 / 9.3486 / 10.4 | 4.8853 / 9.0129 / 10.0347 | 3.9578 / 7.1231 / 7.5245 | 4.2085 / 7.8321 / 8.231 | 3.9729 / 7.5903 / 8.0036 | 4.0657 / 8.0395 / 8.7317 | 3.8466 / 7.8038 / 8.5572 | 3.5304 / 7.2418 / 8.3521 |
| chart to atlas, screen px at z7.3 | 10.25 / 20.33 / 36.74 | 12.38 / 29.45 / 37.45 | 15.08 / 32.36 / 43.47 | 15.41 / 34.63 / 47.46 | 15.34 / 33.65 / 57.52 | 15.09 / 33.6 / 57.85 | 15.7 / 33.21 / 68.11 | 16.22 / 33.03 / 70.46 | 17.6 / 33.08 / 71.43 |
| atlas to chart, screen px at z7.3 | 47.95 / 98.81 / 105.04 | 48.9 / 92.08 / 102.43 | 48.12 / 88.77 / 98.83 | 38.98 / 70.16 / 74.11 | 41.45 / 77.14 / 81.07 | 39.13 / 74.76 / 78.83 | 40.04 / 79.18 / 86 | 37.89 / 76.86 / 84.28 | 34.77 / 71.33 / 82.26 |
| chart to atlas, screen px at z_native | 102.5 / 203.21 / 367.27 | 114.2 / 271.74 / 345.62 | 129.24 / 277.28 / 372.47 | 123.27 / 276.94 / 379.53 | 114.98 / 252.3 / 431.23 | 106.51 / 237.12 / 408.22 | 104.62 / 221.31 / 453.95 | 102.42 / 208.55 / 444.87 | 105.57 / 198.41 / 428.43 |
| atlas to chart, screen px at z_native | 479.35 / 987.83 / 1050.05 | 451.2 / 849.67 / 945.23 | 412.3 / 760.65 / 846.88 | 311.75 / 561.08 / 592.7 | 310.78 / 578.37 / 607.83 | 276.13 / 527.54 / 556.27 | 266.88 / 527.72 / 573.16 | 239.21 / 485.29 / 532.14 | 208.57 / 427.82 / 493.42 |
| chart land over atlas sea (atlas px2), before -> after clip and fill | 119.2382 -> 0.8099 | 116.0014 -> 0.7511 | 115.7451 -> 1.0178 | 102.1236 -> 1.0304 | 114.6928 -> 0.8749 | 107.152 -> 1.1222 | 114.2548 -> 1.1885 | 106.3473 -> 1.0952 | 95.9565 -> 0.9055 |
| chart sea over atlas land (atlas px2), before -> after clip and fill | 9.8898 -> 0.1557 | 19.6387 -> 0.6103 | 28.6075 -> 0.5794 | 18.9384 -> 0.4059 | 13.4519 -> 0.25 | 19.3575 -> 0.4676 | 12.8392 -> 0.2033 | 22.0142 -> 0.3286 | 38.9228 -> 0.7963 |
| clip ring: tolerance (atlas px), vertices | 0.25, 61 | 0.25, 67 | 0.25, 65 | 0.25, 77 | 0.25, 84 | 0.25, 73 | 0.25, 79 | 0.25, 77 | 0.25, 78 |
| sim label spread over chart label spread | 1.8698 | 1.726 | 1.6027 | 1.4958 | 1.4023 | 1.3198 | 1.2465 | 1.1809 | 1.1219 |
| the same without the Fairy Arch | 1.5636 | 1.4433 | 1.3402 | 1.2509 | 1.1727 | 1.1037 | 1.0424 | 0.9875 | 0.9382 |
| chart built-up radius over sim disc radius | 0.3792 | 0.4108 | 0.4424 | 0.474 | 0.5056 | 0.5372 | 0.5688 | 0.6004 | 0.632 |
| Epēshīn Forum from the printed ring: E, S (distance) | -8.55, +12.32 (15) | -8.02, +13.35 (15.57) | -7.5, +13.38 (15.34) | -7.97, +17.41 (19.15) | -8.45, +17.44 (19.37) | -7.92, +17.46 (19.18) | -8.4, +18.49 (20.31) | -7.87, +18.52 (20.13) | -7.34, +19.55 (20.89) |
| harbour mouth from the printed ring: E, S (distance) | -17.4, +8.32 (19.29) | -17.61, +9.01 (19.78) | -17.82, +8.71 (19.84) | -19.03, +12.41 (22.72) | -20.24, +12.1 (23.59) | -20.46, +11.8 (23.61) | -21.67, +12.49 (25.01) | -21.88, +12.19 (25.05) | -22.09, +12.88 (25.57) |
| chart points moved from today: median / max | 12.34 / 22.48 | 13.38 / 22.24 | 13.44 / 21.04 | 17.22 / 23.52 | 17.12 / 22.14 | 17.15 / 20.92 | 18.06 / 20.56 | 18.09 / 19.34 | 19.1 / 19.1 |
| z_native (zoom where the chart is shown pixel for pixel) | 10.6215 | 10.506 | 10.3991 | 10.2996 | 10.2065 | 10.119 | 10.0365 | 9.9585 | 9.8845 |
| chart texels per device px at the fly landing, iPhone 13 | 0.4714 | 0.4714 | 0.4714 | 0.4714 | 0.4714 | 0.4714 | 0.4714 | 0.4714 | 0.4714 |

## How the figures are read

- Atlas coast: the sea of the z5 tiles round the anchor, by the rule the atlas uses for its town plans. Chart coast: the sea colour of the city chart, its largest body.
- Seam: land and sea that disagree inside the chart's box. After clip and fill, the chart is cut to the land both share and the atlas sea is painted under it.
- Sim labels: the hand-placed names of the simulation, matched by name with the chart's numbered points. Built-up radius: from `docs/anchor/epeshu-scale-vs-sim.json`.
- Printed ring: double ring at atlas 1235.96, 1415.03. Harbour mouth: the middle of the longest run of sea on the chart's west edge, where the harbour opens off the sheet.
- Check against the research figure: at 0.60 with the centre 3 px east the coast rms reads 3.4386 (research: 3.58). Today's box reads 8.4617.
