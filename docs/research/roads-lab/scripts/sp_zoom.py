import sys
from PIL import Image, ImageDraw
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(R+'atlas.png').convert('RGB')
x0,y0,w,h,s=map(int,sys.argv[1:6])
c=im.crop((x0,y0,x0+w,y0+h)).resize((w*s,h*s),Image.BICUBIC)
d=ImageDraw.Draw(c)
for x in range((x0//10+1)*10,x0+w,10):
    d.line([(int((x-x0)*s),0),(int((x-x0)*s),10)],fill=(255,0,0)); d.text(((x-x0)*s-10,12),str(x),fill=(255,0,0))
for y in range((y0//10+1)*10,y0+h,10):
    d.line([(0,(y-y0)*s),(10,(y-y0)*s)],fill=(255,0,0)); d.text((12,(y-y0)*s-5),str(y),fill=(255,0,0))
c.save(R+'m-spacing/work/'+sys.argv[6])
