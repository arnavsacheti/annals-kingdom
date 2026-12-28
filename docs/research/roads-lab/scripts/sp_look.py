import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(R+'atlas.png').convert('RGB')
x0,y0,w,h,s=map(float,sys.argv[1:6])
c=im.crop((int(x0),int(y0),int(x0+w),int(y0+h))).resize((int(w*s),int(h*s)),Image.NEAREST if s>=6 else Image.LANCZOS)
c.save(R+'m-spacing/work/'+sys.argv[6])
