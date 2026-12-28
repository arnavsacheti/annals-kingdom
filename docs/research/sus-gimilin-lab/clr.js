const fs=require('fs'); const b=JSON.parse(fs.readFileSync('/tmp/tmp.K58C3iV6QC/base.json'));
const N=768,K=800/768,X0=1060,Y0=1240,S=9000;
const g=v=>(v/S+0.5)*(N-1); const ax=x=>X0+g(x)*K, ay=z=>Y0+g(z)*K;
const P=[1600,1735], u=[0.849,-0.529], v=[-0.529,-0.849];
const pts=[]; // [x,y,tag]
b.roads.forEach(r=>r.pts.forEach(p=>pts.push([ax(p[0]),ay(p[1]),'road '+r.from+'->'+r.to])));
b.rivers.forEach((r,i)=>r.pts.forEach(p=>pts.push([ax(p[0]),ay(p[1]),'river'+i])));
b.lakes.forEach((l,i)=>pts.push([X0+l.c[0]*K,Y0+l.c[1]*K,'lake'+i+' n'+l.n]));
b.settlements.forEach(s=>pts.push([ax(s.x),ay(s.z),'set '+s.name]));
pts.push([1632.40,1631.15,'F01hmin']); pts.push([1649.06,1604.06,'AuraHoth']);
for(let z=0;z<N;z++)for(let x=0;x<N;x++){if(b.H[z*N+x]<0){const X=X0+(x+.5)*K,Y=Y0+(z+.5)*K;if(Math.hypot(X-P[0],Y-P[1])<200)pts.push([X,Y,'sea'])}}
// for each of 16 bearings in ridge frame: nearest feature within a 22.5deg sector
const sec={};
for(const p of pts){const dx=p[0]-P[0],dy=p[1]-P[1];const s=dx*u[0]+dy*u[1],t=dx*v[0]+dy*v[1];const d=Math.hypot(dx,dy);let a=Math.atan2(t,s)*180/Math.PI;const k=Math.round(((a+360)%360)/22.5)%16;if(!sec[k]||d<sec[k].d)sec[k]={d:+d.toFixed(1),s:+s.toFixed(1),t:+t.toFixed(1),tag:p[2]}}
for(let k=0;k<16;k++)console.log((k*22.5)+'deg (0=NE ridge,90=NW)',JSON.stringify(sec[k]));
