p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
rep("if not ((L<=14 and m<=70) or","mutual=all(min(np.linalg.norm(e[2]-x[2]) for e in fe if e[0]!=x[0])>L-0.01 for x in (a,b))\n        if not ((L<=14 and m<=70) or (L<=14 and m<=100 and mutual) or")
rep("if L<1 or m>60: continue","if L<1 or m>100: continue")
rep("""        if best: log.setdefault('label_tee',[]).append([np.round(p).tolist(),np.round(P[best[1]]).tolist()])
""","""        if best: hidden=True
""")
rep("    best=None\n    for j in tree.query_ball_point(p,9.0):","    best=None; hidden=False\n    for j in tree.query_ball_point(p,9.0):")
rep("""        done.append((p,P[best[1]]))""","""        done.append((p,P[best[1]]))
        if hidden: log.setdefault('label_tee',[]).append([np.round(p).tolist(),np.round(P[best[1]]).tolist()])""")
# two chains that end on the same point are one road
rep("paths.sort(key=lambda p:-nd(p))","""def strip(p):   # a junction node that repeats a neighbour is not a second point
    out=[p[0]]
    for n in p[1:]:
        if np.linalg.norm(xy(n)-xy(out[-1]))>0.5: out.append(n)
    return out
log['merged_at_end']=0
while True:
    ends=[(k,s,xy(p[-1] if s else p[0])) for k,p in enumerate(paths) if p is not None for s in (0,1)]
    hit=None
    for i,(k,s,q) in enumerate(ends):
        same=[e for e in ends if np.linalg.norm(e[2]-q)<0.5]
        if len(same)==2 and same[0][0]!=same[1][0]: hit=same; break
    if not hit: break
    (k1,s1,_),(k2,s2,_)=hit; merge(k1,s1,k2,s2,[]); paths=[p for p in paths if p is not None]; log['merged_at_end']+=1
paths=[strip(p) for p in paths]
paths.sort(key=lambda p:-nd(p))""")
rep("chains.append(dict(id=f'sp{c+1:03d}',pts=np.round(q,2).tolist(),n_dots=nd(p),","chains.append(dict(id=f'sp{c+1:03d}',pts=np.round(q,2).tolist(),n_dots=len({n[1] for n in p if n[0]=='d'}),")
open(p,'w').write(s)
