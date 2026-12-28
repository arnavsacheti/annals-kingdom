from PIL import Image
base='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(base+'atlas.png').convert('RGB')
def rot(n,cx,cy,w,h,ang,s=10):
    c=im.crop((cx-60,cy-60,cx+60,cy+60)).resize((120*s,120*s),Image.BICUBIC)
    c=c.rotate(ang,resample=Image.BICUBIC)
    m=60*s
    c.crop((m-w*s,m-h*s,m+int(0.2*w*s),m+h*s)).save(base+'m-labels/'+n+'.png')
rot('paril_rot',846,732,50,12,-38)
rot('ilong_rot',836,708,85,14,-36)
