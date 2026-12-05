/* =====================================================================
   MENU BAR (File / Edit / Window / Help), modal dialogs, shortcuts
   ===================================================================== */
const APP_BUILD=@@BUILD@@,BUILDS=[
 {n:14,t:'Safety-net tests',f:'versions/build-14.html'},
 {n:13,t:'Right-click menu and Object menu',f:'versions/build-13.html'},
 {n:12,t:'Object Repository (library and community shelf)',f:'versions/build-12.html'},
 {n:11,t:'Version dropdown and Refresh button',f:'versions/build-11.html'},
 {n:10,t:'Renamed Terrain Editor, new icon',f:'versions/build-10.html'},
];
const isMac=/Mac/.test(navigator.platform),CT=isMac?'⌘':'Ctrl+';
const escH=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
let recent=[];
async function addRecent(h){recent=[{name:h.name,h},...recent.filter(r=>r.name!==h.name)].slice(0,5);await kvSet('recent',recent);}
(async()=>{const r=await kvGet('recent');if(Array.isArray(r))recent=r})();
async function openRecent(r){try{if(await r.h.queryPermission({mode:'read'})!=='granted'&&await r.h.requestPermission({mode:'read'})!=='granted')return;
  const f=await r.h.getFile();await loadProject(f);curFile=r.h;addRecent(r.h);whereLabel()}catch(e){say('bld','Could not open '+r.name+': '+e.message,true)}}
function openProject(){document.querySelector('label.b:has(#fProj)').click()}
function newProject(){if(dirty&&!confirm('Start a new project? Changes since your last save will be lost.'))return;
 objs=[];hist=[];redoS=[];qsel([]);curFile=null;$('bUndo').disabled=true;$('bRedo').disabled=true;$('bNew').click();renderList();syncProps();refreshB();dirty=false;whereLabel();say('bld','New project: flat map, no objects.')}
async function revertProject(){if(!curFile)return;if(dirty&&!confirm('Reload the saved file? Changes since your last save will be lost.'))return;
 try{await loadProject(await curFile.getFile())}catch(e){say('bld','Could not reload: '+e.message,true)}}
function updTitle(){const n=curFile?curFile.name.replace(/\.cs2map$/,''):'Untitled';$('mbTitle').textContent=n+(dirty?' ●':'');document.title=(dirty?'* ':'')+n+' – Terrain Editor'}
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function showModal(html){const m=$('modal');m.firstElementChild.style.width='';m.firstElementChild.innerHTML=html+'<div style="text-align:right;margin-top:12px"><button id="mdClose">Close</button></div>';m.style.display='flex';$('mdClose').onclick=()=>m.style.display='none'}
$('modal').addEventListener('pointerdown',e=>{if(e.target===$('modal'))$('modal').style.display='none'});
function showControls(){const R=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;showModal('<h3>Controls and shortcuts</h3>'
 +'<h4>Builder, 3D view</h4><table>'+R('Left-drag','Orbit (Orbit on) • move the clicked object (Move objects on) • draw a selection box (Marquee on)')+R('Middle-drag','Orbit in any mode')+R('Right-drag','Pan. With objects selected in Move objects mode: rotate them')+R('Scroll','Zoom')+R('W A S D','Move around (Shift = faster)')+'</table>'
 +'<h4>Builder, 2D view</h4><table>'+R('Drag / right-drag / middle-drag','Pan (right-drag rotates a selection in Move objects mode)')+R('Scroll','Zoom')+R('W A S D','Pan')+'</table>'
 +'<h4>Selecting</h4><table>'+R('Click','Select one object')+R('Shift + click / Shift + box','Add to or remove from the selection')+R(CT+'A / Alt+A / '+CT+'I','Select all / none / invert')+R('B / G','Marquee / Move objects (mouse over the builder)')+R('Right-click an object','Menu: save to library, duplicate, hide, frame, delete (also under the Object menu)')+R('Del or X',"Delete selected")+R(CT+'D','Duplicate')+R(CT+'Z / '+CT+'Shift+Z','Undo / Redo')+'</table>'
 +'<h4>Source window</h4><table>'+R('Left-drag','Paint with the brush (Brush) • click points (Lasso)')+R('Right/middle/Space-drag','Pan')+R('Scroll','Zoom')+R('W A S D','Pan (Shift = faster)')+R('Reference object','Drag to move, Shift + scroll to rotate, Del removes')+'</table>'
 +'<h4>Files</h4><table>'+R(CT+'S','Save')+R(CT+'Shift+S','Save as')+R(CT+'O','Open a project')+R('Home','Frame the whole map (mouse over the builder)')+R('Object Repository','File menu, or the button next to Add Object: save, share and insert terrain objects')+'</table>')}
