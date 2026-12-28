# crop atlas.png around a point, upscale, mark given points; args: x0 y0 x1 y1 scale out [x,y ...]
import sys, cv2
a=sys.argv; x0,y0,x1,y1,s=map(int,a[1:6]); out=a[6]
im=cv2.imread('/tmp/claude-0/s/848456082722/scratchpad/roads/atlas.png')[y0:y1,x0:x1]
im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
for i in range(7,len(a),2):
    x,y=float(a[i]),float(a[i+1]); cv2.circle(im,(int((x-x0)*s),int((y-y0)*s)),3*s,(0,0,255),1)
cv2.imwrite(out,im)
