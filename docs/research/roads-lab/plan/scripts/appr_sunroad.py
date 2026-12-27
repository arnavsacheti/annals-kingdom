# Does redrawing the Sun Road in named-ways.json (boot-fetched; buildApprPolys reads it as cls 'land') change approach
# bearings, hence town plans and the trio's cityCanvasSha? Replicates maps-site/index.html buildApprPolys / segCircleHits /
# mergeAngles / cityApproaches (FOOT_R capital 26, town 14, village 9, ruin 8; R = 2.5*FOOT_R). Writes plan/appr_sunroad.json
import json, math, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; O=R+'plan/'; D='/home/user/annals-kingdom/maps-site/data/'
A=json.load(open(D+'city-anchors.json')); ways=json.load(open(D+'named-ways.json')); lanes=json.load(open(D+'sea-lanes.json')); route=json.load(open(D+'party-route.json'))
FR={'capital':26,'town':14,'village':9,'ruin':8}
def polys(ways):
    P=[]
    for i in range(1,len(route)):
        leg=[[route[i-1]['x'],route[i-1]['y']]]+[[v[0],v[1]] for v in (route[i].get('via') or [])]+[[route[i]['x'],route[i]['y']]]
        P.append((leg,'land'))
    for w in ways:
        if w.get('pts') and len(w['pts'])>=2: P.append((w['pts'],'land'))
    for l in lanes:
        if l.get('pts') and len(l['pts'])>=2: P.append((l['pts'],'sea'))
    return P
def hits(ax,ay,bx,by,cx,cy,Rr,out):
    dx=bx-ax;dy=by-ay;Aa=dx*dx+dy*dy
    if Aa<1e-9: return
    fx=ax-cx;fy=ay-cy;B=2*(fx*dx+fy*dy);Cc=fx*fx+fy*fy-Rr*Rr;disc=B*B-4*Aa*Cc
    if disc<0: return
    disc=math.sqrt(disc);t1=(-B-disc)/(2*Aa);t2=(-B+disc)/(2*Aa)
    if 0<=t1<=1: out.append(math.atan2(ay+dy*t1-cy,ax+dx*t1-cx))
    if 0<=t2<=1 and abs(t2-t1)>1e-6: out.append(math.atan2(ay+dy*t2-cy,ax+dx*t2-cx))
def ad(a,b):
    d=a-b
    while d>math.pi: d-=2*math.pi
    while d<-math.pi: d+=2*math.pi
    return abs(d)
def merge(arr):
    out=[]
    for x in arr:
        m=False
        for o in out:
            if ad(x,o[0])<0.25: o[1]+=math.cos(x);o[2]+=math.sin(x);o[0]=math.atan2(o[2],o[1]);m=True;break
        if not m: out.append([x,math.cos(x),math.sin(x)])
    return [round(o[0],9) for o in out]
def appr(P):
    res={}
    for n,a in A.items():
        Rr=2.5*FR.get(a['kind'],9);L=[];S=[]
        for pts,cls in P:
            dst=S if cls=='sea' else L
            for s in range(len(pts)-1): hits(pts[s][0],pts[s][1],pts[s+1][0],pts[s+1][1],a['atlasX'],a['atlasY'],Rr,dst)
        res[n]=(merge(L),merge(S),a['kind'])
    return res
base=appr(polys(ways))
C=json.load(open(R+'m-spacing/chains.json'))
out={}
for eps in (0.5,1.0):
    q=cv2.approxPolyDP(np.asarray(C[0]['pts'],np.float32).reshape(-1,1,2),eps,False).reshape(-1,2)
    w2=json.loads(json.dumps(ways)); w2[0]['pts']=[[round(float(x),1),round(float(y),1)] for x,y in q]
    new=appr(polys(w2))
    ch=[n for n in A if A[n]['kind']!='ruin' and base[n][0]!=new[n][0]]
    out[str(eps)]=dict(nonruin=sum(1 for a in A.values() if a['kind']!='ruin'),land_changed=len(ch),
        trio={t:dict(before=len(base[t][0]),after=len(new[t][0]),changed=base[t][0]!=new[t][0]) for t in ('Sokundo','Kanae','Tamaron')},
        epeshu_changed=base['Epēshu'][0]!=new['Epēshu'][0] if 'Epēshu' in base else None,
        with_land_before=sum(1 for n in A if A[n]['kind']!='ruin' and base[n][0]),with_land_after=sum(1 for n in A if A[n]['kind']!='ruin' and new[n][0]),
        changed=sorted(ch))
json.dump(out,open(O+'appr_sunroad.json','w'),ensure_ascii=False,indent=1); print(json.dumps(out,ensure_ascii=False,indent=1))
