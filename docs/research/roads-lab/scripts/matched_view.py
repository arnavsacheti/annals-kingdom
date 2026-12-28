import sys, json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
a=cv2.imread(f'{R}/atlas.png'); z=np.load(OUT+'/work/cand.npz')
for spec in sys.argv[1:]:
    x,y,w,h,k=map(int,spec.split(','))
    c=cv2.resize(a[y:y+h,x:x+w],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    tx=cv2.resize(z['text'][y:y+h,x:x+w],None,fx=k,fy=k,interpolation=cv2.INTER_NEAREST)
    c[tx>0]=(c[tx>0]*0.75+np.array([200,0,200])*0.25).astype(np.uint8)
    for px,py in z['P']:
        if x<=px<x+w and y<=py<y+h: cv2.circle(c,(int((px-x+0.5)*k),int((py-y+0.5)*k)),2,(0,0,255),-1,cv2.LINE_AA)
    cv2.imwrite(OUT+f'/work/cand-{x}-{y}.png',c)
