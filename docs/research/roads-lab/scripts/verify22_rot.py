from PIL import Image
base='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(base+'atlas-z5.png').convert('RGB')
def rot(n,cx,cy,w,h,ang,s=6):
    cx,cy=2*cx,2*cy
    c=im.crop((cx-140,cy-140,cx+140,cy+140)).resize((280*s,280*s),Image.BICUBIC).rotate(ang,resample=Image.BICUBIC)
    m=140*s
    c.crop((m-w*s,m-h*s,m+int(0.25*w*s),m+h*s)).save(base+'verify17/'+n+'.png')
rot('ilong_z5',840,708,170,26,-36)
rot('paril_z5',846,732,100,24,-38)
