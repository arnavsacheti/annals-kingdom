# size of the PROPOSED traced-roads.json graph (finding 11) built in full from the spacing chains:
# nodes (census ring ids, names), edges split at via rings with folded-name ids, per-edge conf and bridges,
# routes coast_road (pts: sp001 cut at the §6.5 endpoints), sun_road (all sp001 edges), east_west_road (sp005 edges), _meta.
# Also the boot-fetched named-ways.json size if the Sun Road pts are written from the route. Writes plan/graph_size.json
import json, gzip, unicodedata, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; O='/tmp/claude-0/s/848456082722/scratchpad/roads/plan/review-build/'; D='/home/user/annals-kingdom/maps-site/data/'
C=json.load(open(R+'m-spacing/chains.json')); CEN=json.load(open(R+'census/census.json')); rings=CEN['rings']
RP=np.array([[r['x'],r['y']] for r in rings])
lab={'r009':'Ernbury','r026':'Ītor Hāspira','r077':'Tolēmi','r042':'Pish','r102':'Rhelbe','r028':'Ūgdon','r154':'Mānūs','r100':'Nīs','r125':'Tasta','r128':'Nhandar','r079':'Therel','r073':'Hauk','r136':'Hemer','r157':'Shengo','r046':'Tōron','r039':'Paril','r049':'Paga','r161':'Rābamīth','r145':'Krot','r030':'Ishin','r106':'Guzhub','r029':'Herītor','r153':'Auloron','r038':'Pomos','r040':'Mūmakon','r151':'Maeges'}
aon={r['id']:r['anchors'][0] for r in CEN['anchor_only_rings']}
def rname(r):
    if r['id'] in lab: return lab[r['id']]
    if r['id'] in aon: return aon[r['id']]
    m=[x for x in r.get('matches',[]) if x['src']=='marker'] or r.get('matches',[])
    return m[0]['name'] if m else r['id']
def fold(s): return ''.join(ch for ch in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(ch)!='Mn').replace(' ','-')
co=json.load(open(O+'coast_cut.json'))['projected_cut']
def dp(p,eps):
    q=cv2.approxPolyDP(np.asarray(p,np.float32).reshape(-1,1,2),eps,False).reshape(-1,2)
    return [[round(float(x),1),round(float(y),1)] for x,y in q]
