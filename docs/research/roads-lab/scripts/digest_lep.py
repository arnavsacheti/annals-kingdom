# nearest census ring to each anchor that has no Settlements marker; and Drāmūz/major checks
import json, math
D='/home/user/annals-kingdom/maps-site/data/'; R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
A=json.load(open(D+'city-anchors.json')); M=json.load(open(D+'maps_markers.json'))
C=json.load(open(R+'census/census.json'))
rings=json.load(open(R+'rings.json'))
import unicodedata
f=lambda s: ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn')
mk={f(m['name']) for m in M if m.get('type')=='Settlements'}
out=[]
for n,a in A.items():
    if f(n) in mk or f(n)=='lepon the old': continue
    x,y=a['atlasX'],a['atlasY']
    k=min(range(len(rings)),key=lambda i: math.hypot(rings[i]['x']-x,rings[i]['y']-y))
    out.append((n,a['kind'],x,y,rings[k]['x'],rings[k]['y'],rings[k]['kind'],round(math.hypot(rings[k]['x']-x,rings[k]['y']-y),2)))
for o in sorted(out,key=lambda t:t[-1]): print(o)
print(len(out))
print('mag markers',sum(1 for m in M if m.get('mag')),'settlements',sum(1 for m in M if m.get('type')=='Settlements'),'minor',sum(1 for m in M if m.get('minor')),'all',len(M))
print('doubles',sum(1 for r in rings if r['kind']=='double'))
print([k for k in C.keys()])
