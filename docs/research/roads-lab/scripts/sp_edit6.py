p='/tmp/claude-0/s/848456082722/scratchpad/roads/scripts/sp_link.py'; s=open(p).read()
assert s.count("bridge(16.0)\n")==1
s=s.replace("bridge(16.0)\n","")
assert s.count("def town(p,t):")==1
s=s.replace("def town(p,t):","bridge(16.0)\ndef town(p,t):")
open(p,'w').write(s)
