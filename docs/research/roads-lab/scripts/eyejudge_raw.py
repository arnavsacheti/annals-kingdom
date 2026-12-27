# raw atlas cuts (no overlay) for eye-judging the method crops; quadrant cuts upscaled 2x
import sys, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; O=R+'/eyejudge'
a=cv2.imread(R+'/atlas.png')
for spec in sys.argv[1:]:
    x0,y0=map(int,spec.split(','))
    c=a[y0:y0+600,x0:x0+600]
    cv2.imwrite(f'{O}/raw-{x0}-{y0}.png',c)
    for qy in (0,300):
        for qx in (0,300):
            q=cv2.resize(c[qy:qy+300,qx:qx+300],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
            cv2.imwrite(f'{O}/raw-{x0}-{y0}-q{qx}-{qy}.png',q)
