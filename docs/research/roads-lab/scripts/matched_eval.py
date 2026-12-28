# Distances from the old traces' vertices to the nearest chain polyline; chain coverage of old traces;
# C1 north-coast continuity (Epeshu -> Tamaron).
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'; D='/home/user/annals-kingdom/maps-site/data'
C=json.load(open(OUT+'/chains.json')); gaps=json.load(open(OUT+'/work/gaps.json'))
A=np.array([p for c in C for p in c['pts'][:-1]]); B=np.array([p for c in C for p in c['pts'][1:]])
ID=np.array([c['id'] for c in C for _ in c['pts'][1:]])
def dist(p):
    p=np.array(p,float); d=B-A; t=np.clip(((p-A)*d).sum(1)/np.maximum((d*d).sum(1),1e-9),0,1)
    r=np.hypot(*(A+d*t[:,None]-p).T); i=r.argmin(); return float(r[i]),int(ID[i])
def summ(name,V):
    d=np.array([dist(p)[0] for p in V])
    print(f'{name}: n={len(d)} median={np.median(d):.2f} p75={np.percentile(d,75):.2f} p90={np.percentile(d,90):.2f} within5={(d<=5).sum()} within15={(d<=15).sum()}')
    return dict(n=len(d),median=round(float(np.median(d)),2),p90=round(float(np.percentile(d,90)),2),within15=int((d<=15).sum()))
tr=json.load(open(D+'/traced-roads.json')); nw=json.load(open(D+'/named-ways.json'))
res={}
res['traced_vertices']=summ('traced-roads vertices',[p for l in tr for p in l])
def resample(l,step=5):
    out=[]
    for a,b in zip(l[:-1],l[1:]):
        a,b=np.array(a,float),np.array(b,float); n=max(1,int(np.linalg.norm(b-a)/step))
        out+=[a+(b-a)*k/n for k in range(n)]
    return out+[np.array(l[-1],float)]
res['traced_resampled']=summ('traced-roads resampled 5px',[p for l in tr for p in resample(l)])
sun=[w for w in nw if 'Sun' in w['name']][0]['pts']
res['sun_vertices']=summ('Sun Road vertices',sun)
for p in sun: print('  sun',p,'d=%.1f chain=%d'%dist(p))
# chain side: how much of the chain length has an old trace within 10 px
T=[p for l in tr for p in resample(l,2)]+resample(sun,2)
from scipy.spatial import cKDTree
kt=cKDTree(np.array(T))
tot=cov=0
for c in C:
    s=resample(c['pts'],2); d,_=kt.query(np.array(s)); tot+=len(s); cov+=(d<=10).sum()
res['chain_fraction_with_trace_10px']=round(float(cov/tot),3); print('chain length with an old trace within 10px',res['chain_fraction_with_trace_10px'])
# per-trace coverage
for i,l in enumerate(tr):
    d=np.array([dist(p)[0] for p in resample(l)])
    f=(d<=15).mean()
    if f<0.5: print('  trace',i,'covered %.0f%%'%(100*f),'from',l[0],'to',l[-1])
json.dump(res,open(OUT+'/work/eval.json','w'))
# C1
places={'Lepon':(1146.5,1420.2),'Epeshu':(1236,1415),'Sokundo':(1477.7,1444.2),'Kanae':(1521.5,1482.7),'Rhup':None,'Tamaron':(1657.9,1548.3)}
for k,v in places.items():
    if v: print(k,'d=%.1f chain=%d'%dist(v))
for c in C:
    P=np.array(c['pts'])
    if ((P[:,0]>1100)&(P[:,0]<1700)&(P[:,1]>1350)&(P[:,1]<1650)).any():
        print('chain',c['id'],'dots',c['n_dots'],'len',gaps[str(c['id'])]['length'],'ends',c['pts'][0],c['pts'][-1],'gaps',[(g['len'],g['at'],'town' if g['town'] else '') for g in gaps[str(c['id'])]['gaps']])
