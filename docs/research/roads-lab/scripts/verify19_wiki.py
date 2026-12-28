import json, re, unicodedata
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
d=json.load(open(R+'dl/wiki/contentIndex.json',encoding='utf8'))
f=lambda s: ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn')
names=['Ernbury','Tolēmi','Rhelbe','Ūgdon','Mānūs','Nīs','Tasta','Nhandar','Therel','Hauk','Hemer','Tōron','Rābamīth','Krot','Guzhub','Herītor','Auloron','Mūmakon','Kroton']
for n in names:
    k=f(n); hits=[]; titles=[]
    for slug,v in d.items():
        t=f(v.get('title','')+' '+v.get('content',''))
        if re.search(r'(?<!\w)'+re.escape(k)+r'(?!\w)',t): hits.append(slug)
        if f(v.get('title',''))==k or slug.lower().endswith('/'+k): titles.append(slug)
    print(n,len(hits),hits[:5],'TITLE',titles)
