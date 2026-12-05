'use strict';
/* =====================================================================
   CORE (no screen, no page): everything in src/core must run without a browser page.
   The interface listens to these events:
     'status'   (which,msg,err)  a message for the status line
     'objects'  the object list or the selection changed
     'layers'   the base terrain changed
     'history'  undo/redo availability changed
     'dirty'    unsaved-changes flag changed
     'settings' (keys)  core changed some settings
   ===================================================================== */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const tick=()=>new Promise(r=>setTimeout(r,30));
const Core=(()=>{const h={};return{on(n,f){(h[n]||(h[n]=[])).push(f)},emit(n,...a){for(const f of h[n]||[])f(...a)}}})();
const say=(which,msg,err)=>Core.emit('status',which,msg,err);
// settings the core needs (the interface keeps these in step with its input boxes)
const CFG={ground:0,blendKm:3,autoBlend:true,bScale:4096,incBase:false,cmax:2500,ex:200,bcint:100};
