from PIL import Image
base='/tmp/claude-0/s/848456082722/scratchpad/roads/'
im=Image.open(base+'atlas.png').convert('RGB')
def cut(n,box,s=8):
    c=im.crop(box); c.resize((c.width*s,c.height*s),Image.LANCZOS).save(base+'m-labels/'+n+'.png')
cut('r039',(800,700,870,775))
cut('r046',(970,762,1025,795))
cut('r125',(2765,1590,2820,1620))
cut('r128',(2882,1610,2955,1635))
cut('r079',(3735,1212,3790,1240))
cut('r073',(3360,1120,3405,1140))
cut('r136',(2450,1648,2505,1668))
cut('r157',(1395,1755,1455,1780))
