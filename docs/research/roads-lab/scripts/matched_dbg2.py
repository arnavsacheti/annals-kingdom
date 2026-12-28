import numpy as np
src=open('/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/matched_chain.py').read()
src=src.split('# ---- assemble ----')[0]
src=src.replace("    if not path: continue\n","    if np.hypot(*(EP[a]-(1704,1615)))<25 and np.hypot(*(EP[b]-(1704,1615)))<25: print('pair',EP[a],EP[b],path is not None)\n    if not path: continue\n")
src=src.replace("    fa,fb=ends[a][0],ends[b][0]\n    if a in link","    fa,fb=ends[a][0],ends[b][0]\n    if np.hypot(*(EP[a]-(1704,1615)))<25 and np.hypot(*(EP[b]-(1704,1615)))<25: print('consider',EP[a],EP[b],a in link,b in link,find2(fa)==find2(fb),len(frags[fa]),len(frags[fb]))\n    if a in link")
exec(src)
for fi,f in enumerate(frags):
    for e in (0,-1):
        if np.hypot(*(pts[f[e]]-(1704,1615)))<25: print('frag',fi,len(f),e,[np.round(pts[k],1).tolist() for k in (f[:6] if e==0 else f[-6:])])
