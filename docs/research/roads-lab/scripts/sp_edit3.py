p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
# town eligibility: close to a ring, or farther with a label lying between end and ring
rep("atring={}\n","""def town(p,t):
    d=np.hypot(*(rings-p).T)
    for r in np.argsort(d):
        if d[r]>30: break
        a=ang(t,rings[r]-p)
        if (d[r]<=16 and a<=70) or (a<=45 and occluder(p,rings[r])[0]>=0.3): return int(r)
    return None
atring={}
""")
rep("""    d=np.hypot(*(rings-p).T); r=int(d.argmin())
    if d[r]<=16 and ang(t,rings[r]-p)<=70: atring""","""    r=town(p,t)
    if r is not None: atring""")
rep("""    d=np.hypot(*(rings-p).T); r=int(d.argmin())
    if d[r]<=16 and ang(t,rings[r]-p)<=70:
        paths""","""    r=town(p,t)
    if r is not None:
        paths""")
# occluder must exist before the town stage
a=s.index("def occluder"); b=s.index("while True:\n    fe=free_ends()"); block=s[a:b]; s=s[:a]+s[b:]
c=s.index("# B: town rings"); s=s[:c]+block+s[c:]
rep("T.query_pairs(45.0)","T.query_pairs(60.0)")
rep("""        lim=60 if L<=14 else 35
        if L<1 or m>lim: continue
        occ,run=occluder(a[2],b[2])
""","""        if L<1 or m>60: continue
        occ,run=occluder(a[2],b[2])
        # short breaks may bend; long ones need alignment, or a label covering most of the way
        if not ((L<=14) or (L<=45 and m<=35) or (occ>=0.6 and m<=55)): continue
""")
rep("""    if best:
        paths[k]""","""    if not best:     # junction hidden under a label
        for j in tree.query_ball_point(p,25.0):
            if owner.get(j,k)==k: continue
            v=P[j]-p; l=np.linalg.norm(v)
            if ang(t,v)<=60 and occluder(p,P[j])[0]>=0.3 and (best is None or l<best[0]): best=(l,j)
        if best: log.setdefault('label_tee',[]).append([np.round(p).tolist(),np.round(P[best[1]]).tolist()])
    if best:
        paths[k]""")
open(p,'w').write(s)
