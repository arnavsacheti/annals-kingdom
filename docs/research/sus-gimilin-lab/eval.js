const {load,at,bbox}=require('/home/user/annals-kingdom/tools/filigree-dem.js');
const {massif}=require('./proto.js');
const base=load(),N=768,K=800/768,CELL=9000/767;
const U=Int32Array.from(base,h=>Math.round((h+300)*32));
const cands=JSON.parse(process.argv[2]);
const gj=JSON.parse(require('fs').readFileSync('/home/user/annals-kingdom/maps-site/data/minor-regions.geojson'));
const poly=n=>gj.features.find(f=>f.properties.name===n).geometry.coordinates[0];
const inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[d,e]=P[j];if((b>p.y)!==(e>p.y)&&p.x<(d-a)*(p.y-b)/(e-b)+a)c=!c;}return c};
for(const P of cands){
 const V=massif(U,P); const H=Float64Array.from(V,v=>v/32-300);
 let mx=-1e9,mi=0,ms=0,snow=0,white=0,ch=0,s1=0;
 for(let i=0;i<N*N;i++){if(H[i]>mx){mx=H[i];mi=i} if(V[i]!==U[i]){ch++;const x=1060+(i%N+.5)*K,y=1240+((i/N|0)+.5)*K;if(x>=1216&&x<1760&&y>=1376&&y<1664)s1++;} if(H[i]>820)snow++; if(H[i]>1050)white++;}
 for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){const i=z*N+x;if(V[i]===U[i])continue;const s=Math.hypot(H[i+1]-H[i-1],H[i+N]-H[i-N])/(2*CELL);if(s>ms)ms=s}
 // slope histogram inside massif
 let st=[0,0,0,0];for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){const i=z*N+x;if(V[i]===U[i])continue;const s=Math.hypot(H[i+1]-H[i-1],H[i+N]-H[i-N])/(2*CELL);st[s<0.5?0:s<0.85?1:s<1.5?2:3]++}
 const run=bbox(H,1060,1240,1860,2040,15);
 const pr=n=>{const Pg=poly(n);const a=run.peaks.filter(p=>inP(p,Pg));return a.find(p=>p.prom>=100)||a[0]};
 const f01=bbox(H,1632,1600,1664,1632,15);
 console.log(JSON.stringify(P),'\n  max',mx,'at',mi%N,(mi/N|0),'cells changed',ch,'sheet1 cells',s1,'maxslope',ms.toFixed(2),'slope bins <.5/<.85/<1.5/>=1.5',st.join('/'),'>820',snow,'('+(snow*CELL*CELL/1e4).toFixed(1)+' ha) >1050',white,
  '\n  F01 hmin/hmax',f01.hmin,f01.hmax,'window peaks15',run.peaks.length,'hmax',run.hmax,
  '\n  Aura',JSON.stringify(pr('Aura-Hōth Hanath')),'Sus',JSON.stringify(pr('Sūs Gimilīn')),'Rhosh',JSON.stringify(pr('Rhoshkhon')));
 if(process.argv[3]){const o=[];for(const d of [0,10,20,30,45,60,75,90]){for(const [nm,ux,uy] of [['NE',0.849,-0.528],['SW',-0.849,0.528],['NW',-0.528,-0.849],['SE',0.528,0.849]]){o.push(nm+d+':'+at(H,1060+518.5*K+ux*d,1240+475.5*K+uy*d).h)}}console.log('  profile',o.join(' '))}
}
