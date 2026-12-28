import json
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
a=Image.open(f'{R}/atlas.png').convert('RGB')
low=[r for r in json.load(open(f'{R}/rings.json')) if r['score']<0.66]
cols=12; sheet=Image.new('RGB',(cols*164,((len(low)+cols-1)//cols)*164),(255,0,255))
for i,r in enumerate(low):
    x0,y0=round(r['x'])-20,round(r['y'])-20
    cr=a.crop((x0,y0,x0+40,y0+40)).resize((160,160),Image.BICUBIC); d=ImageDraw.Draw(cr)
    d.ellipse((80-30,80-30,80+30,80+30),outline=(255,0,0)); d.text((2,2),str(r['score']),fill=(0,0,255))
    sheet.paste(cr,((i%cols)*164,(i//cols)*164))
sheet.save(f'{R}/rings_low.png'); print(len(low))
