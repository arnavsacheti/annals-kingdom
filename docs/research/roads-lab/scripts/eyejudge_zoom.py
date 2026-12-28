# zoom a raw atlas window (args x,y,w,h,k [tag]) with optional chain overlay from a method's chains.json
import sys, json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; O=R+'/eyejudge'
a=cv2.imread(R+'/atlas.png')
x,y,w,h,k=map(int,sys.argv[1].split(','))
meth=sys.argv[2] if len(sys.argv)>2 else ''
c=cv2.resize(a[y:y+h,x:x+w],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
if meth:
    C=json.load(open(f'{R}/m-{meth}/chains.json'))
    cols=[(0,0,255),(255,0,0),(0,160,0),(200,0,200),(0,140,255),(160,120,0)]
    for i,ch in enumerate(C):
        P=(np.array(ch['pts'],float)-[x,y])*k
        cv2.polylines(c,[np.round(P*8).astype(np.int32)],False,cols[i%6],1,cv2.LINE_AA,3)
        inside=P[(P[:,0]>5)&(P[:,0]<w*k-30)&(P[:,1]>10)&(P[:,1]<h*k-5)]
        if len(inside):
            q=inside[len(inside)//2].astype(int); cv2.putText(c,str(ch['id']),(int(q[0])+3,int(q[1])-3),0,0.5,cols[i%6],1,cv2.LINE_AA)
cv2.imwrite(f'{O}/z-{meth or "raw"}-{x}-{y}.png',c)
