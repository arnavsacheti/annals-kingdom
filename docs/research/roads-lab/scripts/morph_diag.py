# where are dot-like blobs that ended in no final chain, yet have >=2 regular neighbours?
import json, numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
from scipy.sparse import coo_matrix
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'; W=OUT+'/work'
d=np.load(W+'/debug.npz'); P=d['P']
C=json.load(open(OUT+'/chains.json'))
used=np.array([p for c in C for p in c['pts']]); tu=cKDTree(used)
un=P[tu.query(P)[0]>1.0]
t=cKDTree(un); pr=np.array(list(t.query_pairs(6.0)))
n,l=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),shape=(len(un),len(un))),directed=False)
groups=[un[l==k] for k in range(n) if (l==k).sum()>=4]
groups.sort(key=len,reverse=True)
print('unused blobs',len(un),'groups>=4',len(groups))
bgr=cv2.imread(R+'/atlas.png')
cells=[]
for g in groups[:60]:
    c=g.mean(0); x0=int(np.clip(c[0]-40,0,4390-80)); y0=int(np.clip(c[1]-40,0,2188-80))
    im=cv2.resize(bgr[y0:y0+80,x0:x0+80],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    for p in g: cv2.circle(im,(int((p[0]-x0)*4),int((p[1]-y0)*4)),3,(0,0,255),-1)
    cv2.putText(im,f'{len(g)} {int(c[0])},{int(c[1])}',(3,14),0,0.45,(255,0,0),1)
    cells.append(cv2.copyMakeBorder(im,1,1,1,1,0))
while len(cells)%6: cells.append(np.zeros_like(cells[0]))
cv2.imwrite(W+'/unused.png',np.vstack([np.hstack(cells[i:i+6]) for i in range(0,len(cells),6)]))
