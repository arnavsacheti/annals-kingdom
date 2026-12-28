import sys, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png')
pts=[tuple(map(int,p.split(','))) for p in sys.argv[2:]]
tiles=[]
for x,y in pts:
    h=24; cr=g[y-h:y+h,x-h:x+h].copy(); cr=cv2.resize(cr,(288,288),interpolation=cv2.INTER_CUBIC)
    cv2.putText(cr,f'{x},{y}',(2,12),cv2.FONT_HERSHEY_SIMPLEX,0.4,(0,0,255),1); tiles.append(cr)
cv2.imwrite(sys.argv[1],np.hstack(tiles))
