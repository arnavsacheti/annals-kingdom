# Audit: runs of >=3 candidates at the dot pitch that no final chain covers.
import json, numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
from scipy.sparse import coo_matrix
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
z=np.load(OUT+'/work/cand.npz'); P=z['P']; C=json.load(open(OUT+'/chains.json'))
def resample(l,step=2):
    out=[]
    for a,b in zip(l[:-1],l[1:]):
        a,b=np.array(a)-0.5,np.array(b)-0.5; n=max(1,int(np.linalg.norm(b-a)/step))
        out+=[a+(b-a)*k/n for k in range(n)]
    return out+[np.array(l[-1])-0.5]
kt=cKDTree(np.array([p for c in C for p in resample(c['pts'])]))
free=P[kt.query(P)[0]>3.0]
ft=cKDTree(free); E=[(i,j) for i,j in ft.query_pairs(4.6) if np.linalg.norm(free[i]-free[j])>3.4]
i,j=np.array(E).T; M=coo_matrix((np.ones(len(i)),(i,j)),shape=(len(free),len(free)))
n,lab=connected_components(M,directed=False)
runs=[]
for k in range(n):
    V=free[lab==k]
    if len(V)>=3: runs.append(V)
a=cv2.resize(cv2.imread(f'{R}/atlas.png'),None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA)
for c in C: cv2.polylines(a,[np.round(np.array(c['pts'])*0.5).astype(np.int32)],False,(0,160,0),2,cv2.LINE_AA)
for V in runs: 
    m=V.mean(0); cv2.circle(a,(int(m[0]/2),int(m[1]/2)),7,(0,0,255),2)
cv2.imwrite(OUT+'/work/missed.png',a)
print('uncovered runs',len(runs),'sizes',sorted([len(v) for v in runs],reverse=True))
for V in sorted(runs,key=len,reverse=True)[:60]:
    print(len(V),V.mean(0).round().astype(int).tolist(),np.ptp(V,0).round().astype(int).tolist())
