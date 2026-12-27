# Ring-dot detection on atlas.png: NCC template matching (empirical, 8-fold symmetrised templates
# for the plain ring and the double ring), subpixel parabola fit, radial ink/paper check.
# Coordinates are continuous atlas px (pixel index + 0.5), the frame Leaflet's unproject uses.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
g=cv2.imread(f'{R}/atlas.png',cv2.IMREAD_GRAYSCALE).astype(np.float32)
PAD=24; gp=cv2.copyMakeBorder(g,PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE)
def synth(size,radii,ss=8):
    n=size*ss; yy,xx=np.mgrid[0:n,0:n]; r=np.hypot(xx-(n-1)/2,yy-(n-1)/2)/ss
    im=np.full((n,n),200.,np.float32)
    for r0,r1 in radii: im[(r>=r0)&(r<r1)]=20
    return cv2.GaussianBlur(cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA),(0,0),0.6)
def ncc(t):
    h=t.shape[0]//2
    m=cv2.matchTemplate(gp,t.astype(np.float32),cv2.TM_CCOEFF_NORMED)
    off=PAD-h
    return m[off:off+g.shape[0], off:off+g.shape[1]]
def sub(m,x,y):
    def p(a,b,c):
        d=a-2*b+c; return 0.0 if d==0 else float(np.clip(0.5*(a-c)/d,-.5,.5))
    if 0<x<m.shape[1]-1 and 0<y<m.shape[0]-1:
        return x+p(m[y,x-1],m[y,x],m[y,x+1]), y+p(m[y-1,x],m[y,x],m[y+1,x])
    return float(x),float(y)
def peaks(m,thr,rad=4):
    mx=cv2.dilate(m,np.ones((2*rad+1,2*rad+1)))
    ys,xs=np.nonzero((m>=thr)&(m==mx))
    return [(int(x),int(y),float(m[y,x])) for x,y in zip(xs,ys)]
def sym(t):
    v=[np.rot90(f,k) for f in (t,t[:,::-1]) for k in range(4)]
    return np.mean(v,0)
def empirical(t,thr,kind):
    m=ncc(t); h=t.shape[0]//2; acc=[]
    for x,y,s in peaks(m,thr):
        sx,sy=sub(m,x,y); fi,fg,c=check(sx,sy,kind)
        if not (fi>=0.95 and fg>=0.9 and c>=80): continue
        if h+2<x<g.shape[1]-h-2 and h+2<y<g.shape[0]-h-2:
            acc.append(cv2.getRectSubPix(g,t.shape[::-1],(sx,sy)))
    return sym(np.median(acc,0)).astype(np.float32), len(acc)
def radial(cx,cy,r,n=32):
    a=np.linspace(0,2*np.pi,n,endpoint=False)
    mx=(cx+r*np.cos(a)).astype(np.float32)[None]; my=(cy+r*np.sin(a)).astype(np.float32)[None]
    return cv2.remap(g,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
def check(cx,cy,kind):
    # ink on the whole circle, paper in the gap (index coords)
    ring,gap=(3.2,1.0) if kind=='plain' else (4.2,2.5)
    ink=radial(cx,cy,ring); paper=radial(cx,cy,gap,16)
    contrast=float(np.median(paper)-np.median(ink))
    mid=(np.median(paper)+np.median(ink))/2
    return float((ink<mid).mean()), float((paper>mid).mean()), contrast
plain0=synth(13,[(2.3,4.3)]); double0=synth(15,[(0,1.7),(3.2,5.1)])
plain,n1=empirical(plain0,0.65,'plain'); double,n2=empirical(double0,0.65,'double')
print('empirical template samples plain',n1,'double',n2)
cv2.imwrite(f'{R}/tmpl_plain.png',cv2.resize(plain,None,fx=16,fy=16,interpolation=0).clip(0,255).astype(np.uint8))
cv2.imwrite(f'{R}/tmpl_double.png',cv2.resize(double,None,fx=16,fy=16,interpolation=0).clip(0,255).astype(np.uint8))
prof=lambda t:[round(float(t[t.shape[0]//2,t.shape[0]//2+i])) for i in range(t.shape[0]//2+1)]
print('radial profile plain',prof(plain),'double',prof(double))
rings=[]
for kind,t in (('plain',plain),('double',double)):
    m=ncc(t)
    for x,y,s in peaks(m,0.45):
        sx,sy=sub(m,x,y); fi,fg,c=check(sx,sy,kind)
        if (s>=0.60 and fi>=0.9 and fg>=0.85 and c>=50) or (s>=0.45 and fi>=0.97 and fg>=0.9 and c>=90):
            rings.append(dict(x=round(sx+0.5,2),y=round(sy+0.5,2),kind=kind,score=round(s,3),ink=round(fi,2),gap=round(fg,2),contrast=round(c,1)))
# shape of the enclosed paper hole (8x cubic upsample): rejects the letters o/d/g/R/P and islets
def hole(r):
    p=cv2.getRectSubPix(g,(15,15),(r['x']-0.5,r['y']-0.5))
    b=cv2.resize(p,None,fx=8,fy=8,interpolation=cv2.INTER_CUBIC); c=b.shape[0]//2
    yy,xx=np.mgrid[0:b.shape[0],0:b.shape[1]]; rr=np.hypot(xx-c,yy-c)/8
    ink=np.median(b[(rr>2.8)&(rr<3.6)]) if r['kind']=='plain' else np.median(b[(rr>3.8)&(rr<4.6)])
    pap=np.median(b[rr<1.2]) if r['kind']=='plain' else np.median(b[(rr>2.2)&(rr<2.7)])
    light=(b>(ink+pap)/2).astype(np.uint8)
    n,lab=cv2.connectedComponents(light,connectivity=4)
    if r['kind']=='plain': k=lab[c,c]
    else:
        v=lab[(rr>2.0)&(rr<2.9)]; v=v[v>0]; k=np.bincount(v).argmax() if len(v) else 0
    if k==0: return None
    m=(lab==k).astype(np.uint8)
    leak=bool(m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any())
    if r['kind']=='double':   # fill the centre dot so the gap annulus reads as a disc
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(m); cv2.drawContours(m,cs,-1,1,-1)
    M=cv2.moments(m,True)
    if M['m00']==0: return None
    a,bb,cc=M['mu20']/M['m00'],M['mu11']/M['m00'],M['mu02']/M['m00']
    t=np.sqrt(4*bb*bb+(a-cc)**2); asp=float(np.sqrt((a+cc+t)/(a+cc-t)))
    cx,cy=M['m10']/M['m00'],M['m01']/M['m00']
    return dict(d=float(2*np.sqrt(M['m00']/np.pi)/8),asp=asp,leak=leak,off=float(np.hypot(cx-c,cy-c)/8))
def round_hole(r):
    h=hole(r)
    if not h or h['leak'] or h['off']>(0.6 if r['kind']=='plain' else 1.0): return False
    return (3.2<=h['d']<=3.8 and h['asp']<=1.15) if r['kind']=='plain' else (5.2<=h['d']<=6.7 and h['asp']<=1.23)
rings=[r for r in rings if round_hole(r)]
rings.sort(key=lambda r:-r['score']); keep=[]
for r in rings:
    if all(np.hypot(r['x']-k['x'],r['y']-k['y'])>6 for k in keep): keep.append(r)
json.dump(keep,open(f'{R}/rings.json','w'))
h=np.histogram([r['score'] for r in keep],bins=[.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,1.01])
print('rings kept',len(keep),{k:sum(r['kind']==k for r in keep) for k in ('plain','double')},'score hist',list(zip(h[1].round(2).tolist(),h[0].tolist())))
