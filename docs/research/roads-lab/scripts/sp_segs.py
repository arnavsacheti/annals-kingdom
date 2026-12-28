import json, numpy as np
ch=json.load(open('/tmp/claude-0/s/848456082722/scratchpad/roads/m-spacing/chains.json'))
S=[]
for c in ch:
    q=np.array(c['pts']); st=np.hypot(*np.diff(q,axis=0).T)
    for i in np.nonzero(st>30)[0]: S.append((round(float(st[i])),c['id'],q[i].round().tolist(),q[i+1].round().tolist()))
S.sort(reverse=True); print(len(S)); [print(x) for x in S]
