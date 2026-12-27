import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'
J=json.load(open(W+'raw_chains.json')); C=J['C']; P=np.array([[c['x'],c['y']] for c in C])
paths=J['seed']+J['stub']
rings=np.array([[r['x'],r['y']] for r in json.load(open(R+'rings.json'))])
E=[]
for k,p in enumerate(paths):
    for end,q in ((0,p[::-1]),(1,p)):
        t=P[q[-1]]-P[q[max(0,len(q)-5)]]; E.append((k,end,P[q[-1]],t/np.linalg.norm(t)))
d=[np.hypot(*(rings-e[2]).T).min() for e in E]
print('end->nearest ring hist',np.histogram(d,bins=[0,4,6,8,10,12,14,16,20,25,30,40,60,1e9]))
# mutually aligned end pairs: gap length distribution
g=[]
for i,(k,_,p,t) in enumerate(E):
    for j,(k2,_,p2,t2) in enumerate(E[i+1:],i+1):
        v=p2-p; L=np.linalg.norm(v)
        if k==k2 or L>80 or L<1: continue
        u=v/L; a=np.degrees(np.arccos(np.clip(t@u,-1,1))); b=np.degrees(np.arccos(np.clip(-t2@u,-1,1)))
        if max(a,b)<=35: g.append((round(float(L),1),round(float(max(a,b))),np.round(p).tolist(),np.round(p2).tolist()))
g.sort()
print(len(g),'aligned pairs; gaps:',[x[0] for x in g])
for x in g:
    if x[0]>20: print(x)
