# contact sheet: 160x80 atlas-px crops (x3) around the anchor-only census rings, titled with the anchor name
import json, cv2, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
C=json.load(open(R+'census/census.json')); im=cv2.imread(R+'atlas.png')
rows=C['anchor_only_rings']+[{'id':'r157','x':1418.94,'y':1779.03,'anchors':['Shengo']}]
tiles=[]
for r in rows:
    x,y=int(r['x']),int(r['y']); c=im[max(0,y-40):y+40,max(0,x-80):x+80].copy()
    c=cv2.resize(c,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
    cv2.circle(c,(int((r['x']-max(0,x-80))*3),int((r['y']-max(0,y-40))*3)),14,(0,0,255),1)
    c=cv2.copyMakeBorder(c,24,2,2,2,cv2.BORDER_CONSTANT,value=(255,255,255))
    cv2.putText(c,r['id']+' '+r['anchors'][0].encode('ascii','replace').decode(),(4,18),cv2.FONT_HERSHEY_SIMPLEX,0.55,(0,0,0),1)
    tiles.append(c)
W=max(t.shape[1] for t in tiles); H=max(t.shape[0] for t in tiles)
tiles=[cv2.copyMakeBorder(t,0,H-t.shape[0],0,W-t.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255)) for t in tiles]
while len(tiles)%3: tiles.append(np.full_like(tiles[0],255))
sheet=np.vstack([np.hstack(tiles[i:i+3]) for i in range(0,len(tiles),3)])
cv2.imwrite(R+'digest/anchor_only_sheet.png',sheet); print(sheet.shape)
