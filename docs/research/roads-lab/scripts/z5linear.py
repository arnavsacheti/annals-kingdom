import numpy as np, json, glob, os
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
T='/home/user/annals-kingdom/maps-site/tiles'; R='/tmp/claude-0/s/848456082722/scratchpad/roads'
def L(im): return np.asarray(im.convert('L'),np.float64)
a4=L(Image.open(f'{R}/atlas.png')); a5=L(Image.open(f'{R}/atlas-z5.png'))
a3=Image.new('RGB',(9*256,5*256))
for p in glob.glob(f'{T}/3/*/*.jpg'):
    a3.paste(Image.open(p).convert('RGB'),(int(p.split('/')[-2])*256,int(os.path.basename(p)[:-4])*256))
a3=L(a3)
crops=[(1108,1287),(1814,627),(2350,937),(968,507),(3000,1100)]  # z4 test crops, 256 px
train=[(1500,1100),(700,900),(2700,500),(1900,1500),(3400,900),(1300,600)]
K=5  # (2K+1)^2 taps
def design(lo,x,y,n,ph):
    dy,dx=ph
    cols=[lo[y+j:y+j+n, x+i:x+i+n].ravel() for j in range(-K,K+1) for i in range(-K,K+1)]
    cols.append(np.ones(n*n)); return np.stack(cols,1)
def run(lo,hi,tr,te,n):
    res=[0.0]*len(te)
    for ph in ((0,0),(0,1),(1,0),(1,1)):
        tgt=lambda x,y: hi[2*y+ph[0]:2*y+2*n:2, 2*x+ph[1]:2*x+2*n:2].ravel()
        A=sum(design(lo,x,y,n,ph).T@design(lo,x,y,n,ph) for x,y in tr)
        b=sum(design(lo,x,y,n,ph).T@tgt(x,y) for x,y in tr)
        w=np.linalg.solve(A+1e-3*np.eye(len(b)),b)
        for i,(x,y) in enumerate(te):
            res[i]+=np.mean((design(lo,x,y,n,ph)@w-tgt(x,y))**2)/4
    return [round(float(10*np.log10(255**2/m)),2) for m in res]
r45=run(a4,a5,train,crops,256)
# control: same predictor, z3 -> z4 over the same ground (z4 is known to hold detail z3 lacks)
r34=run(a3,a4,[(x//2,y//2) for x,y in train],[(x//2,y//2) for x,y in crops],128)
print('z4->z5 linear predictor PSNR',r45,'mean',round(float(np.mean(r45)),2))
print('z3->z4 linear predictor PSNR (control)',r34,'mean',round(float(np.mean(r34)),2))
d=json.load(open(f'{R}/z5detail.json')); d['linear_z4_to_z5']=r45; d['linear_z3_to_z4_control']=r34
json.dump(d,open(f'{R}/z5detail.json','w'),indent=1)
