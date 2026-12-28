import sys
from PIL import Image
a=Image.open('/tmp/claude-0/s/848456082722/scratchpad/roads/atlas.png').convert('RGB')
out='/tmp/claude-0/s/848456082722/scratchpad/roads/m-matched/work/'
for spec in sys.argv[1:]:
    x,y,w,h,k=map(int,spec.split(','))
    a.crop((x,y,x+w,y+h)).resize((w*k,h*k),Image.NEAREST).save(out+f'look-{x}-{y}-{w}x{h}.png')
