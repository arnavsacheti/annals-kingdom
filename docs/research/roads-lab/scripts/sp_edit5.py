p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
# A: second sweep allows right-angle corners (the print's zigzags round inlets)
rep("""changed=True
while changed:""","""for EXT,JOIN in ((70,85),(115,115)):
  changed=True
  while changed:""")
rep("if a<=70 and (best","if a<=EXT and (best")
rep("if max(a,a2)<=85 and","if max(a,a2)<=JOIN and")
# C as a function: short breaks are closed before the town stage, the rest after it
a=s.index("while True:\n    fe=free_ends()"); b=s.index("# ends that stop at a town take its ring centre") if "# ends that stop at a town take its ring centre" in s else None
rep("""while True:
    fe=free_ends(); best=None""","""def bridge(Lmax):
  global paths
  while True:
    fe=free_ends(); best=None""")
rep("T.query_pairs(60.0)","T.query_pairs(Lmax)")
rep("""if not ((L<=14) or""","""if not ((L<=14 and m<=70) or (L<=16 and m<=60) or""")
rep("# B: town rings","#B# town rings")
i=s.index("def bridge"); j=s.index("# ends that stop at a town"); body=s[i:j]; s=s[:i]+"bridge(60.0)\n"+s[j:]
k=s.index("#B# town rings"); s=s[:k]+body+"bridge(16.0)\n"+s[k:]
open(p,'w').write(s)
