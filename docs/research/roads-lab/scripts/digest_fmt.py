# size of a candidate traced-roads.json built from the spacing chains (Douglas-Peucker eps, 0.1 px rounding), and per-chain observed-dot fraction
import json, numpy as np, cv2, gzip
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
C=json.load(open(R+'m-spacing/chains.json'))
def L(p): p=np.asarray(p); return float(np.hypot(*np.diff(p,axis=0).T).sum())
res={}
for eps in (0.25,0.5,1.0):
    ch=[]; nv=0; dmax=0
    for c in C:
        p=np.asarray(c['pts'],np.float32).reshape(-1,1,2)
        q=cv2.approxPolyDP(p,eps,False).reshape(-1,2); nv+=len(q)
        ch.append({'id':c['id'],'cls':'road','prov':'trace','conf':round(c['dot_run_px']/c['length_px'],3),'pts':[[round(float(x),1),round(float(y),1)] for x,y in q]})
    s=json.dumps({'chains':ch},separators=(',',':')).encode()
    res[eps]=dict(vertices=nv,bytes=len(s),gzip=len(gzip.compress(s,9)))
res['per_chain']=[dict(id=c['id'],length_px=c['length_px'],dot_run_px=c['dot_run_px'],observed=round(c['dot_run_px']/c['length_px'],3),n_dots=c['n_dots'],via_rings=len(c.get('via_rings',[])),coherence=c.get('coherence')) for c in C]
res['raw_vertices']=sum(len(c['pts']) for c in C)
print(json.dumps(res,indent=1)); json.dump(res,open(R+'digest/fmt.json','w'),indent=1)
