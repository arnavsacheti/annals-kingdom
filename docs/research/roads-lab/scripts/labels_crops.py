from PIL import Image, ImageDraw
im=Image.open('/tmp/claude-0/s/848456082722/scratchpad/roads/atlas.png').convert('RGB')
print(im.size)
pts={"r049":(2074,809),"r161":(1373,1882),"r145":(2633,1697),"r030":(947,677),"r106":(2670,1439),"r029":(969,667),"r153":(2676,1743),"r038":(514,718)}
W,H=110,60
tiles=[]
for k,(x,y) in pts.items():
    c=im.crop((x-W//2,y-H//2,x+W//2,y+H//2)).resize((W*7,H*7),Image.LANCZOS)
    ImageDraw.Draw(c).text((4,4),k,fill=(255,0,0))
    tiles.append(c)
sheet=Image.new('RGB',(W*14,H*28),'white')
for i,c in enumerate(tiles):
    sheet.paste(c,((i%2)*W*7,(i//2)*H*7))
sheet.save('/tmp/claude-0/s/848456082722/scratchpad/roads/labels/sheet.png')