function showAbout(){showModal(`<h3>Terrain Editor</h3><p>Build ${APP_BUILD}. Import terraining.com heightmaps, copy terrain into a flat map as editable objects, preview in 3D or 2D, and export <b>Heightmap.png</b> and <b>Worldmap.png</b> for the Cities: Skylines 2 map editor.</p><p class="dim">Everything runs in your browser. Nothing is uploaded anywhere.</p>`)}
const BASE=/\/versions\/[^/]*$/.test(location.pathname)?'../':'';
function leave(msg,url){if(dirty&&!confirm(msg+' Save first, because changes since your last save will be lost. Continue?'))return false;dirty=false;location.href=url;return true}
function goBuild(b){leave('Open build '+b.n+'?',BASE+b.f)}
function goLatest(){leave('Reload the newest version?',(BASE||location.pathname)+'?r='+Date.now())}
(function fillVer(){const v=$('verSel');const add=(val,t,sel)=>{const o=document.createElement('option');o.value=val;o.textContent=t;if(sel)o.selected=true;v.append(o)};
 add('#cur','Build '+APP_BUILD+(BASE?' (older, viewing)':' (this one)'),true);if(BASE)add('#latest','Go to the newest version');
 for(const b of BUILDS)if(b.n!==APP_BUILD)add(b.f,'Build '+b.n+' – '+b.t);
 v.onchange=()=>{const x=v.value;v.value='#cur';if(x==='#cur')return;if(x==='#latest')goLatest();else goBuild(BUILDS.find(b=>b.f===x))}})();
