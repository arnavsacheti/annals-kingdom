import json
d=json.load(open('/tmp/claude-0/s/848456082722/scratchpad/roads/dl/wiki/contentIndex.json'))
d=d.get('content',d)
print(len(d))
import re
for k in ['shengo','ishin','nhandar','ilongazor','sember','toron','tōron','paril','mumakon','mūmakon']:
    print(k,[s for s,v in d.items() if k in (s+' '+v.get('title','')+' '+v.get('content','')).lower()][:10])
