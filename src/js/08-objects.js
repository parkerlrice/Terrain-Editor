/* =====================================================================
   OBJECTS (non-destructive; list in the side panel)
   ===================================================================== */
let dirty=false,redoS=[];
let selSet=new Set(),grpSig='',grpLast=0,brot=null,mq=null;
let objs=[],selId=null,nextId=1,hist=[],editOpen=false,editTimer=0,baseMode='flat',baseNames={hm:'',wm:''};
const selObj=()=>objs.find(o=>o.id===selId)||null;
const selList=()=>objs.filter(o=>selSet.has(o.id));
function qsel(ids){selSet=new Set(ids);selId=ids.length?ids[ids.length-1]:null}
function setSel(ids){qsel(ids);renderList();syncProps();refreshB()}
function updateCtl(){try{ctl.mouseButtons.RIGHT=(mode==='place'&&selList().length)?-1:THREE.MOUSE.PAN}catch(e){}}
function applyRot(items,px,py,d){const c=Math.cos(d),sn=Math.sin(d);for(const it of items){const o=objs.find(q=>q.id===it.id);if(!o)continue;o.P.x=px+c*(it.x-px)-sn*(it.y-py);o.P.y=py+sn*(it.x-px)+c*(it.y-py);o.P.rot=it.r+d}}
function rotItems(L){const px=L.reduce((a,o)=>a+o.P.x,0)/L.length,py=L.reduce((a,o)=>a+o.P.y,0)/L.length;return{px,py,items:L.map(o=>({id:o.id,x:o.P.x,y:o.P.y,r:o.P.rot}))}}
function snapObjs(){return{sel:selId,sels:[...selSet],objs:objs.map(o=>({...o,P:{...o.P}}))}}
function pushHist(){hist.push(snapObjs());if(hist.length>60)hist.shift();redoS=[];$('bUndo').disabled=false;$('bRedo').disabled=true;editOpen=false;if(!dirty){dirty=true;updTitle()}}
function touch(){if(!editOpen){pushHist();editOpen=true}clearTimeout(editTimer);editTimer=setTimeout(()=>{editOpen=false},900)}
function undo(){const h=hist.pop();if(!h)return;redoS.push(snapObjs());$('bRedo').disabled=false;if(!dirty){dirty=true;updTitle()}objs=h.objs;qsel(h.sels||(h.sel!=null?[h.sel]:[]));$('bUndo').disabled=!hist.length;editOpen=false;renderList();syncProps();refreshB();say('bld','Undone.')}
function redo(){const h=redoS.pop();if(!h)return;hist.push(snapObjs());objs=h.objs;qsel(h.sels||[]);$('bUndo').disabled=false;$('bRedo').disabled=!redoS.length;editOpen=false;
 if(!dirty){dirty=true;updTitle()}renderList();syncProps();refreshB();say('bld','Redone.')}
$('bUndo').onclick=undo;$('bRedo').onclick=redo;
function selectAll(){setSel(objs.filter(o=>o.visible).map(o=>o.id))}
function invertSel(){setSel(objs.filter(o=>o.visible&&!selSet.has(o.id)).map(o=>o.id))}
function dupSel(){const L=selList();if(!L.length)return;pushHist();const ids=[];for(const o of L){const c={...o,id:nextId++,name:o.name+' copy',P:{...o.P,x:o.P.x+1500,y:o.P.y+1500}};objs.push(c);ids.push(c.id)}qsel(ids);renderList();syncProps();refreshB()}
function addObject(piece,name){pushHist();const o={id:nextId++,name,piece,visible:true,mode:'add',level:0,levelSet:false,P:{x:WORLD/2,y:WORLD/2,rot:0,scale:1,hs:1}};objs.push(o);qsel([o.id]);renderList();syncProps();refreshB();return o}

function addRef(type){const d=REFDEFS[type];pushHist();
 let x=WORLD/2,y=WORLD/2;if(viewMode==='2d'){x=v2.cx;y=v2.cy}
 const o={id:nextId++,name:d.name,isRef:true,ref:type,piece:null,visible:true,mode:'add',level:0,levelSet:true,P:{x,y,rot:0,scale:1,hs:1}};
 o.level=Math.round(terrainUnder(o));objs.push(o);qsel([o.id]);renderList();syncProps();refreshB();
 say('bld',`${d.name} added at its real size (${d.len.toLocaleString()} m long) for scale. Switch on Move objects to drag it. It is never exported.`);return o}
function refAt(wx,wy,tol){for(let k=objs.length-1;k>=0;k--){const o=objs[k];if(!o.visible||!o.isRef)continue;const d=REFDEFS[o.ref],P=o.P,c=Math.cos(P.rot),s=Math.sin(P.rot),hl=d.len*P.scale/2;
  if(segDist(wx,wy,P.x-c*hl,P.y-s*hl,P.x+c*hl,P.y+s*hl)<=Math.max(tol,d.deckW*P.scale/2))return o}return null}
