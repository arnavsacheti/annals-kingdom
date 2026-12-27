# list chains of a method intersecting an atlas box: id, n pts, length, bbox (args method x0 y0 w h)
import sys, json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
m,x0,y0,w,h=sys.argv[1],*map(int,sys.argv[2:6])
C=json.load(open(f'{R}/m-{m}/chains.json'))
if isinstance(C,dict): print(C.keys()); C=C.get('chains',C)
for c in C:
    P=np.array(c['pts'],float); ins=(P[:,0]>=x0)&(P[:,0]<x0+w)&(P[:,1]>=y0)&(P[:,1]<y0+h)
    if ins.any():
        Q=P[ins]; L=np.hypot(*np.diff(P,axis=0).T).sum(); Li=np.hypot(*np.diff(Q,axis=0).T).sum()
        print(c['id'], len(P), 'len%.0f'%L, 'in-crop%.0f'%Li, 'bbox-in', Q.min(0).round().tolist(), Q.max(0).round().tolist(), {k:v for k,v in c.items() if k not in('pts','gaps','id')} )
