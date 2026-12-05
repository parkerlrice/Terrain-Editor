/* ---- project files on disk (save folder, Save, Save as, Open) ---- */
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
 if(!FSA){const b=await buildProject();download(b,'Terrain Project.cs2map');setDirty(false);say('bld','Saved Terrain Project.cs2map to your Downloads folder. (Save folders need Chrome or Edge.)'+baseNote());return}
 let h=(!asNew&&curFile)||null;
 if(h){try{if(await h.queryPermission({mode:'readwrite'})!=='granted'&&await h.requestPermission({mode:'readwrite'})!=='granted')h=null}catch(e){h=null}}
 if(!h){try{h=await showSaveFilePicker({id:'cs2saves',suggestedName:curFile?curFile.name:'Terrain Project.cs2map',startIn:saveDir||'desktop',types:PTYPES})}
  catch(e){if(e.name!=='AbortError')say('bld','Could not save: '+e.message,true);return}}
 try{const b=await buildProject();await writeTo(h,b);curFile=h;setDirty(false);addRecent(h);whereLabel();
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

