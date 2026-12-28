# zoom raw atlas window with spacing chains, bridged steps (>6 px) drawn cyan (args x,y,w,h,k)
import sys, json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; O=R+'/eyejudge'
a=cv2.imread(R+'/atlas.png'); x,y,w,h,k=map(int,sys.argv[1].split(','))
c=cv2.resize(a[y:y+h,x:x+w],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
cols=[(0,0,230),(230,60,0),(0,130,0),(200,0,200),(0,110,255),(150,90,0)]
for i,ch in enumerate(json.load(open(R+'/m-spacing/chains.json'))):
    q=np.array(ch['pts'],float); P=(q-[x,y])*k; st=np.hypot(*np.diff(q,axis=0).T)
    if not ((P[:,0]>=0)&(P[:,0]<w*k)&(P[:,1]>=0)&(P[:,1]<h*k)).any(): continue
    for j,l in enumerate(st):
        cv2.line(c,tuple(np.round(P[j]*8).astype(int).tolist()),tuple(np.round(P[j+1]*8).astype(int).tolist()),(255,255,0) if l>6 else cols[i%6],1,cv2.LINE_AA,3)
    ins=P[(P[:,0]>5)&(P[:,0]<w*k-40)&(P[:,1]>10)&(P[:,1]<h*k-5)]
    if len(ins): m=ins[len(ins)//2].astype(int); cv2.putText(c,ch['id'],(int(m[0])+3,int(m[1])-3),0,0.5,cols[i%6],1,cv2.LINE_AA)
cv2.imwrite(f'{O}/zsp-{x}-{y}.png',c)
