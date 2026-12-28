import json, numpy as np, cv2
from scipy.signal import fftconvolve
from scipy.ndimage import maximum_filter
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
g=cv2.imread(f'{R}/atlas.png',0).astype(np.float64)
H,W=g.shape
def disc_profile(kind,size,ox,oy,ss=8,sigma=0.37):
    # ink coverage of the calibrated glyph, centre at (size/2+ox, size/2+oy) in continuous px
    n=size*ss; yy,xx=(np.mgrid[0:n,0:n]+0.5)/ss; r=np.hypot(xx-size/2-ox,yy-size/2-oy)
    if kind=='plain': c=((r>=1.93)&(r<4.0))
    else: c=((r<1.9)|((r>=2.98)&(r<5.0)))
    c=cv2.GaussianBlur(c.astype(np.float64),(0,0),sigma*ss)
    c=c.reshape(size,ss,size,ss).mean((1,3))
    py,px=np.mgrid[0:size,0:size]+0.5; rr=np.hypot(px-size/2-ox,py-size/2-oy)
    return c,rr
