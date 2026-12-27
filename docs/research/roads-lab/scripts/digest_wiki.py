# slugs of wiki pages whose text mentions given names (reads the downloaded contentIndex as data)
import json, glob, sys
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
f=[p for p in glob.glob(R+'dl/**/*.json',recursive=True) if 'content' in p.lower()]
print(f)
d=json.load(open(f[0],encoding='utf8'))
names=['Ernbury','Tolēmi','Rhelbe','Ūgdon','Mānūs','Nīs','Tasta','Nhandar','Therel','Hauk','Hemer','Tōron','Rābamīth','Krot','Guzhub','Herītor','Auloron','Mūmakon','Paril','Parīl','Ilongazoro','Pish','Shengo','Ishin','Pomos','Ītor']
import re
for n in names:
    hits=[]
    for slug,v in d.items():
        t=(v.get('title','')+' '+v.get('content',''))
        if re.search(r'(?<!\w)'+re.escape(n)+r'(?!\w)',t): hits.append(slug)
    print(n, len(hits), hits[:6])
