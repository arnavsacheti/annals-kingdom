# measure dot diameter/spacing on hand-bounded road windows
import numpy as np, cv2
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; W=R+'/m-morph/work'
g=cv2.cvtColor(cv2.imread(R+'/atlas.png'),cv2.COLOR_BGR2GRAY).astype(np.float32)
U=4
allD=[];allS=[];n=0
for (x0,y0,x1,y1) in [(1245,1402,1350,1458),(1340,1435,1420,1475),(1150,1440,1215,1500)]:
    r=cv2.resize(g[y0:y1,x0:x1],None,fx=U,fy=U,interpolation=cv2.INTER_CUBIC)
    bh=cv2.morphologyEx(r,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(6*U+1,6*U+1)))
    m=(bh>50).astype(np.uint8)
    k,l,st,cen=cv2.connectedComponentsWithStats(m,8)
    pts=[];D=[]
    for i in range(1,k):
        x,y,w,h,a=st[i]
        if a<2*U*U or a>16*U*U or max(w,h)>1.8*min(w,h): continue
        sub=(l[y:y+h,x:x+w]==i)
        peak=np.percentile(bh[y:y+h,x:x+w][sub],90)
        big=cv2.copyMakeBorder((l[y:y+h,x:x+w]==i).astype(np.uint8),2,2,2,2,0)
        hm=(bh[y:y+h,x:x+w]>peak*0.5)&sub
        D.append(2*np.sqrt(hm.sum()/np.pi)/U)
        ys,xs=np.nonzero(hm); wts=bh[y:y+h,x:x+w][ys,xs]
        pts.append(((xs*wts).sum()/wts.sum()/U+x/U+x0, (ys*wts).sum()/wts.sum()/U+y/U+y0))
    pts=np.array(pts); t=cKDTree(pts)
    d,_=t.query(pts,3)
    # keep dots that have a neighbour within 9 px (road members)
    keep=d[:,1]<9
    allD+=list(np.array(D)[keep]); allS+=list(d[keep,1]); n+=keep.sum()
    vis=cv2.resize(cv2.cvtColor(g[y0:y1,x0:x1].astype(np.uint8),cv2.COLOR_GRAY2BGR),None,fx=10,fy=10,interpolation=cv2.INTER_NEAREST)
    for p,k_ in zip(pts,keep):
        cv2.circle(vis,(int((p[0]-x0)*10),int((p[1]-y0)*10)),4,(0,0,255) if k_ else (255,0,0),-1)
    cv2.imwrite(f'{W}/dots_{x0}.png',vis)
print('dots located',n,'diameter FWHM median',np.median(allD).round(2),'p10/p90',np.percentile(allD,[10,90]).round(2))
print('nn spacing median',np.median(allS).round(2),'p10/p90',np.percentile(allS,[10,90]).round(2))
