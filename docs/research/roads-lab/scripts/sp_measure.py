# hand-picked dots (read off 8x/12x zooms) -> refined centroids -> diameter and spacing stats
import json, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
R='/tmp/claude-0/s/848456082722/scratchpad/roads/'
rgb=np.asarray(Image.open(R+'atlas.png').convert('RGB')).astype(np.float32)
S=4
picks={
 'epeshu_coast':((1280,1390,12),[(22,675),(61,702),(103,720),(145,745),(186,766),(230,788),(275,803),(322,815),(370,826),(418,830),(463,830),(515,828),(562,826),(606,815),(650,800),(690,772),(723,741),(753,705),(785,679),(827,655),(873,642),(920,638),(968,640),(1015,648),(1064,658),(1110,665),(1156,678)]),
 'harney_top':((470,140,8),[(445,405),(470,383),(497,367),(525,353),(558,343),(588,336),(620,330),(650,325),(683,321),(715,313),(745,303),(775,296),(803,285),(830,267),(858,253),(888,240),(920,233),(950,228),(985,222),(1015,221),(1048,224)]),
 'harney_hatch':((470,140,8),[(325,590),(340,617),(353,646),(372,670),(394,696),(416,718),(440,740),(467,755),(493,773),(521,792),(550,805),(578,822),(607,835),(636,852),(664,862)]),
 'penthelon_green':((1900,700,8),[(91,26),(113,46),(134,72),(151,98),(166,128),(179,157),(192,185),(205,213),(219,242),(236,270),(253,298),(270,325),(288,352)]),
 'hanath_grey':((3380,1280,8),[(745,68),(768,80),(792,93),(818,110),(845,128),(870,150),(890,173),(911,197),(927,225),(936,255),(945,288),(960,320)]),
}
chs={'R':rgb[...,0],'G':rgb[...,1],'L':rgb@np.array([.299,.587,.114],np.float32)}
res={}
for cn,g in chs.items():
    diam=[];sp=[];depth=[];pts_all={}
    for name,((ox,oy,z),lst) in picks.items():
        pts=[]
        for px,py in lst:
            x,y=ox+px/z,oy+py/z
            ix,iy=int(x)-8,int(y)-8
            w=cv2.resize(g[iy:iy+17,ix:ix+17],None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
            u,v=(x-ix)*S,(y-iy)*S
            yy,xx=np.mgrid[:w.shape[0],:w.shape[1]]
            d2=np.hypot(xx+.5-u,yy+.5-v)
            m=d2<=1.6*S
            k=np.argmin(np.where(m,w,1e9)); ky,kx=divmod(k,w.shape[1])
            bg=np.percentile(w[d2<=5*S],85); dk=w[ky,kx]
            lab,_=ndi.label((w<(bg+dk)/2)&(np.hypot(xx-kx,yy-ky)<=2.5*S))
            comp=lab==lab[ky,kx]
            wt=(bg-w)*comp
            cx=(wt*(xx+.5)).sum()/wt.sum()/S+ix; cy=(wt*(yy+.5)).sum()/wt.sum()/S+iy
            diam.append(2*np.sqrt(comp.sum()/np.pi)/S); depth.append(bg-dk); pts.append((cx,cy))
        p=np.array(pts); d=np.hypot(*np.diff(p,axis=0).T); sp+=list(d); pts_all[name]=p.tolist()
    sp=np.array(sp); diam=np.array(diam)
    good=sp[sp<6]
    res[cn]=dict(n_dots=len(diam),n_pairs=len(sp),diam_median=float(np.median(diam)),diam_p10=float(np.percentile(diam,10)),diam_p90=float(np.percentile(diam,90)),
        sp_median=float(np.median(sp)),sp_p5=float(np.percentile(sp,5)),sp_p10=float(np.percentile(sp,10)),sp_p90=float(np.percentile(sp,90)),sp_p95=float(np.percentile(sp,95)),sp_min=float(sp.min()),sp_max=float(sp.max()),depth_p5=float(np.percentile(depth,5)),depth_median=float(np.median(depth)),
        by_area={k:float(np.median(np.hypot(*np.diff(np.array(v),axis=0).T))) for k,v in pts_all.items()})
    if cn=='R':
        # turn angle between successive steps
        t=[]
        for v in pts_all.values():
            a=np.diff(np.array(v),axis=0); ang=np.degrees(np.arctan2(a[:,1],a[:,0])); t+=list(np.abs((np.diff(ang)+180)%360-180))
        res['turn_deg']=dict(median=float(np.median(t)),p90=float(np.percentile(t,90)),p99=float(np.percentile(t,99)),max=float(np.max(t)))
        json.dump(pts_all,open(R+'m-spacing/work/handdots.json','w'))
        print('sorted spacing',np.round(np.sort(sp),2).tolist())
print(json.dumps(res,indent=1))
json.dump(res,open(R+'m-spacing/work/measure.json','w'),indent=1)
# hatch stripe contrast vs paper per channel, patch with stripes and no ink
for cn,g in chs.items():
    p=g[215:250,560:640]; print(cn,'hatch patch p2/p50/p98',np.percentile(p,[2,50,98]).round(1).tolist())
