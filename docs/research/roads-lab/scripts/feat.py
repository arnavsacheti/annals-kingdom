import numpy as np, cv2, json
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png',0).astype(np.float32)
rings=json.load(open(f'{R}/rings.json')); rows=json.load(open(f'{R}/register_rows.json'))
true={r['ring'] for r in rows if r['off'] is not None and r['off']<=3}
def hole(r):
    p=cv2.getRectSubPix(g,(15,15),(r['x']-0.5,r['y']-0.5))
    b=cv2.resize(p,None,fx=8,fy=8,interpolation=cv2.INTER_CUBIC); c=b.shape[0]//2
    yy,xx=np.mgrid[0:b.shape[0],0:b.shape[1]]; rr=np.hypot(xx-c,yy-c)/8
    ink=np.median(b[(rr>2.8)&(rr<3.6)]) if r['kind']=='plain' else np.median(b[(rr>3.8)&(rr<4.6)])
    pap=np.median(b[rr<1.2]) if r['kind']=='plain' else np.median(b[(rr>2.2)&(rr<2.7)])
    light=(b>(ink+pap)/2).astype(np.uint8)
    n,lab=cv2.connectedComponents(light,connectivity=4)
    if r['kind']=='plain': k=lab[c,c]
    else:
        v=lab[(rr>2.0)&(rr<2.9)]; v=v[v>0]; k=np.bincount(v).argmax() if len(v) else 0
    if k==0: return None
    m=(lab==k).astype(np.uint8)
    leak=bool(m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any())
    if r['kind']=='double':   # fill the centre dot so the gap annulus reads as a disc
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m=np.zeros_like(m); cv2.drawContours(m,cs,-1,1,-1)
    M=cv2.moments(m,True)
    if M['m00']==0: return None
    a,bb,cc=M['mu20']/M['m00'],M['mu11']/M['m00'],M['mu02']/M['m00']
    t=np.sqrt(4*bb*bb+(a-cc)**2); asp=float(np.sqrt((a+cc+t)/(a+cc-t)))
    cx,cy=M['m10']/M['m00'],M['m01']/M['m00']
    return dict(d=float(2*np.sqrt(M['m00']/np.pi)/8),asp=asp,leak=leak,off=float(np.hypot(cx-c,cy-c)/8))
for i,r in enumerate(rings): r['_h']=hole(r); r['_t']=i in true
for kind in ('plain','double'):
    for lab,sel in (('claimed',[r for r in rings if r['_t'] and r['kind']==kind]),('unclaimed',[r for r in rings if not r['_t'] and r['kind']==kind])):
        v=[r['_h'] for r in sel if r['_h'] and not r['_h']['leak']]
        print(kind,lab,len(sel),'enclosed',len(v))
        for k in ('d','asp','off'):
            a=np.array([q[k] for q in v]); 
            if len(a): print('   ',k,np.percentile(a,[0,2,10,50,90,98,100]).round(2).tolist())
json.dump(rings,open(f'{R}/rings_feat.json','w'))
