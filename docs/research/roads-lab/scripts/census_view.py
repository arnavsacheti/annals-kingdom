import json
from PIL import Image, ImageDraw
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
J=json.load(open(f'{R}/census/census.json')); a=Image.open(f'{R}/atlas.png').convert('RGB')
# unfound markers: 120x80 crops at 4x, blue cross = data point, red circles = census rings
L=[u for u in J['unfound'] if u['src']=='marker']
S=Image.new('RGB',(3*484,3*336),(255,255,255)); d=ImageDraw.Draw(S)
for i,u in enumerate(L):
    x0,y0=int(u['x'])-60,int(u['y'])-40
    cr=a.crop((x0,y0,x0+120,y0+80)).resize((480,320),Image.BICUBIC); e=ImageDraw.Draw(cr)
    cx,cy=(u['x']-x0)*4,(u['y']-y0)*4; e.line((cx-9,cy,cx+9,cy),fill=(0,90,255),width=2); e.line((cx,cy-9,cx,cy+9),fill=(0,90,255),width=2)
    for r in J['rings']:
        p,q=(r['x']-x0)*4,(r['y']-y0)*4
        if 0<p<480 and 0<q<320: e.ellipse((p-24,q-24,p+24,q+24),outline=(255,0,0))
    S.paste(cr,((i%3)*484,(i//3)*336+14)); d.text(((i%3)*484+2,(i//3)*336+2),u['name'].encode('ascii','replace').decode()+f" ({u['x']},{u['y']})",fill=(0,0,0))
S.save(f'{R}/census/unfound_markers.png')
json.dump([dict(x=r['x'],y=r['y'],label=r['id']+' '+'/'.join(sorted({m['name'] for m in r['matches']})).encode('ascii','replace').decode()) for r in J['rings'] if r['kind']=='double'],open(f'{R}/census/doubles.json','w'))
o=J['orphans']
S=Image.new('RGB',(4*364,6*276),(255,255,255)); d=ImageDraw.Draw(S)
for i,q in enumerate(o):
    S.paste(Image.open(q['crop']),((i%4)*364,(i//4)*276+14)); d.text(((i%4)*364+2,(i//4)*276+2),f"{q['id']} ({q['x']},{q['y']}) {q['score']}",fill=(0,0,0))
S.save(f'{R}/census/orphan_sheet.png')
