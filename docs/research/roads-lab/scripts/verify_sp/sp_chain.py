# spacing-first chaining of dot candidates, then gap linking
import json, time, numpy as np, cv2
from scipy.spatial import cKDTree
t0=time.time()
R='/tmp/claude-0/s/848456082722/scratchpad/roads/verify/sprun/'; W=R+'m-spacing/work/'; OUT=R+'m-spacing/'
S=3
depth=np.load(W+'depth3.npy')
allc=json.load(open(W+'cands.json'))
# loose dot gate (hand dots: d 1.88-2.44, elong<=1.21, fill>=0.91, arc<=0.04, peak>=161)
C=[c for c in allc if 1.6<=c['d']<=2.9 and c['elong']<=1.6 and c['fill']>=0.8 and c['arc']<=0.25 and c['peak']>=100]
P=np.array([[c['x'],c['y']] for c in C]); N=len(P)
peak=np.array([c['peak'] for c in C],float)
nt=np.array([c['glyph_d']<2.0 for c in C])
LO,HI,MAXTURN=3.3,4.7,50.0
def dep(xy):
    xy=np.atleast_2d(xy)
    ix=np.clip((xy[:,0]*S).astype(int),0,depth.shape[1]-1); iy=np.clip((xy[:,1]*S).astype(int),0,depth.shape[0]-1)
    return depth[iy,ix].astype(float)
tree=cKDTree(P)
pairs=np.array(sorted(tree.query_pairs(HI)))
d=np.hypot(*(P[pairs[:,0]]-P[pairs[:,1]]).T)
pairs=pairs[d>=LO]; d=d[d>=LO]
# paper must separate two dots: a solid line has no such gap
mid=np.zeros(len(pairs))
for f in (0.45,0.5,0.55):
    mid=np.maximum(mid,dep(P[pairs[:,0]]*(1-f)+P[pairs[:,1]]*f))
paper=mid<0.45*np.minimum(peak[pairs[:,0]],peak[pairs[:,1]])
pairs=pairs[paper]; d=d[paper]
adj=[[] for _ in range(N)]
for (a,b),l in zip(pairs,d): adj[a].append((b,l)); adj[b].append((a,l))
def turn(a,b,c):
    u=P[b]-P[a]; v=P[c]-P[b]
    return abs(np.degrees(np.arctan2(u[0]*v[1]-u[1]*v[0],u@v)))
def cont(a,b):
    # best straight continuation beyond b coming from a
    best=None
    for c,l in adj[b]:
        if c==a: continue
        t=turn(a,b,c)
        if t<=MAXTURN:
            s=t/15+abs(l-4.0)/0.3
            if best is None or s<best: best=s
    return best
cost=[]
for (a,b),l in zip(pairs,d):
    x=cont(a,b); y=cont(b,a)
    cost.append(abs(l-4.0)/0.3+(min(x,8) if x is not None else 8)+(min(y,8) if y is not None else 8))
par=list(range(N))
def find(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
G=[[] for _ in range(N)]
for k in np.argsort(cost,kind='stable'):
    a,b=pairs[k]
    if len(G[a])>=2 or len(G[b])>=2 or find(a)==find(b): continue
    if G[a] and turn(G[a][0],a,b)>MAXTURN: continue
    if G[b] and turn(a,b,G[b][0])>MAXTURN: continue
    G[a].append(b); G[b].append(a); par[find(a)]=find(b)
seen=np.zeros(N,bool); paths=[]
for i in range(N):
    if seen[i] or len(G[i])!=1: continue
    path=[i]; seen[i]=True; prev=-1; cur=i
    while True:
        nx=[j for j in G[cur] if j!=prev]
        if not nx: break
        prev,cur=cur,nx[0]; path.append(cur); seen[cur]=True
    paths.append(path)
def stats(p):
    q=P[p]; st=np.hypot(*np.diff(q,axis=0).T)
    v=np.diff(q,axis=0); ang=np.arctan2(v[:,1],v[:,0]); tr=np.abs((np.degrees(np.diff(ang))+180)%360-180)
    u=v/st[:,None]
    coh=[np.hypot(*u[i:i+6].mean(0)) for i in range(max(1,len(u)-5))]
    return dict(n=len(p),med=float(np.median(st)),std=float(st.std()),turn=float(np.median(tr)) if len(tr) else 0.,
                coh=float(np.median(coh)),nt=float(nt[p].mean()))
ST=[stats(p) for p in paths]
def regular(s): return 3.75<=s['med']<=4.25 and s['std']<=0.30 and s["turn"]<=32 and s["coh"]>=0.75 and s['nt']<=0.5
seed=[p for p,s in zip(paths,ST) if s['n']>=6 and regular(s)]
stub=[p for p,s in zip(paths,ST) if (3<=s["n"]<6 and regular(s))]
json.dump(dict(C=C,pairs_ok=len(pairs),seed=seed,stub=stub,paths=len(paths),all=paths,ST=ST),
          open(W+'raw_chains.json','w'),default=int)
allst=[s for s in ST if s['n']>=3]
hist={}
for s in allst:
    k='3-5' if s['n']<6 else '6-9' if s['n']<10 else '10-19' if s['n']<20 else '20+'
    hist.setdefault(k,[0,0]); hist[k][0]+=1; hist[k][1]+=regular(s)
print('dot candidates',N,'step edges with paper',len(pairs),'paths',len(paths),'seed',len(seed),'stub',len(stub))
print('by length [all, regular]',hist)
dots=sum(len(p) for p in seed); print('dots in seeds',dots,'sec',round(time.time()-t0,1))
im=cv2.imread(R+'atlas.png')
o=(im*0.6+100).clip(0,255).astype(np.uint8)
o=cv2.resize(o,None,fx=1,fy=1)
for p in seed: cv2.polylines(o,[(P[p]*4).astype(np.int32)],False,(0,0,255),1,cv2.LINE_AA,2)
for p in stub: cv2.polylines(o,[(P[p]*4).astype(np.int32)],False,(255,0,0),1,cv2.LINE_AA,2)
cv2.imwrite(W+'seed_overlay.png',o)
