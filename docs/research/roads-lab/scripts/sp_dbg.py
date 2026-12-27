import json,sys, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'
x0,y0,w,h,s=map(int,sys.argv[1:6])
J=json.load(open(W+'raw_chains.json')); C=J['C']; P=np.array([[c['x'],c['y']] for c in C])
im=cv2.imread(R+'atlas.png')[y0:y0+h,x0:x0+w]
o=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
used={i for p in J['seed']+J['stub'] for i in p}
o0=np.array([x0,y0])
for i,p in enumerate(P):
    if i not in used: cv2.circle(o,tuple(((p-o0)*s).astype(int)),int(1.6*s),(255,0,255),1)
for k,(p,col) in enumerate([(p,(0,0,255)) for p in J['seed']]+[(p,(255,0,0)) for p in J['stub']]):
    cv2.polylines(o,[((P[p]-o0)*s).astype(np.int32)],False,col,1,cv2.LINE_AA)
cv2.imwrite(W+sys.argv[6],o)
