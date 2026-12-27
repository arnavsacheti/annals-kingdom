from PIL import Image
base='/tmp/claude-0/s/848456082722/scratchpad/roads/'
a=Image.open(base+'atlas.png').convert('RGB'); b=Image.open(base+'atlas-z5.png').convert('RGB')
# unrotated crops, same atlas window x 770..860, y 660..730
x0,y0,x1,y1=770,660,860,730
ca=a.crop((x0,y0,x1,y1)).resize(((x1-x0)*10,(y1-y0)*10),Image.BICUBIC)
cb=b.crop((2*x0,2*y0,2*x1,2*y1)).resize(((x1-x0)*10,(y1-y0)*10),Image.BICUBIC)
o=Image.new('RGB',(ca.width,ca.height*2+10),'white'); o.paste(ca,(0,0)); o.paste(cb,(0,ca.height+10)); o.save(base+'verify17/ilong_cmp.png')
