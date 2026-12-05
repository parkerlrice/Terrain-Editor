/* =====================================================================
   OBJECT PANEL (side list, property boxes). Listens to the core.
   ===================================================================== */
let grpSig='',grpLast=0,brot=null,mq=null;
function updateCtl(){try{ctl.mouseButtons.RIGHT=(mode==='place'&&selList().length)?-1:THREE.MOUSE.PAN}catch(e){}}
Core.on('objects',()=>{renderList();syncProps();refreshB()});
Core.on('layers',()=>refreshB());
Core.on('history',()=>{$('bUndo').disabled=!hist.length;$('bRedo').disabled=!redoS.length});
$('bUndo').onclick=undo;$('bRedo').onclick=redo;
function addRefHere(type){return viewMode==='2d'?addRef(type,v2.cx,v2.cy):addRef(type)}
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
$('oDel').onclick=deleteSel;
addEventListener('keydown',e=>{if(lassoPts||(overS&&selSrcRef)||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
 if(e.key==='Delete'||e.key==='Backspace'){$('oDel').click();e.preventDefault()}
 else if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){undo();e.preventDefault()}
 else if(e.key==='Escape'&&(mode==='place'||mode==='marquee'))selectObj(null)});
$('addB').onchange=e=>{const v=e.target.value;e.target.value='';if(!v)return;
 if(v==='clear'){clearRefs();return}
 addRefHere(v)};
