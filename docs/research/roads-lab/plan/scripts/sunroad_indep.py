# Non-circular Sun Road checks. The redrawn way (sp001, DP 0.5) and today's way are scored against evidence the spacing
# tracer did not produce: (a) dot centroids of the matched and morph tracers (own detectors), art->print every 2 px;
# (b) the 72 hand-given §6.5 vertices (coastal stretch); (c) census ring centres of the towns the way's note names.
# Anchor 1b's --probe roads chamfer (its own z5 dot centroids) is the committed form of (a). Writes plan/sunroad_indep.json
import json, re, numpy as np, cv2
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; O=R+'plan/'; D='/home/user/annals-kingdom/maps-site/data/'
def dense(q,h):
    q=np.asarray(q,float); out=[q[0]]
    for a,b in zip(q[:-1],q[1:]):
        n=max(1,int(np.ceil(np.linalg.norm(b-a)/h))); out+=list(a+(b-a)*np.linspace(0,1,n+1)[1:,None])
    return np.array(out)
sp=json.load(open(R+'m-spacing/chains.json'))[0]['pts']
new=cv2.approxPolyDP(np.asarray(sp,np.float32).reshape(-1,1,2),0.5,False).reshape(-1,2).astype(float)
old=np.array(json.load(open(D+'named-ways.json'))[0]['pts'],float)
def st(d): return dict(median=round(float(np.median(d)),2),p95=round(float(np.percentile(d,95)),2),within3=round(float((d<=3).mean()),3),within6=round(float((d<=6).mean()),3))
res={}
for m in ('matched','morph'):
    dots=np.vstack([np.array(c['pts']) for c in json.load(open(R+f'm-{m}/chains.json'))]); T=cKDTree(dots)
    res[m]={'new':st(T.query(dense(new,2))[0]),'old':st(T.query(dense(old,2))[0]),'n_dots':len(dots)}
S=open('/home/user/annals-kingdom/docs/filigree/sheet-spec.md',encoding='utf8').read(); i=S.index('### 6.5 The rust coast road')
line=[l for l in S[i:i+6000].split('\n') if l.startswith('(1216, 1453.5)')][0]
V=np.array([[float(a),float(b)] for a,b in re.findall(r'\(([\d.]+), ([\d.]+)\)',line)])
for k,p in (('new',new),('old',old)):
    d=cKDTree(dense(p,0.25)).query(V)[0]; res.setdefault('s65',{})[k]=dict(within6=int((d<=6).sum()),median=round(float(np.median(d)),2),max=round(float(d.max()),2))
cen={r['id']:r for r in json.load(open(R+'census/census.json'))['rings']}
towns={'Drāmūz':'r152','Lepon':'r104','Epēshu':'r101','Tamaron':None,'Cyrikon':None}
# ring ids by nearest anchor for the unnamed ones
A=json.load(open(D+'city-anchors.json')); P=np.array([[r['x'],r['y']] for r in cen.values()]); ids=list(cen)
for t in ('Tamaron','Cyrikon','Bōlkhar','Nub-Nefer'):
    if t in A: towns[t]=ids[int(np.hypot(*(P-[A[t]['atlasX'],A[t]['atlasY']]).T).argmin())]
for k,p in (('new',new),('old',old)):
    T=cKDTree(dense(p,0.25)); res.setdefault('towns',{})[k]={t:round(float(T.query([cen[r]['x'],cen[r]['y']])[0]),2) for t,r in towns.items() if r}
json.dump(res,open(O+'sunroad_indep.json','w'),ensure_ascii=False,indent=1); print(json.dumps(res,ensure_ascii=False,indent=1))
