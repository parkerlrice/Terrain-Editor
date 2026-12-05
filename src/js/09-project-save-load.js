/* =====================================================================
   PROJECT SAVE / LOAD  (.cs2map = small header + compressed object data)
   ===================================================================== */
const packFloats=f=>deflate(new Uint8Array(f.buffer,f.byteOffset,f.byteLength));
async function unpackFloats(u8){const raw=await inflate(u8);return new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))}
async function buildProject(){
 say('bld','Preparing project…');await tick();
 const blobs=[],add=u=>{blobs.push(u);return blobs.length-1};
 const hdr={app:'CS2MapBuilder',version:2,saved:new Date().toISOString(),ground:+$('ground').value||0,nextId,
  settings:{blendKm:+$('blendKm').value,autoBlend:$('autoBlend').checked,bScale:+$('bScale').value,cmax:+$('cmax').value,ex:+$('ex').value,bcint:+$('bcint').value},
  base:{mode:baseMode,hmName:baseNames.hm,wmName:baseNames.wm},objects:[]};
 if($('incBase').checked&&baseMode!=='flat'){hdr.base.mode='embedded';hdr.base.hmLoaded=hmLoaded;hdr.base.hm=add(await packFloats(HM));hdr.base.wm=add(await packFloats(WM))}
 for(const o of objs){if(o.isRef){hdr.objects.push({isRef:true,ref:o.ref,name:o.name,visible:o.visible,level:o.level||0,levelSet:true,P:o.P});continue}hdr.objects.push({name:o.name,visible:o.visible,mode:o.mode||'add',level:o.level||0,levelSet:!!o.levelSet,P:o.P,piece:{w:o.piece.w,h:o.piece.h,mpp:o.piece.mpp,peak:o.piece.peak,baseElev:o.piece.baseElev,blob:add(await packFloats(o.piece.lv[0].d)),mblob:o.piece.lv[0].m?add(await packFloats(o.piece.lv[0].m)):null}})}
 let off=0;hdr.blobs=blobs.map(b=>{const r={off,len:b.length};off+=b.length;return r});
 const hj=new TextEncoder().encode(JSON.stringify(hdr)),pre=new Uint8Array(12);pre.set([67,83,50,77,65,80,48,49]);new DataView(pre.buffer).setUint32(8,hj.length);
 return new Blob([pre,hj,...blobs],{type:'application/octet-stream'})
}
const baseNote=()=>baseMode==='files'&&!$('incBase').checked?' The base terrain files are not inside it: re-open them after loading.':'';
async function loadProject(f){
 say('bld','Loading project…');await tick();
 try{const ab=await f.arrayBuffer(),u=new Uint8Array(ab);
  if(String.fromCharCode(...u.subarray(0,8))!=='CS2MAP01')throw new Error('this is not a Terrain Editor project file');
  const hl=new DataView(ab).getUint32(8),hdr=JSON.parse(new TextDecoder().decode(u.subarray(12,12+hl))),b0=12+hl,blob=i=>u.subarray(b0+hdr.blobs[i].off,b0+hdr.blobs[i].off+hdr.blobs[i].len);
  const list=[];let id=1;
  for(const o of hdr.objects){if(o.isRef){if(REFDEFS[o.ref])list.push({id:id++,name:o.name,isRef:true,ref:o.ref,piece:null,visible:o.visible!==false,mode:'add',level:o.level||0,levelSet:true,P:o.P});continue}const d=await unpackFloats(blob(o.piece.blob)),m=o.piece.mblob!=null?await unpackFloats(blob(o.piece.mblob)):null;list.push({id:id++,name:o.name,visible:o.visible!==false,mode:o.mode||'add',level:o.level||0,levelSet:!!o.levelSet,P:o.P,piece:{w:o.piece.w,h:o.piece.h,mpp:o.piece.mpp,peak:o.piece.peak,baseElev:o.piece.baseElev,lv:pieceLevels(o.piece.w,o.piece.h,d,m)}})}
  const st=hdr.settings||{};for(const[k,id2]of[['blendKm','blendKm'],['bScale','bScale'],['cmax','cmax'],['ex','ex']])if(st[k]!=null)$(id2).value=st[k];
  if(st.autoBlend!=null)$('autoBlend').checked=st.autoBlend;if(st.bcint!=null)$('bcint').value=st.bcint;
  let note='';const bs=hdr.base||{mode:'flat'};
  if(bs.mode==='embedded'){HM.set(await unpackFloats(blob(bs.hm)));WM.set(await unpackFloats(blob(bs.wm)));hmLoaded=!!bs.hmLoaded;baseMode='files';baseNames={hm:bs.hmName||'',wm:bs.wmName||''};layerVer++}
  else if(bs.mode==='flat'){$('ground').value=hdr.ground||0;WM.fill(hdr.ground||0);HM.fill(hdr.ground||0);hmLoaded=false;baseMode='flat';baseNames={hm:'',wm:''};layerVer++}
  else{note=` The project used base terrain from files (${[bs.hmName&&'Heightmap "'+bs.hmName+'"',bs.wmName&&'Worldmap "'+bs.wmName+'"'].filter(Boolean).join(' and ')||'unnamed'}). Re-open them with Open Heightmap / Open Worldmap. The current base was left as it is.`}
  pushHist();objs=list;nextId=id;qsel([]);renderList();syncProps();refreshB();
  dirty=false;updTitle();say('bld',`Loaded ${list.length} object${list.length===1?'':'s'}.`+note+' Undo brings back what was there before.')}
 catch(err){say('bld','Could not load that project: '+err.message,true)}}

