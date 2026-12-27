# verifier: approximate size of the PROPOSED graph format (nodes+edges split at via rings+coast route pts) vs digest_fmt's flat chain list
import json, gzip, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
C=json.load(open(R+'m-spacing/chains.json')); cen=json.load(open(R+'census/census.json'))['rings']
RP=np.array([[r['x'],r['y']] for r in cen])
def dp(p,eps=0.5):
    q=cv2.approxPolyDP(np.asarray(p,np.float32).reshape(-1,1,2),eps,False).reshape(-1,2); return [[round(float(x),1),round(float(y),1)] for x,y in q]
nodes={}; edges=[]; nv=0
for c in C:
    P=np.array(c['pts']); cut=[0]
    for v in c.get('via_rings',[]):
        k=int(np.hypot(*(P-np.array(v)).T).argmin()); cut.append(k)
    cut.append(len(P)-1); cut=sorted(set(cut))
    for a,b in zip(cut[:-1],cut[1:]):
        if b<=a: continue
        ids=[]
        for k in (a,b):
            d=np.hypot(*(RP-P[k]).T); j=int(d.argmin())
            nid=cen[j]['id'] if d[j]<3 else 'j%d_%d'%(round(P[k][0]/5)*5,round(P[k][1]/5)*5)
            nodes[nid]={'id':nid,'name':'Xxxxxxx','x':round(float(P[k][0]),2),'y':round(float(P[k][1]),2),'kind':'ring'}; ids.append(nid)
        pts=dp(P[a:b+1]); nv+=len(pts)
        edges.append({'id':'xxxxxxx~yyyyyyy','a':ids[0],'b':ids[1],'cls':'road','prov':'trace','conf':0.842,'pts':pts,'bridges':[]})
sp1=np.array([c for c in C if c['id']=='sp001'][0]['pts']); m=(sp1[:,0]>=1216)&(sp1[:,0]<=1760)
coast=dp(sp1[125:297])
doc={'_meta':{'frame':'top-origin atlas px, continuous (index+0.5), 0..4390 x 0..2188'},'nodes':list(nodes.values()),'edges':edges,'routes':[{'id':'coast_road','edges':[],'pts':coast}]}
s=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
print('nodes',len(nodes),'edges',len(edges),'edge vertices',nv,'coast pts',len(coast),'bytes',len(s),'gzip',len(gzip.compress(s,9)))
