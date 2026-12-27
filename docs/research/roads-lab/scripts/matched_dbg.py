import numpy as np, cv2
g=cv2.imread('/tmp/claude-0/s/848456082722/scratchpad/roads/atlas.png',0)
np.set_printoptions(linewidth=250)
for x,y in [(1314,1459),(1352,1443)]:
    print(g[y-4:y+5,x-12:x+13])
