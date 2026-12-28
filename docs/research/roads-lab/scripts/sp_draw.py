# overlay on 0.5x atlas plus full-resolution 600x600 crops; bridged segments (>6 px) in cyan
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; OUT=R+'m-spacing/'
im=cv2.imread(R+'atlas.png'); ch=json.load(open(OUT+'chains.json'))
cols=[(0,0,230),(230,60,0),(0,130,0),(200,0,200),(0,110,255),(150,90,0)]
def draw(base,off,s,th):
    for k,c in enumerate(ch):
        col=cols[k%len(cols)]
        q=np.array(c['pts']); st=np.hypot(*np.diff(q,axis=0).T); p=np.round((q-off)*s*8).astype(np.int32)
        for i,l in enumerate(st):
            cv2.line(base,tuple(p[i].tolist()),tuple(p[i+1].tolist()),(200,190,0) if l>6 else col,th,cv2.LINE_AA,3)
        v=(q-off)*s
        inside=[m for m in v if 20<m[0]<base.shape[1]-60 and 20<m[1]<base.shape[0]-20]
        if inside:
            m=inside[len(inside)//2]; o=(int(m[0])+4,int(m[1])-5)
            cv2.putText(base,c['id'],o,cv2.FONT_HERSHEY_SIMPLEX,0.45,(255,255,255),3,cv2.LINE_AA)
            cv2.putText(base,c['id'],o,cv2.FONT_HERSHEY_SIMPLEX,0.45,col,1,cv2.LINE_AA)
    return base
half=cv2.resize(im,None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA)
half=cv2.addWeighted(half,0.7,np.full_like(half,255),0.3,0)
cv2.imwrite(OUT+'overlay-0.5x.png',draw(half,0,0.5,2))
for x0,y0 in ((1120,1240),(480,120),(650,320),(1180,520)):
    cv2.imwrite(OUT+f'crop-{x0}-{y0}.png',draw(im[y0:y0+600,x0:x0+600].copy(),np.array([x0,y0]),1.0,1))
