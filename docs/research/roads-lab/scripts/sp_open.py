import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
ch=json.load(open(R+'m-spacing/chains.json')); rings=np.array([[r['x'],r['y']] for r in json.load(open(R+'rings.json'))])
allpts=[(c['id'],np.array(c['pts'])) for c in ch]
for c,q in allpts:
    for e in (q[0],q[-1]):
        d=np.hypot(*(rings-e).T).min()
        onother=any(np.min(np.linalg.norm(q2-e,axis=1))<0.5 for c2,q2 in allpts if c2!=c)
        print(c,np.round(e).astype(int).tolist(),'ring',round(float(d),1),'junction' if onother else ('town' if d<0.5 else 'OPEN'))
# at-level repeat: do any dots belong to two chains
