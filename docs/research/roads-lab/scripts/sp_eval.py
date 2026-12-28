# QA + comparison with the old traces and the Sun Road; writes eval.json
import json, numpy as np, cv2
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'; D='/home/user/annals-kingdom/maps-site/data/'
ch=json.load(open(R+'m-spacing/chains.json'))
A=json.load(open(W+'cands.json')); C=json.load(open(W+'raw_chains.json'))['C']
def dense(q,h=0.5):
    out=[q[0]]
    for a,b in zip(q[:-1],q[1:]):
        n=max(1,int(np.ceil(np.linalg.norm(b-a)/h)))
        out+=list(a+(b-a)*np.linspace(0,1,n+1)[1:,None])
    return np.array(out)
DP=[dense(np.array(c['pts'])) for c in ch]; ALL=np.vstack(DP); lab=np.concatenate([np.full(len(d),i) for i,d in enumerate(DP)]); T=cKDTree(ALL)
res={}
# spikes (reversals) in chain order
spk=[]
for c in ch:
    q=np.array(c['pts']); v=np.diff(q,axis=0); v/=np.linalg.norm(v,axis=1)[:,None]
    for i in np.nonzero((v[:-1]*v[1:]).sum(1)<-0.64)[0]: spk.append((c['id'],np.round(q[i+1]).astype(int).tolist()))
res['reversals_over_130deg']=spk
# unchained gated dots that still have 2+ unchained-or-chained step neighbours = possible misses
P=np.array([[c['x'],c['y']] for c in C]); used=cKDTree(np.vstack([np.array(c['pts']) for c in ch])).query(P)[0]<0.05
U=P[~used]; tu=cKDTree(U)
pairs=tu.query_pairs(4.5); par=list(range(len(U)))
def f(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
for a,b in pairs:
    if np.linalg.norm(U[a]-U[b])>=3.4: par[f(a)]=f(b)
from collections import defaultdict
g=defaultdict(list)
for i in range(len(U)): g[f(i)].append(i)
runs=[(len(v),np.round(U[v].mean(0)).astype(int).tolist(),round(float(T.query(U[v])[0].mean()),1)) for v in g.values() if len(v)>=4]
res['unchained_runs_ge4_(n,centre,mean_dist_to_chain)']=sorted(runs,reverse=True)
res['dot_candidates_loose']=len(A); res['dot_candidates_gated']=len(C); res['dot_candidates_unchained']=int((~used).sum())
# comparisons
def cmp(V):
    d,i=T.query(V); return d,lab[i]
tr=json.load(open(D+'traced-roads.json'))
V=np.array([p for l in tr for p in l],float); d,_=cmp(V)
lm=[float(np.median(cmp(np.array(l,float))[0])) for l in tr]
res['traced_roads']=dict(n_lines=len(tr),n_vertices=len(V),median=float(np.median(d)),p90=float(np.percentile(d,90)),max=float(d.max()),
    frac_within_3=float((d<=3).mean()),frac_within_8=float((d<=8).mean()),frac_within_25=float((d<=25).mean()),
    lines_median_over_25=sum(m>25 for m in lm),dense_median=float(np.median(cmp(np.vstack([dense(np.array(l,float),4) for l in tr]))[0])))
# reverse: how much of our chain length lies near any old trace
TT=cKDTree(np.vstack([dense(np.array(l,float),1) for l in tr if len(l)>1]))
rd=TT.query(ALL)[0]; res['chain_length_frac_within_10_of_old_trace']=float((rd<=10).mean()); res['chain_length_frac_within_25_of_old_trace']=float((rd<=25).mean())
for way in json.load(open(D+'named-ways.json')):
    V=np.array(way['pts'],float); d,l=cmp(V)
    res.setdefault('named_ways',{})[way['name']]=dict(n=len(V),median=float(np.median(d)),p90=float(np.percentile(d,90)),max=float(d.max()),
        per_vertex=[[int(a),int(b),round(float(x),1),ch[k]['id']] for (a,b),x,k in zip(V,d,l)])
# C1 north coast: chain passing Epeshu .. Tamaron
towns={'Lepon':(1143,1421),'Epeshu':(1236,1415),'Sokundo':(1474,1445),'Kanae':(1521,1491),'Rhup':(1571,1548),'Tamaron':(1653,1556)}
rings=np.array([[r['x'],r['y']] for r in json.load(open(R+'rings.json'))])
cx={}
for n,p in towns.items():
    r=rings[np.hypot(*(rings-p).T).argmin()]; d,i=T.query(r); cx[n]=dict(ring=r.round(1).tolist(),dist=round(float(d),1),chain=ch[lab[i]]['id'])
res['c1_towns']=cx
c=next(c for c in ch if c['id']==cx['Epeshu']['chain']); q=np.array(c['pts'])
idx={n:int(np.argmin(np.linalg.norm(q-v['ring'],axis=1))) for n,v in cx.items() if v['chain']==c['id']}
i0,i1=sorted((idx['Epeshu'],idx['Tamaron'])); seg=q[i0:i1+1]; st=np.hypot(*np.diff(seg,axis=0).T)
res['c1_epeshu_to_tamaron']=dict(chain=c['id'],idx=idx,length_px=float(st.sum()),n_pts=len(seg),
    gaps_over_6px=[[round(float(s),1),np.round(seg[i]).astype(int).tolist(),np.round(seg[i+1]).astype(int).tolist()] for i,s in enumerate(st) if s>6])
json.dump(res,open(W+'eval.json','w'),indent=1)
r2={k:v for k,v in res.items() if k!='named_ways'}; print(json.dumps(r2))
for n,v in res['named_ways'].items():
    print(n,{k:v[k] for k in ('n','median','p90','max')}); print(v['per_vertex'])
