import json, sys, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'
bgr=cv2.imread(R+'/atlas.png'); H,W=bgr.shape[:2]
C=json.load(open(OUT+'/chains.json'))
cols=[(0,0,255),(255,0,0),(0,160,0),(255,0,255),(0,140,255),(255,180,0),(140,0,180),(0,200,255)]
def draw(img,x0,y0,s,th,label=True,dots=False):
    for k,c in enumerate(C):
        p=np.array(c["pts"]); q=((p-[x0,y0])*s)-0.5
        gaps={g[0] for g in c['gaps']}
        col=cols[k%len(cols)]
        for i in range(len(q)-1):
            a=tuple(np.round(q[i]*8).astype(int)); b=tuple(np.round(q[i+1]*8).astype(int))
            cv2.line(img,a,b,(255,255,255) if i in gaps else col,th,cv2.LINE_AA,3)
        for e in (q[0],q[-1]):
            cv2.circle(img,tuple(e.astype(int)),max(2,int(s*1.6)),col,1,cv2.LINE_AA)
        if label:
            m=q[len(q)//2]
            if 0<=m[0]<img.shape[1] and 0<=m[1]<img.shape[0]:
                t=c['id']; pos=(int(m[0])+3,int(m[1])-4)
                cv2.putText(img,t,pos,0,0.35 if s<=1 else 0.55,(255,255,255),3,cv2.LINE_AA)
                cv2.putText(img,t,pos,0,0.35 if s<=1 else 0.55,col,1,cv2.LINE_AA)
    return img
half=cv2.resize(bgr,(W//2,H//2),interpolation=cv2.INTER_AREA)
cv2.imwrite(OUT+'/overlay-half.png',draw(half,0,0,0.5,2))
boxes=json.loads(sys.argv[1]) if len(sys.argv)>1 else []
for x0,y0 in boxes:
    crop=bgr[y0:y0+600,x0:x0+600].copy()
    cv2.imwrite(f"{OUT}/crop-{x0}-{y0}.png",cv2.addWeighted(draw(crop.copy(),x0,y0,1,1),0.7,crop,0.3,0))
