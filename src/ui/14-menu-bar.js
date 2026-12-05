/* =====================================================================
   MENU BAR (File / Edit / Window / Help), modal dialogs, shortcuts
   ===================================================================== */
const APP_BUILD=@@BUILD@@,BUILDS=[
 {n:16,t:'Core separated from interface',f:'versions/build-16.html'},
 {n:15,t:'Source split into files',f:'versions/build-15.html'},
 {n:14,t:'Safety-net tests',f:'versions/build-14.html'},
 {n:13,t:'Right-click menu and Object menu',f:'versions/build-13.html'},
 {n:12,t:'Object Repository (library and community shelf)',f:'versions/build-12.html'},
];
const escH=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
let recent=[];
async function addRecent(h){recent=[{name:h.name,h},...recent.filter(r=>r.name!==h.name)].slice(0,5);await kvSet('recent',recent);}
(async()=>{const r=await kvGet('recent');if(Array.isArray(r))recent=r})();
async function openRecent(r){try{if(await r.h.queryPermission({mode:'read'})!=='granted'&&await r.h.requestPermission({mode:'read'})!=='granted')return;
  const f=await r.h.getFile();await loadProject(f);curFile=r.h;addRecent(r.h);whereLabel()}catch(e){say('bld','Could not open '+r.name+': '+e.message,true)}}
function openProject(){document.querySelector('label.b:has(#fProj)').click()}
function newProject(){if(dirty&&!confirm('Start a new project? Changes since your last save will be lost.'))return;
 curFile=null;clearProject();whereLabel()}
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
function menuDefs(){return{
 File:[mi('file.new'),mi('file.open'),
  {l:'Open Recent',sub:recent.length?[...recent.map(r=>({l:r.name,a:()=>openRecent(r)})),SEP,{l:'Clear list',a:()=>{recent=[];kvSet('recent',[])}}]:[{l:'(empty)',dis:1}],dis:!FSA},
  mi('file.revert'),SEP,mi('file.repository'),SEP,
  mi('file.save'),mi('file.saveAs'),mi('file.chooseFolder'),SEP,
  {l:'Import',sub:[mi('file.importSource'),mi('file.importHeightmap'),mi('file.importWorldmap')]},
  {l:'Export',sub:[mi('file.exportHeightmap'),mi('file.exportWorldmap'),mi('file.exportBoth')]}],
 Edit:[mi('edit.undo'),mi('edit.redo'),SEP,
  mi('edit.selectAll'),mi('edit.selectNone'),mi('edit.invertSelection'),SEP,
  mi('edit.duplicate'),mi('edit.delete'),SEP,
  {l:'Add Reference Object',sub:[mi('edit.addReferenceGGB'),SEP,mi('edit.removeReferences')]},SEP,
  mi('tool.move'),mi('tool.marquee'),mi('tool.orbit')],
 Window:[{l:'Layout',sub:[mi('window.layoutColumns'),mi('window.layoutRows'),mi('window.layoutAuto')]},
  {l:'Show',sub:[mi('window.showBoth'),mi('window.showSource'),mi('window.showBuilder')]},
  mi('window.resetLayout'),SEP,
  {l:'Builder View',sub:[mi('view.3d'),mi('view.2d')]},
  mi('view.frameWorld'),mi('view.framePlayable'),SEP,
  mi('window.fullscreen')],
 Object:objectItems(),
 Help:[mi('help.controls'),SEP,
  {l:'Version History',sub:[{l:'Build '+APP_BUILD+' (this one)',ck:true},SEP,...BUILDS.map(b=>({l:'Build '+b.n+' – '+b.t,a:()=>goBuild(b)}))]},SEP,
  mi('help.about')]}}

function saveObjToLibrary(){if(!selList().length)return;openRepo('mine');saveForm()}
function toggleHide(){const L=selList(),show=!L.every(o=>o.visible);if(!L.length)return;pushHist();for(const o of L)o.visible=show;renderList();syncProps();refreshB()}
function frameSel(){const L=selList();if(!L.length)return;const cx=L.reduce((a,o)=>a+o.P.x,0)/L.length,cy=L.reduce((a,o)=>a+o.P.y,0)/L.length;
 if(viewMode==='2d'){v2.cx=cx;v2.cy=cy;refreshB()}else{const k=100/WORLD,t=new THREE.Vector3(cx*k-50,elevAt(cx,cy).h*upm(),cy*k-50),d=t.clone().sub(ctl.target);cam.position.add(d);ctl.target.copy(t)}}
function objectItems(){return[mi('object.saveToLibrary'),SEP,mi('edit.duplicate',{dis:0}),mi('object.toggleHide'),mi('object.frame'),SEP,mi('edit.delete',{dis:0})]}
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
updTitle();


