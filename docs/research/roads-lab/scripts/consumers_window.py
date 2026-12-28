import json,re
R='/home/user/annals-kingdom/'
mm=json.load(open(R+'maps-site/data/maps_markers.json'))
ca={k:v for k,v in json.load(open(R+'maps-site/data/city-anchors.json')).items() if k!='_readme'}
src=open(R+'index.html',encoding='utf8').read()
i=src.index('function buildEpeshuMapData'); j=src.index('// ---------- boot',i)
blk=src[i:j]
sim=re.findall(r"\{name:'([^']+)', kind:'(\w+)', gridX:(\d+), gridZ:(\d+)",blk)
print('sim settlements in buildEpeshuMapData',len(sim))
X0,Y0,S=1060,1240,800/768
inwin=lambda x,y: X0<=x<X0+800 and Y0<=y<Y0+800
simn={n for n,_,_,_ in sim}
# sim names vs anchors
for n,k,gx,gz in sim:
  ax,ay=X0+(int(gx)+.5)*S, Y0+(int(gz)+.5)*S
  a=ca.get(n); d=((a['atlasX']-ax)**2+(a['atlasY']-ay)**2)**.5 if a else None
  print(' sim',n,k,'atlas',round(ax,1),round(ay,1),'anchor dist',None if d is None else round(d,1))
mw=[m for m in mm if m['type']=='Settlements' and inwin(m['x'],m['y'])]
print('settlement markers in DEM window',len(mw),'minor',sum(1 for m in mw if m.get('minor')))
print(' not in sim:',sorted(m['name'] for m in mw if m['name'] not in simn))
aw=[k for k,a in ca.items() if inwin(a['atlasX'],a['atlasY'])]
print('anchors in window',len(aw),'not in sim:',sorted(k for k in aw if k not in simn))
tr=json.load(open(R+'maps-site/data/traced-roads.json'))
print('traced-roads chains with any vertex in window',sum(1 for p in tr if any(inwin(x,y) for x,y in p)))
nw=json.load(open(R+'maps-site/data/named-ways.json'))
for w in nw: print('named way',w['name'],'pts',len(w['pts']),'in window',sum(1 for x,y in w['pts'] if inwin(x,y)))
mr=json.load(open(R+'maps-site/data/minor-regions.geojson'))
print('minor-regions ring vertices',sum(len(r) for f in mr['features'] for r in f['geometry']['coordinates']))
