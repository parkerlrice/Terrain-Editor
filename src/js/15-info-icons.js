// ---- info icons (reusable: <span class="i" data-tip="...">i</span>) ----
{const tip=$('tip');
 const show=el=>{tip.textContent=el.dataset.tip;tip.style.display='block';const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  let x=r.left+r.width/2-w/2,y=r.bottom+8;x=Math.max(8,Math.min(innerWidth-w-8,x));if(y+h>innerHeight-8)y=r.top-h-8;tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px'};
 document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('.i');if(t)show(t)});
 document.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('.i'))tip.style.display='none'});
 document.addEventListener('focusin',e=>{if(e.target.classList&&e.target.classList.contains('i'))show(e.target)});
 document.addEventListener('focusout',()=>{tip.style.display='none'})}


