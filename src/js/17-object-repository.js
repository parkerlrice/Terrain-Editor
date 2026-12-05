/* =====================================================================
   OBJECT REPOSITORY: personal library (kept in this browser), shareable
   .tobj files, and a read-only community shelf hosted next to the app
   ===================================================================== */
const idbPut=async(k,v)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error||new Error('storage failed'))})};
const idbGet=async k=>{const d=await idb();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})};
const idbDel=async k=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=res;t.onerror=()=>rej(t.error)})};
let libIdx=[],repoTab='mine',repoQ='',commList=null,commErr='';
(async()=>{libIdx=(await kvGet('libIndex'))||[]})();
const safeName=t=>(String(t).replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,60)||'object');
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
function makeThumb(list){const T=112,cv=document.createElement('canvas');cv.width=cv.height=T;const g=cv.getContext('2d');g.fillStyle='#16221d';g.fillRect(0,0,T,T);
 const ts=list.filter(o=>!o.isRef);
 if(ts.length){const cx=ts.reduce((a,o)=>a+o.P.x,0)/ts.length,cy=ts.reduce((a,o)=>a+o.P.y,0)/ts.length;let r=1;
  for(const o of ts)r=Math.max(r,Math.hypot(o.P.x-cx,o.P.y-cy)+.5*Math.hypot(o.piece.w,o.piece.h)*o.piece.mpp*o.P.scale);
  const span=2*r*1.06,mp=span/T,x0=cx-span/2,y0=cy-span/2,W2=T+2,H=new Float32Array(W2*W2),sm=ts.map(o=>({f:makeSampler(o.piece,o.P,mp,o.mode==='max'),max:o.mode==='max'}));
  for(let y=0;y<W2;y++)for(let x=0;x<W2;x++){const wx=x0+(x-.5)*mp,wy=y0+(y-.5)*mp;let h=0;for(const q of sm){const v=q.f(wx,wy);if(q.max){if(_w>0)h=Math.max(h,v)}else h+=v}H[y*W2+x]=h}
  let pk=1;for(let i=0;i<H.length;i++)if(H[i]>pk)pk=H[i];
  const im=g.createImageData(T,T),c=[0,0,0];
  for(let y=0;y<T;y++)for(let x=0;x<T;x++){const k=(y+1)*W2+x+1,h=H[k],o4=(y*T+x)*4;im.data[o4+3]=255;
   if(h<.5){im.data[o4]=22;im.data[o4+1]=34;im.data[o4+2]=29;continue}
   const gx=(H[k-1]-H[k+1])/(2*mp),gy=(H[k-W2]-H[k+W2])/(2*mp),sh=Math.max(.6,Math.min(1.3,.95+(gx+gy)*1.6));ramp(h/pk,c);
   im.data[o4]=Math.min(255,c[0]*255*sh);im.data[o4+1]=Math.min(255,c[1]*255*sh);im.data[o4+2]=Math.min(255,c[2]*255*sh)}
  g.putImageData(im,0,0)}
 else{g.strokeStyle='#ff5a28';g.lineWidth=6;g.beginPath();g.moveTo(10,T/2);g.lineTo(T-10,T/2);g.stroke();g.fillStyle='#fff';g.fillRect(T*.3,T/2-24,5,48);g.fillRect(T*.7,T/2-24,5,48)}
 return cv.toDataURL('image/jpeg',.82)}
