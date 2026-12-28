# agreement between roads/rings.json (rings.py, used by the road chainers) and census/census.json rings (census_detect.py)
import json, numpy as np
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
a=json.load(open(R+'rings.json')); b=json.load(open(R+'census/census.json'))['rings']
A=np.array([[r['x'],r['y']] for r in a]); B=np.array([[r['x'],r['y']] for r in b])
d,i=cKDTree(B).query(A)
kind_ok=sum(1 for k,j in enumerate(i) if d[k]<=2 and (a[k]['kind']=='double')==(b[j]['kind']=='double'))
o=dict(n_rings_py=len(A),n_census=len(B),within_0_5=int((d<=0.5).sum()),within_2=int((d<=2).sum()),max=round(float(d.max()),2),median=round(float(np.median(d)),3),kind_agree_within2=kind_ok)
print(o); json.dump(o,open(R+'digest/ringsets.json','w'))
