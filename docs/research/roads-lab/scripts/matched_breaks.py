# Remaining breaks: chain ends within 70 px of another chain.
import json, numpy as np
OUT='/tmp/claude-0/s/848456082722/scratchpad/roads/m-matched'
C=json.load(open(OUT+'/chains.json'))
seen=set()
for c in C:
    for end in (c['pts'][0],c['pts'][-1]):
        best=min((float(np.hypot(*(np.array(p)-end))),d['id'],p) for d in C if d['id']!=c['id'] for p in d['pts'])
        if best[0]<70: print('chain %d end (%d,%d) -> chain %d at %.0f px'%(c['id'],end[0],end[1],best[1],best[0]))
