/* =====================================================================
   SOURCE WINDOW (2D, top-down, hillshade + contours)
   ===================================================================== */
const MN=2048,mask=new Float32Array(MN*MN);
let S=null;                                   // {n,d,lv,min,max,km,mpp,name}
const view={cx:0,cy:0,zoom:1};
let tool='select',spaceDown=false,mouse=null;
const srcBox=$('srcBox'),srcCv=$('srcCv'),srcOv=$('srcOv'),sctx=srcCv.getContext('2d'),octx=srcOv.getContext('2d');
let imgData=null,u32=null,hbuf=null,ovlS=null;

function buildMips(a,n){const lv=[{n,d:a}];
 while(lv.length<5&&lv[lv.length-1].n>300){const p=lv[lv.length-1],m=(p.n+1)>>1,o=new Float32Array(m*m);
  for(let y=0;y<m;y++){const y0=2*y,y1=Math.min(y0+1,p.n-1);for(let x=0;x<m;x++){const x0=2*x,x1=Math.min(x0+1,p.n-1);
   o[y*m+x]=(p.d[y0*p.n+x0]+p.d[y0*p.n+x1]+p.d[y1*p.n+x0]+p.d[y1*p.n+x1])*.25}}
  lv.push({n:m,d:o})}
 return lv}
function setSource(a,n,name,warn){
 let mn=1e9,mx=-1e9;for(let i=0;i<a.length;i++){const v=a[i];if(v<mn)mn=v;if(v>mx)mx=v}
 S={n,d:a,lv:buildMips(a,n),min:mn,max:mx,km:+$('extent').value||10,mpp:0,name};
 const nm=name.toLowerCase();
 if(/world|wm/.test(nm))$('extent').value='57.344';else if(/height|hm/.test(nm))$('extent').value='14.336';
 applyExtent();mask.fill(0);
 $('base').value=Math.round(mn);
 fitView();drawSrc();drawOv();
 say('src',`${name}: ${n}x${n}, ${Math.round(mn)}–${Math.round(mx)} m, ${S.km} km wide (${S.mpp.toFixed(1)} m/px). ${warn||''}`)}
function applyExtent(){if(!S)return;const v=$('extent').value;$('customKm').style.display=v==='custom'?'':'none';
 S.km=v==='custom'?(+$('customKm').value||10):+v;S.mpp=S.km*1000/S.n}
function fitView(){const W=srcCv.width,H=srcCv.height;view.cx=view.cy=S.n/2;view.zoom=Math.min(W,H)/S.n*.96;view.fit=view.zoom}
function sizeCanvases(){const w=srcBox.clientWidth,h=srcBox.clientHeight;
 if(srcCv.width!==w||srcCv.height!==h){srcCv.width=srcOv.width=w;srcCv.height=srcOv.height=h;imgData=null;if(S){if(!view.fit)fitView();drawSrc();drawOv()}}}
new ResizeObserver(sizeCanvases).observe(srcBox);


