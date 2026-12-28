# names of the census rings each spacing chain passes through (via_rings), using census matches + orphan label reads
import json, numpy as np
from scipy.spatial import cKDTree
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
C=json.load(open(R+'census/census.json')); rings=C['rings']
lab={'r009':'Ernbury','r026':'Ītor Hāspira','r077':'Tolēmi','r042':'Pish','r102':'Rhelbe','r028':'Ūgdon','r154':'Mānūs','r100':'Nīs','r125':'Tasta','r128':'Nhandar','r079':'Therel','r073':'Hauk','r136':'Hemer','r157':'Shengo','r046':'Tōron','r039':'Paril','r049':'Paga','r161':'Rābamīth','r145':'Krot','r030':'Ishin','r106':'Guzhub','r029':'Herītor','r153':'Auloron','r038':'Pomos','r040':'Mūmakon','r151':'Maeges'}
aon={r['id']:r['anchors'][0] for r in C['anchor_only_rings']}
def name(r):
    if r['id'] in lab: return lab[r['id']]
    if r['id'] in aon: return aon[r['id']]
    m=[x for x in r.get('matches',[]) if x['src']=='marker'] or r.get('matches',[])
    return m[0]['name'] if m else '?'+r['id']
P=np.array([[r['x'],r['y']] for r in rings]); t=cKDTree(P)
out={}
for c in json.load(open(R+'m-spacing/chains.json')):
    v=c.get('via_rings',[])
    if not v: out[c['id']]=[]; continue
    d,i=t.query(np.array(v)); out[c['id']]=[name(rings[k])+('' if dd<1.5 else f'({dd:.1f})') for k,dd in zip(i,d)]
for k,v in out.items(): print(k,len(v),' > '.join(v))
json.dump(out,open(R+'digest/via.json','w'),ensure_ascii=False,indent=1)
