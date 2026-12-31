// Compiles tools/anchor-measure.js (read-only) as a module at its real path, with its internals exported.
'use strict'
const fs = require('fs'), path = require('path'), Module = require('module')
const REPO = '/tmp/claude-0/s/848456082722/scratchpad/wt-a3'
const OUT = '/tmp/claude-0/s/848456082722/scratchpad/sumscale'
const CDN = '/tmp/claude-0/s/848456082722/scratchpad/a1b-cdn.9mPYht'
function loadTool() {
  const file = path.join(REPO, 'tools/anchor-measure.js')
  const names = ['withBrowser', 'withAtlas', 'siteOf', 'printModel', 'artModel', 'staticSites', 'shore', 'chamfer', 'placeUV', 'boxAt', 'grid',
    'adaptiveFit', 'ringNear', 'decode', 'probeSummarchCoast', 'stats', 'winEdges', 'winPixels', 'CHARTS', 'NZ', 'FOOT_Z', 'readJson', 'r4', 'r2', 'RING_HOLD_R', 'GRID_HALF', 'GRID_MAX', 'GRID_STEP']
  const src = fs.readFileSync(file, 'utf8') + '\nmodule.exports.__x = {' + names.join(', ') + '}\n'
  const m = new Module(file, null)
  m.filename = file
  m.paths = Module._nodeModulePaths(path.dirname(file))
  m._compile(src, file)
  return m.exports.__x
}
module.exports = {loadTool, REPO, OUT, CDN}
