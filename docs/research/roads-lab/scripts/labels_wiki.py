import json,unicodedata,re
d=json.load(open('/tmp/claude-0/s/848456082722/scratchpad/roads/dl/wiki/contentIndex.json'))
d=d.get('content',d)
def f(s): return ''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c)).lower().replace('’',"'").replace('-',' ').strip()
names=['Tasta','Nhandar','Therel','Hauk','Hemer','Shengo','Tōron','Paril',"Pari'l","Pa'ril",'Laem','Malau']
for n in names:
    k=f(n)
    ex=[(s,v.get('title')) for s,v in d.items() if f(v.get('title',''))==k or f(s.split('/')[-1])==k]
    part=[(s,v.get('title')) for s,v in d.items() if re.search(r'\b'+re.escape(k)+r'\b',f(v.get('title','')+' | '+s))]
    body=[s for s,v in d.items() if re.search(r'\b'+re.escape(k)+r'\b',f(v.get('content','')))]
    print(n,'EXACT',ex,'PART',part[:8],'BODY',body[:8])
