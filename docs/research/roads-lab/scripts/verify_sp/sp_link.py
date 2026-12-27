# grow/join chain ends, connect through town rings, bridge label gaps, mark T junctions; write chains.json
import json, time, numpy as np, cv2
from scipy.spatial import cKDTree
t0=time.time()
R='/tmp/claude-0/s/848456082722/scratchpad/roads/verify/sprun/'; W=R+'m-spacing/work/'; OUT=R+'m-spacing/'
S=3
depth=np.load(W+'depth3.npy'); J=json.load(open(W+'raw_chains.json')); C=J['C']
P=np.array([[c['x'],c['y']] for c in C]); peak=np.array([c['peak'] for c in C],float)
rings=np.array([[r['x'],r['y']] for r in json.load(open(R+'rings.json'))])
tree=cKDTree(P)
# a chain is a list of nodes: ('d',candidate index) | ('r',ring index) | ('j',candidate index of another chain)
paths=[[('d',i) for i in p] for p in J['seed']+J['stub']]
def xy(n): return rings[n[1]] if n[0]=='r' else P[n[1]]
def unit(v):
    l=np.linalg.norm(v); return v/l if l else v
def ang(u,v): return float(np.degrees(np.arccos(np.clip(unit(u)@unit(v),-1,1))))
def dep(q):
    ix=np.clip((q[:,0]*S).astype(int),0,depth.shape[1]-1); iy=np.clip((q[:,1]*S).astype(int),0,depth.shape[0]-1)
    return depth[iy,ix]
def paper_between(i,j):
    q=np.array([P[i]*(1-f)+P[j]*f for f in (.45,.5,.55)])
    return dep(q).max()<0.45*min(peak[i],peak[j])
def tangent(p,back):   # outward unit vector at the end (back=number of nodes looked back)
    return unit(xy(p[-1])-xy(p[max(0,len(p)-1-back)]))
log=dict(extended=0,joined=0,ring_through=0,ring_end=0,gaps=[],tee=0)
# A: grow and join at dot-step distance (tight wiggles the first pass cut)
for EXT,JOIN in ((70,85),(115,115)):
  changed=True
  while changed:
    changed=False
    used={n[1] for p in paths for n in p}
    ends={}
    for k,p in enumerate(paths):
        ends[p[0][1]]=(k,0); ends[p[-1][1]]=(k,1)
    for k in range(len(paths)):
        for side in (0,1):
            p=paths[k]
            if p is None: continue
            q=p if side else p[::-1]; e=q[-1][1]; t=tangent(q,2); best=None
            for j in tree.query_ball_point(P[e],5.0):
                v=P[j]-P[e]; l=np.linalg.norm(v)
                if j==e or l<3.0 or not paper_between(e,j): continue
                a=ang(t,v)
                if j not in used:
                    if a<=EXT and (best is None or a<best[0]): best=(a,j,None)
                elif j in ends:
                    k2,s2=ends[j]; p2=paths[k2]
                    if k2==k or p2 is None or p2[-1 if s2 else 0][1]!=j: continue
                    q2=p2 if s2 else p2[::-1]
                    a2=ang(tangent(q2,2),-v)
                    if max(a,a2)<=JOIN and (best is None or a<best[0]): best=(a,j,k2)
            if best is None: continue
            _,j,k2=best
            if k2 is None:
                paths[k]=q+[('d',j)]; used.add(j); log['extended']+=1
            else:
                p2=paths[k2]; q2=p2 if p2[0][1]==j else p2[::-1]
                paths[k]=q+q2; paths[k2]=None; log['joined']+=1
                ends.pop(j,None); ends[paths[k][-1][1]]=(k,1); ends[paths[k][0][1]]=(k,0)
            changed=True
    paths=[p for p in paths if p is not None]
def occluder(p,q):
    L=np.linalg.norm(q-p); n=int(L*3)
    f=np.linspace(0,1,n)[:,None]; line=p+(q-p)*f
    m=(dep(line)>90)&(np.minimum(f[:,0],1-f[:,0])*L>2.5)
    run=best=0
    for v in m:
        run=run+1 if v else 0; best=max(best,run)
    # ink within 4 px either side of the gap line
    nrm=np.array([-(q-p)[1],(q-p)[0]])/L; band=np.zeros(n,bool)
    for o in np.arange(-4,4.1,0.7): band|=dep(line+nrm*o)>90
    inner=np.minimum(f[:,0],1-f[:,0])*L>3.5
    return (band[inner].mean() if inner.any() else 0.0), best/3.0
