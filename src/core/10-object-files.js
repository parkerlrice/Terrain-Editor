/* ---- .tobj object files: build, read, insert (no screen code) ---- */
const u8buf=u=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);
async function buildTobj(list,meta){const blobs=[],add=u=>{blobs.push(u);return blobs.length-1};
 const cx=list.reduce((a,o)=>a+o.P.x,0)/list.length,cy=list.reduce((a,o)=>a+o.P.y,0)/list.length,objsH=[];
 for(const o of list){const P={dx:o.P.x-cx,dy:o.P.y-cy,rot:o.P.rot,scale:o.P.scale,hs:o.P.hs};
  if(o.isRef){objsH.push({isRef:true,ref:o.ref,name:o.name,P,level:o.level||0});continue}
  const pc=o.piece,lv=pc.lv[0];objsH.push({name:o.name,mode:o.mode||'add',level:o.level||0,P,piece:{w:pc.w,h:pc.h,mpp:pc.mpp,peak:pc.peak,baseElev:pc.baseElev,blob:add(await packFloats(lv.d)),mblob:lv.m?add(await packFloats(lv.m)):null}})}
 let off=0;const hdr={app:'TerrainEditor',kind:'object',version:1,meta,objects:objsH,blobs:blobs.map(b=>{const r={off,len:b.length};off+=b.length;return r})};
 const hj=new TextEncoder().encode(JSON.stringify(hdr)),pre=new Uint8Array(12);pre.set([84,79,66,74,48,48,48,49]);new DataView(pre.buffer).setUint32(8,hj.length);
 return new Uint8Array(await new Blob([pre,hj,...blobs]).arrayBuffer())}
async function parseTobj(buf){const u=new Uint8Array(buf);if(String.fromCharCode(...u.subarray(0,8))!=='TOBJ0001')throw new Error('this is not a Terrain Editor object file');
 const hl=new DataView(buf).getUint32(8),hdr=JSON.parse(new TextDecoder().decode(u.subarray(12,12+hl))),b0=12+hl,blob=i=>u.subarray(b0+hdr.blobs[i].off,b0+hdr.blobs[i].off+hdr.blobs[i].len),out=[];
 for(const o of hdr.objects){if(o.isRef){if(REFDEFS[o.ref])out.push(o);continue}out.push({...o,d:await unpackFloats(blob(o.piece.blob)),m:o.piece.mblob!=null?await unpackFloats(blob(o.piece.mblob)):null})}
 return{meta:hdr.meta||{},objs:out}}
function insertParsed(p,cx,cy){if(cx==null){cx=WORLD/2;cy=WORLD/2}pushHist();const ids=[];
 for(const sp of p.objs){const P={x:cx+sp.P.dx,y:cy+sp.P.dy,rot:sp.P.rot||0,scale:sp.P.scale||1,hs:sp.P.hs||1};
  const o=sp.isRef?{id:nextId++,name:sp.name,isRef:true,ref:sp.ref,piece:null,visible:true,mode:'add',level:0,levelSet:true,P}
   :{id:nextId++,name:sp.name,piece:{w:sp.piece.w,h:sp.piece.h,mpp:sp.piece.mpp,peak:sp.piece.peak,baseElev:sp.piece.baseElev,lv:pieceLevels(sp.piece.w,sp.piece.h,sp.d,sp.m)},visible:true,mode:sp.mode||'add',level:0,levelSet:false,P};
  objs.push(o);if(sp.isRef||o.mode==='max')o.level=Math.round(terrainUnder(o));ids.push(o.id)}
 qsel(ids);changed();
 say('bld',`Inserted "${p.meta.title||'object'}" (${ids.length} object${ids.length===1?'':'s'}) at the centre of the view. Switch on Move objects to place it.`)}
