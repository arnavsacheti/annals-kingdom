# Calibrate thresholds: feature values at the 22 measured road dots.
import sys, json, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/848456082722/scratchpad/roads/scripts')
from matched_lib import *
g,n,s=load(); t,w=disc_template()
for name,img in (('norm31',n),('raw',g)):
    sc=masked_ncc(img,t,w)
    D=json.load(open(OUT+'/dots20.json'))['dots']
    P=[]; S=[]
    for d in D:
        x,y=int(round(d['x'])),int(round(d['y']))
        win=sc[y-1:y+2,x-1:x+2]; iy,ix=np.unravel_index(win.argmax(),win.shape)
        P.append((x-1+ix,y-1+iy)); S.append(win.max())
    S=np.array(S); print(name,'NCC at dots min/p10/med',S.min().round(3),np.percentile(S,10).round(3),np.median(S).round(3))
F=features(g,n,s,np.array(P,float))
for k,v in F.items():
    v=v.astype(float); print(k,v.min().round(2),np.percentile(v,10).round(2),np.median(v).round(2),np.percentile(v,90).round(2),v.max().round(2))
