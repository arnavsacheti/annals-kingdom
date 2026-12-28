# Chain the matched-filter dots: strict 4 px pitch links -> pitch tracking into weak peaks ->
# tangent-coherent gap bridging (26 px, 42 px over text/ring masks) -> through-town stitching.
# A link or bridge is refused when the paper between its ends is inked (solid coast/river lines).
import sys, json, time, numpy as np, cv2
sys.path.insert(0,'/tmp/claude-0/s/848456082722/scratchpad/roads/scripts')
from matched_lib import *
from scipy.spatial import cKDTree
T0=time.time()
PITCH=json.load(open(OUT+'/dots20.json'))['sp_median']
g,n,s=load(); t,w=disc_template(); sc=masked_ncc(n,t,w)
z=np.load(OUT+'/work/cand.npz'); text=z['text']
P=z['P'].astype(float); N_strong=len(P)
# weak peaks (no masks): only reachable by tracking a chain at the dot pitch
pk=nms(sc,0.38,1); W=np.array([(x,y) for x,y,_ in pk]); Ws=np.array([v for *_,v in pk])
WF=features(g,n,s,W)
wk=(WF['contrast']>=55)&(WF['ink']<=115)&(WF['darkfrac']<=0.45)&(~WF['opposite'])
W,Ws=W[wk],Ws[wk]; Wtree=cKDTree(W)
stree=cKDTree(P)
rings=json.load(open(f'{R}/rings.json'))
RC=np.array([(r['x']-0.5,r['y']-0.5) for r in rings]); RR=np.array([6 if r['kind']=='plain' else 8 for r in rings])
def in_ring(p):
    d=np.hypot(*(RC-p).T); i=d.argmin(); return d[i]<=RR[i]
ring_mask_tree=cKDTree(RC)
pts=[p for p in P]           # node list; weak nodes get appended
def val(xy): return sample(g,np.array(xy,float)[:,0:1].T,np.array(xy,float)[:,1:2].T)[0]
def bgink(p):
    a=np.linspace(0,2*np.pi,24,endpoint=False)
    ring=val(np.c_[p[0]+2.7*np.cos(a),p[1]+2.7*np.sin(a)])
    return float(np.percentile(ring,75)), float(val([p])[0])
def paper_between(a,b):
    ba,ia=bgink(a); bb,ib=bgink(b)
    mid=val([a+(b-a)*f for f in (0.45,0.5,0.55)]).mean()
    return mid > (ia+ib)/2 + 0.45*((ba+bb)/2-(ia+ib)/2)
def dark_run(a,b):
    """fraction and longest run (px) of line-dark samples strictly between two chain ends"""
    L=np.linalg.norm(b-a)
    if L<7: return 0.0,0.0
    u=(b-a)/L; ds=np.arange(3,L-3,0.5)
    if len(ds)==0: return 0.0,0.0
    Q=np.array([a+u*d for d in ds])
    dark=(val(Q)<95)&(text[np.clip(np.round(Q[:,1]).astype(int),0,text.shape[0]-1),np.clip(np.round(Q[:,0]).astype(int),0,text.shape[1]-1)]==0)
    run=best=0
    for v in dark:
        run=run+1 if v else 0; best=max(best,run)
    return float(dark.mean()), best*0.5
# ---- 1. strict pitch links ----
tree=cKDTree(P)
E=[]
for i,j in tree.query_pairs(PITCH+0.8):
    d=np.linalg.norm(P[i]-P[j])
    if d>=PITCH-0.7: E.append((abs(d-PITCH),i,j))
