import numpy as np, json, cv2
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
a4=Image.open(f'{R}/atlas.png').convert('RGB'); a5=Image.open(f'{R}/atlas-z5.png').convert('RGB')
crops=[(1108,1287),(1814,627),(2350,937),(968,507),(3000,1100)]  # z4 top-left, 256 px
def psnr(a,b):
    m=np.mean((np.asarray(a,float)-np.asarray(b,float))**2); return float(10*np.log10(255**2/m))
def inner(im,k=8): return im.crop((k,k,im.width-k,im.height-k))
pairs=[]
for x,y in crops:
    s=a4.crop((x-16,y-16,x+272,y+272)); t=a5.crop((2*x,2*y,2*x+512,2*y+512))
    pairs.append((s,t))
def up(s,filt,um=None):
    u=s.resize((s.width*2,s.height*2),filt)
    if um: u=u.filter(ImageFilter.UnsharpMask(*um))
    return u.crop((32,32,544,544))
res={}
for nm,f in (('nearest',Image.NEAREST),('bilinear',Image.BILINEAR),('bicubic',Image.BICUBIC),('lanczos',Image.LANCZOS)):
    res[nm]=[psnr(inner(up(s,f)),inner(t)) for s,t in pairs]
# fit unsharp mask applied after 2x lanczos
best=None
for r in (0.6,0.8,1.0,1.2,1.5,2.0,2.5):
  for pc in (20,40,60,80,100,130,160,200):
    for th in (0,1,2,3):
      v=[psnr(inner(up(s,Image.LANCZOS,(r,pc,th))),inner(t)) for s,t in pairs]
      if best is None or np.mean(v)>best[0]: best=(float(np.mean(v)),(r,pc,th),v)
res['lanczos+unsharp%s'%(best[1],)]=best[2]
for k,v in res.items(): print(k,[round(q,2) for q in v],'mean',round(float(np.mean(v)),2))
# reverse direction: z5 box/lanczos-downsampled vs z4
for nm,f in (('box',Image.BOX),('lanczos',Image.LANCZOS)):
    v=[psnr(inner(t.resize((256,256),f),4),inner(a4.crop((x,y,x+256,y+256)),4)) for (s,t),(x,y) in zip(pairs,crops)]
    print('z5 down',nm,'vs z4',[round(q,2) for q in v],'mean',round(float(np.mean(v)),2))
# JPEG noise floor: re-encode the best model at a few qualities and compare with itself
import io
for q in (80,85,88,90):
    v=[]
    for s,t in pairs:
        u=up(s,Image.LANCZOS,best[1]); b=io.BytesIO(); u.save(b,'JPEG',quality=q); b.seek(0)
        v.append(psnr(u,Image.open(b)))
    print('jpeg q',q,'self-noise mean',round(float(np.mean(v)),2))
import PIL.JpegImagePlugin as J
for z in (4,5):
    im=Image.open(f'/home/user/annals-kingdom/maps-site/tiles/{z}/{4*(z-3)}/{4*(z-3)}.jpg'); print('z',z,'qtable0 first 8',list(im.quantization[0])[:8],'sampling',J.get_sampling(im))
# radial power above the z4 Nyquist: z5 crop vs the upsampled model
def hf(im):
    g=np.asarray(im.convert('L'),float); g-=g.mean()
    w=np.outer(np.hanning(g.shape[0]),np.hanning(g.shape[1])); P=np.abs(np.fft.fft2(g*w))**2
    f=np.fft.fftfreq(g.shape[0]); fx,fy=np.meshgrid(f,f); m=(np.maximum(abs(fx),abs(fy))>0.25)
    return float(P[m].sum()/P.sum())
for (x,y),(s,t) in zip(crops,pairs):
    print((x,y),'HF share z5 %.4f lanczos %.4f model %.4f'%(hf(t),hf(up(s,Image.LANCZOS)),hf(up(s,Image.LANCZOS,best[1]))))
    pass
row=[]
for s,t in pairs:
    u=up(s,Image.LANCZOS)
    c=Image.new('RGB',(1032,512),(255,0,0)); c.paste(u,(0,0)); c.paste(t,(520,0)); row.append(c)
sheet=Image.new('RGB',(1032,512*5+32),(255,0,0))
for i,c in enumerate(row): sheet.paste(c,(0,i*520))
sheet.save(f'{R}/z5_compare.png')
json.dump({'crops_z4_topleft':crops,'size':256,'psnr':res,'unsharp':best[1]},open(f'{R}/z5detail.json','w'),indent=1)
