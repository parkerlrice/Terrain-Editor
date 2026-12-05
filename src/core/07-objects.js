/* =====================================================================
   OBJECTS (non-destructive list), selection, undo/redo. No screen code here.
   ===================================================================== */
let dirty=false,redoS=[];
let selSet=new Set();
let objs=[],selId=null,nextId=1,hist=[],editOpen=false,editTimer=0,baseMode='flat',baseNames={hm:'',wm:''};
const changed=()=>Core.emit('objects');
function setDirty(v){dirty=v;Core.emit('dirty')}
const selObj=()=>objs.find(o=>o.id===selId)||null;
const selList=()=>objs.filter(o=>selSet.has(o.id));
function qsel(ids){selSet=new Set(ids);selId=ids.length?ids[ids.length-1]:null}
function setSel(ids){qsel(ids);changed()}
function applyRot(items,px,py,d){const c=Math.cos(d),sn=Math.sin(d);for(const it of items){const o=objs.find(q=>q.id===it.id);if(!o)continue;o.P.x=px+c*(it.x-px)-sn*(it.y-py);o.P.y=py+sn*(it.x-px)+c*(it.y-py);o.P.rot=it.r+d}}
function rotItems(L){const px=L.reduce((a,o)=>a+o.P.x,0)/L.length,py=L.reduce((a,o)=>a+o.P.y,0)/L.length;return{px,py,items:L.map(o=>({id:o.id,x:o.P.x,y:o.P.y,r:o.P.rot}))}}
function snapObjs(){return{sel:selId,sels:[...selSet],objs:objs.map(o=>({...o,P:{...o.P}}))}}
function pushHist(){hist.push(snapObjs());if(hist.length>60)hist.shift();redoS=[];Core.emit('history');editOpen=false;if(!dirty)setDirty(true)}
function touch(){if(!editOpen){pushHist();editOpen=true}clearTimeout(editTimer);editTimer=setTimeout(()=>{editOpen=false},900)}
function undo(){const h=hist.pop();if(!h)return;redoS.push(snapObjs());if(!dirty)setDirty(true);objs=h.objs;qsel(h.sels||(h.sel!=null?[h.sel]:[]));editOpen=false;Core.emit('history');changed();say('bld','Undone.')}
function redo(){const h=redoS.pop();if(!h)return;hist.push(snapObjs());objs=h.objs;qsel(h.sels||[]);editOpen=false;
 if(!dirty)setDirty(true);Core.emit('history');changed();say('bld','Redone.')}
function selectAll(){setSel(objs.filter(o=>o.visible).map(o=>o.id))}
function invertSel(){setSel(objs.filter(o=>o.visible&&!selSet.has(o.id)).map(o=>o.id))}
function dupSel(){const L=selList();if(!L.length)return;pushHist();const ids=[];for(const o of L){const c={...o,id:nextId++,name:o.name+' copy',P:{...o.P,x:o.P.x+1500,y:o.P.y+1500}};objs.push(c);ids.push(c.id)}qsel(ids);changed()}
function deleteSel(){const L=selList();if(!L.length)return;pushHist();objs=objs.filter(q=>!selSet.has(q.id));qsel([]);changed()}
function addObject(piece,name){pushHist();const o={id:nextId++,name,piece,visible:true,mode:'add',level:0,levelSet:false,P:{x:WORLD/2,y:WORLD/2,rot:0,scale:1,hs:1}};objs.push(o);qsel([o.id]);changed();return o}
function addRef(type,x,y){const d=REFDEFS[type];pushHist();
 if(x==null){x=WORLD/2;y=WORLD/2}
 const o={id:nextId++,name:d.name,isRef:true,ref:type,piece:null,visible:true,mode:'add',level:0,levelSet:true,P:{x,y,rot:0,scale:1,hs:1}};
 o.level=Math.round(terrainUnder(o));objs.push(o);qsel([o.id]);changed();
 say('bld',`${d.name} added at its real size (${d.len.toLocaleString()} m long) for scale. Switch on Move objects to drag it. It is never exported.`);return o}
function clearRefs(){if(objs.some(o=>o.isRef)){pushHist();objs=objs.filter(o=>!o.isRef);qsel(selList().map(o=>o.id));changed()}say('bld','Reference objects removed.')}
function refAt(wx,wy,tol){for(let k=objs.length-1;k>=0;k--){const o=objs[k];if(!o.visible||!o.isRef)continue;const d=REFDEFS[o.ref],P=o.P,c=Math.cos(P.rot),s=Math.sin(P.rot),hl=d.len*P.scale/2;
  if(segDist(wx,wy,P.x-c*hl,P.y-s*hl,P.x+c*hl,P.y+s*hl)<=Math.max(tol,d.deckW*P.scale/2))return o}return null}
function selectObj(id,add){if(id==null){if(selSet.size)setSel([]);return}
 if(add){const a=selList().map(o=>o.id),i=a.indexOf(id);i>=0?a.splice(i,1):a.push(id);setSel(a)}
 else{if(selSet.size===1&&selId===id)return;setSel([id])}}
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

