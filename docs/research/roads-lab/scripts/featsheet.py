import json
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
a=Image.open(f'{R}/atlas.png').convert('RGB'); rings=json.load(open(f'{R}/rings_feat.json'))
def ok(r):
    h=r['_h']
    if not h or h['leak'] or h['off']>0.6: return False
    return (3.2<=h['d']<=3.8 and h['asp']<=1.15) if r['kind']=='plain' else (5.2<=h['d']<=6.7 and h['asp']<=1.23)
def sheet(sel,fn):
    cols=12; s=Image.new('RGB',(cols*164,max(1,(len(sel)+cols-1)//cols)*164),(255,0,255))
    for i,r in enumerate(sel):
        x0,y0=round(r['x'])-20,round(r['y'])-20
        cr=a.crop((x0,y0,x0+40,y0+40)).resize((160,160),Image.BICUBIC); d=ImageDraw.Draw(cr)
        h=r['_h'] or {}; d.rectangle((0,0,160,11),fill=(255,255,255))
        d.text((2,0),f"{r['score']} d{h.get('d',0):.1f} a{h.get('asp',0):.2f}",fill=(0,0,255))
        s.paste(cr,((i%cols)*164,(i//cols)*164))
    s.save(f'{R}/{fn}'); print(fn,len(sel))
sheet([r for r in rings if r['_t'] and not ok(r)],'claimed_fail.png')
sheet([r for r in rings if not r['_t'] and ok(r)],'unclaimed_pass.png')
print('total pass',sum(map(ok,rings)),{k:sum(ok(r) and r['kind']==k for r in rings) for k in ('plain','double')})
sheet([r for r in rings if not ok(r)],'all_fail.png')
