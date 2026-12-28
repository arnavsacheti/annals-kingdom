const fs=require('fs'),zlib=require('zlib');const {massif}=require('./proto.js');
const P=JSON.parse(process.argv[2]);
const src=fs.readFileSync('/home/user/annals-kingdom/index.html','utf8');
const uri=/const EPESHU_HF_URI\s*=\s*'data:image\/png;base64,([A-Za-z0-9+\/=]+)'/.exec(src)[1];
const buf=Buffer.from(uri,'base64');let p=8,id=[];while(p<buf.length){const l=buf.readUInt32BE(p),t=buf.toString('latin1',p+4,p+8);if(t==='IDAT')id.push(buf.subarray(p+8,p+8+l));p+=12+l;}
const raw=zlib.inflateSync(Buffer.concat(id)),W=768,S=W*3,px=Buffer.alloc(W*S);
for(let y=0;y<W;y++){const f=raw[y*(S+1)],s=y*(S+1)+1,o=y*S;for(let i=0;i<S;i++){const a=i>=3?px[o+i-3]:0,b=y?px[o-S+i]:0,c=(y&&i>=3)?px[o-S+i-3]:0;let v=raw[s+i];if(f===1)v+=a;else if(f===2)v+=b;else if(f===3)v+=(a+b)>>1;else if(f===4){const q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c);v+=(pa<=pb&&pa<=pc)?a:(pb<=pc?b:c);}px[o+i]=v&255;}}
const crypto=require('crypto');console.log('pristine RGB sha',crypto.createHash('sha256').update(px).digest('hex'));
const U=new Int32Array(W*W);for(let i=0;i<W*W;i++)U[i]=px[i*3]*256+px[i*3+1];
const V=massif(U,P);const q=Buffer.from(px);for(let i=0;i<W*W;i++){q[i*3]=V[i]>>8;q[i*3+1]=V[i]&255;}
console.log('new RGB sha',crypto.createHash('sha256').update(q).digest('hex'));
function crc(b){let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^(0xedb88320&-(c&1));}return (~c)>>>0;}
function chunk(t,d){const o=Buffer.alloc(12+d.length);o.writeUInt32BE(d.length,0);o.write(t,4,'latin1');d.copy(o,8);o.writeUInt32BE(crc(o.subarray(4,8+d.length)),8+d.length);return o;}
function enc(px){const out=Buffer.alloc(W*(S+1));for(let y=0;y<W;y++){out[y*(S+1)]=4;for(let i=0;i<S;i++){const o=y*S;const a=i>=3?px[o+i-3]:0,b=y?px[o-S+i]:0,c=(y&&i>=3)?px[o-S+i-3]:0;const q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c);out[y*(S+1)+1+i]=(px[o+i]-((pa<=pb&&pa<=pc)?a:(pb<=pc?b:c)))&255;}}
return Buffer.concat([buf.subarray(0,8),buf.subarray(8,33),chunk('IDAT',zlib.deflateSync(out,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
const e=enc(q).toString('base64');fs.writeFileSync(__dirname+'/uri.txt',e);console.log('b64 delta',e.length-uri.length);
