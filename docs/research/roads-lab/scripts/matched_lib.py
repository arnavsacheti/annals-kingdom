# Matched filter for road dots: 31 px local mean/std normalisation, circular-masked NCC with a
# synthetic disc at the measured dot diameter, NMS, then per-candidate ring measurements.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
DOT_D=json.load(open(OUT+'/dots20.json'))['d_median']
def load():
    g=cv2.imread(f'{R}/atlas.png',cv2.IMREAD_GRAYSCALE).astype(np.float32)
    f=cv2.CV_32F
    m=cv2.boxFilter(g,f,(31,31),borderType=cv2.BORDER_REFLECT)
    m2=cv2.boxFilter(g*g,f,(31,31),borderType=cv2.BORDER_REFLECT)
    s=np.sqrt(np.maximum(m2-m*m,0))
    n=(g-m)/np.maximum(s,12)
    return g,n,s
def disc_template(d=DOT_D,rad=3,ss=16,blur=0.45):
    size=2*rad+1; N=size*ss; yy,xx=np.mgrid[0:N,0:N]
    r=np.hypot(xx-(N-1)/2,yy-(N-1)/2)/ss
    im=np.where(r<=d/2,0.0,1.0).astype(np.float32)
    t=cv2.GaussianBlur(cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA),(0,0),blur)
    y,x=np.mgrid[-rad:rad+1,-rad:rad+1]
    w=(np.hypot(x,y)<=rad+0.2).astype(np.float32)
    return t,w
def masked_ncc(img,t,w):
    W=w.sum(); tm=(t*w).sum()/W; tz=(t-tm)*w; tt=(tz*(t-tm)).sum()
    f=lambda a,k: cv2.filter2D(a,cv2.CV_32F,k.astype(np.float32),borderType=cv2.BORDER_REFLECT)
    num=f(img,tz); s1=f(img,w); s2=f(img*img,w)
    var=np.maximum(s2-s1*s1/W,1e-6)
    return num/np.sqrt(tt*var)
def nms(score,thr,rad=2):
    mx=cv2.dilate(score,np.ones((2*rad+1,2*rad+1),np.uint8))
    ys,xs=np.nonzero((score>=thr)&(score>=mx))
    def p(a,b,c):
        d=a-2*b+c
        return 0.0 if d==0 else float(np.clip(0.5*(a-c)/d,-.5,.5))
    out=[]; H,Wd=score.shape
    for x,y in zip(xs,ys):
        if not (1<=x<Wd-1 and 1<=y<H-1): continue
        out.append((x+p(score[y,x-1],score[y,x],score[y,x+1]), y+p(score[y-1,x],score[y,x],score[y+1,x]), float(score[y,x])))
    return out
def sample(img,xs,ys):
    return cv2.remap(img,xs.astype(np.float32),ys.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
NA=24
ANG=np.linspace(0,2*np.pi,NA,endpoint=False)
def ring_stats(img,P,radii):
    # P: (n,2); returns array (n, len(radii), NA)
    out=[]
    for r in radii:
        xs=P[:,0:1]+r*np.cos(ANG)[None]; ys=P[:,1:2]+r*np.sin(ANG)[None]
        out.append(np.vstack([sample(img,xs[i:i+20000],ys[i:i+20000]) for i in range(0,len(P),20000)]))
    return np.stack(out,1)
def features(g,n,s,P):
    core=ring_stats(g,P,[0.0,0.6])                      # centre
    ink=core.reshape(len(P),-1).mean(1)
    rings=ring_stats(g,P,[2.3,2.7,3.2])
    bg=np.percentile(rings.reshape(len(P),-1),75,axis=1)
    inner=rings[:,0,:]                                   # r=2.3 must be paper for an isolated dot
    mid=ink+0.55*(bg-ink)
    dark=inner<mid[:,None]
    darkfrac=dark.mean(1)
    opp=(dark & np.roll(dark,NA//2,axis=1)).any(1)       # ink on both sides = a line runs through
    ncore=ring_stats(n,P,[0.0,0.6]).reshape(len(P),-1).mean(1)
    nring=np.percentile(ring_stats(n,P,[2.3,2.7,3.2]).reshape(len(P),-1),75,axis=1)
    return dict(ink=ink,bg=bg,contrast=bg-ink,zcontrast=nring-ncore,darkfrac=darkfrac,opposite=opp)