E.sort()
adj={i:[] for i in range(len(P))}
par=list(range(len(P)))
def find(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
def cosv(a,b): return float(a@b/(np.linalg.norm(a)*np.linalg.norm(b)+1e-9))
linked_checks=0; refused_solid=0
# two passes: straight continuations first, so side noise cannot steal a dot's second slot
for minturn in (-0.80,-0.30):
    for _,i,j in E:
        if j in adj[i] or find(i)==find(j) or len(adj[i])>1 or len(adj[j])>1: continue
        ok=True
        for a,b in ((i,j),(j,i)):
            if adj[a] and cosv(pts[adj[a][0]]-pts[a],pts[b]-pts[a])>minturn: ok=False
        if not ok: continue
        if not paper_between(pts[i],pts[j]): refused_solid+=1; continue
        adj[i].append(j); adj[j].append(i); par[find(i)]=find(j)
def paths():
    seen=set(); out=[]
    for i in adj:
        if i in seen or len(adj[i])==2: continue
        path=[i]; seen.add(i); prev=None; cur=i
        while True:
            nx=[k for k in adj[cur] if k!=prev and k not in seen]
            if not nx: break
            prev,cur=cur,nx[0]; path.append(cur); seen.add(cur)
        out.append(path)
    return out
frags=[p for p in paths() if len(p)>=2]
n_frag1=sum(len(f)>=3 for f in frags)
# ---- 2. track each end at the dot pitch into weak peaks / loose strong dots ----
used={k for f in frags for k in f}
weak_used=set()
def tangent(path,end,k=5):
    seq=path[::-1] if end==0 else path           # end of interest last
    tail=seq[-k:]; v=pts[tail[-1]]-pts[tail[0]]
    return v/(np.linalg.norm(v)+1e-9)
frags=sorted([f for f in frags if len(f)>=3],key=len,reverse=True)+[f for f in frags if len(f)<3]
owner={k:fi for fi,f in enumerate(frags) for k in f}
tracked=0; weak_tail=set()
for fi,f in enumerate(frags):
    if len(f)<3: continue
    for end in (0,1):
        while True:
            e=f[0] if end==0 else f[-1]; u=tangent(f,end,4); p=pts[e]
            pred=p+u*PITCH
            best=None
            for k in stree.query_ball_point(pred,1.7):
                if k not in used:
                    c=np.linalg.norm(P[k]-pred)
                    if best is None or c<best[0]: best=(c,'s',k,P[k])
            if best is None:
                for k in Wtree.query_ball_point(pred,1.6):
                    q=W[k]
                    if k in weak_used or in_ring(q): continue
                    if stree.query(q)[0]<1.8: continue
                    c=np.linalg.norm(q-pred)-Ws[k]
                    nxt=q+(q-p)/(np.linalg.norm(q-p)+1e-9)*PITCH
                    if Wtree.query(nxt)[0]<=1.5 or stree.query(nxt)[0]<=1.5: c-=1.0
                    if best is None or c<best[0]: best=(c,'w',k,q)
            if best is None: break
            _,kind,k,q=best; d=np.linalg.norm(q-p)
            if not (PITCH-1.0<=d<=PITCH+1.2) or cosv(q-p,u)<0.5 or not paper_between(p,q): break
            if kind=='s': node=k
            else:
                node=len(pts); pts.append(q); weak_used.add(k)
            used.add(node); tracked+=1; owner[node]=fi
            if kind=='w': weak_tail.add(node)
            f.insert(0,node) if end==0 else f.append(node)
frags=[f for f in frags if len(f)>=3]
# ---- 3. bridge gaps with direction coherence ----
def masked_between(a,b):
    for f in np.linspace(0,1,9):
        q=a+(b-a)*f; x,y=int(round(q[0])),int(round(q[1]))
        if text[y,x] or in_ring(q): return True
    return False
ends=[(fi,e) for fi in range(len(frags)) for e in (0,1)]
EP=np.array([pts[frags[fi][0 if e==0 else -1]] for fi,e in ends])
etree=cKDTree(EP); C=[]; bridge_refused=0
for a,b in etree.query_pairs(42):
    (fa,ea),(fb,eb)=ends[a],ends[b]
    if fa==fb: continue
    pa,pb=EP[a],EP[b]; gap=np.linalg.norm(pb-pa)
    if gap>26 and not masked_between(pa,pb): continue
    ta,tb=tangent(frags[fa],ea,6),tangent(frags[fb],eb,6)
    ga=(pb-pa)/(gap+1e-9)
    if gap<=6.5: co=cosv(ta,-tb); 
    else: co=min(float(ta@ga),float(tb@-ga))
    if gap<=9 and cosv(ta,-tb)>-0.4 and paper_between(pa,pb): co=max(co,0.55)
    if co<0.55: continue
    la,lb=len(frags[fa]),len(frags[fb])
    if gap>14 and min(la,lb)<4: continue
    if gap>26 and min(la,lb)<6: continue
    frac,run=dark_run(pa,pb)
    if frac>0.45 or run>5: bridge_refused+=1; continue     # would ride along / through heavy ink
    C.append((gap*(2-co)/(1+0.02*min(la,lb,30)),a,b,float(gap)))
C.sort()
link={}; par2=list(range(len(frags)))
def find2(i):
    while par2[i]!=i: par2[i]=par2[par2[i]]; i=par2[i]
    return i
def join(a,b,via=None):
    fa,fb=ends[a][0],ends[b][0]
    link[a]=(b,via); link[b]=(a,via); par2[find2(fa)]=find2(fb)
for _,a,b,gap in C:
    if a in link or b in link or find2(ends[a][0])==find2(ends[b][0]): continue
    join(a,b)
n_bridges=len(link)//2
# 3a. retry free ends with up to 3 tail dots cut off (a stray coast peak bends the end tangent)
n_trim=0; T=[]
def trimmed_end(fi,e,k):
    f=frags[fi]; g_=f[k:] if e==0 else f[:len(f)-k]
    return pts[g_[0 if e==0 else -1]], tangent(g_,e,6)
for a,b in etree.query_pairs(34):
    (fa,ea),(fb,eb)=ends[a],ends[b]
    if a in link or b in link or fa==fb or min(len(frags[fa]),len(frags[fb]))<8: continue
    for ka in range(4):
        for kb in range(4):
            if ka+kb==0: continue
            pa,ta=trimmed_end(fa,ea,ka); pb,tb=trimmed_end(fb,eb,kb)
            gap=np.linalg.norm(pb-pa)
            if not 6.5<gap<=26: continue
            ga=(pb-pa)/gap; co=min(float(ta@ga),float(tb@-ga))
            frac,run=dark_run(pa,pb)
            if co<0.8 or frac>0.45 or run>5: continue
            T.append((ka+kb+3*(1-co),a,b,ka,kb))
for _,a,b,ka,kb in sorted(T):
    (fa,ea),(fb,eb)=ends[a],ends[b]
    if a in link or b in link or find2(fa)==find2(fb): continue
    for fi,e,k,end_id in ((fa,ea,ka,a),(fb,eb,kb,b)):
        if k:
            if e==0: del frags[fi][:k]
            else: del frags[fi][-k:]
            EP[end_id]=pts[frags[fi][0 if e==0 else -1]]; n_trim+=k
    join(a,b)
# 3c. dot walk: join free ends through weak peaks spaced at the pitch (tight coast-hugging bends)
import heapq
ND=np.vstack([P,W]); NS=np.r_[np.ones(len(P)),Ws]; NT=cKDTree(ND)
def clear(q,r):
    d=np.linalg.norm(r-q)
    if d<=PITCH+1.0: return paper_between(q,r)
    return paper_between(q,(q+r)/2) or paper_between((q+r)/2,r)   # one missed dot sits in the middle
def walk(a_pt,b_pt):
    """cheapest dot path a->b: steps at the pitch, at most one double step (a missed dot)"""
    if np.linalg.norm(b_pt-a_pt)<9: return None
    best={}; H=[(0.0,0,0,[a_pt])]; c=0
    while H:
        cost,_,skip,path=heapq.heappop(H)
        q=path[-1]; db=np.linalg.norm(b_pt-q)
        if len(path)>2 and PITCH-0.8<=db<=(PITCH+1.0 if skip else 9.0) and clear(q,b_pt): return path[1:]
        if len(path)>12: continue
        for j in NT.query_ball_point(q,PITCH+1.0 if skip else 9.0):
            r=ND[j]; d=np.linalg.norm(r-q); sk=int(d>PITCH+1.0)
            if d<PITCH-0.8 or (sk and d<7.0) or in_ring(r): continue
            if len(path)>1 and cosv(q-path[-2],r-q)<0.2: continue
            if not clear(q,r): continue
            nc=cost+(d-PITCH*(1+sk))**2+(1-NS[j])+0.1+4*sk
            key=(j,skip|sk)
            if nc<best.get(key,1e9):
                best[key]=nc; c+=1; heapq.heappush(H,(nc,c,skip|sk,path+[r]))
    return None
n_walk=0; walked=0
for gap,a,b in sorted((float(np.linalg.norm(EP[a]-EP[b])),a,b) for a,b in etree.query_pairs(40)):
    fa,fb=ends[a][0],ends[b][0]
    if a in link or b in link or find2(fa)==find2(fb) or min(len(frags[fa]),len(frags[fb]))<6: continue
    path=None
    for k in sorted(((ka,kb) for ka in range(4) for kb in range(4)),key=sum):
        pa,_=trimmed_end(fa,ends[a][1],k[0]); pb,_=trimmed_end(fb,ends[b][1],k[1])
        path=walk(pa,pb)
        if path and len(path)*PITCH<=1.5*np.linalg.norm(pb-pa)+8: break
        path=None
    if not path: continue
    for fi,e,cut,end_id in ((fa,ends[a][1],k[0],a),(fb,ends[b][1],k[1],b)):
        if cut:
            if e==0: del frags[fi][:cut]
            else: del frags[fi][-cut:]
            EP[end_id]=pts[frags[fi][0 if e==0 else -1]]
    for q in path:
        node=len(pts); pts.append(q)
        if ends[a][1]==0: frags[fa].insert(0,node)
        else: frags[fa].append(node)
    EP[a]=path[-1]; walked+=len(path); n_walk+=1
    join(a,b)
# 3b. corner hidden under a label: the two end tangents meet inside masked text
K=[]
for a,b in etree.query_pairs(30):
    (fa,ea),(fb,eb)=ends[a],ends[b]
    if a in link or b in link or fa==fb or min(len(frags[fa]),len(frags[fb]))<4: continue
    pa,pb=EP[a],EP[b]; ta,tb=tangent(frags[fa],ea,6),tangent(frags[fb],eb,6)
    M=np.array([ta,-tb]).T
    if abs(np.linalg.det(M))<0.5: continue
    la_,lb_=np.linalg.solve(M,pb-pa)
    X=pa+ta*la_; mu=float((X-pb)@tb)
    if not (-6<=la_<=24 and -6<=mu<=24): continue
    if not (masked_between(pa,X) or masked_between(X,pb)): continue
    if max(dark_run(pa,X)[1],dark_run(X,pb)[1])>3: continue
    K.append((abs(la_)+abs(mu),a,b,X if min(la_,mu)>=0 else None))
n_corner=0
for _,a,b,X in sorted(K,key=lambda k:k[0]):
    if a in link or b in link or find2(ends[a][0])==find2(ends[b][0]): continue
    join(a,b,via=X); n_corner+=1
# ---- 4. stitch through ring-dots (towns) ----
at={}
for a in range(len(ends)):
    fi,_=ends[a]
    if a in link or len(frags[fi])<3: continue
    d,i=ring_mask_tree.query(EP[a])
    if d<=RR[i]+11: at.setdefault(int(i),[]).append(a)
n_stitch=0
for i,L in at.items():
    pairs=[]
    for x in range(len(L)):
        for y in range(x+1,len(L)):
            a,b=L[x],L[y]; co=float(tangent(frags[ends[a][0]],ends[a][1],6)@-tangent(frags[ends[b][0]],ends[b][1],6))
            pairs.append((-co,a,b))
    for mco,a,b in sorted(pairs):
        if a in link or b in link or find2(ends[a][0])==find2(ends[b][0]): continue
        if len(L)>2 and -mco<0.3: continue
        join(a,b,via=RC[i]); n_stitch+=1
# ---- assemble ----
done=set(); chains=[]
for fi in range(len(frags)):
    if fi in done: continue
    # walk to an open end
    cur,e=fi,0
    for _ in range(len(frags)+1):
        a=cur*2+e
        if a not in link: break
        b=link[a][0]; cur,e=ends[b][0],1-ends[b][1]
    seq=[]; gaps=[]; dots=[]
    f,inp=cur,e
    while True:
        done.add(f)
        run=frags[f] if inp==0 else frags[f][::-1]
        seq+=[pts[k] for k in run]; dots+=[pts[k] for k in run]
        out=f*2+(1-inp)
        if out not in link: break
        b,via=link[out]
        nf,ne=ends[b]
        a_pt=pts[run[-1]]; b_pt=pts[frags[nf][0 if ne==0 else -1]]
        gaps.append(dict(len=round(float(np.linalg.norm(b_pt-a_pt)),1),at=[round(float(v)+0.5,1) for v in (a_pt+b_pt)/2],town=bool(ring_mask_tree.query((a_pt+b_pt)/2)[0]<=16)))
        if via is not None: seq.append(via)
        f,inp=nf,ne
        if f in done: break
    sp=[np.linalg.norm(dots[k+1]-dots[k]) for k in range(len(dots)-1)]
    sp=np.array([v for v in sp if v<=PITCH+1.2])
    L=float(sum(np.linalg.norm(seq[k+1]-seq[k]) for k in range(len(seq)-1)))
    spur=any(ring_mask_tree.query(V_)[0]<=13 for V_ in (seq[0],seq[-1]))
    if not ((len(dots)>=6 and len(sp)>=4) or (spur and len(dots)>=3 and len(sp)>=2)): continue
    med=float(np.median(sp))
    if not (PITCH-0.4<=med<=PITCH+0.4) or (np.abs(sp-PITCH)<=0.6).mean()<0.6: continue
    V=np.array(dots); ext=float(np.hypot(*(V.max(0)-V.min(0))))
    if ext<(7 if spur else 18): continue
    chains.append(dict(spur_only=bool(len(dots)<6),pts=[[round(float(p[0])+0.5,2),round(float(p[1])+0.5,2)] for p in seq],n_dots=len(dots),
                       mean_spacing=round(float(sp.mean()),3),length=round(L,1),gaps=gaps))
chains.sort(key=lambda c:-c['length'])
for i,c in enumerate(chains): c['id']=i
json.dump([dict(id=c['id'],pts=c['pts'],n_dots=c['n_dots'],mean_spacing=c['mean_spacing']) for c in chains],open(OUT+'/chains.json','w'))
json.dump({c['id']:dict(length=c['length'],gaps=c['gaps']) for c in chains},open(OUT+'/work/gaps.json','w'))
tot=sum(c['length'] for c in chains); gl=[g_['len'] for c in chains for g_ in c['gaps']]
st=dict(pitch=PITCH,strong_candidates=N_strong,weak_pool=int(len(W)),links_refused_solid=refused_solid,bridges_refused_ink=bridge_refused,
        fragments_step1=n_frag1,dots_added_by_tracking=tracked,hooked_tails_trimmed=n_trim,bridges=n_bridges,town_stitches=n_stitch,corner_bridges=n_corner,walk_bridges=n_walk,dots_added_by_walk=walked,chains=len(chains),short_spurs=sum(c['spur_only'] for c in chains),
        dots_in_chains=sum(c['n_dots'] for c in chains),length_px=round(tot,1),length_in_gaps_px=round(sum(gl),1),runtime_s=round(time.time()-T0,2))
print(st); json.dump(st,open(OUT+'/work/chain_stats.json','w'))
