import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
ch=json.load(open(R+'m-spacing/chains.json'))
for c in ch: print(c['id'],c['n_dots'],c['length_px'],np.round(c['pts'][0]).astype(int).tolist(),np.round(c['pts'][-1]).astype(int).tolist(),len(c['pts']))
