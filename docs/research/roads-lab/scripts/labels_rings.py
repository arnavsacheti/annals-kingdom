from PIL import Image
import json
base='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(base+'atlas.png').convert('RGB')
pts=[('r125',2791,1614),('r128',2877,1622),('r079',3795,1222),('r073',3390,1142),('r136',2476,1642),('r157',1419,1779),('r046',1014,778),('r039',846,732)]
sheet=Image.new('RGB',(4*320,2*320),'white')
for i,(n,x,y) in enumerate(pts):
    sheet.paste(im.crop((x-16,y-16,x+16,y+16)).resize((320,320),Image.BICUBIC),((i%4)*320,(i//4)*320))
sheet.save(base+'m-labels/rings.png')
d=json.load(open(base+'census/doubles.json'))
print(type(d),str(d)[:1500])
