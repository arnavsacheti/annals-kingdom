# Any-size recall check: round enclosed light holes (diameter 2.5-12 px, 4x upsample) not near an accepted ring.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png',0)
C=json.load(open(f'{R}/census/candidates.json'))
acc=np.array([[c['x'],c['y']] for c in C if c['ink_std']<0.06 and c['ink_frac']>=0.9])
S=4; b=cv2.resize(g,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); L=[]
for th in (70,95):
    n,lab,st,cen=cv2.connectedComponentsWithStats((b>=th).astype(np.uint8),4)
    for i in range(1,n):
        x0,y0,w,h,area=st[i]
        d=2*np.sqrt(area/np.pi)/S
        if not (2.5<=d<=12 and 0.85<w/h<1.18 and area>0.72*w*h): continue
        x,y=cen[i][0]/S+0.5/S, cen[i][1]/S+0.5/S
        if np.hypot(acc[:,0]-x,acc[:,1]-y).min()<6: continue
        if any(np.hypot(x-q['x'],y-q['y'])<3 for q in L): continue
        # ink rim: share of 32 samples 1 px outside the hole that are dark
        r=d/2+1.0; a=np.linspace(0,2*np.pi,32,endpoint=False)
        v=cv2.remap(g,(x+r*np.cos(a)-0.5).astype(np.float32)[None],(y+r*np.sin(a)-0.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
        rim=float((v<th).mean())
        if rim>=0.9: L.append(dict(x=round(float(x),2),y=round(float(y),2),d=round(float(d),2),rim=round(rim,2),label=f'd{d:.1f} r{rim:.2f}'))
json.dump(L,open(f'{R}/census/holes.json','w')); print(len(L), np.histogram([q['d'] for q in L],bins=[2.5,3,3.5,4,4.5,5,6,8,10,12]))
