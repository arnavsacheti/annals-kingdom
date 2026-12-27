import sys, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/848456082722/scratchpad/roads/scripts')
from matched_lib import *
g,n,s=load(); t,w=disc_template(); sc=masked_ncc(n,t,w)
z=np.load(OUT+'/work/cand.npz')
x0,y0,x1,y1=map(int,sys.argv[1:5])
pk=nms(sc,0.30,1); P=np.array([(x,y) for x,y,_ in pk if x0<=x<=x1 and y0<=y<=y1]); S=[v for x,y,v in pk if x0<=x<=x1 and y0<=y<=y1]
F=features(g,n,s,P)
for i,p in enumerate(P):
    if F['contrast'][i]<50: continue
    strong=np.hypot(*(z['P']-p).T).min()<0.5
    print(p.round(1),'ncc %.2f c %.0f ink %.0f z %.1f df %.2f opp %d'%(S[i],F['contrast'][i],F['ink'][i],F['zcontrast'][i],F['darkfrac'][i],F['opposite'][i]),'S' if strong else '', 'TEXT' if z['text'][int(round(p[1])),int(round(p[0]))] else '')