let newest=APP_BUILD;
async function checkUpdate(manual){try{const r=await fetch(BASE+'version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('missing');const j=await r.json();newest=+j.build||APP_BUILD;
  const newer=newest>APP_BUILD,b=$('btnRefresh');b.classList.toggle('upd',newer);b.title=newer?'Build '+newest+' is available. Click to load it.':'Check for a newer version';
  if(manual)say('bld',newer?'Build '+newest+' is available (you have build '+APP_BUILD+').':'You are on the newest build ('+APP_BUILD+').');return newer}
 catch(e){if(manual)say('bld','The update check only works on the website, not from a saved file on your computer.',true);return false}}
$('btnRefresh').onclick=async()=>{if(await checkUpdate(true))goLatest()};
checkUpdate(false);setInterval(()=>checkUpdate(false),600000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate(false)});
const SEP={sep:1};
function menuDefs(){const hasS=selList().length>0,L=CS2layout.get(),ck=(v)=>v;return{
 File:[{l:'New',a:newProject},{l:'Open…',k:CT+'O',a:openProject},
  {l:'Open Recent',sub:recent.length?[...recent.map(r=>({l:r.name,a:()=>openRecent(r)})),SEP,{l:'Clear list',a:()=>{recent=[];kvSet('recent',[])}}]:[{l:'(empty)',dis:1}],dis:!FSA},
  {l:'Revert',a:revertProject,dis:!curFile},SEP,{l:'Object Repository\u2026',a:()=>openRepo()},SEP,
  {l:'Save',k:CT+'S',a:()=>saveProject(false)},{l:'Save As…',k:CT+'Shift+S',a:()=>saveProject(true)},{l:'Choose Save Folder…',a:chooseFolder},SEP,
  {l:'Import',sub:[{l:'Source terrain PNG…',a:()=>$('fSrc').click()},{l:'Base Heightmap PNG…',a:()=>$('fHM').click()},{l:'Base Worldmap PNG…',a:()=>$('fWM').click()}]},
  {l:'Export',sub:[{l:'Heightmap.png',a:()=>$('bExpHM').click()},{l:'Worldmap.png',a:()=>$('bExpWM').click()},{l:'Both',a:()=>$('bExpBoth').click()}]}],
 Edit:[{l:'Undo',k:CT+'Z',a:undo,dis:!hist.length},{l:'Redo',k:CT+'Shift+Z',a:redo,dis:!redoS.length},SEP,
  {l:'Select All',k:CT+'A',a:selectAll,dis:!objs.length},{l:'Select None',k:'Alt+A',a:()=>selectObj(null),dis:!hasS},{l:'Invert Selection',k:CT+'I',a:invertSel,dis:!objs.length},SEP,
  {l:'Duplicate',k:CT+'D',a:dupSel,dis:!hasS},{l:'Delete',k:'X',a:()=>$('oDel').click(),dis:!hasS},SEP,
  {l:'Add Reference Object',sub:[{l:'Golden Gate Bridge',a:()=>addRef('ggb')},SEP,{l:'Remove all references',a:()=>{$('addB').value='clear';$('addB').onchange({target:$('addB')})},dis:!objs.some(o=>o.isRef)}]},SEP,
  {l:'Tool: Move Objects',k:'G',ck:mode==='place',a:()=>setMode('place')},{l:'Tool: Marquee Select',k:'B',ck:mode==='marquee',a:()=>setMode('marquee')},{l:'Tool: Orbit / Pan',ck:mode==='orbit',a:()=>setMode('orbit')}],
 Window:[{l:'Layout',sub:[{l:'Side by side',ck:L.orient==='cols',a:()=>CS2layout.setOrient('cols')},{l:'Top and bottom',ck:L.orient==='rows',a:()=>CS2layout.setOrient('rows')},{l:'Automatic (by window width)',ck:L.orient==='auto',a:()=>CS2layout.setOrient('auto')}]},
  {l:'Show',sub:[{l:'Both windows',ck:L.view==='both',a:()=>CS2layout.setView('both')},{l:'Source only',ck:L.view==='src',a:()=>CS2layout.setView('src')},{l:'Builder only',ck:L.view==='bld',a:()=>CS2layout.setView('bld')}]},
  {l:'Reset Layout',a:()=>CS2layout.reset()},SEP,
  {l:'Builder View',sub:[{l:'3D',ck:viewMode==='3d',a:()=>setViewMode('3d')},{l:'2D',ck:viewMode==='2d',a:()=>setViewMode('2d')}]},
  {l:'Frame Whole Map',k:'Home',a:()=>viewMode==='2d'?$('vFit').click():setView('world')},{l:'Frame Playable Area',a:()=>{if(viewMode==='3d')setView('play');else{v2.cx=v2.cy=WORLD/2;v2.mpd=PLAY/Math.min(bCv.width,bCv.height)/.92;refreshB()}}},SEP,
  {l:'Toggle Fullscreen',k:'F11',a:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}],
 Object:objectItems(),
 Help:[{l:'Controls and Shortcuts',a:showControls},SEP,
  {l:'Version History',sub:[{l:'Build '+APP_BUILD+' (this one)',ck:true},SEP,...BUILDS.map(b=>({l:'Build '+b.n+' – '+b.t,a:()=>goBuild(b)}))]},SEP,
  {l:'About Terrain Editor',a:showAbout}]}}

function saveObjToLibrary(){if(!selList().length)return;openRepo('mine');saveForm()}
function toggleHide(){const L=selList(),show=!L.every(o=>o.visible);if(!L.length)return;pushHist();for(const o of L)o.visible=show;renderList();syncProps();refreshB()}
function frameSel(){const L=selList();if(!L.length)return;const cx=L.reduce((a,o)=>a+o.P.x,0)/L.length,cy=L.reduce((a,o)=>a+o.P.y,0)/L.length;
 if(viewMode==='2d'){v2.cx=cx;v2.cy=cy;refreshB()}else{const k=100/WORLD,t=new THREE.Vector3(cx*k-50,elevAt(cx,cy).h*upm(),cy*k-50),d=t.clone().sub(ctl.target);cam.position.add(d);ctl.target.copy(t)}}
function objectItems(){const L=selList(),allVis=L.every(o=>o.visible);return[{l:'Save Object to Library…',a:saveObjToLibrary},SEP,
 {l:'Duplicate',k:CT+'D',a:dupSel},{l:allVis?'Hide':'Show',a:toggleHide},{l:'Frame Selected',a:frameSel},SEP,{l:'Delete',k:'X',a:()=>$('oDel').click()}]}
