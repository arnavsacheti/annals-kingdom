# method "morph": FFT notch on hatching -> black top-hat -> glyph/solid-line masks -> dot blobs -> chains
import sys, json, time, numpy as np, cv2
from scipy.spatial import cKDTree
from scipy import ndimage as ndi

T0=time.time()
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'; W=OUT+'/work'
USE_NOTCH='--no-notch' not in sys.argv
USE_TEXT='--no-text' not in sys.argv
USE_GUARD='--no-guard' not in sys.argv   # ablation: solid-component filter and paper-midpoint test
TAG=('' if USE_NOTCH else '-nonotch')+('' if USE_TEXT else '-notext')+('' if USE_GUARD else '-noguard')+('-hardmask' if '--hard-mask' in sys.argv else '')
bgr=cv2.imread(R+'/atlas.png'); H,Wd=bgr.shape[:2]
g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY).astype(np.float32)

# ---- 1. hatch stripes: period 8 px in x and in y (peak at (1/8,1/8) cyc/px)
yy,xx=np.mgrid[0:H,0:Wd].astype(np.float32)
paper=(g>100).astype(np.float32)
bgm=cv2.GaussianBlur(g*paper,(0,0),4)/(cv2.GaussianBlur(paper,(0,0),4)+1e-6)
hp=np.where(paper>0,g-bgm,0).astype(np.float32)
th=2*np.pi*(xx+yy)/8
re=cv2.GaussianBlur(hp*np.cos(th),(0,0),7); im=cv2.GaussianBlur(hp*np.sin(th),(0,0),7)
amp=2*np.hypot(re,im)/(cv2.GaussianBlur(paper,(0,0),7)+1e-6)
hatch=(amp>5).astype(np.uint8)
hatch=cv2.morphologyEx(hatch,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
hatch=cv2.morphologyEx(hatch,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
del th,re,im,yy,xx
pad=64
gp=cv2.copyMakeBorder(g,pad,pad,pad,pad,cv2.BORDER_REFLECT)
F=np.fft.fft2(gp)
fy=np.fft.fftfreq(gp.shape[0]).astype(np.float32)[:,None]; fx=np.fft.fftfreq(gp.shape[1]).astype(np.float32)[None,:]
notch=np.ones(gp.shape,np.float32)
for k in (1,2,3,4):
    for s in (1,-1):
        dx=(fx-s*k/8+0.5)%1-0.5; dy=(fy-s*k/8+0.5)%1-0.5
        notch*=1-np.exp(-(dx*dx+dy*dy)/(2*0.014**2))
gn=np.real(np.fft.ifft2(F*notch)).astype(np.float32)[pad:-pad,pad:-pad]
del F,notch,gp
blend=cv2.GaussianBlur(hatch.astype(np.float32),(0,0),2)
gf=g*(1-blend)+gn*blend if USE_NOTCH else g.copy()
def stripe_amp(a):
    y,x=np.mgrid[0:100,0:100]; p=a[200:300,150:250]; p=p-p.mean()
    return float(2*abs((p*np.exp(-2j*np.pi*(x+150+y+200)/8)).mean()))
stripe_before,stripe_after=stripe_amp(g),stripe_amp(gf)

# ---- 2. black top-hat at dot scale
SE=lambda d: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(d,d))
bh=cv2.morphologyEx(gf,cv2.MORPH_BLACKHAT,SE(7))

# ---- 3. solid-line mask and glyph (text) mask, from 1x components
bh11=cv2.morphologyEx(gf,cv2.MORPH_BLACKHAT,SE(11))
ink=((bh11>55)|(gf<70)).astype(np.uint8)
n,lab,st,cen=cv2.connectedComponentsWithStats(ink,8)
ext=np.maximum(st[:,2],st[:,3]); area=st[:,4]
dist=cv2.distanceTransform(ink,cv2.DIST_L2,3)
sw=2*ndi.maximum(dist,lab,np.arange(n))           # max stroke width
solid_ids=(ext>=14); solid_ids[0]=False
solid=solid_ids[lab].astype(np.uint8)
long_ink=((ext>48)&(np.arange(n)>0))[lab].astype(np.uint8)   # rivers, coasts, graticule; not letters
# glyph-like: letter sized, stroke-like, not a long line
x_,y_,w_,h_=st[:,0],st[:,1],st[:,2],st[:,3]
gl=(ext>=6)&(ext<=48)&(area>=10)&(sw<=12)&(area/np.maximum(w_*h_,1)>0.12)&(np.minimum(w_,h_)>=2)
gl[0]=False
gi=np.nonzero(gl)[0]
gc=cen[gi]; gs=np.maximum(w_[gi],h_[gi]).astype(float)
tree=cKDTree(gc); inword=np.zeros(len(gi),bool)
for i,p in enumerate(gc):
    for j in tree.query_ball_point(p,min(4.0*gs[i],110)):
        if j!=i and 0.55<gs[j]/gs[i]<1.8: inword[i]=True; break
words=gi[inword]
text=np.zeros((H,Wd),np.uint8)
for c in words:
    x,y,w,h=st[c,:4]
    text[max(0,y-int(0.45*h)-1):min(H,y+h+2), max(0,x-2):min(Wd,x+w+2)]=1
if not USE_TEXT: text[:]=0

rings=np.array([(q['x'],q['y']) for q in json.load(open(R+'/rings.json'))])   # settlement rings (scripts/rings.py)

# ---- 4. dot blobs on the 3x upsampled top-hat
U=3
bu=cv2.resize(bh,None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC)
m=(bu>45).astype(np.uint8)
n2,l2,st2,_=cv2.connectedComponentsWithStats(m,8)
cands=[]
def try_blob(sub,resp,ox,oy,depth=0):
    ys,xs=np.nonzero(sub)
    peak=np.percentile(resp[ys,xs],90)
    hm=sub&(resp>peak*0.5)
    k,l,s,_=cv2.connectedComponentsWithStats(hm.astype(np.uint8),8)
    for i in range(1,k):
        x,y,w,h,a=s[i]
        d=2*np.sqrt(a/np.pi)/U
        piece=l[y:y+h,x:x+w]==i; rs=resp[y:y+h,x:x+w]
        if 1.6<=d<=3.6 and max(w,h)<=1.9*min(w,h) and a>=0.55*w*h and max(w,h)<=4.6*U:
            yy_,xx_=np.nonzero(piece); wt=rs[yy_,xx_]
            cands.append(((ox+x+(xx_*wt).sum()/wt.sum()+0.5)/U,(oy+y+(yy_*wt).sum()/wt.sum()+0.5)/U,d,float(np.percentile(wt,90))))
        elif depth<2 and max(w,h)<=16*U and (d>2.6 or max(w,h)>1.9*min(w,h)):
            sub2=piece&(rs>np.percentile(rs[piece],90)*(0.65+0.15*depth))
            if sub2.sum()>3: try_blob(sub2,rs,ox+x,oy+y,depth+1)
for i in range(1,n2):
    x,y,w,h,a=st2[i]
    if a<10 or max(w,h)>16*U: continue
    try_blob(l2[y:y+h,x:x+w]==i,bu[y:y+h,x:x+w],x,y)
del bu,m,l2
C=np.array(cands)
P=C[:,:2]; peak=C[:,3]
def at(img,p): 
    return img[np.clip(p[...,1].astype(int),0,H-1),np.clip(p[...,0].astype(int),0,Wd-1)]
# drop blobs that are part of a long (solid) component: rivers, coasts, graticule, letter strokes
on_solid=at(solid,P).astype(bool)&USE_GUARD
P,peak,C=P[~on_solid],peak[~on_solid],C[~on_solid]
in_text=at(text,P).astype(bool)

def mid_is_paper(a,b):
    # a link between two dots needs a gap of paper; along a solid line the midpoint stays inked
    mv=cv2.getRectSubPix(bh,(1,1),(float((a[0]+b[0])/2-0.5),float((a[1]+b[1])/2-0.5)))[0,0]
    pa=cv2.getRectSubPix(bh,(1,1),(float(a[0]-0.5),float(a[1]-0.5)))[0,0]
    pb=cv2.getRectSubPix(bh,(1,1),(float(b[0]-0.5),float(b[1]-0.5)))[0,0]
    return mv<0.72*min(pa,pb) or not USE_GUARD

# ---- 5. chains: greedy shortest-regular links, degree<=2, turn<=60 deg
S0=3.97
def link(P,allow):
    t=cKDTree(P); E=[]
    for i,j in t.query_pairs(5.9):
        d=np.hypot(*(P[i]-P[j]))
        if d<2.7 or not(allow[i] and allow[j]) or not mid_is_paper(P[i],P[j]): continue
        E.append((abs(d-S0),i,j))
    E.sort()
    adj=[[] for _ in range(len(P))]; par=list(range(len(P)))
    def find(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    def turn_ok(i,j):
        for k in adj[i]:
            u=P[i]-P[k]; v=P[j]-P[i]
            if np.dot(u,v)<0.5*np.linalg.norm(u)*np.linalg.norm(v): return False
        return True
    for _,i,j in E:
        if len(adj[i])<2 and len(adj[j])<2 and find(i)!=find(j) and turn_ok(i,j) and turn_ok(j,i):
            adj[i].append(j); adj[j].append(i); par[find(i)]=find(j)
    seen=set(); chains=[]
    for i in range(len(P)):
        if len(adj[i])==1 and i not in seen:
            c=[i]; seen.add(i); prev=-1
            while True:
                nx=[k for k in adj[c[-1]] if k!=prev]
                if not nx: break
                prev=c[-1]; c.append(nx[0]); seen.add(nx[0])
            chains.append(c)
    return chains,adj

def coherence(pts,win=3):
    # resultant of link directions in a ~12 px window, median along the chain
    v=np.diff(pts,axis=0); z=np.exp(1j*np.arctan2(v[:,1],v[:,0]))
    if len(z)<=win: return float(abs(z.mean()))
    return float(np.median([abs(z[i:i+win].mean()) for i in range(len(z)-win+1)]))
def regular(pts):
    d=np.linalg.norm(np.diff(pts,axis=0),axis=1)
    return d.std()/d.mean()

# Text rule: a fragment that lies in words needs road-like evidence on its own (>=6 dots, one
# pitch to within 8%) or must later join a fragment that lies outside words.
kt=cKDTree(P)
hard='--hard-mask' in sys.argv   # ablation: drop in-word dots before linking
chains,adj=link(P,~in_text if hard else np.ones(len(P),bool))
frag=[c for c in chains if len(c)>=3 and coherence(P[c])>=0.55 and regular(P[c])<0.2]
wordy=[in_text[c].mean()>0.5 and not (len(c)>=6 and regular(P[c])<0.08) for c in frag]
frag_all=frag
# ---- 6. bridge collinear chain ends (26 px; 42 px when both sides are long and straight)
def tangent(c,end):
    q=P[c] if end else P[c][::-1]
    v=q[-1]-q[max(0,len(q)-6)]
    return v/np.linalg.norm(v)
def solid_run(a,b):
    d=np.linalg.norm(b-a); s=np.linspace(0,1,int(d*2)+2)[:,None]
    v=at(long_ink,a+(b-a)*s).astype(bool)
    best=run=0
    for q in v:
        run=run+1 if q else 0; best=max(best,run)
    return v.mean(), best*0.5
ends=[]
for ci,c in enumerate(frag):
    ends.append((P[c[0]],tangent(c,0),ci,0)); ends.append((P[c[-1]],tangent(c,1),ci,1))
EP=np.array([e[0] for e in ends]); et=cKDTree(EP)
J=[]; rejected_solid=0
for i,j in et.query_pairs(42):
    a,ta,ca,_=ends[i]; b,tb,cb,_=ends[j]
    if ca==cb: continue
    v=b-a; D=np.linalg.norm(v)
    if D<1e-3: continue
    v=v/D
    aa=np.degrees(np.arccos(np.clip(np.dot(ta,v),-1,1))); ab=np.degrees(np.arccos(np.clip(np.dot(tb,-v),-1,1)))
    la,lb=len(frag[ca]),len(frag[cb])
    if D<=9: ok=max(aa,ab)<=60
    elif D<=26:
        # a road that runs under lettering may curve while hidden: looser angle when the gap is inked by words
        hidden=at(text,a+(b-a)*np.linspace(0,1,40)[:,None]).mean()>=0.4
        ok=max(aa,ab)<=(50 if hidden else 40) and max(la,lb)>=5
    else: ok=max(aa,ab)<=22 and min(la,lb)>=8
    if not ok: continue
    frac,run=solid_run(a,b)
    if D>9 and (run>8 or (frac>0.45 and run>4)): rejected_solid+=1; continue
    J.append((D*(1+(aa+ab)/45),i,j,D))
J.sort()
partner={}; par=list(range(len(frag)))
def find(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
for _,i,j,D in J:
    ci,cj=ends[i][2],ends[j][2]
    if i in partner or j in partner or find(ci)==find(cj): continue
    partner[i]=j; partner[j]=i; par[find(ci)]=find(cj)
out=[]; done=set()
for ci in range(len(frag)):
    for side in (0,1):
        e=2*ci+side
        if ci in done or e in partner: continue
        seq=[]; gaps=[]; cur=e; seeded=False
        while True:
            c=ends[cur][2]; done.add(c)
            seeded=seeded or (len(frag[c])>=5 and not wordy[c])
            q=frag[c] if cur%2==0 else frag[c][::-1]
            if seq: gaps.append([len(seq)-1,float(np.linalg.norm(P[q[0]]-P[seq[-1]]))])
            seq+=q
            other=cur^1
            if other not in partner: break
            cur=partner[other]
        out.append((seq,gaps,seeded))
final=[]
for seq,gaps,seeded in out:
    pts=P[seq]
    gidx={g_[0] for g_ in gaps}
    d=np.linalg.norm(np.diff(pts,axis=0),axis=1)
    inner=np.array([v for k,v in enumerate(d) if k not in gidx])
    # must contain a seed run of >=5 dots and be at least 7 dots / 24 px
    runs=np.diff([-1]+sorted(gidx)+[len(seq)-1])
    if len(seq)<7 or d.sum()<24 or not seeded or (inner.sum()/d.sum())<0.45: continue
    final.append((pts,gaps,inner,d.sum()))
n_main=len(final)
used={tuple(p) for f in final for p in f[0]}
rt=cKDTree(rings); spurs=0
for seq,gaps,seeded in sorted(out,key=lambda o:-len(o[0])):
    pts=P[seq]
    if any(tuple(p) in used for p in pts) or len(seq)<4 or gaps or regular(pts)>0.19: continue
    mt=cKDTree(np.array(sorted(used)))
    ends2=pts[[0,-1]]
    near_road=mt.query(ends2)[0]<=14; near_ring=rt.query(ends2)[0]<=16
    near=near_road|near_ring
    if not ((regular(pts)<=0.09 and near.any()) or (len(seq)>=6 and near.all())): continue
    d=np.linalg.norm(np.diff(pts,axis=0),axis=1)
    final.append((pts,[],d,d.sum())); used|={tuple(p) for p in pts}; spurs+=1
final.sort(key=lambda f:-f[3])
J_=[{'id':f'm{k:03d}','pts':[[round(float(x),2),round(float(y),2)] for x,y in pts],'n_dots':len(pts),
     'mean_spacing':round(float(inner.mean()),3),'length':round(float(L),1),
     'gaps':[[int(i),round(v,1)] for i,v in gaps if v>6]} for k,(pts,gaps,inner,L) in enumerate(final)]
if not TAG: np.savez(W+"/debug.npz",P=P,in_text=in_text,fragpts=np.array([P[i] for c in frag for i in c]),linked=np.array([P[i] for c in chains if len(c)>=3 for i in c]))
json.dump(J_,open((OUT if not TAG else W)+f'/chains{TAG}.json','w'),separators=(',',':'))
allin=np.concatenate([f[2] for f in final]); dots=np.concatenate([f[0] for f in final])
_,idx=cKDTree(P).query(dots)
stats=dict(tag=TAG,candidates_blobs=len(cands),candidates_after_solid=len(P),in_text=int(in_text.sum()),
  glyphs_in_words=int(len(words)),linked_chains=len(chains),fragments=len(frag),chains=len(final),
  chain_dots=int(len(dots)),spurs=spurs,rings_found=len(rings),chain_px_total=round(float(sum(f[3] for f in final)),1),
  chain_px_dotted=round(float(allin.sum()),1),
  diameter_median=round(float(np.median(C[idx,2])),3),
  spacing_median=round(float(np.median(allin)),3),spacing_p90=round(float(np.percentile(allin,90)),3),
  bridges_rejected_solid=rejected_solid,hatch_fraction=round(float(hatch.mean()),4),
  stripe_amp_before=round(stripe_before,2),stripe_amp_after=round(stripe_after,2),
  runtime_s=round(time.time()-T0,1))
json.dump(stats,open(W+f'/stats{TAG}.json','w'),indent=1)
print(json.dumps(stats))
if not TAG:
    cv2.imwrite(W+'/hatchmask.png',cv2.resize(hatch*255,(Wd//2,H//2)))
    cv2.imwrite(W+'/textmask.png',cv2.resize(((1-text*0.6)*g).astype(np.uint8),(Wd//2,H//2)))
