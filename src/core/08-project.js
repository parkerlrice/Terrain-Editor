/* =====================================================================
   PROJECT SAVE / LOAD  (.cs2map = small header + compressed object data)
   ===================================================================== */
const packFloats=f=>deflate(new Uint8Array(f.buffer,f.byteOffset,f.byteLength));
async function unpackFloats(u8){const raw=await inflate(u8);return new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))}
async function buildProject(){
 say('bld','Preparing project…');await tick();
 const blobs=[],add=u=>{blobs.push(u);return blobs.length-1};
 const hdr={app:'CS2MapBuilder',version:2,saved:new Date().toISOString(),ground:CFG.ground||0,nextId,
  settings:{blendKm:CFG.blendKm,autoBlend:CFG.autoBlend,bScale:CFG.bScale,cmax:CFG.cmax,ex:CFG.ex,bcint:CFG.bcint},
  base:{mode:baseMode,hmName:baseNames.hm,wmName:baseNames.wm},objects:[]};
 if(CFG.incBase&&baseMode!=='flat'){hdr.base.mode='embedded';hdr.base.hmLoaded=hmLoaded;hdr.base.hm=add(await packFloats(HM));hdr.base.wm=add(await packFloats(WM))}
 for(const o of objs){if(o.isRef){hdr.objects.push({isRef:true,ref:o.ref,name:o.name,visible:o.visible,level:o.level||0,levelSet:true,P:o.P});continue}hdr.objects.push({name:o.name,visible:o.visible,mode:o.mode||'add',level:o.level||0,levelSet:!!o.levelSet,P:o.P,piece:{w:o.piece.w,h:o.piece.h,mpp:o.piece.mpp,peak:o.piece.peak,baseElev:o.piece.baseElev,blob:add(await packFloats(o.piece.lv[0].d)),mblob:o.piece.lv[0].m?add(await packFloats(o.piece.lv[0].m)):null}})}
 let off=0;hdr.blobs=blobs.map(b=>{const r={off,len:b.length};off+=b.length;return r});
 const hj=new TextEncoder().encode(JSON.stringify(hdr)),pre=new Uint8Array(12);pre.set([67,83,50,77,65,80,48,49]);new DataView(pre.buffer).setUint32(8,hj.length);
 return new Blob([pre,hj,...blobs],{type:'application/octet-stream'})
}
const baseNote=()=>baseMode==='files'&&!CFG.incBase?' The base terrain files are not inside it: re-open them after loading.':'';
async function loadProject(f){
 say('bld','Loading project…');await tick();
 try{const ab=await f.arrayBuffer(),u=new Uint8Array(ab);
  if(String.fromCharCode(...u.subarray(0,8))!=='CS2MAP01')throw new Error('this is not a Terrain Editor project file');
  const hl=new DataView(ab).getUint32(8),hdr=JSON.parse(new TextDecoder().decode(u.subarray(12,12+hl))),b0=12+hl,blob=i=>u.subarray(b0+hdr.blobs[i].off,b0+hdr.blobs[i].off+hdr.blobs[i].len);
  const list=[];let id=1;
  for(const o of hdr.objects){if(o.isRef){if(REFDEFS[o.ref])list.push({id:id++,name:o.name,isRef:true,ref:o.ref,piece:null,visible:o.visible!==false,mode:'add',level:o.level||0,levelSet:true,P:o.P});continue}const d=await unpackFloats(blob(o.piece.blob)),m=o.piece.mblob!=null?await unpackFloats(blob(o.piece.mblob)):null;list.push({id:id++,name:o.name,visible:o.visible!==false,mode:o.mode||'add',level:o.level||0,levelSet:!!o.levelSet,P:o.P,piece:{w:o.piece.w,h:o.piece.h,mpp:o.piece.mpp,peak:o.piece.peak,baseElev:o.piece.baseElev,lv:pieceLevels(o.piece.w,o.piece.h,d,m)}})}
  const st=hdr.settings||{},sk=[];for(const k of['blendKm','bScale','cmax','ex','autoBlend','bcint'])if(st[k]!=null){CFG[k]=st[k];sk.push(k)}
  let note='';const bs=hdr.base||{mode:'flat'};
  if(bs.mode==='embedded'){HM.set(await unpackFloats(blob(bs.hm)));WM.set(await unpackFloats(blob(bs.wm)));hmLoaded=!!bs.hmLoaded;baseMode='files';baseNames={hm:bs.hmName||'',wm:bs.wmName||''};layerVer++}
  else if(bs.mode==='flat'){CFG.ground=hdr.ground||0;sk.push('ground');WM.fill(hdr.ground||0);HM.fill(hdr.ground||0);hmLoaded=false;baseMode='flat';baseNames={hm:'',wm:''};layerVer++}
  else{note=` The project used base terrain from files (${[bs.hmName&&'Heightmap "'+bs.hmName+'"',bs.wmName&&'Worldmap "'+bs.wmName+'"'].filter(Boolean).join(' and ')||'unnamed'}). Re-open them with Open Heightmap / Open Worldmap. The current base was left as it is.`}
  Core.emit('settings',sk);pushHist();objs=list;nextId=id;qsel([]);changed();
  setDirty(false);say('bld',`Loaded ${list.length} object${list.length===1?'':'s'}.`+note+' Undo brings back what was there before.')}
 catch(err){say('bld','Could not load that project: '+err.message,true)}}


function clearProject(){objs=[];hist=[];redoS=[];qsel([]);resetBase();Core.emit('history');changed();setDirty(false);say('bld','New project: flat map, no objects.')}
