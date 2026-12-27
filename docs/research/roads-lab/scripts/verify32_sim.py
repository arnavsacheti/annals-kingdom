import json, math, collections
D='/home/user/annals-kingdom/maps-site/data/'; R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
M=json.load(open(D+'maps_markers.json')); C=json.load(open(R+'census/census.json'))
rings={r['id']:r for r in C['rings']}
S=[m for m in M if m.get('type')=='Settlements']
print('settlement markers',len(S),'all markers',len(M), collections.Counter(m.get('type') for m in M))
def near(x,y): 
    r=min(rings.values(),key=lambda r:math.hypot(r['x']-x,r['y']-y)); return r['id'],round(math.hypot(r['x']-x,r['y']-y),2)
mid=[(m['name'],m['x'],m['y'])+near(m['x'],m['y']) for m in S]
print('markers with nearest ring 3<d<=12:',[t for t in mid if 3<t[4]<=12])
print('markers >12:',[t[0] for t in mid if t[4]>12])
# non-settlement markers within 3 px of a ring
print('non-settlement within 3px of a ring',[(m['name'],m.get('type'))+near(m['x'],m['y']) for m in M if m.get('type')!='Settlements' and near(m['x'],m['y'])[1]<=3])
# simulate plan
pos={m['name']:(m['x'],m['y']) for m in S}
moves={'Pish':'r042','Paril':'r039','Ītor Hāspira':'r026','Pomos':'r038','Ishin':'r030','Paga':'r049','Drāmūz':'r152'}
for n,r in moves.items(): pos[n]=(rings[r]['x'],rings[r]['y'])
adds={'Ernbury':'r009','Herītor':'r029','Ūgdon':'r028','Mūmakon':'r040','Tōron':'r046','Hauk':'r073','Tolēmi':'r077','Therel':'r079','Nīs':'r100','Rhelbe':'r102','Guzhub':'r106','Tasta':'r125','Nhandar':'r128','Hemer':'r136','Krot':'r145','Auloron':'r153','Mānūs':'r154','Rābamīth':'r161'}
ao={'Sokundo':'r110','Kanae':'r111','Mīth Mirdānak':'r113','Aldorūs':'r114','Rhup':'r116','Rēketis':'r118','Āglaz':'r120','Mago':'r122','Pharzeban':'r127','Perōna':'r130','Sardil':'r135','Tarap':'r141','Thalbaen':'r146','Medem':'r148','Kardunash':'r159','Shengo':'r157'}
for d in (adds,ao):
    for n,r in d.items(): pos[n]=(rings[r]['x'],rings[r]['y'])
claim=collections.defaultdict(list)
for n,(x,y) in pos.items():
    for r in rings.values():
        if math.hypot(r['x']-x,r['y']-y)<=3: claim[r['id']].append(n)
un=[r for r in rings if not claim[r]]; multi={r:v for r,v in claim.items() if len(v)>1}
print('markers after plan',len(pos),'rings unclaimed',un,'multi',multi)
print('markers without ring <=3 after plan',[n for n,(x,y) in pos.items() if near(x,y)[1]>3])
