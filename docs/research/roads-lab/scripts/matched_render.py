# 0.5x overlay of all chains, the four 600x600 crops, and ad-hoc zoom views (args x,y,w,h,k -> work/).
import sys, json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
a=cv2.imread(f'{R}/atlas.png'); C=json.load(open(OUT+'/chains.json'))
COL=[(0,0,255),(255,0,0),(0,160,0),(200,0,200),(0,140,255),(160,120,0),(80,0,160),(0,200,200)]
def draw(img,x0,y0,k,th,label=True,fs=0.4):
    H,W=img.shape[:2]
    for c in C:
        col=COL[c['id']%len(COL)]
        P=np.array([[(px-x0)*k,(py-y0)*k] for px,py in c['pts']])
        if not ((P[:,0]>=0)&(P[:,0]<W)&(P[:,1]>=0)&(P[:,1]<H)).any(): continue
        cv2.polylines(img,[np.round(P*8).astype(np.int32)],False,col,th,cv2.LINE_AA,3)
        if label:
            vis=P[(P[:,0]>=5)&(P[:,0]<W-25)&(P[:,1]>=10)&(P[:,1]<H-5)]
            if len(vis):
                q=vis[len(vis)//2].astype(int)
                cv2.putText(img,str(c['id']),(int(q[0])+3,int(q[1])-3),cv2.FONT_HERSHEY_SIMPLEX,fs,(255,255,255),3,cv2.LINE_AA)
                cv2.putText(img,str(c['id']),(int(q[0])+3,int(q[1])-3),cv2.FONT_HERSHEY_SIMPLEX,fs,col,1,cv2.LINE_AA)
    return img
if len(sys.argv)>1 and sys.argv[1]=='view':
    for spec in sys.argv[2:]:
        x,y,w,h,k=map(int,spec.split(','))
        c=cv2.resize(a[y:y+h,x:x+w],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
        cv2.imwrite(OUT+f'/work/view-{x}-{y}.png',draw(c,x,y,k,1,True,0.6))
else:
    half=cv2.resize(a,None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA)
    cv2.imwrite(OUT+'/overlay.png',draw(half,0,0,0.5,2,True,0.35))
    # crops: C1 north coast, hatched tint (Karkogael / Sepora), dense labels (Sargaza isles), river crossing (Rhurnar R. at Manus)
    for x0,y0 in ((1100,1250),(850,250),(650,450),(2400,1450)):
        c=a[y0:y0+600,x0:x0+600].copy()
        cv2.imwrite(OUT+f'/crop-{x0}-{y0}.png',draw(c,x0,y0,1,1,True,0.4))
