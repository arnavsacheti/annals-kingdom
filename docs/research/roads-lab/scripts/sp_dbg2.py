import json, numpy as np
exec(open('sp_link.py').read().split('while True:\n    fe=free_ends()')[0])
for p,q in [((1540,773),(1554,773)),((2628,309),(2633,336)),((1583,1559),(1560,1541)),((1464,1204),(1490,1224)),((1251,938),(1276,959)),((1634,1581),(1670,1590)),((1419,832),(1396,845))]:
    fe=free_ends()
    a=min(fe,key=lambda e:np.linalg.norm(e[2]-p)); b=min(fe,key=lambda e:np.linalg.norm(e[2]-q) if e[0]!=a[0] else 1e9)
    v=b[2]-a[2]; L=np.linalg.norm(v)
    print(np.round(a[2]),np.round(b[2]),round(float(L),1),round(ang(a[3],v)),round(ang(b[3],-v)),'occ,run',occluder(a[2],b[2]))