async function libAdd(u8,meta){const id=meta.id||('i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));meta={...meta,id};
 await idbPut('lib:'+id,u8);libIdx=[meta,...libIdx.filter(m=>m.id!==id)];await idbPut('libIndex',libIdx);return meta}
async function libDel(id){await idbDel('lib:'+id);libIdx=libIdx.filter(m=>m.id!==id);await idbPut('libIndex',libIdx)}
function insertParsed(p){const cx=viewMode==='2d'?v2.cx:WORLD/2,cy=viewMode==='2d'?v2.cy:WORLD/2;pushHist();const ids=[];
 for(const sp of p.objs){const P={x:cx+sp.P.dx,y:cy+sp.P.dy,rot:sp.P.rot||0,scale:sp.P.scale||1,hs:sp.P.hs||1};
  const o=sp.isRef?{id:nextId++,name:sp.name,isRef:true,ref:sp.ref,piece:null,visible:true,mode:'add',level:0,levelSet:true,P}
   :{id:nextId++,name:sp.name,piece:{w:sp.piece.w,h:sp.piece.h,mpp:sp.piece.mpp,peak:sp.piece.peak,baseElev:sp.piece.baseElev,lv:pieceLevels(sp.piece.w,sp.piece.h,sp.d,sp.m)},visible:true,mode:sp.mode||'add',level:0,levelSet:false,P};
  objs.push(o);if(sp.isRef||o.mode==='max')o.level=Math.round(terrainUnder(o));ids.push(o.id)}
 qsel(ids);renderList();syncProps();refreshB();$('modal').style.display='none';
 say('bld',`Inserted "${p.meta.title||'object'}" (${ids.length} object${ids.length===1?'':'s'}) at the centre of the view. Switch on Move objects to place it.`)}
function ce(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function repoCard(meta,acts){const c=ce('div','rcard');const img=ce('img');img.alt='';if(/^data:image\/(jpeg|png);base64,/.test(meta.thumb||''))img.src=meta.thumb;c.append(img,ce('div','t',meta.title||'Untitled'));
 if(meta.author)c.append(ce('div','m','by '+meta.author));
 c.append(ce('div','m',[meta.sizeKm?meta.sizeKm+' km':'',meta.peak?'+'+Math.round(meta.peak)+' m':'',meta.count>1?meta.count+' objects':''].filter(Boolean).join(' · ')));
 if(meta.description)c.append(ce('div','d',meta.description));
 if((meta.tags||[]).length){const t=ce('div');for(const x of meta.tags.slice(0,6))t.append(ce('span','tag',x));c.append(t)}
 const r=ce('div','row');r.style.marginTop='auto';for(const[l,f]of acts){const b=ce('button',null,l);b.onclick=async()=>{b.disabled=true;try{await f()}catch(e){say('bld',e.message||String(e),true)}b.disabled=false};r.append(b)}c.append(r);return c}
function openRepo(tab){if(tab)repoTab=tab;const m=$('modal');m.firstElementChild.style.width='min(980px,95vw)';m.style.display='flex';renderRepo()}
async function renderRepo(){const box=$('modal').firstElementChild;box.innerHTML='';box.append(ce('h3',null,'Object Repository'));
 const bar=ce('div','rbar'),tabs=[['mine','My Library ('+libIdx.length+')'],['comm','Community']];
 for(const[k,l]of tabs){const b=ce('button',repoTab===k?'on':null,l);b.onclick=()=>{repoTab=k;renderRepo()};bar.append(b)}
 const q=ce('input');q.type='text';q.placeholder='Search…';q.value=repoQ;q.style.width='180px';q.oninput=()=>{repoQ=q.value;fillGrid()};bar.append(q,ce('span','sp'));
 if(repoTab==='mine'){const sv=ce('button',null,'Save selection…');sv.onclick=saveForm;const im=ce('button',null,'Import file…');im.onclick=()=>$('fTobj').click();bar.append(sv,im)}
 else{const rf=ce('button',null,'Reload shelf');rf.onclick=()=>{commList=null;renderRepo()};bar.append(rf)}
 const cl=ce('button',null,'Close');cl.onclick=()=>m0();bar.append(cl);box.append(bar);
 const hint=ce('div','dim');hint.style.fontSize='11px';hint.textContent=repoTab==='mine'
  ?'Your library is stored in this browser on this computer. Use Export to keep a file copy or to share an object, and Import to add one someone sent you.'
  :'Objects shared by creators, hosted next to this app. Insert drops one into your project. Save to my library keeps a copy for later.';
 box.append(hint);const grid=ce('div','rgrid');box.append(grid);
 const m0=()=>{$('modal').style.display='none'};
 function match(x){const t=repoQ.trim().toLowerCase();return!t||[x.title,x.author,x.description,...(x.tags||[])].join(' ').toLowerCase().includes(t)}
 async function fillGrid(){grid.innerHTML='';
  if(repoTab==='mine'){const L=libIdx.filter(match);if(!L.length)grid.append(ce('div','rempty',libIdx.length?'Nothing matches that search.':'Your library is empty. Select objects in the builder and press “Save selection…”, or import a file.'));
   for(const x of L)grid.append(repoCard(x,[['Insert',async()=>{const u=await idbGet('lib:'+x.id);if(!u)throw new Error('That item is missing from storage.');insertParsed(await parseTobj(u8buf(u)))}],
    ['Export',async()=>{const u=await idbGet('lib:'+x.id);download(new Blob([u]),safeName(x.title)+'.tobj')}],
    ['Delete',async()=>{if(!confirm('Delete "'+x.title+'" from your library?'))return;await libDel(x.id);renderRepo()}]]))}
  else{if(commList===null){grid.append(ce('div','rempty','Loading the community shelf…'));
    try{const r=await fetch(BASE+'library/index.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('no shelf');const j=JSON.parse((await r.text()).replace(/^﻿/,''));commList=j.items||[];commErr=''}
    catch(e){commList=[];commErr='The community shelf only loads when the app is opened from its website, and only if the site has a library folder.'}
    if(repoTab!=='comm')return;grid.innerHTML=''}
   if(commErr)grid.append(ce('div','rempty',commErr));
   else if(!commList.length)grid.append(ce('div','rempty','The shelf is empty for now.'));
   const get=async x=>{const r=await fetch(BASE+x.file+'?'+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Could not download '+x.title);return await r.arrayBuffer()};
   for(const x of commList.filter(match))grid.append(repoCard(x,[['Insert',async()=>insertParsed(await parseTobj(await get(x)))],
    ['Save to my library',async()=>{const buf=await get(x),p=await parseTobj(buf);await libAdd(new Uint8Array(buf),{...p.meta,id:x.id||p.meta.id});say('bld','Saved "'+x.title+'" to your library.');renderRepo()}]]))}}
 fillGrid()}
function saveForm(){const L=selList();const box=$('modal').firstElementChild;box.innerHTML='';box.append(ce('h3',null,'Save selection to library'));
 if(!L.length){box.append(ce('p',null,'Select one or more objects in the builder first (click them in the list or the view), then try again.'));const b=ce('button',null,'Back');b.onclick=renderRepo;box.append(b);return}
 const f=ce('div','rform'),ti=ce('input'),au=ce('input'),de=ce('textarea'),tg=ce('input');ti.type=au.type=tg.type='text';
 ti.value=L.length===1?L[0].name:L[0].name+' + '+(L.length-1)+' more';try{au.value=localStorage.getItem('te_author')||''}catch(e){}tg.placeholder='mountain, ridge, island';
 for(const[l,e]of[['Title',ti],['Author',au],['Notes',de],['Tags',tg]]){f.append(ce('span',null,l),e)}
 const ex=ce('input');ex.type='checkbox';const exl=ce('label','k');exl.append(ex,document.createTextNode('Also download a file to share'));f.append(ce('span'),exl);box.append(f);
 const row=ce('div','row');row.style.marginTop='12px';const ok=ce('button','go','Save to library'),no=ce('button',null,'Cancel');no.onclick=renderRepo;
 ok.onclick=async()=>{ok.disabled=true;try{try{localStorage.setItem('te_author',au.value)}catch(e){}
   const ts=L.filter(o=>!o.isRef);let r=0;const cx=ts.reduce((a,o)=>a+o.P.x,0)/(ts.length||1),cy=ts.reduce((a,o)=>a+o.P.y,0)/(ts.length||1);
   for(const o of ts)r=Math.max(r,Math.hypot(o.P.x-cx,o.P.y-cy)+.5*Math.hypot(o.piece.w,o.piece.h)*o.piece.mpp*o.P.scale);
   const meta={id:'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:ti.value.trim()||'Untitled',author:au.value.trim(),description:de.value.trim(),tags:tg.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,8),
    created:new Date().toISOString(),count:L.length,peak:Math.round(Math.max(0,...ts.map(o=>o.piece.peak*o.P.hs))),sizeKm:+(2*r/1000).toFixed(1),thumb:makeThumb(L)};
   const u8=await buildTobj(L,meta);await libAdd(u8,meta);if(ex.checked)download(new Blob([u8]),safeName(meta.title)+'.tobj');
   say('bld','Saved "'+meta.title+'" to your library ('+(u8.length/1048576).toFixed(1)+' MB).');repoTab='mine';renderRepo()}
  catch(e){say('bld','Could not save: '+(e.message||e),true);ok.disabled=false}};
 row.append(ok,no);box.append(row)}
{const inp=document.createElement('input');inp.type='file';inp.id='fTobj';inp.accept='.tobj';inp.multiple=true;inp.hidden=true;document.body.append(inp);
 inp.onchange=async()=>{const fs=[...inp.files];inp.value='';let n=0;for(const f of fs){try{const buf=await f.arrayBuffer(),p=await parseTobj(buf);await libAdd(new Uint8Array(buf),{...p.meta,title:p.meta.title||f.name.replace(/\.tobj$/i,'')});n++}catch(e){say('bld','Could not import '+f.name+': '+e.message,true)}}
  if(n){say('bld','Imported '+n+' object'+(n===1?'':'s')+' into your library.');repoTab='mine';openRepo()}}}
$('btnRepo').onclick=()=>openRepo();

