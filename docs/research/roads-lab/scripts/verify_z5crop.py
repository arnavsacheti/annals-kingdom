import sys, cv2, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
b=cv2.imread(f'{R}/atlas-z5.png')
out=[]
for p in sys.argv[2:]:
    x,y,w,h=map(int,p.split(','))
    cr=b[2*y-h:2*y+h,2*x-w:2*x+w]; cr=cv2.resize(cr,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC); out.append(cr)
W=max(o.shape[1] for o in out)
cv2.imwrite(sys.argv[1],np.vstack([cv2.copyMakeBorder(o,0,0,0,W-o.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255)) for o in out]))
