// ---- resizable split between the two windows (also driven by the Window menu) ----
{const app=$('app'),dv=$('split');let frac=.5,dragging=false,view='both',orient='auto';
 const narrow=()=>orient==='rows'||(orient==='auto'&&matchMedia('(max-width:1000px)').matches);
 const apply=()=>{const pn=app.querySelectorAll(':scope>.pane');pn[0].style.display=view==='bld'?'none':'';pn[1].style.display=view==='src'?'none':'';dv.style.display=view==='both'?'':'none';
  if(view!=='both'){app.style.gridTemplateColumns='minmax(0,1fr)';app.style.gridTemplateRows='minmax(0,1fr)';return}
  const t=`minmax(0,${frac}fr) 10px minmax(0,${1-frac}fr)`;
  if(narrow()){app.style.gridTemplateColumns='minmax(0,1fr)';app.style.gridTemplateRows=t;dv.classList.add('rows')}else{app.style.gridTemplateRows='';app.style.gridTemplateColumns=t;dv.classList.remove('rows')}};
 const setF=e=>{const r=app.getBoundingClientRect();let f;if(narrow())f=Math.min(.8,Math.max(.2,(e.clientY-r.top)/r.height));else{f=(e.clientX-r.left)/r.width;f=Math.min(1-480/r.width,Math.max(300/r.width,f))}frac=f;apply()};
 dv.addEventListener('pointerdown',e=>{dragging=true;dv.setPointerCapture(e.pointerId);dv.classList.add('drag');document.body.style.userSelect='none';e.preventDefault()});
 dv.addEventListener('pointermove',e=>{if(dragging)setF(e)});
 dv.addEventListener('pointerup',()=>{dragging=false;dv.classList.remove('drag');document.body.style.userSelect=''});
 dv.addEventListener('dblclick',()=>{frac=.5;apply()});
 addEventListener('resize',apply);
 window.CS2layout={setView:v=>{view=v;apply()},setOrient:o=>{orient=o;apply()},reset:()=>{frac=.5;view='both';orient='auto';apply()},get:()=>({view,orient})}}

