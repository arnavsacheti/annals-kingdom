p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
rep("d[r]<=13 and ang(t,rings[r]-p)<=70","d[r]<=16 and ang(t,rings[r]-p)<=70")
rep("# B: town rings. An end within 13 px (hand-measured peak of end-to-ring distance is 6-8 px)","# B: town rings. An end within 16 px (measured end-to-ring distances peak at 6-8 px)")
rep("""        best=None
        for i,a in enumerate(here):""","""        best=None; two=len(here)==2
        for i,a in enumerate(here):""")
rep("if dev<=75 and (best is None","if dev<=(140 if two else 75) and (best is None")
# the ring cap moves after gap bridging, so a label beyond a town can still be crossed
rep("""    for k,s,p,t in [e for e in free_ends() if any(np.allclose(e[2],q) for q in lst)]:
        paths[k]=(paths[k] if s else paths[k][::-1])+[('r',r)]; log['ring_end']+=1
paths""","paths")
rep("merge(a[0],a[1],b[0],b[1],[]); paths=","""v=b[2]-a[2]
    f=np.clip(((rings-a[2])@v)/(v@v),0,1); off=np.linalg.norm(rings-(a[2]+v*f[:,None]),axis=1); r=int(off.argmin())
    merge(a[0],a[1],b[0],b[1],[('r',r)] if off[r]<=8 else []); paths=""")
rep("# keep chains with enough dots","""# ends that stop at a town take its ring centre
for k,s,p,t in free_ends():
    d=np.hypot(*(rings-p).T); r=int(d.argmin())
    if d[r]<=16 and ang(t,rings[r]-p)<=70:
        paths[k]=(paths[k] if s else paths[k][::-1])+[('r',r)]; log['ring_end']+=1
# keep chains with enough dots""")
open(p,'w').write(s)
