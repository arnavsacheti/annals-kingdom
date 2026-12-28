import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
C=json.load(open(f'{R}/census/candidates.json')); P=np.array([[c['x'],c['y']] for c in C])
pts=[(m['name'],m['x'],m['y']) for m in json.load(open(f'{D}/maps_markers.json')) if m['type']=='Settlements']
pts+=[(n,v['atlasX'],v['atlasY']) for n,v in json.load(open(f'{D}/city-anchors.json')).items()]
hit={}
for n,x,y in pts:
    d=np.hypot(P[:,0]-x,P[:,1]-y); i=int(d.argmin())
    if d[i]<=3.5: hit[i]=n
S=[C[i] for i in hit]
print(len(S))
for f in ('ncc','fit','mad','ink_frac','gap_frac','outer_dark','amp'):
    a=np.array([c[f] for c in S]); print(f,np.percentile(a,[0,1,3,10,50,90,100]).round(3).tolist())
for i,n in hit.items():
    c=C[i]
    if c['ncc']<0.85 or c['fit']<0.9: print(n,c)
