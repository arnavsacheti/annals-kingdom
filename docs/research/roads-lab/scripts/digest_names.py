# For each orphan label read and a few asked names: does a marker / anchor / gazetteer row with that (folded) name exist, and where.
import json, unicodedata, math
D='/home/user/annals-kingdom/maps-site/data/'
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
f=lambda s: ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn').replace('-',' ').strip()
M=json.load(open(D+'maps_markers.json')); M=M if isinstance(M,list) else M.get('markers',M)
A=json.load(open(D+'city-anchors.json'))
G=json.load(open(D+'gazetteer.json')); G=G if isinstance(G,list) else G.get('entries',G)
C=json.load(open(R+'census/census.json'))
orph={o['id']:o for o in C['orphans']}
labels={'r009':'Ernbury','r026':'Ītor Hāspira','r077':'Tolēmi','r042':'Pish','r102':'Rhelbe','r028':'Ūgdon','r154':'Mānūs','r100':'Nīs','r125':'Tasta','r128':'Nhandar','r079':'Therel','r073':'Hauk','r136':'Hemer','r157':'Shengo','r046':'Tōron','r039':'Paril','r049':'Paga','r161':'Rābamīth','r145':'Krot','r030':'Ishin','r106':'Guzhub','r029':'Herītor','r153':'Auloron','r038':'Pomos'}
extra=['Mūmakon','Kroton','Ilongazoro','Nhandar Khezīn','Malau','Hordon','Maeges','Drāmūz','Atauk']
def look(name):
    k=f(name); out={}
    out['markers']=[(m['name'],m.get('type'),m['x'],m['y'],bool(m.get('minor')),bool(m.get('mag'))) for m in M if f(m['name'])==k]
    out['anchors']=[(n,a.get('atlasX'),a.get('atlasY'),a.get('kind')) for n,a in A.items() if f(n)==k] if isinstance(A,dict) else []
    out['gaz']=[(g['name'],g.get('kind'),g.get('x'),g.get('y'),g.get('wiki')) for g in G if f(g['name'])==k]
    return out
res={}
for rid,lab in labels.items():
    o=orph[rid]; r=look(lab)
    for key in ('markers','anchors','gaz'):
        r[key]=[list(t)+[round(math.hypot(t[2 if key!='anchors' else 1]-o['x'],t[3 if key!='anchors' else 2]-o['y']),1)] for t in r[key]]
    res[rid]=dict(label=lab,x=o['x'],y=o['y'],**r)
for e in extra: res[e]=look(e)
json.dump(res,open(R+'digest/names.json','w'),indent=1,ensure_ascii=False)
for k,v in res.items(): print(k,json.dumps(v,ensure_ascii=False))