def build(eps):
    nodes={}; edges=[]; nv=0; routes={'sun_road':[],'east_west_road':[]}
    for c in C:
        P=np.array(c['pts']); cut=[0]
        for v in c.get('via_rings',[]): cut.append(int(np.hypot(*(P-np.array(v)).T).argmin()))
        cut.append(len(P)-1); cut=sorted(set(cut))
        for a,b in zip(cut[:-1],cut[1:]):
            if b<=a: continue
            ids=[]
            for k in (a,b):
                d=np.hypot(*(RP-P[k]).T); j=int(d.argmin())
                if d[j]<3: r=rings[j]; nid=r['id']; nm=rname(r); kind='double' if r['kind']=='double' else 'ring'
                else: nid='j%d_%d'%(round(P[k][0]/5)*5,round(P[k][1]/5)*5); nm=nid; kind='junction'
                nodes[nid]={'id':nid,'name':nm,'x':round(float(P[k][0]),2),'y':round(float(P[k][1]),2),'kind':kind}; ids.append((nid,nm))
            seg=P[a:b+1]; st=np.hypot(*np.diff(seg,axis=0).T)
            conf=round(float(st[st<=5].sum()/max(st.sum(),1e-9)),3)
            br=[[int(i),round(float(s),1),'gap'] for i,s in enumerate(st) if s>6]
            pts=dp(seg,eps); nv+=len(pts)
            eid='~'.join(sorted(fold(n) for _,n in ids))
            edges.append({'id':eid,'a':ids[0][0],'b':ids[1][0],'cls':'road','prov':'trace','conf':conf,'pts':pts,'bridges':br})
            if c['id']=='sp001': routes['sun_road'].append(eid)
            if c['id']=='sp005': routes['east_west_road'].append(eid)
    seg=[co['west']['pt']]+C[0]['pts'][co['west']['seg']+1:co['east']['seg']+1]+[co['east']['pt']]
    coast=dp(seg,eps)
    meta={'frame':'top-origin atlas px, continuous (index+0.5), 0..4390 x 0..2188',
          'source':{'tiles':'maps-site/tiles/4','tiles_sha256':'0'*64},'tool':'tools/trace-roads.py','tool_sha256':'0'*64,
          'requirements_sha256':'0'*64,
          'params':{'dot_r':[1.2,2.6],'pitch':[3.4,4.6],'link_r':[26,42],'coherence':0.55,'bridge_label_px':60,'bridge_gap_px':16,'dp_eps':eps,'ring_snap_px':3},
          'counts':{'nodes':len(nodes),'edges':len(edges),'dots':2381,'length_px':10755.9,'observed_share':0.844},
          'crosscheck':{'matched_within3':0.978,'morph_within3':0.998},
          'east_west_audit':{'within3_of_long_ink':0.009,'median_px_to_network':17.5,'nearest_chain':'sp005'}}
    doc={'_meta':meta,'nodes':list(nodes.values()),'edges':edges,
         'routes':[{'id':'coast_road','edges':[],'pts':coast},
                   {'id':'sun_road','name':'Road that Walks with the Sun','edges':routes['sun_road']},
                   {'id':'east_west_road','name':'The East-West Road','edges':routes['east_west_road']}]}
    s=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    ids=[e['id'] for e in edges]
    return doc,dict(nodes=len(nodes),edges=len(edges),edge_vertices=nv,coast_pts=len(coast),bridges=sum(len(e['bridges']) for e in edges),
                    sun_road_edges=len(routes['sun_road']),duplicate_edge_ids=len(ids)-len(set(ids)),bytes=len(s),gzip=len(gzip.compress(s,9)))
res={}
for eps in (0.5,1.0):
    doc,r=build(eps); res[str(eps)]=r
    # the Sun Road written into named-ways.json from the route (sp001 edges joined)
    nw=json.load(open(D+'named-ways.json')); old=open(D+'named-ways.json','rb').read()
    sun=[p for e in doc['edges'] if e['id'] in set(doc['routes'][1]['edges']) for p in e['pts']]
    C1=dp(C[0]['pts'],eps); nw[0]['pts']=C1
    s=json.dumps(nw,separators=(',',':'),ensure_ascii=False).encode()
    res[str(eps)]['named_ways']=dict(today_bytes=len(old),today_gzip=len(gzip.compress(old,9)),sun_pts=len(C1),new_bytes_compact=len(s),new_gzip=len(gzip.compress(s,9)))

json.dump(res,open(O+'graph_size.json','w'),ensure_ascii=False,indent=1); print(json.dumps(res,ensure_ascii=False,indent=1))
doc,r=build(0.5)
E={e['id']:e for e in doc['edges']}
sun=[]
for eid in doc['routes'][1]['edges']:
    p=E[eid]['pts']
    sun+= p if not sun else (p[1:] if sun[-1]==p[0] else p)
nw=json.load(open(D+'named-ways.json')); nw[0]['pts']=sun
s=json.dumps(nw,separators=(',',':'),ensure_ascii=False).encode()
print('DECIMALS',len(sun),len(s),len(gzip.compress(s,9)))
ew=[]
for eid in doc['routes'][2]['edges']:
    p=E[eid]['pts']
    ew+= p if not ew else (p[1:] if ew[-1]==p[0] else p)
nw[1]['pts']=ew
s=json.dumps(nw,separators=(',',':'),ensure_ascii=False).encode()
print('WITH_EW',len(ew),len(s),len(gzip.compress(s,9)), [w['name'] for w in nw])
