# as appr_sunroad.py, for the East-West Road redrawn over sp005 (finding 16). Writes plan/appr_eastwest.json
import json, runpy, numpy as np, cv2
g=runpy.run_path('/tmp/claude-0/s/848456082722/scratchpad/roads/plan/scripts/appr_sunroad.py')
C={c['id']:c for c in json.load(open(g['R']+'m-spacing/chains.json'))}
q=cv2.approxPolyDP(np.asarray(C['sp005']['pts'],np.float32).reshape(-1,1,2),0.5,False).reshape(-1,2)
w2=json.loads(json.dumps(g['ways'])); w2[1]['pts']=[[round(float(x),1),round(float(y),1)] for x,y in q]
base=g['base']; new=g['appr'](g['polys'](w2)); A=g['A']
ch=sorted(n for n in A if A[n]['kind']!='ruin' and base[n][0]!=new[n][0])
out=dict(land_changed=len(ch),changed=ch); json.dump(out,open(g['O']+'appr_eastwest.json','w'),ensure_ascii=False,indent=1); print(out)
