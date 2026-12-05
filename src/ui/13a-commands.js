/* =====================================================================
   COMMAND LIST: every action the user can trigger has ONE named command here.
   Menus, buttons, hotkeys and the right-click menu all call runCmd('name').
   To add or change a shortcut, change it here (and only here).
     label    text shown in menus (text or function)
     key      shortcut text shown in menus
     hot      keyboard triggers (see matchHot): key / code, mod, shift, alt, scope, pd (preventDefault)
     enabled  function: false greys the command out
     checked  function: true/false shows a tick in menus
     run      what it does
   Hotkey scopes: 'any' (even while typing), 'edit' (not while typing or lassoing),
                  'objs' (like edit, and not while a source reference is selected),
                  'canvas' (like edit, and only with the pointer over the builder)
   ===================================================================== */
const isMac=/Mac/.test(navigator.platform),CT=isMac?'⌘':'Ctrl+';
const CMD={};
const hasSel=()=>selList().length>0;
CMD['file.new']={label:'New',run:()=>newProject()};
CMD['file.open']={label:'Open…',key:CT+'O',hot:[{key:'o',mod:true,alt:false,scope:'any',pd:1}],run:()=>openProject()};
CMD['file.revert']={label:'Revert',enabled:()=>!!curFile,run:()=>revertProject()};
CMD['file.repository']={label:'Object Repository…',run:()=>openRepo()};
CMD['file.save']={label:'Save',key:CT+'S',hot:[{key:'s',mod:true,alt:false,shift:false,scope:'any',pd:1}],run:()=>saveProject(false)};
CMD['file.saveAs']={label:'Save As…',key:CT+'Shift+S',hot:[{key:'s',mod:true,alt:false,shift:true,scope:'any',pd:1}],run:()=>saveProject(true)};
CMD['file.chooseFolder']={label:'Choose Save Folder…',run:()=>chooseFolder()};
CMD['file.importSource']={label:'Source terrain PNG…',run:()=>$('fSrc').click()};
CMD['file.importHeightmap']={label:'Base Heightmap PNG…',run:()=>$('fHM').click()};
CMD['file.importWorldmap']={label:'Base Worldmap PNG…',run:()=>$('fWM').click()};
CMD['file.exportHeightmap']={label:'Heightmap.png',run:()=>exportKinds(['HM'],download)};
CMD['file.exportWorldmap']={label:'Worldmap.png',run:()=>exportKinds(['WM'],download)};
CMD['file.exportBoth']={label:'Both',run:()=>exportKinds(['HM','WM'],download)};
CMD['edit.undo']={label:'Undo',key:CT+'Z',hot:[{key:'z',mod:true,shift:false,scope:'objs',pd:1}],enabled:()=>hist.length>0,run:()=>undo()};
CMD['edit.redo']={label:'Redo',key:CT+'Shift+Z',hot:[{key:'z',mod:true,shift:true,scope:'edit',pd:1},{key:'y',mod:true,scope:'edit',pd:1}],enabled:()=>redoS.length>0,run:()=>redo()};
CMD['edit.selectAll']={label:'Select All',key:CT+'A',hot:[{key:'a',mod:true,alt:false,scope:'edit',pd:1}],enabled:()=>objs.length>0,run:()=>selectAll()};
CMD['edit.selectNone']={label:'Select None',key:'Alt+A',hot:[{code:'KeyA',alt:true,mod:false,scope:'edit',pd:1},{key:'escape',scope:'objs',when:()=>mode==='place'||mode==='marquee'}],enabled:hasSel,run:()=>selectObj(null)};
CMD['edit.invertSelection']={label:'Invert Selection',key:CT+'I',hot:[{key:'i',mod:true,alt:false,scope:'edit',pd:1}],enabled:()=>objs.length>0,run:()=>invertSel()};
CMD['edit.duplicate']={label:'Duplicate',key:CT+'D',hot:[{key:'d',mod:true,alt:false,scope:'edit',pd:1}],enabled:hasSel,run:()=>dupSel()};
CMD['edit.delete']={label:'Delete',key:'X',hot:[{key:'delete',scope:'objs',pd:1},{key:'backspace',scope:'objs',pd:1},{key:'x',mod:false,alt:false,scope:'canvas'}],enabled:hasSel,run:()=>deleteSel()};
CMD['edit.addReferenceGGB']={label:'Golden Gate Bridge',run:()=>addRefHere('ggb')};
CMD['edit.removeReferences']={label:'Remove all references',enabled:()=>objs.some(o=>o.isRef),run:()=>clearRefs()};
CMD['tool.move']={label:'Tool: Move Objects',key:'G',hot:[{key:'g',mod:false,alt:false,scope:'canvas'}],checked:()=>mode==='place',run:()=>setMode('place')};
CMD['tool.marquee']={label:'Tool: Marquee Select',key:'B',hot:[{key:'b',mod:false,alt:false,scope:'canvas'}],checked:()=>mode==='marquee',run:()=>setMode('marquee')};
CMD['tool.orbit']={label:'Tool: Orbit / Pan',checked:()=>mode==='orbit',run:()=>setMode('orbit')};
CMD['window.layoutColumns']={label:'Side by side',checked:()=>CS2layout.get().orient==='cols',run:()=>CS2layout.setOrient('cols')};
CMD['window.layoutRows']={label:'Top and bottom',checked:()=>CS2layout.get().orient==='rows',run:()=>CS2layout.setOrient('rows')};
CMD['window.layoutAuto']={label:'Automatic (by window width)',checked:()=>CS2layout.get().orient==='auto',run:()=>CS2layout.setOrient('auto')};
CMD['window.showBoth']={label:'Both windows',checked:()=>CS2layout.get().view==='both',run:()=>CS2layout.setView('both')};
CMD['window.showSource']={label:'Source only',checked:()=>CS2layout.get().view==='src',run:()=>CS2layout.setView('src')};
CMD['window.showBuilder']={label:'Builder only',checked:()=>CS2layout.get().view==='bld',run:()=>CS2layout.setView('bld')};
CMD['window.resetLayout']={label:'Reset Layout',run:()=>CS2layout.reset()};
CMD['window.fullscreen']={label:'Toggle Fullscreen',key:'F11',run:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()};
CMD['view.3d']={label:'3D',checked:()=>viewMode==='3d',run:()=>setViewMode('3d')};
CMD['view.2d']={label:'2D',checked:()=>viewMode==='2d',run:()=>setViewMode('2d')};
CMD['view.frameWorld']={label:'Frame Whole Map',key:'Home',hot:[{key:'home',scope:'canvas'}],run:()=>{if(viewMode==='2d'){fit2D();refreshB()}else setView('world')}};
CMD['view.framePlayable']={label:'Frame Playable Area',run:()=>{if(viewMode==='3d')setView('play');else{v2.cx=v2.cy=WORLD/2;v2.mpd=PLAY/Math.min(bCv.width,bCv.height)/.92;refreshB()}}};
CMD['object.saveToLibrary']={label:'Save Object to Library…',enabled:hasSel,run:()=>saveObjToLibrary()};
CMD['object.toggleHide']={label:()=>selList().every(o=>o.visible)?'Hide':'Show',enabled:hasSel,run:()=>toggleHide()};
CMD['object.frame']={label:'Frame Selected',enabled:hasSel,run:()=>frameSel()};
CMD['help.controls']={label:'Controls and Shortcuts',run:()=>showControls()};
CMD['help.about']={label:'About Terrain Editor',run:()=>showAbout()};

