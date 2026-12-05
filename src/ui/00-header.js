/* =====================================================================
   INTERFACE (everything in src/ui touches the page; it talks to the core through
   the functions and events in src/core)
   ===================================================================== */
const $=id=>document.getElementById(id);
// colours the canvases draw with come from the theme (CSS variables in src/theme.css)
const THEME={};
{const cs=getComputedStyle(document.documentElement);for(const n of['select','select-strong','ref','ref-light','ok-bright','marquee'])THEME[n]=cs.getPropertyValue('--'+n).trim()}
let staged=null,mipVer=-1;
Core.on('status',(which,msg,err)=>{const e=$(which==='src'?'srcInfo':'bldInfo');e.textContent=msg;e.classList.toggle('err',!!err)});
Core.on('dirty',()=>updTitle());
// keep the core's settings in step with the input boxes
const CFGKINDS={ground:'n',blendKm:'n',autoBlend:'c',bScale:'n',incBase:'c',cmax:'n',ex:'n',bcint:'n'};
function readCfg(){for(const k in CFGKINDS){const e=$(k);CFG[k]=CFGKINDS[k]==='c'?e.checked:+e.value}}
for(const k in CFGKINDS){$(k).addEventListener('input',readCfg);$(k).addEventListener('change',readCfg)}
Core.on('settings',keys=>{for(const k of keys){const e=$(k);if(CFGKINDS[k]==='c')e.checked=CFG[k];else e.value=CFG[k]}});
readCfg();
