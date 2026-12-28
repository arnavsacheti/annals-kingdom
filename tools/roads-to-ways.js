#!/usr/bin/env node
// roads-to-ways.js: the maps-site/data/named-ways.json that Anchor 6 installs, cut from the road graph.
// Dormant: there is no write mode; anchor-rings.js writes the file with the bytes of plan(root).
//
//   node tools/roads-to-ways.js --plan        print the file's exact bytes
//   node tools/roads-to-ways.js --check       exit 1 while named-ways.json differs from the plan
//   node tools/roads-to-ways.js --self-test   plan(root) equals the --plan stdout
'use strict'
const fs = require('fs'), path = require('path')

const REPO = path.resolve(__dirname, '..')
const ROADS = 'maps-site/data/traced-roads.json', LIVE = 'maps-site/data/named-ways.json'
// names, wikiSlugs and notes come from this frozen copy, never from LIVE: Anchor 6 rewrites LIVE
const BEFORE = 'docs/research/roads-lab/plan/named-ways-pre-a6.json'
const ROUTES = ['sun_road', 'east_west_road']

const same = (a, b) => a[0] === b[0] && a[1] === b[1]

// the route's edges end to end; each edge is turned so that it starts where the last one stopped
function chain(route, edges) {
  const lines = route.edges.map(id => {
    if (!edges.has(id)) throw new Error(route.id + ': no edge ' + id)
    return edges.get(id).pts
  })
  const touches = (line, p) => same(line[0], p) || same(line[line.length - 1], p)
  let out = lines[0]
  if (lines.length > 1 && touches(lines[1], out[0])) out = [...out].reverse()
  for (let i = 1; i < lines.length; i++) {
    const end = out[out.length - 1]
    if (!touches(lines[i], end)) throw new Error(route.id + ': ' + route.edges[i] + ' does not join the edge before it')
    const next = same(lines[i][0], end) ? lines[i] : [...lines[i]].reverse()
    out = out.concat(next.slice(1))
  }
  return out
}

function plan(root) {
  const read = rel => JSON.parse(fs.readFileSync(path.resolve(root, rel), 'utf8'))
  const roads = read(ROADS), before = read(BEFORE)
  const edges = new Map(roads.edges.map(e => [e.id, e]))
  const ways = ROUTES.map(id => {
    const route = roads.routes.find(r => r.id === id)
    if (!route) throw new Error('no route ' + id)
    const old = before.find(w => w.name === route.name)
    if (!old) throw new Error(BEFORE + ': no way named ' + route.name)
    const pts = chain(route, edges).map(p => p.map(v => Math.round(v * 10) / 10))
    // every way carries all five keys in this order: a way with no wiki page gets wikiSlug null, not a missing key
    return {name: old.name, prov: old.prov, wikiSlug: old.wikiSlug || null, note: old.note.replace(/\s*Trace approximate\./, ''), pts}
  })
  return JSON.stringify(ways)
}

function main(argv) {
  const mode = argv.length === 1 ? argv[0] : ''
  if (mode === '--plan') { process.stdout.write(plan(REPO)); return 0 }
  if (mode === '--check') {
    const ok = fs.readFileSync(path.resolve(REPO, LIVE)).equals(Buffer.from(plan(REPO)))
    console.log(ok ? 'OK: ' + LIVE + ' equals the plan' : 'DIFFERS: ' + LIVE + ' is not the plan')
    return ok ? 0 : 1
  }
  if (mode === '--self-test') {
    const out = require('child_process').execFileSync(process.execPath, [__filename, '--plan'])
    const ok = out.equals(Buffer.from(plan(REPO)))
    console.log(ok ? 'OK: plan(root) equals --plan' : 'FAIL: plan(root) differs from --plan')
    return ok ? 0 : 1
  }
  console.error('usage: node tools/roads-to-ways.js --plan | --check | --self-test')
  return 2
}

module.exports = {plan}
if (require.main === module) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 2 }
}
