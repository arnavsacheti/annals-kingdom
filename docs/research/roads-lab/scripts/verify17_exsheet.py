import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
g=cv2.imread(f'{R}/atlas.png')
E=json.load(open(f'{R}/verify17/exhaust.json')); Hh=json.load(open(f'{R}/census/holes.json'))
pts=[(p['x'],p['y'],p['kind'][0]) for k in E for p in E[k]]+[(p['x'],p['y'],'h') for p in Hh]
tiles=[]
for x,y,k in pts:
    x,y=int(x),int(y); h=16
    cr=g[max(y-h,0):y+h,max(x-h,0):x+h].copy(); cr=cv2.copyMakeBorder(cr,0,32-cr.shape[0],0,32-cr.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255))
    cr=cv2.resize(cr,(128,128),interpolation=cv2.INTER_NEAREST); cv2.circle(cr,(64,64),3,(0,0,255),-1)
    cv2.putText(cr,f'{k}{x},{y}',(2,10),cv2.FONT_HERSHEY_SIMPLEX,0.33,(0,0,255),1); tiles.append(cr)
cols=12
while len(tiles)%cols: tiles.append(np.full((128,128,3),255,np.uint8))
rows=[np.hstack(tiles[i:i+cols]) for i in range(0,len(tiles),cols)]
im=np.vstack(rows); print(len(pts), im.shape)
cv2.imwrite(f'{R}/verify17/ex_sheet_a.png',im[:im.shape[0]//2+64]); cv2.imwrite(f'{R}/verify17/ex_sheet_b.png',im[im.shape[0]//2-64:])
