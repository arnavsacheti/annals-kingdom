import json, numpy as np
W='/tmp/claude-0/s/848456082722/scratchpad/roads/m-spacing/work/'
J=json.load(open(W+'raw_chains.json')); C=J['C']
P=np.array([[c['x'],c['y']] for c in C])
for name,(x,y) in {'lendanak':(807,590),'dargan_e':(775,633),'sepos_e':(907,538),'zor_w':(807,515),'lirider':(683,697)}.items():
    near={i for i in range(len(C)) if np.hypot(*(P[i]-(x,y)))<14}
    print(name,len(near))
    inpath=set()
    for p,s in zip(J['all'],J['ST']):
        if near&set(p):
            inpath|=set(p); print('   path',{k:round(v,2) for k,v in s.items()},'near',len(near&set(p)), np.round(P[p[0]]).tolist(),np.round(P[p[-1]]).tolist())
    print('   unpathed',len(near-inpath))
