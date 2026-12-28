import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
a=cv2.imread(f'{R}/atlas.png'); C=json.load(open(OUT+'/chains.json'))
spots=[(1972,1694),(2844,1645),(3048,1445),(1682,766),(1275,937),(1352,873),(1270,1693),(1410,1770),(1525,1815),(1250,890),(815,505),(1398,715)]
tiles=[]
for i,(x,y) in enumerate(spots):
    t=cv2.resize(a[y-40:y+40,x-40:x+40],None,fx=5,fy=5,interpolation=cv2.INTER_CUBIC)
    for c in C:
        Q=np.round((np.array(c['pts'])-[x-40,y-40])*5).astype(np.int32)
        cv2.polylines(t,[Q],False,[(0,0,255),(255,0,0),(0,160,0),(200,0,200)][c['id']%4],1,cv2.LINE_AA)
    cv2.putText(t,f'{i} {x},{y}',(4,14),0,0.45,(0,0,0),1); cv2.rectangle(t,(0,0),(399,399),(0,0,0),1); tiles.append(t)
cv2.imwrite(OUT+'/work/breaks.png',np.vstack([np.hstack(tiles[r*4:r*4+4]) for r in range(3)]))
