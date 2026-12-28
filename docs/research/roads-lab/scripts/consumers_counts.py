import json,sys
R='/home/user/annals-kingdom/maps-site/data/'
tr=json.load(open(R+'traced-roads.json'))
print('traced-roads polylines',len(tr),'vertices',sum(len(p) for p in tr))
nw=json.load(open(R+'named-ways.json'))
print('named-ways type',type(nw).__name__, (list(nw.keys()) if isinstance(nw,dict) else len(nw)))
ways = nw if isinstance(nw,list) else nw.get('ways',nw)
if isinstance(ways,list):
  for w in ways: print(' way',{k:(v if k!='pts' else len(v)) for k,v in w.items()})
mm=json.load(open(R+'maps_markers.json'))
print('maps_markers type',type(mm).__name__)
if isinstance(mm,dict): print(' keys',list(mm.keys())[:10])
lst = mm if isinstance(mm,list) else (mm.get('markers') or [])
print(' markers',len(lst))
from collections import Counter
print(' minor',sum(1 for m in lst if m.get('minor')),'mag',sum(1 for m in lst if m.get('mag')))
print(' sample keys',sorted({k for m in lst for k in m}))
print(' layers',Counter(m.get('layer') or m.get('kind') for m in lst))
gz=json.load(open(R+'gazetteer.json')); print('gazetteer',len(gz))
ca=json.load(open(R+'city-anchors.json')); print('city-anchors type',type(ca).__name__, len(ca))
sl=json.load(open(R+'sea-lanes.json')); print('sea-lanes',type(sl).__name__, len(sl) if isinstance(sl,list) else list(sl.keys()))
mr=json.load(open(R+'minor-regions.geojson')); print('minor-regions features',len(mr['features']), Counter(f['geometry']['type'] for f in mr['features']))
for f in mr['features']: print('  ',f['properties'])
om=json.load(open(R+'offline-manifest.json')); print('manifest keys',list(om.keys()) if isinstance(om,dict) else len(om))
