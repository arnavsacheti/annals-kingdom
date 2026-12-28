# coast_road extraction: sp001 cut between the §6.5 endpoints (never an x clip); fit to the 72 §6.5 vertices, U09 probes,
# the x-clip pieces and the chord a join would add. Writes plan/coast_cut.json
import json, re, numpy as np
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; O=R+'plan/'
S=open('/home/user/annals-kingdom/docs/filigree/sheet-spec.md',encoding='utf8').read()
i=S.index('### 6.5 The rust coast road'); line=[l for l in S[i:i+6000].split('\n') if l.startswith('(1216, 1453.5)')][0]
V=np.array([[float(a),float(b)] for a,b in re.findall(r'\(([\d.]+), ([\d.]+)\)',line)]); assert len(V)==72,len(V)
C={c['id']:c for c in json.load(open(R+'m-spacing/chains.json'))}; P=np.array(C['sp001']['pts'])
cen={r['id']:r for r in json.load(open(R+'census/census.json'))['rings']}
def nearest(q): d=np.hypot(*(P-np.array(q)).T); k=int(d.argmin()); return k,round(float(d[k]),2)
def dense(q,h=0.25):
    out=[q[0]]
    for a,b in zip(q[:-1],q[1:]):
        n=max(1,int(np.ceil(np.linalg.norm(b-a)/h))); out+=list(a+(b-a)*np.linspace(0,1,n+1)[1:,None])
    return np.array(out)
def fit(seg):
    d=cKDTree(dense(seg)).query(V)[0]; return dict(within6=int((d<=6).sum()),median=round(float(np.median(d)),2),p90=round(float(np.percentile(d,90)),2),max=round(float(d.max()),2))
def L(p): return round(float(np.hypot(*np.diff(p,axis=0).T).sum()),1)
res={}
kw,dw=nearest(V[0]); ke,de=nearest(V[-1])
res['endpoint_cut']=dict(west=dict(target=V[0].tolist(),index=kw,dist=dw,pt=P[kw].tolist()),east=dict(target=V[-1].tolist(),index=ke,dist=de,pt=P[ke].tolist()))
# exact cut: project the §6.5 endpoints onto sp001 and cut there (interpolated end points)
def proj(q):
    best=None
    for j in range(len(P)-1):
        a,b=P[j],P[j+1]; t=np.clip(np.dot(q-a,b-a)/max(1e-9,np.dot(b-a,b-a)),0,1); x=a+t*(b-a); d=np.linalg.norm(q-x)
        if best is None or d<best[0]: best=(d,j,t,x)
    return best
pw=proj(V[0]); pe=proj(V[-1])
seg=np.vstack([pw[3],P[pw[1]+1:pe[1]+1],pe[3]])
res['projected_cut']=dict(west=dict(seg=pw[1],t=round(float(pw[2]),3),pt=np.round(pw[3],2).tolist(),dist=round(float(pw[0]),2)),
                          east=dict(seg=pe[1],t=round(float(pe[2]),3),pt=np.round(pe[3],2).tolist(),dist=round(float(pe[0]),2)),
                          n_pts=len(seg),length_px=L(seg),fit_65=fit(seg))
# ring-node cut: Epēshu r101 .. Mago r122 (the west-edge stretch 1216..Epēshu is then missing)
for rid in ('r101','r122'):
    r=cen[rid]; k,d=nearest([r['x'],r['y']]); res['ring_'+rid]=dict(index=k,dist=d)
kE=res['ring_r101']['index']; kM=res['ring_r122']['index']; ring_seg=P[kE:kM+1]
res['ring_cut_epeshu_mago']=dict(n_pts=len(ring_seg),length_px=L(ring_seg),fit_65=fit(ring_seg),
   note='leaves out §6.5 vertices west of Epēshu (1216,1453.5)..(1239.75,1413.5) and east of Mago (to 1760,1659)')
# the x clip the digest wrote
m=(P[:,0]>=1216)&(P[:,0]<=1760); runs=[]; s=None
for j,f in enumerate(m):
    if f and s is None: s=j
    if (not f) and s is not None: runs.append((s,j-1)); s=None
if s is not None: runs.append((s,len(P)-1))
res['x_clip_pieces']=[dict(first=a,last=b,start=P[a].tolist(),end=P[b].tolist(),length_px=L(P[a:b+1])) for a,b in runs]
if len(runs)>=2: res['x_clip_join_chord_px']=round(float(np.linalg.norm(P[runs[1][0]]-P[runs[0][1]])),1)
res['x_clip_all_fit_65']=fit(P[m])
# U09 probes
U={'Epeshu_approach':(1239.75,1438.5),'ford_H1':(1440.5,1460.5),'Kanae':(1523,1489.5),'Rhup':(1566.9,1540.6)}
try:
    spec=json.load(open('/home/user/annals-kingdom/docs/filigree/sheet-spec.json'))
except Exception: spec=None
T=cKDTree(dense(seg)); res['u09_probes_projected_cut']={k:round(float(T.query(v)[0]),2) for k,v in U.items()}
json.dump(res,open(O+'coast_cut.json','w'),ensure_ascii=False,indent=1); print(json.dumps(res,ensure_ascii=False,indent=1))
# reverse direction: every route vertex to the §6.5 polyline (catches the forbidden Drāmūz-Āglaz leg and a join chord)
T65=cKDTree(dense(V))
def rev(seg):
    d=T65.query(dense(seg,0.5))[0]; return dict(max=round(float(d.max()),2),over6=int((d>6).sum()),p99=round(float(np.percentile(d,99)),2))
res['reverse_projected_cut']=rev(seg)
res['reverse_x_clip_all']=rev(P[m])
res['reverse_x_clip_joined']=rev(np.vstack([P[runs[0][0]:runs[0][1]+1],P[runs[1][0]:runs[1][1]+1]]))
json.dump(res,open(O+'coast_cut.json','w'),ensure_ascii=False,indent=1)
print('REV',res['reverse_projected_cut'],res['reverse_x_clip_all'],res['reverse_x_clip_joined'])
