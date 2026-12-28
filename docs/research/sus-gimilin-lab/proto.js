// prototype of the tool's pure massif function (grid cells, integer 1/32 m units)
const N=768;
function hash(ix,iz,seed){let h=Math.imul(ix,0x27d4eb2d)^Math.imul(iz,0x165667b1)^seed;h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296*2-1}
function vnoise(x,z,wl,seed){const fx=x/wl,fz=z/wl,ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz;const sx=tx*tx*(3-2*tx),sz=tz*tz*(3-2*tz);
 const a=hash(ix,iz,seed),b=hash(ix+1,iz,seed),c=hash(ix,iz+1,seed),d=hash(ix+1,iz+1,seed);return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz}
function massif(U,P){ // U: Int32Array of (R*256+G) units; returns new array
 const {cx,cz,ne,sw,nw,se,top,rough}=P; const L=Math.sqrt(119*119+74*74); const A=(top+300)*32-U[cz*N+cx];
 const out=Int32Array.from(U);
 for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){const dx=ix-cx,dz=iz-cz;const s=(119*dx-74*dz)/L,t=(-74*dx-119*dz)/L;
  const a=s>0?ne:sw,b=t>0?nw:se;const q2=(s/a)*(s/a)+(t/b)*(t/b);if(q2>=1)continue;const i=iz*N+ix;if(U[i]<300*32)continue;
  const q=Math.sqrt(q2);let w=(1-q)*(1-q2);
  if(rough){const n=0.65*vnoise(ix,iz,32,0x5a5)+0.35*vnoise(ix,iz,13,0x6b6);w+=rough*n*4*q*(1-q)*(1-q)*2;}
  out[i]=U[i]+Math.round(A*w);}
 return out;}
module.exports={massif};
