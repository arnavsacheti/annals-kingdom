import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png')
c=json.load(open(f'{R}/census/census.json'))
D=[(r['x'],r['y']) for r in c['rings'] if r['kind']=='double']
tiles=[]
for name in ('disc_9_holes','disc_13_holes'):
    L=json.load(open(f'{R}/census/{name}.json'))
    nd=[b for b in L if min(np.hypot(b['x']-x,b['y']-y) for x,y in D)>4]
    print(name,len(L),'not at a double ring',len(nd))
    for b in nd:
        x,y=int(b['x']),int(b['y']); h=30
        cr=g[max(y-h,0):y+h,max(x-h,0):x+h]; cr=cv2.copyMakeBorder(cr,0,60-cr.shape[0],0,60-cr.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255))
        cr=cv2.resize(cr,(180,180),interpolation=cv2.INTER_NEAREST)
        cv2.putText(cr,f'{name[5:7]} {x},{y}',(2,12),cv2.FONT_HERSHEY_SIMPLEX,0.35,(0,0,255),1)
        tiles.append(cr)
cols=8
while len(tiles)%cols: tiles.append(np.full((180,180,3),255,np.uint8))
rows=[np.hstack(tiles[i:i+cols]) for i in range(0,len(tiles),cols)]
cv2.imwrite(f'{R}/verify17/disc_sheet.png',np.vstack(rows))
