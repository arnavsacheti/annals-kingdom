// usage: node run.js <variantJSON|none> <out.json>  -- serves the repo read-only on port 0, optional in-memory bump
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const REPO='/home/user/annals-kingdom';
const variant=process.argv[2]==='none'?null:JSON.parse(process.argv[2]);
const out=process.argv[3];
let html=fs.readFileSync(REPO+'/index.html','utf8');
if(variant&&variant.uri){ const n=fs.readFileSync('/tmp/tmp.tOjuMO9Nl4/uri.txt','utf8'); html=html.replace(/(const EPESHU_HF_URI = 'data:image\/png;base64,)[^']+/,(m,a)=>a+n); }
if(variant){
  const anchor="W.H = new Float32Array(window.CUSTOM_MAP_DATA.H);";
  if(!html.includes(anchor)) throw new Error('anchor');
  const code=anchor+`
    { const V=${JSON.stringify(variant)};
      for(let iz=0;iz<N;iz++) for(let ix=0;ix<N;ix++){
        const dx=ix-V.gx, dz=iz-V.gz, u=dx*0.849-dz*0.528, v=dx*0.528+dz*0.849, t=Math.hypot(u/(V.ra||V.r),v/V.r); if(t>=1) continue;
        continue; const i=iz*N+ix, h=W.H[i]; if(h<=0) continue;
        const c=Math.min(1,h/V.coast);
        const f=Math.pow(1-t,V.p);
        W.H[i]=h+(V.top-V.h0)*f*c;
      } }`;
  html=html.replace(anchor,code);
  if(variant.noSrc){ const a2="cands.push({ix, iz, h:H[idx(ix,iz)]});";
    if(!html.includes(a2)) throw new Error('anchor2');
    html=html.replace(a2,`{ const V=${JSON.stringify(variant)}; const dx=ix-V.gx, dz=iz-V.gz, u=dx*0.849-dz*0.528, v=dx*0.528+dz*0.849; if(Math.hypot(u/(V.ra||V.r),v/V.r)>=1) cands.push({ix, iz, h:H[idx(ix,iz)]}); }`); }
}
const T={'.html':'text/html','.js':'application/javascript','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/')p='/index.html';
  if(p==='/index.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(html);}
  const f=path.join(REPO,path.normalize(p)); if(!f.startsWith(REPO+'/')||!fs.existsSync(f)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r);});
srv.listen(0,'127.0.0.1',async()=>{
  const port=srv.address().port;
  const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const pg=await b.newPage({viewport:{width:640,height:360}}); const errs=[];
    pg.on('pageerror',e=>errs.push(String(e))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
    await pg.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());
    await pg.goto('http://localhost:'+port+'/index.html#s=epeshu');
    await pg.waitForFunction(()=>window.ANNALS&&window.ANNALS.ready,null,{timeout:400000,polling:1000});
    const res=await pg.evaluate(()=>{const W=ANNALS.world;
      let h=2166136261>>>0; const u=new Uint8Array(W.H.buffer); for(let i=0;i<u.length;i++){h^=u[i];h=Math.imul(h,16777619)>>>0;}
      return {hash:h, settlements:W.settlements.map(s=>({name:s.name,kind:s.kind,x:s.x,z:s.z,y:s.y,R:s.R,b:s.buildings.length,wall:!!s.wall,keep:s.keep||null})),
        roads:W.roads.map(r=>({from:r.from.name,to:r.to.name,pts:r.pts.map(p=>[p.x,p.z,p.bridge?1:0])})),
        rivers:W.rivers.map(r=>({main:r.main,pts:r.pts.map(p=>[p.x,p.z,p.y,p.w])})),
        lakes:W.lakes.map(l=>({n:l.cells.length,level:l.level,c:[l.cells.reduce((a,c)=>a+c%768,0)/l.cells.length,l.cells.reduce((a,c)=>a+(c/768|0),0)/l.cells.length]})),
        peak:W.peak,riverName:W.riverName,lair:W.lairPos,towers:W.towers,mills:W.mills.map(m=>({x:m.x,z:m.z})),
        bridges:W.bridges.map(b=>({a:b.a,b:b.b,y:b.y})),
        trees:W.flora.dec.length+W.flora.pine.length,rocks:W.flora.rocks.length, realm:W.realmName,
        ruins:W.settlements.flatMap(s=>(s.ruins||[]).map(r=>[s.name,r.x,r.z])).slice(0,10),
        H:Array.from(W.H,v=>Math.round(v*100)/100), B:Array.from(W.B)};});
    res.errs=errs; fs.writeFileSync(out,JSON.stringify(res));
    console.log('ok',out,'errs',errs.length,errs.slice(0,3));
  } finally { await b.close(); srv.close(); }
});
