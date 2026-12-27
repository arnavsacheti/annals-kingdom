# how much of the chain length lies on solid linework (ink components longer than 45 px: coasts, rivers, graticule)
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'; S=3
depth=np.load(W+'depth3.npy')
n,lab,st,_=cv2.connectedComponentsWithStats((depth>90).astype(np.uint8),connectivity=8)
big=(np.maximum(st[:,2],st[:,3])>45*S); big[0]=False
on=tot=0; longest=(0,None)
for c in json.load(open(R+'m-spacing/chains.json')):
    q=np.array(c['pts']); run=0
    for a,b in zip(q[:-1],q[1:]):
        m=max(1,int(np.linalg.norm(b-a)*3))
        for p in a+(b-a)*(np.arange(m)/m)[:,None]:
            h=bool(big[lab[min(int(p[1]*S),lab.shape[0]-1),min(int(p[0]*S),lab.shape[1]-1)]])
            st_=np.linalg.norm(b-a)/m; tot+=st_; on+=st_*h
            run=run+st_ if h else 0
            if run>longest[0]: longest=(run,c['id'],np.round(p).astype(int).tolist())
print('chain length on solid linework',round(float(on),1),'of',round(float(tot),1),'px; longest run',longest)
