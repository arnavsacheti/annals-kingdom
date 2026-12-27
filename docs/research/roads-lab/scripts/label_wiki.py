import json,unicodedata,re
d=json.load(open('/tmp/claude-0/s/848456082722/scratchpad/roads/dl/wiki/contentIndex.json'))
d=d.get('content',d)
print(len(d))
def n(s): return re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower())
for L in ['Ernbury','Ītor Hāspira','Tolēmi','Pish','Rhelbe','Ūgdon','Mānūs','Nīs']:
    k=n(L)
    ex=[(s,v.get('title')) for s,v in d.items() if n(v.get('title',''))==k or n(s.split('/')[-1])==k]
    print(L,'EXACT',ex)
    if len(k)>3:
        print('  contains',[(s,v.get('title')) for s,v in d.items() if k in n(s.split('/')[-1]) or k in n(v.get('title',''))])
    pat=re.compile(r'(?<![A-Za-z])'+re.escape(n(L) if ' ' not in L else 'itor haspira')+r'(?![A-Za-z])')
    m=[s for s,v in d.items() if pat.search(unicodedata.normalize('NFKD',v.get('content','')).encode('ascii','ignore').decode().lower())]
    print('  mentions',m[:10])