def bridge(Lmax):
  global paths
  while True:
    fe=free_ends(); best=None
    if not fe: break
    T=cKDTree(np.array([e[2] for e in fe]))
    for i,j in T.query_pairs(Lmax):
        a,b=fe[i],fe[j]
        if a[0]==b[0]: continue
        v=b[2]-a[2]; L=np.linalg.norm(v)
        m=max(ang(a[3],v),ang(b[3],-v))
        if L<1 or m>100: continue
        occ,run=occluder(a[2],b[2])
        # short breaks may bend; long ones need alignment, or a label covering most of the way
        mutual=all(min(np.linalg.norm(e[2]-x[2]) for e in fe if e[0]!=x[0])>L-0.01 for x in (a,b))
        if not ((L<=14 and m<=70) or (L<=14 and m<=100 and mutual) or (L<=16 and m<=60) or (L<=45 and m<=35) or (occ>=0.6 and m<=55)): continue
        if run>=12: continue                      # ink running along the gap = a solid line, not a cover
        if L>14 and occ<0.15: continue            # a long break with nothing on top of it is a real break
        cost=L/45+m/35
        if best is None or cost<best[0]: best=(cost,a,b,L,m,occ)
    if not best: break
    _,a,b,L,m,occ=best
    log['gaps'].append(dict(len=round(float(L),1),ang=round(m),occ=round(float(occ),2),a=np.round(a[2],1).tolist(),b=np.round(b[2],1).tolist()))
    v=b[2]-a[2]
    f=np.clip(((rings-a[2])@v)/(v@v),0,1); off=np.linalg.norm(rings-(a[2]+v*f[:,None]),axis=1); r=int(off.argmin())
    merge(a[0],a[1],b[0],b[1],[('r',r)] if off[r]<=8 else []); paths=[p for p in paths if p is not None]
#B# town rings. An end within 16 px (measured end-to-ring distances peak at 6-8 px) that heads into the ring
def merge(k1,s1,k2,s2,mid):
    a=paths[k1] if s1 else paths[k1][::-1]
    b=paths[k2][::-1] if s2 else paths[k2]
    paths[k1]=a+mid+b; paths[k2]=None
def free_ends():
    out=[]
    for k,p in enumerate(paths):
        if p is None: continue
        for s in (0,1):
            q=p if s else p[::-1]
            if q[-1][0]=='d': out.append((k,s,xy(q[-1]),tangent(q,4)))
    return out
bridge(16.0)
def town(p,t):
    d=np.hypot(*(rings-p).T)
    for r in np.argsort(d):
        if d[r]>30: break
        a=ang(t,rings[r]-p)
        if d[r]<=9 or (d[r]<=16 and a<=70) or (a<=45 and occluder(p,rings[r])[0]>=0.3): return int(r)
    return None
atring={}
for k,s,p,t in free_ends():
    r=town(p,t)
    if r is not None: atring.setdefault(r,[]).append(p)
for r,lst in atring.items():
    while True:
        here=[e for e in free_ends() if any(np.allclose(e[2],q) for q in lst)]
        best=None; two=len(here)==2
        for i,a in enumerate(here):
            for b in here[i+1:]:
                if a[0]==b[0]: continue
                dev=ang(a[3],-b[3])
                if dev<=(140 if two else 75) and (best is None or dev<best[0]): best=(dev,a,b)
        if not best: break
        _,a,b=best; merge(a[0],a[1],b[0],b[1],[('r',r)]); log['ring_through']+=1
paths=[p for p in paths if p is not None]
# C: gaps under labels, letters and river strokes
bridge(60.0)
# ends that stop at a town take its ring centre
for k,s,p,t in free_ends():
    r=town(p,t)
    if r is not None:
        paths[k]=paths[k]+[('r',r)] if s else [('r',r)]+paths[k]; log['ring_end']+=1
