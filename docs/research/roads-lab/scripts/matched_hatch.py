# Hatched-tint check: false candidates on road-free hatch, and dot continuity on hatched road stretches.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
z=np.load(OUT+'/work/cand.npz'); P=z['P']; C=json.load(open(OUT+'/chains.json'))
a=cv2.imread(f'{R}/atlas.png')
for x0,y0,x1,y1 in [(400,230,540,330),(660,150,800,250)]:
    m=(P[:,0]>=x0)&(P[:,0]<x1)&(P[:,1]>=y0)&(P[:,1]<y1)
    g=cv2.cvtColor(a[y0:y1,x0:x1],cv2.COLOR_BGR2GRAY)
    print('road-free hatch box',(x0,y0,x1,y1),'candidates',int(m.sum()),'gray p5/p95',np.percentile(g,[5,95]).tolist())
    cv2.imwrite(OUT+f'/work/hatch-{x0}-{y0}.png',cv2.resize(a[y0:y1,x0:x1],None,fx=4,fy=4))
for x0,y0,x1,y1 in [(600,250,780,460),(1040,340,1150,460),(690,610,760,690)]:
    n=0;steps=[]
    for c in C:
        Q=np.array(c['pts'])
        for p,q in zip(Q[:-1],Q[1:]):
            if x0<=p[0]<x1 and y0<=p[1]<y1: steps.append(np.linalg.norm(q-p))
    s=np.array(steps)
    print('hatched road box',(x0,y0,x1,y1),'steps',len(s),'at pitch(<=5px)',int((s<=5).sum()),'max step %.1f'%s.max())
