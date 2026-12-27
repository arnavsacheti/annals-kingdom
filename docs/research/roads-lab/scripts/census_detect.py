# Recall-first candidate search: masked NCC with the calibrated plain/double glyphs (16 subpixel phases),
# then a robust model fit and angular ink/paper tests per candidate.
import json, numpy as np, cv2, sys
sys.path.insert(0,'/tmp/claude-0/s/848456082722/scratchpad/roads/scripts')
from census_common import *
from scipy.optimize import least_squares
from scipy.special import erf
pad=16; gp=np.pad(g,pad,mode='edge'); gp2=gp*gp
def masked_ncc(t,w):
    sw=w.sum(); t0=t-(w*t).sum()/sw; tn=np.sqrt((w*t0*t0).sum())
    num=fftconvolve(gp,(w*t0)[::-1,::-1],'valid')
    s1=fftconvolve(gp,w[::-1,::-1],'valid'); s2=fftconvolve(gp2,w[::-1,::-1],'valid')
    var=np.maximum(s2-s1*s1/sw,0)
    return np.where(var>sw*25, num/(np.sqrt(var)*tn+1e-9), 0)
best={}
for kind,size,mr in (('plain',12,4.9),('double',14,5.9)):
    h=size//2; B=np.full((H,W),-1.0); O=np.zeros((H,W),int)
    for i,(ox,oy) in enumerate([(a,b) for a in (0,.25,.5,.75) for b in (0,.25,.5,.75)]):
        c,rr=disc_profile(kind,size,ox,oy); w=(rr<=mr).astype(float)
        m=masked_ncc(-c,w)
        # index (row,col) -> centre at continuous (col+ox, row+oy)
        m=m[pad-h:pad-h+H, pad-h:pad-h+W]
        u=m>B; B[u]=m[u]; O[u]=i
    best[kind]=(B,O)
    np.save(f'{R}/census/ncc_{kind}.npy',B)
def band(r,a,b,s): return 0.5*(erf((r-a)/(s*2**.5))-erf((r-b)/(s*2**.5)))
def fit(x,y,kind):
    h=7; ix,iy=int(round(x)),int(round(y))
    P=gp[iy-h+pad:iy+h+pad,ix-h+pad:ix+h+pad]; yy,xx=np.mgrid[iy-h:iy+h,ix-h:ix+h]+0.5
    w=(np.hypot(xx-x,yy-y)<=(4.9 if kind=='plain' else 5.9))
    X,Y,V=xx[w],yy[w],P[w]
    def model(p):
        cx,cy,pap,A=p; r=np.hypot(X-cx,Y-cy)
        c=band(r,1.93,4.0,0.38) if kind=='plain' else np.clip(band(r,-1.9,1.9,0.38)+band(r,2.98,5.0,0.38),0,1)
        return pap-A*c
    o=least_squares(lambda p:model(p)-V,[x,y,np.percentile(V,90),120],bounds=([x-.8,y-.8,40,10],[x+.8,y+.8,270,260]),loss='soft_l1',f_scale=14)
    return o.x, float(np.corrcoef(model(o.x),V)[0,1]), float(np.median(np.abs(model(o.x)-V))/max(o.x[3],1))
def radial(cx,cy,r,n):
    a=np.linspace(0,2*np.pi,n,endpoint=False)
    mx=(cx+r*np.cos(a)-0.5).astype(np.float32)[None]; my=(cy+r*np.sin(a)-0.5).astype(np.float32)[None]
    return cv2.remap(g.astype(np.float32),mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
cands=[]
for kind,(B,O) in best.items():
    ph=[(a,b) for a in (0,.25,.5,.75) for b in (0,.25,.5,.75)]
    pk=(B==maximum_filter(B,7))&(B>=0.45)
    for y,x in zip(*np.nonzero(pk)):
        ox,oy=ph[O[y,x]]; s=float(B[y,x])
        (cx,cy,pap,A),corr,mad=fit(x+ox,y+oy,kind)
        ring=2.96 if kind=='plain' else 3.99
        ink=radial(cx,cy,ring,48); gap=radial(cx,cy,0.5 if kind=='plain' else 2.45,24); out=radial(cx,cy,5.2 if kind=='plain' else 6.2,48)
        mid=pap-A/2
        cands.append(dict(x=round(float(cx),2),y=round(float(cy),2),kind=kind,ncc=round(s,3),fit=round(corr,3),mad=round(mad,3),
          ink_frac=round(float((ink<mid).mean()),3),gap_frac=round(float((gap>mid).mean()),3),outer_dark=round(float((out<mid).mean()),3),
          paper=round(float(pap),1),amp=round(float(A),1),ink_std=round(float(np.std(np.minimum(ink,mid+10))/max(A,1)),3)))
# one candidate per place: keep the better of plain/double
cands.sort(key=lambda c:-c['ncc']); keep=[]
for c in cands:
    if all(np.hypot(c['x']-k['x'],c['y']-k['y'])>5 for k in keep): keep.append(c)
json.dump(keep,open(f'{R}/census/candidates.json','w'))
h=np.histogram([c['ncc'] for c in keep],bins=[.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,1.001])
print(len(cands),len(keep),list(zip(h[1].round(2).tolist(),h[0].tolist())))
