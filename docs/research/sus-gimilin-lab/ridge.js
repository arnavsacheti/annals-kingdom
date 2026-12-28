const {load,at,bbox}=require('/home/user/annals-kingdom/tools/filigree-dem.js');const {massif}=require('./proto.js');
const base=load(),N=768,K=800/768;const U=Int32Array.from(base,h=>Math.round((h+300)*32));
const H=Float64Array.from(massif(U,{cx:518,cz:475,ne:91,sw:69,nw:77,se:91,top:1200,rough:0.04}),v=>v/32-300);
const bib=require('/home/user/annals-kingdom/docs/filigree/density-bible.json').ridges;
const run=bbox(H,1060,1240,1860,2040,15);const key=p=>p.x+','+p.y+','+p.h;
const now=new Set(run.peaks.map(key)),old=new Set(bib.window_run.peaks.map(key));
console.log('recorded run',bib.window_run.peaks.length,'hmax',bib.window_run.hmax,'now',run.peaks.length,run.hmax);
console.log('gone',bib.window_run.peaks.filter(p=>!now.has(key(p))).map(key));
console.log('new',run.peaks.filter(p=>!old.has(key(p))).map(p=>key(p)+' prom '+p.prom));
console.log('prom changed',run.peaks.filter(p=>bib.window_run.peaks.some(q=>key(q)===key(p)&&q.prom!==p.prom)).map(p=>key(p)+' '+bib.window_run.peaks.find(q=>key(q)===key(p)).prom+'>'+p.prom));
const gone=[];for(const t of bib.promoted_tops.blocks){const [bx,by]=String(t.block).split(',').map(Number);const r=bbox(H,32*bx,32*by,32*bx+64,32*by+64,1);const holds=run.peaks.some(p=>p.x>=32*bx&&p.x<32*bx+64&&p.y>=32*by&&p.y<32*by+64);if(holds||!r.peaks.length||key(r.peaks[0])!==key(t))gone.push(t.block+' '+key(t)+' > '+(holds?'holds run peak':r.peaks[0]&&key(r.peaks[0])))}
console.log('promoted entries changed',gone.length,gone);
