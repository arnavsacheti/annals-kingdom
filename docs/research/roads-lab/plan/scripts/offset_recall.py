# (1) the systematic data-to-print offset: ring centre minus marker/anchor point, for pairs within 3 px (register_rows.json,
#     written by register.py); (2) the recall checks of sp_eval.py recomputed without writing the lab's eval.json:
#     reversals_over_130deg and unchained_runs_ge4. Writes plan/offset_recall.json
import json, numpy as np
from scipy.spatial import cKDTree
from collections import defaultdict
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; O=R+'plan/'; W=R+'m-spacing/work/'
rows=json.load(open(R+'register_rows.json')); res={'offset':{}}
for src in ('marker','anchor','all'):
    r=[x for x in rows if x.get('off') is not None and x['off']<=3 and (src=='all' or x['src']==src)]
    dx=np.array([x['dx'] for x in r]); dy=np.array([x['dy'] for x in r])
    res['offset'][src]=dict(n=len(r),median_dx=round(float(np.median(dx)),2),median_dy=round(float(np.median(dy)),2),mean_dx=round(float(dx.mean()),2),mean_dy=round(float(dy.mean()),2),
        share_dx_pos=round(float((dx>0.5).mean()),3))
ints=[x for x in rows if x.get('off') is not None and x['off']<=3]
res['offset']['integer_data_points']=sum(1 for x in ints if float(x['x']).is_integer() and float(x['y']).is_integer())
ch=json.load(open(R+'m-spacing/chains.json')); C=json.load(open(W+'raw_chains.json'))['C']
spk=[]
for c in ch:
    q=np.array(c['pts']); v=np.diff(q,axis=0); v/=np.linalg.norm(v,axis=1)[:,None]
    for i in np.nonzero((v[:-1]*v[1:]).sum(1)<-0.64)[0]: spk.append((c['id'],np.round(q[i+1]).astype(int).tolist()))
P=np.array([[c['x'],c['y']] for c in C]); used=cKDTree(np.vstack([np.array(c['pts']) for c in ch])).query(P)[0]<0.05
U=P[~used]; par=list(range(len(U)))
def f(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
for a,b in cKDTree(U).query_pairs(4.5):
    if np.linalg.norm(U[a]-U[b])>=3.4: par[f(a)]=f(b)
g=defaultdict(list)
for i in range(len(U)): g[f(i)].append(i)
sizes=sorted((len(v) for v in g.values()),reverse=True)
res['recall']=dict(reversals_over_130deg=len(spk),unchained_runs_ge4=sum(1 for s in sizes if s>=4),largest_unchained_run=sizes[0] if sizes else 0,
    runs_of_3=sum(1 for s in sizes if s==3),runs_of_2=sum(1 for s in sizes if s==2),gated_unchained=int((~used).sum()),
    eval_json=dict((k,len(v)) for k,v in json.load(open(W+'eval.json')).items() if k.startswith(('reversals','unchained_runs'))))
json.dump(res,open(O+'offset_recall.json','w'),indent=1); print(json.dumps(res,indent=1))
