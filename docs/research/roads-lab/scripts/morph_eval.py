# C1 coast continuity, old-trace comparison, solid-line contact
import json, numpy as np, cv2
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'
REPO='/home/user/annals-kingdom/maps-site/data'
C=json.load(open(OUT+'/chains.json'))
def dens(p,step=0.5):
    p=np.array(p,float); out=[]
    for a,b in zip(p[:-1],p[1:]):
        n=int(np.linalg.norm(b-a)/step)+1
        out.append(a+(b-a)*np.linspace(0,1,n,endpoint=False)[:,None])
    out.append(p[-1:]); return np.vstack(out)
D=np.vstack([dens(c['pts']) for c in C]); own=np.concatenate([[k]*len(dens(c['pts'])) for k,c in enumerate(C)])
t=cKDTree(D)
rings=json.load(open(R+'/rings.json')); RG=np.array([(r['x'],r['y']) for r in rings])
def ring(q):
    i=np.hypot(*(RG-q).T).argmin(); return RG[i]
print('--- C1 north coast')
stops={'Epeshu':(1236,1415),'Sokundo':(1482,1448),'Kanae':(1523,1488),'Rhup':(1590,1550),'Tamaron':(1658,1553)}
for n,q in stops.items():
    r=ring(np.array(q,float))
    near=[]
    for c in C:
        d=np.linalg.norm(dens(c['pts'])-r,axis=1).min()
        if d<30: near.append((c['id'],round(float(d),1)))
    print(n,'ring',r.round(1).tolist(),'chains within 30px',near)
for c in C:
    p=np.array(c['pts']); 
    if p[:,0].max()>1225 and p[:,0].min()<1700 and p[:,1].max()>1390 and p[:,1].min()<1600 and p[:,1].mean()<1600 and p[:,0].mean()>1225:
        print(c['id'],'n',c['n_dots'],'L',c['length'],'ends',p[0].round(1).tolist(),p[-1].round(1).tolist(),'bridged gaps',[(g[1]) for g in c['gaps']])
def compare(name,pts):
    pts=np.array(pts,float)
    dv=t.query(pts)[0]; ds=t.query(dens(pts,5))[0]
    print(f'{name:40.40s} verts {len(pts):3d} median {np.median(dv):6.1f} p90 {np.percentile(dv,90):6.1f} max {dv.max():6.1f} within10 {(dv<=10).sum():3d} | along-line median {np.median(ds):6.1f}')
    return dv
print('--- traced-roads.json')
tr=json.load(open(REPO+'/traced-roads.json'))
allv=np.concatenate([compare(f'traced[{i}]',l) for i,l in enumerate(tr)])
print('ALL traced vertices',len(allv),'median',round(float(np.median(allv)),2),'p90',round(float(np.percentile(allv,90)),1),'within10',int((allv<=10).sum()))
print('--- named-ways.json')
for w in json.load(open(REPO+'/named-ways.json')):
    dv=compare(w['name'],w['pts'])
    if 'Sun' in w['name']: print(' per-vertex',[(p,round(float(d),1)) for p,d in zip(w['pts'],dv)])
