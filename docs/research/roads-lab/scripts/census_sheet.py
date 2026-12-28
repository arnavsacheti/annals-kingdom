# usage: census_sheet.py <json list of {x,y,label}> <out.png> [cols] [half] [scale]
import json, sys, numpy as np
from PIL import Image, ImageDraw
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
a=Image.open(f'{R}/atlas.png').convert('RGB')
L=json.load(open(sys.argv[1])); out=sys.argv[2]
cols=int(sys.argv[3]) if len(sys.argv)>3 else 8; half=int(sys.argv[4]) if len(sys.argv)>4 else 20; sc=int(sys.argv[5]) if len(sys.argv)>5 else 5
c=2*half*sc; rows=(len(L)+cols-1)//cols
S=Image.new('RGB',(cols*(c+4),rows*(c+16)),(255,255,255)); d=ImageDraw.Draw(S)
for i,r in enumerate(L):
    x0,y0=int(round(r['x']))-half,int(round(r['y']))-half
    cr=a.crop((x0,y0,x0+2*half,y0+2*half)).resize((c,c),Image.BICUBIC)
    e=ImageDraw.Draw(cr); u,v=(r['x']-x0)*sc,(r['y']-y0)*sc
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
        e.line((u+dx*8*sc,v+dy*8*sc,u+dx*11*sc,v+dy*11*sc),fill=(255,0,0),width=1)
    px,py=(i%cols)*(c+4),(i//cols)*(c+16)
    S.paste(cr,(px,py+14)); d.text((px+2,py+2),str(r['label']),fill=(0,0,0))
S.save(out); print(out,S.size,len(L))
