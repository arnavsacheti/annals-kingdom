#!/usr/bin/env node
// filigree-check.js - the Filigree checks that no baking tool runs on its own output (U04, 2026-12-29; sheet-spec /checks,
// /rivers/check, /relief/imhof_check_def, S-s06-07, S-s06-18, S-s12-11, S-s12-12). Read-only; prints one line of JSON,
// the pass condition is the caller's.
// Usage: node tools/filigree-check.js rivers_overlap   {overlap, samples, bridged}: maps-site/data/rivers.json sampled once
//                                                      each atlas px, bridge and mouth spans left out, against the print's
//                                                      river ink within 3 atlas px (the ink and the measure are
//                                                      tools/filigree-rivers.js's; never any dark mark)
//        node tools/filigree-check.js imhof_F01        {nw_mean, se_mean, n_nw, n_se}: green minus red of the written
//                                                      maps-site/data/filigree-relief.png over hex F01, on land cells of
//                                                      slope >= 0.3 m per atlas px (raw decode, four side neighbours)
//                                                      whose downhill bearing lies within 60 degrees of NW and of SE
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const DEM = require('./filigree-dem.js');
const RIVERS = require('./filigree-rivers.js');

const DATA = path.join(__dirname, '..', 'maps-site', 'data');
const X0 = 1060, Y0 = 1240, N = 768, K = 800 / N;                // cell (gx,gy), centre at +0.5; atlas y runs south
const F01 = [1632, 1600, 1664, 1632], MIN_SLOPE = 0.3, HALF_WIDTH = 60, NW = 315, SE = 135;
const r2 = v => Math.round(v * 100) / 100;

function riversOverlap() {
  return RIVERS.overlap(JSON.parse(fs.readFileSync(path.join(DATA, 'rivers.json'), 'utf8')));
}

function imhofF01() {
  const file = path.join(DATA, 'filigree-relief.png');
  const img = cp.execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 24 });
  if (img.length !== N * N * 3) throw new Error('unexpected image size ' + file);
  const H = DEM.load(), sum = [0, 0], n = [0, 0];
  const cells = (a, b, o) => [Math.ceil((a - o) / K - 0.5), Math.ceil((b - o) / K - 0.5) - 1];   // centre in [a, b)
  const [gx0, gx1] = cells(F01[0], F01[2], X0), [gy0, gy1] = cells(F01[1], F01[3], Y0);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const i = gy * N + gx; if (H[i] < 0) continue;
    const dx = (H[i + 1] - H[i - 1]) / (2 * K), dy = (H[i + N] - H[i - N]) / (2 * K);
    if (Math.hypot(dx, dy) < MIN_SLOPE) continue;
    const bearing = (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360;       // of the downhill (-dx, -dy), from north
    [NW, SE].forEach((c, s) => {
      if (Math.abs((bearing - c + 540) % 360 - 180) > HALF_WIDTH) return;
      sum[s] += img[i * 3 + 1] - img[i * 3]; n[s]++;
    });
  }
  const mean = s => n[s] ? r2(sum[s] / n[s]) : null;
  return { nw_mean: mean(0), se_mean: mean(1), n_nw: n[0], n_se: n[1] };
}

const CHECKS = { rivers_overlap: riversOverlap, imhof_F01: imhofF01 };

const [name, ...rest] = process.argv.slice(2);
if (!Object.prototype.hasOwnProperty.call(CHECKS, name) || rest.length) {
  console.error('usage: filigree-check.js ' + Object.keys(CHECKS).join(' | '));
  process.exit(2);
}
process.stdout.write(JSON.stringify(CHECKS[name]()) + '\n');
