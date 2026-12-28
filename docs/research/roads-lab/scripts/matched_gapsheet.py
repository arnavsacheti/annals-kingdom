# Contact sheet of every bridged gap > 8 px (bridge segment in red, rest of chains in blue).
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
a=cv2.imread(f'{R}/atlas.png'); C=json.load(open(OUT+'/chains.json')); G=json.load(open(OUT+'/work/gaps.json'))
tiles=[]; k=5
for c in C:
    for g in G[str(c['id'])]['gaps']:
        if g['len']<=8: continue
        x,y=int(g['at'][0]-40),int(g['at'][1]-40)
        t=cv2.resize(cv2.getRectSubPix(a,(80,80),(x+39.5,y+39.5)),None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
        P=np.array(c['pts']); Q=np.round((P-[x,y])*k).astype(int)
        for i in range(len(P)-1):
            long=np.linalg.norm(P[i+1]-P[i])>5.2
            cv2.line(t,tuple(Q[i]),tuple(Q[i+1]),(0,0,255) if long else (255,0,0),1,cv2.LINE_AA)
        cv2.putText(t,f"#{len(tiles)} c{c['id']} {g['len']}",(4,14),0,0.45,(0,0,0),1,cv2.LINE_AA)
        cv2.rectangle(t,(0,0),(399,399),(0,0,0),1); tiles.append(t)
print(len(tiles),'gaps >8px')
for s in range(0,len(tiles),20):
    T=tiles[s:s+20]+[np.full((400,400,3),255,np.uint8)]*(20-len(tiles[s:s+20]))
    cv2.imwrite(OUT+f'/work/gaps-{s//20}.png',np.vstack([np.hstack(T[r*5:r*5+5]) for r in range(4)]))
