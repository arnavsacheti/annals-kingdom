import json
from collections import Counter
R='/home/user/annals-kingdom/maps-site/data/'
ca=json.load(open(R+'city-anchors.json')); ca={k:v for k,v in ca.items() if k!='_readme'}
print('city-anchors (excl _readme)',len(ca),Counter(v.get('kind') for v in ca.values()))
print('anchor fields',Counter(k for v in ca.values() for k in v))
mm=json.load(open(R+'maps_markers.json'))
minor=[m for m in mm if m.get('minor')]
names=set(ca)
print('minor markers with anchor',sum(1 for m in minor if m['name'] in names),'of',len(minor))
print('non-minor Settlements markers',sum(1 for m in mm if not m.get('minor') and m['type']=='Settlements'), 'with anchor', sum(1 for m in mm if not m.get('minor') and m['type']=='Settlements' and m['name'] in names))
print('marker types',Counter(m['type'] for m in mm))
print('anchors without marker',[k for k in ca if k not in {m['name'] for m in mm}])
tr=json.load(open(R+'traced-roads.json'))
import math
# land approach coverage: anchors whose 2.5*footR circle is crossed by a traced-roads chain
FOOT={'capital':26,'town':14,'village':9,'ruin':8}
def hit(a,pl):
  cx,cy=a['atlasX'],a['atlasY'];r=2.5*FOOT.get(a.get('kind'),9)
  for (ax,ay),(bx,by) in zip(pl,pl[1:]):
    dx,dy=bx-ax,by-ay;A=dx*dx+dy*dy
    if A<1e-9: continue
    fx,fy=ax-cx,ay-cy;B=2*(fx*dx+fy*dy);C=fx*fx+fy*fy-r*r;D=B*B-4*A*C
    if D<0: continue
    D=math.sqrt(D)
    for t in ((-B-D)/(2*A),(-B+D)/(2*A)):
      if 0<=t<=1: return True
  return False
nw=json.load(open(R+'named-ways.json'));sl=json.load(open(R+'sea-lanes.json'));pr=json.load(open(R+'party-route.json'))
legs=[]
for i in range(1,len(pr)):
  leg=[[pr[i-1]['x'],pr[i-1]['y']]]+[list(v) for v in pr[i].get('via',[])]+[[pr[i]['x'],pr[i]['y']]];legs.append(leg)
ca2=dict(ca);ca2['Summarch']={'atlasX':523,'atlasY':58,'kind':'town'};ca2['Penthelon']={'atlasX':1962,'atlasY':644,'kind':'village'}
land_now=[k for k,a in ca2.items() if any(hit(a,p) for p in legs+[w['pts'] for w in nw])]
land_tr=[k for k,a in ca2.items() if any(hit(a,p) for p in tr)]
print('anchors total',len(ca2),'land approaches now (route+named ways)',len(land_now),'with traced-roads chains',len(land_tr),'union',len(set(land_now)|set(land_tr)))
canon={'Epēshu','Summarch'}
gen_changed=[k for k in land_tr if ca2[k]['kind']!='ruin' and k not in canon]
print('generated (non-ruin, non-canon) towns crossed by a traced-roads.json chain',len(gen_changed),'trio among them',[k for k in gen_changed if k in ('Tamaron','Sokundo','Kanae')])
print('anchors within 3 footprint radii of another anchor (catchment overlap pairs)',sum(1 for a in ca2 for b in ca2 if a<b and ((ca2[a]['atlasX']-ca2[b]['atlasX'])**2+(ca2[a]['atlasY']-ca2[b]['atlasY'])**2)**.5<=3*FOOT.get(ca2[a]['kind'],9)))
