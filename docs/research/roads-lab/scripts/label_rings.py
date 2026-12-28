from PIL import Image
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(R+'atlas.png').convert('RGB')
pts=[(2631,329),(660,634),(2284,1187),(1073,752),(3103,1418),(1065,647),(2735,1743),(3665,1410)]
sheet=Image.new('RGB',(240*5,240*2),'white')
for i,(x,y) in enumerate(pts):
    c=im.crop((x-12,y-12,x+12,y+12)).resize((240,240),Image.LANCZOS)
    sheet.paste(c,((i%5)*240,(i//5)*240))
for j,n in enumerate(['tmpl_plain.png','tmpl_double.png']):
    t=Image.open(R+n).convert('RGB'); print(n,t.size)
    s=min(240/t.width,240/t.height)
    sheet.paste(t.resize((int(t.width*s),int(t.height*s)),Image.NEAREST),((3+j)*240,240))
sheet.save(R+'labels/rings_sheet.png')
