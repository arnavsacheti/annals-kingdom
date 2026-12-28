import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'
im=cv2.imread(R+'atlas.png'); log=json.load(open(W+'link_log.json')); ch=json.load(open(R+'m-spacing/chains.json'))
# every segment longer than 12 px in any chain, with the chains drawn
segs=[]
for c in ch:
    q=np.array(c['pts'])
    for i in range(len(q)-1):
        L=np.linalg.norm(q[i+1]-q[i])
        if L>13: segs.append((float(L),c['id'],q[i],q[i+1]))
o=im.copy()
for c in ch: cv2.polylines(o,[np.round(np.array(c['pts'])*8).astype(np.int32)],False,(0,0,255),1,cv2.LINE_AA,3)
for _,_,a,b in segs: cv2.line(o,tuple(np.round(a*8).astype(int).tolist()),tuple(np.round(b*8).astype(int).tolist()),(255,0,0),1,cv2.LINE_AA,3)
tiles=[]
for L,cid,a,b in sorted(segs,key=lambda s:-s[0]):
    m=(a+b)/2
    p=cv2.resize(cv2.getRectSubPix(o,(80,80),(float(m[0]),float(m[1]))),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    cv2.putText(p,f'{cid} {L:.0f} {int(m[0])},{int(m[1])}',(3,12),0,0.4,(0,0,0),1); cv2.rectangle(p,(0,0),(319,319),(0,0,0),1); tiles.append(p)
print('segments >13 px',len(segs))
n=6
for k in range(0,len(tiles),36):
    t=tiles[k:k+36]
    while len(t)%n: t.append(np.zeros_like(tiles[0]))
    cv2.imwrite(W+f'gaps{k//36}.png',np.vstack([np.hstack(t[i:i+n]) for i in range(0,len(t),n)]))
