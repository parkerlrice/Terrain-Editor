// ---------------- PNG decode / encode (no libraries) ----------------
async function inflate(u8){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
async function deflate(u8){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())}
async function decodePNG(ab){
 const d=new Uint8Array(ab),dv=new DataView(ab),sig=[137,80,78,71,13,10,26,10];
 for(let i=0;i<8;i++)if(d[i]!==sig[i])throw new Error('not a PNG file');
 let p=8,w,h,depth,ct,il,plte=null;const parts=[];
 while(p+8<=d.length){const len=dv.getUint32(p),type=String.fromCharCode(d[p+4],d[p+5],d[p+6],d[p+7]),s=p+8;
  if(type==='IHDR'){w=dv.getUint32(s);h=dv.getUint32(s+4);depth=d[s+8];ct=d[s+9];il=d[s+12]}
  else if(type==='PLTE')plte=d.subarray(s,s+len);
  else if(type==='IDAT')parts.push(d.subarray(s,s+len));
  else if(type==='IEND')break;
  p=s+len+4}
 if(il)throw new Error('interlaced PNGs are not supported');
 const ch={0:1,2:3,3:1,4:2,6:4}[ct];if(!ch)throw new Error('unsupported PNG colour type '+ct);
 if(ct!==3&&depth!==8&&depth!==16)throw new Error('unsupported bit depth '+depth);
 let tl=0;for(const q of parts)tl+=q.length;const cat=new Uint8Array(tl);let o=0;for(const q of parts){cat.set(q,o);o+=q.length}
 const raw=await inflate(cat),bpp=Math.max(1,(ch*depth)>>3),stride=Math.ceil(w*ch*depth/8),out=new Uint8Array(stride*h);
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)],ro=y*(stride+1)+1,oo=y*stride,po=oo-stride;
  if(f===0)for(let i=0;i<stride;i++)out[oo+i]=raw[ro+i];
  else if(f===1)for(let i=0;i<stride;i++)out[oo+i]=raw[ro+i]+(i>=bpp?out[oo+i-bpp]:0);
  else if(f===2)for(let i=0;i<stride;i++)out[oo+i]=raw[ro+i]+(y?out[po+i]:0);
  else if(f===3)for(let i=0;i<stride;i++)out[oo+i]=raw[ro+i]+(((i>=bpp?out[oo+i-bpp]:0)+(y?out[po+i]:0))>>1);
  else if(f===4)for(let i=0;i<stride;i++){const a=i>=bpp?out[oo+i-bpp]:0,b=y?out[po+i]:0,c=(y&&i>=bpp)?out[po+i-bpp]:0,pp=a+b-c,pa=Math.abs(pp-a),pb=Math.abs(pp-b),pc=Math.abs(pp-c);
   out[oo+i]=raw[ro+i]+((pa<=pb&&pa<=pc)?a:(pb<=pc?b:c))}
  else throw new Error('bad PNG filter')}
 return{w,h,depth,ct,ch,stride,data:out,plte}}
// -> Float32 fraction 0..1 per pixel (+ a warning string if precision is limited)
function pngToFraction(img){
 const{w,h,depth,ct,ch,stride,data,plte}=img,f=new Float32Array(w*h);let warn='';
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=y*stride+x*ch*(depth>>3);let v;
  if(ct===3){v=plte[3*data[y*stride+x]]/255}
  else if(depth===16)v=(data[o]*256+data[o+1])/65535;else v=data[o]/255;
  f[y*w+x]=v}
 if(ct===3||depth===8)warn='8-bit file: slopes will look terraced. ';
 if(ct===2||ct===6)warn+='Colour PNG: using the red channel only. ';
 return{f,warn}}
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function chunk(type,data){const o=new Uint8Array(12+data.length),dv=new DataView(o.buffer);dv.setUint32(0,data.length);
 for(let i=0;i<4;i++)o[4+i]=type.charCodeAt(i);o.set(data,8);dv.setUint32(8+data.length,crc32(o.subarray(4,8+data.length)));return o}
async function encodePNG16(arr,scaleM){
 const rl=N*2,raw=new Uint8Array((rl+1)*N),cur=new Uint8Array(rl),k=65535/scaleM;let clipped=0;
 for(let y=0;y<N;y++){const o=y*(rl+1),b=y*N;raw[o]=1;               // filter type 1 (Sub), 2 bytes per pixel
  for(let x=0;x<N;x++){let v=Math.round(arr[b+x]*k);if(v<0){if(v<-8)clipped++;v=0}else if(v>65535){if(v>65543)clipped++;v=65535}cur[2*x]=v>>8;cur[2*x+1]=v&255}
  for(let i=0;i<rl;i++)raw[o+1+i]=cur[i]-(i>=2?cur[i-2]:0)}
 const z=await deflate(raw),ih=new Uint8Array(13),dv=new DataView(ih.buffer);dv.setUint32(0,N);dv.setUint32(4,N);ih[8]=16;ih[9]=0;
 const blob=new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',z),chunk('IEND',new Uint8Array(0))],{type:'image/png'});
 return{blob,clipped}}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

