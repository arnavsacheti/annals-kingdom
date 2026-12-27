from PIL import Image
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(R+'atlas.png').convert('RGB')
print(im.size)
boxes={'r009':(2600,300,2665,335),'r026':(540,615,665,650),'r077':(2250,1160,2320,1185),'r042':(1075,738,1125,768),
'r102':(3105,1404,3165,1434),'r028':(1045,618,1100,645),'r154':(2735,1728,2800,1758),'r100':(3640,1415,3690,1440)}
for k,b in boxes.items():
    c=im.crop(b); c.resize((c.width*8,c.height*8),Image.LANCZOS).save(R+'labels/%s.png'%k)
im.crop((440,580,720,680)).resize((1120,400),Image.LANCZOS).save(R+'labels/r026w.png')
