import json, numpy as np
R='/tmp/claude-0/s/848456082722/scratchpad/roads'
C=json.load(open(f'{R}/census/candidates.json'))
for i,c in enumerate(C): c['i']=i
def dump(n,sel): json.dump([dict(x=c['x'],y=c['y'],label=f"{c['i']} {c['kind'][0]} n{c['ncc']:.2f} s{c['ink_std']:.2f}") for c in sel],open(f'{R}/census/{n}.json','w'))
A=[c for c in C if c['ink_std']<0.06]
B=[c for c in C if 0.06<=c['ink_std']<0.19 or (c['ink_std']>=0.19 and c['ncc']>=0.83)]
print(len(A),len(B), 'A with ink_frac<0.9:',sum(c['ink_frac']<0.9 for c in A))
A.sort(key=lambda c:c['ncc']); B.sort(key=lambda c:-c['ncc'])
for k in range(0,len(A),80): dump(f'revA{k//80}',A[k:k+80])
dump('revB',B)