function updObjMenu(){const on=selList().length>0,b=$('mbObject');b.style.display=on?'':'none';if(!on&&openName==='Object')closeMenus()}
let ctxOpen=false,rcl=null;
function showContext(x,y){closeMenus();ctxOpen=true;buildPanel(objectItems(),x,y)}
function ctxHit(e,is3d){if(is3d){const rp=refPick3D(e);if(rp)return rp;const p=pickTerrain(e);return p?objAt(p.wx,p.wy):null}const{wx,wy}=o2w(e);return refAt(wx,wy,10*v2.mpd)||objAt(wx,wy)}
[el,bOv].forEach((t,i)=>t.addEventListener('pointerdown',e=>{if(e.button!==2)return;rcl={x:e.clientX,y:e.clientY,hit:ctxHit(e,i===0)}}));
addEventListener('pointerup',e=>{if(!rcl||e.button!==2)return;const c=rcl;rcl=null;if(Math.hypot(e.clientX-c.x,e.clientY-c.y)>5||!c.hit)return;if(!selSet.has(c.hit.id))selectObj(c.hit.id);showContext(e.clientX,e.clientY)});
let panels=[],openName=null;
function closeMenus(){panels.forEach(p=>p.remove());panels=[];openName=null;ctxOpen=false;document.querySelectorAll('#menubar .mb').forEach(b=>b.classList.remove('open'))}
function closeSubs(p){while(panels.length&&panels[panels.length-1]!==p){panels.pop().remove()}}
function buildPanel(items,x,y){const p=document.createElement('div');p.className='menu';
 for(const it of items){if(it.sep){const d=document.createElement('div');d.className='msep';p.append(d);continue}
  const r=document.createElement('div');r.className='mi'+(it.dis?' dis':'');
  r.innerHTML=`<span>${it.ck!==undefined?(it.ck?'✓ ':'  '):''}${escH(it.l)}</span><small>${it.sub?'▸':escH(it.k||'')}</small>`;
  if(it.sub){r.onmouseenter=()=>{closeSubs(p);const b=r.getBoundingClientRect();buildPanel(it.sub,b.right-2,b.top-5)}}
  else{r.onmouseenter=()=>closeSubs(p);r.onclick=()=>{closeMenus();it.a&&it.a()}}
  p.append(r)}
 document.body.append(p);panels.push(p);
 const w=p.offsetWidth,h=p.offsetHeight,par=panels[panels.length-2];if(x+w>innerWidth-4)x=par&&panels.length>1&&x>par.getBoundingClientRect().left+10?par.getBoundingClientRect().left-w+2:Math.max(4,innerWidth-w-4);p.style.left=x+'px';p.style.top=Math.max(4,Math.min(y,innerHeight-h-4))+'px';return p}
function openMenu(name,btn){closeMenus();openName=name;btn.classList.add('open');const r=btn.getBoundingClientRect();buildPanel(menuDefs()[name],r.left,r.bottom+1)}
document.querySelectorAll('#menubar .mb').forEach(b=>{
 b.addEventListener('click',()=>{openName===b.dataset.m?closeMenus():openMenu(b.dataset.m,b)});
 b.addEventListener('mouseenter',()=>{if(openName&&openName!==b.dataset.m)openMenu(b.dataset.m,b)})});
addEventListener('pointerdown',e=>{if((openName||ctxOpen)&&!e.target.closest('.menu')&&!(openName&&e.target.closest('#menubar')))closeMenus()});
addEventListener('blur',closeMenus);
addEventListener('keydown',e=>{const inp=/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName),mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(e.key==='Escape'){closeMenus();$('modal').style.display='none'}
 if(mod&&!e.altKey&&k==='o'){e.preventDefault();openProject();return}
 if(inp||lassoPts)return;
 if(mod&&((k==='z'&&e.shiftKey)||k==='y')){e.preventDefault();redo();return}
 if(mod&&!e.altKey&&k==='a'){e.preventDefault();selectAll();return}
 if(mod&&!e.altKey&&k==='i'){e.preventDefault();invertSel();return}
 if(mod&&!e.altKey&&k==='d'){e.preventDefault();dupSel();return}
 if(e.altKey&&!mod&&e.code==='KeyA'){e.preventDefault();selectObj(null);return}
 if(!mod&&!e.altKey&&overB){if(k==='x')$('oDel').click();else if(k==='b')setMode('marquee');else if(k==='g')setMode('place');else if(e.key==='Home')viewMode==='2d'?$('vFit').click():setView('world')}});
updTitle();


