# Scores the three road methods on checks the digest proposes as acceptance criteria.
import json, re, sys
import numpy as np
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
SPEC='/home/user/annals-kingdom/docs/filigree/sheet-spec.md'
txt=open(SPEC,encoding='utf8').read()
i=txt.index('### 6.5 The rust coast road'); seg=txt[i:txt.index('It passes the settlement rings',i)]
seg=seg[seg.index('leaves at the south-east corner'):]
cr=np.array([[float(a),float(b)] for a,b in re.findall(r'\(([\d.]+), ([\d.]+)\)',seg)])
probes=np.array([[1239.75,1438.5],[1440.5,1460.5],[1523,1489.5],[1566.9,1540.6]])
rings=json.load(open(R+'rings.json')); RP=np.array([[r['x'],r['y']] for r in rings])
def resample(pts,step=1.0):
    pts=np.asarray(pts,float); out=[pts[0]]
    for a,b in zip(pts[:-1],pts[1:]):
        L=np.hypot(*(b-a)); n=max(1,int(np.ceil(L/step)))
        for k in range(1,n+1): out.append(a+(b-a)*k/n)
    return np.array(out)
def seglen(p): p=np.asarray(p); return float(np.hypot(*np.diff(p,axis=0).T).sum())
M={}
for m in ['matched','morph','spacing']:
    C=json.load(open(R+f'm-{m}/chains.json'))
    S=[(str(c['id']),resample(c['pts'])) for c in C]
    allp=np.vstack([s for _,s in S]); lab=np.concatenate([[k]*len(s) for k,(_,s) in enumerate(S)])
    M[m]=dict(C=C,S=S,allp=allp,lab=lab,tree=cKDTree(allp))
out={'coast_road_vertices':len(cr),'rings':len(RP)}
for m,d in M.items():
    r={}
    r['chains']=len(d['C']); r['length_px']=round(sum(seglen(c['pts']) for c in d['C']),1)
    r['n_dots']=int(sum(c.get('n_dots',0) for c in d['C']))
    dd,ii=d['tree'].query(probes); r['u09_probe_dist']=[round(float(x),2) for x in dd]
    r['u09_probe_chain']=[d['S'][d['lab'][k]][0] for k in ii]
    # best single chain for probes
    best=None
    for cid,s in d['S']:
        t=cKDTree(s); pd,_=t.query(probes); cd,_=t.query(cr)
        cov=float((cd<=6).mean())
        if best is None or cov>best[1]: best=(cid,cov,[round(float(x),2) for x in pd],float(np.median(cd)),float(np.percentile(cd,90)),float(cd.max()))
    r['coast_best_chain']=dict(id=best[0],frac_spec_vertices_within6=round(best[1],3),probe_dist=best[2],median=round(best[3],2),p90=round(best[4],2),max=round(best[5],2))
    cd,ci=d['tree'].query(cr); r['coast_any_chain']=dict(median=round(float(np.median(cd)),2),p90=round(float(np.percentile(cd,90)),2),max=round(float(cd.max()),2),within6=int((cd<=6).sum()),chains_used=sorted(set(d['S'][d['lab'][k]][0] for k,x in zip(ci,cd) if x<=6)))
    rd,_=d['tree'].query(RP); r['rings_within6']=int((rd<=6).sum()); r['rings_within10']=int((rd<=10).sum())
    for o in M:
        if o==m: continue
        od,_=M[o]['tree'].query(d['allp']); r[f'len_frac_within3_of_{o}']=round(float((od<=3).mean()),3)
    out[m]=r
json.dump(out,open(R+'digest/score.json','w'),indent=1); print(json.dumps(out,indent=1))
