# Candidates: NCC + NMS on the normalised image, ring gates, then text / ring-dot / legend masks.
import sys, json, time, numpy as np, cv2
sys.path.insert(0,'/tmp/claude-0/s/848456082722/scratchpad/roads/scripts')
from matched_lib import *
T0=time.time()
g,n,s=load(); t,w=disc_template(); sc=masked_ncc(n,t,w)
pk=nms(sc,0.45,2); P=np.array([(x,y) for x,y,_ in pk]); S=np.array([v for _,_,v in pk])
F=features(g,n,s,P)
gate=(F['contrast']>=70)&(F['zcontrast']>=1.5)&(F['darkfrac']<=0.34)&(~F['opposite'])&(F['ink']<=110)
# text mask: letter-sized ink components, dilated 3 px (swallows i-dots, periods, macrons)
ink=((g < cv2.boxFilter(g,cv2.CV_32F,(31,31))-45) & (g<120)).astype(np.uint8)
num,lab,st,_=cv2.connectedComponentsWithStats(ink,8)
w_,h_,a_=st[:,2],st[:,3],st[:,4]
letter=(a_>=12)&(w_<=60)&(h_<=60); letter[0]=False
text=cv2.dilate(letter[lab].astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
rings=json.load(open(f'{R}/rings.json'))
ringm=np.zeros(g.shape,np.uint8)
for r in rings: cv2.circle(ringm,(int(r['x']-0.5),int(r['y']-0.5)),6 if r['kind']=='plain' else 8,1,-1)
legend=np.zeros(g.shape,np.uint8); legend[1730:2160,30:915]=1
xi=np.clip(np.round(P[:,0]).astype(int),0,g.shape[1]-1); yi=np.clip(np.round(P[:,1]).astype(int),0,g.shape[0]-1)
intext=text[yi,xi]>0; inring=ringm[yi,xi]>0; inleg=legend[yi,xi]>0
keep=gate&~intext&~inring&~inleg
stats=dict(peaks=int(len(P)),pass_gates=int(gate.sum()),in_text=int((gate&intext).sum()),in_ring=int((gate&~intext&inring).sum()),
           in_legend=int((gate&~intext&~inring&inleg).sum()),candidates=int(keep.sum()),runtime_s=round(time.time()-T0,2))
print(stats)
np.savez(OUT+'/work/cand.npz',P=P[keep],S=S[keep],contrast=F['contrast'][keep],ink=F['ink'][keep],bg=F['bg'][keep],
         dropped_text=P[gate&intext],text=text)
json.dump(stats,open(OUT+'/work/detect_stats.json','w'))
# debug picture
dbg=cv2.imread(f'{R}/atlas.png')
dbg[text>0]=(dbg[text>0]*0.6+np.array([200,0,200])*0.4).astype(np.uint8)
dbg=cv2.resize(dbg,None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST) if False else dbg
cv2.imwrite(OUT+'/work/dbg_text.png',dbg)
