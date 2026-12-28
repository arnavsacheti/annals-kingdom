import json, numpy as np, sys
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'; W=R+'m-spacing/work/'
ch=json.load(open(R+'m-spacing/chains.json')); A=json.load(open(W+'cands.json')); C=json.load(open(W+'raw_chains.json'))['C']
used={tuple(np.round(p,2)) for c in ch for p in c['pts']}
for a in sys.argv[1:]:
    x,y,r=map(float,a.split(','))
    print('==',a)
    for c in ch:
        idx=[i for i,p in enumerate(c['pts']) if np.hypot(p[0]-x,p[1]-y)<r]
        if idx: print(c['id'],'idx',idx[0],'..',idx[-1],'of',len(c['pts']),[tuple(np.round(c['pts'][i]).astype(int).tolist()) for i in idx])
    for c in A:
        if np.hypot(c['x']-x,c['y']-y)<r and c['d']>1.5 and c['elong']<2 and tuple(np.round([c['x'],c['y']],2)) not in used:
            gated=any(abs(k['x']-c['x'])<.1 and abs(k['y']-c['y'])<.1 for k in C)
            print('   unused',round(c['x'],1),round(c['y'],1),'gated' if gated else {k:round(c[k],2) for k in ('d','elong','fill','arc','peak')},'glyph',round(c['glyph_d'],1))
