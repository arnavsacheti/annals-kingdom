import json, numpy as np
from scipy.spatial import cKDTree
W='/tmp/claude-0/s/848456082722/scratchpad/roads/m-spacing/work/'
J=json.load(open(W+'raw_chains.json')); C=J['C']; A=json.load(open(W+'cands.json'))
P=np.array([[c['x'],c['y']] for c in C]); Q=np.array([[c['x'],c['y']] for c in A])
used={i for p in J['seed']+J['stub'] for i in p}
# look up the unchained runs
for name,(x,y) in {'lendanak':(810,880),'sepos_e':(905,540),'zor_w':(805,515),'lirider':(685,697),'shengo':(1420,2030),'tarap':(1261,1933)}.items():
    near=[i for i in range(len(A)) if np.hypot(*(Q[i]-(x,y)))<14]
    kept=[i for i in range(len(C)) if np.hypot(*(P[i]-(x,y)))<14]
    print(name,'all cands',len(near),'gated',len(kept),'used',sum(i in used for i in kept))
    for i in near[:8]:
        c=A[i]; print('   ',round(c['x'],1),round(c['y'],1),{k:round(c[k],2) for k in ('d','elong','fill','arc','peak','glyph_d')})
