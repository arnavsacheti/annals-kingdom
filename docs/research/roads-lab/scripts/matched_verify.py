# Checks: (a) solid-line following: ink at midpoints of consecutive dots; (b) a synthetic-free control:
# dark fraction midway between dot pairs vs on the dots; (c) chain table and dots matched within 1.5 px.
import json, numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; OUT=R+'/m-matched'
g=cv2.imread(f'{R}/atlas.png',0).astype(np.float32); C=json.load(open(OUT+'/chains.json'))
def val(P): 
    P=np.array(P,np.float32)-0.5
    return cv2.remap(g,P[:,0][None],P[:,1][None],cv2.INTER_LINEAR)[0]
M=[];D=[]
for c in C:
    P=np.array(c['pts']); d=np.linalg.norm(np.diff(P,axis=0),axis=1); k=(d>=3.2)&(d<=5.0)
    M+=list(val((P[:-1][k]+P[1:][k])/2)); D+=list(val(P[:-1][k]))
M=np.array(M);D=np.array(D)
print('pitch pairs',len(M),'midpoint gray median %.0f'%np.median(M),'dot gray median %.0f'%np.median(D),
      'midpoints darker than 95: %d (%.1f%%)'%((M<95).sum(),100*(M<95).mean()))
for c in C: print(c['id'],c['n_dots'],[round(v) for v in c['pts'][0]],[round(v) for v in c['pts'][-1]],c['mean_spacing'])
G=json.load(open(OUT+'/work/gaps.json'))
for k,v in G.items():
    for gg in v['gaps']:
        if 2600<gg['at'][0]<2720 and 1400<gg['at'][1]<1750: print('gap chain',k,gg)