# keep chains with enough dots
nd=lambda p:sum(n[0]=='d' for n in p)
dropped=[p for p in paths if nd(p)<5]; paths=[p for p in paths if nd(p)>=5]
# D: T junctions, a free end that stops beside another chain's dot
owner={n[1]:k for k,p in enumerate(paths) for n in p if n[0]=='d'}
done=[]
for k,s,p,t in free_ends():
    best=None; hidden=False
    for j in tree.query_ball_point(p,9.0):
        if owner.get(j,k)==k: continue
        v=P[j]-p; l=np.linalg.norm(v)
        if ang(t,v)<=60 and (best is None or l<best[0]): best=(l,j)
    if not best:     # junction hidden under a label
        for j in tree.query_ball_point(p,25.0):
            if owner.get(j,k)==k: continue
            v=P[j]-p; l=np.linalg.norm(v)
            if ang(t,v)<=60 and occluder(p,P[j])[0]>=0.3 and (best is None or l<best[0]): best=(l,j)
        if best: hidden=True
    if best and any(np.linalg.norm(p-q)<1 and np.linalg.norm(P[best[1]]-e)<1 for e,q in done): best=None   # mirror of a junction already made
    if best and np.linalg.norm(P[best[1]]-p)<0.5: best=None
    if best:
        done.append((p,P[best[1]]))
        if hidden: log.setdefault('label_tee',[]).append([np.round(p).tolist(),np.round(P[best[1]]).tolist()])
        paths[k]=paths[k]+[('j',best[1])] if s else [('j',best[1])]+paths[k]; log['tee']+=1
# last: an end still open, 22 px or less from a town with a label over most of the way, goes in
owner={n[1]:k for k,p in enumerate(paths) for n in p if n[0]=='d'}
for k,s_,p,t in free_ends():
    d=np.hypot(*(rings-p).T); r=int(d.argmin())
    if d[r]<=22 and occluder(p,rings[r])[0]>=0.5:
        paths[k]=paths[k]+[('r',r)] if s_ else [('r',r)]+paths[k]; log['ring_end']+=1
        log.setdefault('late_town',[]).append([np.round(p).tolist(),np.round(rings[r]).tolist()])
def strip(p):   # a junction node that repeats a neighbour is not a second point
    out=[p[0]]
    for n in p[1:]:
        if np.linalg.norm(xy(n)-xy(out[-1]))>0.5: out.append(n)
    return out
log['merged_at_end']=0
while True:
    ends=[(k,s,xy(p[-1] if s else p[0])) for k,p in enumerate(paths) if p is not None for s in (0,1)]
    hit=None
    for i,(k,s,q) in enumerate(ends):
        same=[e for e in ends if np.linalg.norm(e[2]-q)<0.5]
        if len(same)==2 and same[0][0]!=same[1][0]: hit=same; break
    if not hit: break
    (k1,s1,_),(k2,s2,_)=hit; merge(k1,s1,k2,s2,[]); paths=[p for p in paths if p is not None]; log['merged_at_end']+=1
paths=[strip(p) for p in paths]
paths.sort(key=lambda p:-nd(p))
chains=[]
for c,p in enumerate(paths):
    q=np.array([xy(n) for n in p]); st=np.hypot(*np.diff(q,axis=0).T)
    step=[s for s,a,b in zip(st,p,p[1:]) if a[0]=='d' and b[0]=='d' and s<=5.0]
    v=np.diff(q,axis=0)/st[:,None]
    coh=float(np.median([np.hypot(*v[i:i+6].mean(0)) for i in range(max(1,len(v)-5))]))
    chains.append(dict(id=f'sp{c+1:03d}',pts=np.round(q,2).tolist(),n_dots=len({n[1] for n in p if n[0]=='d'}),mean_spacing=round(float(np.mean(step)),3),
        length_px=round(float(st.sum()),1),dot_run_px=round(float(sum(step)),1),coherence=round(coh,3),
        via_rings=[np.round(rings[n[1]],1).tolist() for n in p if n[0]=='r']))
json.dump(chains,open(OUT+'chains.json','w'))
log['dropped_short']=[[np.round(xy(p[0])).tolist(),nd(p)] for p in dropped]
json.dump(log,open(W+'link_log.json','w'))
L=np.array([c['length_px'] for c in chains]); D=np.array([c['dot_run_px'] for c in chains])
g=np.array([x['len'] for x in log['gaps']])
print('chains',len(chains),'dots',sum(c['n_dots'] for c in chains),'length',round(float(L.sum())),'dot-step length',round(float(D.sum())))
print({k:(v if k not in ('gaps','dropped_short') else len(v)) for k,v in log.items()})
if len(g): print('gap len min/med/max',g.min(),np.median(g),g.max())
print('mean spacing over chains',np.percentile([c['mean_spacing'] for c in chains],[0,50,100]),'coherence pct',np.percentile([c['coherence'] for c in chains],[0,5,50]).round(3))
print('sec',round(time.time()-t0,1))
print('dropped',log['dropped_short'])
