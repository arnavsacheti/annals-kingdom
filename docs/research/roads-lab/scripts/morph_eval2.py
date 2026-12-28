# guard ablation, text ablation, solid-ink contact, traced-road overlay
import json, numpy as np, cv2
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'; W=OUT+'/work'
exec(open(R+'/scripts/morph_roads.py').read().split("# ---- 1.")[0].split("T0=time.time()")[0])
bgr=cv2.imread(R+'/atlas.png')
C=json.load(open(OUT+'/chains.json'))
M=np.vstack([c['pts'] for c in C]); tm=cKDTree(M)
for tag in ('-noguard','-notext','-nonotch'):
    A=json.load(open(W+f'/chains{tag}.json')); Ap=np.vstack([c['pts'] for c in A]); ta=cKDTree(Ap)
    extra=Ap[tm.query(Ap)[0]>1.5]; lost=M[ta.query(M)[0]>1.5]
    print(tag,'dots not in main',len(extra),'main dots missing',len(lost))
    for lab,s in (('extra',extra),('lost',lost)):
        if len(s): 
            t=cKDTree(s); seen=set()
            for i in range(len(s)):
                if i in seen: continue
                grp=t.query_ball_point(s[i],12); seen|=set(grp)
                print('    ',lab,'near',s[i].round().tolist(),len(grp))
# contact of chains with long solid ink (same rule as the pipeline)
g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY)
bh=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))
ink=((bh>55)|(g<70)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(ink,8)
big=(np.maximum(st[:,2],st[:,3])>48); big[0]=False
dt=cv2.distanceTransform(1-big[lab].astype(np.uint8),cv2.DIST_L2,5)
d=dt[M[:,1].astype(int),M[:,0].astype(int)]
print('chain dots',len(M),'on long ink (<1px)',int((d<1).sum()),'within 3px',int((d<3).sum()),'median clearance',round(float(np.median(d)),1))
br=[]; 
for c in C:
    p=np.array(c['pts'])
    for i,L in c['gaps']:
        s=np.linspace(0,1,int(L*2)+2)[:,None]; q=p[i]+(p[i+1]-p[i])*s
        br.append((L,float((dt[q[:,1].astype(int),q[:,0].astype(int)]<1).mean()),c['id']))
print('bridges',len(br),'total px',round(sum(b[0] for b in br),1),'with >30% on long ink',[(b[2],b[0],round(b[1],2)) for b in br if b[1]>0.3])
# traced roads over the atlas, for reading the distance table
tr=json.load(open('/home/user/annals-kingdom/maps-site/data/traced-roads.json'))
im=(bgr*0.8).astype(np.uint8)
for i,l in enumerate(tr):
    q=np.array(l,np.int32); cv2.polylines(im,[q],False,(0,0,255),3); cv2.putText(im,str(i),tuple(q[0]),0,0.9,(255,0,0),2)
for c in C: cv2.polylines(im,[np.array(c['pts'],np.int32)],False,(0,160,0),3)
cv2.imwrite(W+'/traced-vs.png',cv2.resize(im,(2195,1094),interpolation=cv2.INTER_AREA))
