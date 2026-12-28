p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
rep("for k,s,p,t in free_ends():\n    best=None","done=[]\nfor k,s,p,t in free_ends():\n    best=None")
rep("""    if best:
        paths[k]""","""    if best and any(np.linalg.norm(p-q)<1 and np.linalg.norm(P[best[1]]-e)<1 for e,q in done): best=None   # mirror of a junction already made
    if best and np.linalg.norm(P[best[1]]-p)<0.5: best=None
    if best:
        done.append((p,P[best[1]]))
        paths[k]""")
open(p,'w').write(s)
