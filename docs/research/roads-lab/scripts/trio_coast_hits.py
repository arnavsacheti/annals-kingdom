import json,re,math
R='/home/user/annals-kingdom/'
md=open(R+'docs/filigree/sheet-spec.md',encoding='utf8').read()
i=md.index('### 6.5 The rust coast road'); j=md.index('It passes the settlement rings',i)
pts=[(float(a),float(b)) for a,b in re.findall(r'\(([\d.]+), ([\d.]+)\)',md[i:j])]
print('coast road vertices (sheet-spec 6.5)',len(pts))
ca={k:v for k,v in json.load(open(R+'maps-site/data/city-anchors.json')).items() if k!='_readme'}
FOOT={'capital':26,'town':14,'village':9,'ruin':8}
def hits(a,pl):
  cx,cy=a['atlasX'],a['atlasY'];r=2.5*FOOT.get(a['kind'],9);out=[]
  for (ax,ay),(bx,by) in zip(pl,pl[1:]):
    dx,dy=bx-ax,by-ay;A=dx*dx+dy*dy
    if A<1e-9: continue
    fx,fy=ax-cx,ay-cy;B=2*(fx*dx+fy*dy);C=fx*fx+fy*fy-r*r;D=B*B-4*A*C
    if D<0: continue
    D=math.sqrt(D)
    for t in ((-B-D)/(2*A),(-B+D)/(2*A)):
      if 0<=t<=1: out.append(round(math.degrees(math.atan2(ay+dy*t-cy,ax+dx*t-cx)),1))
  return out
nw=json.load(open(R+'maps-site/data/named-ways.json'))
pr=json.load(open(R+'maps-site/data/party-route.json'))
legs=[[[pr[i-1]['x'],pr[i-1]['y']]]+[list(v) for v in pr[i].get('via',[])]+[[pr[i]['x'],pr[i]['y']]] for i in range(1,len(pr))]
tr=json.load(open(R+'maps-site/data/traced-roads.json'))
for n in ['Tamaron','Sokundo','Kanae','Epēshu','Rhup','Mago']:
  a=ca[n]
  now=[h for p in legs+[w['pts'] for w in nw] for h in hits(a,p)]
  print(n,a['kind'],'land crossings now',now,'| coast-road crossings',hits(a,pts),'| traced-roads.json crossings',[h for p in tr for h in hits(a,p)])
ruins=[k for k,a in ca.items() if a['kind']=='ruin'];print('ruins (landAppr ignored)',ruins)