/* ---- save folder, Save, Save as (File System Access API; falls back to a download) ---- */
const FSA=!!(window.showSaveFilePicker&&window.showDirectoryPicker);
let saveDir=null,curFile=null;
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('cs2mapbuilder',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function kvSet(k,v){try{const d=await idb();await new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){}}
async function kvGet(k){try{const d=await idb();return await new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch(e){return null}}
function whereLabel(){updTitle();$('saveWhere').textContent=(curFile?'File: '+curFile.name:'')+(saveDir?(curFile?' • ':'')+'Folder: '+saveDir.name:'')||''}
const PTYPES=[{description:'Terrain Editor project',accept:{'application/octet-stream':['.cs2map']}}];
async function writeTo(h,blob){const w=await h.createWritable();await w.write(blob);await w.close()}
async function chooseFolder(){
 if(!FSA){say('bld','Choosing a save folder needs Chrome or Edge. Projects will download to your Downloads folder instead.',true);return false}
 try{const h=await showDirectoryPicker({id:'cs2saves',mode:'readwrite',startIn:'desktop'});saveDir=h;await kvSet('saveDir',h);whereLabel();
  say('bld','Save folder set to "'+h.name+'". Save as and Load will open there.');return true}
 catch(e){if(e.name!=='AbortError')say('bld','Could not use that folder: '+e.message+' Try making a new folder on your Desktop and choose that.',true);return false}}
async function saveProject(asNew){
 if(!FSA){const b=await buildProject();download(b,'Terrain Project.cs2map');dirty=false;updTitle();say('bld','Saved Terrain Project.cs2map to your Downloads folder. (Save folders need Chrome or Edge.)'+baseNote());return}
 let h=(!asNew&&curFile)||null;
 if(h){try{if(await h.queryPermission({mode:'readwrite'})!=='granted'&&await h.requestPermission({mode:'readwrite'})!=='granted')h=null}catch(e){h=null}}
 if(!h){try{h=await showSaveFilePicker({id:'cs2saves',suggestedName:curFile?curFile.name:'Terrain Project.cs2map',startIn:saveDir||'desktop',types:PTYPES})}
  catch(e){if(e.name!=='AbortError')say('bld','Could not save: '+e.message,true);return}}
 try{const b=await buildProject();await writeTo(h,b);curFile=h;dirty=false;addRecent(h);whereLabel();
  say('bld','Saved '+h.name+(saveDir?' in '+saveDir.name:'')+' ('+(b.size/1048576).toFixed(1)+' MB) at '+new Date().toLocaleTimeString()+'.')}
 catch(e){say('bld','Could not save: '+e.message,true)}}
$('bSave').onclick=()=>saveProject(false);$('bSaveAs').onclick=()=>saveProject(true);$('bFolder').onclick=chooseFolder;
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject(e.shiftKey)}});
document.querySelector('label.b:has(#fProj)').addEventListener('click',async e=>{
 if(!window.showOpenFilePicker)return;e.preventDefault();
 try{const[h]=await showOpenFilePicker({id:'cs2saves',startIn:saveDir||'desktop',types:PTYPES});const f=await h.getFile();await loadProject(f);curFile=h;addRecent(h);whereLabel()}
 catch(err){if(err.name!=='AbortError')say('bld','Could not open that file: '+err.message,true)}});
(async()=>{const h=await kvGet('saveDir');if(h&&h.kind==='directory'){saveDir=h;whereLabel()}})();
$('fProj').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadProject(f)};

