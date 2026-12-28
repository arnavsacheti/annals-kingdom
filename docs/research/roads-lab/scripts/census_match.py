# Rings = candidates whose ring ink is uniform (ink_std<0.06, visually checked: all glyphs; next class >=0.09 is
# letters/islets). Match to Settlements markers and city anchors within 12 px; write census.json and orphan crops.
import json, numpy as np, os, glob
from PIL import Image, ImageDraw
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
C=json.load(open(f'{R}/census/candidates.json'))
rings=[c for c in C if c['ink_std']<0.06 and c['ink_frac']>=0.9 and c['gap_frac']>=0.7]
rings.sort(key=lambda c:(c['y'],c['x']))
for i,c in enumerate(rings): c['id']=f'r{i+1:03d}'
P=np.array([[c['x'],c['y']] for c in rings])
pts=[dict(src='marker',name=m['name'],x=m['x'],y=m['y'],mag=bool(m.get('mag'))) for m in json.load(open(f'{D}/maps_markers.json')) if m['type']=='Settlements']
pts+=[dict(src='anchor',name=n,x=v['atlasX'],y=v['atlasY'],akind=v.get('kind')) for n,v in json.load(open(f'{D}/city-anchors.json')).items()]
matches=[]; unfound=[]; claim={c['id']:[] for c in rings}
for p in pts:
    d=np.hypot(P[:,0]-p['x'],P[:,1]-p['y']); order=np.argsort(d); i=int(order[0]); r=rings[i]
    q=dict(p,ring=r['id'],dist=round(float(d[i]),2),dx=round(r['x']-p['x'],2),dy=round(r['y']-p['y'],2))
    q['within12']=[rings[int(j)]['id'] for j in order if d[j]<=12]
    if d[i]<=12:
        matches.append(q)
        for j in order:
            if d[j]<=12: claim[rings[int(j)]['id']].append(dict(src=p['src'],name=p['name'],dist=round(float(d[j]),2),nearest=int(j)==i))
    else: unfound.append(q)
def nearest_pt(c,src=None):
    L=[p for p in pts if src is None or p['src']==src]
    d=[np.hypot(c['x']-p['x'],c['y']-p['y']) for p in L]; i=int(np.argmin(d)); return L[i],round(float(d[i]),2)
out_r=[]
for c in rings:
    out_r.append(dict(id=c['id'],x=c['x'],y=c['y'],kind='double' if c['kind']=='double' else 'ring',score=c['ncc'],fit=c['fit'],ink_std=c['ink_std'],matches=claim[c['id']]))
orph=[]
for c in out_r:
    if not c['matches']:
        p,d=nearest_pt(c)
        orph.append(dict(id=c['id'],x=c['x'],y=c['y'],kind=c['kind'],score=c['score'],crop=None,nearest_marker=f"{p['name']} ({p['src']})",nearest_px=d))
orph.sort(key=lambda o:-o['score'])
os.makedirs(f'{R}/census/crops',exist_ok=True)
for f in glob.glob(f'{R}/census/crops/*.png'): os.remove(f)
a=Image.open(f'{R}/atlas.png').convert('RGB')
for o in orph[:40]:
    x0,y0=int(round(o['x']))-90,int(round(o['y']))-65      # 180x130 atlas px -> 360x260 at 2x
    cr=a.crop((x0,y0,x0+180,y0+130)).resize((360,260),Image.NEAREST); e=ImageDraw.Draw(cr)
    u,v=(o['x']-x0)*2,(o['y']-y0)*2; rr=15 if o['kind']=='double' else 13
    e.ellipse((u-rr,v-rr,u+rr,v+rr),outline=(255,0,0),width=1)
    o['crop']=f"{R}/census/crops/{o['id']}.png"; cr.save(o['crop'])
# conflicts: one ring is the nearest ring of different names
conf=[]
for c in out_r:
    names=sorted({m['name'] for m in c['matches'] if m['nearest']})
    if len(names)>1: conf.append(dict(id=c['id'],x=c['x'],y=c['y'],names=[(m['src'],m['name'],m['dist']) for m in c['matches'] if m['nearest']]))
anchor_only=[dict(id=c['id'],x=c['x'],y=c['y'],anchors=[m['name'] for m in c['matches']]) for c in out_r if c['matches'] and not any(m['src']=='marker' for m in c['matches'])]
marker_orph=[c['id'] for c in out_r if not any(m['src']=='marker' for m in c['matches'])]
cal=json.load(open(f'{R}/census/calibration.json'))['summary']
json.dump(dict(frame='continuous atlas px (pixel index + 0.5), the frame maps-site/data and Leaflet unproject use; y down',
  score='masked NCC against the calibrated glyph (plain: ring radii 2..4 px; double: dot r 1.9 + ring 3..5 px), best of 16 subpixel phases',
  calibration=cal, badges=dict(excluded=0,method='census_discs.py: no filled dark disc with numerals exists on this print'),
  counts=dict(rings=len(out_r),doubles=sum(c['kind']=='double' for c in out_r),matched=len(out_r)-len(orph),orphans=len(orph),
    points=len(pts),points_matched=len(matches),unfound=len(unfound),rings_without_marker_incl_anchor_only=len(marker_orph)),
  rings=out_r,matches=matches,orphans=orph,unfound=unfound,conflicts=conf,anchor_only_rings=anchor_only),
  open(f'{R}/census/census.json','w'),ensure_ascii=False,indent=1)
print(json.load(open(f'{R}/census/census.json'))['counts'])
print('ORPHANS')
for o in orph: print(o['id'],o['x'],o['y'],o['kind'],o['score'],o['nearest_marker'],o['nearest_px'])
print('UNFOUND')
for u in unfound: print(u['src'],u['name'],u['x'],u['y'],u['ring'],u['dist'],u['dx'],u['dy'],claim[u['ring']] and [(m['src'],m['name'],m['dist']) for m in claim[u['ring']]])
print('CONFLICTS')
for c in conf: print(c)
print('ANCHOR ONLY'); print(anchor_only)
