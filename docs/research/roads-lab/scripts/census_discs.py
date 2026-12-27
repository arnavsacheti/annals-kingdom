# Search for dark discs with numerals (city-chart legend badges): filled dark regions (holes filled) that
# survive opening with a disc of diameter 9 px and are round.
import json, numpy as np, cv2
from scipy.ndimage import binary_fill_holes
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png',0)
ink=(g<80).astype(np.uint8)
for d in (9,13):
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(d,d))
    for name,m in (('raw',ink),('holes filled',binary_fill_holes(ink).astype(np.uint8) if False else None)):
        if m is None:
            # fill only small enclosed holes (numerals inside a disc), not land enclosed by coastlines
            n,lab,st,_=cv2.connectedComponentsWithStats(1-ink,4); small=np.isin(lab,np.nonzero(st[:,4]<=120)[0]); m=(ink|small.astype(np.uint8))
        o=cv2.morphologyEx(m,cv2.MORPH_OPEN,k)
        n,lab,st,cen=cv2.connectedComponentsWithStats(o,8)
        L=[(round(float(cen[i][0]),1),round(float(cen[i][1]),1),int(st[i,2]),int(st[i,3]),int(st[i,4])) for i in range(1,n)]
        rnd=[b for b in L if 0.75<b[2]/b[3]<1.33 and b[4]>0.65*b[2]*b[3] and b[2]<=60]
        print(d,name,'blobs',len(L),'round',len(rnd))
        json.dump([dict(x=b[0],y=b[1],label=f'{b[2]}x{b[3]}') for b in rnd],open(f"{R}/census/disc_{d}_{name.split()[0]}.json",'w'))
