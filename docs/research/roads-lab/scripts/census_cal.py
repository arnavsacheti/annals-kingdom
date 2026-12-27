# Calibrate ring radius/stroke by least-squares fit of a blurred annulus model at 15 known Settlements markers.
import json, numpy as np, cv2
from scipy.optimize import least_squares
from scipy.special import erf
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; D='/home/user/annals-kingdom/maps-site/data'
g=cv2.imread(f'{R}/atlas.png',0).astype(np.float64)
M=[m for m in json.load(open(f'{D}/maps_markers.json')) if m['type']=='Settlements']
def band(r,a,b,s): return 0.5*(erf((r-a)/(s*2**.5))-erf((r-b)/(s*2**.5)))
def fit(x,y,kind):
    ix,iy=int(x),int(y); h=7
    P=g[iy-h:iy+h+1,ix-h:ix+h+1]; yy,xx=np.mgrid[iy-h:iy+h+1,ix-h:ix+h+1]+0.5
    def model(p):
        if kind=='plain': cx,cy,a,b,s,pap,A=p; r=np.hypot(xx-cx,yy-cy); return pap-A*band(r,a,b,s),r
        cx,cy,a,b,s,pap,A,d=p; r=np.hypot(xx-cx,yy-cy); return pap-A*np.clip(band(r,a,b,s)+band(r,-d,d,s),0,1),r
    def res(p):
        m,r=model(p); w=(np.hypot(xx-x,yy-y)<=(6.0 if kind=='plain' else 7.0))
        return ((m-P)*w).ravel()
    p0=[x,y,2.4,4.2,0.5,P.max()-20,120] if kind=='plain' else [x,y,3.2,4.9,0.5,P.max()-20,120,1.6]
    lb=[x-2,y-2,1,2.5,0.25,60,30]; ub=[x+2,y+2,4,6,1.2,255,255]
    if kind=='double': lb=[x-2,y-2,2,3.5,0.25,60,30,0.5]; ub=[x+2,y+2,5,7,1.2,255,255,2.6]
    best=None
    for dx in (-1,0,1):
        for dy in (-1,0,1):
            q=list(p0); q[0]+=dx*0.7; q[1]+=dy*0.7
            o=least_squares(res,q,bounds=(lb,ub),loss='soft_l1',f_scale=12)
            if best is None or o.cost<best.cost: best=o
    p=best.x; m,r=model(p); w=r<=(5.5 if kind=='plain' else 6.5)
    cc=float(np.corrcoef(m[w],P[w])[0,1])
    return p,cc
# 15 plain rings at markers spread west->east, plus every major (mag) marker for the double ring
plain=[m for m in M if not m.get('mag')]; plain.sort(key=lambda m:m['x'])
out={'plain':[],'double':[]}
cands=[]
for m in plain:
    p,cc=fit(m['x']+1,m['y'],'plain')
    if np.hypot(p[0]-m['x']-1,p[1]-m['y'])<1.2 and cc>0.93: cands.append((m,p,cc))
sel=[cands[int(i)] for i in np.linspace(0,len(cands)-1,15).round()]
for m,p,cc in sel:
    cx,cy,a,b,s,pap,A=p
    out['plain'].append(dict(marker=m['name'],mx=m['x'],my=m['y'],cx=round(cx,2),cy=round(cy,2),r_in=round(a,3),r_out=round(b,3),r_mid=round((a+b)/2,3),stroke=round(b-a,3),sigma=round(s,3),paper=round(pap,1),ink=round(pap-A,1),corr=round(cc,4)))
for m in [m for m in M if m.get('mag')]:
    p,cc=fit(m['x']+1,m['y'],'double')
    cx,cy,a,b,s,pap,A,d=p
    out['double'].append(dict(marker=m['name'],mx=m['x'],my=m['y'],cx=round(cx,2),cy=round(cy,2),r_in=round(a,3),r_out=round(b,3),r_mid=round((a+b)/2,3),stroke=round(b-a,3),dot=round(d,3),sigma=round(s,3),paper=round(pap,1),ink=round(pap-A,1),corr=round(cc,4)))
summ={}
for k,v in out.items():
    good=[q for q in v if q['corr']>0.93]
    summ[k]={f:dict(median=round(float(np.median([q[f] for q in good])),3),min=round(float(min(q[f] for q in good)),3),max=round(float(max(q[f] for q in good)),3)) for f in ('r_in','r_out','r_mid','stroke','sigma','corr')+(('dot',) if k=='double' else ())}
    summ[k]['n']=len(good)
out['summary']=summ
json.dump(out,open(f'{R}/census/calibration.json','w'),ensure_ascii=False,indent=1)
print('usable marker fits',len(cands),'of',len(plain))
print(json.dumps(summ))
for k in ('plain','double'):
    for q in out[k]: print(k,q['marker'],q['cx']-q['mx'],q['cy']-q['my'],q['r_mid'],q['stroke'],q['sigma'],q['corr'])
