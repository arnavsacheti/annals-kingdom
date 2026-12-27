import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; D='/home/user/annals-kingdom/maps-site/data/'
im=cv2.imread(R+'atlas.png'); o=(im*0.6+100).clip(0,255).astype(np.uint8)
def poly(p,c,th): cv2.polylines(o,[np.array(p,float).astype(np.int32)],False,c,th,cv2.LINE_AA)
for c in json.load(open(R+'m-spacing/chains.json')): poly(c['pts'],(0,0,255),3)
for l in json.load(open(D+'traced-roads.json')): poly(l,(255,0,0),3)
for w in json.load(open(D+'named-ways.json')): poly(w['pts'],(0,150,0),3)
cv2.imwrite(R+'m-spacing/work/cmp.png',cv2.resize(o,None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA))
