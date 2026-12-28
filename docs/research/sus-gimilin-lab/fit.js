const fs=require('fs'); const b=JSON.parse(fs.readFileSync('/tmp/tmp.K58C3iV6QC/base.json'));
const N=768,K=800/768,X0=1060,Y0=1240,S=9000;
const g=v=>(v/S+0.5)*(N-1); const ax=x=>X0+g(x)*K, ay=z=>Y0+g(z)*K;
const C=[518,475]; const P=[X0+C[0]*K,Y0+C[1]*K]; // lower-edge convention of cell (518,475)
const u=[0.849,-0.529], v=[-0.529,-0.849];
const pts=[];
b.roads.forEach(r=>r.pts.forEach(p=>pts.push([ax(p[0]),ay(p[1]),'road '+r.from+'->'+r.to])));
b.rivers.forEach((r,i)=>r.pts.forEach(p=>pts.push([ax(p[0]),ay(p[1]),'river'+i])));
b.settlements.forEach(s=>pts.push([ax(s.x),ay(s.z),'set '+s.name]));
pts.push([1632.40,1631.15,'F01hmin']); pts.push([1649.06,1604.06,'AuraHoth']);
for(let z=0;z<N;z++)for(let x=0;x<N;x++){const i=z*N+x;if(b.H[i]<0||b.B[i]===0&&false){const X=X0+(x+.5)*K,Y=Y0+(z+.5)*K;if(Math.hypot(X-P[0],Y-P[1])<250)pts.push([X,Y,'sea'])}}
const q=(X,Y,A)=>{const dx=X-P[0],dy=Y-P[1];const s=dx*u[0]+dy*u[1],t=dx*v[0]+dy*v[1];return Math.sqrt((s/(s>0?A[0]:A[1]))**2+(t/(t>0?A[2]:A[3]))**2)};
for(const A of JSON.parse(process.argv[2])){ // [ne,sw,nw,se] px
 // footprint cells and min distance from each protected point to any footprint cell centre
 const fc=[];for(let z=300;z<650;z++)for(let x=350;x<700;x++){const X=X0+x*K,Y=Y0+z*K;if(q(X,Y,A)<1)fc.push([X,Y])}
 let worst=[];const by={};for(const p of pts){let m=1e9;for(const c of fc){const d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<m)m=d} if(!by[p[2]]||m<by[p[2]])by[p[2]]=m}
 const list=Object.entries(by).sort((a,b)=>a[1]-b[1]).slice(0,7).map(([k,m])=>k+' '+m.toFixed(1));
 let ymin=1e9;for(const c of fc)ymin=Math.min(ymin,c[1]);
 console.log(JSON.stringify(A),'cells',fc.length,'north edge y',ymin.toFixed(1),'| nearest:',list.join('; '));
}
