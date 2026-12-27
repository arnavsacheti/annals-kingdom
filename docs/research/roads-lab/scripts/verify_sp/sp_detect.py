# loose dark-blob candidates on a 3x cubic upsample, with per-candidate features
import json, time, numpy as np, cv2
t0=time.time()
R='/tmp/claude-0/s/848456082722/scratchpad/roads/verify/sprun/'; W=R+'m-spacing/work/'
bgr=cv2.imread(R+'atlas.png')
L=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY)
S=3
U=cv2.resize(L,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
# local paper level: closing wider than a dot and a line, then smoothed
bg=cv2.morphologyEx(U,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(6*S+1,6*S+1)))
bg=cv2.GaussianBlur(bg,(0,0),1.0*S)
depth=np.clip(bg.astype(np.int16)-U.astype(np.int16),0,255).astype(np.uint8)
np.save(W+'depth3.npy',depth)

cands=[]
for T in (70,100,130):
    n,lab,st,cen=cv2.connectedComponentsWithStats((depth>T).astype(np.uint8),connectivity=8)
    w,h,a=st[:,2]/S,st[:,3]/S,st[:,4]/S**2
    ok=(a>=1.4)&(a<=8.0)&(w<=4.0)&(h<=4.0); ok[0]=False
    for i in np.nonzero(ok)[0]:
        x0,y0,bw,bh,ar=st[i]
        m=lab[y0:y0+bh,x0:x0+bw]==i
        wt=depth[y0:y0+bh,x0:x0+bw].astype(np.float32)*m
        yy,xx=np.mgrid[y0:y0+bh,x0:x0+bw]
        s=wt.sum(); cx=(wt*xx).sum()/s; cy=(wt*yy).sum()/s
        mxx=(wt*(xx-cx)**2).sum()/s+1/12; myy=(wt*(yy-cy)**2).sum()/s+1/12; mxy=(wt*(xx-cx)*(yy-cy)).sum()/s
        t=np.sqrt(4*mxy**2+(mxx-myy)**2); elong=float(np.sqrt((mxx+myy+t)/max(mxx+myy-t,1e-6)))
        hull=cv2.contourArea(cv2.convexHull(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0][0]))
        fill=m.sum()/max(hull+0.5*cv2.arcLength(cv2.convexHull(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0][0]),True)+1,1)
        cands.append(dict(x=float((cx+0.5)/S),y=float((cy+0.5)/S),T=T,d=float(2*np.sqrt(ar/np.pi)/S),elong=elong,fill=float(min(fill,1)),peak=int(wt.max())))
# merge the threshold passes: keep the roundest version of each blob
from scipy.spatial import cKDTree
P=np.array([[c['x'],c['y']] for c in cands]); tree=cKDTree(P)
score=np.array([abs(c['d']-2.15)+0.6*(c['elong']-1) for c in cands])
used=np.zeros(len(cands),bool); keep=[]
for i in np.argsort(score):
    if used[i]: continue
    keep.append(cands[i]); 
    for j in tree.query_ball_point(P[i],2.0): used[j]=True
# ring isolation: how much of a circle of radius 2.2 px around the blob is inked
a=np.linspace(0,2*np.pi,24,endpoint=False)
X=np.array([[c['x'],c['y']] for c in keep])
mx=((X[:,0,None]+2.2*np.cos(a))*S-0.5).astype(np.float32); my=((X[:,1,None]+2.2*np.sin(a))*S-0.5).astype(np.float32)
val=cv2.remap(depth,mx,my,cv2.INTER_LINEAR) if len(keep)<32000 else np.vstack([cv2.remap(depth,mx[k:k+30000],my[k:k+30000],cv2.INTER_LINEAR) for k in range(0,len(keep),30000)])
for c,v in zip(keep,val): c['arc']=float((v>0.45*c['peak']).mean())
# letter mask: ink components of glyph size (larger than a dot, smaller than a coast or river)
n,lab,st,_=cv2.connectedComponentsWithStats((depth>90).astype(np.uint8),connectivity=8)
m=np.maximum(st[:,2],st[:,3])/S
glyph=(m>=5.0)&(m<=45); glyph[0]=False
gm=glyph[lab].astype(np.uint8)
np.save(W+'glyph3.npy',gm)
dist=cv2.distanceTransform(1-gm,cv2.DIST_L2,5)/S
for c in keep:
    c['glyph_d']=float(dist[min(int(c['y']*S),dist.shape[0]-1),min(int(c['x']*S),dist.shape[1]-1)])
json.dump(keep,open(W+'cands.json','w'))
print('raw',len(cands),'merged',len(keep),'sec',round(time.time()-t0,1))
# features at the hand-picked dots
hp=json.load(open(W+'handdots.json')); H=np.array([p for v in hp.values() for p in v])
K=np.array([[c['x'],c['y']] for c in keep]); d,i=cKDTree(K).query(H)
print('hand dots matched <1px',int((d<1).sum()),'of',len(H),'median err',round(float(np.median(d)),2))
for f in ('d','elong','fill','arc','glyph_d','peak'):
    v=np.array([keep[j][f] for j,dd in zip(i,d) if dd<1])
    print(f,np.round(np.percentile(v,[0,1,5,50,95,99,100]),2).tolist())
