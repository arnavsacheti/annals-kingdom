# montage of crops centred on given points; usage: out.png size scale x,y x,y ...
import sys, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'
im=cv2.imread(R+'atlas.png'); out=W+sys.argv[1]; sz=int(sys.argv[2]); s=int(sys.argv[3])
tiles=[]
for a in sys.argv[4:]:
    x,y=map(float,a.split(','))
    p=cv2.getRectSubPix(im,(sz,sz),(x,y)); p=cv2.resize(p,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
    cv2.putText(p,a,(4,14),0,0.45,(0,0,255),1); cv2.rectangle(p,(0,0),(sz*s-1,sz*s-1),(0,0,255),1)
    tiles.append(p)
n=4
while len(tiles)%n: tiles.append(np.zeros_like(tiles[0]))
cv2.imwrite(out,np.vstack([np.hstack(tiles[i:i+n]) for i in range(0,len(tiles),n)]))