function runCmd(id){const c=CMD[id];if(!c){console.warn('unknown command',id);return}if(c.enabled&&!c.enabled())return;c.run()}
// a menu entry made from a command
function mi(id,over){const c=CMD[id];if(!c)throw new Error('unknown command '+id);
 const it={l:typeof c.label==='function'?c.label():c.label,a:()=>runCmd(id)};
 if(c.key)it.k=c.key;if(c.enabled&&!c.enabled())it.dis=1;if(c.checked)it.ck=!!c.checked();return Object.assign(it,over)}

// ---- one hotkey dispatcher for all commands ----
const typing=()=>/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
function scopeOK(s){if(s==='any')return true;if(typing()||lassoPts)return false;if(s==='objs')return !(overS&&selSrcRef);if(s==='canvas')return !!overB;return true}
function matchHot(h,e){const mod=e.ctrlKey||e.metaKey;
 if(h.key!==undefined&&e.key.toLowerCase()!==h.key)return false;if(h.code!==undefined&&e.code!==h.code)return false;
 if(h.mod!==undefined&&h.mod!==mod)return false;if(h.shift!==undefined&&h.shift!==e.shiftKey)return false;if(h.alt!==undefined&&h.alt!==e.altKey)return false;
 if(h.when&&!h.when())return false;return true}
addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeMenus();$('modal').style.display='none'}
 for(const id in CMD)for(const h of CMD[id].hot||[]){if(scopeOK(h.scope)&&matchHot(h,e)){if(h.pd)e.preventDefault();runCmd(id);return}}});
