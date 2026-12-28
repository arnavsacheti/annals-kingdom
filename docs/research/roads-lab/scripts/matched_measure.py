# Refine hand-picked road dots; measure diameter (half-contrast area), spacing (nearest dot neighbours),
# and per-channel contrast of dots vs hatch stripes.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
im=cv2.imread(f'{R}/atlas.png').astype(np.float32)   # BGR
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
picks=[(1314,1459),(1307,1458),(1353,1443),(1367,1444),(1239,1422),(1241,1434),(1211,1452),(1279,1444),
 (1257,1411),(1268,1433),(1433,1461),(1410,1454),(1488,1470),(1500,1488),(1518,1503),(1537,1529),
 (580,96),(626,136),(548,181),(596,168),(731,647),(709,674),(1088,408),(1140,339)]
def refine(x,y,rad=4):
    s=cv2.GaussianBlur(g[y-12:y+13,x-12:x+13],(0,0),0.8)
    w=s[12-rad:12+rad+1,12-rad:12+rad+1]; iy,ix=np.unravel_index(np.argmin(w),w.shape)
    return x-rad+ix, y-rad+iy
def blob(img,x,y):
    n=21; p=cv2.getRectSubPix(img,(n,n),(float(x),float(y)))
    b=cv2.resize(p,None,fx=8,fy=8,interpolation=cv2.INTER_CUBIC); c=b.shape[0]//2
    yy,xx=np.mgrid[0:b.shape[0],0:b.shape[1]]; rr=np.hypot(xx-c,yy-c)/8
    bg=np.percentile(b[(rr>3)&(rr<6)],75); ink=np.percentile(b[rr<1.2],10)
    m=(b<(bg+ink)/2).astype(np.uint8)
    num,lab=cv2.connectedComponents(m)
    k=lab[c,c]
    if k==0:
        v=lab[(rr<1.5)]; v=v[v>0]; k=np.bincount(v).argmax() if len(v) else 0
    if k==0: return None
    ys,xs=np.nonzero(lab==k)
    return dict(d=2*np.sqrt(len(xs)/np.pi)/8, cx=x+(xs.mean()-c)/8, cy=y+(ys.mean()-c)/8,
                ink=float(ink), bg=float(bg), touches=bool(rr[ys,xs].max()>6))
res=[]
for px,py in picks:
    x,y=refine(px,py); b=blob(g,x,y)
    if b is None or b['touches'] or b['d']>4.5: print('rejected pick',px,py,b and round(b['d'],2)); continue
    res.append(dict(pick=[px,py],x=round(float(b['cx']),2),y=round(float(b['cy']),2),d=round(float(b['d']),2),ink=b['ink'],bg=b['bg']))
# spacing: compact dark neighbours of similar size 3.5..11 px away
s=cv2.GaussianBlur(g,(0,0),0.8)
er=cv2.erode(s,np.ones((3,3)))
for r in res:
    x0,y0=int(round(r['x'])),int(round(r['y'])); nb=[]
    for yy in range(y0-9,y0+10):
        for xx in range(x0-9,x0+10):
            dist=np.hypot(xx-r['x'],yy-r['y'])
            if 3<=dist<=8 and s[yy,xx]==er[yy,xx] and s[yy,xx]<r['ink']+0.65*(r['bg']-r['ink']):
                b=blob(g,xx,yy)
                if b and not b['touches'] and 0.7*r['d']<b['d']<1.35*r['d']:
                    nb.append(float(np.hypot(b['cx']-r['x'],b['cy']-r['y'])))
    r['nn']=[round(v,2) for v in sorted(nb)[:2]]
d=np.array([r['d'] for r in res]); sp=np.array([v for r in res for v in r['nn']])
print('n dots',len(res),'diameter median',np.median(d).round(2),'mean',d.mean().round(2),'min/max',d.min(),d.max())
print('spacing n',len(sp),'median',np.median(sp).round(2),'p10',np.percentile(sp,10).round(2),'p90',np.percentile(sp,90).round(2),'min/max',sp.min(),sp.max())
for r in res: print(r['pick'],r['x'],r['y'],r['d'],r['ink'].__round__(),r['bg'].__round__(),r['nn'])
json.dump(dict(dots=res,d_median=float(np.median(d)),sp_median=float(np.median(sp)),sp_p90=float(np.percentile(sp,90))),open(f'{R}/m-matched/dots20.json','w'),indent=1)
# hatch contrast per channel: inside a hatched patch with no ink
for nm,(x,y,w,h) in {'hatch_relkor':(540,215,36,30),'hatch_karko':(1010,340,50,40)}.items():
    p=im[y:y+h,x:x+w]
    for i,c in enumerate('BGR'):
        v=p[...,i]; print(nm,c,'p5',np.percentile(v,5),'p95',np.percentile(v,95),'std',v.std().round(1))
    mx=p.max(2); print(nm,'maxRGB p5',np.percentile(mx,5),'p95',np.percentile(mx,95),'std',mx.std().round(1))
for i,c in enumerate('BGR'):
    v=[blob(im[...,i],r['x'],r['y']) for r in res]
    print('dot contrast channel',c,np.median([b['bg']-b['ink'] for b in v if b]))
