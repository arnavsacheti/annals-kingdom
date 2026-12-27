import os, glob, io
from PIL import Image
import numpy as np
Image.MAX_IMAGE_PIXELS=None
T='/home/user/annals-kingdom/maps-site/tiles'
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
def stitch(z,w,h):
    out=Image.new('RGB',(w,h)); n=0; odd=[]
    for p in glob.glob(f'{T}/{z}/*/*.jpg'):
        x=int(p.split('/')[-2]); y=int(os.path.splitext(os.path.basename(p))[0])
        im=Image.open(p)
        if im.size!=(256,256): odd.append((p,im.size))
        out.paste(im.convert('RGB'),(x*256,y*256)); n+=1
    cols=len(os.listdir(f'{T}/{z}'))
    print('z',z,'tiles',n,'grid',w,h,'cols',cols,'odd',odd[:5])
    return out
a4=stitch(4,4608,2304); a4.save(f'{R}/atlas-z4.png')
a4.crop((0,0,4390,2188)).save(f'{R}/atlas.png')
a5=stitch(5,35*256,18*256); a5.save(f'{R}/atlas-z5.png')
for name,a,w,h in (('z4',a4,4390,2188),('z5',a5,8780,4376)):
    n=np.asarray(a).astype(float)
    for lab,reg in (('right pad',n[:,w:]),('bottom pad',n[h:,:]),('last 8 cols in image',n[:h,w-8:w]),('last 8 rows in image',n[h-8:h,:w])):
        print(name,lab,reg.shape,'mean',reg.reshape(-1,3).mean(0).round(1),'std',reg.reshape(-1,3).std(0).round(1))