$('addB').onchange=e=>{const v=e.target.value;e.target.value='';if(!v)return;
 if(v==='clear'){if(objs.some(o=>o.isRef)){pushHist();objs=objs.filter(o=>!o.isRef);qsel(selList().map(o=>o.id));renderList();syncProps();refreshB()}say('bld','Reference objects removed.');return}
 addRef(v)};
function selectObj(id,add){if(id==null){if(selSet.size)setSel([]);return}
 if(add){const a=selList().map(o=>o.id),i=a.indexOf(id);i>=0?a.splice(i,1):a.push(id);setSel(a)}
 else{if(selSet.size===1&&selId===id)return;setSel([id])}}
const objSub=o=>o.isRef?'scale ref':'+'+Math.round(o.piece.peak*o.P.hs)+' m'+(o.mode==='max'?' \u2191':'');
function renderList(){const L=$('objList');L.innerHTML='';
 if(!objs.length){L.innerHTML='<div class="dim" style="padding:8px">No objects yet. Select terrain on the left and press <b>Copy to builder</b>.</div>';return}
 for(const o of objs){const r=document.createElement('div');r.className='orow'+(selSet.has(o.id)?' sel':'')+(o.visible?'':' hid');r.dataset.id=o.id;
  const eye=document.createElement('button');eye.className='eye';eye.textContent=o.visible?'◉':'○';eye.title='Show / hide';
  eye.onclick=e=>{e.stopPropagation();pushHist();o.visible=!o.visible;renderList();refreshB()};
  const nm=document.createElement('span');nm.className='nm';nm.textContent=o.name;
  const sub=document.createElement('small');sub.className='dim sub';sub.textContent=objSub(o);
  r.append(eye,nm,sub);r.onclick=e=>selectObj(o.id,e.shiftKey);r.oncontextmenu=e=>{e.preventDefault();if(!selSet.has(o.id))selectObj(o.id);showContext(e.clientX,e.clientY)};r.ondblclick=()=>{$('oName').focus();$('oName').select()};L.append(r)}}
function syncSliderLabels(){$('rotV').textContent=$('rot').value+'°';$('sclV').textContent=$('scl').value+'%';$('hslV').textContent=$('hsl').value+'%'}
function syncProps(){const sl=selList(),multi=sl.length>1,o=sl.length?sl[sl.length-1]:null,en=!!o;updateCtl();updObjMenu();if(!multi)grpSig='';['oName','oX','oY','oMode','oLevel','rot','scl','hsl','oDup','oDel'].forEach(i=>$(i).disabled=!en);
 if(multi){['oName','oX','oY','oMode','oLevel','scl','hsl','oDup'].forEach(i=>$(i).disabled=true);
  const sig=sl.map(q=>q.id).join(',');if(sig!==grpSig){grpSig=sig;grpLast=0;$('rot').value=0}syncSliderLabels();
  $('oLvlL').style.display=$('oLevel').style.display='none';$('oName').value=$('oX').value=$('oY').value='';
  $('oInfo').textContent=`${sl.length} objects selected. Drag to move them together. Rotate with the slider (turns them around their shared centre) or hold the right mouse button and drag in Move objects mode. Scale, height and the other settings are off while several are selected.`;return}
 if(!o){$('oInfo').textContent=objs.length?'No object selected.':'';$('oName').value=$('oX').value=$('oY').value='';return}
 const P=o.P,pc=o.piece;
 $('oLvlT').textContent=o.isRef?'Water line (m)':'Sits at (m)';
 if(document.activeElement!==$('oName'))$('oName').value=o.name;
 if(document.activeElement!==$('oX'))$('oX').value=(P.x/1000).toFixed(2);
 if(document.activeElement!==$('oY'))$('oY').value=(P.y/1000).toFixed(2);
 $('oMode').value=o.mode||'add';const mx=o.mode==='max'||!!o.isRef;$('oMode').disabled=$('hsl').disabled=!!o.isRef;$('oLvlL').style.display=$('oLevel').style.display=mx?'':'none';if(document.activeElement!==$('oLevel'))$('oLevel').value=Math.round(o.level||0);
 $('rot').value=((Math.round(P.rot*180/Math.PI)+540)%360)-180;$('scl').value=Math.round(P.scale*100);$('hsl').value=Math.round(P.hs*100);syncSliderLabels();
 const inside=P.x>OFF&&P.x<OFF+PLAY&&P.y>OFF&&P.y<OFF+PLAY;
 if(o.isRef){const d=REFDEFS[o.ref];$('oInfo').textContent=`Scale reference, never exported. ${(d.len*P.scale/1000).toFixed(2)} km long, ${(d.deckW*P.scale).toFixed(0)} m wide, towers ${d.tower} m, deck ${d.clear} m above the water line (${Math.round(o.level||0)} m). Heights always stay 1:1.`;return}
 $('oInfo').textContent=`${(pc.w*pc.mpp*P.scale/1000).toFixed(1)} × ${(pc.h*pc.mpp*P.scale/1000).toFixed(1)} km, peak +${Math.round(pc.peak*P.hs)} m • centre ${inside?'inside the playable area':'in the world map'}${mx?` \u2022 takes the higher of the terrain and this object, which sits at ${Math.round(o.level||0)} m`:''}`;
 const row=$('objList').querySelector(`.orow[data-id="${o.id}"] .sub`);if(row)row.textContent=objSub(o)}
