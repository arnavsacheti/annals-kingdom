# verifier: zoom a box of atlas.png with all three methods' chains overlaid (args x0 y0 w h scale out)
import sys, json
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
x0,y0,w,h,s=map(int,sys.argv[1:6]); out=sys.argv[6]
a=Image.open(f'{R}/atlas.png').convert('RGB').crop((x0,y0,x0+w,y0+h)).resize((w*s,h*s),Image.LANCZOS)
d=ImageDraw.Draw(a)
col={'spacing':(255,0,0),'matched':(0,0,255),'morph':(0,180,0)}
off={'spacing':0,'matched':2,'morph':-2}
for m in col:
    C=json.load(open(f'{R}/m-{m}/chains.json')); C=C.get('chains',C) if isinstance(C,dict) else C
    for c in C:
        P=[((x-x0)*s+off[m],(y-y0)*s+off[m]) for x,y in c['pts']]
        if len(P)>1: d.line(P,fill=col[m],width=1)
a.save(out)
