import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
ch=json.load(open(R+'m-spacing/chains.json'))
rings=np.array([[r['x'],r['y']] for r in json.load(open(R+'rings.json'))])
E=[]
for c in ch:
    q=np.array(c['pts'])
    for s in (q[::-1],q):
        t=s[-1]-s[max(0,len(s)-5)]; E.append((c['id'],s[-1],t/np.linalg.norm(t)))
seen=set()
for i,(a,p,t) in enumerate(E):
    d=np.hypot(*(rings-p).T); r=int(d.argmin())
    near=[(b,round(float(np.linalg.norm(p2-p))),round(float(np.degrees(np.arccos(np.clip(t@(p2-p)/max(np.linalg.norm(p2-p),1e-9),-1,1)))))) for j,(b,p2,t2) in enumerate(E) if b!=a and np.linalg.norm(p2-p)<70]
    if d[r]>12: print(a,np.round(p).astype(int).tolist(),'ring',round(float(d[r])),'ends near(id,dist,ang)',near)
