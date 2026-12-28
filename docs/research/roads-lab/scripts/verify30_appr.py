# how many city-anchors.json rows (non-ruin) would get >=1 land approach from each road network:
# a chain crossing the circle of radius 2.5*FOOT_R around the anchor (FOOT_R capital 26, town 14, village 9, ruin 8)
import json, numpy as np
D='/home/user/annals-kingdom/maps-site/data/'; R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
A=json.load(open(D+'city-anchors.json')); FR={'capital':26,'town':14,'village':9,'ruin':8}
out={}
for m in ('spacing','matched','morph'):
    C=json.load(open(R+f'm-{m}/chains.json')); hit=[]
    for n,a in A.items():
        if a['kind']=='ruin': continue
        c=np.array([a['atlasX'],a['atlasY']]); r=2.5*FR[a['kind']]; k=0
        for ch in C:
            p=np.asarray(ch['pts']); ins=np.hypot(*(p-c).T)<r
            k+=int((ins[1:]!=ins[:-1]).sum())
        if k: hit.append((n,k))
    out[m]=dict(anchors_nonruin=sum(1 for a in A.values() if a['kind']!='ruin'),with_land_approach=len(hit),trio={n:k for n,k in hit if n in('Tamaron','Sokundo','Kanae')})
print(json.dumps(out,ensure_ascii=False,indent=1)); json.dump(out,open(R+'verify17/appr.json','w'),ensure_ascii=False,indent=1)