$('oName').oninput=e=>{const o=selObj();if(!o)return;touch();o.name=e.target.value;const n=$('objList').querySelector(`.orow[data-id="${o.id}"] .nm`);if(n)n.textContent=o.name;refreshB()};
['oX','oY'].forEach(id=>$(id).oninput=e=>{const o=selObj();if(!o||e.target.value==='')return;touch();o[id==='oX'?'P':'P'][id==='oX'?'x':'y']=(+e.target.value)*1000;syncProps();refreshB()});
['rot','scl','hsl'].forEach(i=>$(i).oninput=()=>{const sl=selList();syncSliderLabels();if(sl.length>1){if(i==='rot'){touch();const g=rotItems(sl);applyRot(g.items,g.px,g.py,(+$('rot').value-grpLast)*Math.PI/180)}grpLast=+$('rot').value;refreshB();return}const o=selObj();if(!o)return;touch();o.P.rot=$('rot').value*Math.PI/180;o.P.scale=$('scl').value/100;o.P.hs=$('hsl').value/100;syncProps();refreshB()});
$('oMode').onchange=e=>{const o=selObj();if(!o)return;pushHist();o.mode=e.target.value;if(o.mode==='max'&&!o.levelSet)o.level=Math.round(terrainUnder(o));syncProps();renderList();refreshB()};
$('oLevel').oninput=e=>{const o=selObj();if(!o||e.target.value==='')return;touch();o.level=+e.target.value;o.levelSet=true;syncProps();refreshB()};
$('oDup').onclick=dupSel;
$('oDel').onclick=()=>{const L=selList();if(!L.length)return;pushHist();objs=objs.filter(q=>!selSet.has(q.id));qsel([]);renderList();syncProps();refreshB()};
addEventListener('keydown',e=>{if(lassoPts||(overS&&selSrcRef)||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(e.key==='Delete'||e.key==='Backspace'){$('oDel').click();e.preventDefault()}
 else if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){undo();e.preventDefault()}
 else if(e.key==='Escape'&&(mode==='place'||mode==='marquee'))selectObj(null)});
function activeObjs(mppT){const add=[],max=[];for(const o of objs){if(!o.visible||o.isRef)continue;const pc=o.piece,isMax=o.mode==='max';
 (isMax?max:add).push({smp:makeSampler(pc,o.P,mppT,isMax),x:o.P.x,y:o.P.y,r:.5*Math.hypot(pc.w,pc.h)*pc.mpp*o.P.scale+2*mppT,sel:selSet.has(o.id),level:o.level||0})}
 return{add,max,n:add.length+max.length}}
function objApply(L,wx,wy,T){_gs=_go=0;let s=0;
 for(let k=0;k<L.add.length;k++){const o=L.add[k];if(wx<o.x-o.r||wx>o.x+o.r||wy<o.y-o.r||wy>o.y+o.r)continue;const v=o.smp(wx,wy);s+=v;if(o.sel)_gs+=v;else _go+=v}
 let h=T+s;
 for(let k=0;k<L.max.length;k++){const o=L.max[k];if(wx<o.x-o.r||wx>o.x+o.r||wy<o.y-o.r||wy>o.y+o.r)continue;const v=o.smp(wx,wy);
  if(_w>0){const S=o.level+v;if(S>h){const dl=_w*(S-h);h+=dl;if(o.sel)_gs+=dl;else _go+=dl}}}
 return h}
function terrainUnder(o){const x=o.P.x,y=o.P.y,inside=x>OFF&&x<OFF+PLAY&&y>OFF&&y<OFF+PLAY;
 let T=inside?bl(HM,(x-OFF)/MPP_H-.5,(y-OFF)/MPP_H-.5):bl(WM,x/MPP_W-.5,y/MPP_W-.5);
 for(const q of objs){if(q===o||!q.visible||q.mode==='max'||q.isRef)continue;T+=makeSampler(q.piece,q.P,MPP_H)(x,y)}return T}
function objAt(wx,wy){for(let k=objs.length-1;k>=0;k--){const o=objs[k];if(!o.visible||o.isRef)continue;if(Math.abs(makeSampler(o.piece,o.P,MPP_H)(wx,wy))>.5)return o}return null}

