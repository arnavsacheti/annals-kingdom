# Recall check independent of NCC: test every pixel-corner and half-pixel position for "dark on the whole
# circle, lighter inside", tolerant of roads/coast touching outside; list hits not near an accepted ring.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png',0).astype(np.float32)
C=json.load(open(f'{R}/census/candidates.json'))
acc=np.array([[c['x'],c['y']] for c in C if c['ink_std']<0.06 and c['ink_frac']>=0.9])
fx=np.array([c['x']%1 for c in C if c['ink_std']<0.06]); fy=np.array([c['y']%1 for c in C if c['ink_std']<0.06])
print('accepted',len(acc),'max distance of a centre from an integer position',round(float(np.max(np.hypot(fx-np.round(fx),fy-np.round(fy)))),3))
big=cv2.resize(g,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)   # index k covers continuous (k+0.5)/2
def shifted(dx,dy):
    # value of the image at continuous (X/2+dx, Y/2+dy) for every half-pixel grid corner X,Y
    M=np.float32([[1,0,2*dx-0.5],[0,1,2*dy-0.5]])
    return cv2.warpAffine(big,M,(big.shape[1],big.shape[0]),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
out={}
for kind,ring,inner,need in (('plain',2.96,[(0,0),(0.8,0),(-0.8,0),(0,0.8),(0,-0.8)],21),('double',3.99,[(2.4*np.cos(t),2.4*np.sin(t)) for t in np.arange(8)*np.pi/4],21)):
    I=np.stack([shifted(dx,dy) for dx,dy in inner]); inside=np.median(I,0); lo=I.min(0); del I
    n=np.zeros(inside.shape,np.uint8)
    for t in np.arange(24)*2*np.pi/24:
        n+=(shifted(ring*np.cos(t),ring*np.sin(t))<70).astype(np.uint8)
    hit=((n>=need)&(inside>95)&(lo>75)).astype(np.uint8)
    nn,lab,st,cen=cv2.connectedComponentsWithStats(hit,8)
    L=[]
    for i in range(1,nn):
        x,y=cen[i]/2.0
        if np.hypot(acc[:,0]-x,acc[:,1]-y).min()>5:
            sel=lab==i; L.append(dict(x=round(float(x),2),y=round(float(y),2),kind=kind,arc=int(n[sel].max()),area=int(st[i,4])))
    L.sort(key=lambda d:(-d['arc'],-d['area']))
    hits_acc=sum(1 for x,y in acc if hit[max(int(2*y)-3,0):int(2*y)+4,max(int(2*x)-3,0):int(2*x)+4].any())
    print(kind,'components',nn-1,'not near accepted',len(L),'accepted rings also hit',hits_acc,'arc hist',np.unique([d['arc'] for d in L],return_counts=True))
    out[kind]=L
json.dump(out,open(f'{R}/verify17/exhaust.json','w'))
# which accepted rings of each kind the independent test re-finds
K=[c for c in C if c['ink_std']<0.06 and c['ink_frac']>=0.9]
for kind,ring,inner in (('plain',2.96,[(0,0),(0.8,0),(-0.8,0),(0,0.8),(0,-0.8)]),('double',3.99,[(2.4*np.cos(t),2.4*np.sin(t)) for t in np.arange(8)*np.pi/4])):
    I=np.stack([shifted(dx,dy) for dx,dy in inner]); inside=np.median(I,0); lo=I.min(0); del I
    n=np.zeros(inside.shape,np.uint8)
    for t in np.arange(24)*2*np.pi/24: n+=(shifted(ring*np.cos(t),ring*np.sin(t))<70).astype(np.uint8)
    hit=(n>=21)&(inside>95)&(lo>75)
    miss=[(c['x'],c['y']) for c in K if c['kind']==kind and not hit[int(2*c['y'])-3:int(2*c['y'])+4,int(2*c['x'])-3:int(2*c['x'])+4].any()]
    print(kind,'re-found',sum(c['kind']==kind for c in K)-len(miss),'of',sum(c['kind']==kind for c in K),'missed',miss)
