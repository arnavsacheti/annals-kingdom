import json
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
a=Image.open(f'{R}/atlas.png').convert('RGB')
m=[q for q in json.load(open(f'{D}/maps_markers.json')) if q['type']=='Settlements']
c=json.load(open(f'{D}/city-anchors.json'))
from collections import Counter
print(len(m),'settlement markers',len(c),'anchors', Counter(k for q in m for k in q))
print(Counter(v.get('kind') for v in c.values()), Counter(k for v in c.values() for k in v))
names=[('Epēshu',1236.1,1415),('Penthelon',1942,755),('Summarch',542,52)]
names+=[(q['name'],q['x'],q['y']) for q in m[3:12]]
sheet=Image.new('RGB',(1600,1200))
for i,(n,x,y) in enumerate(names):
    cr=a.crop((round(x)-25,round(y)-25,round(x)+25,round(y)+25)).resize((400,400),Image.NEAREST)
    d=ImageDraw.Draw(cr); d.line((195,200,205,200),fill=(255,0,255)); d.line((200,195,200,205),fill=(255,0,255))
    d.text((3,3),n.encode('ascii','replace').decode(),fill=(255,0,0))
    sheet.paste(cr,((i%4)*400,(i//4)*400))
sheet.save(f'{R}/look.png')
