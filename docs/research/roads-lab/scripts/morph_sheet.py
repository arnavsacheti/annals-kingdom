# contact sheet: every chain on its own crop, for eyeball false-positive check
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-morph'; W=OUT+'/work'
bgr=cv2.imread(R+'/atlas.png'); C=json.load(open(OUT+'/chains.json'))
cells=[]
for c in C:
    p=np.array(c['pts']); lo=p.min(0); hi=p.max(0); side=int(max(hi-lo))+30
    cx,cy=(lo+hi)/2; x0=int(np.clip(cx-side/2,0,4390-side)); y0=int(np.clip(cy-side/2,0,2188-side))
    s=320/side
    im=cv2.resize(bgr[y0:y0+side,x0:x0+side],(320,320),interpolation=cv2.INTER_CUBIC)
    q=np.round((p-[x0,y0])*s-0.5).astype(np.int32)
    cv2.polylines(im,[q.reshape(-1,1,2)],False,(0,0,255),1,cv2.LINE_AA)
    cv2.putText(im,f"{c['id']} n{c['n_dots']} L{int(c['length'])} @{int(cx)},{int(cy)}",(3,14),0,0.45,(255,0,0),1)
    cells.append(cv2.copyMakeBorder(im,1,1,1,1,0))
for k in range(0,len(cells),24):
    b=cells[k:k+24]
    while len(b)%6: b.append(np.zeros_like(cells[0]))
    cv2.imwrite(f'{W}/sheet{k//24}.png',np.vstack([np.hstack(b[i:i+6]) for i in range(0,len(b),6)]))
