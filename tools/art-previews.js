#!/usr/bin/env node
// 720 px previews of the canon city overlays (needs ImageMagick `convert`). Byte-identical on rerun: fixed quality, metadata stripped.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const ART = path.join(__dirname, '..', 'maps-site', 'art');
for (const name of ['overlay-Epeshu', 'overlay-Summarch']) {
  const out = path.join(ART, name + '-720.jpg');
  execFileSync('convert', [path.join(ART, name + '.jpg'), '-resize', '720x720', '-strip',
    '-sampling-factor', '4:2:0', '-interlace', 'Plane', '-quality', '80', out]);
  console.log(path.basename(out) + ' ' + fs.statSync(out).size + ' B');
}
