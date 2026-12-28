import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
C=json.load(open(f'{R}/census/candidates.json'))
h=np.histogram([c['ink_std'] for c in C],bins=[0,.02,.04,.06,.08,.1,.12,.14,.16,.18,.2,.25,.3,.5,2]); print(list(zip(h[1].tolist(),h[0].tolist())))
sel=[c for c in C if c['ink_std']<0.16 and c['ink_frac']>=0.85]
print(len(sel))
h=np.histogram([c['ncc'] for c in sel],bins=[.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,1.001]); print(list(zip(h[1].round(2).tolist(),h[0].tolist())))
