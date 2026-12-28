import json, math, unicodedata
D='/home/user/annals-kingdom/maps-site/data/'; R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
A=json.load(open(D+'city-anchors.json')); M=json.load(open(D+'maps_markers.json'))
C=json.load(open(R+'census/census.json'))
mag=[m for m in M if m.get('mag')]
print('mag markers',len(mag))
dbl=[r for r in C['rings'] if r['kind']=='double']
for m in mag:
    r=min(dbl,key=lambda r:math.hypot(r['x']-m['x'],r['y']-m['y']))
    print(' mag',m['name'],m['x'],m['y'],'->',r['id'],round(math.hypot(r['x']-m['x'],r['y']-m['y']),2))
r152=[r for r in C['rings'] if r['id']=='r152'][0]; print(r152)
for m in M:
    if 'Dr' in m['name'] and 'z' in m['name']: print('marker',m, round(math.hypot(m['x']-r152['x'],m['y']-r152['y']),2))
for n,a in A.items():
    if n.startswith('Dr'): print('anchor',n,a['atlasX'],a['atlasY'],round(math.hypot(a['atlasX']-r152['x'],a['atlasY']-r152['y']),2))
