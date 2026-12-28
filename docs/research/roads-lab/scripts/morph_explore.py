import numpy as np, cv2
R='/tmp/claude-0/s/848456082722/scratchpad/roads'; W=R+'/m-morph/work'
bgr=cv2.imread(R+'/atlas.png'); g=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY).astype(np.float32)
th=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
# roi: north coast dotted road east of Epeshu
for x0,y0,x1,y1,lab in [(1240,1400,1330,1456,'epeshu'),(1020,380,1200,520,'hatch_road'),(150,200,330,300,'hatch_plain')]:
    r=th[y0:y1,x0:x1]; 
    print(lab,'gray pct',np.percentile(g[y0:y1,x0:x1],[1,5,50,95]).round(),'th pct',np.percentile(r,[50,90,97,99,100]).round())
    for t in (30,45,60):
        n,l,st,cen=cv2.connectedComponentsWithStats((r>t).astype(np.uint8),8)
        a=st[1:,4]
        print(' t',t,'n',n-1,'area pct',np.percentile(a,[10,50,90]).round() if n>1 else None)
    cv2.imwrite(f'{W}/{lab}.png',cv2.resize(bgr[y0:y1,x0:x1],None,fx=8,fy=8,interpolation=cv2.INTER_NEAREST))
# hatch spectrum
for x0,y0 in [(150,200),(700,450),(1000,250),(300,100)]:
    p=g[y0:y0+128,x0:x0+128]; p=p-cv2.GaussianBlur(p,(0,0),6); w=np.outer(np.hanning(128),np.hanning(128))
    F=np.abs(np.fft.fftshift(np.fft.fft2(p*w,s=(512,512))))
    yy,xx=np.mgrid[-256:256,-256:256]; rr=np.hypot(xx,yy); F[rr<20]=0
    pk=[]
    G=F.copy()
    for k in range(4):
        i=np.unravel_index(np.argmax(G),G.shape); fy,fx=(i[0]-256)/512,(i[1]-256)/512
        pk.append((round(float(fx),4),round(float(fy),4),'period',round(float(1/np.hypot(fx,fy)),2),'amp',int(G[i])))
        G[rr_:=np.hypot(xx-(i[1]-256),yy-(i[0]-256))<10]=0; G[np.hypot(xx+(i[1]-256),yy+(i[0]-256))<10]=0
    print('patch',x0,y0,'median F',int(np.median(F[rr>=20])),pk)
