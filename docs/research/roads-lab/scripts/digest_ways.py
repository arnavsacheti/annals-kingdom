# named ways and district borders vs the spacing network and vs long solid ink (East-West Road audit)
import json, numpy as np, cv2
from scipy.spatial import cKDTree
D='/home/user/annals-kingdom/maps-site/data/'; R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
def rs(p,step=2.0):
    p=np.asarray(p,float); o=[p[0]]
    for a,b in zip(p[:-1],p[1:]):
        n=max(1,int(np.ceil(np.hypot(*(b-a))/step))); o+= [a+(b-a)*k/n for k in range(1,n+1)]
    return np.array(o)
nets={m:cKDTree(np.vstack([rs(c['pts'],1.0) for c in json.load(open(R+f'm-{m}/chains.json'))])) for m in ('spacing','matched')}
g=cv2.imread(R+'atlas.png',0)
ink=(g<110).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(ink,8)
longc=np.zeros(n,bool); longc[1:]=np.maximum(st[1:,2],st[1:,3])>45
longink=longc[lab].astype(np.uint8)
dist_long=cv2.distanceTransform(1-longink,cv2.DIST_L2,3)
def score(name,pts):
    s=rs(pts); r={'n_vertices':len(pts),'samples':len(s)}
    for m,t in nets.items():
        d,_=t.query(s); r[m]=dict(median=round(float(np.median(d)),1),p90=round(float(np.percentile(d,90)),1),within6=round(float((d<=6).mean()),3))
    ix=np.clip(s.astype(int),0,[g.shape[1]-1,g.shape[0]-1])
    dl=dist_long[ix[:,1],ix[:,0]]
    r['frac_within3_of_long_solid_ink']=round(float((dl<=3).mean()),3)
    return r
out={}
for w in json.load(open(D+'named-ways.json')): out['way:'+w['name']]=score(w['name'],w['pts'])
G=json.load(open(D+'minor-regions.geojson'))
allv=[]
for f in G['features']:
    for ring in f['geometry']['coordinates']:
        out['district:'+f['properties']['name']]=score(f['properties']['name'],ring); allv+=ring
out['district:ALL']=score('all',allv) if False else None
out['district_vertices']=len(allv)
out['district_vertex_dist_spacing']=dict(median=round(float(np.median(nets['spacing'].query(np.array(allv,float))[0])),1))
json.dump(out,open(R+'digest/ways.json','w'),indent=1,ensure_ascii=False)
print(json.dumps(out,indent=1,ensure_ascii=False))
