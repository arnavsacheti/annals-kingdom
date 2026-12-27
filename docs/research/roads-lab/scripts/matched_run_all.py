# Full pipeline with wall time: measure dots -> detect -> chain -> render (then eval/verify are checks).
import subprocess, sys, time, json
D='/tmp/claude-0/s/848456082722/scratchpad/roads'; T={}
T0=time.time()
for f in ('measure','detect','chain','render'):
    t=time.time()
    subprocess.run([sys.executable,'-I',f'{D}/scripts/matched_{f}.py'],check=True,stdout=open(f'{D}/m-matched/work/{f}.log','w'))
    T[f]=round(time.time()-t,2)
T['total']=round(time.time()-T0,2); print(T); json.dump(T,open(f'{D}/m-matched/work/runtime.json','w'))
for f in ('eval','verify','hatch'):
    subprocess.run([sys.executable,'-I',f'{D}/scripts/matched_{f}.py'],check=True,stdout=open(f'{D}/m-matched/work/{f}.log','w'))
import numpy as np
C=json.load(open(D+'/m-matched/chains.json'))
P=np.array([p for c in C for p in c['pts']])
for x0,y0,x1,y1 in [(400,230,540,330),(660,150,800,250)]:
    print('chain pts in road-free hatch box',(x0,y0),int(((P[:,0]>=x0)&(P[:,0]<x1)&(P[:,1]>=y0)&(P[:,1]<y1)).sum()))
print('chains',len(C),'dots',sum(c['n_dots'] for c in C))
